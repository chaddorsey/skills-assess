# GOAL — V0 → V1 → V2 → (V3·V4) → V5 → V6 → V7 → V8 → V9

On the wildfire page with `engine=causal`, let a student save a run or a paused moment, browse saved items as cards, and attach them to their idea as supporting or going against it (M4a); then replay a saved item exactly, not counted as a new run (M4b).

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, no remote. Work only in worktree `~/.hazbot-worktrees/saved-runs`, branch `saved-runs` (from `mvp` at `8fc9d72`) Never edit or commit anywhere else. Precondition, else bail out: plan 009's status line says "complete".

**Read before starting:** `docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md`: "Start-of-work assessment" (it wins over the text below it and holds the owner's answers B1 to B5), then "Start here". The plan governs; where the two differ, the plan wins. Gates A, B and C are as the assessment's item A3 defines them.

**Discipline:** Fable 5.2 orchestrates; units run on the plan's model. The orchestrator runs each unit's tests before ticking its box. Each unit writes `docs/completion/V<n>.md` with a "Not verified" section and commits with path-scoped `git add`. Counted e2e runs: one at a time, one worker, never ports 5173, 5193, 5197 or 5198.

**Completion metrics** (every unit also passes gates A and C)
- **V0:** `V0.md` states "capture works without a patch" with non-blank pictures ≤ 60 KB paused, ended, after Reload and after a page change; or patch 0006 is written.
- **V1:** `saved` then `unsaved` gives an empty shelf, both entries kept; a failed content write appends none.
- **V2:** `saved-runs.spec.ts` passes (cards survive reload; a finished run is saveable after Restart, not after the next Start or a page change).
- **V3:** attaching leaves the characterised learner state, policy decision and thinking-version count equal.
- **V4:** the new fixture's saved facts equal its `.saved.json`; `causal.test.ts` passes unedited.
- **V5:** `m4a.spec.ts` passes; full gate B; no patch beyond 0003, or 0006.
- **V6:** `seeded.spec.ts` passes; `upstream:sync` twice gives one sha; full gate B.
- **V7:** `replay-exact.spec.ts` passes: the replayed digest equals the original for each run kind the plan lists; full gate B.
- **V8:** `replay.spec.ts` passes (a replay adds no `student-event`; `nextPage` is refused while the viewer is open).
- **V9:** `m4b.spec.ts` and `m4a.spec.ts` pass; full gate B.
- **All:** no request leaves localhost or Google Fonts.

**Boundaries — do not**
- Push, fork, run `gh` against `concord-consortium`, log in to a Concord host, deploy, add a remote, call a model API, spend money, or copy student data in.
- Write a patch the plan's K10 does not name; start V6 before V5 is ticked; change how a live run advances time; override `Math.random`.
- Let Hazbot or the page save or attach, or make anything react to a save or attachment.
- Change `Facts`, `EvidenceRef`, an existing fixture, the statement card, or the engine beyond the plan's exceptions.
- Restore a saved item into anything live; record a replay as student activity; enable `operate`; add a text field; touch flood or Connected Bio.
- Change `packages/stage/`, `assets/hazbot/`, `docs/design/family/` or `tools/e2e/`.

**Bail out and report — do not decide:** an unnamed patch seems necessary or a named one will not apply; exact replay needs a fixed timestep or a change to the live loop; attaching changes the characterised learner state or policy decision; an existing fixture or `schema.json` would change; an existing test passes only by changing an expected value, other than the `EVIDENCE_KINDS` test (B1); anything would cost money, contact Concord or move student data.

Anything else that fails: diagnose it in the completion note and continue. If V7's digests cannot be made equal, V8 and V9 are not started and M4b is recorded as not reached. An honest failure is a written reason with evidence, never a loosened metric.
