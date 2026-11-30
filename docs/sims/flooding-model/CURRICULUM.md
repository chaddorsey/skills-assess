# Flood Risks & Impacts Module: curriculum inventory

Written 2026-11-30. Source: Concord Consortium public pages and public authoring JSON, fetched anonymously
and read-only on 2026-11-30. **This note does not govern**; it is an inventory for the team attaching an
animated companion to the Flood Explorer simulation. Every fact below is tied to a saved input in
`docs/sims/flooding-model/inputs/` (called "seq678" below for
`inputs/concord-sequence-678.json`) or to a named URL in section 6.

## 0. What the module is, and how it was found

| Fact | Value | Source |
|---|---|---|
| Public page | `https://learn.concord.org/resources/2517/flood-risks-impacts-module` | `inputs/learn-resource-2517-page-2026-11-30.html` |
| Portal resource | id 2517, "Flood Risks & Impacts Module", `material_type` Investigation, `class_name` ExternalActivity, `has_teacher_edition: true`, `has_pretest: true`, `saves_student_data: true`, `class_count: 559`, created 2022-08-29 | same file (resource JSON passed to `PortalComponents.renderBrowsePage`) |
| Launch URL | `https://activity-player.concord.org/?sequence=https://authoring.concord.org/api/v1/sequences/678.json` | same file, `external_url` |
| Sequence id | **678**, title "Flood Risks & Impacts Module", project key `geohazard` ("GeoHazard") | seq678 |
| Activity ids | **12807, 12808, 12809, 12810, 12811** (5 activities, 41 pages) | seq678 |
| Guiding question | "How might river flood risks and impacts change over the next 100 years?" | seq678 A1P2 text |

Finding the data: with a generic User-Agent, a plain GET of the page returned the full 28 KB portal HTML (not
the 614-character shell described in the brief). The resource JSON is inline in that HTML, so no `/api/v1`
search call and no headless browser were needed. `authoring.concord.org/api/v1/sequences/678.json` is
self-contained: it embeds all five activities and all pages, so the five `activities/<id>.json` URLs were not
fetched.

## 1. Activities and pages

"Sim" = embeds the Flood Explorer (`flood.concord.org`). Other embeds are named in the last column. All page
titles are from seq678. Question types: MC = multiple choice, OR = open response, IMG-Q = image (snapshot)
question, FIB = fill-in-the-blank, VID = video player, STATIC = static image item.

| Page | Title | Sim | Other embed |
|---|---|---|---|
| **A1 id 12807 "Go with the Flow"** (45 min) | | | |
| A1P1 | Introduction | no | 5 MC (grade, gender, ethnicity survey; this is the pretest) |
| A1P2 | Introduction to River floods | no | PBS video `player.pbs.org/viralplayer/3025616541/` |
| A1P3 | Floods happen! | no | |
| A1P4 | The Flood Diamond | no | |
| A1P5 | A river runs through it | no | |
| A1P6 | Life in the past | no | prediction page for the sim (MC "which area ... likely to flood first?") |
| **A1P7** | **Flood Explorer** | **yes** | video "Flood Explorer Intro" |
| A1P8 | What ways are floods changing over time? | no | |
| A1P9 | Flood magnitudes | no | |
| A1P10 | Summary Page | no | completion page |
| **A2 id 12808 "Here Comes the Flood"** | | | |
| **A2P1** | **Let it Rain** | **yes** | |
| A2P2 | "Once in a lifetime" floods | no | |
| A2P3 | Rainy days ahead | no | |
| A2P4 | Monitoring rivers | no | video |
| A2P5 | Water Model | no | Lab model `lab.concord.org/embeddable.html#interactives/water/water-table.json` |
| **A2P6** | **Starting Water Level** | **yes** | video "Flood Module Stream Gauges" |
| A2P7 | Turkey River Flooding | no | |
| A2P8 | Summary Page | no | |
| **A3 id 12809 "Permeability Problems"** | | | |
| A3P1 | More people, more people at risk | no | |
| A3P2 | That's how we flow | no | Lab model `lab.concord.org/branch/no-fingerprint/embeddable.html#interactives/water/water-permeability.json` |
| A3P3 | Permeability | no | |
| **A3P4** | **Local effects** | **yes** | |
| A3P5 | Flash flood! | no | video |
| A3P6 | Greening up the river banks | no | FIB |
| A3P7 | Summary Page | no | |
| **A4 id 12810 "Flood Hazards"** | | | |
| A4P1 | Flood hazards | no | |
| A4P2 | Inundation | no | |
| A4P3 | Strong currents | no | 2 videos |
| A4P4 | Building barriers | no | |
| **A4P5** | **Levees** | **yes** | |
| A4P6 | Unintended consequences | no | |
| **A4P7** | **Can you protect everyone?** | **yes** | |
| A4P8 | Summary Page | no | |
| **A5 id 12811 "Future Floods"** | | | |
| A5P1 | Back to the future of floods | no | |
| **A5P2** | **Extreme Rainfall** | **yes** | |
| A5P3 | Urbanization | no | |
| **A5P4** | **Future problems** | **yes** | |
| **A5P5** | **Future floods** | **yes** | |
| A5P6 | Putting it all together | no | |
| A5P7 | Rainfall events | no | |
| A5P8 | Activity Complete! | no | |

