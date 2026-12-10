# GOAL — EC0 → (EC1·EC2) → (EC3·EC7) → EC4 → EC5 → (EC6·EC8) → (EC9·EC10) → EC11

Bring the Evolution Readiness curriculum into Hazbot by the wildfire and flood pattern: 21 pages in four investigations with central questions, open exploration on the two open models, and PROPOSED statements, claims, triads and scaffolding for fourth graders.

**Repo** `/Users/chaddorsey/.hazbot-worktrees/evo-curr`, branch `evolution-readiness-curriculum` (from `main` `30e055d`), no remote; plan 022's `evolution-readiness` (`ab23756`) merges in, one way. **Venue:** this machine. **Measured 2026-12-09 at `30e055d`:** tsc, `test:scripts`, `pedagogy-check` exit 0; `ab23756` merges cleanly; no curriculum export on disk.

**Read before starting:** `docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`, "Start here". The plan governs; where the two differ, it wins.

**Discipline**
- Fable 5.2 orchestrates, merges, ticks, does EC3, EC6, EC8; Opus 5.5 EC2, EC4, EC5, EC7, EC9, EC10; Sonnet 5.5 EC1; never a stronger model. Parenthesised units run in parallel, one worktree each.
- A subagent's report is a claim: re-run its tests before ticking.
- Each unit writes `docs/completion/023-<unit>.md`. Commit by path, never in `/Users/chaddorsey/Dropbox/dev/hazbot`.
- A needed decision is a best guess in plan section 5, never a question to the owner.
- Node gates tick a unit. Playwright only through `tools/e2e/run-queue.sh`: 2 background batches (EC9, EC11), never awaited.

**Completion metrics** (every unit: plan gates N, O, R1 exit 0; F, P where named)
- **EC0** merge `B0` has a parent at or after `ab23756`; `inputs/STATE.json` says `ABSENT` or `PRESENT`; replay sha1, H2 recorded.
- **EC1** `curriculum-provisional.json`: 10 activities, the plan's 21 pages; `er-curriculum-reconcile.test.mjs` passes, 0 skipped.
- **EC2** `pedagogy-reading.test.mjs` passes; `pedagogy-check --list`: `30e055d`'s 21 lines unchanged plus an `-evo.json` line, all `ok`.
- **EC3** `coverage.test.ts` passes (each page in ≥ 2 statements; ≤ 56); `pedagogy-reading.mjs` exits 0 at 25 words, mean 4.74.
- **EC7** `fold.test.ts` passes on plan 022's 3 fixtures UNEDITED; ≥ 21 streams.
- **EC4** every row of `proposed-statements-evo.json`: `proposed`, reviewer `Claude Opus 5.5`, no `fail`, 0 `approve`.
- **EC5** `paths.test.ts` passes for 21 pages; gate P equals EC0's.
- **EC6** `sign-fit.test.ts` passes; G13 names `triads-evo.json`.
- **EC8** `wording-cover.test.ts` passes; every row `draft`.
- **EC9** adapter lists 45 pages; `er-situations-reader.test.ts` passes for 21; 5 `ec-*` specs submitted.
- **EC10** extractor tests pass on 21 streams.
- **EC11** `er-review-page.test.mjs` passes; `023-FINAL.md` says `QUEUE: PASSED`, or `QUEUE: OPEN` with the queue's summary file; either closes the goal.
- Wording quality is not a metric.

**Boundaries — do not**
- Push, add a remote, open issues, PRs or comments, run `gh` against `concord-consortium`, request any `concord.org` or `concordqa.org` host.
- Merge into `main` or `evolution-readiness`; edit plan 022's files beyond plan section 6.3, shared code beyond section 7.
- Change wildfire, flood, Connected Bio or Lab statements, tables or fixtures; the engine's shared rules.
- Mark anything approved by the owner; show content without `drafts=1`.

**Bail out and report — do not decide**
- The replay sha1, H2 or another curriculum's bytes move and a revert does not restore them.
- A unit passes only by an unnamed edit to plan 022's files or shared runtime code.
- Wildfire's, flood's or Lab's product shape would change.
- Anything would cost money or contact Concord.

Plan 022 unfinished, inputs absent or a queue that never frees is recorded, not a failure. Anything else that fails is diagnosed in the unit's note; work continues. An honest failure is a written reason with evidence, never a loosened metric.
