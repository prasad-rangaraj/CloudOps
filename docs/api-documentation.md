# CloudOps REST API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require header:
`Authorization: Bearer <jwt_token>`

## Standard Response Format

Success:
```json
{
  "success": true,
  "message": "Incident created successfully",
  "data": { ... }
}
```

Error:
```json
{
  "success": false,
  "message": "You do not have permission to perform this action",
  "errorCode": "FORBIDDEN"
}
```

---

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register user account (`name`, `email`, `password`, optional `jobTitle`) |
| POST | `/api/auth/login` | Public | Authenticate user and return JWT |
| GET | `/api/auth/me` | Bearer | Get current authenticated user profile |
| PATCH | `/api/auth/profile` | Bearer | Update `name`, `jobTitle`, `avatar` |
| PATCH | `/api/auth/password` | Bearer | Change password (`currentPassword`, `newPassword`) |

## Workspaces & Team (`/api/workspaces`)

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| POST | `/api/workspaces` | Any auth user | Create workspace (creator becomes `owner`) |
| GET | `/api/workspaces` | Any auth user | List workspaces the current user belongs to |
| GET | `/api/workspaces/:id` | Member | Get workspace details |
| PATCH | `/api/workspaces/:id` | Owner, Admin | Update workspace name, description, permissions, defaults |
| DELETE | `/api/workspaces/:id` | Owner | Permanently delete workspace and all related records |
| GET | `/api/workspaces/:id/members` | Member | List workspace members (supports `?search=`) |
| PATCH | `/api/workspaces/:id/members/:userId` | Owner, Admin | Update member role (`admin`, `engineer`, `viewer`) |
| DELETE | `/api/workspaces/:id/members/:userId` | Owner, Admin | Remove member from workspace |
| DELETE | `/api/workspaces/:id/leave` | Member (non-owner) | Leave workspace |
| GET | `/api/workspaces/:id/activities` | Member | Get recent workspace audit activities |
| GET | `/api/workspaces/:id/analytics` | Member | Get KPIs, trends, priority/category breakdowns, workload |

## Invitations (`/api/workspaces/:id/invitations` & `/api/invitations`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/workspaces/:id/invitations` | Owner, Admin | Generate expiring invite token & URL for email + role |
| GET | `/api/workspaces/:id/invitations` | Owner, Admin | List pending workspace invitations |
| DELETE | `/api/workspaces/:id/invitations/:invitationId` | Owner, Admin | Revoke pending invitation |
| GET | `/api/invitations/preview/:token` | Public | Preview workspace and role before accepting |
| GET | `/api/invitations/mine` | Bearer | List pending unexpired invitations for current user's email |
| POST | `/api/invitations/accept` | Bearer | Accept invitation by `{ token }` (must match invited email) |
| POST | `/api/invitations/:id/accept` | Bearer | Accept a pending invitation directly by ID |

## Incidents & Collaboration (`/api/workspaces/:id/incidents` & `/api/incidents`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/workspaces/:id/incidents` | Member | Create incident (supports `multipart/form-data` attachments) |
| GET | `/api/workspaces/:id/incidents` | Member | List incidents (`status`, `priority`, `category`, `assigneeId`, `search`, `sortBy`, `sortOrder`, `page`, `limit`) |
| GET | `/api/workspaces/:id/incidents/export` | Member | Export accessible workspace incidents as CSV |
| GET | `/api/incidents/:id` | Workspace Member | Get incident details |
| PATCH | `/api/incidents/:id` | Owner/Admin (all fields), Assigned Engineer (`status`, `resolution`) | Update incident |
| DELETE | `/api/incidents/:id` | Owner, Admin | Delete incident and related comments/activities |
| POST | `/api/incidents/:id/comments` | Permitted Member | Add comment with optional `mentions` array |
| GET | `/api/incidents/:id/comments` | Workspace Member | List comments on incident |
| GET | `/api/incidents/:id/activities` | Workspace Member | Get audit timeline for incident |

## Notifications (`/api/notifications`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/notifications` | Bearer | List user notifications and unread count |
| PATCH | `/api/notifications/:id/read` | Bearer | Mark single notification as read |
| PATCH | `/api/notifications/read-all` | Bearer | Mark all user notifications as read |

## Health (`/api/health`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | API & MongoDB connection health status |