**Count: 9 of 41 pages embed the Flood Explorer** (A1P7, A2P1, A2P6, A3P4, A4P5, A4P7, A5P2, A5P4, A5P5), one
embed per page, 9 embeds. Two further pages embed a different simulation (the Lab "Water Model", A2P5 and
A3P2); those are not the Flood Explorer. All 171 non-simulation question items in the sequence are Concord
"question interactives" (`models-resources.concord.org/question-interactives/...`): 62 MC, 53 OR, 37 static
image items, 11 IMG-Q, 6 video players, 2 FIB (counted from seq678). No question has `question_gating`
other than `none`, and no simulation embed carries authored state (`authored_state` empty on all 12
`MwInteractive` items; the configuration lives entirely in the URL).

### 1a. Exact embed URLs and what each parameter switches on

URLs are copied from seq678 `MwInteractive.url`, character for character. Oddities are real: A1P7 begins with
a space; A2P6 contains literal newlines (shown as `\n`) and a space after `rainStrength=`; A4P5 ends with two
newlines; several use `&?name=` where `&name=` was meant. The simulation reads parameters with the regex
`[?&]name(=([^&#]*)|&|#|$)` (`upstream/flooding-model/src/config.ts`, `getURLParam`), so a `?` after `&` still
matches and these URLs work as intended. All embeds are 576 x 435 in the JSON; none has click-to-play.

| Page | Exact URL |
|---|---|
| A1P7 (ref 103717) | ` https://flood.concord.org/index.html?permeabilityValues=[0.002,0.002,0.0008]&maxLevees=0&tabs=[maps,graph]&mapType=topo&activeTab=graph&extremeRain=false&preset=past&view3d=true&?veryLongStorm=false` |
| A2P1 (103719) | `https://flood.concord.org/index.html?permeabilityValues=[0.001,0.002,0.0008]&maxLevees=0&tabs=[maps,graph]&mapType=topo&activeTab=graph&extremeRain=false&view3d=true&preset=past&veryLongStorm=false` |
| A2P6 (103721) | `https://flood.concord.org/index.html?permeabilityValues=[0.001,0.001,0.0008]&maxLevees=0&tabs=[maps,graph,gauge1,gauge2,gauge3]&mapType=topo&activeTab=graph&extremeRain=false&?veryLongStorm=false\n&?view3d=true&preset=past&?rainStrength= [0.0025, 0.005, 0.009, 0.02]` |
| A3P4 (103724) | `https://flood.concord.org/index.html?preset=present&permeabilityValues=[0.004,0.002,0.0008]&maxLevees=0&tabs=[maps,graph,gauge1,gauge2,gauge3]&mapType=permeability&activeTab=graph&extremeRain=false&view3d=true&veryLongStorm=false` |
| A4P5 (103725) | `https://flood.concord.org?preset=present&permeabilityValues=[0.004,0.002,0.0008]&maxLevees=10&tabs=[maps,graph,gauge1,gauge2,gauge3]&mapType=street&activeTab=graph&view3d=true&extremeRain=false&veryLongStorm=false\n\n` |
| A4P7 (103726) | `https://flood.concord.org/index.html?preset=present&permeabilityValues=[0.004,0.002,0.0008]&maxLevees=10&tabs=[maps,graph,gauge1,gauge2,gauge3]&mapType=street&activeTab=graph&view3d=true&extremeRain=false&veryLongStorm=false` |
| A5P2 (103727) | `https://flood.concord.org/index.html?preset=present&permeabilityValues=[0.004,0.002,0.0008]&maxLevees=0&tabs=[maps,graph,gauge1,gauge2,gauge3]&mapType=street&activeTab=graph` |
| A5P4 (103728) | `https://flood.concord.org/index.html?permeabilityValues=[0.009,0.0009,0.0001]&maxLevees=0&tabs=[maps,graph,gauge1,gauge2,gauge3]&mapType=perm&activeTab=graph&extremeRain=true&preset=future&view3d=true&?rainStrength=[0.0025,0.005,0.0125,0.01]` |
| A5P5 (103729) | `https://flood.concord.org/index.html?permeabilityValues=[0.009,0.0009,0.0001]&maxLevees=10&tabs=[maps,graph,gauge1,gauge2,gauge3]&mapType=street&activeTab=graph&extremeRain=true&preset=future&view3d=true&?rainStrength=[0.0025,0.005,0.0125,0.01]` |

