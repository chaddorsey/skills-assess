# GOAL — V0 → V1 → V2 → (V3·V4) → V5 → V6 → V7 → V8 → V9

On the wildfire page with `engine=causal`, let a student save a run or a paused moment, browse saved items as cards, and attach them to their idea as supporting or going against it (M4a); then replay a saved item exactly, not counted as a new run (M4b).

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`, no remote. Precondition, from plan 004's checkboxes: V0 needs S2; V1–V9 need S10.

**Read before starting:** `docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md`, "Start here". The plan governs; where this statement differs, the plan wins. Gates A, B, C and worktree rules are plan 004's.

**Discipline:** Fable 5.2 orchestrates. Parenthesised units run in parallel, one worktree each, on the plan's model. A subagent's report is a claim: run its tests yourself before ticking the box. Each unit writes `docs/completion/V<n>.md`. E2E on `HAZBOT_PORT=<free port>`, one worktree at a time; never stop port 5173's server.

**Completion metrics** (every unit also passes gates A and C)
- **V0:** `V0.md` states "capture works without a patch" with non-blank pictures ≤ 60 KB paused, ended and after Reload; or patch 0006 is written.
- **V1:** `saved` then `unsaved` gives an empty shelf, both entries kept; a failed content write appends none.
- **V2:** `saved-runs.spec.ts` passes (cards survive reload; a finished run is saveable after Restart, not after the next Start).
- **V3:** attaching leaves the characterised learner state, policy decision and thinking-version count equal; `thinking.spec.ts` passes.
- **V4:** the new fixture's saved facts equal its `.saved.json`; `causal.test.ts`, `snapshot.test.ts` pass unedited.
- **V5:** `m4a.spec.ts` passes; full gate B; `M4a.md` written; no patch beyond 0003, or 0006.
- **V6:** `seeded.spec.ts` passes (each run's logged seed equals the seed in force); `upstream:sync` twice gives one sha; full gate B.
- **V7:** `replay-exact.spec.ts` passes: replayed digest equals the original for a plain run, one with helitack and a fire line, and one after an island was removed; full gate B.
- **V8:** `replay.spec.ts` passes (a replay adds no `student-event`; an open question does not lapse during a 60 s viewing).
- **V9:** `m4b.spec.ts` and `m4a.spec.ts` pass; full gate B; `M4b.md` written.
- **All:** no request leaves localhost or Google Fonts.

**Boundaries — do not**
- Push, fork, or run `gh` against `concord-consortium`; log in to a Concord host.
- Deploy, add a git remote, call a model API, spend money, or copy student data in.
- Write a patch the plan's K10 does not name; start V6 before V5 is ticked.
- Change how a live run advances time; override the global `Math.random`.
- Let Hazbot or the page save or attach; make anything react to a save or attachment; create a thinking version for one.
- Change `Facts`, `EvidenceRef`, an existing fixture, or the engine beyond the plan's exceptions.
- Restore a saved item or loaded export into anything live; record a replay as student activity.
- Enable `operate`; add a text field; start flood, Connected Bio, notebook or teacher view.
- Change or move `packages/stage/`, `assets/hazbot/`, `docs/design/family/`, `tools/e2e/`.

**Bail out and report — do not decide:** an unnamed patch seems necessary or a named one will not apply; exact replay needs a fixed timestep or a change to the live loop; attaching changes the characterised learner state or policy decision; an existing fixture or `schema.json` would change; a gate B spec passes only by changing an expected value; anything would cost money, contact Concord, or move student data.

Anything else that fails: diagnose in the completion note and continue. If V7's digests cannot be made equal, V8 and V9 are not started and M4b is recorded as not reached, with the digests. An honest failure is a written reason with evidence, never a loosened metric.
