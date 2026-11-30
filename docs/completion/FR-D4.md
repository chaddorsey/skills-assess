# FR-D4 — the family over the live simulation: collisions log

Plan `docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, "Family-ready
pass", owner decisions FR-9 (the family may take centre stage over the
simulation) and FR-9a (the simulation stays live and keeps running; collisions
are recorded as they are seen and brought to the owner, not designed away in
advance — provisional). Entries are dated, with the screenshot they come from.

## 2026-11-30 — first mount (task D1), 1280 x 800, signs up with long answers

Shots: `FR-shots/D1/three-signs.png` (`?family=1`) and
`FR-shots/D1/five-standins-signs.png`
(`?family=chick,crocodile,rabbit,chick,rabbit`, FR-11 stand-ins). Layout:
`slotsOver()` in `apps/activity/src/features/family.ts` — feet on one line
82% of the way down the simulation frame, spread over its middle 80%, at most
240 px apart. Signs from `__hazbot.family.showSigns` (task C1 text layout).

1. **Boards overlap each other — the main collision.** Every sibling holds its
   board up on one side (the default hand), so a board reaches over the
   neighbour's board. With three, the crocodile's board covers the end of the
   chick's text ("falls faste…") and the rabbit's covers the crocodile's
   ("…is the same"). With five it is worse: four of five texts are partly
   hidden. This is what C2 must solve (staggered heights; board grows when
   addressed); measured boards are in the e2e log line `[family three]`.
2. Boards and characters sit over the terrain, near its front edge and over
   the river. They cover the terrain but no control: the bottom bar (Spark,
   Start, Speed…), the Graph tab, the zone labels and the wind meter are all
   clear in both shots.
3. Five slots: the outer siblings stand past the terrain's front corners
   (the left chick over the grey backdrop; the right rabbit about 30 px from
   the Graph tab). A wider span would reach the Graph tab.
4. Pointer: a click at the centre of every board reaches the simulation's
   frame (`apps/activity/e2e/family.spec.ts`), so nothing the family draws
   blocks the simulation (FR-9a).
5. Not yet seen: the family over a running fire, over sparks being placed,
   over the graph panel when open. To record when C2 and the engine drive it.
