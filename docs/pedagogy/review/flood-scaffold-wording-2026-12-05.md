# Flood scaffolding wording: review sheet for the owner (W1 to W15, all DRAFT, 2026-12-05)

**What this is.** The drafting half of unit W0 of plan 018
(`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`, "W0: the wording table, its guard,
and the owner's review sheet"). Plan 018 is itself a DRAFT awaiting the owner; this sheet builds nothing. It holds
every new student-facing string the plan needs, one row per string, for the owner to mark. **No string here is
approved, and none may be shown to a student until the owner approves or edits it** (plan 018 TD5: not-approved
wording renders only with `drafts=1`, marked "[draft]"). Written by a drafting agent (Claude Fable 5.2) for the
orchestrator, in worktree `/Users/chaddorsey/.hazbot-worktrees/claims-map`, branch `flood-chooser`.

**This sheet is hand-drafted, not generated.** Plan 018's W0 says the final sheet is generated from
`docs/pedagogy/store/authored/scaffold-wording-flood.json` by `scripts/pedagogy-scaffold-wording.mjs`; neither exists
yet. When they are built, the row ids here are meant to become the JSON's ids unchanged, so the owner's marks on this
sheet can be read back (plan 018 unit W1) whichever sheet the owner fills.

**How to answer.** In each row's last column write one of: **approve A**, **approve B**, **edit:** followed by the
exact words, **drop**, or a question. A row the owner leaves blank stays draft. A question or "maybe" stays draft
and is listed for the orchestrator, not interpreted (plan 018, W1).

**Columns.** *Id*: stable, `W<n>-<name>`. *Where and when*: the surface, and what the student has just done.
*Draft (A)* and *Alternative (B)*: B is given only where a real choice exists; `{…}` marks a value filled in at run
time. *Source*: for every fact the string states, the file and line, or the module page. *Flag*: **fact** (about the
display, the simulation or the module's own definition), **label** (names a control, choice or value; states
nothing), **question** (asks the student), **claim** (a statement about floods that someone holds; only W13's
signs, and rows flagged for the owner's decision).

**Source abbreviations.**

- `sim:<path>:<line>` is the Flood Explorer's source in the pinned clone, which lives in the main checkout at
  `/Users/chaddorsey/Dropbox/dev/hazbot/upstream/flooding-model/` (git-ignored; this worktree has no `upstream/`).
  Pin `083868b` (`upstream.lock.json`). The clone's HEAD is one local commit later (`ceaccef`, "Expose the live
  camera"); `git diff --stat 083868b HEAD` over `src/models`, `src/components`, `src/config.ts` and
  `src/presets.ts` shows only `src/components/view-3d/view-3d.tsx` changed, so every line cited below is the pin's.
- `PAGES:<line>` is `docs/pedagogy/flooding-model/PAGES.md` (the module's page text, generated verbatim from
  `docs/sims/flooding-model/inputs/concord-sequence-678.json`). The module page id is given with it (for example
  a2p6).
- `CI-…` and `CN-F-…` are content items and concept nodes in `tools/flood-data/concept-map.json`, described in
  `docs/analysis/flood-data/E1b-concept-map.md`.
- `pages.json` is `apps/activity/src/sims/flooding-model/pages.json` (our nine flood pages and their settings).

**Licence status for pictures** uses two values only: "module's own, non-commercial attribution" (Concord's own
pictures, CC BY-NC 4.0 unless otherwise noted, per E1b Part 5 P3 and Concord's licensing page in
`docs/inputs/teacher/shared/`) and "third-party: not established". Plan 018 P4: a card whose picture's licence is not
established is not built with that picture. No third-party text is copied on this sheet; where a module sentence is
used, it is Concord's own text and is marked.

**Wording rules applied** (each row was checked against them; the checklist is at the end):

1. No string asserts a claim from the claims map (`docs/pedagogy/store/authored/claims-flood.json`) or its rival,
   gives away an answer, judges the student, or says a set-up is right or wrong. Facts about the display are
   allowed; causal statements about floods are not, except W13's sibling claims and resource-card definitions the
   owner chooses to give as fact (design section 6a, "The line between a fact to give and a claim to reason
   toward"; answers d1 to d5).
2. Hazbot is wordless (answer e1): every string is shown by the page's interface (card, gloss, key, resource card,
   note) or held on a sibling's sign. None is spoken by the robot.
3. Plain words, short sentences, the simulation's own spellings and units; no "not yet", no praise, no exclamation
   marks.
4. The forbidden words of plan 010 design rule 4 (`docs/plans/2026-12-01-010-feat-critical-thinking-evidence-and-reporting-layer-plan.md`
   lines 90-93: correct, incorrect, wrong, failed, mistake, properly; the reporting package's test adds fair and
   confounded, `packages/reporting/src/boundaries.test.ts:79`) appear in no string.
5. No sign reads in the first person (I, me, my, we, our, us): `docs/pedagogy/review/triads-flood.md` line 5, "On
   the sign". Cards may (the student's own voice, as approved card statements do).
6. Voice and length matched to approved interface wording: `apps/activity/src/features/statement-words.ts`
   (`STATEMENT_CARD_WORDS`, approved 2026-12-01; `STATEMENT_CARD_WORDS_UNREVIEWED`, approved 2026-12-02 per its
   comment; `STATEMENT_CARD_WORDS_G15`), `apps/activity/src/features/flood-words.ts` (`FLOOD_WORDS`, approved
   2026-12-03), `packages/contracts/src/opening.ts` (`FLOOD_OPENING`, `OPENING_WORDS`). No separate reading-level
   or style rule for student wording was found under `docs/pedagogy/` (searched for reading level, grade level,
   plain, praise, exclamation, "not yet", style); rules 3 above are the orchestrator's brief, applied as given.

---

## W1. "Why?" (answer e2; design section 5a)

The interface asks, right after a stance is saved. Never required; a skip writes nothing (plan 018 TD3); a reply is
never shown back with any judgement.

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W1-why-prompt | Statement card, below the saved answer. Shown after every stance: Agree or Disagree (after the evidence request is answered, by a run, "None of these" or "I haven't seen it yet"), Wonder, "Can't test -- this statement is an opinion.", and a brought-back claim (W3). The student has just saved an answer. | "Why?" | "Why do you think so?" | The owner's own word (e2, `docs/completion/OWNER-ANSWERS-2026-12-05.md`) | question | |
| W1-why-after-wonder | Statement card after Wonder: the student has just saved the prediction frame, whose last blank is "because ____" (`statement-words.ts:31-35`). | Ask W1-why-prompt here too, as after every stance (design 5a). | Do not ask "Why?" after Wonder: the frame's "because" blank already asks for a reason. | design 5a ("a statement card's Agree, Disagree or Wonder"); `statement-words.ts:31,35` | question | |
| W1-reply-label | The reply box's label (read by assistive technology; visible or not, as the card's other labels are). | "Your reason" | "Why? Your words" | none needed (names the box) | label | |
| W1-reply-placeholder | Inside the empty reply box. | "Write your reason here." | (no placeholder) | none needed | label | |
| W1-skip-line | One line under the reply box. | "You can skip this." | (no line: the skip button alone) | Reuses the approved `certaintySkip`, `statement-words.ts:71` (approved 2026-12-02) | label | |
| W1-skip-button | Button beside Save; closes the box and writes nothing. | "Skip" | "Go on" | none needed | label | |
| W1-save-button | Button that saves the reply. | "Save" | | Reuses the approved `FLOOD_WORDS.save`, `flood-words.ts:40` | label | |
| W1-saved | Status after a reply is saved. Never repeats or comments on the reply. | "Saved." | | Reuses the approved `FLOOD_WORDS.saved`, `flood-words.ts:41` | label | |
| W1-opening-know-why | The opening on a1p7 (`FLOOD_OPENING`), a second box under "What do you know about floods and what causes them?" (`opening.ts:136`). Decision D16 default: asked here only. The student has just written (or skipped) the know answer. | "Why do you think that?" | "Why?" | D16, plan 018 "Owner decisions needed"; answer e2 ("including the beginning") | question | |
| W1-opening-wonder-why | Only if D16's alternative is chosen (after each question): under "What are some things you wonder about or would like to know about floods?" (`opening.ts:137`). | "What made you wonder about that?" | "Why?" | D16; e2 | question | |
| W1-opening-skip | The opening's "Why?" boxes need no skip control: "Start Exploring" is always live and goes on (`opening.ts:180`; `features/opening.ts` lines 4 and 15). | (no new string) | | `packages/contracts/src/opening.ts:180` | label | |
| W1-connect-why | After the system-view question "How do you think the things that cause floods are connected to one another?" (`packages/contracts/src/claims/claim-reading.ts:72`), where a page asks it (none does yet). | "Why?" | "Why do you think so?" | design 5a; e2 | question | |

## W2. The evidence request's two new choices (answer e1; decision D1)

The request itself reuses the approved "Which run is your evidence?" (`statement-words.ts:26`, `pickRun`) and is not
for review here. The two choices sit beside the student's run chips after Agree or Disagree. For a claim no run can
show, no picker is offered (decision D6) and the card links to W6 instead.

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W2-none-of-these | A choice in the picker, after Agree or Disagree, when the student has at least one run. Records `noEvidence: "none-of-these"` (plan 018 TD2). | "None of these" | "None of my runs" | e1's proposal text, `OWNER-ANSWERS-2026-12-05.md` (row e1) | label | |
| W2-not-seen | A choice in the picker, after Agree or Disagree, on a claim a run can show (D6). Records `noEvidence: "not-seen-yet"`. Offered whether or not the student has runs. | "I haven't seen it yet" | "I haven't seen this happen" | e1's proposal text | label | |
| W2-no-run-finished | Agree or Disagree with no completed run on the page. Today the approved `noRunYet` reads "No run has finished yet, so there is no run to point to. You can wonder instead." (`statement-words.ts:24`). With D1, Agree and Disagree can be saved without a run, so "You can wonder instead" would no longer be the only path. | Keep the approved sentence unchanged and show W2-not-seen under it. | Show only the approved sentence's first part, "No run has finished yet.", then W2-not-seen. (This edits approved wording; it needs the owner's word.) | `statement-words.ts:24`; D1 | label | |

