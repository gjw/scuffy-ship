# Early submission ops proof

## Purpose

This note packages the two operational artifacts requested for the Thursday submission:

- an auditable proof trail showing the Scout/Tower/Trench/Warden workflow is real in this workspace
- explicit repo-access instructions for publishing the current Ship rebuild and adjacent Scuffy session evidence to GitHub

It is intentionally narrow. It does not try to replace the comparative writeup in `CODEAGENT.md` or the runnable product proof in `docs/early-submission-evidence.md`.

## Multi-agent proof artifact

### Claim

The current workspace contains durable evidence of a role-specialized agent pipeline rather than a single undifferentiated coding transcript.

### Primary artifact set

- `dashboard.html`
- `.scuffy/sessions/`
- `.beads/issues.jsonl`
- `CODEAGENT.md`

### What each artifact proves

| Artifact | Proof value |
| --- | --- |
| `dashboard.html` | visible role legend, session timeline, and outcome summaries |
| `.scuffy/sessions/` | raw persisted session logs with tool calls, bead claims, escalations, and finishes |
| `.beads/issues.jsonl` | auditable bead lifecycle state, including current closed-count evidence |
| `CODEAGENT.md` | narrative interpretation tying the raw artifacts to the comparative-analysis claim |

### Concrete evidence already present

#### Role legend in dashboard

`dashboard.html` includes explicit legend entries for all four workflow roles:

- Trench
- Scout
- Tower
- Warden

The legend appears in the timeline section near the `Bead Progress` header and is directly searchable in the HTML.

#### Distinct role traces in session outputs

The persisted session store under `.scuffy/sessions/` contains raw JSONL session logs, including examples of:

- Trench implementation sessions that start by claiming a bead and proceed to code/test actions
- Tower replanning sessions that split oversized beads into smaller follow-up work
- Warden audit sessions that produce findings and create follow-up beads
- Scout-related evidence visible in the dashboard/session record set used to generate the timeline

Representative examples visible from current repo artifacts:

| Role | Evidence |
| --- | --- |
| Scout | `dashboard.html` timeline rows and legend entries reference Scout sessions such as `ship-1hh` and `ship-1n0` |
| Tower | `.scuffy/sessions/01914373-2b6f-4857-840f-b8bfc7068c22.jsonl` starts a bead-splitting session for `ship-rebuild-2ux` |
| Trench | `.scuffy/sessions/04b76c9f-8496-4e0a-bba9-5885203e9de8.jsonl` shows an emergency implementation session claiming `ship-rebuild-2rx` |
| Warden | `dashboard.html` records a Warden audit finding that created follow-up beads `ship-1t3` and `ship-1tv` |

#### Coordination outcomes beyond simple success/fail

The dashboard also preserves workflow-specific outcomes that are hard to fake with a single clean transcript:

- `flag` events showing autonomous judgment calls
- `blocked` escalations when the system could not safely proceed
- `need_replan` and `bead_too_large` outcomes when work was split into smaller units
- Warden audit outcomes that generated new beads from quality review

This matters because it shows operational coordination behavior, not just final code diffs.

### Current bead-count proof

Current local ledger count from `.beads/issues.jsonl`:

```text
{
  "open": 75,
  "closed": 80,
  "in_progress": 2
}
closed 80
```

This exceeds the early-submission threshold of 50+ completed tasks and gives reviewers a concrete way to verify throughput.

### Minimal reviewer walkthrough

For a quick proof review, point reviewers to this sequence:

1. open `dashboard.html`
2. verify the legend includes Scout, Tower, Trench, and Warden
3. inspect the session/outcome table for `flag`, `blocked`, and audit-generated follow-up evidence
4. inspect `.scuffy/sessions/` for raw JSONL logs
5. inspect `.beads/issues.jsonl` or run the bead-count command to verify closed work volume

## GitHub repo-access artifact

### Current state

This workspace is git-backed, but no remote is currently configured:

```text
git remote -v
# no output
```

That means this repo can be prepared for GitHub publication immediately, but live GitHub links cannot be generated from this session alone.

### What should be published

Two publishable states matter for Thursday review:

1. the Ship rebuild repo state itself
2. the adjacent Scuffy proof artifacts already stored in this repo, especially:
   - `dashboard.html`
   - `.scuffy/sessions/`
   - `.beads/issues.jsonl`
   - `CODEAGENT.md`
   - `docs/early-submission-evidence.md`
   - `docs/early-submission-ops-proof.md`

### Recommended GitHub preparation checklist

From the repo root:

```bash
git status
git remote add origin <github-repo-url>
git push -u origin task/ship-n75-repo-access-proof
```

If Chair wants the submission branch merged before publishing, then merge normally and push the target branch instead.

### Suggested reviewer-facing links once pushed

After a remote exists, include links to:

- the branch or commit for the Ship rebuild submission snapshot
- `dashboard.html` in the repo tree
- `CODEAGENT.md`
- `docs/early-submission-evidence.md`
- `docs/early-submission-ops-proof.md`

### Suggested submission note text

Use wording close to this in the Thursday handoff:

> GitHub repo snapshot for the Ship rebuild is available at `<repo-url>` on branch/commit `<ref>`. Multi-agent proof artifacts are included directly in the repo: `dashboard.html`, `.scuffy/sessions/`, `.beads/issues.jsonl`, `CODEAGENT.md`, and the early-submission evidence docs under `docs/`.

## Verification commands

Run from the repo root.

### Bead-count verification

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; const lines=readFileSync('.beads/issues.jsonl','utf8').trim().split('\n').filter(Boolean); const counts=new Map(); for (const line of lines){const obj=JSON.parse(line); const key=obj.status ?? 'unknown'; counts.set(key,(counts.get(key)??0)+1);} console.log(JSON.stringify(Object.fromEntries(counts), null, 2)); console.log('closed', counts.get('closed') ?? 0);"
```

### Dashboard role verification

```bash
rg "Scout|Tower|Trench|Warden" dashboard.html
```

### Remote configuration check

```bash
git remote -v
```

## Relationship to other submission docs

- `docs/early-submission-evidence.md` covers runnable product proof
- `CODEAGENT.md` covers the comparative-analysis narrative
- `docs/early-submission-ops-proof.md` covers workflow-proof and GitHub-access operations
