# Brief for the evolution readiness session: supply the storyboard's views

Written 2026-12-10 by the orchestrator of plan 025 (`docs/plans/2026-12-10-025-feat-storyboard-plan.md`, which
governs). The owner approved planning this on 2026-12-10 ("yes" to: do the wildfire switch-on and write a brief for
the evolution readiness session). This brief stands alone; read the plan's Amendment 1 for the owner's words.

**The goal in one sentence:** an evolution readiness page with `storyboard=1` shows the same storyboard as flood,
with artifact cards able to show each of that simulation's graphs, all graphs as one multi-view, and the model view,
at any moment of a run.

**Where the storyboard lives.** Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `flood-engine` (and `main` once
merged), under `apps/activity/src/storyboard/`. Evolution readiness is on branch `evolution-readiness` (plans 022 and
023). Nothing below has been built or tried on that branch.

## What the storyboard needs from a simulation

It names no simulation. It needs three things, all read-only:

1. **Saved runs** through the shared shelf (`features/saved-runs.ts`): saved items with ids, a picture, and (for
   Replay) the shared replay viewer (`features/replay.ts`). A simulation without saved runs has nothing to put on a
   storyboard.
2. **Claims** through the shared claim cards (`features/claim-cards.ts`, `evidence/claims.ts`), if the curriculum
   uses them. Without them the storyboard still works with runs and text.
3. **A views provider**: `StoryViewsProvider` in `apps/activity/src/storyboard/sources.ts`,
   `(input: StoryViewsInput) => { views: RunView[]; timeline?: { steps: number; unit: string } }`, passed as `views`
   to `createStorySources`. Examples to copy: `floodStoryViews` (sources.ts), `wildfireStoryViews` and
   `labStoryViews` (`storyboard/views.ts`).

## The provider evolution readiness should supply (the owner's list)

The owner, verbatim: "For evolution readiness, it may be any of a number of graphs, or all the graphs in a
multi-view, or the model view."

- **Each graph:** one `RunView`, id `graph:<graph id>`, the graph's own label. `render(host, at)` fills the host at
  any size and, when `at` is a number, marks that moment (a line and the value there). Reuse `renderGraph` or
  `renderCardGraph` if the series fits their shapes.
- **All graphs as one view:** `multiView("graph:all", <label>, graphViews)` from `storyboard/views.ts`. It lays the
  views out in a grid in one host and hands `at` to each.
- **The model view:** pictures. The item's own picture as `picture:end`, and the pictures a paused replay takes,
  through `momentViews(input.pictures.moments ?? [], input.word, input.doc)`.
- **A timeline:** `{ steps, unit }` in the run's own time steps, so the artifact card's moment slider appears.

## Known gaps to settle there (report; do not decide alone)

- **Moments are counted in hours today.** The replay hands the storyboard `hourOf(member.tickMinutes(record)[tick])`.
  If evolution readiness steps in generations or another unit, either its `tickMinutes` must read as that unit, or the
  step conversion becomes a member option. That second route is a change to the shared contract
  (`storyboard/types.ts`): report it to the plan 025 orchestrator before making it.
- **"Create a card from this moment"** works unchanged only if the simulation uses the shared replay viewer and its
  model draws to a canvas the capture can read (`captureReplayFrame`, `features/replay.ts`).
- **The mount.** The storyboard mounts in `apps/activity/src/main.ts` behind `storyboard=1`. It needs the
  curriculum's id and either a run-card face or a views provider.
- **Words.** Every new label is a `W-SB-*` word; view labels for evolution readiness need the owner's approval like
  any other student-facing words.

## Boundaries

- Do not change `storyboard/types.ts`, the storyboard's own files, or the evidence record's entry kinds.
- Do not merge `evolution-readiness` into `flood-engine` or the reverse without the owner.
- Bail out and report — do not decide: the shared contract needs a change; saved runs or the shared replay are not
  available in that simulation.
