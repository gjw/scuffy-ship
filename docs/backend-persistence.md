# Backend persistence and module boundaries

## Purpose

This document turns the brief and high-level architecture into implementation guidance for backend and shared-contract work. It is intentionally more specific than `ARCHITECTURE.md`, but it does not lock the project into one ORM or migration tool.

## Planned persistence direction

Implement a relational schema with strongly typed tables for core entities instead of the legacy generic document-plus-JSONB model. The rebuild should preserve document-oriented workflows in the product while enforcing the domain model with database constraints wherever practical.

## Persistence design goals

- Enforce the core work hierarchy in the database: program is required for projects, issues, and sprints.
- Preserve the two independent hierarchies from the brief: work hierarchy and time/planning hierarchy, joined at issues.
- Keep workspace tenancy explicit on all business tables.
- Make soft delete the normal delete path.
- Keep approval metadata consistent across approval-capable entities.
- Support a uniform audit trail and activity feed without returning to a generic document table.
- Make API-facing reads easy to shape without hiding critical invariants in application code alone.

## Canonical table groups

### Identity and tenancy

- `workspaces`
- `users`
- `workspace_memberships`
- `people`

### Work planning

- `programs`
- `projects`
- `issues`
- `sprints`

### Weekly artifacts and status

- `weekly_plans`
- `weekly_retros`
- `weekly_reviews`
- `standups`

### Collaboration and knowledge

- `comments`
- `wiki_pages`
- `notifications`

### Audit and derived history

- `activity_entries`
- `audit_entries`

The exact physical schema may add join tables and lookup tables, but new feature work should fit into these groups rather than recreating a generic catch-all content model.

## Cross-cutting columns

Unless there is a clear reason not to, business entities should use the same baseline metadata columns.

### Required on most business tables

- `id`
- `workspace_id`
- `created_at`
- `created_by_person_id`
- `updated_at`
- `updated_by_person_id`
- `deleted_at` nullable
- `deleted_by_person_id` nullable
- `visibility`

### Notes

- `workspace_id` must be present even when it could be inferred through a parent relationship. This keeps tenancy filtering straightforward and auditable.
- `visibility` is an enum-like constrained value with exactly two states: `private` and `workspace`.
- `deleted_at` being non-null means the row is deleted for normal application reads.
- `deleted_by_person_id` is recommended whenever a user action performs the delete, because soft deletion without actor attribution weakens the audit story.

## Entity-specific persistence conventions

### Workspaces, users, memberships, and people

- `users` represent global login identities.
- `people` represent workspace-scoped directory profiles.
- A `person` may optionally reference a `user`, but `person` remains the local business actor used by assignments, approvals, comments, and authorship.
- `people.reports_to_person_id` is a self-reference within the same workspace.
- Person uniqueness checks should remain workspace-local.

### Programs

Programs are the required strategic root for all work.

Recommended fields beyond the baseline metadata:
- `name`
- `slug` or other stable route key if needed
- `description`
- `color`
- `emoji`
- RACI ownership fields

RACI should be modeled in a way that supports one responsible owner, one accountable owner when present, and multi-person consulted/informed sets. Two acceptable relational patterns are:
- explicit nullable foreign keys for single-value roles plus join tables for multi-value roles, or
- a normalized role-assignment table constrained by role type and cardinality rules.

If one pattern is chosen, use it consistently for both programs and projects.

### Projects

Projects belong to exactly one program.

Recommended fields beyond the baseline metadata:
- `program_id` required
- `name`
- `description`
- ICE fields: `impact`, `confidence`, `ease`
- ownership/RACI fields
- project-specific approval metadata for plan and retro flows

Constraint expectations:
- project cannot exist without a program
- project workspace must equal program workspace
- project soft deletion must not physically remove related issue history

### Issues

Issues are the join point between work and time planning.

Recommended fields beyond the baseline metadata:
- `program_id` required
- `project_id` nullable
- `sprint_id` nullable
- `assignee_person_id` nullable
- `title`
- `description`
- `state`
- `priority`
- `estimate`
- `due_at` or `due_date`
- `rejection_reason` nullable
- parent/child linkage fields if sub-issue behavior is implemented in this rebuild phase

