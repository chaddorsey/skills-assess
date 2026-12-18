# GOAL — G0 → G1 → G2 → G3 → G4 → F1 → F1a → F2 (Plan 033)

Build Plan 033's offline guidance path for experimental Hazbot: passive observation, interaction history, opportunity detection, local selection under one shared coordinator, deterministic replay with a read-only inspector, and a recorded ForeverLearning exchange run through the same evidence and coordinator, nothing shown to a student, no network traffic.

**Code:** repo `/Users/chaddorsey/Dropbox/dev/hazbot`; work ONLY in the worktree `/Users/chaddorsey/.hazbot-worktrees/033-foreverlearning`, branch `feat/033-foreverlearning` (from `88eb099cc776`). **Venue:** local, offline. **Measured preconditions** (`docs/completion/033-D0.md`): typecheck exit 0 in `@hazbot/contracts`, `@hazbot/activity`, `@hazbot/reporting`; tests 55, 183 and 6277 passed.

**Read before starting:** `docs/plans/2026-12-17-033-goal-G0-F2.md`. It governs: reading order, the owner's decisions, rejected options and every metric in full. Where this statement and that document differ, the document wins.

**Discipline:** one unit at a time, in order; resume at the first unit with no `docs/completion/033-<unit>.md`. Commit by path, never `git add -A`, never push. Never loosen a metric. Fixtures are synthetic; expected decisions live in separate `*.expected.json` files. Each unit ends with its completion note committed.

**Completion metrics.** Every unit: the three typechecks exit 0; passed counts at least 55 / 183 / 6277; `git diff --name-only --diff-filter=MD 88eb099c -- '*.test.ts' '*.test.mjs' '*.spec.ts'` prints nothing; `EVIDENCE_KINDS` and `ACTION_TYPES` keep their lengths.
- **G0:** `node scripts/guidance-catalog.mjs --check` exits 0, and non-zero on each of five named mutations; two compiles give identical bytes; exactly four rules enabled (`inspect`, `isolate`, `cite`, `synthesize`); deliverable probes 0 of 147; all four `docs/design/guidance-v1/check*.mjs` exit 0.
- **G1:** `guidance/history.test.ts` passes its eight named cases; `evidence/export.test.ts` passes UNEDITED.
- **G2:** `guidance/off-vs-shadow.test.ts`: native `exportJsonl` byte-identical off versus shadow on Wildfire and Flood; `CANARY-LEARNER-TEXT-7f3a` absent from the journal.
- **G3:** `guidance/opportunities.test.ts` passes, including `wait:goal-uncertain`, `wait:drawer-only`, `wait:missing-evidence`.
- **G4:** fixtures resolve to exactly `pick:glance-graph-tab`, `wait:already-inspected`, `cancel:new-run`, `wait:alternative-representation`, `wait:goal-uncertain` (Wildfire, zero `openGraph`); `cancel:claim-revised`, `cancel:evidence-detached`, `cancel:editing` (Flood); one reservation with two eligible sources; `node scripts/guidance-replay.mjs <fixture>` identical on two runs; `e2e/guidance-inspector.spec.ts` passes on both simulations.
- **F1 / F1a:** `partner/project.test.ts` and `partner/directives.test.ts` pass; `no_reply` makes no reservation.
- **F2:** `partner/transport.test.ts` passes eight named fault tests with a counted `fetch` at 0; after any failure or silence, local picks for that opportunity equal 0.

**Boundaries — do not:** touch `main`, the main checkout, the owl work, or `deploy`; build G5/G6, student-visible guidance, the launcher, or D1–D3; use `model=` as the mode switch; add evidence kinds or action types; gate the partner route on a local teaching rule; commit `docs/design/guidance-v1/probes/`.

**Bail out and report — do not decide:** a need to edit a pre-existing test, change behavior with `guidance` off, or add a native kind or action; anything that would read `.dev.vars`, call ForeverLearning or Concord, spend money, push, publish or deploy (permitted network: `npm install ajv`, one schema fetch in F1); new student-facing words.

An honest failure is a metric left unmet with its command, output and diagnosis in that unit's note, and the remaining independent units still attempted.
