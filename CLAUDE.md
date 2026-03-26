# CLAUDE.md

## Project overview
Ship is a TypeScript npm-workspaces monorepo with three packages:
- `api/` — backend application and API surface
- `web/` — frontend application and UI views
- `shared/` — shared types and contracts imported as `@ship/shared`

## Commands
Run from the repo root:
- `npm install`
- `npm run typecheck`
- `npm run lint`
- `npm run test`

Package-scoped examples:
- `npm run typecheck -w shared`
- `npm run lint -w api`
- `npm run test -w web`

## Conventions
- Use npm workspaces; do not introduce ad hoc package managers.
- Cross-workspace imports must use package names (for example `@ship/shared`), not deep relative paths.
- Keep `ARCHITECTURE.md` high-level; put implementation detail in `docs/` and link back.
- Preserve core domain truths from the brief: program as required work root, sprint as per-program time container, issues as the join point between work and time planning, soft deletion, auditability, and per-entity visibility.
- Prefer small, focused beads that touch one module boundary or user-facing capability.

## Expected directory layout
- `api/src/` backend modules
- `web/src/` frontend routes/components
- `shared/src/` shared domain and API types
- `docs/` deeper technical appendices
