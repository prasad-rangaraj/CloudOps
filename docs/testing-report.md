# CloudOps Testing Report

## Testing Stack

- **Backend Unit, API & WebSocket Integration Tests**: Vitest + Supertest + `mongodb-memory-server` + `socket.io-client`
- **Frontend Component & Permission Tests**: Vitest + React Testing Library + `@testing-library/jest-dom`
- **Manual / API Collection**: Postman (`postman/CloudOps.postman_collection.json`)

## Automated Test Suites

### Backend (`server/tests/`)

1. **`auth.test.js` (4 tests)**
   - Valid user registration returns `201`, JWT token, and strips `password`.
   - Duplicate email registration returns `409 Conflict`.
   - Incorrect password login returns `401 Unauthorized`.
   - `/api/auth/me` blocks unauthenticated requests (`401`) and returns user profile with valid Bearer token (`200`).
2. **`workspace.test.js` (3 tests)**
   - Creating a workspace assigns `owner` membership; cross-tenant access by non-members is blocked (`403`).
   - Invitation token creation, acceptance, role promotion, owner-only admin invite governance (`403`), and non-owner `leave` workspace (`200` vs owner `400`).
   - Pending invitation inbox (`GET /api/invitations/mine`) and 1-click accept by ID (`POST /api/invitations/:id/accept`).
3. **`incident.test.js` (3 tests)**
   - Atomic sequential incident numbers (`INC-0001`, `INC-0002`), query filtering (`priority=critical`), and invalid ObjectId rejection (`400`).
   - Role enforcement: `viewer` receives `403` when attempting to update status or delete an incident; `owner` succeeds (`200`).
   - Engineer self-claim on unassigned incidents (`200`) while still blocking priority edits (`403`).
4. **`workflow.e2e.test.js` (1 end-to-end test)**
   - Full 11-step multi-user collaboration test:
     User A registers → creates workspace → invites User B → User B registers & accepts invite → User A creates incident → User A assigns to User B → User B receives notification → User B comments → User B moves to `in_progress` → User B resolves with summary → User A verifies resolved state, activity timeline, and analytics KPIs.
5. **`analytics-socket.test.js` (3 tests)**
   - Analytics KPIs & resolution rate calculation, CSV export endpoint, profile update, `/api/health`, and owner-only `DELETE /api/workspaces/:id` (`403` for admin, `200` for owner).
   - Socket.IO handshake authentication, authorized `workspace:join`, and unauthorized `workspace:join` rejection.
   - Live Socket.IO room eviction (`workspace:revoked`) immediately when a member is removed.
6. **`edge-cases.test.js` (2 tests)**
   - Expired invitation tokens rejected with `400 INVITATION_EXPIRED` across preview, token accept, and accept-by-id (verifying `403` non-membership and `/mine` exclusion).
   - `allowViewersComment: false` workspace setting toggled via `PATCH /api/workspaces/:id`, blocking viewer comments (`403 FORBIDDEN`) while allowing them when enabled (`201`).

### Frontend (`client/src/test/`)

1. **`LoginPage.test.jsx` (2 tests)**
   - Form rendering, password visibility toggle, quick demo credential population, and Zod validation feedback on empty submission.
2. **`RegisterPage.test.jsx` (1 test)**
   - Client-side validation for minimum name length and minimum password length.
3. **`BadgePermissions.test.jsx` (3 tests)**
   - Status/Priority/Role badge rendering, RBAC permission utility checks across `owner`, `admin`, `engineer`, and `viewer` roles, and Light/Dark `ThemeToggle` persistence.

## Known Limitations

1. **Email Delivery**: Invitations generate shareable copyable links (`inviteUrl`) rather than sending automated SMTP emails (and password reset via email is disabled in local mode).
2. **Local File Storage**: Incident attachments are stored on local disk (`server/uploads/`); production deployments on ephemeral filesystems should swap Multer disk storage for S3-compatible object storage.
3. **In-Memory Dev Mode**: When `USE_IN_MEMORY_DB=true`, data resets on server restart; set `USE_IN_MEMORY_DB=false` with MongoDB Docker or MongoDB Atlas for persistent storage.

## How to Run Tests

```bash
# Run backend tests
npm run test:server

# Run frontend tests
npm run test:client

# Run all suites
npm test
```