The same values, one row per page. "unset" means the URL does not carry the parameter, so the simulation's
default applies (defaults from `getDefaultConfig()` in `upstream/flooding-model/src/config.ts` at
`083868b`: `extremeRain` true, `veryLongStorm` true, `view3d` false, `mapType` street, `maxLevees` 10, `tabs`
all five, `activeTab` gauge1, `rainStrength` [0.0025, 0.005, 0.0075, 0.02]).

| Page | preset (map) | permeabilityValues | maxLevees | tabs | mapType | extremeRain | veryLongStorm | view3d | rainStrength |
|---|---|---|---|---|---|---|---|---|---|
| A1P7 | past | [0.002,0.002,0.0008] | 0 | maps, graph | topo | false | false | true | unset |
| A2P1 | past | [0.001,0.002,0.0008] | 0 | maps, graph | topo | false | false | true | unset |
| A2P6 | past | [0.001,0.001,0.0008] | 0 | + gauge1-3 | topo | false | false | true | [.0025,.005,**.009**,.02] |
| A3P4 | present | [0.004,0.002,0.0008] | 0 | + gauge1-3 | permeability | false | false | true | unset |
| A4P5 | present | [0.004,0.002,0.0008] | **10** | + gauge1-3 | street | false | false | true | unset |
| A4P7 | present | [0.004,0.002,0.0008] | 10 | + gauge1-3 | street | false | false | true | unset |
| A5P2 | present | [0.004,0.002,0.0008] | 0 | + gauge1-3 | street (unset) | **unset (true)** | **unset (true)** | **unset (false)** | unset |
| A5P4 | future | [0.009,0.0009,0.0001] | 0 | + gauge1-3 | `perm` | true | unset (true) | true | [.0025,.005,**.0125**,**.01**] |
| A5P5 | future | [0.009,0.0009,0.0001] | 10 | + gauge1-3 | street | true | unset (true) | true | [.0025,.005,.0125,.01] |

What the parameters switch on, from `upstream/flooding-model/src/config.ts` (comments on `ISimulationConfig`)
and `src/presets.ts` at `083868b`:

