# GOAL — plan 010, goal two: C3 → C4 → C5 → (C6 · C8) → C9

Build the layer that reads wildfire and flood records, gathers evidence per indicator of two frameworks, weighs it into automatic critical thinking levels with their evidence, and shows a teacher both.

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, no remote. Work only in worktree `~/.hazbot-worktrees/reporting`, branch `reporting`. Commit nowhere else. Preconditions, from disk, else bail out: C0, C1, C2 and C12 are ticked in the plan; `docs/completion/C1.md` has a heading "The owner's review".

**Read before starting:** `docs/plans/2026-12-01-010-feat-critical-thinking-evidence-and-reporting-layer-plan.md`, "Approval and rulings" (it wins over the draft below it), the documents it names, and `docs/completion/C0.md` to `C2.md`. The plan governs; where the two differ, the plan wins.

**Discipline:** Fable 5.2 orchestrates, hands unit work to less expensive models, runs each metric itself before ticking a box, and reads every diff that can change a rating. Each unit writes `docs/completion/C<n>.md` with a "Not verified" section and commits (path-scoped `git add`).

**Completion metrics**
- **C3:** `npx tsc --noEmit` exits 0 in five packages; a test fails if `packages/reporting/src` imports from `apps/`; every indicator has a framework id; a test builds one report from a wildfire and a flood record and lists both under one learner in time order.
- **C4:** each descriptor has a test where it fires and one where it does not; extractors run twice over `fixtures/wildfire-model/evidence-statement.jsonl`, `fixtures/wildfire-model/engine/*.jsonl` and `fixtures/flooding-model/runs-*.jsonl` give identical bytes; no descriptor reads a thinking entry's or a prediction's text (a test); no descriptor name contains `fair`, `confounded` or a word design rule 4 forbids.
- **C5:** every rating names an item id, a rule id and a rule set version; tests show: two versions never share a timeline; a packet whose items are all prompted or told is never rated above the first level; one holding only pairs of runs differing in one variable is never rated above Analyzing; adding a run never lowers a rating; `no-opportunity` comes from the activity's statement table and pages alone; no systems-profile entry has a level.
- **C6:** the built request holds no session id and no text the packet does not cite; a result with no justification is rejected; no network request is made.
- **C8:** the replay over the repository's record fixtures gives identical output twice; counts are in `C8.md`.
- **C9:** an end-to-end test drives two wildfire pages, builds a report and both pages, and finds each rating's evidence linked to sequence numbers present in the records.
- **On the final commit:** Vitest in the four existing packages passes at least 42, 29, 109 and 1211; `npm run test:scripts` at least 75; `node scripts/pedagogy-check.mjs` and `node scripts/check-no-notify.mjs` exit 0; plan 007's no-score test passes unedited; `git diff e152aa7 -- fixtures packages/stage` is empty.

**Boundaries — do not**
- Put a rating in the learner state, the record, the engine or the page; show a student anything.
- Change a Carnegie–ETS descriptor, level the systems profile, or merge the two frameworks.
- Call a model, spend money, or send a record anywhere (C7 is not here).
- Derive runs or facts for flood, or build anything for Connected Bio.
- Copy student data in, or replay anything but this repository's records.

**Bail out and report — do not decide:** a rating cannot be traced to the record; a rule needs a threshold neither the progression nor the plan gives; flood's records yield no evidence item; an existing test passes only with a changed expected value; any spending.

Anything else that fails: diagnose it, write it up in the unit's completion note, and go on. An honest failure is that note, not a loosened metric.
