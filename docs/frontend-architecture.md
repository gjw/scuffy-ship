# Frontend routing and view architecture

## Route map
- `/login`
- `/dashboard`
- `/issues`
- `/programs`
- `/projects`
- `/programs/:programId/sprints/:sprintId`
- `/my-week`
- `/team`
- `/people/:personId/issues`
- `/weekly-plans/:sprintId/:personId`
- `/weekly-reviews/:sprintId/:personId`
- `/admin`
- `/settings`
- `/search`

## Feature areas
- Auth and session bootstrap
- Dashboard and notifications
- Issues and detail views
- Programs, projects, and sprint planning views
- Team directory and person detail
- Weekly artifacts editor/review flows
- Workspace administration

## Frontend design notes
- Use shared DTOs from `@ship/shared` for request and response typing.
- Keep route-level loaders or data hooks close to each feature area.
- Realtime updates should feed notifications, approvals, assignments, and sprint lifecycle changes.
