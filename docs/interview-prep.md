# CloudOps — Technical Interview & Implementation Walkthrough Guide

Use this guide to review and confidently explain every architectural decision, security boundary, and workflow in CloudOps during your Frigga Cloud evaluation.

---

## 1. Why Workspace-Based Multi-Tenancy?
- Instead of a single global incident list, every user registers once and joins one or more isolated **Workspaces** via the **Memberships** collection (`workspaceId + userId + role`).
- **How cross-tenant leakage is prevented**:
  1. `authenticate` (`server/src/middleware/authMiddleware.js`) verifies the JWT signature and loads `req.user`.
  2. `requireWorkspaceMember` (`server/src/middleware/workspaceMiddleware.js`) checks `Membership.findOne({ workspaceId, userId: req.user._id })` before any workspace query runs. Non-members immediately receive `403 Forbidden`.
  3. `requireIncidentWorkspaceMember` loads the incident first, looks up the user's membership in `incident.workspaceId`, and checks workspace visibility settings (`allowEngineersViewAll`, `allowViewersViewAll`) so guessing an incident ID from another workspace still returns `403`.

## 2. How Role-Based Access Control (RBAC) Works
- **4 roles**: `owner`, `admin`, `engineer`, `viewer`.
- Enforced at **both** middleware level (`requireRole('owner', 'admin')` on member management, invitations, incident deletion, and workspace settings) and **service level** (`incidentService.updateIncident`):
  - `viewer` cannot mutate incident fields (`403`).
  - `engineer` can update `status` and `resolution` ONLY on incidents assigned to or reported by them, and receives `403` if attempting to change `priority`, `assigneeId`, or delete incidents.
  - `admin` cannot promote members to `owner` or remove the `owner`.
  - `owner` is the only role allowed to delete a workspace.

## 3. Atomic Per-Workspace Incident Numbering (`INC-0001`)
- Using `countDocuments() + 1` causes duplicate numbers under concurrent requests or after deletions.
- Instead, `incidentService.createIncident` executes:
  ```js
  Workspace.findOneAndUpdate(
    { _id: workspace._id },
    { $inc: { incidentSeq: 1 } },
    { new: true }
  )
  ```
- Combined with a unique compound index `{ workspaceId: 1, incidentNumber: 1 }` on `Incident`, every workspace gets strictly unique, sequential `INC-0001`, `INC-0002`, etc.

## 4. Real-Time Collaboration & Socket.IO Security
- `initSocketServer` (`server/src/sockets/socketServer.js`) authenticates the WebSocket handshake via `socket.handshake.auth.token`.
- Users cannot join arbitrary rooms: `workspace:join` validates the ObjectId and queries `Membership.findOne({ workspaceId, userId })` before calling `socket.join('workspace:' + workspaceId)`.
- On the frontend (`client/src/context/SocketContext.jsx`), receiving `incident:created`, `incident:updated`, `comment:created`, or `notification:new` invalidates the matching TanStack Query keys so all connected workspace members see live updates immediately without page refresh.

## 5. Invitation Security Flow
- `invitationService.createInvitation` generates a 32-byte cryptographically random `rawToken`, stores only its `SHA-256` `tokenHash` in MongoDB (`select: false`), and sets a 7-day `expiresAt`.
- `acceptInvitation` hashes the incoming token, verifies it hasn't expired or been accepted, checks `invitation.email === user.email`, creates the `Membership`, and marks `acceptedAt`.