- `preset=past|present|future`: selects the map set. Silverton is the rural "past" map; "Silver City" is
  "present"; "Silver Metropolis" is "future" (the module's page text uses these names). The three named
  presets set `timePeriodButtons: false`, so the student cannot switch time period inside the embed. `past`
  also forces `maxLevees: 0`. `src/models/stores.ts:24` loads the preset named in the URL.
- URL values override the preset: `Object.assign(getDefaultConfig(), presetConfig, getUrlConfig())`
  (`src/models/simulation.ts:303`). So `permeabilityValues` and `maxLevees` in the URL win.
- `permeabilityValues`: ground permeability for the three zones (red, green, blue in the permeability map).
  Lower values mean more runoff. It is the lever the curriculum uses to make "Silverton", "Silver City" and
  "Silver Metropolis" differ (see section 3).
- `maxLevees`: number of levee segments the student may place. 0 means none; 10 enables the red levee button
  (teacher tip on A4P5: "note the red levee button under the map").
- `tabs`: which panels exist. `maps` and `graph` always; `gauge1`..`gauge3` are the three stream-gauge
  cross-section tabs. `activeTab=graph` opens on the Total Flood Area graph.
- `extremeRain` / `veryLongStorm`: whether the "Extreme" Amount-of-Rain option and the "Very Long" Storm
  Duration option exist. `false` in A1P7 through A4P7, so students choose light/medium/heavy and short to long.
  A5P2's teacher tip: "the Flood Explorer now has an 'Extreme' option under the 'Amount of Rain' slider."
- `mapType` selects the starting map layer (street, topo, permeability). `rainStrength` overrides the four
  rain-intensity values (light, medium, heavy, extreme).
- `view3d=true` turns on the 3D terrain view.
- Not in any URL, so student-controlled in the UI: Amount of Rain (`rainIntensity`), Storm Duration
  (`rainDuration`), Starting Water Level (`startingWaterLevel`), Start/Reset, the Time (days) slider, and the
  levee placement itself. Teacher tip on A1P7: "There are three variables that students can adjust in the
  model: Amount of Rain, Storm Duration, and Starting Water Level."

Two observations the team should know, both unverified in a running build:

1. A5P4 sets `mapType=perm`, which is not one of the declared values (`"street" | "topo" | "permeability"`,
   `config.ts`). What the build shows is not checked.
2. A5P4 and A5P5 set `rainStrength` with heavy 0.0125 and extreme 0.01, so "extreme" is lower than "heavy" in
   those two embeds (defaults are 0.0075 and 0.02). A5P2 does not override `rainStrength`.

## 2. The simulation pages: prompts, questions, what students vary, stated targets

Quotation is brief and verbatim from seq678. Question text is quoted as authored; the sequence refers to
question numbers ("Question 21") that depend on page order, so they are not reproduced. "Target" is quoted from
the teacher-edition plugin (`teacherEditionTips`) on the same page: `correctExplanation`, `exemplar`,
`teacherTip` fields. Those are visible only in Teacher Edition mode (section 5).

### A1P7 "Flood Explorer" (first use)
- **Prompt:** "You will use the Flood Explorer model to investigate the factors that affect flooding. Watch the
  video below to learn how to use the Flood Explorer!" Then: "Set up the Flood Explorer model to simulate a
  large rain storm by adjusting the Amount of Rain to **heavy** and the Storm Duration to **long**. The
  Starting Water Level should stay set at **medium**. Click the Start button ... You may have to wait for a few
  seconds while the flood develops!"
- **Vary:** Amount of Rain and Storm Duration (told: heavy, long). Observe: the map along the river, and the
  graph.
- **Questions:** MC "Run the model and watch the area along the river. Did the area you predicted on the prior
  page flood in the model?" (Yes/No); OR "More than one area on the map flooded. Explain why these areas
  flooded in addition to the one you predicted."; MC "Examine the graph. What is the maximum total area
  flooded?" (1000/1200/1400/1600 acres; 1400 marked correct); MC "Examine the graph. Approximately how many
  days did Silverton experience flooding?" (2/4/6/8; 4 marked correct).
- **Targets:** "About 1400 acres flood." "Silverton experienced flooding for approximately 4 days." OR
  exemplar: "The other areas that flooded had similar topography to the area that I chose. They were all
  low-lying flat areas next to the river." The topography framing is the point of the activity (A1 description:
  "you will investigate the first factor, topography").
- **Extension tip ("diggingDeeper"):** "Ask students to adjust the Flood Explorer settings to create different
  flood scenarios."

### A2P1 "Let it Rain"
- **Prompt:** "Using the Flood Explorer below, you will investigate how precipitation affects the size of
  floods. To do this investigation, run the model with several different types of rain storms. You can adjust
  both the Amount of Rain and the Storm Duration. (The Starting Water Level should stay set at medium.) ... Be
  sure to keep track of the investigations you run!"
- **Vary:** Amount of Rain, Storm Duration. Hold Starting Water Level at medium. Observe: Total Flood Area over
  Time graph.
- **Questions:** MC "Run the model selecting heavy rain and a long duration storm ... What is the maximum
  number of acres flooded during the storm?" (about 600/1000/1400/1800; 1400 correct; hint: hover over the
  graph line); OR "Set the amount of rain to heavy and starting water level to medium. Don't change these!
  Experiment with different 'storm durations' Under which storm duration does heavy rain not lead to
  flooding?"; MC "Do other combinations of Amount of Rain and Storm Duration cause flooding? Which of these
  scenarios results in flooding?" (correct: "Medium amount of rain with a long duration"); OR "From the
  investigations you conducted with the model, how do the Amount of Rain and Storm Duration affect the
  likelihood that people in the Silverton area will experience flooding?"
