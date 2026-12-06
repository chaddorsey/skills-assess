# R0: the wildfire concept map, and the resources an open environment must supply

Plan 019, unit R0 (`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`, section "R0"; owner decision
OD5). Written 2026-12-06 in worktree `~/.hazbot-worktrees/r0`, branch `r0`, from `plan019` at `fb0c01a`. Made on the
pattern of plan 015 unit E1b, the flood concept map (`docs/analysis/flood-data/E1b-concept-map.md`,
`tools/flood-data/build-concept-map.mjs`). **No product change. Nothing in the store, the generated files or the
approved wording was changed. Every card and note line is a proposal for the owner (R1).**

**No student data was opened, and none exists for wildfire of the kind flood's A0 to D2 gave** (plan 019 R0 "Gaps").
So, unlike E1b, this map has no `data` column: nothing here says how many students met or missed a concept. The inputs
are the authoring snapshot (`docs/inputs/concord-sequence-830.json`, curriculum text), our store
(`docs/pedagogy/store/authored/*-wildfire*.json`, `lesson-wildfire-model.json`), the module's page and Teacher Edition
renders (`docs/pedagogy/wildfire-model/PAGES.md`, `TEACHER-EDITION.md`), and, for what the simulation draws and
reports, the code reading in `docs/research/pedagogy/12-presets.md` (written 2026-11-20 from the upstream source, which
is not in this repository). No network was used.

