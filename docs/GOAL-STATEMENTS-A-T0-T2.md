# GOAL — plan 007, Goal A: (T0 · T2)

Put on disk the wildfire statement review sheet with its generator and reader (T0) and the `statement` entry kind in the evidence record (T2), so the owner can review the wording.

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, no remote. Work only in worktree `~/.hazbot-worktrees/statements`, branch `statements`. Never edit or commit in the main checkout or any other worktree. Precondition: the plan's `status:` line begins "approved by the owner".

**Read before starting:** `docs/plans/2026-12-01-007-feat-statements-and-idea-state-wildfire-plan.md`, "Approval and amendments", then "Start here". The plan governs; where the two differ, the plan wins. Amendment 8 holds the baseline counts and the end-to-end run rules used below.

**Discipline:** Fable 5.2 orchestrates; T0 goes to Sonnet 5.5 and T2 to Opus 5.5, in parallel. A subagent's report is a claim: the orchestrator runs each metric itself before ticking a box, and reads T2's diff. Each unit writes `docs/completion/T<n>.md` with a "Not verified" section and commits. Path-scoped `git add`.

**Completion metrics**
- **T0:**
  - `node scripts/pedagogy-review-sheet.mjs` run twice leaves `docs/pedagogy/review/wildfire-statements.md` with identical bytes.
  - The sheet has one row for each of the 53 wildfire statements in `docs/pedagogy/store/statements.json` (47 `ST-W`, 6 `ST-X`) and one ask-wording row per wildfire card in `scaffolds.json`; every decision cell is empty.
  - `node scripts/pedagogy-review-read.mjs` exits non-zero on that sheet and names the first blank row.
  - `scripts/pedagogy-review.test.mjs` passes: a filled test sheet is written to a temporary path with decision, edited wording, reviewer and date; a blank cell, an unknown decision and an edit with no wording are each rejected.
  - `docs/pedagogy/store/approved-statements.json` does not exist at the final commit.
- **T2:**
  - Contract tests cover the posed entry and the three answers, and reject agree or disagree with empty `evidence` and wonder with no `prediction`.
  - `fixtures/wildfire-model/evidence-statement.jsonl` (one statement posed, answered three ways) replays to identical record bytes on two runs.
  - A test reads the nine record fixtures amendment 8 lists through the reader with no error.
  - `grep -rl ST-TEST-1 apps packages --include='*.ts' --exclude-dir=node_modules` lists only `*.test.ts` files.
- **Both, on the final commit:**
  - `npx tsc --noEmit` exits 0 in the four packages.
  - `npx vitest run` in each: no failure, and passed counts not below amendment 8's baseline.
  - `npm run test:scripts`: no failure, count not below the baseline.
  - `node scripts/check-no-notify.mjs` and `node scripts/pedagogy-check.mjs` exit 0.
  - Gate C: `git diff --exit-code -- fixtures/wildfire-model` exits 0 after the fixture tests run with `HAZBOT_WRITE_FIXTURES=1`.
  - Specs `thinking`, `inspector` and `engine-smoke` each pass once, run as amendment 8 says.
  - `git diff 896b974 -- packages/stage docs/pedagogy/store` is empty.

**Boundaries — do not**
- Put any statement wording into code, or onto a page.
- Start any unit after T2, or write `approved-statements.json`.
- Edit `docs/pedagogy/store/*.json`, `packages/stage/`, or flood or Connected Bio behaviour.
- Change an existing test's expected value, or an existing fixture's bytes.
- Copy student data in, call a model API, push, deploy, or stop a server on port 5173, 5193, 5197 or 5198.

**Bail out and report — do not decide:** the `statement` entry cannot be added without changing how an existing entry kind is written or read; an existing test passes only with a changed expected value; `fixtures/wildfire-model` bytes change; any spending.

Anything else that fails: diagnose it, write the command and its output in the unit's completion note, and go on. An honest failure is that note, never a loosened metric.
