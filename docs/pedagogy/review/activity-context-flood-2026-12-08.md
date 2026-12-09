# Flood activity context, before the affordance tour — PROPOSED, NOT APPROVED

Written 2026-12-08 by plan 020 unit CX0 (Claude Opus 5.5), worktree `/Users/chaddorsey/.hazbot-worktrees/cx0`, branch
`cx0`, cut from `flood-engine` at `f68fa17`. Docs only: no code, no data file, no script reads this sheet.

**State (read this first).**

- **PROPOSED, NOT APPROVED.** Every slide title, every sentence and every mechanic below is a draft for the owner.
  Nothing here is shown to a student. No unit may build a slide until the owner has approved it on this sheet.
- The governing doc is `docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md` (section "Owner's
  request: context before each activity (2026-12-08, verbatim)", and section A, "The central question"). Where this
  sheet and the plan differ, the plan wins.
- The five central questions quoted below are **APPROVED** (`docs/pedagogy/review/central-questions-flood-2026-12-08.md`,
  section "Owner's answers (2026-12-08, verbatim) — APPROVED"). They are reused here unchanged. Every other word on
  this sheet is new and a draft, except where a sentence is marked "reuses approved row W…". Those rows are in
  `docs/pedagogy/store/authored/scaffold-wording-flood.json`, which records how each was approved.
- **To approve:** fill in each activity's `Owner:` line, and the `Owner:` line of each common question. Use `approve`,
  `approve alternative <n>`, `drop slide <n>`, or `change:` followed by the wording you want.
- **Reading level.** The sentences were drafted for grades 6–8: short sentences, the activity's own words, and one new
  word per slide at most. **No readability formula was run on them.**

## The owner's request (verbatim, from plan 020)

> Let's also check the inventory -- what additional context might students need for each activity that we're not
> providing yet? This is context that goes beyond (and would be presented before) the tour of new affordances. It
> would likely be in the same modal as the initial video and captions, but might take the form of pictures and words
> or a brief set of slides the user clicks through that sets the stage / context for the activity.

How this sheet reads it. For each of the five activities, it lists:

1. what the original Concord activity sets up before its Flood Explorer page;
2. what our app gives today;
3. the gap between the two;
4. 2–5 context slides for that gap.

The slides are shown in the opening modal, before the affordance tour, on the activity's first app page. Every slide
must **nudge, not drive** (the owner's words in plan 020, "The owner's request": "help nudge the learner toward the
general goal of each section without driving them directly toward it"). A slide sets the stage. It never states the
answer to the activity's central question.

## Sources

| What | Where |
|---|---|
| The original activities, every page, quoted by line | `docs/pedagogy/flooding-model/PAGES.md` (Concord sequence 678; activity headings at lines 9, 561, 1047, 1393, 1849). PAGES.md shows each picture only as "Image Interactive … (empty)", so a picture is named here by its page and its interactive id, e.g. `CI-a1p3-22234` |
| What each module picture shows (from its caption; the pictures themselves were not viewed) | `docs/analysis/flood-data/E1b-concept-map.md`, Part 1, "The content inventory" table (one row per picture, `<page>-<id>`) |
| The module pictures held outside the repository, for internal testing only | `/Users/chaddorsey/hazbot-data/flood-media/manifest.tsv` (11 files fetched; `CI-a5p1-22373` failed, HTTP 403), copied by `scripts/copy-resource-media.mjs` into the gitignored `apps/activity/public/resource-media/flood/` |
| The app's pages and their order | `apps/activity/src/curricula/geo-flood-678/index.ts`, `FLOOD_PAGE_ORDER` = a1p7, a2p1, a2p6, a3p4, a4p5, a4p7, a5p2, a5p4, a5p5; page settings in `apps/activity/src/sims/flooding-model/pages.json` |
| The opening (clip, captions, two questions) | `packages/contracts/src/opening.ts` lines 122–169 (`FLOOD_OPENING`, page a1p7 only), lines 177–179 (`OPENING_SCENARIO_CAPTIONS`: `flood-opening` → row `W7-caption`), lines 189–196 (`OPENING_WORDS`); `apps/activity/src/features/opening.ts` (`openingFor` returns content only for the curriculum's one opening page; `buildOpening`; `mountOpening`) |
| Page tours ("only what is new against the page before") | `apps/activity/src/sims/flooding-model/scripts.ts` (`floodPageTourParts`, `floodPageTour`); the per-page table in `docs/completion/019-M2.md`, "The new tour sets per page" |
| Glosses (words beside a control at first use) | `apps/activity/src/curricula/geo-flood-678/glosses.ts` (`FLOOD_GLOSSES`); triggers explained in `apps/activity/src/features/glosses.ts` lines 1–80 |
| Resources tray (cards, notes, disputes) | `apps/activity/src/curricula/geo-flood-678/resources.ts` (`FLOOD_RESOURCES`) |
| Switches on by default | `apps/activity/src/defaults.ts` `DEFAULTS_PROFILE["flooding-model"]` (glosses, resources, starters, statements, nextpage and others). **Not** in the profile: `opening=`, `tour=`, `pictures=` (defaults.ts lines 15–17; resources.ts `pictures=1` comment) |
| Earlier inventory (read-only, from commit `6144dfd`) | `/private/tmp/claude-502/s/672915827898/scratchpad/inventory/inventory.json`. Every fact taken from it was re-read in the code at `f68fa17`. |

## What the app gives on every page (true for all five activities, so it is not repeated below)

Read from the code at `f68fa17`.

- **No page text at all.** The app shows none of the original page's text: no instructions, no prescribed settings,
  and no questions. A search of `apps/activity/src` for the original sentences (for example "Set the Amount of Rain",
  or "big rain storm on the way") finds nothing. The only scenario sentence is the opening's `W7-caption`, on a1p7
  only.
- **The opening appears on a1p7 only, and only with `opening=modal` or `opening=beside`.** `openingFor` (features/opening.ts) returns
  null on every other page. So activities 2–5 have no modal at all today. Once dismissed, the opening is not shown again
  for that record (`openingDismissed`).
- **Page tours are wordless and appear only with `tour=1`.** They point at controls; they cannot say what anything means
  (owner's design; `docs/completion/019-M2.md`).
- **Glosses (on by default)** appear once per page visit, at a student's first use of a control. They are not shown
  before the first run.
- **The resources tray (on by default)** offers cards on triggers (a control used, a statement posed). The cards
  that carry pictures appear only with `pictures=1`, for internal testing.
- **The model note** "What this model leaves out" (`about-model`; rows W6-intro, W6-no-damage, W6-levees-hold,
  W6-no-rain-on-land, W6-no-upstream) is offered when the student takes a stance that no run can show.
- **The central question** is approved but not yet built (plan 020 unit Q1). Each proposed deck below ends on it.

---

## Activity 1 — Go with the Flow (PAGES.md line 9). First app page: a1p7

**Approved central question:** Why do some places along a river flood while others stay dry?

### 1. What the original sets up before a1p7

| Page | What it sets up | Lines | Pictures / video |
|---|---|---|---|
| a1p2 | **Stakes:** floods are the most frequent natural disaster on Earth (WHO) and among the most destructive. They happen at coasts or near rivers, and bring dangerous currents and deep water to usually dry neighbourhoods. The module's guiding question. | 105–111 | PBS video of the 2019 Midwest floods (`a1p2-103716`, external player, line 143); the impacts it shows, keyed at lines 117–129 |
| a1p3 | **The phenomenon:** a satellite pair of the Missouri River, 2018 (normal) and 2019 (flood). The dark blue is the extent of the water. The page asks, "Why do you think some areas of the land flooded and not others?" | 151–153, 165, 169 | `CI-a1p3-22234` satellite pair (NASA, per E1b) |
| a1p4 | **Why people live by rivers:** civilization grew along rivers because floods left rich soil; 50% of the world's people live within 5 miles of fresh water. Then the Flood Diamond's four factors. | 189–191, 209–231 | `CI-a1p4-22235` Flood Diamond diagram; `CI-a1p4-22238` photo of Silverton, Colorado (a real town, not the model's) |
| a1p5 | **Vocabulary:** topography is the shape of the land. Rivers start high and always flow downhill; tributaries join. Three zones, steep to flat. | 241–243, 249–275 | `CI-a1p5-22243` stream-course diagram (NPS, per E1b) |
| a1p6 | **The place:** a map of Silverton, a rural area with a river. Darker shading means steeper slope. Areas A–D; the student predicts which floods first. | 295, 299–339 | `CI-a1p6-22248` Silverton relief map with areas A–D |
| a1p7 | **The scenario:** "There's a big rain storm on the way to Silverton"; check your prediction; a how-to video for the Flood Explorer. After the run, a photo names the **floodplain**. | 363–365, 383 | `a1p7-22253` how-to video; `CI-a1p7-22254` floodplain photo |

### 2. What the app gives a student landing on a1p7

- **With `opening=modal|beside` only:** a clip with three captions (`FLOOD_OPENING.clip.captions`, opening.ts lines
  130–132: "Floods affect people all over the world." / "They can damage homes and change landscapes." / "Floods may
  have affected you or people you know."). Under it is the scenario caption `W7-caption` (approved): "This is
  Silverton, a small town on a river. A big rain storm is on the way." Then the two open questions, "know" and
  "wonder" (opening.ts lines 136–137).
- **With `tour=1` only:** `tour-a1p7`, a wordless tour of rain-intensity, rain-duration, starting-water-level,
  graph-tab, maps-tab, the river at gauges 1 and 2, and the time slider.
- **By default:**
  - glosses on first use: W4-amount-of-rain, W4-storm-duration, W4-starting-water-level, W4-flood-size, W4-graph-hover;
  - W10-floodplain, after the student has seen flooded land;
  - W4-topographic, **only on a MapLayerChanged event**. a1p7 loads the topographic layer (`mapType=topo`), which logs
    no event, so the word "topography" is never given unless the student switches layers and back;
  - the graph key W4-read-graph.
- **Not given:** the Missouri River pictures; what the shaded map shows; any prediction step; the reason people live by
  rivers.

### 3. The gap

| Gap | Rank | Why |
|---|---|---|
| How to read the map: it is land seen from above, and shading shows how steep the land is | **essential** | The central question is about *which places* flood. Without reading the land, the map is a picture of colours. a1p6 (line 295) teaches it, and the app gives no word for it at load. |
| The phenomenon: a real river flood covers some land and not other land | **essential** | This is what the central question asks about. a1p3 shows it with real pictures. The opening clip shows floods, but not *where along a river* they reach. |
| A moment to predict before the first run | helpful | a1p6–a1p7 build the page around a prediction (lines 323–339, 363). Today the app's first act can be the run itself. |
| Floods are common and harmful; people live by rivers | helpful | The opening clip and captions cover harm in general. The "why live there" part (a1p4, line 189) is not covered. |
| Rivers flow downhill; zones from steep to flat | nice-to-have, and **held back** | a1p5 (line 243). Saying it before the run comes close to the answer: low, flat land beside the river floods. |
| The Flood Diamond's four names | nice-to-have, **not on a slide** | The `flood-diamond` resource card already offers them once two factor claims have evidence. Naming factors up front was rejected for the central questions (q0 sheet, "Rejected for all five"). |

### 4. Proposed slides (after the opening's clip and two questions; see "Mechanics", order)

| # | Title | Words (draft) | Picture | Closes |
|---|---|---|---|---|
| 1 | Rivers and people | People have always lived near rivers. Rivers bring water, good soil for farms, and a way to travel. But sometimes a river floods. | **needs a new image**, or a still from the opening clip (licensed, credits in opening.ts lines 139–168). Module alternative: `CI-a1p4-22238` (Silverton, Colorado; not held) | why live by rivers (helpful) |
| 2 | The same river, two years | These pictures show the same part of the Missouri River. The first is from a normal year. The second is from a flood. The dark blue is water. | module `CI-a1p3-22234` (satellite pair, PAGES.md 153; NASA per E1b; **not held**, licence not established) | the phenomenon (essential) |
| 3 | Meet Silverton | This is Silverton, a small town on a river, long ago. In the model you see its land from above. Darker shading means steeper land. | **our model screenshot**: the past map, topographic layer (the a1p7 load state). Module alternative: `CI-a1p6-22248` (not held) | reading the map (essential). The first sentence is adapted from approved row W7-caption ("This is Silverton, a small town on a river.") |
| 4 | A big storm is coming | A big rain storm is on the way to Silverton. Look at the map. Where do you think the water will go? | **our model screenshot**, 3D view of the past map (a1p7 loads `view3d=true`) | prediction (helpful). "A big rain storm is on the way" reuses approved row W7-caption |
| 5 | Our question | Why do some places along a river flood while others stay dry? | none | hands off to the central question (approved wording) |

**How it leads into the central question.** Slide 2 shows real flooded land beside land that stayed dry. Slide 3 gives
the lens to read the model's land, and slide 4 asks the student to predict. The question on slide 5 is then the one
the student has just been looking at. No slide says low or flat land floods. That is the student's to find.

**Alternatives.**

1. Drop slide 1. The opening's clip and captions already set the human stakes on a1p7, so the deck is slides 2–5.
2. Slide 4 with a field for the prediction, recorded as a new entry kind. This adds a step and a record change (plan
   020 boundary: no new record kinds without the owner). Best guess: no field. The opening's "wonder" question is
   already a field.

### 5. Notes: what the other materials carry that the model cannot

- **Real floods and their extent** (a1p3, a1p8 satellite pairs): the model shows the fictional Silverton only. The
  satellite pair belongs on a slide (slide 2), because it is the phenomenon itself.
- **Flood trends across the U.S.** (a1p9, lines 517–537, trend map `CI-a1p9-22265`): these look ahead to Activity 2.
  They belong in the tray, not here.
- **The floodplain photo** (`CI-a1p7-22254`, line 433) comes *after* the run in the original. The approved gloss
  W10-floodplain already names the floodplain after the student has seen one. Keep it out of the slides, or the word
  arrives before the thing it names.

**Best guess:** slides 2, 3, 4 and 5, with slide 1 only if the opening clip is not shown (as when `opening` is off and
a context switch is on).

Owner:

---

## Activity 2 — Here Comes the Flood (PAGES.md line 561). First app page: a2p1 (then a2p6)

**Approved central question:** What causes floods to be different sizes?

### 1. What the original sets up

a2p1 is the activity's first page. The original's set-up is the page's own opening text, plus the bridge from the
end of Activity 1.

| Page | What it sets up | Lines | Pictures / video |
|---|---|---|---|
| a1p9 (end of A1) | Flood **size** changes over time across the U.S., although the land does not. "If the topography did not change, why are there changes in the size of floods?" | 517–519, 537 | `CI-a1p9-22265` flood-trend map |
| a2p1 | **Storms differ:** weather radar shows bands of rain. Storms vary in length and intensity, and both affect the risk of flooding. **Risk** is "the likelihood of people and their property being impacted by floods". **Size** is the total flooded area, shown on the graph. "Be sure to keep track of the investigations you run!" | 569–571, 585 | none on the page |
| a2p2 (after a2p1) | Elkader, Iowa: five "500-year floods" in 25 years. A 10-year flood is compared with a 500-year one. The activity's own question: "What causes floods to be different sizes?" | 643–649, 663–675, 679 | `CI-a2p2-22270`, `CI-a2p2-22271` (Elkader 10- and 500-year maps; **held**); `CI-a2p2-22274`, `CI-a2p2-22275` (Elkader photos, NWS; **held**); Flood Diamond (precipitation, water table) image at line 643 |
| a2p3 | Precipitation changes across the U.S., and large floods by region | 707–711 | `CI-a2p3-22281`, `CI-a2p3-22277` (maps) |
| a2p4 | Stream **gauges** measure river level and discharge; they warn communities | 779–781, 807 | Raleigh video `a2p4-22288`; USGS gauge photo `CI-a2p4-22289` |
| a2p5 | The **water table**: the ground already holds water | 835–841 | Lab water model (open page only in our app); `CI-a2p5-22294` water-table diagram (**held**, licence **established**, CC BY-NC 4.0) |
| a2p6 | The three gauges' places: Gauge 1 on undeveloped land, Gauge 2 near Hidden Valley Farm, Gauge 3 near the edge of Silverton. How to read the cross-section. | 893–905 | gauge video `a2p6-22297` |

### 2. What the app gives a student landing on a2p1

- **No modal** (no opening on a2p1). **No page tour**: nothing is new against a1p7 (019-M2 table).
- Same map, same controls as a1p7. Nothing tells the student that this is a new activity or what it is about.
- Glosses on first use. W4-storm-duration says storms last "Short 1 day, Medium 2 days, Long 3 days, Very Long 4
  days". W4-flood-size says "Flood size here is shown as the area under water, in acres."
- **Not built:** W4-acre ("An acre is about the size of a football field.", approved). It needs a hover on the axis
  title, which the simulation does not log (glosses.ts "Not built").
- Tray: the `water-table` card (on a gauge tab or a Starting Water Level change, so on a2p6). The `risk-claims`
  dispute and its word cards appear on a2p6's risk statements; the word cards only with `pictures=1`.
- **On a2p6:** `tour-a2p6` (the three gauge tabs, wordless, `tour=1` only); the cross-section key W4-cross-section
  and W4-river-stage on the first gauge tab. **Not built:** W4-gauge-place, so the three gauges' places (undeveloped
  land, farm, town edge) are never named.

### 3. The gap

| Gap | Rank | Why |
|---|---|---|
| This is a new activity, about flood **size**, and size is measured as land under water | **essential** | Nothing marks the change from Activity 1. The question is about size, and the app names size only after the first run starts. |
| Storms differ in how much rain falls and how long it lasts | **essential** | a2p1 line 569. It is the stage for the two controls the student will vary. The glosses define each control alone, at first use. |
| How big an acre is | helpful | It gives the graph's numbers meaning. The approved W4-acre wording exists but is not built. |
| The same river can flood a little or a lot (Elkader) | helpful | a2p2 poses the central question with these pictures. They show *size*, the thing to explain, without naming a cause. |
| Risk (likelihood of harm) | nice-to-have here | a2p1 defines it, but the central question is about size; risk returns on a2p6 and in Activity 4. The W9 word cards already cover it in the tray. |
| The three gauges' places, and the water table (a2p6) | helpful, **page-level** | They are new on a2p6, not at the activity's start. See "Mechanics", Q-M6, page cards. |
| How often big floods come (500-year floods) | **not on a slide** | The model runs one storm and cannot show recurrence (the q0 sheet, Activity 2, "Answerable"). The approved W5-recurrence card carries it. |

### 4. Proposed slides (on entering a2p1)

| # | Title | Words (draft) | Picture | Closes |
|---|---|---|---|---|
| 1 | Back in Silverton | You are back in Silverton, with the same river and the same land. This time, the storms will change. | **our model screenshot**: the past map (same as Activity 1) | new activity, same place (essential) |
| 2 | No two storms are alike | Some storms drop a little rain. Some drop a lot. Some end in a day, and some last for days. | **needs a new image** (a weather-radar map; NOAA/NWS radar is likely public domain, unchecked). Alternative: **our model screenshot** of the Amount of Rain and Storm Duration controls | storms differ (essential) |
| 3 | Small floods, big floods | The same river can have a small flood one year and a huge flood another year. These maps show a small flood and a big flood in one town. | module `CI-a2p2-22270` + `CI-a2p2-22271` (Elkader maps, PAGES.md 647, 653–659; **held**, licence not established). Alternative: two **model screenshots** of the past map at peak, one small flood and one large, with no settings shown | size varies (helpful) |
| 4 | How big is a flood? | In the model, a flood's size is how much land is under water. It is measured in acres. An acre is about the size of a football field. | **our model screenshot**: the Total Flood Area graph after a run | size = acres (essential), acre (helpful). Sentence 2 adapts approved W4-flood-size; sentence 3 reuses approved W4-acre |
| 5 | Our question | What causes floods to be different sizes? | none | central question (approved) |

**How it leads into the central question.** Slides 2 and 3 set two facts side by side: storms differ, and floods
differ in size. Slide 4 gives the measure. Whether, and how, the storm explains the size is left for the student to
test. No slide says that heavy or long rain makes a bigger flood, or names the water table.

**Alternatives.**

1. Slides 1, 2, 4 and 5 only, with no Elkader maps (no module picture at all).
2. Put "risk" into slide 4 ("A bigger flood can reach more homes and farms"). Rejected as the best guess: it links
   size to harm, which is Activity 4's question.

### 5. Notes

- **Recurrence** (Elkader, a2p2, a2p7): the model cannot show it. It belongs in the tray (`W5-recurrence`, approved,
  text only), not the slides. Slide 3 uses the Elkader maps only for *size*.
- **Real precipitation and flood-trend maps** (a2p3): tray, if anywhere (no card exists).
- **Gauges in real rivers** (a2p4 video and photo): a gauge-place page card on a2p6 is the place for them (Q-M6). The
  module's gauge video is not held.
- **The water table** (a2p5 Lab model, `CI-a2p5-22294` diagram): the tray already carries it (the `water-table`
  card). It is the only module picture with an established licence (CC BY-NC 4.0, the module's own), so it is also the
  safest picture for an a2p6 page card.

**Best guess:** slides 1–5 as drafted. On a2p6, a one-slide page card: title "Three gauges", words "The river has three
gauges. Gauge 1 is on wild land. Gauge 2 is near Hidden Valley Farm. Gauge 3 is near the edge of Silverton.", with an
**our model screenshot** of the map's gauge markers. Source: PAGES.md 893–899. This is W4-gauge-place's option b,
which the owner did not choose for the gloss; so this card is a separate question.

Owner:

---

## Activity 3 — Permeability Problems (PAGES.md line 1047). First app page: a3p4

**Approved central question:** What makes floods change as a town grows into a city?

### 1. What the original sets up before a3p4

| Page | What it sets up | Lines | Pictures / video |
|---|---|---|---|
| a3p1 | **Why towns grew by rivers:** rivers were the transport system, so people found jobs there. Kansas City then and now. "How do you think the additional buildings and roads near the river have changed flooding?" | 1055–1057, 1063–1075 | `CI-a3p1-22310` (Kansas City, 1869 drawing), `CI-a3p1-22311` (Kansas City, 2007 photo); **not held** |
| a3p2 | Farmland and forests became neighbourhoods, schools and roads. Building covers land with pavement and roofs, "difficult, if not impossible, for rainwater … to pass into the ground". **Permeability.** The Lab model: field (green) against parking lot (black). | 1097–1099, 1109–1113, 1121 | Lab water model (`a3p2`; open page only in our app); `CI-a3p2-22410` Flood Diamond (permeability) |
| a3p3 | **The place, later:** Silverton (1800s) became Silver City (today), the same area. The two maps compared; which has more impermeable surfaces? | 1149–1151, 1175, 1183 | `CI-a3p3-22322` (the model's two maps side by side) |
| a3p4 | "Over the last 100 years … Silverton became Silver City!" **A snapshot of Silverton's flood** under heavy rain, a long storm and a high starting water level, to compare against. | 1195–1199, 1211–1217 | `CI-a3p4-22330` (snapshot of the model) |

### 2. What the app gives a student landing on a3p4

- **No modal. No page tour**: nothing new against a2p6 (019-M2 table).
- **The map changes without a word.** a3p4 loads the present map with the permeability layer (`pages.json`:
  `preset=present`, `mapType=permeability`).
  - The map title (approved W4-map-title: "Silver City, today"; "The three maps show the same place at three times.")
    is a gloss on `TimePeriodChanged`, which only the open page logs. On a3p4 it is never shown.
  - The permeability gloss W12-permeability fires on `MapLayerChanged`. A layer showing at load logs no event
    (`apps/activity/src/claims/state.ts` line 76), so it is never shown either.
  - The simulation draws the permeability key ("High (rural)", "Medium (suburban)", "Low (urban)") only inside the
    Maps tab. The page opens on the Graph tab (`apps/activity/src/sims/flooding-model/marks.ts` lines 15–24).
- **No Silverton flood to compare with.** The app has no `CI-a3p4-22330` snapshot. The page cannot switch to the past
  map; only the open page has time-period buttons. A Silverton run exists only if the student saved one earlier, and
  those were mostly with medium or low water.
- The Lab water model (a3p2) is a companion on the open page only (index.ts `companions`; owner answer O4).
- Tray: the `flood-diamond` card (two factor claims with evidence), and the `risk-claims` dispute on ST-F-016.

### 3. The gap

| Gap | Rank | Why |
|---|---|---|
| This is the same place, about 100 years later: Silverton became Silver City | **essential** | The central question is about a town *growing into a city*. Nothing in the app says the map is the town grown up. |
| What the map's colours mean: rural, suburban and urban land | **essential** | It is the only visible sign of the change. Its key is hidden on the Graph tab, and its gloss never fires here. |
| A Silverton flood to compare against (heavy rain, long storm, high water) | **essential, but not a slide** | Without it there is no comparison. A slide disappears when the student needs it, so this belongs beside the run or in the tray. See Notes. |
| Why towns grow by rivers (jobs, transport) | helpful | Stakes: people are not leaving. a3p1, line 1055. |
| What covers the ground in a city (pavement, roofs) and the word "permeability" | helpful, **closest to driving** | a3p2 states the mechanism outright (line 1099). A slide that says "rain cannot soak into pavement" hands over most of the answer. See alternative 2. |

### 4. Proposed slides (on entering a3p4)

| # | Title | Words (draft) | Picture | Closes |
|---|---|---|---|---|
| 1 | Towns grow by rivers | Many river towns grew into big cities. Rivers made it easy to move goods, so people came for jobs. | module `CI-a3p1-22310` + `CI-a3p1-22311` (Kansas City then and now, PAGES.md 1057; **not held**, licence not established), or **needs a new image** (a public-domain then-and-now pair) | why towns grow (helpful) |
| 2 | Silverton became Silver City | This is the same land as before, about 100 years later. Many more people live here now. There are homes, roads, schools and stores, and still some farms and parks. | **our model screenshots**: the past and present street maps side by side (the module's own `CI-a3p3-22322` is the same two maps) | same place, later (essential). Facts from PAGES.md 1151 and 1195 |
| 3 | Reading the new map | The colours show what covers the ground. Green is rural, like farms and fields. Yellow is suburban, and the darkest colour is urban, the city. | **our model screenshot**: the permeability layer with the simulation's own Key | the map's colours (essential). Uses the simulation's own key words "rural", "suburban", "urban" (marks.ts lines 17–24) |
| 4 | Our question | What makes floods change as a town grows into a city? | none | central question (approved) |

**How it leads into the central question.** Slides 1 and 2 say the town grew. Slide 3 shows *how* the ground changed,
without saying what that does to rain or floods. The student then runs the storm on Silver City and compares.

Two notes on slide 3. Its colour words must be checked against the simulation's rendering before building: E1b says
the module caption calls urban "red" and the simulation's key "orange" (E1b row `a5p3-22380`). And slide 3 leaves out
the key's "High" and "Low", because those are permeability levels and would bring in the word without its meaning.

**Alternatives.**

1. Add the word to slide 3: "This is a permeability map. Permeability: how easily water can pass through a surface."
   The definition reuses approved W12-permeability. A fact, not the answer, but it names the factor the activity
   builds toward.
2. Add slide 3b, "Where does the rain go?": "Rain that falls on a field can soak into the ground. What happens to rain
   that falls on a parking lot?" This is the original's own set-up (a3p2), turned into a question. It is the slide
   closest to driving. It is offered only because the Lab model that teaches it is not on a3p4.

### 5. Notes

- **The Silverton baseline** (`CI-a3p4-22330`) is part of the page's material, not context. Two places for it: a tray
  card "Silverton's flood", offered on a3p4 entry, holding **our own model screenshot** of the past map at peak under
  heavy rain, a long storm and high water; or a picture beside the run. Either needs its own unit and the owner's
  go-ahead. It is listed here because without it the a3p4 comparison cannot be made in the app.
- **The rain-on-pavement mechanism** (a3p2 Lab model) is the knowledge the Flood Explorer's map only hints at. It
  belongs to the Lab companion (open page), or a tray card on a Wonder. It does not belong on a slide.
- **Flash floods** (a3p5 NOAA video) and **green space** (a3p6 St. Louis photo): tray at most; they reach past this
  page.

**Best guess:** slides 1–4 as drafted, with alternative 1's definition added to slide 3 (the word is given, the effect
is not). The baseline tray card is raised to the owner as a separate item.

Owner:

---

## Activity 4 — Flood Hazards (PAGES.md line 1393). First app page: a4p5 (then a4p7)

**Approved central question:** What harm can floods do, and how can people reduce it?

### 1. What the original sets up before a4p5

| Page | What it sets up | Lines | Pictures / video |
|---|---|---|---|
| a4p1 | **Stakes:** 41 million people live next to rivers at risk of flooding (Yale, 2018), and more move in each year. Pittsburgh's 1996 flood. A flood is a natural event that causes **hazards**. Why don't people move away? Jobs, families, recreation, schools. | 1401–1403, 1417–1419, 1427–1437 | `CI-a4p1-22338` Pittsburgh photo (**not held**) |
| a4p2 | **Inundation:** water over normally dry ground, from inches to whole houses. Harms to homes, cars, farms and health. Floods also have benefits (soil, nutrients). | 1451–1453, 1463–1513 | `CI-a4p2-22345` house nearly under water (**held**) |
| a4p3 | **Strong currents:** fast water erodes banks, knocks down houses and carries cars. A flood can come after the rain stops. "Turn Around, Don't Drown". | 1529–1531, 1543–1565 | `CI-a4p3-22351` stock video (**held**, iStock); NWS video `a4p3-22349` (**not held**) |
| a4p4 | **Protection:** dams, spillways and **levees**, "high barriers built along rivers"; a concrete levee; a broken levee being repaired. A levee changes topography. | 1595–1597, 1609–1623 | `CI-a4p4-22352` concrete levee, `CI-a4p4-22353` levee repair (both **held**) |
| a4p5 | **The place and the task:** Silver City has hospitals, markets, parks and roads; the mayor plans levees. "Levees are expensive to build! … you cannot build a levee along the entire river." A picture shows how to place levees. | 1635–1637, 1657, 1665–1669 | `CI-a4p5-353306` instructions picture (**not held**) |
| a4p6 (before a4p7) | Valley Park's levee protected its downtown, but Fenton, downstream, flooded badly in 2017, and residents blamed the levee. | 1727–1729, 1753–1763 | `CI-a4p6-22364`, `CI-a4p6-22365` (maps; **not held**) |

### 2. What the app gives a student landing on a4p5

- **No modal.**
- **With `tour=1`:** `tour-a4p5` points, without words, at the Levees button.
- **By default:**
  - on pressing Levees: glosses W4-levee-word ("Levee: a raised bank along a river.") and W4-levee-tool ("Click a river
    bank to add a levee. … The number shows how many levees you can still add.");
  - the tray's `levees` card (W5-levees, "Levees are high barriers built along rivers."), with pictures only with
    `pictures=1`.
- The map loads as the street map with the simulation's own place pins (Hospital, Bend Elementary, Retirement Village,
  and others; approved W4-place-names lists them). **Not built:** the place-name gloss.
- The harm: **nothing by default.** The model shows no damage (W6-no-damage, approved: "It does not show damage to
  homes, roads or people."). The hazard, impact and risk word cards and the impacts gallery are offered only with
  `pictures=1`, on a risk statement.

### 3. The gap

| Gap | Rank | Why |
|---|---|---|
| What harm floods do: deep water and fast water, and what they do to homes, farms and roads | **essential** | The first half of the central question. The model cannot show it, and the app offers it only in testing (`pictures=1`). |
| What a levee is in the real world, and that it costs a lot, so a town cannot wall off the whole river | **essential** | The task's limit (a4p5, line 1637). The gloss arrives only once the button is pressed, and says nothing about cost. |
| What is on the map: Silver City's places that people need (hospital, school, retirement village, farms) | **essential** | The task is *what to protect*. The pins carry names but not why they matter. |
| People stay by rivers (41 million; jobs, families) | helpful | Stakes; a4p1. |
| Benefits of floods; dams and spillways | nice-to-have | Not needed to start. |
| Levees can push water elsewhere (Valley Park and Fenton) | **not on a slide** | It is the answer the activity, and a4p7 especially, leads to ("what could go wrong"). It belongs in the tray, after a levee run. |

### 4. Proposed slides (on entering a4p5)

| # | Title | Words (draft) | Picture | Closes |
|---|---|---|---|---|
| 1 | Living by the river | Millions of people in the United States live next to rivers that can flood. Their homes, jobs and schools are there. | module `CI-a4p1-22338` (Pittsburgh; **not held**), or **needs a new image**, or a still from the opening clip (licensed) | people stay (helpful). Fact: PAGES.md 1401 |
| 2 | Deep water | A flood can cover dry land with water. Sometimes it is a few inches deep. Sometimes it covers whole houses. | module `CI-a4p2-22345` (Inundation.png, **held**, licence not established); alternative: a still from the opening clip (licensed; the Coast Guard and National Guard rescue footage is public domain) | harm, deep water (essential). Facts: PAGES.md 1453 |
| 3 | Fast water | Flood water can also move fast. It can wear away river banks and carry away cars. | **needs a new image** (the module's only footage, `CI-a4p3-22351`, is an iStock clip, which we may not use); alternative: a still from the opening clip's "Bright Angel Flash Flood" (CC BY 4.0) | harm, fast water (essential). Facts: PAGES.md 1529, 1545–1553 |
| 4 | Levees | A levee is a raised bank along a river. Towns build levees to keep river water out. Levees cost a lot, so a town cannot build them everywhere. | module `CI-a4p4-22352` and/or `CI-a4p4-22353` (**held**, licence not established) | what a levee is, and the limit (essential). Sentence 1 reuses approved W4-levee-word |
| 5 | Silver City today | Silver City has a hospital, a school, a retirement village, stores and farms. The mayor wants to protect the city from floods. | **our model screenshot**: the present street map with its pins | the places (essential). Facts: PAGES.md 1635 |
| 6 | Our question | What harm can floods do, and how can people reduce it? | none | central question (approved) |

Six cards, which is one over the five the brief allows: five context slides, then the question card. If the question
card counts as a slide, drop slide 1 (alternative 1).

**How it leads into the central question.** Slides 2 and 3 name the two hazards with one example each. The student's
own list of harms stays open, and the question asks for it. Slides 4 and 5 give the tool and what is at stake on the
map. No slide says what a levee does to the water around it, or to the other bank.

**Alternatives.**

1. Drop slide 1 (stakes), to keep five cards.
2. Merge slides 2 and 3 into "Deep water, fast water", with one picture each side.
3. Use the words "inundation" and "current" on slides 2 and 3 (the original's own, a4p2 and a4p3). Best guess: not
   on the slides. They are words the student does not need to run the model.

### 5. Notes

- **Harm** is knowledge only the materials carry. The slides carry its first sight. The tray's impacts gallery and
  W9 word cards (`pictures=1` today) carry more on demand.
- **Unintended consequences** (a4p6, Valley Park and Fenton): a tray card offered after the first levee run, or on
  a4p7 entry. Never a slide, because it is the activity's answer. No card for it exists; it would need wording and the
  owner's approval.
- **Warnings and gauges** (a4p3 NWS video, a2p4): nice-to-have; tray.
- **The model never breaks a levee** (W6-levees-hold): the existing model note covers it.
- **a4p7** brings no new control (019-M2 table: no tour). It needs no page card. Its set-up in the original is a4p6,
  which is held back as above.

**Best guess:** slides 2, 3, 4, 5 and 6 (drop slide 1, so five cards in all), with the opening-clip stills for slides 2
and 3. This gives a deck that uses no module picture except the levee photo, and only until that picture's licence
is settled.

Owner:

---

## Activity 5 — Future Floods (PAGES.md line 1849). First app page: a5p2 (then a5p4, a5p5)

**Approved central question:** How might flood risk for Silver City's people change in the next 100 years?

### 1. What the original sets up before a5p2

| Page | What it sets up | Lines | Pictures / video |
|---|---|---|---|
| a5p1 | **Climate** is long-term weather. Temperatures have been above the 1951–1980 average. "A 1°F increase in temperature leads to 4% more water vapor." "Scientists use graphs like these to think about how flood risks and impacts are likely to change over the next 100 years." | 1857–1861, 1879–1893 | `CI-a5p1-22373` NASA temperature graph (**fetch failed, 403**); `CI-a5p1-22374` warming and water-vapour graph (Climate Central; **held**) |
| a5p2 | "Many areas of the United States have recently experienced more extreme rainfall events due to rising temperatures." **Extreme rainfall:** rain amount and storm duration "much greater than normal". | 1903–1905 | none (Extreme and Very Long appear in the model: the a5p2 embed omits `extremeRain=false`, CURRICULUM.md section 3) |
| a5p3 (before a5p4) | **Urban growth:** 64% of the U.S. lived in urban areas in 1950 and 83% now, with 89% projected for 2050. **Silver Metropolis**, Silver City 100 years on. | 1987–1991 | `CI-a5p3-22380` (permeability maps of the model) |
| a5p4 | A snapshot of Silver City's flood to compare against | 2033, 2085 | `CI-a5p4-22389` (snapshot of the model) |
| a5p5 | Flood mitigation engineers; "Can people and their communities be protected even when extreme rainfall and urbanization continue?"; 10 levees | 2101–2105 | none |

### 2. What the app gives a student landing on a5p2

- **No modal. No page tour**: only the Levees control is gone against a4p7 (019-M2 table). The new Extreme and Very
  Long options appear **with no tour**.
- **Glosses:** W4-extreme ("Ext: Extreme rain.") on first choosing it; W4-storm-duration (which names Very Long, 4
  days).
- **Nothing on climate. The owner withdrew the warming card.** Row W5-warming ("Warmer years, heavier rain") is
  `withdrawn`, by the owner, 2026-12-06: "Do not build this card (leave the climate link to the family as a claim)"
  (`docs/completion/018-W1-marks.md`, row W5-warming, choice b; confirmed "don't build the warming card").
- **On a5p4:** the future map loads with no word (`mapType=perm`; no map-title gloss, as on a3p4), and there is no
  Silver City snapshot to compare against.

### 3. The gap

| Gap | Rank | Why |
|---|---|---|
| This activity looks 100 years ahead, at the same city | **essential** | The central question is about the future. Nothing on a5p2 says the activity has turned to the future. |
| What "extreme" rain means: much more rain, for much longer, than normal | **essential** | The new options appear with no tour, and the gloss gives only the word ("Ext: Extreme rain."). |
| Why rain might be heavier in the future (warming, water vapour) | essential in the original; **not on a slide, by the owner's ruling** | The owner left the climate link to the family, as a claim (W5-warming, withdrawn). A slide stating it would reverse that ruling. |
| Cities keep growing (urban share 64% → 83% → 89%) | helpful, **page-level (a5p4)** | It sets up Silver Metropolis, which arrives on a5p4, not a5p2. |
| Silver Metropolis is Silver City 100 years on | **essential, page-level (a5p4)** | Same as a3p4: the map changes without a word. |
| A Silver City flood to compare against (a5p4) | essential, **not a slide** | As for a3p4: tray or beside the run. |

### 4. Proposed slides (on entering a5p2)

| # | Title | Words (draft) | Picture | Closes |
|---|---|---|---|---|
| 1 | Looking ahead | Silver City's leaders must plan for the next 100 years. Will the floods of the future be like the floods of today? | **our model screenshot**: the present street map | looking ahead (essential) |
| 2 | Storms beyond normal | Some storms bring much more rain, for much longer, than usual. Scientists call these extreme rainfall events. | **needs a new image** (a heavy-rain photo; a still from the opening clip, licensed, is the fallback) | extreme rain (essential). Definition from PAGES.md 1903 (second sentence only) |
| 3 | New settings | The model now has Extreme rain and Very Long storms. A Very Long storm lasts 4 days. | **our model screenshot**: the rain controls with Ext and Very Long showing | the new options (essential). "Very Long 4 days" from approved W4-storm-duration |
| 4 | Our question | How might flood risk for Silver City's people change in the next 100 years? | none | central question (approved) |

**How it leads into the central question.** The deck says the future is the subject (slide 1), and what an extreme
storm is (slides 2 and 3). It does not say extreme storms are becoming more common, or why. That link is the family's
to raise as a claim, under the W5-warming ruling. Nor does it say that floods or risk will grow.

**Page card on a5p4 (best guess, see Q-M6):** title "Silver Metropolis". Words: "This is Silver City, 100 years from
now. Cities keep growing: in 1950 about 6 in 10 Americans lived in cities, and by 2050 about 9 in 10 will." Picture:
**our model screenshot** of the future map. Facts from PAGES.md 1989–1991. "100 years from now" is from approved
W4-map-title.

**Alternatives.**

1. Add the original's climate set-up as slide 1b, "A warmer world": the temperature graph and "Warmer air can hold
   more water vapour." This **reverses the owner's W5-warming ruling**, so it is listed for the owner only. It is not
   the best guess.
2. Put the urban-growth sentence on a5p2's deck instead of a page card on a5p4. Rejected as the best guess: it
   introduces Silver Metropolis two pages early.

### 5. Notes

- **Climate data** (a5p1 graphs) is knowledge the model cannot show. Under the owner's ruling it is held. If the owner
  revisits it, it fits a tray card raised by the family's claim (ST-F-026), as W5-warming planned. It does not fit a
  slide. `CI-a5p1-22374` is held; `CI-a5p1-22373` failed to download.
- **Real future floodplains** (a5p6, the Cedar Rapids hazard map) and **U.S. trend maps** (a5p7): tray, after the
  runs.
- **The Silver City baseline** (`CI-a5p4-22389`): as for a3p4, a tray card or a picture beside the run, holding our own
  model screenshot. It is raised as a separate item.

**Best guess:** slides 1–4 as drafted, plus the a5p4 page card.

Owner:

---

## Common section

### Slide-deck mechanics (each with a best guess, alternatives, and an `Owner:` line)

**Q-M1. Where it lives, and whose data it is.**

- *Best guess:* the same modal as the opening (`features/opening.ts` `buildOpening`, form A `<dialog>`), extended. A
  new curriculum member, `context`, holds one deck per activity, keyed by the activity's first app page (flood: a1p7,
  a2p1, a3p4, a4p5, a5p2). Each slide has a title row, word rows and a picture reference.
- Words go through the wording table and `scaffoldWording`, as `W7-caption` does: shown when approved, marked
  `[draft]` with `drafts=1`.
- It is common by data, so wildfire and the Lab can have decks later (the owner's standing direction: common features
  through a generalized API).
- *Alternatives:* (a) a separate modal for the deck, after the opening; (b) only the `beside` form. *Best guess* keeps
  the deck in whichever form `opening=` asks for (the owner's C11 Q1: both forms, switchable).

Owner:

**Q-M2. Order on a1p7, where the opening already has a clip and two questions.**

- *Best guess:* clip → the two questions ("know", "wonder") → context slides → the central question card → Start
  Exploring → (with `tour=1`) the page tour. The questions ask what the student already knows, so they come before
  the slides teach anything.
- *Alternative:* clip → slides → questions. The questions would then partly echo the slides.
- On a2p1, a3p4, a4p5 and a5p2 there is no clip and there are no questions: the modal opens on slide 1.
- The owner's C11 Q7 ("The opening comes first. The wordless tour occurs after the opening is dismissed.") already
  fixes the tour after the modal.

Owner:

**Q-M3. Navigation.**

- *Best guess:* Back and Next buttons, a dot per slide, and the arrow keys. The last card (the central question)
  replaces Next with Start Exploring.

Owner:

**Q-M4. Skippable?**

- *Best guess:* yes. "Start Exploring" is on every slide and never disabled, as the opening's is. This follows the
  owner's C11 Q2: a modal "with the Start Exploring button. That's not a hold; it's allowed."
- *Alternative:* a "Skip" link, with Start Exploring on the last card only.
- Rejected: an unskippable deck, because it would be a hold.

Owner:

**Q-M5. Once, or every visit? And can it be re-opened?**

- *Best guess:* shown once per activity per student. It is recorded as the opening is (a `shown` and a `dismissed`
  entry; `openingDismissed` is the pattern), and not shown again after it is dismissed, even after a reload or a
  return to the page.
- Re-openable from a small control beside the central question (top centre, plan 020 piece A). The control re-opens
  the activity's deck from slide 1, without the clip or the questions.
- *Alternatives:* (a) every entry to the activity's first page; (b) re-open from the resources tray, as a card per
  activity; (c) from the notebook.
- The record entries would be a new kind. The replay fixtures have none, so replay is unchanged, but the new entry
  kind needs the owner (plan 020 section C names the same rule for its new kinds).

Owner:

**Q-M6. Page cards inside an activity.**

- The owner asked for context per *activity*. But three later pages each bring something new that no gloss names:
  - a2p6: the three gauges' places;
  - a5p4: Silver Metropolis;
  - a3p4 and a5p4: the map title, which is a gloss on the open page only.
- *Best guess:* a one-slide page card on a2p6 and a5p4, in the same modal, once each, drafted in Activities 2 and 5
  above.
- *Alternative:* none. Fix the map title instead by firing the approved W4-map-title gloss at page entry when the map
  differs from the page before. Unit P3 of plan 018 did not build that trigger.

Owner:

**Q-M7. Switch.**

- *Best guess:* behind a new page switch `context=1`, off by default, until the owner approves the decks and the
  pictures question below is settled. Then into flood's defaults profile.

Owner:

### Picture licensing

**The rule.** The module's pictures are copied for INTERNAL TESTING ONLY:

- they are held outside the repository (`/Users/chaddorsey/hazbot-data/flood-media/`);
- `scripts/copy-resource-media.mjs` copies them into the gitignored `apps/activity/public/resource-media/`;
- the production build drops them (`apps/activity/vite.config.ts`, plugin "no-resource-media-in-build");
- they are never committed, and they are shown only with `pictures=1`.

The one exception is `CI-a2p5-22294`, the water-table diagram: the module's own, CC BY-NC 4.0, licence established.
Any slide that uses a module picture is therefore **internal testing only** until its licence is established.

**Slides that depend on a module picture:**

| Slide | Picture | Held? | Licence |
|---|---|---|---|
| A1 slide 2 | `CI-a1p3-22234` Missouri River satellite pair (NASA, per E1b) | no | not established (NASA imagery is usually public domain; unchecked) |
| A1 slide 1 (alternative only) | `CI-a1p4-22238` Silverton, Colorado | no | not established |
| A2 slide 3 | `CI-a2p2-22270`, `CI-a2p2-22271` Elkader 10- and 500-year maps (IFIS) | yes | not established |
| A3 slide 1 | `CI-a3p1-22310`, `CI-a3p1-22311` Kansas City 1869 and 2007 | no | not established |
| A4 slide 1 | `CI-a4p1-22338` Pittsburgh | no | not established |
| A4 slide 2 | `CI-a4p2-22345` flooded house (weather.gov) | yes | not established (a federal site; probably public domain; unchecked) |
| A4 slide 3 | `CI-a4p3-22351` stock flood video | yes | **iStock: a commercial stock licence; treat as unusable** |
| A4 slide 4 | `CI-a4p4-22352` concrete levee (Roy Arrigo, Greater Greater Washington), `CI-a4p4-22353` levee repair (Army Corps of Engineers) | yes | not established (22353 is a federal photo, probably public domain; unchecked) |
| a2p6 page card (alternative) | `CI-a2p5-22294` water-table diagram | yes | **established**, CC BY-NC 4.0 (the module's own) |

**Slides that can use our own model screenshots instead:**

- A1 slides 3 and 4;
- A2 slides 1, 2 (alternative), 3 (alternative) and 4;
- A3 slides 2 and 3 (for slide 2, the module's own `CI-a3p3-22322` is the same two maps);
- A4 slide 5;
- A5 slides 1 and 3;
- the a2p6 and a5p4 page cards.

**A caution on "our own" screenshots.** The map images belong to the Flood Explorer, Concord's `flooding-model`, an
MIT-licensed repository. Whether MIT covers its map images is **not established**: the source note of row W9-risk in
`docs/pedagogy/store/authored/scaffold-wording-flood.json` says so for a still of the street map. Two ways around it:

- (a) the owner rules that the simulation's MIT licence covers stills of its own maps;
- (b) the deck draws the picture live, not from a file: it spotlights the running model behind the modal, or captures
  its canvas at show time. Then nothing is committed.

*Best guess:* (a), asked of the owner once for all model stills; (b) as the fallback.

**Licensed pictures we already have.** The opening clip's footage is committed with its credits in
`apps/activity/public/opening/` and `packages/contracts/src/opening.ts` lines 139–168. One shot is CC BY 4.0 (Bright
Angel Flash Flood, Grand Canyon NPS); three are public domain (U.S. military and Coast Guard footage, with the DoD
non-endorsement line). Stills from it can serve A1 slide 1, A4 slides 2 and 3, and A5 slide 2, with the same credits.

**Needs a new image:**

- A1 slide 1 (or the clip still);
- A2 slide 2 (a radar map);
- A3 slide 1 (a then-and-now pair, if the Kansas City pictures are not cleared);
- A4 slides 1 and 3 (or the clip stills);
- A5 slide 2 (or a clip still).

Fetching any new image is a download and needs the owner's approval (plan 020 boundaries: "Download a font or anything
else without the owner's approval").

Owner:

### The open page (`page=open`)

**Does it need context?** Yes, but of a different kind: orientation, not an activity's stakes.

What a student lands on:

- the present street map;
- three time-period buttons (approved W14 rows: "Past: Silverton (1800s)", "Present: Silver City (today)",
  "Future: Silver Metropolis (100 years from now)");
- levees, gauges, the Lab companions;
- the central-question field, "What question are you exploring?", the owner's own words (central-questions sheet,
  final section).

Without the activities, a student would lack three things. The open page gives each of them only at first use or on a
claim:

1. that the three maps are one place at three times;
2. what they can change;
3. what the model leaves out.

**Proposed (draft), only for a student who has not done the activities; once per student; re-openable as Q-M5:**

| # | Title | Words (draft) | Picture |
|---|---|---|---|
| 1 | One place, three times | The three maps show the same place at three times: Silverton in the 1800s, Silver City today, and Silver Metropolis 100 years from now. | **our model screenshots**: the three maps. Reuses approved W4-map-title parts |
| 2 | What you can change | You can change the storm, how wet the ground is at the start, the map, and where levees go. | **our model screenshot**: the control panel |
| 3 | What this model leaves out | This model shows where water goes. It does not show damage to homes, roads or people. | none. Reuses approved W6-intro (first sentence) and W6-no-damage |

The deck then hands off to the question field. A student who has done the activities skips the deck, because the
record shows the activity decks were dismissed.

*Alternative:* no deck on the open page; leave it to the glosses and the model note.

*Best guess:* the three slides above.

Owner:

### Rejected options (so they are not re-proposed)

- **Showing the original module pages, or their text, in the modal.**
  - They are long. They carry the activity's own multiple-choice questions with keyed answers, which would drive.
  - Each page's set-up text often states the answer (a3p2 line 1099; a4p6 lines 1753–1755; a5p2 line 1903).
- **Putting context into the page tour.** The tours are wordless by the owner's design (019-M2), and the owner asked for
  context *before* the tour.
- **Playing the module's own videos** (PBS a1p2, Raleigh a2p4, NOAA a3p5, "Turn Around, Don't Drown" a4p3, the
  Flood Explorer how-to videos a1p7 and a2p6). They play in external players and need the network at run time. None is
  held except one iStock clip. The how-to videos repeat what the tour does.
- **The Flood Diamond on every deck.** It names the four factors, which are the answers (the central-questions sheet,
  "Rejected for all five": questions naming a factor). The approved `flood-diamond` card already offers it once two
  factors have evidence.
- **Valley Park and Fenton in Activity 4's deck.** It is the "what could go wrong" answer the activity builds toward.
  It belongs in the tray, after a levee run.
- **The climate link in Activity 5's deck** (warming → water vapour → heavier rain). The owner withdrew W5-warming on
  2026-12-06: "leave the climate link to the family as a claim". It is listed as an alternative only.
- **Recurrence (500-year floods) in Activity 2's deck.** The model cannot show how often floods come (one storm per run).
  The approved W5-recurrence card carries it in the tray.
- **The comparison baselines (Silverton's flood on a3p4, Silver City's on a5p4) as slides.** The student needs them
  *while* comparing, and a slide is gone by then. They are proposed as tray cards or a picture beside the run,
  separately.
- **A prediction answer field on A1 slide 4.** It adds a step and a new record kind. The opening's "wonder" field
  already exists. Left as an alternative.
- **The original's activity questions as slides** ("Which area on the map is relatively flat?" and others). They are
  assessment items with keyed answers, so they drive.
- **A deck on every page.** It repeats itself and is the opposite of "brief". Only an activity's first page gets a
  deck; later pages get at most a one-slide card where something new appears (Q-M6).

### Not verified

- **The pictures were not viewed.** E1b recorded the module pictures from their captions only, and so does this sheet.
  The picture each slide names must be looked at before it is chosen.
- The colour words on A3 slide 3 are unchecked against the simulation's rendering. E1b notes a red/orange mismatch
  between the module caption and the simulation key.
- Whether a student's saved past-map runs could serve as the a3p4 baseline was not checked. The saved-runs shelf
  carries each item's page label (`features/saved-runs.ts`), but the runs a student made on a1p7–a2p6 were not
  inspected. No student data was read for this sheet.
- No readability formula was run on the drafted sentences.

## Owner's answers (2026-12-08, verbatim)

> The module's pictures are cleared for use in this context -- they are already part of publicly available activities we own the rights to. Slides may use screenshots of the model where appropriate and useful. If we need additional pictures, we can use openly licensed photos, but ideally we will have most of what we need from the main activities themselves. slides before know/wonder for a1p7

How the orchestrator reads it:
- **The standing rule changes.** Until now, module pictures were "for internal testing only, never committed". That rule is LIFTED for these slides: the module's pictures may be committed and shown, because the owner owns the rights to the public activities.
- **Model screenshots** may be used where useful.
- **Extra pictures** must be openly licensed, and only where the activities have none.
- **a1p7 order:** the clip, then the slides, then the know/wonder questions, then the question card, Start Exploring and the tour.
- **Still open:** the slide WORDS remain drafts until the owner approves them (question 1 on this sheet was not answered). They show only with `drafts=1`, marked `[draft]`.

**Owner, 2026-12-08, verbatim, on the four CX1 follow-ups:** "1) yes; 2) go with the fix; 3) sure; 4) sure"

The orchestrator reads the answers as follows.

1. Find openly licensed pictures for the four slides that lack one. Downloading them is approved. Each one's source and licence are recorded. No request names the project or the owner.
   - A1 slide 2: the Missouri River in a normal year and in a flood year.
   - A3 slide 1: Kansas City in 1869 and 2007.
   - A4 "Fast water".
   - A5 "Storms beyond normal".
2. On A3 slide 3, use the colour words that match the model's key: "…and orange is urban, the city." The sentence stays a draft until the wording review.
3. The owner wants a review page for the 52 draft slide words.
4. Add alt text for the slide pictures. It is drafted, and reviewed with the rest.

**Owner, 2026-12-09, verbatim (the wording review page):** "Did the context slides review -- all good with a few notes"

The notes are in the owner's browser. The orchestrator asks for the page's "Copy my changes" text. Until then every row stays a draft.

**The owner's changes from the review page, 2026-12-09, verbatim:**

> Context slides review: changes (everything not listed is approved as written)
> NOTE slide a2p1-2: Cut the image -- use the same image as the previous slide but this new text.
> NOTE slide a2p1-4: Can we find a different slide here? Maybe a screenshot of the model map at high flood stage?
> NOTE slide open-3: Use this text on the previous slide

How the orchestrator applies them:
- **Approved as written:** every W-CX row not named below (titles, sentences, alt texts and controls).
- **a2p1-2:** its picture becomes a2p1-1's picture (`model-past-topo.jpg`). The text is unchanged. The alt text (W-CX-a2p1-2-alt) is set to a2p1-1's alt text, so it describes the picture actually shown.
- **a2p1-4:** the graph picture is replaced by a new screenshot of the model's map at high flood stage. It is captured from the real simulation on the past map, with heavy rain, a long storm and high starting water, at the peak. The alt text is redrafted to match.
- **open-3:** its sentences move onto open-2, after open-2's own sentence, and the open-3 slide is removed. This is a best guess: "use this text on the previous slide" could also mean replacing open-2's sentence. The owner may say otherwise.
