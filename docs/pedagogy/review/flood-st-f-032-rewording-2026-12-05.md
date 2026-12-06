# ST-F-032: rewording to the observation, and its reason as a separate claim (for the owner, 2026-12-05)

A review sheet, plan 015 unit 015-F1 (`docs/completion/015-F1.md`), for the owner's answer **c9-032** of 2026-12-05
(`docs/completion/OWNER-ANSWERS-2026-12-05.md`, "What the open environment must supply"): "ST-F-032 names a
mechanism the model lacks: reword it to the observation alone and raise the reason separately as a claim." Answer:
**Reword (orchestrator drafts, owner approves).** The finding came from unit E1b
(`docs/analysis/flood-data/E1b-concept-map.md`, "What each model does and does not model", finding (1)).

**Nothing on this sheet is in any store.** No statement, claim record, reveal entry or table was changed for it.
Whatever the owner approves here is entered by a later unit, through `docs/pedagogy/store/authored/` and the
generators, as every approved wording is.

## 1. A finding to read first: the card wording is already the observation alone

E1b quoted ST-F-032 as it stands in the authored statement store, which keeps every statement's original sentence.
The wording students would see is not that sentence. The history, with where each step is recorded:

| Date | What happened | Where |
|---|---|---|
| 2026-12-03 | Drafted for gap GAP-F-06 and approved as drafted: "A flood can keep going after the rain stops, because water is still flowing down the river from upstream." | `docs/pedagogy/review/flood-statements-additions-2026-12-03.md` (row ST-F-032, `approve`); `docs/completion/012-G2.md` |
| 2026-12-03 | On triad TR-F-05 the owner wrote, verbatim: "Take out mechanism that can't be proven correct." The "because" clause was taken out (decision `edit`). | `docs/pedagogy/review/flood-statements-revisions-2026-12-03.md`; `docs/completion/012-G13b.md` |
| 2026-12-03 | The owner confirmed the shortened wording, verbatim: "Approve 1-15; ..." (item 1 was ST-F-032's card wording). | `flood-statements-revisions-2026-12-03.md`, "Confirmed by the owner (2026-12-03)" |

So, today:

- **Approved card wording (in use):** "A flood can keep going after the rain stops." It is in
  `docs/pedagogy/store/approved-statements-flood.json` (ST-F-032, decision `edit`, `new_wording`) and in the
  generated table `packages/contracts/src/statements/flood.ts` (`words`). Its claim kind is `effect`
  (`docs/pedagogy/store/authored/claim-kinds.json`).
- **Original sentence (kept, not shown):** "A flood can keep going after the rain stops, because water is still
  flowing down the river from upstream." It is in `docs/pedagogy/store/authored/statements-flood.json` (`text`), as
  the store keeps for every edited statement.
- The claim record (`docs/pedagogy/store/authored/claims-flood.json`, ST-F-032) already names no mechanism: its
  relation's `mechanism` is null and its notes record the 2026-12-03 edit. Its `trueInModel` is true.

**What this means for c9.** The observation-only rewording c9 asks for was made, and confirmed by the owner, on
2026-12-03. What c9 adds that is not yet done is the second half: raising the reason as a separate claim. Two places
still carry the "upstream" reason in words a reader may take for the claim: the store's original `text` (by design)
and its `inferred_from` (which quotes the Teacher Edition's "water from upstream"); and the claim record's evidence
quotes the same Teacher Edition sentence as "the science of the claim". Neither is shown to a student.

## 2. Proposed wording for ST-F-032 (the observation alone)

**Proposed: keep the approved card wording as it is:** "A flood can keep going after the rain stops."

It names no mechanism. No other wording is proposed; if the owner wants a different one, write it below.

## 3. Proposed separate claim: the reason, as the simulation has it

The model has no water arriving from upstream (section 4). What it does after the rain stops is: the water already
over the land drains away over time, and while water stands on a place the ground under it stays saturated. Two
drafts, for the owner to choose between or reword:

- **Draft A (drain time):** "After the rain stops, the water already on the land takes time to drain away, so the
  flood goes on for a while."
- **Draft B (drain time and saturated ground):** "After the rain stops, the ground under the floodwater is still full
  of water, so the flood drains away slowly."

The orchestrator's brief for this sheet named the reason as "the ground stays saturated". Read against the code
(section 4), that is true while water stands (the ground's saturation stays above 1 under standing water), but the
code ties the saturation to the standing water rather than making it the cause of the slow drain: after the rain,
standing water drains at the place's permeability rate, with no slowing for saturation (the slower rate applies
only while rain falls). Draft A says only what the code does; Draft B adds the saturated ground, which the gauge
cross-section's water-table line would show (the owner ruled on 2026-12-05 that this line counts as showing
saturation: plan 015, "Owner's answers on the five new claims (unit A2b)", (2)). Draft B's "so" is a causal link the
code does not make.

Proposed record for whichever is chosen (to be entered only after approval): a knowledge statement on node K-LP-F-C4
(where ST-F-032 and ST-F-034 sit), claim kind `mechanism`, pages as ST-F-032's (a1p7, a2p1, a5p2), responses as the
other mechanism claims; a new id is assigned when entered (ST-F-040 stays reserved for the held draft). Whether it
is posed as testable follows the owner's option 3 of 2026-12-05 for mechanisms: saturation through the water-table
line may be read; drain time through the graph's flooded-acres line after the rain ends (ST-F-032's own reveal
conditions read that line).

