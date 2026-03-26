# Backend persistence and module boundaries

## Planned persistence direction
Implement a relational schema with strongly typed tables for core entities instead of the legacy generic document-plus-JSONB model. This gives database-level enforcement for the rebuild guardrails from the brief.

## Key invariants to enforce
- Program is the required root for projects, issues, and sprints.
- If an issue references a project, the issue program must equal the project program.
- Weekly plan, retro, and review are unique per person-per-sprint.
- Person records are workspace-scoped directory entries that remain distinct from global user accounts; a person may optionally link to a user, but person reads and uniqueness checks stay within one workspace.
- Person directory filtering is limited to search text and direct manager relationship.
- Visibility is stored per entity as `private` or `workspace`.
- Deletes are soft deletes via `deleted_at`.
- Approval metadata stores state, approver, approval time, approved version, and changed-since-approval semantics.

## Backend module sketch
- `auth/`
- `workspaces/`
- `people/`
- `programs/`
- `projects/`
- `issues/`
- `sprints/`
- `weekly-artifacts/`
- `comments/`
- `search/`
- `activity/`
- `notifications/`
- `history/`
