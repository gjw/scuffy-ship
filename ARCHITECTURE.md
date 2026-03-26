# ARCHITECTURE.md

## System shape
Ship is rebuilt as an npm-workspaces TypeScript monorepo:
- `shared/` defines domain types, enums, and API contracts shared by backend and frontend.
- `api/` implements authentication, workspace-scoped business rules, persistence, realtime events, and HTTP endpoints.
- `web/` implements the React/Vite UI for dashboard, issues, programs, projects, weeks, team, admin, and document workflows.

## High-level component boundaries

### Shared
- Core domain types for workspace, membership, person, program, project, sprint, issue, weekly artifacts, comments, visibility, approvals, and notifications.
- API DTOs and filter/query shapes used by both client and server.

### API
- Auth/session module with registration, login, session extension, logout, and workspace membership checks.
- Persistence layer enforcing key constraints: program is required for work, project belongs to exactly one program, issue/project/program consistency, one weekly artifact per person per sprint, and soft delete.
- Realtime notification layer for approvals and other proactive user notifications.
- Resource modules for issues, programs, projects, sprints, team, weekly artifacts, comments, search, activity, admin, and dashboard views.
- Audit/history support for entity changes and approval metadata.

### Web
- Auth flow and workspace selection/onboarding.
- Main app shell with routes for dashboard, issues, programs, projects, entity detail, my week, team directory, weekly artifacts, admin, settings, and search.
- Shared data-fetching and realtime subscription utilities.
- Rich text/document-oriented UI for plans, retros, reviews, comments, and wiki-like content.

## Directory plan
- `shared/src/domain/` domain model definitions
- `shared/src/api/` request/response contracts and query filters
- `api/src/modules/` backend feature modules by bounded context
- `api/src/lib/` server infrastructure, auth helpers, persistence, realtime, and audit utilities
- `web/src/app/` app shell and route setup
- `web/src/features/` feature-specific UI modules
- `web/src/components/` reusable UI primitives
- `docs/` implementation appendices for persistence, routing, and API conventions

## Data model overview
Core entities:
- Workspace, User, WorkspaceMembership
- Person (workspace profile distinct from user)
- Program, Project, Issue, Sprint
- WeeklyPlan, WeeklyRetro, WeeklyReview, Standup
- Comment, WikiPage, Notification, ActivityEntry, AuditEntry

Cross-cutting rules:
- All business data is workspace-scoped.
- Every entity supports visibility: `private` or `workspace`.
- Soft delete is the default deletion model.
- Approval-capable entities track approval state, approver, approved timestamp, approved version, and changed-since-approval transitions.
- Backlog is a filtered issue view (`sprintId = null` and issue not terminal), not a persisted container.

## Key design decisions
- Preserve monorepo package boundaries and import ergonomics from the brief (`@ship/shared`).
- Use explicit typed entities rather than recreating the original fully generic document table, while keeping document-like editing workflows first-class in the UI and API design.
- Treat realtime notifications as a platform concern because approval feedback and assignment/sprint updates should not require polling.
- Sequence delivery by phases so each phase ends with an auditable integration checkpoint.

## Appendix references
- `docs/backend-persistence.md` — persistence strategy, schema conventions, invariants, and backend module boundaries.
- `docs/api-conventions.md` — API DTO, mutation, error, and history conventions for implementers.
- `docs/frontend-architecture.md` — route map, feature boundaries, and state/data flow.
