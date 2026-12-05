# E1b: the flood concept map, and what an open environment must supply

Plan 015, unit E1b. Written 2026-12-05 by the E1b agent (Claude Opus 5.5) in worktree
`~/.hazbot-worktrees/claims-map`, branch `flood-chooser`, for the orchestrator and the owner. Governing documents: the plan
`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md` and the design
`docs/design/2026-12-05-flood-engine-and-scaffolding-design.md` (sections 2a, 6 and 6a, which this unit extends; its
paragraph "The concept map this needs" is the brief). **Nothing in the store, the design or the product was changed.
Everything in Part 5 is a proposal.**

**No student data was opened.** The inputs are the authoring snapshot (curriculum text), our store, the teacher
materials, the simulations' code notes, and, for what students did, only the repository's aggregate documents under
`docs/analysis/flood-data/` (A0, A1, B1 to B4b, C1-keyed-items, C2, C3, D1, D2), each figure cited to its document. Every
mapping, class and proposal here is **inferred** (our reading) unless it carries another basis.

**Machine-readable form:** `tools/flood-data/concept-map.json` (nodes, edges, content items, counts), built and checked by
`tools/flood-data/build-concept-map.mjs` (run from the repository root; `--check` exits 1 on any failure; `--md` prints
the generated tables below). The tables marked *generated* are printed from that file; edit the script, not the tables.

## Summary

- **Inventory.** The five activities have 41 pages (not 43: five are empty summary or completion pages; 36 carry
  content). Besides the 128 questions they hold 54 text blocks, 37 pictures, 6 video players and the PBS video, and 11
  simulation placements (9 Flood Explorer, 2 Lab water model); 38 questions' own prompts, options, feedback or hints carry
  information of their own; 43 Teacher Edition window shades carry what a teacher would say. With 27 elements of the two
  simulations' own surfaces, **217 content items** are inventoried (174 student-facing, 43 teacher-facing).
- **The map.** 145 nodes: our 19 knowledge nodes, 25 claim records, 15 "about" statements, the held ST-F-040, 26
  misconception nodes, and **59 candidate nodes** for concepts the materials carry and the store lacks. 1,001 typed edges.
- **Classes** (119 concept nodes, misconception nodes excluded): **S** 18, **S+** 28, **O-critical** 27, **O-enriching**
  26, **R** 20.
- **What the simulations cannot supply.** The Flood Explorer shows water, never loss; never says what its Starting Water
  Level, its storm lengths, its cross-section lines or its three maps *are*; has no upstream inflow, no rain on land, no
  currents, no failing levees and no recurrence. So the risk strand (hazard, impact, vulnerability), the recurrence
  strand, the climate link, flow direction and several display readings come from outside or not at all. Four strands
  have **no channel** in our environment today (Part 4, "Concepts with no channel").
- **The data's signal** (aggregate, cited in Part 3): risk judged by population alone on 61% of fully coded answers to
  22357 and by flood size alone on 42% of a partly coded sample on 22295; a quarter to a half of first graph readings
  wrong until feedback; the flood-after-rain moment attended by 17.5% of exposed students; most levee placers never saw
  a finished run with levees; the Lab model compared by 99 of 247 and 6 of 244; the water-table claim in reach for 21
  students because its prerequisite lived on a Lab page.

