# The progression of simulation experiments and configurations — original module, Hazbot module, and this repo

Written 2026-11-20. A side-by-side of the eleven simulation pages, compiled from two
catalogs in this directory. It adds no new source reading.

Sources:
- Original public GeoHazard wildfire module: sequence 623, as reconstructed in
  `3-publications.md` part 4 (public sequence JSON as served 2026-11-20; that file
  could not confirm it is unchanged since the 2022 field test).
- Current "Wildfire Module with Hazbot (26-27)": sequence 830, from
  `docs/inputs/concord-sequence-830.json`, catalogued in `4-activity-sequence.md`
  section 4 and in `INVENTORY.md` at the repo root.
- This repo: `apps/activity/src/rungs/rungs.json` holds eleven rungs taken from
  sequence 830 key for key (first `plainsTwoZone` / rule-set 23, last
  `fiveTownsThreeZone` / rule-set 54). Only rung 1 has been exercised on the surface.

Not catalogued anywhere yet: what each preset contains (zone defaults, town
positions, preset spark positions). `upstream/wildfire-model/src/presets.ts` has not
been read.

**Correction, 2026-11-20** (from `12-presets.md`, read from upstream source, not run):
the wind figures in the table below are the URL parameter values, which the
simulation scales by 0.2. `windSpeed` 2, 4 and 6 display as 10, 20 and 30 MPH; they
are not 2, 4 and 6 mph as the table says. Preset contents are now catalogued in
`12-presets.md`, which also finds that on pages 1–5 and 7 the default zones are
identical (running the defaults compares nothing), that "do not change the setup" on
pages 8–10 is an instruction and not a lock, and that Forest with Suppression is
offered only on mountain zones.

## Side by side

| # | Page (Hazbot numbering) | Preset and switches (Hazbot module) | Experiment the student is told to run (Hazbot module) | Inquiry type per Hee-Sun Lee | What the original module did differently |
|---|---|---|---|---|---|
| 1 | A2 P3 Drought, rule-set 23 | `plainsTwoZone`; all five feature switches off | Match two zones to two photos so that drought is the only difference; one spark per zone; one run; one snapshot | Explanatory (re-scoped to tool fluency: setup wizard, zone-to-zone control) | Same preset. No photo-matching steps. Asked which information shows rate of spread (graph slope) and which drought level spreads fastest; snapshot with graph, circle the fastest zone |
| 2 | A2 P4 Wind, 24 | `plainsTwoZone` | Leave zones alone; vary wind speed and direction across runs; one prescribed 20 mph run compared with a supplied 0 mph image; graph introduced | Explanatory (tool fluency: trial-to-trial control, graph, snapshot) | Same preset. Open questions on wind speed and direction with explanations, plus "which factor are you most uncertain about?" |
| 3 | A2 P5 Terrain, 25 | `mountainTwoZoneFixedTerrain` | Both zones mountain; spark at the bottom in one, at the top in the other; one run; snapshot with graph | Explanatory (first structured task) | Different preset: `shrubThreeZone` (mountains, foothills, plains). Two experiments: one spark per zone and rank the terrains, then top-versus-bottom sparks |
| 4 | A3 P2 Vegetation, 32 | `threeGreenZonePlains`; forest-with-suppression on | Three zones, vegetation the only difference, wind 0; one spark per zone; snapshot with graph; read slope | Explanatory | Same preset and experiment; followed by certainty rating and "ways to increase certainty" |
| 5 | A3 P3 Suppression, 33 | `mountainTwoZone` | Forest against forest with suppression; one spark each; graph open; snapshot | Explanatory | Same; plus certainty items |
| 6 | A3 P4 Intensity, 34 | `shrubThreeZone`; burn index on | Open goal: make the most intense fire you can over several runs; pause, zoom, snapshot the best | Classified inconsistently (explanatory or forecasting) | Same preset; asked which vegetation types give intense fires; certainty items |
| 7 | A3 P5 Tree survival, 35 | `mountainTwoZone`; burn index on | Forest against forest with suppression; zoom into burned areas; snapshot with surviving trees circled | Classified inconsistently | Same |
| 8 | A4 P1 Estimating risk, 41 | `defaultTwoZoneFixedTerrain`; wind 2 mph at 270.5°; preset spark | Do NOT change the setup; run three times; two snapshots; compare which towns burn | Forecasting | Two pages: a static picture of three towns ("which is at highest risk?"), then `defaultTwoZone` with the student placing the spark, forecasting at 24 hours, then running to burnout to check the forecast |
| 9 | A4 P4 Fighting fires, 44 | `townsThreeZone`; wind 4 mph at 100°; preset sparks; fire line and helitack on | Setup fixed; several runs trying fire lines and helitacks at different times | Mitigation | Same configuration; asked which method is most effective, with a snapshot |
| 10 | A4 P6 The Concord Wildfire, 46 | `dryTownsThreeZone`; wind 6 mph at 265°; preset sparks; tools and burn index on | Baseline run with no intervention, then repeated runs protecting one chosen town; snapshot to support the claim | Forecasting then mitigation | Same configuration; the student predicted the most at-risk town BEFORE running |
| 11 | A5 P5 Future wildfire risk, 54 | `fiveTownsThreeZone`; wind 2 mph at 165°; severe drought, tools and burn index on | All zones to severe drought; one spark anywhere; one run without tools, one with | Mitigation; no Hazbot analysis by design (performance assessment) | Same configuration; "run several times with sparks in different places"; asked about the limits of models |

## The progression, read across

- **Features unlock in a fixed order:** two flat zones with drought and wind only →
  mountains → three zones and vegetation types → forest with suppression → fire
  intensity display → towns with preset wind and sparks → fire lines and helitacks →
  severe drought. Spark, Start, Restart, Reload, Setup, the wind control and the
  graph are present on every page.
- **The kind of experiment changes three times:** compare two or three zones in one
  run (pages 1, 3, 4, 5, 7); compare across runs (page 2); pursue an open goal
  (page 6); replicate an unchanged setup and reason from the spread of outcomes
  (page 8); intervene and iterate against a baseline (pages 9–11). On page 8,
  changing the setup is the error — the opposite of the seven pages before it.
- **Written scaffolding fades:** six numbered click-steps on page 1; "Place one spark
  anywhere you want" on page 11.
- **What the Hazbot revision changed:** it removed the certainty items throughout,
  narrowed the terrain task to one comparison on a fixed-terrain preset, replaced
  the forecast-then-check risk task with a replicate-three-times task on a preset
  spark, dropped the predict-before-running step on the Concord Wildfire page, and
  added step-by-step setup instructions plus the Hazbot gate on every page.

Page numbering is inconsistent across Concord's own documents (41/42, 44/45, 46/47,
54/55 against older 43, 45, 47, 54); this table uses the numbers in sequence 830's
URL parameters.
