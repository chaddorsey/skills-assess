# 018-W0 (drafting half): the flood scaffolding wording sheet

Plan 018 (`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`, a DRAFT awaiting the owner),
unit W0, the drafting half only: the words, for the owner's review. Written 2026-12-05 by a drafting agent for the
orchestrator, in worktree `/Users/chaddorsey/.hazbot-worktrees/claims-map`, branch `flood-chooser`. Documents only:
nothing was built, no store or generated table was touched, and no approved review sheet was edited.

**Output:** `docs/pedagogy/review/flood-scaffold-wording-2026-12-05.md` (hand-drafted; plan 018's generator and
authored JSON do not exist yet, so the row ids are meant to carry over to them unchanged).

**Not done here (the rest of W0, for later units):** `docs/pedagogy/store/authored/scaffold-wording-flood.json`,
`scripts/pedagogy-scaffold-wording.mjs` and its test, the generated `FLOOD_SCAFFOLD_WORDS`, `scaffoldWords()` and
its guard. W0's "Done when" is therefore not met; none of it is claimed.

## What was read

- Plan 018: "Start here", TD1 to TD8 (TD5 in full), units W0, W1, I2, I3, I4, P3, P4, owner decisions D1 to D18
  (D1, D2, D6, D16 in full).
- The design `docs/design/2026-12-05-flood-engine-and-scaffolding-design.md`: sections 5, 5a, 6, 6a, 11, 17.
- `docs/completion/OWNER-ANSWERS-2026-12-05.md` (all of it: e1, e2, c1 to c9, d1 to d5, f1 and the rest).
- `docs/analysis/flood-data/E1b-concept-map.md` Part 4 and Part 5; `tools/flood-data/concept-map.json` (nodes by
  class: 20 class-R concepts and 27 class O-critical concepts, misconception nodes excluded, as `counts` states;
  content items for pictures, credits and files).
- Approved wording, for voice and length: `apps/activity/src/features/statement-words.ts`,
  `apps/activity/src/features/flood-words.ts`, `packages/contracts/src/opening.ts` (`FLOOD_OPENING`,
  `WILDFIRE_OPENING`, `OPENING_WORDS`), `packages/contracts/src/claims/claim-reading.ts` (`SYSTEM_VIEW_QUESTIONS`),
  `packages/contracts/src/statements/flood.ts` (all 40 flood statements), `sign-wordings.ts`,
  `docs/pedagogy/review/flood-statements-additions-2026-12-05.md`, `flood-st-f-032-rewording-2026-12-05.md`,
  `triads-flood.md` (sign rules, PROP-F-O2). Read only; none edited.
- Style rules: plan 010 design rule 4 (forbidden words, plan 010 lines 90-93) and its tests
  (`packages/reporting/src/boundaries.test.ts:79`); `triads-flood.md` line 5 (no first person on a sign). A search of
  `docs/pedagogy/` for reading level, grade level, plain, praise, exclamation, "not yet" and style found no other rule
  for student wording; the brief's rules were applied as given.
- Misconceptions: `docs/pedagogy/store/authored/misconceptions-flood.json` (26 nodes).
- The simulation: `docs/sims/flooding-model/INVENTORY.md` sections 2 and 5; the pinned clone at
  `/Users/chaddorsey/Dropbox/dev/hazbot/upstream/flooding-model/` (pin `083868b`; HEAD `ceaccef` differs only in
  `src/components/view-3d/view-3d.tsx`): `src/models/engine/flooding-engine.ts`, `src/models/simulation.ts`,
  `src/models/cell.ts`, `src/types.ts`, `src/config.ts`, `src/presets.ts`, `src/components/` (bottom-bar, maps-tab,
  gauge-reading-graph, flood-area-graph, graph, time-display, side-container, about-dialog-content,
  cross-section-svg-view), the cross-section SVG asset ids, `LICENSE`.
- Module text: `docs/pedagogy/flooding-model/PAGES.md` (a1p2, a1p4, a1p5, a1p6, a1p7, a2p1, a2p2, a2p5, a2p6, a3p2,
  a3p3, a3p4, a4p1, a4p2, a4p4, a4p5, a4p7, a5p2, a5p3, a5p7); `apps/activity/src/sims/flooding-model/pages.json`;
  plan 013 (place names).

## Counts of strings per group

88 rows. New strings for review 68: W1 7, W2 2, W15 2, W3 4, W4 22, W5 6, W6 7, W7 1, W9 3, W10 1, W11 4, W12 1,
W13 1, W14 7. Approved wording reused in a new place, for confirmation, 10: W1 3, W13 7. Decisions or gaps with no
new string, 10. All twenty class-R gaps have a row (22 rows; two gaps take two); five more rows cover E1b P3's glosses
outside the twenty. All 27 O-critical concepts are mapped to a channel in W5's first table. W8: none (ST-F-032's card
wording is approved; its reason claim is on `flood-st-f-032-rewording-2026-12-05.md` section 3).

## Near-collisions found (full table in the sheet's checklist)

W10-floodplain with ST-F-001; W4-levee-word B with ST-F-036; W5-water-table B with ST-F-034 and
MC-F-groundwater-lake; W6-no-rain-on-land A with MC-F-rain-only-in-river, ST-F-034, ST-F-035; W5-impacts A and
W9-impact with ST-F-033, ST-F-017, MC-F-only-flooded-places-affected; W9-risk B with ST-F-013, ST-F-012, ST-F-016 and
the two MC-R-risk nodes; W5-warming and W4-extreme B with ST-F-026; W12, W11-permeability with ST-F-014, ST-F-035;
W5-flood-diamond and W11 with ST-F-028, ST-F-004; W4-starting-water-level and W11-water-table with ST-F-010, ST-F-011;
W5-recurrence and W6-one-storm with ST-F-037 to ST-F-041, MC-F-100yr-schedule, MC-R-event-due; W13-vulnerability B
with PROP-F-O2 and ST-F-022; W1-why-after-wonder with the prediction frame's "because". W4-graph-peak was left
without words because a gloss would be ST-F-003 itself.

Found in passing (facts that shaped wording): on a5p4 and a5p5 the page's `rainStrength` makes Extreme raise the river
less than Heavy (so no gloss ranks Ext); the gauge graph's hover says "Acres" for feet (`graph.tsx:80`); a2p2 says
"five 500-year floods in only 25 years" (PAGES:645) and "in the past 30 years" (PAGES:679).

## What could not be sourced (rows say "source not found")

- What the Flood Stage line means in this simulation (W4-flood-stage; a label-only fallback is offered).
- "About the size of a football field" for an acre (W4-acre B; A is computed from the simulation's conversion).
- What is near gauges 2 and 3 on the present and future maps (W4-gauge-place).
- The pin labels on the past and future maps (W4-place-names).
- Which way the river flows on the map (W4-downstream).
- "Route 8: a highway" rests only on an image file name (W4-route-8 B).
- The cross-section key's third item ("flood water") rests on the picture's layer names, not module text.
- Picture licences: every third-party picture is "not established"; only the a2p5 water-table diagram is marked
  the module's own. The simulation's MIT licence may or may not cover its map images.

## Not verified

- No string was rendered or measured in a browser; gloss placement and sign fit are later units' measurements.
- Plan 013's place names come from one viewed image (present map).
- The orchestrator's readings of e1 and e2 (plan 018 D12) are taken as written; if the owner reads them otherwise,
  W1 and W2 change.
- Whether "Very Long" is shown on a5p2, a5p4 and a5p5 rests on `veryLongStorm` being absent from their `pages.json`
  params (default true, `sim:src/config.ts`), not on a viewed page.