**The five things for the owner to decide** (Part 5 has the rest): (1) whether outside material belongs in the open
environment and in which form (openable resource cards from the module, offered by the family); (2) where the line
falls between a fact to give and a claim to reason toward for five doubtful items (risk, floodplain, the Flood Diamond,
impermeable surfaces, recurrence); (3) whether the simulation's surface may carry glosses and keys (Starting Water Level,
storm days, cross-section, flood stage, period names, place hover), which is the cheapest fix for the R list; (4)
whether the recurrence strand is in scope at all, since nothing can test it; (5) whether the flood opening sets the
place and the storm, and whether an open page may switch maps (which would make the across-period claims testable within
one student's runs).

## Sources, and what could not be seen

- **Authoring:** `docs/sims/flooding-model/inputs/concord-sequence-678.json` (equal to the data folder's
  `authoring/*.json`, A1). Every embeddable of every page was extracted by the script.
- **Teacher materials:** `docs/inputs/teacher/flooding-model/` (Introduction `gdoc-1isNC…`, Summary Table `gdoc-1DOya…`,
  Standards `gdoc-1jjb3…`, Uncertainty and Risk `gdoc-1IIZ0…`, Socioscientific Issues `gdoc-1tfQw…`, the Flood Diamond doc
  `gdoc-10PsU…` (a copyright line only), learning goals `gws-14dIf…` (the F1 to F8 ideas; their right-hand bullets are
  copied wildfire text), the USGS Valley Park report); `docs/inputs/teacher/shared/` (the dashboard guide: nothing on
  flood; Concord's licensing page: activities CC BY-NC 4.0 "unless otherwise noted"); `docs/research/pedagogy/`
  (`8-geoscience-reasoning-frame.md` names materials, time, space, geography and systems with no flood example;
  `4-activity-sequence.md` does not cover flood; `5-original-module-background.md`: the 28% finding).
- **Simulations:** the Flood Explorer's pinned source and bundle as summarised in `docs/sims/flooding-model/INVENTORY.md`
  and `CURRICULUM.md`, `docs/completion/015-A2c.md` (rain never adds water to land cells; the cross-section line; the
  saturation probe), `packages/contracts/src/sims/flood-page-table.ts`; on branch `lab-model`,
  `docs/sims/lab/INVENTORY.md`, `docs/sims/lab/CURRICULUM.md`, `docs/completion/016-L0.md`.
- **Our framework:** `docs/pedagogy/store/authored/` (claims, statements, claim kinds, misconceptions, knowledge edges,
  lesson, dependencies, reveal, gaps, triads, affordances, guidance, scaffolds); ST-F-040 in
  `docs/pedagogy/review/flood-statements-additions-2026-12-05.md`; the opening `packages/contracts/src/opening.ts` (plan
  010 C11: built behind a switch, flood on a1p7) and the system-view question
  `packages/contracts/src/claims/claim-reading.ts` (approved 2026-12-04, ruling 18; "no page asks it yet", opening.ts).
- **Not seen:** the content of all seven videos (no transcript or caption exists in the authoring; each is described from
  its title, prompt and the question beside it); every picture beyond its caption and credit (three have no caption at
  all: the a3p4 and a5p4 simulation snapshots and the a4p5 levee-placing cartoon); the PBS player; the Flood Explorer and
  Lab model on screen (no browser; their surfaces are from code and bundle strings; map labels from the label PNGs).

---

## Part 1. The content inventory

One row per item a student meets, in module order. Ids are `<page>-<ref>` (`q` = a question's own prompt, options,
feedback or hint; questions that carry no information of their own are in A1 and enter the map as *elicited-by* edges).
"Helps read" names the simulation surface element (below) the item explains. *Generated.*

| Id | Kind | Title | Carries | Concepts | Helps read |
|---|---|---|---|---|---|
| a1p1-165598 | reading | Welcome and survey framing | The module is about flood risks and impacts. | no concept: a welcome before the demographic survey |  |
| a1p2-161025 | reading | Introduction to river floods | Floods are the most frequent natural disaster (WHO) and among the most destructive. Floods happen near coasts or inland near rivers. Floods bring dangerous currents and deep water to usually dry neighbourhoods and can kill. Guiding question: how might river flood risks and impacts change over the next 100 years? | CN-F-river-flood-phenomenon, K-LP-F-C1, CN-F-strong-currents, CN-F-inundation |  |
| a1p2-103716 | video | PBS video: the 2019 Midwest floods *(not seen: The video itself (PBS player, external); its content is inferred from the question beside it.)* | (From 22229's prompt and keyed options, not from the video) people lost fresh water, homes were damaged, farms, animals and crops were ruined, people evacuated, roads and bridges closed. | CN-F-flood-impacts, ST-F-033, CN-F-river-flood-phenomenon |  |
| a1p2-q22229 | question prompt that carries information | Q: how were people in the video impacted? | Every option is keyed true: no fresh water, homes damaged, farms ruined, evacuation, roads and bridges closed. | CN-F-flood-impacts, ST-F-033 |  |
| a1p3-161026 | reading | Floods happen! (satellite images) | Scientists monitor rivers and floods with maps, photographs and models. Satellite pictures compare one stretch of the Missouri River in 2018 (normal) and 2019 (flood). Dark blue in the picture is the extent (area covered) of the water. | CN-F-models-as-tools, CN-F-read-map-water |  |
| a1p3-22234 | photograph | Satellite pair: Missouri River at Omaha, 2018 and 2019 (NASA) *(not seen: The picture itself; only its caption and the page text were read.)* | The same river stretch without and with a flood: the flooded land lies along the river. | ST-F-001, CN-F-floodplain, CN-F-read-map-water |  |
| a1p4-161027 | reading | The Flood Diamond (why people live by rivers) | Rivers flooded each year and laid down mineral-rich soil good for farming, so civilisations grew along rivers. Farms, towns and cities lie on river banks; half the world's people live within 5 miles of fresh water. Scientists consider four main factors in a flood, shown as the Flood Diamond. | CN-F-flood-benefits, CN-F-why-live-near-rivers, CN-F-flood-diamond |  |
| a1p4-22235 | diagram | The Flood Diamond (four factors) *(not seen: The diagram's drawing; only the caption was read.)* | Four factors of flooding: precipitation, topography, permeability, water table. | CN-F-flood-diamond, CN-F-topography, CN-F-permeability, CN-F-water-table |  |
| a1p4-22238 | photograph | Photo: Silverton, Colorado, below mountains *(not seen: The photo. Inferred: this real Silverton, Colorado, shares a name with the model's Silverton, which is a different, fictional place.)* | A small town at the foot of mountains with a river running past it. | CN-F-water-flows-downhill, CN-F-topography |  |
| a1p4-q22236 | question prompt that carries information | Q: which Flood Diamond factor is about slope? (definitions in the options) | Precipitation is rain and snow; topography the elevation of the land; permeability the ease with which water can pass through a surface; the water table the upper surface of water in the ground. Feedback on a wrong choice: think about the elevation of the land. | CN-F-topography, CN-F-permeability, CN-F-water-table, CN-F-flood-diamond |  |
| a1p4-q22237 | question prompt that carries information | Q: what happens to rain on the hills? (all options keyed) | Rain may turn to ice and snow, flow down the mountain into the river, soak into the ground, or evaporate. | CN-F-where-rain-goes, CN-F-water-flows-downhill |  |
| a1p5-161028 | reading | A river runs through it (topography, rivers flow downhill) | Topography is the shape of the land; a topographic map shows mountains, valleys and rivers. Rivers start high; tributaries join into a larger river. Rivers always flow downhill, from higher to lower ground, because of gravity, to a lake or the ocean. | CN-F-topography, CN-F-water-flows-downhill, CN-F-river-flow-direction, CN-F-upstream-water |  |
| a1p5-22243 | diagram | Diagram: the course of a stream (NPS) *(not seen: The diagram; zones are known only from the questions beside it.)* | A stream runs from mountains to the sea; the questions name three zones (steep, middle, low and flat). | CN-F-flow-speed-slope, CN-F-floodplain, CN-F-water-flows-downhill |  |
| a1p5-q22239 | feedback text | Q: where does water flow fastest? (feedback) | The steep slope lets water rush through quickly; think how fast water moves in a waterfall. | CN-F-flow-speed-slope |  |
| a1p6-161029 | instruction | Life in the past: reading the Silverton relief map | The picture is a rural area called Silverton. Darker shaded areas are steeper. | CN-F-read-relief-shading, CN-F-time-period-maps | SIM-FE-topo-key, SIM-FE-map-terrain |
| a1p6-22248 | map | Map: the topography of Silverton (areas A to D) *(not seen: The map image; only its caption was read.)* | A shaded-relief map of the model's Silverton with lettered areas (letters known from the questions). | CN-F-read-relief-shading, ST-F-001 | SIM-FE-topo-key, SIM-FE-map-terrain |
| a1p7-161030 | reading | Flood Explorer: check your prediction; models as tools | Models are another tool scientists use to think about flooding and predict where floods might occur. A video shows how to use the Flood Explorer. | CN-F-models-as-tools |  |
| a1p7-22253 | video | Video: how to use the Flood Explorer *(not seen: The video's content: no transcript or caption in the authoring; what it covers is inferred from its title.)* | (Title and prompt only) how to use the Flood Explorer's controls and displays. | CN-F-storm-amount-duration, CN-F-starting-water-level-control, CN-F-read-flood-graph, CN-F-model-time | SIM-FE-rain-amount, SIM-FE-storm-duration, SIM-FE-starting-water-level, SIM-FE-graph, SIM-FE-time-slider |
| a1p7-161031 | instruction | A big storm is on the way (set-up) | A big rainstorm is coming to Silverton. Set Amount of Rain to heavy, Storm Duration to long, Starting Water Level medium; press Start; the flood takes a few seconds to develop. | CN-F-river-flood-phenomenon, CN-F-storm-amount-duration | SIM-FE-rain-amount, SIM-FE-storm-duration, SIM-FE-starting-water-level |
| a1p7-103717 | simulation placement | Flood Explorer placement (Silverton, past; maps and graph) | One prescribed run (heavy, long, medium) to check the a1p6 prediction. | ST-F-001, ST-F-004, ST-F-032 |  |
| a1p7-q22251 | feedback text | Q: maximum total area flooded (feedback) | Wrong answers: check the vertical axis. The keyed answer is 1400 acres but its feedback says 'around 2000 acres'. | CN-F-read-flood-graph, ST-F-003 | SIM-FE-graph |
| a1p7-q22252 | feedback text | Q: how many days did Silverton flood? (feedback) | Wrong answers: check the horizontal axis (days). | CN-F-read-flood-graph | SIM-FE-graph |
| a1p7-161032 | definition | Floodplains (definition) | Low-lying areas next to rivers that fill with water after a large rainstorm are called floodplains. | CN-F-floodplain, ST-F-001 |  |
| a1p7-22254 | photograph | Photo: a flooded floodplain *(not seen: The photo; caption only.)* | A floodplain under water. | CN-F-floodplain |  |
| a1p8-161033 | reading | Topography changes little over time | Topography is a very important factor in which areas flood. Topography changes very little over time. | CN-F-topography, ST-F-001 |  |
| a1p8-22261 | photograph | Satellite pair again (Omaha) *(not seen: The picture; caption only.)* | The same before-and-after pair, used for the questions on why areas flooded and will again. | ST-F-001, CN-F-read-map-water |  |
| a1p9-161034 | reading | Flood magnitudes: real data on trends | Scientists use past and current flood data to see whether flood magnitude (size) changes over time. On the map, larger triangles mean a larger increase in flood size. | CN-F-real-flood-trends, CN-F-flood-size-measures |  |
| a1p9-22265 | data map | Map: trends in US flood magnitude, 1920s to 2008 *(not seen: The map; caption only.)* | Triangle size is the trend's size; green is increasing, brown decreasing. | CN-F-real-flood-trends |  |
| a2p1-161035 | reading | Let it rain: storms vary; risk defined; how flood size is measured | Storms vary in length (duration) and intensity (how much rain). Both the storm's duration and the amount of rain influence the risk of flooding. Risk is the likelihood of people and their property being impacted by floods. Flood size is measured by the total flooded area on the graph; keep track of your runs. | CN-F-storm-amount-duration, CN-F-hazard-impact-risk, CN-F-flood-size-measures, ST-F-008 | SIM-FE-rain-amount, SIM-FE-storm-duration, SIM-FE-graph |
| a2p1-103719 | simulation placement | Flood Explorer placement (Silverton; the free storm page) | Rain amount and storm duration free (Light/Med/Heavy; Short/Medium/Long); water level held at medium by the text. | ST-F-008, ST-F-005, ST-F-006, ST-F-032 |  |
| a2p1-161036 | instruction | The graph shows Total Flood Area over Time | The Flood Explorer's graph shows the total land flooded at any time during the storm. | CN-F-read-flood-graph | SIM-FE-graph |
| a2p1-q22266 | hint | Q: maximum acres, heavy and long (hint) | Hover over the graph line to see the exact acres; use the Time (days) slider to rewind and replay the flood. | CN-F-read-flood-graph, CN-F-model-time | SIM-FE-graph, SIM-FE-time-slider |
| a2p1-q22269 | question prompt that carries information | Q: hold rain heavy and water medium; vary duration | An instruction to hold two settings and vary the third. | ST-F-007, ST-F-008 |  |
| a2p1-q22267 | hint | Q: which combination floods? (hint) | Run three experiments (very long and light; long and medium; short and heavy) and look at the acres graph for each. Very Long is not offered on this page. | ST-F-008, CN-F-read-flood-graph | SIM-FE-storm-duration, SIM-FE-graph |
| a2p2-161037 | reading | Once-in-a-lifetime floods: what is a 500-year flood? | Elkader, Iowa, had 500-year floods in 1991, 1999, 2004, 2008 and 2016 ('five in only 25 years'). A 500-year flood is a certain height (level) of the river. From historical data, that level 'would be expected once every 500 years'. Flood extent (size) is measured in acres; this activity explores precipitation and the water table. | CN-F-recurrence-interval, CN-F-river-stage, CN-F-flood-size-measures, MC-F-100yr-schedule |  |
| a2p2-22270 | map | Map: simulated 10-year flood, Elkader (IFIS) *(not seen: The map; caption only.)* | The area a 10-year flood covers. | CN-F-recurrence-interval, ST-F-041 |  |
| a2p2-22271 | map | Map: simulated 500-year flood, Elkader (IFIS) *(not seen: The map; caption only.)* | The (larger) area a 500-year flood covers. | CN-F-recurrence-interval, ST-F-041 |  |
| a2p2-q22272 | feedback text | Q: which flood covers a greater area? (feedback) | A 10-year flood level is expected on average about once every 10 years and is not as extreme as a 500-year flood. A 500-year flood has extremely high water and much area flooded. | CN-F-recurrence-interval, ST-F-041 |  |
| a2p2-q22273 | feedback text | Q: which flood is more likely? (feedback) | 10-year floods are expected on average about once every 10 years. Several 500-year floods at Elkader was very unlikely; '500-year floods are only expected to happen once every 500 years'. | CN-F-recurrence-interval, MC-F-100yr-schedule |  |
| a2p2-161038 | reading | Real photos of Elkader in 2016 | The 2016 flood was a 500-year flood, the fifth in the past 30 years (the page above says 25; a2p7's question says 'four times in 27 years'). | CN-F-recurrence-interval, ST-F-037 |  |
| a2p2-22274 | photograph | Photo: Elkader town flooding, 2016 (NWS) *(not seen: The photo; caption only.)* | A town under flood water. | CN-F-flood-impacts |  |
| a2p2-22275 | photograph | Photo: rural flooding on the Turkey River, 2016 (NWS) *(not seen: The photo; caption only.)* | Farmland under flood water. | CN-F-flood-impacts |  |
| a2p3-161039 | reading | Rainy days ahead: precipitation and trends | Low-lying areas near rivers, called floodplains, flood first (recalled from Activity 1). Precipitation (snow and rain) varies from year to year; many dry years in a row are a trend and may be a drought. Some US areas have had more precipitation than the national average. | CN-F-floodplain, CN-F-real-flood-trends, CN-F-climate-vs-weather |  |
| a2p3-22281 | data map | Map: precipitation change 1991-2012 vs 1901-1960 *(not seen: The map; caption only.)* | Colours show the change in annual precipitation; the Midwest and Southwest are outlined. | CN-F-real-flood-trends |  |
| a2p3-22277 | data map | Map: flood magnitude trends (second use) *(not seen: The map; caption only.)* | Upright triangles increase, upside-down decrease, in large floods 1920-2008. | CN-F-real-flood-trends |  |
| a2p4-161040 | reading | Monitoring rivers | Scientists monitor rivers' water level and flow with instruments to forecast floods. | CN-F-stream-gauge-warning, CN-F-river-stage |  |
| a2p4-22288 | video | Video: stream gauges in Raleigh, NC *(not seen: The video's content; inferred from its prompt and the question beside it.)* | (Prompt and 22285's keyed options) gauges help decide road closures and evacuations, when to lower nearby lakes, predict floods, keep residents safe. | CN-F-stream-gauge-warning |  |
| a2p4-22289 | photograph | Photo: a stream gauge in the Big Wood River, Idaho (USGS) *(not seen: The photo; caption only.)* | A gauge measures the water level in a river. | CN-F-river-stage, CN-F-stream-gauge-warning |  |
| a2p4-q22285 | question prompt that carries information | Q: how is gauge information used? (all options keyed) | Gauge data informs road closures and evacuations, lowering nearby lakes, flood prediction, residents' safety. | CN-F-stream-gauge-warning |  |
| a2p4-q22287 | question prompt that carries information | Q: discharge (definition and feedback) | Gauge data helps calculate discharge (streamflow): the volume of water moving down a river per unit of time. Higher than normal discharge means a high likelihood of flooding; discharge is 'definitely related to flood risk'. | CN-F-discharge, CN-F-river-stage |  |
| a2p5-161041 | reading | Water model: water already in the ground; the water table | Rain adds water to the ground; the ground usually already holds water. Dig far enough near a river and you reach a level saturated with water. The water table marks the surface of that water; visible in rivers, not underground; its level varies. Run the model and try different starting water levels. | CN-F-water-in-ground, CN-F-water-table, CN-F-starting-water-level-control | SIM-LAB-water-table, SIM-LAB-start-level |
| a2p5-103720 | simulation placement | Lab water model: water table | A side view of ground, banks and a river; rain amount and starting water level can be changed. | ST-F-034, CN-F-read-lab-water-table |  |
| a2p5-22294 | diagram | Diagram: the water table *(not seen: The drawing; caption only.)* | The water table is the boundary between saturated and unsaturated ground. Below it, water fills the spaces between sediments. A river is where the water table is above the land's surface. | CN-F-water-table, CN-F-water-in-ground, MC-F-groundwater-lake | SIM-FE-gauge-cross-section, SIM-LAB-water-table |
| a2p5-q22290 | question prompt that carries information | Q: what happens to the water table when rain falls? (options) | The options distinguish the water table near the river from in the river. | CN-F-water-table, MC-F-rain-only-in-river |  |
| a2p6-161042 | instruction | Starting water level: the three stream gauges and their cross-sections | Gauge 1 is on undeveloped land, gauge 2 near Hidden Valley Farm, gauge 3 near the edge of Silverton. Each gauge has a cross-section view showing how the water table's height changes as it rains. In the cross-section, blue is water underground and the dark blue line is the top of the water table. | CN-F-read-gauge-cross-section, CN-F-gauge-locations, CN-F-water-table | SIM-FE-gauge-cross-section, SIM-FE-gauge-markers |
| a2p6-22297 | video | Video: the stream gauges in the Flood Explorer *(not seen: The video's content beyond its prompt.)* | (Prompt only) repeats the cross-section key: blue is water underground, the dark blue line the top of the water table. | CN-F-read-gauge-cross-section, CN-F-water-table | SIM-FE-gauge-cross-section, SIM-FE-river-stage-graph |
| a2p6-161043 | instruction | Investigate starting water levels (three prescribed runs) | Set heavy rain and a medium storm; run at low, medium and high starting water level; examine all three gauges. | CN-F-starting-water-level-control, ST-F-011, ST-F-007 | SIM-FE-starting-water-level, SIM-FE-gauge-cross-section |
| a2p6-103721 | simulation placement | Flood Explorer placement (Silverton; three gauges) | Three prescribed runs at low, medium and high starting level; gauges 1 to 3. | ST-F-011, ST-F-010, ST-F-034, ST-F-013 |  |
| a2p6-q22298 | question prompt that carries information | Q: low starting level, which areas flood? (options name the gauge places) | Gauge 1 is the undeveloped area, gauge 2 Hidden Valley Farm, gauge 3 near the edge of Silverton. | CN-F-gauge-locations | SIM-FE-gauge-markers |
| a2p6-q22300 | question prompt that carries information | Q: highest risk of flood damage (prompt defines risk) | Check the water level at all three gauges. Consider both the likelihood of flooding and the damage it can cause in the area. | CN-F-hazard-impact-risk, ST-F-013 | SIM-FE-gauge-cross-section |
| a2p7-161044 | case study | Turkey River: three factors | Precipitation, topography and the water table influence the likelihood of flooding; apply them to the Turkey River. | CN-F-flood-diamond, ST-F-037 |  |
| a2p7-22306 | photograph | Photo: Elkader town flooding (second use) *(not seen: The photo; caption only.)* | A town under flood water. | CN-F-flood-impacts |  |
| a2p7-22307 | photograph | Photo: rural Turkey River flooding (second use) *(not seen: The photo; caption only.)* | Farmland under flood water. | CN-F-flood-impacts |  |
| a3p1-161045 | reading | More people, more people at risk | Some US areas are more likely to flood now than in the past. People did not move away from rivers: rivers carry trade and offer jobs and homes. | CN-F-why-live-near-rivers, CN-F-urbanization, CN-F-real-flood-trends |  |
| a3p1-22310 | image | Drawing: Kansas City in 1869 *(not seen: The drawing; caption only.)* | A small city by the river. | CN-F-urbanization |  |
| a3p1-22311 | photograph | Photo: Kansas City in 2007 *(not seen: The photo; caption only.)* | A large city built up along the river. | CN-F-urbanization |  |
| a3p1-q22309 | question prompt that carries information | Q: how have buildings and roads changed flooding? (prompt) | Consider both the likelihood of flooding and the damages to people. | CN-F-hazard-impact-risk, ST-F-013 |  |
| a3p2-161046 | reading | That's how we flow: development and permeability | As a city grows, farms and forests become houses, schools and roads. Covering land with pavement and buildings makes it hard or impossible for rain to pass into the ground. Scientists call this the permeability of the surface, the fourth Flood Diamond factor. | CN-F-urbanization, CN-F-impermeable-surfaces, CN-F-permeability, ST-F-035 |  |
| a3p2-103723 | simulation placement | Lab water model: permeability (farm and pavement) | Rain on a green farm surface and a black paved surface side by side; follow a droplet. | ST-F-035, CN-F-read-lab-permeability |  |
| a3p2-22410 | diagram | Diagram: Flood Diamond, permeability highlighted *(not seen: The drawing; caption only.)* | Permeability is the fourth factor. | CN-F-flood-diamond, CN-F-permeability |  |
| a3p2-161047 | instruction | Lab model instructions: farm and pavement; follow a droplet | Green is a field or farm, black a paved area like a parking lot. Run the model and follow droplets to see how water moves on and below each surface. | CN-F-read-lab-permeability | SIM-LAB-permeability, SIM-LAB-droplet |
| a3p2-q22314 | question prompt that carries information | Q: which surface is less permeable? (definition and feedback) | A high-permeability surface lets water move through it quickly; a low-permeability one slows it. Feedback: drops on the paved area run off rather than sinking in. | CN-F-permeability, ST-F-035 |  |
| a3p3-161048 | reading | Permeability: Silverton (1800s) becomes Silver City (today) | Silverton is a rural town in the 1800s with little development. Silver City is the same area today: more people; farms and parks, and city and suburban areas. | CN-F-time-period-maps, CN-F-urbanization | SIM-FE-place-labels |
| a3p3-22322 | map | Maps: Silverton beside Silver City *(not seen: The maps; caption only.)* | The same area in the 1800s and today. | CN-F-time-period-maps | SIM-FE-place-labels, SIM-FE-presets |
| a3p4-161050 | instruction | Local effects: compare Silverton and Silver City in the same storm | Over 100 years Silverton became Silver City. A given snapshot shows a large flood in Silverton with heavy rain, a long storm and a high starting level. | CN-F-time-period-maps, ST-F-014, ST-F-015 |  |
| a3p4-22330 | image (simulation snapshot) | Snapshot: Silverton's flood (heavy, long, high) *(not seen: The snapshot itself has no caption; whether it shows the graph, the map or both was not seen.)* | (From the page text) the other arm of the comparison: the past map's flood under the same storm. | ST-F-014, CN-F-read-flood-graph |  |
| a3p4-103724 | simulation placement | Flood Explorer placement (Silver City, present; opens on the permeability layer) | One prescribed run (heavy, long, high) compared with a given Silverton snapshot. | ST-F-014, ST-F-015, ST-F-013, ST-F-016, ST-F-033 |  |
| a3p4-161051 | instruction | The snapshot on the right shows a large flood in Silverton | Repeats the snapshot's set-up. | ST-F-014 |  |
| a3p4-161052 | instruction | Run Silver City under the same conditions | Set heavy, long, high; use observations from the map and the graph. | CN-F-read-flood-graph, CN-F-read-map-water | SIM-FE-graph, SIM-FE-map-water |
| a3p4-q22327 | question prompt that carries information | Q: explain greater risk (prompt) | Consider both changes in the likelihood of flooding and the people and properties resulting from urbanization. | CN-F-hazard-impact-risk, ST-F-013 |  |
| a3p4-q22326 | question prompt that carries information | Q: what happens along Route 8? (prompt) | Route 8 is in the bottom right of the map; how does what happens there affect people across the region? | ST-F-033, CN-F-place-functions | SIM-FE-highway-shields |
| a3p5-161053 | reading | Flash flood! Floods happen two ways | 'In the two models that you used in this activity' floods occur two ways: rivers overflow, or rain water stays on the surface and the ground cannot absorb it. | CN-F-two-ways-floods, ST-F-040, CN-F-flash-flood |  |
| a3p5-22333 | video | Video: flash floods (NOAA) *(not seen: The video's content: no transcript; the prompt field reads only 'NOAA'.)* | (Title and credit only) flash flooding. | CN-F-flash-flood |  |
| a3p5-q22331 | question prompt that carries information | Q: why flash floods in developed areas? (options) | The options name four factors (flatter topography, more rain, lower water tables, fewer permeable surfaces); the key is permeability. | CN-F-flash-flood, CN-F-impermeable-surfaces |  |
| a3p6-161054 | case study | Greening up the river banks: St. Louis | St. Louis is built on floodplains of three rivers. Large areas of low-permeability surface tend to increase the severity of floods. St. Louis has tried to combat this. | ST-F-014, CN-F-green-space, CN-F-floodplain |  |
| a3p6-22337 | photograph | Photo: Gateway Arch, downtown St. Louis on the river *(not seen: The photo; caption only.)* | A grassy park lies between the river and the buildings (from 22334's key). | CN-F-green-space |  |
| a3p6-q22336 | question prompt that carries information | Q: the combination of conditions for the most extreme floods (fill-in) | 'While any one factor in the Flood Diamond could cause a flood …' precipitation, level of terrain, permeability and water table set high or low. | ST-F-028, CN-F-flood-diamond |  |
| a4p1-161055 | reading | Flood hazards: people live by rivers (Pittsburgh 1996) | 41 million people in the US lived next to rivers at risk of flood damage (Yale study, 2018), and more move there each year. Pittsburgh lies where two rivers join; its 1996 flood came from heavy rain and snowmelt: no deaths, enormous damage. | CN-F-why-live-near-rivers, CN-F-other-flood-causes, CN-F-flood-impacts |  |
| a4p1-22338 | photograph | Photo: Pittsburgh, where two rivers join *(not seen: The photo; caption only.)* | The Allegheny and Monongahela merge into the Ohio. | CN-F-why-live-near-rivers, CN-F-river-flow-direction |  |
| a4p1-161056 | definition | A flood is a natural phenomenon that causes hazards | A flood is a natural phenomenon that causes hazards that can harm people, property and resources. Natural hazards create risks when they happen close to where people live. | CN-F-phenomenon-vs-hazard, CN-F-hazard-impact-risk, K-LP-F-C2 |  |
| a4p1-q22340 | question prompt that carries information | Q: why don't people move away? (all options keyed) | Jobs, family, recreation and education keep people in flood-prone places. | CN-F-why-live-near-rivers |  |
| a4p2-161057 | definition | Inundation (definition) | Inundation is water flowing above normally dry ground in a flood: from a few inches to whole houses; the more water, the more danger. | CN-F-inundation |  |
| a4p2-22345 | photograph | Photo: a submerged neighbourhood in Michigan *(not seen: The photo; caption only.)* | Houses nearly under water. | CN-F-inundation, CN-F-flood-impacts |  |
| a4p2-q22341 | question prompt that carries information | Q: impacts of inundation (all keyed; feedback) | Ruined furniture and clothes, damaged cars, unsafe structures, polluted standing water that makes people sick, roads washed away; 'there are even more impacts'. | CN-F-flood-impacts, CN-F-inundation |  |
| a4p2-q22344 | question prompt that carries information | Q: impacts on a farm (options) | Animals drown, food cannot be sold, farm chemicals spread (keyed); 'crops watered' and 'tractors washed clean' are not. | CN-F-flood-impacts |  |
| a4p2-q22342 | question prompt that carries information | Q: benefits of flooding (prompt and options) | 'It might seem like there are only negative impacts … there are some benefits, too!': soil moisture, nutrients, replenished water. | CN-F-flood-benefits |  |
| a4p3-161058 | reading | Strong currents | Floods can bring fast-moving water (strong currents). In the video a heavy rain made the river overflow its banks. | CN-F-strong-currents, CN-F-river-flood-phenomenon |  |
| a4p3-22351 | video | Video: a river floods a suburban neighbourhood *(not seen: The video (stock footage); no transcript.)* | (Prompt, and 22348's prompt) a river flooding a neighbourhood after heavy rain, while the sun shines. | ST-F-032, CN-F-strong-currents |  |
| a4p3-q22346 | question prompt that carries information | Q: harms of strong currents (options) | Eroding banks, knocking down houses, washing chemicals into the river, carrying cars away. | CN-F-strong-currents, CN-F-flood-impacts |  |
| a4p3-q22348 | question prompt that carries information | Q: a rainstorm caused this flood but it is sunny (prompt) | The prompt states that flooding happened after the rain stopped. | ST-F-032, MC-F-floods-stop-with-rain |  |
| a4p3-161059 | reading | Warning people: currents are deadly | Many people are injured or die by being swept away by flood currents; the National Weather Service warns residents. | CN-F-strong-currents, CN-F-risk-communication |  |
| a4p3-22349 | video | Video: 'Turn Around, Don't Drown' (NWS) *(not seen: The video's content beyond its prompt.)* | (Prompt only) the hazards of strong currents, in a song. | CN-F-risk-communication, CN-F-strong-currents |  |
| a4p4-161060 | definition | Building barriers: levees (definition) | Dams, spillways and levees are used to control flooding. Levees are high barriers built along rivers, of dirt, concrete or wood. | CN-F-levee, CN-F-mitigation-options |  |
| a4p4-22352 | photograph | Photo: a concrete levee *(not seen: The photo; caption only.)* | A concrete wall along a river in a city. | CN-F-levee |  |
| a4p4-22353 | photograph | Photo: repairing a breached levee (Army Corps, 2019) *(not seen: The photo; caption only.)* | A levee (a grassy bank) was breached in a flood and is being repaired. | CN-F-levee, CN-F-about-this-model |  |
| a4p4-q22354 | question prompt that carries information | Q: which Flood Diamond side does a levee change? (options) | The options pair a levee with each factor; the key is topography (the Teacher Edition accepts the others). | ST-F-036, CN-F-levee |  |
| a4p5-161061 | instruction | Levees: Silver City's resources and the mayor's plan | Silver City has built hospitals, markets, parks and roads. The mayor plans levees to protect city resources. Levees are expensive; as in the real world you cannot build one along the whole river. | CN-F-levee-tool, CN-F-place-functions, CN-F-time-period-maps | SIM-FE-levee-button, SIM-FE-poi-labels |
| a4p5-q22359 | question prompt that carries information | Q: which places have major flood damage? (place names) | Names the places on the present map: airport, Brookside University, Bend Elementary, grocery store, retirement village. | CN-F-place-functions | SIM-FE-poi-labels |
| a4p5-165708 | instruction | Investigate which areas flood before placing levees | With heavy rain, a long storm and a high starting level, find which areas flood. | CN-F-place-functions, ST-F-001 | SIM-FE-poi-labels, SIM-FE-map-water |
| a4p5-161062 | instruction | Protect the hospital; levee instructions below | The mayor wants to protect the hospital. | CN-F-levee-tool | SIM-FE-levee-button |
| a4p5-353306 | image (instructions) | Picture: how to place levees (cartoon) *(not seen: The picture has no caption or alt text; its content was not seen.)* | (Inferred from the text above it) how to place levees in the Flood Explorer. | CN-F-levee-tool | SIM-FE-levee-button, SIM-FE-levee-line |
| a4p5-103725 | simulation placement | Flood Explorer placement (Silver City; up to 10 levees; street map) | Place levees to protect the hospital; one more place to protect. | ST-F-019, ST-F-021, ST-F-023, ST-F-022 |  |
| a4p5-q22360 | instruction | Q: snapshot at the river's highest point (instruction) | Set long, heavy, high; snapshot when the river is at its highest. | CN-F-model-time, CN-F-levee-tool | SIM-FE-time-slider |
| a4p6-161063 | case study | Unintended consequences: Valley Park's levee | Valley Park, Missouri, built a 3-mile levee (1994-2007) against the Meramec River; the red line on the map is the levee. | CN-F-levee |  |
| a4p6-q22363 | feedback text | Q: what did Valley Park's levee protect? (feedback) | The levees were built to surround Valley Park; find the thick red line labelled 'Levee'. | CN-F-levee |  |
| a4p6-22364 | map | Map: Valley Park levee and Fenton (Google Maps) *(not seen: The map; caption only. Which way the river flows is not stated in the caption.)* | The levee surrounds Valley Park; Fenton is outlined. | ST-F-030, CN-F-river-flow-direction |  |
| a4p6-161064 | case study | Fenton flooded worse; residents blame the levee | Valley Park has had no inundation since the levee was finished in 2007. Fenton, downstream, had an extreme flood in 2017; many residents blame Valley Park's levee. | ST-F-030, CN-F-river-flow-direction |  |
| a4p6-22365 | map | Map: USGS flood-inundation maps, Valley Park and Fenton, 2017 *(not seen: The map; caption only.)* | The 2017 flood's extent. | ST-F-030, CN-F-hazard-map |  |
| a4p7-161065 | reading | Can you protect everyone? (levees can make it worse elsewhere) | Levees protect centres of population and infrastructure. Levees can make flooding worse in other areas. Levees can go on one or both sides; placement depends on the topography and what is to be protected. | ST-F-023, CN-F-vulnerability, CN-F-levee-tool |  |
| a4p7-161066 | instruction | Run several experiments with levees | Heavy rain, long storm, medium starting level; place levees to minimise flood damage risks. | CN-F-levee-tool | SIM-FE-levee-button |
| a4p7-103726 | simulation placement | Flood Explorer placement (Silver City; levees on either bank) | Several experiments with levees to minimise flood damage risks. | ST-F-023, ST-F-020, ST-F-024, ST-F-025 |  |
| a4p7-q22366 | question prompt that carries information | Q: gauge 1 lies between Waterworks Park and the Retirement Village (prompt) | Gauge 1 is on the river between a park and a retirement village. | CN-F-place-functions, CN-F-vulnerability | SIM-FE-gauge-markers, SIM-FE-poi-labels |
| a5p1-161067 | reading | Back to the future: climate and the two graphs | Climate is the long-term weather pattern of an area. Scientists have monitored temperature and precipitation for about 100 years. The left graph shows each year's departure from the 1951-1980 average; the right how warming changes water vapour and precipitation. | CN-F-climate-vs-weather, CN-F-temp-anomaly |  |
| a5p1-22373 | data graph | Graph: global air temperature anomaly 1880-2021 (NASA) *(not seen: The graph; caption only.)* | Temperatures compared with the 1951-1980 average. | CN-F-temp-anomaly |  |
| a5p1-22374 | data graph | Graph: warming and water vapour (Climate Central) *(not seen: The graph; caption only.)* | As the air warms, more water evaporates; each 1°F of warming lets the air hold about 4% more water vapour. | CN-F-warming-heavier-rain |  |
| a5p1-q22371 | question prompt that carries information | Q: temperature anomaly (definition and feedback) | An anomaly is the difference between one year's average and the average over many years. Feedback: the red areas are higher than average. | CN-F-temp-anomaly |  |
| a5p1-q22372 | question prompt that carries information | Q: water vapour and rain (prompt) | A 1°F rise gives 4% more water vapour in the air. | CN-F-warming-heavier-rain |  |
| a5p2-161068 | reading | Extreme rainfall | Many US areas have had more extreme rainfall because of rising temperatures. Extreme rainfall: the amount and the duration much greater than normal. | CN-F-warming-heavier-rain, CN-F-extreme-rain-setting, ST-F-026 | SIM-FE-rain-amount |
| a5p2-161069 | instruction | Two experiments, record maximum acres | Run heavy, long, high; then extreme, very long, high; record each maximum. | CN-F-read-flood-graph, CN-F-extreme-rain-setting | SIM-FE-graph, SIM-FE-rain-amount, SIM-FE-storm-duration |
| a5p2-103727 | simulation placement | Flood Explorer placement (Silver City; Extreme and Very Long offered; 2D) | Two prescribed runs: heavy and long, then extreme and very long. | ST-F-026, ST-F-032, ST-F-022, ST-F-033 |  |
| a5p2-q22375 | question prompt that carries information | Q: places that affect the most people (names) | Hospital, Bend Elementary, airport, retirement village, Bend Fields, Hidden Valley Farms. | CN-F-place-functions, ST-F-022 | SIM-FE-poi-labels |
| a5p3-161070 | reading | Urbanization and the future map | 83% of the US population lives in urban areas (64% in 1950), 89% projected by 2050. Growing towns add houses, buildings and roads. The Flood Explorer's 'future' map, Silver Metropolis, is Silver City 100 years on. | CN-F-urbanization, CN-F-time-period-maps | SIM-FE-presets |
| a5p3-22380 | map | Maps: permeability of Silver City and Silver Metropolis *(not seen: The maps; caption only. The caption says red; the Flood Explorer's key says orange (simulation surface).)* | Low permeability (urban) is red, medium (suburban) yellow, high (rural) green. | CN-F-read-permeability-layer, CN-F-time-period-maps | SIM-FE-perm-key |
| a5p4-161071 | reading | Future problems: compare Silver Metropolis and Silver City | Compare the two maps to see what more urbanization does to flooding and risk. | ST-F-027 |  |
| a5p4-161073 | instruction | Heading: Snapshot of Silver City | A label. | no concept: a heading |  |
| a5p4-22389 | image (simulation snapshot) | Snapshot: Silver City flood (heavy, long, high) *(not seen: The snapshot has no caption; not seen.)* | (From the page text) the other arm: the present map's flood under the same storm. | ST-F-027 |  |
| a5p4-161074 | instruction | Heading: Flood Explorer: Silver Metropolis | A label naming the map. | CN-F-time-period-maps |  |
| a5p4-103728 | simulation placement | Flood Explorer placement (Silver Metropolis, future; permeability picture, no key by code reading) | One prescribed run compared with a given Silver City snapshot. | ST-F-027, ST-F-028, ST-F-015, ST-F-016 |  |
| a5p4-161072 | instruction | Run Silver Metropolis with the same storm | Look at the snapshot, then run heavy, long, high on Silver Metropolis. | ST-F-027 |  |
| a5p5-161075 | reading | Future floods: can levees protect people in extreme rain? | More heavy rain from climate change and more developed land make flood mitigation hard. You may build only 10 levees: levees are expensive. Extreme rain, long storm, medium starting level. | ST-F-031, ST-F-029, CN-F-levee-tool | SIM-FE-levee-button |
| a5p5-103729 | simulation placement | Flood Explorer placement (Silver Metropolis; 10 levees; extreme rain) | Place 10 levees to protect as many people as possible; judge from three gauges. | ST-F-029, ST-F-031, ST-F-030, ST-F-022 |  |
| a5p6-161076 | reading | Putting it all together: Cedar Rapids hazard map | Scientists used a model to make a flood hazard map of Cedar Rapids. Dark red is the river; pink the 100-year floodplain; blue the 500-year floodplain. | CN-F-hazard-map, CN-F-recurrence-interval |  |
| a5p6-22398 | map | Map: flood zones for Cedar Rapids (FEMA 2010) *(not seen: The map; caption only.)* | The 100-year and 500-year flood areas around the river. | CN-F-hazard-map |  |
| a5p6-q22395 | feedback text | Q: the hazard map in 100 years (feedback) | If warming brings more frequent large downpours, the floodplains would be expected to expand. | CN-F-warming-heavier-rain, CN-F-hazard-map, ST-F-026 |  |
| a5p7-161077 | reading | Rainfall events: warmer air, more rain, bigger flood zones | Higher air temperatures cause more evaporation and more precipitation; more precipitation can bring more severe flooding. Many cities are expanding their flood hazard zones. | CN-F-warming-heavier-rain, CN-F-real-flood-trends, ST-F-026 |  |
| a5p7-22405 | data map | Map: flood magnitude trends (third use) *(not seen: The map; caption only.)* | As on a1p9 and a2p3. | CN-F-real-flood-trends |  |
| a5p7-q22401 | question prompt that carries information | Q: reasons for a decrease (prompt lists the factors) | The Flood Diamond's factors: topography, permeability, precipitation, water level. | CN-F-flood-diamond |  |

### The simulations' own surfaces

What each simulation shows or says on screen, and what a student must already know to read it. From the code and
bundle strings (Flood Explorer v2.6.1) and the lab-model branch notes. *Generated.*

| Id | What the surface shows or says | Concepts it presupposes or carries |
|---|---|---|
| SIM-FE-rain-amount | Amount of Rain slider: Light / Med / Heavy / Ext (Ext only where offered); no units | CN-F-storm-amount-duration, CN-F-extreme-rain-setting |
| SIM-FE-storm-duration | Storm Duration menu: Short / Medium / Long / Very Long; never says days (1, 2, 3, 4 days) | CN-F-storm-amount-duration, CN-F-model-time |
| SIM-FE-starting-water-level | Starting Water Level slider: Low / Med / High; unexplained on screen (sets the ground's starting saturation 0, 1/3, 2/3) | CN-F-starting-water-level-control, CN-F-water-table |
| SIM-FE-levee-button | Levee button with the number of levees left (only on a4p5, a4p7, a5p5; 10 each) | CN-F-levee-tool, CN-F-levee |
| SIM-FE-run-buttons | Start/Stop, Restart (keeps settings and levees), Reload (resets); the difference is not stated | CN-F-model-time |
| SIM-FE-time-slider | Time (days) slider 0 to 14; rewinds and replays a run | CN-F-model-time |
| SIM-FE-clock-weather | Clock 'N days M hours' with a weather picture: partly cloudy before day 1, rain icons while it rains, sunny after the rain stops | CN-F-model-time |
| SIM-FE-map-water | Light-blue water over the map, deeper water more opaque; no legend | CN-F-read-map-water |
| SIM-FE-map-terrain | 3D relief, elevation exaggerated 3x, near top-down (2D on a5p2) | CN-F-read-relief-shading, CN-F-topography |
| SIM-FE-gauge-markers | Numbered gauge markers 1 to 3 on the map; a click opens the gauge's tab | CN-F-gauge-locations |
| SIM-FE-levee-line | Placed levees drawn as a pink line on the bank (no raised ground on the map) | CN-F-levee-tool |
| SIM-FE-place-labels | Place labels: Silverton, Hidden Valley Farms, Hidden Lake (past); Silver City, Brookside, Plainsville, Southside, Waterworks Park, Bend Fields, Pine Hill Park (present and future) | CN-F-place-functions, CN-F-time-period-maps |
| SIM-FE-poi-labels | Points of interest: General Store (past); Brookside University, Retirement Village, Bend Elementary, Grocery Store, Hospital, Airport (present); plus theatre, high school, mall, amusement park (future) | CN-F-place-functions, CN-F-vulnerability |
| SIM-FE-highway-shields | Highway shields (8, 90, 52 on the present map); 'Route 8' is a shield, not a word | CN-F-place-functions |
| SIM-FE-presets | Past / present / future maps; no on-screen name of the period; 'Silver Metropolis' appears nowhere on screen (its labels read Silver City) | CN-F-time-period-maps |
| SIM-FE-maps-tab | Maps tab: Street, Topographic, Permeability buttons; the key shows only inside the active button | CN-F-read-permeability-layer, CN-F-read-relief-shading |
| SIM-FE-perm-key | Permeability key: High (rural) green, Medium (suburban) yellow, Low (urban) orange; absent on a5p4 by code reading | CN-F-read-permeability-layer, CN-F-permeability |
| SIM-FE-topo-key | Topographic key: flat and hilly terrain swatches; 'darker shaded areas are steeper' | CN-F-read-relief-shading |
| SIM-FE-graph | Graph: Total Flood Area vs. Time; y 'Flood Area (acres)' 0 to 3400; x 'Time (days)' 0 to 14; one line; hover 'Days, Acres' | CN-F-read-flood-graph, CN-F-acre-unit, ST-F-003 |
| SIM-FE-gauge-cross-section | Gauge tab, 'Stream Gauge N: Cross-section': a side view of banks and river with no labels; blue fill under ground, a dark line (the water table) that rises; water above the ground when flooding; levees drawn as walls | CN-F-read-gauge-cross-section, CN-F-water-table |
| SIM-FE-river-stage-graph | Gauge tab, 'River Stage vs. Time': stage in feet over days, a coloured 'Flood Stage' line (13.6, 15, 28 ft); the hover says 'Acres' | CN-F-flood-stage, CN-F-river-stage |
| SIM-FE-about | About text: models explore the occurrence and extent of floods; cross-sections show how the water table's height is linked to flooding; the graph shows how fast flood water rises and recedes; place levees to mitigate risk; calls the Start button 'Play' | CN-F-models-as-tools, CN-F-read-gauge-cross-section, CN-F-levee-tool |
| SIM-LAB-water-table | Lab water-table model: a side view of sandy ground, grass top, banks and a river; water as blue drops; no numbers, axes or labels | CN-F-read-lab-water-table, CN-F-water-in-ground |
| SIM-LAB-start-level | Lab Starting Water Level pulldown: Low / Medium / High (reloads the model; starts at Low) | CN-F-read-lab-water-table, CN-F-starting-water-level-control |
| SIM-LAB-rain-slider | Lab rain slider: sun to umbrella, no units | CN-F-read-lab-water-table |
| SIM-LAB-permeability | Lab permeability model: green farm (soil) and black pavement side by side, starting dry | CN-F-read-lab-permeability |
| SIM-LAB-droplet | Follow water droplet button: darkens the view except around one drop | CN-F-read-lab-permeability |

What the surfaces **presuppose and never say** (the R list in Part 3 is built from these):

- **Starting Water Level** is a slider labelled Low / Med / High with no explanation; in the model it sets every cell's
  starting saturation (0, 1/3, 2/3), which is what the cross-section's dark line shows. The module never says so on
  a2p6; only the About text links the cross-sections to "the height of the water table".
- **Storm Duration** never says days (Short 1, Medium 2, Long 3, Very Long 4); rain starts at day 1; the clock's weather
  picture turns sunny when the rain stops, with no label.
- **The cross-section** has no text, axis or key; the module's a2p6 text and video are the only key ("the blue colored
  area shows the water underground and the dark blue line is the top of the water table").
- **River Stage vs. Time** has a "Flood Stage" line the module never mentions; its hover says "Acres" for a value in feet.
- **The three maps** carry no period name; the future map's labels read "Silver City", and "Silver Metropolis" appears
  only in the module's text. No curriculum page shows the time-period buttons.
- **The permeability key** shows only inside the active map button, and on a5p4 (`mapType=perm`) probably not at all
  (code reading); a5p3's caption calls the urban colour red, the key orange.
- **Levees** are raised ground in the model, a pink line on the map, and a wall in a cross-section only when placed at a
  gauge. **Route 8** is a numbered shield, not a word. **Acres** are never defined. The About text calls Start "Play".

### What each model does and does not model

| | Flood Explorer (code reading; `015-A2c.md`, INVENTORY) | Lab water model (`016-L0.md`) |
|---|---|---|
| Rain | raises every cell's saturation; **never adds water to a land cell's surface** (no runoff of rain) | drops fall on the surface, soak in or run off |
| Water table | not a variable: the saturation drawn in the cross-section | where the water drops sit relative to the ground |
| Flooding | only river cells overflow, once saturation passes 1; water spreads by elevation; standing water drains by permeability | the river rises; the table reaches the surface at High in the second rain season |
| Land use | three permeability zones per map, fixed per page | farm (soil) against pavement (rock), side by side |
| Levees | 4 m raised cells, 700 m segments, a budget; never breach | none |
| Upstream inflow, flow speed, currents, damage, people, climate, recurrence | **none** | none |
| Time | 14 days; rain from hour 24 for 1 to 4 days | never ends; a model year of 732 ticks |

Two findings from this reading matter for the map. (1) The flood continuing after the rain (ST-F-032) happens in the
Flood Explorer because saturation stays at 1 while water stands, not because water arrives from upstream, which is the
mechanism ST-F-032's approved wording names; the module's own Teacher Edition says the Flood Explorer "do[es] not address
what happens up river" (A1). (2) The module's a3p5 text says that "in the two models" students saw floods come two ways,
the second being rain that stays on the surface; the Flood Explorer cannot show that (code reading), which supports the
owner's hold on ST-F-040.

### Inconsistencies in the content itself (read from the authoring; none checked with students)

- a2p2 says Elkader had "five 500-year floods in only 25 years", the next block "the fifth time … in the past 30 years",
  and a2p7's question 22303 "four times in 27 years".
- a2p2's text and 22273's feedback define a 500-year flood as "expected once every 500 years", which is the schedule idea
  our store treats as the rival ST-F-038; the module then keys "yes, another soon" on 22304.
- 22251's keyed option's feedback says "around 2000 acres" against a key of 1400 (A1); 22377's key is swapped (A1, C1).
- 22298's key ("no flooding anywhere" at a low start) disagrees with our page: the A2c data run on a2p6's settings at Low,
  Heavy, Medium peaked near 447 acres (`docs/completion/015-A2c-data/a2p6-low-heavy-medium.json`, per the agent that read
  it). Whether Concord's page ran other rain values is A1's open question about `?`-prefixed keys.
- The real Silverton, Colorado (a1p4 photo) shares its name with the model's fictional Silverton.

### Teacher Edition window shades (teacher-facing)

Not shown to students; listed because a teacher may say them aloud and because several nodes rest on them. *Generated.*

| Id | Tip | Carries | Concepts |
|---|---|---|---|
| a1p2-te17837 | TE framing: module goals | The module's goal: how precipitation, topography, permeability and water table affect flood risk and impact; precipitation is amplified by climate change, the others by human action. Silverton is the same area as Silver City before development (consistent high permeability). | CN-F-flood-diamond, CN-F-phenomenon-vs-hazard, K-LP-F-C8, CN-F-time-period-maps |
| a1p2-te17838 | TE tip: the class dashboard; early questions elicit prior ideas |  | no concept: classroom tool |
| a1p3-te18811 | TE background: students form their own ideas from real data first | Students explore real data and cases to form their own ideas about why some areas flood. | ST-F-001 |
| a1p3-te17842 | TE tip: Ambitious Science Teaching; incomplete answers are expected |  | no concept: pedagogy |
| a1p4-te17848 | TE discussion: how the four factors connect, before each one | Students explain how the four factors connect before investigating each (the second route to the whole, ANY-F-028-routes). | CN-F-flood-diamond, ST-F-028 |
| a1p6-te17854 | TE tip: a flood as natural phenomenon versus natural hazard | A flood is a natural, often expected event; it becomes a hazard near people; floods benefit ecosystems. | CN-F-phenomenon-vs-hazard, CN-F-flood-benefits |
| a1p7-te18027 | TE how-to: the Flood Explorer's three variables, revealed in stages | Three adjustable variables: Amount of Rain, Storm Duration, Starting Water Level; more features appear later. | CN-F-storm-amount-duration, CN-F-starting-water-level-control |
| a1p7-te17864 | TE digging deeper: free play with the settings | Let students change settings to change the size of the flood. | ST-F-008 |
| a1p8-te17865 | TE background: hazard, impact, risk | A hazard is anything that can harm people or the environment; flood hazards are inundation and strong currents. An impact is an outcome of a hazard, negative or positive. Risk is the likelihood of a hazard causing a specific impact, and is uncertain. | CN-F-hazard-impact-risk, CN-F-inundation, CN-F-strong-currents, CN-F-flood-impacts |
| a1p8-te17870 | TE tip: certainty, from personal to scientific | Claim, explanation, rating of certainty; move from personal to scientific uncertainty. | ST-F-018, ST-F-025 |
| a1p9-te18028 | TE digging deeper: USGS current flood map | An outside interactive map of current flooding. | CN-F-real-flood-trends |
| a1p9-te17874 | TE discussion: who is at risk; the Summary Table | Older, sick and low-income people find preparing and evacuating harder. | CN-F-vulnerability, CN-F-socioeconomic-equity |
| a2p1-te17878 | TE framing A2: precipitation and water table | Students set up 'controlled' experiments; the higher the water table, the more likely a flood even with fewer days of rain; the water model shows saturation. | ST-F-011, ST-F-034, ST-F-007 |
| a2p1-te17882 | TE tip: dashboard and snapshots |  | no concept: classroom tool |
| a2p2-te17884 | TE background A2: why 500-year floods recur; flood size depends on two factors | The flood's size on the acres graph depends on the amount of rain and the starting water table. | CN-F-recurrence-interval, ST-F-008, ST-F-011, CN-F-read-gauge-cross-section |
| a2p2-te17888 | TE tip: 100- and 500-year floods are hard; USGS recurrence resource | Recurrence designations are difficult for students; an outside USGS resource explains them. | CN-F-recurrence-interval |
| a2p4-te17900 | TE background: stage, velocity, width, discharge | Gauges measure stage; velocity and width with stage give discharge. | CN-F-river-stage, CN-F-discharge |
| a2p5-te17905 | TE discussion: wells; a beach hole filling with water | Everyday experiences of groundwater. | CN-F-water-in-ground, CN-F-water-table |
| a2p6-te18030 | TE background: cross-sections show the water table while the map shows flooding; pause and rewind | Cross-sections show the water table while the map shows surface flooding; the time slider pauses and rewinds. | CN-F-read-gauge-cross-section, CN-F-model-time |
| a2p7-te17913 | TE discussion: flood names mislead; NPR article | 10-, 100- and 500-year names are based on history but suggest severity; ask whether the naming misleads. | CN-F-recurrence-interval, MC-F-100yr-schedule, MC-R-format-longer-likelier |
| a3p1-te17917 | TE framing A3: land use, permeability, all four factors | Silverton to Silver City; infiltration differs on surfaces; with all four factors students can reason through 'most any flood scenario'. | ST-F-014, ST-F-035, CN-F-time-period-maps, CN-F-green-space, ST-F-028 |
| a3p1-te17920 | TE digging deeper: local photos past and present | Compare one's own town then and now. | CN-F-urbanization |
| a3p3-te17931 | TE discussion: our community's development and flood risk | How local development affects permeability and risk. | CN-F-urbanization, CN-F-permeability |
| a3p4-te18024 | TE how-to: the permeability map's colours | Urban (red overlay) least permeable, rural (green) most, suburban (yellow) between; the Maps tab shows the other map types. | CN-F-read-permeability-layer |
| a3p4-te17936 | TE discussion: talk moves; effects beyond the flooded places | Midwest floods hurt farmers and cut food and goods transport to other regions. | ST-F-033, CN-F-flood-impacts |
| a3p5-te17942 | TE discussion: high water on roads; flash floods | The dangers of fast water on roads. | CN-F-flash-flood, CN-F-strong-currents |
| a3p6-te17945 | TE discussion: guiding question; Summary Table | City expansion and reduced permeability raise risk; climate change. | ST-F-014, ST-F-026 |
| a4p1-te17947 | TE framing A4: inundation and strong currents; levees; vulnerability | Two hazards; levees as the most widely used mitigation; who should be protected; negative impacts of levees. | CN-F-inundation, CN-F-strong-currents, CN-F-levee, CN-F-vulnerability, ST-F-030 |
| a4p1-te17951 | TE digging deeper: Missouri River 2011 documentary | Community mitigation stories. | CN-F-mitigation-options |
| a4p1-te17952 | TE discussion: how humans change flood outcomes | Human settlement and land management can make floods better or worse; no claim is wrong. | K-LP-F-C7 |
| a4p2-te18032 | TE tip: inundation's dangers beyond drowning | Students with little flood experience may not see the other dangers. | CN-F-flood-impacts |
| a4p3-te17961 | TE digging deeper: make a PSA | Students warn their community. | CN-F-risk-communication |
| a4p3-te17962 | TE discussion: why a music video warns better | How safety messages are conveyed. | CN-F-risk-communication |
| a4p4-te17965 | TE discussion: many ways a levee works (topography, permeability, water table) | A levee changes the bank's topography; a concrete levee is less permeable; levees on both sides raise the river's water and spare the land; the factors are not mutually exclusive. | ST-F-036, CN-F-levee |
| a4p5-te17971 | TE discussion: which place to protect; budgets | Groups defend their choice; what leaders weigh on a tight budget. | CN-F-vulnerability, ST-F-022 |
| a4p5-te17972 | TE digging deeper: USACE levees near you | An outside map of real levees. | CN-F-levee |
| a4p7-te17980 | TE discussion: who gets protected; equity | Wealthier neighbourhoods may get protection first. | CN-F-socioeconomic-equity, CN-F-vulnerability |
| a5p1-te17986 | TE framing A5: climate change and development; Extreme rain; Silver Metropolis | The 'Extreme rain' setting simulates more heavy downpours from climate change; Silver Metropolis is the future map. | CN-F-extreme-rain-setting, CN-F-warming-heavier-rain, CN-F-time-period-maps |
| a5p2-te18034 | TE background: heavier precipitation; 'when it rains, it pours more' | Warming brings heavier precipitation and earlier snowmelt; heavier rain raises the potential for floods, not floods automatically. | CN-F-warming-heavier-rain, CN-F-extreme-rain-setting, CN-F-other-flood-causes |
| a5p3-te18035 | TE background: land use and urban expansion | Floodplain construction, impermeable surfaces, wetland removal, levees and channels change how land accommodates rain; Silver Metropolis has more impermeable surface. | CN-F-urbanization, CN-F-impermeable-surfaces, CN-F-time-period-maps |
| a5p5-te18813 | TE discussion: what other data would help place levees? | The map alone may not be enough to place levees well. | ST-F-025, CN-F-about-this-model |
| a5p6-te18010 | TE tip: the post-test |  | no concept: assessment |
| a5p7-te18021 | TE discussion: the Summary Table, the guiding question, uncertainty | Bring the patterns together into one explanation; the uncertainties of predicting future risk. | ST-F-028, ST-F-025, CN-F-mitigation-options |

---

## Part 2. The concept map

**Conventions.** *Strands*: F the phenomenon, the frame and the model; W water and ground; R rain and storms; L land
use and time periods; V levees and mitigation; K risk, consequence and recurrence; D reading the displays. *Lens*
(Earth-systems, ruling S5): M materials, S space, T time; for claim records it is derived from the record's
`dimensions`, otherwise ours. *Part or whole*: toward ST-F-028, the store's one whole claim; "frame" marks a node that
organises others (the Flood Diamond, the module's practices). *Class*: S, S+, O-critical, O-enriching, R as the brief
defines them; for S+ the outside idea is named in the JSON's `needs`. Display reading (R) is listed separately and not
counted as the outside idea that makes a claim S+: every S claim needs some R node. *Edge types*: prerequisite-for,
needed-to-interpret, explains, condition-of, part-of, rival-of, introduced-by, elicited-by, testable-in; each edge
carries its basis (module text, teacher edition, our store, simulation code, inferred). Store edges are carried over
as they are (`requires` becomes *prerequisite-for* from the required node; curricular-order edges keep
`strength: order-only`). *Elicited-by* edges for store ids come from A1's question map (which predates ST-F-033 to 041;
those carry their coded data instead); for candidate nodes they are E1b's reading of the same questions.

| Edge type | Count | | Basis | Count |
|---|---|---|---|---|
| condition-of | 6 | | our store | 169 |
| elicited-by | 303 | | inferred | 328 |
| explains | 7 | | module text | 325 |
| introduced-by | 429 | | teacher edition | 86 |
| needed-to-interpret | 44 | | simulation code | 93 |
| part-of | 41 | |  |  |
| prerequisite-for | 93 | |  |  |
| rival-of | 48 | |  |  |
| testable-in | 30 | |  |  |

### (i) The nodes, by layer *(generated)*

"Introduced" lists up to six student-facing items; "First asked directly" up to three questions (A1 direct mappings
for store ids; E1b's reading for candidates).

#### Knowledge nodes (one per learning point)

| Id | What | Strand | Lens | Part/whole | Class | Introduced (module) | First asked directly |
|---|---|---|---|---|---|---|---|
| K-LP-F-C1 | what a flood is and its hazards | F | MST | frame | O-critical | a1p2-161025 | - |
| K-LP-F-C2 | floods become hazards near and level with the river | L | S | part | S+ | a4p1-161056 | - |
| K-LP-F-C3 | flood hazards cause damages and losses | K | S | part | O-critical | - | - |
| K-LP-F-C4 | the factors of flooding | W | MST | part | S | - | - |
| K-LP-F-C5 | prediction involves uncertainty | K | T | part | O-critical | - | - |
| K-LP-F-C6 | risk combines uncertainty and impact at a place and time | K | ST | part | S+ | - | - |
| K-LP-F-C7 | human actions raise or lower risk | V | MS | part | S+ | - | - |
| K-LP-F-C8 | future risk rises with climate and land management | R | MT | part | S+ | - | - |
| K-LP-F-P1 | using the Flood Explorer as a model | F | - | frame | S | - | - |
| K-LP-F-P2 | argument from evidence | F | - | frame | S | - | - |
| K-LP-F-P3 | reading the graph | D | ST | frame | R | - | - |
| K-LP-F-P4 | planning several runs | F | - | frame | S | - | - |
| K-LP-F-P5 | design under constraint | V | S | frame | S | - | - |
| K-LP-F-R1 | risk = likelihood with damage | K | S | part | S+ | - | - |
| K-LP-F-R2 | uncertainty explained with model evidence | F | - | frame | S+ | - | - |
| K-LP-F-R3 | control of variables | F | - | frame | S | - | - |
| K-LP-F-R4 | comparison across maps and times | L | ST | part | S+ | - | - |
| K-LP-F-R5 | the Flood Diamond as a system | F | MST | whole | S+ | - | - |
| K-LP-F-R6 | trade-offs and unintended consequences | V | S | part | S | - | - |

#### Claim records (25)

| Id | What | Strand | Lens | Part/whole | Class | Introduced (module) | First asked directly |
|---|---|---|---|---|---|---|---|
| ST-F-001 | The areas next to the river and lower than it are the ones that flood. *(effect)* | L | S | part | S+ | a1p3-22234, a1p6-22248, a1p7-103717, a1p7-161032, a1p8-161033, a1p8-22261 | 22232 (a1p3), 22233 (a1p3), 22246 (a1p6) |
| ST-F-002 | Only the spot I picked will flood; the rest of the map stays dry. *(effect)* | L | S | part | S | - | - |
| ST-F-004 | Where the flood goes depends on the rain and on how the land lies together. *(interaction)* | L | MS | part | S+ | a1p7-103717 | - |
| ST-F-005 | Heavy rain always floods the town, even if the storm is short. *(condition)* | R | MST | part | S | a2p1-103719 | - |
| ST-F-006 | A long storm will flood the town even if the rain is light. *(condition)* | R | MST | part | S | a2p1-103719 | - |
| ST-F-008 | How much rain and how long it rains work together to decide how big the flood is. *(interaction)* | R | MST | part | S | a2p1-103719, a2p1-161035, a2p1-q22267, a2p1-q22269 | 22267 (a2p1), 22268 (a2p1), 22269 (a2p1) |
| ST-F-009 | When the rain stops, the flood is over. *(mechanism)* | R | ST | part | S | - | - |
| ST-F-010 | How wet the ground already is does not matter; only the size of the storm does. *(effect)* | W | MST | part | S+ | a2p6-103721 | - |
| ST-F-011 | When the water table starts high, even a smaller storm can flood the land. *(condition)* | W | MST | part | S+ | a2p6-103721, a2p6-161043 | 22293 (a2p5), 22298 (a2p6), 22299 (a2p6) |
| ST-F-014 | Building on farmland and paving it can make floods bigger. *(effect)* | L | MST | part | S+ | a3p4-103724, a3p4-161050, a3p4-161051, a3p4-22330, a3p6-161054 | 22320 (a3p3), 22324 (a3p4), 22327 (a3p4) |
| ST-F-015 | The same storm makes the same flood on any map. *(condition)* | L | MST | part | S+ | a3p4-103724, a3p4-161050, a5p4-103728 | - |
| ST-F-019 | A levee can keep water away from the place it protects. *(effect)* | V | S | part | S+ | a4p5-103725 | 22355 (a4p4), 22358 (a4p5), 22360 (a4p5) |
| ST-F-020 | A levee only helps; it cannot make things worse anywhere else. *(effect)* | V | S | part | S | a4p7-103726 | - |
| ST-F-021 | Where I put a levee matters, because water can go around the end of it. *(mechanism)* | V | S | part | S | a4p5-103725 | 22358 (a4p5) |
| ST-F-023 | Protecting one side of the river can push more water onto the other side. *(effect)* | V | S | part | S | a4p5-103725, a4p7-103726, a4p7-161065 | 22358 (a4p5), 22367 (a4p7) |
| ST-F-026 | A heavier storm from a warmer climate can make floods bigger and longer. *(effect)* | R | MST | part | S+ | a5p2-103727, a5p2-161068, a5p6-q22395, a5p7-161077 | 22377 (a5p2), 22378 (a5p2), 22403 (a5p7) |
| ST-F-027 | The same storm on the future map will flood Silver Metropolis worse than Silver City today. *(condition)* | L | MST | part | S+ | a5p4-103728, a5p4-161071, a5p4-161072, a5p4-22389 | 22384 (a5p4), 22388 (a5p4) |
| ST-F-028 | Rain, the shape of the land, the ground and the water table all decide the flood together. *(whole)* | F | MST | whole | S+ | a3p6-q22336, a5p4-103728 | 22336 (a3p6) |
| ST-F-029 | With enough levees in the right places I can keep the city dry, even in extreme rain. *(condition)* | V | MST | part | S | a5p5-103729, a5p5-161075 | - |
| ST-F-030 | A levee that protects one place can mean more water farther down the river. *(effect)* | V | S | part | S+ | a4p6-161064, a4p6-22364, a4p6-22365, a5p5-103729 | 22361 (a4p6), 22392 (a5p5) |
| ST-F-031 | Extreme rain and more pavement together make the city harder to protect. *(interaction)* | V | M | part | S+ | a5p5-103729, a5p5-161075 | 22393 (a5p5) |
| ST-F-032 | A flood can keep going after the rain stops, because water is still flowing down the river from upstream. *(effect)* | R | ST | part | S | a1p7-103717, a2p1-103719, a4p3-22351, a4p3-q22348, a5p2-103727 | 22348 (a4p3) |
| ST-F-034 | When the ground is already full of water, new rain cannot soak in, so it floods the land. *(mechanism)* | W | MST | part | S+ | a2p5-103720, a2p6-103721 | - |
| ST-F-035 | Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. *(mechanism)* | W | MST | part | S | a3p2-103723, a3p2-161046, a3p2-q22314 | - |
| ST-F-036 | A levee makes the river bank higher, so the river has to rise more before the land behind it floods. *(mechanism)* | V | S | part | S+ | a4p4-q22354 | - |

#### Statements without a claim record ("about" statements, 15)

| Id | What | Strand | Lens | Part/whole | Class | Introduced (module) | First asked directly |
|---|---|---|---|---|---|---|---|
| ST-F-003 | The highest point on the flood line is the most acres that flooded. *(about: representation)* | D | ST | part | R | a1p7-q22251 | 22251 (a1p7), 22266 (a2p1) |
| ST-F-007 | To see what the rain does, I should change only one setting at a time. *(about: procedure)* | F | - | part | O-enriching | a2p1-q22269, a2p6-161043 | - |
| ST-F-012 | The place that floods the most is the place at the highest risk. *(about: risk-and-consequence)* | K | S | part | S+ | - | - |
| ST-F-013 | Risk is higher where a flood is likely and there is more to lose. *(about: risk-and-consequence)* | K | S | part | S+ | a2p6-103721, a2p6-q22300, a3p1-q22309, a3p4-103724, a3p4-q22327 | 22295 (a2p6), 22300 (a2p6), 22327 (a3p4) |
| ST-F-016 | Silver City is at more risk only because more people live there. *(about: risk-and-consequence)* | K | S | part | S+ | a3p4-103724, a5p4-103728 | - |
| ST-F-017 | A flood only affects people whose buildings are under water. *(about: risk-and-consequence)* | K | S | part | S+ | - | - |
| ST-F-018 | I can say how sure I am and then explain why using what the model showed. *(about: certainty-and-decision)* | F | - | part | O-enriching | - | 22329 (a3p4), 22370 (a4p7) |
| ST-F-022 | A flood at the hospital would hurt more people than a flood in an empty field. *(about: risk-and-consequence)* | K | S | part | O-critical | a4p5-103725, a5p2-103727, a5p2-q22375, a5p5-103729 | 22366 (a4p7), 22375 (a5p2), 22379 (a5p2) |
| ST-F-024 | If I cannot be completely sure the levees work, it is better to wait than to build them. *(about: certainty-and-decision)* | V | - | part | O-enriching | a4p7-103726 | - |
| ST-F-025 | I can be fairly sure about what the model shows and still not sure about a real flood. *(about: model-limits)* | F | - | part | S+ | a4p7-103726 | 22370 (a4p7) |
| ST-F-033 | A flood can affect people whose buildings stay dry, by cutting off the roads they need. *(about: risk-and-consequence)* | K | S | part | S+ | a1p2-103716, a1p2-q22229, a3p4-103724, a3p4-q22326, a5p2-103727 | - |
| ST-F-037 | A 500-year flood has a small chance of happening every year, so two can come close together. *(about: variation)* | K | T | part | O-critical | a2p2-161038, a2p7-161044 | - |
| ST-F-038 | A 500-year flood comes once every 500 years, so another one cannot come soon. *(about: variation)* | K | T | part | O-critical | - | - |
| ST-F-039 | If there has not been a big flood for a long time, one is due soon. *(about: variation)* | K | T | part | O-critical | - | - |
| ST-F-041 | The bigger a flood is, the less often a flood that big happens. *(about: variation)* | K | T | part | O-critical | a2p2-22270, a2p2-22271, a2p2-q22272 | - |

#### The held statement

| Id | What | Strand | Lens | Part/whole | Class | Introduced (module) | First asked directly |
|---|---|---|---|---|---|---|---|
| ST-F-040 | A flood can come from the river overflowing, or from rain that stays on the land. | W | MS | part | O-enriching | a3p5-161053 | - |

#### Misconception nodes (26)

| Id | What | Strand | Lens | Part/whole | Class | Introduced (module) | First asked directly |
|---|---|---|---|---|---|---|---|
| MC-F-groundwater-lake | Water under the ground sits in big pools, rivers or caves, not in the soil and rock itself (our wording; MF-02 is the caveat that this is right only for karst) | W | M | part | O-critical | a2p5-22294 | - |
| MC-F-100yr-schedule | A 100-year flood comes once every 100 years on a schedule, so after one has just happened another is unlikely, and after a long quiet spell one is due (our wording) | K | T | part | O-critical | a2p2-161037, a2p2-q22273 | 22304 (a2p7), 22305 (a2p7) |
| MC-F-rain-only-in-river | Rain only changes how high a river is if it falls straight into the river (our wording; the source says "in some cases") | W | MS | part | S | a2p5-q22290 | - |
| MC-F-sand-more-pore-space | Sand has more pore space than clay, so a ground that lets water through quickly must hold more water (our wording; the source reports this about porosity, not flooding) | W | M | part | O-enriching | - | - |
| MC-F-graph-map-reading | The map picture is enough to tell how bad the flood is; the graph, the time slider and the gauges add nothing (our wording; the source reports a reading difficulty with maps and hydrographs, not a st… | D | ST | part | R | - | - |
| MC-R-event-due | After a big flood or earthquake another cannot happen soon, or after a long gap one is "due"; streaks must end (our wording) | K | T | part | O-critical | - | 22304 (a2p7), 22305 (a2p7) |
| MC-R-format-longer-likelier | The same chance sounds more likely when it is stated over a longer period or in another format (1-in-100 years versus 1% a year versus a lifetime percentage) (our wording) | K | T | part | O-enriching | - | - |
| MC-R-wait-for-certainty | Because scientists are not sure, it is better to wait and not act yet; I do not know enough to decide (our wording) | V | - | part | O-enriching | - | - |
| MC-R-hedged-means-doubtful | If the text says climate change "may" do something or "some scientists" say so, then it is less certain that humans cause it (our wording) | R | - | part | O-enriching | - | - |
| MC-R-ozone-hole-warming | The hole in the ozone layer causes global warming, so heavier rain from a warmer climate comes from the ozone hole (our wording) | R | M | part | O-enriching | - | - |
| MC-R-ozone-blanket | The ozone layer is a blanket that keeps heat in, so changes to it explain a warmer climate and heavier rain (our wording) | R | M | part | O-enriching | - | - |
| MC-R-climate-only-warming-or-weird | Climate change means only warming, and it causes things like earthquakes or acid rain; big storms are natural so climate change is natural (our wording) | R | MT | part | O-enriching | - | - |
| MC-R-single-event-evidence | One extreme storm (or one cold snap) is evidence for or against climate change (our wording) | R | T | part | O-enriching | - | - |
| MC-R-plastic-recycling-climate | Plastic trash in waterways is a major cause of climate change and recycling is among the most effective personal actions (our wording) | R | M | part | O-enriching | - | - |
| MC-R-carbon-water-vapour | Burning fossil fuels creates carbon, the ocean holds little carbon, water vapor is not a greenhouse gas, and greenhouse gases warm the air in an unexplained way (our wording) | R | M | part | O-enriching | - | - |
| MC-F-floods-stop-with-rain | A flood is over when the rain stops (our wording) | R | T | part | S | a4p3-q22348 | 22348 (a4p3) |
| MC-F-one-place-floods | Only the spot I picked, or only the river bank, floods; the rest of the map stays dry (our wording) | L | S | part | S | - | - |
| MC-F-heavy-rain-always-floods | Heavy rain always floods the town, however short the storm (our wording) | R | MT | part | S | - | 22267 (a2p1), 22269 (a2p1) |
| MC-F-long-storm-always-floods | A long storm floods the town even if the rain is light (our wording) | R | MT | part | S | - | 22267 (a2p1) |
| MC-F-start-water-irrelevant | How wet the ground already is does not matter; only the size of the storm decides whether it floods (our wording) | W | M | part | S | - | 22293 (a2p5), 22299 (a2p6) |
| MC-R-risk-is-flood-size-only | The place that floods the most (or first) is the place at the highest risk of flood damage, whoever is there (our wording) | K | S | part | O-critical | - | 22300 (a2p6) |
| MC-R-risk-is-people-only | The place with the most people or the most important buildings is the highest risk, whether or not it floods (our wording) | K | S | part | O-critical | - | 22327 (a3p4), 22384 (a5p4) |
| MC-F-flood-size-fixed-by-storm | The same storm makes the same flood wherever it falls and whatever the ground is like (our wording) | L | MS | part | S | - | 22323 (a3p4), 22324 (a3p4), 22383 (a5p4) |
| MC-F-levee-no-side-effect | A levee only protects; it cannot make flooding worse on the other bank or farther down the river (our wording) | V | S | part | S | - | 22358 (a4p5), 22361 (a4p6), 22367 (a4p7) |
| MC-F-levees-stop-all | With enough levees in the right places I can keep the city dry, even in extreme rain (our wording) | V | S | part | S | - | 22390 (a5p5) |
| MC-F-only-flooded-places-affected | A flood only affects people whose homes or workplaces are under water (our wording) | K | S | part | S | - | 22326 (a3p4), 22376 (a5p2) |

#### Candidate nodes (59): concepts the materials carry that our store lacks

| Id | What | Strand | Lens | Part/whole | Class | Introduced (module) | First asked directly |
|---|---|---|---|---|---|---|---|
| CN-F-river-flood-phenomenon | A river flood: a river overflows its banks onto normally dry land, here a town on a river with a storm coming | F | MST | frame | O-critical | a1p2-103716, a1p2-161025, a1p7-161031, a4p3-161058 | 22229 (a1p2), 22230 (a1p2) |
| CN-F-flood-diamond | The Flood Diamond: scientists consider four factors (precipitation, topography, permeability, water table) | F | MS | frame | O-critical | a1p4-161027, a1p4-22235, a1p4-q22236, a2p7-161044, a3p2-22410, a3p6-q22336 | 22236 (a1p4), 22336 (a3p6), 22401 (a5p7) |
| CN-F-models-as-tools | Models are tools scientists use to predict where floods occur | F | - | frame | O-enriching | a1p3-161026, a1p7-161030 | 22249 (a1p7) |
| CN-F-phenomenon-vs-hazard | A flood is a natural phenomenon; it becomes a hazard when it reaches people and property | K | S | part | O-critical | a4p1-161056 | 22339 (a4p1) |
| CN-F-about-this-model | What the Flood Explorer does not model: rain landing on the land (runoff), flow speed and currents, levee failure, damage and people, water from upstream, climate | F | MST | frame | O-critical | a4p4-22353 | 22329 (a3p4), 22370 (a4p7) |
| CN-F-water-table | The water table: the top of the water-saturated ground; seen in a river, hidden underground; it rises with rain | W | MS | part | O-critical | a1p4-22235, a1p4-q22236, a2p5-161041, a2p5-22294, a2p5-q22290, a2p6-161042 | 22236 (a1p4), 22290 (a2p5), 22291 (a2p5) |
| CN-F-water-in-ground | Ground holds water in the spaces between grains; below the water table those spaces are full (saturated) | W | M | part | O-critical | a2p5-161041, a2p5-22294 | 22291 (a2p5), 22292 (a2p5) |
| CN-F-starting-water-level-control | Reading the Starting Water Level control: it sets how full of water the ground and river are at the start (the water table's starting height) | D | M | part | R | a1p7-22253, a2p5-161041, a2p6-161043 | 22298 (a2p6), 22299 (a2p6) |
| CN-F-permeability | Permeability: how easily water passes through a surface; high on farms and fields, low on pavement and roofs | W | M | part | O-critical | a1p4-22235, a1p4-q22236, a3p2-161046, a3p2-22410, a3p2-q22314 | 22236 (a1p4), 22314 (a3p2), 22317 (a3p3) |
| CN-F-impermeable-surfaces | Development covers land with pavement, roofs and roads, which are low-permeability surfaces | L | MS | part | O-critical | a3p2-161046, a3p5-q22331 | 22317 (a3p3), 22331 (a3p5) |
| CN-F-where-rain-goes | Rain that falls may soak in, run downhill, evaporate or freeze | W | M | part | O-enriching | a1p4-q22237 | 22237 (a1p4) |
| CN-F-two-ways-floods | Floods come two ways: the river overflows, or rain stays on ground that cannot absorb it | W | MS | part | O-enriching | a3p5-161053 | 22332 (a3p5) |
| CN-F-flash-flood | Flash floods: fast floods where water cannot soak in, commoner in developed areas | W | MT | part | O-enriching | a3p5-161053, a3p5-22333, a3p5-q22331 | 22331 (a3p5), 22332 (a3p5) |
| CN-F-storm-amount-duration | Reading the rain controls: storms differ in how much rain falls (Light to Extreme) and how long (Short 1 day to Very Long 4 days) | D | MT | part | R | a1p7-161031, a1p7-22253, a2p1-161035 | 22266 (a2p1), 22269 (a2p1) |
| CN-F-extreme-rain-setting | The Extreme setting stands for the heavier downpours a warmer climate brings | D | M | part | R | a5p2-161068, a5p2-161069 | 22377 (a5p2) |
| CN-F-upstream-water | Rivers gather water from far upstream (tributaries), which keeps arriving after local rain stops | R | ST | part | O-critical | a1p5-161028 | 22348 (a4p3) |
| CN-F-water-flows-downhill | Water flows downhill under gravity, so rivers and low land collect it | R | S | part | O-critical | a1p4-22238, a1p4-q22237, a1p5-161028, a1p5-22243 | 22237 (a1p4), 22240 (a1p5) |
| CN-F-flow-speed-slope | Water flows faster down steep slopes | R | S | part | O-enriching | a1p5-22243, a1p5-q22239 | 22239 (a1p5), 22240 (a1p5) |
| CN-F-river-flow-direction | Which way the river flows: upstream and downstream on the map | V | S | part | O-critical | a1p5-161028, a4p1-22338, a4p6-161064, a4p6-22364 | 22361 (a4p6) |
| CN-F-warming-heavier-rain | Warmer air holds more water vapour (about 4% per °F), so downpours get heavier | R | MT | part | O-critical | a5p1-22374, a5p1-q22372, a5p2-161068, a5p6-q22395, a5p7-161077 | 22372 (a5p1) |
| CN-F-climate-vs-weather | Climate is long-term weather; one year or one storm is weather | R | T | part | O-enriching | a2p3-161039, a5p1-161067 | 22371 (a5p1) |
| CN-F-temp-anomaly | Reading a temperature anomaly graph (difference from a long-term average) | R | T | part | O-enriching | a5p1-161067, a5p1-22373, a5p1-q22371 | 22371 (a5p1) |
| CN-F-real-flood-trends | Real data: more large floods in the Midwest and Northeast, fewer in the Southwest; more precipitation in the Midwest | R | ST | part | O-enriching | a1p9-161034, a1p9-22265, a2p3-161039, a2p3-22277, a2p3-22281, a3p1-161045 | 22262 (a1p9), 22278 (a2p3), 22282 (a2p3) |
| CN-F-other-flood-causes | Floods also come from snowmelt and storm surges | R | M | part | O-enriching | a4p1-161055 | - |
| CN-F-topography | Topography: the shape and height of the land | L | S | part | O-critical | a1p4-22235, a1p4-22238, a1p4-q22236, a1p5-161028, a1p8-161033 | 22236 (a1p4), 22242 (a1p5) |
| CN-F-read-relief-shading | Reading relief: darker shading is steeper; flat land is light | D | S | part | R | a1p6-161029, a1p6-22248 | 22244 (a1p6), 22245 (a1p6) |
| CN-F-floodplain | Floodplain: the low land beside a river that floods | L | S | part | O-enriching | a1p3-22234, a1p5-22243, a1p7-161032, a1p7-22254, a2p3-161039, a3p6-161054 | 22241 (a1p5) |
| CN-F-time-period-maps | The three maps are the same place at three times: Silverton (1800s, farms), Silver City (today), Silver Metropolis (100 years on) | D | ST | part | R | a1p6-161029, a3p3-161048, a3p3-22322, a3p4-161050, a4p5-161061, a5p3-161070 | 22318 (a3p3), 22319 (a3p3) |
| CN-F-urbanization | Towns grow along rivers: more people, buildings and roads, less natural land | L | MST | part | O-enriching | a3p1-161045, a3p1-22310, a3p1-22311, a3p2-161046, a3p3-161048, a5p3-161070 | 22308 (a3p1), 22382 (a5p3) |
| CN-F-why-live-near-rivers | People live by rivers for trade, jobs, farming soil and family | K | S | part | O-enriching | a1p4-161027, a3p1-161045, a4p1-161055, a4p1-22338, a4p1-q22340 | 22340 (a4p1) |
| CN-F-green-space | A permeable green buffer between river and city lowers damage | V | MS | part | O-enriching | a3p6-161054, a3p6-22337 | 22334 (a3p6), 22335 (a3p6) |
| CN-F-levee | A levee: a high bank or wall of earth or concrete along a river; real levees can be breached | V | MS | part | O-critical | a4p4-161060, a4p4-22352, a4p4-22353, a4p4-q22354, a4p6-161063, a4p6-q22363 | 22354 (a4p4), 22363 (a4p6) |
| CN-F-levee-tool | Using the levee tool: choose bank segments, a limited number (levees are expensive) | D | S | part | R | a4p5-161061, a4p5-161062, a4p5-353306, a4p5-q22360, a4p7-161065, a4p7-161066 | 22360 (a4p5), 22394 (a5p5) |
| CN-F-mitigation-options | Other ways to reduce flood harm: dams, spillways, warnings, green space, not building in floodplains | V | S | part | O-enriching | a4p4-161060 | 22343 (a4p2), 22397 (a5p6) |
| CN-F-hazard-impact-risk | The words hazard (what can harm), impact (the harm done) and risk (how likely a hazard is to cause an impact) | K | S | part | O-critical | a2p1-161035, a2p6-q22300, a3p1-q22309, a3p4-q22327, a4p1-161056 | 22300 (a2p6), 22309 (a3p1) |
| CN-F-flood-impacts | What floods do: ruin homes and belongings, cut roads, ruin farms, pollute water, endanger health | K | MS | part | O-critical | a1p2-103716, a1p2-q22229, a2p2-22274, a2p2-22275, a2p7-22306, a2p7-22307 | 22229 (a1p2), 22341 (a4p2), 22344 (a4p2) |
| CN-F-vulnerability | Some people and places are more vulnerable: the elderly, the sick, schools, hospitals, people who cannot afford to leave | K | S | part | O-critical | a4p7-161065, a4p7-q22366 | 22366 (a4p7), 22375 (a5p2) |
| CN-F-place-functions | Reading the street map's places: what each labelled place is and who uses it (hospital, school, retirement village, airport, university, fields, park, Route 8) | D | S | part | R | a3p4-q22326, a4p5-161061, a4p5-165708, a4p5-q22359, a4p7-q22366, a5p2-q22375 | 22326 (a3p4), 22359 (a4p5) |
| CN-F-inundation | Inundation: water over normally dry ground; deeper is more dangerous | K | MS | part | O-enriching | a1p2-161025, a4p2-161057, a4p2-22345, a4p2-q22341 | 22341 (a4p2) |
| CN-F-strong-currents | Strong currents: fast flood water that erodes, knocks down and sweeps away | K | MS | part | O-enriching | a1p2-161025, a4p3-161058, a4p3-161059, a4p3-22349, a4p3-22351, a4p3-q22346 | 22346 (a4p3), 22350 (a4p3) |
| CN-F-flood-benefits | Floods also benefit land and ecosystems: soil nutrients, moisture, water | K | MT | part | O-enriching | a1p4-161027, a4p2-q22342 | 22342 (a4p2) |
| CN-F-recurrence-interval | A '500-year flood' is a river level with about a 1-in-500 chance each year, from the historical record | K | T | part | O-critical | a2p2-161037, a2p2-161038, a2p2-22270, a2p2-22271, a2p2-q22272, a2p2-q22273 | 22272 (a2p2), 22273 (a2p2), 22304 (a2p7) |
| CN-F-hazard-map | Reading a flood hazard map (100- and 500-year zones; inundation maps) | K | S | part | O-enriching | a4p6-22365, a5p6-161076, a5p6-22398, a5p6-q22395 | 22395 (a5p6) |
| CN-F-river-stage | River stage: the water level at a gauge | K | ST | part | O-critical | a2p2-161037, a2p4-161040, a2p4-22289, a2p4-q22287 | 22287 (a2p4) |
| CN-F-flood-stage | Reading the Flood Stage line: water above it means flooding at that gauge | D | ST | part | R | - | - |
| CN-F-stream-gauge-warning | Stream gauges measure rivers so communities can warn, close roads and evacuate | K | ST | part | O-enriching | a2p4-161040, a2p4-22288, a2p4-22289, a2p4-q22285 | 22285 (a2p4), 22286 (a2p4) |
| CN-F-discharge | Discharge: volume of water passing per unit time; above normal signals flooding | K | MT | part | O-enriching | a2p4-q22287 | 22287 (a2p4) |
| CN-F-risk-communication | How warnings reach people ('Turn Around, Don't Drown') | K | - | part | O-enriching | a4p3-161059, a4p3-22349 | 22347 (a4p3) |
| CN-F-socioeconomic-equity | Preparing, evacuating and protection cost money; poorer communities are hit first and worst (teacher materials) | K | S | part | O-enriching | - | - |
| CN-F-flood-size-measures | Flood size is measured as area flooded (acres) and how long land stays flooded (days) | D | ST | part | R | a1p9-161034, a2p1-161035, a2p2-161037 | 22323 (a3p4), 22383 (a5p4) |
| CN-F-read-flood-graph | Reading the Total Flood Area graph: acres over days; the peak; how long it stays above zero; hover and rewind | D | ST | part | R | a1p7-22253, a1p7-q22251, a1p7-q22252, a2p1-161036, a2p1-q22266, a2p1-q22267 | 22251 (a1p7), 22252 (a1p7), 22266 (a2p1) |
| CN-F-acre-unit | An acre is a unit of land area (about a football field) | D | S | part | R | - | 22251 (a1p7) |
| CN-F-model-time | Model time: days and hours on the clock; rain starts on day 1 and stops after the storm's days (the sun shows); runs last 14 days; the slider rewinds | D | T | part | R | a1p7-22253, a2p1-q22266, a4p5-q22360 | 22252 (a1p7), 22360 (a4p5) |
| CN-F-read-map-water | Reading water on the map or a satellite picture: blue is water; flooded land is blue outside the river's usual course | D | S | part | R | a1p3-161026, a1p3-22234, a1p8-22261, a3p4-161052 | 22231 (a1p3) |
| CN-F-gauge-locations | Where the gauges are: 1 on undeveloped land, 2 near Hidden Valley Farm, 3 at the edge of town | D | S | part | R | a2p6-161042, a2p6-q22298 | 22298 (a2p6) |
| CN-F-read-gauge-cross-section | Reading a gauge cross-section: a side slice of banks and river; blue fill is water underground, the dark line its top (the water table); water above the ground is flooding | D | MS | part | R | a2p6-161042, a2p6-22297 | 22291 (a2p5), 22298 (a2p6), 22368 (a4p7) |
| CN-F-read-permeability-layer | Reading the Permeability layer: green high (rural), yellow medium (suburban), orange low (urban) | D | MS | part | R | a5p3-22380 | 22381 (a5p3) |
| CN-F-read-lab-water-table | Reading the Lab water-table model: a side view of ground and river; drops are water; rain and starting level controls | D | MS | part | R | a2p5-103720 | 22291 (a2p5) |
| CN-F-read-lab-permeability | Reading the Lab permeability model: green is farm, black is pavement; follow a droplet | D | M | part | R | a3p2-103723, a3p2-161047 | 22313 (a3p2) |

### (ii) The strands, drawn

Arrows point from what is needed to what needs it. Dotted arrows are rivals. Class in brackets. Only the main nodes of
each strand are drawn; the JSON holds every edge.

**Water and ground**

```mermaid
graph LR
  WT["water table (O-critical)"] --> SWL["reading Starting Water Level (R)"]
  WT --> XS["reading the gauge cross-section (R)"]
  WIG["water fills the ground's pores (O-critical)"] --> S034["ST-F-034 saturation (S+; Lab shows)"]
  XS --> S034
  SWL --> S011["ST-F-011 high table, smaller storm floods (S+)"]
  WT --> S011
  S034 -- explains --> S011
  S010["ST-F-010 wetness doesn't matter"] -.-> S011
  MCL["MC groundwater is a lake"] -.-> WIG
  PERM["permeability (O-critical)"] --> S035["ST-F-035 runoff (Lab only)"]
  IMP["pavement is impermeable (O-critical, doubtful)"] --> S035
  TWO["floods come two ways (ST-F-040 held)"]
```

**Rain and storms**

```mermaid
graph LR
  SAD["reading the rain controls, storm days (R)"] --> S008["ST-F-008 amount and length together (S)"]
  GR["reading the flood graph (R)"] --> S008
  S005["ST-F-005 heavy always floods"] -.-> S008
  S006["ST-F-006 long always floods"] -.-> S008
  MT["model time, when rain stops (R)"] --> S032["ST-F-032 flood goes on after rain (S)"]
  GR --> S032
  S009["ST-F-009 flood ends with rain"] -.-> S032
  UP["water from upstream (O-critical; not modelled)"] -- explains --> S032
  WARM["warmer air, heavier rain (O-critical)"] --> S026["ST-F-026 heavier storm, bigger floods (S+)"]
  EXT["Extreme setting means climate rain (R)"] --> S026
  S011b["ST-F-011"] -- condition-of --> S008
```

**Land use and time periods**

```mermaid
graph LR
  TOPO["topography (O-critical)"] --> S001["ST-F-001 low land by the river floods (S+)"]
  DOWN["water flows downhill (O-critical)"] --> S001
  REL["reading relief shading (R)"] --> S001
  FP["floodplain: the word states ST-F-001 (O-enriching, doubtful)"] --- S001
  S002["ST-F-002 only my spot floods"] -.-> S001
  TPM["the maps are one place at three times (R)"] --> S014["ST-F-014 paving makes floods bigger (S+; across maps only)"]
  PL["reading the permeability layer (R)"] --> S014
  PERM2["permeability (O-critical)"] --> S014
  S035b["ST-F-035 runoff"] -- explains --> S014
  TPM --> S027["ST-F-027 future map floods worse (S+)"]
  S027 -- condition-of --> S014
  S015["ST-F-015 same storm, same flood"] -.-> S014
```

**Levees and mitigation**

```mermaid
graph LR
  LEV["what a levee is (O-critical)"] --> S019["ST-F-019 levee keeps water off (S+)"]
  TOOL["using the levee tool (R)"] --> S019
  S036["ST-F-036 levee raises the bank (S+, doubtful in a run)"] -- explains --> S019
  S019 --> S021["ST-F-021 water goes round the end (S)"]
  S019 --> S023["ST-F-023 the other bank gets more (S)"]
  DIR["which way is downstream (O-critical)"] --> S030["ST-F-030 more water downstream (S+)"]
  S019 --> S030
  S020["ST-F-020 levees only help"] -.-> S023
  S029["ST-F-029 enough levees keep it dry"] -.-> S031["ST-F-031 extreme rain and pavement together (S+)"]
  PF["what the places are (R)"] --> S022["ST-F-022 a flood at the hospital hurts more (O-critical)"]
  VUL["who is vulnerable (O-critical)"] --> S022
```

**Risk, consequence and recurrence** (no simulation shows loss or frequency)

```mermaid
graph LR
  PH["a flood becomes a hazard near people (O-critical)"] --> S013["ST-F-013 risk: likely and more to lose (S+)"]
  HIR["hazard, impact, risk words (O-critical, doubtful)"] --> S013
  IMPACT["what floods do to people (O-critical)"] --> S013
  PF2["what the places are (R)"] --> S013
  S012["ST-F-012 risk = flood size only"] -.-> S013
  S016["ST-F-016 risk = people only"] -.-> S013
  IMPACT --> S033["ST-F-033 cut off by a road (S+)"]
  S017["ST-F-017 only flooded places affected"] -.-> S033
  RI["recurrence interval (O-critical, doubtful)"] --> S037["ST-F-037 small chance every year (O-critical)"]
  RI --> S041["ST-F-041 bigger floods are rarer (O-critical)"]
  S038["ST-F-038 a 500-year flood can't come soon"] -.-> S037
  S039["ST-F-039 one is due"] -.-> S037
```

**Reading the displays** (every R node and the surface it reads)

```mermaid
graph LR
  R1["Starting Water Level (R)"] --> F1["slider Low/Med/High"]
  R2["rain controls, storm days (R)"] --> F2["Amount of Rain, Storm Duration"]
  R3["model time (R)"] --> F3["clock, weather icon, time slider"]
  R4["flood graph, size measures, acres (R)"] --> F4["Total Flood Area vs. Time"]
  R5["gauge cross-section (R)"] --> F5["Stream Gauge cross-section"]
  R6["flood stage (R)"] --> F6["River Stage vs. Time"]
  R7["gauge locations (R)"] --> F7["gauge markers and tabs"]
  R8["relief shading (R)"] --> F8["3D terrain, Topographic key"]
  R9["permeability layer (R)"] --> F9["Permeability key"]
  R10["time-period maps (R)"] --> F10["past/present/future presets"]
  R11["places on the map (R)"] --> F11["place and point labels, shields"]
  R12["levee tool (R)"] --> F12["Levee button, pink line"]
  R13["Lab models (R)"] --> F13["Lab side views, droplet"]
```

**The route from parts to the whole**

```mermaid
graph BT
  S001["ST-F-001 land"] --> W["ST-F-028 the whole: rain, land, ground, water table decide the flood together"]
  S008["ST-F-008 rain amount and length"] --> W
  S011["ST-F-011 water table"] --> W
  S014["ST-F-014 the ground (paving)"] --> W
  S027["ST-F-027 future map (order-only)"] --> W
  FD["Flood Diamond names (O-critical; store: EXP-F-met-flood-diamond)"] --> W
  S034["ST-F-034 saturation"] -- explains --> S011
  S035["ST-F-035 runoff"] -- explains --> S014
  S032["ST-F-032 time: flood after rain"] -.- S008
  S026["ST-F-026 heavier storm"] --> S031["ST-F-031 extreme rain and pavement"]
  S027 --> S031
```

The whole sits on four parts, one per Flood Diamond factor, plus the frame that names them. Risk, levees and
recurrence are not under the whole: they are what the whole is *for* (where the module ends, a5p5 to a5p7) and they
need outside concepts the parts do not.

---

## Part 3. Where each concept comes from

For each concept node: what the Flood Explorer and the Lab model can do with it (from `reveal-flood.json` and the code
notes), and what the aggregate data says (strength tags and coverage as each document states them: activities 1 and 2
fully coded, activities 3 to 5 samples; coder agreement measured on six questions only; seen-enough evidence
reconstructed from logged outcomes). Where the module introduces each node and first asks for it are in the node
tables above and, in full, in the JSON (`introduced-by`, `elicited-by`). *Generated.*

| Concept | Class | Flood Explorer | Lab model | What the data shows (aggregate) |
|---|---|---|---|---|
| ST-F-001 | S+ | testable (one run, map at the peak) | not | Asserted 81% on 22247 before any run, 58% on 22250 (C2); stated 75% if exposed vs 58.5% if not (D1). |
| ST-F-002 | S | testable | not | Pre-empted by 22250's prompt (A1). |
| ST-F-003 | R | the graph | n/a | 22251 69.7% first, 98.7% final with feedback (C1). |
| ST-F-004 | S+ | testable (two runs, map) | not | No direct question (A1). |
| ST-F-005 | S | testable | not | MC 4% of 281 on 22268 (C2). |
| ST-F-006 | S | testable | not | MC 2% (C2). |
| ST-F-007 | O-enriching | procedure, not a claim about the flood | n/a | The module does the controlling for the student (A1). |
| ST-F-008 | S | testable (four runs, graph peak) | rain only | Stated 92.1% if exposed vs 67.0% (D1, the one clear exposure effect); 14 of 116 exposed-and-stated cite what they saw. |
| ST-F-009 | S | testable (time course after the rain ends) | not | Fewer than 5 of 182 on 22348 (partly coded). |
| ST-F-010 | S+ | testable (three runs, gauges) | shown | Same areas at low and high: 29 of 308 (C1). |
| ST-F-011 | S+ | testable (gauges; graph) | shown | Stated 72% on 22293 (Lab page); no exposure effect (D1 41.8% vs 47.1%). |
| ST-F-012 | S+ | partly (where water reaches) | not | 42% of 232 on 22295 (partly coded); 29.9% on 22300 (C1). |
| ST-F-013 | S+ | partly: likelihood and extent at places are shown; loss is not | not | Asserted 24% on 22295 (partly), 14% on 22301 (C2). |
| ST-F-014 | S+ | across maps only: no page offers both; against a given picture | the mechanism only (Lab permeability) | Stated 47.9% if exposed vs 46.0% (D1): no exposure effect. |
| ST-F-015 | S+ | across maps only | not | 22323 'same duration' and 22324 'same area' chosen by a minority (C1). |
| ST-F-016 | S+ | partly | not | 61% on 22357 (fully coded); 8-10% elsewhere (C2); the module's own key reasons this way on 22325 (A1 M2). |
| ST-F-017 | S+ | partly (a road under water is visible) | not | Fewer than 5 per question (partly coded). |
| ST-F-018 | O-enriching | a practice | n/a | Asserted 50% on 22260 (C2). |
| ST-F-019 | S+ | testable (two runs, map) | not | First asked at a4p4 with no simulation; stated 74% on 22355 (C2). |
| ST-F-020 | S | testable (map; produced heading not derivable) | not | Rare after levee experience (fewer than 5 of 202 on 22358). |
| ST-F-021 | S | testable (water round the end) | not | Stated 12% on 22358 (C2). |
| ST-F-022 | O-critical | not modelled (no people) | not | Asserted 52% on 22357, 69% on 22379 (C2). |
| ST-F-023 | S | testable (both banks) | not | Stated 37% on 22358 (C2). |
| ST-F-024 | O-enriching | a value about acting | n/a | 0 of 156 and 0 of 93 (partly coded). |
| ST-F-025 | S+ | a statement about the model | n/a | 17% on 22260 (C2). |
| ST-F-026 | S+ | the heavier storm: testable on Extreme pages if the storm length is held; the warmer climate: not modelled | not | Produced by fewer than 5 under L1 (B1); a5p2 changes both settings. |
| ST-F-027 | S+ | across maps only | not | Stated 44% on 22384 (partly coded). |
| ST-F-028 | S+ | no single run; by linking parts | not | Stated 0% on 22384, 33% on 22393 (partly coded); 74.2% on the 22336 fill-in. |
| ST-F-029 | S | testable (a5p5) | not | 0 of 60 on 22390 (partly coded). |
| ST-F-030 | S+ | testable (map, downstream) | not | 77% on 22361 (case study, partly coded). |
| ST-F-031 | S+ | unknown in the model; no page varies both | not | 33% on 22393 (partly coded). |
| ST-F-032 | S | the effect: testable (graph after the rain); the 'because' clause: not modelled (CN-F-upstream-water) | not | Attended 17.5% of exposed students (B1). |
| ST-F-033 | S+ | partly (Route 8 under water) | not | 51-78% where coded (partly coded). |
| ST-F-034 | S+ | through the water-table proxy (ruled) | shown | 52% on 22293 (C2); no association with Lab comparing once class is accounted for (B4b). |
| ST-F-035 | S | not modelled (rain never lands on land cells) | shown (plan 016, not built) | 62% on 22320 (C2); droplet following goes with stating it in 8 of 9 classes (B4b). |
| ST-F-036 | S+ | doubtful: a levee is raised ground in the model and a wall in a cross-section where placed at a gauge (A2c) | not | 39% on 22355 (C2). |
| ST-F-037 | O-critical | not modelled | not | 81% on 22305 (C2). |
| ST-F-038 | O-critical | not modelled | not | 5% on 22305; 22304 'no' 15.9% (C1, C2). |
| ST-F-039 | O-critical | not modelled | not | Not separately coded. |
| ST-F-041 | O-critical | partly: a bigger storm makes a bigger flood; how often is not modelled | not | Not separately coded. |
| ST-F-040 | O-enriching | not modelled | shown | Held by the owner; not coded. |
| CN-F-river-flood-phenomenon | O-critical | shown as an effect (water leaves the river) | shown (the river rises) | Not measured. The flood opening's know answers are recorded, not read. |
| CN-F-flood-diamond | O-critical | not modelled as such (three of the four are controls or maps) | not | 22336 (fill-in, the four at their extremes): 74.2% correct at final; the permeability and water-table blanks most often reversed (C1). EXP-F-met-flood-diamond cannot be detected (B3). |
| CN-F-models-as-tools | O-enriching | n/a | n/a | Not measured. |
| CN-F-phenomenon-vs-hazard | O-critical | not modelled (no people); the map shows where water reaches places | not | Not measured directly; risk-by-flood-size answers (below) are its symptom. |
| CN-F-about-this-model | O-critical | n/a (it is a statement about the model) | n/a | ST-F-025 asserted 17% on 22260 (C2); GAP-F-11: the systems S6 cell rated none. |
| CN-F-water-table | O-critical | drawn (the gauge cross-section's dark line), never named on screen | shown | 22290 (rain raises the table near and in the river): 51.9% first, 67.2% final; 19.2% first chose only 'near the river' (C1). |
| CN-F-water-in-ground | O-critical | not shown (the cross-section has a blue fill, no grains) | shown (drops among sand) | ST-F-034 asserted 52% on 22293 (C2); B4b: no association with comparing in the Lab model once class is accounted for. |
| CN-F-starting-water-level-control | R | the control itself | the Lab pulldown of the same name | 22298 and 22299 pair: 29 of 308 reported the same areas at low and high (C1). |
| CN-F-permeability | O-critical | drawn as the Permeability layer and key, never defined | shown (soaks in vs runs off) | 22336's permeability blank reversed by 29 of 306 at final (C1). 22314, 22317 not scored. |
| CN-F-impermeable-surfaces | O-critical | drawn (the urban colour grows from past to future) | shown (black pavement) | ST-F-035 asserted 62% on 22320 (C2, fully coded). |
| CN-F-where-rain-goes | O-enriching | not modelled (rain raises saturation only) | shown (soak and run off) | 22237 has every option keyed; not scored. |
| CN-F-two-ways-floods | O-enriching | not modelled (only river overflow) | shown (standing water on pavement) | Not coded separately; the held ST-F-040 states it. |
| CN-F-flash-flood | O-enriching | not modelled | not | 22332 ST-F-014 asserted 58% (C2, partly coded). |
| CN-F-storm-amount-duration | R | the controls | rain slider only | 22267: 24 of 308 chose a storm a2p1 does not offer (C1). |
| CN-F-extreme-rain-setting | R | the setting (a5p2, a5p4, a5p5 only) | n/a | ST-F-026 produced by fewer than 5 under L1 (B1). |
| CN-F-upstream-water | O-critical | not modelled (no upstream inflow; the river rises from rain on saturation) | not | ST-F-032 asserted 60% on 22348 (partly coded). |
| CN-F-water-flows-downhill | O-critical | shown as an effect (water spreads from the river to low land) | shown | 22246 (where floods first): 64.6% correct at final (C1). |
| CN-F-flow-speed-slope | O-enriching | not modelled | not | 22239, 22240 not scored. |
| CN-F-river-flow-direction | O-critical | not shown (no arrow or label) | n/a | ST-F-030 asserted 77% on 22361 (case study, partly coded), 9% on 22362, 24% on 22392. |
| CN-F-warming-heavier-rain | O-critical | not modelled (no climate) | not | ST-F-026 asserted 61% on 22276, 36% on 22305 (C2); produced almost never (B1). |
| CN-F-climate-vs-weather | O-enriching | not modelled | not | Not measured. |
| CN-F-temp-anomaly | O-enriching | n/a | n/a | 22371 not separately reported. |
| CN-F-real-flood-trends | O-enriching | not modelled | not | 22262, 22278, 22282, 22400 not scored (none of ours). |
| CN-F-other-flood-causes | O-enriching | not modelled | not | Not measured. |
| CN-F-topography | O-critical | drawn (3D relief; Topographic layer) | drawn (banks) | 22236 not scored. |
| CN-F-read-relief-shading | R | Topographic key says so | n/a | 22244, 22245 not scored. Map layers ever opened by 79 of 306 students (A0). |
| CN-F-floodplain | O-enriching | shown as an effect (where the water goes) | n/a | Not measured. |
| CN-F-time-period-maps | R | the presets; no period name on screen | n/a | ST-F-014 stated 47.9% if exposed vs 46.0% if not (D1): no exposure effect. |
| CN-F-urbanization | O-enriching | drawn (maps differ) | n/a | 22308 every option keyed; not scored. |
| CN-F-why-live-near-rivers | O-enriching | not modelled | n/a | 22340 every option keyed. |
| CN-F-green-space | O-enriching | not testable (maps fixed) | not | 22335 not coded. |
| CN-F-levee | O-critical | the tool places raised ground, drawn as a pink line on the map and a wall in a cross-section | not | 22354 (levee changes topography): 71.4% final by the key, 96.8% by the Teacher Edition's reading (C1). |
| CN-F-levee-tool | R | the tool | n/a | Placed levees 145, 134, 183 students on a4p5, a4p7, a5p5; a completed run with levees 28, 26, 63 (B2). |
| CN-F-mitigation-options | O-enriching | not modelled | not | 22397 not separately reported. |
| CN-F-hazard-impact-risk | O-critical | not modelled | not | Risk by flood size alone 42% on 22295 (partly coded); by population alone 61% on 22357 (fully coded), 8-10% elsewhere (C2). |
| CN-F-flood-impacts | O-critical | not modelled (water only, never damage) | not | ST-F-033 asserted 51-78% where coded (partly coded). The Teacher Edition warns that students with little flood experience miss the dangers beyond drowning (a4p2). |
| CN-F-vulnerability | O-critical | not modelled (labels only) | not | 22366 (protect the retirement village side): 45.8% final, 'both sides' 45.5% (C1). 22375's exact key not meaningful. |
| CN-F-place-functions | R | labels on the map | n/a | Not measured (the map has no event). |
| CN-F-inundation | O-enriching | shown as extent; depth only as opacity | n/a | Not measured. |
| CN-F-strong-currents | O-enriching | not modelled | not | Not coded (22346, 22350). |
| CN-F-flood-benefits | O-enriching | not modelled | not | 22342 not scored; GAP-F-04 recommends 'leave out'. |
| CN-F-recurrence-interval | O-critical | not modelled (one storm per run) | not | 22304 (another 500-year flood soon?): 84.1% 'yes' at final, 49 'no' (15.9%); 22273 99.7% (C1). ST-F-037 asserted 81% on 22305 (fully coded). |
| CN-F-hazard-map | O-enriching | n/a | n/a | 22395, 22396 not separately reported. |
| CN-F-river-stage | O-critical | drawn (River Stage vs. Time in feet) | n/a | Gauge tabs opened by 191 of 306 students on some page (A0). |
| CN-F-flood-stage | R | drawn, with a key reading 'Flood Stage' | n/a | Not measured; never mentioned by the module. |
| CN-F-stream-gauge-warning | O-enriching | gauges exist; warnings not modelled | n/a | 22285 every option keyed. |
| CN-F-discharge | O-enriching | not shown | n/a | 22287 not scored. |
| CN-F-risk-communication | O-enriching | n/a | n/a | Not coded. |
| CN-F-socioeconomic-equity | O-enriching | not modelled | n/a | Not coded. |
| CN-F-flood-size-measures | R | the graph | n/a | 22323 (longer now): 45.7% final; 22324 (more acres now) 71.1% (C1): duration is read worse than area. |
| CN-F-read-flood-graph | R | the graph | n/a | 22251 69.7% at first save, 98.7% final after feedback; 22266 without a check button 68.5% to 72.1% (C1). The graph is open on load, so reading cannot be detected (B1, D2). |
| CN-F-acre-unit | R | axis label | n/a | Not measured; never defined in the module. |
| CN-F-model-time | R | clock, weather picture, time slider | never ends by itself | Half the abandoned runs were cut after day 4.8 of 14, mostly after the peak (B0); 17% of visits ran and saw nothing (design 1). |
| CN-F-read-map-water | R | the map | n/a | Not measured (the map has no event). |
| CN-F-gauge-locations | R | numbered markers; places only by label | n/a | 22300 (highest risk at medium): 45.1% chose gauge 3; 29.9% gauge 1 (C1). |
| CN-F-read-gauge-cross-section | R | the picture has no labels | similar side view | Gauge tabs opened by 152 of 281 on a2p6 (A0); ST-F-011 attended 96.7% where exposed (B1). |
| CN-F-read-permeability-layer | R | key inside the active button; no key on a5p4 (code reading) | n/a | Permeability layer opened by 10 students on a3p4 (A0); a3p4 opens on it. |
| CN-F-read-lab-water-table | R | n/a | the model | a2p5: 247 ran; 99 compared two conditions; 16 changed nothing (B4). |
| CN-F-read-lab-permeability | R | n/a | the model | Followed a droplet: 140 of 244 at least once; following goes with stating runoff in 8 of 9 classes (B4b). |

### The classification, and what goes wrong without each concept

**O-critical (27):** does not come from any simulation and is critical for interpreting a simulation or the phenomenon.

| Concept | What goes wrong without it |
|---|---|
| CN-F-river-flood-phenomenon | the map is an abstract picture; the storm and the town have no meaning |
| CN-F-flood-diamond | the whole claim ST-F-028 has nothing to gather its parts under; the store gates it on an experience no channel provides |
| CN-F-phenomenon-vs-hazard | a flood on empty land counts as much as one on a town (22300: 29.9% chose the undeveloped area) |
| CN-F-about-this-model | the model's silences are read as the world's (no damage, no breach, no rain on land) |
| CN-F-water-table | the Starting Water Level and the cross-section's line mean nothing; ST-F-011 in reach for 21 students (B1) |
| CN-F-water-in-ground | saturation has no picture; the underground-lake rival stays |
| CN-F-permeability | the permeability layer is colours; development is read as "more people" (61% people-only on 22357) |
| CN-F-impermeable-surfaces | the map change is cosmetic (doubtful: stating it half-gives ST-F-035) |
| CN-F-upstream-water | ST-F-032's "because" cannot be tested; the model's own reason is different |
| CN-F-water-flows-downhill | ST-F-001 is a pattern without a reason (35% did not pick the low flat area on 22246) |
| CN-F-river-flow-direction | "farther down the river" (ST-F-030) cannot be found on the map |
| CN-F-warming-heavier-rain | the Extreme storm and the climate are unconnected; ST-F-026 is produced almost never |
| CN-F-topography | the land cannot be named as a cause; the levee-as-bank idea has no word |
| CN-F-levee | the tool is a pink line; why water goes round or across cannot be reasoned |
| CN-F-hazard-impact-risk | risk collapses to one side (flood size 42% on 22295, partly coded; people 61% on 22357) |
| CN-F-flood-impacts | "more to lose" and "cut off by a road" have nothing behind them: the model shows no loss |
| CN-F-vulnerability | levee choices weigh acreage alone (22366: 45.8% chose the retirement village side) |
| CN-F-recurrence-interval | no model and no material; the module's own wording is the schedule rival |
| CN-F-river-stage | the gauge's right-hand graph is unreadable |
| K-LP-F-C1, K-LP-F-C3, K-LP-F-C5 | the learning points for what a flood is, what it harms, and uncertainty (each carried by the nodes above) |
| ST-F-022, ST-F-037, ST-F-038, ST-F-039, ST-F-041 | claims (and rivals) no model shows: harm to people, and recurrence; they must be raised by someone and reasoned about, never given |

**S+ (28):** comes from a simulation only if the student brings an outside idea (named).

| Statement | Wording | Outside idea(s) it needs | What goes wrong without them | Carried today |
|---|---|---|---|---|
| ST-F-001 | The areas next to the river and lower than it are the ones that flood. | CN-F-water-flows-downhill, CN-F-read-relief-shading | Without reading relief the pattern is 'where the blue went', not 'low flat land by the river'. | Approved statement; TR-F-01, TR-F-02. |
| ST-F-004 | Where the flood goes depends on the rain and on how the land lies together. | CN-F-topography | Needs the land as a named cause. | TR-F-02. |
| ST-F-010 | How wet the ground already is does not matter; only the size of the storm does. | CN-F-starting-water-level-control | as in the needed concepts' rows (Part 4) | TR-F-06. |
| ST-F-011 | When the water table starts high, even a smaller storm can flood the land. | CN-F-water-table, CN-F-starting-water-level-control | The control's meaning is the gap: 'water level' read as the river or the flood. | TR-F-06. |
| ST-F-012 | The place that floods the most is the place at the highest risk. | CN-F-phenomenon-vs-hazard | as in the needed concepts' rows (Part 4) | No triad. |
| ST-F-013 | Risk is higher where a flood is likely and there is more to lose. | CN-F-hazard-impact-risk, CN-F-flood-impacts, CN-F-place-functions | With only the map, risk collapses to flood size or to population. | Approved; no triad. |
| ST-F-014 | Building on farmland and paving it can make floods bigger. | CN-F-time-period-maps, CN-F-permeability | as in the needed concepts' rows (Part 4) | TR-F-07. |
| ST-F-015 | The same storm makes the same flood on any map. | CN-F-time-period-maps | as in the needed concepts' rows (Part 4) | TR-F-07, TR-F-08, TR-F-16. |
| ST-F-016 | Silver City is at more risk only because more people live there. | CN-F-hazard-impact-risk | as in the needed concepts' rows (Part 4) | No triad. |
| ST-F-017 | A flood only affects people whose buildings are under water. | CN-F-place-functions | as in the needed concepts' rows (Part 4) | No triad. |
| ST-F-019 | A levee can keep water away from the place it protects. | CN-F-levee, CN-F-levee-tool | as in the needed concepts' rows (Part 4) | TR-F-09, TR-F-12. |
| ST-F-025 | I can be fairly sure about what the model shows and still not sure about a real flood. | CN-F-about-this-model | A student needs to know something the model leaves out to say it. | SW-F-025. |
| ST-F-026 | A heavier storm from a warmer climate can make floods bigger and longer. | CN-F-warming-heavier-rain, CN-F-extreme-rain-setting | as in the needed concepts' rows (Part 4) | TR-F-05, TR-F-14, TR-F-15. |
| ST-F-027 | The same storm on the future map will flood Silver Metropolis worse than Silver City today. | CN-F-time-period-maps | as in the needed concepts' rows (Part 4) | TR-F-07, TR-F-08. |
| ST-F-028 | Rain, the shape of the land, the ground and the water table all decide the flood together. | CN-F-flood-diamond | Without the four names the parts cannot be gathered into the whole. | TR-F-16. |
| ST-F-030 | A levee that protects one place can mean more water farther down the river. | CN-F-river-flow-direction | Needs knowing which way is downstream. | TR-F-11. |
| ST-F-031 | Extreme rain and more pavement together make the city harder to protect. | CN-F-time-period-maps, CN-F-extreme-rain-setting | as in the needed concepts' rows (Part 4) | TR-F-14. |
| ST-F-033 | A flood can affect people whose buildings stay dry, by cutting off the roads they need. | CN-F-place-functions, CN-F-flood-impacts | as in the needed concepts' rows (Part 4) | Approved; no triad. |
| ST-F-034 | When the ground is already full of water, new rain cannot soak in, so it floods the land. | CN-F-water-in-ground, CN-F-read-gauge-cross-section | as in the needed concepts' rows (Part 4) | noTriad (owner ruling on mechanisms). |
| ST-F-036 | A levee makes the river bank higher, so the river has to rise more before the land behind it floods. | CN-F-levee, CN-F-topography | as in the needed concepts' rows (Part 4) | noTriad. |

The S+ knowledge nodes (K-LP-F-C2, C6, C7, C8, R1, R2, R4, R5) inherit the outside ideas of their statements.

**R (20):** how to read a display or a control. Every R row in the Part 4 table says what goes wrong; in short:
Starting Water Level read as the river's or the flood's height; storm lengths never linked to days, so the flood after
the rain is invisible; Extreme read as "more" with no climate link; relief shading unread, so ST-F-001 becomes "where the
blue went"; a new map taken for a new town, so ST-F-014 and ST-F-027 lose their meaning; levees placed but never run to
the end (28, 26 and 63 completed runs with levees against 145, 134 and 183 placers, B2); places as words without users;
the flood-stage line never mentioned; duration missed beside area (22323 45.7% against 22324 71.1%); the graph misread
by about three in ten until feedback (22251, 22266); rain's end unseen (17.5% attended); gauges indistinguishable ("Gauge"
on every tab); the cross-section line unnamed; the permeability colours undecoded (no key on a5p4 by code reading);
acres unscaled; the Lab models watched once (a3p2: 174 of 244 started once); ST-F-003 and MC-F-graph-map-reading are the
store's existing R items.

**S (18)** and **O-enriching (26)** are in the node tables; they need no channel beyond the simulation and, for
O-enriching, an optional resource.

**What the data does not show.** No document measures a missing vocabulary or display reading directly: the questions
that would (22236, 22244, 22245, 22287, 22314, 22317, 22272) were not scored ("none of ours"), the map has no event,
and the graph is open on load (B1, D2). The "what goes wrong" column is therefore inferred from the content and the
code, supported where a coded or keyed figure exists, never measured as an effect.

---

## Part 4. What our open environment must supply, and how

### The channels, against the owner's constraints

Constraints (plan 015, design 2 and 2a, systems rulings): Hazbot and the family never operate a simulation; the AI
gathers reasoning and does not deliver answers; nothing asserts a claim as true to the student; no chat; nudges not
directives; just in time from the student's own path.

| Channel | Built? | Can carry facts | Can carry claims | Fits |
|---|---|---|---|---|
| The opening (clip, captions, know and wonder) | yes, behind a switch, flood on a1p7 (`opening.ts`; the design's "flood's to review" is out of date: C11.md records the flood wording as the owner's own) | the phenomenon and its context | no (it asks) | O-critical context: the river town, the storm, impacts |
| The system-view question | wording approved; recorded, unread; no page asks it yet (`opening.ts`) | no | elicits | tells the engine which concepts a student already holds |
| Family signs and triads | 17 triads, 7 sign wordings | no | **yes, as claims someone holds** | every claim in the O-critical and S+ lists that needs raising (risk, vulnerability, recurrence) |
| Wordless point ("what to look at") | the affordance tours (wordless; tabs, not places) | the *place* of a fact | no | R items: the peak, the rain's end, the cross-section line, downstream |
| **Glosses and keys on the simulation's surface** | **not built (new)** | **yes** | no | R items and vocabulary at the moment it first matters (Amy: "vocabulary support") |
| **An openable resource card** (the module's own picture or short text, offered by the family) | **not built (new)** | yes | only as someone's claim | O-critical outside facts: water table, levee, warming, recurrence, impacts |
| **An "about this model" note** | not built (new) | yes (what the model leaves out) | no | the named limit (S6), ST-F-025 |
| The Lab water model (plan 016) | drafted, not built | mechanisms seen | testable there | ST-F-034, ST-F-035, the held ST-F-040 |

### The line between a fact to give and a claim to reason toward

The owner's "the AI does not deliver answers" applies to claims, not facts. A definition, a display's key, what a levee
or an acre is, what a control sets, what the model leaves out: these are facts and may be given, at the moment they
matter. A relation between causes and the flood is a claim and is never given. **Five items sit on the line** and are
flagged "doubtful" in the JSON: the definition of **risk** (giving "likelihood and loss" is ST-F-013 itself); **floodplain**
(the definition states ST-F-001: give the word after the claim is attested); **the Flood Diamond** (naming four factors
is a fact; "they decide the flood together" is ST-F-028); **impermeable surfaces** (that pavement is impermeable is a
fact; "so rain runs off and floods" is ST-F-035, and a3p2's own text states both); **the recurrence interval** (that the
name comes from a 1-in-500 chance each year is a fact the module words badly; "so two can come close together" is
ST-F-037). Also near the line: the Extreme setting's meaning (a fact about the model) beside ST-F-026's climate half.

### Every O-critical, S+ and R concept: carried today, proposed form, trigger, content, limits *(generated)*

Rows for S+ statements are in the S+ table above; their outside ideas are the O-critical and R rows here.

| Concept | Class; fact or claim | What goes wrong without it | Carried today by | Proposed form | Trigger | Content (reuse) | Must not | Owner |
|---|---|---|---|---|---|---|---|---|
| CN-F-river-flood-phenomenon | O-critical; fact to give | Without the scenario the map is an abstract picture: a student cannot tell what the blue is, why a storm matters, or whose town it is; the module set it with a video and 'a big rain storm on the way to Silverton' (a1p7). | The opening clip and captions (plan 010 C11, built behind a switch on a1p7): floods in general, not this river or this storm. | context set in the opening: one caption naming the place and the coming storm | the opening, before the first run | A town on a river, a storm on the way (a1p7's own sentence could be reused; Concord's text, licence not established). | say where the town will flood | whether the opening names the place and the storm (design 6a decision) |
| CN-F-flood-diamond | O-critical; doubtful | The store's whole claim ST-F-028 requires it (dependencies, stated); with no channel, ST-F-028 stays out of reach (B3: in reach for fewer than 5 students). Without the names, 'the ground' and 'the water table' are not recognisable as causes at all. | Nothing. The system-view question asks how 'the things that cause floods' connect without naming them. | a small openable resource (the module's own diagram), offered by the family when the student has evidence under two factors | two factors each have an exposure piece (design 6a: condition → interaction → the whole) | The four names with a one-line gloss each; the module's diagram (credit Ethan McElroy; licence unknown). | say how the factors combine or that they 'decide the flood together' (that is ST-F-028) | whether naming the four factors is a fact to give or already the whole claim; whether the diagram may be reused |
| CN-F-phenomenon-vs-hazard | O-critical; fact to give | Without it a flood on empty land and a flood on a town look equally 'bad' (ST-F-012): 29.9% chose the undeveloped area as highest risk on 22300 (C1). | Nothing in our environment. | a sibling's sign that uses the idea as a claim someone holds (paired with the rival ST-F-012), and the risk words glossed where a risk statement first appears | the first statement card about risk | a4p1's sentence (Concord; licence unknown). | say which place is at higher risk | wording of a gloss |
| CN-F-about-this-model | O-critical; fact to give | A student reads the model's silence as the world's: no damage means no harm; no breach means levees never fail; standing water from rain never appears, so a3p5's 'two ways' cannot be checked. The module's own text says 'in the two models' floods came both ways, which the Flood Explorer does not do (code reading, A2c). | ST-F-025 (approved, about 'model limits'); nothing names a specific limit. | an 'about this model' note the student can open, worded as what the model leaves out | on request; or when a stance is given on a claim the model cannot show (e.g. ST-F-035, ST-F-037) | a list of omissions, ours, checked against the code | use it to correct a stance | write or approve the note |
| CN-F-water-table | O-critical; fact to give | The Starting Water Level control and the cross-section's dark line mean nothing; ST-F-011 and ST-F-034 cannot be read from a run. ST-F-011 is in reach for only 21 students because its prerequisite was met on the Lab page, outside the record (B1, B3). | Nothing (the affordance tours point at gauge tabs, wordless). | vocabulary at the moment it first matters: a gloss on the cross-section and on the Starting Water Level label, with the module's diagram openable | the first time a gauge tab is opened, or the Starting Water Level changed | a2p5's definition and diagram (Concord; licence unknown) | say that a high table makes floods (ST-F-011) | gloss wording; whether the simulation's surface may carry a label |
| CN-F-water-in-ground | O-critical; fact to give | Saturation (ST-F-034) has no picture behind it; the rival 'groundwater is an underground lake' (MC-F-groundwater-lake) stays. | Nothing. | the Lab water model as the place it is seen; the module's diagram as an openable picture | a stance or wonder on ST-F-034 or ST-F-011 (design 6a: effect → mechanism) | a2p5 diagram | assert ST-F-034 | plan 016 decisions |
| CN-F-starting-water-level-control | R; fact to give | Students change a slider labelled 'water level' and may read it as the river's height or the flood's depth, not the ground's wetness; then ST-F-011's result reads as trivial ('more water, more flood') and ST-F-010 is never confronted. The module never says it on a2p6; the About text links it only through the cross-sections. | The wordless tour of starting-water-level points at it (affordances-flood.json); no words. | a gloss on the label (hover or a picture of the cross-section's line at low, medium, high) | first change of the control | ours: three cross-section pictures | say what follows for flooding | wording; whether the simulation's surface may be overlaid |
| CN-F-permeability | O-critical; fact to give | The permeability layer is three colours with no meaning; ST-F-014 is read as 'cities are bigger' or 'more people' (the population-only reading ST-F-016: 61% on 22357, C2). | Nothing. | vocabulary at the moment: the Permeability key's words glossed; the Lab model for the mechanism | the Maps tab's Permeability button first opened, or a period-map comparison first made | a3p2's definition (22314's prompt); Concord, licence unknown | say that paving makes floods bigger (ST-F-014) | gloss wording |
| CN-F-impermeable-surfaces | O-critical; doubtful | Without it the map change is cosmetic; with it stated as fact the runoff mechanism (ST-F-035) is half given: a3p2's own text says building 'makes it difficult, if not impossible, for rainwater to pass into the ground'. | Nothing. | the period maps' own legends; a sibling's sign for the mechanism | a period comparison | the permeability key words | state ST-F-035 as fact | where the fact (pavement is impermeable) ends and the claim (so it runs off and floods) begins |
| CN-F-storm-amount-duration | R; fact to give | The menu never says days; a student cannot connect 'Long' with how long the rain falls on the clock, so a flood lasting past the storm (ST-F-032) is invisible as such. | Wordless tours of rain-amount and storm-length. | a gloss on the Storm Duration menu: 'Long: 3 days of rain' | first change of the menu | ours, from FLOOD_STORM_LENGTHS | say what any setting does to the flood | wording |
| CN-F-extreme-rain-setting | R; fact to give | Without it ST-F-026's 'from a warmer climate' has no link to anything a run shows; Extreme is just 'more'. Note: on a5p4 and a5p5 Heavy raises the river more than Extreme (page values, 011-F6). | Nothing. | a gloss on 'Ext' where it is offered | first time Extreme is selectable | a5p2 page text (Concord) | say climate change causes a particular flood | wording; the a5p4/a5p5 rain values |
| CN-F-upstream-water | O-critical; claim to reason toward | ST-F-032's approved wording gives this as its 'because'; a student testing it in the Flood Explorer sees the flood continue for a different reason (the ground stays saturated while water stands, code reading), so the stated mechanism is not testable here. | Only inside ST-F-032's approved wording. | outside material (the a4p3 video) at the route's end; never on a sign as testable | a Wonder on why the flood lasts | a4p3 video (stock footage; licence unknown) | pose it as testable in the Flood Explorer | whether ST-F-032's 'because' clause stays (it asserts a mechanism the model does not have) |
| CN-F-water-flows-downhill | O-critical; fact to give | Without it ST-F-001 is a pattern with no reason; a prediction picks steep or high places (35% did not choose C on 22246 at final). | Nothing. | assumed prior knowledge; the relief map's key ('darker is steeper') makes it usable | none needed beyond the key | - | - | none |
| CN-F-river-flow-direction | O-critical; fact to give | 'More water farther down the river' (ST-F-030) cannot be looked for: a student does not know which side of a levee is downstream on the Flood Explorer map. | Nothing. | a wordless point along the river from source to outlet, then a word ('downstream') when a levee is placed | first levee placed | ours | say what happens downstream | whether a flow arrow may be drawn |
| CN-F-warming-heavier-rain | O-critical; fact to give | ST-F-026 says 'from a warmer climate': without this link the model's Extreme storm and the climate are unconnected, and the climate rival ideas (MC-R-*) stay untouched. | Nothing. | outside material: the module's graph, openable | when Extreme is first used, or a stance on ST-F-026 | a5p1 graph (Climate Central; licence unknown) | attach it to a single run as proof | whether outside material belongs in the open environment (design decision 10) |
| CN-F-topography | O-critical; fact to give | The word is in the whole claim and in the levee question (a levee changes the topography, ST-F-036); without it a student cannot name the land as a cause. | Nothing. | the Topographic key and a gloss on the button | first time the Topographic layer is opened | a1p5 definition (Concord) | - | gloss wording |
| CN-F-read-relief-shading | R; fact to give | A student cannot find the low flat land the flood will reach before running; ST-F-001 becomes 'the blue went there' rather than 'the low flat land floods'. | The simulation's own key (inside the active button only). | the key already exists; a wordless point at the Maps tab once | first visit with the map | - | - | none |
| CN-F-time-period-maps | R; fact to give | With no period name on screen, a student may take a new map for a new town, so 'the same storm floods more here' does not mean 'development changed the flood' (ST-F-014, ST-F-027); the rival ST-F-015 is not even in play. | Nothing; no page lets the student change the map (A1). | a title on the map naming place and year; a picture of the other period openable beside the run | each period page entered | a3p3's paired maps (Concord) | say which floods more | whether an open page offers period switching (it would make ST-F-014 testable within one student's runs) |
| CN-F-levee | O-critical; fact to give | The levee tool is a pink line; without knowing a levee is raised ground the student cannot reason why water goes round its end (ST-F-021) or onto the other bank (ST-F-023), and ST-F-036 has nothing to rest on. | Wordless tour of the levee button. | the module's two photos openable from the levee button; a gloss 'a raised bank' | first time the levee button is available | a4p4 photos (Roy Arrigo; Army Corps, public domain likely but not established) | say what a levee does to the flood | photo licences; gloss |
| CN-F-levee-tool | R; fact to give | Most who placed levees never saw a run end with them in place, so levee claims (ST-F-019, 021, 023) rest on nothing they saw. The instruction picture (a4p5) is uncaptioned. | Wordless tour of the levee button. | a wordless tour of the bank segments (no anchor exists today) | first levee button press | ours | suggest where to place | whether bank segments get anchors |
| CN-F-hazard-impact-risk | O-critical; doubtful | Risk is judged by one side only: the place that floods most (ST-F-012) or the place with most people (ST-F-016). The module defines risk for students once (a2p1) and otherwise leaves it to the teacher (TE a1p8). | Nothing; ST-F-013 is an approved statement but stating it is the claim. | a gloss of the word 'risk' where a risk statement is posed; the two rivals as siblings' signs | the first statement card about risk | a2p1's sentence (Concord) | say which place is at higher risk; give 'risk = likelihood and loss' as a rule (that is ST-F-013) | where the line falls: is the definition a fact to give or the claim itself |
| CN-F-flood-impacts | O-critical; fact to give | The model shows water, never loss; 'more to lose' (ST-F-013, ST-F-022) and 'cut off by a road' (ST-F-033) need the student to supply the harm. | The opening clip's captions ('damage homes'). | the opening (impact pictures); later a small openable gallery of the module's photos | the opening; a risk card | a1p2 video, a4p2 photo (licences unknown) | rank places | outside material decision |
| CN-F-vulnerability | O-critical; fact to give | The keyed answers on a4p7 and a5p2 depend on knowing a retirement village or school holds vulnerable people; without it a levee choice is about acreage alone. | Nothing. | a sibling raises it as a value ('I'd protect the retirement village first') | levee page with a choice of places | ours | say which place to protect | wording; TR-F-10's proposal PROP-F-O2 is the nearest |
| CN-F-place-functions | R; fact to give | Without it a flooded label is just a word; Route 8 is a numbered shield, so 'what happens along Route 8' (22326) cannot be found from the screen. | Labels on the map image. | hover names on points of interest; 'Route 8' readable | first levee page; first risk card | ours | rank places | whether the map may carry hover text |
| CN-F-recurrence-interval | O-critical; doubtful | The module's own wording ('would be expected once every 500 years', a2p2 text and 22273's feedback) is the schedule idea ST-F-038; with no model and no outside material, a student meeting a recurrence statement has nothing to reason from. | ST-F-037, 038, 039, 041 approved (no page, no reveal, no triad). | outside material: the a2p2 case (five 500-year floods) as a puzzle someone raises; a sibling holding ST-F-038 against one holding ST-F-037 | at the route's end, or a Wonder about how often floods come | a2p2 text and maps (IFIS; licence unknown) | define it in the module's 'expected once every 500 years' words | the recurrence strand has no channel: decide whether it is in scope for the open environment |
| CN-F-river-stage | O-critical; fact to give | The gauge tab's right-hand graph is unreadable without it; the stage is the only display of the river at a place over time. | Wordless gauge tours. | a gloss on the graph title | first gauge tab | a2p4 caption | - | wording |
| CN-F-flood-stage | R; fact to give | The line is the gauge's verdict on flooding; without reading it 22298 and 22299 (which areas flood) are answered from the map or not at all (22298: 43.2% correct at final). | The simulation's own key. | a gloss on the 'Flood Stage' key | first gauge tab | ours | - | wording |
| CN-F-flood-size-measures | R; fact to give | Students compare 'how much blue' at one moment; duration (A1 proposal C9) is missed, and ST-F-014 and ST-F-027 say 'bigger' and 'worse' without naming duration. | Nothing. | graph gloss (below) | first graph view | a2p1's sentence | - | - |
| CN-F-read-flood-graph | R; fact to give | About three in ten first misread the peak; without feedback they stay misread (22266). Flood after the rain (ST-F-032) is read off this graph; only 17.5% of exposed students showed any attention signal at that moment (B1). | ST-F-003 (approved 'about representation') and the wordless graph tour. | a wordless point at the peak and at the day the rain stopped, the first time a run passes them unattended (design 6a 'time and place') | seen-enough C or D with no attention signal | ours | read the value for the student | already in design 6a; approve |
| CN-F-acre-unit | R; fact to give | Inferred: numbers like 1,400 acres carry no sense of scale; comparisons still work, so the harm is small. | Nothing. | a hover gloss on the axis | first graph hover | ours | - | wording |
| CN-F-model-time | R; fact to give | A student who does not see when the rain stops cannot see the flood go on after it (ST-F-032 attended 17.5%), and cuts runs before anything is shown (situation S1). | The clock's weather icon (unlabelled); wordless time-slider tour. | a wordless point at the clock's sun when the rain stops, once | the first rain-ends moment in a run the student is watching | - | say the flood continues | approve the point |
| CN-F-read-map-water | R; fact to give | Inferred: low; the module and the simulation both rely on it without a legend. | Nothing. | none needed beyond the opening's pictures | - | - | - | none |
| CN-F-gauge-locations | R; fact to give | Risk at a gauge needs knowing what is there; the tabs all read 'Gauge'. | Wordless gauge tours (tab, not marker). | tab tooltips naming the place | first gauge tab | a2p6 page text | - | wording |
| CN-F-read-gauge-cross-section | R; fact to give | The saturation proxy (ST-F-034's reveal) is a moving line nobody has named; without the key a2p6 gave in text and video, the line is decoration. | Nothing (tours point at the tab only). | a key beside the cross-section: three words with pointers | first gauge tab | a2p6 page text (Concord) | say the line reaching the top causes the flood | wording; overlay on the simulation |
| CN-F-read-permeability-layer | R; fact to give | On a3p4 and a5p4 the page opens on colours a student may never decode (a5p4 has no key by code reading); a5p3's caption says red where the key says orange. | The simulation's key, when shown. | make the key visible whenever the layer is | layer shown | - | - | a5p4's missing key |
| CN-F-read-lab-water-table | R; fact to give | Watched once without comparing (half on a3p2 ran once), the model shows rain falling and nothing to compare. | Not built in our environment (plan 016 drafted). | a wordless tour when the Lab model is in | first open | plan 016 | - | plan 016 |
| CN-F-read-lab-permeability | R; fact to give | Without following a droplet the contrast between surfaces is hard to see; the module's text names the colours (a3p2). | Not built (plan 016). | point at the droplet button | first open | plan 016 | - | plan 016 |

### Ordering for open exploration: what a student needs to start, and what can arrive just in time

| Page kind | Needed **to start** a first meaningful run | Can arrive **just in time** (trigger) |
|---|---|---|
| **Free storm choice** (a2p1-like) | the scenario: a river town and a coming storm (opening); what the two rain controls are, including that storm lengths are days (gloss); that the graph shows flooded land over time (wordless point) | reading the peak and the duration (first seen-enough with no attention signal); when the rain stopped (first rain-end moment watched: point at the clock's sun); the Flood Diamond's names (two factors with evidence); upstream water (only on a Wonder, as outside material) |
| **Water level** (a2p6-like) | that Starting Water Level sets how wet the ground starts (gloss); that there are three gauges at three kinds of place (tab names) | the cross-section key and the word "water table" (first gauge tab); the flood-stage line (first gauge tab); saturation and the Lab model (an effect attested, or a Wonder) |
| **Land-use periods** | which place and year this map is, and that the maps are one place at three times (map title); the permeability key visible | "permeability" glossed (first layer opened); duration as a measure (first comparison); runoff in the Lab model (Wonder or attested effect); the other period's picture openable beside the run |
| **Levee design** | what a levee is (photo and gloss); how the tool places segments and its limit (tour); what the labelled places are (hover) | which way is downstream (first levee placed); vulnerability, as a sibling's value (a choice between places); the cross-section wall (gauge opened with levees); levees never fail here (about-this-model, on request) |

Nothing on the "to start" list is a claim. The data says starting without them is costly: students who started no run
answered the page's own questions correctly 20% of the time against 45% (D2, fully coded), and 25% of student-page
visits saw neither a run nor a display (B2); whether a gloss changes that cannot be known from unaided data.

### Concepts with no channel at all (gaps for the owner)

1. **Recurrence** (CN-F-recurrence-interval; ST-F-037, 038, 039, 041): no model, no page, no triad, no material.
2. **Risk vocabulary and the harm floods do** (CN-F-hazard-impact-risk, CN-F-phenomenon-vs-hazard, CN-F-flood-impacts,
   CN-F-vulnerability; ST-F-022): only the opening's captions touch impacts; nothing else.
3. **The climate link** (CN-F-warming-heavier-rain, CN-F-extreme-rain-setting): nothing.
4. **Direction and upstream water** (CN-F-river-flow-direction, CN-F-upstream-water): nothing; the map draws no flow.
5. **Display keys the simulation lacks** (Starting Water Level, storm days, cross-section, flood stage, period names,
   gauge places, Route 8, acres): only wordless tours, which point at tabs and controls but cannot say what they mean.
6. **The ground's water and runoff** (CN-F-water-in-ground, ST-F-035, ST-F-040): wait for the Lab model (plan 016).
7. **The model's specific limits** (CN-F-about-this-model): only ST-F-025, which names no limit (GAP-F-11).
8. **The Flood Diamond's names** (CN-F-flood-diamond): nothing; ST-F-028's store edge requires it.
9. O-enriching, with no channel and no harm in waiting: real flood trends, benefits of floods, strong currents, warnings
   and gauges, mitigation options, equity, flash floods, snowmelt.

---

## Part 5. Proposals (none applied)

### P1. New knowledge nodes and edges for the store

- **A prerequisite layer.** Enter the O-critical and R candidates as store nodes of a new kind (proposed id form
  `K-F-PRE-<name>`, e.g. `K-F-PRE-water-table`, `K-F-PRE-read-cross-section`), each with `basis`, its class (fact,
  representation) and the surface it reads. Not as learning points: they are what a learning point needs.
- **Edges of a new kind, `needs-idea` and `needs-reading`,** from a claim to these nodes (the *prerequisite-for* edges
  with candidate sources in the JSON, 44 of them). **They must never gate reach**: nothing in the record can show a
  student holds a reading (the map has no event; the graph is open on load), so they rank and trigger, never block.
- **Mechanism edges** as `explains` (ST-F-034 → ST-F-011, ST-F-035 → ST-F-014, ST-F-036 → ST-F-019), which the store now
  holds only as conceptual dependencies.
- **True counterparts as rivals:** the store links misconception nodes to knowledge nodes; the statement-level pairs
  (ST-F-038 and 039 against 037; 012 and 016 against 013; 017 against 033; 009 against 032) are in the JSON as
  *rival-of* and could be entered.
- **Recurrence and risk statements need pages or a channel:** ST-F-037 to 041 have `pages: []` and no reveal.

### P2. Additions to the design's section 6a (the completed concept-introduction table)

1. Three channels beside the four: **glosses and keys on the simulation's surface**, **openable resource cards** (the
   module's own pictures and short texts, offered by the family), and **an "about this model" note**. The Part 4 table
   above is the per-concept completion of 6a's table: concept, form, trigger, content, what must not be done.
2. Two just-in-time rules: **first use of a display or control → its key or gloss** (once, wordless where a picture
   suffices); **a stance on a claim that needs an outside idea → the family offers the resource**, never Hazbot as a
   correction.
3. A "to start" rule per page kind (the ordering table above): the scenario and the controls' meaning before the first
   run, everything else just in time.
4. Corrections to 6a's "Built?" column: the opening is built behind a switch (C11), with flood's wording the owner's own;
   the system-view question is approved but no page asks it.

### P3. Content the owner would need to approve or author

- Gloss wordings (about 14): Starting Water Level; storm lengths in days; Extreme; the cross-section's three parts;
  Flood Stage; River Stage; each gauge's place; acres; the permeability key's words; Topographic; levee; Route 8; the map
  titles with place and year; the risk word.
- The "about this model" note (a draft list is CN-F-about-this-model's label).
- A choice of resource cards from the module, with licences checked: Concord's own pictures (the Flood Diamond, the
  water-table diagram, the Silverton maps, the permeability maps) are CC BY-NC 4.0 unless otherwise noted (Concord's
  licensing page in `docs/inputs/teacher/shared/`); federal photos (NASA, NWS, NOAA, USGS, Army Corps) are probably public
  domain; Wikimedia, Climate Central, IFIS, KCUR and stock video are **not established**.
- Whether the flood opening names the place and the storm (a caption), and whether its clip should show a river town.
- Sibling sign wordings for the claims that must be raised: risk (ST-F-013 against ST-F-012 and ST-F-016), vulnerability
  (a value, near TR-F-10's PROP-F-O2), recurrence (ST-F-037 against ST-F-038).

### P4. What this map contradicts in the dependency edges, the reach rule and approved items

- **ST-F-011 requires ST-F-008** (`dependencies-flood.json`, inferred conceptual): the map says ST-F-011's real
  prerequisites are the water table and what the Starting Water Level sets (both outside or representational), not the
  rain interaction; B1 finds ST-F-011 in reach for 21 students. Proposed: order-only, with the two readings as
  non-gating `needs-*` edges.
- **ST-F-028 requires EXP-F-met-flood-diamond** (stated): unsatisfiable in our environment, because no channel creates
  the experience (B3: "never" detectable). Proposed: met by opening the Flood Diamond card, or by stated evidence, or
  removed from gating (with design 6's proposal (a)).
- **ST-F-027 requires EXP-F-changed-one-setting** (inferred): an across-period claim needs the period maps read, not a
  procedure; gating it on a one-setting change contradicts rulings S2 and S7. Proposed: replace with `needs-reading`
  CN-F-time-period-maps.
- **The reach rule** gates on run-produced prerequisites; for the R and O nodes no evidence exists in the record at all,
  so any gate on them is permanent. Proposed: reach ranks by path position (design 6) and treats prerequisite ideas as
  triggers for their channel.
- **K-LP-F-C8 requires K-LP-F-C7** (A1 E2): confirmed; the climate half needs CN-F-warming-heavier-rain, not C7.
- **ST-F-032's approved wording** names an upstream mechanism the Flood Explorer does not have (code reading: no inflow;
  the flood persists because saturation stays at 1 while water stands). A1 recorded this and the claim record already
  drops the reason; the triad TR-F-05 holds ST-F-032 under the owner's 2026-12-03 ruling to take out unprovable
  mechanism. Reported for the owner, not decided: whether the "because" clause stays on a sign.
- **22298's key** (low start floods nowhere) disagrees with a run of our page's settings (A2c data); any seen-enough or
  card that relies on "a low start floods nowhere" would be wrong on our page. Reported.
- **The module's a3p5 text** claims the Flood Explorer showed rain staying on the surface; it cannot. This supports the
  hold on ST-F-040 and argues against using that text as a resource card.

## Not verified

- Every mapping, class, fact-or-claim call, "what goes wrong" and proposal is inferred. Data figures are quoted from the
  aggregate documents with their own caveats; none was recomputed, and none measures the effect of supplying a concept.
- The videos' content and the pictures beyond their captions were not seen; three pictures have no caption at all.
- The simulations were not run and not seen on screen; the surface inventory is from code, bundle strings and label
  images; the a5p4 missing key is code reading; the combined highway label images were not opened.
- The licences of third-party images were not established.
- Nothing here was tried with students. Whether a gloss, a card or a sibling's sign changes what a student does needs
  sessions with the engine on.
