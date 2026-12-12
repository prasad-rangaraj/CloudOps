# Code0 AI Development Documentation

This document tracks the planned Code0 VS Code extension development activities and verification checklists for CloudOps. Populate the **Observations & Outcomes** section of each activity as you execute and verify it inside VS Code with Code0.

## Activity 1 – Backend Architecture
- **Goal**: Maintainable Express backend separated into routes, controllers, services, middleware, models, and validators.
- **Prompt Used**:
  > Analyze my current Node.js and Express project. Help me structure a maintainable backend using routes, controllers, services, middleware, models and validators. Explain the responsibility of each layer and suggest improvements without unnecessarily changing existing code.
- **Verification Checklist**:
  - [x] Every route maps to the correct controller (`server/src/routes/`).
  - [x] Business logic is isolated inside `server/src/services/`.
  - [x] Centralized error handling formats operational and Mongoose errors consistently (`server/src/middleware/errorMiddleware.js`).

## Activity 2 – Multi-User Authentication & RBAC
- **Goal**: Secure JWT authentication, bcrypt hashing, and workspace-scoped RBAC.
- **Prompt Used**:
  > Review my authentication implementation. Help implement secure JWT authentication, bcrypt password hashing and workspace-based role authorization. Verify membership before allowing users to access workspace resources. Explain security risks and edge cases.
- **Verification Checklist**:
  - [x] Passwords hashed with bcryptjs pre-save hook and excluded via `select: false`.
  - [x] Invalid/missing JWT tokens rejected with `401`.
  - [x] Cross-workspace requests rejected with `403` (`requireWorkspaceMember`, `requireIncidentWorkspaceMember`).
  - [x] Role permissions enforced server-side via `requireRole` and service-level field checks.

## Activity 3 – MongoDB Integration
- **Goal**: Reliable multi-tenant Mongoose schemas, unique compound indexes, and atomic incident numbering.
- **Prompt Used**:
  > Analyze my Mongoose schemas for a multi-tenant incident management application. Review relationships, references, validation rules, indexes, duplicate prevention and query efficiency. Identify data integrity problems and suggest improvements.
- **Verification Checklist**:
  - [x] ObjectId references connect `User`, `Workspace`, `Membership`, `Incident`, `Comment`, `Invitation`, `Notification`, and `Activity`.
  - [x] Unique compound indexes prevent duplicate memberships (`workspaceId + userId`) and duplicate incident numbers (`workspaceId + incidentNumber`).
  - [x] Queries are scoped to verified `workspaceId`.

## Activity 4 – React Component Development
- **Goal**: Responsive dark-theme SaaS dashboard with reusable components, form validation, and loading/error states.
- **Prompt Used**:
  > Analyze my React frontend and help build reusable components for the CloudOps incident management dashboard. Follow the existing design system, maintain responsive layouts, implement loading and error states, and use reusable components rather than duplicating UI code.
- **Verification Checklist**:
  - [x] Live MongoDB analytics and incidents render across Dashboard, Incidents, Team, Analytics, and Settings pages.
  - [x] Forms validate via React Hook Form + Zod.
  - [x] Responsive mobile drawer sidebar and loading skeletons are implemented.

## Activity 5 – Debugging and Testing
- **Goal**: Automated API integration, RBAC security, and UI component tests.
- **Prompt Used**:
  > Review the current CloudOps application for bugs, API integration issues, security problems and edge cases. Help create tests for authentication, workspace access, incident CRUD and role permissions. Explain each identified problem, why it occurs, and how to verify the fix.
- **Verification Checklist**:
  - [x] Backend Supertest suite (`auth.test.js`, `workspace.test.js`, `incident.test.js`, `workflow.e2e.test.js`) passes.
  - [x] Frontend React Testing Library suite passes.
  - [x] Unauthorized updates and cross-workspace access return `403`.