Constraint expectations:
- issue must always have a program
- issue may have no project and no sprint
- if `project_id` is present, the issue's `program_id` must equal the project's program
- if `sprint_id` is present, the sprint's `program_id` must equal the issue program
- `assignee_person_id`, when present, must reference a person in the same workspace

This is a critical place to prefer database constraints over application-only checks where feasible.

### Sprints

Sprints are thin per-program time containers, not person-owned records.

Recommended fields beyond the baseline metadata:
- `program_id` required
- `name`
- `sprint_number`
- `status`
- `starts_at`
- `ends_at`

Constraint expectations:
- sprint belongs to exactly one program
- sprint workspace must equal program workspace
- uniqueness should prevent duplicate sprint numbers within the same program if numbered sprints are used

### Weekly plans, retros, and reviews

These are separate typed tables, not rows in one polymorphic content table.

Common required fields beyond baseline metadata:
- `person_id`
- `sprint_id`
- rich text or document content fields

Type-specific guidance:
- `weekly_plans`: `success_criteria`, `confidence_percent`, approval metadata
- `weekly_retros`: retrospective content, optional approval metadata only if the product flow needs it for this phase
- `weekly_reviews`: `plan_validated`, `rating`, review content

Constraint expectations:
- unique per `workspace_id + person_id + sprint_id` within each table
- referenced person and sprint must belong to the same workspace
- because sprint belongs to a program, these records inherit program context through the sprint rather than duplicating `program_id` unless query patterns clearly justify duplication

### Standups

Standups are daily per-person entries with optional sprint association.

Recommended fields:
- `person_id` required
- `sprint_id` nullable
- `entry_date`
- content fields for status/update text

### Wiki pages

Wiki pages remain first-class typed records even if the UI feels document-oriented.

Recommended fields:
- `title`
- `slug` if routing needs it
- rich text content fields

### Comments

Comments are attachable to many entity types, but do not reintroduce a fully generic document architecture.

Preferred pattern:
- one `comments` table with threaded structure and an explicit target discriminator plus target id, or
- a small set of join tables if stronger relational enforcement is required for early phases

Minimum comment fields:
- `author_person_id`
- `parent_comment_id` nullable
- target reference fields
- content

If using a target discriminator, validate target existence in application code and capture target details in audit entries for traceability.

## Soft-delete conventions

Soft delete is mandatory for normal delete flows.

### Standard behavior

- A delete operation sets `deleted_at` and, when known, `deleted_by_person_id`.
- Normal list/get queries exclude soft-deleted rows by default.
- Restore operations clear delete metadata and emit audit/activity entries.
- Foreign keys should generally continue to reference soft-deleted parents so historical records remain attributable.

### Query conventions

- Default repositories and endpoint handlers should implicitly apply `deleted_at IS NULL`.
- Admin or audit endpoints may opt into including deleted rows explicitly.
- Uniqueness constraints that should ignore deleted rows should use partial unique indexes where the database supports them.

### Cascading behavior

Soft delete should not silently hard-delete descendants.

Preferred approach:
- allow parent rows to be soft-deleted while child rows remain historically present and query-filtered by their own delete state
- handle any product-level cascade warning in application logic
- record explicit audit events for each user-visible delete action rather than inferring cascades later

## Visibility conventions

Visibility is required on every user-authored or user-viewable business entity unless the entity is purely internal infrastructure.

### Allowed values

- `private`
- `workspace`

### Semantics

- `private`: creator-only in the brief's baseline model
- `workspace`: visible to all workspace members

### Implementation guidance

- Store visibility directly on the entity row, not in a side table unless there is a proven need.
- Default values may vary by entity, but the API contract must expose the actual stored value and allow toggling where the product requires it.
- Authorization logic should treat visibility as an additional filter after workspace membership checks.

## Approval metadata conventions

Approval-capable entities must use the same conceptual model even if the physical columns differ slightly by entity.

### Canonical approval states

