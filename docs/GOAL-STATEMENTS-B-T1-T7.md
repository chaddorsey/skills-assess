# GOAL — plan 007, Goal B: T1 → (T3 · T4) → T5 → T7 → T6 if open

On the wildfire page, pose an approved statement, record the student's agree, disagree or wonder with its cited run, and derive per-idea learner state from the record, with no score or verdict.

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, no remote. Work only in worktree `~/.hazbot-worktrees/statements`, branch `statements`. Never edit or commit anywhere else. Precondition, checked from disk, else bail out: `node scripts/pedagogy-review-read.mjs` exits 0 and `docs/pedagogy/store/approved-statements.json` then exists.

**Read before starting:** `docs/plans/2026-12-01-007-feat-statements-and-idea-state-wildfire-plan.md`, "Approval and amendments", then "Start here". The plan governs; where the two differ, the plan wins. Amendments 8 and 12 hold the counts, file names, the statement T3 poses and the end-to-end run rules.

**Discipline:** Fable 5.2 orchestrates; models per unit as amendment 7. The orchestrator runs each metric itself before ticking a box, and reads the T3 and T5 diffs. Each unit writes `docs/completion/T<n>.md` with a "Not verified" section and commits, with path-scoped `git add`. If `main` has moved, `git merge main` first.

**Completion metrics**
- **T1:** `node scripts/pedagogy-statements-table.mjs` run twice leaves `packages/contracts/src/statements/wildfire.ts` with identical bytes; a test fails if any statement in it is not `approve` or `edit` in `approved-statements.json`; `ENGINE_TARGET_IDS` has one `idea` id per table row.
- **T3:** `apps/activity/e2e/statement.spec.ts`, on A2P5 with `engine=causal`, passes three times as amendment 4 says. It follows amendment 11's sequence with amendment 12's statement; the record then holds the posing and two answers in order, and no `operate` action. A unit test covers the card with no completed run.
- **T4:** the no-score test covers `ideas` and passes; replaying T3's fixture yields a literal expected `ideas` value; a test shows a merge across pages keeps the list.
- **T5:** replaying the E9 replay fixture twice chooses the same statements at the same seqs; tests show none posed while a run is open, none before the first completed run, none whose `tested_by` is `none_possible` here, and at most one per page visit.
- **T7:** the inspector spec shows T3's fixture's ideas with their seqs.
- **T6:** only if `git grep -q '"showSigns"' main -- packages/contracts/src/actions.ts` succeeds; otherwise `docs/completion/T6.md` says "not started, gate closed".
- **On the final commit:** gate A, with no failure and counts not below amendment 12's; gate B's twelve specs (amendment 3), each run as amendment 8 says; gate C; `node scripts/pedagogy-check.mjs` exits 0; a test over the fixtures finds no `operate` action.

**Boundaries — do not**
- Show wording that is not `approve` or `edit` in `approved-statements.json`, or edit that file or the filled sheet.
- Mark a response right or wrong, or put a verdict or number on a node.
- Operate the simulation, or let anything of ours press a control.
- Change flood or Connected Bio behaviour, `packages/stage/`, `docs/design/family/`, or plan 006's stores.
- Call a model API, push, deploy, copy student data in, or stop a server on another session's port (amendment 8).

**Bail out and report — do not decide:** four or more of the six A2P5 statements are `drop`; amendment 12 names no statement T3 can pose; a response cannot cite a run without reshaping existing thinking entries; a unit needs Hazbot to operate the simulation; an existing test passes only with a changed expected value; an existing fixture's bytes change; any spending.

Anything else that fails: diagnose it, write the command and its output in the unit's completion note, and go on to the next unit not depending on it. An honest failure is that note, never a loosened metric.
