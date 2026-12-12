# CloudOps System Architecture

## Overview

CloudOps is a multi-tenant, workspace-isolated incident and issue management platform built on the MERN stack (**MongoDB, Express.js, React, Node.js**) with **Socket.IO** real-time collaboration.

## Architecture Diagram

```mermaid
flowchart LR
    U[Multiple Users] --> FE[React + Vite Frontend]
    FE -->|REST APIs via Axios| API[Express.js REST API]
    FE <-->|Real-Time Events| WS[Socket.IO Server]
    API --> AUTH[JWT Authentication Middleware]
    AUTH --> RBAC[Workspace Membership & Role Middleware]
    RBAC --> CTRL[Controllers & Services]
    CTRL --> DB[(MongoDB / Mongoose)]
    CTRL -->|Emit Room Events| WS
    WS --> AUTH_WS[JWT Socket Handshake + Membership Verification]
```

## Backend Layered Structure (`server/src/`)

| Layer | Directory | Responsibility |
| --- | --- | --- |
| Configuration | `config/` | Environment validation, MongoDB connection (with in-memory dev fallback), CORS rules |
| Models | `models/` | Mongoose schemas, bcrypt password hashing, compound indexes |
| Middleware | `middleware/` | JWT verification, workspace membership isolation, RBAC guards, Zod validation, Multer uploads, rate limiting, centralized error handling |
| Validators | `validators/` | Zod request body & query parameter schemas |
| Controllers | `controllers/` | HTTP request parsing & standardized JSON responses |
| Services | `services/` | Core business logic, atomic incident numbering (`INC-0001`), analytics aggregations, notifications, audit activity trail |
| Sockets | `sockets/` | Authenticated Socket.IO rooms (`workspace:<id>`, `user:<id>`) & live presence tracking |
| Routes | `routes/` | Express route definitions mapped to middleware and controllers |

## Multi-Tenant Data Isolation

Every workspace-scoped resource (`Incident`, `Comment`, `Invitation`, `Activity`, `Notification`) stores a `workspaceId` reference.
- `requireWorkspaceMember` verifies the authenticated user holds a `Membership` document for the requested workspace.
- `requireIncidentWorkspaceMember` loads the incident, verifies membership in `incident.workspaceId`, and enforces workspace visibility settings (`allowEngineersViewAll`, `allowViewersViewAll`).
- `requireRole(...allowedRoles)` enforces role-based permissions (`owner`, `admin`, `engineer`, `viewer`) on backend routes and mutations.

## MongoDB Collections

1. `users` — Accounts with bcrypt-hashed passwords (`select: false`).
2. `workspaces` — Organizations with `incidentSeq` counter and configurable permissions/defaults.
3. `memberships` — Links `workspaceId` + `userId` + `role` with unique compound index `{ workspaceId: 1, userId: 1 }`.
4. `incidents` — Per-workspace `INC-0001` sequence, priority, status, category, environment, reporter, assignee, resolution, attachments.
5. `comments` — Incident discussion threads with `@mentions`.
6. `invitations` — SHA-256 hashed invite tokens (`tokenHash`) with 7-day expiration.
7. `notifications` — Targeted alerts for assignments, mentions, comments, status/priority changes, and invitations.
8. `activities` — Workspace and incident audit log timeline.
