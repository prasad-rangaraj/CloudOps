# CloudOps — Multi-User Incident & Issue Management Platform

> **One platform. Every incident. Complete visibility.**

CloudOps is a multi-tenant, production-style MERN stack SaaS platform built for software engineering, IT support, and cloud operations teams to report, triage, assign, collaborate on, and resolve technical incidents in real time.

---

## Problem Statement & Solution

Development and cloud operations teams often manage technical incidents across disconnected channels (email, WhatsApp, spreadsheets, ad-hoc chat), leading to delayed reporting, unclear ownership, scattered context, and zero visibility into resolution metrics.

**CloudOps** centralizes the full incident lifecycle into isolated team workspaces:
- Create organizations/workspaces and invite team members via secure expiring links.
- Report incidents with priority, category, environment, due dates, and file attachments.
- Assign engineers, collaborate via threaded comments with `@mentions`, and track resolution notes.
- Monitor real-time updates over Socket.IO and analyze team performance via live Recharts dashboards.

---

## Features & Functionality

### Multi-User System & Role-Based Access Control (RBAC)

| Role | Capabilities |
| --- | --- |
| **Owner** | Full workspace control, manage/delete workspace, invite/remove members, assign/change all roles, manage/delete all incidents, view analytics & audit logs |
| **Admin** | Manage & assign incidents, update priorities & statuses, invite/manage engineers & viewers, delete incidents, view analytics |
| **Engineer** | View team incidents (configurable), investigate assigned/reported incidents, update status (`Open` → `In Progress` → `Resolved`), record resolution summaries, post comments |
| **Reporter / Viewer** | Report new incidents, view permitted incidents, add comments (configurable), track resolution progress |

### Core Modules
- **Authentication & Onboarding**: JWT + bcryptjs authentication, password visibility toggle, Zod form validation, post-registration workspace creation, 1-click pending invitation inbox, and token invite acceptance.
- **Apple Bento Dashboard**: Live MongoDB KPIs, segmented status ratio pills, dual-spline 14d/7d frequency chart, critical spotlight card, quick-filter active incidents (`All`, `Critical`, `Mine`), overlapping statistics bubbles, and live team activity feed.
- **Incident Management**: Full CRUD with atomic per-workspace IDs (`INC-0001`), search, multi-filter (status, priority, category, environment, assignee), sorting, pagination, overdue SLA badges, file attachments with inline image previews, and CSV export.
- **Incident Collaboration**: Threaded comments with `@mentions` (`Ctrl+Enter` shortcut), engineer self-claim on unassigned issues, resolution summary workflow, and immutable activity timeline.
- **Real-Time Collaboration (Socket.IO)**: Authenticated workspace rooms, online member presence indicator, live comment & incident updates, instant notification dropdowns, and full `/notifications` history page.
- **Analytics & Reports**: Interactive Recharts visualizations (click bars to filter incidents) for created/resolved trends, open vs. resolved ratio, priority & category breakdowns, average resolution time, and engineer workload.
- **Workspace & Profile Settings**: Full-width Apple Light & Dark theme switcher, workspace logo branding, configurable visibility permissions, incident defaults, owner-only deletion, leave workspace for non-owners, profile editing, and password updates.

---

## Screenshots

| Screen | Preview |
| --- | --- |
| **Authentication (Login)** | ![CloudOps Login](screenshots/01-login.png) |
| **Apple Bento Dashboard** | ![CloudOps Dashboard](screenshots/02-dashboard.jpg) |
| **Incident Management** | ![CloudOps Incidents](screenshots/03-incidents.jpg) |
| **Analytics & Metrics** | ![CloudOps Analytics](screenshots/04-analytics.png) |
| **Workspace Settings & RBAC** | ![CloudOps Settings](screenshots/05-settings.png) |

---

## Technology Stack

- **Frontend**: React 18, Vite, React Router v6, Tailwind CSS (Apple Light `#F5F5F7` & Apple Dark `#0E0F12` Bento themes), TanStack Query, React Hook Form, Zod, Axios, Recharts, Socket.IO Client, Lucide React
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Zod, Socket.IO, Multer, Helmet, `express-rate-limit`
- **Testing & Tooling**: Vitest, Supertest, `mongodb-memory-server`, React Testing Library, Postman

---

## Application Architecture

```mermaid
flowchart LR
    U[Multiple Users] --> FE[React + Vite Frontend]
    FE -->|REST APIs via Axios| API[Express.js REST API]
    FE <-->|WebSocket Events| WS[Socket.IO Server]
    API --> AUTH[JWT Authentication Middleware]
    AUTH --> RBAC[Workspace Membership & Role Middleware]
    RBAC --> CTRL[Controllers & Services]
    CTRL --> DB[(MongoDB / Mongoose)]
    CTRL -->|Emit Authorized Room Events| WS
```

### Project Structure

