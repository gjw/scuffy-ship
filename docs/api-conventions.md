# API contract conventions

## Purpose

This document defines the backend API contract conventions that implementation work should follow across `api/` and `shared/`. It complements `docs/backend-persistence.md` by describing how persistence rules should appear at the API boundary.

## Design goals

- Keep contracts explicit and predictable for frontend implementers.
- Mirror the domain invariants from the brief rather than hiding them in ad hoc endpoint behavior.
- Standardize naming, mutation semantics, and error handling early so feature modules do not drift.
- Make shared TypeScript contracts in `shared/` the source of truth for request and response shapes.

## General contract style

### Transport and shape

- Use JSON request and response bodies for normal application endpoints.
- Use resource-oriented endpoints grouped by bounded context.
- Return explicit typed objects, not loosely structured property bags.
- Validate all request bodies, params, and query inputs at the API boundary before reaching business logic.

### Naming

- API fields should use `camelCase`.
- Path segments should be plural nouns for collections.
- IDs exposed at the API layer should use the `<entity>Id` naming pattern in payloads.
- Enums exposed to clients should be lower_snake_case strings only when they represent established domain states from the brief; otherwise prefer a consistent lower-case token style and use it uniformly.

Because the brief already names issue states like `in_progress` and approval states like `changed_since_approved`, preserve those exact tokens rather than renaming them for stylistic reasons.

## Resource families

Recommended top-level route families:

- `/auth`
- `/workspaces`
- `/people`
- `/programs`
- `/projects`
- `/issues`
- `/sprints`
- `/weekly-plans`
- `/weekly-retros`
- `/weekly-reviews`
- `/standups`
- `/comments`
- `/wiki-pages`
- `/search`
- `/activity`
- `/history`
- `/notifications`

Exact nesting may vary, but route design should not obscure the required program/project/issue/sprint relationships.

## Entity payload conventions

### Baseline response fields

Most entity responses should expose these fields unless the endpoint is intentionally minimal:

- `id`
- `workspaceId`
- `createdAt`
- `createdByPersonId`
- `updatedAt`
- `updatedByPersonId`
- `visibility`

Delete metadata is omitted from normal read endpoints unless the endpoint explicitly includes deleted records.

### Relationship fields

Use direct relationship ids in base DTOs:

- `programId`
- `projectId`
- `sprintId`
- `assigneePersonId`
- `reportsToPersonId`

Expanded nested objects are allowed in detail endpoints, but the id fields should remain present so clients can update caches predictably.

### Nullability

- Use `null`, not omission, for present-but-empty optional relationships in responses.
- For create/update inputs, optional fields may be omitted to mean "leave unchanged" or "not supplied", while explicit `null` means clear the relationship if clearing is allowed.
- Document clearing semantics per endpoint and keep them consistent.

## Create and update semantics

### Create

- Create endpoints should require all fields needed to satisfy domain invariants.
- Server-generated metadata such as ids, timestamps, actor fields, delete metadata, and approval transition timestamps must not be client-supplied.

### Update

Prefer one of these patterns and apply it consistently within a module:
- `PATCH` with partial update payloads, or
- action-specific mutation endpoints when the transition has domain semantics beyond field replacement

Recommended split:
- use `PATCH` for straightforward editable fields
- use action endpoints for state transitions, approvals, restore, assignment, and visibility toggles when those operations require side effects or audit specificity

Examples:
- `PATCH /issues/:issueId`
- `POST /issues/:issueId/assign`
- `POST /issues/:issueId/unassign`
- `POST /issues/:issueId/transition-state`
- `POST /weekly-plans/:weeklyPlanId/approve`
- `POST /weekly-plans/:weeklyPlanId/request-changes`
- `POST /projects/:projectId/restore`

This keeps business-important events explicit in audit trails and easier to authorize.

## Soft-delete API conventions

### Delete operations

- User-facing delete endpoints perform soft delete.
- Successful delete responses should either return the updated resource summary or a typed acknowledgement containing the deleted id and `deletedAt`.
- Hard delete should not be part of standard application endpoints.

### Read operations

- Normal collection and detail reads exclude soft-deleted rows.
- If an endpoint can include deleted records, make this opt-in with an explicit filter such as `includeDeleted=true`, typically only on admin/history endpoints.

### Restore