- **Targets:** "Heavy rain with a short duration does not produce flooding." "A long duration storm with a
  medium amount of rain will produce a flood in the Flood Explorer model. The other scenarios will not." Page
  teacher tip: "students ... begin to develop ideas about how each variable changes the outcome of the flood.
  For example, the higher the water table, the more likely there is to be a flood, even with fewer days of
  rain." Class Dashboard tip: "You can see your students' snapshots in the Class Dashboard."

### A2P6 "Starting Water Level" (gauges appear)
- **Prompt:** "The rivers shown in the Flood Explorer have three stream gauges ... At each stream gauge, you can
  see a cross section view of the river ... Watch the video below to learn about the stream gauges." Then:
  "First, set the Amount of Rain to **heavy** and the Storm Duration to **medium**. Then, run the model three
  times with a different Starting Water Level for each run: low, medium, and high. Examine the stream gauges
  in all three locations and under all three conditions."
- **Vary:** Starting Water Level (low/medium/high), three runs. Observe: the three gauge cross sections (water
  table line) and the map.
- **Questions:** MC (select all) "When the starting water level is low, which area(s) are likely to flood?"
  (correct: "No flooding occurs anywhere."); MC (select all) "When the starting water level is high ..."
  (correct: all three gauges); MC "Which area would be at the highest risk of flood damage when the water level
  is medium? ... Consider both the likelihood of flooding and the damage" (correct: gauge 3, near the edge of
  Silverton); IMG-Q "Take a snapshot to support your answer to Question 21."; OR "Use the snapshot to explain
  your answer to Question 21."
- **Targets:** "None of the areas are likely to flood when the starting water level is low." "All of the areas
  are likely to experience flooding when the water table is high. The flooding is more dramatic at stream
  gauges 1 and 3." Exemplar: "Higher water tables increase the risk of flooding." Teacher tip: "Students can
  pause and rewind the model using the Time slider."

### A3P4 "Local effects" (Silver City, permeability map)
- **Prompt:** "Using the Flood Explorer, you will compare flooding events between Silverton and Silver City
  under the same rain conditions." A snapshot of Silverton (heavy, long, high) is shown; "Set the Amount of
  Rain to **heavy**, the Storm Duration to **long**, and the Starting Water Level to **high**. Run the model
  and use observations from the map and from the graph."
- **Vary:** nothing beyond the prescribed settings; the independent variable is the map (past vs present).
  Observe: Acres Flooded vs. Time graphs; Route 8.
- **Questions:** MC "How does the flooding duration (number of days flooded) change between the two maps?"
  (correct: longer now); MC "... How does the number of acres flooded change between the two?" (correct: more
  now); MC "... during which time would people be at a greater risk of flood damage?" (correct: Silver City
  now); OR "Explain your answer to the previous question. Consider both changes in the likelihood of flooding
  and the people/properties resulting from urbanization."; MC "How certain are you ...?" (Very certain /
  Somewhat certain / Somewhat uncertain / Very uncertain); OR "Using evidence from the model, explain why you
  are certain or uncertain ..."; OR "During the flood in Silver City, what happens along Route 8 ...? How does
  this affect people throughout the whole Silver City region?"
- **Targets:** "The flood lasts longer in the present." "The flood covers more acres in the present." "There
  are more people in Silver City than in Silverton. More people are now at risk of a flood than were in the
  past." Certainty question: "There is no correct answer ... Flood risk is inherently uncertain." Tip on the
  embed: "the permeability map is showing ... The urban areas (red overlay) are least permeable ..."

### A4P5 "Levees" (levee button appears)
- **Prompt:** "Using the Flood Explorer, you can experiment with where to place levees along the river. Levees
  are expensive to build! Just like in the real world, you cannot build a levee along the entire river." "Before
  placing levees, investigate which areas are prone to flood when the Flood Explorer is set for a heavy rain,
  long duration storm when the starting water level is high." "The Mayor ... is planning to build levees to
  protect the hospital."
- **Vary:** levee placement (new), with Amount of Rain heavy, Storm Duration long, Starting Water Level high.
  Observe: where water goes, the hospital, the area across the river.
