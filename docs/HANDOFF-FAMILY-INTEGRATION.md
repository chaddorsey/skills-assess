# HANDOFF — integrating the family work into `main`

Written 2026-12-01 by the Opus 5.5 orchestrator of the family-ready pass, for
a session with no history. Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md` ("Family-ready
pass", decisions FR-1..FR-16, "Progress (read from disk)"). The previous
handoff, `docs/HANDOFF-FAMILY-READY.md`, still holds its hard constraints.

## State on disk (2026-12-01)

- Branch `family` at `3381fad`, worktree `~/.hazbot-worktrees/family`, clean.
  Holds everything: rig and three animals (chick, crocodile, rabbit), FR-A
  correctness work, C1-C4 signs, D1 family in the activity, exits (FR-10f),
  no screen mouth on siblings (FR-13), mouth pass, accents, 3:2 boards
  (FR-15), and the huddle before the signs (FR-16, `docs/completion/FR-H.md`).
- Verified on `family` at `3381fad`: stage unit tests 333 passed
  (`packages/stage`, `npx vitest run`); full stage e2e 57/57 (53 in the full
  run; the 4 others timed out on `page.screenshot` at machine load ~150 and
  passed when re-run alone, 5.4 min); activity unit tests 956 passed, 2
  skipped; activity e2e `family-huddle.spec.ts` 2/2 (on `family-fr-b`, same
  code).
- **`family` has NOT been merged into `main`.** Merge base `812ee9f`; `main`
  is 81 commits ahead (at `6aab3d6` when written), `family` 82.
- Every `family-*` work branch is merged into `family` and can be deleted
  after integration. Worktrees still on disk: `family`, `fr-a`, `fr-b`,
  `fr-h-chick`, `fr-h-crocodile`, `fr-h-rabbit` (the last five removable:
  `git worktree remove <path>`; branches are kept unless deleted).

## Rules that still hold

- Local only: no push, no remote, no `gh` against `concord-consortium`, no
  requests to `concord.org` / `concordqa.org`.
- Never check out, reset or commit in `/Users/chaddorsey/Dropbox/dev/hazbot`
  while another session works on `main` there. Integrating is the owner's
  call; coordinate with whatever session owns `main`.
- Hazbot's face, proportions, palette and look do not change. Do not edit the
  lists in `packages/stage/src/rig-contract.ts`. Do not write under
  `docs/design/family/`. Stage commits by path, never `git add -A`.
- Never loosen a metric; record a reading of an ambiguous one as a dated
  amendment.

## Owner ruling needed before merging

`main`'s plans say nothing may be drawn over the simulation's terrain. Owner
decisions FR-9/FR-9a put the family centre stage over the live simulation
during family moments. Ask the owner to record that the family is an
exception (or not) in `main`'s own plan before the merge lands.

## How to integrate (do it in a NEW worktree, not in the main checkout)

```sh
cd ~/.hazbot-worktrees/family
git worktree add -b family-into-main ~/.hazbot-worktrees/integrate main
cd ~/.hazbot-worktrees/integrate && npm ci
git merge --no-ff family
```

Predicted by `git merge-tree --write-tree main family` (2026-12-01): **one
conflict, `apps/activity/src/main.ts`**. `main` moved feature mounting inside
a per-simulation callback (plan 004, units S2/S6/S7: `registerFeature`,
`startEngine(chooseEngine(...))`, `mountScript(..., adapter)`, inspector with
`sim: key`). Resolution: take `main`'s side whole, then add the family hook
inside that callback, after `const engine = startEngine(...)`:

```ts
  // The family (task D1, plan 2026-11-20-002 "Family-ready pass"), only when the
  // URL carries family= (family=1, or ids like family=chick,rabbit); loaded on
  // demand, so without the switch none of it exists. Debug: __hazbot.family.
  const familyParam = new URLSearchParams(window.location.search).get("family");
  if (familyParam) {
    void import("./features/family").then((m) => m.mountFamily(ctx, hazbot, familyParam));
  }
```

Then check what the textual merge cannot: `apps/activity/src/features/family.ts`
uses `FeatureContext` (imported from `../main`), `ctx.surface.rectOf("sim")`
and `rectOf("thinking")`, `ctx.debug`, and `SurfaceId` from
`packages/contracts/src/actions.ts` (changed on `main`). `main` made the page
per-simulation; the family was built and measured only on the wildfire page
(rung 1 params). Run `npx tsc --noEmit -p apps/activity` and fix types
without changing behaviour. `main` has not touched `packages/stage/` since the
merge base.

Verify after the merge (all must pass; ports avoid other sessions' servers):
1. `cd packages/stage && npx vitest run` and `cd apps/activity && npx vitest run`.
2. Stage e2e: `cd packages/stage && STAGE_PORT=5182
   FAMILY_CHARACTERS=mannequin,chick,crocodile,rabbit npx playwright test`
   (57 tests, ~50 min on a quiet machine, 1.5 h under load).
3. Activity family e2e: `cd apps/activity && HAZBOT_PORT=5193 npx playwright
   test e2e/family.spec.ts e2e/family-c2.spec.ts e2e/family-c4.spec.ts
   e2e/family-huddle.spec.ts`, plus `main`'s own activity e2e to show the
   family changes nothing without `?family=`.
4. Restore committed shots the runs rewrite: `git status --short | grep
   '\.png$'` then `git checkout -- <those paths>` (unless refreshing shots is
   intended).

## Traps measured during this pass

- **The simulation build is not in git.** `apps/activity/public/sim/` (13 MB)
  is ignored; a fresh worktree has none and every activity e2e times out
  waiting for `start-button` (seen 2026-11-30). Copy it from an existing
  worktree: `cp -R ~/.hazbot-worktrees/fr-b/apps/activity/public <new>/apps/activity/`
  (or build it the way `main` documents).
- **Load.** SwiftShader e2e under a busy machine: screenshots time out at 180 s
  and page timers run late (4 s squabble measured 4.9 s). Re-run failures
  alone before calling them real; read the error (timeout vs assertion).
- **Ports.** 5173 is the main checkout's dev server. A dev server for the
  family code was left running on 5197 from `~/.hazbot-worktrees/fr-b`
  (`http://localhost:5197/?family=1&engine=causal`); stop it with
  `pkill -f "vite --port 5197"`.
- **Playwright video needs its own ffmpeg download** — not done (local-only
  rule); a recording attempt via CDP screencast was abandoned unfinished.
- **Blender rewrites preview PNGs with unstable bytes** on a full character
  build; restore the ones you did not mean to change.

## Open after integration (owner-gated or deferred)

- Owner has not yet watched FR-16 (the huddle) in motion; judgement points per
  sibling are in `docs/completion/FR-H-{chick,crocodile,rabbit}.md` and
  summarised in `FR-H.md` "For the owner". To watch:
  `__hazbot.family.deliberate(["idea one", "idea two", "idea three"])` in the
  console on `?family=1` (add `&engine=causal` for the thinking box).
- D2 actions (`familyEnter`, `showSigns`, presenter `"sibling"`, ...) and the
  `family.signPicked` stream event: proposed (`docs/completion/FR-D2-proposal.md`,
  amended), to be built in the engine plan's next pass; `deliberate()` is the
  runtime a `familyEnter`+`showSigns` pair would drive.
- Sibling speech bubbles (FR-10e), A6 real-GPU performance, D3 group
  choreography, E11-E14, D4 collisions log, hedgehog and elephant (FR-11,
  on hold).
