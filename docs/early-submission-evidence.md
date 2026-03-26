# Early submission evidence

## Scope

This note captures minimal, concrete evidence that the Ship rebuild is real, active, and runnable for the Thursday early submission. It focuses on three proof points from the current repo state:

- rebuild progress is substantial and auditable in Beads state
- the backend has a working entrypoint and health endpoint
- the frontend has a real app shell with seeded feature views covering core navigation

For the adjacent workflow-proof and GitHub publication checklist, see `docs/early-submission-ops-proof.md`.

## Rebuild progress evidence

### Bead closure count

The local Beads ledger currently shows 79 closed beads, which exceeds the early-submission requirement to demonstrate 50+ completed rebuild tasks.

Verification command:

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; const lines=readFileSync('.beads/issues.jsonl','utf8').trim().split('\n').filter(Boolean); const counts=new Map(); for (const line of lines){const obj=JSON.parse(line); const key=obj.status ?? 'unknown'; counts.set(key,(counts.get(key)??0)+1);} console.log(JSON.stringify(Object.fromEntries(counts), null, 2)); console.log('closed', counts.get('closed') ?? 0);"
```

Observed result during this pass:

```text
{
  "open": 76,
  "closed": 79,
  "in_progress": 2
}
closed 79
```

Why this matters:

- the rebuild is not a stub or slideware repo
- the work is split into auditable implementation beads
- progress can be shown with repo-local evidence instead of a manual tally

## Backend runnable proof

### Entrypoint

The backend starts from `api/src/main.ts`, which wires config, dependencies, the API app, and a Node server.

Key behavior visible in source:

- loads config via `loadConfig()`
- creates default dependencies via `createDefaultDependencies(config)`
- builds the app via `createApiApp(dependencies)`
- starts the server via `createNodeServer(app)`
- prints the listen URL and registered routes on startup

### Local verification

Run:

```bash
PORT=4010 HOST=127.0.0.1 npm run dev -w api
```

Expected startup output includes:

```text
Ship API listening on http://127.0.0.1:4010
Registered routes: GET /health, GET /issues, POST /issues, GET /issues/:issueId, PUT /issues/:issueId, GET /programs, GET /sprints, POST /sprints, GET /sprints/:sprintId, PUT /sprints/:sprintId, POST /sprints/:sprintId/status, GET /sprints/:sprintId/issues, GET /sprints/:sprintId/standups, GET /weekly-plans, POST /weekly-plans, GET /weekly-plans/:weeklyPlanId, POST /weekly-plans/:weeklyPlanId/approval, GET /weekly-retros, POST /weekly-retros, GET /weekly-retros/:weeklyRetroId, GET /weekly-reviews, POST /weekly-reviews, GET /weekly-reviews/:weeklyReviewId, GET /sprints/:sprintId/standups/:standupId, GET /team, GET /people/:personId, GET /people/:personId/issues, GET /my-week, GET /notifications
```

In a second terminal, verify the health endpoint:

```bash
curl http://127.0.0.1:4010/health
```

Observed response during this pass:

```json
{
  "status": "ok",
  "visibility": "workspace",
  "checkedAt": "2026-03-26T23:22:50.158Z",
  "environment": "development",
  "services": {
    "config": {
      "kind": "static-config",
      "description": "API config loaded for 127.0.0.1:4010 (development).",
      "present": true,
      "status": "ok"
    },
    "persistence": {
      "kind": "memory",
      "description": "In-memory auth/session/workspace/planning persistence for app integration.",
      "present": true,
      "status": "ok"
    },
    "auth": {
      "kind": "memory",
      "description": "In-memory authentication, session lifecycle, and workspace access boundary.",
      "present": true,
      "status": "ok"
    },
    "realtime": {
      "kind": "noop",
      "description": "Noop realtime adapter used until realtime event transport is implemented.",
      "present": true,
      "status": "ok"
    }
  }
}
```

Why this matters:

- the backend is executable now, not just typed or scaffolded
- it exposes a concrete health route for demo and verification
- it already registers work-management routes beyond health alone

## Frontend shell proof

### App shell and routing

The frontend uses a real React app shell in `web/src/app/App.tsx` and `web/src/app/AppShell.tsx`.

Current shell characteristics:

- hash-based route resolution from `window.location.hash`
- route switching with exhaustive TypeScript handling
- a persistent sidebar navigation labeled `Ship`
- route counts separated into workspace and private surfaces
- route metadata rendered in the main header

### Seeded route inventory

`web/src/app/routes.ts` currently defines these top-level routes:

- `/login`
- `/dashboard`
- `/issues`
- `/programs`
- `/projects`
- `/my-week`
- `/team`
- `/weekly-artifacts`
- `/admin`
- `/settings`
- `/search`

This gives the frontend 11 navigable top-level views already wired into the shell.

### Seeded feature data evidence

The frontend is not empty chrome. It contains seeded data and route-level views for core product areas, including:

- dashboard summaries from seeded sprint and activity records
- issue, program, and project views based on shared seeded work data
- team and weekly artifact views
- personal weekly execution and approval context

Concrete source-level indicators include:

- `web/src/features/dashboard/DashboardPage.tsx` renders "Weekly aggregation across seeded sprint records"
- `web/src/features/work/workData.ts` contains seeded programs, projects, and issues
- `web/src/features/work/weeklyArtifactsData.ts` contains seeded weekly artifact and approval data
- `web/src/app/App.test.tsx` asserts seeded program and project data exists

### Test-backed verification

Frontend verification command:

```bash
npm run test -w web
```

Observed result during this pass:

```text
Test Files  5 passed (5)
Tests       18 passed (18)
```

Why this matters:

- the frontend shell is implemented, not just planned
- core navigation and route surfaces are present now
- seeded views make the rebuild demonstrable without waiting for full API integration or polish

## Suggested demo sequence

For an early submission, the fastest runnable proof is:

1. show the bead ledger count proving 50+ completed rebuild tasks
2. start the API locally with `npm run dev -w api`
3. hit `/health` to prove the server is live
4. open the web app shell and click through the seeded route surfaces
5. optionally reference the passing frontend test suite as a compact verification artifact

## Commands summary

Run from the repo root.

### Quality checks

```bash
npm run typecheck
npm run lint
npm run test
```

### Backend run

```bash
PORT=4010 HOST=127.0.0.1 npm run dev -w api
curl http://127.0.0.1:4010/health
```

### Bead progress count

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; const lines=readFileSync('.beads/issues.jsonl','utf8').trim().split('\n').filter(Boolean); const counts=new Map(); for (const line of lines){const obj=JSON.parse(line); const key=obj.status ?? 'unknown'; counts.set(key,(counts.get(key)??0)+1);} console.log(JSON.stringify(Object.fromEntries(counts), null, 2)); console.log('closed', counts.get('closed') ?? 0);"
```