- **Questions:** MC (select all) "Which of the following places are likely to have major flood damage in a
  long storm with heavy rain?" (correct: Bend Elementary, Retirement Village); IMG-Q "After placing levees to
  protect the hospital, run the model ... Take a snapshot when the river is at its highest point during the
  flood."; OR "Using the evidence from the snapshot, explain how the location of the levees affected the
  hospital and the area across the river."; MC "If the city could only afford to build levees to protect one
  other location ... which location should they protect?"; OR "Why would you choose that location to
  protect?"
- **Targets:** "Students should have levees placed along the east side of the river near the hospital."
  Exemplar: "the levees blocked water from reaching the hospital. The levees needed to be placed far enough up
  and down stream ..." Unintended-consequence exemplar: "flooding across the river got a little worse."

### A4P7 "Can you protect everyone?"
- **Prompt:** "Run several experiments with the Amount of Rain set to **heavy**, the Storm Duration to **long**,
  and the Starting Water Level at **medium**. Place levees around the river to minimize flood damage risks."
- **Vary:** levee placement on one or both banks. Observe: Gauge 1 (and both sides of the river).
- **Questions:** MC "Gauge 1 is installed on the river between Waterwork Park and Retirement Village. Where
  should the levees be built?" (correct: "Side of Retirement Village"); IMG-Q "Add levees to the location(s)
  you choose ... Take a snapshot of Gauge 1 when the water is at its highest level."; OR "Explain how the levees
  you built change the risk of flood damage on both sides of the river."; MC "How certain are you that levees
  minimized risks of flood damages in this area?"; OR "Using evidence from the model, explain why you are
  certain or uncertain ..."
- **Targets:** Exemplar: "If there is a levee on one side of a river, the water will flow to fill the other
  side. The people who live and work on the side of the river without levees are more at ..." Tip: "The levees
  may not hold the water during heavy rainfall but they can lesson the amount of flooding."

### A5P2 "Extreme Rainfall" (Extreme and Very long options appear)
- **Prompt:** "Use the Flood Explorer to investigate how extreme rainfall events can affect floods in Silver
  City. Run two experiments. 1. Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting
  Water Level to high. 2. Run the model. Record the maximum number of acres flooded in Question 3 below. 3.
  Now, set the Amount of Rain to **extreme**, the Storm Duration to **very long**, and the Starting Water Level
  to high. 4. Run the model. Record ..."
- **Vary:** Amount of Rain (heavy to extreme) and Storm Duration (long to very long). Observe: acres flooded
  and days flooded.
- **Questions:** FIB "Record the number of acres flooded in each experiment. In the heavy and long rainfall
  experiment, [blank-1] acres were flooded. In the extreme and very long rainfall experiment, [blank-2] acres
  were flooded."; MC "How many days did the Silver City area stay flooded in each rainfall experiment?" (correct:
  "4 days vs. more than 11 days"); MC (select all) "In an extreme rainfall event, many places will flood. Which
  of the following places, if they flooded, are likely to impact the most people?"; OR "Explain your answer.";
  OR "How might the extreme flood have impacted the people going to school or working at Brookside University?"
- **Targets:** "The answers are approximately 1800 and 3250 acres respectively." "In the extreme case, there is
  flooding for more than 11 days."

### A5P4 "Future problems" (Silver Metropolis)
- **Prompt:** "Let's compare Silver Metropolis to Silver City to see the effect increased urbanization has on
  flooding! ... run the Flood Explorer for Silver Metropolis map with the same storm conditions. Set the Amount
  of Rain to **heavy**, the Storm Duration to **long**, and the Starting Water Level to **high**." A snapshot of
  Silver City under the same conditions is shown beside it.
- **Vary:** nothing beyond the prescribed settings; the variable is the map (present vs future).
- **Questions:** MC "Which map shows flooding over a larger area (number of acres flooded)?" (correct: Silver
  Metropolis); MC "Which map was flooded for a longer amount of time (number of days)?" (correct: Silver
  Metropolis); MC "... who would be at a greater risk of flood damage?" (correct: people in Silver Metropolis in
  the future); OR "Explain your answer to the previous question. Consider both changes in the likelihood of
  flooding and the people/properties resulting from urbanization."
- **Targets:** "Both experienced flooding but the Silver Metropolis map experienced more acres flooded than
  Silver City." Exemplar: "Permeability is the biggest factor involved in the more extensive flooding in Silver
  Metropolis." Tip: "point them to the permeability map key."