## 4. Evidence from the simulation

Read from the simulation's code (upstream flooding-model at commit ceaccef, the lock's 083868b plus hazbot's patch;
read, not run, in this unit):

1. **No upstream inflow.** `src/models/utils/load-and-initialize-cells.ts` line 6: "River is not flowing in the
   model. Instead, it disappears from the river faster than from the ground." (`RIVER_PERMEABILITY = 0.012`). No
   code adds water at the map's edge or moves water down the river's length: `flooding-engine.ts` `updateFlux`
   moves water between neighbouring cells by the difference in their water-surface height, and the flux toward an
   edge cell is 0 (`!nCell.isEdge ? getNewFlux(...) : 0`), so no water enters or leaves across the edge. E1b's table: "Upstream inflow ... **none**". The module's Teacher Edition says
   the Flood Explorer does "not address what happens up river" (plan 015 unit A1).
2. **After the rain the river's overflow falls at a fixed rate.** `src/models/simulation.ts`
   `currentRiverWaterIncrement`: while it rains, the rain amount's `rainStrength`; after it, "Sunny", `-0.0025`. In
   `src/models/engine/flooding-engine.ts` `addWater`, a river cell whose saturation is above 1 changes its water
   depth by that increment each step, so after the rain its surface water falls by 0.0025 per step.
3. **Standing water drains by permeability.** `flooding-engine.ts` `removeWater`:
   `cell.waterDepth -= cell.permeability * dt * (flood ? this.floodPermeabilityMult : 1)`, where `flood` is "the
   increment is above 0" (rain is falling) and `floodPermeabilityMult` is 0.1 by default (`src/config.ts`). So
   standing water drains ten times more slowly while it rains, and at the full permeability rate after.
4. **Saturated ground under standing water.** `addWater`: a cell whose saturation is above 1 keeps it while water
   stands on it; when its water depth reaches 0 its saturation is set to 1, and only then falls (with a floor at its
   starting value plus 0.2, capped at the high river stage). The GPU engine's `calc-water-depth-shader.glsl` does the
   same.
5. **Measured, not re-run here.** Plan 011 unit F6 read the simulation's hourly series on page a1p7 (branch
   `flood-facts`, `docs/completion/011-F6.md`; recorded in `claims-flood.json` ST-F-032's flags): heavy rain, a Long
   (3-day) storm, medium starting level: flooded above 1 acre from day 2.5 to day 5.875, peak at day 3.958; medium
   rain: above 1 acre from day 3.25 to day 4.958. Rain starts at day 1 (`src/config.ts` `rainStartDay: 1`), so a
   3-day storm ends at day 4: the floods went on about 1.9 and 1.0 days after the rain stopped. One page, one set-up
   per run.

What this evidence does not settle: whether the drain-time reason or the saturated-ground reason reads better for
students, and whether either should be posed as testable. Those are the owner's.

## 5. The owner's answer

Write on each line. Nothing enters a store until this is filled.

- ST-F-032's wording (section 2): keep "A flood can keep going after the rain stops." | change to: **not asked in the owner's second round; the approved wording stands, unchanged.**
- The separate reason claim (section 3): Draft A | Draft B | reworded: ___________ | do not add — **Draft A.** The owner, 2026-12-05 (`docs/completion/OWNER-ANSWERS-2026-12-05.md`, second round, item j1-032-reason: "Approve (Draft A)"), note verbatim: "This is the observation -- working with the Lab model would provide room for the B version or a bare mechanism, I'd think". Draft B and a bare mechanism wait for the Lab water model (plan 016).
- If added: pose it as testable through the graph and the water-table line, or state-only: **not answered separately by the owner.** Entered (plan 018 unit 015-F2) with reveal conditions through the graph's flooded-acres line after the rain ends, as section 3 proposed for drain time; the water-table line is Draft B's and is not read.
- Reviewer and date: **Chad Dorsey (the owner), 2026-12-05, on the private review page; written here by plan 018 unit 015-F2 (`docs/completion/018-015-F2.md`). Entered as ST-F-042 (ST-F-040 stays reserved for the held draft).**