**W15. A run stopped before its end, in the picker (only if decision D2 is approved).** The picker's existing format
is "Run {n}: rain {…}, storm {…}, starting water level {…}, time period {…}, levees at start {…}"
(`apps/activity/src/features/flood-statement.ts:66-75`; "Run {n}" from `features/thinking.ts:212`). The label states
only when the run stopped; it never says the run "shows enough" or is good evidence (that would give the answer).

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W15-stopped | Picker entry for a run the student stopped with Stop (paused, not restarted) after a seen-enough moment for the card's claim. | "Run {n}, stopped at day {d} of {length}: {setup}" | "Run {n} (not finished): {setup}" | Stop pauses the run (`sim:src/models/simulation.ts:356-358`); run length `sim:src/config.ts:176` (14 days by default); our "day {d} of {length}" format, `apps/activity/src/sims/flooding-model/run-data.ts:171` | label | |
| W15-ended-early | Picker entry for a run ended by Restart or Reload before its last day, after a seen-enough moment. | "Run {n}, ended at day {d} of {length}: {setup}" | "Run {n} (not finished): {setup}" | Restart and Reload end the run (`sim:src/components/bottom-bar.tsx:69,76`, `fireSimulationEnded("SimulationReloaded")`, `("SimulationRestarted")`); `run-data.ts:171` | label | |

## W3. The brought-back claim (answer e2; design section 5, "Bringing a claim back")

Shown on the statement card when a later seen-enough moment for a claim the student already answered occurs, at a
stop or pause (never while a run is running). The approved answer buttons follow, then W2 and W1.

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W3-earlier | Above the statement, on a card brought back. `{answer}` is the student's earlier answer in the approved button words. | "Earlier you chose: {answer}" | "You said this earlier: {answer}" (the design's first draft, half) | answer words `statement-words.ts:19-21`, `:86`; the student's own record | fact | |
| W3-earlier-run | Under W3-earlier, only if the earlier answer cited a run. | "Your evidence then: Run {n}" | (omit the line) | the student's own record; `features/thinking.ts:212` | fact | |
| W3-new-run | Under the statement: the run that has just met the claim's seen-enough moment. | "A newer run: Run {n}: {setup}" | "Run {n} is newer." | `flood-statement.ts:66-75` format | label | |
| W3-question | Above the answer buttons. | "What do you think now?" | "Does this run agree?" (design 5's first draft) | design section 5; e2 | question | |

## W4. Glosses and keys for the twenty display-reading gaps (answer c1; design 6a; E1b Part 4)

The twenty are the concept map's class-R concepts (`concept-map.json`, `counts.conceptsByClass.R` = 20; misconception
nodes excluded), in the map's order. Each appears at first use, once, beside the control or display in our column,
never over a control (plan 018 P3). Where the simulation already has a key, or a picture or a wordless point does the
job better than words, the row says so. Four more glosses from E1b P3's list that are not class R follow the twenty.

