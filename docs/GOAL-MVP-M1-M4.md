# GOAL — plan 009: M1 → M4 (M2 when the owner has answered; M3 not built)

On the wildfire page, let a recorded external source choose which approved statement to pose, and let the student press a control that moves to the next of the three pages while the record and the idea state carry on.

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, no remote. Work only in worktree `~/.hazbot-worktrees/mvp`, branch `mvp` (from `statements` at `c7d8226`). Never edit or commit anywhere else. Precondition, else bail out: plan 007's boxes T1, T3, T4 and T5 are ticked.

**Read before starting:** `docs/plans/2026-12-01-009-feat-mvp-from-avatar-units-13-14-15-18-plan.md`: "Approval and answers", "Amendments at the start", then "Start here". The plan governs; where the two differ, the plan wins.

**Discipline:** Fable 5.2 orchestrates; Opus 5.5 does M1 and M4. The orchestrator runs each metric itself before ticking a box and reads each diff. Each unit writes `docs/completion/M<n>.md` with a "Not verified" section and commits with path-scoped `git add`. Counted end-to-end runs follow plan 007 amendments 4, 8, 17 and 21.

**Completion metrics**
- **M1:** a test replays a proposal fixture under `fixtures/wildfire-model/engine/proposals/` and the record holds one `statement` posing with source `model` for the fixture's id; a proposal naming an id absent from `IDEA_TARGET_IDS` yields exactly one `action-rejected`; a proposal carrying statement words yields exactly one `action-rejected`; a proposal before the first completed run poses nothing; `apps/activity/src/engine/external/snapshot.schema.json` regenerates to identical bytes on two runs; the recorded-mode no-network test covers the new path and passes.
- **M4:** `apps/activity/e2e/page-change.spec.ts` answers a statement on A2P5, presses the control, and finds the earlier `ideas` items in the learner state, a `rung` entry with a higher seq than the answer, and no `action-dispatched` entry for the change; a second test in it finds the control disabled while a run is open. It passes three times as amendment 4 says.
- **M2:** only if "Amendments at the start" item 6 has been replaced by the owner's answer; otherwise `docs/completion/M2.md` says "not started, awaiting the owner" and the box stays unticked.
- **M3:** `docs/completion/M3.md` says "not built (H1: no holds)".
- **On the final commit:** `tsc --noEmit` exits 0 in the four packages; Vitest counts not below contracts 45, stage 336, sim-host 109, activity 1409; `npm run test:scripts` not below 47; `node scripts/check-no-notify.mjs` and `node scripts/pedagogy-check.mjs` exit 0; gate B's twelve specs (plan 007 amendment 3) plus `statement.spec.ts`; gate C (`git diff --exit-code -- fixtures/wildfire-model` after the fixture-writing run, new files excepted); the no-operate test over the fixtures passes.

**Boundaries — do not**
- Show wording that is not in `packages/contracts/src/statements/wildfire.ts`, or let any source write statement words.
- Add a hold or a cover; let the engine change the page or press a control.
- Mark a response right or wrong, or compute a score.
- Call a model API, send a snapshot anywhere, push, deploy, or copy student data in.
- Change flood or Connected Bio behaviour, `packages/stage/`, plan 006's stores, or stop a server on ports 5173, 5193, 5197 or 5198.

**Bail out and report — do not decide:** the host cannot re-handshake after the simulation reloads without changing `packages/sim-host`'s public interface; adding `ideas` to the snapshot would put a student's typed words into it; a unit needs the engine to change the page or press a control; an existing test passes only with a changed expected value; an existing fixture's bytes change; any spending.

Anything else that fails: diagnose it, write the command and its output in the unit's note, and go on. An honest failure is that note, never a loosened metric.
