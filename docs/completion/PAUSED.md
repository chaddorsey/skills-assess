# Paused 2026-11-20 at the owner's instruction

The owner paused the build to stay inside rate limits: "hold anything past
unit 8 until I say", then asked for Unit 8 itself to be stopped resumably.
Delete this file when work resumes.

## State on `main`
- Units 0, 1, 2, 3, 4, 5, 6, 7, 9: done, tests run by the orchestrator, ticked in
  the plan, completion notes under `docs/completion/`.
- Unit 8, `regions.ts` part: merged (`docs/completion/U8-regions.md`, 15 tests pass).
- `apps/activity/src/features/hazbot.ts` (orchestrator's mount of the stage and
  the Hazbot model on the surface): written, typechecks, NOT yet registered in
  `main.ts` and never run in a browser.

## Unit 8, bridge part — paused midstream, NOT verified, NOT merged
- Branch `worktree-agent-ad4c3f275787260bb`, worktree
  `.claude/worktrees/agent-ad4c3f275787260bb`, WIP commit `867daa7`.
- In the commit: `packages/sim-host/src/bridge/{reach-in,anchors,projection,camera,highlight,blocking,index}.ts`,
  `projection.test.ts`, `plain-data.test.ts`, `apps/activity/e2e/{upstream-contract,geometry}.spec.ts`,
  one `registerFeature` line in `apps/activity/src/main.ts`, a re-export in `packages/sim-host/src/index.ts`.
- The agent's own claims (unverified): 46 unit tests pass in `packages/sim-host`
  against a local stub of `regions.ts` (the stub is uncommitted on purpose; the
  real file is on `main`); `tsc --noEmit` exits 0.
- The two e2e specs have never been seen to pass. Their first run finished after
  the pause and nobody has read its result.
- Untested assumptions in `geometry.spec.ts`: Clear All leaves the camera pose
  unchanged; the orbit pose is reached without upstream clamping it; the canvas
  is the element at each projected pixel.
- Not written: `docs/completion/U8.md`.

## To resume
1. Finish Unit 8: on the worktree branch, run the two e2e specs, fix what they
   show, re-run `sim-boots.spec.ts` and `node scripts/check-no-notify.mjs`, write
   `docs/completion/U8.md`. Then the orchestrator merges into `main` (expect a
   small conflict in `apps/activity/src/main.ts`), runs
   `upstream-contract.spec.ts` and `geometry.spec.ts` itself, and ticks Unit 8.
2. Orchestrator: register `mountHazbot` and the dispatcher (record, stream,
   character/surface ports, `resolveTarget` through the bridge) in `main.ts`.
3. Start Unit 10 (Opus 5.5) and Unit 11 (Sonnet 5.5) in parallel worktrees.
   Neither has been started.