| Id | Gap (concept id) | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|---|
| W4-read-graph | K-LP-F-P3 (reading the graph) | Beside the Graph tab's title "Graph: Total Flood Area vs. Time", the first time a run draws a line on it (the tab is open on load on every page, `pages.json` `activeTab: graph`). | "This graph shows the flood area, in acres, on each day of the run." | A key under the graph: "Up: Flood Area (acres). Across: Time (days)." | `sim:src/components/flood-area-graph.tsx:12,15` ("Flood Area (acres)"); `sim:src/components/graph.tsx:110` ("Time (days)"); acres `sim:src/models/simulation.ts:15,493` | fact | |
| W4-graph-peak | ST-F-003 (an approved statement "about representation") | — | **No words.** A gloss would state ST-F-003 itself ("The highest point on the flood line is the most acres that flooded."), which the card asks the student to take a stance on. Fixed instead by the wordless point at the peak (design 6a, "Time and place"). | | `packages/contracts/src/statements/flood.ts` (ST-F-003) | claim (left to the card) | |
| W4-starting-water-level | CN-F-starting-water-level-control | Under the "Starting Water Level" slider, the first time it is changed; on water-level pages (a2p6-like) on entry ("to start", design 6a). | "Starting Water Level: how full of water the ground and the river are when the run starts." | A picture key: the gauge cross-section at Low, Med and High, captioned with the slider's own marks "Low", "Med", "High". | The control sets every cell's starting saturation, ground and river alike (`sim:src/models/simulation.ts:265-277`); the river's depth reads it (`:159`); marks `sim:src/components/bottom-bar.tsx:27-31,134`; values `sim:src/types.ts:8-13` | fact | |
| W4-storm-duration | CN-F-storm-amount-duration (duration) | Under the "Storm Duration" menu, the first time it is changed ("to start" on free-storm pages). | "Storm Duration: how many days the rain falls. Short 1 day, Medium 2 days, Long 3 days, Very Long 4 days." | The menu items' own words with days added: "Short (1 day)", "Medium (2 days)", "Long (3 days)", "Very Long (4 days)". | Labels `sim:src/components/bottom-bar.tsx:33-38,126-129`; rain lasts the chosen number of days from day 1 (`sim:src/models/simulation.ts:178-196,261-263`). "Very Long" only where `veryLongStorm` is on: a5p2, a5p4, a5p5 (`pages.json`; `bottom-bar.tsx:129`); the gloss lists only the items shown. | fact | |
| W4-amount-of-rain | CN-F-storm-amount-duration (amount) | Under the "Amount of Rain" slider, the first time it is changed. | "Amount of Rain: how heavy the rain is while it falls." | "Amount of Rain: Light, Med, Heavy, Ext." (the marks only) | Marks `sim:src/components/bottom-bar.tsx:18-23,103`; each level raises the water at its own rate (`sim:src/models/simulation.ts:198-210`); a2p1's words "intensity (how much rain will drop)", PAGES:569 | fact | |
| W4-extreme | CN-F-extreme-rain-setting | Beside the "Ext" mark, the first time Extreme can be chosen (a5p2, a5p4, a5p5). | "Ext: Extreme rain." | "Ext: Extreme rain, much more rain than normal." | `sim:src/components/bottom-bar.tsx:22`; B from a5p2, PAGES:1903 ("Extreme rainfall can happen when the amount of rain and the storm duration are much greater than normal") | label (A), fact (B) | |
| W4-relief | CN-F-read-relief-shading | Topographic layer. | **No new words.** The simulation's own key already says "Flat terrain", "Hilly terrain" and "Note: darker shaded areas are steeper" whenever the layer is on; one wordless point at the Maps tab on the first visit with the map. | | `sim:src/components/maps-tab.tsx:50-56` | label | |
| W4-map-title | CN-F-time-period-maps | A title over the map on each page entry ("to start" on land-use pages), and after any map switch (W14). | Three titles: "Silverton, in the 1800s" / "Silver City, today" / "Silver Metropolis, 100 years from now". Subtitle under each: "The three maps show the same place at three times." | Titles only, no subtitle. | Silverton 1800s, PAGES:1149 (a3p3); Silver City is "the same area but in the present time period", PAGES:1151; Silver Metropolis "one hundred years into the future", PAGES:1991 (a5p3); the three presets are one map builder, `sim:src/presets.ts` (`getSilverCityPreset(time)`) | fact | |
| W4-levee-tool | CN-F-levee-tool | Under the Levee button, the first time it is pressed (levee pages: a4p5, a4p7, a5p5). The number beside the button has no label today. | "Click a river bank to add a levee. Click it again to take it away. The number shows how many levees you can still add." | The number's label only: "Levees left: {n}" | Click toggles a bank segment (`sim:src/models/simulation.ts:280-297`); the number is `remainingLevees` (`:132-134`; shown `sim:src/components/bottom-bar.tsx:148`) | fact | |
| W4-place-names | CN-F-place-functions | Hover on a place's pin on the street map; first levee page, or first risk card. | Each place's name exactly as on its pin, nothing added. Present map (viewed in plan 013): "Brookside University", "Retirement Village", "Bend Elementary", "Grocery Store", "Hospital", "Airport". | | `docs/plans/2026-12-04-013-feat-flood-map-pointing-plan.md` lines 137-138 (present map's points-of-interest image, viewed). **Past and future maps' names: source not found** (images not viewed, plan 013 line 139). | label | |
| W4-route-8 | CN-F-place-functions (Route 8) | Hover on Route 8's shield, first risk card on a present-map page. | "Route 8: a road." | "Route 8: a highway." | Route 8 is named on a3p4, PAGES:1281; B rests only on an image file name, `sim:src/presets.ts:14` ("…_place_labels_COMBINED_WITH_HIGHWAYS.png") | label | |
| W4-flood-stage | CN-F-flood-stage | Gauge tab, beside the "Flood Stage" key, first gauge tab opened. | **Source not found** for what the line means in this simulation. The module never mentions it (E1b line 805); the code draws it at a fixed height per gauge (13.6, 15 and 28 feet) and nothing in the code links it to water on the land. Fallback (label only, no meaning): "Flood Stage: the coloured line, at {13.6 or 15 or 28} feet." | (no gloss until M0 measures whether the line matches land flooding at that gauge) | `sim:src/components/gauge-reading-graph.tsx:12-25,47` | fact (unsourced) | |
| W4-flood-size | CN-F-flood-size-measures | With W4-read-graph. | "Flood size here is shown as the area under water, in acres." | (none: W4-read-graph already says it) | a2p1, PAGES:571 ("The size of flooding is measured by the total flooded area, shown on the graph"). Duration is not given as a measure (it is A1's proposal C9, not the module's wording). | fact | |
| W4-graph-hover | CN-F-read-flood-graph | Under the graph, the first time a run ends or the student hovers. The peak and the rain's end get wordless points (design 6a), no words. | "Point at the line to see the day and the acres. Use the Time (days) slider to go back." | The first sentence only. | Tooltip "Days: …, Acres: …", `sim:src/components/graph.tsx:76-81`; slider "Time (days)", `sim:src/components/bottom-bar.tsx:165`; a2p1's hint, PAGES:601 | fact | |
| W4-acre | CN-F-acre-unit | Hover on the graph's "Flood Area (acres)" axis title. | "An acre is a square of land about 208 feet on each side." | "An acre is about the size of a football field." | A: the simulation's conversion, 1 m² = 0.000247105 acres (`sim:src/models/simulation.ts:15`), so 1 acre ≈ 4,047 m² ≈ 43,560 ft², a square about 208 feet on a side (arithmetic). B: **source not found** in the repository (the concept map's label; general knowledge). | fact | |
| W4-clock | CN-F-model-time | Beside the clock over the map, during the first run. When the rain stops: a wordless point at the clock (its background turns sunny), no words. | "The clock shows days and hours since the run began. The rain starts at day 1." | "The clock shows days and hours since the run began." | `sim:src/components/time-display.tsx:10-18`; rain from day 1 (`sim:src/config.ts:163`; `sim:src/models/simulation.ts:178-196`) | fact | |
| W4-map-water | CN-F-read-map-water | — | **No gloss needed** (E1b Part 4: "none needed beyond the opening's pictures"). If the owner wants one: "Blue on the map is water." | | water drawn blue, `docs/sims/flooding-model/INVENTORY.md` section 5, "Displays" (`water.tsx:19-31`) | fact | |
| W4-gauge-place | CN-F-gauge-locations | Tooltip on each "Gauge" tab (the tabs all read "Gauge", `sim:src/components/side-container.tsx:68`), first gauge tab opened. | "Gauge {1, 2 or 3}: the river at marker {1, 2 or 3} on the map." | On past-map pages only (a2p6): "Gauge 1: undeveloped land", "Gauge 2: near Hidden Valley Farm", "Gauge 3: near the edge of town". | A: gauge markers 1 to 3 on the map select the tab (`INVENTORY.md` section 5); B: a2p6, PAGES:895-899. **Present and future maps: source not found** for gauges 2 and 3 (gauge 1 on the present map is "between Waterwork Park and Retirement Village", a4p7, PAGES:1799). | fact | |
| W4-cross-section | CN-F-read-gauge-cross-section | A key beside the gauge's cross-section picture, first gauge tab opened. The picture has no words today. | Three-item key: "Blue below the ground: water in the ground." / "Dark blue line: the top of the water table." / "Blue above the ground: flood water." | The first two items only. | Items 1 and 2: a2p6, PAGES:903 ("the blue colored area shows the water underground and the dark blue line is the top of the water table"). Item 3: weaker, from the picture's own layer names (`flood_left_water_level_FLOOD4` and similar in `sim:src/assets/Gauge 1 CS Water.svg`; states LOW to FLOOD4, `sim:src/components/cross-section-svg-view.tsx:78`); not worded by the module. | fact | |
| W4-permeability-key | CN-F-read-permeability-layer | Permeability layer. | **No new key words.** The simulation's key says "High (rural)", "Medium (suburban)", "Low (urban)"; make it visible whenever the layer is (E1b: a5p4 may show none). The word itself is W12. | | `sim:src/components/maps-tab.tsx:42-45` | label | |
| W4-lab-water-table | CN-F-read-lab-water-table | The Lab water model (plan 016), not built. | **Not drafted:** wordless tour when the Lab model exists. | | plan 016 | label | |
| W4-lab-permeability | CN-F-read-lab-permeability | The Lab water model, not built. | **Not drafted:** wordless point at the droplet button when it exists. | | plan 016 | label | |
| W4-river-stage | CN-F-river-stage (class O-critical; on E1b P3's gloss list) | Beside the gauge graph's title "River Stage vs. Time", first gauge tab. | "River Stage: how high the river is at this gauge, in feet." | "River Stage: the river's water level at this gauge." | `sim:src/components/gauge-reading-graph.tsx:37,41`; metres to feet `sim:src/models/gauge-reading-dataset.ts:8,29`; depth `sim:src/models/simulation.ts:150-160` | fact | |
| W4-river-stage-hover | (display error; E1b line 277) | Under the gauge graph, first hover. The hover there reads "Acres" for a value in feet, because both graphs share one tooltip. | "On this graph, the number after Acres is the river's height in feet." | (no gloss; leave the hover as it is) | `sim:src/components/graph.tsx:80` | fact | |
| W4-topographic | CN-F-topography (class O-critical; E1b P3) | Under the Maps tab's "Topographic" button, the first time the layer is opened. | "Topographic: a map of the shape and height of the land." | "Topography: the elevation of the land." (a1p4's words) | `sim:src/components/maps-tab.tsx:169`; a1p4, PAGES:213 | fact | |
| W4-levee-word | CN-F-levee (class O-critical; E1b P3) | Under the Levee button, first time it is available ("to start" on levee pages). | "Levee: a high barrier built along a river, made of dirt, concrete or wood." | "Levee: a raised bank along a river." (design 6a's candidate) | a4p4, PAGES:1595 ("Levees are high barriers built along rivers that are made of dirt, concrete, or wood.") | fact | |
| W4-downstream | CN-F-river-flow-direction (class O-critical) | When the first levee is placed, beside a wordless point along the river. | "Downstream: the way the river's water flows." | | **Source not found** for which way the river flows on this map: the model has no inflow or flow arrow, and its river rises everywhere at once (`sim:src/models/engine/flooding-engine.ts:87-104`). The word's meaning is a definition; the point's direction is unsourced. | fact (unsourced) | |

## W5. Resource cards (answers c3, c7, d1; d3 and d5 for content)

**Where the 27 outside-critical ideas go.** The concept map's class O-critical concepts (`counts.conceptsByClass`
O-critical = 27; misconception nodes excluded), each to the channel the owner's answers give it. Only those marked
"card" have a card below; the rest are carried elsewhere on this sheet or by an approved statement.

| Concept | Channel (answer) | On this sheet |
|---|---|---|
| CN-F-river-flood-phenomenon | the opening's scenario caption (c5) | W7 |
| CN-F-flood-diamond | card, names as labels only (c3, d3) | W5-flood-diamond, W11 |
| CN-F-phenomenon-vs-hazard | risk words (d1) | W9 (not drafted as a gloss: it states how the words combine) |
| CN-F-about-this-model | the note (c4) | W6 |
| CN-F-water-table | card and gloss (c3, c1) | W5-water-table, W4-cross-section, W11 |
| CN-F-water-in-ground | card (c3); the Lab model for the mechanism (plan 016) | W5-water-table (B) |
| CN-F-permeability | gloss on the key (d4) | W12, W11 |
| CN-F-impermeable-surfaces | split: the key's word only (d4) | W12 (nothing about pavement) |
| CN-F-upstream-water | a claim (E1b: "claim to reason toward") | not drafted: see W8 |
| CN-F-water-flows-downhill | assumed prior knowledge; the relief key (E1b) | W4-relief (no words) |
| CN-F-river-flow-direction | wordless point, then the word | W4-downstream |
| CN-F-warming-heavier-rain | card (c3: "the warming graph") | W5-warming |
| CN-F-topography | gloss (c1) | W4-topographic, W11 |
| CN-F-levee | card and gloss (c3: "the levee photos") | W5-levees, W4-levee-word |
| CN-F-hazard-impact-risk | words with a picture each (d1) | W9 |
| CN-F-flood-impacts | card (c3: "impact photos") | W5-impacts |
| CN-F-vulnerability | a sibling's value (design 11) | W13-vulnerability |
| CN-F-recurrence-interval | a real-data card, claims held by siblings (c7, d5) | W5-recurrence, W13 |
| CN-F-river-stage | gloss | W4-river-stage |
| K-LP-F-C1 (what a flood is and its hazards) | the opening; risk words | W7, W9 |
| K-LP-F-C3 (hazards cause damages and losses) | card | W5-impacts, W9-impact |
| K-LP-F-C5 (prediction involves uncertainty) | approved ST-F-025 and ST-F-018 | none new |
| ST-F-022 | an approved statement (a claim) | none new |
| ST-F-037, ST-F-038, ST-F-039, ST-F-041 | claims siblings raise (c7) | W13 |

**The cards.** Each card: a title and at most two short sentences. Brought up by the family (a sibling looks or
points at the card's place in our column), never by Hazbot, never as a reply to a stance it contradicts (plan 018 P4).

| Id | Where and when | Draft (A) | Alternative (B) | Source; picture and licence status | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W5-water-table | Offered when the student first opens a gauge tab or changes Starting Water Level on a water-level page (E1b Part 4 trigger), or on a Wonder on ST-F-011 or ST-F-034. | Title: "The water table". Text: "The water table is the top of the water in the ground. You can see it in a river, but not underground." | Second sentence instead: "Below it, the ground is full of water." | a1p4, PAGES:217 ("Water Table- The upper surface of water in the ground"); a2p5, PAGES:837-839. Picture: CI-a2p5-22294, the module's water-table diagram (`watertablediagram.png`, credit The Concord Consortium): **module's own, non-commercial attribution** | fact | |
| W5-levees | Offered the first time the Levee button is available, or on a stance on a levee claim. | Title: "Levees". Text: "Levees are high barriers built along rivers. Real levees can break and need repair." | First sentence only. | a4p4, PAGES:1595 and 1597 ("The bottom photo shows a broken levee being repaired"). Pictures: CI-a4p4-22352 (concrete levee; credit Roy Arrigo, Greater Greater Washington): **third-party: not established**; CI-a4p4-22353 (levee repair; credit Army Corps of Engineers, a federal photo, probably public domain but unchecked): **third-party: not established**. Without an established licence the card is text only. | fact | |
| W5-flood-diamond | Offered once two factors each have evidence (design 6a: condition, interaction, the whole). The four names are W11's rows. | Title: "The Flood Diamond". Text: "Scientists use these four names when they study floods." Then W11's four labels. | No intro sentence: the title and W11's four labels only. | a1p4, PAGES:191 ("Scientists consider four main factors when they investigate flooding in a region"). Picture: CI-a1p4-22235 (`flood-diamond.png`, credit Ethan McElroy): **third-party: not established** (a named individual's credit; E1b: "licence unknown"). The card works without it. | label | |
| W5-warming | Offered when Extreme is first used, or on a stance on ST-F-026. | Title: "Warmer years, heavier rain". Text: "Many areas of the United States have had more extreme rain in recent years, as temperatures have risen." | Do not build this card (leave the climate link to the family as a claim). | a5p2, PAGES:1903 ("Many areas of the United States have recently experienced more extreme rainfall events due to rising temperatures."). Pictures: CI-a5p1-22374 (Climate Central graph): **third-party: not established**; CI-a5p1-22373 (NASA temperature graph): **third-party: not established** | claim (for the owner: fact or claim) | |
| W5-impacts | Offered on the first risk card (ST-F-012, ST-F-013 on a2p6; ST-F-016 on a3p4, a5p4), or a stance on ST-F-017, ST-F-022 or ST-F-033. | Title: "What floods can do". Text: "Floods can damage homes, ruin farms and close roads. People may have to leave their homes." | "Floods can damage homes and ruin farms. People may have to leave their homes." (no roads) | a1p2's keyed options, PAGES:121-129 ("Their homes were damaged by flood waters", "Farms, including animals and crops, were ruined", "People had to evacuate their homes", "Roads and bridges were closed or destroyed"); the opening's approved caption "They can damage homes and change landscapes." (`opening.ts:131`). Pictures: CI-a2p2-22274 and CI-a2p2-22275 (National Weather Service, Elkader 2016): **third-party: not established**; CI-a4p2-22345 (weather.gov): **third-party: not established** | fact | |
| W5-recurrence | The real-data card (c7, d5): offered when a sibling raises ST-F-037 or ST-F-038 (W13), or on a Wonder about how often floods come. | Title: "Elkader, Iowa". Text: "The Turkey River at Elkader reached its 500-year flood level in 1991, 1999, 2004, 2008 and 2016." | Add a second sentence: "That is five times in 25 years." | a2p2, PAGES:645 (years; "five 500-year floods in only 25 years"). Note: the same page says "in the past 30 years" at PAGES:679; B uses the span of the years listed (1991 to 2016). Pictures: CI-a2p2-22270, CI-a2p2-22271 (IFIS maps): **third-party: not established**; NWS photos as above. Text only. | fact | |
| W5-upstream | — | **Not drafted.** CN-F-upstream-water is classed a claim (E1b Part 4); its only module picture is stock video (CI-a4p3-22351, iStock): **third-party: not established**. The reason for ST-F-032 is on its own sheet (W8). | | E1b Part 4 | claim | |

## W6. The "about this model" note (answer c4)

Openable from the page and from a card whose claim no run can show (D6); the family may point to it. Never used to
correct a stance. Each line was checked against the code.

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W6-title | The note's title and the link that opens it (page column; and on a card for a claim no run can show, D6). | "About this model" | "What this model leaves out" | c4; design 6a | label | |
| W6-intro | First line of the note. | "This model shows where water goes. Some things are left out:" | "Some things this model does not show:" | The model's outputs are water amounts and flooded area only (`sim:src/models/engine/flooding-engine.ts:52-55`) | fact | |
| W6-no-damage | A line of the note. | "It does not show damage to homes, roads or people." | "It shows water, not damage." | Outputs only water sums and flooded area (`flooding-engine.ts:52-55,182-188`); a search of the simulation's `src/` for "damage", "loss", "breach" and "fail" outside tests finds nothing. | fact | |
| W6-levees-hold | A line of the note. | "Levees here never break or wear away." | "A levee here stays the same height for the whole run." | A levee's height changes only when the student clicks a bank (`sim:src/models/simulation.ts:280-284`) or the inputs are reset (`:359-367`); the engine never changes it (no reference to `leveeHeight` in `flooding-engine.ts`); height 4 m (`sim:src/config.ts:168`) | fact | |
| W6-no-rain-on-land | A line of the note. | "Rain here never puts water on top of the land. The water on the land comes out of the river." | "Rain here never puts water on top of the land." | Rain raises every cell's saturation; only river cells gain water above the surface (`flooding-engine.ts:87-111`, comment at `:101` "Only rivers can actually overflow above the surface level"); land cells get water only by flow from their neighbours (`:160-180`) | fact | |
| W6-no-upstream | A line of the note. | "No water flows in from farther up the river." | "The river here gets no water from upstream." | The map's edges pass no water (`flooding-engine.ts:30-31`, and an edge neighbour gives zero flow at `:135-146`); the river rises everywhere at once from the rain setting (`:87-104`; `sim:src/models/simulation.ts:198-217,407-421`) | fact | |
| W6-one-storm | A line of the note (design 6a's list adds recurrence). | "Each run has one storm. The model does not show how often floods come." | (omit the line) | One storm per run: rain from day 1 for the chosen days, then sun (`sim:src/models/simulation.ts:178-196`; `sim:src/config.ts:163`) | fact | |

## W7. The opening's scenario caption (answer c5)

On a1p7 only (`FLOOD_OPENING`, `opening.ts:122-138`), whose map is the past map, Silverton (`pages.json` a1p7,
`preset: past`). Shown with the opening, before its two questions. The clip's approved captions are not changed.

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W7-caption | Under the clip (or above the questions), before the first run. The student has just opened the first flood page. | "This is Silverton, a small town on a river. A big rain storm is on the way." | "Silverton is a town beside a river. A storm is coming." | Silverton is the a1p7 map (`pages.json`); "a river running through a rural area called Silverton", a1p6, PAGES:295; "a rural town in the 1800s", PAGES:1149; the storm: a1p7, PAGES:383 ("There's a big rain storm on the way to Silverton."): A's second sentence is close to Concord's own words (module's own, non-commercial attribution) | fact | |

## W8. ST-F-032 (not on this sheet)

ST-F-032's card wording "A flood can keep going after the rain stops." is already approved and in use
(`packages/contracts/src/statements/flood.ts`; history in `docs/pedagogy/review/flood-st-f-032-rewording-2026-12-05.md`
section 1). Its reason, as a separate claim, has its own sheet: the same file, section 3 (drafts A and B). Nothing is
drafted here.

## W9. Hazard, impact, risk: the words with a picture each, never how they combine (answer d1)

Shown as a small gloss strip (or one card) the first time a risk statement card appears: ST-F-012 and ST-F-013 on
a2p6, ST-F-016 on a3p4 and a5p4 (`flood.ts` pages). How the words combine is ST-F-013, held by a sibling against
ST-F-012 and ST-F-016 (W13), never given.

| Id | Where and when | Draft (A) | Alternative (B) | Source; picture and licence status | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W9-hazard | First risk card on the page, beside it. | "Hazard: something that can harm people, their homes or the things they need." | "Hazard: a danger, like deep water or a strong current." | a4p1, PAGES:1417 ("hazards that can harm people, their property, and important resources"); B from a1p2, PAGES:105 ("dangerous currents and deep water"). Picture: CI-a4p2-22345 (flooded neighbourhood, weather.gov): **third-party: not established** | fact | |
| W9-impact | Same place. | "Impact: the harm a flood does, like a flooded home." | "Impact: the harm done." | a4p1, PAGES:1419 ("the hazards and impacts that floods bring"); `docs/pedagogy/store/knowledge.json` K-LP-F-C3 ("damages and losses (negative impacts)"). Picture: CI-a2p2-22274 (Elkader town, NWS): **third-party: not established** | fact | |
| W9-risk | Same place. | The word with a picture and a caption naming only what the picture shows, no definition: "Risk. Homes beside a river, with a storm coming." | "Risk: the chance that a hazard harms people or what they need." | B is a2p1's definition reworded, PAGES:569 ("Risk is the likelihood of people and their property being impacted by floods"). Picture for A: a still of the simulation's own Silver City street map (the simulation's repository is MIT-licensed, `upstream/flooding-model/LICENSE`; whether that covers its map images: **not established**) | label (A); claim (B) | |
| W9-hazard-near-people | CN-F-phenomenon-vs-hazard | **Not drafted.** a4p1's sentence "Natural hazards can create risks when they happen close to where people live." (PAGES:1417) says how hazard and risk combine, which d1 leaves as a claim. | | a4p1, PAGES:1417 | claim | |

## W10. "Floodplain", only as a name for what the student has seen (answer d2)

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W10-floodplain | Beside the map, once, only after a seen-enough moment in the student's own run at which land beside the river was under water (plan 018 P3: "never before a seen-enough moment with flooded area"). | "The land beside the river that was under water in your run is called a floodplain." | "A name for land like this: floodplain." (with a wordless point at the flooded land) | a1p7, PAGES:433 ("The low-lying areas next to rivers that fill with water after a large rainstorm are called floodplains.") | fact | |

## W11. The four factor names as labels, never that they decide the flood together (answer d3)

On the W5-flood-diamond card. Each name is tied to what is on the page, which is all d3 allows.

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W11-precipitation | On the card. | "Precipitation: rain and snow. Here: Amount of Rain and Storm Duration." | "Precipitation: rain and snow." | a1p4, PAGES:211; `sim:src/components/bottom-bar.tsx:103,116` | label | |
| W11-topography | On the card. | "Topography: the elevation of the land. Here: the Topographic map." | "Topography: the elevation of the land." | a1p4, PAGES:213; `sim:src/components/maps-tab.tsx:169` | label | |
| W11-permeability | On the card. | "Permeability: how easily water passes through a surface. Here: the Permeability map." | "Permeability: how easily water passes through a surface." | a1p4, PAGES:215; `maps-tab.tsx:170` | label | |
| W11-water-table | On the card. | "Water Table: the top of the water in the ground. Here: Starting Water Level and the gauges." | "Water Table: the top of the water in the ground." | a1p4, PAGES:217; the gauges show the water table, a2p6, PAGES:901-903; Starting Water Level sets the starting saturation the cross-section draws (`sim:src/models/simulation.ts:265-277`) | label | |

## W12. "Permeability" as the word for the map key, nothing about pavement (answer d4)

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W12-permeability | Above the Permeability layer's key, the first time the layer is opened, or on entry where the page opens on it (a3p4; a5p4). | "Permeability: how easily water can pass through a surface." | "Permeability: how easily water can pass through a surface. The key shows high, medium and low." | a1p4, PAGES:215; a3p2, PAGES:1121; the key's words `sim:src/components/maps-tab.tsx:42-45` | fact | |

## W13. Sibling signs for risk, vulnerability and recurrence (answers c7, d1, d5)

Signs are claims someone holds; a sibling holds each (design section 11). An approved statement with no first person
is shown on a sign in its card wording (`packages/contracts/src/statements/sign-wordings.ts` lines 8-9), so the risk
and recurrence signs need **no new wording**: their rows list the approved words for the owner to confirm their use on
a sign. Only the vulnerability sign is new. How they are grouped into triads is a store change for a later unit
(`docs/pedagogy/store/authored/triads-flood.json`), not this sheet. Sign fit is unmeasured, as for every flood sign
(`triads-flood.md` line 28).

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W13-risk-013 | A sibling's sign, when the student's path reaches risk (first risk card; or a choice between places). | Approved card wording, unchanged: "Risk is higher where a flood is likely and there is more to lose." | | ST-F-013, `flood.ts` | claim (sibling) | |
| W13-risk-012 | A second sibling, the rival. | Approved card wording, unchanged: "The place that floods the most is the place at the highest risk." | | ST-F-012, `flood.ts` | claim (sibling) | |
| W13-risk-016 | A third sibling, the other rival; present-map and future-map pages only (it names Silver City). | Approved card wording, unchanged: "Silver City is at more risk only because more people live there." | | ST-F-016, `flood.ts` (pages a3p4, a5p4) | claim (sibling) | |
| W13-vulnerability | A sibling's sign holding a value (an opinion; the card's "Can't test -- this statement is an opinion." answer applies), on a levee page with a choice of places. | "The people who would find it hardest to leave a flood should be protected first." | "If the city can only protect one place, it should be the Retirement Village." | CN-F-vulnerability (E1b; design 11); B's frame is the approved PROP-F-O2's ("If the city can only protect one place, it should be the school.", `triads-flood.md` line 469); "Retirement Village" is a pin's label (plan 013 line 138; a4p5, PAGES:1651) | claim (value) | |
| W13-recurrence-037 | A sibling's sign, with the W5-recurrence card as the evidence (c7). Never posed as testable by a run. | Approved card wording, unchanged: "A 500-year flood has a small chance of happening every year, so two can come close together." | | ST-F-037, `flood.ts` | claim (sibling) | |
| W13-recurrence-038 | A second sibling, the other reading (d5: "siblings hold the two readings"). | Approved card wording, unchanged: "A 500-year flood comes once every 500 years, so another one cannot come soon." | | ST-F-038, `flood.ts` | claim (sibling) | |
| W13-recurrence-039 | Optional third sign (c7 names ST-F-039 among the claims the family raises). | Approved card wording, unchanged: "If there has not been a big flood for a long time, one is due soon." | | ST-F-039, `flood.ts` | claim (sibling) | |
| W13-recurrence-041 | Optional, later on the strand (c7). | Approved card wording, unchanged: "The bigger a flood is, the less often a flood that big happens." | | ST-F-041, `flood.ts`; wording confirmed by the owner, answer f1 | claim (sibling) | |

## W14. Map-switching labels on the open flood page (answer c6)

The open page lets the student switch among the three maps when no run is running (decision D15). The simulation's
own switch, shown when `timePeriodButtons` is on, reads "Time Period" with "Past", "Present", "Future"
(`sim:src/components/maps-tab.tsx:176-181`).

| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Owner's answer |
|---|---|---|---|---|---|---|
| W14-heading | Above the three map choices. | "Time Period" | "Map" | `sim:src/components/maps-tab.tsx:176` | label | |
| W14-past | The first choice. | "Past: Silverton (1800s)" | "Past" | `maps-tab.tsx:179`; PAGES:1149 | label | |
| W14-present | The second choice. | "Present: Silver City (today)" | "Present" | `maps-tab.tsx:180`; PAGES:1151 | label | |
| W14-future | The third choice. | "Future: Silver Metropolis (100 years from now)" | "Future" | `maps-tab.tsx:181`; PAGES:1991 | label | |
| W14-locked | Shown under the choices while a run has started (they are off then). | "The map can be changed before a run starts." | "Restart to change the map." | Switching is disabled once a run has started (`maps-tab.tsx:148`) | fact | |
| W14-clears-levees | Shown under the choices when levees are placed. | "Changing the map takes away the levees." | (omit) | A switch reloads the map and resets the levee count (`sim:src/models/simulation.ts:299-307,317`) | fact | |
| W14-past-no-levees | Shown on the past map where levees are otherwise offered. | "Levees cannot be placed on the past map." | (omit; the Levee button simply disappears) | Past map: `maxLevees: 0` (`sim:src/presets.ts:21`); the Levee control is hidden at 0 (`sim:src/components/bottom-bar.tsx:148`) | fact | |

---

## Checklist: each rule, row by row

**Counts.** 88 rows on the sheet:
- **New strings for review: 68.** W1 7 (why-prompt, reply-label, reply-placeholder, skip-button, opening-know-why,
  opening-wonder-why, connect-why), W2 2, W15 2, W3 4, W4 22, W5 6, W6 7, W7 1, W9 3, W10 1, W11 4, W12 1, W13 1
  (vulnerability), W14 7.
- **Approved wording reused, listed for the owner to confirm the new place: 10.** W1 3 (skip-line, save, saved),
  W13 7 (approved statements on signs).
- **Decisions or gaps with no new string: 10.** W1-why-after-wonder, W1-opening-skip, W2-no-run-finished,
  W4-graph-peak, W4-relief, W4-permeability-key, W4-lab-water-table, W4-lab-permeability, W5-upstream,
  W9-hazard-near-people.
- W4 covers all twenty class-R gaps in 22 rows (two gaps take two rows: amount and duration; place names and
  Route 8), plus 5 rows for E1b P3 glosses outside the twenty. W8: none (own sheet).

**Rule 1: no claim asserted, no answer given, no judgement.** Every row is flagged fact, label or question except
the W13 sibling signs (claims by design) and these, flagged **claim** for the owner's decision:
- W5-warming (A): a causal statement about rain and temperature, not about floods, taken from a5p2's own text; it is
  ST-F-026's premise. B is "do not build".
- W9-risk (B): a definition of risk is how likelihood and harm combine, which d1 keeps as a claim (ST-F-013). A gives
  the word and a picture only.
- W4-graph-peak: left to the card, because a gloss would state ST-F-003.
- W9-hazard-near-people, W5-upstream: not drafted, because they are claims.
No string tells the student a set-up is right or wrong. W15 never says a run "shows enough". W3-question does not
say the run agrees or disagrees with the student.

**Near-collisions with approved statements and misconceptions** (`flood.ts`; `docs/pedagogy/store/authored/misconceptions-flood.json`):

| Row | Collides with | How near | Kept as |
|---|---|---|---|
| W10-floodplain (A and B) | ST-F-001 "The areas next to the river and lower than it are the ones that flood." | The module's definition is ST-F-001 in general form; the draft names only the land the student saw flooded in their run, and is shown only after that moment (d2). | fact, owner to confirm |
| W4-levee-word (B) "a raised bank" | ST-F-036 "A levee makes the river bank higher, so the river has to rise more…" | B gives the claim's first half. A (a4p4's "high barrier") does not. | A recommended |
| W5-water-table (B) "Below it, the ground is full of water." | ST-F-034 "When the ground is already full of water, new rain cannot soak in…" | Same words "full of water"; no effect stated. Also answers MC-F-groundwater-lake by assertion (a definition fact, CN-F-water-in-ground). | A recommended |
| W6-no-rain-on-land (A) "The water on the land comes out of the river." | MC-F-rain-only-in-river ("Rain only changes how high a river is if it falls straight into the river"); ST-F-034, ST-F-035 | A true statement about the model that a student could read as the world's rule, and that sits beside the runoff mechanism the model lacks. B drops the second sentence. | owner's choice |
| W5-impacts (A) "close roads"; W9-impact | ST-F-033 "A flood can affect people whose buildings stay dry, by cutting off the roads they need."; rival ST-F-017; MC-F-only-flooded-places-affected | Closed roads is a fact from a1p2; beside a risk card it supports ST-F-033 over ST-F-017. B drops roads. W9-impact's example was cut to "a flooded home" for the same reason. | owner's choice |
| W4-route-8 | ST-F-033 (roads) | Names the road only. | label |
| W9-risk (B) | ST-F-013 "Risk is higher where a flood is likely and there is more to lose."; rivals ST-F-012, ST-F-016; MC-R-risk-is-flood-size-only, MC-R-risk-is-people-only | B is ST-F-013's content as a definition. | A recommended |
| W5-warming | ST-F-026 "A heavier storm from a warmer climate can make floods bigger and longer."; MC-R-single-event-evidence | Gives the climate half as fact. | owner's choice (fact or claim) |
| W4-extreme (B) "much more rain than normal" | ST-F-026; and a model fact: on a5p4 and a5p5 Ext raises the river less than Heavy (`pages.json` `rainStrength` [0.0025, 0.005, 0.0125, 0.01]) | B would be untrue of the model on those two pages. | A recommended |
| W12-permeability; W11-permeability; W4-permeability-key | ST-F-014 "Building on farmland and paving it can make floods bigger."; ST-F-035 "Rain soaks into farmland, but on pavement it cannot soak in, so it runs off."; MC-F-flood-size-fixed-by-storm | The key's own "Low (urban)" beside "how easily water passes through" lets a student infer ST-F-035's first half; this is the split d4 approved. Nothing about pavement or flooding is said. | fact |
| W5-flood-diamond, W11 (all four) | ST-F-028 "Rain, the shape of the land, the ground and the water table all decide the flood together."; ST-F-004 | Four names listed together; nothing says they act together (d3). A's intro "use these four names when they study floods" avoids a1p4's "factors". | label |
| W4-starting-water-level; W11-water-table | ST-F-010, ST-F-011; MC-F-start-water-irrelevant | Says what the control sets, nothing about what follows. | fact |
| W4-cross-section (item 3) "Blue above the ground: flood water." | ST-F-011, ST-F-034 | Names water above the ground; no cause. | fact |
| W6-no-upstream | ST-F-032's original reason ("water is still flowing down the river from upstream"; not shown, `flood-st-f-032-rewording-2026-12-05.md`) | States the model lacks it. | fact |
| W6-one-storm; W5-recurrence | ST-F-037, ST-F-038, ST-F-039, ST-F-041; MC-F-100yr-schedule, MC-R-event-due | W5-recurrence gives years only and never defines a 500-year flood (d5: not in the module's "expected once every 500 years" words). W6-one-storm says the model does not show frequency. | fact |
| W13-vulnerability (B) | PROP-F-O2 "If the city can only protect one place, it should be the school." (approved, not in any table); ST-F-022 | Same frame, another place. A is a new value statement. | owner's choice |
| W13-risk-*, W13-recurrence-* | themselves | Approved statements reused verbatim on signs. | claim (sibling) |
| W1-why-after-wonder | the prediction frame's "because" (`statement-words.ts:35`) | Asks for a reason twice. | owner's choice |

**Rule 2: Hazbot wordless.** Every string is shown by the page's interface (W1, W2, W15, W3 on the card; W4, W10, W12
glosses and keys; W5, W9, W11 cards; W6 the note; W7 the opening; W14 the map switch) or held on a sibling's sign
(W13). No string is spoken by the robot. Cards and the note are brought up by the family or opened by the student,
never by Hazbot.

**Rule 3: plain words, short sentences, the simulation's spellings and units.** Control names are the simulation's
own, capitalised as on screen: "Amount of Rain", "Storm Duration", "Starting Water Level", "Levee", "Time (days)",
"Flood Area (acres)", "River Stage", "Flood Stage", "Topographic", "Permeability", "Gauge", "Past", "Present",
"Future", "Ext", "Med". Units: days, acres, feet (the gauge graph's unit); metres appear in no string (W4-acre A was
put in feet for that reason). No exclamation marks; no praise; nothing says "good", "great" or "well done".
**"Not yet":** no string uses it; W2-not-seen (A) "I haven't seen it yet" is e1's own proposed wording and carries
"yet"; B "I haven't seen this happen" avoids it. Owner's choice.

**Rule 4: forbidden words.** None of correct, incorrect, wrong, failed, mistake, properly, fair, confounded appears
in any draft. W6-levees-hold says "break or wear away", not "fail".

**Rule 5: no first person on a sign.** W13-vulnerability A and B and the seven approved statements have none. The
first person appears only in a choice the student picks on the card (W2-not-seen) and in "your run", "your
evidence", "your reason" addressed to the student.

**Rule 6: nothing invented about the place or the simulation.** Every fact cites a line of the simulation's code or a
module page. Where no source was found, the row says so instead of guessing:
- W4-flood-stage: what the Flood Stage line means in this simulation (a label-only fallback is offered).
- W4-acre B: "about the size of a football field" (A is computed from the simulation's own conversion).
- W4-gauge-place: gauges 2 and 3 on the present and future maps (A avoids place descriptions).
- W4-place-names: the pin labels on the past and future maps (images not viewed).
- W4-downstream: which way the river flows on the map.
- W4-route-8 B ("a highway"): rests on an image file name only.
- W4-cross-section item 3: from the picture's layer names, not from module text.

**Not verified.** No string was shown in a browser. Line numbers in the simulation are read at the clone's HEAD
`ceaccef` and hold at the pin `083868b` by the diff stated above. The place-pin labels are plan 013's reading of one
image. Whether a gloss fits beside its anchor without covering a control is plan 018 P3's to measure. Sign fit
(W13) is unmeasured.