**Machine-readable form:** `tools/wildfire-data/concept-map.json` (content items, nodes, edges, the channel of every
outside-critical concept, the proposed rows), built and checked by `tools/wildfire-data/build-concept-map.mjs` (run from
the repository root; `--check` exits 1 on any failure and 0 when all pass; `--md` prints the generated tables below;
`--sheet` prints the review sheet's row blocks). The tables marked *generated* are printed from that file: edit the
script, not the tables. Every mapping and class here is **inferred** (R0's reading) unless a citation says otherwise.

## Summary

- **Inventory.** Sequence 830 has five activities and 43 pages; 35 carry an inventoried item. Inventoried: 62 text
  blocks, 43 pictures, 6 videos, 11 simulation placements, 31 Teacher Edition window shades, and 4 question prompts
  whose wording carries information (157 items: 126 student-facing, 31 teacher-facing). The other 132 questions are
  counted, not inventoried (flood's E1b inventoried 38 of its questions from a question map; wildfire has no such map).
- **The map.** 142 nodes: our 20 knowledge nodes (learning points), 56 statements, 32 misconception nodes, and **34
  candidate nodes** for concepts the materials carry and the store lacks. 423 typed edges.
- **Classes** (110 concept nodes, misconception nodes excluded): **S** 43, **S+** 23, **O-critical** 17,
  **O-enriching** 14, **R** 13.
- **What the Wildfire Explorer cannot supply** (as the docs read its code): it draws zones, sparks, burning and burned
  cells, fire lines and towns, and reports burned area, rates and which towns' cells burned. It shows no smoke, no
  damage, no people, nothing below the tree tops, no climate, and (on every curriculum page) no change of wind. So the
  risk strand (hazard, impact, smoke, vulnerability), the history strand (fire as natural, human ignition,
  suppression), the Fire Triangle and the climate link come from outside or not at all.
- **The 17 outside-critical concepts**, each with a proposed channel (`counts.outsideCriticalByChannel`): card 10,
  risk words 3, approved statement 2 (they already carry their concept), note 1, sibling value 1 (not drafted). **Nine cards and six note
  lines are proposed** in `docs/pedagogy/review/wildfire-resources.md`; two further rows are recorded as not drafted,
  with reasons; four note lines were considered and rejected, with reasons.
- **Pictures.** 49 pictures and videos; **one** credit states a licence (CC BY 3.0 US, the fire-scar crosscut,
  a1p3); the other 48 are **licence not established**. Every proposed card works as text only.

## Sources, and what could not be seen

| Source | Read | Not seen |
|---|---|---|
| `docs/inputs/concord-sequence-830.json` | every embeddable, mechanically (text, captions, credits, URLs, window shades) | the pictures and videos themselves (only captions and credits) |
| `PAGES.md`, `TEACHER-EDITION.md` | the line of every item, and every line a citation names | - |
| Store files (statements, claims, lesson, misconceptions, knowledge edges) | ids, texts, pages, edges | - |
| `docs/research/pedagogy/12-presets.md` | sections 4 and 5 (enumerations, stochastic sources, the outcome payload) | the upstream code it reads (not in this repository) |
| `docs/research/pedagogy/3-publications.md` | in full, for `PUBLICATIONS.md` | the papers themselves |
| `docs/pedagogy/wildfire-model/TEACHER-RESOURCES.md` and the saved guides | for the publication quote check | - |

## What the Wildfire Explorer does and does not model (read from docs, not from code)

| Shown or reported | Not shown | Basis |
|---|---|---|
| zones, sparks, burning and burned cells, fire lines, towns | smoke | `docs/pedagogy/review/reveal-wildfire.md:43` |
| burned area over time per zone, rates, the towns whose cell burned | when a town burned, intensity, surviving trees, wind, tool use (not in the outcome) | `docs/research/pedagogy/12-presets.md:641`, `:643` |
| a town as a marker, burned or not | damage to homes or people | `docs/research/pedagogy/12-presets.md:641` |
| a top-down view | the forest floor, ladder fuels, crown fire | `docs/pedagogy/wildfire-model/PAGES.md:1394` |
| one wind for the whole map, fixed on every curriculum page | a change of wind (exists in code, off on all eleven pages) | `docs/research/pedagogy/12-presets.md:597` |
| intensity by colour where the burn index is on | heat as such | `docs/research/pedagogy/12-presets.md:501` |
| a fireline holds unless the burning cell is at High intensity | embers (not read in docs) | `docs/research/pedagogy/12-presets.md:619` |

## Inconsistencies in the content itself (read from the authoring; none checked with students)

- A3P3 says "In Activity 1, you learned that in the early 1900s, the U.S. Forest Service started the practice of fire
  suppression" (`PAGES.md:1092`). In sequence 830 Activity 1 says so only inside a question prompt (a1p4,
  `PAGES.md:217`), not in its text.
- A4P1 names the town "Hillsborough" (`PAGES.md:1550`); every other mention is "Hillsboro" (`PAGES.md:1624`, `:1668`).
- The terrain called Foothills in the logs and in A4P2's table (`PAGES.md:1673`) is labelled Hills on screen
  (`12-presets.md`, section 4.1).
- A1P5's graph covers 1990-2023 (its caption); A3P1's text says 1983 to 2025 (`PAGES.md:926`). Different graphs; noted
  only because a card citing either must name its own years.

## The line between a fact to give and a claim to reason toward

As E1b: a card gives a fact the module itself states (its words, cited), never a claim the student can test in a run
(each card's "Must not"). Four rows needed care: the suppression card's B sentence (fuel piled up) bears against an
agree on ST-W-022; the fire-natural and how-fires-start cards bear against an agree on ST-W-046; the warming card is
flagged "claim (for the owner: fact or claim)", as flood's was; and of four candidate note lines, three were rejected because
they would state the model's rule for approved, testable claims (ST-W-018, 031, 035, 037, 050) and one because no
document states it (it would also bear on ST-W-029).

## Ordering for open exploration

The module teaches the Fire Triangle on a2p2 before any simulation page, the drought, wind and terrain factors on
a2p3 to a2p5, suppression and intensity in Activity 3, the risk words at a1p7 and again in Activity 4, and the climate
link in Activity 5. The proposed triggers keep that order: the Fire Triangle card after the first run on the factor
pages; suppression when Forest with Suppression is first chosen; risk words, impacts and smoke on the risk pages;
containment at first tool use; warming at Severe Drought. The note is in the column from the start.

## Concepts with no channel (gaps for the owner)

- **Vulnerability** (who is more at risk): a value, not a fact; flood's form is a sibling's value sign, which needs new
  words the owner writes (row W5-W-vulnerability, not drafted).
- **Why fire runs uphill** (preheating): the owner dropped ST-W-048, which held it (2026-12-03); GAP-W-19 reopened and
  recommended "leave out" (`docs/pedagogy/review/gaps-wildfire.md`). Row W5-W-uphill-why, not drafted.
- **Twelve O-enriching concepts** have no channel by design (listed on the review sheet).

## Generated tables *(generated by `--md`; do not edit by hand)*

### Part 1. Content items, student-facing
| Id | Kind | At | Carries (text or caption) | Concepts |
|---|---|---|---|---|
| a1p1-174410 | text | `docs/pedagogy/wildfire-model/PAGES.md:15` | Welcome, student! You are about to start a new module on wildfire risks and impacts. Before you get started, we would like you to answer a … | none: a welcome before the demographic survey |
| a1p2-174411 | text | `docs/pedagogy/wildfire-model/PAGES.md:111` | Wildfires are a natural phenomenon that happen every year all around the world. Sometimes wildfires can grow very large and out of control.… | K-LP-W-C1, CN-W-fire-natural, CN-W-smoke-hazard, CN-W-wildfire-impacts |
| a1p2-369375 | video | `docs/pedagogy/wildfire-model/PAGES.md:121` | Wildfires endanger homes on the side of a mountain. (Table Mountain, Cape Town, South Africa) *(not seen: The video itself; only its caption and credit were read.)* | CN-W-wildfire-impacts |
| a1p3-174413 | text | `docs/pedagogy/wildfire-model/PAGES.md:145` | First, it is important to realize that wildfires have occurred naturally for thousands of years. Some ecosystems have plants and animals th… | CN-W-fire-natural |
| a1p3-369378 | picture | `docs/pedagogy/wildfire-model/PAGES.md:185` | This is a crosscut of a 357 year-old Pinus ponderosa tree, with dates showing when the tree began to grown, when it was cut down, and sever… *(not seen: The photo; only its caption and credit were read.)* | CN-W-fire-natural |
| a1p3-369379 | picture | `docs/pedagogy/wildfire-model/PAGES.md:189` | Giant Sequoia Tree *(not seen: The photo; only its caption and credit were read.)* | CN-W-fire-natural |
| a1p4-174414 | text | `docs/pedagogy/wildfire-model/PAGES.md:197` | Even though wildfires are natural, they are not always welcomed. The largest wildfire in the United States was the Great Fire of 1910. The … | CN-W-wildfire-impacts, CN-W-drought-index |
| a1p4-369383 | picture | `docs/pedagogy/wildfire-model/PAGES.md:205` | Wallace, Idaho was destroyed by wildfire in 1910. Here, the city is being rebuilt in 1915. *(not seen: The photo; only its caption and credit were read.)* | CN-W-wildfire-impacts |
| a1p4-q369385 | question prompt that carries information | `docs/pedagogy/wildfire-model/PAGES.md:215` | In the early 1900s, the United States government created the Forest Service. They decided it was best to put out fires right away rather th… | CN-W-fire-suppression |
| a1p5-174415 | text | `docs/pedagogy/wildfire-model/PAGES.md:229` | Wildfires occur all over the world. Recently, in the United States, there have been some of the most intense and damaging wildfires of all … | CN-W-real-data-trends |
| a1p5-369389 | picture | `docs/pedagogy/wildfire-model/PAGES.md:241` | The states included in the western United States. | none: a locator map of the western states |
| a1p5-369390 | picture | `docs/pedagogy/wildfire-model/PAGES.md:245` | The number of acres burned by wildfires in the Southwestern United States every year from 1990-2023. The dotted line shows the overall tren… *(not seen: The graph; only its caption was read.)* | CN-W-real-data-trends |
| a1p6-174416 | text | `docs/pedagogy/wildfire-model/PAGES.md:277` | Wildfires can start naturally by lightning. However, about 85% of wildfires are started by people either accidentally or on purpose (with t… | CN-W-human-ignition, CN-W-vulnerability |
| a1p6-369394 | picture | `docs/pedagogy/wildfire-model/PAGES.md:329` | Location of Southern California wildfires in December of 2017. *(not seen: The map; only its caption was read.)* | CN-W-wildland-vs-wildfire |
| a1p6-174417 | text | `docs/pedagogy/wildfire-model/PAGES.md:287` | Scientists use many different tools and models to monitor wildfires as they form and spread. Predicting where and when a wildfire could rea… | CN-W-models-as-tools, CN-W-hazard-impact-risk |
| a1p7-174418 | text | `docs/pedagogy/wildfire-model/PAGES.md:337` | You have now seen that there is an upward trend in the number of acres wildfires burn. Scientists agree! They have noticed this trend and a… | CN-W-real-data-trends |
| a1p7-369395 | video | `docs/pedagogy/wildfire-model/PAGES.md:345` | A wildfire burns on the side of a freeway running through Los Angeles. *(not seen: The video itself; only its caption and credit were read.)* | CN-W-wildfire-impacts, CN-W-wildland-vs-wildfire |
| a2p1-174419 | text | `docs/pedagogy/wildfire-model/PAGES.md:377` | Due to the many wildfires in the United States and beyond, people have become more aware of fire season, the time of the year when most wil… | CN-W-fire-season |
| a2p1-372277 | picture | `docs/pedagogy/wildfire-model/PAGES.md:387` | The monthly climatology of U.S. billion-dollar weather and climate disasters from 1980 to 2026, showing which months have the greater frequ… *(not seen: The chart; only its caption was read.)* | CN-W-fire-season |
| a2p1-369402 | picture | `docs/pedagogy/wildfire-model/PAGES.md:405` | On the morning of November 8, 2018, the Camp Fire erupted 90 miles north of Sacramento, California. By evening, the fast-moving fire had ch… *(not seen: The satellite picture; only its caption was read.)* | CN-W-wildfire-impacts |
| a2p1-174420 | text | `docs/pedagogy/wildfire-model/PAGES.md:393` | During the 2018 wildfire season, a wildfire in California called the Camp Fire started due to a spark from a broken power line (pictured to… | CN-W-human-ignition, CN-W-wildfire-impacts |
| a2p2-174421 | text | `docs/pedagogy/wildfire-model/PAGES.md:415` | Wildfires are a naturally occurring phenomenon that have been happening as long as there have been things to burn. People have been avoidin… | CN-W-fire-natural |
| a2p2-369407 | video | `docs/pedagogy/wildfire-model/PAGES.md:471` |  *(not seen: The video's content; read from the question beside it (369404), which asks for its three components.)* | CN-W-fire-triangle |
| a2p2-369406 | picture | `docs/pedagogy/wildfire-model/PAGES.md:475` | The Fire Triangle, showing the three components needed for fire. *(not seen: The diagram; only its caption and credit were read.)* | CN-W-fire-triangle |
| a2p2-q369404 | question prompt that carries information | `docs/pedagogy/wildfire-model/PAGES.md:427` | Watch the video. According to the video, what are the three components needed for a wildfire? | CN-W-fire-triangle |
| a2p2-q372278 | question prompt that carries information | `docs/pedagogy/wildfire-model/PAGES.md:437` | Which of the following can become fuel for a wildfire? Select all that apply. | CN-W-fire-triangle, CN-W-drought-index |
| a2p2-q371163 | question prompt that carries information | `docs/pedagogy/wildfire-model/PAGES.md:451` | Think about making a fire when you are camping or cooking outside. Which of the following are true about when a fire starts? Check all that… | CN-W-fire-triangle, CN-W-preheating |
| a2p3-174422 | text | `docs/pedagogy/wildfire-model/PAGES.md:483` | Wildfire behaviors depend on several environmental factors. One important factor is the level of drought an area is experiencing. A drought… | CN-W-drought-index |
| a2p3-372290 | picture | `docs/pedagogy/wildfire-model/PAGES.md:493` | Photo 1 shows dried vegetation on hills during a drought. Photo 2 shows green vegetation on hills in normal conditions. *(not seen: The photos; only their caption and credit were read.)* | CN-W-drought-index |
| a2p3-175359 | text | `docs/pedagogy/wildfire-model/PAGES.md:497` | The Wildfire Explorer is a model that allows you to simulate wildfires similar to what scientists do when they study wildfires. The model h… | CN-W-models-as-tools, CN-W-read-zones |
| a2p3-174906 | text | `docs/pedagogy/wildfire-model/PAGES.md:505` | Drought Investigation First, look at the photos above. Photo 1 shows mostly hills with dry vegetation. Photo 2 shows mostly hills with gree… | CN-W-read-zones, CN-W-drought-index |
| a2p3-372279 | picture | `docs/pedagogy/wildfire-model/PAGES.md:520` | Wildfire Explorer allows you to set up different environmental conditions in each zone so that you can compare wildfire spread! *(not seen: The instruction cartoon; only its caption was read.)* | CN-W-read-zones |
| a2p3-106053 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:540` | https://wildfire.concord.org/branch/master/index.html?preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAva… | ST-W-001, CN-W-read-zones |
| a2p4-176057 | text | `docs/pedagogy/wildfire-model/PAGES.md:568` | In the last investigation, you learned that drought can make wildfires spread faster. Often wildfire warnings are issued for regions where … | CN-W-drought-index, ST-W-006 |
| a2p4-174423 | text | `docs/pedagogy/wildfire-model/PAGES.md:574` | Wind Investigation Click Setup. Leave the zones as they are and click Next. Use the slider to change the wind speed. Rotate the arrow in th… | CN-W-wind-direction |
| a2p4-372287 | picture | `docs/pedagogy/wildfire-model/PAGES.md:592` | Change the wind direction and speed on the second page of the model Setup. The wind is the same for all zones in the Wildfire Explorer. *(not seen: The instruction cartoon; only its caption was read.)* | CN-W-wind-direction |
| a2p4-106054 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:606` | https://wildfire.concord.org/branch/master/index.html?preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=fa… | ST-W-006, CN-W-wind-direction |
| a2p4-174907 | text | `docs/pedagogy/wildfire-model/PAGES.md:608` | You might have noticed the Graph tab on the Wildfire Explorer. It shows you the number of acres burned in each zone. Here's a snapshot of t… | CN-W-read-acres-graph |
| a2p5-176059 | text | `docs/pedagogy/wildfire-model/PAGES.md:684` | Wind and drought are just some of the factors that affect how fast wildfires can spread. Where a wildfire starts can also influence the spr… | CN-W-read-terrain |
| a2p5-174424 | text | `docs/pedagogy/wildfire-model/PAGES.md:690` | Mountain Investigation In Zone 1, place a spark at the bottom of a mountain. In Zone 2, place a spark at the top of a mountain. Start the m… | CN-W-read-terrain |
| a2p5-372288 | picture | `docs/pedagogy/wildfire-model/PAGES.md:700` | Click on the landscape to zoom in, rotate, or tilt it to see the elevation in the mountains. *(not seen: The instruction cartoon; only its caption was read.)* | CN-W-read-terrain |
| a2p5-106055 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:714` | https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZoneFixedTerrain&helitackAvailable=false&fireLineAvailable=false&sh… | ST-W-011, CN-W-read-terrain |
| a2p6-174425 | text | `docs/pedagogy/wildfire-model/PAGES.md:744` | On the previous page, you watched wildfire spread quickly in mountainous terrain. Watch the video below of a matchstick experiment. Note th… | CN-W-preheating |
| a2p6-369424 | video | `docs/pedagogy/wildfire-model/PAGES.md:756` | Matchstick experiment. *(not seen: The video; only its caption, credit and the page text were read.)* | CN-W-preheating |
| a2p7-369428 | video | `docs/pedagogy/wildfire-model/PAGES.md:820` | Animation of the Camp Fire. *(not seen: The animation; only its caption and the page text were read.)* | CN-W-camp-fire-case |
| a2p7-174426 | text | `docs/pedagogy/wildfire-model/PAGES.md:824` | In this activity, you have learned how the drought level, wind, and terrain affects wildfire spread. Using what you now know, examine the a… | CN-W-camp-fire-case, K-LP-W-C4 |
| a2p8-176901 | text | `docs/pedagogy/wildfire-model/PAGES.md:884` |  | none: an empty text block |
| a3p1-174427 | text | `docs/pedagogy/wildfire-model/PAGES.md:918` | Wildfires now make news throughout the year and are happening all over the world. News stories often show enormous fires and firefighters w… | CN-W-real-data-trends |
| a3p1-372399 | picture | `docs/pedagogy/wildfire-model/PAGES.md:936` |  *(not seen: The graph (no caption); what it shows is read from the page text.)* | CN-W-real-data-trends |
| a3p1-372400 | picture | `docs/pedagogy/wildfire-model/PAGES.md:940` |  *(not seen: The graph (no caption); what it shows is read from the page text.)* | CN-W-real-data-trends |
| a3p2-174428 | text | `docs/pedagogy/wildfire-model/PAGES.md:998` | In the previous activity, you learned that drought, terrain, and wind affect how wildfires spread. There are more factors that can impact w… | CN-W-vegetation-fuel-properties |
| a3p2-371164 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1004` | Examples of three types of vegetation. *(not seen: The photos; only their caption and credit were read.)* | CN-W-vegetation-fuel-properties |
| a3p2-175360 | text | `docs/pedagogy/wildfire-model/PAGES.md:1008` | Use the Wildfire Explorer to investigate how vegetation can affect wildfire spread! Vegetation Investigation In this version of the model, … | CN-W-read-zones |
| a3p2-372777 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1024` |  *(not seen: The instruction cartoon (no caption); inferred from its place beside the instructions.)* | CN-W-read-zones |
| a3p2-106056 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:1038` | https://wildfire.concord.org/branch/master/index.html?preset=threeGreenZonePlains&helitackAvailable=false&fireLineAvailable=false&showBurnI… | ST-W-016 |
| a3p3-174429 | text | `docs/pedagogy/wildfire-model/PAGES.md:1090` | In Activity 1, you learned that in the early 1900s, the U.S. Forest Service started the practice of fire suppression, which is putting out … | CN-W-fire-suppression |
| a3p3-369441 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1098` | Left photo: A forest that has had small fires in the past. Right photo: A forest where wildfires have been suppressed (put out right away). *(not seen: The photos; only their caption and credit were read.)* | CN-W-fire-suppression |
| a3p3-176060 | text | `docs/pedagogy/wildfire-model/PAGES.md:1128` | In this investigation, you will compare the spread of wildfire in a forest with suppression to a forest that might have had small fires in … | CN-W-fire-suppression |
| a3p3-174909 | text | `docs/pedagogy/wildfire-model/PAGES.md:1134` | Fire Supression Investigation 1. Set up one zone to Forest with Suppression and the other zone to regular Forest. 2. Add a Spark to each zo… | CN-W-read-acres-graph |
| a3p3-372778 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1144` |  *(not seen: The instruction cartoon (no caption); inferred.)* | CN-W-read-zones |
| a3p3-106057 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:1158` | https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=… | ST-W-021 |
| a3p4-174431 | text | `docs/pedagogy/wildfire-model/PAGES.md:1206` | You have learned so much about wildfires! Vegetation, drought, wind, and terrain all impact how quickly wildfires spread. Another important… | CN-W-fire-intensity |
| a3p4-372776 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1222` | The table shows the characteristics of each type of vegetation in the Wildfire Explorer. *(not seen: The table image; only its caption was read.)* | CN-W-vegetation-fuel-properties |
| a3p4-371198 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1218` | Four photographs showing landscapes with grass, shrub, forest, and forest with suppression. *(not seen: The photos; only their caption and credit were read.)* | CN-W-vegetation-fuel-properties |
| a3p4-176061 | text | `docs/pedagogy/wildfire-model/PAGES.md:1254` | Now is your chance to experiment with different types of fuel to see which type of fuel burns the most and least intensely. The Wildfire Ex… | CN-W-burn-index |
| a3p4-175074 | text | `docs/pedagogy/wildfire-model/PAGES.md:1260` | Fire Intesity Investigation 1. Run the model using various settings to experiment with Fire Intensity. 2. Pause the model and Zoom into the… | CN-W-burn-index |
| a3p4-372779 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1270` |  *(not seen: The instruction cartoon (no caption); inferred.)* | CN-W-burn-index |
| a3p4-106058 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:1280` | https://wildfire.concord.org/branch/master/index.html?preset=shrubThreeZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=t… | ST-W-024, CN-W-burn-index |
| a3p5-371194 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1310` | Low intensity fire in California pine forest. *(not seen: The photo; only its caption was read.)* | CN-W-prescribed-burns, CN-W-fire-intensity |
| a3p5-174432 | text | `docs/pedagogy/wildfire-model/PAGES.md:1314` | When fires are more intense, they burn at much higher temperatures. Wildfires that burn in forests that have experienced 100 years of wildf… | CN-W-fire-intensity, CN-W-prescribed-burns |
| a3p5-176062 | text | `docs/pedagogy/wildfire-model/PAGES.md:1326` | Use the Wildfire Explorer to investigate whether trees can survive after a wildfire. Compare Forest to Forest with Supression in this 2 zon… | ST-W-028 |
| a3p5-175072 | text | `docs/pedagogy/wildfire-model/PAGES.md:1332` | Tree Survival Investigation 1. Set one zone to Forest with Suppression. Set the other zone to Forest. 2. Place a Spark in each zone and Sta… | ST-W-028 |
| a3p5-372780 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1342` |  *(not seen: The instruction cartoon (no caption); inferred.)* | CN-W-read-zones |
| a3p5-106059 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:1350` | https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=… | ST-W-028 |
| a3p6-174433 | text | `docs/pedagogy/wildfire-model/PAGES.md:1392` | With the Wildfire Explorer, you see a top down view of how wildfires spread in forests with and without fire suppression. You might be wond… | CN-W-model-limits, CN-W-ground-crown-fire |
| a3p6-369456 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1406` | A ground fire remains on the ground if there are no ladder fuels to help it up into the large tree crowns. *(not seen: The graphic; only its caption and credit were read.)* | CN-W-ground-crown-fire |
| a3p6-369457 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1410` | A ground fire reaches up into the tree crowns if there is large debris and mid-sized vegetation to help it burn higher. *(not seen: The graphic; only its caption and credit were read.)* | CN-W-ground-crown-fire |
| a3p7-174434 | text | `docs/pedagogy/wildfire-model/PAGES.md:1450` | Fire suppression was originally intended to help protect people's homes, businesses, and the growing need for trees for lumber as the popul… | CN-W-fire-suppression |
| a3p7-369460 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1496` | In a forest that has experienced fire suppression in the past, a fire rages in a forest where flames reach from the ground to the tops of p… *(not seen: The photo; only its caption and credit were read.)* | CN-W-ground-crown-fire, CN-W-fire-suppression |
| a3p7-369464 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1500` | A firefighter treating an area in Washington State with a prescribed fire to improve and restore ecosystem health, as well as reduce the ri… *(not seen: The photo; only its caption was read.)* | CN-W-prescribed-burns |
| a3p7-174435 | text | `docs/pedagogy/wildfire-model/PAGES.md:1474` | More recently, firefighters have started to use controlled, or prescribed burns, to clear out dead debris on the forest floor as shown in t… | CN-W-prescribed-burns |
| a4p1-174437 | text | `docs/pedagogy/wildfire-model/PAGES.md:1544` | Wildfires become hazards for people when they spread into places where they live because they can cause injuries, loss of life, and damage … | CN-W-hazard-impact-risk, CN-W-models-as-tools |
| a4p1-175884 | text | `docs/pedagogy/wildfire-model/PAGES.md:1552` | Risk Investigation In this investigation, you will NOT change the model setup*. 1. Observe the starting conditions of the model. All towns … | CN-W-town-markers, CN-W-wind-direction |
| a4p1-106443 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:1588` | https://wildfire.concord.org/branch/master/index.html?preset=defaultTwoZoneFixedTerrain&windSpeed=2&windDirection=270.5&sparks=[[74500,3442… | ST-W-031, ST-W-033, CN-W-town-markers |
| a4p2-174438 | text | `docs/pedagogy/wildfire-model/PAGES.md:1652` | Knowing where wildfires will spread can be difficult. On this page, you will explore two different weather situations that can make estimat… | CN-W-forecast-weather |
| a4p2-175369 | text | `docs/pedagogy/wildfire-model/PAGES.md:1656` |  | none: an empty text block |
| a4p2-371843 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1662` |  *(not seen: The case map (no caption); inferred from the page text.)* | CN-W-forecast-weather |
| a4p2-175372 | text | `docs/pedagogy/wildfire-model/PAGES.md:1666` | Hillsboro Rolling Rock Sunrise Terrain Foothills Foothills Foothills Drought Medium Mild Mild Vegetation Grass Shrub Shrub | CN-W-forecast-weather |
| a4p2-175371 | text | `docs/pedagogy/wildfire-model/PAGES.md:1689` | The winds are blowing from north to south. The thunder storm with lightning is moving across the region marked by the yellow circle (see ma… | CN-W-forecast-weather |
| a4p2-175370 | text | `docs/pedagogy/wildfire-model/PAGES.md:1715` |  | none: an empty text block |
| a4p2-371849 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1725` |  *(not seen: The case map (no caption); inferred from the page text.)* | CN-W-forecast-weather |
| a4p2-175373 | text | `docs/pedagogy/wildfire-model/PAGES.md:1729` | The town conditions are the same as for Case 1. A wildfire is burning in the area shown in the map. The fire started where the spark is loc… | CN-W-forecast-weather |
| a4p3-174439 | text | `docs/pedagogy/wildfire-model/PAGES.md:1767` | Wildfires can start naturally or by people being careless. Either way, once it starts, there is a risk that it will bring severe hazards to… | CN-W-smoke-hazard, CN-W-wildfire-impacts, CN-W-human-ignition |
| a4p3-369484 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1813` | Image of the Witch Fire burning in California on the night of October 21, 2007. *(not seen: The photo; only its caption and credit were read.)* | CN-W-wildfire-impacts |
| a4p3-369485 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1817` | May 11, 2000 smoke plume from the Cerro Grande Fire. Smoke from central New Mexico traveled all the way to Texas and Oklahoma. *(not seen: The satellite picture; only its caption and credit were read.)* | CN-W-smoke-hazard |
| a4p4-174440 | text | `docs/pedagogy/wildfire-model/PAGES.md:1827` | Many wildfires are too intense and too large to be easily put out, so instead firefighters work to contain the fire. A fire is 100% contain… | CN-W-containment |
| a4p4-369492 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1837` | Left: Firefighters dig a fire line to remove vegetation and contain a fire. Right: Helicopter drops water on a wildfire. *(not seen: The photos; only their caption and credit were read.)* | CN-W-containment |
| a4p4-174441 | text | `docs/pedagogy/wildfire-model/PAGES.md:1841` | In the Wildfire Explorer below, you will use helitacks and firelines to try to stop, slow, or redirect the fire. Run the model several time… | CN-W-tool-limits |
| a4p4-372824 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1855` |  *(not seen: The instruction cartoon (no caption); inferred.)* | CN-W-tool-limits |
| a4p4-106061 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:1881` | https://wildfire.concord.org/branch/master/index.html?preset=townsThreeZone&windSpeed=4&windDirection=100&sparks=[[50000,40000],[50000,4000… | ST-W-036, ST-W-037 |
| a4p5-174442 | text | `docs/pedagogy/wildfire-model/PAGES.md:1941` | Firefighters work day and night to contain the spread of wildfires, especially when wildfires burn near communities. Individuals can take s… | CN-W-defensible-space |
| a4p5-369495 | picture | `docs/pedagogy/wildfire-model/PAGES.md:1973` | To make a home less susceptible to wildfire, experts suggest creating a "defensible zone" around the house. This involves removing dead tre… *(not seen: The graphic; only its caption and credit were read.)* | CN-W-defensible-space |
| a4p6-176063 | text | `docs/pedagogy/wildfire-model/PAGES.md:1981` | Building firelines and using helitacks are important ways to fight wildfires, but they take time and cost a lot of money. Because of this, … | CN-W-containment, CN-W-models-as-tools |
| a4p6-174443 | text | `docs/pedagogy/wildfire-model/PAGES.md:1987` | Concord Wildfire Investigation 1. Run the model to see which towns the wildfire will reach. 2. Run the model again using firelines and heli… | CN-W-town-markers |
| a4p6-106062 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:2005` | https://wildfire.concord.org/branch/master/index.html?preset=dryTownsThreeZone&sparks=[[35000,31000],[35000,31000],[35000,31000]]&windSpeed… | ST-W-041 |
| a5p1-174444 | text | `docs/pedagogy/wildfire-model/PAGES.md:2087` | Scientists have been tracking changes in the global climate for many years. They have found that temperatures have been rising over the pas… | CN-W-climate-warming-drought |
| a5p1-369502 | picture | `docs/pedagogy/wildfire-model/PAGES.md:2097` | Average change in summer temperatures since 1970 (F) from coldest (darkest blue) to warmest (darkest red). *(not seen: The map; only its caption was read.)* | CN-W-climate-warming-drought |
| a5p1-369503 | picture | `docs/pedagogy/wildfire-model/PAGES.md:2101` | Drought in June, 2021. *(not seen: The map; only its caption was read.)* | CN-W-climate-warming-drought |
| a5p1-174445 | text | `docs/pedagogy/wildfire-model/PAGES.md:2137` | In this activity, you will investigate how rising temperatures and other climate factors may affect wildfires in the future. At the end of … | K-LP-W-C8 |
| a5p2-174446 | text | `docs/pedagogy/wildfire-model/PAGES.md:2157` | The map below shows areas where scientists project an increase in the number of weeks in which environmental conditions could produce very … | CN-W-climate-warming-drought |
| a5p2-369513 | picture | `docs/pedagogy/wildfire-model/PAGES.md:2177` | Projected increase of large wildfires in the future (2041-2070) compared to the recent past (1971-2000). The darkest shades of red indicate… *(not seen: The map; only its caption was read.)* | CN-W-climate-warming-drought |
| a5p3-174451 | text | `docs/pedagogy/wildfire-model/PAGES.md:2193` | Depending on where people live and environmental conditions, wildfire risks and impacts will change over the next 100 years. As towns and c… | CN-W-wui-growth, CN-W-fire-triangle |
| a5p3-369532 | picture | `docs/pedagogy/wildfire-model/PAGES.md:2207` | Fire risk around Santa Fe, New Mexico. The redder the area, the higher the risk of wildfire. *(not seen: The map; only its caption was read.)* | CN-W-wui-growth |
| a5p3-369533 | picture | `docs/pedagogy/wildfire-model/PAGES.md:2227` | Change average summer temperature in the Santa Fe area from 1970 to 2025. *(not seen: The graph; only its caption was read.)* | CN-W-climate-warming-drought |
| a5p4-174447 | text | `docs/pedagogy/wildfire-model/PAGES.md:2243` | According to a report from NASA, "As the planet warms, hotter weather, earlier melting of winter snow, warmer nighttime temperatures, and d… | CN-W-climate-warming-drought, CN-W-fire-suppression |
| a5p4-369515 | video | `docs/pedagogy/wildfire-model/PAGES.md:2257` | A Drier Future Sets the Stage for More Wildfires *(not seen: The video; only its caption, credit and the next page's text were read.)* | CN-W-climate-warming-drought, CN-W-models-as-tools |
| a5p5-174448 | text | `docs/pedagogy/wildfire-model/PAGES.md:2285` | The video on the previous page suggested that models, such as the Wildfire Explorer, can be helpful for thinking about how wildfires might … | CN-W-models-as-tools, ST-W-044 |
| a5p5-175998 | text | `docs/pedagogy/wildfire-model/PAGES.md:2291` | Future Investigation Set all the zones to the new drought setting: Severe Drought. Place one spark anywhere you want. Run the model once wi… | ST-W-044 |
| a5p5-106063 | simulation placement | `docs/pedagogy/wildfire-model/PAGES.md:2305` | https://wildfire.concord.org/branch/master/index.html?preset=fiveTownsThreeZone&severeDroughtAvailable&windSpeed=2&windDirection=165&showBu… | ST-W-044, ST-W-045 |
| a5p6-174450 | text | `docs/pedagogy/wildfire-model/PAGES.md:2363` | The process of plants and trees growing back after a wildfire is called forest succession. The graphic below shows the process of typical f… | CN-W-forest-succession |
| a5p6-369524 | picture | `docs/pedagogy/wildfire-model/PAGES.md:2377` | The 8 stages of secondary forest succession. *(not seen: The graphic; only its caption was read.)* | CN-W-forest-succession |
| a5p6-175885 | text | `docs/pedagogy/wildfire-model/PAGES.md:2381` | Stages of Forest Succession After a Wildfire 1. A healthy forest grows with grasses, shrubs, and trees. 2. A wildfire burns through the for… | CN-W-forest-succession |
| a5p7-174449 | text | `docs/pedagogy/wildfire-model/PAGES.md:2425` | Wildfires burn almost everything in their path. People and their communities are not the only ones at risk of wildfire. Entire forests can … | CN-W-forest-succession, CN-W-wildfire-impacts |
| a5p7-369522 | picture | `docs/pedagogy/wildfire-model/PAGES.md:2461` | Burned ground in California. *(not seen: The photo; only its caption and credit were read.)* | CN-W-wildfire-impacts |
| a5p7-369523 | picture | `docs/pedagogy/wildfire-model/PAGES.md:2465` | A forest patch on the way to recovery after a forest fire. *(not seen: The photo; only its caption was read.)* | CN-W-forest-succession |
| a5p7-175886 | text | `docs/pedagogy/wildfire-model/PAGES.md:2477` | Congratulations! You have completed the Wildfire Module. Understanding wildfire science is important! We hope this module inspires you to s… | none: the closing congratulations |

### Part 1b. Teacher Edition window shades
| Id | Kind | At | Concepts |
|---|---|---|---|
| a1p2-te26776 | teacher tip (framing) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:20` | K-LP-W-C8, CN-W-climate-warming-drought, CN-W-wildland-vs-wildfire |
| a1p2-te26778 | teacher tip (teacherTip) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:54` | none: classroom tool (the class dashboard) |
| a1p3-te26783 | teacher tip (teacherTip) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:117` | none: pedagogy (incomplete answers are expected) |
| a1p5-te26789 | teacher tip (theoryAndBackground) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:178` | CN-W-real-data-trends, K-LP-W-C2 |
| a1p6-te26794 | teacher tip (teacherTip) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:225` | CN-W-wildland-vs-wildfire, CN-W-fire-natural |
| a1p7-te26796 | teacher tip (theoryAndBackground) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:246` | CN-W-hazard-impact-risk, CN-W-smoke-hazard, CN-W-wildfire-impacts |
| a1p7-te26797 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:256` | CN-W-vulnerability |
| a2p1-te26802 | teacher tip (framing) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:312` | CN-W-fire-triangle, CN-W-drought-index, CN-W-read-terrain |
| a2p1-te26805 | teacher tip (teacherTip) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:342` | none: classroom tool (the class dashboard) |
| a2p2-te26807 | teacher tip (theoryAndBackground) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:384` | CN-W-fire-triangle |
| a2p2-te26810 | teacher tip (diggingDeeper) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:416` | CN-W-vegetation-fuel-properties |
| a2p3-te28732 | teacher tip (howToUse) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:433` | none: how to use the Hazbot Analysis button and the CER questions |
| a2p6-te26833 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:730` | CN-W-preheating |
| a2p7-te26835 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:777` | CN-W-camp-fire-case |
| a3p1-te26839 | teacher tip (framing) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:831` | CN-W-fire-suppression, CN-W-vegetation-fuel-properties |
| a3p2-te26845 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:892` | none: talk moves and a public list of ideas |
| a3p3-te26852 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:972` | CN-W-human-ignition, CN-W-fire-suppression, CN-W-prescribed-burns, CN-W-wui-growth, CN-W-climate-warming-drought |
| a3p4-te26856 | teacher tip (theoryAndBackground) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1006` | CN-W-fire-intensity, CN-W-vegetation-fuel-properties |
| a3p4-te27673 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1115` | CN-W-fire-suppression, CN-W-fire-intensity |
| a3p6-te26873 | teacher tip (diggingDeeper) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1240` | CN-W-ground-crown-fire |
| a4p1-te27806 | teacher tip (theoryAndBackground) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1305` | K-LP-W-C2, K-LP-W-C3, K-LP-W-C6, K-LP-W-C7 |
| a4p1-te26881 | teacher tip (framing) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1314` | CN-W-hazard-impact-risk, CN-W-models-as-tools |
| a4p1-te26882 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1321` | CN-W-smoke-hazard, CN-W-wildland-vs-wildfire |
| a4p4-te26905 | teacher tip (teacherTip) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1541` | CN-W-containment, CN-W-tool-limits |
| a4p6-te26912 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1763` | CN-W-wildfire-impacts, CN-W-smoke-hazard |
| a5p1-te26916 | teacher tip (framing) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1796` | CN-W-climate-warming-drought |
| a5p4-te28236 | teacher tip (theoryAndBackground) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1935` | CN-W-climate-warming-drought |
| a5p5-te26932 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:2047` | CN-W-defensible-space, K-LP-W-C7 |
| a5p6-te26942 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:2106` | CN-W-forest-succession, CN-W-prescribed-burns, CN-W-climate-warming-drought |
| a5p7-te26936 | teacher tip (theoryAndBackground) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:2147` | CN-W-climate-warming-drought, CN-W-prescribed-burns, CN-W-forest-succession |
| a5p7-te26948 | teacher tip (discussionPoints) | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:2183` | K-LP-W-C8 |

### Part 1c. Pictures and videos, with licence status
| Id | Kind | File | Caption | Credit | Licence |
|---|---|---|---|---|---|
| a1p2-369375 | video | `wildfire-1.mp4` | Wildfires endanger homes on the side of a mountain. (Table Mountain, Cape Town, South Afr… | MartinHarvey, 2015, iStock video ID: 478017946 | licence not established |
| a1p3-369378 | picture | `Fire_scars_in_Pinus_ponderosa_crosscut.jpg` | This is a crosscut of a 357 year-old Pinus ponderosa tree, with dates showing when the tr… | By Chris Schnepf, University of Idaho - This image is Image Number 1171013 at Forestry Images, a source for forest health, natural resources and silviculture images operated by The Bugwood Network at the University of Georgia and the USDA Forest Service., CC BY 3.0 us.  https://commons.wikimedia.org/w/index.php?curid=2686208 | licence stated by the source credit (CC BY 3.0 us); not checked (offline) |
| a1p3-369379 | picture | `Mariposa_Grove_Sequoia-med.jpeg` | Giant Sequoia Tree | Alex Demas, USGS https://www.usgs.gov/media/images/giant-sequoia-tree | licence not established |
| a1p4-369383 | picture | `Wallace_Idaho_1910_fire.jpg` | Wallace, Idaho was destroyed by wildfire in 1910. Here, the city is being rebuilt in 1915. | National Photo Company - U.S. Library of Congress http://hdl.loc.gov/loc.pnp/cph.3c00916 | licence not established |
| a1p5-369389 | picture | `westernunitedstates.png` | The states included in the western United States. | Trudi Lord/chatGPT | licence not established |
| a1p5-369390 | picture | `fires-southwest.png` | The number of acres burned by wildfires in the Southwestern United States every year from… | National Interagency Fire Center https://idahoforests.org/content-item/fire/ | licence not established |
| a1p6-369394 | picture | `dec-2017-CAfires.png` | Location of Southern California wildfires in December of 2017. | https://en.wikipedia.org/wiki/2017_California_wildfires | licence not established |
| a1p7-369395 | video | `wildfire2a.mp4` | A wildfire burns on the side of a freeway running through Los Angeles. | Forrestbro, 2016, iStock Video ID: 578510658 | licence not established |
| a2p1-372277 | picture | `bdd-climatology.png` | The monthly climatology of U.S. billion-dollar weather and climate disasters from 1980 to… | https://www.climatecentral.org/climate-services/billion-dollar-disasters/climatology | licence not established |
| a2p1-369402 | picture | `CampFire.jpg` | On the morning of November 8, 2018, the Camp Fire erupted 90 miles north of Sacramento, C… | https://en.wikipedia.org/wiki/Camp_Fire_(2018)#/media/File:Camp_Fire_oli_2018312_Landsat.jpg | licence not established |
| a2p2-369407 | video | `842163_CL101_007_WILDFIRES_V03.mp4` | (none) | NG Digital Studio | licence not established |
| a2p2-369406 | picture | `FireTriangle.png` | The Fire Triangle, showing the three components needed for fire. | Wikipedia Commons | licence not established |
| a2p3-372290 | picture | `DryandRainySeasons2.png` | Photo 1 shows dried vegetation on hills during a drought. Photo 2 shows green vegetation … | Left: Bureau of Land Management (Spring Basin Wilderness area, Oregon), Right: lya Grigorik (Morro Bay) | licence not established |
| a2p3-372279 | picture | `WF-Cartoon-1-B.png` | Wildfire Explorer allows you to set up different environmental conditions in each zone so… | (none) | licence not established |
| a2p4-372287 | picture | `WF-Cartoon-2.png` | Change the wind direction and speed on the second page of the model Setup. The wind is th… | (none) | licence not established |
| a2p5-372288 | picture | `WF-Cartoon-25.png` | Click on the landscape to zoom in, rotate, or tilt it to see the elevation in the mountai… | (none) | licence not established |
| a2p6-369424 | video | `Matchstick-slope.mp4` | Matchstick experiment. | Fire Research Management and Exchange System (FRAMES.gov) | licence not established |
| a2p7-369428 | video | `CampFire_AMPM.mp4` | Animation of the Camp Fire. | NCAR and UCAR Science | licence not established |
| a3p1-372399 | picture | `Number-of-fires.png` | (none) | (none) | licence not established |
| a3p1-372400 | picture | `Number-of-Acres.png` | (none) | (none) | licence not established |
| a3p2-371164 | picture | `grass-shrubs-forest.png` | Examples of three types of vegetation. | https://www.freepik.com/ | licence not established |
| a3p2-372777 | picture | `WF-Cartoon-3.png` | (none) | (none) | licence not established |
| a3p3-369441 | picture | `2typesofforest.png` | Left photo: A forest that has had small fires in the past. Right photo: A forest where wi… | Freepik (https://www.freepik.com/) and Ruth Ann Grissom (https://ui.charlotte.edu/) | licence not established |
| a3p3-372778 | picture | `WF-Cartoon-4.png` | (none) | (none) | licence not established |
| a3p4-372776 | picture | `FuelsTable.png` | The table shows the characteristics of each type of vegetation in the Wildfire Explorer. | (none) | licence not established |
| a3p4-371198 | picture | `4typesofveg.png` | Four photographs showing landscapes with grass, shrub, forest, and forest with suppressio… | Freepik (https://www.freepik.com/) and Ruth Ann Grissom (https://ui.charlotte.edu/) | licence not established |
| a3p4-372779 | picture | `WF-Cartoon-5.png` | (none) | (none) | licence not established |
| a3p5-371194 | picture | `fireSeason2022-RodgersFire.jpg` | Low intensity fire in California pine forest. | https://sierranevada.ca.gov/2022-fire-season-a-break-from-fire-smoke-but-not-from-risk/ | licence not established |
| a3p5-372780 | picture | `WF-Cartoon-6.png` | (none) | (none) | licence not established |
| a3p6-369456 | picture | `notintensefire_graphic.png` | A ground fire remains on the ground if there are no ladder fuels to help it up into the l… | U.S. Forest Service/Adam Cole, Nelson Hsu, NPR https://www.northcountrypublicradio.org/news/npr/206691725/once-resilient-trees-in-the-west-now-more-vulnerable-to-fires | licence not established |
| a3p6-369457 | picture | `intensefire_graphic.png` | A ground fire reaches up into the tree crowns if there is large debris and mid-sized vege… | U.S. Forest Service/Adam Cole, Nelson Hsu, NPR https://www.northcountrypublicradio.org/news/npr/206691725/once-resilient-trees-in-the-west-now-more-vulnerable-to-fires | licence not established |
| a3p7-369460 | picture | `veryintensefirephoto.png` | In a forest that has experienced fire suppression in the past, a fire rages in a forest w… | Mike McMillan, USFS https://www.nationalforests.org/blog/what-happens-to-wildlife-during-a-wildfire | licence not established |
| a3p7-369464 | picture | `USFWS_Resilient_Landscapes_17223539378.jpeg` | A firefighter treating an area in Washington State with a prescribed fire to improve and … | https://commons.wikimedia.org/wiki/File:USFWS_Resilient_Landscapes_(17223539378).jpg | licence not established |
| a4p2-371843 | picture | `Wildfire43.png` | (none) | (none) | licence not established |
| a4p2-371849 | picture | `Wildfire43b.png` | (none) | (none) | licence not established |
| a4p3-369484 | picture | `Witch_Creek_Fire_at_night.jpg` | Image of the Witch Fire burning in California on the night of October 21, 2007. | Wikipedia Commons https://commons.wikimedia.org/wiki/File:Witch_Creek_Fire_at_night.jpg | licence not established |
| a4p3-369485 | picture | `WildfireSmoke.png` | May 11, 2000 smoke plume from the Cerro Grande Fire. Smoke from central New Mexico travel… | NOAA (National Oceanic and Atmospheric Administration) | licence not established |
| a4p4-369492 | picture | `firefighting3.png` | Left: Firefighters dig a fire line to remove vegetation and contain a fire. Right: Helico… | National Geographic | licence not established |
| a4p4-372824 | picture | `WF-Cartoon-44.png` | (none) | (none) | licence not established |
| a4p5-369495 | picture | `DefensibleSpace.png` | To make a home less susceptible to wildfire, experts suggest creating a "defensible zone"… | California Fire Resources | licence not established |
| a5p1-369502 | picture | `2021SummerPackage_Map_en_notitle_lg.png` | Average change in summer temperatures since 1970 (F) from coldest (darkest blue) to warme… | https://medialibrary.climatecentral.org/resources/2021-summer-package | licence not established |
| a5p1-369503 | picture | `usdroughtmonitor-weekly-ndmc--1000x704--2021-06-15.png` | Drought in June, 2021. | climate.gov https://www.climate.gov/news-features/event-tracker/record-breaking-june-2021-heatwave-impacts-us-west | licence not established |
| a5p2-369513 | picture | `FutureVeryLargeFires_620.png` | Projected increase of large wildfires in the future (2041-2070) compared to the recent pa… | https://www.climate.gov/news-features/featured-images/risk-very-large-fires-could-increase-sixfold-mid-century-us | licence not established |
| a5p3-369532 | picture | `santaferisk.png` | Fire risk around Santa Fe, New Mexico. The redder the area, the higher the risk of wildfi… | https://www.corelogic.com/downloadable-docs/wildfire-report_0919-01-screen.pdf | licence not established |
| a5p3-369533 | picture | `2026SummerPackage_AvgT_local_albuquerque_en_title_lg.jpg` | Change average summer temperature in the Santa Fe area from 1970 to 2025. | https://www.climatecentral.org/graphic/summer-package?location=Albuquerque+%E2%80%A2+Santa+Fe&graphicSet=Average+Summer+Temperature | licence not established |
| a5p4-369515 | video | `DroughtsFires_V2.mp4` | A Drier Future Sets the Stage for More Wildfires | NASA, Goddard Media Studios | licence not established |
| a5p6-369524 | picture | `Secondary_SuccessionFire.png` | The 8 stages of secondary forest succession. | https://en.wikipedia.org/wiki/Secondary_succession#/media/File:Secondary_Succession.png | licence not established |
| a5p7-369522 | picture | `BurnedGround.jpg` | Burned ground in California. | FEMA | licence not established |
| a5p7-369523 | picture | `Fire Succession.jpg` | A forest patch on the way to recovery after a forest fire. | https://www.nature.com/scitable/knowledge/library/the-ecology-of-fire-13259892/ | licence not established |

### Part 2. Nodes: candidate (not in our store)
| Id | What | Strand | Class | Needs / basis |
|---|---|---|---|---|
| CN-W-fire-natural | Wildfires are natural: they have burned for thousands of years, and some plants and animals need them | X | O-critical | `docs/pedagogy/wildfire-model/PAGES.md:147`, `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:233` |
| CN-W-human-ignition | Most wildfires (about 85%) are started by people, by accident or on purpose; lightning starts the rest | X | O-critical | `docs/pedagogy/wildfire-model/PAGES.md:279`, `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:979` |
| CN-W-wildland-vs-wildfire | A wildland fire is a natural event; it becomes a hazard (a wildfire) when it threatens people, homes or health | X | O-critical | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:227`, `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:231` |
| CN-W-model-limits | What the Wildfire Explorer leaves out (smoke, damage, the forest floor, changing winds), so a run is a guide, not a prediction | X | O-critical | `docs/pedagogy/wildfire-model/PAGES.md:1394`, `docs/research/pedagogy/3-publications.md:605` |
| CN-W-models-as-tools | Scientists use models to monitor fires and to predict where a fire may reach | X | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:289` |
| CN-W-real-data-trends | Real data: acres burned and number of fires per year, read as trends | X | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:926` |
| CN-W-fire-season | Fire season: most wildfires happen from summer into late fall | X | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:379` |
| CN-W-camp-fire-case | A real case (the 2018 Camp Fire) where dryness, wind and terrain combined | X | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:826` |
| CN-W-forecast-weather | Forecasting risk is uncertain because weather changes: lightning, a wind that shifts | X | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:1739`, `docs/research/pedagogy/12-presets.md:597` |
| CN-W-fire-triangle | The Fire Triangle: a fire needs heat, fuel and oxygen | F | O-critical | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:386`, `docs/pedagogy/wildfire-model/PAGES.md:431` |
| CN-W-preheating | Why fire runs uphill: flames below heat and dry the fuel above | F | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:750` |
| CN-W-wind-embers | Wind pushes the fire forward and can carry embers ahead of it | F | O-enriching | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:606`, `docs/research/pedagogy/12-presets.md:619` |
| CN-W-fire-suppression | Fire suppression: since the early 1900s every wildfire was put out quickly, so dead fuel piled up | U | O-critical | `docs/pedagogy/wildfire-model/PAGES.md:217`, `docs/pedagogy/wildfire-model/PAGES.md:1094` |
| CN-W-vegetation-fuel-properties | What the vegetation types differ in (fuel amount, spacing, moisture), as the module's fuels table gives them | U | R | `docs/pedagogy/wildfire-model/PAGES.md:1222` |
| CN-W-fire-intensity | Fire intensity is the heat a fire gives off, which is not the same as how fast it spreads | U | S+ | `docs/pedagogy/wildfire-model/PAGES.md:1210`, `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1008` |
| CN-W-ground-crown-fire | Ground fires and crown fires: ladder fuels let a fire climb into the tree tops | U | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:1394` |
| CN-W-prescribed-burns | Prescribed (controlled) burns: small fires set on purpose to remove dead fuel | U | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:1478` |
| CN-W-hazard-impact-risk | Hazard, impact, risk: a hazard can harm; an impact is its outcome; risk is how likely a hazard is to cause a given impact | K | O-critical | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:250`, `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:254`, `docs/pedagogy/wildfire-model/PAGES.md:1546` |
| CN-W-smoke-hazard | Smoke is a wildfire hazard: gases and fine particles that travel far and harm breathing | K | O-critical | `docs/pedagogy/wildfire-model/PAGES.md:1773`, `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1323`, `docs/pedagogy/review/reveal-wildfire.md:43` |
| CN-W-wildfire-impacts | What wildfires do: burn homes, buildings, roads and forests; injure and kill | K | O-critical | `docs/pedagogy/wildfire-model/PAGES.md:1771`, `docs/research/pedagogy/12-presets.md:641` |
| CN-W-vulnerability | Some people are more at risk: older, sick or low-income people find it harder to prepare or evacuate | K | O-critical | `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:262`, `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:217` |
| CN-W-containment | Containment: firefighters stop a fire spreading with firelines (cleared strips) and helitacks (water from the air) | M | O-critical | `docs/pedagogy/wildfire-model/PAGES.md:1829`, `docs/pedagogy/wildfire-model/PAGES.md:1833`, `docs/pedagogy/wildfire-model/PAGES.md:1835` |
| CN-W-defensible-space | Defensible space: clearing fuel around a home | M | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:1945` |
| CN-W-climate-warming-drought | Temperatures are rising and heat often comes with drought, so conditions for very large fires are projected to increase | C | O-critical | `docs/pedagogy/wildfire-model/PAGES.md:2089`, `docs/pedagogy/wildfire-model/PAGES.md:2093` |
| CN-W-wui-growth | Towns grow into the edges of wild areas, where there is a lot of fuel | C | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:2197` |
| CN-W-forest-succession | Forest succession: plants regrow after a fire in stages over many years | C | O-enriching | `docs/pedagogy/wildfire-model/PAGES.md:2365` |
| CN-W-drought-index | What the Drought Index setting stands for: how dry the vegetation is after a long dry spell | D | R | `docs/pedagogy/wildfire-model/PAGES.md:485`, `docs/research/pedagogy/12-presets.md:473` |
| CN-W-read-zones | The zones are side-by-side test areas, each with its own terrain, vegetation and drought; the wind is the same for all | D | R | `docs/pedagogy/wildfire-model/PAGES.md:501` |
| CN-W-read-terrain | Reading the terrain: Mountains, Hills (logged Foothills) and Plains; top and bottom of a mountain in the 3D view | D | R | `docs/pedagogy/wildfire-model/PAGES.md:1673`, `docs/research/pedagogy/12-presets.md:456` |
| CN-W-wind-direction | The wind arrow gives where the wind blows from; the fire is pushed the other way | D | R | `docs/research/pedagogy/12-presets.md:498` |
| CN-W-read-acres-graph | The graph: acres burned per zone over time; its slope is the rate of spread | D | R | `docs/pedagogy/wildfire-model/PAGES.md:610`, `docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1601` |
| CN-W-burn-index | The Fire Intensity colours: brighter red is a more intense fire | D | R | `docs/pedagogy/wildfire-model/PAGES.md:1258`, `docs/research/pedagogy/12-presets.md:501` |
| CN-W-town-markers | Towns are markers; a town is reached when the cell under it burns | D | R | `docs/research/pedagogy/12-presets.md:641` |
| CN-W-tool-limits | Using the tools: one fireline at a time with a wait; a wait between helitack drops | D | R | `docs/research/pedagogy/12-presets.md:329`, `docs/research/pedagogy/12-presets.md:333` |

### Part 2. Nodes: knowledge node (learning point)
| Id | What | Strand | Class | Needs / basis |
|---|---|---|---|---|
| K-LP-W-C1 | W1. Wildfire is an unplanned fire that burns in a natural area such as a forest, grassland, or prairie. Hazards from wildfire consist of intense and widespread fire and heavy smoke. | X | O-critical | - |
| K-LP-W-C2 | W2. Wildfires become natural hazards when they approach a region where people live. | K | S+ | - |
| K-LP-W-C3 | W3. Wildfire hazards can cause damages and losses (negative impacts) to (man-made and environmental) resources important to humans. | K | O-critical | - |
| K-LP-W-C4 | W4. Factors influencing wildfire formation and progression are drought, vegetation type, topography, wind strength & direction, and so on. | F | S | - |
| K-LP-W-C5 | W5. (ontic uncertainty) Predicting the likelihood of wildfire occurrences and how much impact they incur involves uncertainty. | K | S+ | - |
| K-LP-W-C6 | W6. (epistemic uncertainty) Assessing risk involves both uncertainty and impact at a specific location in time. Uncertainty is caused by unpredictability in wildfire behaviors (changes in path, intensity, and time (rate) and in human behav… | K | S+ | - |
| K-LP-W-C7 | W7. Human actions can increase or decrease short-term and long-term wildfire risks. | M | S+ | - |
| K-LP-W-C8 | W8. Future wildfire risks increase given climate change and land management. | C | O-critical | - |
| K-LP-W-P1 | Plan an investigation individually and collaboratively, and in the design: identify independent and dependent variables and controls, what tools are needed to do the gathering, how measurements will be recorded, and how many data are neede… | X | S | - |
| K-LP-W-P2 | Construct, analyze, and/or interpret graphical displays of data and/or large data sets to identify linear and nonlinear relationships. | D | S | - |
| K-LP-W-P3 | Use and/or develop a model of simple systems with uncertain and less predictable factors. | X | S | - |
| K-LP-W-P4 | Construct an explanation that includes qualitative or quantitative relationships between variables that predict(s) and/or describe(s) phenomena. | X | S | - |
| K-LP-W-P5 | Construct, use, and/or present an oral and written argument supported by empirical evidence and scientific reasoning to support or refute an explanation or a model for a phenomenon or a solution to a problem. | X | S | - |
| K-LP-W-P6 | Undertake a design project, engaging in the design cycle, to construct and/or implement a solution that meets specific design criteria and constraints. | M | S | - |
| K-LP-W-R1 | In this activity, students will practice setting up controlled experiments by changing one factor while keeping others constant. | X | S | - |
| K-LP-W-R2 | Make the claim agree with the runs actually made, and give a mechanism that says how the evidence supports it (evidence evaluation and logical warrant), most often by naming a side of the Fire Triangle. | F | S+ | - |
| K-LP-W-R3 | encourage them to include uncertainty when making predictions, which is a core practice used when predicting near-term and long-term outcomes. | X | S | - |
| K-LP-W-R4 | Judge what the simulation leaves out and how far a model run bears on a real fire (simulation-to-world judgement): laboratory and computer models are repeatable, but how they bear on a particular real case is uncertain. | X | S+ | - |
| K-LP-W-R5 | A combination of factors (dry vegetation, high winds) will produce the most intense fires. | U | S+ | - |
| K-LP-W-R6 | Searching for effective or optimized solutions through iterative trial-and-error, refining strategies across successive trials | M | S | - |

### Part 2. Nodes: statement
| Id | What | Strand | Class | Needs / basis |
|---|---|---|---|---|
| ST-W-001 | A fire spreads faster through dry vegetation from a drought than through the same vegetation when it is moist. | F | S+ | CN-W-drought-index |
| ST-W-002 | To compare two zones fairly I should change only the drought level and keep the terrain and vegetation the same. | X | S | - |
| ST-W-003 | Where I put the spark in a zone does not change how the fire spreads. | F | S | - |
| ST-W-004 | My answer about which zone spread faster has to match the runs I actually did, and say why. | X | S | - |
| ST-W-005 | If I change the terrain and the drought together, I can still tell which one made the difference. | X | S | - |
| ST-W-006 | A stronger wind makes a fire burn more acres in the same amount of time. | F | S | CN-W-read-acres-graph |
| ST-W-007 | A fire only needs air to be there; how much air blows past it does not change how it burns. | F | S+ | CN-W-fire-triangle |
| ST-W-008 | The fire on a mountain behaves differently only because of the wind, not because of the slope. | F | S | - |
| ST-W-009 | When I change only the wind speed I should keep the spark in the same spot. | X | S | - |
| ST-W-010 | Wind helps a fire sometimes and not other times, so I cannot say wind makes it spread faster. | F | S | - |
| ST-W-011 | A fire that starts at the bottom of a hill reaches the top faster than one that starts at the top reaches the bottom. | F | S+ | CN-W-read-terrain |
| ST-W-012 | Fire runs faster downhill because gravity pulls it down. | F | S | - |
| ST-W-013 | A fire is like a ball: it goes downhill faster than uphill. | F | S | - |
| ST-W-014 | There is more oxygen at the top of a mountain, so a fire that starts there burns faster. | F | S | - |
| ST-W-015 | It is hotter at the top of the mountain, so a fire that starts there spreads faster. | F | S | - |
| ST-W-016 | Thin, closely spaced vegetation like grass lets a fire spread faster than forest does. | U | S | - |
| ST-W-017 | Keeping drought and terrain the same is what makes vegetation the only difference between the zones. | X | S | - |
| ST-W-018 | Some kinds of vegetation cannot burn at all. | U | S | - |
| ST-W-019 | On the graph, the zone whose line ends highest is the zone where the fire spread fastest. | D | R | CN-W-read-acres-graph |
| ST-W-020 | There is more vegetation at the top of the mountain, so the fire spreads faster from there. | F | S | - |
| ST-W-021 | A forest where every fire has been put out for many years has more dead fuel on the ground and can burn a larger area. | U | S+ | CN-W-fire-suppression |
| ST-W-022 | Putting out every fire keeps a forest safe, so there is less left to burn later. | U | S+ | CN-W-fire-suppression |
| ST-W-023 | When something burns it just disappears, so a burned place has no fuel left in it. | U | S | - |
| ST-W-024 | Dry, thick, closely spaced vegetation with high wind gives the most intense fire. | U | S+ | CN-W-burn-index |
| ST-W-025 | The fire that burns the most acres fastest is also the most intense fire. | U | S+ | CN-W-fire-intensity, CN-W-burn-index |
| ST-W-026 | A bigger fire is always a hotter fire. | U | S+ | CN-W-fire-intensity, CN-W-burn-index |
| ST-W-027 | Wind and dryness each add their own part, so together they just add up. | F | S | - |
| ST-W-028 | In a forest with less built-up fuel more trees survive a fire. | U | S+ | CN-W-fire-suppression |
| ST-W-029 | Once a patch has burned, the fuel is gone and nothing there can burn again. | U | S | - |
| ST-W-030 | To compare the forests fairly I need every setting the same except the forest type. | X | S | - |
| ST-W-031 | Running the same setup again can give a different fire. | X | S | - |
| ST-W-032 | One run of the model is enough to say which town will burn. | X | S | - |
| ST-W-033 | A town's risk depends on how likely the fire is to reach it and how much harm it would do there. | K | O-critical | CN-W-hazard-impact-risk, CN-W-wildfire-impacts |
| ST-W-034 | Nobody can say which town is more at risk, because a fire can go anywhere. | X | S | - |
| ST-W-035 | If the three runs look different, the model must be broken. | X | S | - |
| ST-W-036 | Helitack drops and firelines work best when the fire has just started. | M | S+ | CN-W-containment |
| ST-W-037 | A fireline always stops a fire once the fire reaches it. | M | S+ | CN-W-containment |
| ST-W-038 | Water puts a fire out by neutralising the flames. | M | O-enriching | CN-W-fire-triangle, CN-W-containment |
| ST-W-039 | After a good fire-fighting move the line on the graph gets flatter. | D | R | CN-W-read-acres-graph |
| ST-W-040 | I know how to find the steepness of a line in maths class, but I cannot say what it tells me about the fire. | D | R | CN-W-read-acres-graph |
| ST-W-041 | Where I put the firelines and helitacks changes which towns the fire reaches. | M | S | - |
| ST-W-042 | If the model shows my town is saved, a real fire would not burn it either. | X | S+ | CN-W-model-limits |
| ST-W-043 | I can improve my plan by trying different placements and comparing the runs. | M | S | - |
| ST-W-044 | Severe drought makes a wildfire harder to contain than a moderate drought does. | C | S+ | CN-W-climate-warming-drought |
| ST-W-045 | Firelines and helitacks will contain a fire even in severe drought. | M | S | - |
| ST-W-046 | Wildfires are always started by accident and do nothing good for the land. | X | O-critical | CN-W-human-ignition, CN-W-fire-natural |
| ST-W-047 | The model leaves things out, so what it shows about future fires is a guide, not a prediction. | X | S+ | CN-W-model-limits |
| ST-W-048 | Fire climbs a hill fast because the flames below heat and dry the plants above them. | F | O-enriching | CN-W-preheating |
| ST-W-049 | Every kind of vegetation in the model can burn. | U | S | - |
| ST-W-050 | A strong enough wind can carry a fire across a fireline. | M | S | - |
| ST-X-001 | I can change several settings at once and still tell which one caused the difference. | X | S | - |
| ST-X-002 | One run of the model is enough to say what will happen. | X | S | - |
| ST-X-003 | The line on the graph is a picture of what happened, so its ups and downs are the shape of the thing on the map. | D | R | CN-W-read-acres-graph |
| ST-X-004 | What the model shows is what the real world would do. | X | S+ | CN-W-model-limits |
| ST-X-005 | Change one setting at a time and keep the rest the same, then compare the runs. | X | S | - |
| ST-X-006 | Small differences between runs are just chance, and it is the overall trend that matters. | X | S | - |

### Part 2. Nodes: misconception node
| Id | What | Strand | Class | Needs / basis |
|---|---|---|---|---|
| MC-W-oxygen-role-unclear | Air or oxygen has to be there for a fire, but I don't know what it does; it isn't really part of the burning (our wording) | F | O-critical | - |
| MC-W-flames-seek-oxygen | Flames go up because they are looking for oxygen in the air (our wording of the study's item) | F | O-enriching | - |
| MC-W-fuel-used-up | When something burns it just turns into heat or nothing, so burned fuel is not changed into anything and is not a reason for later fire behaviour (our wording) | U | S | - |
| MC-W-heat-is-a-substance | Heat is a stuff that the burning makes, rather than energy that moves from the fire into the plants next to it (our wording) | F | O-enriching | - |
| MC-W-bigger-is-hotter | A bigger fire is always a hotter fire, and a fire that covers more ground is more intense (our wording) | U | S+ | - |
| MC-W-black-smoke-intense | Black smoke means a more intense fire than white smoke (item wording) | K | O-enriching | - |
| MC-W-fire-is-matter | Fire is a gas, or a kind of stuff, instead of the burning of fuel (our wording) | F | O-enriching | - |
| MC-W-water-neutralises | Water puts out a fire because it neutralises the flames (our wording of the item) | M | O-enriching | - |
| MC-W-some-fuels-wont-burn | Some kinds of vegetation can't burn at all, or only certain things count as fuel (our wording) | U | S | - |
| MC-W-wildfire-always-accidental | Wildfires are always accidents and do nothing good for the land (our wording) | X | O-critical | - |
| MC-W-gravity | Fire spreads faster going downhill because gravity pulls it down, so a fire that starts at the top is faster (our wording) | F | S | - |
| MC-W-more-oxygen-at-top | There is more oxygen up at the top of a mountain, so a fire that starts there spreads faster (our wording) | F | S | - |
| MC-W-more-fuel-at-top | There is more vegetation at the top of the mountain, so the fire spreads faster from there (our wording) | F | S | - |
| MC-W-warmer-at-top | It is hotter at the top of the mountain (or in the sun there), so the fire spreads faster from the top (our wording) | F | S | - |
| MC-W-more-space-at-top | There is more open space around a spark at the top, so the fire can spread faster from there (our wording) | F | S | - |
| MC-W-smoke-falls-or-top-burns-more | Smoke and fire fall, or rising means the top of the mountain burns more, so the top-start fire is faster (our wording) | F | S | - |
| MC-W-wind-not-slope | The wind, not the slope, is what makes the fire spread differently on the mountain (our wording) | F | S | - |
| MC-W-terrain-geography-reversed | I put the spark in the wrong place, or I think the plain is higher than the mountain top (our wording) | D | R | - |
| MC-W-ball-rolling | A fire is like a ball: it goes downhill faster than uphill (our wording) | F | S | - |
| MC-W-spark-location-irrelevant | Where I put the spark does not change how the fire spreads, so I can place it anywhere in the zone (our wording) | F | S | - |
| MC-W-spread-equals-intensity | The fire that burns the most acres fastest is also the most intense fire; speed and intensity are the same thing (our wording) | U | S+ | - |
| MC-W-suppression-means-less-fuel | Putting out every fire keeps a forest safe, so a forest with suppression has less to burn (our wording) | U | S+ | - |
| MC-W-mitigation-always-works | A fireline or helitack always stops a fire once the fire reaches it (our wording) | M | S | - |
| MC-X-confounded-comparison | To see what one thing does, I can change several settings at once and credit the one I care about (our wording) | X | S | - |
| MC-X-causes-dont-add | The effect of a factor is not steady: wind (or dryness) helps one time and not another, so there is no use isolating one (our wording) | X | S | - |
| MC-X-slope-height-confusion | To say which one spread faster I pick the line that ends highest, instead of the steeper line (our wording) | D | R | - |
| MC-X-graph-as-picture | The graph is a picture of where the fire went, so its up and down is the shape of the burn on the map (our wording) | D | R | - |
| MC-X-slope-not-in-science | I know slope in a maths problem, but I can't say what the slope means for the fire or the flood (our wording) | D | R | - |
| MC-X-model-is-world | The model is a small copy of the real fire, so what it shows is what a real fire would do (our wording) | X | O-critical | - |
| MC-X-outcome-approach | Nobody can say which town is more at risk or how a run will go, because anything can happen (our wording) | X | S | - |
| MC-X-single-run | One run of the model is enough to say what will happen (our wording; the literature has no direct study of this) | X | S | - |
| MC-X-variation-as-error | If the runs look different, the model is broken, or the differences are real effects (our wording) | X | S | - |

### Part 3. Supply (every O-critical, S+ and R candidate)
| Concept | Class; fact or claim | Wildfire Explorer | What goes wrong without it | Carried today by | Channel | Form | Trigger | Must not | Owner |
|---|---|---|---|---|---|---|---|---|---|
| CN-W-fire-natural | O-critical; fact to give | not modelled (no ecosystem, no regrowth) | ST-W-046 ('Wildfires are always started by accident and do nothing good for the land', approved) can only be weighed with an outside idea: no run shows a fire doing good. | Nothing. | card | an openable card with the module's tree-ring picture | a Wonder on ST-W-046, or its posing on a5p5 | be offered as a reply to an agree on ST-W-046 (it would correct it) | card wording; whether the stated licence is accepted without an online check |
| CN-W-human-ignition | O-critical; fact to give | not modelled (the student places the spark) | ST-W-046's 'always started by accident' has nothing to be weighed against; the model's spark has no cause. | Nothing. | card | an openable card, text only | a Wonder on ST-W-046, or its posing on a5p5 | be offered as a reply to an agree on ST-W-046 | card wording |
| CN-W-wildland-vs-wildfire | O-critical; fact to give | partly: towns are markers on the map; whether a town is reached is shown | Without it a burned town and a burned hillside are the same outcome; LP-W-C2 has no words. | Nothing. | risk words | the second option of the hazard, impact, risk card | as W5-W-risk-words | - | whether this distinction is given or left to the family |
| CN-W-model-limits | O-critical; fact to give | a statement about the model | ST-W-047 and ST-X-004 (approved) ask the student to judge what the model leaves out; nothing in the activity says what that is. | The approved statements ST-W-047 and ST-X-004 only. | note | an 'About this model' note, openable from the page (flood W6's form) | in the column from the start; the family may point to it after a stance on ST-W-047 or ST-X-004 | correct a stance; state a rule that answers a testable claim (see the rejected lines) | every line's wording |
| CN-W-fire-triangle | O-critical; fact to give | not modelled as such (drought and vegetation set the fuel; wind is a setting; heat is not shown) | LP-W-R2's warrant is 'most often by naming a side of the Fire Triangle'; ST-W-007 (air) and ST-W-038 (water) cannot be reasoned about without it. | Nothing. | card | an openable card, the module's diagram if its licence is established, else text only | the first run that ends on a2p3, a2p4 or a2p5; or a Wonder on ST-W-007 or ST-W-038 | say which side of the triangle a setting changes (that is the student's warrant, LP-W-R2) | card wording; picture |
| CN-W-fire-suppression | O-critical; fact to give | a vegetation choice, 'Forest with Suppression', with no explanation on screen | The 'Forest with Suppression' setting means nothing; ST-W-021, ST-W-022 and ST-W-028 (approved) name a history the model does not show. | Nothing. | card | an openable card, text only | the first time a zone is set to Forest with Suppression (a3p3, a3p5); or a Wonder on ST-W-021 or ST-W-022 | say that a suppressed forest burns more or faster (that is ST-W-021, testable) | card wording; whether its second sentence answers ST-W-022 |
| CN-W-vegetation-fuel-properties | R; fact to give | the four vegetation choices | Inferred: the vegetation names are familiar; the table is needed only to reason about why, not to read a run. | Nothing. | gloss | a gloss on the vegetation key (plan 019 F3), if any | - | - | F3 |
| CN-W-fire-intensity | S+; fact to give | shown by colour where the burn index is on (a3p4, a3p5, a5p5) | ST-W-024, ST-W-025, ST-W-026 (approved) turn on telling intensity from spread; the colour has no name without it. | Nothing. | gloss | a gloss on the Fire Intensity scale (plan 019 F3) | the first run with the burn index shown | say that a bigger fire is or is not hotter (ST-W-026) | F3 |
| CN-W-hazard-impact-risk | O-critical; fact to give | partly: whether a town is reached is shown; harm is not | ST-W-033 (approved: 'how likely the fire is to reach it and how much harm it would do there') needs both halves; the model gives only the first. | The approved statement ST-W-033. | risk words | one card with the three words (or flood d1's split: a card per word) | the first run that ends on a4p1; or a stance on ST-W-033 | say how likelihood and harm combine (that is ST-W-033's claim) | one card or three; wording |
| CN-W-smoke-hazard | O-critical; fact to give | not drawn (docs list what the map draws: zones, sparks, burning and burned cells, fire lines, towns) | Half of the module's two hazards is invisible in every run; a town the fire never reaches looks safe. | Nothing. | card | an openable card, text only; and a line of the note | after W5-W-risk-words has been offered, at the next run end on a risk page (a4p1, a4p4, a4p6, a5p5) | - | card wording; picture |
| CN-W-wildfire-impacts | O-critical; fact to give | not modelled (a town is a marker; its outcome is burned or not) | The model shows burned cells, never loss; ST-W-033's 'how much harm' needs the student to supply it (LP-W-C3). | Nothing. | card | an openable card, text only (no picture's licence is established) | the first run whose outcome has a town burned (a4p1, a4p4, a4p6, a5p5) | rank towns | card wording |
| CN-W-vulnerability | O-critical; claim to reason toward | not modelled (no people) | Risk judgements weigh only whether the fire arrives; LP-W-C6 and the module's social questions have no anchor. | Nothing. | sibling value | a family member's value (flood design 11, W13-vulnerability's form) | - | be given as a fact | whether it is in scope |
| CN-W-containment | O-critical; fact to give | two tools, Fireline and Helitack, named on buttons only | The Fireline and Helitack buttons are unexplained on screen; ST-W-036, ST-W-037, ST-W-038 (approved) presume what they are. | Nothing. | card | an openable card, text only | the first time a Fireline or Helitack is used (FireLineAdded, Helitack events) on a4p4, a4p6 or a5p5 | say whether the tools work in severe drought (ST-W-045) or always stop a fire (ST-W-037) | card wording |
| CN-W-climate-warming-drought | O-critical; claim to reason toward | only as a setting (Severe Drought, a5p5); no climate | LP-W-C8 and ST-W-044 (approved) link drought to the future; without the climate link Severe Drought is just a fourth setting. | Nothing. | card | an openable card, text only (the maps' licences are not established) | the first time a zone is set to Severe Drought (a5p5); or a stance on ST-W-044 | attach it to a single run as proof | fact or claim; whether outside material belongs here |
| CN-W-drought-index | R; fact to give | the setting (No, Mild, Medium, Severe Drought), which sets fuel moisture | Inferred: the word is common; the setting changes the vegetation's moisture, which the screen never says. | The a2p3 page text only. | gloss | a gloss on the drought control (plan 019 F3) | the first drought change | say what drought does to spread (ST-W-001) | F3 |
| CN-W-read-zones | R; fact to give | the zone lines and Setup | A zone read as a place on a real map makes a fair comparison unreadable. | The affordance tours (wordless). | gloss | existing affordance tours; a gloss if F3 drafts one | - | - | F3 |
| CN-W-read-terrain | R; fact to give | the 3D view and the terrain setting | MC-W-terrain-geography-reversed: a spark placed at the wrong height spoils the uphill test. | The affordance tours (wordless). | gloss | a gloss on the terrain control | - | - | F3 |
| CN-W-wind-direction | R; fact to give | the compass control | A reversed reading turns ST-W-006's evidence around. | Nothing. | gloss | a gloss on the wind control | the first wind change | - | F3 |
| CN-W-read-acres-graph | R; fact to give | the Graph tab | ST-W-019, ST-W-039, ST-W-040 (approved) and MC-X-slope-height-confusion turn on it. | Approved statements only. | gloss | a gloss on the graph | the first time the Graph tab is opened | say which line is faster | F3 |
| CN-W-burn-index | R; fact to give | the burn index display | See CN-W-fire-intensity. | The a3p4 page text only. | gloss | a gloss on the intensity scale | - | - | F3 |
| CN-W-town-markers | R; fact to give | the town markers | Inferred: low. | Nothing. | none (not drafted) | none needed beyond the page text | - | - | none |
| CN-W-tool-limits | R; fact to give | the Fireline and Helitack buttons | Inferred: a student who cannot draw a second line may think the tool broke. | The page instructions. | none (not drafted) | the page's own instructions | - | - | none |

### Part 4. The channel of every outside-critical concept
| Concept | Class | Channel (proposed) | Rows on the review sheet |
|---|---|---|---|
| K-LP-W-C1 | O-critical | risk words | W5-W-risk-words, W5-W-smoke |
| K-LP-W-C3 | O-critical | card | W5-W-impacts |
| K-LP-W-C8 | O-critical | card | W5-W-warming, W5-W-suppression |
| ST-W-033 | O-critical | approved statement | W5-W-risk-words |
| ST-W-046 | O-critical | approved statement | W5-W-fire-natural, W5-W-how-fires-start |
| CN-W-fire-natural | O-critical | card | W5-W-fire-natural |
| CN-W-human-ignition | O-critical | card | W5-W-how-fires-start |
| CN-W-wildland-vs-wildfire | O-critical | risk words | W5-W-risk-words |
| CN-W-model-limits | O-critical | note | W6-W-title, W6-W-intro, W6-W-no-smoke, W6-W-no-damage, W6-W-from-above, W6-W-wind-steady |
| CN-W-fire-triangle | O-critical | card | W5-W-fire-triangle |
| CN-W-fire-suppression | O-critical | card | W5-W-suppression |
| CN-W-hazard-impact-risk | O-critical | risk words | W5-W-risk-words |
| CN-W-smoke-hazard | O-critical | card | W5-W-smoke, W6-W-no-smoke |
| CN-W-wildfire-impacts | O-critical | card | W5-W-impacts, W6-W-no-damage |
| CN-W-vulnerability | O-critical | sibling value | W5-W-vulnerability |
| CN-W-containment | O-critical | card | W5-W-containment |
| CN-W-climate-warming-drought | O-critical | card | W5-W-warming |

### Counts
```json
{
 "contentItems": 157,
 "contentItemsByKind": {
  "text": 62,
  "teacher tip (framing)": 5,
  "video": 6,
  "teacher tip (teacherTip)": 5,
  "picture": 43,
  "question prompt that carries information": 4,
  "teacher tip (theoryAndBackground)": 7,
  "teacher tip (discussionPoints)": 11,
  "teacher tip (diggingDeeper)": 2,
  "teacher tip (howToUse)": 1,
  "simulation placement": 11
 },
 "contentItemsByAudience": {
  "student": 126,
  "teacher": 31
 },
 "pagesWithItems": 35,
 "questionsNotInventoried": 132,
 "picturesAndVideos": 49,
 "picturesByLicence": {
  "not established": 48,
  "stated by credit": 1
 },
 "nodes": 142,
 "nodesByLayer": {
  "knowledge node (learning point)": 20,
  "statement": 56,
  "misconception node": 32,
  "candidate (not in our store)": 34
 },
 "conceptsByClass": {
  "O-critical": 17,
  "S+": 23,
  "S": 43,
  "R": 13,
  "O-enriching": 14
 },
 "outsideCritical": 17,
 "outsideCriticalByChannel": {
  "risk words": 3,
  "card": 10,
  "approved statement": 2,
  "note": 1,
  "sibling value": 1
 },
 "edges": 423,
 "edgesByType": {
  "introduced-by": 209,
  "prerequisite-for": 29,
  "requires": 16,
  "part-of": 4,
  "generalises": 28,
  "rival-of": 65,
  "often-with": 15,
  "shown-by": 34,
  "testable-in": 14,
  "needed-to-interpret": 9
 },
 "proposals": 17,
 "proposedCards": 9,
 "notDrafted": 2,
 "noteLines": 6,
 "noteLinesRejected": 4
}
```

## Not verified

- Every class, mapping and channel is R0's reading; none was checked with students (there is no wildfire student-data
  analysis, and none may be made without the owner).
- What the simulation draws and reports is read from `docs/research/pedagogy/12-presets.md` and
  `docs/pedagogy/review/reveal-wildfire.md`, which read the upstream code on 2026-11-20; the code is not in this
  repository and was not re-read. In particular "no smoke" rests on reveal-wildfire's list of drawn regions.
- The pictures and videos were not seen; only captions and credits. Licences were not checked online; the one stated
  licence (CC BY 3.0 US) is as the credit says.
- Sequence 830 against 623: `3-publications.md` read 623; our text is 830 (see `PUBLICATIONS.md` section 0).
- The triggers name logged events (`FireLineAdded`, `Helitack`, `ZoneUpdated`, `SimulationEnded`) from
  `12-presets.md` section 5.4; whether our wildfire adapter exposes each at the moment a trigger needs is R2's to
  establish.
- Not traced, as for flood: which teacher-resource or publication item, if any, should feed a card directly; the cards
  here rest on the module's page and Teacher Edition text.