### A5P5 "Future floods"
- **Prompt:** "Use levees in the Flood Explorer to try to protect important areas of future Silver City in the
  extreme rainfall scenario ... You can only build 10 levees ... Set the Amount of Rain to **extreme**, the
  Storm Duration to **long**, and the Starting Water level to **medium**."
- **Vary:** levee placement (10 segments) under extreme rain. Observe: all three gauges.
- **Questions:** IMG-Q "Place the 10 levees to reduce the impacts of flooding to the most number of people ...
  Take a snapshot showing the location of the levees that you placed."; OR "Were the levees you built effective
  in protecting the most number of people in the extreme rain experiment? Based on your snapshot, and your
  examination of all three gauges, explain your answer."; OR "Describe any unintended consequences by the
  levees you constructed."; OR "Explain how extreme rainfall and urbanization increases the challenge of
  protecting the people of Silver City from the flooding?"
- **Targets:** Exemplar: "No matter where I place levees in this extreme experiment, there is flooding."
  "Extreme precipitation from climate change and low permeability from land development together increase
  risk. These are two parts of the flood diamond ..." Discussion point: "What other data, in addition to the
  map, would you like to have to help you more precisely place levees?"

## 3. How the experience progresses

The module introduces the model's controls in stages; the teacher tip on A1P7 says so: "The module introduces
the variables in stages will reveal additional features of the model in later activities." Read from the
section 1a table:

| Step | Page | What is new in the embed |
|---|---|---|
| 1 | A1P7 | Silverton (`past`), topographic map, two tabs (maps, graph), no gauges, no levees, no Extreme/Very long. Student uses Amount of Rain and Storm Duration; Starting Water Level is "keep at medium". |
| 2 | A2P1 | Same layout. Permeability for zone 1 changes to 0.001 (from 0.002). Student systematically varies rain amount and duration. |
| 3 | A2P6 | Three gauge tabs appear. Starting Water Level becomes the variable (low/medium/high). Heavy rain strength raised to 0.009. |
| 4 | A3P4 | Map changes to Silver City (`present`) with the permeability layer showing; permeability values [0.004,0.002,0.0008]. The comparison is across maps. |
| 5 | A4P5, A4P7 | Levee button appears (`maxLevees=10`); street map. |
| 6 | A5P2 | Extreme rain and Very long storm options appear (by omission of `extremeRain=false`, `veryLongStorm=false`). 3D off by omission. Silver City. |
| 7 | A5P4 | Silver Metropolis (`future`), much lower permeability [0.009,0.0009,0.0001], extreme rain on. Cross-map comparison again. |
| 8 | A5P5 | Silver Metropolis plus levees and extreme rain. |

Between those pages the module uses non-Flood-Explorer material: the Lab "Water Model" interactives (A2P5
water table, A3P2 permeability), videos, real-world case studies, and static snapshots. The activity
structure mirrors the "Flood Diamond" (precipitation, topography, permeability, water table: A1P4 and the A1,
A2, A3 descriptions). Per activity: A1 topography; A2 precipitation and water table; A3 permeability; A4
hazards and levees; A5 future (climate and urbanization). Page-by-page, the independent variable moves from
the storm (A2P1) to the starting water table (A2P6) to the map itself (A3P4, A5P4) to the student's own
intervention, levees (A4P5, A4P7, A5P5).

Observation for a companion: on A1P7, A2P6, A3P4, A4P7, A5P2, A5P4 and A5P5 the page text bolds the exact
settings to use; A2P1 and A4P5 ask the student to vary or place things freely. The embed never changes the
settings mid-page; the student does.

## 4. Simulation host and version

- Every Flood Explorer embed is `https://flood.concord.org/index.html?...` (A4P5 omits `/index.html`:
  `https://flood.concord.org?...`). None uses a `/branch/<name>/` path, so the embeds follow the **released
  version** that the host serves at the root.
- On 2026-11-30 `https://flood.concord.org/index.html` (1,023 bytes) loads assets from
  **`version/v2.6.1/`**; `Last-Modified: Mon, 23 Nov 2026 11:30:33 GMT`. Local tag `v2.6.1` resolves to
  `083868b` ("build: Update to v2.6.1", 2026-11-23), the same commit as the local pin on `master`.
  **Pin `083868b` (v2.6.1) matches what the curriculum serves today.**
- Caveat 1: the root is promoted by the `release.yml` workflow from a tagged version
  (`upstream/flooding-model/doc/deploy.md`), so it moves when Concord releases; the sequence JSON does not
  pin a version. The curriculum was authored in 2022 against an older release (the portal resource was created
  2022-08-29).
