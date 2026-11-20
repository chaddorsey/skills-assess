# Pedagogical intent in the Concord activity sequence "Wildfire Module with Hazbot (26-27)"

Research note 4 of the pedagogy series. Written 2026-11-20.

**Source.** One local file only: `/Users/chaddorsey/Dropbox/dev/hazbot/docs/inputs/concord-sequence-830.json` (866,202 bytes), an export of a Concord Consortium LARA/Activity Player `Sequence` titled "Wildfire Module with Hazbot (26-27)" containing 5 activities and 43 pages (38 authored pages plus 5 auto-generated completion pages). No network access was used; no URL in the file was fetched. Everything in this note is read from that JSON, so anything that lives only behind a URL (image contents, the simulation's own behaviour, the linked Google Docs) is not known here. Section 8 lists what could not be determined.

**Method.** The JSON was parsed with `python3 -I` scripts. Sections 1, 2 and 5.6 are generated mechanically from the parsed data (prompts, choices, flags and teacher-edition text are copied verbatim with HTML tags stripped and entities decoded; links are rendered as `link text [url]`). Sections 3, 4, 6, 7 and 8 are analysis written against that generated catalog; every count in them was computed by script, not estimated.

**What the export contains (counts).** 467 embeddables across the 38 authored pages:

| Embeddable type | Count | Notes |
|---|---|---|
| `Embeddable::Xhtml` text block | 62 | 3 have empty content (2 of those carry a header name only) |
| `ManagedInteractive` - Multiple Choice | 67 | 54 single-answer, 13 select-many |
| `ManagedInteractive` - Open Response | 59 | |
| `ManagedInteractive` - Image Question | 10 | all 10 are snapshot-of-simulation questions |
| `ManagedInteractive` - Image Interactive (static image) | 43 | |
| `ManagedInteractive` - Video Player | 6 | |
| `MwInteractive` (Wildfire Explorer simulation) | 11 | |
| Teacher Edition plugin - window shade | 31 | |
| Teacher Edition plugin - question wrapper | 178 | 131 attached to an item, 47 unattached |

There are **no** labbook items, no drawing-only questions, no fill-in-the-blank or drag-and-drop interactives, no certainty-rating items, no sidebars (`sidebar` is null on every page), no hidden pages and no hidden embeddables (`is_hidden` is false everywhere), and no activity-level plugins (`plugins` is an empty list on all 5 activities).

**Headline findings for the feedback-engine design.**

1. The module does **not** contain the claim / explanation / certainty-rating / certainty-rationale argumentation set. There are zero certainty items. The dominant repeated structure is a two-part claim-then-explain pair (a multiple-choice claim followed by an open-response explanation), plus a fixed "investigation block" around each simulation (section 3).
2. All 11 simulation embeds lock every question below them on the page (`question_gating: disable_following_on_page`) with the locked text "Run the model and click Hazbot Analysis before you answer the questions!". This includes the final simulation page A5.P5, whose student instructions say "Note: There is no Hazbot Analysis in this Investigation." (section 6).
3. No question in the module is marked required (`required` is `false` or absent on every item). The gate on the simulation is the only enforcement mechanism in the export.
4. Hazbot's rule content is not in this file. The only Hazbot configuration is an opaque integer per simulation embed (`hazbotRules=23` ... `54`) in the simulation URL.

## 1. Module outline

Sequence title: **Wildfire Module with Hazbot (26-27)**. Sequence description (verbatim, HTML stripped):

> Over the past few decades, wildfires have burned across more land each year in the United States. Warmer temperatures and drier conditions have increased the risk of wildfires for people and the environment.
> In this module, you will use the Wildfire Explorer simulation to investigate how different factors, such as drought, wind, terrain, and vegetation, affect how wildfires spread and how intense they become. You will also explore how wildfires threaten communities, make decisions about wildfire risk under changing conditions, and test strategies for reducing wildfire spreads.
> Throughout the module, you will think and work like a wildfire scientist, using evidence from a model to answer questions and think about real-world problems.
> In this five-activity module, you will address the guiding question: How will wildfire risks and impacts change over the next 100 years?

Identifiers used throughout: `A<n>.P<m>` = activity n, page position m; the numeric page id and activity id are from the export. "SIM" marks the 11 pages that embed the Wildfire Explorer (`MwInteractive`).


### Activity 1 - Feelin' Hot, Hot, Hot! (activity id 14176; 8 pages; `time_to_complete` 45 min)

Student-facing description: In this introductory activity, you will begin your investigation of the phenomena of wildfires in the United States. You will explore real-world data on the frequency of wildfires and the number of acres burned over time. You will also be asked to consider what makes wildfires hazardous and how they impact people, their communities, and the environment.

| Ref | Page id | Title | Purpose | Simulation |
|---|---|---|---|---|
| A1.P1 | 162882 | Introduction | Demographic/self-description survey (6 ungraded multiple-choice items). |  |
| A1.P2 | 162883 | Wildfires around the world | Hook: video of a wildfire near homes; elicit prior ideas and personal experience; states the module guiding question. |  |
| A1.P3 | 162884 | Wildfires are natural | Wildfires are natural and some ecosystems need them: tree-ring fire scars, Giant Sequoia cones. |  |
| A1.P4 | 162885 | Wildfire History in the United States | History: the Great Fire of 1910 and the origin of fire suppression; elicit first ideas about suppression. |  |
| A1.P5 | 162886 | Are wildfires burning more land than in the past? | Data reading: acres burned 1990-2023 trend graph; claim a trend and justify from the graph. |  |
| A1.P6 | 162887 | Are wildfires staying wild? | Wildfire as hazard to people: 2017 Southern California fires, who is at risk and why. |  |
| A1.P7 | 162888 | What happens when wildfires come too close? | Hazard / impact / risk vocabulary; list impacts near and far from a fire (video). |  |
| A1.P8 | 162889 | Summary Page | Auto-generated completion/summary page. |  |

### Activity 2 - Earth, Wind, and Wildfire (activity id 14177; 9 pages; `time_to_complete` 45 min)

Student-facing description: In this activity, you will learn about the Fire Triangle, which contains the three components that a fire needs to burn: heat, fuel, and oxygen. Then, you will use the Wildfire Explorer to investigate how drought, wind speed, wind direction, and terrain affect how fast and how far wildfires spread.

| Ref | Page id | Title | Purpose | Simulation |
|---|---|---|---|---|
| A2.P1 | 162890 | Fire season | Fire season and the 2018 Camp Fire as the anchoring case for Activity 2. |  |
| A2.P2 | 162891 | The Fire Triangle | The Fire Triangle (heat, fuel, oxygen) introduced by video; fuels and ignition. |  |
| A2.P3 | 162892 | Not all wildfires behave the same way | SIM 1 - Drought Investigation: first use of Wildfire Explorer and Hazbot; two-zone comparison of drought level. | SIM `preset=plainsTwoZone`, `hazbotRules=23` |
| A2.P4 | 162893 | Red Flag Warning | SIM 2 - Wind Investigation: wind speed and direction; introduces the Graph tab; compare against a supplied 0 mph reference. | SIM `preset=plainsTwoZone`, `hazbotRules=24` |
| A2.P5 | 162894 | The lay of the land | SIM 3 - Mountain Investigation: spark at bottom vs top of a mountain (slope). | SIM `preset=mountainTwoZoneFixedTerrain`, `hazbotRules=25` |
| A2.P6 | 162895 | Slope style | Matchstick-slope video explains the uphill-spread mechanism (preheating). |  |
| A2.P7 | 162896 | Putting it all together | Apply drought/wind/terrain to the Camp Fire animation. |  |
| A2.P8 | 164152 | Share your thoughts! | Hazbot helpfulness survey for Activity 2. |  |
| A2.P9 | 162897 | Summary Page | Auto-generated completion/summary page. |  |

### Activity 3 - Growth of a Wildfire (activity id 14178; 9 pages; `time_to_complete` 45 min)

Student-facing description: In this activity, you will investigate how wildfires behave with different types and amounts of vegetation. You will explore what factors make wildfires more intense and whether some trees can survive wildfires. Finally, you will investigate what happens when fires are put out right away, and all the time, this is called fire suppression. You will consider how the strategy of fire suppression can impact wildfire spread in surprising ways!

| Ref | Page id | Title | Purpose | Simulation |
|---|---|---|---|---|
| A3.P1 | 162898 | Fires over the years | Data reading: number of fires flat but acres burned rising 1983-2025; why? |  |
| A3.P2 | 162899 | Natural Vegetation | SIM 4 - Vegetation Investigation: three-zone comparison of grass / shrub / forest; control of variables made explicit. | SIM `preset=threeGreenZonePlains`, `hazbotRules=32` |
| A3.P3 | 162900 | Back to Suppression | SIM 5 - Fire Suppression Investigation: Forest vs Forest with Suppression (fuel load). | SIM `preset=mountainTwoZone`, `hazbotRules=33` |
| A3.P4 | 162901 | Fire Intensity | SIM 6 - Fire Intensity Investigation: open-ended goal to make the most intense fire; burn index shown. | SIM `preset=shrubThreeZone`, `hazbotRules=34` |
| A3.P5 | 162902 | Standing through fire | SIM 7 - Tree Survival Investigation: which forest type leaves surviving trees; annotate a snapshot. | SIM `preset=mountainTwoZone`, `hazbotRules=35` |
| A3.P6 | 162903 | More Intense Fires | Ground-level mechanism for intense (crown) fires: ladder fuels graphics A vs B. |  |
| A3.P7 | 162904 | Future Burns | Prescribed burns as a response to a century of suppression; future risk. |  |
| A3.P8 | 164153 | Share your thoughts! | Hazbot helpfulness survey for Activity 3. |  |
| A3.P9 | 162905 | Summary Page | Auto-generated completion/summary page. |  |

### Activity 4 - Risky Business (activity id 14179; 8 pages; `time_to_complete` 45 min)

Student-facing description: In this activity, you will use the Wildfire Explorer to forecast where and when wildfires might reach nearby communities. You will learn different ways to reduce wildfire risks for homes and communities. Finally, you will use firelines and water-dropping helicopters (called helitacks) in the Wildfire Explorer to help contain wildfires.

| Ref | Page id | Title | Purpose | Simulation |
|---|---|---|---|---|
| A4.P1 | 162907 | Estimating risk | SIM 8 - Risk Investigation: repeat an unchanged setup three times; model variability and uncertainty in risk to three towns. | SIM `preset=defaultTwoZoneFixedTerrain`, `hazbotRules=41` |
| A4.P2 | 162908 | Uncertainty in wildfire risk | Two paper cases of uncertain risk: unknown lightning-strike location; a wind shift. |  |
| A4.P3 | 162909 | Fire hazards and vulnerability | Fire and smoke hazards; who is vulnerable; smoke at a distance. |  |
| A4.P4 | 162910 | Fighting fires | SIM 9 - Fire Containment Investigation: helitacks and firelines introduced. | SIM `preset=townsThreeZone`, `hazbotRules=44` |
| A4.P5 | 162911 | Mitigation | Household mitigation: defensible zone (FEMA graphic) tied to the Fire Triangle. |  |
| A4.P6 | 162912 | The Concord Wildfire | SIM 10 - Concord Wildfire Investigation: design challenge to protect a chosen town. | SIM `preset=dryTownsThreeZone`, `hazbotRules=46` |
| A4.P7 | 164154 | Share your thoughts! | Hazbot helpfulness survey for Activity 4. |  |
| A4.P8 | 162913 | Summary Page | Auto-generated completion/summary page. |  |

### Activity 5 - Wildfires in the Future (activity id 14180; 9 pages; `time_to_complete` 45 min)

Student-facing description: The future of wildfire risk is complex, and scientists are still studying how it may change. In this activity, you will investigate the question: How will wildfire risks and impacts change over the next 100 years? You will explore changes in heat and drought conditions over time. Then, you will use the Wildfire Explorer to model these changes and investigate how they could affect future wildfire hazards, risks, and impacts. You will also learn how ecosystems and forests change and recover after wildfires.

| Ref | Page id | Title | Purpose | Simulation |
|---|---|---|---|---|
| A5.P1 | 162914 | Back to the future of wildfires | Climate data: summer temperature change vs June 2021 drought maps; implication for risk. |  |
| A5.P2 | 162915 | Extreme drought | Projected increase in very large fires; other factors beyond heat and drought. |  |
| A5.P3 | 162920 | Putting it All Together | Wildland-urban interface: Santa Fe risk map and temperature trend; how the map changes in 100 years. |  |
| A5.P4 | 162916 | Modeling wildfire | NASA text and video on climate change and wildfire; what models are for; could hotter/drier mean fewer fires? |  |
| A5.P5 | 162917 | Future wildfire risk | SIM 11 - Future Investigation: severe drought, five towns, containment tools; stated to have no Hazbot Analysis. | SIM `preset=fiveTownsThreeZone`, `hazbotRules=54` |
| A5.P6 | 162919 | A change in Forest Succession | Forest succession after fire and how repeat fires and climate interrupt it. |  |
| A5.P7 | 162918 | More wildfires today, fewer tomorrow? | Post-fire fuel depletion and positive ecological effects; final answer to the guiding question. |  |
| A5.P8 | 164155 | Share your thoughts! | End-of-module Hazbot survey (need for Hazbot when absent; trend in helpfulness; suggestions). |  |
| A5.P9 | 162921 | Summary Page | Auto-generated completion/summary page. |  |

### Simulation embeds and URL parameters (all 11)

All 11 are `MwInteractive` embeds of `https://wildfire.concord.org/branch/master/index.html` with `enable_learner_state=true`, `save_interactive_state_history=true`, `no_snapshots=false`, empty `authored_state`, and identical gating (section 6). A parameter that is absent from the URL is shown as "-"; what the simulation does by default for an absent parameter cannot be determined from this file.

| Ref | Embed ref | preset | hazbotRules | helitackAvailable | fireLineAvailable | severeDroughtAvailable | forestWithSuppressionAvailable | showBurnIndex | windSpeed | windDirection | sparks | showZoneLines |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A2.P3 | 106053-MwInteractive | `plainsTwoZone` | `23` | `false` | `false` | `false` | `false` | `false` | - | - | - | `(present, no value)` |
| A2.P4 | 106054-MwInteractive | `plainsTwoZone` | `24` | `false` | `false` | `false` | `false` | `false` | - | - | - | `(present, no value)` |
| A2.P5 | 106055-MwInteractive | `mountainTwoZoneFixedTerrain` | `25` | `false` | `false` | `false` | `false` | `false` | - | - | - | `(present, no value)` |
| A3.P2 | 106056-MwInteractive | `threeGreenZonePlains` | `32` | `false` | `false` | `false` | - | `false` | - | - | - | `(present, no value)` |
| A3.P3 | 106057-MwInteractive | `mountainTwoZone` | `33` | `false` | `false` | `false` | - | `false` | - | - | - | `(present, no value)` |
| A3.P4 | 106058-MwInteractive | `shrubThreeZone` | `34` | `false` | `false` | `false` | - | `true` | - | - | - | `(present, no value)` |
| A3.P5 | 106059-MwInteractive | `mountainTwoZone` | `35` | `false` | `false` | `false` | - | `true` | - | - | - | `(present, no value)` |
| A4.P1 | 106443-MwInteractive | `defaultTwoZoneFixedTerrain` | `41` | `false` | `false` | `false` | - | `false` | `2` | `270.5` | `[[74500,34420],[74500,34420]]` | `(present, no value)` |
| A4.P4 | 106061-MwInteractive | `townsThreeZone` | `44` | - | - | `false` | - | `false` | `4` | `100` | `[[50000,40000],[50000,40000],[50000,40000]]` | `(present, no value)` |
| A4.P6 | 106062-MwInteractive | `dryTownsThreeZone` | `46` | - | - | `false` | - | - | `6` | `265` | `[[35000,31000],[35000,31000],[35000,31000]]` | `(present, no value)` |
| A5.P5 | 106063-MwInteractive | `fiveTownsThreeZone` | `54` | - | - | `(present, no value)` | - | `true` | `2` | `165` | - | `(present, no value)` |

Full URLs, verbatim:

- A2.P3 (page 162892, 106053-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&forestWithSuppressionAvailable=false&hazbotRules=23&showZoneLines`
- A2.P4 (page 162893, 106054-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&forestWithSuppressionAvailable=false&hazbotRules=24&showZoneLines`
- A2.P5 (page 162894, 106055-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZoneFixedTerrain&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&forestWithSuppressionAvailable=false&hazbotRules=25&showZoneLines`
- A3.P2 (page 162899, 106056-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=threeGreenZonePlains&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&hazbotRules=32&showZoneLines`
- A3.P3 (page 162900, 106057-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&hazbotRules=33&showZoneLines`
- A3.P4 (page 162901, 106058-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=shrubThreeZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=true&severeDroughtAvailable=false&hazbotRules=34&showZoneLines`
- A3.P5 (page 162902, 106059-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=true&severeDroughtAvailable=false&hazbotRules=35&showZoneLines`
- A4.P1 (page 162907, 106443-MwInteractive, embed name ""): `https://wildfire.concord.org/branch/master/index.html?preset=defaultTwoZoneFixedTerrain&windSpeed=2&windDirection=270.5&sparks=[[74500,34420],[74500,34420]]&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&&hazbotRules=41&showZoneLines`
- A4.P4 (page 162910, 106061-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=townsThreeZone&windSpeed=4&windDirection=100&sparks=[[50000,40000],[50000,40000],[50000,40000]]&severeDroughtAvailable=false&showBurnIndex=false&hazbotRules=44&showZoneLines`
- A4.P6 (page 162912, 106062-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=dryTownsThreeZone&sparks=[[35000,31000],[35000,31000],[35000,31000]]&windSpeed=6&windDirection=265&severeDroughtAvailable=false&hazbotRules=46&showZoneLines`
- A5.P5 (page 162917, 106063-MwInteractive, embed name "Wildfire Explorer"): `https://wildfire.concord.org/branch/master/index.html?preset=fiveTownsThreeZone&severeDroughtAvailable&windSpeed=2&windDirection=165&showBurnIndex=true&hazbotRules=54&showZoneLines`

Notes on the parameters (inferences are labelled):

- `hazbotRules` values are 23, 24, 25, 32, 33, 34, 35, 41, 44, 46, 54. Inference: the first digit is the activity number and the second digit is a page index. The second digit equals the current page position for every embed in A2, A3 and A4 (23/24/25 on A2.P3/P4/P5; 32-35 on A3.P2-P5; 41/44/46 on A4.P1/P4/P6); the one exception is A5.P5, which carries 54 although it is at position 5. A5.P3 "Putting it All Together" has a page id (162920) out of numeric order with its neighbours, which is consistent with a page having been moved ahead of the simulation page after the rule number was assigned. The meaning of each rule set is not in the export.
- `windDirection` convention (inference from the student text): A4.P1 sets `windDirection=270.5` and tells the student "The wind is blowing from west to east"; A4.P6 sets `windDirection=265` and says "wind is blowing to the east". So the value reads as the compass bearing the wind comes from.
- Feature availability is progressively opened: `forestWithSuppressionAvailable=false` only in A2 (3 embeds); `helitackAvailable=false` and `fireLineAvailable=false` in all embeds through A4.P1 (8 embeds) and absent from A4.P4 onward; `severeDroughtAvailable=false` in the first 10 embeds and present without `=false` only in A5.P5; `showBurnIndex=true` only in A3.P4, A3.P5 and A5.P5.
- Authored starting conditions (`windSpeed`, `windDirection`, `sparks`) appear only on the four town scenarios (A4.P1, A4.P4, A4.P6, A5.P5; A5.P5 has wind but no preset sparks). In the seven earlier embeds the student sets wind and places sparks.
- The A4.P1 URL contains a doubled ampersand (`showBurnIndex=false&&hazbotRules=41`). The A4.P1 embed is the only one with an empty embed `name`.


## 2. Per-page catalog (every page, every embedded item)

Conventions for this section:

- Items are listed in authored `position` order within each section. `column` is `primary` or `secondary` (two-column section layouts such as `40-60`); on-screen order between columns is a layout matter and is not reconstructed here.
- Prompts are verbatim with HTML removed. `[CORRECT]` marks a choice whose `correct` flag is true in the export. `choiceFeedback` is the author-written per-choice feedback string.
- Flags are shown exactly as stored. `(unset)` means the key is absent from the item's `authored_state`. Whether per-choice feedback is displayed at runtime when `enableCheckAnswer` is false or `customFeedback` is false is a behaviour of the question interactive and is not determinable from this file (section 8).
- "inferred Q<n>" is a reconstructed per-activity question number: it counts, in order, every multiple-choice, open-response and image question and every simulation embed (the simulation has `enable_learner_state=true` and `hide_question_number=false`). The only cross-check available in the file is the A3.P2 teacher tip that refers to "questions 7 and 8", which matches this numbering (Q7 = fastest-vegetation multiple choice, Q8 = its open-response justification), and the A5.P1 prompts that refer to "Question 1" and "Question 3". Treat the numbers as an inference.
- "Teacher Edition question wrapper" entries are indented under the item they are bound to (`embeddable_ref_id`). "UNATTACHED" wrappers have no binding; several clearly describe questions that no longer exist (for example town names that do not occur in the current choices). They are reproduced because they still carry author intent, but they should be read with suspicion.
- Every Teacher Edition window shade also stores a `mediaCaption` field holding the unedited template placeholder `Last, First. "Title of Work." Year created. Site Title [OR] Publisher. Gallery [OR] Location. http://www.url.com.`; it is omitted from the listings.
- Static-image and video entries give the asset URL, caption and credit. `highResUrl` and video `poster` URLs are omitted from the listings (they appear in section 5.6).


### Activity 1 - Feelin' Hot, Hot, Hot! (activity id 14176)


#### A1.P1 - Introduction (page id 162882)

Purpose: Demographic/self-description survey (6 ungraded multiple-choice items). Page layout `l-6040`.


Section 1 (layout `full-width`, 7 embeddables):

- **Text block** (ref 174410-Embeddable::Xhtml, column primary, callout):
  > Welcome, student! You are about to start a new module on wildfire risks and impacts. Before you get started, we would like you to answer a few questions about yourself.
  > We designed this module to help ALL students learn, no matter who they are or where they come from!
- **Multiple choice** (single-answer; ref 369370-ManagedInteractive, column primary; inferred Q1) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > What grade are you in?
    - [ ] 5th
    - [ ] 6th
    - [ ] 7th
    - [ ] 8th
    - [ ] 9th
    - [ ] 10th
    - [ ] 11th
    - [ ] 12th
    - [ ] College undergraduate
    - [ ] Other
    - (no choice is marked correct)
- **Multiple choice** (single-answer; ref 369371-ManagedInteractive, column primary; inferred Q2) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > I am:
    - [ ] Female
    - [ ] Male
    - [ ] Prefer not to answer
    - (no choice is marked correct)
- **Multiple choice** (select-many; ref 369372-ManagedInteractive, column primary; inferred Q3) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > I think of myself as (select all that apply):
    - [ ] White
    - [ ] Hispanic, Latino, or Spanish origin
    - [ ] Black or African American
    - [ ] Asian
    - [ ] American Indian or Alaska Native
    - [ ] Middle Eastern or North African
    - [ ] Native Hawaiian or Other Pacific Islander
    - [ ] Some other race, ethnicity, or origin
    - [ ] Prefer not to answer
    - (no choice is marked correct)
- **Multiple choice** (single-answer; ref 369373-ManagedInteractive, column primary; inferred Q4) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Is English your first language?
    - [ ] Yes
    - [ ] No
    - (no choice is marked correct)
- **Multiple choice** (single-answer; ref 369374-ManagedInteractive, column primary; inferred Q5) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > When it comes to science, which one of these best describes you?
    - [ ] Science is one of my best subjects.
    - [ ] I do okay in science, but it is not my best subject.
    - [ ] I find science challenging and wish I did better.
    - (no choice is marked correct)
- **Multiple choice** (single-answer; ref 372255-ManagedInteractive, column primary; inferred Q6) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Do you currently live in a community that has experienced wildfires in the past?
    - [ ] Yes
    - [ ] No
    - [ ] I'm not sure
    - (no choice is marked correct)

#### A1.P2 - Wildfires around the world (page id 162883)

Purpose: Hook: video of a wildfire near homes; elicit prior ideas and personal experience; states the module guiding question. Page layout `l-full-width`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174411-Embeddable::Xhtml, column primary):
  > Wildfires are a natural phenomenon that happen every year all around the world. Sometimes wildfires can grow very large and out of control. They can spread close to places where people work and live. As a wildfire burns and spreads, the skies turn red and are filled with smoke. Wildfires can be deadly to the people, ecosystems, and animals in their path.
  > In this module, you will learn more about wildfires like where they start and how they spread, what hazards wildfires bring, who is at risk from wildfires, and how these hazards impact people and their communities. By the end of the module, you will be better able to answer the question:
  > How will wildfire risks and impacts change over the next 100 years?

Section 2 (layout `full-width`, 7 embeddables):

- **Teacher Edition window shade** (type `framing`, initialOpenState=True, ref 26776-Embeddable::EmbeddablePlugin):
  > **Welcome to the Wildfire Module Teacher Edition! You can open and close this tip, and other teacher tips in this module by clicking on the orange "Framing the Activity" button above.**
  > Fires have been raging around the world, destroying homes and burning up millions of acres.
  > As the world experiences extreme heat waves and droughts with more frequency due to climate change, firefighters will continue to struggle to bring these fires under control. These fires sharpen the call to take climate change more seriously and explore the role it plays in the development of these natural hazards. Climate change plays an important role; warmer temperatures means drier vegetation, which acts as perfect kindling for fires. Hot, dry winds also help spread wildfire.
  > It is the goal of this module to help students build an understanding of the factors that influence the rate of spread and intensity of wildfires--factors that are amplified as a result of changing climate. In addition, we will provide students with the opportunity to consider the factors that transform a natural phenomenon into a natural hazard. Students will explore the risks, hazards, and impacts of wildfires on people and their communities. Finally, they will consider the long-term effects of fire suppression and the environmental impacts of wildfires to important ecosystems.
  > This module engages students in the use of evidence gathered from exploration with the Wildfire Explorer, a model we developed to investigate variables that influence the spread and impacts of a wildfire on communities and environments in its path. The module is aligned with NGSS (see the Wildfire Module with Hazbot Standards Alignment [https://docs.google.com/document/d/1yr-8kmdw25MoXboSiT2XlMR2dZKGxfFq78u4psOa-Gc/edit?usp=sharing]).
  > Student work throughout the module is driven by the guiding question: **How will wildfire risks and impacts change over the next 100 years?**
  > Along with the tips embedded in this Teacher Edition, you can also download a printable Quick Guide to the Wildfire Module with Hazbot [https://docs.google.com/document/d/1jg-adtjRhgZvJjuh-OhaWDhN1SyhyPgp97q_jDTL5GM/edit?usp=sharing].
- **Video** (ref 369375-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/wildfire-1.mp4
  - caption (`prompt` field): Wildfires endanger homes on the side of a mountain. (Table Mountain, Cape Town, South Africa)
  - credit: MartinHarvey, 2015, iStock video ID: 478017946
- **Open response** (ref 369376-ManagedInteractive, column primary; inferred Q7) - required=False
  > Watch the video.
  > What are some ways that the people living in this town may be impacted by the wildfire?
  - Teacher Edition question wrapper (ref 26777-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Answers will vary.
      > The people living in this town may have their houses burned down, their roads destroyed, and their trees and other vegetation demolished. Their air is now clouded with smoke, which can cause respiratory problems, eye irritation, and reduce visibility. Some people may be out of a home permanently if it burns down.
    - Teacher tip:
      > The goal of this question is to have students write down their initial thoughts about the impacts of wildfires.
      > Many will say that wildfires can burn down homes, but there are many other impacts. For example, schools may shut down for many months and people may lose their jobs if their place of employment burns down.
- **Teacher Edition window shade** (type `teacherTip`, initialOpenState=True, ref 26778-Embeddable::EmbeddablePlugin):
  > **The Wildfire module includes a real-time Class Dashboard, which you can launch from the STEM Resource Finder.**
  > You can use the Class Dashboard (dashboard instructions [https://docs.google.com/document/d/1SMEhpT04t5xX6h1VxUQTxIyt0JnMUTIpT8ivM_0YTOo/edit?tab=t.7a6mlhxz39tx#heading=h.24vx58gpmngp&usp=sharing]) to quickly assess students' understanding.
  > While this first activity introduces wildfires, it is important to realize that we do not expect students to know all the answers at this early stage. The questions in this activity elicit a base understanding and should provide you with insight into what students know about wildfires at the beginning of the module.
- **Open response** (ref 369377-ManagedInteractive, column primary; inferred Q8) - required=(unset)
  > Describe you or your family's experience with wildfires, if any.
  - Teacher Edition question wrapper (ref 26779-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Student answers will vary.
    - Teacher tip:
      > Take time to engage students in the topic by discussing their personal experiences.
      > Ask students to describe their experiences and the impacts they observed. If you are in a wildfire prone area, be aware that some students may have experienced significant loss and trauma.
      > For tips on discussing natural hazards from a personal and social perspective, please see our guide to Addressing Socioscientific Issues in the Classroom [https://docs.google.com/document/d/16g2nEsaGj1DYQ1jAPHpO36FQxMzY5X-RFqmDeHsq84s/edit?usp=sharing].

#### A1.P3 - Wildfires are natural (page id 162884)

Purpose: Wildfires are natural and some ecosystems need them: tree-ring fire scars, Giant Sequoia cones. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174413-Embeddable::Xhtml, column primary, callout):
  > First, it is important to realize that wildfires have occurred naturally for thousands of years. Some ecosystems have plants and animals that are adapted to living through wildfires. Some even need wildfires to survive!
  > One way that scientists study wildfires is to study trees that are hundreds of years old. A ring inside a tree trunk, called a tree ring, records one year of growth each year. When they look at tree rings, they can see evidence of wildfires in the past. In some areas, wildfires occurred as frequently as once every 10-15 years! For example, the photo below shows burn marks from several different fires.

Section 2 (layout `40-60`, 10 embeddables):

- **Multiple choice** (single-answer; ref 372256-ManagedInteractive, column secondary; inferred Q9) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > Tree rings can tell a story about a tree's history. Look at the picture of the tree rings to the right.
  > How many fires did this tree experience?
    - [ ] 7 - choiceFeedback: "Look again. One date label represents the year the tree started growing and another represents the year that the tree fell."
    - [CORRECT] 5 - choiceFeedback: "Correct! There are burn scars in 5 different tree rings."
    - [ ] 3 - choiceFeedback: "Look again! How many labels are on the photo?"
    - [ ] 1 - choiceFeedback: "Look again! How many labels are on the photo?"
  - Teacher Edition question wrapper (ref 28213-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Notice the burned areas labeled by date. There are 5. Check the caption in the photo for more information.
- **Open response** (ref 369380-ManagedInteractive, column secondary; inferred Q10) - required=(unset)
  > Are you surprised that this tree didn't burn down? Why or why not?
  - Teacher Edition question wrapper (ref 26780-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Student answers will vary.
    - Teacher tip:
      > Some students may think that fires burn all vegetation in their path. In the past, when wildfires were more frequent and less intense, large trees often survived.
- **Open response** (ref 369382-ManagedInteractive, column secondary; inferred Q11) - required=(unset)
  > In the western United States, there are many pine trees like the Giant Sequoia that has pine cones that only open when they are exposed to extremely high temperatures.
  > Explain why a forest with Giant Sequoias may need wildfires to survive.
  - Teacher Edition question wrapper (ref 26782-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Extremely high heat is provided by wildfires. If fires open the pine cones, seeds will be released and new trees can grow.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26781-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Fires decompose trees quickly, moving nutrients to the soil. In addition, they allow for more light to reach the forest floor where new plants can grow.
- **Teacher Edition window shade** (type `teacherTip`, initialOpenState=True, ref 26783-Embeddable::EmbeddablePlugin):
  > *You can open and close this tip, and other teacher tips in this module, by clicking on the blue Teacher Tip button above.*
  > This module has been designed to use research-based practices in science education. Questions on this page may appear to ask students about things with which they are unfamiliar or have had no prior experience as part of a science class. It is okay if students' explanations are incomplete or incorrect. The goal is to set the foundation upon which students can build their ideas.
- **Image** (ref 369378-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-hurricane/Fire_scars_in_Pinus_ponderosa_crosscut.jpg
  - caption: This is a crosscut of a 357 year-old Pinus ponderosa tree, with dates showing when the tree began to grown, when it was cut down, and several years when the tree experienced a fire.
  - credit: By Chris Schnepf, University of Idaho - This image is Image Number 1171013 at Forestry Images, a source for forest health, natural resources and silviculture images operated by The Bugwood Network at the University of Georgia and the USDA Forest Service., CC BY 3.0 us.
  - creditLink: https://commons.wikimedia.org/w/index.php?curid=2686208
  - creditLinkDisplayText: Wikimedia
- **Image** (ref 369379-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Mariposa_Grove_Sequoia-med.jpeg
  - altText: Giant Sequoia Tree
  - caption: Giant Sequoia Tree
  - credit: Alex Demas, USGS
  - creditLink: https://www.usgs.gov/media/images/giant-sequoia-tree

#### A1.P4 - Wildfire History in the United States (page id 162885)

Purpose: History: the Great Fire of 1910 and the origin of fire suppression; elicit first ideas about suppression. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174414-Embeddable::Xhtml, column primary, callout):
  > Even though wildfires are natural, they are not always welcomed.
  > The largest wildfire in the United States was the Great Fire of 1910. The fire burned for 2 days in August that year and killed 87 firefighters, completely destroyed several towns, and burned many trees which were to be used as lumber. On August 20th hurricane-force winds blew through the region causing small fires, in drought conditions, to grow rapidly across the region.
  > In just one weekend, this fire burned three million acres in North Idaho and Western Montana and spread to Washington state and even up to Canada. This means the Great Fire was the size of 2.3 million football fields, or the entire land area of the state of Connecticut!

Section 2 (layout `40-60`, 5 embeddables):

- **Image** (ref 369383-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Wallace_Idaho_1910_fire.jpg
  - altText: This is a black and white photo of Wallace, Idaho. It was destroyed by wildfire in 1910. In this photo, the city is being rebuilt in 1915.
  - caption: Wallace, Idaho was destroyed by wildfire in 1910. Here, the city is being rebuilt in 1915.
  - credit: National Photo Company - U.S. Library of Congress
  - creditLink: http://hdl.loc.gov/loc.pnp/cph.3c00916
  - creditLinkDisplayText: Library of Congress
- **Open response** (ref 369384-ManagedInteractive, column secondary; inferred Q12) - required=(unset)
  > The Great Fire happened when people were migrating from the east coast to the west coast. Many new towns were built along the way in forests and previously untouched wilderness.
  > Why do you think it was important for people to control wildfires during that time?
  - Teacher Edition question wrapper (ref 26784-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > People migrating from the east to west coast stopped to build towns and cities. At that time, buildings were made of wood. So, if the forests burned down, there would be no way to build. Lumber from these wild areas was also sold for other purposes, like building additional railroad tracks. Many people traveled through these previously forested areas, so keeping them safe and free of fires might have encouraged more people to migrate.
- **Open response** (ref 369385-ManagedInteractive, column secondary; inferred Q13) - required=(unset)
  > In the early 1900s, the United States government created the Forest Service. They decided it was best to put out fires right away rather than letting them burn. Putting out wildfires as quickly as possible is called Fire Suppression.
  > How do you think forests change when wildfires are put out quickly for many years?
  - Teacher Edition question wrapper (ref 26785-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Answers will vary. Forests that are allowed to grow for a long time without a fire will have more trees and other plant life. They can be overgrown and thick with vegetation. They may also have a lot of dead branches on the ground that take a long time to decompose.
    - Teacher tip:
      > Understanding fire suppression is a major goal of this module. This question can be used to gauge students' initial ideas around this concept.

#### A1.P5 - Are wildfires burning more land than in the past? (page id 162886)

Purpose: Data reading: acres burned 1990-2023 trend graph; claim a trend and justify from the graph. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174415-Embeddable::Xhtml, column primary):
  > Wildfires occur all over the world. Recently, in the United States, there have been some of the most intense and damaging wildfires of all time. Are these large fires the new normal? Will we continue to see wildfires like this over the next few decades? Scientists are thinking about these questions and this module will help you think about these questions, too.
  > Some areas are more prone to wildfire than others. In the United States, they occur most frequently in the western states like California, Montana, and Idaho. The map below highlights the states that are considered part of the western U.S. The graph shows the amount of acres that wildfires have burned in this region. Examine the graph and answer the questions below.

Section 2 (layout `40-60`, 10 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26788-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Answers will vary.
    > Some years may have more acres burned because there is higher drought, which is a main factor in whether or not a wildfire will start. There may have been a greater effort to stop fires in some years compared to others as well. More precautions against fires may have been taken after a really bad fire season the year before.
  - Teacher tip:
    > If students are struggling with this question, help them realize that even though the trend in acres burned is increasing, there are some years that are lower than others. There are even consecutive years where the burned area has decreased every year. But overall, the burnt area is still much higher than it used to be.
- **Image** (ref 369389-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/westernunitedstates.png
  - caption: The states included in the western United States.
  - credit: Trudi Lord/chatGPT
- **Image** (ref 369390-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/island/fires-southwest.png
  - caption: The number of acres burned by wildfires in the Southwestern United States every year from 1990-2023. The dotted line shows the overall trend in acres burned.
  - credit: National Interagency Fire Center
  - creditLink: https://idahoforests.org/content-item/fire/
  - Teacher Edition question wrapper (ref 26792-Embeddable::EmbeddablePlugin, location=bottom):
    - Teacher tip:
      > The general trend of wildfire frequency in the western U.S. is that it is increasing with time. From the 1950s to 1980, there were only around 1 million acres of burned area a year. Since then, the trend has steadily increased, and almost exponentially so. There are some years that are lower than others, but many recent years have seen multimillions of acres burned.
- **Teacher Edition window shade** (type `theoryAndBackground`, initialOpenState=True, ref 26789-Embeddable::EmbeddablePlugin):
  > The goal of this first activity is to have students investigate the phenomena of wildfires in the western part of the United States. **Students explore real-world data on the frequency of wildfires and the acres burned to come up with their own ideas about both the trends in the data and what might be causing the fluctuations.** Students will also begin to consider what makes wildfires hazardous and impact people and their communities.
- **Multiple choice** (single-answer; ref 369386-ManagedInteractive, column secondary; inferred Q14) - required=(unset), enableCheckAnswer=False, customFeedback=True, layout=vertical
  > Examine the graph.
  > What trend do you see in the amount of acres burned from 1990 to 2023?
    - [CORRECT] Overall increase - choiceFeedback: "Correct! The dotted line on the graph shows an upward trend!"
    - [ ] Overall decrease - choiceFeedback: "Look at the dotted line on the graph, that is the trend line. Is it going up or down?"
    - [ ] No trend - choiceFeedback: "Look at the dotted line on the graph, that is the trend line. Is it flat or going up?"
  - Teacher Edition question wrapper (ref 26786-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
- **Open response** (ref 369387-ManagedInteractive, column secondary; inferred Q15) - required=False
  > Use the graph to explain your answer.
  - hint: Look at the dotted line on the graph, which represents the trend in number of acres burned!
  - Teacher Edition question wrapper (ref 26787-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > In general, an increasing amount of acres have burned per year from 1990 to 2023. All of the years with the highest number of acres burned have been in the 21st century.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26791-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Student answers will vary.

#### A1.P6 - Are wildfires staying wild? (page id 162887)

Purpose: Wildfire as hazard to people: 2017 Southern California fires, who is at risk and why. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174416-Embeddable::Xhtml, column primary):
  > Wildfires can start naturally by lightning. However, about 85% of wildfires are started by people either accidentally or on purpose (with the intent to cause harm). Faulty electrical wires, campfires, and cigarettes often provide the spark that starts a fire. Below is a map of wildfires that were burning in December 2017 in Southern California.
  > One reason why these fires were so dangerous was because they were close to major cities. Below is a map of Los Angeles County. Around 10 million people live in this part of California and were at risk when the fires approached. Los Angeles County is very diverse, with people of many different backgrounds, ages, and income levels.

Section 2 (layout `40-60`, 10 embeddables):

- **Text block** (ref 174417-Embeddable::Xhtml, column secondary, callout):
  > Scientists use many different tools and models to monitor wildfires as they form and spread. Predicting where and when a wildfire could reach a city can help people and communities prepare for the hazards that wildfires bring.
  > When a wildfire spreads near a place where people live or work, that area is at risk of loss and damage by the wildfire.
- **Teacher Edition window shade** (type `teacherTip`, initialOpenState=True, ref 26794-Embeddable::EmbeddablePlugin):
  > There is a critical distinction between a **wildland fire as a natural phenomenon that doesn't threaten human life or property and a wildfire that is a wildland fire that is threatening human life or property. ** The fires that include factors that are hazardous to humans can be described as a natural hazard. It is important to help your students understand the distinction.
  > A **wildland fire** is a natural phenomenon.
  > A **wildfire** becomes a natural hazard when it occurs near people and causes damage to property and are hazardous to human health, life or property, including smoke, and the fire itself.
  > It is important to note that naturally occurring fires can benefit native vegetation, animals and ecosystems that have evolved with fires.
- **Multiple choice** (select-many; ref 372813-ManagedInteractive, column secondary; inferred Q16) - required=(unset), enableCheckAnswer=True, customFeedback=(unset), layout=vertical
  > What kinds of hazards can wildfires bring? Check all that apply.
    - [CORRECT] Smoke
    - [CORRECT] Strong Winds
    - [CORRECT] Mudslides
    - [CORRECT] Fire
- **Open response** (ref 372814-ManagedInteractive, column secondary; inferred Q17) - required=(unset)
  > Look at the map and find the city called Long Beach.
  > How might the wildfires impact the people living in Long Beach?
  - Teacher Edition question wrapper (ref 28507-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Answers will vary. The people in Long Beach are the most likely to experience wildfire smoke and strong winds that lower air quality and makes people stay inside. The smoke direction and density, and where the fires move, depend on the wind direction and strength. If the wind is strong enough, Long Beach may be threatened by the fire itself.
- **Multiple choice** (single-answer; ref 369393-ManagedInteractive, column secondary; inferred Q18) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Are there certain groups of people that you think are more at risk than others when wildfires move close to the city?
    - [CORRECT] Yes
    - [ ] No
  - Teacher Edition question wrapper (ref 26795-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
- **Open response** (ref 369392-ManagedInteractive, column secondary; inferred Q19) - required=False
  > Explain your answer.
  - Teacher Edition question wrapper (ref 26793-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Answers will vary.
      > Yes, there are groups of people that are more at risk when wildfires grow close to a city. Those with breathing issues will be impacted by the smoke in the air. Those who are too sick and unable to move easily are also at higher risk because it is much harder for them to evacuate. Also, people who live on the outskirts of the city, surrounded by trees and vegetation are more vulnerable to wildfires than people in the middle of the city. People who have less money may not be able to afford to evacuate or have access to transportation. Lastly, emergency workers who are necessary to fight the fire and take care of people injured in the fire cannot leave.
    - Teacher tip:
      > Students may recognize the socio-economic status can play a role in wildfire risk. Some people can afford to evacuate and some cannot. Consider discussing this with students more deeply at the end of this activity. Discussion points are listed on the next page.
      > For tips on discussing natural hazards from a personal and social perspective, please see our guide to Addressing Socioscientific Issues in the Classroom [https://docs.google.com/document/d/16g2nEsaGj1DYQ1jAPHpO36FQxMzY5X-RFqmDeHsq84s/edit?usp=sharing].
- **Image** (ref 369394-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/dec-2017-CAfires.png
  - altText: This image shows the location of ten Southern California wildfires that burned in December of 2017.
  - caption: Location of Southern California wildfires in December of 2017.
  - creditLink: https://en.wikipedia.org/wiki/2017_California_wildfires
  - creditLinkDisplayText: Wikipedia

#### A1.P7 - What happens when wildfires come too close? (page id 162888)

Purpose: Hazard / impact / risk vocabulary; list impacts near and far from a fire (video). Page layout `l-full-width`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174418-Embeddable::Xhtml, column primary):
  > You have now seen that there is an upward trend in the number of acres wildfires burn. Scientists agree! They have noticed this trend and are studying the wildfires of the past in order to help predict wildfires in the future.
  > In this module, you will learn more about the scientific factors that influence wildfires and consider the risks and impacts of wildfires to people and their communities both now and in the years to come.

Section 2 (layout `full-width`, 9 embeddables):

- **Teacher Edition window shade** (type `theoryAndBackground`, initialOpenState=True, ref 26796-Embeddable::EmbeddablePlugin):
  > An important concept that forms the basis and motivation for this module is the understanding of hazards, impacts, and risk. These three words will be repeated throughout the module. Students should practice using these terms and distinguish between them.
  > **A hazard is anything that has the potential to harm people or the environment.** The two hazards of wildfires are smoke and fire.
  > **An impact is an outcome of a hazard.** Impacts can be positive or negative. Negative impacts of fire are buildings burning down, ecosystems being destroyed, and many others. Positive impacts include new vegetation growth and elimination of invasive species.
  > **Risk is the likelihood of a hazard to cause a specific impact.** For example, southern California is at a high risk (degree of likelihood) of fire (the hazard) burning down homes (impact) when there is severe drought in the area. Risk involves some level of uncertainty with prediction because we can never exactly know what is going to happen.
- **Video** (ref 369395-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/wildfire2a.mp4
  - caption (`prompt` field): A wildfire burns on the side of a freeway running through Los Angeles.
  - credit: Forrestbro, 2016, iStock Video ID: 578510658
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26797-Embeddable::EmbeddablePlugin):
  > *This is a great place to stop and elicit students’ initial ideas about the hazards and risks of wildfires.*
  > This activity has introduced the socio-economic issues that arise when communities prepare for wildfires and other natural disasters. This topic will be visited again later in the module. However, because of the complexity of this issue the module will only address a few of these issues.
  > At this point, eliciting students’ initial ideas about risks to different populations is important. Both preparing for wildfires (buying supplies and staying put) and evacuating (access to reliable transportation and having a safe place to go) can be expensive. Asking questions like, “Why is it more difficult for older people or sick people to prepare for a wildfire?” and "Why is it more difficult for people from low socioeconomic communities to evacuate during a wildfire?" will generate rich class discussions. For tips on discussing natural hazards from a personal and social perspective, please see our guide to Addressing Socioscientific Issues in the Classroom [https://docs.google.com/document/d/16g2nEsaGj1DYQ1jAPHpO36FQxMzY5X-RFqmDeHsq84s/edit?usp=sharing].
  > You can use any online or off-line tool to record student ideas as they progress toward an explanatory model of the phenomenon and guiding question: **How will wildfire risks and impacts change over the next 100 years? ** Some teachers ask students to do this individually in a lab notebook while others have found that recording student ideas in a public place, such as a poster or a shared online document, is helpful.
- **Open response** (ref 369396-ManagedInteractive, column primary; inferred Q20) - required=(unset)
  > List three ways that you think the wildfire in the video impacts this area.
  - defaultAnswer (pre-filled text): "1.\n\n\n2.\n\n\n3."
  - Teacher Edition question wrapper (ref 26798-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Student answers will vary. Answers may include:
      > * Roadways may be closed, leaving people unable to go to work, school, or the hospital.
      > * People's homes may burn down.
      > * City buildings, including hospitals, schools, and grocery stores may burn.
      > * Smoke may spread and cause breathing problems to people in the area.
      > * Ashes may fall in nearby areas.
- **Open response** (ref 369398-ManagedInteractive, column primary; inferred Q21) - required=(unset)
  > Explain how people could be affected by this wildfire even if they are not near it.
  - Teacher Edition question wrapper (ref 26799-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > First, smoke can travel very far and cause health problems to people in nearby and far away states. Second, family and friends living far away may worry about people living in the area with the fire. Finally, sometimes, people evacuate a town when there is a fire and move into neighboring towns that are not prepared or equipped to host a large group of people.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26800-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Student responses will vary.
  - Teacher tip:
    > Make sure to check the real-time Class Dashboard to review students' answers to this question.
    > You can launch the dashboard from the STEM Resource Finder. See the (dashboard instructions [https://docs.google.com/document/d/1C_6hiZzdSF_p6edhJeY_q_SvulFEPlawo7OKSaF7E88/edit?usp=sharing]) for help.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26801-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Correct!

#### A1.P8 - Summary Page (page id 162889) [completion page]

Purpose: Auto-generated completion/summary page. Page layout `l-full-width`.

(No sections or embeddables. `is_completion=true`: the runtime generates this page.)

### Activity 2 - Earth, Wind, and Wildfire (activity id 14177)


#### A2.P1 - Fire season (page id 162890)

Purpose: Fire season and the 2018 Camp Fire as the anchoring case for Activity 2. Page layout `l-6040`.


Section 1 (layout `full-width`, 3 embeddables):

- **Text block** (ref 174419-Embeddable::Xhtml, column primary):
  > Due to the many wildfires in the United States and beyond, people have become more aware of fire season, the time of the year when most wildfires occur. Fire season in the United States typically starts in June and continues through December. During fire season, people who live in areas where wildfires typically occur, watch the news closely. They want to see where fires currently are, what direction they are moving, and if they might be in smoke range.
- **Open response** (ref 369400-ManagedInteractive, column primary; inferred Q1) - required=False
  > Look at the graph to the right. It shows the number of very expensive disasters each month. Wildfires are shown in the color orange.
  > Why do you think there are more wildfires in the summer and fall than there are in the winter and spring?
  - Teacher Edition question wrapper (ref 26803-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Answers will vary.
      > Temperatures are much warmer in the summer and fall than at other times of the year, which means vegetation may be drier and burn more readily.
    - Teacher tip:
      > It is common to think about natural conditions that cause fires to start more during the summer and fall than winter and spring, and this is partly true. However, the main reason there are more fires in the summer and fall is because people are outside more during those times. Carelessness with open flames with grilling or making a campfire, as well as the use of fireworks are the main causes of fires in the summer months. More fires are reported on the 4th of July than any other day of the year!
- **Image** (ref 372277-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/island/bdd-climatology.png
  - caption: The monthly climatology of U.S. billion-dollar weather and climate disasters from 1980 to 2026, showing which months have the greater frequency of disasters (height of bar) and which types of events (colors) are most likely to occur in a given month.
  - creditLink: https://www.climatecentral.org/climate-services/billion-dollar-disasters/climatology
  - creditLinkDisplayText: NOAA NCEI Billion-dollar Disasters webpage

Section 2 (layout `40-60`, 7 embeddables):

- **Teacher Edition window shade** (type `framing`, initialOpenState=True, ref 26802-Embeddable::EmbeddablePlugin):
  > The goal of this activity is to have students **investigate the role that different factors play in wildfire spread**. Students will use the Wildfire Explorer model and work with variables like moisture content (drought level), wind speed and direction, and topography (slope of terrain) and compare both how fast wildfires spread and how many acres they cover.
  > Students will use the model to set up different “controlled” experiments. Students place sparks under different conditions and begin to develop ideas about how each variable changes the outcome of the fire. For example, the more water in the system, the more moisture plants have and the slower they are to burn. Students will be able to relate each variable in the model to the Fire Triangle. Once students explore each variable, they will be asked to apply their understanding to a real-world case study: the Camp Fire in California.
- **Text block** (ref 174420-Embeddable::Xhtml, column secondary, callout):
  > During the 2018 wildfire season, a wildfire in California called the Camp Fire started due to a spark from a broken power line (pictured to the right). This wildfire burned for 17 days, spread over 153,336 acres, and destroyed 18,804 homes and other buildings. The Camp Fire was one of the deadliest and most destructive wildfires in California history.
  > In this activity, you will investigate how environmental factors affect how and where wildfires spread.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26804-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > The fire moves in the direction that the wind is blowing. Almost no burning occurs against the wind.
- **Teacher Edition window shade** (type `teacherTip`, initialOpenState=True, ref 26805-Embeddable::EmbeddablePlugin):
  > **The Wildfire module includes a real-time Class Dashboard, which you can launch from the STEM Resource Finder.**
  > You can use the Class Dashboard (dashboard instructions [https://docs.google.com/document/d/1SMEhpT04t5xX6h1VxUQTxIyt0JnMUTIpT8ivM_0YTOo/edit?tab=t.7a6mlhxz39tx#heading=h.24vx58gpmngp&usp=sharing]) to quickly assess students' understanding.
  > In this activity, students will begin using the Wildfire Explorer model and taking snapshots of their model after running different experiments. You can see your students' snapshots in the Class Dashboard.
- **Image** (ref 369402-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/CampFire.jpg
  - caption: On the morning of November 8, 2018, the Camp Fire erupted 90 miles north of Sacramento, California. By evening, the fast-moving fire had charred around 18,000 acres.
  - creditLink: https://en.wikipedia.org/wiki/Camp_Fire_(2018)#/media/File:Camp_Fire_oli_2018312_Landsat.jpg
  - creditLinkDisplayText: NASA (Joshua Stevens) - NASA Landsat 8 Operational Land Imager
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26806-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Teacher tip:
    > The arrows in the visualization represent the wind speed and direction during the Camp Fire.

#### A2.P2 - The Fire Triangle (page id 162891)

Purpose: The Fire Triangle (heat, fuel, oxygen) introduced by video; fuels and ignition. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174421-Embeddable::Xhtml, column primary):
  > Wildfires are a naturally occurring phenomenon that have been happening as long as there have been things to burn. People have been avoiding, and sometimes harnessing, the power of wildfires for thousands of years.
  > Recently, technological advances have allowed more intense study of wildfires. This has led to a better understanding of the causes, spread, and methods to control wildfires.

Section 2 (layout `40-60`, 12 embeddables):

- **Teacher Edition window shade** (type `theoryAndBackground`, initialOpenState=True, ref 26807-Embeddable::EmbeddablePlugin):
  > The Fire Triangle is a simple way of understanding the interdependent ingredients needed for a fire.
  > **Heat** is responsible for the initial ignition of fire and is also needed to maintain the fire. Heat allows fire to spread by drying out and preheating nearby fuel and warming surrounding air.
  > **Fuel** is any kind of material that is combustible and is often characterized by its moisture content, its quantity, and how it is spread over a landscape. The moisture content determines how easily the fuel will burn.
  > **Oxygen** is required for fires to burn. Oxygen supports the chemical process when fires burn. Wind replenishes oxygen.
- **Open response** (ref 369404-ManagedInteractive, column secondary; inferred Q2) - required=False
  > Watch the video.
  > According to the video, what are the three components needed for a wildfire?
  - Teacher Edition question wrapper (ref 26808-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > The three components needed for a wildfire are heat, fuel, and oxygen.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26809-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > According to the video, heat sources include the sun, lightning, or a smoldering match.
  - Teacher tip:
    > The video mentions that 90% of all wildfires are started either accidentally or purposefully by people. This is a good time to have a discussion about what ways people can cause wildfires. Answers include campfires, matches, fireworks, grills, heating appliances, and power lines.
- **Multiple choice** (select-many; ref 372278-ManagedInteractive, column secondary; inferred Q3) - required=(unset), enableCheckAnswer=False, customFeedback=False, layout=vertical
  > Which of the following can become fuel for a wildfire? Select all that apply.
    - [CORRECT] Dead grasses, leaves, or trees - choiceFeedback: "Check the video again! Dead vegetation is flammable!"
    - [CORRECT] Dry grasses, leaves, or trees - choiceFeedback: "Check the video again! Dry vegetation is flammable!"
    - [CORRECT] Living pine trees and evergreens
    - [ ] Living grasses, leaves, or trees with lots of moisture
  - Teacher Edition question wrapper (ref 27999-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Dead and dry vegetation is flammable. Living pine trees and evergreens often contain oils that also make them flammable.
    - Distractors explanation:
      > Moist vegetation is slower to burn.
    - Teacher tip:
      > In this activity, students will learn more about how the moisture in different types of vegetation impacts wildfire spread.
- **Multiple choice** (select-many; ref 371163-ManagedInteractive, column secondary; inferred Q4) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > Think about making a fire when you are camping or cooking outside.
  > Which of the following are true about when a fire starts? Check all that apply.
    - [CORRECT] The temperature of the fuel near the fire increases. - choiceFeedback: "When you light a match under a branch, what happens to the temperature of that branch?"
    - [CORRECT] Moisture in the fuel near the fire evaporates. - choiceFeedback: "What happens when a wet twig is heated? Does it burn right away or does it dry out first?"
    - [CORRECT] When fuel reaches a high temperature, it catches fire. - choiceFeedback: "Think about lighting a match next to a blade of grass and a large tree. Which would catch fire more quickly?"
    - [CORRECT] Small fuel (leaves and twigs) takes less time to heat up than large fuel (logs).
  - Teacher Edition question wrapper (ref 28000-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > All of these choices are correct!
- **Teacher Edition window shade** (type `diggingDeeper`, initialOpenState=False, ref 26810-Embeddable::EmbeddablePlugin):
  > Ask students to do some research on where in the United States these types of landscapes are found. In fact, these types of landscapes can be found in almost every state in the U.S.
  > Begin to have students think about how fires in these areas may behave differently. The video, at 0:33, shows the three types of landscapes and the fires they support are very different. Ask students why they think that is. It is one of the concepts we will address in this activity.
- **Video** (ref 369407-ManagedInteractive, column primary): https://s3.amazonaws.com/has-production/resources/geohazard-wildfire/842163_CL101_007_WILDFIRES_V03.mp4
  - credit: NG Digital Studio
- **Image** (ref 369406-ManagedInteractive, column primary): https://s3.amazonaws.com/has-production/resources/geohazard-wildfire/FireTriangle.png
  - caption: The Fire Triangle, showing the three components needed for fire.
  - credit: Wikipedia Commons
  - Teacher Edition question wrapper (ref 26811-Embeddable::EmbeddablePlugin, location=top):
    - Teacher tip:
      > The Fire Triangle is used as the framework throughout the module.

#### A2.P3 - Not all wildfires behave the same way (page id 162892)

Purpose: SIM 1 - Drought Investigation: first use of Wildfire Explorer and Hazbot; two-zone comparison of drought level. Page layout `l-full-width`.


Section 1 (layout `full-width`, 6 embeddables):

- **Text block** (ref 174422-Embeddable::Xhtml, column primary):
  > Wildfire behaviors depend on several environmental factors. One important factor is the level of drought an area is experiencing. A drought is a long period of unusually dry weather caused by warm temperatures, a lack of rain, or both. During a drought, heat causes water to evaporate from the soil and plants into the air. When plants lose too much water, they catch fire much more easily.
  > For example, the photos show a similar landscape. Vegetation like grass, shrubs, and trees can lose moisture when drought lasts a long time.
  > - Photo 1 on the left shows dry grass on hills during a drought.
  > - Photo 2 on the right shows green grass on hills during normal conditions.
- **Image** (ref 372290-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/DryandRainySeasons2.png
  - altText: Left photo shows dried vegetation on hills. Right photo shows green vegetation on hills.
  - caption: Photo 1 shows dried vegetation on hills during a drought. Photo 2 shows green vegetation on hills in normal conditions.
  - credit: Left: Bureau of Land Management (Spring Basin Wilderness area, Oregon), Right: lya Grigorik (Morro Bay)
- **Text block** (ref 175359-Embeddable::Xhtml, column primary):
  > The Wildfire Explorer is a model that allows you to simulate wildfires similar to what scientists do when they study wildfires.
  > The model has two zones that you can set to compare wildfires burning under different environmental conditions. Your first investigation with Wildfire Explorer will compare how drought level, like in the photos above, may affect wildfire spread.
  > The hint below shows an example of the two zones and setup box. Read the instructions below and then set up the model yourself!
- **Text block** (ref 174906-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Drought Investigation
  > First, look at the photos above. Photo 1 shows mostly hills with dry vegetation. Photo 2 shows mostly hills with green vegetation.
  > 1. Click Setup.
  > 2. Click on Zone 1. Adjust the terrain type, vegetation type, and drought index to match Photo 1.
  > 3. Click on Zone 2. Adjust the terrain type, vegetation type, and drought index to match Photo 2.
  > 4. Click Next, then OK!
  > 5. Place one Spark in each zone.
  > 6. Start the model.
  > Watch the fire spread! You can change the setup and run the model as many times as you like.
- **Image** (ref 372279-ManagedInteractive, column primary, header name "Hints"): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-1-B.png
  - caption: Wildfire Explorer allows you to set up different environmental conditions in each zone so that you can compare wildfire spread!
- **Teacher Edition window shade** (type `howToUse`, initialOpenState=True, ref 28732-Embeddable::EmbeddablePlugin):
  > This is the first model-based task with the Wildfire Explorer and Hazbot. For each of these tasks, students are given step-by-step instructions and graphical tips. After they set up and run the model, they can click the Hazbot Analysis button to get help setting up their investigation.
  > After the Wildfire Explorer, there are a series of questions in the CER format. These questions are unlocked after the student runs the simulation at least once and clicks Hazbot Analysis at least once.
  > You may find it helpful to download and/or print the Quick Start Guide [https://docs.google.com/document/d/1jg-adtjRhgZvJjuh-OhaWDhN1SyhyPgp97q_jDTL5GM/edit?usp=sharing].

Section 2 (layout `full-width`, 12 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 27662-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Student answers to this question will vary based on their model setup. In general, they should be reporting more acres burned in the drier zone.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26813-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Medium drought, which is the highest level of drought in this version of the model, will produce the fastest wildfire spread.
  - Teacher tip:
    > If students have trouble answering this question, make sure they are experimenting with different drought levels, which they can access in the Terrain Setup window. Students should keep other variables constant in the experiment.
- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106053-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q5)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&forestWithSuppressionAvailable=false&hazbotRules=23&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26812-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > This is the first time students will have a chance to use the Wildfire Explorer model.
      > To begin, students will experiment with drought level. To change the drought level, open the model **Setup** box by clicking the button in the bottom toolbar. The color of the zone will change based on the drought level selected.
      > In order to unlock the questions below this model, students must run the simulation at least once and click the “Hazbot Analysis” button.
      > At that point, Hazbot will review the student’s model setup and guide students if needed. After clicking the Hazbot Analysis button, the questions below will be unlocked and stay open. Students can then decide whether to continue investigating with the model or move on to answer the questions.
- **Image question (snapshot of the simulation, with drawing tools)** (ref 372284-ManagedInteractive, column primary; linked to 106053-MwInteractive as `snapshotTarget`; inferred Q6) - required=(unset), backgroundSource=snapshot, snapshotTarget=interactive_833945, hideDrawingTools=[], stampCollections=[]
  > After the fires are done spreading in both zones, take a snapshot.
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 28214-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/snapshot-23.png]
    - Teacher tip:
      > More acres were burned in the zone with drought.
      > Students may notice that the fire spread between zones 1 and 2. The model landscape is continuous and fire will spread from one zone to another. Students may also notice that the speed of the spread differs if and when the fire hits the other zone.
- **Open response** (ref 370873-ManagedInteractive, column primary; inferred Q7) - required=(unset)
  > Describe what differences you noticed about how the wildfire spread in the two zones? Use evidence from your snapshot.
  - Teacher Edition question wrapper (ref 27661-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Student responses may include:
      > Wildfire spreads faster in Zone 1 (drought) than in Zone 2 (no drought), as shown in the simulation visualization.
- **Multiple choice** (single-answer; ref 369409-ManagedInteractive, column primary; inferred Q8) - required=(unset), enableCheckAnswer=False, customFeedback=True, layout=vertical
  > In which zone did the wildfire spread faster?
    - [ ] Zone with no drought - choiceFeedback: "Run the model again with a spark in each zone. Notice how quickly the fire spreads in the drier area compared to the one with more moisture."
    - [CORRECT] Zone with drought
  - Teacher Edition question wrapper (ref 28215-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The zone with the higher level of drought should have shown faster fire spread.
- **Open response** (ref 370874-ManagedInteractive, column primary; inferred Q9) - required=(unset)
  > Explain how the drought level may have affected the wildfire spread.
  > Hint: Consider how much moisture is in the plants.
  - Teacher Edition question wrapper (ref 27663-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Students might say something like this:
      > A drought makes plants dry because they lose water. When plants are dry, they can catch fire more easily. This means that when a spark lands, the fire can start faster and spread more quickly because the plants don’t have much moisture to slow it down.
    - Teacher tip:
      > Drought conditions reduce the moisture content of vegetation, which lowers the amount of heat energy required for ignition. Normally, energy from the fire must first be used to evaporate water within the vegetation before combustion can occur. When moisture levels are low, less energy is needed for this phase change, allowing more energy to contribute directly to combustion. As a result, vegetation ignites more readily and wildfire spreads more rapidly under drought conditions.

#### A2.P4 - Red Flag Warning (page id 162893)

Purpose: SIM 2 - Wind Investigation: wind speed and direction; introduces the Graph tab; compare against a supplied 0 mph reference. Page layout `l-full-width`.


Section 1 (layout `full-width`, 3 embeddables):

- **Text block** (ref 176057-Embeddable::Xhtml, column primary):
  > In the last investigation, you learned that drought can make wildfires spread faster. Often wildfire warnings are issued for regions where the vegetation is dry and winds are strong. Some areas get evacuation warnings, while others do not. Why?
  > Use the Wildfire Explorer to investigate how the speed and the direction of wind can affect wildfire spread.
- **Text block** (ref 174423-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Wind Investigation
  > - Click Setup.
  > - Leave the zones as they are and click Next.
  > - Use the slider to change the wind speed.
  > - Rotate the arrow in the compass to set the wind direction.
  > - Click on the spark in the bottom menu bar and place sparks in the map.
  > - Click the play button.
  > Watch the fire spread! You can change the setup and run the model as many times as you like.
- **Image** (ref 372287-ManagedInteractive, column primary, header name "Hints"): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-2.png
  - caption: Change the wind direction and speed on the second page of the model Setup. The wind is the same for all zones in the Wildfire Explorer.

Section 2 (layout `full-width`, 16 embeddables):

- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106054-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q10)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&forestWithSuppressionAvailable=false&hazbotRules=24&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26823-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > The Wildfire Explorer has multiple zones. Unlike drought and vegetation type, which can be set per zone, the wind speed and direction apply to all the zones in the model.
- **Text block** (ref 174907-Embeddable::Xhtml, column primary, callout):
  > You might have noticed the Graph tab on the Wildfire Explorer. It shows you the number of acres burned in each zone.
  > Here's a snapshot of the burned area of a wildfire that burned with no wind (0 mph). It includes the graph showing the acres burned.
  > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/NoWind.png]
- **Image question (snapshot of the simulation, with drawing tools)** (ref 370876-ManagedInteractive, column primary; linked to 106054-MwInteractive as `snapshotTarget`; inferred Q11) - required=(unset), backgroundSource=snapshot, snapshotTarget=interactive_833954, hideDrawingTools=[], stampCollections=[]
  > Go back to the model and set the wind speed to 20 mph and place a spark in the same area as the snapshot to the left. Then, run the model.
  > Open the Graph while the fire is burning to watch its progress.
  > Take a snapshot after the wildfire has stopped burning.
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 28002-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/TED-WindExample.png]
    - Teacher tip:
      > There is always a direction to the wind. By default, it is pointing south.
- **Multiple choice** (single-answer; ref 369412-ManagedInteractive, column primary; inferred Q12) - required=(unset), enableCheckAnswer=False, customFeedback=(unset), layout=vertical
  > Compare the number of acres burning in the 0 mph snapshot with your 20 mph snapshot.
  > Which wind speed burned more acres of land?
    - [ ] The 0 mph wind burned more land.
    - [CORRECT] The 20 mph wind burned more land.
    - [ ] Both wind speeds burned a similar amount of land.
  - Teacher Edition question wrapper (ref 27664-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The student should see that more area is burned with a 20 mph windspeed.
- **Multiple choice** (single-answer; ref 369414-ManagedInteractive, column primary; inferred Q13) - required=(unset), enableCheckAnswer=False, customFeedback=True, layout=vertical
  > How does wind direction affect where the wildfire spreads?
    - [CORRECT] Wildfires spread more in the direction the wind is blowing FROM.
    - [ ] Wildfires spread more in the direction the wind is blowing TOWARD. - choiceFeedback: "Run the model again and watch the direction that the fire spreads. Does it match the direction that the compass points?"
    - [ ] Wildfires spread evenly in all directions regardless of the wind direction. - choiceFeedback: "Reset the model and increase the wind speed. Then watch how the fire spreads."
  - Teacher Edition question wrapper (ref 27665-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Fire primarily burns in the direction that the wind is blowing. Other factors (like terrain) may influence how much the fire spreads in other directions.
- **Multiple choice** (single-answer; ref 369416-ManagedInteractive, column primary; inferred Q14) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > When a wildfire is spreading, the model shows a black burned area with a red fire front.
  > Which wind speed has the largest fire front?
    - [ ] 0 mph - choiceFeedback: "Reset the model and increase the wind speed. Then watch how the fire spreads."
    - [ ] 10 mph - choiceFeedback: "Try running the model again with different windspeeds. Watch the red fire front. Do higher or lower wind speeds produce a larger fire front?"
    - [ ] 20 mph - choiceFeedback: "Try running the model again with different windspeeds. Watch the red fire front. Do higher or lower wind speeds produce a larger fire front?"
    - [CORRECT] 30 mph
  - Teacher Edition question wrapper (ref 27666-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The higher the windspeed, the larger the fire front.
- **Multiple choice** (single-answer; ref 370877-ManagedInteractive, column primary; inferred Q15) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > Which side of the Fire Triangle does higher wind speed increase?
    - [ ] The amount of fuel - choiceFeedback: "Incorrect! Think about what happens when the wind blows and air moves."
    - [ ] The amount of heat - choiceFeedback: "Incorrect! Think about what happens when the wind blows and air moves."
    - [CORRECT] The amount of oxygen - choiceFeedback: "Correct! Strong winds blow a large amount of oxygen onto the fire."
    - [ ] Wind does not increase the amount of Fuel, Heat, or Oxygen - choiceFeedback: "Incorrect! Think about what happens when the wind blows and air moves."
  - Teacher Edition question wrapper (ref 27667-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > High winds add more oxygen to the fire.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26819-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > The fire spread much faster and had a much thicker fire front area when I ran the model with high wind speed compared to low wind speed. I set the wind blowing to the south in both experiments, ran the model for 1 day and seven hours, and the fire reached the river in much less time with a high wind speed.
  - Teacher tip:
    > Encourage students to use evidence from the model to support their claim in the previous question. Use the graph, observations of the fire front (the red area), and the time counter in the upper left as evidence from the model.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26820-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > The fire burns in the direction the wind is blowing. The fire does not burn against the wind or perpendicular to the wind.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26822-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Student answers will vary.
    > Students may mention that drought, wind speed, and wind direction are all unpredictable variables during a wildfire. Many areas in the western United States have been under drought conditions for years. But large precipitation events and increased snowfall can change that situation. During a wildfire, if the wind shifts direction, then the wildfire will change direction. When a wildfire encounters more fuel, then its speed can drastically change.
  - Teacher tip:
    > It is important for students to understand how these factors influence wildfire spread so they can build on this knowledge moving forward in the module. Encourage students to continue experimenting with the model to connect cause and effects between the factors and fire spread.
    > The relationships between these factors and fire spread can be summed up as follows:
    > - A higher drought level causes fire to spread faster. Dryer fuels more readily catch on fire and burn faster than fuels with higher moisture.
    > - Higher wind speeds cause fire to spread faster. The wind pushes the fire forward and can spread embers and spark ahead of the fire.
    > - The fire spreads fastest in the direction of the wind.

#### A2.P5 - The lay of the land (page id 162894)

Purpose: SIM 3 - Mountain Investigation: spark at bottom vs top of a mountain (slope). Page layout `l-full-width`.


Section 1 (layout `full-width`, 3 embeddables):

- **Text block** (ref 176059-Embeddable::Xhtml, column primary):
  > Wind and drought are just some of the factors that affect how fast wildfires can spread. Where a wildfire starts can also influence the spread of a wildfire.
  > Use the Wildfire Explorer to compare how the starting location of a fire affects wildfire spread in mountain terrains. Below, both zones are set to mountain terrain.
- **Text block** (ref 174424-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Mountain Investigation
  > - In Zone 1, place a spark at the bottom of a mountain.
  > - In Zone 2, place a spark at the top of a mountain.
  > - Start the model and observe the wildfire spread.
- **Image** (ref 372288-ManagedInteractive, column primary, header name "Wildfire Explorer Hint"): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-25.png
  - altText: Zoom and tilt the landscape to see the mountains. You can place sparks anywhere in the lanscape.
  - caption: Click on the landscape to zoom in, rotate, or tilt it to see the elevation in the mountains.

Section 2 (layout `full-width`, 11 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26826-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Fire moves more quickly uphill because the trees and other vegetation burning at the base of the hill preheat and dry out the trees right above them.
- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106055-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q16)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZoneFixedTerrain&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&forestWithSuppressionAvailable=false&hazbotRules=25&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26824-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > In order to compare the spread rate in each zone, students will need to keep the vegetation constant. The vegetation has been set to shrubs in all zones.
- **Image question (snapshot of the simulation, with drawing tools)** (ref 369421-ManagedInteractive, column primary; linked to 106055-MwInteractive as `snapshotTarget`; inferred Q17) - required=(unset), backgroundSource=snapshot, snapshotTarget=interactive_833973, hideDrawingTools=[], stampCollections=[]
  > After the fire stops, open the Graph. Click the "Show All Data" button.
  > Take a snapshot of the model with the graph open.
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 28003-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/TED-SlopeExample.png]
    - Teacher tip:
      > If students increase the wind in this task, it may be more difficult to see the uphill spread phenomenon as the fire will quickly move through the mountains. Ask them to slow the wind down and make sure they are placing one spark at a mountain peak and the other at the base of a mountain.
- **Multiple choice** (single-answer; ref 369418-ManagedInteractive, column primary; inferred Q18) - required=(unset), enableCheckAnswer=False, customFeedback=(unset), layout=vertical
  > As you watched the simulation, how do wildfires spread?
    - [CORRECT] Wildfires spread faster going uphill.
    - [ ] Wildfires spread faster going downhill.
    - [ ] Wildfires spread at the same speed uphill and downhill.
  - Teacher Edition question wrapper (ref 27668-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > When the spark is at the bottom of a mountain, the fire will preheat the vegetation above. This dries out the vegetation, making it more flammable and faster burning.
- **Open response** (ref 369420-ManagedInteractive, column primary; inferred Q19) - required=False
  > Based on your observations, which of the 3 elements of the fire triangle does topography change?
  - Teacher Edition question wrapper (ref 26827-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Student answers will vary.
      > Fire spreads faster uphill because heat from the fire rises and dries out the plants above it. When those plants become dry, they catch fire more easily, so the fire moves more quickly up the mountain.
    - Teacher tip:
      > Topography represents the heat side of the wildfire triangle. Wildfire spreads more rapidly uphill because heat from the fire rises and preheats and dries the vegetation uphill. This reduces the moisture content of the fuel ahead of the fire, lowering the energy required for ignition. As a result, combustion occurs more readily, leading to faster wildfire spread uphill.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26828-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Student answers will vary.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26829-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Student answers will vary.
    > Students may think that a fire travels faster downhill because they may be thinking about balls rolling uphill versus downhill.
  - Teacher tip:
    > If students are uncertain about how the terrain or the starting location of the spark affects the spread of a wildfire, encourage them to continue using the model to solidify their understanding.

#### A2.P6 - Slope style (page id 162895)

Purpose: Matchstick-slope video explains the uphill-spread mechanism (preheating). Page layout `l-full-width`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174425-Embeddable::Xhtml, column primary):
  > On the previous page, you watched wildfire spread quickly in mountainous terrain.
  > Watch the video below of a matchstick experiment. Note that there is no wind in the room and there is no sound in the video.
  > How does the experiment help you think about why fire spreads differently uphill compared to downhill?

Section 2 (layout `full-width`, 10 embeddables):

- **Video** (ref 369424-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Matchstick-slope.mp4
  - caption (`prompt` field): Matchstick experiment.
  - credit: Fire Research Management and Exchange System (FRAMES.gov)
- **Multiple choice** (single-answer; ref 372285-ManagedInteractive, column primary; inferred Q20) - required=(unset), enableCheckAnswer=True, customFeedback=(unset), layout=vertical
  > Take a look at each match as it is lit in the video.
  > What happens to the flame from each match at first?
    - [ ] The flame sinks
    - [CORRECT] The flame rises
    - [ ] The flame goes out right away
  - Teacher Edition question wrapper (ref 28217-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The flame rises. Eventually the bottom matches light the matches above them.
- **Multiple choice** (single-answer; ref 369425-ManagedInteractive, column primary; inferred Q21) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > In which experimental setup did the fire spread the fastest?
    - [ ] Flat plain
    - [ ] Gentle slope
    - [CORRECT] Steep slope lit at the bottom of the slope
    - [ ] Steep slope lit at the top of the slope
  - Teacher Edition question wrapper (ref 26831-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The fire spread the fastest on the steep slope. The fire below rises to preheat the matches above.
    - Teacher tip:
      > Just like a wildfire that starts at the base of a mountain spreads quickly upward, this experiment shows that fire moves faster uphill than downhill or on flat terrain.
- **Multiple choice** (select-many; ref 372286-ManagedInteractive, column primary; inferred Q22) - required=(unset), enableCheckAnswer=True, customFeedback=(unset), layout=vertical
  > What happens when heat from a fire gets close to vegetation? Select all that apply.
    - [CORRECT] The flames heat the vegetation
    - [CORRECT] Moisture in the vegetation evaporates
    - [CORRECT] The vegetation dries out
    - [CORRECT] Dry vegetation burns easily
  - Teacher Edition question wrapper (ref 28216-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > All of these choices are correct!
- **Open response** (ref 369426-ManagedInteractive, column primary; inferred Q23) - required=False
  > How does the match experiment help explain how wildfires spread in mountains?
  - Teacher Edition question wrapper (ref 26832-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Fire moves the fastest when lit at the bottom of a steep slope because it can easily reach and burn the other vegetation above it. The fire dries out the vegetation upslope, and it more readily burns when the heat from the fire gets near. More heat will result in greater fire spread.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26833-Embeddable::EmbeddablePlugin):
  > Ask students to relate this experiment to the Wildfire Explorer.
  > How does the experiment help them think about why fire spreads differently uphill compared to downhill?

#### A2.P7 - Putting it all together (page id 162896)

Purpose: Apply drought/wind/terrain to the Camp Fire animation. Page layout `l-6040`.


Section 1 (layout `40-60`, 10 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26834-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > The Camp Fire was so severe because the conditions were perfect for a big fire. There was very little rain, so the drought level was high and the fuels were very dry. The winds were also very strong, which pushes the fire along quickly and supplies lots of oxygen to fan the flames. The fire first started in hilly terrain and in an area with lots of vegetation. There was plenty of fuel to support the fire and allow it to grow.
  - Teacher tip:
    > If students are having difficulty answering this question, direct them to watch the Camp Fire animation again and think about what evidence the video provides. For example, students should be able to see how the wind influences the direction and spread of the fire.
- **Video** (ref 369428-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/CampFire_AMPM.mp4
  - caption (`prompt` field): Animation of the Camp Fire.
  - credit: NCAR and UCAR Science
- **Text block** (ref 174426-Embeddable::Xhtml, column secondary, callout):
  > In this activity, you have learned how the drought level, wind, and terrain affects wildfire spread. Using what you now know, examine the animation of the 2018 Camp Fire in California.
  > The environmental conditions immediately leading up to the Camp Fire were as follows:
  > - An unusually dry fall (very little rain)
  > - 95% of vegetation was considered to be at "medium drought" level
  > - 10% humidity (very low moisture in the air)
  > - High winds (25-30 mph)
  > Run the animation again and think about the factors listed above.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26835-Embeddable::EmbeddablePlugin):
  > Some questions to ask the students at this point include:
  > * Why do you think the Camp Fire stopped?
  > * How do you think that town could have prepared or reacted to this fire?
  > * How do drought, terrain, and wind affect the occurrence of wildfires? Do they help explain why wildfires occur in some areas more than others?
- **Multiple choice** (select-many; ref 374267-ManagedInteractive, column secondary; inferred Q24) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Despite what we learned about topography, the Camp Fire started in a valley. Why did it continue to spread so fast? (Choose all that apply.)
    - [CORRECT] There was lots of dry fuel
    - [CORRECT] There were strong winds
    - [ ] There was plenty of flat land around it
    - [ ] It started in a dry, brown grassland
  - Teacher Edition question wrapper (ref 28733-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
- **Multiple choice** (single-answer; ref 374268-ManagedInteractive, column secondary; inferred Q25) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > From the spread of the fire, you can tell that the wind was blowing which direction? North is up on the map.
    - [ ] Toward the northwest
    - [ ] Toward the northeast
    - [CORRECT] Toward the southwest
    - [ ] Toward the southeast
  - Teacher Edition question wrapper (ref 28734-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
- **Multiple choice** (single-answer; ref 374269-ManagedInteractive, column secondary; inferred Q26) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > If a fire warning was sent to the town of Paradise when the fire ignited, how long did they have to evacuate before it reached them?
    - [ ] Less than an hour
    - [CORRECT] About 3 hours
    - [ ] Nearly 5 hours
    - [ ] More than a day
  - Teacher Edition question wrapper (ref 28735-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!

#### A2.P8 - Share your thoughts! (page id 164152)

Purpose: Hazbot helpfulness survey for Activity 2. Page layout `l-6040`.


Section 1 (layout `full-width`, 4 embeddables):

- **Text block** (ref 176901-Embeddable::Xhtml, column primary, callout):
  > (empty)
- **Multiple choice** (single-answer; ref 374252-ManagedInteractive, column primary; inferred Q27) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=likert
  > Hazbot appeared while you were using the Wildfire Explorer in this activity.
  > How helpful was Hazbot?
    - [ ] Not at all helpful
    - [ ] Somewhat helpful
    - [ ] Very helpful
    - (no choice is marked correct)
- **Open response** (ref 374253-ManagedInteractive, column primary; inferred Q28) - required=(unset)
  > What was the most helpful hint you received from Hazbot?
- **Open response** (ref 374254-ManagedInteractive, column primary; inferred Q29) - required=(unset)
  > Was there anything you struggled with in this activity that Hazbot could have helped you with? Describe.

#### A2.P9 - Summary Page (page id 162897) [completion page]

Purpose: Auto-generated completion/summary page. Page layout `l-6040`.

(No sections or embeddables. `is_completion=true`: the runtime generates this page.)

### Activity 3 - Growth of a Wildfire (activity id 14178)


#### A3.P1 - Fires over the years (page id 162898)

Purpose: Data reading: number of fires flat but acres burned rising 1983-2025; why? Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174427-Embeddable::Xhtml, column primary):
  > Wildfires now make news throughout the year and are happening all over the world. News stories often show enormous fires and firefighters working to control the flames.
  > - Were wildfires always this bad?
  > - Are wildfires getting worse? If yes, what is causing wildfires to become worse?
  > The two graphs below show wildfire activity in the United States from 1983 to 2025. One graph shows the number of wildfires each year, and the other shows the number of acres burned. Each graph includes a trend line.

Section 2 (layout `full-width`, 12 embeddables):

- **Image** (ref 372399-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/island/Number-of-fires.png
- **Image** (ref 372400-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/island/Number-of-Acres.png
- **Multiple choice** (single-answer; ref 369431-ManagedInteractive, column secondary; inferred Q1) - required=(unset), enableCheckAnswer=False, customFeedback=True, layout=vertical
  > Look at the graph above. Complete this statement:
  > Based on the graph, from 1983 to 2025, the number of wildfires in the U.S. __________.
    - [ ] Increased - choiceFeedback: "Look at the graph again. The number of wildfires is represented by the red line."
    - [ ] Decreased - choiceFeedback: "Look at the graph again. The number of wildfires is represented by the red line."
    - [CORRECT] Stayed mostly the same - choiceFeedback: "The trend line is flat, which means it is about the same."
    - [ ] Went up and down without a clear trend - choiceFeedback: "Look at the graph again. While you are correct that the line goes up and down, look at the trend line."
  - Teacher Edition question wrapper (ref 26837-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct! There has been no long term increase or decrease in the number of wildfires.
- **Multiple choice** (single-answer; ref 369432-ManagedInteractive, column secondary; inferred Q2) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > Look at the graph above. Complete this statement:
  > Based on the graph, from 1983 to 2025, the amount of acres burned by wildfires in the U.S. has _______.
    - [CORRECT] Increased - choiceFeedback: "Correct!"
    - [ ] Decreased - choiceFeedback: "Look at the graph again. The dotted line shows the trend."
    - [ ] Stayed the same - choiceFeedback: "Look at the graph again. The dotted line shows the trend."
    - [ ] Went up and down without a clear trend - choiceFeedback: "Look at the graph again. Each year, the graph goes up and down. What is the overall trend?"
  - Teacher Edition question wrapper (ref 26838-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct! The number of acres burned has generally increased over time.
    - Teacher tip:
      > This graph shows that on average wildfires have become larger over time. While the number of fires has stayed relatively constant, the total area burned has increased.
- **Multiple choice** (single-answer; ref 372346-ManagedInteractive, column secondary; inferred Q3) - required=(unset), enableCheckAnswer=True, customFeedback=False, layout=vertical
  > Based on the data shown in both graphs, which statement can you make about wildfires in recent years?
    - [ ] On average, wildfires have burned about the same amount of area as in the past. - choiceFeedback: "Correct!"
    - [ ] On average, wildfires have burned a smaller area. - choiceFeedback: "Look at the graph again. The amount of acres burned is represented by the gray area."
    - [CORRECT] On average, wildfires have burned a larger area. - choiceFeedback: "Look at the graph again. The amount of acres burned is represented by the gray area."
    - [ ] There is not enough information to compare. - choiceFeedback: "Look at the graph again. Each year, the graph goes up and down. What is the overall trend?"
  - Teacher Edition question wrapper (ref 28004-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > There are the same number of fires but each one is burning more acres.
- **Open response** (ref 369430-ManagedInteractive, column secondary; inferred Q4) - required=(unset)
  > Why do you think these trends are happening?
  > Hint: Think about the Fire Triangle. Which component (fuel, oxygen, and heat) might have changed over time.
  - Teacher Edition question wrapper (ref 26836-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Student responses will vary.
      > After completing the past two activities, students may recognize that changes in environmental factors may play a role in both yearly changes and overall trends.
      > Over the last few decades, fire suppression has caused more fuel to build up in areas adapted to burn regularly.
      > Students may also mention climate change causing less rainfall and hotter temperatures that have increased the extent and intensity of drought. Drought conditions dry out fuel, causing more frequent and intense wildfires.
- **Teacher Edition window shade** (type `framing`, initialOpenState=True, ref 26839-Embeddable::EmbeddablePlugin):
  > The goal of this activity is to explore why wildfires are getting larger, specifically **how the amount and type of vegetation affects the spread of a wildfire**. Until this point we have not talked about the different fuel types. In this activity, students consider if and how a wildfire behaves differently when fueled with different vegetation. Of course, in a wildfire system, it is not possible to consider fuel type alone. Students will also need to think about the relationship between fuel type and moisture content. With less rainfall and hotter temperatures, the quantity of dried fuel for wildfires has risen.
  > Wildfires are particularly complicated when we start to factor in people. In this activity, we pay close attention to how the public policy of **wildfire suppression** has left a large amount of fuel in forests to burn. In this activity, students are asked to reason about multiple variables affecting the spread and intensity of wildfires. In addition, they are asked to consider the human role and how short-term actions (fire suppression) connect to the impact that wildfires can have on people and their communities. In the last activity in this module, they will consider longer-term actions (climate change).
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26840-Embeddable::EmbeddablePlugin, location=top) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Teacher tip:
    > While the number of fires each year in the United States has gone down slightly, the number of acres burned by those fires has grown substantially.

#### A3.P2 - Natural Vegetation (page id 162899)

Purpose: SIM 4 - Vegetation Investigation: three-zone comparison of grass / shrub / forest; control of variables made explicit. Page layout `l-full-width`.


Section 1 (layout `full-width`, 4 embeddables):

- **Text block** (ref 174428-Embeddable::Xhtml, column primary):
  > In the previous activity, you learned that drought, terrain, and wind affect how wildfires spread. There are more factors that can impact wildfire spread.
  > Wildfires burn through landscapes with different types of vegetation. The photos below show three common types of vegetation: grass, shrubs, and forests.
- **Image** (ref 371164-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/grass-shrubs-forest.png
  - altText: Three photos showing grassland, shrub land, and forest.
  - caption: Examples of three types of vegetation.
  - creditLink: https://www.freepik.com/
  - creditLinkDisplayText: Freepik.com (Grass: bearfotos, Shrub: unknown, Forest: wirestock)
- **Text block** (ref 175360-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Use the Wildfire Explorer to investigate how vegetation can affect wildfire spread!
  > Vegetation Investigation
  > - In this version of the model, there are 3 zones.
  > - Leaving all other conditions the same, set each zone to a different vegetation type: Grass, Forest or Shrub.
  > - Click Next
  > - Leave the wind speed at 0 mph and click OK!
  > - Add one Spark to each zone and Start the model!
- **Image** (ref 372777-ManagedInteractive, column primary, header name "Hints"): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-3.png

Section 2 (layout `full-width`, 13 embeddables):

- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106056-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q5)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=threeGreenZonePlains&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&hazbotRules=32&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26841-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > Students must change the vegetation type in each zone before running the model.
- **Image question (snapshot of the simulation, with drawing tools)** (ref 369433-ManagedInteractive, column primary; linked to 106056-MwInteractive as `snapshotTarget`; inferred Q6) - required=False, backgroundSource=snapshot, snapshotTarget=interactive_834009, hideDrawingTools=[], stampCollections=[]
  > After you run the model, open the graph to compare the acres burned in each zone.
  > Hint: Scroll back in the graph and look at the slope of the line for each zone. A steep slope indicates that the fire is spreading faster.
  > Then, take a snapshot!
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 26842-Embeddable::EmbeddablePlugin, location=bottom):
    - Teacher tip image overlay:
      > https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/snapshotofplains.png
- **Multiple choice** (single-answer; ref 369434-ManagedInteractive, column primary; inferred Q7) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Based on your experience with Wildfire Explorer, which vegetation had the fastest wildfire spread?
    - [CORRECT] Grass
    - [ ] Shrubs
    - [ ] Forest
    - [ ] I didn't see a difference
  - Teacher Edition question wrapper (ref 26843-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The grass burns the fastest. However, students may also notice that the shrubs burn for a longer time than the grass. Even with the longer burn time, the amount of area burnt by the grass is higher.
- **Open response** (ref 369435-ManagedInteractive, column primary; inferred Q8) - required=False
  > Why do you think the vegetation you chose in the previous question burned the fastest?
  - Teacher Edition question wrapper (ref 27669-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Grass fires spread fastest because grass is very thin and grows close together, and therefore catches on fire easily and transfers fire quickly. Grass also burns quickly because of its size.
- **Multiple choice** (single-answer; ref 369436-ManagedInteractive, column primary; inferred Q9) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > What side of the Fire Triangle represents vegetation?
    - [CORRECT] The amount of fuel - choiceFeedback: "Correct! Vegetation is fuel for the fire!"
    - [ ] The amount of heat - choiceFeedback: "What's burning in the model? Vegetation!"
    - [ ] The amount of oxygen - choiceFeedback: "What's burning in the model? Vegetation!"
    - [ ] Vegetation type does not change Fuel, Heat, or Oxygen - choiceFeedback: "Incorrect. Remember, grass, trees and shrubs are all fuel for wildfires."
  - Teacher Edition question wrapper (ref 26847-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The vegetation serves as fuel for the fire.
- **Open response** (ref 369437-ManagedInteractive, column primary; inferred Q10) - required=False
  > To compare the wildfire spread with different vegetation types, you needed to keep drought and terrain the same in each zone. Why is that important? Explain.
  - Teacher Edition question wrapper (ref 27670-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Drought and terrain are kept the same so that vegetation is the only factor that differs between the zones. This allows differences in wildfire spread due to vegetation rather than other conditions.
    - Teacher tip:
      > To have the wildfire spread is caused by only the vegetation type, other variables should be kept constant. If not, it is difficult to know whether the differences are due to vegetation type or terrain type or drought level.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26845-Embeddable::EmbeddablePlugin):
  > As students complete this page check in to make sure the students are making sense of what they are seeing. Have students discuss their answers and justifications to questions 7 and 8 with a partner and then share their ideas to the class as a whole.
  > Use the following common teacher **Talk Moves** to push for understanding: “Can you say more?”, “What do you mean when you say ___?”, “Who agrees/disagrees with what s/he said?”, and “Does anyone have another idea?”. This is a good opportunity for you to generate a public list of student ideas on the board or a large piece of paper. You can return to this list in the future to assess any changes in thinking or increase sophistication in their explanations. It is important to keep in mind that this is not a time to evaluate answers or direct responses.

#### A3.P3 - Back to Suppression (page id 162900)

Purpose: SIM 5 - Fire Suppression Investigation: Forest vs Forest with Suppression (fuel load). Page layout `l-full-width`.


Section 1 (layout `full-width`, 5 embeddables):

- **Text block** (ref 174429-Embeddable::Xhtml, column primary):
  > In Activity 1, you learned that in the early 1900s, the U.S. Forest Service started the practice of fire suppression, which is putting out all wildfires as quickly as possible.
  > Fire suppression has caused many regions to become overgrown. After many years, fallen trees and other plants can be found on the forest floor.
  > Examine the two photos comparing forests below.
- **Image** (ref 369441-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/2typesofforest.png
  - caption: Left photo: A forest that has had small fires in the past. Right photo: A forest where wildfires have been suppressed (put out right away).
  - credit: Freepik (https://www.freepik.com/) and Ruth Ann Grissom (https://ui.charlotte.edu/)
- **Multiple choice** (select-many; ref 372401-ManagedInteractive, column primary; inferred Q11) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > Look at the photos. In the forest with suppression photo, what do you notice about the vegetation. (Choose all that apply.)
    - [ ] There is green grass on the ground - choiceFeedback: "Incorrect! Look at the photos again! There is green grass on the regular forest."
    - [CORRECT] There are a lot of dead trees on the ground - choiceFeedback: "Correct!"
    - [CORRECT] There are a lot of dry branches on the ground - choiceFeedback: "Correct!"
    - [ ] The vegetation looks moist and healthy
  - Teacher Edition question wrapper (ref 28005-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Make sure the students observe the dead vegetation at the bottom of the forest with suppression.
- **Multiple choice** (single-answer; ref 370881-ManagedInteractive, column primary; inferred Q12) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > Which type of forest contains more fuel?
    - [ ] Both types of forest contain the same amount of fuel - choiceFeedback: "Incorrect! Look at the photos again! Which photo has more dead, dry wood?"
    - [ ] Forest - choiceFeedback: "Incorrect! The forest does contain a lot of trees but they are healthy and alive."
    - [CORRECT] Forest with suppression - choiceFeedback: "Correct! This forest has trees that are alive and healthy but also a lot of extra fuel on the ground."
  - Teacher Edition question wrapper (ref 27674-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The forest that has experienced fire suppression has extra fuel to burn. In addition, that fuel is dead and dry, making it more flammable.

Section 2 (layout `full-width`, 16 embeddables):

- **Text block** (ref 176060-Embeddable::Xhtml, column primary):
  > In this investigation, you will compare the spread of wildfire in a forest with suppression to a forest that might have had small fires in the past.
  > To represent a forest that has experience years of fire suppression, the Wildfire Explorer now has a new type of vegetation: Forest with Suppression.
- **Text block** (ref 174909-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Fire Supression Investigation
  > 1. Set up one zone to Forest with Suppression and the other zone to regular Forest.
  > 2. Add a Spark to each zone.
  > 3. Start the model and open the Graph. Watch the fire spread in both zones.
- **Image** (ref 372778-ManagedInteractive, column primary, header name "Hints"): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-4.png
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 27675-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Fire suppression causes more fuel to build up in forests because dead plants and debris are not burned away. Over time, this leads to a larger amount of fuel available for wildfires.
- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106057-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q13)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&hazbotRules=33&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26853-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > Students will have to adjust the vegetation in each zone to conduct this experiment.
- **Image question (snapshot of the simulation, with drawing tools)** (ref 369439-ManagedInteractive, column primary; linked to 106057-MwInteractive as `snapshotTarget`; inferred Q14) - required=False, backgroundSource=snapshot, snapshotTarget=interactive_834026, hideDrawingTools=[], stampCollections=[]
  > After you run the model, take a snapshot.
  > Make sure the snapshot includes the graph.
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 28218-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/snapshot-33.png]
- **Multiple choice** (single-answer; ref 369438-ManagedInteractive, column primary; inferred Q15) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Based on the graph in your snapshot, in which type of forest did the wildfire burn a larger area?
    - [CORRECT] Forest with Suppression
    - [ ] Forest
    - [ ] I did not see a difference
  - Teacher Edition question wrapper (ref 26849-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > In the forest with suppression, there is much more fuel and the fuel is closer together making the fire spread farther.
- **Open response** (ref 369443-ManagedInteractive, column primary; inferred Q16) - required=(unset)
  > Use evidence from the model, your snapshot, and the photos above.
  > Explain how fire suppression affects wildfire spread.
  - Teacher Edition question wrapper (ref 27676-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > The simulation shows that the fire spreads farther in the forest with suppression than in the forest without suppression. This is because more dead plants and debris build up on the ground. These dry materials catch fire easily and give the fire more fuel, so it spreads faster and covers more area.
    - Teacher tip:
      > The simulation indicates that wildfire spreads more rapidly and farther in forests with suppression due to increased fuel accumulation. Long-term fire suppression allows dead vegetation and organic debris to build up on the forest floor, increasing the available fuel load. This fuel is typically dry and highly combustible, reducing ignition energy requirements and supporting faster and more intense fire spread.
- **Multiple choice** (single-answer; ref 369442-ManagedInteractive, column primary; inferred Q17) - required=(unset), enableCheckAnswer=False, customFeedback=True, layout=vertical
  > Think about the impact of wildfire suppression over many years.
  > Which side of the fire triangle does fire suppression increase?
    - [CORRECT] The amount of fuel - choiceFeedback: "Correct! When fires are suppressed (put out right away), fuel builds up on the forest floor!"
    - [ ] The amount of heat - choiceFeedback: "Incorrect! While forests with suppression can produce more heat when they burn, the reason the fire is more intense is the amount of fuel."
    - [ ] The amount of oxygen - choiceFeedback: "Incorrect! Think about the amount of fuel in a forest with a lot of dead trees on the ground."
    - [ ] Forest suppression does not change Fuel, Heat, or Oxygen - choiceFeedback: "Incorrect! Think about the amount of fuel in a forest with a lot of dead trees on the ground."
  - Teacher Edition question wrapper (ref 27677-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Fuel is increased by wildfire suppression as dead vegetation builds up on the forest floor over many years.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26852-Embeddable::EmbeddablePlugin):
  > Ask students if they can think of different ways that humans change the outcome of wildfires. They should think about both positive and negative ways. The following list should give you some ideas to prompt students, if they are stuck.
  > **Think about the Fire Triangle; what ways do you think human migration, settlement, and land management has potential to impact wildfires?** These impacts may be positive or negative. Use the following list to help prompt students as needed. Ask the students to make an initial claim about the value of fire suppression. Be sure to emphasize supporting claims with evidence and that no claim is wrong.
  > * Wildfires can start when lightning strikes but research shows that people start a lot more fires than lightning does.
  > * Human caused ignitions of fires tend to be near the wildland and urban interface increasing the risk where human development meets the wildlife area.
  > * Land use and forest management affect wildfire risk. Past fire suppression and forest management practices have led to a build-up of flammable fuel wood which increases wildfire risks.
  > * Climate change causes warmer, drier conditions in some areas resulting in increased drought and a longer fire season.
  > * The risk to people and property from wildfires is on the rise because of the increasing number of homes and businesses being built in and near wildfire prone areas.
  > * Controlled fires are intentionally lit by land management professionals. They burn off leaf litter and underbrush that would otherwise fuel bigger wildfires. Controlled fires also help germinate the seeds of many tree species. Some people do not like these types of fires because they fear that the fire will get loose and these fires can be very smoky.

#### A3.P4 - Fire Intensity (page id 162901)

Purpose: SIM 6 - Fire Intensity Investigation: open-ended goal to make the most intense fire; burn index shown. Page layout `l-full-width`.


Section 1 (layout `full-width`, 2 embeddables):

- **Teacher Edition window shade** (type `theoryAndBackground`, initialOpenState=True, ref 26856-Embeddable::EmbeddablePlugin):
  > The intensity of a fire refers to the amount of heat that the fire puts out. Very intense fires occur when there is a large amount of fuel burning simultaneously. In forests that have experienced years of fire suppression, there are a lot of fallen branches and entire trees on the forest floor. When this much fuel ignites, the fire burns hotter. It also takes longer for the fuel to be used up. Intense fires tend to burn down entire forests rather than just scaring trees.
  > In contrast, with a smaller surface area to volume ratio, grass fires use up their fuel quickly and also move quickly. Grass fires, though destructive, are less intense. If a grass fire moved past a large tree, it may leave a scar but would likely pass prior to burning down the entire tree.
  > Shrubs are an interesting vegetation as well. They have enough fuel to burn intensely, especially if they are dry, and they are small enough and close enough together to also spread quickly.
  > Learn more about wildfire fuel. [https://www.kqed.org/science/1928625/__trashed-35]
- **Text block** (ref 174431-Embeddable::Xhtml, column primary):
  > You have learned so much about wildfires! Vegetation, drought, wind, and terrain all impact how quickly wildfires spread.
  > Another important measure of wildfire is the intensity of the fire. Fire intensity measures the amount of heat a wildfire creates as it burns.
  > One factor that influences the intensity of a fire is the type of vegetation. Examine the photos and table below.

Section 2 (layout `full-width`, 6 embeddables):

- **Image** (ref 371198-ManagedInteractive, column secondary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/4typesofveg.png
  - caption: Four photographs showing landscapes with grass, shrub, forest, and forest with suppression.
  - credit: Freepik (https://www.freepik.com/) and Ruth Ann Grissom (https://ui.charlotte.edu/)
- **Image** (ref 372776-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/FuelsTable.png
  - caption: The table shows the characteristics of each type of vegetation in the Wildfire Explorer.
- **Multiple choice** (select-many; ref 370882-ManagedInteractive, column secondary; inferred Q18) - required=(unset), enableCheckAnswer=True, customFeedback=False, layout=vertical
  > Look at the photos and the table above.
  > Which characteristics of vegetation are likely to produce the most intense wildfires? (Check all that apply.)
    - [ ] Thin vegetation - choiceFeedback: "Correct! In a field like this, there is a lot of grass! And, grass is small and thin."
    - [CORRECT] Thick vegetation - choiceFeedback: "Incorrect. Shrubs have both small leaves but also woody stems."
    - [ ] Small amount of vegetation - choiceFeedback: "Look at the table again. Column A describes thin, small fuel! The trees in the forest are large and contain a lot of fuel!"
    - [CORRECT] Large amount of vegetation - choiceFeedback: "Look at the table again. Column A describes thin, small fuel! The trees in a forest where wildfires have been suppressed have a lot of extra large fuel."
    - [CORRECT] Closely spaced vegetation
    - [ ] Spread out vegetation
  - Teacher Edition question wrapper (ref 28219-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The more fuel, the more intense the fire!
- **Open response** (ref 372402-ManagedInteractive, column primary; inferred Q19) - required=(unset)
  > Explain why the characteristics you chose are likely to produce intense fires.
  - Teacher Edition question wrapper (ref 28220-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Student responses will vary. Students should mention that more fuel equals more fire and more heat.

Section 3 (layout `full-width`, 16 embeddables):

- **Text block** (ref 176061-Embeddable::Xhtml, column primary):
  > Now is your chance to experiment with different types of fuel to see which type of fuel burns the most and least intensely.
  > The Wildfire Explorer shows fire intensity with color. The brighter the red color, the more intense the fire.
- **Text block** (ref 175074-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Fire Intesity Investigation
  > 1. Run the model using various settings to experiment with Fire Intensity.
  > 2. Pause the model and Zoom into the landscape to see the different fire intensity.
  > 3. After conducting several different experiments, answer the questions below!
- **Image** (ref 372779-ManagedInteractive, column primary, header name "Hints"): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-5.png
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 27672-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Even in a drought with a high wind, grass will not produce a high intensity fire.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 27671-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Correct responses include:
    > - High wind speeds can make the fire more intense because strong winds help the fire spread faster.
    > - Placing the spark at the bottom of the mountain makes the fire stronger because fire moves uphill.
    > - High drought conditions make the plants drier, so they catch fire more easily and burn more.
  - Teacher tip:
    > This is an open-ended experiment so student responses will vary.
- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106058-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q20)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=shrubThreeZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=true&severeDroughtAvailable=false&hazbotRules=34&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26857-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > Students will have to run multiple experiments and adjust the vegetation type to conduct this investigation.
- **Image question (snapshot of the simulation, with drawing tools)** (ref 369445-ManagedInteractive, column primary; linked to 106058-MwInteractive as `snapshotTarget`; inferred Q21) - required=(unset), backgroundSource=snapshot, snapshotTarget=interactive_834038, hideDrawingTools=[], stampCollections=[]
  > Try to create the highest intensity fire that you can!
  > Pause the model when you see a red (intense) fire front and take a snapshot.
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 28221-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/snapshot-34.png]
- **Open response** (ref 372403-ManagedInteractive, column primary; inferred Q22) - required=(unset)
  > Based on your snapshot, describe one of the zones that produced a high intensity fire.
  - defaultAnswer (pre-filled text): "1. Terrain:\n\n2. Type of vegetation: \n\n3. Drought level:\n\n4. Wind speed:\n"
  - Teacher Edition question wrapper (ref 28222-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > There are multiple ways to produce a high intensity fire, which is one of the learning goals of this investigation. A combination of factors (dry vegetation, high winds) will produce the most intense fires.
      > 1 Terrain: In the mountains, if you add a spark to the bottom and you change the wind direction to go up the slope, you can get a very intense fire!
      > 2. Type of vegetation: I picked the vegetation with the most amount of fuel for each terrain.
      > 3. Drought level: I set the highest drought level for all zones.
      > 4. Wind speed: I cranked up the wind!
- **Open response** (ref 369449-ManagedInteractive, column primary; inferred Q23) - required=(unset)
  > Using your snapshot, explain why the model setup you chose produced a high intensity fire.
  - Teacher Edition question wrapper (ref 27804-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Students responses will vary.
      > I made the largest fire that I could by making all the factors to their most extreme level. I added the most fuel to each zone, set the highest level of drought, and increased the wind. I started the fire in the mountains in the forest with suppression where I knew it would spread quickly.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26860-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Correct!
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26861-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Student answers will vary.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 27673-Embeddable::EmbeddablePlugin):
  > Students may wonder about several of the concepts on this page. Stop the class here and ask if they have any questions.
  > Prompt students to consider the unintended consequences of wildfire suppression.
  > * What were the benefits of suppressing wildfires in the past?
  > * What are the disadvantages now?
  > Depending on the environment in your school's area, students may wonder about intensity versus speed of wildfires. Both very intense wildfire and fast moving wildfires can be dangerous. If there have been wildfires in your area, or on the news, discuss the factors that made those fires more or less intense.

#### A3.P5 - Standing through fire (page id 162902)

Purpose: SIM 7 - Tree Survival Investigation: which forest type leaves surviving trees; annotate a snapshot. Page layout `l-full-width`.


Section 1 (layout `40-60`, 4 embeddables):

- **Image** (ref 371194-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/fireSeason2022-RodgersFire.jpg
  - altText: Low intensity fire in California pine forest.
  - caption: Low intensity fire in California pine forest.
  - creditLink: https://sierranevada.ca.gov/2022-fire-season-a-break-from-fire-smoke-but-not-from-risk/
  - creditLinkDisplayText: Sierranevada Conservency
- **Text block** (ref 174432-Embeddable::Xhtml, column secondary, callout):
  > When fires are more intense, they burn at much higher temperatures. Wildfires that burn in forests that have experienced 100 years of wildfire suppression have more fuel and can have high intensity fires.
  > In contrast, the photo to the right shows a low intensity fire that was part of a controlled burn to clear out extra fuel on the forest floor.
- **Open response** (ref 372404-ManagedInteractive, column secondary; inferred Q24) - required=(unset)
  > Remember the photo of the tree rings in the first activity of this module. There were burn scars on the tree from when it survived past wildfires.
  > Look at the photo to the right. If the fire stays at a low intensity, and only burns the vegetation on the ground, what do you think will happen to most of the trees in the photo?
  - Teacher Edition question wrapper (ref 28736-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The vegetation at the bottom of the forest floor will burn but most of the trees will survive. The trees may have scars from the fire but they will be able to continue to grow.

Section 2 (layout `full-width`, 3 embeddables):

- **Text block** (ref 176062-Embeddable::Xhtml, column primary):
  > Use the Wildfire Explorer to investigate whether trees can survive after a wildfire.
  > Compare Forest to Forest with Supression in this 2 zone model!
- **Text block** (ref 175072-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Tree Survival Investigation
  > 1. Set one zone to Forest with Suppression. Set the other zone to Forest.
  > 2. Place a Spark in each zone and Start the model.
  > 3. Zoom in and examine the burned areas closely. Then, answer the questions below.
- **Image** (ref 372780-ManagedInteractive, column primary, header name "Hints"): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-6.png

Section 3 (layout `full-width`, 11 embeddables):

- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106059-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q25)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=true&severeDroughtAvailable=false&hazbotRules=35&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26864-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > Students will have to change the vegetation type in order to conduct this experiment. If they are having trouble getting fire to spread in the zone with forest, tell them to increase the drought level and set a high wind speed.
- **Image question (snapshot of the simulation, with drawing tools)** (ref 369451-ManagedInteractive, column primary; linked to 106059-MwInteractive as `snapshotTarget`; inferred Q26) - required=(unset), backgroundSource=snapshot, snapshotTarget=interactive_834053, hideDrawingTools=[], stampCollections=[]
  > Run the model and take a snapshot.
  > Circle the places in the model that have trees that survived the wildfire.
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 26868-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WFA3P5Q21SnapshotExemplar.png]
- **Multiple choice** (single-answer; ref 369452-ManagedInteractive, column primary; inferred Q27) - required=(unset), enableCheckAnswer=False, customFeedback=True, layout=vertical
  > Look at your snapshot.
  > Which forest type has more areas where trees survived the fire?
    - [ ] Forest - choiceFeedback: "Correct! Small pockets of vegetation survives in lower intensity fires."
    - [ ] Forest with suppression - choiceFeedback: "Incorrect! Practically no vegetation survives in the high intensity fire."
    - [ ] Both types of forests have equal areas where trees survived - choiceFeedback: "Check the model again. Which zone had more acres burned and fewer unburned areas."
    - (no choice is marked correct)
  - Teacher Edition question wrapper (ref 28223-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Students should see small unburnt islands in the regular forest.
- **Open response** (ref 369453-ManagedInteractive, column primary; inferred Q28) - required=(unset)
  > Explain why the type of forest your chose had more areas with surviving trees.
  - Teacher Edition question wrapper (ref 26867-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > In the suppressed forest, there is much more fuel to burn. So, the fire is more intense, which means it is hotter. That results in totally burning down trees.
      > In the regular forest, the amount of fuel is less, which means there is less heat. Some trees won't burn in a low intensity fire and are able to survive.
    - Teacher tip:
      > In low- and medium-intensity fires, the fire does not burn the whole tree. Trees contain moisture, and it takes a lot of heat to dry them out completely. If the fire is not intense enough, it may only damage the bark and not reach the top of the tree where the leaves are. When the tree still has moisture and its leaves are not burned, it can survive. So, the intensity and length of wildfire exposure determines whether trees can survive or burn completely.
- **Open response** (ref 371193-ManagedInteractive, column primary; inferred Q29) - required=(unset)
  > To best compare the impact of the wildfire on forests with and without wildfire suppression, it is important to set the drought and terrain in each zone the same.
  > Explain why this is important.
  - Teacher Edition question wrapper (ref 27805-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > If the drought or terrain are different, that could also change how the wildfire spreads. Then it would be hard to tell if the differences were caused by the forest type or by the other conditions.
    - Teacher tip:
      > It is important to keep the drought and terrain the same so students can make a fair comparison between forests with and without wildfire suppression. If drought or terrain are different, those factors could also affect how the wildfire spreads and burns. Keeping those conditions the same helps show that any differences in wildfire behavior are caused by the type of forest fuel.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26865-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > The burned area in the forest vegetation type has green dots left after the fire has passed through.

#### A3.P6 - More Intense Fires (page id 162903)

Purpose: Ground-level mechanism for intense (crown) fires: ladder fuels graphics A vs B. Page layout `l-full-width`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174433-Embeddable::Xhtml, column primary, callout):
  > With the Wildfire Explorer, you see a top down view of how wildfires spread in forests with and without fire suppression. You might be wondering what is happening closer to the forest floor!
  > With the Wildfire Explorer, you saw that wildfires spread faster and become more intense in a forest managed with fire suppression than in a forest that has not experienced fire suppression. You might be wondering what is happening on the forest floor to cause this difference.
  > Carefully look at graphics A and B below--what are the differences between the two forests?

Section 2 (layout `full-width`, 12 embeddables):

- **Image** (ref 369456-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/notintensefire_graphic.png
  - altText: A fire only burns fuel on the ground when there is a mixture of large trees with ground debris.
  - caption: A ground fire remains on the ground if there are no ladder fuels to help it up into the large tree crowns.
  - credit: U.S. Forest Service/Adam Cole, Nelson Hsu, NPR
  - creditLink: https://www.northcountrypublicradio.org/news/npr/206691725/once-resilient-trees-in-the-west-now-more-vulnerable-to-fires
- **Image** (ref 369457-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/intensefire_graphic.png
  - altText: A forest with lots of large fuel on the ground and small shrubs and trees allows fire to transfer from the ground to the crowns of large trees.
  - caption: A ground fire reaches up into the tree crowns if there is large debris and mid-sized vegetation to help it burn higher.
  - credit: U.S. Forest Service/Adam Cole, Nelson Hsu, NPR
  - creditLink: https://www.northcountrypublicradio.org/news/npr/206691725/once-resilient-trees-in-the-west-now-more-vulnerable-to-fires
- **Multiple choice** (single-answer; ref 369454-ManagedInteractive, column primary; inferred Q30) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Which of the graphics show a forest with more fuel located lower to the ground?
    - [ ] Graphic A
    - [CORRECT] Graphic B
  - Teacher Edition question wrapper (ref 26869-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Intense wildfires are fires that have a lot of fuel to burn in the same area, which allows them to reach higher temperatures.
- **Multiple choice** (single-answer; ref 372748-ManagedInteractive, column primary; inferred Q31) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Think about what you learned when comparing types of forest in the Wildfire Explorer.
  > If there was a major drought in the forests shown in graphic A and B, which one is more likely to produce a high intensity fire?
    - [ ] Graphic A
    - [CORRECT] Graphic B
  - Teacher Edition question wrapper (ref 28224-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The forest with more fuel (Graphic B) will likely produce a more intense fire that could reach the crowns of the trees.
- **Open response** (ref 369455-ManagedInteractive, column primary; inferred Q32) - required=(unset)
  > Explain your answer to the previous question.
  - Teacher Edition question wrapper (ref 26870-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > In Graphic A, there isn't much fuel between the larger trees. The small shrubs burn quickly at the forest floor. The larger trees, especially the tops of the larger trees, don't have a chance to catch fire. In Graphic B, there is a lot more fuel on the forest floor. The fire has more fuel, will take longer to burn, and the chance of it burning the larger trees is much higher. When the larger trees catch fire, the additional fuel makes the fire much more intense.
- **Open response** (ref 369459-ManagedInteractive, column primary; inferred Q33) - required=(unset)
  > Does a forest with suppression pose a high or low risk of severe damage to the plants and animals of the area it burns through? Explain your answer.
  - Teacher Edition question wrapper (ref 26872-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > In a forest with suppression, there is a lot of fuel. Trees are overgrown and a lot of dead, dry debris lay on the forest floor. This type of fire burns intensely, which means it will get very hot and take down large trees. A high intensity fire can destroy all the vegetation in its path, leaving animals trapped in the fire or fleeing for their lives.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26871-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Just like we saw in Wildfire Explorer, grasses and small debris burn quickly but not intensely. They are close together and spread fast but small branches don't have as much fuel as a large tree trunk. The less intense fire moves through the area fast and doesn't do damage to the larger trees.
  - Teacher tip:
    > While quick surface fires can enrich the soil and be beneficial in some environments, very intense fires can burn through to the deepest layers of the soil. If the soil biome is completely destroyed, new plant growth can be delayed for some time.
- **Teacher Edition window shade** (type `diggingDeeper`, initialOpenState=True, ref 26873-Embeddable::EmbeddablePlugin):
  > Some fires become so intense that they move from tree top to tree top. These are called crown fires. Share this webpage with your students. They can click and drag in the video and watch as the fire moves through the forest.
  > Crown fire video. [https://www.nist.gov/video/360deg-video-crown-fire-during-prescribed-burn-new-jersey-pine-barrens-march-27-2019]

#### A3.P7 - Future Burns (page id 162904)

Purpose: Prescribed burns as a response to a century of suppression; future risk. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174434-Embeddable::Xhtml, column primary, callout):
  > Fire suppression was originally intended to help protect people’s homes, businesses, and the growing need for trees for lumber as the population of the U.S. expanded west.
  > It worked well in the short term, as the number of fires and number of acres burned went down in the middle of the 1900s. But now, 100 years after fire suppression started, it may be making wildfires worse!

Section 2 (layout `60-40`, 11 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26875-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > If wildfires aren't fully suppressed, the risk of them burning down people's homes will increase in the short term. However, over time, fires will get less intense. Less intense fires are easier to put out. In that case, people may be at less risk in the future.
- **Multiple choice** (single-answer; ref 372749-ManagedInteractive, column secondary; inferred Q34) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Look at the photos to the left of wildfires burning in two different forests.
  > After the fire burns out, in which of these forests do you think more trees will survive?
    - [ ] Top photo
    - [CORRECT] Bottom photo
  - Teacher Edition question wrapper (ref 28225-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The bottom photo shows a controlled burn where the underbrush is removed in a low intensity fire.
- **Text block** (ref 174435-Embeddable::Xhtml, column secondary, callout):
  > More recently, firefighters have started to use controlled, or prescribed burns, to clear out dead debris on the forest floor as shown in the bottom photo.
  > Prescribed burns are small fires that are set on purpose in specific areas, in a controlled and safe way, to remove dead vegetation.
- **Multiple choice** (single-answer; ref 372751-ManagedInteractive, column secondary; inferred Q35) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > If firefighters continue to do prescribed burns in forests that previously experienced fire suppression, how might the risk of wildfires in those areas change in the future?
    - [ ] It will increase the risk
    - [CORRECT] It will decrease the risk
    - [ ] It will not change the risk
  - Teacher Edition question wrapper (ref 28226-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Prescribed burns remove extra fuel from the forest floor.
- **Open response** (ref 369461-ManagedInteractive, column secondary; inferred Q36) - required=(unset)
  > Explain your answer.
  - Teacher Edition question wrapper (ref 26874-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > If we carefully use prescribed burns to decrease the amount of dead/dry vegetation in the forest, we will move fuel from the fire triangle. This will make wildfires less intense if they happen in the future.
    - Teacher tip:
      > If we continue with wildfire suppression, we will have more intense wildfires for a period of time. At some point, however, we may run out of fuel for these large fires. Unfortunately, the forests will change and the plants and animals living in them will change as well.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26876-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > This is a tough question, and the time scale students think about will affect their answer. Either answer can be backed up with good reasoning.
  - Teacher tip:
    > Use this question to start a discussion about the time scales and the availability of vegetation over time.
    > If students select yes, they are likely thinking in the short term, where fires will likely continue to increase due to the availability of dry, dead fuel.
    > If students select no, they are likely thinking in the long term, where it is possible that all of the readily available fuel will be burned and fires will no longer be as intense.
- **Image** (ref 369460-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/veryintensefirephoto.png
  - altText: A fire rages all the way from the ground up to the tops of tall pine trees in a forest.
  - caption: In a forest that has experienced fire suppression in the past, a fire rages in a forest where flames reach from the ground to the tops of pine trees.
  - credit: Mike McMillan, USFS
  - creditLink: https://www.nationalforests.org/blog/what-happens-to-wildlife-during-a-wildfire
- **Image** (ref 369464-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/USFWS_Resilient_Landscapes_17223539378.jpeg
  - caption: A firefighter treating an area in Washington State with a prescribed fire to improve and restore ecosystem health, as well as reduce the risk of catastrophic wildfires.
  - creditLink: https://commons.wikimedia.org/wiki/File:USFWS_Resilient_Landscapes_(17223539378).jpg
  - creditLinkDisplayText: Ken Meinhart, USFWS

#### A3.P8 - Share your thoughts! (page id 164153)

Purpose: Hazbot helpfulness survey for Activity 3. Page layout `l-6040`.


Section 1 (layout `full-width`, 3 embeddables):

- **Multiple choice** (single-answer; ref 374257-ManagedInteractive, column primary; inferred Q37) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=likert
  > Hazbot appeared while you were using the Wildfire Explorer in this activity.
  > How helpful was Hazbot?
    - [ ] Not at all helpful
    - [ ] Somewhat helpful
    - [ ] Very helpful
    - (no choice is marked correct)
- **Open response** (ref 374258-ManagedInteractive, column primary; inferred Q38) - required=(unset)
  > What was the most helpful hint you received from Hazbot?
- **Open response** (ref 374259-ManagedInteractive, column primary; inferred Q39) - required=(unset)
  > Was there anything you struggled with in this activity that Hazbot could have helped you with? Describe.

#### A3.P9 - Summary Page (page id 162905) [completion page]

Purpose: Auto-generated completion/summary page. Page layout `l-6040`.

(No sections or embeddables. `is_completion=true`: the runtime generates this page.)

### Activity 4 - Risky Business (activity id 14179)


#### A4.P1 - Estimating risk (page id 162907)

Purpose: SIM 8 - Risk Investigation: repeat an unchanged setup three times; model variability and uncertainty in risk to three towns. Page layout `l-6040`.


Section 1 (layout `full-width`, 5 embeddables):

- **Teacher Edition window shade** (type `theoryAndBackground`, initialOpenState=True, ref 27806-Embeddable::EmbeddablePlugin):
  > Wildfires become natural hazards when they bring fire and smoke to regions where people live. The following describes how we approach concepts around hazards and risk in this module:
  > * Wildfires become **natural hazards** when they bring fire and smoke to regions where people live or have various economic, ecological, or societal interests.
  > * Wildfires cause **damages and losses** (negative impacts) to humans and the environment.
  > * Assessing **risk involves uncertainty**.
  > * **Human actions** can increase or decrease short-term and long-term wildfire risks.
- **Teacher Edition window shade** (type `framing`, initialOpenState=True, ref 26881-Embeddable::EmbeddablePlugin):
  > **The goal of this activity is to explore the hazards and risks caused by wildfires.** The previous activities asked students to explore the factors that impact the spread of wildfires. In this activity, students will use the _Wildfire Explorer_ to consider what factors make wildfires more or less of a risk to people in different communities. They will also explore how people can mitigate the risks of wildfires both during an active wildfire event as well as when planning for the future.
  > As students go through the activity, emphasize that scientists are actively studying wildfire behavior for multiple reasons. In addition to the goal of understanding wildfire as a scientific phenomenon, scientists are considering ways to reduce the impact of wildfires on people and their communities. New technology is being developed to track wildfires in real time and share information quickly, which can help those at risk make informed choices, such as when to evacuate.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26882-Embeddable::EmbeddablePlugin):
  > Wildfires become a risk to people and their communities when they spread from wild areas and come closer to urban areas where people work and live. However, wildfires in natural areas can affect people even if they do not move that close. Ask students to think about how this might happen. One obvious answer is that **smoke can travel much farther than flames**, causing health problems for those with respiratory issues who are located a great distance from the fire.
  > To spark discussion, share this slideshow with your students:
  > https://apps.npr.org/us-wildfires-impact-environment-climate-change/ [https://apps.npr.org/us-wildfires-impact-environment-climate-change/]
  > Also, the National Interagency Fire Center provides annual statistics on wildfires by state:
  > https://www.nifc.gov/fire-information/statistics [https://www.nifc.gov/fire-information/statistics]
- **Text block** (ref 174437-Embeddable::Xhtml, column primary):
  > Wildfires become hazards for people when they spread into places where they live because they can cause injuries, loss of life, and damage to homes and property. Risk describes how likely it is that these harmful impacts will happen.
  > To determine a town’s risk, scientists use computer models like the Wildfire Explorer to consider whether a wildfire might reach a town.
  > In this activity, you will determine wildfire risks for three towns (Hillsborough, Rolling Rock, and Sunrise) in the Wildfire Explorer model.
- **Text block** (ref 175884-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Risk Investigation
  > In this investigation, you will NOT change the model setup*.
  > 1. Observe the starting conditions of the model.
  > - All towns are located along the hills—one in Zone 1 and two in Zone 2.
  > - The wind is blowing from west to east.
  > - The fire starts where the spark is located.
  > - Each of the three towns is a similar distance away from the spark.
  > 2. Run the model and watch the fire spread.
  > 3. You will take a snapshot after the model runs the first time.
  > *Hint: In this investigation, you will run the model several times without changing the setup!

Section 2 (layout `full-width`, 18 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 27807-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Some similarities students might notice:
    > - The wildfire generally moved from west to east, matching the wind direction.
    > - The wildfire never reached Hillsboro.
    > - The wildfire always reached Sunrise.
    > Some differences students might notice:
    > - The shape of the wildfire's path was different each time.
    > - Sometimes the wildfire reached Rolling Rock and other times the fire missed it.
- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106443-MwInteractive, column primary; inferred Q1)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=defaultTwoZoneFixedTerrain&windSpeed=2&windDirection=270.5&sparks=[[74500,34420],[74500,34420]]&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&&hazbotRules=41&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26883-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Happy Valley is at the highest risk because the wind is blowing in its direction and it is closest to the fire. This increases the likelihood that Happy Valley will experience impacts from a wildfire, and thus the risk.
  - Teacher tip:
    > Remember, risk is the likelihood of a certain impact brought on by a hazard. Focus students attention on finding the most likely town the wildfire will impact. This assessment should be based on wind speed and directions, drought level, terrain, and vegetation.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26884-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > The fire is starting to the SW of Happy Valley, but the wind is blowing to the NE. That means the fire is going to move straight into Happy Valley. The other towns are much farther away and out of the direction of the wind.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26885-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > People should listen carefully to trusted news sources during wildfire season. They should do whatever the local authorities ask them to do. For example, they should be prepared to evacuate to a faraway place. Or, if they cannot go too far for some reason, they should figure out where they could go in a wildfire emergency, like a concrete building that cannot burn.
  - Teacher tip:
    > There are lots of ways individuals can lower the risk of wildfire burning their home and property. FEMA has laid out several different actions individuals can take on their website [https://www.fema.gov/pdf/hazard/wildfire/wdfrdam.pdf].
    > More tips from the National Fire Protection Agency (NFPA) can be found here [https://www.nfpa.org//-/media/Images/Public-Education/By-topic/Outdoors/7-Firewise-Tips-(1).pdf].
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26887-Embeddable::EmbeddablePlugin, location=stickyNote) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Teacher tip:
    > This is just a snapshot of the Wildfire Explorer model, not a working model.
- **Image question (snapshot of the simulation, with drawing tools)** (ref 371807-ManagedInteractive, column primary; linked to 106443-MwInteractive as `snapshotTarget`; inferred Q2) - required=(unset), backgroundSource=snapshot, snapshotTarget=interactive_839249, hideDrawingTools=[], stampCollections=[]
  > Take a snapshot after the fire is done burning.
  > Make sure you didn't change the model setup!
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 28228-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Act41Snap-3.png]
- **Image question (snapshot of the simulation, with drawing tools)** (ref 371808-ManagedInteractive, column primary; linked to 106443-MwInteractive as `snapshotTarget`; inferred Q3) - required=(unset), backgroundSource=snapshot, snapshotTarget=interactive_839249, hideDrawingTools=[], stampCollections=[]
  > Restart the model without changing the setup.
  > Take a snapshot after the fire is done burning.
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 28229-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Act41Snap-1.png]
- **Multiple choice** (single-answer; ref 371809-ManagedInteractive, column primary; inferred Q4) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Restart the model one more time!
  > Did the simulation give the same results all three times?
    - [ ] Yes
    - [CORRECT] No
  - Teacher Edition question wrapper (ref 28230-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The model has variation and will result in a different burn pattern each time.
- **Multiple choice** (single-answer; ref 371811-ManagedInteractive, column primary; inferred Q5) - required=(unset), enableCheckAnswer=False, customFeedback=(unset), layout=vertical
  > Based on your data, which town is at the highest risk to burn in this fire?
    - [ ] Hillsboro
    - [ ] Rolling Rock
    - [CORRECT] Sunrise
    - [ ] All are equally likely
  - Teacher Edition question wrapper (ref 28231-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Though other towns may be impacted, Sunrise is at the highest risk.
- **Multiple choice** (single-answer; ref 371812-ManagedInteractive, column primary; inferred Q6) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Based on your data, which town is the hardest to predict the wildfire risk for?
    - [ ] Hillsboro
    - [CORRECT] Rolling Rock
    - [ ] Sunrise
    - [ ] Equally uncertain
  - Teacher Edition question wrapper (ref 28232-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Rolling Rock may or may not burn.
- **Open response** (ref 371813-ManagedInteractive, column primary; inferred Q7) - required=(unset)
  > Explain why the risk to the town you chose in the previous question is difficult to predict.
  - Teacher Edition question wrapper (ref 27808-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Hillsboro and Sunrise had the same results almost every time, but Rolling Rock didn’t. Rolling Rock was affected by the fire in some runs but not others. This means the real outcome can change depending on the conditions during a wildfire.
    - Teacher tip:
      > Risk depends on how likely an event is to occur. When simulation results are consistent across runs, we can have greater confidence in the outcome. In this case, the results for Hillsboro and Sunrise were consistent across runs. However, the results for Rolling Rock were not consistent—Rolling Rock was affected in some runs but not in others. This suggests that the outcome for Rolling Rock depends on the environmental conditions during a real wildfire. Note that this simulation holds the windspeed and direction constant, which means that this simulation only models the potential paths under the given wind conditions.

#### A4.P2 - Uncertainty in wildfire risk (page id 162908)

Purpose: Two paper cases of uncertain risk: unknown lightning-strike location; a wind shift. Page layout `l-full-width`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174438-Embeddable::Xhtml, column primary):
  > Knowing where wildfires will spread can be difficult. On this page, you will explore two different weather situations that can make estimating wildfire risk difficult.

Section 2 (layout `full-width`, 1 embeddables):

- **Text block** (ref 175369-Embeddable::Xhtml, column primary, callout, header name "Case 1. A lightning storm"):
  > (empty)

Section 3 (layout `40-60`, 7 embeddables):

- **Image** (ref 371843-ManagedInteractive, column primary, header name "Case 1 Map"): https://has-production.s3.amazonaws.com/resources/island/Wildfire43.png
- **Text block** (ref 175372-Embeddable::Xhtml, column primary, header name "Town conditions"):
  > | Hillsboro | Rolling Rock | Sunrise |
  > Terrain | Foothills | Foothills | Foothills |
  > Drought | Medium | Mild | Mild |
  > Vegetation | Grass | Shrub | Shrub |
- **Text block** (ref 175371-Embeddable::Xhtml, column secondary, header name "What we know:"):
  > - The winds are blowing from north to south.
  > - The thunder storm with lightning is moving across the region marked by the yellow circle (see map).
  > - Lightning has struck somewhere in the circled area.
  > - Sometimes a lightning strike can start a fire.
  > - The conditions of each town are listed in the table.
- **Multiple choice** (single-answer; ref 371847-ManagedInteractive, column secondary; inferred Q8) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Examine the provided information.
  > Will the wildfire risk to all three towns be the same no matter where the lightning strikes in the yellow circle?
    - [ ] Yes
    - [CORRECT] No
  - Teacher Edition question wrapper (ref 28233-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The location of the strike will impact the risk to the towns.
- **Open response** (ref 371848-ManagedInteractive, column secondary; inferred Q9) - required=(unset)
  > Explain your answer to the previous question. Consider terrain, drought, vegetation, the wind direction, and a possible spark location.
  - Teacher Edition question wrapper (ref 27809-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > The highest wildfire risk from this lightning strike is for Hillsboro. If the fire starts inside the circled area and winds are blowing to the south, the wildfire can spread toward Hillsboro more quickly. Hillsboro also has drier conditions and grass vegetation, which allow fire to spread faster than in the other towns.
    - Teacher tip:
      > If a lightning strike starts a fire somewhere inside the circled area and winds are blowing to the south, Hillsboro and Sunrise are closer to the fire and could be affected faster than Rolling Rock. Since Hillsboro has drier conditions (medium drought) and grass vegetation, the wildfire could spread to Hillsboro more quickly than to the other towns

Section 4 (layout `full-width`, 1 embeddables):

- **Text block** (ref 175370-Embeddable::Xhtml, column primary, callout, header name "Case 2. Changes in wind"):
  > (empty)

Section 5 (layout `40-60`, 8 embeddables):

- **Image** (ref 371849-ManagedInteractive, column primary, header name "Case 2 Map"): https://has-production.s3.amazonaws.com/resources/island/Wildfire43b.png
- **Text block** (ref 175373-Embeddable::Xhtml, column secondary, header name "What we know:"):
  > - The town conditions are the same as for Case 1.
  > - A wildfire is burning in the area shown in the map.
  > - The fire started where the spark is located.
  > - The fire has been burning for 18 hours.
  > - At first, winds were blowing to the east at 20 miles per hour.
- **Multiple choice** (single-answer; ref 371850-ManagedInteractive, column secondary; inferred Q10) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Based on the map, which town has the highest wildfire risk?
    - [ ] Hillsboro
    - [CORRECT] Sunrise
    - [ ] Rolling Rock
  - Teacher Edition question wrapper (ref 28737-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
- **Multiple choice** (single-answer; ref 371851-ManagedInteractive, column secondary; inferred Q11) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Unlike when the fire first started, the winds are now blowing to the south at 5 miles per hour. Does this shift in wind speed and direction change the wildfire risk for the three towns?
    - [CORRECT] Yes
    - [ ] No
  - Teacher Edition question wrapper (ref 28738-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
- **Open response** (ref 371852-ManagedInteractive, column secondary; inferred Q12) - required=(unset)
  > Explain your answer to the previous question.
  - Teacher Edition question wrapper (ref 27810-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > At first, the wind was blowing to the east so Sunrise was at the highest risk. Rolling Rock was at medium risk, and Hillsboro was at the lowest risk. If the wind changes and blows to the south at the slower speed, the wildfire will spread toward Rolling Rock and stop moving to Sunrise. Then Rolling Rock will have the highest risk. Hillsboro will still have the lowest risk.
    - Teacher tip:
      > Wildfires spread in the direction of wind. At the beginning, the wind was blowing to the east at 20 miles per hour. From the location where the fire started, Sunrise had the highest wildfire risk, Hillsboro had the lowest risk, and Rolling Rock had a medium risk. If the wind changes and starts blowing to the south, the wildfire will begin moving southward toward Rolling Rock. In that case, Rolling Rock will have the highest wildfire risk. Hillsboro still remains at the lowest risk.

#### A4.P3 - Fire hazards and vulnerability (page id 162909)

Purpose: Fire and smoke hazards; who is vulnerable; smoke at a distance. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174439-Embeddable::Xhtml, column primary):
  > Wildfires can start naturally or by people being careless. Either way, once it starts, there is a risk that it will bring severe hazards to people and their communities. Wildfire brings two immediate hazards: fire and smoke.
  > Wildfires can burn everything in their path. Trees, houses, telephone poles, shopping centers, and bridges can all be consumed by fire. In 2018, more than 25,000 buildings throughout the U.S. were destroyed due to wildfires. This includes 18,137 residences! Flames can travel up to 14 miles per hour, faster than most people can run.
  > When wildfires burn they produce smoke. Wildfire smoke is a mixture of gases and fine particles from burning materials.
  > Look at the pictures and answer the questions.

Section 2 (layout `40-60`, 8 embeddables):

- **Multiple choice** (select-many; ref 369481-ManagedInteractive, column secondary; inferred Q13) - required=(unset), enableCheckAnswer=True, customFeedback=(unset), layout=vertical
  > What ways can people and their communities be impacted by wildfire? Check all that apply.
    - [CORRECT] Destruction of wildlife habitat
    - [CORRECT] Transportation shutdowns
    - [CORRECT] Houses burned or damaged
    - [CORRECT] Loss of tourism
    - [CORRECT] Health problems from breathing smoke
    - [CORRECT] Loss of places of employment
    - [CORRECT] Town buildings burned or damaged
  - Teacher Edition question wrapper (ref 26896-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > These are all possible impacts of wildfires.
    - Teacher tip:
      > If students are having trouble answering this question, encourage them think about both short and long term impacts of wildfires.
- **Open response** (ref 369482-ManagedInteractive, column secondary; inferred Q14) - required=False
  > List who might be at the greatest risk of experiencing health issues from breathing in wildfire smoke.
  - defaultAnswer (pre-filled text): "1.\n\n2.\n\n3."
  - Teacher Edition question wrapper (ref 26897-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > People that have existing breathing conditions, such as asthma, are at a high risk of experiencing health issues from breathing in wildfire smoke. Older people who are in bad health already and little babies are also likely to suffer greatly.
- **Open response** (ref 369483-ManagedInteractive, column secondary; inferred Q15) - required=False
  > Look at the picture to the right of a fire burning near Los Alamos, New Mexico.
  > Explain how smoke from this fire could affect communities located far from the flames.
  - Teacher Edition question wrapper (ref 26898-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Smoke can travel far distances in the atmosphere. As it moves through the air, it passes through cities where people live. These people will feel the effects of the smoke as it passes by.
    - Teacher tip:
      > For real time observations and forecasts of hourly ground level concentration of smoke particles from wildfires, visit the fire and smoke map website [https://fire.airnow.gov/#].
- **Image** (ref 369484-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Witch_Creek_Fire_at_night.jpg
  - caption: Image of the Witch Fire burning in California on the night of October 21, 2007.
  - credit: Wikipedia Commons
  - creditLink: https://commons.wikimedia.org/wiki/File:Witch_Creek_Fire_at_night.jpg
- **Image** (ref 369485-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WildfireSmoke.png
  - caption: May 11, 2000 smoke plume from the Cerro Grande Fire. Smoke from central New Mexico traveled all the way to Texas and Oklahoma.
  - credit: NOAA (National Oceanic and Atmospheric Administration)

#### A4.P4 - Fighting fires (page id 162910)

Purpose: SIM 9 - Fire Containment Investigation: helitacks and firelines introduced. Page layout `l-full-width`.


Section 1 (layout `full-width`, 3 embeddables):

- **Teacher Edition window shade** (type `teacherTip`, initialOpenState=True, ref 26905-Embeddable::EmbeddablePlugin):
  > On this page, two ways to mitigate fires are introduced in the Wildfire Explorer model, **fire lines** and **helitacks**. Both features can only be used after a fire has already started.
- **Text block** (ref 174440-Embeddable::Xhtml, column primary):
  > Many wildfires are too intense and too large to be easily put out, so instead firefighters work to contain the fire. A fire is 100% contained if it cannot spread further to a new area.
  > Two methods to contain wildfires are helitacks and firelines.
  > - Helitacks: Helicopters or airplanes that fly above fires and drop water to reduce the flames.
  > - Firelines: Strips of land that have firefighters clear of vegetation in order to stop fire spread.
- **Image** (ref 369492-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/firefighting3.png
  - caption: Left: Firefighters dig a fire line to remove vegetation and contain a fire. Right: Helicopter drops water on a wildfire.
  - credit: National Geographic

Section 2 (layout `full-width`, 21 embeddables):

- **Text block** (ref 174441-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > In the Wildfire Explorer below, you will use helitacks and firelines to try to stop, slow, or redirect the fire. Run the model several times, trying out the different fire containment features.
  > Fire Containment Investigation
  > 1. Don't change the model setup.
  > 2. When you start the model, the [image: https://has-production.s3.amazonaws.com/resources/island/mini-fireline.png] Fireline and [image: https://has-production.s3.amazonaws.com/resources/island/mini-helitack.png] Helitack and tools will become clickable.
  > 3. When you click on the [image: https://has-production.s3.amazonaws.com/resources/island/mini-fireline.png] Fireline, the model will pause, giving you time to draw it. Then, click Start to continue running the model.
  > 4. Click on the [image: https://has-production.s3.amazonaws.com/resources/island/mini-helitack.png] Helitack and then click the model to drop water.
- **Image** (ref 372824-ManagedInteractive, column primary, header name "Wildfire Explorer Hint"): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-44.png
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26900-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Fire lines are the core of wildfire containment. Helitacks can help reduce burn in certain areas; however, because wildfires are so fast moving and intense, containment is the only way they can be controlled.
  - Teacher tip:
    > Firelines are more effective because they permanently remove one side of the fire triangle, vegetation. Helitacks can douse flames and wet vegetation, but an intense fire will not be extinguished by even a well placed helitack. Helitacks are often used to suppress fire in areas where firefighters need to work building firelines.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26901-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > The fire line causes a greater decrease in the slope of the line when used, which means it is more effective at slowing the rate of spread of the fire.
  - Teacher tip:
    > Mitigation interventions will be shown on the graph by vertical dotted lines at the time they were implemented. An effective mitigation technique should decrease the slope of the line in the graph. Since the line is plotting burned area versus time, the slope of the lines represents the rate of spread of the wildfire. A steeper slope means the fire is spreading rapidly, while a lower slope means the fire is spreading slowly. **An effective mitigation technique should slow the spread, which means it should result in a decrease in slope on the graph.**
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26902-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Student responses will vary.
    > Yes, there are environmental conditions in which mitigation methods do not work. If the wind is very strong, the fire blows over the fire line like it isn’t even there. This is because embers from the advancing wildfire get blown past the fireline and start a fire on the other side. Also, if the vegetation is too dry, a helitack will not really work because the fire can dry out the fuels quickly again and burn them as it would have before.
  - Teacher tip:
    > There is no one correct answer to this extension question. Rather, the goal is to generate student ideas that they will, hopefully, support with evidence from the model.
    > In the next activity, students will explore extreme drought conditions where wildfires spread so quickly that they cannot be easily contained. This scenario represents what may happen as global temperatures continue to rise and certain areas of the country become drier.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26903-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Correct explanation:
    > Correct! All of these are reasons why firelines may not completely stop wildfire spread.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26904-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Teacher tip image overlay:
    > https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WildfireA4P5Exemplar.png
- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106061-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q16)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=townsThreeZone&windSpeed=4&windDirection=100&sparks=[[50000,40000],[50000,40000],[50000,40000]]&severeDroughtAvailable=false&showBurnIndex=false&hazbotRules=44&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26906-Embeddable::EmbeddablePlugin, location=top):
    - Teacher tip:
      > The fire line and helitak mitigation methods will become available once you press "Start".
      > To use a **fireline**, click on the icon in the toolbar. Note that the model will pause and the fire will stop spreading when you click the fire line button. Move the icon to the map and click and drag to draw a fireline. Once you have placed it, you can move both sides of the fire line to position it exactly where you want. Click “Start” to restart the model and continue fire spread. The fire line button will be greyed out for a couple seconds after use, to simulate the time that it takes to build a fire line.
      > To use a **helitack**, click on the helicopter button in the toolbar. The fire will not stop spreading when a helitack is used! Move the cursor, now the helicopter icon, to the area on the map you want to douse with water. Click the mouse to drop the water. The spot where it has landed on the map will turn light blue. This is to signify that the area where the water has been put has decreased the drought level in that spot (if it was dropped in a medium drought zone, that spot will now behave as if it is a mild drought zone). There is also a delay between uses of a helitack, but the wait time is less than that of building a fireline.
- **Multiple choice** (single-answer; ref 371853-ManagedInteractive, column primary; inferred Q17) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Complete this sentence to describe what happened in your model run:
  > Using a helitack _____ the spread of the wildfire.
    - [ ] stopped
    - [ ] slowed
    - [ ] had no impact on
    - (no choice is marked correct)
  - Teacher Edition question wrapper (ref 27811-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Student answers will depend on how and where they placed the helitack.
    - Teacher tip:
      > Mitigation interventions will be shown on the graph by vertical dotted lines at the time they were implemented. An effective mitigation technique should decrease the slope of the line in the graph. Since the line is plotting burned area versus time, the slope of the lines represents the rate of spread of the wildfire. A steeper slope means the fire is spreading rapidly, while a lower slope means the fire is spreading slowly. **An effective mitigation technique should slow the spread, which means it should result in a decrease in slope on the graph.**
- **Open response** (ref 371854-ManagedInteractive, column primary; inferred Q18) - required=(unset)
  > Why do you think helitacks had that effect on the wildfire?
  - Teacher Edition question wrapper (ref 27812-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Some answers you might see:
      > - The helitack could not stop the wildfire because it only drops a small amount of water at one time. The fire keeps burning and spreading to other dry areas.
      > - The helitack slowed the spread of fire in the place where the water was dropped, but the fire continued to spread in other areas.
    - Teacher tip:
      > Helitacks can help slow down a wildfire, but they usually cannot stop it completely. The water dropped from helicopters cools the fire and adds moisture to the vegetation, which reduces how quickly the fire spreads. However, the water only affects a small area for a short time. If winds are strong or there is a lot of dry fuel, the wildfire can continue spreading around or through the wet area.
- **Multiple choice** (single-answer; ref 371855-ManagedInteractive, column primary; inferred Q19) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Complete this sentence to describe what happened in your model run.
  > Placing a fireline _________ stopped the wildfire from moving in that direction.
    - [ ] always
    - [ ] sometimes
    - [ ] never
    - (no choice is marked correct)
  - Teacher Edition question wrapper (ref 27813-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Student answers will depend on how and where they placed the fireline.
- **Open response** (ref 371856-ManagedInteractive, column primary; inferred Q20) - required=(unset)
  > Describe what happened when a wildfire reached the fireline.
  - Teacher Edition question wrapper (ref 27814-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Some answers you might see:
      > - When a wildfire reached a fireline, the fire stopped moving in that direction because there was no vegetation to burn. However, the wildfire still spread in other directions, and could go around the fire line.
      > - The winds were very strong, so even though I had a fireline, the wildfire continued moving in that direction.
    - Teacher tip:
      > When a wildfire reaches a fireline, the fire may stop at first because the fireline removes vegetation and other fuel from the ground. Without fuel, the fire cannot continue spreading across that area. However, the wildfire can still spread around the fireline over time. Strong winds or blowing embers can also carry the fire across the fireline and cause it to spread beyond it.
- **Multiple choice** (single-answer; ref 371857-ManagedInteractive, column primary; inferred Q21) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Rerun the model a few more times. When are helitacks and firelines most effective?
    - [CORRECT] When the fire has just started
    - [ ] When the fire has been burning for 6 hours
    - [ ] When the fire has been burning for a long time
    - [ ] It makes no difference when they are used
  - Teacher Edition question wrapper (ref 27815-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Firelines and helitacks work best when they are applied quickly.
- **Open response** (ref 369486-ManagedInteractive, column primary; inferred Q22) - required=False
  > When you use the model, you may have noticed that you cannot draw multiple firelines or drop water with a helitack all at once.
  > Why do you think the model was designed with this limitation?
  > Hint: Think about fighting fires in the real world.
  - Teacher Edition question wrapper (ref 26899-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > It takes time to dig a fireline, so you cannot draw as many as you want one after another. Helicopters also need time to refill with water after each drop, so they cannot keep dropping water continuously.
    - Teacher tip:
      > Real teams of firefighters, called **Hot Shots**, are deployed into often rough and difficult terrain to dig fire lines. When building a fire line, all fuels are removed and the surface is scraped to mineral soil on a strip between 6 inches and 3 feet wide, depending upon the type of vegetation and slope. The cleared line needs to be wide enough to prevent smoldering, burning, or spotting by embers blowing or rolling across, so it can take a while to make. Firelines are usually dug wider at the head of the fire than along the flanks, as that is where fire burns the most intensely. Helitacks can douse flames and wet vegetation, but an intense fire will not be extinguished by even a well placed helitack. Helitacks are often used to suppress fire in areas where firefighters need to work building firelines.
      > **For more information on firelines,** go to the U.S. Park Service website [https://www.nps.gov/articles/wildland-fire-fireline-construction.htm] and U.S. Forest Service website [https://www.fs.usda.gov/science-technology/fire/people/handcrews].
      > **For more information on helitacks,** see the U.S. Forest Service website [https://www.fs.usda.gov/science-technology/fire/helitack].

#### A4.P5 - Mitigation (page id 162911)

Purpose: Household mitigation: defensible zone (FEMA graphic) tied to the Fire Triangle. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174442-Embeddable::Xhtml, column primary):
  > Firefighters work day and night to contain the spread of wildfires, especially when wildfires burn near communities. Individuals can take steps to reduce the risk of their personal property burning down and reduce the fuel available to the fire.
  > Below is a graphic from FEMA, the United States Federal Emergency Management Agency, on how to limit damage to homes and other buildings.

Section 2 (layout `40-60`, 5 embeddables):

- **Open response** (ref 369493-ManagedInteractive, column secondary; inferred Q23) - required=False
  > Look at the graphic to the right.
  > Why would developing a "defensible zone", an area with sparse trees and vegetation, help prevent wildfires from burning property? Use the Fire Triangle in your answer.
  - hint: Don't forget the three sides of the Fire Triangle are Heat, Fuel, and Oxygen.
  - Teacher Edition question wrapper (ref 26907-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Creating a "defensible zone" removes fuel from around your home, reducing one side of the Fire Triangle. It's like building a permanent fireline around your property. There is enough distance between the trees and other vegetation that the fire cannot jump. This means fire would not reach your house because it has no way to jump to it.
- **Multiple choice** (select-many; ref 369494-ManagedInteractive, column secondary; inferred Q24) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > What other ways could a wildfire be contained, extinguished, or slowed down? Select all that apply.
    - [CORRECT] Meeting a natural barrier such as a lake or river
    - [CORRECT] Meeting an area that was previously burnt
    - [CORRECT] Rain falling on the fire
    - [CORRECT] Being sprayed with water or fire retardant
  - Teacher Edition question wrapper (ref 26908-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct! All of these can slow or extinguish the spread of wildfires.
    - Teacher tip:
      > Many students may think that rain can completely stop a wildfire. Of course, rain can stop a small fire. However, it takes a lot of rain over several days to put out a large wildfire.
- **Image** (ref 369495-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/DefensibleSpace.png
  - caption: To make a home less susceptible to wildfire, experts suggest creating a "defensible zone" around the house. This involves removing dead trees and other vegetation close to the house (Zone 1) and around the property (Zone 2). Wildfire risk is lowered by keeping shrubs and trees spaced far apart and keeping vegetation well trimmed.
  - credit: California Fire Resources

#### A4.P6 - The Concord Wildfire (page id 162912)

Purpose: SIM 10 - Concord Wildfire Investigation: design challenge to protect a chosen town. Page layout `l-full-width`.


Section 1 (layout `full-width`, 2 embeddables):

- **Text block** (ref 176063-Embeddable::Xhtml, column primary):
  > Building firelines and using helitacks are important ways to fight wildfires, but they take time and cost a lot of money. Because of this, computer simulations can help decide the best way to use firelines and helitacks when a wildfire occurs.
  > In the Wildfire Explorer below, the Concord Wildfire has just started at the spark location on the map and wind is blowing to the east.
- **Text block** (ref 174443-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Concord Wildfire Investigation
  > 1. Run the model to see which towns the wildfire will reach.
  > 2. Run the model again using firelines and helitacks, to find the best way to protect one of the towns. You can restart and run the model as many times as you like.

Section 2 (layout `full-width`, 14 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26910-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Hillsboro is at the greatest risk from this fire, with these environmental conditions, because it is closest to and downwind of the start of the fire. The wind will push the wildfire to spread directly into Hillsboro, and because it is in hilly terrain with medium drought, the fire will surely spread there if no mitigation action is taken.
- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106062-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q25)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=dryTownsThreeZone&sparks=[[35000,31000],[35000,31000],[35000,31000]]&windSpeed=6&windDirection=265&severeDroughtAvailable=false&hazbotRules=46&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
- **Multiple choice** (select-many; ref 369496-ManagedInteractive, column primary; inferred Q26) - required=(unset), enableCheckAnswer=False, customFeedback=(unset), layout=vertical
  > When you run the model WITHOUT firelines or helitacks, which town(s) does the model show are at risk of burning in the wildfire? Select all that apply.
    - [ ] Peaksburg
    - [CORRECT] Hillsboro
    - [CORRECT] Meadowland
  - Teacher Edition question wrapper (ref 26909-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Based on the environmental conditions, Hillsboro is most at risk.
- **Multiple choice** (single-answer; ref 371858-ManagedInteractive, column primary; inferred Q27) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Which town did you try to protect?
    - [ ] Peaksburg
    - [ ] Hillsboro
    - [ ] Meadowland
    - (no choice is marked correct)
  - Teacher Edition question wrapper (ref 28234-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Student answers will vary.
- **Multiple choice** (single-answer; ref 371859-ManagedInteractive, column primary; inferred Q28) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > When you ran the model WITH the helitacks and/or firelines to try to protect the town you chose, were you able to protect the town?
    - [ ] Yes
    - [ ] No
    - (no choice is marked correct)
  - Teacher Edition question wrapper (ref 28235-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Student answers will vary.
- **Image question (snapshot of the simulation, with drawing tools)** (ref 369500-ManagedInteractive, column primary; linked to 106062-MwInteractive as `snapshotTarget`; inferred Q29) - required=(unset), backgroundSource=snapshot, snapshotTarget=interactive_834161, hideDrawingTools=[], stampCollections=[]
  > Take a snapshot to support your answer in the previous question. The graph in your snapshot will show when firelines and helitacks were used.
  - answerPrompt: (empty - no text-entry prompt authored); predictionFeedback: (empty); hint: (empty)
  - Teacher Edition question wrapper (ref 26914-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > [image: https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WFA4P7Q29ExemplarSnapshot.png]
- **Open response** (ref 369498-ManagedInteractive, column primary; inferred Q30) - required=False
  > If you successfully protected the town, explain how you did it. If you did not protect the town, explain why your method did not work.
  - Teacher Edition question wrapper (ref 26911-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Answers will vary. Students may say something like:
      > - I protected the town by placing firelines near where the wildfire started. The fireline removed vegetation, so the wildfire could not keep spreading in that direction. I used helitacks a few times to slow the fire near the fireline until the fire stopped before reaching the town.
      > - I could not protect the town because the wildfire spread too fast. The helitacks only slowed the fire for a short time, and the wildfire eventually went around the firelines. Strong winds also pushed the fire toward the town.
      > - I was not able to prevent the fire from burning Hillsboro because the fire jumped the fire line I had deployed. Once it jumped the fire line, I had no time to react and the fire reached Hillsboro.
    - Teacher tip:
      > This model is not completely deterministic, meaning there is the possibility of different fire behavior every time you run it, even if the set up is the same for each run.
      > In this case, the fire may or may not "jump" a fire line. This depends on the rate of spread of the fire, the terrain, and the vegetation type that the fire line is in. A fire line may be effective and stop fire from impacting Hillsboro. But it may not be effective, in which case Hillsboro cannot be saved.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26912-Embeddable::EmbeddablePlugin):
  > **The challenge on this page is intended to pull together all that students have been learning in one place!**
  > Through this activity, students have investigated the factors that affect wildfire spread and the risk that fires bring to people and their communities. Fire and smoke hazards cause negative impacts to communities by destroying homes, damaging infrastructure, burning down entire ecosystems, and sickening those with breathing issues, just to name a few.
  > Some questions to ask include:
  > - How does wildfire affect communities?
  > - What can be done, if anything, to limit the damage from fire and smoke?
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26913-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Teacher tip image overlay:
    > https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WFA4P7Q28ExemplarSnapshot.png

#### A4.P7 - Share your thoughts! (page id 164154)

Purpose: Hazbot helpfulness survey for Activity 4. Page layout `l-6040`.


Section 1 (layout `full-width`, 3 embeddables):

- **Multiple choice** (single-answer; ref 374260-ManagedInteractive, column primary; inferred Q31) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=likert
  > Hazbot appeared while you were using the Wildfire Explorer in this activity.
  > How helpful was Hazbot?
    - [ ] Not at all helpful
    - [ ] Somewhat helpful
    - [ ] Very helpful
    - (no choice is marked correct)
- **Open response** (ref 374261-ManagedInteractive, column primary; inferred Q32) - required=(unset)
  > What was the most helpful hint you received from Hazbot?
- **Open response** (ref 374262-ManagedInteractive, column primary; inferred Q33) - required=(unset)
  > Was there anything you struggled with in this activity that Hazbot could have helped you with? Describe.

#### A4.P8 - Summary Page (page id 162913) [completion page]

Purpose: Auto-generated completion/summary page. Page layout `l-6040`.

(No sections or embeddables. `is_completion=true`: the runtime generates this page.)

### Activity 5 - Wildfires in the Future (activity id 14180)


#### A5.P1 - Back to the future of wildfires (page id 162914)

Purpose: Climate data: summer temperature change vs June 2021 drought maps; implication for risk. Page layout `l-full-width`.


Section 1 (layout `full-width`, 2 embeddables):

- **Teacher Edition window shade** (type `framing`, initialOpenState=True, ref 26916-Embeddable::EmbeddablePlugin):
  > The goal of this final activity in the wildfire module begins by providing students with the opportunity to explore real-world climate change data.
  > Students will use the Wildfire Explorer to model wildfire spread during extreme droughts and explore the future of wildfire risks and impacts. The future of wildfire risk is quite complex. This activity introduces some concepts related to forest succession. As students reason through the future of wildfires, encourage them to include uncertainty when making predictions, which is a core practice used when predicting near-term and long-term outcomes.
  > By the end of this activity, students will be better able to answer the framing question: **How will wildfire risks and impacts change over the next 100 years?**
- **Text block** (ref 174444-Embeddable::Xhtml, column primary):
  > Scientists have been tracking changes in the global climate for many years. They have found that temperatures have been rising over the past few decades. But climate change isn't just about temperature! The amount of rain and snow (precipitation) in certain regions of the U.S. is also changing.
  > The maps below show data on temperature and drought. On the left, the map shows the average temperature change in each state from 1970 to 2021. The darker the red, the higher the temperature increase.
  > Record-breaking heat waves are often accompanied by extreme drought. The map on the right shows drought levels in June 2021.

Section 2 (layout `full-width`, 13 embeddables):

- **Image** (ref 369502-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/2021SummerPackage_Map_en_notitle_lg.png
  - caption: Average change in summer temperatures since 1970 (F) from coldest (darkest blue) to warmest (darkest red).
  - creditLink: https://medialibrary.climatecentral.org/resources/2021-summer-package
  - creditLinkDisplayText: Climate Central, 2021
- **Image** (ref 369503-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/usdroughtmonitor-weekly-ndmc--1000x704--2021-06-15.png
  - caption: Drought in June, 2021.
  - credit: climate.gov
  - creditLink: https://www.climate.gov/news-features/event-tracker/record-breaking-june-2021-heatwave-impacts-us-west
  - creditLinkDisplayText: NOAA
- **Multiple choice** (single-answer; ref 369501-ManagedInteractive, column primary; inferred Q1) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Examine and compare the two maps.
  > What do you notice about the states with increased summer temperatures as compared to the areas that were experiencing higher than normal drought?
    - [ ] They are mostly different areas
    - [CORRECT] They are mostly the same areas
    - [ ] Some areas are the same while some are not
    - [ ] There is no relationship
  - Teacher Edition question wrapper (ref 26915-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > The areas of high temperatures and drought are mostly the same, though there are some differences. The western half of the U.S. is highly aligned.
- **Open response** (ref 369504-ManagedInteractive, column primary; inferred Q2) - required=(unset)
  > Based on the maps, explain your answer to Question 1.
  - Teacher Edition question wrapper (ref 26917-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Many of the areas on the temperature map that are red, like the southwest and northwest U.S., also experienced the highest drought levels in the US in June 2021. There are other places, like the northern midwest and northeast, that experienced drought in June 2021 but don't have as large temperature increases.
- **Multiple choice** (single-answer; ref 369505-ManagedInteractive, column primary; inferred Q3) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > If extreme drought continues for many years in these same areas in the U.S., what is likely to happen to wildfire risk in those areas?
    - [CORRECT] The risk will increase.
    - [ ] The risk will stay the same.
    - [ ] The risk will decrease.
  - Teacher Edition question wrapper (ref 26918-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
    - Teacher tip:
      > Remind students of the definition of risk. Risk is the likelihood of experiencing impacts from wildfire.
- **Open response** (ref 369506-ManagedInteractive, column primary; inferred Q4) - required=(unset)
  > Explain your answer to Question 3.
  - Teacher Edition question wrapper (ref 26919-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > If drought continues in the same areas of the US for many years, wildfire risk will increase. Risk is the likelihood of experiencing a wildfire. We know from the Wildfire Explorer simulation that as drought increases, wildfires spread faster, burn more area, and fires can start more easily because the fuel is drier. This increases the likelihood of a fire impacting those regions.
- **Text block** (ref 174445-Embeddable::Xhtml, column primary, callout):
  > In this activity, you will investigate how rising temperatures and other climate factors may affect wildfires in the future. At the end of this activity, you will be able to answer the guiding question:
  > How will wildfire risks and impacts change over the next 100 years?
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26920-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Teacher tip:
    > Student answers will vary.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26921-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Student answers will vary.
    > Encourage them to think back to the experiments with the model with drought. As drought increases and plants' moisture levels decrease, there is an increased likelihood for fires to start and spread.

#### A5.P2 - Extreme drought (page id 162915)

Purpose: Projected increase in very large fires; other factors beyond heat and drought. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174446-Embeddable::Xhtml, column primary, callout):
  > The map below shows areas where scientists project an increase in the number of weeks in which environmental conditions could produce very large fires. The redder areas on the map are the areas where it is more likely that a large wildfire will occur.

Section 2 (layout `40-60`, 7 embeddables):

- **Multiple choice** (single-answer; ref 369509-ManagedInteractive, column secondary; inferred Q5) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Examine the risk map. Think about the areas experiencing high temperatures and high levels of drought that you saw on the previous page.
  > Based on the maps and what you have learned so far, which of the following claims can be made?
    - [ ] Areas where summers continue to get hotter and drier have lower future wildfire risk.
    - [CORRECT] Areas where summers continue to get hotter and drier have higher future wildfire risk.
    - [ ] Areas where summers continue to get hotter and drier have no effect on future wildfire risk.
  - Teacher Edition question wrapper (ref 26922-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
- **Open response** (ref 369510-ManagedInteractive, column secondary; inferred Q6) - required=(unset)
  > What other environmental conditions besides temperature and drought may affect the risk of wildfires in these areas?
  - Teacher Edition question wrapper (ref 26923-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Environmental conditions such as the amount and type of vegetation in these areas, the amount of wind each region experiences, and the amount of snow/snowmelt from the previous winter affect the risk of wildfires in these areas.
- **Image** (ref 369513-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/FutureVeryLargeFires_620.png
  - caption: Projected increase of large wildfires in the future (2041-2070) compared to the recent past (1971-2000). The darkest shades of red indicate that up to a six-fold increase is predicted across parts of the West.
  - creditLink: https://www.climate.gov/news-features/featured-images/risk-very-large-fires-could-increase-sixfold-mid-century-us
  - creditLinkDisplayText: Regional Integrated Sciences and Assessments program, part of NOAA's Climate Program Office in the Office of Oceanic and Atmospheric Research, 2015
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26924-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Teacher tip:
    > Student answers will vary.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26925-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Student answers will vary.
  - Teacher tip:
    > Now would be a good time to gauge students' remaining conceptions about wildfires and what causes them to spread. Ask them if they have heard on the news or read online any other factors that influence wildfires and could make them worse.

#### A5.P3 - Putting it All Together (page id 162920)

Purpose: Wildland-urban interface: Santa Fe risk map and temperature trend; how the map changes in 100 years. Page layout `l-full-width`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174451-Embeddable::Xhtml, column primary):
  > Depending on where people live and environmental conditions, wildfire risks and impacts will change over the next 100 years.
  > As towns and cities grow, the demand for housing grows as well. Often the area left to build more houses is on the edge of the city, close to forests and other wild areas. Remember the Fire Triangle? Wild areas contain a lot of fuel!
  > Santa Fe, New Mexico is a growing city in the southwest United States. The city is shown in the map by the large grey area in the center. Scientists used a model to create the wildfire risk map of the city. The redder the area on the map, the greater the wildfire risk.

Section 2 (layout `full-width`, 9 embeddables):

- **Image** (ref 369532-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/santaferisk.png
  - caption: Fire risk around Santa Fe, New Mexico. The redder the area, the higher the risk of wildfire.
  - creditLink: https://www.corelogic.com/downloadable-docs/wildfire-report_0919-01-screen.pdf
  - creditLinkDisplayText: CoreLogic®, a property data and analytics company.
  - Teacher Edition question wrapper (ref 26949-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > This is a risk map, showing where fires are most likely to impact people and their property in Sante Fe. Make sure students understand what this map is representing.
- **Multiple choice** (single-answer; ref 369529-ManagedInteractive, column primary; inferred Q7) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Look at the risk map above.
  > In the future, if more people move toward the edges of the city, what is the likelihood that they will be impacted by wildfire?
    - [ ] Low
    - [ ] Medium
    - [CORRECT] High
  - Teacher Edition question wrapper (ref 26944-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct!
- **Open response** (ref 369530-ManagedInteractive, column primary; inferred Q8) - required=False
  > Explain your answer.
  - Teacher Edition question wrapper (ref 26945-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > If more people move to the edge of the city, that means more people are likely building houses in forested areas. By moving into areas where wildfire has a lot of available fuel, it is likely that more people will be impacted by wildfires.
- **Image** (ref 369533-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/2026SummerPackage_AvgT_local_albuquerque_en_title_lg.jpg
  - caption: Change average summer temperature in the Santa Fe area from 1970 to 2025.
  - creditLink: https://www.climatecentral.org/graphic/summer-package?location=Albuquerque+%E2%80%A2+Santa+Fe&graphicSet=Average+Summer+Temperature
  - creditLinkDisplayText: Climate Central
- **Open response** (ref 369531-ManagedInteractive, column primary; inferred Q9) - required=False
  > Now, look at the graph. It shows the change in average summer temperature in Santa Fe.
  > Think about climate change and what you have learned about wildfire. Explain how this risk map might look different in 100 years.
  - Teacher Edition question wrapper (ref 26946-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > This risk map could change in a couple ways. First, there could be more risk surrounding the city because the fuels could be drier due to increased temperature and drought. More fuels would be ready to burn, and thus the risk of a wildfire occurring could be higher. There is a good chance more frequent or worse fires could occur.
      > On the other hand, if fires burn through this area in the next 100 years, it could reduce the amount of fuel left to burn and actually decrease the amount of area at high risk from wildfires. This could be compounded if development continues and more trees are knocked down, more roads are built, and more potential wildfire fuel is destroyed.

#### A5.P4 - Modeling wildfire (page id 162916)

Purpose: NASA text and video on climate change and wildfire; what models are for; could hotter/drier mean fewer fires? Page layout `l-full-width`.


Section 1 (layout `full-width`, 2 embeddables):

- **Text block** (ref 174447-Embeddable::Xhtml, column primary):
  > According to a report from NASA, "As the planet warms, hotter weather, earlier melting of winter snow, warmer nighttime temperatures, and decreasing summer rainfall are all contributing to increased fire activity. In the Western U.S., the amount of summertime precipitation has the biggest effect on how much land area is burned in a given year. Historical efforts to reduce all wildfires led to decades of fire suppression, which has caused a buildup of fuels in some forests. This combination of fuel build-up and warmer, drier conditions increases the potential for extreme fires."
  > You have investigated how heat and drought can increase the fuel from wildfires. In addition, dry vegetation is more at risk of being attacked by insects, which can kill trees and plants resulting in more fuel for wildfires.
  > Watch the video below to learn more about the impacts that climate change is having on wildfires.
- **Teacher Edition window shade** (type `theoryAndBackground`, initialOpenState=True, ref 28236-Embeddable::EmbeddablePlugin):
  > To learn more, check out this NASA website on wildfires and climate change [https://science.nasa.gov/earth/explore/wildfires-and-climate-change/].

Section 2 (layout `full-width`, 6 embeddables):

- **Video** (ref 369515-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/DroughtsFires_V2.mp4
  - caption (`prompt` field): A Drier Future Sets the Stage for More Wildfires
  - credit: NASA, Goddard Media Studios
  - Teacher Edition question wrapper (ref 26928-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > You can have students watch this video individually or project it in front of the class for everyone to view together.
- **Multiple choice** (select-many; ref 369516-ManagedInteractive, column primary; inferred Q10) - required=(unset), enableCheckAnswer=True, customFeedback=True, layout=vertical
  > How can wildfire models be used to help reduce future wildfire risk to people and their communities? Check all that apply.
    - [CORRECT] To predict where fires are likely to spread - choiceFeedback: "Models like the Wildfire Explorer can help scientists predict how wildfires will spread under different environmental conditions."
    - [CORRECT] To determine the best locations for controlled burns - choiceFeedback: "Models can show how reducing fuels in certain areas now could reduce wildfire risks in the future."
    - [CORRECT] To test how wildfires behave in different environments - choiceFeedback: "Models like the Wildfire Explorer can help scientists predict how wildfires will spread under different environmental conditions."
    - [CORRECT] To plan evacuation routes for people - choiceFeedback: "If models can be used to see where wildfires may spread, they can also show how people routes where people can escape to safety."
  - Teacher Edition question wrapper (ref 26929-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Correct! All of these options are how models can help us prepare for future wildfires.
- **Open response** (ref 369514-ManagedInteractive, column primary; inferred Q11) - required=False
  > Do you think it is possible that a hotter and drier climate could produce fewer wildfires? Why or why not?
  - Teacher Edition question wrapper (ref 26927-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Yes, it is possible. Wildfires burn huge areas of forest and vegetation. These trees take years to grow back. If there are no trees, and few other plants have had enough time to grow back, there will be no fuel to support a fire. At that point, if a wildfire starts, it won’t last long or spread very far.
    - Teacher tip:
      > This is a question meant to elicit a range of ideas from students. The assumption behind the question is that students should be thinking about the long term. How far into the future will plants dry out completely? When plants are no longer ale to grow due to heat, does a desert form? Can wildfires form in the desert?
      > Try to gather student responses either in the Summary Table or on a board at the front of the class.

#### A5.P5 - Future wildfire risk (page id 162917)

Purpose: SIM 11 - Future Investigation: severe drought, five towns, containment tools; stated to have no Hazbot Analysis. Page layout `l-full-width`.


Section 1 (layout `full-width`, 3 embeddables):

- **Text block** (ref 174448-Embeddable::Xhtml, column primary):
  > The video on the previous page suggested that models, such as the Wildfire Explorer, can be helpful for thinking about how wildfires might behave in the future. You can use the Wildfire Explorer model to investigate how severe drought conditions could impact the spread of wildfires and fire containment efforts in the future.
  > In this investigation, you will explore how wildfires can be contained in severely dry conditions.
- **Text block** (ref 175998-Embeddable::Xhtml, column primary, callout, header name "Instructions"):
  > Future Investigation
  > - Set all the zones to the new drought setting: Severe Drought.
  > - Place one spark anywhere you want.
  > - Run the model once without firelines and helitacks and observe the towns that are impacted by the fire.
  > - Run the model again using firelines and helitacks to try to save the towns.
  > Note: There is no Hazbot Analysis in this Investigation.
- **SIMULATION (Wildfire Explorer, `MwInteractive`)** (ref 106063-MwInteractive, column primary, header name "Wildfire Explorer"; inferred Q12)
  - url: `https://wildfire.concord.org/branch/master/index.html?preset=fiveTownsThreeZone&severeDroughtAvailable&windSpeed=2&windDirection=165&showBurnIndex=true&hazbotRules=54&showZoneLines`
  - question_gating: `disable_following_on_page`; question_gating_locked_text: "Run the model and click Hazbot Analysis before you answer the questions!"; question_gating_unlocked_text: "The questions are unlocked!"
  - enable_learner_state=True, save_interactive_state_history=True, no_snapshots=False, hide_question_number=False
  - Teacher Edition question wrapper (ref 26933-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > This model has an additional *severe drought* setting that students can use to simulate the low moisture conditions that may occur with climate change. Under certain conditions, such as severe drought and high winds, fire lines and helitacks will not work to contain the fire. It is important for students to understand how much more difficult it will be to contain wildfires in the future if global temperatures continue to rise.

Section 2 (layout `full-width`, 12 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26930-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Student answers will vary.
    > I was not able to contain the fire. In many cases, the firelines I built were completely useless. The fire burned right over them without being slowed down at all. The helitacks were equally useless, as they did not cover enough area or slow down the fire enough to stop it from spreading. Both took too long to regenerate to be used again!
  - Teacher tip:
    > Students may have noticed earlier that fire lines are not always effective. They need to be drawn quickly. Under certain conditions such as when “extreme drought” is selected or when there are very high winds, the fire will burn right by fire lines. This simulates real world fire spread where wind can carry embers and fire can jump the gap in the vegetation that a fireline creates. In severe drought areas, this occurs frequently.
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26931-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Scientists can model which areas will have more severe drought and dry vegetation that is susceptible to severe fires. If scientists can accurately predict where fires may start and spread, they can take action to mitigate the chances of them spreading fast and far. Then, they can focus resources on the areas that will most likely be impacted by wildfires.
- **Multiple choice** (select-many; ref 371871-ManagedInteractive, column primary; inferred Q13) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > In your first model run, without trying to contain the fire, which towns were burned in the wildfire?
    - [ ] Skyview
    - [ ] Happy Valley
    - [ ] Rolling Rock
    - [ ] Evensville
    - [ ] River Run
    - (no choice is marked correct)
  - Teacher Edition question wrapper (ref 27816-Embeddable::EmbeddablePlugin, location=bottom):
    - Teacher tip:
      > There is no correct answer to this question. Student answers will depend on where they placed the spark.
- **Multiple choice** (single-answer; ref 373008-ManagedInteractive, column primary; inferred Q14) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > When you used firelines and helitacks to stop the fire from spreading under the severe drought, which statement best matches your investigation?
    - [ ] I was not able to save any of the towns
    - [ ] I was able to save some of the towns.
    - [ ] I was able to save all the towns.
    - [ ] I saved all the towns and fully contained the fire(s).
    - (no choice is marked correct)
  - Teacher Edition question wrapper (ref 28227-Embeddable::EmbeddablePlugin, location=bottom):
    - Teacher tip:
      > There is no correct answer to this question, it depends on where the student placed their spark.
- **Open response** (ref 371872-ManagedInteractive, column primary; inferred Q15) - required=(unset)
  > If you saved any towns, how did you do it?
  - Teacher Edition question wrapper (ref 27817-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > If they saved any towns, students might say something like:
      > - I placed the spark(s) in the corner of the map so that with the wind, it spread away from the towns.
      > - I placed the spark by the water, so there was a barrier.
      > - I placed the sparks at the top of mountains so they spread less.
      > - I dropped water repeatedly on the same city so that it was no longer in a drought condition.
      > If they did not save towns, students might say something like:
      > - The wildfires jumped over my firelines.
      > - The helitacks couldn’t drop enough water to counter the fire spread.
      > - The fire spread so fast, and the helitacks and firelines took too long to regenerate, so I could not keep up.
      > - The fire started too close to the city, and so I was doomed.
- **Open response** (ref 371873-ManagedInteractive, column primary; inferred Q16) - required=(unset)
  > Explain why wildfire containment is challenging when the region has a severe drought.
  - Teacher Edition question wrapper (ref 27818-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > In a Severe Drought condition, the land is very dry and there is a lot of fuel, so the fire gets intense and moves quickly. When this occurs, the firelines and helitacks struggle to keep up with the intensity and speed of the fire.
    - Teacher tip:
      > While the previous question focused on the specifics of the students’ simulation runs, this question focuses on the _general process of attempting to contain a fire when there is a severe drought._
      > Scientists use models to attempt to predict where fires may start and spread. Then, they allocate resources to the areas that will have the highest likelihood of being impacted by the fires. This allows them to take actions to mitigate the chances of the fires spreading fast and far, but sometimes this is harder to do than others.
      > Students may have noticed in earlier activities that fire lines are not always effective. Firelines need to be drawn quickly and before the fire has gained momentum to have maximum effect. Under certain conditions in the model, such as when there is an “extreme drought” or when there are very high winds, a fire will burn right through the fire lines. This simulates real world fire spread where wind can carry embers and a fire can jump the gap in the vegetation that a fireline creates. In severe drought areas, this occurs frequently, making fire containment challenging.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26932-Embeddable::EmbeddablePlugin):
  > **Students should not leave the Wildfire Module feeling that all hope is lost!**
  > Have students share their ideas on how people and their communities can prepare for more frequent or intense wildfires. The final pages of the module are designed to help drive students to think on both a local and global scale.
  > Some questions to seed the discussion on mitigation and preparedness are:
  > * What should a mountain town’s plan include for a future wildfire?
  > * What might a town do to reduce the impact of fire and smoke hazards?
  > * What environmental plans might a town try to institute?
  > * Will these things make a difference even as the climate changes?

#### A5.P6 - A change in Forest Succession (page id 162919)

Purpose: Forest succession after fire and how repeat fires and climate interrupt it. Page layout `l-full-width`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174450-Embeddable::Xhtml, column primary):
  > The process of plants and trees growing back after a wildfire is called forest succession. The graphic below shows the process of typical forest succession in 8 stages.
  > Scientists say that it can take over 100 years for trees to fully grow back after a high intensity fire!

Section 2 (layout `full-width`, 10 embeddables):

- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26941-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > Forests will probably not be able to completely recover. If a fire burns through an area every 20 years, that means there will be lots of vegetation to support the fire, but trees will not have fully grown back. After the fire, the ecosystem would have to start all over and it would take another 50 years before any trees would grow back fully again.
- **Image** (ref 369524-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Secondary_SuccessionFire.png
  - caption: The 8 stages of secondary forest succession.
  - creditLink: https://en.wikipedia.org/wiki/Secondary_succession#/media/File:Secondary_Succession.png
  - creditLinkDisplayText: Katelyn Murphy/Wikipedia Commons
  - Teacher Edition question wrapper (ref 26938-Embeddable::EmbeddablePlugin, location=stickyNote):
    - Teacher tip:
      > Forest succession does not just include vegetation. Fungi, birds, insects, and animals all rely on trees and vegetation for their habitat. There is also a cycle to which organisms return first.
      > For more information about forest succession, see Wikipedia [https://en.wikipedia.org/wiki/Secondary_succession] and the Western Fire Chiefs Association [https://wfca.com/wildfire-articles/ecological-succession-after-a-forest-fire/].
- **Text block** (ref 175885-Embeddable::Xhtml, column primary, callout):
  > Stages of Forest Succession After a Wildfire
  > 1. A healthy forest grows with grasses, shrubs, and trees.
  > 2. A wildfire burns through the forest.
  > 3. The fire destroys much of the vegetation but leaves the soil in place.
  > 4. Grasses and wildflowers begin to grow from seeds and surviving roots.
  > 5. Shrubs and small trees become established.
  > 6. Fast-growing trees, such as evergreen and bamboo trees, grow taller and form a young forest.
  > 7. Larger, longer-lived trees gradually replace many of the fast-growing trees.
  > 8. Over many years, the forest becomes a mature ecosystem similar to the one before the wildfire.
- **Open response** (ref 369525-ManagedInteractive, column primary; inferred Q17) - required=False
  > Look closely at the Forest Succession graphic above.
  > What would happen if another fire ocured in the same area during stages 5 to 7?
  - Teacher Edition question wrapper (ref 26939-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > After a fire, plants and trees grow back in a predictable way. First, grasses and other plants grow back. Then, small bushes and trees begin to grow as well. Next, fast growing evergreen trees develop to their fullest, while shade-tolerant trees develop underneath. Finally, deciduous trees grow over the shade intolerant trees and vegetation, returning the ecosystem back to a similar state from where it began.
- **Multiple choice** (single-answer; ref 369526-ManagedInteractive, column primary; inferred Q18) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > You have learned that temperatures are rising and severe drought is becoming more common. However, many trees only grow well in specific environmental conditions.
  > In the future, do you think forests will be able to completely regrow the same plants and trees after wildfires as shown in the graphic?
    - [ ] Yes
    - [ ] No
    - (no choice is marked correct)
  - Teacher Edition question wrapper (ref 26940-Embeddable::EmbeddablePlugin, location=bottom):
    - (all fields empty)
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26942-Embeddable::EmbeddablePlugin):
  > Climate change is also changing the cycle of forest succession. This is because trees have a harder time growing back in warm and low moisture areas. This makes way for more shrubs and grasses, both of which are very effective competitors for moisture. Sometimes, if a fire is large enough, new seeds cannot get to the middle of the burned area and it will be devoid of vegetation for a long time. In very intense fires, heat from the fire can penetrate into the deepest layers of the soil and destroy the microbiome needed to sustain healthy plant growth.
  > This is a good time to stop the class and ask students the following questions to generate discussion:
  > ** Should humans help plant new seeds to get forests to grow back faster and denser? Why or why not?**
  > ** Scientists use prescribed burns to eliminate excess debris, but it also burns down living vegetation. Why are prescribed burns different than a real wildfire? Do you think prescribed burns are good for the environment?**
  > ** Which organisms do you think come back first after a fire along with grasses and shrubs?**
  > **What happens to an ecosystem when most of the vegetation burns and there isn't enough time for it to fully grow back before to the next wildfire strikes?**
- **Teacher Edition question wrapper, UNATTACHED** (no `embeddable_ref_id`; ref 26943-Embeddable::EmbeddablePlugin, location=bottom) - not bound to any item on this page; content may be left over from an earlier version (see section 8):
  - Exemplar:
    > If the climate continues to warm, some species of trees will struggle to grow in their usual locations. They will grow slowly, and other species of trees that are better suited to grow in warm conditions will move in and take over. Additionally, if fires are frequent, the ecosystem will not be able to move past the middle stages of succession, meaning some forests will never have the time to grow back fully as they were before fires came in.

#### A5.P7 - More wildfires today, fewer tomorrow? (page id 162918)

Purpose: Post-fire fuel depletion and positive ecological effects; final answer to the guiding question. Page layout `l-6040`.


Section 1 (layout `full-width`, 1 embeddables):

- **Text block** (ref 174449-Embeddable::Xhtml, column primary):
  > Wildfires burn almost everything in their path. People and their communities are not the only ones at risk of wildfire. Entire forests can be wiped out, including all of the trees, grasses, and especially the dead plant litter on the ground. Animal habitats can be destroyed as well, making the impacted area a desolate and uninhabitable wasteland.
  > Life finds a way, though. After a fire, grasses are the first to grow back. Smaller shrubs come back after grasses, and finally tree saplings can begin to grow. Animals slowly return as their food becomes available, and a place that was once desolate becomes a thriving ecosystem again.

Section 2 (layout `40-60`, 9 embeddables):

- **Teacher Edition window shade** (type `theoryAndBackground`, initialOpenState=True, ref 26936-Embeddable::EmbeddablePlugin):
  > The last few years have brought record-breaking fires. Scientists predict that this trend is likely to continue as the world warms. However, predicting exactly how the future of wildfires will affect people and their communities, and change our wild landscape, is much more complicated.
  > In some locations, land managers are using smaller controlled burns to help prevent larger wildfires as they act as a kind of incendiary rake, clearing out grasses, shrubs and other plant matter before they become fuel for bigger more intense fires.
  > **Some scientists are also suggesting that nature might respond in a way that isn’t as obvious. Once wildfires have burnt through forested areas, the cycle of forest succession may not continue. It may be too dry and hot for trees to grow. Smaller fires may burn vegetation before it has the chance to fully mature. If this prediction is correct, wildfires that are followed by drought may change forested landscapes into prairie land, which is an entirely different ecosystem.**
- **Multiple choice** (single-answer; ref 369519-ManagedInteractive, column secondary; inferred Q19) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > Look at the first photo of an area that just experienced a wildfire.
  > In the next year, what is the likelihood of another wildfire in this same area?
    - [ ] High
    - [ ] Medium
    - [CORRECT] Low
  - Teacher Edition question wrapper (ref 26934-Embeddable::EmbeddablePlugin, location=bottom):
    - Correct explanation:
      > Wildfires need fuel to burn and vegetation takes a while to grow back.
- **Open response** (ref 369520-ManagedInteractive, column secondary; inferred Q20) - required=False
  > Explain your answer using the Fire Triangle.
  - Teacher Edition question wrapper (ref 26935-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > The picture shows a barren and burned landscape with no living vegetation. This area could not support another wildfire because there is nothing to burn. Fuel is one side of the fire triangle, so if there is no fuel, there is no fire. It will take more than a few years for trees and plants to fully grow back.
- **Open response** (ref 369521-ManagedInteractive, column secondary; inferred Q21) - required=False
  > Now, look at the bottom photo. This picture shows a forest a few years after a wildfire.
  > What do you think are some positive effects that a wildfire can have on an ecosystem?
  - Teacher Edition question wrapper (ref 26937-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > A wildfire can burn down old and decaying trees, making way for new seedlings and vegetation to grow. The ash that a fire leaves behind is full of nutrients for these new plants to grow, Finally, fires can destroy invasive species that have not evolved to withstand and recover from wildfires, leaving more room for native plants to grow.
- **Image** (ref 369522-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/BurnedGround.jpg
  - caption: Burned ground in California.
  - credit: FEMA
- **Image** (ref 369523-ManagedInteractive, column primary): https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Fire%20Succession.jpg
  - caption: A forest patch on the way to recovery after a forest fire.
  - creditLink: https://www.nature.com/scitable/knowledge/library/the-ecology-of-fire-13259892/
  - creditLinkDisplayText: Phyllis Cooper, US Fish and Wildlife Service

Section 3 (layout `full-width`, 4 embeddables):

- **Open response** (ref 374685-ManagedInteractive, column primary; inferred Q22) - required=(unset)
  > Think about everything you learned in this module.
  > How will wildfire risks and impacts change over the next 100 years?
  - Teacher Edition question wrapper (ref 28739-Embeddable::EmbeddablePlugin, location=bottom):
    - Exemplar:
      > Student responses will vary. Concepts may include:
      > 1) As temperatures rise and drought becomes more severe, many places in the U.S. will see more severe wildfires encroaching on people's homes and workplaces. This is especially concerning in areas where new cities and towns are springing up near the forest's edge.
      > 2) Because of wildfire suppression in the last 100 years, there is more fuel for fires. Because of climate change, even more fuel is being added as trees die from insect damage and disease. Over time, fires will grow larger and larger.
      > 3) Due to the number of large wildfires in the past decade, there may be less vegetation to burn in the future. While there may be smaller shrubs and trees, the larger trees may not have time to grow back before the next fire.
      > 4) If fires continue to rage through the same areas, forest succession will be interrupted and we may see the composition of our forests change. This may change what animals will live there.
- **Text block** (ref 175886-Embeddable::Xhtml, column primary, callout):
  > Congratulations! You have completed the Wildfire Module.
  > Understanding wildfire science is important! We hope this module inspires you to stay curious, ask questions, and use science to better understand the world around you.
- **Teacher Edition window shade** (type `discussionPoints`, initialOpenState=True, ref 26948-Embeddable::EmbeddablePlugin):
  > Now that you are at the end of the module, have the students look across activities, identify patterns, and think about how these patterns can be brought together to create an explanation for the guiding question: **How will wildfire risks and impacts change over the next 100 years?**
  > Now is the time to talk about risks and impacts in the future. Questions that might stimulate class discussion include:
  > * What are some changes we are seeing in the near term (more intense wildfires, more severe hazards) and are they being caused by climate change?
  > * What effect will more weather extremes (higher and lower precipitations, increasing temperatures, etc) have on the risks and impacts of wildfires?
  > * What are the uncertainties involved in making predictions about the severity of future risks and impacts?
  > * What role does mitigation play in the frequency and intensity of future wildfires?

#### A5.P8 - Share your thoughts! (page id 164155)

Purpose: End-of-module Hazbot survey (need for Hazbot when absent; trend in helpfulness; suggestions). Page layout `l-6040`.


Section 1 (layout `full-width`, 3 embeddables):

- **Multiple choice** (single-answer; ref 374263-ManagedInteractive, column primary; inferred Q23) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=likert
  > In the last investigation using the Wildfire Explorer, Hazbot was not available.
  > How much did you need Hazbot's help during this investigation?
    - [ ] Not at all
    - [ ] Somewhat
    - [ ] Very much
    - (no choice is marked correct)
- **Multiple choice** (single-answer; ref 374264-ManagedInteractive, column primary; inferred Q24) - required=(unset), enableCheckAnswer=(unset), customFeedback=(unset), layout=vertical
  > As you moved through the activities in this module, did you find Hazbot more or less helpful?
    - [ ] Hazbot was more helpful in the earlier activities.
    - [ ] Hazbot was equally helpful in all the activities.
    - [ ] Hazbot was more helpful in the later activities.
    - [ ] I did not find Hazbot helpful in any of the activities.
    - (no choice is marked correct)
- **Open response** (ref 374265-ManagedInteractive, column primary; inferred Q25) - required=(unset)
  > Do you have any suggestions for how Hazbot could be improved?

#### A5.P9 - Summary Page (page id 162921) [completion page]

Purpose: Auto-generated completion/summary page. Page layout `l-6040`.

(No sections or embeddables. `is_completion=true`: the runtime generates this page.)

## 3. Recurring item patterns

### 3.1 The argumentation set (claim -> explanation -> certainty rating -> certainty rationale) is absent

Searched for and not found: any item whose prompt asks how certain the student is, any rating scale attached to a content question, any "explain your certainty" prompt. The word "certain"/"uncertain" occurs 16 times in the file and never as a self-rating prompt (it occurs in content about risk, in teacher tips, and in the answer choice "Equally uncertain" on A4.P1). The only scale items are 4 `layout=likert` multiple-choice questions, all on the Hazbot survey pages.

The single use of the term "CER" is in the A2.P3 Teacher Edition `howToUse` window shade: "After the Wildfire Explorer, there are a series of questions in the CER format. These questions are unlocked after the student runs the simulation at least once and clicks Hazbot Analysis at least once." So the authors describe the post-simulation question run as claim-evidence-reasoning, realised with ordinary item types: a snapshot (evidence), a multiple-choice or descriptive item (claim), and an open response (reasoning). Uncertainty is taught as content (A4.P1 and A4.P2: repeated runs differ; risk "is difficult to predict") rather than elicited as a rating of the student's own confidence.

### 3.2 Patterns that do repeat, with counts

| Pattern | Count | Where |
|---|---|---|
| **Investigation block**: context text -> boxed callout headed "Instructions" titled "<Topic> Investigation" -> (cartoon "Hints" image) -> gated simulation -> (snapshot image question) -> claim item -> explanation item | 11 simulation pages. Instructions callout on all 11. "Hints" cartoon image on 8 (absent on A4.P1, A4.P6, A5.P5). Snapshot question on 9 pages (10 snapshot items; A4.P1 has 2, the other 8 pages have 1 each; none on A4.P4 and A5.P5). | A2.P3, A2.P4, A2.P5, A3.P2, A3.P3, A3.P4, A3.P5, A4.P1, A4.P4, A4.P6, A5.P5 |
| **Claim -> explain pair**: a multiple-choice item immediately followed by an open response | 33 adjacent MC -> OR pairs in total. 4 are Hazbot-survey pairs. Of the remaining 29, 20 are true claim-then-justify pairs by my reading (the open response asks the student to explain, justify or account for the choice just made); the other 9 are adjacent but ask a different question. | True pairs: A1.P5, A1.P6 (at-risk groups), A2.P3, A3.P2 (fastest vegetation), A3.P3, A3.P4 (pre-sim), A3.P5, A3.P6, A3.P7, A4.P1, A4.P2 (two), A4.P4 (two), A5.P1 (two), A5.P3, A5.P5, A5.P7. Borderline, counted as true: A2.P5 (claim "uphill faster" -> "which of the 3 elements of the fire triangle does topography change?"). |
| **Snapshot as evidence**: image question with `backgroundSource=snapshot` linked to the page's simulation (`snapshotTarget`) | 10 items on 9 pages | A2.P3, A2.P4, A2.P5, A3.P2, A3.P3, A3.P4, A3.P5, A4.P1 (two), A4.P6. Only A3.P5 asks the student to annotate ("Circle the places in the model that have trees that survived the wildfire."). None has an authored `answerPrompt`, hint or prediction feedback. |
| **Fire Triangle mapping** ("which side of the Fire Triangle does X change?") | 7 items (3 multiple choice, 4 open response) | MC: A2.P4 (wind -> oxygen), A3.P2 (vegetation -> fuel), A3.P3 (suppression -> fuel). OR: A2.P5 (topography; teacher tip says heat), A3.P1 (hint in prompt), A4.P5 (defensible zone), A5.P7 (no fuel after a burn). Introduced on A2.P2; a teacher tip there states "The Fire Triangle is used as the framework throughout the module." |
| **Control-of-variables reflection** (open response asking why other conditions were held the same) | 2 items | A3.P2 ("To compare the wildfire spread with different vegetation types, you needed to keep drought and terrain the same in each zone. Why is that important? Explain."), A3.P5 ("...it is important to set the drought and terrain in each zone the same. Explain why this is important.") |
| **Data-representation reading** (graph or map -> claim about a trend or relationship -> explanation) | 5 pages | A1.P5 (acres-burned graph), A3.P1 (two trend graphs), A5.P1 (two maps), A5.P2 (projection map), A5.P3 (risk map and temperature graph) |
| **Media observation** (video followed by questions about it) | 6 videos | A1.P2, A1.P7, A2.P2, A2.P6, A2.P7, A5.P4 |
| **Paper scenario / case analysis** without the simulation | 2 cases on 1 page | A4.P2 (lightning-strike case; wind-shift case) |
| **Pre-filled answer template** (`defaultAnswer`) | 3 open responses | A1.P7 (`1. 2. 3.`), A3.P4 (`1. Terrain: 2. Type of vegetation: 3. Drought level: 4. Wind speed:`), A4.P3 (`1. 2. 3.`) |
| **Hints** | 2 items use the `hint` field; 4 prompts contain an inline "Hint:" | `hint` field: A1.P5 open response, A4.P5 open response. Inline: A2.P3 ("Consider how much moisture is in the plants."), A3.P1 (Fire Triangle), A3.P2 snapshot (graph slope), A4.P4 ("Think about fighting fires in the real world."). The instructions callout on A4.P1 also contains "*Hint: In this investigation, you will run the model several times without changing the setup!" |
| **Hazbot survey page** ("Share your thoughts!") | 4 pages: 5 multiple choice (4 likert) and 7 open responses | A2.P8, A3.P8, A4.P7, A5.P8. A2.P8/A3.P8/A4.P7 are identical in wording. |
| **Demographic survey** | 1 page, 6 multiple choice | A1.P1 |
| **Completion page** | 5 | last page of each activity |

### 3.3 Multiple-choice keying and feedback (67 items)

- 48 of 67 have at least one choice marked correct. The 19 without a key are: 6 demographic items (A1.P1), 5 Hazbot survey items, and 8 content items that report the student's own run or opinion (A3.P5 surviving-trees item; A4.P4 helitack and fireline sentence completions; A4.P6 "Which town did you try to protect?" and "were you able to protect the town?"; A5.P5 towns burned and "which statement best matches your investigation?"; A5.P6 forest regrowth Yes/No).
- 6 select-many items mark every choice correct (A1.P6 hazards, A2.P2 "true about when a fire starts", A2.P6 heat near vegetation, A4.P3 impacts, A4.P5 other containment, A5.P4 uses of models).
- `enableCheckAnswer` is true on 15 items (A1: 2, A2: 5, A3: 6, A4: 1, A5: 1) and false or unset on 52.
- Author-written per-choice feedback text exists on 18 items (A1: 2, A2: 6, A3: 9, A4: 0, A5: 1). On 9 of those all three of `enableCheckAnswer=true`, `customFeedback=true` and feedback text are present (A1.P3, A2.P2 second item, A2.P4 fire front, A2.P4 Fire Triangle, A3.P1 acres item, A3.P2 Fire Triangle, A3.P3 two pre-sim items, A5.P4). On the other 9 the feedback text is authored but `enableCheckAnswer` is false (7 items) or `customFeedback` is false (A3.P1 third item, A3.P4 pre-sim item), so it is probably not shown.
- The feedback texts are of three kinds: (a) verdict plus reason ("Correct! Strong winds blow a large amount of oxygen onto the fire."); (b) a pointer back to the representation ("Look at the dotted line on the graph, that is the trend line. Is it going up or down?"); (c) an instruction to re-run the simulation with a specific manipulation ("Run the model again with a spark in each zone. Notice how quickly the fire spreads in the drier area compared to the one with more moisture."; "Reset the model and increase the wind speed. Then watch how the fire spreads."; "Try running the model again with different windspeeds. Watch the red fire front. Do higher or lower wind speeds produce a larger fire front?"). Kind (c) appears only on A2.P3, A2.P4 and A3.P5.

### 3.4 Open-response prompt stems (59 items; 52 excluding the Hazbot survey)

Recurring verbs, from the verbatim prompts in section 2: "Explain ..." / "Explain your answer ..." (the most common stem), "Describe ...", "Why do you think ...", "List ...", "Use evidence from your snapshot" / "Use evidence from the model, your snapshot, and the photos above" / "Using your snapshot, explain ...", and "Use the Fire Triangle in your answer" / "Explain your answer using the Fire Triangle". Evidence is requested by name (snapshot, graph, map, photos) in the prompt itself rather than through a separate evidence item.

### 3.5 Teacher Edition layer (209 plugin embeddables)

- 31 window shades by type: `discussionPoints` 11, `theoryAndBackground` 7, `framing` 5, `teacherTip` 5, `diggingDeeper` 2, `howToUse` 1. All but one have `initialOpenState=true`.
- 131 attached question wrappers carry: `exemplar` on 59, `correctExplanation` on 54, `teacherTip` on 49, `distractorsExplanation` on 1 (A2.P2), `teacherTipImageOverlay` on 1 (A3.P2 snapshot). Exemplars for snapshot questions are image URLs (`snapshot-23.png`, `TED-WindExample.png`, `TED-SlopeExample.png`, `snapshot-33.png`, `snapshot-34.png`, `WFA3P5Q21SnapshotExemplar.png`, `Act41Snap-3.png`, `Act41Snap-1.png`, `WFA4P7Q29ExemplarSnapshot.png`).
- 47 unattached wrappers (section 8).
- The Teacher Edition is the only place where the module states a target answer for open responses. It is teacher-facing; nothing in the export delivers exemplar text to students.


## 4. The 11 simulation pages in detail

Common to all 11 (from the export):

- The simulation embed precedes the questions and has `question_gating=disable_following_on_page`. Until the gate opens, the page shows the locked text "Run the model and click Hazbot Analysis before you answer the questions!"; after, "The questions are unlocked!". The Teacher Edition (A2.P3) states the condition as: the student "must run the simulation at least once and click the "Hazbot Analysis" button", after which "Hazbot will review the student's model setup and guide students if needed" and "the questions below will be unlocked and stay open. Students can then decide whether to continue investigating with the model or move on to answer the questions."
- Items placed above the simulation on the same page are not gated. This matters on A3.P3 (2 multiple choice), A3.P4 (1 multiple choice, 1 open response) and A3.P5 (1 open response), which have pre-simulation questions.
- Every snapshot question is linked to the simulation on its own page with the label `snapshotTarget`. No snapshot question has a text-answer prompt; the written use of the snapshot happens in the next item(s).
- Most instruction callouts end by licensing repetition ("You can change the setup and run the model as many times as you like." on A2.P3 and A2.P4; "You can restart and run the model as many times as you like." on A4.P6; "Run the model several times" on A4.P4).

In each entry below: **Told** = the student-facing instructions (verbatim where quoted); **Evidence** = what the student is expected to produce; **Consumed by** = the items that use it, in page order; **Teacher Edition target** = the authors' stated expected result.

### 4.1 A2.P3 "Not all wildfires behave the same way" - Drought Investigation (page 162892; `preset=plainsTwoZone`; `hazbotRules=23`)

- **Told.** Two photos (dry hills, green hills) are shown first. "Drought Investigation. First, look at the photos above. Photo 1 shows mostly hills with dry vegetation. Photo 2 shows mostly hills with green vegetation. 1. Click Setup. 2. Click on Zone 1. Adjust the terrain type, vegetation type, and drought index to match Photo 1. 3. Click on Zone 2. Adjust the terrain type, vegetation type, and drought index to match Photo 2. 4. Click Next, then OK! 5. Place one Spark in each zone. 6. Start the model. Watch the fire spread! You can change the setup and run the model as many times as you like." A cartoon image headed "Hints" is captioned "Wildfire Explorer allows you to set up different environmental conditions in each zone so that you can compare wildfire spread!"
- **Evidence.** One two-zone run in which the zones differ in drought level, and one snapshot: "After the fires are done spreading in both zones, take a snapshot."
- **Consumed by.** (1) Open response: "Describe what differences you noticed about how the wildfire spread in the two zones? Use evidence from your snapshot." (2) Multiple choice: "In which zone did the wildfire spread faster?" (key: "Zone with drought"). (3) Open response: "Explain how the drought level may have affected the wildfire spread. Hint: Consider how much moisture is in the plants."
- **Teacher Edition target.** "More acres were burned in the zone with drought." Mechanism: dry plants ignite more easily because less energy goes into evaporating water. An unattached tip adds: "Students should keep other variables constant in the experiment." The instructions achieve this implicitly: both photos show hills with the same kind of vegetation, so matching both zones to the photos leaves drought as the only difference.

### 4.2 A2.P4 "Red Flag Warning" - Wind Investigation (page 162893; `preset=plainsTwoZone`; `hazbotRules=24`)

- **Told.** "Wind Investigation. Click Setup. Leave the zones as they are and click Next. Use the slider to change the wind speed. Rotate the arrow in the compass to set the wind direction. Click on the spark in the bottom menu bar and place sparks in the map. Click the play button. Watch the fire spread! You can change the setup and run the model as many times as you like." Below the simulation a callout introduces the Graph tab ("It shows you the number of acres burned in each zone.") and supplies a reference image of a 0 mph run with its graph. The snapshot item then directs a specific run: "Go back to the model and set the wind speed to 20 mph and place a spark in the same area as the snapshot to the left. Then, run the model. Open the Graph while the fire is burning to watch its progress. Take a snapshot after the wildfire has stopped burning."
- **Evidence.** One snapshot of a 20 mph run with the spark placed where the reference image has it, to be compared against the supplied 0 mph image; additional runs at other wind speeds (the fire-front item offers 0, 10, 20 and 30 mph) and with different wind directions are needed to answer the remaining items but are not captured.
- **Consumed by.** (1) Multiple choice: "Compare the number of acres burning in the 0 mph snapshot with your 20 mph snapshot. Which wind speed burned more acres of land?" (key: 20 mph). (2) Multiple choice: "How does wind direction affect where the wildfire spreads?" (keyed choice: "Wildfires spread more in the direction the wind is blowing FROM." - see section 8). (3) Multiple choice with check-answer and re-run feedback: "When a wildfire is spreading, the model shows a black burned area with a red fire front. Which wind speed has the largest fire front?" (key: 30 mph). (4) Multiple choice: "Which side of the Fire Triangle does higher wind speed increase?" (key: oxygen).
- **Teacher Edition target.** "The higher the windspeed, the larger the fire front."; "Fire primarily burns in the direction that the wind is blowing."; wind is global ("the wind speed and direction apply to all the zones in the model"). An unattached tip names the evidence sources to push students toward: "Use the graph, observations of the fire front (the red area), and the time counter in the upper left as evidence from the model."
- This page has no open response. It is the only simulation page where the comparison condition is supplied to the student as a finished image.

### 4.3 A2.P5 "The lay of the land" - Mountain Investigation (page 162894; `preset=mountainTwoZoneFixedTerrain`; `hazbotRules=25`)

- **Told.** "Below, both zones are set to mountain terrain." "Mountain Investigation. In Zone 1, place a spark at the bottom of a mountain. In Zone 2, place a spark at the top of a mountain. Start the model and observe the wildfire spread." The hint image is captioned "Click on the landscape to zoom in, rotate, or tilt it to see the elevation in the mountains."
- **Evidence.** One run with two sparks at contrasting elevations, and a snapshot that includes the graph: "After the fire stops, open the Graph. Click the "Show All Data" button. Take a snapshot of the model with the graph open."
- **Consumed by.** (1) Multiple choice: "As you watched the simulation, how do wildfires spread?" (key: "Wildfires spread faster going uphill."). (2) Open response: "Based on your observations, which of the 3 elements of the fire triangle does topography change?"
- **Teacher Edition target.** Heat: "Wildfire spreads more rapidly uphill because heat from the fire rises and preheats and dries the vegetation uphill." Setup guidance: "the vegetation has been set to shrubs in all zones" so the comparison is fair; "If students increase the wind in this task, it may be more difficult to see the uphill spread phenomenon ... Ask them to slow the wind down and make sure they are placing one spark at a mountain peak and the other at the base of a mountain." The mechanism is then taught explicitly on the next page (A2.P6 matchstick video).

### 4.4 A3.P2 "Natural Vegetation" - Vegetation Investigation (page 162899; `preset=threeGreenZonePlains`; `hazbotRules=32`)

- **Told.** "Vegetation Investigation. In this version of the model, there are 3 zones. Leaving all other conditions the same, set each zone to a different vegetation type: Grass, Forest or Shrub. Click Next. Leave the wind speed at 0 mph and click OK! Add one Spark to each zone and Start the model!"
- **Evidence.** One three-zone run with vegetation as the only difference and no wind, and a snapshot with the graph: "After you run the model, open the graph to compare the acres burned in each zone. Hint: Scroll back in the graph and look at the slope of the line for each zone. A steep slope indicates that the fire is spreading faster. Then, take a snapshot!"
- **Consumed by.** (1) Multiple choice: "Based on your experience with Wildfire Explorer, which vegetation had the fastest wildfire spread?" (key: Grass). (2) Open response: "Why do you think the vegetation you chose in the previous question burned the fastest?" (3) Multiple choice: "What side of the Fire Triangle represents vegetation?" (key: fuel). (4) Open response: "To compare the wildfire spread with different vegetation types, you needed to keep drought and terrain the same in each zone. Why is that important? Explain."
- **Teacher Edition target.** "The grass burns the fastest. However, students may also notice that the shrubs burn for a longer time than the grass." Control of variables: "Drought and terrain are kept the same so that vegetation is the only factor that differs between the zones." The sim tip: "Students must change the vegetation type in each zone before running the model."

### 4.5 A3.P3 "Back to Suppression" - Fire Suppression Investigation (page 162900; `preset=mountainTwoZone`; `hazbotRules=33`)

- **Told.** Two un-gated multiple-choice items about a pair of forest photos come first. Then: "Fire Supression Investigation. 1. Set up one zone to Forest with Suppression and the other zone to regular Forest. 2. Add a Spark to each zone. 3. Start the model and open the Graph. Watch the fire spread in both zones."
- **Evidence.** One two-zone run (Forest vs Forest with Suppression) and a snapshot that includes the graph: "After you run the model, take a snapshot. Make sure the snapshot includes the graph."
- **Consumed by.** (1) Multiple choice: "Based on the graph in your snapshot, in which type of forest did the wildfire burn a larger area?" (key: Forest with Suppression). (2) Open response: "Use evidence from the model, your snapshot, and the photos above. Explain how fire suppression affects wildfire spread." (3) Multiple choice: "Think about the impact of wildfire suppression over many years. Which side of the fire triangle does fire suppression increase?" (key: fuel).
- **Teacher Edition target.** "The simulation shows that the fire spreads farther in the forest with suppression than in the forest without suppression. This is because more dead plants and debris build up on the ground." This is the first prompt that asks the student to coordinate three evidence sources (model, snapshot, photographs).

### 4.6 A3.P4 "Fire Intensity" - Fire Intensity Investigation (page 162901; `preset=shrubThreeZone`; `showBurnIndex=true`; `hazbotRules=34`)

- **Told.** A select-many item and its explanation about a fuels table come first (un-gated). Then: "The Wildfire Explorer shows fire intensity with color. The brighter the red color, the more intense the fire." "Fire Intesity Investigation. 1. Run the model using various settings to experiment with Fire Intensity. 2. Pause the model and Zoom into the landscape to see the different fire intensity. 3. After conducting several different experiments, answer the questions below!"
- **Evidence.** Several self-designed runs toward a goal, and one snapshot of the best result: "Try to create the highest intensity fire that you can! Pause the model when you see a red (intense) fire front and take a snapshot."
- **Consumed by.** (1) Open response with a pre-filled template: "Based on your snapshot, describe one of the zones that produced a high intensity fire." (template: "1. Terrain: 2. Type of vegetation: 3. Drought level: 4. Wind speed:"). (2) Open response: "Using your snapshot, explain why the model setup you chose produced a high intensity fire."
- **Teacher Edition target.** "There are multiple ways to produce a high intensity fire, which is one of the learning goals of this investigation. A combination of factors (dry vegetation, high winds) will produce the most intense fires." "Students will have to run multiple experiments and adjust the vegetation type to conduct this investigation." An unattached wrapper adds: "Even in a drought with a high wind, grass will not produce a high intensity fire."
- This is the first open-ended (goal-seeking rather than prescribed-comparison) investigation, and the only one with no multiple-choice item after the simulation.

### 4.7 A3.P5 "Standing through fire" - Tree Survival Investigation (page 162902; `preset=mountainTwoZone`; `showBurnIndex=true`; `hazbotRules=35`)

- **Told.** An un-gated prediction-style open response about a low-intensity fire photo comes first. Then: "Tree Survival Investigation. 1. Set one zone to Forest with Suppression. Set the other zone to Forest. 2. Place a Spark in each zone and Start the model. 3. Zoom in and examine the burned areas closely. Then, answer the questions below."
- **Evidence.** One two-zone run and an annotated snapshot: "Run the model and take a snapshot. Circle the places in the model that have trees that survived the wildfire."
- **Consumed by.** (1) Multiple choice: "Look at your snapshot. Which forest type has more areas where trees survived the fire?" (no choice is keyed correct; the feedback on "Forest" reads "Correct! Small pockets of vegetation survives in lower intensity fires."). (2) Open response: "Explain why the type of forest your chose had more areas with surviving trees." (3) Open response: "To best compare the impact of the wildfire on forests with and without wildfire suppression, it is important to set the drought and terrain in each zone the same. Explain why this is important."
- **Teacher Edition target.** "Students should see small unburnt islands in the regular forest." Explanation: more fuel means a hotter fire that burns whole trees; less fuel means some trees survive. Tip: "If they are having trouble getting fire to spread in the zone with forest, tell them to increase the drought level and set a high wind speed."
- The instructions do not tell the student to hold drought and terrain equal; the requirement appears only afterwards, inside the third question. A student who varied them is asked to justify a control they may not have applied.

### 4.8 A4.P1 "Estimating risk" - Risk Investigation (page 162907; `preset=defaultTwoZoneFixedTerrain`; `windSpeed=2`; `windDirection=270.5`; preset `sparks`; `hazbotRules=41`)

- **Told.** "Risk Investigation. In this investigation, you will NOT change the model setup*. 1. Observe the starting conditions of the model. All towns are located along the hills—one in Zone 1 and two in Zone 2. The wind is blowing from west to east. The fire starts where the spark is located. Each of the three towns is a similar distance away from the spark. 2. Run the model and watch the fire spread. 3. You will take a snapshot after the model runs the first time. *Hint: In this investigation, you will run the model several times without changing the setup!" There is no hint image.
- **Evidence.** Three repeated runs of an identical setup and two snapshots: "Take a snapshot after the fire is done burning. Make sure you didn't change the model setup!" then "Restart the model without changing the setup. Take a snapshot after the fire is done burning." The third run is requested inside the next prompt ("Restart the model one more time!") and is not captured.
- **Consumed by.** (1) Multiple choice: "Restart the model one more time! Did the simulation give the same results all three times?" (key: No). (2) Multiple choice: "Based on your data, which town is at the highest risk to burn in this fire?" (key: Sunrise). (3) Multiple choice: "Based on your data, which town is the hardest to predict the wildfire risk for?" (key: Rolling Rock). (4) Open response: "Explain why the risk to the town you chose in the previous question is difficult to predict."
- **Teacher Edition target.** "The model has variation and will result in a different burn pattern each time." "Hillsboro and Sunrise had the same results almost every time, but Rolling Rock didn't." "When simulation results are consistent across runs, we can have greater confidence in the outcome."
- The scientific practice changes here: from manipulating one variable to replicating an unchanged condition and reasoning from the spread of outcomes. Changing the setup is the error on this page, the opposite of the previous seven pages.

### 4.9 A4.P4 "Fighting fires" - Fire Containment Investigation (page 162910; `preset=townsThreeZone`; `windSpeed=4`; `windDirection=100`; preset `sparks`; helitack and fireline not disabled; `hazbotRules=44`)

- **Told.** "In the Wildfire Explorer below, you will use helitacks and firelines to try to stop, slow, or redirect the fire. Run the model several times, trying out the different fire containment features. Fire Containment Investigation. 1. Don't change the model setup. 2. When you start the model, the [icon] Fireline and [icon] Helitack and tools will become clickable. 3. When you click on the Fireline, the model will pause, giving you time to draw it. Then, click Start to continue running the model. 4. Click on the Helitack and then click the model to drop water."
- **Evidence.** No snapshot. Observations from several runs using each tool, at different times after ignition.
- **Consumed by.** (1) Multiple choice, no key: "Complete this sentence to describe what happened in your model run: Using a helitack _____ the spread of the wildfire." (stopped / slowed / had no impact on). (2) Open response: "Why do you think helitacks had that effect on the wildfire?" (3) Multiple choice, no key: "Placing a fireline _________ stopped the wildfire from moving in that direction." (always / sometimes / never). (4) Open response: "Describe what happened when a wildfire reached the fireline." (5) Multiple choice: "Rerun the model a few more times. When are helitacks and firelines most effective?" (key: "When the fire has just started"). (6) Open response: "When you use the model, you may have noticed that you cannot draw multiple firelines or drop water with a helitack all at once. Why do you think the model was designed with this limitation? Hint: Think about fighting fires in the real world."
- **Teacher Edition target.** "Student answers will depend on how and where they placed the helitack." Graph reading: "Mitigation interventions will be shown on the graph by vertical dotted lines at the time they were implemented. ... An effective mitigation technique should slow the spread, which means it should result in a decrease in slope on the graph." "Firelines and helitacks work best when they are applied quickly." Item (6) is a question about the model as a model (its design limits mirror real constraints).

### 4.10 A4.P6 "The Concord Wildfire" - Concord Wildfire Investigation (page 162912; `preset=dryTownsThreeZone`; `windSpeed=6`; `windDirection=265`; preset `sparks`; `hazbotRules=46`)

- **Told.** "In the Wildfire Explorer below, the Concord Wildfire has just started at the spark location on the map and wind is blowing to the east." "Concord Wildfire Investigation. 1. Run the model to see which towns the wildfire will reach. 2. Run the model again using firelines and helitacks, to find the best way to protect one of the towns. You can restart and run the model as many times as you like." There is no hint image.
- **Evidence.** A baseline run without intervention, then repeated intervention runs for one chosen town, and one snapshot chosen by the student to support a claim: "Take a snapshot to support your answer in the previous question. The graph in your snapshot will show when firelines and helitacks were used."
- **Consumed by.** (1) Select-many: "When you run the model WITHOUT firelines or helitacks, which town(s) does the model show are at risk of burning in the wildfire? Select all that apply." (key: Hillsboro and Meadowland). (2) Multiple choice, no key: "Which town did you try to protect?" (3) Multiple choice, no key: "When you ran the model WITH the helitacks and/or firelines to try to protect the town you chose, were you able to protect the town?" (4) The snapshot. (5) Open response: "If you successfully protected the town, explain how you did it. If you did not protect the town, explain why your method did not work."
- **Teacher Edition target.** Either outcome is acceptable if explained: "This model is not completely deterministic ... the fire may or may not "jump" a fire line." "The challenge on this page is intended to pull together all that students have been learning in one place!"
- This is the only page where the snapshot comes after the claim and is explicitly framed as support for it.

### 4.11 A5.P5 "Future wildfire risk" - Future Investigation (page 162917; `preset=fiveTownsThreeZone`; `severeDroughtAvailable`; `windSpeed=2`; `windDirection=165`; `showBurnIndex=true`; `hazbotRules=54`)

- **Told.** "Future Investigation. Set all the zones to the new drought setting: Severe Drought. Place one spark anywhere you want. Run the model once without firelines and helitacks and observe the towns that are impacted by the fire. Run the model again using firelines and helitacks to try to save the towns. Note: There is no Hazbot Analysis in this Investigation." There is no hint image.
- **Evidence.** No snapshot. Two runs (baseline, then with containment tools) from a spark location of the student's own choosing.
- **Consumed by.** (1) Select-many, no key: "In your first model run, without trying to contain the fire, which towns were burned in the wildfire?" (Skyview, Happy Valley, Rolling Rock, Evensville, River Run). (2) Multiple choice, no key: "When you used firelines and helitacks to stop the fire from spreading under the severe drought, which statement best matches your investigation?" (3) Open response: "If you saved any towns, how did you do it?" (4) Open response: "Explain why wildfire containment is challenging when the region has a severe drought."
- **Teacher Edition target.** "Under certain conditions, such as severe drought and high winds, fire lines and helitacks will not work to contain the fire. It is important for students to understand how much more difficult it will be to contain wildfires in the future if global temperatures continue to rise." The fourth item is deliberately a generalisation: "While the previous question focused on the specifics of the students' simulation runs, this question focuses on the general process of attempting to contain a fire when there is a severe drought."
- Configuration conflict: the embed still carries the gate and the locked text that tells the student to click Hazbot Analysis, and the URL still carries `hazbotRules=54`, while the instructions say Hazbot Analysis is absent (sections 6 and 8).

### 4.12 Evidence produced versus evidence consumed, at a glance

| Page | Independent variable(s) the student controls | Runs expected | Snapshots | Graph used | Post-sim items (MC / OR) | Tools introduced |
|---|---|---|---|---|---|---|
| A2.P3 | drought per zone (terrain and vegetation matched) | 1 two-zone comparison | 1 | no | 1 / 2 | Setup, zones, spark |
| A2.P4 | wind speed, wind direction (global) | 1 prescribed (20 mph) plus exploratory | 1, compared with a supplied 0 mph image | yes, introduced | 4 / 0 | Graph tab, wind controls |
| A2.P5 | spark location (bottom vs top) | 1 | 1 with graph, "Show All Data" | yes | 1 / 1 | zoom/rotate/tilt |
| A3.P2 | vegetation in 3 zones | 1 three-zone comparison | 1 with graph | yes, slope reading | 2 / 2 | third zone |
| A3.P3 | Forest vs Forest with Suppression | 1 | 1 with graph | yes | 2 / 1 | new vegetation type |
| A3.P4 | anything (goal: maximum intensity) | several | 1 of the best run | no | 0 / 2 | burn index colour, pause, zoom |
| A3.P5 | Forest vs Forest with Suppression | 1 | 1, annotated (circles) | no | 1 / 2 | drawing on snapshot |
| A4.P1 | none (setup fixed) | 3 identical | 2 | no | 3 / 1 | towns |
| A4.P4 | timing and placement of helitack and fireline (setup fixed) | several | 0 | not asked of the student (teacher tip only) | 3 / 3 | helitack, fireline |
| A4.P6 | intervention strategy for one town | baseline plus several | 1, as support for a claim | yes, shows intervention times | 3 / 1 | none new |
| A5.P5 | spark location, intervention strategy (all zones Severe Drought) | 2 | 0 | no | 2 / 2 | severe drought |


## 5. Explicit learning goals, standards, driving question, glossary, external references

### 5.1 Driving (guiding) question

Stated identically in the sequence description, on A1.P2, on A5.P1, as the final open-response prompt on A5.P7, and in three Teacher Edition window shades (A1.P2, A1.P7, A5.P7; A5.P1 calls it the "framing question"):

> How will wildfire risks and impacts change over the next 100 years?

Activity-level sub-questions posed to students in page text: "Are these large fires the new normal? Will we continue to see wildfires like this over the next few decades?" (A1.P5); "Some areas get evacuation warnings, while others do not. Why?" (A2.P4); "Were wildfires always this bad? Are wildfires getting worse? If yes, what is causing wildfires to become worse?" (A3.P1). Four page titles are themselves questions (A1.P5, A1.P6, A1.P7, A5.P7).

### 5.2 Learning goals

The export has no structured learning-objective field and no student-facing objectives list. Goals are stated in prose, in the student-facing activity descriptions (section 1) and in Teacher Edition `framing` window shades. The teacher-facing statements, verbatim:

- Module (A1.P2): "It is the goal of this module to help students build an understanding of the factors that influence the rate of spread and intensity of wildfires--factors that are amplified as a result of changing climate. In addition, we will provide students with the opportunity to consider the factors that transform a natural phenomenon into a natural hazard. Students will explore the risks, hazards, and impacts of wildfires on people and their communities. Finally, they will consider the long-term effects of fire suppression and the environmental impacts of wildfires to important ecosystems." and "This module engages students in the use of evidence gathered from exploration with the Wildfire Explorer".
- Activity 1 (A1.P5): "The goal of this first activity is to have students investigate the phenomena of wildfires in the western part of the United States. Students explore real-world data on the frequency of wildfires and the acres burned to come up with their own ideas about both the trends in the data and what might be causing the fluctuations." Also (A1.P2): "we do not expect students to know all the answers at this early stage. The questions in this activity elicit a base understanding". And (A1.P3): "It is okay if students' explanations are incomplete or incorrect. The goal is to set the foundation upon which students can build their ideas."
- Activity 2 (A2.P1): "The goal of this activity is to have students investigate the role that different factors play in wildfire spread. ... Students will use the model to set up different "controlled" experiments. Students place sparks under different conditions and begin to develop ideas about how each variable changes the outcome of the fire. ... Students will be able to relate each variable in the model to the Fire Triangle. Once students explore each variable, they will be asked to apply their understanding to a real-world case study: the Camp Fire in California."
- Activity 3 (A3.P1): "The goal of this activity is to explore why wildfires are getting larger, specifically how the amount and type of vegetation affects the spread of a wildfire. ... students are asked to reason about multiple variables affecting the spread and intensity of wildfires. In addition, they are asked to consider the human role and how short-term actions (fire suppression) connect to the impact that wildfires can have on people and their communities."
- Activity 4 (A4.P1): "The goal of this activity is to explore the hazards and risks caused by wildfires. ... students will use the Wildfire Explorer to consider what factors make wildfires more or less of a risk to people in different communities. They will also explore how people can mitigate the risks of wildfires both during an active wildfire event as well as when planning for the future." With four framing claims: wildfires become natural hazards when they reach people; they cause damages and losses; "Assessing risk involves uncertainty"; "Human actions can increase or decrease short-term and long-term wildfire risks."
- Activity 5 (A5.P1): "Students will use the Wildfire Explorer to model wildfire spread during extreme droughts and explore the future of wildfire risks and impacts. ... As students reason through the future of wildfires, encourage them to include uncertainty when making predictions, which is a core practice used when predicting near-term and long-term outcomes."
- The only place the phrase "learning goals" occurs (A3.P4 exemplar): "There are multiple ways to produce a high intensity fire, which is one of the learning goals of this investigation."
- Stated pedagogical stance for teacher talk (A3.P2 `discussionPoints`): use Talk Moves ("Can you say more?", "What do you mean when you say ___?", "Who agrees/disagrees with what s/he said?", "Does anyone have another idea?") and "It is important to keep in mind that this is not a time to evaluate answers or direct responses." Also (A3.P3): "Be sure to emphasize supporting claims with evidence and that no claim is wrong."

Causal relationships the module expects students to establish with the simulation, as summarised by the authors in an unattached A2.P4 teacher tip: "A higher drought level causes fire to spread faster. Dryer fuels more readily catch on fire and burn faster than fuels with higher moisture. Higher wind speeds cause fire to spread faster. The wind pushes the fire forward and can spread embers and spark ahead of the fire. The fire spreads fastest in the direction of the wind."

### 5.3 Standards (NGSS)

The only standards reference is one sentence in the A1.P2 Teacher Edition `framing` window shade: "The module is aligned with NGSS (see the Wildfire Module with Hazbot Standards Alignment [https://docs.google.com/document/d/1yr-8kmdw25MoXboSiT2XlMR2dZKGxfFq78u4psOa-Gc/edit?usp=sharing])." No performance expectation codes, disciplinary core ideas, practices or crosscutting concepts are named anywhere in the export. The alignment itself is in the linked Google Doc, which was not fetched.

### 5.4 Glossary

There is no glossary object, glossary plugin or vocabulary list in the export (the string "glossary" does not occur). Terms are defined inline. The de facto vocabulary, with the defining sentence and its location:

| Term | Defining text (verbatim) | Where |
|---|---|---|
| tree ring | "A ring inside a tree trunk, called a tree ring, records one year of growth each year." | A1.P3 |
| fire suppression | "Putting out wildfires as quickly as possible is called Fire Suppression." / "fire suppression, which is putting out all wildfires as quickly as possible" | A1.P4 / A3.P3 |
| fire season | "the time of the year when most wildfires occur" | A2.P1 |
| Fire Triangle | "the three components that a fire needs to burn: heat, fuel, and oxygen" (activity description); image caption "The Fire Triangle, showing the three components needed for fire." | A2 description, A2.P2 |
| drought | "A drought is a long period of unusually dry weather caused by warm temperatures, a lack of rain, or both." | A2.P3 |
| fire front | "the model shows a black burned area with a red fire front" | A2.P4 |
| Forest with Suppression | "To represent a forest that has experience years of fire suppression, the Wildfire Explorer now has a new type of vegetation: Forest with Suppression." | A3.P3 |
| fire intensity | "Fire intensity measures the amount of heat a wildfire creates as it burns." | A3.P4 |
| prescribed (controlled) burn | "Prescribed burns are small fires that are set on purpose in specific areas, in a controlled and safe way, to remove dead vegetation." | A3.P7 |
| hazard (student text) | "Wildfires become hazards for people when they spread into places where they live because they can cause injuries, loss of life, and damage to homes and property." | A4.P1 |
| risk (student text) | "Risk describes how likely it is that these harmful impacts will happen." | A4.P1 |
| wildfire smoke | "Wildfire smoke is a mixture of gases and fine particles from burning materials." | A4.P3 |
| contained | "A fire is 100% contained if it cannot spread further to a new area." | A4.P4 |
| helitack | "Helicopters or airplanes that fly above fires and drop water to reduce the flames." | A4.P4 |
| fireline | "Strips of land that have firefighters clear of vegetation in order to stop fire spread." | A4.P4 |
| defensible zone | "a "defensible zone", an area with sparse trees and vegetation" | A4.P5 |
| forest succession | "The process of plants and trees growing back after a wildfire is called forest succession." | A5.P6 |
| hazard / impact / risk (teacher text) | "A hazard is anything that has the potential to harm people or the environment." "An impact is an outcome of a hazard." "Risk is the likelihood of a hazard to cause a specific impact." | A1.P7 Teacher Edition |
| wildland fire vs wildfire (teacher text) | "A wildland fire is a natural phenomenon." "A wildfire becomes a natural hazard when it occurs near people ..." | A1.P6 Teacher Edition |
| heat / fuel / oxygen (teacher text) | "Heat is responsible for the initial ignition of fire and is also needed to maintain the fire. ..." "Fuel is any kind of material that is combustible ..." "Oxygen is required for fires to burn. ... Wind replenishes oxygen." | A2.P2 Teacher Edition |

### 5.5 External documents the Teacher Edition points to (not fetched)

| Document | URL | Referenced on |
|---|---|---|
| "Wildfire Module with Hazbot Standards Alignment" | `https://docs.google.com/document/d/1yr-8kmdw25MoXboSiT2XlMR2dZKGxfFq78u4psOa-Gc/edit?usp=sharing` | A1.P2 |
| "Quick Guide to the Wildfire Module with Hazbot" / "Quick Start Guide" | `https://docs.google.com/document/d/1jg-adtjRhgZvJjuh-OhaWDhN1SyhyPgp97q_jDTL5GM/edit?usp=sharing` | A1.P2, A2.P3 |
| Class Dashboard "dashboard instructions" | `https://docs.google.com/document/d/1SMEhpT04t5xX6h1VxUQTxIyt0JnMUTIpT8ivM_0YTOo/edit?tab=t.7a6mlhxz39tx#heading=h.24vx58gpmngp&usp=sharing` | A1.P2, A2.P1 |
| Class Dashboard "dashboard instructions" (different document id, in an unattached wrapper) | `https://docs.google.com/document/d/1C_6hiZzdSF_p6edhJeY_q_SvulFEPlawo7OKSaF7E88/edit?usp=sharing` | A1.P7 |
| "Addressing Socioscientific Issues in the Classroom" | `https://docs.google.com/document/d/16g2nEsaGj1DYQ1jAPHpO36FQxMzY5X-RFqmDeHsq84s/edit?usp=sharing` | A1.P2, A1.P6, A1.P7 |

The two Hazbot-specific documents (Standards Alignment and Quick Guide) are the most likely places for Hazbot's intended behaviour and the NGSS mapping to be written down.


### 5.6 All URLs found, grouped by domain (139 distinct URLs, 36 domains; none were fetched)

Each URL is followed by where it occurs. URLs are extracted from every string in the export, including the JSON nested inside `authored_state` and plugin `author_data`.


**apps.npr.org** (1)

- `https://apps.npr.org/us-wildfires-impact-environment-climate-change/` - A4.P1

**authoring.concord.org** (1)

- `https://authoring.concord.org/assets/geohazard-bg/wildfire.jpg` - sequence metadata

**commons.wikimedia.org** (3)

- `https://commons.wikimedia.org/w/index.php?curid=2686208` - A1.P3
- `https://commons.wikimedia.org/wiki/File:USFWS_Resilient_Landscapes_(17223539378).jpg` - A3.P7
- `https://commons.wikimedia.org/wiki/File:Witch_Creek_Fire_at_night.jpg` - A4.P3

**concord.org** (2)

- `http://concord.org` - sequence metadata, A1 metadata, A2 metadata, A3 metadata, A4 metadata, A5 metadata
- `https://concord.org` - A1 metadata, A2 metadata, A3 metadata, A4 metadata, A5 metadata

**docs.google.com** (5)

- `https://docs.google.com/document/d/16g2nEsaGj1DYQ1jAPHpO36FQxMzY5X-RFqmDeHsq84s/edit?usp=sharing` - A1.P2, A1.P6, A1.P7
- `https://docs.google.com/document/d/1C_6hiZzdSF_p6edhJeY_q_SvulFEPlawo7OKSaF7E88/edit?usp=sharing` - A1.P7
- `https://docs.google.com/document/d/1SMEhpT04t5xX6h1VxUQTxIyt0JnMUTIpT8ivM_0YTOo/edit?tab=t.7a6mlhxz39tx#heading=h.24vx58gpmngp&usp=sharing` - A1.P2, A2.P1
- `https://docs.google.com/document/d/1jg-adtjRhgZvJjuh-OhaWDhN1SyhyPgp97q_jDTL5GM/edit?usp=sharing` - A1.P2, A2.P3
- `https://docs.google.com/document/d/1yr-8kmdw25MoXboSiT2XlMR2dZKGxfFq78u4psOa-Gc/edit?usp=sharing` - A1.P2

**en.wikipedia.org** (4)

- `https://en.wikipedia.org/wiki/2017_California_wildfires` - A1.P6
- `https://en.wikipedia.org/wiki/Camp_Fire_(2018)#/media/File:Camp_Fire_oli_2018312_Landsat.jpg` - A2.P1
- `https://en.wikipedia.org/wiki/Secondary_succession` - A5.P6
- `https://en.wikipedia.org/wiki/Secondary_succession#/media/File:Secondary_Succession.png` - A5.P6

**fire.airnow.gov** (1)

- `https://fire.airnow.gov/#` - A4.P3

**has-production.s3.amazonaws.com** (74)

- `https://has-production.s3.amazonaws.com/resources/geohazard-hurricane/Fire_scars_in_Pinus_ponderosa_crosscut.jpg` - A1.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/2021SummerPackage_Map_en_notitle_lg.png` - A5.P1
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/2026SummerPackage_AvgT_local_albuquerque_en_title_lg.jpg` - A5.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/2typesofforest.png` - A3.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/4typesofveg.png` - A3.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Act41Snap-1.png` - A4.P1
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Act41Snap-3.png` - A4.P1
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/BurnedGround.jpg` - A5.P7
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/CampFire.jpg` - A2.P1
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/CampFireMovieStart.png` - A2.P7
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/CampFire_AMPM.mp4` - A2.P7
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/DefensibleSpace.png` - A4.P5
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/DroughtsFires_V2.mp4` - A5.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/DryandRainySeasons2.png` - A2.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Fire%20Succession.jpg` - A5.P7
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/FuelsTable.png` - A3.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/FutureVeryLargeFires_620.png` - A5.P2
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Mariposa_Grove_Sequoia-med.jpeg` - A1.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Mariposa_Grove_Sequoia.jpeg` - A1.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/MatchStickExperimentStart.png` - A2.P6
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Matchstick-slope.mp4` - A2.P6
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/NASAHelicopterMovieStart.png` - A5.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/NatGeoMovieStart.png` - A2.P2
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/NoWind.png` - A2.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Secondary_SuccessionFire.png` - A5.P6
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/StartofAct1P1movie.png` - A1.P2
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/StartofAct1P6movie.png` - A1.P7
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/TED-SlopeExample.png` - A2.P5
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/TED-WindExample.png` - A2.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/ThumbnailActivity1.jpg` - A1 metadata
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/ThumbnailActivity2.jpg` - A2 metadata
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/ThumbnailActivity3.jpg` - A3 metadata
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/ThumbnailActivity4.jpeg` - A4 metadata
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/ThumbnailActivity5.jpg` - A5 metadata
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/USFWS_Resilient_Landscapes_17223539378.jpeg` - A3.P7
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-1-B.png` - A2.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-2.png` - A2.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-25.png` - A2.P5
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-3.png` - A3.P2
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-4.png` - A3.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-44.png` - A4.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-5.png` - A3.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WF-Cartoon-6.png` - A3.P5
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WFA3P5Q21SnapshotExemplar.png` - A3.P5
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WFA4P7Q28ExemplarSnapshot.png` - A4.P6
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WFA4P7Q29ExemplarSnapshot.png` - A4.P6
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Wallace_Idaho_1910_fire.jpg` - A1.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WildfireA4P5Exemplar.png` - A4.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/WildfireSmoke.png` - A4.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/Witch_Creek_Fire_at_night.jpg` - A4.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/dec-2017-CAfires.png` - A1.P6
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/fireSeason2022-RodgersFire.jpg` - A3.P5
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/firefighting3.png` - A4.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/grass-shrubs-forest.png` - A3.P2
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/intensefire_graphic.png` - A3.P6
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/notintensefire_graphic.png` - A3.P6
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/santaferisk.png` - A5.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/snapshot-23.png` - A2.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/snapshot-33.png` - A3.P3
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/snapshot-34.png` - A3.P4
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/snapshotofplains.png` - A3.P2
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/usdroughtmonitor-weekly-ndmc--1000x704--2021-06-15.png` - A5.P1
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/veryintensefirephoto.png` - A3.P7
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/westernunitedstates.png` - A1.P5
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/wildfire-1.mp4` - A1.P2
- `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/wildfire2a.mp4` - A1.P7
- `https://has-production.s3.amazonaws.com/resources/island/Number-of-Acres.png` - A3.P1
- `https://has-production.s3.amazonaws.com/resources/island/Number-of-fires.png` - A3.P1
- `https://has-production.s3.amazonaws.com/resources/island/Wildfire43.png` - A4.P2
- `https://has-production.s3.amazonaws.com/resources/island/Wildfire43b.png` - A4.P2
- `https://has-production.s3.amazonaws.com/resources/island/bdd-climatology.png` - A2.P1
- `https://has-production.s3.amazonaws.com/resources/island/fires-southwest.png` - A1.P5
- `https://has-production.s3.amazonaws.com/resources/island/mini-fireline.png` - A4.P4
- `https://has-production.s3.amazonaws.com/resources/island/mini-helitack.png` - A4.P4

**hdl.loc.gov** (1)

- `http://hdl.loc.gov/loc.pnp/cph.3c00916` - A1.P4

**idahoforests.org** (1)

- `https://idahoforests.org/content-item/fire/` - A1.P5

**learn-resources.concord.org** (1)

- `https://learn-resources.concord.org/images/stem-resources/icons/wildfire-aerial.jpg` - sequence metadata

**medialibrary.climatecentral.org** (1)

- `https://medialibrary.climatecentral.org/resources/2021-summer-package` - A5.P1

**models-resources.concord.org** (6)

- `https://models-resources.concord.org/question-interactives/image-question/` - library interactive definition
- `https://models-resources.concord.org/question-interactives/image/` - library interactive definition
- `https://models-resources.concord.org/question-interactives/multiple-choice/` - library interactive definition
- `https://models-resources.concord.org/question-interactives/open-response/` - library interactive definition
- `https://models-resources.concord.org/question-interactives/open-response/report-item/` - library interactive definition
- `https://models-resources.concord.org/question-interactives/video-player/` - library interactive definition

**s3.amazonaws.com** (2)

- `https://s3.amazonaws.com/has-production/resources/geohazard-wildfire/842163_CL101_007_WILDFIRES_V03.mp4` - A2.P2
- `https://s3.amazonaws.com/has-production/resources/geohazard-wildfire/FireTriangle.png` - A2.P2

**science.nasa.gov** (1)

- `https://science.nasa.gov/earth/explore/wildfires-and-climate-change/` - A5.P4

**sierranevada.ca.gov** (1)

- `https://sierranevada.ca.gov/2022-fire-season-a-break-from-fire-smoke-but-not-from-risk/` - A3.P5

**teacher-edition-tips-plugin.concord.org** (2)

- `https://teacher-edition-tips-plugin.concord.org/version/v3.10.0/manifest.json` - plugin definition
- `https://teacher-edition-tips-plugin.concord.org/version/v3.10.0/plugin.js` - plugin definition

**ui.charlotte.edu** (1)

- `https://ui.charlotte.edu/` - A3.P3, A3.P4

**wfca.com** (1)

- `https://wfca.com/wildfire-articles/ecological-succession-after-a-forest-fire/` - A5.P6

**wildfire.concord.org** (11)

- `https://wildfire.concord.org/branch/master/index.html?preset=defaultTwoZoneFixedTerrain&windSpeed=2&windDirection=270.5&sparks=[[74500,34420],[74500,34420]]&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&&hazbotRules=41&showZoneLines` - A4.P1
- `https://wildfire.concord.org/branch/master/index.html?preset=dryTownsThreeZone&sparks=[[35000,31000],[35000,31000],[35000,31000]]&windSpeed=6&windDirection=265&severeDroughtAvailable=false&hazbotRules=46&showZoneLines` - A4.P6
- `https://wildfire.concord.org/branch/master/index.html?preset=fiveTownsThreeZone&severeDroughtAvailable&windSpeed=2&windDirection=165&showBurnIndex=true&hazbotRules=54&showZoneLines` - A5.P5
- `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&hazbotRules=33&showZoneLines` - A3.P3
- `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=true&severeDroughtAvailable=false&hazbotRules=35&showZoneLines` - A3.P5
- `https://wildfire.concord.org/branch/master/index.html?preset=mountainTwoZoneFixedTerrain&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&forestWithSuppressionAvailable=false&hazbotRules=25&showZoneLines` - A2.P5
- `https://wildfire.concord.org/branch/master/index.html?preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&forestWithSuppressionAvailable=false&hazbotRules=23&showZoneLines` - A2.P3
- `https://wildfire.concord.org/branch/master/index.html?preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&forestWithSuppressionAvailable=false&hazbotRules=24&showZoneLines` - A2.P4
- `https://wildfire.concord.org/branch/master/index.html?preset=shrubThreeZone&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=true&severeDroughtAvailable=false&hazbotRules=34&showZoneLines` - A3.P4
- `https://wildfire.concord.org/branch/master/index.html?preset=threeGreenZonePlains&helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false&hazbotRules=32&showZoneLines` - A3.P2
- `https://wildfire.concord.org/branch/master/index.html?preset=townsThreeZone&windSpeed=4&windDirection=100&sparks=[[50000,40000],[50000,40000],[50000,40000]]&severeDroughtAvailable=false&showBurnIndex=false&hazbotRules=44&showZoneLines` - A4.P4

**www.climate.gov** (2)

- `https://www.climate.gov/news-features/event-tracker/record-breaking-june-2021-heatwave-impacts-us-west` - A5.P1
- `https://www.climate.gov/news-features/featured-images/risk-very-large-fires-could-increase-sixfold-mid-century-us` - A5.P2

**www.climatecentral.org** (2)

- `https://www.climatecentral.org/climate-services/billion-dollar-disasters/climatology` - A2.P1
- `https://www.climatecentral.org/graphic/summer-package?location=Albuquerque+%E2%80%A2+Santa+Fe&graphicSet=Average+Summer+Temperature` - A5.P3

**www.corelogic.com** (1)

- `https://www.corelogic.com/downloadable-docs/wildfire-report_0919-01-screen.pdf` - A5.P3

**www.fema.gov** (1)

- `https://www.fema.gov/pdf/hazard/wildfire/wdfrdam.pdf` - A4.P1

**www.freepik.com** (1)

- `https://www.freepik.com/` - A3.P2, A3.P3, A3.P4

**www.fs.usda.gov** (2)

- `https://www.fs.usda.gov/science-technology/fire/helitack` - A4.P4
- `https://www.fs.usda.gov/science-technology/fire/people/handcrews` - A4.P4

**www.kqed.org** (1)

- `https://www.kqed.org/science/1928625/__trashed-35` - A3.P4

**www.nationalforests.org** (1)

- `https://www.nationalforests.org/blog/what-happens-to-wildlife-during-a-wildfire` - A3.P7

**www.nature.com** (1)

- `https://www.nature.com/scitable/knowledge/library/the-ecology-of-fire-13259892/` - A5.P7

**www.nfpa.org** (1)

- `https://www.nfpa.org//-/media/Images/Public-Education/By-topic/Outdoors/7-Firewise-Tips-(1).pdf` - A4.P1

**www.nifc.gov** (1)

- `https://www.nifc.gov/fire-information/statistics` - A4.P1

**www.nist.gov** (1)

- `https://www.nist.gov/video/360deg-video-crown-fire-during-prescribed-burn-new-jersey-pine-barrens-march-27-2019` - A3.P6

**www.northcountrypublicradio.org** (1)

- `https://www.northcountrypublicradio.org/news/npr/206691725/once-resilient-trees-in-the-west-now-more-vulnerable-to-fires` - A3.P6

**www.nps.gov** (1)

- `https://www.nps.gov/articles/wildland-fire-fireline-construction.htm` - A4.P4

**www.url.com** (1)

- `http://www.url.com` - A1.P2, A1.P3, A1.P5, A1.P6, A1.P7, A2.P1 ...

**www.usgs.gov** (1)

- `https://www.usgs.gov/media/images/giant-sequoia-tree` - A1.P3

## 6. Configuration relating to gating, locking, required answers, Hazbot and feedback

Search method: every key name and every string value in the export (including JSON nested in `authored_state` and plugin `author_data`) was searched case-insensitively for `hazbot`, `gating`, `unlock`, `feedback`, `required`, `hint`, `scaffold`.

### 6.1 Results by search term

| Term | Keys found | Values found |
|---|---|---|
| `gating` | `question_gating`, `question_gating_locked_text`, `question_gating_unlocked_text` on all 196 interactives (185 `ManagedInteractive` + 11 `MwInteractive`) | `question_gating` = `"disable_following_on_page"` on the 11 `MwInteractive`; `"none"` on all 185 `ManagedInteractive`. One teacher tip mentions unlocking (A2.P3). |
| `unlock` | `question_gating_unlocked_text` | `"The questions are unlocked!"` on the 11 `MwInteractive`; `null` on the 185 others. Teacher Edition text on A2.P3 (two passages). |
| `hazbot` | none | 11 simulation URLs (`hazbotRules=<n>`); 11 `question_gating_locked_text` strings; sequence `title` and `display_title`; 12 survey prompts (A2.P8, A3.P8, A4.P7, A5.P8); the A5.P5 instructions callout; Teacher Edition text on A1.P2 and A2.P3. |
| `feedback` | `choiceFeedback` (per multiple-choice choice), `customFeedback` (18 items: 15 true, 3 false), `predictionFeedback` (2 image questions, both empty strings) | none |
| `required` | `required` on 22 items (20 open responses and 2 image questions), **all `false`**. Absent on every multiple-choice item and on the other 39 open responses and 8 image questions. | Three prose occurrences, none about required answers. |
| `hint` | `hint` on 24 items (20 open responses, 2 image questions, 2 multiple choice); non-empty on 2 (A1.P5, A4.P5) | Embeddable header names "Hints" (6 images) and "Wildfire Explorer Hint" (2 images); 4 prompts and 1 instructions callout with inline "Hint:"; 3 survey prompts ("What was the most helpful hint you received from Hazbot?") |
| `scaffold` | none | none |

Related keys found while searching: `enableCheckAnswer` (26 multiple-choice items: 15 true, 11 false), `defaultAnswer` (22 open responses; non-empty on 3), `linked_interactives` (non-empty on the 10 image questions, each `{"ref_id": "<sim ref>", "label": "snapshotTarget"}`), `enable_learner_state`, `save_interactive_state_history` (true on the sequence, on all 5 activities and on the 11 simulation embeds), `show_submit_button` (true on all 5 activities), `student_report_enabled` (true on all 5 activities), `show_info_assessment` (true on 33 pages).

### 6.2 The gate, exactly as stored (identical on all 11 simulation embeds)

```
"question_gating": "disable_following_on_page",
"question_gating_locked_text": "Run the model and click Hazbot Analysis before you answer the questions!",
"question_gating_unlocked_text": "The questions are unlocked!"
```

What the export does and does not say about it:

- It says the embed disables the items that follow it on the page, and gives the two banner strings.
- It does **not** encode the unlock condition. The condition is described only in prose: the locked text ("Run the model and click Hazbot Analysis") and the A2.P3 Teacher Edition ("These questions are unlocked after the student runs the simulation at least once and clicks Hazbot Analysis at least once."; "After clicking the Hazbot Analysis button, the questions below will be unlocked and stay open."). The signal that opens the gate must therefore come from the simulation itself at runtime; how it is sent is not in this file.
- The gate is one-way and one-time by the authors' description ("unlocked and stay open"). After it opens, continuing to investigate is the student's choice: "Students can then decide whether to continue investigating with the model or move on to answer the questions."
- The gate does not depend on the quality of the run or on what Hazbot says. By the authors' description, clicking Hazbot Analysis once after one run is sufficient even if the setup is wrong.
- Items above the simulation on the same page are outside the gate (A3.P3, A3.P4, A3.P5 have such items). Pages without a simulation have no gate at all.

### 6.3 Hazbot, as described inside the export

Everything the file says about Hazbot's role:

- A2.P3 Teacher Edition `howToUse`: "This is the first model-based task with the Wildfire Explorer and Hazbot. For each of these tasks, students are given step-by-step instructions and graphical tips. After they set up and run the model, they can click the Hazbot Analysis button to get help setting up their investigation."
- A2.P3 simulation teacher tip: "In order to unlock the questions below this model, students must run the simulation at least once and click the "Hazbot Analysis" button. At that point, Hazbot will review the student's model setup and guide students if needed."
- Survey prompts (A2.P8, A3.P8, A4.P7): "Hazbot appeared while you were using the Wildfire Explorer in this activity. How helpful was Hazbot?" (Not at all helpful / Somewhat helpful / Very helpful); "What was the most helpful hint you received from Hazbot?"; "Was there anything you struggled with in this activity that Hazbot could have helped you with? Describe."
- A5.P5 instructions: "Note: There is no Hazbot Analysis in this Investigation."
- A5.P8 survey: "In the last investigation using the Wildfire Explorer, Hazbot was not available. How much did you need Hazbot's help during this investigation?" (Not at all / Somewhat / Very much); "As you moved through the activities in this module, did you find Hazbot more or less helpful?" (more helpful in the earlier activities / equally helpful in all / more helpful in the later activities / not helpful in any); "Do you have any suggestions for how Hazbot could be improved?"

Reading these together: in this module Hazbot is (a) invoked by the student through a button, after a run; (b) scoped to reviewing the model setup and guiding the investigation design, not to evaluating written answers; (c) a source of "hints"; (d) deliberately withdrawn on the last investigation so its absence can be surveyed. The A5.P8 items show the authors are measuring whether dependence on Hazbot declines across the module. The rule sets themselves (`hazbotRules` 23, 24, 25, 32, 33, 34, 35, 41, 44, 46, 54) are opaque identifiers resolved inside the simulation.

### 6.4 Required answers and submission

No item is required. `show_submit_button=true` and `student_report_enabled=true` on every activity, and each activity ends with a completion page, so completion is self-declared. Combined with section 6.2: the only thing a student cannot skip on a simulation page is one run plus one Hazbot Analysis click.

### 6.5 Author-written feedback channels that reach the student

1. Per-choice multiple-choice feedback with a Check Answer button: fully configured on 9 items (section 3.3), concentrated in Activities 2 and 3; none in Activity 4.
2. The `hint` field: 2 open responses.
3. Inline hints in prompt text: 4 prompts plus 1 instructions callout.
4. Pre-filled answer templates: 3 open responses.
5. The static "Hints" cartoon images next to 8 of the 11 simulations.
6. Hazbot Analysis inside the simulation (content not in this file).

There is no automated feedback on open responses or snapshots anywhere in the export, and no item-level configuration that would let another component read a student's answer and respond. Open-response exemplars exist only in the Teacher Edition.


## 7. Synthesis

This section is interpretation. It is built from the instructions, prompts, answer keys, exemplars and teacher tips catalogued above; where a statement goes beyond what the authors wrote, it is marked "inference".

### 7.1 Learning progression across the module

| Activity | Conceptual arc | Practice arc | Role of the simulation |
|---|---|---|---|
| A1 Feelin' Hot, Hot, Hot! | Wildfire is natural and sometimes needed; suppression began after 1910; acres burned are trending up; fire becomes a hazard near people; hazard / impact / risk | Elicit prior ideas; read a trend line; justify from a graph | None |
| A2 Earth, Wind, and Wildfire | Fire Triangle; drought (fuel moisture), wind (oxygen, direction), slope (heat/preheating) each change spread; apply to the Camp Fire | Set up a two-condition comparison; hold other variables constant; capture a snapshot; read the acres-burned graph; map each factor to a side of the Fire Triangle | 3 single-factor investigations |
| A3 Growth of a Wildfire | Fuel type and amount; suppression builds fuel; spread is distinct from intensity; low-intensity fires leave survivors; prescribed burns | Three-condition comparison; read slope as rate; explain why variables are controlled; open-ended goal-seeking; annotate evidence; coordinate model with photos | 4 investigations, from prescribed to open-ended |
| A4 Risky Business | Risk as likelihood; outcomes vary run to run; risk depends on ignition location and wind shifts; containment tools and their limits; household mitigation | Replicate an unchanged setup; reason from variation; evaluate an intervention; choose evidence to support a claim; reflect on the model's design limits | 3 investigations: replication, tool trial, design challenge |
| A5 Wildfires in the Future | Warming and drought raise risk; containment fails under severe drought; succession and fuel depletion complicate the long-term picture | Read maps; project forward with stated uncertainty; generalise from specific runs; answer the guiding question | 1 unsupported investigation |

### 7.2 Implied target performance on each simulation page

"Good inquiry" is what the instructions plus teacher tips imply the student should do with the model. "Good answer" is what the key, exemplar and teacher tip accept.

| Page | Good inquiry | Good answer |
|---|---|---|
| A2.P3 Drought | Sets both zones to the same terrain and vegetation and to different drought levels; places exactly one spark in each zone; lets both fires finish before the snapshot. | Describes a visible difference between the zones from the snapshot (drier zone burned more / faster); selects "Zone with drought"; explains through fuel moisture (dry plants ignite and spread more easily). |
| A2.P4 Wind | Leaves zones unchanged; runs 20 mph with the spark where the 0 mph reference has it; opens the graph during the run; additionally varies wind speed (toward 30 mph) and rotates direction to see the fire front and the direction of spread. | Says 20 mph burned more acres than 0 mph; relates spread direction to wind direction; identifies 30 mph as the largest fire front; maps wind to oxygen. |
| A2.P5 Mountain | Places one spark at a mountain base in Zone 1 and one at a peak in Zone 2, with wind low and nothing else changed; uses zoom/tilt to confirm elevation; opens the graph with "Show All Data" before the snapshot. | Selects "faster going uphill"; names heat as the Fire Triangle element and gives the preheating/drying mechanism. |
| A3.P2 Vegetation | Assigns grass, shrub and forest to the three zones; keeps drought and terrain identical; leaves wind at 0; one spark per zone; reads the graph's slopes, not only the final areas. | Selects Grass; explains via thin, closely spaced fuel that ignites and transfers fire quickly; maps vegetation to fuel; states that holding drought and terrain equal makes vegetation the only cause of the difference. |
| A3.P3 Suppression | One zone Forest, one Forest with Suppression, all else equal; spark in each; graph open in the snapshot. | Reads the larger burned area for Forest with Suppression from the graph; explains via accumulated dead, dry fuel, citing the model, the snapshot and the photographs; maps suppression to fuel. |
| A3.P4 Intensity | Runs several different setups toward the goal; uses pause and zoom to inspect intensity colour; combines factors (heavy fuel, high drought, wind, uphill spark) rather than changing one. | Reports the setup of the high-intensity zone on all four template lines; explains intensity as the result of a combination of factors, more fuel meaning more heat. |
| A3.P5 Tree survival | Forest vs Forest with Suppression with drought and terrain equal; zooms into burned areas; circles unburned islands on the snapshot. | Identifies the regular Forest as having more survivors; explains via lower fuel, lower intensity, incomplete burning; justifies holding drought and terrain equal as a fair comparison. |
| A4.P1 Risk | Does not open Setup; runs the same scenario three times; snapshots the first two; compares which towns burn across runs. | Says the three runs differed; Sunrise is at highest risk; Rolling Rock is hardest to predict because it burned in some runs and not others; links consistency across runs to confidence. |
| A4.P4 Containment | Leaves setup unchanged; tries helitack and fireline separately across several runs; varies how early each is used. | Reports what actually happened in their own runs (no keyed answer) and gives a mechanism (helitack wets a small area briefly; fireline removes fuel but fire can go around or jump); says tools work best when the fire has just started; connects the tool cooldown to real time and resource limits. |
| A4.P6 Concord Wildfire | Runs a no-intervention baseline first; picks one town; iterates on fireline and helitack placement and timing; takes a snapshot whose graph shows the interventions. | Identifies Hillsboro and Meadowland as at risk in the baseline; states honestly whether the town was protected; explains the success or the failure causally. A well-explained failure is as acceptable as a success. |
| A5.P5 Future | Sets every zone to Severe Drought; places one spark; runs a baseline, then a containment attempt. | Reports towns burned and the outcome of the attempt; explains how any town was saved; generalises that severe drought makes fires too fast and intense for firelines and helitacks to keep up. |

Across all 11, the implied standard has four parts (inference, but each part is requested by name somewhere in the module): (1) the run matches the investigation's design (correct independent variable, others controlled, or setup untouched where that is the point); (2) the evidence artefact is captured in the requested state (fire finished, graph open); (3) the claim agrees with that evidence; (4) the explanation gives a mechanism, most often by naming a side of the Fire Triangle.

### 7.3 Implied scaffolding sequence: what is added and what is withdrawn

| Dimension | Start (A2.P3) | Middle (A3) | End (A4-A5) |
|---|---|---|---|
| Instruction specificity | 6 numbered steps naming each click, with photos to match | 3-5 step or bullet lists; A3.P4 is "Run the model using various settings" | 2-4 lines; A4.P6 is two sentences; A5.P5 "Place one spark anywhere you want" |
| Graphical "Hints" cartoon beside the simulation | Present (A2.P3, A2.P4, A2.P5) | Present (A3.P2-A3.P5) | Present only on A4.P4, where new tools appear; absent on A4.P1, A4.P6, A5.P5 |
| Comparison design | Given: two zones matched to two photos; A2.P4 supplies one side of the comparison as an image | Student builds a 3-way comparison; then an open-ended search | Replication of a fixed setup; then student-designed intervention strategy |
| Control of variables | Implicit in the setup instructions; preset fixes terrain and vegetation on A2.P5 | Explicit in instructions (A3.P2 "Leaving all other conditions the same") and then asked about (A3.P2, A3.P5); on A3.P5 it is no longer in the instructions, only in the question | Not applicable in the same form; replaced by "do not change the setup" |
| Evidence capture | Snapshot, with no graph | Snapshot with graph; slope-reading hint; annotation | Two snapshots across replicates (A4.P1); none (A4.P4); snapshot chosen to support a claim (A4.P6); none (A5.P5) |
| Simulation complexity | 2 zones; drought only; no tools, no burn index | 3 zones; new vegetation type; burn index | Towns; preset wind and sparks; helitack and fireline; severe drought; 5 towns |
| Answer format after the simulation | Describe, choose, explain (with an inline hint) | Choose, explain, map to Fire Triangle, justify the design | Report own outcome (un-keyed choices), explain success or failure, generalise |
| Multiple-choice Check Answer with feedback | 3 fully configured items in A2 | 4 in A3 | 0 in A4, 1 in A5 (on a video page) |
| Keyed versus un-keyed claims after the simulation | All keyed | All keyed except the A3.P5 item (which looks like an authoring omission) | 6 of 8 post-simulation multiple-choice items in A4.P4, A4.P6 and A5.P5 have no key because the right answer depends on the student's own run |
| Hazbot | Introduced; must be clicked once to unlock | Same | Same through A4.P6; declared absent on A5.P5 |

The shape (inference): support moves from procedural ("which buttons") toward epistemic ("is this a fair test", "does your evidence support your claim"), and the last investigation removes the procedural supports and Hazbot at once. Three things are never faded and are the same on every simulation page: the gate, the Instructions callout, and the claim-then-explain ordering.

### 7.4 Implications for a feedback and scaffolding engine

Observations from the export, each tied to a section above; none of these is a decision.

1. **The author-defined job for Hazbot is narrow and specific**: review the model setup after a run and guide the investigation design (section 6.3). The per-page designs in section 4 are what "correct setup" means on each page, and they differ in kind: single-variable comparison (A2.P3, A3.P2, A3.P3, A3.P5), prescribed parameter value and placement (A2.P4), spark placement as the variable (A2.P5), goal-seeking over several runs (A3.P4), deliberate non-manipulation with replication (A4.P1), tool trial with setup fixed (A4.P4), strategy iteration (A4.P6), and a fixed global condition with free placement (A5.P5).
2. **The gate asks for one run and one click, while most pages ask for more.** A4.P1 needs three runs, A3.P4 "several different experiments", A4.P4 "several times" plus "a few more times", A4.P6 baseline plus repeats, A2.P4 several wind speeds. The distance between what unlocks the questions and what the questions need is where a student is most likely to arrive under-prepared.
3. **Several questions can only be answered from runs the snapshot does not capture** (A2.P4 fire front and direction; A4.P1 third run; all of A4.P4 and A5.P5). Evidence for those answers exists only in the simulation's own state history (`save_interactive_state_history=true`).
4. **The module's own corrective feedback already models a move**: send the student back to the model with a specific manipulation and something to watch ("Reset the model and increase the wind speed. Then watch how the fire spreads."). It never gives the answer in those messages. This move disappears after Activity 3.
5. **Nothing in the export responds to open responses or snapshots.** The 52 content open responses and 10 snapshots carry the explanation and evidence parts of the claim-evidence-reasoning run, and the only target answers are teacher-facing exemplars (59 attached, 25 more unattached).
6. **The control-of-variables idea is requested after the fact on A3.P5**, not in the instructions. A student can reach that question having run an unfair comparison.
7. **From A4.P4 onward, correct answers are run-dependent.** A fixed key cannot check them; only the student's own run can.
8. **The teacher guidance sets a tone**: early answers may be "incomplete or incorrect"; discussions are "not a time to evaluate answers or direct responses"; "no claim is wrong" when supported with evidence; and "Students should not leave the Wildfire Module feeling that all hope is lost!"
9. **The authors intend dependence on Hazbot to fall.** A5.P5 withdraws it and A5.P8 asks whether it was needed.


## 8. Authoring inconsistencies found, and what could not be determined

### 8.1 Inconsistencies in the export (each verifiable in section 2)

These matter because an engine that trusts the answer keys or the feedback strings will inherit them.

1. **A5.P5 gate versus instructions.** Instructions: "Note: There is no Hazbot Analysis in this Investigation." Embed: `question_gating=disable_following_on_page`, locked text "Run the model and click Hazbot Analysis before you answer the questions!", URL `hazbotRules=54`. If the simulation offers no Hazbot Analysis button under rule set 54, the export gives no way for the four questions to unlock; if it does offer one, the instructions are wrong. Not resolvable from this file.
2. **A2.P4 wind-direction key.** The keyed choice is "Wildfires spread more in the direction the wind is blowing FROM." The attached teacher explanation says "Fire primarily burns in the direction that the wind is blowing", and an unattached exemplar on the same page says "The fire burns in the direction the wind is blowing. The fire does not burn against the wind". The feedback on the un-keyed "TOWARD" choice ("Run the model again and watch the direction that the fire spreads. Does it match the direction that the compass points?") suggests the key may hinge on how the simulation's compass arrow is drawn. `enableCheckAnswer` is false on this item. Treat the key as unreliable.
3. **A3.P1, third item** ("which statement can you make about wildfires in recent years?"). The keyed choice is "burned a larger area" but its feedback reads "Look at the graph again..."; the feedback "Correct!" sits on the un-keyed choice "about the same amount of area". `customFeedback` is false.
4. **A3.P4 pre-simulation select-many** (vegetation characteristics). Feedback strings do not match their choices ("Thin vegetation" carries "Correct! ..."; the keyed "Thick vegetation" carries "Incorrect. ..."). `customFeedback` is false.
5. **A2.P2 fuel select-many.** Two keyed-correct choices carry "Check the video again! ..." feedback. `enableCheckAnswer` and `customFeedback` are both false.
6. **A3.P5 surviving-trees item** has no keyed choice although its feedback identifies "Forest" as correct.
7. **A1.P6 hazards select-many** keys all four of Smoke, Strong Winds, Mudslides and Fire as correct, while the A1.P7 Teacher Edition says "The two hazards of wildfires are smoke and fire" and A4.P3 says "Wildfire brings two immediate hazards: fire and smoke."
8. **A4.P6 baseline select-many** keys Hillsboro and Meadowland; the attached teacher explanation names only Hillsboro ("Based on the environmental conditions, Hillsboro is most at risk.").
9. **Town naming.** A4.P1 text says "Hillsborough"; choices and other pages say "Hillsboro". Unattached wrappers on A4.P1 discuss "Happy Valley", which is not a town on that page (it is one of the five towns on A5.P5).
10. **A2.P4 snapshot prompt** says "the snapshot to the left"; the reference image is embedded in the callout above the question, in a full-width section.
11. **A2.P5 open response** asks which Fire Triangle element topography changes; the exemplar explains the mechanism without naming an element; only the teacher tip says heat.
12. **A5.P6 open response** ("What would happen if another fire ocured in the same area during stages 5 to 7?"): the attached exemplar describes ordinary succession and does not answer the question; an unattached wrapper on the same page holds an exemplar that does.
13. **47 unattached Teacher Edition question wrappers** (no `embeddable_ref_id`). Many are residue of an earlier version of the module (references to questions and towns that no longer exist, for example an A3.P7 tip about students who "select yes" or "select no" on a question that is no longer on the page). Their content is reproduced in section 2 and flagged.
14. **Template residue.** Every window shade carries an unedited `mediaCaption` placeholder ending `http://www.url.com.`; three text blocks are empty (A2.P8; A4.P2 "Case 1. A lightning storm" and "Case 2. Changes in wind", which show only their header names).
15. **Mixed provenance.** The sequence's project is ISLAND (NSF DRL-2508895) while each activity's project is GeoHazard (NSF DRL-1812362, footer copyright 2022). The Hazbot layer was added to an older GeoHazard module, which is the likely source of items 9 and 13.

### 8.2 Could not be determined from this file

- **What Hazbot says or checks.** No rule text, trigger, message or threshold is in the export; `hazbotRules=<n>` is an opaque identifier resolved by the simulation at `wildfire.concord.org`.
- **How the gate opens at runtime**, whether it re-locks on reset, and what happens on A5.P5.
- **The simulation's presets and defaults.** What `plainsTwoZone`, `mountainTwoZoneFixedTerrain`, `threeGreenZonePlains`, `mountainTwoZone`, `shrubThreeZone`, `defaultTwoZoneFixedTerrain`, `townsThreeZone`, `dryTownsThreeZone` and `fiveTownsThreeZone` set initially; the default for any URL parameter that is absent (for example whether helitack and fireline are on by default on A4.P4, which the instructions imply); the meaning of `showZoneLines`.
- **Image and video contents.** None were fetched. In particular the eight "Hints" cartoons (`WF-Cartoon-*.png`), the fuels table (`FuelsTable.png`, whose "Column A" is cited in feedback), the two A4.P2 case maps, the 0 mph reference image (`NoWind.png`) and the Teacher Edition exemplar snapshots are known only by URL and caption.
- **The NGSS alignment, the Quick Guide and the dashboard instructions**, which are Google Docs (section 5.5).
- **Runtime display rules**: whether per-choice feedback shows when `enableCheckAnswer` or `customFeedback` is false; the real question numbers shown to students (the "inferred Q<n>" labels are a reconstruction); what the auto-generated completion pages show; whether `show_info_assessment` has any effect in the current runtime.
- **Whether the claim / explanation / certainty set existed in an earlier version.** The unattached wrappers show the module was revised, but none of them mentions certainty, so the export gives no evidence either way.
- **Timing.** Each activity declares `time_to_complete: 45` (minutes); no per-page timing exists.

