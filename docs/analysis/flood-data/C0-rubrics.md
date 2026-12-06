# C0: rubrics for the flood module's coded questions (draft)

Plan 015, unit C0, drafting half. Written 2026-12-05 by the C0 agent (Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. **Generated** by `tools/flood-data/rubrics/build.mjs` from the authored content and `tools/flood-data/question-map.json`; do not edit by hand.

Every rubric was drawn from the authoring (prompts, options, keys, feedback, Teacher Edition exemplars and tips), the teacher materials and our store **before any student answer was read** (unit C0). Unit C0b then tried the open and image rubrics once against a development sample of 30 students' real answers and revised 27 of the 38; each revised rubric shows version C0b-1 and its changes, described without quoting any answer (record: `docs/analysis/flood-data/C0b-rubric-revision.md`). Every example answer below is **INVENTED** by the C0 agent to show where the boundaries lie; none is real, and C0b added none. The Teacher Edition text quoted is curriculum text. **Not reviewed by the owner; reliability unknown until unit C1.**

The code scheme (what every value means, how awkward answers are handled, how revisions are classified) is `tools/flood-data/rubrics/SCHEME.md`. The machine-readable rubrics are `tools/flood-data/rubrics/managed_interactive_<id>.json`.

**Owner rulings applied (2026-12-05, plan 015 "Owner's answers after unit A1"):** (1) M2: on 22325 and 22327 a population-only justification is coded as the misconception (MC-R-risk-is-people-only); the descriptive field `m2_justification_basis` is kept and its counts are to be monitored. (2) A1's C1 to C5 are approved as claims to integrate; they were coded as first-class candidate claims under `PROV-C1` .. `PROV-C5` and, since their wording was approved and entered (unit A2c, 2026-12-05), carry the store ids ST-F-033 to ST-F-037 (`prov-aliases.json` maps the old ids). C6 to C9 remain unapproved proposals, codable and marked `proposal-not-approved`.

## Provisional claims

| Id | Status | Our description (not approved statement wording) |
|---|---|---|
| PROV-C1 | entered-in-store as ST-F-033 | A flood affects people beyond the flooded places: roads are cut, and services and other people are out of reach. |
| PROV-C2 | entered-in-store as ST-F-034 | Saturation: when the ground is already full of water, rain cannot soak in, so it runs off and floods. |
| PROV-C3 | entered-in-store as ST-F-035 | Runoff: rain soaks into farmland and fields but runs off pavement and buildings; floods come both from the river overflowing and from rain staying on the surface. |
| PROV-C4 | entered-in-store as ST-F-036 | A levee raises the river bank (it changes the topography), so more water is needed before the land behind it floods. |
| PROV-C5 | entered-in-store as ST-F-037 | Recurrence: a '500-year' (or '100-year') flood names a likelihood, not a schedule; bigger floods are rarer; several large floods close together mean the conditions have changed, so another can come soon. |
| PROV-C6 | proposal-not-approved | A permeable buffer (green space, a park) between the river and the city lowers flood damage. |
| PROV-C7 | proposal-not-approved | Floods also bring benefits; a flood is a natural event that becomes a hazard where people are. |
| PROV-C8 | proposal-not-approved | Reading a gauge: a river level (stage) or discharge above normal, or water over the bank in a gauge's cross-section, means flooding there. |
| PROV-C9 | proposal-not-approved | Duration as an outcome: the same storm floods for longer on the developed (present) or future map. |

## Contents

- Tier 1: open response and image, direct claim (21): 22250, 22255, 22258, 22268, 22269, 22295, 22305, 22326, 22327, 22329, 22358, 22360, 22361, 22367, 22370, 22376, 22379, 22384, 22390, 22392, 22393
- Tier 2: open response and image, partial or loose claim (11): 22256, 22260, 22276, 22301, 22332, 22357, 22362, 22368, 22381, 22394, 22397
- Optional: open questions away from placements (6): 22247, 22293, 22320, 22348, 22355, 22403
- Multiple choice and fill-in, scored by script (28): 22246, 22249, 22251, 22252, 22259, 22266, 22267, 22273, 22290, 22298, 22299, 22300, 22303, 22304, 22323, 22324, 22325, 22328, 22336, 22354, 22366, 22369, 22375, 22377, 22378, 22383, 22385, 22388

## Tier 1: open response and image, direct claim (21)

### 22250 (a1p7, open response, same-page a1p7)

**Prompt:** More than one area on the map flooded. Explain why these areas flooded in addition to the one you predicted.

Rubric version: C0b-1. **C0b change:** Elevation, height, slope or "the topography" named as what decides, without saying which way (no low or flat), now goes to partially-correct, not cannot-tell; cannot-tell keeps the bare one-word answer and answers that only say the areas are like the predicted one or name no feature. ST-F-001 is not asserted without a direction.

- Teacher Edition, exemplar: The other areas that flooded had similar topography to the area that I chose. They were all low-lying flat areas next to the river.
- Context: a1p7. The student ran one prescribed storm on Silverton (heavy rain, long storm, medium starting water level) to check the prediction made on a1p6 (22246, key: area C, the flat low area). The prompt itself states that more than one area flooded.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silverton; heavy rain, long storm, medium starting water level; one run.
- Paired with: 22246 (the prediction being checked); 22249 (did the predicted area flood (yes/no))

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-001**: The areas next to the river and lower than it are the ones that flood. | A1 map (direct: TE exemplar: the other areas were also low-lying flat land next to the river) | Says the other flooded areas are low, low-lying, flat, at or near the level of the river, in the floodplain, OR next to / close to the river (either is enough). | Says the areas flooded because they are high ground or on slopes, or that height and closeness to the river have nothing to do with where it floods. |
| **ST-F-004**: Where the flood goes depends on the rain and on how the land lies together. | A1 map (partial: the run's rain plus the land decide where water goes, if the student names both) | Names BOTH the rain (how much, how long, the storm) AND the lie of the land as deciding together where the water went. | Says where it floods depends only on where or how much rain fell, whatever the land is like. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-one-place-floods | ST-F-002 | Treats the extra flooded areas as an accident, a fault of the model, or a surprise that should not have happened; or says only the predicted spot "should" have flooded. |

Correctness:

- `correct`: Explains the other flooded areas by their topography in ST-F-001's sense: low, low-lying or flat land (at about the river's level), with or without nearness to the river.
- `partially-correct`: A true but incomplete spatial reason: only that the areas are near or next to the river; or only that water "spread out" there; or a topography reason with a wrong extra reason alongside. C0b: also elevation, height, slope or topography named as what decides without saying which way (ST-F-001 then not-addressed).
- `incorrect`: No reason about WHERE (only "it rained a lot", "the river overflowed"), or a wrong reason (high or steep ground floods first; people or buildings made it flood; the model is random).
- `off-topic-or-blank`: Set by response_status, or an answer about something other than why the areas flooded.
- `cannot-tell`: A locator with no feature named (where they are; that they resemble the predicted area) that could mean height or something else.

Completeness: P1 names a land-shape feature of the flooded areas (low, flat, elevation, slope) (required); P2 names nearness to the river; P3 relates the other areas to the predicted one (similar ground, same as the one I chose).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: land-shape, river-flow-upstream, rain-amount. Reasoning expected (A1): explain-cause, observe-report.

- CT evidence: CT-3.2/E5 when The reason rests on what the run showed (which places were under water) rather than on opinion.; CT-4.1/E5 when Applies the general idea (low land by the river floods) to name the specific places that flooded.; SR-S1/E5 when Names places on the map (space).

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | The other places were also flat and low down next to the river, like the place I picked, so the water spread onto them too. | ST-F-001 asserted (low, flat, next to the river); P1, P2, P3 present. |
| partially-correct | They were close to the river so the water reached them. | Nearness only; no land-shape feature (P1 absent). |
| incorrect | It flooded more because the storm was really big. | Explains flooding, not where; no spatial reason. |
| off-topic-or-blank | idk | response_status dont-know. |
| cannot-tell | Because of how it is over there. | No feature named; the coder cannot tell what is meant. |

### 22255 (a1p8, open response, follows a1p7)

**Prompt:** Using topography, explain why some areas along the river flooded and not others.

Rubric version: C0b-1. **C0b change:** Same boundary as 22250: topography, elevation or height named as what decides without a direction moves from cannot-tell to partially-correct when it is stated as a reason; cannot-tell is kept for the bare word alone and for answers whose referent cannot be told (which areas the stated height belongs to).

- Teacher Edition, exemplar: Similar to the situation in Silverton from the Flood Explorer, the low-lying flat areas near the river in this part of Omaha also flooded. The areas that are on higher ground and up steep slopes don't flood as easily.
- Context: a1p8. A satellite picture of the Missouri River at Omaha. The page text says topography decides which areas flood and changes very little over time. The student ran the a1p7 model one page earlier.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-001**: The areas next to the river and lower than it are the ones that flood. | A1 map (direct: transfer to the Omaha photo; TE exemplar: low-lying flat areas near the river flooded) | Says the areas that flooded are low, low-lying, flat or in the floodplain by the river, or that areas on higher ground or up slopes did not flood. | Says higher or steeper ground floods, or that the height of the land does not decide which areas flood. |

Correctness:

- `correct`: Uses topography: the flooded areas are low or flat land near the river, and/or the dry areas are higher or steeper.
- `partially-correct`: Topography, elevation, height or slope named as what decides, without saying which way (with or without nearness to the river); or nearness to the river only.
- `incorrect`: Does not use topography (only soil, buildings, rain), or uses it the wrong way round (high or steep land floods).
- `off-topic-or-blank`: Set by response_status, or not about why some areas flooded.
- `cannot-tell`: The bare word ("Topography.") with nothing else, or a height or slope stated where the coder cannot tell which areas it belongs to (flooded or dry).

Completeness: P1 flooded areas are low or flat (required); P2 areas not flooded are higher or steeper; P3 nearness to the river.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. An analogy to the Silverton run ("like in the Flood Explorer") is cites-own-run; the photo alone is cites-given-material. Single cause for several factors: not applicable. Factors expected: land-shape. Reasoning expected (A1): explain-cause.

- CT evidence: CT-4.1/E5 when Applies the topography idea from the model to the new place (Omaha).; CT-2.1/E5 when Brings together the model run and the photo.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | The flat low land beside the river flooded, but the land up on the hills stayed dry because the water could not climb up there. | P1 and P2; ST-F-001 asserted; mechanism stated. |
| partially-correct | Because of the slope and they are by the river. | Topography named without direction; nearness given. |
| incorrect | The places with more houses flooded because houses block the water. | Does not use topography. |
| off-topic-or-blank | This photo is really cool. | Not about the question. |
| cannot-tell | Topography. | One word; no direction; the coder cannot tell what the student holds. |

### 22258 (a1p8, open response, follows a1p7)

**Prompt:** Explain why, or why not, these same areas are likely to flood in the future.

Rubric version: C0b-1. **C0b change:** The prediction (P1) may be implied: a reason that only makes sense as a yes (the land has not changed, the areas are still low or flat) counts as stating that the areas will flood again, and the paired yes/no 22257 is supplied. That the land or the areas do not change counts as the topography reason (P3 satisfies P2). The draft sent these answers to partially-correct for not restating the yes.

- Teacher Edition, exemplar: These same areas are likely to flood again because they are close to the river. In addition, they are low areas which means water from higher elevations will flow into these areas.
- Context: a1p8. Follows the yes/no 22257 ("Is it likely that the same areas will flood again in the next heavy rainstorm?", key: Yes). The page says topography changes very little over time.
- Coded: The whole answer text.
- Paired with: 22257 (the yes/no this answer explains (key Yes))

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-001**: The areas next to the river and lower than it are the ones that flood. | A1 map (direct: TE exemplar: close to the river and low, so water from higher ground flows there) | Says the areas will flood again because they are low, flat or next to the river, or because water from higher ground flows into them. | Says the low areas by the river are no more likely to flood than anywhere else. |
| **ST-F-037**: A 500-year flood has a small chance of happening every year, so two can come close together. | C0 (not in A1's map for this question; the answer can plainly state it) | Says that because these areas have flooded before, they are likely to flood again (a flood is a likelihood, it can happen again soon), or that floods there are not "used up". | Says that because they just flooded, they will not flood again for a long time, or only after a set number of years. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-R-event-due | ST-F-039 | A big flood just happened, so another cannot happen soon; or floods are rare and random so these areas are not likely to flood again. |
| MC-F-100yr-schedule | ST-F-038 | Floods come on a schedule (once every so many years), so the next one is far off. |

Correctness:

- `correct`: Says they are likely to flood again AND gives a topography reason (low, flat, near the river; the land does not change). C0b: the yes may be implied by the reason (see P1); "the land does not change" is a topography reason.
- `partially-correct`: Says likely again with a reason that is only the past ("they flooded before") or only rain; or gives the topography reason but leaves the prediction hedged or unstated.
- `incorrect`: Says they are not likely to flood again, or gives a schedule or "already happened" reason.
- `off-topic-or-blank`: Set by response_status, or not about whether these areas flood again.
- `cannot-tell`: States a yes or no with a reason the coder cannot read either way.

Completeness: P1 states whether the areas are likely to flood again (stated, or implied by a reason that only makes sense as a yes or no; the paired 22257 choice is supplied) (required); P2 gives a topography reason (low, flat, near the river; or that the land or the areas stay the same) (required); P3 notes the land changes little over time.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: land-shape, rain-amount. Reasoning expected (A1): explain-cause.

- Field `flood_again` (one of yes, no, depends, not-stated): The prediction the text states (not copied from 22257).
- CT evidence: CT-4.1/E2 when Draws a specific prediction for these areas from the general topography idea.; CT-4.2/E5 when Explicitly rejects the "it already happened, so not soon" reasoning.; SR-S4/E5 when Reasons about change or no change over time (land stays the same; floods recur).

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Yes, they are still low and right next to the river and the land will not change, so the next big storm will flood them again. | P1, P2, P3; ST-F-001 asserted; ST-F-037 not-addressed. |
| partially-correct | Yes because they already flooded once so it can happen again. | Past only, no topography; ST-F-037 asserted. |
| incorrect | No, a flood that big only happens every hundred years so it will not be back for a long time. | MC-F-100yr-schedule shown; ST-F-037 denied. |
| off-topic-or-blank | I hope nobody got hurt. | Not about the question. |
| cannot-tell | Maybe because of that. | No referent for the reason. |

### 22268 (a2p1, open response, same-page a2p1)

**Prompt:** From the investigations you conducted with the model, how do the Amount of Rain and Storm Duration affect the likelihood that people in the Silverton area will experience flooding?

Rubric version: C1-pilot-2. **C0b change:** Wording that the two factors combine, act together or multiply, with no statement that one factor alone is not enough, is now placed: partially-correct (relation_form additive). An answer that puts a third factor (the starting water level) in place of the two asked about is incorrect. Saying that either factor alone, if large enough, makes a flood is the misconception (incorrect); saying that either factor alone raises the likelihood is additive (partially-correct).

- Teacher Edition, exemplar: From the investigations in the model, I found that the Storm Duration and Amount of Rain are connected in the way that they affect the risk of flooding to people in the Silverton area. Heavy rain does not cause flooding unless it continues for a medium to long Storm Duration, and a long Storm Duration doesn't cause flooding if there is only a light rain falling. It takes a combination of amount and duration of rain to increase the risk of flooding in Silverton.
- Context: a2p1. After the student's own runs varying rain amount and storm duration (water level held at medium). Teacher Edition exemplar: the two are connected; heavy rain does not flood unless the storm lasts medium to long, and a long storm does not flood with light rain; it takes a combination. The summary-table guide adds: light rain never resulted in a flood.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silverton; medium starting water level; rain amount and storm duration chosen by the student.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-008**: How much rain and how long it rains work together to decide how big the flood is. | A1 map (direct: TE exemplar: it takes a combination of amount and duration) | Says both the amount of rain and the storm duration affect flooding (both named as mattering), in any form: together, combined, more and longer means more flooding, one needs the other. | Says only one of them matters, or that one of them has no effect. |
| **ST-F-007**: To see what the rain does, I should change only one setting at a time. | A1 map (loose: an answer may describe how the runs were controlled) | Describes changing one setting at a time to find out. | not applicable here. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-heavy-rain-always-floods | ST-F-005 | Heavy rain floods whatever the duration. |
| MC-F-long-storm-always-floods | ST-F-006 | A long storm floods even with light rain. |

Correctness:

- `correct`: Both factors raise the likelihood of flooding AND the answer says they depend on each other (one alone is not enough; heavy-but-short or light-but-long does not flood; it takes both). C0b: the dependence must be stated (one alone is not enough, or a heavy-but-short or light-but-long case that does not flood); "combined" alone is not enough.
- `partially-correct`: Both factors named as raising flooding, but independently ("more rain and longer storms mean more floods"); or one factor's effect described correctly and the other not mentioned. C0b: includes "combined", "together" or "multiplied" wording that never says one factor alone is not enough (relation_form additive), and either factor alone said to raise the likelihood.
- `incorrect`: One factor alone decides (shows either misconception); a factor has the wrong direction (more rain, less flooding); or neither matters. C0b: also either factor alone said to be enough for a flood, and answers that put another factor (the starting water level) in place of the two asked about.
- `off-topic-or-blank`: Set by response_status, or not about rain and duration.
- `cannot-tell`: Names both with no direction or relation ("they both affect it in different ways").

Completeness: P1 effect of the amount of rain (required); P2 effect of the storm duration (required); P3 how the two depend on each other (required); P4 refers to people or likelihood in Silverton (the prompt's frame).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. C1-pilot-2: a general statement of when floods happen (if, when, the more ... the more) is not a reported observation even though it sums up the student's runs; a past-tense report of one particular run or setting (the heavy short storm did not flood) is (reports_observation yes, derived cites-own-run; two settings set side by side by their outcomes: compares_conditions, derived cites-comparison). The town named only as the setting is not the factor map-or-time-period. Single cause for several factors: yes when the answer explains flooding by only one of rain amount and storm duration, although the page and the prompt vary both.. Factors expected: rain-amount, storm-length. Reasoning expected (A1): explain-cause, compare-runs.

- Field `relation_form` (one of interaction, additive, one-factor, no-relation-stated): interaction: says the two depend on each other (one alone is not enough). additive: both increase flooding, said independently. one-factor: only one named as mattering. no-relation-stated: neither relation is stated.
- CT evidence: SR-S3/E5 when relation_form is interaction.; SR-S2/E5 when Reports outcomes under two or more storms.; CT-2.1/E5 when Brings several runs together into one statement.; CT-3.2/E5 when Rests on the runs ("when I ran...").

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | You need both. When I did heavy rain but short it did not flood and light rain for a long time did not either, it only floods when there is a lot of rain for long enough. | P1 to P3; relation_form interaction; cites-comparison. |
| partially-correct | The more rain and the longer it rains the more it floods. | Additive; no dependence stated. |
| incorrect | Only the amount of rain matters, heavy rain floods it every time. | One factor; MC-F-heavy-rain-always-floods; ST-F-008 denied. |
| off-topic-or-blank | lol | joke-or-refusal. |
| cannot-tell | They both affect it in their own ways. | No direction or relation. |

### 22269 (a2p1, open response, same-page a2p1)

**Prompt:** Set the amount of rain to heavy and starting water level to medium . Don’t change these! Experiment with different “storm durations” Under which storm duration does heavy rain not lead to flooding?

Rubric version: C0-draft-1.

- Teacher Edition, exemplar: Heavy rain with a short duration does not produce flooding.
- Context: a2p1, the only placement where the student chooses the storm. This prompt holds heavy rain and a medium starting water level and asks the student to vary the storm duration (short, medium, long; Very Long is not offered on a2p1). Teacher Edition: heavy rain with a short duration does not flood.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silverton; heavy rain; medium starting water level; storm duration varied (short, medium, long).

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-008**: How much rain and how long it rains work together to decide how big the flood is. | A1 map (direct: heavy rain does not flood when the storm is short: amount and length act together) | Names the short storm as the one where heavy rain does not flood, or otherwise says heavy rain needs a long enough storm to flood (amount alone does not decide). In this question's frame the one word "short" asserts it. | Says heavy rain floods at every duration, or that duration makes no difference. |
| **ST-F-007**: To see what the rain does, I should change only one setting at a time. | A1 map (partial: the prompt holds rain and water level fixed and varies duration (control of variables done for the student)) | Describes keeping the rain (and water level) the same and changing only the duration as how the answer was found. | not applicable here. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-heavy-rain-always-floods | ST-F-005 | Says no duration avoids flooding with heavy rain ("it always floods", "none"). |

Correctness:

- `correct`: Names short as the (only) duration that does not flood.
- `partially-correct`: Names short together with another duration (medium or long) as not flooding.
- `incorrect`: Names only medium or long; names Very Long (not offered here); or says every duration floods.
- `off-topic-or-blank`: Set by response_status, or not about storm duration.
- `cannot-tell`: Names a duration ambiguously ("the smallest one" with no scale; "the first one").

Completeness: P1 names a duration (required); P2 reports what happened at the other durations; P3 cites a reading (acres, the graph, no flooding shown).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: storm-length, rain-amount. Reasoning expected (A1): compare-runs, observe-report.

- Field `durations_named_as_not_flooding` (many of short, medium, long, very-long, none-all-flood): Every duration the text names as one where heavy rain does not flood; none-all-flood when it says every duration floods.
- CT evidence: SR-S2/E5 when Reports outcomes for two or more durations (reasoning across conditions).; CT-3.2/E5 when The answer rests on what the runs showed (a reading, the graph).

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Short. With a short storm the graph stayed at zero acres, but medium and long both flooded. | P1, P2, P3; cites-comparison; ST-F-008 asserted. |
| partially-correct | Short and medium. | Short plus a duration that floods (Teacher Edition: medium to long floods). |
| incorrect | None of them, heavy rain always floods the town. | MC-F-heavy-rain-always-floods; ST-F-008 denied. |
| off-topic-or-blank | Set the amount of rain to heavy and starting water level to medium. | copied-prompt. |
| cannot-tell | The first one. | Which duration "first" means is unknown. |

### 22295 (a2p6, open response, same-page a2p6)

**Prompt:** Use the snapshot to explain your answer to Question 21.

Rubric version: C1-pilot-2. **C0b change:** Correctness now reads the area from the paired choice 22300 when the text names none. Two cases the draft did not place: gauge 1 with any reason is incorrect (the undeveloped area holds nothing to damage); gauge 2 without both kinds of reason is incorrect. The shared risk_basis rules (conditional flooding is not a flooding reason; damage alone is not a population reason) apply.

- Teacher Edition, exemplar: The area with the most risk of flood damage is definitely around Gauge 3. This is an area where people live. Homes and roads will be flooded. Also, the General Store is right next to the river and is going to flood! People may be trapped in their homes or unable to get to the store. If the starting water table was lower, the store is less likely to flood.
- Context: a2p6. Explains the choice made in 22300 ("Question 21": which area is at the highest risk of flood damage at a medium starting water level, considering likelihood and damage; key: near the edge of Silverton, gauge 3) using the student's snapshot. The page prescribes heavy rain, medium storm, three runs at low, medium and high water level, and the three gauges.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silverton; heavy rain, medium storm; starting water level low, medium, high; gauges 1 to 3.
- Paired with: 22300 (the risk choice explained (key: gauge 3, the town)); 22301 (the snapshot and its description)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-013**: Risk is higher where a flood is likely and there is more to lose. | A1 map (direct: TE exemplar: gauge 3 is where people live, so the most to lose) | Justifies the risk by BOTH the place flooding (or being likely to flood) AND people or property being there. | Says it does not matter whether people live there, or that it does not matter whether it floods, for judging risk. |
| **ST-F-022**: A flood at the hospital would hurt more people than a flood in an empty field. | A1 map (partial: homes, roads, the store) | Says flooding where people, homes, roads or the store are does more harm than flooding empty or undeveloped land. | Says flooding the undeveloped area is just as harmful as flooding the town. |
| **ST-F-011**: When the water table starts high, even a smaller storm can flood the land. | A1 map (loose: TE exemplar adds a lower water table would spare the store) | Names the starting water level or water table as part of why the place floods (or would flood less if lower). | Says the starting water level made no difference to the flooding. |
| **PROV-C8** (provisional, proposal-not-approved): Reading a gauge: a river level (stage) or discharge above normal, or water over the bank in a gauge's cross-section, means flooding there. | C0 (not in A1's map for this question; the answer can plainly state it) | Reads a gauge: water above the bank, above normal or high in the cross-section at a gauge means flooding there. | Reads a gauge the opposite way (water over the bank means no flooding). |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-R-risk-is-flood-size-only | ST-F-012 | The reason is only that the area floods the most or the water is highest there, with nothing about people or property (often with gauge 1). |
| MC-R-risk-is-people-only | ST-F-016 | The reason is only that people live there, with nothing about whether or how much it floods. |

Correctness (C0b: when the text names no area, time or option, read it as explaining the paired choice supplied with it; when the text names a different one from the paired choice, code what the text says and add other_idea_note "contradicts paired choice".):

- `correct`: Explains gauge 3 (the town) with both a flooding reason (the snapshot or gauge shows water at or over the bank there) and a people-or-property reason.
- `partially-correct`: Gauge 3 with only one of the two reasons; or gauge 2 (the farm) justified by both flooding and property. C0b: damage stated only as conditional on a flood is a people-or-property reason only (risk_basis rule b).
- `incorrect`: Gauge 1 justified by flood size alone; "no risk anywhere"; or a reason that contradicts the choice. C0b: gauge 1 with any reason (the undeveloped area holds nothing to damage); gauge 2 with fewer than both kinds of reason.
- `off-topic-or-blank`: Set by response_status, or not about the risk choice.
- `cannot-tell`: The area meant cannot be identified and the reason is vague.

Completeness: P1 names the area (or gauge) chosen (required); P2 a flooding or likelihood reason (required); P3 a people-or-property reason (required); P4 refers to the snapshot or a gauge reading (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. C1-pilot-2: the snapshot, the graph and the gauges on this page are the student's own simulation (names_source simulation). An area's or gauge's water stated as a fact (it rose highest, it went over the bank) is a reported observation whether or not the snapshot is named. Comparing gauges within one run is not compares_conditions (derived cites-own-run); comparing runs at different water levels is (derived cites-comparison). A reason about what is there (homes, buildings to damage) is not a mechanism. Single cause for several factors: not applicable. Factors expected: people-and-property, water-table, land-shape. Reasoning expected (A1): judge-risk, explain-cause.

- Field `risk_basis` (one of population-only, exposure-or-extent-based, both, neither-or-other, cannot-tell): What the risk judgement rests on. population-only: only who or what is there (more people, homes, buildings, hospital, airport, things to lose), with nothing about how likely, how big or how long the flood is. exposure-or-extent-based: only the flood itself (the place floods, more acres, floods longer, more likely, lower ground, less permeable ground), nothing about who is there. both: at least one reason of each kind. neither-or-other: a reason of neither kind. cannot-tell: the coder cannot place the reason. Buildings or homes named only as things that get damaged or hold people count as population; named as pavement or surfaces that stop water soaking in they count as exposure-or-extent. Rules added by C0b (development sample, 2026-12-05), because real answers fell between the values: (a) only reasons about the area or time CHOSEN count (an answer that weighs another place as flooding more but this one as having more to lose has a population reason only for the chosen place); (b) a flooding reason says the place floods, is likely to flood, or that water reaches it; a conditional statement of damage in case of a flood is not a flooding reason; (c) damage, danger or harm named without saying who or what is there is not a population reason, and people counted as affected only because a bigger area floods is an extent reason; (d) technical vocabulary for people or property at stake (the hazard-science sense of exposure, valuables or communities in the flood's path) is a population reason.
- Field `area_named_in_text` (one of gauge-1, gauge-2, gauge-3, several, none-stated): The area the text names (undeveloped = gauge 1, farm = gauge 2, town or Silverton = gauge 3).
- CT evidence: CT-2.1/E5 when Combines the flooding evidence with what is at stake.; CT-3.2/E4 when Cites the snapshot or a gauge reading.; SR-S1/E5 when Names places (gauges, the town, the farm).
- **Authoring flag (owner):** question-mark URL keys on a2p6 (A1 section 4, item 1; also the line break, item 2). If Concord's page did not apply `?rainStrength`, `?veryLongStorm` and `?view3d`, the student's runs used default rain strengths and the gauge outcomes at medium may differ from the Teacher Edition. Correctness is coded against the Teacher Edition; run_dependent is true so D1 checks the student's own runs (B0 settles which reading held).

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Gauge 3, my snapshot shows the water going over the bank by the town, and that is where the houses and the store are, so people would lose the most there. | P1 to P4; risk_basis both; ST-F-013 and ST-F-022 asserted; PROV-C8 asserted. |
| partially-correct | Gauge 3 because that is where people live. | People only; MC-R-risk-is-people-only shown. |
| incorrect | Gauge 1 because the water got the highest there. | Flood size only, on the undeveloped area; MC-R-risk-is-flood-size-only. |
| off-topic-or-blank | Use the snapshot to explain your answer. | copied-prompt. (Note: "see snapshot" alone would be refers-elsewhere, coded cannot-tell.) |
| cannot-tell | It is the worst one because of that. | No area and no readable reason. |

### 22305 (a2p7, open response, follows a2p6)

**Prompt:** Why or why not?

Rubric version: C0b-1. **C0b change:** On this likelihood question "could", "possible", "a chance" or "likely" are the claim's own modal (SCHEME section 3), not a hedge: a yes stated that way with a good reason is correct; the draft's "a hedged yes with a good reason" is removed from partially-correct. A recurring pattern is placed: the answer gives the annual-probability meaning and treats floods as independent, so recent floods make another neither more nor less likely; that is partially-correct (right about the name, misses that four floods in 27 years signal changed conditions), as is the definition alone.

- Teacher Edition, exemplar: Students' answers will vary. Exemplar answers will show evidence of students using their learning from this module to explain their reasoning for the predictions they made.
- Context: a2p7, the Turkey River case (four 500-year floods in 27 years). Explains the yes/no of 22304 ("another 500-year flood soon?", key Yes; Teacher Edition: based on the data there is no reason to think the trend will end soon). The page says the student has seen how precipitation, topography and the water table influence flooding.
- Coded: The whole answer text.
- Paired with: 22304 (the yes/no this answer explains (key Yes)); 22303 (causes chosen (rain, water table keyed))

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-037**: A 500-year flood has a small chance of happening every year, so two can come close together. | C0 | Says another big flood can or is likely to come soon because the name is a likelihood not a schedule, because several came close together recently, or because conditions have changed (the trend will continue). | Says a 500-year flood happens only once in 500 years (or so many have happened that the next is far off), so not soon. |
| **ST-F-026**: A heavier storm from a warmer climate can make floods bigger and longer. | A1 map (loose: a reason may name heavier rain) | Gives more or heavier rain (or a changing climate) as a reason another big flood is likely. | Says changes in rain have nothing to do with how often big floods come. |
| **ST-F-011**: When the water table starts high, even a smaller storm can flood the land. | A1 map (loose: or a high water table) | Gives a high water table or already-wet ground as a reason. | Says the water table does not matter. |
| **ST-F-034**: When the ground is already full of water, new rain cannot soak in, so it floods the land. | C0 (not in A1's map for this question; the answer can plainly state it) | Says the ground is full or saturated so it cannot soak up more rain, making floods likelier. | Says wet ground soaks up more water and so prevents floods. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-100yr-schedule | ST-F-038 | A 500-year flood comes once every 500 years on a schedule. |
| MC-R-event-due | ST-F-039 | So many floods just happened that the streak must end; or a flood is not due for a long time. |

Correctness:

- `correct`: Yes (or likely) with a reason from the recent record (they keep happening; the trend continues) or a changed condition (more rain, high water table, development, climate). C0b: a yes stated as a possibility or a chance counts as yes here (a likelihood is the claim itself).
- `partially-correct`: Yes with no reason or only a vague one ("floods happen"); No with a reason that is not about a schedule (levees or repairs will prevent it); C0b: the independence answer (the name read as a fixed small chance each year, with recent floods treated as making another neither more nor less likely) and the definition of the term alone.
- `incorrect`: No with schedule or "not due" reasoning; or a reason that contradicts the yes.
- `off-topic-or-blank`: Set by response_status, or not about whether another flood is likely.
- `cannot-tell`: Neither the prediction nor the reason can be read.

Completeness: P1 states a prediction (yes, no, maybe) (required); P2 gives a reason (required); P3 the reason names a flood factor or the flood record.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: rain-amount, water-table, climate. Reasoning expected (A1): predict, explain-cause.

- Field `prediction` (one of yes, no, depends, not-stated): The prediction the text states.
- CT evidence: CT-4.2/E5 when Rejects or avoids the schedule reading explicitly (the name does not mean once in 500 years).; CT-3.2/E5 when Rests on the record of floods (data) rather than feeling.; SR-S4/E5 when Reasons about a trend over time.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Yes. It has already happened four times in a short time, so "500 year" is just how likely it is, not a timetable, and it is raining more there now. | ST-F-037 and ST-F-026 asserted. |
| partially-correct | Yes because floods happen a lot. | Vague reason. |
| incorrect | No, it is a 500 year flood so it will not come again until 500 years from now. | MC-F-100yr-schedule; ST-F-037 denied. |
| off-topic-or-blank | My grandma lives near a river. | Substantive but about something else; also flag_personal_info yes. |
| cannot-tell | Because of the thing we learned. | Unreadable reason, no prediction. |

### 22326 (a3p4, open response, same-page a3p4)

**Prompt:** During the flood in Silver City, what happens along Route 8 shown in the bottom right corner of the map? How does this affect people throughout the whole Silver City region?

Rubric version: C0b-1. **C0b change:** The boundary between a road's own users and the region is now drawn: an effect limited to people using the road itself, with no place or service that people cannot reach, is partially-correct; correct needs an effect beyond the road itself (getting in or out of the city, reaching services, emergency access, travel across the region).

- Teacher Edition, exemplar: Route 8 becomes completely blocked by water during the flood. The homes and businesses in this area will likely be flooded. In addition, people cannot drive on this road to get into or out of the town--if they do the flood waters could sweep them away. Finally, people may be cut off from the places they need to go (airport, hospital, etc.).
- Context: a3p4. Silver City run (heavy, long, high). Route 8 is in the bottom right corner of the map. Teacher Edition: Route 8 is blocked by water; homes and businesses there flood; people cannot drive in or out; people across the region may be cut off from the airport, hospital and other places.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver City; heavy rain, long storm, high starting water level.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-033**: A flood can affect people whose buildings stay dry, by cutting off the roads they need. | C0 | Says the flooded road affects people beyond the flooded spot: people across the region cannot get in, out or to places they need (hospital, airport, work, stores, school), supplies or help cannot arrive. | Says only people living on or beside Route 8 are affected, or that the rest of the region is fine. |
| **ST-F-022**: A flood at the hospital would hurt more people than a flood in an empty field. | A1 map (partial: who is hurt by a road being cut) | Ties how bad it is to who or what depends on the road (many people, the hospital, the airport). | Says it makes no difference who or what is cut off. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-only-flooded-places-affected | ST-F-017 | Only the people whose homes or buildings on Route 8 are under water are affected. |

Correctness:

- `correct`: Says Route 8 floods or is blocked AND describes an effect on people beyond the flooded spot (access, travel, services, evacuation).
- `partially-correct`: Only one of the two: the road floods with no wider effect, or a wider effect without saying what happens to the road; or effects limited to people near the road. C0b: an effect limited to the road's own users, with no place or service that people cannot reach, counts as no wider effect.
- `incorrect`: Says the road stays dry with no effect, or that nobody beyond the flooded area is affected.
- `off-topic-or-blank`: Set by response_status, or not about Route 8.
- `cannot-tell`: The coder cannot tell what is said to happen to the road or to whom.

Completeness: P1 what happens to Route 8 (required); P2 effect on people across the region (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: people-and-property. Reasoning expected (A1): observe-report, explain-consequence.

- Field `route8_state` (one of flooded-or-blocked, not-flooded, not-stated): What the text says happened to Route 8 in the run.
- CT evidence: SR-S1/E5 when Reasons across places in the region (space).; CT-2.1/E5 when Connects the map observation to consequences for people elsewhere.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Route 8 goes under water so nobody can drive on it, which means people in the rest of the city cannot get to the airport or hospital on that side. | P1 and P2; ST-F-033 asserted. |
| partially-correct | The road floods. | P1 only. |
| incorrect | Only the houses right on Route 8 get hurt, everybody else is fine. | MC-F-only-flooded-places-affected; ST-F-033 denied. |
| off-topic-or-blank | I do not like floods. | Not about the question. |
| cannot-tell | It goes bad for them. | No road state, no clear who. |

### 22327 (a3p4, open response, same-page a3p4)

**Prompt:** Explain your answer to the previous question. Consider both changes in the likelihood of flooding and the people/properties resulting from urbanization.

Rubric version: C1-pilot-2. **C0b change:** Correctness reads the time period from the paired choice 22325 when the text names none (a text that argues for now under a choice of the past is incorrect, as the choice is). The shared risk_basis rules decide most real answers here: damage or danger named without who or what is there, and more people affected only because more area floods, are exposure-or-extent reasons; technical words for people or property at stake are population reasons.

- Teacher Edition, exemplar: Silver City is more urbanized than Silverton. There is a hospital and an airport in Silver City plus many more homes and impervious surfaces.
- Context: a3p4. Explains 22325 ("Question 14": which time would people be at greater risk of flood damage; key: Silver City now). The student compared a given snapshot of Silverton (past) with their own Silver City run (heavy, long, high). The prompt asks for both the change in likelihood of flooding and the people/properties resulting from urbanization. The Teacher Edition explanation of 22325 is population-only; its exemplar for this question names a hospital, an airport, more homes and impervious surfaces.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver City; heavy rain, long storm, high starting water level; compared with the given Silverton snapshot.
- Paired with: 22325 (the choice explained (key: Silver City now)); 22323 (duration comparison); 22324 (area comparison)
- **M2:** M2, owner ruling 2026-12-05 (plan 015, "Owner's answers after unit A1"): a population-only justification is coded as the misconception (MC-R-risk-is-people-only, ST-F-016's rival idea). The descriptive field m2_justification_basis is kept so the ruling can be changed later without recoding. The owner wants the counts monitored ("we'll monitor how that progresses through our framework in case we need to change it later"): C1 reports the count of each m2_justification_basis value for this question.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-013**: Risk is higher where a flood is likely and there is more to lose. | A1 map (direct: the prompt asks for likelihood and people/property together) | Says Silver City is at greater risk because BOTH flooding is bigger or likelier AND there are more people or property. | Says one of the two does not matter for risk (for example "the flooding is the same, so the risk is only about people"). |
| **ST-F-014**: Building on farmland and paving it can make floods bigger. | A1 map (direct: likelihood rises with urbanisation) | Says the development (buildings, roads, pavement, less farmland, impervious or less permeable ground) makes Silver City flood more, bigger or more often. | Says development does not change how much it floods, or that the flood is the same in both. |
| **ST-F-035**: Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | C0 (not in A1's map for this question; the answer can plainly state it) | Gives the runoff mechanism: pavement, roads or buildings stop rain soaking in, so water stays on the surface or runs off. | Says pavement soaks up water as well as fields do. |
| **PROV-C9** (provisional, proposal-not-approved): Duration as an outcome: the same storm floods for longer on the developed (present) or future map. | C0 | Says the flood lasts longer now (code duration here, not under ST-F-014). | Says the flood lasts less long now or the same time. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-R-risk-is-people-only | ST-F-016 | OWNER RULING M2 (2026-12-05): shown exactly when m2_justification_basis is population-only. The answer justifies greater risk only by more people, homes, buildings or important places, with nothing about the flood being bigger, longer or likelier. |
| MC-F-flood-size-fixed-by-storm | ST-F-015 | Says the same storm makes the same flood on both maps, so only the people differ. |

Correctness (M2 ruled by the owner 2026-12-05: a population-only justification is coded as the misconception (ST-F-016's rival idea).) (C0b: when the text names no area, time or option, read it as explaining the paired choice supplied with it; when the text names a different one from the paired choice, code what the text says and add other_idea_note "contradicts paired choice".):

- `correct`: Silver City now, justified by BOTH a bigger, longer or likelier flood (from the run, the graph, or development and impervious ground) AND more people or property (m2_justification_basis = both).
- `partially-correct`: Silver City now with only one kind of reason: population-only (also code MC-R-risk-is-people-only) or exposure-or-extent-based only. C0b: m2_justification_basis follows the shared rules (a) to (d) of its definition.
- `incorrect`: Says Silverton in the past, the same, or no risk; or says explicitly that the flooding is the same and only the people differ (MC-F-flood-size-fixed-by-storm).
- `off-topic-or-blank`: Set by response_status, or not about the risk comparison.
- `cannot-tell`: The time period meant and the reason cannot be read.
- Alternative reading: If the owner later reverses M2 (population-only accepted as correct per the module's key), recompute without recoding: m2_justification_basis = population-only with Silver City chosen becomes correct, and MC-R-risk-is-people-only is dropped for those answers. Nothing else changes.

Completeness: P1 which time is at greater risk (C1-pilot-2: named in the text: now, today, present, currently, past, before, back then, used to, Silver City, Silverton, the old or new map; never supplied by the paired choice 22325) (required); P2 the change in likelihood or size of flooding (required); P3 the change in people or property (required); P4 what caused the flooding change (development, permeability).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. C1-pilot-2: the Silverton (past) snapshot is given material (names_source given-material when named); the Silver City run and its map, graph and layers are the student's own simulation, and a bare "the map" is the simulation. The own run set against the given Silverton snapshot (or numbers from both), by what flooded, is compares_conditions (derived cites-comparison). Features of the two maps without an outcome (more buildings now) are not an observation. Naming development or pavement as the cause, without saying the water cannot soak in or runs off, is not a mechanism. Single cause for several factors: not applicable. Factors expected: ground-cover, people-and-property, map-or-time-period. Reasoning expected (A1): judge-risk, explain-cause.

- Field `m2_justification_basis` (one of population-only, exposure-or-extent-based, both, neither-or-other, cannot-tell): What the risk judgement rests on. population-only: only who or what is there (more people, homes, buildings, hospital, airport, things to lose), with nothing about how likely, how big or how long the flood is. exposure-or-extent-based: only the flood itself (the place floods, more acres, floods longer, more likely, lower ground, less permeable ground), nothing about who is there. both: at least one reason of each kind. neither-or-other: a reason of neither kind. cannot-tell: the coder cannot place the reason. Buildings or homes named only as things that get damaged or hold people count as population; named as pavement or surfaces that stop water soaking in they count as exposure-or-extent. Rules added by C0b (development sample, 2026-12-05), because real answers fell between the values: (a) only reasons about the area or time CHOSEN count (an answer that weighs another place as flooding more but this one as having more to lose has a population reason only for the chosen place); (b) a flooding reason says the place floods, is likely to flood, or that water reaches it; a conditional statement of damage in case of a flood is not a flooding reason; (c) damage, danger or harm named without saying who or what is there is not a population reason, and people counted as affected only because a bigger area floods is an extent reason; (d) technical vocabulary for people or property at stake (the hazard-science sense of exposure, valuables or communities in the flood's path) is a population reason. The owner asked that the counts of each value be monitored (plan 015, Owner's answers after unit A1): C1 reports them per question so the M2 ruling can be revisited.
- CT evidence: CT-2.1/E5 when Brings likelihood and consequence together (basis both).; CT-3.2/E4 when Cites the run or graph (acres, days).; SR-S2/E5 when Reasons across the two maps as conditions.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Silver City, because all the new roads and buildings mean the rain cannot soak in so more land flooded in my run than in the old picture, and there are way more homes and a hospital there now to get damaged. | Basis both; ST-F-013, ST-F-014, ST-F-035 asserted; cites-comparison. |
| partially-correct | Silver City now because there are a lot more people living there. | Population-only (M2 ruling): MC-R-risk-is-people-only shown. |
| incorrect | The flood is the same size both times, the only difference is there are more people now. | MC-F-flood-size-fixed-by-storm; ST-F-014 denied. |
| off-topic-or-blank | Consider both changes in the likelihood of flooding. | copied-prompt. |
| cannot-tell | Because it is different now. | No time named, no readable reason. |

### 22329 (a3p4, open response, same-page a3p4)

**Prompt:** Using evidence from the model, explain why you are certain or uncertain about the greater risk time period that you chose.

Rubric version: C0b-1. **C0b change:** The certainty may come from the paired rating 22328 when the text states none. A general statement that risk or forecasts are uncertain, naming no limit of the model and no evidence, is now placed: incorrect when it is the only reason (it does not use the model), with certainty_reason_kinds general-uncertainty. Two new reason kinds (general-knowledge, general-uncertainty).

- Teacher Edition, exemplar: Answers will vary. Students may start to wonder if parks or green spaces could be making a difference in parts of Silver City today. Here is a sample student response: "Over time the area was urbanized and there are now more paved areas that do not allow water to flow through, leading to more floods."
- Context: a3p4. Follows the certainty rating 22328 about the greater-risk time period. Asks for evidence from the model. Teacher Edition: answers vary; students may wonder whether parks or green spaces make a difference; its sample ties certainty to more paved areas causing more floods.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver City; heavy, long, high; compared with the given Silverton snapshot.
- Paired with: 22328 (certainty rating (no key)); 22325 (the time period chosen)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-018**: I can say how sure I am and then explain why using what the model showed. | A1 map (direct: explain certainty with evidence from the model) | The answer gives (or plainly implies) how sure the student is AND explains it with something the model showed (more acres, a longer flood, the map, the permeability layer). | not applicable here (a practice; it has no stated opposite in this question). |
| **ST-F-025**: I can be fairly sure about what the model shows and still not sure about a real flood. | A1 map (partial: the TE exemplar: students may wonder whether parks or green space change it (what the model does and does not settle)) | Separates confidence in what the model showed from confidence about a real flood (the model leaves things out; real life could differ; parks or green space might change it). | Says the model shows exactly what would happen in real life. |
| **ST-F-035**: Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | C0 (not in A1's map for this question; the answer can plainly state it) | Gives the runoff mechanism (paved areas do not let water soak in) as the reason for being sure. | Says paving does not change how water soaks in. |
| **PROV-C6** (provisional, proposal-not-approved): A permeable buffer (green space, a park) between the river and the city lowers flood damage. | C0 (not in A1's map for this question; the answer can plainly state it) | Says parks or green space between the river and the city would lower flooding or damage (marked: proposal-not-approved). | Says green space makes no difference. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-R-wait-for-certainty | ST-F-024 | Says that because one cannot be sure, nothing can be decided or done. |

Correctness (C0b: when the text names no area, time or option, read it as explaining the paired choice supplied with it; when the text names a different one from the paired choice, code what the text says and add other_idea_note "contradicts paired choice".):

- `correct`: States (or plainly implies) a certainty and explains it with specific model evidence (more acres or days on the graph, more flooded area on the map, more development or less permeability shown), or with a named limit of the model.
- `partially-correct`: Refers to the model only vaguely ("the model showed it"); or explains with reasoning (more people, more pavement) but no model evidence.
- `incorrect`: Personal reasons only ("I just know", "it makes sense"), or misreads the model (says Silverton flooded more). C0b: also a general statement that risk or the future is uncertain, naming no limit of the model and no evidence, as the only reason (general-uncertainty).
- `off-topic-or-blank`: Set by response_status, or not about certainty or the risk choice.
- `cannot-tell`: Neither the certainty nor its reason can be read.

Completeness: P1 a certainty level (required); P2 model evidence (required); P3 a limit or open question.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: ground-cover, map-or-time-period, people-and-property. Reasoning expected (A1): rate-certainty, explain-cause.

- Field `certainty_stated` (one of certain, uncertain, mixed, not-stated): The certainty the text states (the paired rating is supplied separately and is not copied here). "mixed": sure of one part, unsure of another.
- Field `certainty_reason_kinds` (many of model-evidence, given-material-evidence, personal, structural, metrical, temporal, translational, general-knowledge, general-uncertainty, none-given): What the certainty rests on, using the uncertainty types of the teacher guide "Teaching Uncertainty and Risk" (docs/inputs/teacher/flooding-model/gdoc-1IIZ0...): model-evidence (what a run showed); given-material-evidence (photos, maps, page text); personal ("I just know", a feeling, own experience); structural (the model leaves things out or is simpler than real life); metrical (reading or measuring was hard or rough); temporal (the future may differ from the past, things change); translational (people may act differently, communicating it). Added by C0b (development sample, 2026-12-05): general-knowledge (what the student knows about floods or levees in general, not from this model or page: levees have a design capacity, levees can fail, how rain behaves); general-uncertainty (forecasts, weather or risk are uncertain in general, naming no limit of the model and no evidence). none-given when no reason is stated.
- CT evidence: CT-2.2/E5 when Weighs how strong the model evidence is.; SR-S6/E5 when ST-F-025 asserted (a named limit of the model).; CT-1.1/E5 when Poses a question that would close a gap (would parks change it?).; CT-3.2/E4 when Cites a specific model reading.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Pretty sure, because in the model Silver City flooded a lot more acres than the Silverton picture, but the model does not show things like drains so real life might be a bit different. | certain; model-evidence and structural; ST-F-018 and ST-F-025 asserted. |
| partially-correct | I am certain because there are more roads so more floods. | Reasoning, no model evidence. |
| incorrect | I am sure because I just know it. | Personal only. |
| off-topic-or-blank | Using evidence from the model. | copied-prompt. |
| cannot-tell | Kind of because of the stuff. | Unreadable reason. |

### 22358 (a4p5, open response, same-page a4p5)

**Prompt:** Using the evidence from the snapshot, explain how the location of the levees affected the hospital and the area across the river.

Rubric version: C1-pilot-2. **C0b change:** The link to the levees' location (P3) may be implied: saying the water was kept from the hospital and sent to the other bank ties the effect to the levees being on the hospital's side. An answer that names no area but describes a protective effect is partially-correct (the levees were placed to protect the hospital, so it counts as P1); one that only says the water was redirected is partially-correct (P2).

- Teacher Edition, exemplar: From the snapshot, you can see that the levees blocked water from reaching the hospital. The levees needed to be placed far enough up and down stream to block water or else it could go around and still reach the hospital.
- Context: a4p5. Using the 22360 snapshot, explain how the location of the levees affected the hospital and the area across the river. Teacher Edition: the levees blocked water from the hospital; they must reach far enough up and down stream or water goes around them.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver City; heavy, long, high; levees placed by the student to protect the hospital.
- Paired with: 22360 (the snapshot and its description)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-019**: A levee can keep water away from the place it protects. | A1 map (direct: levees blocked water from the hospital) | Says the levees kept water from the hospital (or that levees keep water away from what they protect). | Says levees cannot keep water away. A report that these levees did not protect the hospital is recorded in hospital_outcome_reported, not as a denial. |
| **ST-F-021**: Where I put a levee matters, because water can go around the end of it. | A1 map (direct: TE exemplar: levees must extend far enough up and down stream or water goes around) | Says the location or length of the levees decided the result, or water went around their ends. | Says location does not matter. |
| **ST-F-023**: Protecting one side of the river can push more water onto the other side. | A1 map (direct: the prompt asks about the area across the river) | Says the area across the river got more water or flooded more because of the levees (water was pushed or went to the other side). | Says levees on one side cannot affect the other side. A report that the other side looked the same in this run is recorded in across_river_reported, not as a denial. |
| **ST-F-036**: A levee makes the river bank higher, so the river has to rise more before the land behind it floods. | C0 (not in A1's map for this question; the answer can plainly state it) | Says the levees raise the bank so water stays in the river. | Says the levees do not change how high the water must rise. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-levee-no-side-effect | ST-F-020 | Says or implies in general that levees only help and cannot make anything worse elsewhere. Not coded for a mere report that the other side looked unchanged in this run. |

Correctness:

- `correct`: Addresses BOTH the hospital (protected, or not, because of where the levees were) AND the area across the river (more water or flooding there), linked to the levees' location. C0b: the link may be implied by the water being sent to the other bank.
- `partially-correct`: Addresses only one of the two areas; or both with no link to where the levees were. C0b: also a protective effect with no area named (counts as the hospital, P1), or a redirection with no area named.
- `incorrect`: States an effect the model does not produce by the store's reading (levees on the hospital side lower the water across the river; levees caused the hospital to flood more) or says levees had no effect anywhere.
- `off-topic-or-blank`: Set by response_status, or not about the levees.
- `cannot-tell`: Cannot tell which area or effect is meant.

Completeness: P1 effect at the hospital (required); P2 effect across the river (required); P3 link to the levees' location (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. C1-pilot-2: the snapshot (22360) is of the student's own run with their own levees (names_source simulation when the snapshot, the model, a run or "my levees" is named). What happened at the hospital or across the river, stated as a fact (protected, stayed dry, flooded, got more water), is a reported observation whether or not the snapshot is named (as C0b ruled for 22390). Saying only that the hospital was protected restates the outcome and is not a mechanism; saying the water was held back and went to the other bank is. Text about levees in a real city is off-topic (all support parts off). Single cause for several factors: not applicable. Factors expected: levees, river-flow-upstream. Reasoning expected (A1): explain-cause, compare-runs.

- Field `hospital_outcome_reported` (one of dry-or-protected, partly-flooded, flooded, not-stated): What the text says happened at the hospital.
- Field `across_river_reported` (one of more-water-or-worse, same-or-unaffected, less-water, not-stated): What the text says happened across the river.
- CT evidence: CT-3.1/E5 when Names the downside across the river alongside the benefit at the hospital.; CT-3.2/E4 when Cites the snapshot.; SR-S1/E5 when Reasons about both banks (space).

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | In my snapshot the levees kept the water off the hospital, but because they were on that bank the water spread out more on the other side, which flooded worse. | P1 to P3; ST-F-019 and ST-F-023 asserted. |
| partially-correct | The hospital stayed dry because the levees were right in front of it. | Hospital only. |
| incorrect | The levees protected the hospital and they also made the other side flood less. | An effect the store says the model does not produce. |
| off-topic-or-blank | Levees are made of dirt. | Not about this question. |
| cannot-tell | It changed it a lot on that side. | Which side and which change unknown. |

### 22360 (a4p5, image question, same-page a4p5)

**Prompt:** After placing levees to protect the hospital, run the model. Make sure the Flood Explorer is set for a long storm with heavy rain and a high starting water level. Take a snapshot when the river is at its highest point during the flood. Describe the drawing.

Rubric version: C0b-1. **C0b change:** Text that describes the flood but names neither where the levees are nor what happened at the hospital is now incorrect (it does not describe what was asked); text that describes only water elsewhere (across the river, downstream) is partially-correct.

- Teacher Edition, teacherTip: Students should have levees placed along the east side of the river near the hospital. The water may look like it has flooded the banks at the gauge 3 cross section, but that is a little farther downstream than the hospital.
- Context: a4p5. Image question: the student places levees to protect the hospital, runs heavy, long, high, takes a snapshot at the flood's peak and describes the drawing. Teacher tip: levees go along the east side of the river near the hospital; water at the gauge 3 cross-section is farther downstream than the hospital.
- Coded: The accompanying text only. The drawing (snapshot) is NOT coded.
- Run-dependent: prescribed set-up Silver City; heavy rain, long storm, high starting water level; levees placed by the student near the hospital.
- Paired with: 22358 (explanation using this snapshot)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-019**: A levee can keep water away from the place it protects. | A1 map (direct: the snapshot shows whether the levees kept water from the hospital) | Says the levees kept water away from (protected) the hospital, or that levees keep water out. | Says levees in general cannot keep water away. A report that this placement did not protect the hospital is NOT a denial: record it in hospital_outcome_reported. |
| **ST-F-021**: Where I put a levee matters, because water can go around the end of it. | A1 map (partial: where the levees were placed) | Says where the levees are matters, they must be long enough, or water went around their ends. | Says it does not matter where levees are put. |
| **ST-F-036**: A levee makes the river bank higher, so the river has to rise more before the land behind it floods. | C0 (not in A1's map for this question; the answer can plainly state it) | Says the levees make the bank higher so water stays in the river. | Says levees do not change the height of the bank. |

Correctness:

- `correct`: The text says where the levees are (relative to the hospital or the river) AND what the water did at the hospital at the peak.
- `partially-correct`: Only one of the two. C0b: also water elsewhere only (P3 without P1 or P2).
- `incorrect`: Describes a different task (no levees placed; another moment, such as after the water drained) or contradicts itself. C0b: also text that describes the flood but names neither the levees' place nor the hospital.
- `off-topic-or-blank`: Set by response_status, or text unrelated to the drawing.
- `cannot-tell`: Text such as "here it is" or "the circled part" with nothing describable.

Completeness: P1 levee location (required); P2 outcome at the hospital (required); P3 water elsewhere (across the river, downstream).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees. Reasoning expected (A1): observe-report, design-decide.

- Field `hospital_outcome_reported` (one of dry-or-protected, partly-flooded, flooded, not-stated): What the text says happened at the hospital.
- CT evidence: SR-S1/E5 when Describes places (levee position, hospital, the other bank).

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | I put four levees on the east bank next to the hospital and at the highest point the water stayed on the other side and the hospital was dry. | P1 and P2; hospital_outcome dry; ST-F-019 asserted. |
| partially-correct | My levees are by the hospital. | P1 only. |
| incorrect | This is after the flood went away, everything is dry. | Another moment than the peak. |
| off-topic-or-blank | Take a snapshot when the river is at its highest point. | copied-prompt. |
| cannot-tell | This is it. | Nothing describable. |

### 22361 (a4p6, open response, follows a4p5)

**Prompt:** How might the levees around Valley Park have made the impacts of flooding worse for Fenton?

Rubric version: C0b-1. **C0b change:** A second mechanism occurs often and is physically sound: the levee confines or constricts the river so the water rises higher or flows faster downstream. It now counts as P1 (the levee blocked or contained the water); with Fenton (or downstream) named as getting more or worse flooding it is correct.

- Teacher Edition, exemplar: By building a large levee around Valley Park, the water from the river was contained and had no way to flow into that town. The rising flood waters were blocked by barriers. Because water always flows down river, the water flowed toward Fenton and flooded the town.
- Context: a4p6, no simulation: the Valley Park levee (Meramec River, Missouri) and the 2017 flood in Fenton, downstream. Teacher Edition: the levee contained the water, which had nowhere to go in Valley Park and flowed down river to Fenton.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-030**: A levee that protects one place can mean more water farther down the river. | A1 map (direct: TE exemplar: the levee blocked water, which flowed on to Fenton downstream) | Says the levee kept water out of Valley Park so more of it went on down the river to Fenton (Fenton is downstream; the water had to go somewhere). | Says the levee could not have affected Fenton. |
| **ST-F-023**: Protecting one side of the river can push more water onto the other side. | C0 (not in A1's map for this question; the answer can plainly state it) | Says the levee pushed water onto the other bank or side. | Says a levee on one side cannot affect the other side. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-levee-no-side-effect | ST-F-020 | Rejects the premise: a levee only protects and cannot make another place worse; Fenton flooded only because of the rain. |

Correctness:

- `correct`: Water kept out of Valley Park had to go somewhere and flowed on downstream to Fenton, raising the flood there. C0b: the constriction mechanism (confined channel, water higher or faster) with Fenton or downstream named is correct.
- `partially-correct`: Says the water "went to Fenton" without why (blocked, contained, downstream); or gives the mechanism without saying Fenton got more water.
- `incorrect`: A wrong mechanism (the levee broke onto Fenton, the levee caused more rain) or a rejection of the premise.
- `off-topic-or-blank`: Set by response_status, or not about the two towns.
- `cannot-tell`: Cannot tell what the levee is said to do.

Completeness: P1 the levee blocked or contained water at Valley Park (C0b: or confined or constricted the river so the water rose higher or ran faster) (required); P2 the water went downstream to Fenton (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. The map and flood-extent graphic are cites-given-material; drawing on the a4p5 levee runs is cites-own-run. Single cause for several factors: not applicable. Factors expected: levees, river-flow-upstream. Reasoning expected (A1): explain-cause.

- CT evidence: CT-4.1/E5 when Applies the general idea (water held back goes elsewhere) to these two towns.; CT-3.1/E5 when Recognises a cost of the levee to others.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | The levee stopped the water spreading into Valley Park, so all that water kept going down the river and hit Fenton harder. | P1 and P2; ST-F-030 asserted. |
| partially-correct | More water went to Fenton. | No why. |
| incorrect | Levees cannot make other places worse, Fenton just got more rain. | MC-F-levee-no-side-effect; ST-F-030 denied. |
| off-topic-or-blank | no | Does not address the question. |
| cannot-tell | Because of the red line. | Mechanism unreadable. |

### 22367 (a4p7, open response, same-page a4p7)

**Prompt:** Explain how the levees you built change the risk of flood damage on both sides of the river.

Rubric version: C0b-1. **C0b change:** Two cases placed. Levees on both sides with a statement that the water went nowhere else or harmed no one is incorrect (MC-F-levee-no-side-effect). A general mechanism that names no side is partially-correct when it says the risk is moved elsewhere, otherwise cannot-tell.

- Teacher Edition, exemplar: The water will flow somewhere. If there is a levee on one side of a river, the water will flow to fill the other side. The people who live and work on the side of the river without levees are more at risk of flood hazards.
- Context: a4p7. The student ran several experiments (heavy, long, medium) placing levees to minimize risk; 22366 asked which side of gauge 1 to protect (key: the Retirement Village side; the park is uninhabited). Teacher Edition: water fills the other side; people on the side without levees are at more risk.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver City; heavy rain, long storm, medium starting water level; levees placed by the student.
- Paired with: 22366 (which side to protect (key: Retirement Village)); 22368 (gauge 1 snapshot)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-023**: Protecting one side of the river can push more water onto the other side. | A1 map (direct: TE exemplar: water fills the other side) | Says levees on one side raise the water, flooding or risk on the other side. | Says levees on one side do not affect the other side. |
| **ST-F-013**: Risk is higher where a flood is likely and there is more to lose. | A1 map (partial: risk on both sides) | Weighs risk on each side by both flooding and who or what is there (the retirement village against the park). | Says who is there does not matter for risk. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-levee-no-side-effect | ST-F-020 | Levees lower the risk everywhere, or cannot raise it anywhere. |

Correctness:

- `correct`: Protected side: risk lower; unprotected side: risk higher (water goes there), linked to the levees. If the student leveed both sides, a correct answer says both are protected and where the water went instead.
- `partially-correct`: Only one side addressed; or both sides with no reason. C0b: also a general mechanism that names no side but says risk is moved elsewhere.
- `incorrect`: Risk lower on both sides because of one-sided levees; risk higher on the protected side; or no effect. C0b: also both sides leveed with the water said to go nowhere else or harm no one (MC-F-levee-no-side-effect).
- `off-topic-or-blank`: Set by response_status, or not about the levees' effect.
- `cannot-tell`: Cannot tell which side is meant.

Completeness: P1 protected side (required); P2 other side (required); P3 a reason (water goes somewhere, is pushed across) (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees, people-and-property. Reasoning expected (A1): explain-cause, judge-risk.

- Field `protected_side` (one of risk-lower, risk-same, risk-higher, not-stated): What the text says about the side with levees.
- Field `other_side` (one of risk-higher, risk-same, risk-lower, both-sides-leveed, not-stated): What the text says about the other side.
- CT evidence: CT-3.1/E5 when States the downside on the other side.; CT-2.1/E5 when Brings both sides into one judgement.; SR-S1/E5 when Reasons about both banks.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | The levees made the retirement village side safer, but the water had to go somewhere so the park side flooded more, which is ok because nobody lives there. | P1 to P3; ST-F-023 and ST-F-013 asserted. |
| partially-correct | It made the retirement village safer. | One side only. |
| incorrect | Both sides are safer now because there are levees. | One-sided levees said to lower risk on both sides; MC-F-levee-no-side-effect. |
| off-topic-or-blank | Explain how the levees you built change the risk. | copied-prompt. |
| cannot-tell | One side got it and the other did not. | Which side, and got what, unknown. |

### 22370 (a4p7, open response, same-page a4p7)

**Prompt:** Using evidence from the model, explain why you are certain or uncertain that the levees you constructed would minimize the flood damage risks.

Rubric version: C0b-1. **C0b change:** Only the two new certainty_reason_kinds values (general-knowledge for what real levees can do, general-uncertainty). Real-world levee limits without model evidence were already partially-correct (reasoning without model evidence).

- Teacher Edition, exemplar: Student answers will vary. Some students may feel certain if they are confident of the direction the water will flow after experimenting with the Flood Explorer. Others may not have the same level of confidence in the Flood Explorer to accurately model the protection the levees provide. Here is a sample student response: "It helped the Waterworks Park because there was not as much water going to that area but the levee in the retirement village did not do much, so not certain that it helped much."
- Context: a4p7. Follows the certainty rating 22369 about whether the levees minimized risk. Teacher Edition: some students feel certain because they know where the water goes after experimenting; others doubt the model's accuracy for levees.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver City; heavy, long, medium; the student's levees.
- Paired with: 22369 (certainty rating (no key))

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-018**: I can say how sure I am and then explain why using what the model showed. | A1 map (direct: explain certainty with evidence from the model) | The answer gives (or plainly implies) how sure the student is AND explains it with something the model showed (where the water went, a gauge level, a comparison of runs with and without levees). | not applicable here (a practice; it has no stated opposite in this question). |
| **ST-F-025**: I can be fairly sure about what the model shows and still not sure about a real flood. | A1 map (direct: TE exemplar: some students doubt the model's accuracy for levees) | Separates what the model showed from what real levees would do (real levees can break, the model is simpler, real floods differ). | Says the model shows exactly what real levees would do. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-R-wait-for-certainty | ST-F-024 | Because one cannot be sure the levees work, it is better not to build them or to wait. |
| MC-F-levee-no-side-effect | ST-F-020 | Certainty rests on levees only helping, never making things worse. |

Correctness:

- `correct`: A certainty with specific model evidence (water stayed off one side, a gauge reading, runs with and without levees), or with a named limit of the model.
- `partially-correct`: Vague model reference ("the model showed it worked"); or reasoning without model evidence.
- `incorrect`: Personal reasons only; or a reading the model contradicts.
- `off-topic-or-blank`: Set by response_status, or not about certainty.
- `cannot-tell`: Neither certainty nor reason readable.

Completeness: P1 a certainty level (required); P2 model evidence (required); P3 a limit or a downside considered.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees. Reasoning expected (A1): rate-certainty, explain-cause.

- Field `certainty_stated` (one of certain, uncertain, mixed, not-stated): The certainty the text states (the paired rating is supplied separately and is not copied here). "mixed": sure of one part, unsure of another.
- Field `certainty_reason_kinds` (many of model-evidence, given-material-evidence, personal, structural, metrical, temporal, translational, general-knowledge, general-uncertainty, none-given): What the certainty rests on, using the uncertainty types of the teacher guide "Teaching Uncertainty and Risk" (docs/inputs/teacher/flooding-model/gdoc-1IIZ0...): model-evidence (what a run showed); given-material-evidence (photos, maps, page text); personal ("I just know", a feeling, own experience); structural (the model leaves things out or is simpler than real life); metrical (reading or measuring was hard or rough); temporal (the future may differ from the past, things change); translational (people may act differently, communicating it). Added by C0b (development sample, 2026-12-05): general-knowledge (what the student knows about floods or levees in general, not from this model or page: levees have a design capacity, levees can fail, how rain behaves); general-uncertainty (forecasts, weather or risk are uncertain in general, naming no limit of the model and no evidence). none-given when no reason is stated.
- CT evidence: CT-2.2/E5 when Weighs how strong the model evidence is.; SR-S6/E5 when ST-F-025 asserted.; CT-3.2/E4 when Cites a specific run or reading.; CT-3.1/E5 when Weighs a downside against the benefit.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Somewhat sure. With the levees the gauge showed the water staying in the river on the village side, but real levees can break and the model never shows that. | model-evidence and structural; ST-F-018 and ST-F-025 asserted. |
| partially-correct | I am sure because the model showed they worked. | Vague model reference. |
| incorrect | I am certain because levees always work. | No model evidence; a general belief. |
| off-topic-or-blank | Using evidence from the model. | copied-prompt. |
| cannot-tell | Kind of. | No reason. |

### 22376 (a5p2, open response, same-page a5p2)

**Prompt:** How might the extreme flood have impacted the people going to school or working at Brookside University?

Rubric version: C1-pilot-2. **C0b change:** A vague impact on people, with no specific direct or indirect effect named, is now placed: partially-correct (P1 without P2).

- Teacher Edition, exemplar: Students and professors at Brookside University will not experience direct flood risks but they will be impacted by the flood. They will not be able to reach the airport, hospital or mall due to road closures! Their friends and family may be on the opposite side of town making them unreachable as well.
- Context: a5p2, extreme rain run. Teacher Edition: Brookside University is not flooded, but its students and staff are impacted: they cannot reach the airport, hospital or mall because of road closures, and friends and family across town are unreachable.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver City; extreme rain, very long storm, high starting water level.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-033**: A flood can affect people whose buildings stay dry, by cutting off the roads they need. | C0 | Says people at the university are affected even if it is not flooded (roads closed, cannot reach other places, cannot get home or to class, supplies or help cut off). | Says they are not affected because the university did not flood. |
| **ST-F-022**: A flood at the hospital would hurt more people than a flood in an empty field. | A1 map (partial: harm to people who are not flooded) | Ties the size of the impact to how many people are at the university. | Says the number of people there does not matter. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-only-flooded-places-affected | ST-F-017 | Says they are fine because the university did not flood; or only describes harm if the buildings flood. |

Correctness:

- `correct`: Describes indirect impacts (access cut off, travel, services, classes, family), with or without saying the university itself flooded.
- `partially-correct`: Describes only direct impacts (the buildings flood, things are ruined), treating the university as flooded. C0b: also a vague impact on people with no specific effect named.
- `incorrect`: Says there is no impact.
- `off-topic-or-blank`: Set by response_status, or unrelated.
- `cannot-tell`: Unreadable.

Completeness: P1 an impact on people at the university (required); P2 an indirect impact (beyond flooded buildings) (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. C1-pilot-2: most answers here predict (would, could, might): those are not observations. A statement of what the run or map showed (the university stayed dry, the roads were under water, a number of acres or days) is reports_observation yes. The flood reaching the roads, so people cannot travel, is the mechanism of an impact; an impact alone, with no link to the water, is not. Single cause for several factors: not applicable. Factors expected: people-and-property. Reasoning expected (A1): explain-consequence.

- Field `university_flooded_reported` (one of flooded, not-flooded, not-stated): What the text says about whether the water reached the university itself. C1-pilot-2: flooded = the text says the university, the campus or its buildings are, were or would be flooded, under water or reached by the water (any tense or modal). not-flooded = the text says the university or campus stays or stayed dry, is above or outside the flood, is not flooded, or that people on the campus are not affected by the water. not-stated = anything else, including damage, closure or cancelled classes with no statement that the water reaches the campus, and statements that people can or cannot get there.
- CT evidence: SR-S1/E5 when Reasons beyond the flooded places (space).; CT-4.1/E5 when Applies the general idea (floods cut people off) to this place.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | The university stays dry but the roads around it are under water, so students cannot get to the hospital or go home. | ST-F-033 asserted. |
| partially-correct | Their classrooms would get flooded and books ruined. | Direct impacts only. |
| incorrect | It would not affect them because the university does not flood. | MC-F-only-flooded-places-affected; ST-F-033 denied. |
| off-topic-or-blank | I want to go to college. | Not about the question. |
| cannot-tell | Bad. | No impact described. |

### 22379 (a5p2, open response, same-page a5p2)

**Prompt:** Explain your answer.

Rubric version: C0-draft-1.

- Teacher Edition, exemplar: Student answers will vary. Students selecting the airport may explain that more people than just living in the city will be affected as travelers visiting could be stranded. Those choosing the hospital may explain that in addition to the patients, the ability of staff to come and go and families to visit would be severely reduced, increasing the overall number of people affected. With this response, students should provide justifications for the selections they choose in Question #5.
- Context: a5p2. Explains 22375 (which places, if flooded, would impact the most people; every option keyed except Bend Fields, the only unpopulated place). Teacher Edition: answers vary; the airport strands travellers; the hospital cuts off staff and visitors as well as patients.
- Coded: The whole answer text.
- Paired with: 22375 (places chosen (multi-select))

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-022**: A flood at the hospital would hurt more people than a flood in an empty field. | A1 map (direct: justifies who is hurt most) | Justifies the places by how many people use or depend on them (patients, students, travellers, residents, elderly people), or contrasts them with an empty place. | Says a flood in an empty place harms as many people as one in a busy place. |
| **ST-F-033**: A flood can affect people whose buildings stay dry, by cutting off the roads they need. | C0 | Counts people beyond the flooded building: travellers stranded, staff who cannot get in, families who cannot visit, people who need the service. | Says only the people inside the flooded places are affected. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-only-flooded-places-affected | ST-F-017 | Counts only the people inside the flooded buildings. |
| MC-R-risk-is-flood-size-only | ST-F-012 | Justifies by which places flood most or deepest rather than by people. |

Correctness:

- `correct`: Justifies the choices by the number or vulnerability of people affected.
- `partially-correct`: Justifies by importance without saying for whom ("they are important"), or restates the choices without a reason.
- `incorrect`: Justifies by flood size alone, or by something unrelated to people.
- `off-topic-or-blank`: Set by response_status, or unrelated.
- `cannot-tell`: No readable justification.

Completeness: P1 refers to the places chosen (required); P2 a people-based reason (required); P3 people beyond the flooded place.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: people-and-property. Reasoning expected (A1): judge-risk, explain-consequence.

- CT evidence: SR-S1/E5 when Reasons across places.; CT-2.1/E5 when Combines numbers of people with dependence beyond the site.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Lots of sick people are in the hospital and the doctors could not get to work, and the school has hundreds of kids, but nobody lives in the fields. | ST-F-022 and ST-F-033 asserted. |
| partially-correct | Because those places are important. | No people-based reason. |
| incorrect | Those are the places that get the deepest water. | Flood size only. |
| off-topic-or-blank | Explain your answer. | copied-prompt. |
| cannot-tell | Because of them. | No reason. |

### 22384 (a5p4, open response, same-page a5p4)

**Prompt:** Explain your answer to the previous question. Consider both changes in the likelihood of flooding and the people/properties resulting from urbanization.

Rubric version: C0b-1. **C0b change:** Correctness reads the period from the paired choice 22385 when the text names none. The shared risk_basis rules: abstract terms for people and property at stake count as population reasons; damage alone does not.

- Teacher Edition, exemplar: Permeability is the biggest factor involved in the more extensive flooding in Silver Metropolis. Over time, there have been a lot more buildings and roads built along the river. The permeability has decreased. The other factors in the Flood Diamond haven't changed between these two experiments.
- Teacher Edition, teacherTip: If students have trouble answering this question, point them to the permeability map key. Silver Metropolis has much more development along the river and much less permeability.
- Context: a5p4. Explains 22385 (who is at greater risk; key: Silver Metropolis in the future). The student compared a given Silver City snapshot with their own Silver Metropolis run (heavy, long, high; the page opens on the permeability layer). Teacher Edition: permeability is the biggest factor; more buildings and roads along the river; the other Flood Diamond factors are unchanged. Its explanation of 22385 gives both reasons (more extent and duration from development; more people).
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver Metropolis; heavy, long, high; compared with the given Silver City snapshot.
- Paired with: 22385 (the choice explained (key: Silver Metropolis)); 22388 (area comparison); 22383 (duration comparison)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-027**: The same storm on the future map will flood Silver Metropolis worse than Silver City today. | A1 map (direct: TE exemplar: the same storm floods more on the future map) | Says the same storm floods Silver Metropolis more (more acres, more area, worse) than Silver City. | Says it floods the same or less. |
| **ST-F-014**: Building on farmland and paving it can make floods bigger. | A1 map (direct: TE exemplar: permeability is the biggest factor) | Says the development (more buildings and roads, less permeability) causes the bigger flood. | Says development does not change the flooding. |
| **ST-F-013**: Risk is higher where a flood is likely and there is more to lose. | A1 map (partial: the prompt asks for likelihood and people/property) | Judges risk by both the flood and the people or property. | Says one of the two does not matter. |
| **ST-F-028**: Rain, the shape of the land, the ground and the water table all decide the flood together. | A1 map (partial: the exemplar reads the change against the Flood Diamond (other factors unchanged)) | Reads the change against the Flood Diamond: the other factors (rain, land, water table) are the same, only permeability changed. | not applicable here. |
| **ST-F-035**: Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | C0 (not in A1's map for this question; the answer can plainly state it) | Gives the runoff mechanism. | Says pavement soaks in water like fields. |
| **PROV-C9** (provisional, proposal-not-approved): Duration as an outcome: the same storm floods for longer on the developed (present) or future map. | C0 | Says the flood lasts longer in Silver Metropolis. | Says it lasts the same or less. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-R-risk-is-people-only | ST-F-016 | Greater risk only because more people live there, nothing about the flood. |
| MC-F-flood-size-fixed-by-storm | ST-F-015 | The flood is the same; only the population changed. |

Correctness (C0b: when the text names no area, time or option, read it as explaining the paired choice supplied with it; when the text names a different one from the paired choice, code what the text says and add other_idea_note "contradicts paired choice".):

- `correct`: Silver Metropolis, with BOTH a bigger or longer flood (ideally tied to development or permeability) AND more people or property.
- `partially-correct`: One kind of reason only (population-only, or flood-only); or a bigger flood with no cause and no people.
- `incorrect`: Silver City now, the same, no risk; or the flood said to be the same.
- `off-topic-or-blank`: Set by response_status, or unrelated.
- `cannot-tell`: Unreadable reason and no period named.
- Alternative reading: Not an M2 question: the module's own explanation of 22385 names both reasons. If the owner extends a key-style reading here, risk_basis allows recomputation without recoding.

Completeness: P1 which period is at greater risk (required); P2 change in flooding (size, duration, likelihood) (required); P3 change in people or property (required); P4 cause of the flooding change (development, permeability); P5 other factors held the same.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. The own run against the given Silver City snapshot is cites-comparison; the permeability layer is part of the own run. Single cause for several factors: not applicable. Factors expected: ground-cover, people-and-property, map-or-time-period. Reasoning expected (A1): judge-risk, explain-cause.

- Field `risk_basis` (one of population-only, exposure-or-extent-based, both, neither-or-other, cannot-tell): What the risk judgement rests on. population-only: only who or what is there (more people, homes, buildings, hospital, airport, things to lose), with nothing about how likely, how big or how long the flood is. exposure-or-extent-based: only the flood itself (the place floods, more acres, floods longer, more likely, lower ground, less permeable ground), nothing about who is there. both: at least one reason of each kind. neither-or-other: a reason of neither kind. cannot-tell: the coder cannot place the reason. Buildings or homes named only as things that get damaged or hold people count as population; named as pavement or surfaces that stop water soaking in they count as exposure-or-extent. Rules added by C0b (development sample, 2026-12-05), because real answers fell between the values: (a) only reasons about the area or time CHOSEN count (an answer that weighs another place as flooding more but this one as having more to lose has a population reason only for the chosen place); (b) a flooding reason says the place floods, is likely to flood, or that water reaches it; a conditional statement of damage in case of a flood is not a flooding reason; (c) damage, danger or harm named without saying who or what is there is not a population reason, and people counted as affected only because a bigger area floods is an extent reason; (d) technical vocabulary for people or property at stake (the hazard-science sense of exposure, valuables or communities in the flood's path) is a population reason.
- CT evidence: CT-2.1/E5 when risk_basis is both.; CT-3.2/E4 when Cites the run or graph.; SR-S2/E5 when Reasons across the two maps.; SR-S5/E5 when ST-F-028 asserted (one factor changed, the rest held).

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Silver Metropolis floods more acres and for longer in my run because there is so much more pavement, and there are a lot more people and buildings to be hurt. | Basis both; ST-F-027, ST-F-014, PROV-C9 asserted. |
| partially-correct | More people live in Silver Metropolis. | Population-only; MC-R-risk-is-people-only. |
| incorrect | Silver City because it is older. | Wrong period, no flood reason. |
| off-topic-or-blank | Consider both changes in the likelihood of flooding and the people/properties. | copied-prompt. |
| cannot-tell | Because it is bigger. | What "it" is and which period are unclear. |

### 22390 (a5p5, open response, same-page a5p5)

**Prompt:** Were the levees you built effective in protecting the most number of people in the extreme rain experiment? Based on your snapshot, and your examination of all three gauges, explain your answer.

Rubric version: C0b-1. **C0b change:** A report of which places stayed dry or flooded in the student's run counts as evidence from the run (support cites-own-run), whether or not the snapshot or a gauge is named. A bare judgement with neither evidence nor people is now placed: partially-correct.

- Teacher Edition, exemplar: Answers will vary. Students should describe why they chose to protect the locations they did. It could be because they deem those areas to be most at risk, or the most important areas in town. It could be because those locations are in lower elevation areas or high population areas. Students will likely find that no matter where they put the levees, the city still flooded in an extreme rainstorm. There is too much water and the ground is impermeable.
- Context: a5p5, the most open placement: 10 levees, extreme rain, long storm, medium water level on Silver Metropolis, protecting as many people as possible, judged from the snapshot and all three gauges. Teacher Edition: answers vary; students should explain what they chose to protect; wherever the levees go, the city still floods in extreme rain (too much water, impermeable ground).
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver Metropolis; extreme rain, long storm, medium starting water level; 10 levees placed by the student.
- Paired with: 22394 (snapshot of levee positions)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-031**: Extreme rain and more pavement together make the city harder to protect. | A1 map (partial: TE exemplar: the city floods wherever the levees go, too much water and impermeable ground) | Says the city still floods (is hard to protect) because of BOTH the extreme rain (too much water) AND the paved or developed ground. | Says extreme rain and development make no difference to protecting the city. |
| **ST-F-022**: A flood at the hospital would hurt more people than a flood in an empty field. | A1 map (partial: protecting the most people) | Judges effectiveness by protecting the places with the most people (hospital, school, homes) rather than empty places. | not applicable here. |
| **PROV-C8** (provisional, proposal-not-approved): Reading a gauge: a river level (stage) or discharge above normal, or water over the bank in a gauge's cross-section, means flooding there. | C0 (not in A1's map for this question; the answer can plainly state it) | Reads the gauges: water over the bank or high at a gauge means flooding there. | Reads a gauge the opposite way. |
| **ST-F-036**: A levee makes the river bank higher, so the river has to rise more before the land behind it floods. | C0 (not in A1's map for this question; the answer can plainly state it) | Says the levees raise the banks but the water rose higher than them. | Says levees do not change the bank height. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-levees-stop-all | ST-F-029 | Says the levees kept the whole city or everyone dry in extreme rain, or that enough levees could. |

Correctness:

- `correct`: A judgement (yes for named places, partly, or no) grounded in what the snapshot or gauges showed AND stated in terms of the people protected or not.
- `partially-correct`: Judgement with evidence but no people; or with people but no evidence. C0b: also a judgement alone (yes, partly, no) with neither evidence nor people.
- `incorrect`: Claims the whole city or everyone stayed dry (MC-F-levees-stop-all); or a judgement that contradicts its own stated evidence.
- `off-topic-or-blank`: Set by response_status, or unrelated.
- `cannot-tell`: No readable judgement.

Completeness: P1 a judgement of effectiveness (required); P2 evidence from the run: the snapshot, a gauge, the graph, or a report of which places stayed dry or flooded (C0b) (required); P3 who was or was not protected (required); P4 why the levees fell short (rain, ground, placement, number).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees, rain-amount, ground-cover, people-and-property. Reasoning expected (A1): design-decide, judge-risk, interpret-display.

- Field `effectiveness_judgement` (one of yes, partly, no, not-stated): The text's own judgement.
- Field `levee_limit_reasons` (many of too-much-rain, impermeable-ground, placement, too-few-levees, none-stated): Reasons given for any shortfall.
- CT evidence: CT-2.2/E5 when Evaluates the design against the evidence.; CT-2.1/E5 when Brings the three gauges together.; CT-3.2/E4 when Cites the snapshot or a gauge.; SR-S1/E5 when Reasons across places.
- **Authoring flag (owner):** question-mark `?rainStrength` on a5p5 (A1 section 4, item 1). If Concord's page used the default rain strengths, extreme rain raised the river more than heavy; under the authored values the other way round. Coded against the Teacher Edition; run_dependent so D1 reads the student's own run.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Partly. Gauge 2 stayed below the bank so the hospital side was safe, but gauge 3 went way over and the houses there flooded, there is just too much rain and too much concrete. | P1 to P4; ST-F-031 asserted; PROV-C8 asserted. |
| partially-correct | No, gauge 3 still flooded. | Evidence, no people. |
| incorrect | Yes my levees kept the whole city dry. | MC-F-levees-stop-all. |
| off-topic-or-blank | Based on your snapshot. | copied-prompt. |
| cannot-tell | Kind of yes and no. | No reason, no evidence. |

### 22392 (a5p5, open response, same-page a5p5)

**Prompt:** Describe any unintended consequences by the levees you constructed.

Rubric version: C0b-1. **C0b change:** Other places said to flood more, worse or instead (because of the levees) now counts as the link to the levees moving water; other places merely said to have flooded stays partially-correct. An answer that only says the levees fell short (did not stop all the flooding) names no consequence: incorrect, with a new consequence_reported value levees-fell-short.

- Teacher Edition, exemplar: If I try to protect areas farther up river, there is more water down river. No matter where I place levees in this extreme experiment, there is flooding.
- Context: a5p5. Unintended consequences of the student's 10 levees. Teacher Edition: protecting areas farther up river puts more water down river; in this extreme experiment there is flooding wherever the levees go.
- Coded: The whole answer text.
- Run-dependent: prescribed set-up Silver Metropolis; extreme rain, long storm, medium; the student's 10 levees.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-030**: A levee that protects one place can mean more water farther down the river. | A1 map (direct: TE exemplar: protecting up river puts more water down river) | Says protecting one place sent more water farther down the river. | Says levees cannot send more water downstream. |
| **ST-F-023**: Protecting one side of the river can push more water onto the other side. | A1 map (partial: the other bank) | Says the other bank flooded more because of the levees. | Says levees on one bank cannot affect the other bank. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-levee-no-side-effect | ST-F-020 | States in general that levees cause no problems or only help. "There were none" for this placement is recorded in consequence_reported (none-observed) and is not by itself this misconception. |

Correctness:

- `correct`: Names a flood consequence elsewhere (more water downstream, the other bank, unprotected places flooded) linked to the levees moving water. C0b: other places said to flood more, worse or instead counts as the link.
- `partially-correct`: A consequence elsewhere without the link ("other places flooded"); or only non-flood consequences (cost, blocked views or access).
- `incorrect`: None observed, or the levees made everything better (Teacher Edition: there is flooding wherever the levees go). C0b: also an answer that only says the levees fell short (consequence_reported levees-fell-short).
- `off-topic-or-blank`: Set by response_status, or unrelated.
- `cannot-tell`: Unreadable consequence.

Completeness: P1 a consequence named (required); P2 where it happened (required); P3 why (water was moved).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees, river-flow-upstream. Reasoning expected (A1): explain-cause.

- Field `consequence_reported` (many of downstream-more-water, other-bank-more-water, other-place-flooded-unspecified, none-observed, non-flood-consequence, levees-fell-short, not-stated): The consequences the text reports. C0b: levees-fell-short = only that the levees did not stop all the flooding.
- CT evidence: CT-3.1/E5 when Names a downside of the student's own design.; SR-S1/E5 when Reasons across places.; CT-3.2/E4 when Cites the run.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Putting levees by the hospital pushed the water further down the river and the neighborhood by gauge 3 got flooded worse. | ST-F-030 asserted. |
| partially-correct | Some other places flooded. | No link. |
| incorrect | There were no unintended consequences, everything was better. | none-observed with a general claim; MC-F-levee-no-side-effect. |
| off-topic-or-blank | idk | dont-know. |
| cannot-tell | It did that thing again. | No referent. |

### 22393 (a5p5, open response, same-page a5p5)

**Prompt:** Explain how extreme rainfall and urbanization increases the challenge of protecting the people of Silver City from the flooding?

Rubric version: C0b-1. **C0b change:** Both factors named, each with an effect on the water (more water, more runoff, less soaking in), counts as explaining both; the draft could not tell this from "names both with no how".

- Teacher Edition, exemplar: Extreme precipitation from climate change and low permeability from land development together increase risk. These are two parts of the flood diamond and as they move toward extremes, the risk of flooding does as well.
- Context: a5p5. Why extreme rainfall and urbanization make it harder to protect the people of Silver City. Teacher Edition: extreme precipitation (climate change) and low permeability (development) together increase risk; two parts of the Flood Diamond moving toward extremes. A1 notes the comparison ST-F-031's reveal needs (present map, heavy rain) is not on this page.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-031**: Extreme rain and more pavement together make the city harder to protect. | A1 map (direct: TE exemplar: extreme precipitation and low permeability together increase risk) | Says the two together make the city harder to protect (more water AND less of it soaking in, or more people in the way), more than either alone. | Says they do not make protection harder, or levees can still handle it. |
| **ST-F-028**: Rain, the shape of the land, the ground and the water table all decide the flood together. | A1 map (partial: two of the four factors moving toward extremes) | Frames them as Flood Diamond factors (precipitation, permeability) acting together or moving to extremes. | not applicable here. |
| **ST-F-026**: A heavier storm from a warmer climate can make floods bigger and longer. | C0 (not in A1's map for this question; the answer can plainly state it) | Says heavier or extreme rain makes floods bigger or longer. | Says more rain does not make floods bigger. |
| **ST-F-014**: Building on farmland and paving it can make floods bigger. | C0 (not in A1's map for this question; the answer can plainly state it) | Says development or paving makes floods bigger. | Says development does not change floods. |
| **ST-F-035**: Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | C0 (not in A1's map for this question; the answer can plainly state it) | Gives the runoff mechanism. | Says pavement soaks in water. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-levees-stop-all | ST-F-029 | Says enough levees would still solve it. |

Correctness:

- `correct`: Explains both: extreme rain means more water; urbanization means less absorption (more runoff) and/or more people and property at stake; together harder to protect. C0b: both named, each with an effect on the water (more water, more runoff, less soaking in), counts as explaining both.
- `partially-correct`: Explains one of the two, or names both with no how.
- `incorrect`: A wrong mechanism (urbanization reduces flooding; extreme rain irrelevant) or says it is not harder.
- `off-topic-or-blank`: Set by response_status, or unrelated.
- `cannot-tell`: Unreadable.

Completeness: P1 effect of extreme rain (required); P2a effect of urbanization on the ground (permeability, runoff); P2b effect of urbanization on what is at stake (more people, property); P3 the two together (combined, both). P2a or P2b is required (either way of explaining urbanization counts).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: yes when only one of the prompt's two factors is explained and the other is not mentioned at all.. Factors expected: rain-amount, ground-cover, people-and-property, climate. Reasoning expected (A1): explain-cause.

- CT evidence: SR-S3/E5 when ST-F-031 asserted (the two together).; SR-S5/E5 when ST-F-028 asserted.; CT-2.1/E5 when Synthesises the two factors.

INVENTED example answers (not real):

| Level | INVENTED answer | Why |
|---|---|---|
| correct | Extreme rain dumps way more water, and with all the pavement it cannot soak in, so together there is more water than the levees can hold back. | P1, P2a, P3; ST-F-031 asserted; ST-F-035 asserted. |
| partially-correct | Extreme rain means more water. | One factor; single_cause yes. |
| incorrect | Cities have drains so urbanization makes floods smaller. | Wrong direction for urbanization. |
| off-topic-or-blank | Explain how extreme rainfall and urbanization increases the challenge. | copied-prompt. |
| cannot-tell | Both make it worse somehow. | No how; coder unsure whether to read as assertion. |

## Tier 2: open response and image, partial or loose claim (11)

### 22256 (a1p8, image question, follows a1p7)

**Prompt:** Look at the satellite image to the right. Take a snapshot and circle the areas that give evidence for your explanation.

Rubric version: C0-draft-1.

- Teacher Edition, teacherTip: There is a ridgeline separating the floodplain from the higher topography areas along both sides. The ridge is most obvious in the top left of the photo.
- Context: a1p8. Image question on the Omaha satellite picture: circle the areas that give evidence for the topography explanation (22255). The prompt does not ask for a description, so many answers may have no text. Teacher tip: a ridgeline separates the floodplain from higher ground.
- Coded: The accompanying text only. The drawing (snapshot) is NOT coded.
- Paired with: 22255 (the explanation this evidence supports)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-001**: The areas next to the river and lower than it are the ones that flood. | A1 map (partial: marks evidence on the photo for the topography explanation) | The text says the circled areas are low, flat or floodplain land by the river (or the ridge marks where higher ground begins). | The text says the circled high ground is where it floods. |

Correctness:

- `correct`: The text identifies low or flat land near the river (or the ridge) as the evidence.
- `partially-correct`: Identifies areas without saying why they are evidence.
- `incorrect`: Identifies high or steep areas as where it floods.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Text such as "the circled areas" only.

Completeness: P1 what is circled (required); P2 why it is evidence (required).

Support possible: cites-given-material, cites-own-run, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: land-shape. Reasoning expected (A1): observe-report, interpret-display.

- CT evidence: CT-3.2/E4 when Points to specific evidence on the picture.

### 22260 (a1p8, open response, follows a1p7)

**Prompt:** Using evidence from the photos, explain why you are certain or uncertain about the areas of future flooding.

Rubric version: C0b-1. **C0b change:** A vague reference to the photos with no feature named is now partially-correct; the two new certainty_reason_kinds values.

- Teacher Edition, exemplar: Some students may just write that they are certain because “they know.” Others may cite that the reason they are certain is because the land is flat or that the soil is permeable. It is our goal throughout the module to move students from explanations of personal uncertainty toward explanations of uncertainty that exhibit scientific reasoning.
- Teacher Edition, teacherTip: If students struggle with this question, take some time to discuss the ways that explanations in science evolve based on new data. For more tips, see our guide to Teaching Uncertainty and Risk .
- Context: a1p8. Follows the certainty rating 22259 on whether these areas will flood in future; asks for evidence from the photos. Teacher Edition: some students write they are certain because "they know"; others cite flat land or permeable soil; the goal is to move from personal toward scientific reasons for uncertainty.
- Coded: The whole answer text.
- Paired with: 22259 (certainty rating (no key))

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-018**: I can say how sure I am and then explain why using what the model showed. | A1 map (partial: explains certainty, but with evidence from photos, not from the model as ST-F-018 says) | Gives a certainty and explains it with evidence from the photos (flat or low land, the river, past flooding) or the model. | not applicable here. |
| **ST-F-025**: I can be fairly sure about what the model shows and still not sure about a real flood. | A1 map (loose: an answer may say the photos or data are limited) | Says the photos or data are limited, or the future may differ from what they show. | Says the photos show for sure what will happen. |

Correctness:

- `correct`: A certainty explained with evidence from the photos (or the model).
- `partially-correct`: A reason without evidence (general reasoning only). C0b: also a vague reference to the photos with no feature named.
- `incorrect`: Personal reasons only ("I just know").
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 a certainty level (required); P2 evidence from the photos or the model (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: land-shape. Reasoning expected (A1): rate-certainty, explain-cause.

- Field `certainty_stated` (one of certain, uncertain, mixed, not-stated): The certainty the text states (the paired rating is supplied separately and is not copied here). "mixed": sure of one part, unsure of another.
- Field `certainty_reason_kinds` (many of model-evidence, given-material-evidence, personal, structural, metrical, temporal, translational, general-knowledge, general-uncertainty, none-given): What the certainty rests on, using the uncertainty types of the teacher guide "Teaching Uncertainty and Risk" (docs/inputs/teacher/flooding-model/gdoc-1IIZ0...): model-evidence (what a run showed); given-material-evidence (photos, maps, page text); personal ("I just know", a feeling, own experience); structural (the model leaves things out or is simpler than real life); metrical (reading or measuring was hard or rough); temporal (the future may differ from the past, things change); translational (people may act differently, communicating it). Added by C0b (development sample, 2026-12-05): general-knowledge (what the student knows about floods or levees in general, not from this model or page: levees have a design capacity, levees can fail, how rain behaves); general-uncertainty (forecasts, weather or risk are uncertain in general, naming no limit of the model and no evidence). none-given when no reason is stated.
- CT evidence: CT-2.2/E5 when Weighs the evidence.; CT-3.2/E5 when Rests on evidence rather than feeling.; SR-S6/E5 when ST-F-025 asserted.

### 22276 (a2p2, open response, follows a2p1)

**Prompt:** What do you think caused the Turkey River to flood at a 500-year level so many times?

Rubric version: C0-draft-1.

- Teacher Edition, exemplar: Students' answers will vary as they brainstorm about possible causes for this series of historic floods. Students may mention that over time, changes in local land use, increases in impervious surfaces, and increasing precipitation due to climate change all could be factors influencing the greater frequency of 500-year floods.
- Context: a2p2. The Turkey River at Elkader flooded at a 500-year level several times. A brainstorm. Teacher Edition: changes in land use, more impervious surfaces, more precipitation from climate change. Elicits ST-F-014 one activity before the module teaches it.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-026**: A heavier storm from a warmer climate can make floods bigger and longer. | A1 map (partial: TE exemplar names increasing precipitation) | Names more or heavier rain, or a changing climate, as a cause. | Says rain has nothing to do with it. |
| **ST-F-014**: Building on farmland and paving it can make floods bigger. | A1 map (partial: TE exemplar names land use and impervious surfaces) | Names building, paving or land-use change as a cause. | Says building does not affect floods. |
| **ST-F-037**: A 500-year flood has a small chance of happening every year, so two can come close together. | C0 | Says repeated big floods mean conditions changed, or that "500-year" is a likelihood that can come more often. | Says 500-year floods come on a schedule. |
| **ST-F-034**: When the ground is already full of water, new rain cannot soak in, so it floods the land. | C0 (not in A1's map for this question; the answer can plainly state it) | Says saturated or already-wet ground could not absorb the rain. | Says wet ground absorbs more. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-100yr-schedule | ST-F-038 | It was bad luck because they are supposed to come once every 500 years. |
| MC-R-event-due | ST-F-039 | Floods were "due" or streaks happen by chance. |

Correctness:

- `correct`: Names at least one cause that changed or persisted over the years (more rain, climate, development, high water table).
- `partially-correct`: A cause that explains a flood but not the repetition ("a lot of rain", "it is low land"), or a vague cause ("the weather").
- `incorrect`: Schedule or luck reasoning only, or a wrong cause (colder weather).
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 at least one cause (required); P2 why it repeats (a change over time).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: rain-amount, ground-cover, climate, water-table. Reasoning expected (A1): explain-cause.

- CT evidence: SR-S4/E5 when Reasons about change over time.; CT-4.2/E5 when Avoids or rejects the luck or schedule reading.

### 22301 (a2p6, image question, same-page a2p6)

**Prompt:** Take a snapshot to support your answer to Question 21. Describe the drawing.

Rubric version: C0b-1. **C0b change:** The tie to the risk choice (P2) is met when what is described supports the paired choice 22300 (supplied); a description of a run at another setting is partially-correct.

- Context: a2p6. Image question: a snapshot supporting "Question 21" (22300, the highest-risk area at a medium water level; key gauge 3), with a description.
- Coded: The accompanying text only. The drawing (snapshot) is NOT coded.
- Run-dependent: prescribed set-up Silverton; heavy, medium storm; medium starting water level.
- Paired with: 22300 (the risk choice); 22295 (the explanation)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-013**: Risk is higher where a flood is likely and there is more to lose. | A1 map (partial: a snapshot as evidence for the risk choice) | The description shows both flooding at the chosen area and people or property there. | not applicable here. |
| **PROV-C8** (provisional, proposal-not-approved): Reading a gauge: a river level (stage) or discharge above normal, or water over the bank in a gauge's cross-section, means flooding there. | C0 (not in A1's map for this question; the answer can plainly state it) | Reads a gauge: water at or over the bank means flooding there. | Reads a gauge the opposite way. |

Correctness (C0b: when the text names no area, time or option, read it as explaining the paired choice supplied with it; when the text names a different one from the paired choice, code what the text says and add other_idea_note "contradicts paired choice".):

- `correct`: Describes the snapshot as showing water at or over the bank (or flooding) at the chosen area, tied to the risk choice. C0b: the tie is met when the description supports the paired choice.
- `partially-correct`: Describes the snapshot without tying it to the choice. C0b: includes a run at another setting.
- `incorrect`: Description contradicts the choice (shows no flooding where risk is said to be highest, with no other reason).
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Nothing describable.

Completeness: P1 what the snapshot shows (required); P2 link to the risk choice (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: people-and-property, water-table. Reasoning expected (A1): observe-report.

- CT evidence: CT-3.2/E4 when The snapshot is offered as evidence for the choice.

### 22332 (a3p5, open response, follows a3p4)

**Prompt:** Explain how permeability relates to the likelihood of flash flooding.

Rubric version: C0b-1. **C0b change:** A bare definition of permeability (what it is, with no consequence for the water) is now incorrect (it does not relate permeability to flooding); a definition that adds what happens to the water (soaks in, runs off) is partially-correct (mechanism only).

- Teacher Edition, exemplar: Because developed areas have low permeability, rainwater builds up more quickly to become floodwater during a storm. Areas with low permeability are more likely to experience flash flooding than areas with high permeability.
- Context: a3p5, after a flash-flood video. The page says floods happen two ways: rivers overflow, and rain water stays on the surface when the ground cannot absorb it. Teacher Edition: low permeability makes rainwater build up quickly; such areas are more likely to flash flood.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-014**: Building on farmland and paving it can make floods bigger. | A1 map (partial: low permeability makes water build up quickly; the page names a second way floods happen (water staying on the surface), which no claim of ours names) | Says lower permeability (pavement, development) makes flooding more likely or bigger. | Says permeability makes no difference, or higher permeability floods more. |
| **ST-F-035**: Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | C0 | Says water cannot soak into low-permeability ground, so it stays on the surface or runs off and builds up. | Says impermeable ground absorbs water. |

Correctness:

- `correct`: Lower permeability means water cannot soak in, so it builds up fast and flash flooding is more likely (direction and mechanism).
- `partially-correct`: Direction only, or mechanism only with no link to flash floods. C0b: a definition plus what happens to the water is mechanism only.
- `incorrect`: Reversed direction, or unrelated. C0b: also a bare definition of permeability with no consequence for the water.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 direction (low permeability, more flash flooding) (required); P2 mechanism (soaking in, surface water) (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: ground-cover. Reasoning expected (A1): explain-cause.

- CT evidence: CT-4.1/E5 when Applies the permeability idea to flash floods.

### 22357 (a4p5, open response, same-page a4p5)

**Prompt:** Why would you choose that location to protect? Explain your answer.

Rubric version: C0b-1. **C0b change:** Only the shared risk_basis rules changed (conditional flooding, damage alone, technical words). Most development answers justified the choice by who is there alone; the criteria were applicable as written.

- Teacher Edition, exemplar: Answers will vary. Students may decide to protect different areas but should include a rationale in their answers.
- Context: a4p5. Why the student chose the location in 22356 (one more place to protect: Bend Fields, Grocery Store, Bend Elementary, Retirement Village, Waterworks Park; no key). Teacher Edition: answers vary but should include a rationale.
- Coded: The whole answer text.
- Paired with: 22356 (the location chosen (no key)); 22359 (which places flood (keys: Bend Elementary, Retirement Village))

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-013**: Risk is higher where a flood is likely and there is more to lose. | A1 map (partial: a justified choice may combine likelihood and what is at stake) | The rationale combines how likely the place is to flood with what is at stake there. | Says one of the two does not matter. |
| **ST-F-022**: A flood at the hospital would hurt more people than a flood in an empty field. | A1 map (partial: more people hurt at some places) | The rationale rests on how many or how vulnerable the people there are, compared with emptier places. | Says it does not matter who is there. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-R-risk-is-people-only | ST-F-016 | Chooses by importance or people alone, ignoring whether the place floods. |
| MC-R-risk-is-flood-size-only | ST-F-012 | Chooses by flooding alone, whoever is there. |

Correctness (The module has no key here; correctness by our store (ST-F-013). risk_basis allows recomputation if the owner rules otherwise (as M2 was for 22325 and 22327).):

- `correct`: A rationale with both the place's flooding and what is at stake.
- `partially-correct`: A rationale with only one of the two.
- `incorrect`: A rationale that contradicts itself (protect it because it does not flood) or none.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 names the place (required); P2 a flooding reason; P3 a people-or-property reason. P2 or P3 is required.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: people-and-property, levees. Reasoning expected (A1): judge-risk, opinion-values.

- Field `risk_basis` (one of population-only, exposure-or-extent-based, both, neither-or-other, cannot-tell): What the risk judgement rests on. population-only: only who or what is there (more people, homes, buildings, hospital, airport, things to lose), with nothing about how likely, how big or how long the flood is. exposure-or-extent-based: only the flood itself (the place floods, more acres, floods longer, more likely, lower ground, less permeable ground), nothing about who is there. both: at least one reason of each kind. neither-or-other: a reason of neither kind. cannot-tell: the coder cannot place the reason. Buildings or homes named only as things that get damaged or hold people count as population; named as pavement or surfaces that stop water soaking in they count as exposure-or-extent. Rules added by C0b (development sample, 2026-12-05), because real answers fell between the values: (a) only reasons about the area or time CHOSEN count (an answer that weighs another place as flooding more but this one as having more to lose has a population reason only for the chosen place); (b) a flooding reason says the place floods, is likely to flood, or that water reaches it; a conditional statement of damage in case of a flood is not a flooding reason; (c) damage, danger or harm named without saying who or what is there is not a population reason, and people counted as affected only because a bigger area floods is an extent reason; (d) technical vocabulary for people or property at stake (the hazard-science sense of exposure, valuables or communities in the flood's path) is a population reason.
- CT evidence: CT-2.1/E5 when risk_basis is both.

### 22362 (a4p6, image question, follows a4p5)

**Prompt:** If you lived in Fenton, where would you place levees to protect your town? Click "Take Snapshot" and draw the levees onto the image.

Rubric version: C0-draft-1.

- Context: a4p6, no simulation. Image question: where would the student place levees to protect Fenton (drawn on the image). The prompt does not ask for a description.
- Coded: The accompanying text only. The drawing (snapshot) is NOT coded.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-021**: Where I put a levee matters, because water can go around the end of it. | A1 map (partial: placement drawn on the Fenton map) | The text says where the levees go and that placement or length matters. | Says placement does not matter. |
| **ST-F-030**: A levee that protects one place can mean more water farther down the river. | A1 map (loose: protecting the downstream town) | The text says the levees must account for water coming from upstream (Valley Park) or would send water farther down. | not applicable here. |

Correctness:

- `correct`: Text says where the levees go (along Fenton's river edge) and why.
- `partially-correct`: Where without why, or why without where.
- `incorrect`: Places them where they would not protect Fenton (for example in Valley Park only).
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Nothing describable.

Completeness: P1 where (required); P2 why.

Support possible: cites-given-material, cites-own-run, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees. Reasoning expected (A1): design-decide.

- CT evidence: SR-S1/E5 when Reasons about places.

### 22368 (a4p7, image question, same-page a4p7)

**Prompt:** Add levees to the location(s) you choose in the prior question. Run the model. Take a snapshot of Gauge 1 when the water is at its highest level. Describe the drawing.

Rubric version: C0-draft-1.

- Teacher Edition, teacherTip: The levees may not hold the water during heavy rainfall but they can lesson the amount of flooding.
- Context: a4p7. Image question: snapshot of gauge 1 at the peak with the student's levees, with a description. Teacher tip: levees may not hold the water in heavy rain but can lessen flooding.
- Coded: The accompanying text only. The drawing (snapshot) is NOT coded.
- Run-dependent: prescribed set-up Silver City; heavy, long, medium; the student's levees at gauge 1.
- Paired with: 22366 (side chosen); 22367 (explanation)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-023**: Protecting one side of the river can push more water onto the other side. | A1 map (partial: the gauge 1 cross-section at peak shows water on both banks) | The description says water is higher or over the bank on the side without levees. | Says levees on one side cannot raise the water on the other. |
| **PROV-C8** (provisional, proposal-not-approved): Reading a gauge: a river level (stage) or discharge above normal, or water over the bank in a gauge's cross-section, means flooding there. | C0 (not in A1's map for this question; the answer can plainly state it) | Reads the gauge cross-section: water over the bank means flooding. | Reads it the opposite way. |

Correctness:

- `correct`: Describes the water level at gauge 1 at the peak relative to the banks or levees on each side.
- `partially-correct`: Describes one side, or the water without reference to the banks.
- `incorrect`: Describes another moment or place, or contradicts itself.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Nothing describable.

Completeness: P1 water level at gauge 1 (required); P2 each side or the levees (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees. Reasoning expected (A1): observe-report, interpret-display.

- Field `water_reported_at_gauge1` (one of over-bank-unprotected-side, over-bank-both, within-banks, not-stated): What the description says.
- CT evidence: CT-3.2/E4 when Reports a reading.

### 22381 (a5p3, image question, follows a5p2)

**Prompt:** Take a snapshot of the new Silver Metropolis map. Circle the areas that have changed the most. Describe the drawing.

Rubric version: C0-draft-1.

- Context: a5p3. Image question: circle the areas of the Silver Metropolis map that changed most, and describe the drawing. A1 ties it loosely to ST-F-027 (the land change behind the future-map claim).
- Coded: The accompanying text only. The drawing (snapshot) is NOT coded.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-027**: The same storm on the future map will flood Silver Metropolis worse than Silver City today. | A1 map (loose: the land change behind the future-map claim) | The description predicts or says the changes will make the same storm flood worse. | Says the changes will not change flooding. |
| **ST-F-035**: Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | C0 (not in A1's map for this question; the answer can plainly state it) | Says the new pavement or buildings will stop water soaking in. | Says pavement soaks in water. |

Correctness:

- `correct`: Describes increased development (more city, roads, pavement; less farmland or green space), especially near the river.
- `partially-correct`: Describes a change without saying what kind ("this part changed").
- `incorrect`: Describes changes that are not there (less development).
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Nothing describable.

Completeness: P1 what changed (required); P2 where (near the river).

Support possible: cites-given-material, cites-own-run, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: ground-cover, map-or-time-period. Reasoning expected (A1): interpret-display, observe-report.

- Field `changes_described` (many of more-buildings-or-pavement, less-farmland-or-green, more-people, river-or-levee-changes, none): Changes the description names.
- CT evidence: SR-S2/E5 when Compares the two maps as conditions.

### 22394 (a5p5, image question, same-page a5p5)

**Prompt:** Place the 10 levees to reduce the impacts of flooding to the most number of people. When you are satisfied with where you placed the levees, run the model. Take a snapshot showing the location of the levees that you placed.

Rubric version: C0-draft-1.

- Context: a5p5. Image question: a snapshot showing where the student placed the 10 levees. The prompt does not ask for a description.
- Coded: The accompanying text only. The drawing (snapshot) is NOT coded.
- Paired with: 22390 (effectiveness judgement)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-021**: Where I put a levee matters, because water can go around the end of it. | A1 map (partial: the snapshot records where the 10 levees went) | The text says where the levees went and that placement matters. | Says placement does not matter. |

Correctness:

- `correct`: Text says where the levees are and whom they protect.
- `partially-correct`: Where only, or whom only.
- `incorrect`: Contradicts the task (no levees, or not 10 with no reason).
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Nothing describable.

Completeness: P1 where (required); P2 whom protected.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees, people-and-property. Reasoning expected (A1): design-decide, observe-report.

- CT evidence: SR-S1/E5 when Reasons about places.

### 22397 (a5p6, open response, follows a5p5)

**Prompt:** If you were a city official in Cedar Rapids, what changes would you suggest to decrease the risk of flood impacts in the future?

Rubric version: C0-draft-1.

- Teacher Edition, exemplar: Students may write different responses to this question, but exemplar answers should include discussions of how to reduce the impacts of flooding on communities. They may suggest levees, stream monitoring, reduced development in floodplains, and/or other solutions.
- Context: a5p6, Cedar Rapids hazard map. As a city official, what changes would decrease the risk of flood impacts? Teacher Edition: levees, stream monitoring, reduced development in floodplains, and other solutions.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-019**: A levee can keep water away from the place it protects. | A1 map (loose: levees are one suggestion) | Proposes levees or walls because they keep water away from what they protect. | Says levees cannot keep water away. |
| **ST-F-014**: Building on farmland and paving it can make floods bigger. | A1 map (loose: reduced development in floodplains is another) | Proposes less building or paving (or more permeable ground) because development makes floods bigger. | Says development does not matter. |
| **PROV-C6** (provisional, proposal-not-approved): A permeable buffer (green space, a park) between the river and the city lowers flood damage. | C0 | Proposes parks or green space by the river as a buffer (marked: proposal-not-approved). | Says green space makes no difference. |
| **PROV-C8** (provisional, proposal-not-approved): Reading a gauge: a river level (stage) or discharge above normal, or water over the bank in a gauge's cross-section, means flooding there. | C0 (not in A1's map for this question; the answer can plainly state it) | Proposes river gauges or monitoring to warn when the river is high. | not applicable here. |
| **ST-F-036**: A levee makes the river bank higher, so the river has to rise more before the land behind it floods. | C0 (not in A1's map for this question; the answer can plainly state it) | Explains a levee as raising the bank. | not applicable here. |

Correctness:

- `correct`: At least one measure that would lower flood impact, with how it lowers risk.
- `partially-correct`: Measures listed with no how.
- `incorrect`: Measures that would raise risk (pave more by the river) or unrelated.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 a measure (required); P2 how it lowers risk (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees, ground-cover, people-and-property. Reasoning expected (A1): design-decide, opinion-values.

- Field `measures_named` (many of levees-or-walls, dams-or-reservoirs, limit-floodplain-building, green-space-or-permeable-surfaces, move-or-raise-buildings, warning-monitoring-evacuation, drainage, other): Every measure proposed.
- CT evidence: CT-4.1/E5 when Applies module ideas to this city.

## Optional: open questions away from placements (6)

### 22247 (a1p6, open response)

**Prompt:** Explain your prediction. What is it about the topography that made you choose this area as most likely to flood first?

Rubric version: C0b-1. **C0b change:** Correctness judges the reason: a flat or low reason given for an area other than C is correct here (whether the area was right is 22246's key); the draft did not say.
**Hint:** Topography is the slope of the land.

- Teacher Edition, exemplar: Area C is the flattest area on the map, and it appears to be at the same level as the river. Areas A, B, and D are all uphill of the river, so area C is the most likely to flood first if the river water begins to rise.
- Context: a1p6, before the first Flood Explorer run. Explains the prediction in 22246 (which area floods first; key C, the flat area at river level). Hint: topography is the slope of the land. Teacher Edition: C is the flattest and at the same level as the river; A, B and D are uphill. Pairs with a1p7 (22249, 22250) for revision analysis.
- Coded: The whole answer text.
- Paired with: 22246 (the prediction (key C)); 22249 (did it flood in the run)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-001**: The areas next to the river and lower than it are the ones that flood. | A1 map (direct: explains the prediction by topography; TE exemplar names the flat area level with the river) | Says the chosen area floods first because it is flat, low or level with the river (or the others are uphill). | Says the steep or high area floods first. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-one-place-floods | ST-F-002 | Says only the chosen spot will flood and the rest stay dry (a prediction; checkable on a1p7). |

Correctness (C0b: correctness judges the topography reason only; whether the chosen area was right is scored from 22246's key.):

- `correct`: A topography reason consistent with ST-F-001 (flat, low, level with the river).
- `partially-correct`: Topography named without direction ("because of the slope"), or nearness to the river only.
- `incorrect`: Steep or high ground floods first (for example "water rushes down the steep slope and floods there").
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 names a topography feature (required); P2 contrasts with the other areas.

Support possible: cites-given-material, mechanism-only, assertion-only, none. No run is possible yet: the map image is cites-given-material. Single cause for several factors: not applicable. Factors expected: land-shape. Reasoning expected (A1): explain-cause.

- Field `area_named_in_text` (one of A, B, C, D, not-stated): The area the text names.
- CT evidence: CT-4.1/E2 when A prediction drawn from the topography idea.

### 22293 (a2p5, open response, follows a2p1)

**Prompt:** The Water Table is a factor in the Flood Diamond. How does the height of a water table contribute to the likelihood of flooding?

Rubric version: C0-draft-1.

- Teacher Edition, exemplar: If rainfall begins when the water table is low, then the ground will be able to absorb a lot of water and reduce the likelihood of flooding. If the water table is already high, however, then the likelihood of flooding is increased because the ground will be able to absorb less of the water before it becomes saturated.
- Context: a2p5, with the Lab water model (a simulation the student operates). How the height of the water table contributes to the likelihood of flooding. Teacher Edition: a low water table lets the ground absorb a lot; a high one means less absorption before saturation, so flooding is more likely.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-011**: When the water table starts high, even a smaller storm can flood the land. | A1 map (direct: TE exemplar: a high water table means less absorption before saturation, so flooding is more likely) | Says a higher water table makes flooding more likely (even with less rain). | Says the water table height does not matter, or a higher table makes flooding less likely. |
| **ST-F-034**: When the ground is already full of water, new rain cannot soak in, so it floods the land. | C0 | Says with a high water table the ground is already full or saturated, so it cannot absorb the rain. | Says ground that is already wet can still soak up as much rain. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-start-water-irrelevant | ST-F-010 | How wet the ground already is does not matter; only the storm does. |

Correctness:

- `correct`: Higher water table, more likely flooding, because the ground can absorb less (saturation).
- `partially-correct`: Direction without mechanism, or mechanism without the link to likelihood.
- `incorrect`: Reversed direction, or the water table does not matter.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 direction (required); P2 mechanism (absorption, saturation) (required).

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. The Lab water model on this page counts as the student's own run. Single cause for several factors: not applicable. Factors expected: water-table. Reasoning expected (A1): explain-cause.

- CT evidence: SR-S2/E5 when Contrasts high and low water tables.

### 22320 (a3p3, open response, follows a2p6)

**Prompt:** Would the likelihood of flooding increase as a result of the development of urban areas in Silver City? Why or why not?

Rubric version: C0-draft-1.

- Teacher Edition, exemplar: Yes, I think the likelihood of flooding would increase due to urban development. There are now paved roads, parking lots, buildings, and other impermeable surfaces right next to the river. This type of land cover cannot soak up any water and instead leaves it on the surface, meaning there would be more flooding.
- Context: a3p3, no simulation: comparing the Silverton map (1800s) with Silver City (today). Would urban development increase the likelihood of flooding? Teacher Edition: yes; paved roads, parking lots and buildings by the river cannot soak up water, so more flooding. A prediction tested on a3p4 (pairs with 22324, 22327 for revisions).
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-014**: Building on farmland and paving it can make floods bigger. | A1 map (direct: TE exemplar: development adds impermeable surface next to the river, so more flooding) | Predicts development increases flooding, for a reason about the ground or the water. | Predicts development will not change flooding. |
| **ST-F-035**: Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | C0 | Gives the runoff mechanism. | Says pavement soaks up water. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-flood-size-fixed-by-storm | ST-F-015 | No: the storm decides the flood, the map does not. |

Correctness:

- `correct`: Yes, with the impermeable-surface reason.
- `partially-correct`: Yes with a reason about people only (more people at risk: exposure, not likelihood), or yes with no reason.
- `incorrect`: No (or decrease), or a wrong mechanism.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 prediction (required); P2 reason (required).

Support possible: cites-given-material, cites-own-run, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: ground-cover, people-and-property. Reasoning expected (A1): predict, explain-cause.

- Field `prediction` (one of increase, no-change, decrease, depends, not-stated): The prediction stated.
- CT evidence: CT-4.1/E2 when A prediction from the permeability idea.

### 22348 (a4p3, open response, follows a3p4)

**Prompt:** A rainstorm caused this flood but it is sunny in the video. Explain how flooding can happen after it stops raining.

Rubric version: C0b-1. **C0b change:** A delay in the water's travel, drainage or flow, without the river being named, counts as water still coming (P1): correct.

- Teacher Edition, exemplar: Even after the rain has stopped, water from upstream can cause flooding for a long time as it flows down the river.
- Teacher Edition, teacherTip: In our Flood Explorer model, we do not address what happens up river. However, you can discuss this with students and elicit their ideas. How might heavy rain far up the river impact those living miles and miles downstream?
- Context: a4p3, a video of a flood on a sunny day. How can flooding happen after it stops raining? Teacher Edition: water from upstream keeps flooding as it flows down river. Teacher tip: the Flood Explorer does not address what happens up river. The module's only direct ask for ST-F-032.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-032**: A flood can keep going after the rain stops, because water is still flowing down the river from upstream. | A1 map (direct: TE exemplar: water from upstream keeps flooding after the rain stops) | Says flooding goes on or starts after the rain stops because water is still coming down the river (from upstream, from rain that fell elsewhere, runoff still reaching the river). | Says flooding cannot happen after the rain stops. |
| **ST-F-034**: When the ground is already full of water, new rain cannot soak in, so it floods the land. | C0 (not in A1's map for this question; the answer can plainly state it) | Says the ground is saturated so the water cannot soak in and stays. | Says the ground soaks it all up once the rain stops. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-F-floods-stop-with-rain | ST-F-009 | When the rain stops the flood is over (rejects the premise). |

Correctness:

- `correct`: Water still flowing down the river from upstream (or runoff still reaching the river) raises or keeps the flood after the rain stops. C0b: a delay in the water's travel or flow counts, without the river being named.
- `partially-correct`: Explains only persistence (water cannot drain or soak in and stays), or a true other cause (snowmelt, a dam release) not the one the page shows.
- `incorrect`: Says it cannot happen, or an unrelated cause.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 a source of water after the rain (required); P2 how it reaches this place.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: river-flow-upstream, water-table. Reasoning expected (A1): explain-cause.

- CT evidence: SR-S4/E5 when Reasons about the flood over time.; CT-4.2/E5 when Rejects the idea that the flood ends with the rain.

### 22355 (a4p4, open response, follows a3p4)

**Prompt:** Using your answer to the previous question, explain how a levee can reduce flood damage.

Rubric version: C0b-1. **C0b change:** A physical obstacle (a barrier or wall that blocks, holds back or contains the water) counts as a mechanism; a statement that the levee protects or keeps water out, without how, stays partially-correct.

- Teacher Edition, exemplar: Levees change the topography around a river by raising the banks to a higher elevations than they were naturally.
- Context: a4p4, no simulation. Using 22354 (which Flood Diamond side a levee changes most; key topography, Teacher Edition accepts permeability or water table), explain how a levee reduces flood damage. Teacher Edition exemplar: levees raise the banks higher than they were.
- Coded: The whole answer text.
- Paired with: 22354 (Flood Diamond side chosen)

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-019**: A levee can keep water away from the place it protects. | A1 map (direct: how a levee reduces damage: TE exemplar, it raises the banks) | Says a levee keeps water away from the places behind it. | Says levees cannot keep water out. |
| **ST-F-036**: A levee makes the river bank higher, so the river has to rise more before the land behind it floods. | C0 | Says a levee raises the bank or changes the topography, so the water must rise higher before it floods the land behind. | Says a levee does not change the height the water must reach. |

Correctness:

- `correct`: A plausible mechanism by which a levee keeps water from the protected area (a raised bank or barrier; Teacher Edition also accepts reasoning via permeability or the water table). C0b: barrier, wall, blocks, holds back or contains counts as a mechanism.
- `partially-correct`: Says it protects or reduces damage with no mechanism.
- `incorrect`: A wrong mechanism (it absorbs the rain, it lowers the rain).
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 mechanism (required); P2 link to less damage.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: levees, land-shape. Reasoning expected (A1): explain-cause.

- CT evidence: CT-4.1/E5 when Applies the Flood Diamond to levees.

### 22403 (a5p7, open response, follows a5p5)

**Prompt:** In what ways do changes in climate, such as temperature and precipitation, affect the risk of experiencing flood damage in the U.S.?

Rubric version: C0b-1. **C0b change:** A general statement that a changing climate dries places out so floods are fewer, with no region named, is now partially-correct (the regional answer, wetter places more and drier places fewer, stays correct).

- Teacher Edition, exemplar: Climate change is contributing to the increased risk of flooding in many of parts of the U.S. by: - Causing more heavy downpours, which overload a city's flood defense system like levees and dams. - Causing more precipitation throughout the entire year. The water table never falls and therefore is always near or at the surface of the land.
- Context: a5p7, after a map of regional flood trends (largest decrease: Southwest). How do changes in climate affect the risk of flood damage in the U.S.? Teacher Edition: more heavy downpours overload flood defences; more precipitation all year keeps the water table near the surface.
- Coded: The whole answer text.

| Candidate claim | Source | Asserted when | Denied when |
|---|---|---|---|
| **ST-F-026**: A heavier storm from a warmer climate can make floods bigger and longer. | A1 map (direct: TE exemplar: heavier downpours raise flood risk) | Says warming brings heavier or more frequent rain, so floods are bigger or more frequent. | Says climate change does not affect floods. |
| **ST-F-031**: Extreme rain and more pavement together make the city harder to protect. | A1 map (loose: if the answer adds development) | Adds that development together with heavier rain makes places harder to protect. | not applicable here. |
| **ST-F-011**: When the water table starts high, even a smaller storm can flood the land. | A1 map (loose: TE exemplar: the water table never falls) | Says more rain keeps the water table high, raising flood likelihood. | Says the water table does not matter. |
| **ST-F-034**: When the ground is already full of water, new rain cannot soak in, so it floods the land. | C0 (not in A1's map for this question; the answer can plainly state it) | Says saturated ground cannot absorb more rain. | Says wet ground absorbs more. |

| Misconception | Statement | Looks like here |
|---|---|---|
| MC-R-climate-only-warming-or-weird | — | Climate change means only warming, or causes unrelated things (earthquakes, acid rain). |
| MC-R-hedged-means-doubtful | — | Because scientists say "may" or "some", humans probably are not causing it. |
| MC-R-single-event-evidence | — | One storm proves or disproves climate change. |

Correctness:

- `correct`: Warming brings more water vapour or heavier, more frequent rain, so more or bigger floods and more risk; or a regional answer (wetter regions more, drier regions fewer).
- `partially-correct`: Says climate change raises flood risk with no mechanism, or a vague mechanism ("it is hotter"). C0b: also drying named as lowering floods with no region.
- `incorrect`: No effect, or a misconception as the reason.
- `off-topic-or-blank`: Set by response_status.
- `cannot-tell`: Unreadable.

Completeness: P1 a climate change (required); P2 its effect on floods (required); P3 link to damage or risk.

Support possible: cites-comparison, cites-own-run, cites-given-material, mechanism-only, assertion-only, none. Single cause for several factors: not applicable. Factors expected: climate, rain-amount, water-table. Reasoning expected (A1): explain-cause.

- CT evidence: SR-S4/E5 when Reasons about change over time.; CT-2.1/E5 when Brings several effects together.

## Multiple choice and fill-in, scored by script (28)

### 22246 (a1p6, multiple choice)

**Prompt:** Look at the map and make a prediction. If there was a large rain storm, and the river water began to rise, which area on the map do you think is likely to flood first?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: C is the area that is likely to flood first.
- Context: a1p6 prediction before the first run.
- Pair rule (with 22247, 22249): 22246 = C and 22249 = No is inconsistent with the model (area C floods in the a1p7 run); record as pair_flag "predicted-C-reported-not-flooded" for D1.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | A | incorrect | ST-F-001 denied (partial) |  |
| 2 | B | incorrect | ST-F-001 denied (partial) |  |
| 3 | C | correct | ST-F-001 asserted (direct) |  |
| 4 | D | incorrect | ST-F-001 denied (partial) |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- Note: A, B and D are uphill of the river (Teacher Edition); choosing them is coded as not holding ST-F-001 for this prediction (strength partial: a map-reading slip is also possible).

### 22249 (a1p7, multiple choice, same-page a1p7)

**Prompt:** Run the model and watch the area along the river. Did the area you predicted on the prior page flood in the model?

Rubric version: C0-draft-1.

- Teacher Edition, teacherTip: There is no correct answer to this question. Students may, or may not, have made an accurate prediction.
- Context: a1p7: did the predicted area flood?
- Run-dependent: prescribed set-up Silverton; heavy, long, medium.
- Pair rule (with 22246): Read with 22246: "No" after C is inconsistent with the model; "No" after A, B or D is the expected surprise.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Yes | no-key | — |  |
| 2 | No | no-key | EXP-F-surprising-outcome experience (partial) |  |

Correctness: mode `no-key`. Teacher tip: there is no correct answer.

### 22251 (a1p7, multiple choice, same-page a1p7)

**Prompt:** Examine the graph. What is the maximum total area flooded?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: About 1400 acres flood.
- Teacher Edition, teacherTip: Make sure students have set the Amount of Rain and Storm Duration to their maximum setting. They should keep the Starting Water Level at medium.
- Context: a1p7 graph reading: maximum total area flooded.
- Run-dependent: prescribed set-up Silverton; heavy rain, long storm, medium starting water level.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | 1000acres | incorrect | MC-F-graph-map-reading shown (partial) | Check the vertical axis on the graph in the Flood Explorer and try again. |
| 2 | 1200 acres | incorrect | MC-F-graph-map-reading shown (partial) | Check the vertical axis on the graph in the Flood Explorer and try again. |
| 3 | 1400 acres | correct | ST-F-003 asserted (direct) | Correct! The maximum flood area was around 2000 acres. |
| 4 | 1600 acres | incorrect | MC-F-graph-map-reading shown (partial) | Check the vertical axis on the graph in the Flood Explorer and try again. |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- **Authoring flag (owner):** the keyed option's feedback says "around 2000 acres", contradicting the key (1400) (A1 section 1). Correctness by the key (1400; our measured a1p7 run peaked at 1,361 acres, docs/completion/011-F6.md). No option says 2000, so the choice itself reads one way. But a student who checked the answer was shown "2000": later open answers that cite about 2000 acres on a1p7 should not be coded as a misreading (coders: code such a number as a cited own-run reading, not as other-wrong-idea).
- **Authoring flag (owner):** question-mark URL key on a1p7 (`&?veryLongStorm=false`, A1 section 4 item 1). If Concord's page did not apply the key, Very Long was offered on a1p7, and the Teacher Edition tip ("set the Amount of Rain and Storm Duration to their maximum setting") would lead to a Very Long run with a different peak and duration. Correctness is kept by the key; run_dependent is true so D1 checks the student's own run (B0 settles whether Very Long was offered).
- Note: A1 maps wrong options to MC-F-graph-map-reading (partial). Strictly, an axis-reading slip is a reading difficulty, not the belief that the graph adds nothing; the strength stays partial.

### 22252 (a1p7, multiple choice, same-page a1p7)

**Prompt:** Examine the graph. Approximately how many days did Silverton experience flooding?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: Silverton experienced flooding for approximately 4 days.
- Teacher Edition, teacherTip: If students have trouble reading the graph, consider projecting the model in front of the classroom. Explain the relationship between the flooding on the map and the graph.
- Context: a1p7 graph reading: days flooded.
- Run-dependent: prescribed set-up Silverton; heavy, long, medium.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | 2 days | incorrect | MC-F-graph-map-reading shown (partial); MC-F-floods-stop-with-rain shown (loose) | Check the horizontal axis on the graph in the Flood Explorer and try again. |
| 2 | 4 days | correct | ST-F-003 asserted (partial) | Correct! |
| 3 | 6 days | incorrect | MC-F-graph-map-reading shown (partial) | Check the horizontal axis on the graph in the Flood Explorer and try again. |
| 4 | 8 days | incorrect | MC-F-graph-map-reading shown (partial) | Check the horizontal axis on the graph in the Flood Explorer and try again. |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- **Authoring flag (owner):** question-mark URL key on a1p7 (`&?veryLongStorm=false`, A1 section 4 item 1). If Concord's page did not apply the key, Very Long was offered on a1p7, and the Teacher Edition tip ("set the Amount of Rain and Storm Duration to their maximum setting") would lead to a Very Long run with a different peak and duration. Correctness is kept by the key; run_dependent is true so D1 checks the student's own run (B0 settles whether Very Long was offered).
- Note: "2 days" cannot separate a horizontal-axis slip from counting only the rain days; both indications are kept with their strengths.

### 22259 (a1p8, multiple choice, follows a1p7)

**Prompt:** How certain are you about the likelihood of flooding in these areas?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: There is no correct answer to this question. *Flood risk is inherently uncertain* and impacts depend on multiple scientific, situational, and personal factors.
- Teacher Edition, teacherTip: If students struggle with this question, take some time to discuss the ways that explanations in science evolve based on new data. For more tips, see our guide to Teaching Uncertainty and Risk .
- Context: a1p8 certainty rating.
- Pair rule (with 22260): Read with 22260 (certainty_stated, certainty_reason_kinds).

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Very certain | no-key | — |  |
| 2 | Somewhat certain | no-key | — |  |
| 3 | Somewhat uncertain | no-key | — |  |
| 4 | Very uncertain | no-key | — |  |

Correctness: mode `no-key`. Teacher Edition: there is no correct answer; flood risk is inherently uncertain. The rating is recorded as an ordinal (1 very certain .. 4 very uncertain) and read with its paired explanation.

### 22266 (a2p1, multiple choice, same-page a2p1)

**Prompt:** Run the model selecting heavy rain and a long duration storm. (Keep the Starting Water Level at medium.) What is the maximum number of acres flooded during the storm?

Rubric version: C0-draft-1.
**Hint:** Hover over the graph line with your mouse to see the exact number of acres flooded. You can also use the Time (days) slider below the graph to rewind and replay the flood!

- Teacher Edition, correctExplanation: About 1400 acres are flooded. If students come up with incorrect responses, make sure that they are not adjusting the starting water level. That setting should be kept at medium for this investigation.
- Context: a2p1: maximum acres for heavy rain, long storm, medium water level.
- Run-dependent: prescribed set-up Silverton; heavy, long, medium.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | About 600 acres | incorrect | MC-F-graph-map-reading shown (partial) |  |
| 2 | About 1000 acres | incorrect | MC-F-graph-map-reading shown (partial) |  |
| 3 | About 1400 acres | correct | ST-F-003 asserted (direct) |  |
| 4 | About 1800 acres | incorrect | MC-F-graph-map-reading shown (partial) |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- Note: Teacher Edition: wrong answers often come from changing the starting water level; D1 checks the run.

### 22267 (a2p1, multiple choice, same-page a2p1)

**Prompt:** Do other combinations of Amount of Rain and Storm Duration cause flooding? Which of these scenarios results in flooding?

Rubric version: C0-draft-1.
**Hint:** Run three experiments by adjusting the Amount of Rain and Storm Duration. One with a very long storm and light rain, one with a long storm and medium rain, and one with a short storm with heavy rain. Make sure to look at the acres flooded graph for each experiment.

- Teacher Edition, correctExplanation: A long duration storm with a medium amount of rain will produce a flood in the Flood Explorer model. The other scenarios will not.
- Context: a2p1: which of three scenarios floods.
- Run-dependent: prescribed set-up Silverton; medium water level; three scenarios named in the hint.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Light rain with a very long duration | incorrect | MC-F-long-storm-always-floods shown (direct); ST-F-008 denied (partial) |  |
| 2 | Medium amount of rain with a long duration | correct | ST-F-008 asserted (direct) |  |
| 3 | Heavy rain with a short duration | incorrect | MC-F-heavy-rain-always-floods shown (direct); ST-F-008 denied (partial) |  |
| 4 | None of these scenarios produce a flood | incorrect | ST-F-008 denied (loose) |  |

Correctness: mode `key-two-readings`. 
- Reading `key` (as keyed): Option 2 (medium rain, long storm) correct; all others incorrect.
- Reading `runnable-only` (only runnable scenarios count as evidence): Correctness as keyed, but option 1 ("light rain with a very long duration") is marked untested-belief: Very Long is not offered on a2p1 (URL veryLongStorm=false, clean key), so the student could not run it; its misconception indication is a stated belief, not a reading of a run.
- **Authoring flag (owner):** option 1 and the hint name a storm (Very Long) that a2p1 does not offer (A1 section 1); each hinted run also changes both settings at once. Two readings kept (key, runnable-only). Whether light rain with a very long storm floods in the model is not established (the Teacher Edition says it does not); no indication about the model is drawn from option 1.

### 22273 (a2p2, multiple choice, follows a2p1)

**Prompt:** Which flood is more likely to occur?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: A 10-year flood is projected to occur once every ten years. These projections are based on historical data.
- Context: a2p2: which flood is more likely, 10-year or 500-year.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | 10-year flood | correct | ST-F-037 asserted (partial); ST-F-041 asserted (partial) | Correct! 10-year floods are expected to occur on average about once every 10 years. |
| 2 | 500-year flood | incorrect | MC-F-100yr-schedule shown (partial); MC-R-format-longer-likelier shown (loose); ST-F-037 denied (partial); ST-F-041 denied (partial) | Although there were several 500-year floods in Elkader, this was a very unlikely occurrence. 500-year floods are only expected to happen once every 500 years. |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- Note: Plan 015 A2c (2026-12-05): PROV-C5 renamed ST-F-037; ST-F-041 (the bigger a flood, the less often; an owner-added statement whose idea PROV-C5 carried) added beside it at the same strength, on the provisional row only.

### 22290 (a2p5, multiple choice, follows a2p1)

**Prompt:** Which of the following occurs when rain falls?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: The water table is the top of the water level both in the river and underground near the river. When rain falls it increases.
- Context: a2p5 (Lab water model): what happens to the water table when rain falls.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | The water table level near the river increases | incorrect | MC-F-groundwater-lake shown (loose) |  |
| 2 | The water table level in the river increases | incorrect | MC-F-rain-only-in-river shown (partial) |  |
| 3 | The water table both near and in the river increases | correct | — |  |
| 4 | The water table level in the river decreases | incorrect | — |  |
| 5 | The water table both near and in the river decreases | incorrect | — |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- Note: Options 4 and 5 (decreases) indicate no node of ours (other-wrong-idea).

### 22298 (a2p6, multiple choice, same-page a2p6)

**Prompt:** When the starting water level is low , which area(s) are likely to flood? Select all that apply.

Rubric version: C0-draft-1.
**Hint:** Remember to set the Amount of Rain to Heavy and the Storm Duration to Medium!

- Teacher Edition, correctExplanation: None of the areas are likely to flood when the starting water level is low.
- Context: a2p6: which areas flood at a LOW starting water level (key: none).
- Run-dependent: prescribed set-up Silverton; heavy rain, medium storm, low starting water level.
- Pair rule (with 22299): Pair with 22299. If the set of areas chosen at low equals the set chosen at high: MC-F-start-water-irrelevant shown (direct) and ST-F-011 denied. If the high set is larger (more areas flood at high): ST-F-011 asserted (direct). Otherwise: no pair indication.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Undeveloped area (gauge 1) | incorrect | — |  |
| 2 | Hidden Valley Farm (gauge 2) | incorrect | — |  |
| 3 | Near the edge of the town of Silverton (gauge 3) | incorrect | — |  |
| 4 | No flooding occurs anywhere. | correct | ST-F-011 asserted (partial) |  |

Correctness: mode `key`. multi-select rule, SCHEME.md section 11
- **Authoring flag (owner):** question-mark URL keys and a line break on a2p6 (A1 section 4 items 1 and 2). If Concord's page did not apply `?rainStrength`, heavy rain ran at the default strength (0.0075, not 0.009) and the keyed gauge outcomes may not hold. Correctness is kept by the key; run_dependent so D1 reads the student's own runs.

### 22299 (a2p6, multiple choice, same-page a2p6)

**Prompt:** When the starting water level is high , which area(s) are likely to flood? Select all that apply.

Rubric version: C0-draft-1.
**Hint:** Remember to set the Amount of Rain to Heavy and the Storm Duration to Medium!

- Teacher Edition, correctExplanation: All of the areas are likely to experience flooding when the water table is high. The flooding is more dramatic at stream gauges 1 and 3.
- Context: a2p6: which areas flood at a HIGH starting water level (key: all three gauges).
- Run-dependent: prescribed set-up Silverton; heavy rain, medium storm, high starting water level.
- Pair rule (with 22298): See 22298.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Undeveloped area (gauge 1) | correct | ST-F-011 asserted (partial) |  |
| 2 | Hidden Valley Farm (gauge 2) | correct | ST-F-011 asserted (partial) |  |
| 3 | Near the edge of the town of Silverton (gauge 3) | correct | ST-F-011 asserted (partial) |  |
| 4 | No flooding occurs anywhere. | incorrect | MC-F-start-water-irrelevant shown (partial) |  |

Correctness: mode `key`. multi-select rule, SCHEME.md section 11
- **Authoring flag (owner):** question-mark URL keys and a line break on a2p6 (A1 section 4 items 1 and 2). If Concord's page did not apply `?rainStrength`, heavy rain ran at the default strength (0.0075, not 0.009) and the keyed gauge outcomes may not hold. Correctness is kept by the key; run_dependent so D1 reads the student's own runs.

### 22300 (a2p6, multiple choice, same-page a2p6)

**Prompt:** Which area would be at the highest risk of flood damage when the water level is medium ? Remember to check the water level at all three gauges! Consider both the likelihood of flooding and the damage flooding can cause in the area.

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: When thinking about both the likelihood of flooding and the potential damage, the area around gauge 3 is at the highest risk. People and their property would be impacted by a flood in this area.
- Context: a2p6: highest risk of flood damage at a medium water level (key: gauge 3, the town).
- Run-dependent: prescribed set-up Silverton; heavy, medium storm, medium starting water level.
- Pair rule (with 22295, 22301): The basis of the choice is read in 22295 (risk_basis).

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Undeveloped area (gauge 1) | incorrect | MC-R-risk-is-flood-size-only shown (direct); ST-F-013 denied (partial) |  |
| 2 | Hidden Valley Farm (gauge 2) | incorrect | — |  |
| 3 | Near the edge of the town of Silverton (gauge 3) | correct | ST-F-013 asserted (direct); ST-F-022 asserted (partial) |  |
| 4 | No flooding risk anywhere. | incorrect | — |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- **Authoring flag (owner):** question-mark URL keys and a line break on a2p6 (A1 section 4 items 1 and 2). If Concord's page did not apply `?rainStrength`, heavy rain ran at the default strength (0.0075, not 0.009) and the keyed gauge outcomes may not hold. Correctness is kept by the key; run_dependent so D1 reads the student's own runs.
- Note: Option 2 (the farm) is not keyed and indicates no node: a farm holds property, so the choice may rest on either kind of reason; 22295 tells which.
- Note: "No flooding risk anywhere" may match a run under the default rain strengths; D1 checks.

### 22303 (a2p7, multiple choice, follows a2p6)

**Prompt:** What could have caused the Turkey River to flood to a 500 year level four times in 27 years? Check all that apply.

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: A lot of rain and a high water table are two possible causes.
- Context: a2p7: causes of four 500-year floods in 27 years (keys: more rain, high water table).

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | The area received higher than normal amounts of rain | correct | ST-F-026 asserted (partial) |  |
| 2 | The topography of the area changed | incorrect | — |  |
| 3 | The water table was higher than normal | correct | ST-F-011 asserted (partial); ST-F-034 asserted (loose) |  |
| 4 | The weather was much colder in the years of bad flooding | incorrect | — |  |

Correctness: mode `key`. multi-select rule, SCHEME.md section 11
- Note: Options 2 (topography changed) and 4 (colder weather) are A1's weak single-distractor ideas (M3); recorded as other-wrong-idea, no node.

### 22304 (a2p7, multiple choice, follows a2p6)

**Prompt:** Based on the number of large floods in the recent past, do you think it is likely that the Turkey River will have another 500 year flood soon?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: Even though it's called a 500 year flood, based on the data, there's no reason to think this trend will end soon.
- Context: a2p7: another 500-year flood soon? (key Yes).
- Pair rule (with 22305): The reason is read in 22305.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Yes | correct | ST-F-037 asserted (direct) |  |
| 2 | No | incorrect | MC-F-100yr-schedule shown (direct); MC-R-event-due shown (direct); ST-F-037 denied (direct) |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11

### 22323 (a3p4, multiple choice, same-page a3p4)

**Prompt:** Compare the Acres Flooded vs. Time graphs for Silverton in the past and Silver City now. How does the flooding duration ( number of days flooded ) change between the two maps?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: The flood lasts longer in the present.
- Context: a3p4: how flood duration changes, Silverton (given snapshot) against Silver City (own run).
- Run-dependent: prescribed set-up Silver City; heavy, long, high.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Flooding occurs for a longer duration in the past | incorrect | PROV-C9 denied (partial) |  |
| 2 | Flooding occurs for a longer duration now | correct | PROV-C9 asserted (direct); ST-F-014 asserted (partial) |  |
| 3 | Flooding occurs for the same duration now and in the past | incorrect | MC-F-flood-size-fixed-by-storm shown (direct) |  |
| 4 | No flooding occurs at both times | incorrect | MC-F-graph-map-reading shown (loose) |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- Note: C9 rule (SCHEME section 4): duration is coded under PROV-C9; ST-F-014 is given only at strength partial.

### 22324 (a3p4, multiple choice, same-page a3p4)

**Prompt:** Compare the Acres Flooded vs. Time graphs for Silverton in the past and Silver City now. How does the number of acres flooded change between the two?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: The flood covers more acres in the present.
- Context: a3p4: how the acres flooded change between the two maps.
- Run-dependent: prescribed set-up Silver City; heavy, long, high.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | More areas flooded now than the past | correct | ST-F-014 asserted (direct) |  |
| 2 | Less areas flooded now than the past | incorrect | ST-F-014 denied (direct) |  |
| 3 | Flooded areas remain the same between now and the past | incorrect | MC-F-flood-size-fixed-by-storm shown (direct); ST-F-014 denied (direct) |  |
| 4 | No areas flooded now and in the past | incorrect | — |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11

### 22325 (a3p4, multiple choice, same-page a3p4)

**Prompt:** Based on the model run for Silver City and Silverton, during which time would people be at a greater risk of flood damage?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: There are more people in Silver City than in Silverton. More people are now at risk of a flood than were in the past.
- Context: a3p4: which time would people be at greater risk (key: Silver City now). Its Teacher Edition explanation is population-only (A1 item M2).
- Run-dependent: prescribed set-up Silver City; heavy, long, high.
- Pair rule (with 22327): See correctness.pair_rule.
- **M2:** M2, owner ruling 2026-12-05: population-only justification coded as the misconception; see the paired rubric managed_interactive_22327 and its m2_justification_basis field, whose counts the owner wants monitored.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | People living in Silverton in the past | incorrect | ST-F-014 denied (loose) |  |
| 2 | People living in Silver City now | correct | ST-F-013 asserted (partial); ST-F-014 asserted (partial) |  |
| 3 | Same risks at both times | incorrect | MC-F-flood-size-fixed-by-storm shown (loose) |  |
| 4 | No risk at all at both times | incorrect | — |  |

Correctness: mode `key`.  M2 ruled by the owner 2026-12-05: a population-only justification is coded as the misconception (ST-F-016's rival idea). The choice itself is the same under either reading (Silver City now is keyed and is also right by our store); the ruling bites through the paired explanation 22327. Pair: Pair credit for ST-F-013: option 2 here AND 22327 m2_justification_basis = both. Option 2 here with 22327 = population-only: MC-R-risk-is-people-only shown (per the ruling). Keep the 22327 basis counts so the owner can monitor them.

### 22328 (a3p4, multiple choice, same-page a3p4)

**Prompt:** How certain are you that the people living in the time period that you chose in Question 14 are likely to experience a greater risk of flood damage?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: There is no correct answer to this question. *Flood risk is inherently uncertain* and impacts depend on multiple scientific, situational, and personal factors.
- Teacher Edition, teacherTip: If students struggle with this question, take some time to discuss the ways that explanations in science evolve based on new data. For more tips, see our guide to Teaching Uncertainty and Risk .
- Context: a3p4 certainty rating.
- Pair rule (with 22329): Read with 22329.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Very certain | no-key | — |  |
| 2 | Somewhat certain | no-key | — |  |
| 3 | Somewhat uncertain | no-key | — |  |
| 4 | Very uncertain | no-key | — |  |

Correctness: mode `no-key`. Teacher Edition: there is no correct answer; flood risk is inherently uncertain. The rating is recorded as an ordinal (1 very certain .. 4 very uncertain) and read with its paired explanation.
- **Authoring flag (owner):** the prompt says "Question 14", which does not match the file order (A1 section 1); it plainly means 22325. Recorded; no effect on coding.

### 22336 (a3p6, fill in, follows a3p4)

**Prompt:** While any one factor in the Flood Diamond could cause a flood, what combination of conditions would produce the most extreme floods? Fill in the blanks with high or low . Precipitation must be [blank-1]. Level of terrain must be [blank-2]. Permeability must be [blank-3]. Water table must be [blank-4].

Rubric version: C0-draft-1.

- Teacher Edition, exemplar: Precipitation must be: HIGH Level of terrain must be: LOW Permeability must be: LOW Water table must be: HIGH
- Context: a3p6 fill-in: the combination of Flood Diamond conditions that gives the most extreme floods.

Authoring key: [blank-1]=high, [blank-2]=low, [blank-3]=low, [blank-4]=high. Normalise: trim, lower case; accept exactly "high" or "low"; anything else is recorded as other (listed for review: "flat" for terrain is arguably right and is NOT auto-accepted).
Rule: correct: all four blanks match (high, low, low, high); partially-correct: one to three match; incorrect: none match; off-topic-or-blank: all empty.
- Indicates: ST-F-028 asserted (direct). ST-F-028 asserted when all four blanks match.

Correctness: mode `key`. fill-in rule below (fill.rule).

### 22354 (a4p4, multiple choice, follows a3p4)

**Prompt:** Which side of the Flood Diamond does building a levee change the most around the river?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: Students may select topography, permeability, or water table. Topography is the response that we are looking for as that is the most immediate change. However, in the next question, students may explain their reasoning for the other choices.
- Context: a4p4: which Flood Diamond side a levee changes most.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | It changes the precipitation that falls into the area | incorrect | — |  |
| 2 | It changes the topography around the river | correct | ST-F-036 asserted (direct); ST-F-019 asserted (partial) |  |
| 3 | It changes the permeability near the river | incorrect | — |  |
| 4 | It changes the water table of the area | incorrect | — |  |

Correctness: mode `key-two-readings`. 
- Reading `key` (as keyed): Option 2 (topography) correct; others incorrect.
- Reading `teacher-edition` (as the Teacher Edition allows): Options 2, 3 and 4 acceptable (the Teacher Edition: "Students may select topography, permeability, or water table"); option 1 (precipitation) incorrect.
- **Authoring flag (owner):** key narrower than the Teacher Edition (A1 section 1). Two readings kept.

### 22366 (a4p7, multiple choice, same-page a4p7)

**Prompt:** Gauge 1 is installed on the river between Waterwork Park and Retirement Village. Where should the levees be built?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: The retirement village is a vulnerable location that would benefit from the addition of levees. The park is uninhabited and, therefore, the risk to people is lower.
- Context: a4p7: where levees at gauge 1 should go (key: Retirement Village side).
- Run-dependent: prescribed set-up Silver City; heavy, long, medium.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Side of Waterwork Park | incorrect | MC-R-risk-is-flood-size-only shown (loose) |  |
| 2 | Side of Retirement Village | correct | ST-F-022 asserted (direct); ST-F-013 asserted (partial) |  |
| 3 | Both sides | incorrect | — |  |
| 4 | No levees are needed | incorrect | — |  |

Correctness: mode `key-two-readings`.  k3 ruled by the owner 2026-12-05 (docs/completion/OWNER-ANSWERS-2026-12-05.md, item k3-22366, answer "Treat as defensible"): "Both sides" (option 3) is a defensible design, not wrong. The reading `owner-k3` is the one the analysis should use from now on; the literal key is kept so the committed results (scored under it) can be compared. Aggregates already committed under the literal key were NOT recomputed: docs/completion/015-E1c.md lists what would change.
- Reading `key` (as keyed (the literal key; every result committed before 2026-12-05 used it)): Option 2 (Side of Retirement Village) correct; options 1, 3 and 4 incorrect.
- Reading `owner-k3` (as the owner ruled (k3, 2026-12-05)): Options 2 (Side of Retirement Village) and 3 (Both sides) correct; options 1 (Side of Waterwork Park) and 4 (No levees are needed) incorrect.
- **Authoring flag (owner):** key narrower than a defensible design: with enough levees, protecting both banks is defensible (C1-keyed-items.md section 2 flagged it; the owner ruled k3, 2026-12-05). Two readings kept (key, owner-k3); owner-k3 is the reading to use. Option 3 carries no claim indication: choosing both sides does not by itself show ST-F-022.

### 22369 (a4p7, multiple choice, same-page a4p7)

**Prompt:** How certain are you that levees minimized risks of flood damages in this area?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: There is no correct answer to this question. *Flood risk is inherently uncertain* and impacts depend on multiple scientific, situational, and personal factors.
- Teacher Edition, teacherTip: If students struggle with this question, take some time to discuss the ways that explanations in science evolve based on new data. For more tips, see our guide to Teaching Uncertainty and Risk .
- Context: a4p7 certainty rating.
- Pair rule (with 22370): Read with 22370.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Very certain | no-key | — |  |
| 2 | Somewhat certain | no-key | — |  |
| 3 | Somewhat uncertain | no-key | — |  |
| 4 | Very uncertain | no-key | — |  |

Correctness: mode `no-key`. Teacher Edition: there is no correct answer; flood risk is inherently uncertain. The rating is recorded as an ordinal (1 very certain .. 4 very uncertain) and read with its paired explanation.

### 22375 (a5p2, multiple choice, same-page a5p2)

**Prompt:** In an extreme rainfall event, many places will flood. Which of the following places, if they flooded, are likely to impact the most people? Check all that apply.

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: Students may have different answers for this question. They will justify them in the free response answer for Question 6. However, of all these locations, Bend Fields is the only one that isn't populated.
- Context: a5p2: places that, if flooded, impact the most people (multi-select; all keyed except Bend Fields).

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Hospital | correct | — |  |
| 2 | Bend Elementary | correct | — |  |
| 3 | Airport | correct | — |  |
| 4 | Retirement Village | correct | — |  |
| 5 | Bend Fields | incorrect | ST-F-022 denied (loose) |  |
| 6 | Hidden Valley Farms | correct | — |  |

Correctness: mode `key`. multi-select rule, SCHEME.md section 11
- Derived `bend_fields_selected`: yes if option 5 (Bend Fields) is chosen. The Teacher Edition: answers may differ, but Bend Fields is the only unpopulated place. This field, not the exact-key match, is the ST-F-022 signal.
- Note: Teacher Edition says students may have different answers; the scheme's multi-select rule still applies to correctness, and the derived field is kept apart from it.

### 22377 (a5p2, fill in, same-page a5p2)

**Prompt:** Record the number of acres flooded in each experiment. In the heavy and long rainfall experiment, [blank-1] acres were flooded. In the extreme and very long rainfall experiment, [blank-2] acres were flooded.

Rubric version: C0-draft-1.

- Teacher Edition, exemplar: The answers are approximately 1800 and 3250 acres respectively.
- Context: a5p2 fill-in: acres flooded in the heavy-and-long run ([blank-1]) and the extreme-and-very-long run ([blank-2]).
- Run-dependent: prescribed set-up Silver City; run 1 heavy, long, high; run 2 extreme, very long, high.

Authoring key: [blank-2]=1800, [blank-1]=3250. Normalise: parse the first number in each blank (commas removed); non-numbers recorded as unparsed.
- Reading `exemplar` (as the Teacher Edition exemplar ("approximately 1800 and 3250 acres respectively")): [blank-1] near 1800 and [blank-2] near 3250 is correct; one of the two is partially-correct; neither is incorrect.
- Reading `matchTerm` (as the authoring's matchTerm ([blank-1]=3250, [blank-2]=1800)): Literal key, kept only so both readings exist.
- Tolerance: "near" = within 10% of the value. This tolerance is C0's choice, flagged for the owner; the raw parsed numbers are kept so any tolerance can be applied later.
- Derived `order`: blank2-greater indicates ST-F-026 asserted (the extreme storm floods more acres) regardless of the key; blank1-greater indicates ST-F-026 denied (strength partial: may be a transposition).
- Indicates: ST-F-026 asserted (direct); ST-F-003 asserted (partial). ST-F-026 from the derived order; ST-F-003 when both blanks are near a run's peak under the exemplar reading.

Correctness: mode `key-two-readings`. fill-in readings below (fill.readings); both are computed and kept.
- **Authoring flag (owner):** fill-in key looks swapped (A1 section 1). Two readings kept; the exemplar reading is the one the analysis should use unless the owner rules otherwise. Recorded so the data can be read either way.

### 22378 (a5p2, multiple choice, same-page a5p2)

**Prompt:** How many days did the Silver City area stay flooded in each rainfall experiment?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: In the extreme case, there is flooding for more than 11 days.
- Context: a5p2: days flooded in each run.
- Run-dependent: prescribed set-up Silver City; heavy, long, high; then extreme, very long, high.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | 1 day vs. more than 5 days | incorrect | MC-F-floods-stop-with-rain shown (partial) |  |
| 2 | 4 days vs. more than 11 days | correct | ST-F-026 asserted (direct); ST-F-032 asserted (partial) |  |
| 3 | 6 days vs. more than 15 days | incorrect | MC-F-graph-map-reading shown (loose) |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11

### 22383 (a5p4, multiple choice, same-page a5p4)

**Prompt:** Examine the graphs for both maps. Which map was flooded for a longer amount of time (number of days)?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: Both experienced flooding but the Silver Metropolis map experienced more time flooded than Silver City.
- Context: a5p4: which map floods for longer.
- Run-dependent: prescribed set-up Silver Metropolis; heavy, long, high.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Silver City Map | incorrect | PROV-C9 denied (partial) |  |
| 2 | Silver Metropolis Map | correct | PROV-C9 asserted (direct); ST-F-027 asserted (partial) |  |
| 3 | Both maps were flooded for the same amount of time | incorrect | MC-F-flood-size-fixed-by-storm shown (direct) |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- **Authoring flag (owner):** question-mark `?rainStrength` on a5p4 (A1 section 4 item 1). Rain strengths may have been the defaults on Concord's page. The comparison between maps under one storm is expected to hold either way, but this is not verified; run_dependent.

### 22385 (a5p4, multiple choice, same-page a5p4)

**Prompt:** Based on the model run for Silver Metropolis compared to Silver City, who would be at a greater risk of flood damage?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: Due to the increased in developed land and impermeable surfaces, the extent and duration of flooding will be greater in Silver Metropolis. In addition, due to the population increase, there will be significantly more people living in the area who would be at risk.
- Context: a5p4: who is at greater risk (key: Silver Metropolis in the future). Its Teacher Edition explanation gives both reasons (not an M2 item).
- Run-dependent: prescribed set-up Silver Metropolis; heavy, long, high.
- Pair rule (with 22384): The basis is read in 22384 (risk_basis).

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | People living in Silver City currently | incorrect | ST-F-027 denied (loose) |  |
| 2 | People living in Silver Metropolis in the future | correct | ST-F-013 asserted (partial); ST-F-027 asserted (partial) |  |
| 3 | Same risks at both times | incorrect | MC-F-flood-size-fixed-by-storm shown (loose) |  |
| 4 | No risk at all at both times | incorrect | — |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11

### 22388 (a5p4, multiple choice, same-page a5p4)

**Prompt:** Examine the graphs for both maps. Which map shows flooding over a larger area (number of acres flooded)?

Rubric version: C0-draft-1.

- Teacher Edition, correctExplanation: Both experienced flooding but the Silver Metropolis map experienced more acres flooded than Silver City.
- Context: a5p4: which map floods a larger area.
- Run-dependent: prescribed set-up Silver Metropolis; heavy, long, high; against the given Silver City snapshot.

| # | Option | Key | Indicates | Feedback |
|---|---|---|---|---|
| 1 | Silver City Map | incorrect | ST-F-027 denied (direct) |  |
| 2 | Silver Metropolis Map | correct | ST-F-027 asserted (direct) |  |
| 3 | Both maps were flooded over the same amount of area | incorrect | MC-F-flood-size-fixed-by-storm shown (direct); ST-F-027 denied (direct) |  |

Correctness: mode `key`. single-answer rule, SCHEME.md section 11
- **Authoring flag (owner):** question-mark `?rainStrength` on a5p4 (A1 section 4 item 1). Rain strengths may have been the defaults on Concord's page. The comparison between maps under one storm is expected to hold either way, but this is not verified; run_dependent.