- Caveat 2: the README of `upstream/flooding-model` says `production` is the stable branch. That is stale:
  local `origin/production` is `faea37b` "Version 2.3.0 - released August 30, 2022", and the live root is
  v2.6.1. Do not pin `production`.
- Other hosts in the module: `lab.concord.org` (Water Model, A2P5; `branch/no-fingerprint` on A3P2),
  `player.pbs.org`, S3 videos on `has-production.s3.amazonaws.com`, question interactives on
  `models-resources.concord.org/question-interactives/`, teacher tips plugin on
  `teacher-edition-tips-plugin.concord.org/version/v3.10.0/plugin.js`.

## 5. Teacher edition, dashboard and reporting visible in the public data

From seq678 and the portal page; nothing here was exercised.

- **Teacher Edition:** the portal says `has_teacher_edition: true`. In the sequence it is the
  `teacherEditionTips` plugin (script "Teacher Edition", v3.10.0): 195 plugin items, of which 152 are
  `questionWrapper` (per-question fields `correctExplanation`, `distractorsExplanation`, `exemplar`,
  `teacherTip`, `teacherTipImageOverlay`) and 43 are `windowShade` tips (15 discussionPoints, 8 teacherTip, 7
  theoryAndBackground, 6 diggingDeeper, 5 framing, 2 howToUse). Teacher mode is the Activity Player's
  `mode=teacher-edition` (not a launch URL given on this module's page; the Concord Connected Bio page links
  it as `...&mode=teacher-edition`).
- **Class Dashboard:** tips on A1P2 and A2P1 say: "The Flood module includes a real-time Class Dashboard, which
  you can launch from the STEM Resource Finder." Instructions are a Google Doc
  (`docs.google.com/document/d/1C_6hiZzdSF_p6edhJeY_q_SvulFEPlawo7OKSaF7E88`), not fetched. A1P9 and A4P4 tell
  teachers to read student responses there, and A2P1 says snapshots appear there.
- **Reporting flags:** each of the 5 activities has `student_report_enabled: true` and `show_submit_button:
  true`. The portal says `saves_student_data: true`. `enable_learner_state` is **false** on all 12
  `MwInteractive` items, so the Flood Explorer's own state is not saved; its output reaches reports only
  through the IMG-Q snapshot questions (11 in the sequence; on sim pages A2P6, A4P5, A4P7, A5P5).
- **Pretest:** `has_pretest: true`; A1P1 is a five-item demographic survey.
- **Print:** `https://authoring.concord.org/sequences/678/print_blank` (listed, not fetched).

## 6. Fetches, and what was not retrieved

All requests anonymous GET or HEAD, generic User-Agent `Mozilla/5.0 (compatible; curriculum-reader)`, no
cookies, no login. 2026-11-30. This module's inputs:

| # | URL | Result |
|---|---|---|
| 1 | `https://learn.concord.org/resources/2517/flood-risks-impacts-module` | 200, saved as `inputs/learn-resource-2517-page-2026-11-30.html` (tokens redacted: Rollbar `accessToken`, CSRF meta, `AUTH_TOKEN`) |
| 2 | `https://authoring.concord.org/api/v1/sequences/678.json` | 200, 797,744 bytes, `inputs/concord-sequence-678.json` |
| 3 | `https://flood.concord.org/index.html` (GET, plus a header-only repeat) | 200; version read from the HTML, not saved |

(Both inventories together used 30 requests; this module used 4: rows 1 to 3 plus one header-only repeat of row 3.)

**Not retrieved:**
- `activities/12807.json` to `12811.json` (not needed; embedded in the sequence JSON).
- The Class Dashboard instructions Google Doc, the print view, the quick-start guides and the
  teacher-edition run (`mode=teacher-edition` needs the Activity Player in a browser; not launched).
- The Flood Explorer itself was not loaded or run, so the behavior of the two odd parameters (`mapType=perm`,
  A5P4 `rainStrength`) is from reading source only.
- Anything behind login (portal teacher resources, dashboard).
- The Lab interactives `water-table.json` and `water-permeability.json` (not the target simulation).
- A5P3 and the other non-sim pages' teacher-tip text were not read in full; only the sim pages' tips were.
- The playwright/headless fallback was not needed and was not used.