```text
cloudops/
├── client/                 # React + Vite frontend
│   ├── src/components/     # Common UI, layout, dashboard, incident modals
│   ├── src/context/        # Auth, Workspace, Socket.IO, Toast providers
│   ├── src/pages/          # Auth, Dashboard, Incidents, Notifications, Team, Analytics, Settings
│   ├── src/services/       # Axios API service modules
│   └── src/test/           # React Testing Library suites
├── server/                 # Express + Mongoose + Socket.IO backend
│   ├── src/config/         # Environment, DB connection, CORS
│   ├── src/controllers/    # HTTP handlers
│   ├── src/middleware/     # JWT, workspace isolation, RBAC, Zod, rate limit, uploads
│   ├── src/models/         # 8 Mongoose schemas with compound indexes
│   ├── src/routes/         # Modular REST API routers
│   ├── src/services/       # Business logic, analytics, notifications, audit log
│   ├── src/sockets/        # Authenticated Socket.IO rooms & presence
│   └── tests/              # Supertest API & E2E multi-user tests
├── docs/                   # Architecture, API, Testing & Code0 docs
├── screenshots/            # Application UI screenshots
├── postman/                # Postman API collection
├── docker-compose.yml      # Local MongoDB 7 service
└── package.json            # Root scripts
```

---

## Setup & Installation

### Prerequisites
- Node.js `v18+` (tested on `v20.19.4`)
- npm `v9+`
- Optional: Docker Desktop or MongoDB Atlas URI (or use built-in in-memory MongoDB mode for instant local evaluation)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in both `server/` and `client/`:

**`server/.env`**
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/cloudops
JWT_SECRET=replace_with_a_long_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
USE_IN_MEMORY_DB=true
```
- Set `USE_IN_MEMORY_DB=true` to run immediately without a local MongoDB daemon (auto-seeds demo workspace, 4 role accounts, and 6 realistic incidents).
- Set `USE_IN_MEMORY_DB=false` when connecting to Docker MongoDB (`docker compose up -d`) or MongoDB Atlas, then run `npm run seed`.

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Run the Application

Terminal 1 (Backend API + Socket.IO):
```bash
npm run dev:server
```

Terminal 2 (React Frontend):
```bash
npm run dev:client
```

Open `http://localhost:5173` in your browser.

### Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Workspace Owner | `sanjay@cloudops.dev` | `Password123!` |
| Admin | `arun@cloudops.dev` | `Password123!` |
| Engineer | `prasad@cloudops.dev` | `Password123!` |
| Reporter / Viewer | `meera@cloudops.dev` | `Password123!` |

---

## Testing

```bash
# Backend API, RBAC, Socket.IO & 11-step E2E workflow tests
npm run test:server

# Frontend React Testing Library component & permission tests
npm run test:client

# Run all tests
npm test
```

See [docs/testing-report.md](docs/testing-report.md) for the complete test matrix and [postman/CloudOps.postman_collection.json](postman/CloudOps.postman_collection.json) for manual API verification.

---

## AI Development Experience (Code0 VS Code Extension)

During development of CloudOps, the [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was used across 5 engineering review, security audit, UI/UX, and testing activities (documented in detail with Code0 findings, independent verifications, and outcomes in [docs/code0-usage.md](docs/code0-usage.md)):

1. **Express Backend Architecture Review**: Audited routes, controllers, services, middleware, models, and validators; moved direct `Activity` queries out of controllers into `activityService.js`, extracted `healthController.js` and `sendCsv`, and standardized duplicate-key error handling.
2. **Multi-Tenant Isolation & RBAC Security Audit**: Audited auth/workspace/role middlewares and Socket.IO room joins; added `kickUserFromWorkspace` live socket room eviction on member removal/leave and unified `incidentPolicy.js` visibility checks.
3. **MongoDB Schema & Query Optimization**: Reviewed Mongoose schemas and `incidentService.js`; added `priorityRank` server-side sorting, `dueDate` compound index, `$inc` null guard + `11000` retry, workspace-scoped `getIncidentById`, and child-first cascading deletes.
4. **React Apple Bento UI & Theme Architecture**: Reviewed Light/Dark theme flow, Recharts styling, URL filter sync, and accessibility; eliminated theme reload FOUC via `index.html` pre-mount script, migrated charts to CSS variables, unified URL `searchParams`, and added WCAG contrast, `prefers-reduced-motion`, `<Link>` rows, and `<Modal>` delete confirmation.
5. **Edge-Case Testing & Debugging**: Surveyed server and client suites to uncover untested security/policy paths; added `server/tests/edge-cases.test.js` (expired invitation tokens and `allowViewersComment: false` gating) and locked down `DELETE /api/workspaces/:id` owner-only assertions in `analytics-socket.test.js`.

---

## Known Limitations & Future Enhancements

### Known Limitations
- **Invitation Delivery**: Invitations generate copyable invite links rather than dispatching automated SMTP emails; password reset via email is disabled in local mode.
- **File Attachment Storage**: Uploaded files are stored locally under `server/uploads/` via Multer; ephemeral cloud hosts should use S3/R2 object storage.
- **In-Memory Mode Persistence**: When `USE_IN_MEMORY_DB=true`, database state resets on server restart (use Docker MongoDB or MongoDB Atlas for persistence).

### Future Enhancements
- Email integration (Resend / Nodemailer) for invitation delivery and password reset flows.
- S3 / Cloudflare R2 signed upload URLs for persistent attachment storage.
- SLA breach timers and webhook integrations (Slack / PagerDuty alerts).
- Refresh token rotation and OAuth 2.0 (GitHub / Google) SSO.

---

## Documentation & License

- [System Architecture](docs/architecture.md)
- [REST API Documentation](docs/api-documentation.md)
- [Testing Report](docs/testing-report.md)
- [Code0 AI Usage Log](docs/code0-usage.md)
- Licensed under the [MIT License](LICENSE).