- Restoring a deleted row should be a first-class action endpoint.
- Restore must emit audit and activity entries just like delete.

## Visibility API conventions

### Field representation

Expose visibility as:
- `private`
- `workspace`

Do not expose derived booleans like `isPrivate` as the primary contract.

### Mutation

Visibility may be updated either through `PATCH` or a dedicated action endpoint, but the response must return the canonical `visibility` field.

### Authorization behavior

Visibility checks happen after workspace membership and role validation.
- clients should receive ordinary not-found or forbidden behavior according to the product's chosen security posture
- avoid exposing whether a private record exists to unauthorized users unless admin/history requirements explicitly need that distinction

## Approval API conventions

Approval-capable entities must expose approval state and metadata explicitly.

### Canonical approval shape

Where an entity has one approval stream, expose a nested object like:

```ts
{
  approval: {
    state: 'pending' | 'approved' | 'changed_since_approved' | 'changes_requested';
    approverPersonId: string | null;
    approvedAt: string | null;
    approvedVersion: number | null;
    changeRequestReason: string | null;
  };
}
```

Where an entity has multiple approval streams, use named objects rather than ambiguous shared fields:

```ts
{
  planApproval: { ... };
  retroApproval: { ... };
}
```

### Mutation endpoints

Approval operations should be action endpoints, not free-form field updates.

Recommended actions:
- approve
- request changes
- reset to pending, only if the business flow truly needs it

### Changed-since-approved behavior

Clients should never have to compute this themselves from version fields alone. The API response should already surface the current approval state after each mutation.

## Audit and history API conventions

### History endpoints

Expose per-entity history through a dedicated route family or nested history endpoints.

Examples:
- `GET /history/issues/:issueId`
- `GET /issues/:issueId/history`

Pick one style and use it consistently.

### History payload shape

A history entry should expose:
- actor summary
- event type
- occurred timestamp
- target summary
- structured change summary suitable for UI rendering

Do not leak raw internal diff formats if they are not stable enough for UI use. Map them into an explicit DTO.

## List endpoint conventions

### Common filters

List endpoints should accept typed filters relevant to the entity. Common examples:
- `programId`
- `projectId`
- `sprintId`
- `assigneePersonId`
- `state`
- `priority`
- `visibility`
- search text

### Pagination

Use one pagination style consistently across the API.

Preferred default for rebuild simplicity:
- offset/limit or cursor-based pagination are both acceptable
- whichever is chosen must be represented explicitly in shared DTOs and reused across resource modules

### Sorting

Support explicit sort fields only where they are stable and indexed enough to rely on. Avoid silent magical server ordering beyond a documented default.

## Error conventions

### Response shape

Use a typed error envelope for non-2xx responses.

Recommended shape:

```ts
{
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
```

### Error categories

At minimum, define stable codes for:
- validation failure
- authentication required
- forbidden
- not found
- conflict
- invariant violation
- rate limited if applicable
- internal error

### Domain conflicts

Use conflict-style errors for invariant violations such as:
- assigning an issue to a project in a different program
- creating a duplicate weekly plan for the same person and sprint
- transitioning an entity into an invalid state

## Search and expansion conventions

- Keep base entity endpoints predictable; avoid overloading them with uncontrolled ad hoc expansions.
- If expansion is supported, use explicit query params and explicit DTO variants.
- Full-text search should have dedicated endpoints rather than being hidden in every list route.

## Realtime alignment

If an API mutation triggers notifications or subscriptions, the HTTP response should still be authoritative and complete enough for the initiating client. Realtime events complement the API; they do not replace mutation responses.

## Shared package expectations

Shared contracts under `shared/src/api/` should define:
- request DTOs
- response DTOs
- query/filter DTOs
- enum/string-union schemas
- paginated result wrappers if pagination is standardized

Shared domain types under `shared/src/domain/` should define reusable entity concepts, but endpoint-specific response shaping should live in API contracts rather than bloating domain models.

## Recommended defaults for ambiguous cases

To reduce drift before implementation fills in details, default to the following unless a module has a documented reason not to:

- normal detail/list endpoints exclude deleted records
- response payloads include relationship ids even when nested summaries are also present
- `null` is used for empty optional relationships in responses
- approval operations use dedicated action endpoints
- visibility is represented as a single `visibility` field with `private | workspace`
- history is read through dedicated history routes rather than mixed into every detail response