- `pending`
- `approved`
- `changed_since_approved`
- `changes_requested`

Do not collapse this into a boolean `is_approved` field.

### Required approval metadata

For each approval-capable approval stream, persist:
- state
- approver person id
- approved timestamp
- approved version
- optional change-request note or rejection/change-request reason when relevant

### Version handling

The system needs a stable notion of version for approval.

Recommended pattern:
- maintain an integer revision/version column on approval-capable entities
- increment it on every user-authored content change
- set `approved_version` to the current version at approval time
- if content later changes and current version exceeds approved version, transition to `changed_since_approved`

This versioning rule should be centralized in service logic so every approval-capable entity behaves the same way.

### Multi-stream approvals

Some entities, especially projects, may have more than one approval flow such as plan approval and retro approval. Model these as separate approval metadata groups rather than one overloaded approval state field.

Examples:
- `plan_approval_state`, `plan_approved_by_person_id`, `plan_approved_at`, `plan_approved_version`
- `retro_approval_state`, `retro_approved_by_person_id`, `retro_approved_at`, `retro_approved_version`

If an abstraction is introduced for approval metadata, keep the API contract explicit so clients do not need dynamic field discovery.

## Audit trail strategy

Audit and history are required product behavior, not optional diagnostics.

### Two related but distinct records

Use both of the following concepts:

- `audit_entries`: immutable, compliance-oriented change log with actor, target, operation, and before/after details as appropriate
- `activity_entries`: user-facing feed records optimized for display and notifications

They may be written in the same transaction, but they serve different consumers.

### Audit entry minimum fields

- `id`
- `workspace_id`
- `actor_person_id` nullable for system actions
- `target_type`
- `target_id`
- `event_type`
- `occurred_at`
- structured change payload
- request or correlation id if available

### Event types to capture

At minimum:
- create
- update
- delete
- restore
- assign/unassign
- state transition
- approval granted
- changes requested
- visibility changed
- relationship changed such as issue moved between project/sprint associations

### Change payload guidance

A diff-like payload is preferred over storing full snapshots for every event, but the payload must be rich enough to explain user-visible changes. For destructive or structurally important transitions, include before and after identifiers for relationships.

### Authoritative source rule

Audit entries are append-only and should not be edited to match later state. Corrections should be additional events.

## Backend module boundaries

The module split from `ARCHITECTURE.md` remains correct; this section clarifies ownership.

- `auth/` — authentication, sessions, membership checks
- `workspaces/` — workspace lifecycle and membership administration
- `people/` — person directory, reporting relationships, person-user linkage
- `programs/` — programs plus RACI ownership persistence rules
- `projects/` — projects, ICE fields, project approval flows
- `issues/` — issue CRUD, state transitions, project/sprint links, assignment
- `sprints/` — per-program sprint lifecycle
- `weekly-artifacts/` — plans, retros, reviews, approval workflows where applicable
- `comments/` — threaded comments and attachment targets
- `search/` — full-text and structured retrieval
- `activity/` — user-facing feed composition
- `notifications/` — proactive and realtime notifications
- `history/` — audit trail reads and shared audit writing helpers

## Shared-contract expectations

When shared types and API DTOs are introduced, they should reflect these persistence truths.

- Prefer explicit DTOs per entity and operation.
- Do not expose raw database field names if the API naming convention differs, but keep semantics one-to-one.
- Represent approval state as a string union/enum, not boolean flags.
- Represent visibility as a string union/enum with only `private` and `workspace`.
- Include soft-delete fields in admin/history DTOs only when those endpoints intentionally expose deleted records.

## Open implementation choices that remain intentionally undecided

These choices should be made during implementation, but they must not violate the conventions above.

- ORM/query builder choice
- exact migration tooling
- exact rich-text storage format
- whether comments use a discriminator target model or typed join tables
- whether RACI uses separate join tables per entity or a shared normalized ownership table

## Non-goals for early implementation

- Recreating the legacy generic document-plus-association persistence model
- Building arbitrary ACLs beyond the required `private` / `workspace` visibility model
- Encoding business invariants only in frontend code
