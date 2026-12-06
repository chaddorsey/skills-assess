// Plan 015 unit C0 (drafting half), 2026-12-05. Authored rubric content for the open-response and image questions on
// A1's coding list (docs/analysis/flood-data/A1-questions-to-claims.md section 7): 21 tier 1, 11 tier 2, 6 optional.
// Written from curriculum sources only (the authoring via tools/flood-data/question-map.json, the teacher materials,
// docs/pedagogy/store/authored/). NO student answer was read. Every example answer is INVENTED by the C0 agent.
// build.mjs merges this with the question map (prompt, type, page, Teacher Edition text) and writes the rubric JSONs.
// Meaning of every field: tools/flood-data/rubrics/SCHEME.md.

const ALL_SUPPORT = ['cites-comparison', 'cites-own-run', 'cites-given-material', 'mechanism-only', 'assertion-only', 'none'];
const NO_RUN_SUPPORT = ['cites-given-material', 'mechanism-only', 'assertion-only', 'none'];
const NA = { applicable: false, when: 'not-applicable: the page varied one thing, or the question names one factor.' };
const CERT_FIELDS = [
  { name: 'certainty_stated', values: ['certain', 'uncertain', 'mixed', 'not-stated'], definition: 'The certainty the text states (the paired rating is supplied separately and is not copied here). "mixed": sure of one part, unsure of another.' },
  { name: 'certainty_reason_kinds', values: ['model-evidence', 'given-material-evidence', 'personal', 'structural', 'metrical', 'temporal', 'translational', 'general-knowledge', 'general-uncertainty', 'none-given'], multi: true, definition: 'What the certainty rests on, using the uncertainty types of the teacher guide "Teaching Uncertainty and Risk" (docs/inputs/teacher/flooding-model/gdoc-1IIZ0...): model-evidence (what a run showed); given-material-evidence (photos, maps, page text); personal ("I just know", a feeling, own experience); structural (the model leaves things out or is simpler than real life); metrical (reading or measuring was hard or rough); temporal (the future may differ from the past, things change); translational (people may act differently, communicating it). Added by C0b (development sample, 2026-12-05): general-knowledge (what the student knows about floods or levees in general, not from this model or page: levees have a design capacity, levees can fail, how rain behaves); general-uncertainty (forecasts, weather or risk are uncertain in general, naming no limit of the model and no evidence). none-given when no reason is stated.' },
];
const ST018 = (q) => ({ id: 'ST-F-018', asserted_when: `The answer gives (or plainly implies) how sure the student is AND explains it with something ${q}.`, denied_when: 'not applicable here (a practice; it has no stated opposite in this question).' });
const RISK_BASIS = (name) => ({ name, values: ['population-only', 'exposure-or-extent-based', 'both', 'neither-or-other', 'cannot-tell'], definition: 'What the risk judgement rests on. population-only: only who or what is there (more people, homes, buildings, hospital, airport, things to lose), with nothing about how likely, how big or how long the flood is. exposure-or-extent-based: only the flood itself (the place floods, more acres, floods longer, more likely, lower ground, less permeable ground), nothing about who is there. both: at least one reason of each kind. neither-or-other: a reason of neither kind. cannot-tell: the coder cannot place the reason. Buildings or homes named only as things that get damaged or hold people count as population; named as pavement or surfaces that stop water soaking in they count as exposure-or-extent. Rules added by C0b (development sample, 2026-12-05), because real answers fell between the values: (a) only reasons about the area or time CHOSEN count (an answer that weighs another place as flooding more but this one as having more to lose has a population reason only for the chosen place); (b) a flooding reason says the place floods, is likely to flood, or that water reaches it; a conditional statement of damage in case of a flood is not a flooding reason; (c) damage, danger or harm named without saying who or what is there is not a population reason, and people counted as affected only because a bigger area floods is an extent reason; (d) technical vocabulary for people or property at stake (the hazard-science sense of exposure, valuables or communities in the flood\'s path) is a population reason.' });

export const OPEN = {
  // ---------------------------------------------------------------- tier 1
  '22250': {
    tier: 'tier-1',
    context: 'a1p7. The student ran one prescribed storm on Silverton (heavy rain, long storm, medium starting water level) to check the prediction made on a1p6 (22246, key: area C, the flat low area). The prompt itself states that more than one area flooded.',
    paired_with: [{ id: '22246', relation: 'the prediction being checked' }, { id: '22249', relation: 'did the predicted area flood (yes/no)' }],
    run_dependent: true, prescribed_setup: 'Silverton; heavy rain, long storm, medium starting water level; one run.',
    claims: [
      { id: 'ST-F-001', asserted_when: 'Says the other flooded areas are low, low-lying, flat, at or near the level of the river, in the floodplain, OR next to / close to the river (either is enough).', denied_when: 'Says the areas flooded because they are high ground or on slopes, or that height and closeness to the river have nothing to do with where it floods.' },
      { id: 'ST-F-004', asserted_when: 'Names BOTH the rain (how much, how long, the storm) AND the lie of the land as deciding together where the water went.', denied_when: 'Says where it floods depends only on where or how much rain fell, whatever the land is like.' },
    ],
    misconceptions: [{ id: 'MC-F-one-place-floods', looks_like: 'Treats the extra flooded areas as an accident, a fault of the model, or a surprise that should not have happened; or says only the predicted spot "should" have flooded.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Explains the other flooded areas by their topography in ST-F-001\'s sense: low, low-lying or flat land (at about the river\'s level), with or without nearness to the river.',
      'partially-correct': 'A true but incomplete spatial reason: only that the areas are near or next to the river; or only that water "spread out" there; or a topography reason with a wrong extra reason alongside.',
      incorrect: 'No reason about WHERE (only "it rained a lot", "the river overflowed"), or a wrong reason (high or steep ground floods first; people or buildings made it flood; the model is random).',
      'off-topic-or-blank': 'Set by response_status, or an answer about something other than why the areas flooded.',
      'cannot-tell': 'A vague locator with no feature named ("because of where they are", "because of the land there") that could mean height or something else.',
    } },
    completeness: [
      { id: 'P1', part: 'names a land-shape feature of the flooded areas (low, flat, elevation, slope)', required: true },
      { id: 'P2', part: 'names nearness to the river', required: false },
      { id: 'P3', part: 'relates the other areas to the predicted one (similar ground, same as the one I chose)', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['land-shape', 'river-flow-upstream', 'rain-amount'],
    ct_evidence: [
      { id: 'CT-3.2', kind: 'E5', counts_when: 'The reason rests on what the run showed (which places were under water) rather than on opinion.' },
      { id: 'CT-4.1', kind: 'E5', counts_when: 'Applies the general idea (low land by the river floods) to name the specific places that flooded.' },
      { id: 'SR-S1', kind: 'E5', counts_when: 'Names places on the map (space).' },
    ],
    examples: [
      { level: 'correct', text: 'The other places were also flat and low down next to the river, like the place I picked, so the water spread onto them too.', why: 'ST-F-001 asserted (low, flat, next to the river); P1, P2, P3 present.' },
      { level: 'partially-correct', text: 'They were close to the river so the water reached them.', why: 'Nearness only; no land-shape feature (P1 absent).' },
      { level: 'incorrect', text: 'It flooded more because the storm was really big.', why: 'Explains flooding, not where; no spatial reason.' },
      { level: 'off-topic-or-blank', text: 'idk', why: 'response_status dont-know.' },
      { level: 'cannot-tell', text: 'Because of how it is over there.', why: 'No feature named; the coder cannot tell what is meant.' },
    ],
  },

  '22255': {
    tier: 'tier-1',
    context: 'a1p8. A satellite picture of the Missouri River at Omaha. The page text says topography decides which areas flood and changes very little over time. The student ran the a1p7 model one page earlier.',
    run_dependent: false,
    claims: [
      { id: 'ST-F-001', asserted_when: 'Says the areas that flooded are low, low-lying, flat or in the floodplain by the river, or that areas on higher ground or up slopes did not flood.', denied_when: 'Says higher or steeper ground floods, or that the height of the land does not decide which areas flood.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'Uses topography: the flooded areas are low or flat land near the river, and/or the dry areas are higher or steeper.',
      'partially-correct': 'Topography named but vague about direction ("because of the topography", "the slope") with nearness to the river; or nearness to the river only.',
      incorrect: 'Does not use topography (only soil, buildings, rain), or uses it the wrong way round (high or steep land floods).',
      'off-topic-or-blank': 'Set by response_status, or not about why some areas flooded.',
      'cannot-tell': 'Names topography with no direction and nothing else ("it was the topography").',
    } },
    completeness: [
      { id: 'P1', part: 'flooded areas are low or flat', required: true },
      { id: 'P2', part: 'areas not flooded are higher or steeper', required: false },
      { id: 'P3', part: 'nearness to the river', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    support_note: 'An analogy to the Silverton run ("like in the Flood Explorer") is cites-own-run; the photo alone is cites-given-material.',
    single_cause: NA,
    factors_expected: ['land-shape'],
    ct_evidence: [
      { id: 'CT-4.1', kind: 'E5', counts_when: 'Applies the topography idea from the model to the new place (Omaha).' },
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Brings together the model run and the photo.' },
    ],
    examples: [
      { level: 'correct', text: 'The flat low land beside the river flooded, but the land up on the hills stayed dry because the water could not climb up there.', why: 'P1 and P2; ST-F-001 asserted; mechanism stated.' },
      { level: 'partially-correct', text: 'Because of the slope and they are by the river.', why: 'Topography named without direction; nearness given.' },
      { level: 'incorrect', text: 'The places with more houses flooded because houses block the water.', why: 'Does not use topography.' },
      { level: 'off-topic-or-blank', text: 'This photo is really cool.', why: 'Not about the question.' },
      { level: 'cannot-tell', text: 'Topography.', why: 'One word; no direction; the coder cannot tell what the student holds.' },
    ],
  },

  '22258': {
    tier: 'tier-1',
    context: 'a1p8. Follows the yes/no 22257 ("Is it likely that the same areas will flood again in the next heavy rainstorm?", key: Yes). The page says topography changes very little over time.',
    paired_with: [{ id: '22257', relation: 'the yes/no this answer explains (key Yes)' }],
    claims: [
      { id: 'ST-F-001', asserted_when: 'Says the areas will flood again because they are low, flat or next to the river, or because water from higher ground flows into them.', denied_when: 'Says the low areas by the river are no more likely to flood than anywhere else.' },
      { id: 'ST-F-037', source: 'C0', asserted_when: 'Says that because these areas have flooded before, they are likely to flood again (a flood is a likelihood, it can happen again soon), or that floods there are not "used up".', denied_when: 'Says that because they just flooded, they will not flood again for a long time, or only after a set number of years.' },
    ],
    misconceptions: [
      { id: 'MC-R-event-due', looks_like: 'A big flood just happened, so another cannot happen soon; or floods are rare and random so these areas are not likely to flood again.' },
      { id: 'MC-F-100yr-schedule', source: 'A1 map via paired 22257', looks_like: 'Floods come on a schedule (once every so many years), so the next one is far off.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'Says they are likely to flood again AND gives a topography reason (low, flat, near the river; the land does not change).',
      'partially-correct': 'Says likely again with a reason that is only the past ("they flooded before") or only rain; or gives the topography reason but leaves the prediction hedged or unstated.',
      incorrect: 'Says they are not likely to flood again, or gives a schedule or "already happened" reason.',
      'off-topic-or-blank': 'Set by response_status, or not about whether these areas flood again.',
      'cannot-tell': 'States a yes or no with a reason the coder cannot read either way.',
    } },
    completeness: [
      { id: 'P1', part: 'states whether the areas are likely to flood again', required: true },
      { id: 'P2', part: 'gives a topography reason', required: true },
      { id: 'P3', part: 'notes the land changes little over time', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['land-shape', 'rain-amount'],
    fields: [{ name: 'flood_again', values: ['yes', 'no', 'depends', 'not-stated'], definition: 'The prediction the text states (not copied from 22257).' }],
    ct_evidence: [
      { id: 'CT-4.1', kind: 'E2', counts_when: 'Draws a specific prediction for these areas from the general topography idea.' },
      { id: 'CT-4.2', kind: 'E5', counts_when: 'Explicitly rejects the "it already happened, so not soon" reasoning.' },
      { id: 'SR-S4', kind: 'E5', counts_when: 'Reasons about change or no change over time (land stays the same; floods recur).' },
    ],
    examples: [
      { level: 'correct', text: 'Yes, they are still low and right next to the river and the land will not change, so the next big storm will flood them again.', why: 'P1, P2, P3; ST-F-001 asserted; ST-F-037 not-addressed.' },
      { level: 'partially-correct', text: 'Yes because they already flooded once so it can happen again.', why: 'Past only, no topography; ST-F-037 asserted.' },
      { level: 'incorrect', text: 'No, a flood that big only happens every hundred years so it will not be back for a long time.', why: 'MC-F-100yr-schedule shown; ST-F-037 denied.' },
      { level: 'off-topic-or-blank', text: 'I hope nobody got hurt.', why: 'Not about the question.' },
      { level: 'cannot-tell', text: 'Maybe because of that.', why: 'No referent for the reason.' },
    ],
  },

  '22269': {
    tier: 'tier-1',
    context: 'a2p1, the only placement where the student chooses the storm. This prompt holds heavy rain and a medium starting water level and asks the student to vary the storm duration (short, medium, long; Very Long is not offered on a2p1). Teacher Edition: heavy rain with a short duration does not flood.',
    run_dependent: true, prescribed_setup: 'Silverton; heavy rain; medium starting water level; storm duration varied (short, medium, long).',
    claims: [
      { id: 'ST-F-008', asserted_when: 'Names the short storm as the one where heavy rain does not flood, or otherwise says heavy rain needs a long enough storm to flood (amount alone does not decide). In this question\'s frame the one word "short" asserts it.', denied_when: 'Says heavy rain floods at every duration, or that duration makes no difference.' },
      { id: 'ST-F-007', asserted_when: 'Describes keeping the rain (and water level) the same and changing only the duration as how the answer was found.', denied_when: 'not applicable here.' },
    ],
    misconceptions: [{ id: 'MC-F-heavy-rain-always-floods', looks_like: 'Says no duration avoids flooding with heavy rain ("it always floods", "none").' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Names short as the (only) duration that does not flood.',
      'partially-correct': 'Names short together with another duration (medium or long) as not flooding.',
      incorrect: 'Names only medium or long; names Very Long (not offered here); or says every duration floods.',
      'off-topic-or-blank': 'Set by response_status, or not about storm duration.',
      'cannot-tell': 'Names a duration ambiguously ("the smallest one" with no scale; "the first one").',
    } },
    completeness: [
      { id: 'P1', part: 'names a duration', required: true },
      { id: 'P2', part: 'reports what happened at the other durations', required: false },
      { id: 'P3', part: 'cites a reading (acres, the graph, no flooding shown)', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['storm-length', 'rain-amount'],
    fields: [{ name: 'durations_named_as_not_flooding', values: ['short', 'medium', 'long', 'very-long', 'none-all-flood'], multi: true, definition: 'Every duration the text names as one where heavy rain does not flood; none-all-flood when it says every duration floods.' }],
    ct_evidence: [
      { id: 'SR-S2', kind: 'E5', counts_when: 'Reports outcomes for two or more durations (reasoning across conditions).' },
      { id: 'CT-3.2', kind: 'E5', counts_when: 'The answer rests on what the runs showed (a reading, the graph).' },
    ],
    examples: [
      { level: 'correct', text: 'Short. With a short storm the graph stayed at zero acres, but medium and long both flooded.', why: 'P1, P2, P3; cites-comparison; ST-F-008 asserted.' },
      { level: 'partially-correct', text: 'Short and medium.', why: 'Short plus a duration that floods (Teacher Edition: medium to long floods).' },
      { level: 'incorrect', text: 'None of them, heavy rain always floods the town.', why: 'MC-F-heavy-rain-always-floods; ST-F-008 denied.' },
      { level: 'off-topic-or-blank', text: 'Set the amount of rain to heavy and starting water level to medium.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'The first one.', why: 'Which duration "first" means is unknown.' },
    ],
  },

  '22268': {
    tier: 'tier-1',
    context: 'a2p1. After the student\'s own runs varying rain amount and storm duration (water level held at medium). Teacher Edition exemplar: the two are connected; heavy rain does not flood unless the storm lasts medium to long, and a long storm does not flood with light rain; it takes a combination. The summary-table guide adds: light rain never resulted in a flood.',
    run_dependent: true, prescribed_setup: 'Silverton; medium starting water level; rain amount and storm duration chosen by the student.',
    claims: [
      { id: 'ST-F-008', asserted_when: 'Says both the amount of rain and the storm duration affect flooding (both named as mattering), in any form: together, combined, more and longer means more flooding, one needs the other.', denied_when: 'Says only one of them matters, or that one of them has no effect.' },
      { id: 'ST-F-007', asserted_when: 'Describes changing one setting at a time to find out.', denied_when: 'not applicable here.' },
    ],
    misconceptions: [
      { id: 'MC-F-heavy-rain-always-floods', looks_like: 'Heavy rain floods whatever the duration.' },
      { id: 'MC-F-long-storm-always-floods', looks_like: 'A long storm floods even with light rain.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'Both factors raise the likelihood of flooding AND the answer says they depend on each other (one alone is not enough; heavy-but-short or light-but-long does not flood; it takes both).',
      'partially-correct': 'Both factors named as raising flooding, but independently ("more rain and longer storms mean more floods"); or one factor\'s effect described correctly and the other not mentioned.',
      incorrect: 'One factor alone decides (shows either misconception); a factor has the wrong direction (more rain, less flooding); or neither matters.',
      'off-topic-or-blank': 'Set by response_status, or not about rain and duration.',
      'cannot-tell': 'Names both with no direction or relation ("they both affect it in different ways").',
    } },
    completeness: [
      { id: 'P1', part: 'effect of the amount of rain', required: true },
      { id: 'P2', part: 'effect of the storm duration', required: true },
      { id: 'P3', part: 'how the two depend on each other', required: true },
      { id: 'P4', part: 'refers to people or likelihood in Silverton (the prompt\'s frame)', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: { applicable: true, when: 'yes when the answer explains flooding by only one of rain amount and storm duration, although the page and the prompt vary both.' },
    factors_expected: ['rain-amount', 'storm-length'],
    fields: [{ name: 'relation_form', values: ['interaction', 'additive', 'one-factor', 'no-relation-stated'], definition: 'interaction: says the two depend on each other (one alone is not enough). additive: both increase flooding, said independently. one-factor: only one named as mattering. no-relation-stated: neither relation is stated.' }],
    ct_evidence: [
      { id: 'SR-S3', kind: 'E5', counts_when: 'relation_form is interaction.' },
      { id: 'SR-S2', kind: 'E5', counts_when: 'Reports outcomes under two or more storms.' },
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Brings several runs together into one statement.' },
      { id: 'CT-3.2', kind: 'E5', counts_when: 'Rests on the runs ("when I ran...").' },
    ],
    examples: [
      { level: 'correct', text: 'You need both. When I did heavy rain but short it did not flood and light rain for a long time did not either, it only floods when there is a lot of rain for long enough.', why: 'P1 to P3; relation_form interaction; cites-comparison.' },
      { level: 'partially-correct', text: 'The more rain and the longer it rains the more it floods.', why: 'Additive; no dependence stated.' },
      { level: 'incorrect', text: 'Only the amount of rain matters, heavy rain floods it every time.', why: 'One factor; MC-F-heavy-rain-always-floods; ST-F-008 denied.' },
      { level: 'off-topic-or-blank', text: 'lol', why: 'joke-or-refusal.' },
      { level: 'cannot-tell', text: 'They both affect it in their own ways.', why: 'No direction or relation.' },
    ],
  },

  '22295': {
    tier: 'tier-1',
    context: 'a2p6. Explains the choice made in 22300 ("Question 21": which area is at the highest risk of flood damage at a medium starting water level, considering likelihood and damage; key: near the edge of Silverton, gauge 3) using the student\'s snapshot. The page prescribes heavy rain, medium storm, three runs at low, medium and high water level, and the three gauges.',
    paired_with: [{ id: '22300', relation: 'the risk choice explained (key: gauge 3, the town)' }, { id: '22301', relation: 'the snapshot and its description' }],
    run_dependent: true, prescribed_setup: 'Silverton; heavy rain, medium storm; starting water level low, medium, high; gauges 1 to 3.',
    claims: [
      { id: 'ST-F-013', asserted_when: 'Justifies the risk by BOTH the place flooding (or being likely to flood) AND people or property being there.', denied_when: 'Says it does not matter whether people live there, or that it does not matter whether it floods, for judging risk.' },
      { id: 'ST-F-022', asserted_when: 'Says flooding where people, homes, roads or the store are does more harm than flooding empty or undeveloped land.', denied_when: 'Says flooding the undeveloped area is just as harmful as flooding the town.' },
      { id: 'ST-F-011', asserted_when: 'Names the starting water level or water table as part of why the place floods (or would flood less if lower).', denied_when: 'Says the starting water level made no difference to the flooding.' },
      { id: 'PROV-C8', source: 'C0', asserted_when: 'Reads a gauge: water above the bank, above normal or high in the cross-section at a gauge means flooding there.', denied_when: 'Reads a gauge the opposite way (water over the bank means no flooding).' },
    ],
    misconceptions: [
      { id: 'MC-R-risk-is-flood-size-only', looks_like: 'The reason is only that the area floods the most or the water is highest there, with nothing about people or property (often with gauge 1).' },
      { id: 'MC-R-risk-is-people-only', looks_like: 'The reason is only that people live there, with nothing about whether or how much it floods.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'Explains gauge 3 (the town) with both a flooding reason (the snapshot or gauge shows water at or over the bank there) and a people-or-property reason.',
      'partially-correct': 'Gauge 3 with only one of the two reasons; or gauge 2 (the farm) justified by both flooding and property.',
      incorrect: 'Gauge 1 justified by flood size alone; "no risk anywhere"; or a reason that contradicts the choice.',
      'off-topic-or-blank': 'Set by response_status, or not about the risk choice.',
      'cannot-tell': 'The area meant cannot be identified and the reason is vague.',
    } },
    completeness: [
      { id: 'P1', part: 'names the area (or gauge) chosen', required: true },
      { id: 'P2', part: 'a flooding or likelihood reason', required: true },
      { id: 'P3', part: 'a people-or-property reason', required: true },
      { id: 'P4', part: 'refers to the snapshot or a gauge reading', required: true },
    ],
    support_allowed: ALL_SUPPORT,
    support_note: 'Comparing gauges within one run is cites-own-run; comparing runs at different water levels is cites-comparison.',
    single_cause: NA,
    factors_expected: ['people-and-property', 'water-table', 'land-shape'],
    fields: [
      RISK_BASIS('risk_basis'),
      { name: 'area_named_in_text', values: ['gauge-1', 'gauge-2', 'gauge-3', 'several', 'none-stated'], definition: 'The area the text names (undeveloped = gauge 1, farm = gauge 2, town or Silverton = gauge 3).' },
    ],
    ct_evidence: [
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Combines the flooding evidence with what is at stake.' },
      { id: 'CT-3.2', kind: 'E4', counts_when: 'Cites the snapshot or a gauge reading.' },
      { id: 'SR-S1', kind: 'E5', counts_when: 'Names places (gauges, the town, the farm).' },
    ],
    authoring_flags: [{ issue: 'question-mark URL keys on a2p6 (A1 section 4, item 1; also the line break, item 2)', handling: 'If Concord\'s page did not apply `?rainStrength`, `?veryLongStorm` and `?view3d`, the student\'s runs used default rain strengths and the gauge outcomes at medium may differ from the Teacher Edition. Correctness is coded against the Teacher Edition; run_dependent is true so D1 checks the student\'s own runs (B0 settles which reading held).' }],
    examples: [
      { level: 'correct', text: 'Gauge 3, my snapshot shows the water going over the bank by the town, and that is where the houses and the store are, so people would lose the most there.', why: 'P1 to P4; risk_basis both; ST-F-013 and ST-F-022 asserted; PROV-C8 asserted.' },
      { level: 'partially-correct', text: 'Gauge 3 because that is where people live.', why: 'People only; MC-R-risk-is-people-only shown.' },
      { level: 'incorrect', text: 'Gauge 1 because the water got the highest there.', why: 'Flood size only, on the undeveloped area; MC-R-risk-is-flood-size-only.' },
      { level: 'off-topic-or-blank', text: 'Use the snapshot to explain your answer.', why: 'copied-prompt. (Note: "see snapshot" alone would be refers-elsewhere, coded cannot-tell.)' },
      { level: 'cannot-tell', text: 'It is the worst one because of that.', why: 'No area and no readable reason.' },
    ],
  },

  '22305': {
    tier: 'tier-1',
    context: 'a2p7, the Turkey River case (four 500-year floods in 27 years). Explains the yes/no of 22304 ("another 500-year flood soon?", key Yes; Teacher Edition: based on the data there is no reason to think the trend will end soon). The page says the student has seen how precipitation, topography and the water table influence flooding.',
    paired_with: [{ id: '22304', relation: 'the yes/no this answer explains (key Yes)' }, { id: '22303', relation: 'causes chosen (rain, water table keyed)' }],
    claims: [
      { id: 'ST-F-037', asserted_when: 'Says another big flood can or is likely to come soon because the name is a likelihood not a schedule, because several came close together recently, or because conditions have changed (the trend will continue).', denied_when: 'Says a 500-year flood happens only once in 500 years (or so many have happened that the next is far off), so not soon.' },
      { id: 'ST-F-026', asserted_when: 'Gives more or heavier rain (or a changing climate) as a reason another big flood is likely.', denied_when: 'Says changes in rain have nothing to do with how often big floods come.' },
      { id: 'ST-F-011', asserted_when: 'Gives a high water table or already-wet ground as a reason.', denied_when: 'Says the water table does not matter.' },
      { id: 'ST-F-034', source: 'C0', asserted_when: 'Says the ground is full or saturated so it cannot soak up more rain, making floods likelier.', denied_when: 'Says wet ground soaks up more water and so prevents floods.' },
    ],
    misconceptions: [
      { id: 'MC-F-100yr-schedule', looks_like: 'A 500-year flood comes once every 500 years on a schedule.' },
      { id: 'MC-R-event-due', looks_like: 'So many floods just happened that the streak must end; or a flood is not due for a long time.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'Yes (or likely) with a reason from the recent record (they keep happening; the trend continues) or a changed condition (more rain, high water table, development, climate).',
      'partially-correct': 'Yes with no reason or only a vague one ("floods happen"); a hedged yes with a good reason; or No with a reason that is not about a schedule (levees or repairs will prevent it).',
      incorrect: 'No with schedule or "not due" reasoning; or a reason that contradicts the yes.',
      'off-topic-or-blank': 'Set by response_status, or not about whether another flood is likely.',
      'cannot-tell': 'Neither the prediction nor the reason can be read.',
    } },
    completeness: [
      { id: 'P1', part: 'states a prediction (yes, no, maybe)', required: true },
      { id: 'P2', part: 'gives a reason', required: true },
      { id: 'P3', part: 'the reason names a flood factor or the flood record', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['rain-amount', 'water-table', 'climate'],
    fields: [{ name: 'prediction', values: ['yes', 'no', 'depends', 'not-stated'], definition: 'The prediction the text states.' }],
    ct_evidence: [
      { id: 'CT-4.2', kind: 'E5', counts_when: 'Rejects or avoids the schedule reading explicitly (the name does not mean once in 500 years).' },
      { id: 'CT-3.2', kind: 'E5', counts_when: 'Rests on the record of floods (data) rather than feeling.' },
      { id: 'SR-S4', kind: 'E5', counts_when: 'Reasons about a trend over time.' },
    ],
    examples: [
      { level: 'correct', text: 'Yes. It has already happened four times in a short time, so "500 year" is just how likely it is, not a timetable, and it is raining more there now.', why: 'ST-F-037 and ST-F-026 asserted.' },
      { level: 'partially-correct', text: 'Yes because floods happen a lot.', why: 'Vague reason.' },
      { level: 'incorrect', text: 'No, it is a 500 year flood so it will not come again until 500 years from now.', why: 'MC-F-100yr-schedule; ST-F-037 denied.' },
      { level: 'off-topic-or-blank', text: 'My grandma lives near a river.', why: 'Substantive but about something else; also flag_personal_info yes.' },
      { level: 'cannot-tell', text: 'Because of the thing we learned.', why: 'Unreadable reason, no prediction.' },
    ],
  },

  '22327': {
    tier: 'tier-1',
    context: 'a3p4. Explains 22325 ("Question 14": which time would people be at greater risk of flood damage; key: Silver City now). The student compared a given snapshot of Silverton (past) with their own Silver City run (heavy, long, high). The prompt asks for both the change in likelihood of flooding and the people/properties resulting from urbanization. The Teacher Edition explanation of 22325 is population-only; its exemplar for this question names a hospital, an airport, more homes and impervious surfaces.',
    paired_with: [{ id: '22325', relation: 'the choice explained (key: Silver City now)' }, { id: '22323', relation: 'duration comparison' }, { id: '22324', relation: 'area comparison' }],
    run_dependent: true, prescribed_setup: 'Silver City; heavy rain, long storm, high starting water level; compared with the given Silverton snapshot.',
    m2: true,
    claims: [
      { id: 'ST-F-013', asserted_when: 'Says Silver City is at greater risk because BOTH flooding is bigger or likelier AND there are more people or property.', denied_when: 'Says one of the two does not matter for risk (for example "the flooding is the same, so the risk is only about people").' },
      { id: 'ST-F-014', asserted_when: 'Says the development (buildings, roads, pavement, less farmland, impervious or less permeable ground) makes Silver City flood more, bigger or more often.', denied_when: 'Says development does not change how much it floods, or that the flood is the same in both.' },
      { id: 'ST-F-035', source: 'C0', asserted_when: 'Gives the runoff mechanism: pavement, roads or buildings stop rain soaking in, so water stays on the surface or runs off.', denied_when: 'Says pavement soaks up water as well as fields do.' },
      { id: 'PROV-C9', asserted_when: 'Says the flood lasts longer now (code duration here, not under ST-F-014).', denied_when: 'Says the flood lasts less long now or the same time.' },
    ],
    misconceptions: [
      { id: 'MC-R-risk-is-people-only', looks_like: 'OWNER RULING M2 (2026-12-05): shown exactly when m2_justification_basis is population-only. The answer justifies greater risk only by more people, homes, buildings or important places, with nothing about the flood being bigger, longer or likelier.' },
      { id: 'MC-F-flood-size-fixed-by-storm', looks_like: 'Says the same storm makes the same flood on both maps, so only the people differ.' },
    ],
    correctness: { mode: 'single', ruling: 'M2 ruled by the owner 2026-12-05: a population-only justification is coded as the misconception (ST-F-016\'s rival idea).', criteria: {
      correct: 'Silver City now, justified by BOTH a bigger, longer or likelier flood (from the run, the graph, or development and impervious ground) AND more people or property (m2_justification_basis = both).',
      'partially-correct': 'Silver City now with only one kind of reason: population-only (also code MC-R-risk-is-people-only) or exposure-or-extent-based only.',
      incorrect: 'Says Silverton in the past, the same, or no risk; or says explicitly that the flooding is the same and only the people differ (MC-F-flood-size-fixed-by-storm).',
      'off-topic-or-blank': 'Set by response_status, or not about the risk comparison.',
      'cannot-tell': 'The time period meant and the reason cannot be read.',
    } },
    alternative_reading: 'If the owner later reverses M2 (population-only accepted as correct per the module\'s key), recompute without recoding: m2_justification_basis = population-only with Silver City chosen becomes correct, and MC-R-risk-is-people-only is dropped for those answers. Nothing else changes.',
    completeness: [
      { id: 'P1', part: 'which time is at greater risk', required: true },
      { id: 'P2', part: 'the change in likelihood or size of flooding', required: true },
      { id: 'P3', part: 'the change in people or property', required: true },
      { id: 'P4', part: 'what caused the flooding change (development, permeability)', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    support_note: 'Setting the own run against the given Silverton snapshot (or numbers from both) is cites-comparison.',
    single_cause: NA,
    factors_expected: ['ground-cover', 'people-and-property', 'map-or-time-period'],
    fields: [{ ...RISK_BASIS('m2_justification_basis'), monitored: 'The owner asked that the counts of each value be monitored (plan 015, Owner\'s answers after unit A1): C1 reports them per question so the M2 ruling can be revisited.' }],
    ct_evidence: [
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Brings likelihood and consequence together (basis both).' },
      { id: 'CT-3.2', kind: 'E4', counts_when: 'Cites the run or graph (acres, days).' },
      { id: 'SR-S2', kind: 'E5', counts_when: 'Reasons across the two maps as conditions.' },
    ],
    examples: [
      { level: 'correct', text: 'Silver City, because all the new roads and buildings mean the rain cannot soak in so more land flooded in my run than in the old picture, and there are way more homes and a hospital there now to get damaged.', why: 'Basis both; ST-F-013, ST-F-014, ST-F-035 asserted; cites-comparison.' },
      { level: 'partially-correct', text: 'Silver City now because there are a lot more people living there.', why: 'Population-only (M2 ruling): MC-R-risk-is-people-only shown.' },
      { level: 'incorrect', text: 'The flood is the same size both times, the only difference is there are more people now.', why: 'MC-F-flood-size-fixed-by-storm; ST-F-014 denied.' },
      { level: 'off-topic-or-blank', text: 'Consider both changes in the likelihood of flooding.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'Because it is different now.', why: 'No time named, no readable reason.' },
    ],
  },

  '22329': {
    tier: 'tier-1',
    context: 'a3p4. Follows the certainty rating 22328 about the greater-risk time period. Asks for evidence from the model. Teacher Edition: answers vary; students may wonder whether parks or green spaces make a difference; its sample ties certainty to more paved areas causing more floods.',
    paired_with: [{ id: '22328', relation: 'certainty rating (no key)' }, { id: '22325', relation: 'the time period chosen' }],
    run_dependent: true, prescribed_setup: 'Silver City; heavy, long, high; compared with the given Silverton snapshot.',
    claims: [
      ST018('the model showed (more acres, a longer flood, the map, the permeability layer)'),
      { id: 'ST-F-025', asserted_when: 'Separates confidence in what the model showed from confidence about a real flood (the model leaves things out; real life could differ; parks or green space might change it).', denied_when: 'Says the model shows exactly what would happen in real life.' },
      { id: 'ST-F-035', source: 'C0', asserted_when: 'Gives the runoff mechanism (paved areas do not let water soak in) as the reason for being sure.', denied_when: 'Says paving does not change how water soaks in.' },
      { id: 'PROV-C6', source: 'C0', asserted_when: 'Says parks or green space between the river and the city would lower flooding or damage (marked: proposal-not-approved).', denied_when: 'Says green space makes no difference.' },
    ],
    misconceptions: [{ id: 'MC-R-wait-for-certainty', looks_like: 'Says that because one cannot be sure, nothing can be decided or done.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'States (or plainly implies) a certainty and explains it with specific model evidence (more acres or days on the graph, more flooded area on the map, more development or less permeability shown), or with a named limit of the model.',
      'partially-correct': 'Refers to the model only vaguely ("the model showed it"); or explains with reasoning (more people, more pavement) but no model evidence.',
      incorrect: 'Personal reasons only ("I just know", "it makes sense"), or misreads the model (says Silverton flooded more).',
      'off-topic-or-blank': 'Set by response_status, or not about certainty or the risk choice.',
      'cannot-tell': 'Neither the certainty nor its reason can be read.',
    } },
    completeness: [
      { id: 'P1', part: 'a certainty level', required: true },
      { id: 'P2', part: 'model evidence', required: true },
      { id: 'P3', part: 'a limit or open question', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['ground-cover', 'map-or-time-period', 'people-and-property'],
    fields: CERT_FIELDS,
    ct_evidence: [
      { id: 'CT-2.2', kind: 'E5', counts_when: 'Weighs how strong the model evidence is.' },
      { id: 'SR-S6', kind: 'E5', counts_when: 'ST-F-025 asserted (a named limit of the model).' },
      { id: 'CT-1.1', kind: 'E5', counts_when: 'Poses a question that would close a gap (would parks change it?).' },
      { id: 'CT-3.2', kind: 'E4', counts_when: 'Cites a specific model reading.' },
    ],
    examples: [
      { level: 'correct', text: 'Pretty sure, because in the model Silver City flooded a lot more acres than the Silverton picture, but the model does not show things like drains so real life might be a bit different.', why: 'certain; model-evidence and structural; ST-F-018 and ST-F-025 asserted.' },
      { level: 'partially-correct', text: 'I am certain because there are more roads so more floods.', why: 'Reasoning, no model evidence.' },
      { level: 'incorrect', text: 'I am sure because I just know it.', why: 'Personal only.' },
      { level: 'off-topic-or-blank', text: 'Using evidence from the model.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'Kind of because of the stuff.', why: 'Unreadable reason.' },
    ],
  },

  '22326': {
    tier: 'tier-1',
    context: 'a3p4. Silver City run (heavy, long, high). Route 8 is in the bottom right corner of the map. Teacher Edition: Route 8 is blocked by water; homes and businesses there flood; people cannot drive in or out; people across the region may be cut off from the airport, hospital and other places.',
    run_dependent: true, prescribed_setup: 'Silver City; heavy rain, long storm, high starting water level.',
    claims: [
      { id: 'ST-F-033', asserted_when: 'Says the flooded road affects people beyond the flooded spot: people across the region cannot get in, out or to places they need (hospital, airport, work, stores, school), supplies or help cannot arrive.', denied_when: 'Says only people living on or beside Route 8 are affected, or that the rest of the region is fine.' },
      { id: 'ST-F-022', asserted_when: 'Ties how bad it is to who or what depends on the road (many people, the hospital, the airport).', denied_when: 'Says it makes no difference who or what is cut off.' },
    ],
    misconceptions: [{ id: 'MC-F-only-flooded-places-affected', looks_like: 'Only the people whose homes or buildings on Route 8 are under water are affected.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Says Route 8 floods or is blocked AND describes an effect on people beyond the flooded spot (access, travel, services, evacuation).',
      'partially-correct': 'Only one of the two: the road floods with no wider effect, or a wider effect without saying what happens to the road; or effects limited to people near the road.',
      incorrect: 'Says the road stays dry with no effect, or that nobody beyond the flooded area is affected.',
      'off-topic-or-blank': 'Set by response_status, or not about Route 8.',
      'cannot-tell': 'The coder cannot tell what is said to happen to the road or to whom.',
    } },
    completeness: [
      { id: 'P1', part: 'what happens to Route 8', required: true },
      { id: 'P2', part: 'effect on people across the region', required: true },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['people-and-property'],
    fields: [{ name: 'route8_state', values: ['flooded-or-blocked', 'not-flooded', 'not-stated'], definition: 'What the text says happened to Route 8 in the run.' }],
    ct_evidence: [
      { id: 'SR-S1', kind: 'E5', counts_when: 'Reasons across places in the region (space).' },
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Connects the map observation to consequences for people elsewhere.' },
    ],
    examples: [
      { level: 'correct', text: 'Route 8 goes under water so nobody can drive on it, which means people in the rest of the city cannot get to the airport or hospital on that side.', why: 'P1 and P2; ST-F-033 asserted.' },
      { level: 'partially-correct', text: 'The road floods.', why: 'P1 only.' },
      { level: 'incorrect', text: 'Only the houses right on Route 8 get hurt, everybody else is fine.', why: 'MC-F-only-flooded-places-affected; ST-F-033 denied.' },
      { level: 'off-topic-or-blank', text: 'I do not like floods.', why: 'Not about the question.' },
      { level: 'cannot-tell', text: 'It goes bad for them.', why: 'No road state, no clear who.' },
    ],
  },

  '22360': {
    tier: 'tier-1',
    image: true,
    context: 'a4p5. Image question: the student places levees to protect the hospital, runs heavy, long, high, takes a snapshot at the flood\'s peak and describes the drawing. Teacher tip: levees go along the east side of the river near the hospital; water at the gauge 3 cross-section is farther downstream than the hospital.',
    paired_with: [{ id: '22358', relation: 'explanation using this snapshot' }],
    run_dependent: true, prescribed_setup: 'Silver City; heavy rain, long storm, high starting water level; levees placed by the student near the hospital.',
    claims: [
      { id: 'ST-F-019', asserted_when: 'Says the levees kept water away from (protected) the hospital, or that levees keep water out.', denied_when: 'Says levees in general cannot keep water away. A report that this placement did not protect the hospital is NOT a denial: record it in hospital_outcome_reported.' },
      { id: 'ST-F-021', asserted_when: 'Says where the levees are matters, they must be long enough, or water went around their ends.', denied_when: 'Says it does not matter where levees are put.' },
      { id: 'ST-F-036', source: 'C0', asserted_when: 'Says the levees make the bank higher so water stays in the river.', denied_when: 'Says levees do not change the height of the bank.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'The text says where the levees are (relative to the hospital or the river) AND what the water did at the hospital at the peak.',
      'partially-correct': 'Only one of the two.',
      incorrect: 'Describes a different task (no levees placed; another moment, such as after the water drained) or contradicts itself.',
      'off-topic-or-blank': 'Set by response_status, or text unrelated to the drawing.',
      'cannot-tell': 'Text such as "here it is" or "the circled part" with nothing describable.',
    } },
    completeness: [
      { id: 'P1', part: 'levee location', required: true },
      { id: 'P2', part: 'outcome at the hospital', required: true },
      { id: 'P3', part: 'water elsewhere (across the river, downstream)', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees'],
    fields: [{ name: 'hospital_outcome_reported', values: ['dry-or-protected', 'partly-flooded', 'flooded', 'not-stated'], definition: 'What the text says happened at the hospital.' }],
    ct_evidence: [{ id: 'SR-S1', kind: 'E5', counts_when: 'Describes places (levee position, hospital, the other bank).' }],
    examples: [
      { level: 'correct', text: 'I put four levees on the east bank next to the hospital and at the highest point the water stayed on the other side and the hospital was dry.', why: 'P1 and P2; hospital_outcome dry; ST-F-019 asserted.' },
      { level: 'partially-correct', text: 'My levees are by the hospital.', why: 'P1 only.' },
      { level: 'incorrect', text: 'This is after the flood went away, everything is dry.', why: 'Another moment than the peak.' },
      { level: 'off-topic-or-blank', text: 'Take a snapshot when the river is at its highest point.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'This is it.', why: 'Nothing describable.' },
    ],
  },

  '22358': {
    tier: 'tier-1',
    context: 'a4p5. Using the 22360 snapshot, explain how the location of the levees affected the hospital and the area across the river. Teacher Edition: the levees blocked water from the hospital; they must reach far enough up and down stream or water goes around them.',
    paired_with: [{ id: '22360', relation: 'the snapshot and its description' }],
    run_dependent: true, prescribed_setup: 'Silver City; heavy, long, high; levees placed by the student to protect the hospital.',
    claims: [
      { id: 'ST-F-019', asserted_when: 'Says the levees kept water from the hospital (or that levees keep water away from what they protect).', denied_when: 'Says levees cannot keep water away. A report that these levees did not protect the hospital is recorded in hospital_outcome_reported, not as a denial.' },
      { id: 'ST-F-021', asserted_when: 'Says the location or length of the levees decided the result, or water went around their ends.', denied_when: 'Says location does not matter.' },
      { id: 'ST-F-023', asserted_when: 'Says the area across the river got more water or flooded more because of the levees (water was pushed or went to the other side).', denied_when: 'Says levees on one side cannot affect the other side. A report that the other side looked the same in this run is recorded in across_river_reported, not as a denial.' },
      { id: 'ST-F-036', source: 'C0', asserted_when: 'Says the levees raise the bank so water stays in the river.', denied_when: 'Says the levees do not change how high the water must rise.' },
    ],
    misconceptions: [{ id: 'MC-F-levee-no-side-effect', looks_like: 'Says or implies in general that levees only help and cannot make anything worse elsewhere. Not coded for a mere report that the other side looked unchanged in this run.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Addresses BOTH the hospital (protected, or not, because of where the levees were) AND the area across the river (more water or flooding there), linked to the levees\' location.',
      'partially-correct': 'Addresses only one of the two areas; or both with no link to where the levees were.',
      incorrect: 'States an effect the model does not produce by the store\'s reading (levees on the hospital side lower the water across the river; levees caused the hospital to flood more) or says levees had no effect anywhere.',
      'off-topic-or-blank': 'Set by response_status, or not about the levees.',
      'cannot-tell': 'Cannot tell which area or effect is meant.',
    } },
    completeness: [
      { id: 'P1', part: 'effect at the hospital', required: true },
      { id: 'P2', part: 'effect across the river', required: true },
      { id: 'P3', part: 'link to the levees\' location', required: true },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees', 'river-flow-upstream'],
    fields: [
      { name: 'hospital_outcome_reported', values: ['dry-or-protected', 'partly-flooded', 'flooded', 'not-stated'], definition: 'What the text says happened at the hospital.' },
      { name: 'across_river_reported', values: ['more-water-or-worse', 'same-or-unaffected', 'less-water', 'not-stated'], definition: 'What the text says happened across the river.' },
    ],
    ct_evidence: [
      { id: 'CT-3.1', kind: 'E5', counts_when: 'Names the downside across the river alongside the benefit at the hospital.' },
      { id: 'CT-3.2', kind: 'E4', counts_when: 'Cites the snapshot.' },
      { id: 'SR-S1', kind: 'E5', counts_when: 'Reasons about both banks (space).' },
    ],
    examples: [
      { level: 'correct', text: 'In my snapshot the levees kept the water off the hospital, but because they were on that bank the water spread out more on the other side, which flooded worse.', why: 'P1 to P3; ST-F-019 and ST-F-023 asserted.' },
      { level: 'partially-correct', text: 'The hospital stayed dry because the levees were right in front of it.', why: 'Hospital only.' },
      { level: 'incorrect', text: 'The levees protected the hospital and they also made the other side flood less.', why: 'An effect the store says the model does not produce.' },
      { level: 'off-topic-or-blank', text: 'Levees are made of dirt.', why: 'Not about this question.' },
      { level: 'cannot-tell', text: 'It changed it a lot on that side.', why: 'Which side and which change unknown.' },
    ],
  },

  '22361': {
    tier: 'tier-1',
    context: 'a4p6, no simulation: the Valley Park levee (Meramec River, Missouri) and the 2017 flood in Fenton, downstream. Teacher Edition: the levee contained the water, which had nowhere to go in Valley Park and flowed down river to Fenton.',
    claims: [
      { id: 'ST-F-030', asserted_when: 'Says the levee kept water out of Valley Park so more of it went on down the river to Fenton (Fenton is downstream; the water had to go somewhere).', denied_when: 'Says the levee could not have affected Fenton.' },
      { id: 'ST-F-023', source: 'C0', asserted_when: 'Says the levee pushed water onto the other bank or side.', denied_when: 'Says a levee on one side cannot affect the other side.' },
    ],
    misconceptions: [{ id: 'MC-F-levee-no-side-effect', looks_like: 'Rejects the premise: a levee only protects and cannot make another place worse; Fenton flooded only because of the rain.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Water kept out of Valley Park had to go somewhere and flowed on downstream to Fenton, raising the flood there.',
      'partially-correct': 'Says the water "went to Fenton" without why (blocked, contained, downstream); or gives the mechanism without saying Fenton got more water.',
      incorrect: 'A wrong mechanism (the levee broke onto Fenton, the levee caused more rain) or a rejection of the premise.',
      'off-topic-or-blank': 'Set by response_status, or not about the two towns.',
      'cannot-tell': 'Cannot tell what the levee is said to do.',
    } },
    completeness: [
      { id: 'P1', part: 'the levee blocked or contained water at Valley Park', required: true },
      { id: 'P2', part: 'the water went downstream to Fenton', required: true },
    ],
    support_allowed: ALL_SUPPORT,
    support_note: 'The map and flood-extent graphic are cites-given-material; drawing on the a4p5 levee runs is cites-own-run.',
    single_cause: NA,
    factors_expected: ['levees', 'river-flow-upstream'],
    ct_evidence: [
      { id: 'CT-4.1', kind: 'E5', counts_when: 'Applies the general idea (water held back goes elsewhere) to these two towns.' },
      { id: 'CT-3.1', kind: 'E5', counts_when: 'Recognises a cost of the levee to others.' },
    ],
    examples: [
      { level: 'correct', text: 'The levee stopped the water spreading into Valley Park, so all that water kept going down the river and hit Fenton harder.', why: 'P1 and P2; ST-F-030 asserted.' },
      { level: 'partially-correct', text: 'More water went to Fenton.', why: 'No why.' },
      { level: 'incorrect', text: 'Levees cannot make other places worse, Fenton just got more rain.', why: 'MC-F-levee-no-side-effect; ST-F-030 denied.' },
      { level: 'off-topic-or-blank', text: 'no', why: 'Does not address the question.' },
      { level: 'cannot-tell', text: 'Because of the red line.', why: 'Mechanism unreadable.' },
    ],
  },

  '22367': {
    tier: 'tier-1',
    context: 'a4p7. The student ran several experiments (heavy, long, medium) placing levees to minimize risk; 22366 asked which side of gauge 1 to protect (key: the Retirement Village side; the park is uninhabited). Teacher Edition: water fills the other side; people on the side without levees are at more risk.',
    paired_with: [{ id: '22366', relation: 'which side to protect (key: Retirement Village)' }, { id: '22368', relation: 'gauge 1 snapshot' }],
    run_dependent: true, prescribed_setup: 'Silver City; heavy rain, long storm, medium starting water level; levees placed by the student.',
    claims: [
      { id: 'ST-F-023', asserted_when: 'Says levees on one side raise the water, flooding or risk on the other side.', denied_when: 'Says levees on one side do not affect the other side.' },
      { id: 'ST-F-013', asserted_when: 'Weighs risk on each side by both flooding and who or what is there (the retirement village against the park).', denied_when: 'Says who is there does not matter for risk.' },
    ],
    misconceptions: [{ id: 'MC-F-levee-no-side-effect', looks_like: 'Levees lower the risk everywhere, or cannot raise it anywhere.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Protected side: risk lower; unprotected side: risk higher (water goes there), linked to the levees. If the student leveed both sides, a correct answer says both are protected and where the water went instead.',
      'partially-correct': 'Only one side addressed; or both sides with no reason.',
      incorrect: 'Risk lower on both sides because of one-sided levees; risk higher on the protected side; or no effect.',
      'off-topic-or-blank': 'Set by response_status, or not about the levees\' effect.',
      'cannot-tell': 'Cannot tell which side is meant.',
    } },
    completeness: [
      { id: 'P1', part: 'protected side', required: true },
      { id: 'P2', part: 'other side', required: true },
      { id: 'P3', part: 'a reason (water goes somewhere, is pushed across)', required: true },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees', 'people-and-property'],
    fields: [
      { name: 'protected_side', values: ['risk-lower', 'risk-same', 'risk-higher', 'not-stated'], definition: 'What the text says about the side with levees.' },
      { name: 'other_side', values: ['risk-higher', 'risk-same', 'risk-lower', 'both-sides-leveed', 'not-stated'], definition: 'What the text says about the other side.' },
    ],
    ct_evidence: [
      { id: 'CT-3.1', kind: 'E5', counts_when: 'States the downside on the other side.' },
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Brings both sides into one judgement.' },
      { id: 'SR-S1', kind: 'E5', counts_when: 'Reasons about both banks.' },
    ],
    examples: [
      { level: 'correct', text: 'The levees made the retirement village side safer, but the water had to go somewhere so the park side flooded more, which is ok because nobody lives there.', why: 'P1 to P3; ST-F-023 and ST-F-013 asserted.' },
      { level: 'partially-correct', text: 'It made the retirement village safer.', why: 'One side only.' },
      { level: 'incorrect', text: 'Both sides are safer now because there are levees.', why: 'One-sided levees said to lower risk on both sides; MC-F-levee-no-side-effect.' },
      { level: 'off-topic-or-blank', text: 'Explain how the levees you built change the risk.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'One side got it and the other did not.', why: 'Which side, and got what, unknown.' },
    ],
  },

  '22370': {
    tier: 'tier-1',
    context: 'a4p7. Follows the certainty rating 22369 about whether the levees minimized risk. Teacher Edition: some students feel certain because they know where the water goes after experimenting; others doubt the model\'s accuracy for levees.',
    paired_with: [{ id: '22369', relation: 'certainty rating (no key)' }],
    run_dependent: true, prescribed_setup: 'Silver City; heavy, long, medium; the student\'s levees.',
    claims: [
      ST018('the model showed (where the water went, a gauge level, a comparison of runs with and without levees)'),
      { id: 'ST-F-025', asserted_when: 'Separates what the model showed from what real levees would do (real levees can break, the model is simpler, real floods differ).', denied_when: 'Says the model shows exactly what real levees would do.' },
    ],
    misconceptions: [
      { id: 'MC-R-wait-for-certainty', looks_like: 'Because one cannot be sure the levees work, it is better not to build them or to wait.' },
      { id: 'MC-F-levee-no-side-effect', looks_like: 'Certainty rests on levees only helping, never making things worse.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'A certainty with specific model evidence (water stayed off one side, a gauge reading, runs with and without levees), or with a named limit of the model.',
      'partially-correct': 'Vague model reference ("the model showed it worked"); or reasoning without model evidence.',
      incorrect: 'Personal reasons only; or a reading the model contradicts.',
      'off-topic-or-blank': 'Set by response_status, or not about certainty.',
      'cannot-tell': 'Neither certainty nor reason readable.',
    } },
    completeness: [
      { id: 'P1', part: 'a certainty level', required: true },
      { id: 'P2', part: 'model evidence', required: true },
      { id: 'P3', part: 'a limit or a downside considered', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees'],
    fields: CERT_FIELDS,
    ct_evidence: [
      { id: 'CT-2.2', kind: 'E5', counts_when: 'Weighs how strong the model evidence is.' },
      { id: 'SR-S6', kind: 'E5', counts_when: 'ST-F-025 asserted.' },
      { id: 'CT-3.2', kind: 'E4', counts_when: 'Cites a specific run or reading.' },
      { id: 'CT-3.1', kind: 'E5', counts_when: 'Weighs a downside against the benefit.' },
    ],
    examples: [
      { level: 'correct', text: 'Somewhat sure. With the levees the gauge showed the water staying in the river on the village side, but real levees can break and the model never shows that.', why: 'model-evidence and structural; ST-F-018 and ST-F-025 asserted.' },
      { level: 'partially-correct', text: 'I am sure because the model showed they worked.', why: 'Vague model reference.' },
      { level: 'incorrect', text: 'I am certain because levees always work.', why: 'No model evidence; a general belief.' },
      { level: 'off-topic-or-blank', text: 'Using evidence from the model.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'Kind of.', why: 'No reason.' },
    ],
  },

  '22379': {
    tier: 'tier-1',
    context: 'a5p2. Explains 22375 (which places, if flooded, would impact the most people; every option keyed except Bend Fields, the only unpopulated place). Teacher Edition: answers vary; the airport strands travellers; the hospital cuts off staff and visitors as well as patients.',
    paired_with: [{ id: '22375', relation: 'places chosen (multi-select)' }],
    claims: [
      { id: 'ST-F-022', asserted_when: 'Justifies the places by how many people use or depend on them (patients, students, travellers, residents, elderly people), or contrasts them with an empty place.', denied_when: 'Says a flood in an empty place harms as many people as one in a busy place.' },
      { id: 'ST-F-033', asserted_when: 'Counts people beyond the flooded building: travellers stranded, staff who cannot get in, families who cannot visit, people who need the service.', denied_when: 'Says only the people inside the flooded places are affected.' },
    ],
    misconceptions: [
      { id: 'MC-F-only-flooded-places-affected', looks_like: 'Counts only the people inside the flooded buildings.' },
      { id: 'MC-R-risk-is-flood-size-only', looks_like: 'Justifies by which places flood most or deepest rather than by people.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'Justifies the choices by the number or vulnerability of people affected.',
      'partially-correct': 'Justifies by importance without saying for whom ("they are important"), or restates the choices without a reason.',
      incorrect: 'Justifies by flood size alone, or by something unrelated to people.',
      'off-topic-or-blank': 'Set by response_status, or unrelated.',
      'cannot-tell': 'No readable justification.',
    } },
    completeness: [
      { id: 'P1', part: 'refers to the places chosen', required: true },
      { id: 'P2', part: 'a people-based reason', required: true },
      { id: 'P3', part: 'people beyond the flooded place', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['people-and-property'],
    ct_evidence: [
      { id: 'SR-S1', kind: 'E5', counts_when: 'Reasons across places.' },
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Combines numbers of people with dependence beyond the site.' },
    ],
    examples: [
      { level: 'correct', text: 'Lots of sick people are in the hospital and the doctors could not get to work, and the school has hundreds of kids, but nobody lives in the fields.', why: 'ST-F-022 and ST-F-033 asserted.' },
      { level: 'partially-correct', text: 'Because those places are important.', why: 'No people-based reason.' },
      { level: 'incorrect', text: 'Those are the places that get the deepest water.', why: 'Flood size only.' },
      { level: 'off-topic-or-blank', text: 'Explain your answer.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'Because of them.', why: 'No reason.' },
    ],
  },

  '22376': {
    tier: 'tier-1',
    context: 'a5p2, extreme rain run. Teacher Edition: Brookside University is not flooded, but its students and staff are impacted: they cannot reach the airport, hospital or mall because of road closures, and friends and family across town are unreachable.',
    run_dependent: true, prescribed_setup: 'Silver City; extreme rain, very long storm, high starting water level.',
    claims: [
      { id: 'ST-F-033', asserted_when: 'Says people at the university are affected even if it is not flooded (roads closed, cannot reach other places, cannot get home or to class, supplies or help cut off).', denied_when: 'Says they are not affected because the university did not flood.' },
      { id: 'ST-F-022', asserted_when: 'Ties the size of the impact to how many people are at the university.', denied_when: 'Says the number of people there does not matter.' },
    ],
    misconceptions: [{ id: 'MC-F-only-flooded-places-affected', looks_like: 'Says they are fine because the university did not flood; or only describes harm if the buildings flood.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Describes indirect impacts (access cut off, travel, services, classes, family), with or without saying the university itself flooded.',
      'partially-correct': 'Describes only direct impacts (the buildings flood, things are ruined), treating the university as flooded.',
      incorrect: 'Says there is no impact.',
      'off-topic-or-blank': 'Set by response_status, or unrelated.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [
      { id: 'P1', part: 'an impact on people at the university', required: true },
      { id: 'P2', part: 'an indirect impact (beyond flooded buildings)', required: true },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['people-and-property'],
    fields: [{ name: 'university_flooded_reported', values: ['flooded', 'not-flooded', 'not-stated'], definition: 'What the text says about the university itself.' }],
    ct_evidence: [
      { id: 'SR-S1', kind: 'E5', counts_when: 'Reasons beyond the flooded places (space).' },
      { id: 'CT-4.1', kind: 'E5', counts_when: 'Applies the general idea (floods cut people off) to this place.' },
    ],
    examples: [
      { level: 'correct', text: 'The university stays dry but the roads around it are under water, so students cannot get to the hospital or go home.', why: 'ST-F-033 asserted.' },
      { level: 'partially-correct', text: 'Their classrooms would get flooded and books ruined.', why: 'Direct impacts only.' },
      { level: 'incorrect', text: 'It would not affect them because the university does not flood.', why: 'MC-F-only-flooded-places-affected; ST-F-033 denied.' },
      { level: 'off-topic-or-blank', text: 'I want to go to college.', why: 'Not about the question.' },
      { level: 'cannot-tell', text: 'Bad.', why: 'No impact described.' },
    ],
  },

  '22384': {
    tier: 'tier-1',
    context: 'a5p4. Explains 22385 (who is at greater risk; key: Silver Metropolis in the future). The student compared a given Silver City snapshot with their own Silver Metropolis run (heavy, long, high; the page opens on the permeability layer). Teacher Edition: permeability is the biggest factor; more buildings and roads along the river; the other Flood Diamond factors are unchanged. Its explanation of 22385 gives both reasons (more extent and duration from development; more people).',
    paired_with: [{ id: '22385', relation: 'the choice explained (key: Silver Metropolis)' }, { id: '22388', relation: 'area comparison' }, { id: '22383', relation: 'duration comparison' }],
    run_dependent: true, prescribed_setup: 'Silver Metropolis; heavy, long, high; compared with the given Silver City snapshot.',
    claims: [
      { id: 'ST-F-027', asserted_when: 'Says the same storm floods Silver Metropolis more (more acres, more area, worse) than Silver City.', denied_when: 'Says it floods the same or less.' },
      { id: 'ST-F-014', asserted_when: 'Says the development (more buildings and roads, less permeability) causes the bigger flood.', denied_when: 'Says development does not change the flooding.' },
      { id: 'ST-F-013', asserted_when: 'Judges risk by both the flood and the people or property.', denied_when: 'Says one of the two does not matter.' },
      { id: 'ST-F-028', asserted_when: 'Reads the change against the Flood Diamond: the other factors (rain, land, water table) are the same, only permeability changed.', denied_when: 'not applicable here.' },
      { id: 'ST-F-035', source: 'C0', asserted_when: 'Gives the runoff mechanism.', denied_when: 'Says pavement soaks in water like fields.' },
      { id: 'PROV-C9', asserted_when: 'Says the flood lasts longer in Silver Metropolis.', denied_when: 'Says it lasts the same or less.' },
    ],
    misconceptions: [
      { id: 'MC-R-risk-is-people-only', looks_like: 'Greater risk only because more people live there, nothing about the flood.' },
      { id: 'MC-F-flood-size-fixed-by-storm', looks_like: 'The flood is the same; only the population changed.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'Silver Metropolis, with BOTH a bigger or longer flood (ideally tied to development or permeability) AND more people or property.',
      'partially-correct': 'One kind of reason only (population-only, or flood-only); or a bigger flood with no cause and no people.',
      incorrect: 'Silver City now, the same, no risk; or the flood said to be the same.',
      'off-topic-or-blank': 'Set by response_status, or unrelated.',
      'cannot-tell': 'Unreadable reason and no period named.',
    } },
    alternative_reading: 'Not an M2 question: the module\'s own explanation of 22385 names both reasons. If the owner extends a key-style reading here, risk_basis allows recomputation without recoding.',
    completeness: [
      { id: 'P1', part: 'which period is at greater risk', required: true },
      { id: 'P2', part: 'change in flooding (size, duration, likelihood)', required: true },
      { id: 'P3', part: 'change in people or property', required: true },
      { id: 'P4', part: 'cause of the flooding change (development, permeability)', required: false },
      { id: 'P5', part: 'other factors held the same', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    support_note: 'The own run against the given Silver City snapshot is cites-comparison; the permeability layer is part of the own run.',
    single_cause: NA,
    factors_expected: ['ground-cover', 'people-and-property', 'map-or-time-period'],
    fields: [RISK_BASIS('risk_basis')],
    ct_evidence: [
      { id: 'CT-2.1', kind: 'E5', counts_when: 'risk_basis is both.' },
      { id: 'CT-3.2', kind: 'E4', counts_when: 'Cites the run or graph.' },
      { id: 'SR-S2', kind: 'E5', counts_when: 'Reasons across the two maps.' },
      { id: 'SR-S5', kind: 'E5', counts_when: 'ST-F-028 asserted (one factor changed, the rest held).' },
    ],
    examples: [
      { level: 'correct', text: 'Silver Metropolis floods more acres and for longer in my run because there is so much more pavement, and there are a lot more people and buildings to be hurt.', why: 'Basis both; ST-F-027, ST-F-014, PROV-C9 asserted.' },
      { level: 'partially-correct', text: 'More people live in Silver Metropolis.', why: 'Population-only; MC-R-risk-is-people-only.' },
      { level: 'incorrect', text: 'Silver City because it is older.', why: 'Wrong period, no flood reason.' },
      { level: 'off-topic-or-blank', text: 'Consider both changes in the likelihood of flooding and the people/properties.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'Because it is bigger.', why: 'What "it" is and which period are unclear.' },
    ],
  },

  '22390': {
    tier: 'tier-1',
    context: 'a5p5, the most open placement: 10 levees, extreme rain, long storm, medium water level on Silver Metropolis, protecting as many people as possible, judged from the snapshot and all three gauges. Teacher Edition: answers vary; students should explain what they chose to protect; wherever the levees go, the city still floods in extreme rain (too much water, impermeable ground).',
    paired_with: [{ id: '22394', relation: 'snapshot of levee positions' }],
    run_dependent: true, prescribed_setup: 'Silver Metropolis; extreme rain, long storm, medium starting water level; 10 levees placed by the student.',
    claims: [
      { id: 'ST-F-031', asserted_when: 'Says the city still floods (is hard to protect) because of BOTH the extreme rain (too much water) AND the paved or developed ground.', denied_when: 'Says extreme rain and development make no difference to protecting the city.' },
      { id: 'ST-F-022', asserted_when: 'Judges effectiveness by protecting the places with the most people (hospital, school, homes) rather than empty places.', denied_when: 'not applicable here.' },
      { id: 'PROV-C8', source: 'C0', asserted_when: 'Reads the gauges: water over the bank or high at a gauge means flooding there.', denied_when: 'Reads a gauge the opposite way.' },
      { id: 'ST-F-036', source: 'C0', asserted_when: 'Says the levees raise the banks but the water rose higher than them.', denied_when: 'Says levees do not change the bank height.' },
    ],
    misconceptions: [{ id: 'MC-F-levees-stop-all', looks_like: 'Says the levees kept the whole city or everyone dry in extreme rain, or that enough levees could.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'A judgement (yes for named places, partly, or no) grounded in what the snapshot or gauges showed AND stated in terms of the people protected or not.',
      'partially-correct': 'Judgement with evidence but no people; or with people but no evidence.',
      incorrect: 'Claims the whole city or everyone stayed dry (MC-F-levees-stop-all); or a judgement that contradicts its own stated evidence.',
      'off-topic-or-blank': 'Set by response_status, or unrelated.',
      'cannot-tell': 'No readable judgement.',
    } },
    completeness: [
      { id: 'P1', part: 'a judgement of effectiveness', required: true },
      { id: 'P2', part: 'evidence from the snapshot or gauges', required: true },
      { id: 'P3', part: 'who was or was not protected', required: true },
      { id: 'P4', part: 'why the levees fell short (rain, ground, placement, number)', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees', 'rain-amount', 'ground-cover', 'people-and-property'],
    fields: [
      { name: 'effectiveness_judgement', values: ['yes', 'partly', 'no', 'not-stated'], definition: 'The text\'s own judgement.' },
      { name: 'levee_limit_reasons', values: ['too-much-rain', 'impermeable-ground', 'placement', 'too-few-levees', 'none-stated'], multi: true, definition: 'Reasons given for any shortfall.' },
    ],
    ct_evidence: [
      { id: 'CT-2.2', kind: 'E5', counts_when: 'Evaluates the design against the evidence.' },
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Brings the three gauges together.' },
      { id: 'CT-3.2', kind: 'E4', counts_when: 'Cites the snapshot or a gauge.' },
      { id: 'SR-S1', kind: 'E5', counts_when: 'Reasons across places.' },
    ],
    authoring_flags: [{ issue: 'question-mark `?rainStrength` on a5p5 (A1 section 4, item 1)', handling: 'If Concord\'s page used the default rain strengths, extreme rain raised the river more than heavy; under the authored values the other way round. Coded against the Teacher Edition; run_dependent so D1 reads the student\'s own run.' }],
    examples: [
      { level: 'correct', text: 'Partly. Gauge 2 stayed below the bank so the hospital side was safe, but gauge 3 went way over and the houses there flooded, there is just too much rain and too much concrete.', why: 'P1 to P4; ST-F-031 asserted; PROV-C8 asserted.' },
      { level: 'partially-correct', text: 'No, gauge 3 still flooded.', why: 'Evidence, no people.' },
      { level: 'incorrect', text: 'Yes my levees kept the whole city dry.', why: 'MC-F-levees-stop-all.' },
      { level: 'off-topic-or-blank', text: 'Based on your snapshot.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'Kind of yes and no.', why: 'No reason, no evidence.' },
    ],
  },

  '22392': {
    tier: 'tier-1',
    context: 'a5p5. Unintended consequences of the student\'s 10 levees. Teacher Edition: protecting areas farther up river puts more water down river; in this extreme experiment there is flooding wherever the levees go.',
    run_dependent: true, prescribed_setup: 'Silver Metropolis; extreme rain, long storm, medium; the student\'s 10 levees.',
    claims: [
      { id: 'ST-F-030', asserted_when: 'Says protecting one place sent more water farther down the river.', denied_when: 'Says levees cannot send more water downstream.' },
      { id: 'ST-F-023', asserted_when: 'Says the other bank flooded more because of the levees.', denied_when: 'Says levees on one bank cannot affect the other bank.' },
    ],
    misconceptions: [{ id: 'MC-F-levee-no-side-effect', looks_like: 'States in general that levees cause no problems or only help. "There were none" for this placement is recorded in consequence_reported (none-observed) and is not by itself this misconception.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Names a flood consequence elsewhere (more water downstream, the other bank, unprotected places flooded) linked to the levees moving water.',
      'partially-correct': 'A consequence elsewhere without the link ("other places flooded"); or only non-flood consequences (cost, blocked views or access).',
      incorrect: 'None observed, or the levees made everything better (Teacher Edition: there is flooding wherever the levees go).',
      'off-topic-or-blank': 'Set by response_status, or unrelated.',
      'cannot-tell': 'Unreadable consequence.',
    } },
    completeness: [
      { id: 'P1', part: 'a consequence named', required: true },
      { id: 'P2', part: 'where it happened', required: true },
      { id: 'P3', part: 'why (water was moved)', required: false },
    ],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees', 'river-flow-upstream'],
    fields: [{ name: 'consequence_reported', values: ['downstream-more-water', 'other-bank-more-water', 'other-place-flooded-unspecified', 'none-observed', 'non-flood-consequence', 'not-stated'], multi: true, definition: 'The consequences the text reports.' }],
    ct_evidence: [
      { id: 'CT-3.1', kind: 'E5', counts_when: 'Names a downside of the student\'s own design.' },
      { id: 'SR-S1', kind: 'E5', counts_when: 'Reasons across places.' },
      { id: 'CT-3.2', kind: 'E4', counts_when: 'Cites the run.' },
    ],
    examples: [
      { level: 'correct', text: 'Putting levees by the hospital pushed the water further down the river and the neighborhood by gauge 3 got flooded worse.', why: 'ST-F-030 asserted.' },
      { level: 'partially-correct', text: 'Some other places flooded.', why: 'No link.' },
      { level: 'incorrect', text: 'There were no unintended consequences, everything was better.', why: 'none-observed with a general claim; MC-F-levee-no-side-effect.' },
      { level: 'off-topic-or-blank', text: 'idk', why: 'dont-know.' },
      { level: 'cannot-tell', text: 'It did that thing again.', why: 'No referent.' },
    ],
  },

  '22393': {
    tier: 'tier-1',
    context: 'a5p5. Why extreme rainfall and urbanization make it harder to protect the people of Silver City. Teacher Edition: extreme precipitation (climate change) and low permeability (development) together increase risk; two parts of the Flood Diamond moving toward extremes. A1 notes the comparison ST-F-031\'s reveal needs (present map, heavy rain) is not on this page.',
    claims: [
      { id: 'ST-F-031', asserted_when: 'Says the two together make the city harder to protect (more water AND less of it soaking in, or more people in the way), more than either alone.', denied_when: 'Says they do not make protection harder, or levees can still handle it.' },
      { id: 'ST-F-028', asserted_when: 'Frames them as Flood Diamond factors (precipitation, permeability) acting together or moving to extremes.', denied_when: 'not applicable here.' },
      { id: 'ST-F-026', source: 'C0', asserted_when: 'Says heavier or extreme rain makes floods bigger or longer.', denied_when: 'Says more rain does not make floods bigger.' },
      { id: 'ST-F-014', source: 'C0', asserted_when: 'Says development or paving makes floods bigger.', denied_when: 'Says development does not change floods.' },
      { id: 'ST-F-035', source: 'C0', asserted_when: 'Gives the runoff mechanism.', denied_when: 'Says pavement soaks in water.' },
    ],
    misconceptions: [{ id: 'MC-F-levees-stop-all', looks_like: 'Says enough levees would still solve it.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Explains both: extreme rain means more water; urbanization means less absorption (more runoff) and/or more people and property at stake; together harder to protect.',
      'partially-correct': 'Explains one of the two, or names both with no how.',
      incorrect: 'A wrong mechanism (urbanization reduces flooding; extreme rain irrelevant) or says it is not harder.',
      'off-topic-or-blank': 'Set by response_status, or unrelated.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [
      { id: 'P1', part: 'effect of extreme rain', required: true },
      { id: 'P2a', part: 'effect of urbanization on the ground (permeability, runoff)', required: false },
      { id: 'P2b', part: 'effect of urbanization on what is at stake (more people, property)', required: false },
      { id: 'P3', part: 'the two together (combined, both)', required: false },
    ],
    completeness_rule: 'P2a or P2b is required (either way of explaining urbanization counts).',
    support_allowed: ALL_SUPPORT,
    single_cause: { applicable: true, when: 'yes when only one of the prompt\'s two factors is explained and the other is not mentioned at all.' },
    factors_expected: ['rain-amount', 'ground-cover', 'people-and-property', 'climate'],
    ct_evidence: [
      { id: 'SR-S3', kind: 'E5', counts_when: 'ST-F-031 asserted (the two together).' },
      { id: 'SR-S5', kind: 'E5', counts_when: 'ST-F-028 asserted.' },
      { id: 'CT-2.1', kind: 'E5', counts_when: 'Synthesises the two factors.' },
    ],
    examples: [
      { level: 'correct', text: 'Extreme rain dumps way more water, and with all the pavement it cannot soak in, so together there is more water than the levees can hold back.', why: 'P1, P2a, P3; ST-F-031 asserted; ST-F-035 asserted.' },
      { level: 'partially-correct', text: 'Extreme rain means more water.', why: 'One factor; single_cause yes.' },
      { level: 'incorrect', text: 'Cities have drains so urbanization makes floods smaller.', why: 'Wrong direction for urbanization.' },
      { level: 'off-topic-or-blank', text: 'Explain how extreme rainfall and urbanization increases the challenge.', why: 'copied-prompt.' },
      { level: 'cannot-tell', text: 'Both make it worse somehow.', why: 'No how; coder unsure whether to read as assertion.' },
    ],
  },

  // ---------------------------------------------------------------- tier 2
  '22256': {
    tier: 'tier-2', image: true,
    context: 'a1p8. Image question on the Omaha satellite picture: circle the areas that give evidence for the topography explanation (22255). The prompt does not ask for a description, so many answers may have no text. Teacher tip: a ridgeline separates the floodplain from higher ground.',
    paired_with: [{ id: '22255', relation: 'the explanation this evidence supports' }],
    claims: [{ id: 'ST-F-001', asserted_when: 'The text says the circled areas are low, flat or floodplain land by the river (or the ridge marks where higher ground begins).', denied_when: 'The text says the circled high ground is where it floods.' }],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'The text identifies low or flat land near the river (or the ridge) as the evidence.',
      'partially-correct': 'Identifies areas without saying why they are evidence.',
      incorrect: 'Identifies high or steep areas as where it floods.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Text such as "the circled areas" only.',
    } },
    completeness: [{ id: 'P1', part: 'what is circled', required: true }, { id: 'P2', part: 'why it is evidence', required: true }],
    support_allowed: ['cites-given-material', 'cites-own-run', 'mechanism-only', 'assertion-only', 'none'],
    single_cause: NA,
    factors_expected: ['land-shape'],
    ct_evidence: [{ id: 'CT-3.2', kind: 'E4', counts_when: 'Points to specific evidence on the picture.' }],
  },

  '22260': {
    tier: 'tier-2',
    context: 'a1p8. Follows the certainty rating 22259 on whether these areas will flood in future; asks for evidence from the photos. Teacher Edition: some students write they are certain because "they know"; others cite flat land or permeable soil; the goal is to move from personal toward scientific reasons for uncertainty.',
    paired_with: [{ id: '22259', relation: 'certainty rating (no key)' }],
    claims: [
      { id: 'ST-F-018', asserted_when: 'Gives a certainty and explains it with evidence from the photos (flat or low land, the river, past flooding) or the model.', denied_when: 'not applicable here.' },
      { id: 'ST-F-025', asserted_when: 'Says the photos or data are limited, or the future may differ from what they show.', denied_when: 'Says the photos show for sure what will happen.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'A certainty explained with evidence from the photos (or the model).',
      'partially-correct': 'A reason without evidence (general reasoning only).',
      incorrect: 'Personal reasons only ("I just know").',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'a certainty level', required: true }, { id: 'P2', part: 'evidence from the photos or the model', required: true }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['land-shape'],
    fields: CERT_FIELDS,
    ct_evidence: [
      { id: 'CT-2.2', kind: 'E5', counts_when: 'Weighs the evidence.' },
      { id: 'CT-3.2', kind: 'E5', counts_when: 'Rests on evidence rather than feeling.' },
      { id: 'SR-S6', kind: 'E5', counts_when: 'ST-F-025 asserted.' },
    ],
  },

  '22276': {
    tier: 'tier-2',
    context: 'a2p2. The Turkey River at Elkader flooded at a 500-year level several times. A brainstorm. Teacher Edition: changes in land use, more impervious surfaces, more precipitation from climate change. Elicits ST-F-014 one activity before the module teaches it.',
    claims: [
      { id: 'ST-F-026', asserted_when: 'Names more or heavier rain, or a changing climate, as a cause.', denied_when: 'Says rain has nothing to do with it.' },
      { id: 'ST-F-014', asserted_when: 'Names building, paving or land-use change as a cause.', denied_when: 'Says building does not affect floods.' },
      { id: 'ST-F-037', asserted_when: 'Says repeated big floods mean conditions changed, or that "500-year" is a likelihood that can come more often.', denied_when: 'Says 500-year floods come on a schedule.' },
      { id: 'ST-F-034', source: 'C0', asserted_when: 'Says saturated or already-wet ground could not absorb the rain.', denied_when: 'Says wet ground absorbs more.' },
    ],
    misconceptions: [
      { id: 'MC-F-100yr-schedule', looks_like: 'It was bad luck because they are supposed to come once every 500 years.' },
      { id: 'MC-R-event-due', looks_like: 'Floods were "due" or streaks happen by chance.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'Names at least one cause that changed or persisted over the years (more rain, climate, development, high water table).',
      'partially-correct': 'A cause that explains a flood but not the repetition ("a lot of rain", "it is low land"), or a vague cause ("the weather").',
      incorrect: 'Schedule or luck reasoning only, or a wrong cause (colder weather).',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'at least one cause', required: true }, { id: 'P2', part: 'why it repeats (a change over time)', required: false }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['rain-amount', 'ground-cover', 'climate', 'water-table'],
    ct_evidence: [{ id: 'SR-S4', kind: 'E5', counts_when: 'Reasons about change over time.' }, { id: 'CT-4.2', kind: 'E5', counts_when: 'Avoids or rejects the luck or schedule reading.' }],
  },

  '22301': {
    tier: 'tier-2', image: true,
    context: 'a2p6. Image question: a snapshot supporting "Question 21" (22300, the highest-risk area at a medium water level; key gauge 3), with a description.',
    paired_with: [{ id: '22300', relation: 'the risk choice' }, { id: '22295', relation: 'the explanation' }],
    run_dependent: true, prescribed_setup: 'Silverton; heavy, medium storm; medium starting water level.',
    claims: [
      { id: 'ST-F-013', asserted_when: 'The description shows both flooding at the chosen area and people or property there.', denied_when: 'not applicable here.' },
      { id: 'PROV-C8', source: 'C0', asserted_when: 'Reads a gauge: water at or over the bank means flooding there.', denied_when: 'Reads a gauge the opposite way.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'Describes the snapshot as showing water at or over the bank (or flooding) at the chosen area, tied to the risk choice.',
      'partially-correct': 'Describes the snapshot without tying it to the choice.',
      incorrect: 'Description contradicts the choice (shows no flooding where risk is said to be highest, with no other reason).',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Nothing describable.',
    } },
    completeness: [{ id: 'P1', part: 'what the snapshot shows', required: true }, { id: 'P2', part: 'link to the risk choice', required: true }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['people-and-property', 'water-table'],
    ct_evidence: [{ id: 'CT-3.2', kind: 'E4', counts_when: 'The snapshot is offered as evidence for the choice.' }],
  },

  '22332': {
    tier: 'tier-2',
    context: 'a3p5, after a flash-flood video. The page says floods happen two ways: rivers overflow, and rain water stays on the surface when the ground cannot absorb it. Teacher Edition: low permeability makes rainwater build up quickly; such areas are more likely to flash flood.',
    claims: [
      { id: 'ST-F-014', asserted_when: 'Says lower permeability (pavement, development) makes flooding more likely or bigger.', denied_when: 'Says permeability makes no difference, or higher permeability floods more.' },
      { id: 'ST-F-035', asserted_when: 'Says water cannot soak into low-permeability ground, so it stays on the surface or runs off and builds up.', denied_when: 'Says impermeable ground absorbs water.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'Lower permeability means water cannot soak in, so it builds up fast and flash flooding is more likely (direction and mechanism).',
      'partially-correct': 'Direction only, or mechanism only with no link to flash floods.',
      incorrect: 'Reversed direction, or unrelated.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'direction (low permeability, more flash flooding)', required: true }, { id: 'P2', part: 'mechanism (soaking in, surface water)', required: true }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['ground-cover'],
    ct_evidence: [{ id: 'CT-4.1', kind: 'E5', counts_when: 'Applies the permeability idea to flash floods.' }],
  },

  '22357': {
    tier: 'tier-2',
    context: 'a4p5. Why the student chose the location in 22356 (one more place to protect: Bend Fields, Grocery Store, Bend Elementary, Retirement Village, Waterworks Park; no key). Teacher Edition: answers vary but should include a rationale.',
    paired_with: [{ id: '22356', relation: 'the location chosen (no key)' }, { id: '22359', relation: 'which places flood (keys: Bend Elementary, Retirement Village)' }],
    claims: [
      { id: 'ST-F-013', asserted_when: 'The rationale combines how likely the place is to flood with what is at stake there.', denied_when: 'Says one of the two does not matter.' },
      { id: 'ST-F-022', asserted_when: 'The rationale rests on how many or how vulnerable the people there are, compared with emptier places.', denied_when: 'Says it does not matter who is there.' },
    ],
    misconceptions: [
      { id: 'MC-R-risk-is-people-only', looks_like: 'Chooses by importance or people alone, ignoring whether the place floods.' },
      { id: 'MC-R-risk-is-flood-size-only', looks_like: 'Chooses by flooding alone, whoever is there.' },
    ],
    correctness: { mode: 'single', note: 'The module has no key here; correctness by our store (ST-F-013). risk_basis allows recomputation if the owner rules otherwise (as M2 was for 22325 and 22327).', criteria: {
      correct: 'A rationale with both the place\'s flooding and what is at stake.',
      'partially-correct': 'A rationale with only one of the two.',
      incorrect: 'A rationale that contradicts itself (protect it because it does not flood) or none.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'names the place', required: true }, { id: 'P2', part: 'a flooding reason', required: false }, { id: 'P3', part: 'a people-or-property reason', required: false }],
    completeness_rule: 'P2 or P3 is required.',
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['people-and-property', 'levees'],
    fields: [RISK_BASIS('risk_basis')],
    ct_evidence: [{ id: 'CT-2.1', kind: 'E5', counts_when: 'risk_basis is both.' }],
  },

  '22362': {
    tier: 'tier-2', image: true,
    context: 'a4p6, no simulation. Image question: where would the student place levees to protect Fenton (drawn on the image). The prompt does not ask for a description.',
    claims: [
      { id: 'ST-F-021', asserted_when: 'The text says where the levees go and that placement or length matters.', denied_when: 'Says placement does not matter.' },
      { id: 'ST-F-030', asserted_when: 'The text says the levees must account for water coming from upstream (Valley Park) or would send water farther down.', denied_when: 'not applicable here.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'Text says where the levees go (along Fenton\'s river edge) and why.',
      'partially-correct': 'Where without why, or why without where.',
      incorrect: 'Places them where they would not protect Fenton (for example in Valley Park only).',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Nothing describable.',
    } },
    completeness: [{ id: 'P1', part: 'where', required: true }, { id: 'P2', part: 'why', required: false }],
    support_allowed: ['cites-given-material', 'cites-own-run', 'mechanism-only', 'assertion-only', 'none'],
    single_cause: NA,
    factors_expected: ['levees'],
    ct_evidence: [{ id: 'SR-S1', kind: 'E5', counts_when: 'Reasons about places.' }],
  },

  '22368': {
    tier: 'tier-2', image: true,
    context: 'a4p7. Image question: snapshot of gauge 1 at the peak with the student\'s levees, with a description. Teacher tip: levees may not hold the water in heavy rain but can lessen flooding.',
    paired_with: [{ id: '22366', relation: 'side chosen' }, { id: '22367', relation: 'explanation' }],
    run_dependent: true, prescribed_setup: 'Silver City; heavy, long, medium; the student\'s levees at gauge 1.',
    claims: [
      { id: 'ST-F-023', asserted_when: 'The description says water is higher or over the bank on the side without levees.', denied_when: 'Says levees on one side cannot raise the water on the other.' },
      { id: 'PROV-C8', source: 'C0', asserted_when: 'Reads the gauge cross-section: water over the bank means flooding.', denied_when: 'Reads it the opposite way.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'Describes the water level at gauge 1 at the peak relative to the banks or levees on each side.',
      'partially-correct': 'Describes one side, or the water without reference to the banks.',
      incorrect: 'Describes another moment or place, or contradicts itself.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Nothing describable.',
    } },
    completeness: [{ id: 'P1', part: 'water level at gauge 1', required: true }, { id: 'P2', part: 'each side or the levees', required: true }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees'],
    fields: [{ name: 'water_reported_at_gauge1', values: ['over-bank-unprotected-side', 'over-bank-both', 'within-banks', 'not-stated'], definition: 'What the description says.' }],
    ct_evidence: [{ id: 'CT-3.2', kind: 'E4', counts_when: 'Reports a reading.' }],
  },

  '22381': {
    tier: 'tier-2', image: true,
    context: 'a5p3. Image question: circle the areas of the Silver Metropolis map that changed most, and describe the drawing. A1 ties it loosely to ST-F-027 (the land change behind the future-map claim).',
    claims: [
      { id: 'ST-F-027', asserted_when: 'The description predicts or says the changes will make the same storm flood worse.', denied_when: 'Says the changes will not change flooding.' },
      { id: 'ST-F-035', source: 'C0', asserted_when: 'Says the new pavement or buildings will stop water soaking in.', denied_when: 'Says pavement soaks in water.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'Describes increased development (more city, roads, pavement; less farmland or green space), especially near the river.',
      'partially-correct': 'Describes a change without saying what kind ("this part changed").',
      incorrect: 'Describes changes that are not there (less development).',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Nothing describable.',
    } },
    completeness: [{ id: 'P1', part: 'what changed', required: true }, { id: 'P2', part: 'where (near the river)', required: false }],
    support_allowed: ['cites-given-material', 'cites-own-run', 'mechanism-only', 'assertion-only', 'none'],
    single_cause: NA,
    factors_expected: ['ground-cover', 'map-or-time-period'],
    fields: [{ name: 'changes_described', values: ['more-buildings-or-pavement', 'less-farmland-or-green', 'more-people', 'river-or-levee-changes', 'none'], multi: true, definition: 'Changes the description names.' }],
    ct_evidence: [{ id: 'SR-S2', kind: 'E5', counts_when: 'Compares the two maps as conditions.' }],
  },

  '22394': {
    tier: 'tier-2', image: true,
    context: 'a5p5. Image question: a snapshot showing where the student placed the 10 levees. The prompt does not ask for a description.',
    paired_with: [{ id: '22390', relation: 'effectiveness judgement' }],
    claims: [{ id: 'ST-F-021', asserted_when: 'The text says where the levees went and that placement matters.', denied_when: 'Says placement does not matter.' }],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'Text says where the levees are and whom they protect.',
      'partially-correct': 'Where only, or whom only.',
      incorrect: 'Contradicts the task (no levees, or not 10 with no reason).',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Nothing describable.',
    } },
    completeness: [{ id: 'P1', part: 'where', required: true }, { id: 'P2', part: 'whom protected', required: false }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees', 'people-and-property'],
    ct_evidence: [{ id: 'SR-S1', kind: 'E5', counts_when: 'Reasons about places.' }],
  },

  '22397': {
    tier: 'tier-2',
    context: 'a5p6, Cedar Rapids hazard map. As a city official, what changes would decrease the risk of flood impacts? Teacher Edition: levees, stream monitoring, reduced development in floodplains, and other solutions.',
    claims: [
      { id: 'ST-F-019', asserted_when: 'Proposes levees or walls because they keep water away from what they protect.', denied_when: 'Says levees cannot keep water away.' },
      { id: 'ST-F-014', asserted_when: 'Proposes less building or paving (or more permeable ground) because development makes floods bigger.', denied_when: 'Says development does not matter.' },
      { id: 'PROV-C6', asserted_when: 'Proposes parks or green space by the river as a buffer (marked: proposal-not-approved).', denied_when: 'Says green space makes no difference.' },
      { id: 'PROV-C8', source: 'C0', asserted_when: 'Proposes river gauges or monitoring to warn when the river is high.', denied_when: 'not applicable here.' },
      { id: 'ST-F-036', source: 'C0', asserted_when: 'Explains a levee as raising the bank.', denied_when: 'not applicable here.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'At least one measure that would lower flood impact, with how it lowers risk.',
      'partially-correct': 'Measures listed with no how.',
      incorrect: 'Measures that would raise risk (pave more by the river) or unrelated.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'a measure', required: true }, { id: 'P2', part: 'how it lowers risk', required: true }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees', 'ground-cover', 'people-and-property'],
    fields: [{ name: 'measures_named', values: ['levees-or-walls', 'dams-or-reservoirs', 'limit-floodplain-building', 'green-space-or-permeable-surfaces', 'move-or-raise-buildings', 'warning-monitoring-evacuation', 'drainage', 'other'], multi: true, definition: 'Every measure proposed.' }],
    ct_evidence: [{ id: 'CT-4.1', kind: 'E5', counts_when: 'Applies module ideas to this city.' }],
  },

  // ---------------------------------------------------------------- optional, off placements
  '22247': {
    tier: 'optional-off-placement',
    context: 'a1p6, before the first Flood Explorer run. Explains the prediction in 22246 (which area floods first; key C, the flat area at river level). Hint: topography is the slope of the land. Teacher Edition: C is the flattest and at the same level as the river; A, B and D are uphill. Pairs with a1p7 (22249, 22250) for revision analysis.',
    paired_with: [{ id: '22246', relation: 'the prediction (key C)' }, { id: '22249', relation: 'did it flood in the run' }],
    claims: [{ id: 'ST-F-001', asserted_when: 'Says the chosen area floods first because it is flat, low or level with the river (or the others are uphill).', denied_when: 'Says the steep or high area floods first.' }],
    misconceptions: [{ id: 'MC-F-one-place-floods', source: 'C0', looks_like: 'Says only the chosen spot will flood and the rest stay dry (a prediction; checkable on a1p7).' }],
    correctness: { mode: 'single', criteria: {
      correct: 'A topography reason consistent with ST-F-001 (flat, low, level with the river).',
      'partially-correct': 'Topography named without direction ("because of the slope"), or nearness to the river only.',
      incorrect: 'Steep or high ground floods first (for example "water rushes down the steep slope and floods there").',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'names a topography feature', required: true }, { id: 'P2', part: 'contrasts with the other areas', required: false }],
    support_allowed: NO_RUN_SUPPORT,
    support_note: 'No run is possible yet: the map image is cites-given-material.',
    single_cause: NA,
    factors_expected: ['land-shape'],
    fields: [{ name: 'area_named_in_text', values: ['A', 'B', 'C', 'D', 'not-stated'], definition: 'The area the text names.' }],
    ct_evidence: [{ id: 'CT-4.1', kind: 'E2', counts_when: 'A prediction drawn from the topography idea.' }],
  },

  '22293': {
    tier: 'optional-off-placement',
    context: 'a2p5, with the Lab water model (a simulation the student operates). How the height of the water table contributes to the likelihood of flooding. Teacher Edition: a low water table lets the ground absorb a lot; a high one means less absorption before saturation, so flooding is more likely.',
    claims: [
      { id: 'ST-F-011', asserted_when: 'Says a higher water table makes flooding more likely (even with less rain).', denied_when: 'Says the water table height does not matter, or a higher table makes flooding less likely.' },
      { id: 'ST-F-034', asserted_when: 'Says with a high water table the ground is already full or saturated, so it cannot absorb the rain.', denied_when: 'Says ground that is already wet can still soak up as much rain.' },
    ],
    misconceptions: [{ id: 'MC-F-start-water-irrelevant', looks_like: 'How wet the ground already is does not matter; only the storm does.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Higher water table, more likely flooding, because the ground can absorb less (saturation).',
      'partially-correct': 'Direction without mechanism, or mechanism without the link to likelihood.',
      incorrect: 'Reversed direction, or the water table does not matter.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'direction', required: true }, { id: 'P2', part: 'mechanism (absorption, saturation)', required: true }],
    support_allowed: ALL_SUPPORT,
    support_note: 'The Lab water model on this page counts as the student\'s own run.',
    single_cause: NA,
    factors_expected: ['water-table'],
    ct_evidence: [{ id: 'SR-S2', kind: 'E5', counts_when: 'Contrasts high and low water tables.' }],
  },

  '22320': {
    tier: 'optional-off-placement',
    context: 'a3p3, no simulation: comparing the Silverton map (1800s) with Silver City (today). Would urban development increase the likelihood of flooding? Teacher Edition: yes; paved roads, parking lots and buildings by the river cannot soak up water, so more flooding. A prediction tested on a3p4 (pairs with 22324, 22327 for revisions).',
    claims: [
      { id: 'ST-F-014', asserted_when: 'Predicts development increases flooding, for a reason about the ground or the water.', denied_when: 'Predicts development will not change flooding.' },
      { id: 'ST-F-035', asserted_when: 'Gives the runoff mechanism.', denied_when: 'Says pavement soaks up water.' },
    ],
    misconceptions: [{ id: 'MC-F-flood-size-fixed-by-storm', looks_like: 'No: the storm decides the flood, the map does not.' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Yes, with the impermeable-surface reason.',
      'partially-correct': 'Yes with a reason about people only (more people at risk: exposure, not likelihood), or yes with no reason.',
      incorrect: 'No (or decrease), or a wrong mechanism.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'prediction', required: true }, { id: 'P2', part: 'reason', required: true }],
    support_allowed: ['cites-given-material', 'cites-own-run', 'mechanism-only', 'assertion-only', 'none'],
    single_cause: NA,
    factors_expected: ['ground-cover', 'people-and-property'],
    fields: [{ name: 'prediction', values: ['increase', 'no-change', 'decrease', 'depends', 'not-stated'], definition: 'The prediction stated.' }],
    ct_evidence: [{ id: 'CT-4.1', kind: 'E2', counts_when: 'A prediction from the permeability idea.' }],
  },

  '22348': {
    tier: 'optional-off-placement',
    context: 'a4p3, a video of a flood on a sunny day. How can flooding happen after it stops raining? Teacher Edition: water from upstream keeps flooding as it flows down river. Teacher tip: the Flood Explorer does not address what happens up river. The module\'s only direct ask for ST-F-032.',
    claims: [
      { id: 'ST-F-032', asserted_when: 'Says flooding goes on or starts after the rain stops because water is still coming down the river (from upstream, from rain that fell elsewhere, runoff still reaching the river).', denied_when: 'Says flooding cannot happen after the rain stops.' },
      { id: 'ST-F-034', source: 'C0', asserted_when: 'Says the ground is saturated so the water cannot soak in and stays.', denied_when: 'Says the ground soaks it all up once the rain stops.' },
    ],
    misconceptions: [{ id: 'MC-F-floods-stop-with-rain', looks_like: 'When the rain stops the flood is over (rejects the premise).' }],
    correctness: { mode: 'single', criteria: {
      correct: 'Water still flowing down the river from upstream (or runoff still reaching the river) raises or keeps the flood after the rain stops.',
      'partially-correct': 'Explains only persistence (water cannot drain or soak in and stays), or a true other cause (snowmelt, a dam release) not the one the page shows.',
      incorrect: 'Says it cannot happen, or an unrelated cause.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'a source of water after the rain', required: true }, { id: 'P2', part: 'how it reaches this place', required: false }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['river-flow-upstream', 'water-table'],
    ct_evidence: [{ id: 'SR-S4', kind: 'E5', counts_when: 'Reasons about the flood over time.' }, { id: 'CT-4.2', kind: 'E5', counts_when: 'Rejects the idea that the flood ends with the rain.' }],
  },

  '22355': {
    tier: 'optional-off-placement',
    context: 'a4p4, no simulation. Using 22354 (which Flood Diamond side a levee changes most; key topography, Teacher Edition accepts permeability or water table), explain how a levee reduces flood damage. Teacher Edition exemplar: levees raise the banks higher than they were.',
    paired_with: [{ id: '22354', relation: 'Flood Diamond side chosen' }],
    claims: [
      { id: 'ST-F-019', asserted_when: 'Says a levee keeps water away from the places behind it.', denied_when: 'Says levees cannot keep water out.' },
      { id: 'ST-F-036', asserted_when: 'Says a levee raises the bank or changes the topography, so the water must rise higher before it floods the land behind.', denied_when: 'Says a levee does not change the height the water must reach.' },
    ],
    misconceptions: [],
    correctness: { mode: 'single', criteria: {
      correct: 'A plausible mechanism by which a levee keeps water from the protected area (a raised bank or barrier; Teacher Edition also accepts reasoning via permeability or the water table).',
      'partially-correct': 'Says it protects or reduces damage with no mechanism.',
      incorrect: 'A wrong mechanism (it absorbs the rain, it lowers the rain).',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'mechanism', required: true }, { id: 'P2', part: 'link to less damage', required: false }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['levees', 'land-shape'],
    ct_evidence: [{ id: 'CT-4.1', kind: 'E5', counts_when: 'Applies the Flood Diamond to levees.' }],
  },

  '22403': {
    tier: 'optional-off-placement',
    context: 'a5p7, after a map of regional flood trends (largest decrease: Southwest). How do changes in climate affect the risk of flood damage in the U.S.? Teacher Edition: more heavy downpours overload flood defences; more precipitation all year keeps the water table near the surface.',
    claims: [
      { id: 'ST-F-026', asserted_when: 'Says warming brings heavier or more frequent rain, so floods are bigger or more frequent.', denied_when: 'Says climate change does not affect floods.' },
      { id: 'ST-F-031', asserted_when: 'Adds that development together with heavier rain makes places harder to protect.', denied_when: 'not applicable here.' },
      { id: 'ST-F-011', asserted_when: 'Says more rain keeps the water table high, raising flood likelihood.', denied_when: 'Says the water table does not matter.' },
      { id: 'ST-F-034', source: 'C0', asserted_when: 'Says saturated ground cannot absorb more rain.', denied_when: 'Says wet ground absorbs more.' },
    ],
    misconceptions: [
      { id: 'MC-R-climate-only-warming-or-weird', looks_like: 'Climate change means only warming, or causes unrelated things (earthquakes, acid rain).' },
      { id: 'MC-R-hedged-means-doubtful', looks_like: 'Because scientists say "may" or "some", humans probably are not causing it.' },
      { id: 'MC-R-single-event-evidence', looks_like: 'One storm proves or disproves climate change.' },
    ],
    correctness: { mode: 'single', criteria: {
      correct: 'Warming brings more water vapour or heavier, more frequent rain, so more or bigger floods and more risk; or a regional answer (wetter regions more, drier regions fewer).',
      'partially-correct': 'Says climate change raises flood risk with no mechanism, or a vague mechanism ("it is hotter").',
      incorrect: 'No effect, or a misconception as the reason.',
      'off-topic-or-blank': 'Set by response_status.',
      'cannot-tell': 'Unreadable.',
    } },
    completeness: [{ id: 'P1', part: 'a climate change', required: true }, { id: 'P2', part: 'its effect on floods', required: true }, { id: 'P3', part: 'link to damage or risk', required: false }],
    support_allowed: ALL_SUPPORT,
    single_cause: NA,
    factors_expected: ['climate', 'rain-amount', 'water-table'],
    ct_evidence: [{ id: 'SR-S4', kind: 'E5', counts_when: 'Reasons about change over time.' }, { id: 'CT-2.1', kind: 'E5', counts_when: 'Brings several effects together.' }],
  },
};

// ------------------------------------------------------------------------------------------------------------------
// C0b: the one permitted revision against the development sample (plan 015 unit C0, second half), 2026-12-05.
// 30 development students (analysis/c0-dev/dev-students.csv on the data side; excluded from every later reliability
// sample). Each change below exists because real final answers could not be placed by the draft as written; none is
// there to make answers look more correct. The record of every change, with counts, is
// docs/analysis/flood-data/C0b-rubric-revision.md. Shared changes made above: RISK_BASIS rules (a) to (d) (rubrics
// 22295, 22327, 22357, 22384) and two new certainty_reason_kinds values (22260, 22329, 22370).
// Each revised rubric gets version 'C0b-1' and its list of changes (c0b_changes) in the generated JSON.
const add = (c, lvl, txt) => { c.correctness.criteria[lvl] = `${c.correctness.criteria[lvl]} ${txt}`; };
const PAIR_READ = 'C0b: when the text names no area, time or option, read it as explaining the paired choice supplied with it; when the text names a different one from the paired choice, code what the text says and add other_idea_note "contradicts paired choice".';
const C0B = {
  '22250': ['Elevation, height, slope or "the topography" named as what decides, without saying which way (no low or flat), now goes to partially-correct, not cannot-tell; cannot-tell keeps the bare one-word answer and answers that only say the areas are like the predicted one or name no feature. ST-F-001 is not asserted without a direction.',
    (c) => { add(c, 'partially-correct', 'C0b: also elevation, height, slope or topography named as what decides without saying which way (ST-F-001 then not-addressed).'); c.correctness.criteria['cannot-tell'] = 'A locator with no feature named (where they are; that they resemble the predicted area) that could mean height or something else.'; }],
  '22255': ['Same boundary as 22250: topography, elevation or height named as what decides without a direction moves from cannot-tell to partially-correct when it is stated as a reason; cannot-tell is kept for the bare word alone and for answers whose referent cannot be told (which areas the stated height belongs to).',
    (c) => { c.correctness.criteria['partially-correct'] = 'Topography, elevation, height or slope named as what decides, without saying which way (with or without nearness to the river); or nearness to the river only.'; c.correctness.criteria['cannot-tell'] = 'The bare word ("Topography.") with nothing else, or a height or slope stated where the coder cannot tell which areas it belongs to (flooded or dry).'; }],
  '22258': ['The prediction (P1) may be implied: a reason that only makes sense as a yes (the land has not changed, the areas are still low or flat) counts as stating that the areas will flood again, and the paired yes/no 22257 is supplied. That the land or the areas do not change counts as the topography reason (P3 satisfies P2). The draft sent these answers to partially-correct for not restating the yes.',
    (c) => { c.completeness[0].part = 'states whether the areas are likely to flood again (stated, or implied by a reason that only makes sense as a yes or no; the paired 22257 choice is supplied)'; c.completeness[1].part = 'gives a topography reason (low, flat, near the river; or that the land or the areas stay the same)'; add(c, 'correct', 'C0b: the yes may be implied by the reason (see P1); "the land does not change" is a topography reason.'); }],
  '22268': ['Wording that the two factors combine, act together or multiply, with no statement that one factor alone is not enough, is now placed: partially-correct (relation_form additive). An answer that puts a third factor (the starting water level) in place of the two asked about is incorrect. Saying that either factor alone, if large enough, makes a flood is the misconception (incorrect); saying that either factor alone raises the likelihood is additive (partially-correct).',
    (c) => { add(c, 'partially-correct', 'C0b: includes "combined", "together" or "multiplied" wording that never says one factor alone is not enough (relation_form additive), and either factor alone said to raise the likelihood.'); add(c, 'correct', 'C0b: the dependence must be stated (one alone is not enough, or a heavy-but-short or light-but-long case that does not flood); "combined" alone is not enough.'); add(c, 'incorrect', 'C0b: also either factor alone said to be enough for a flood, and answers that put another factor (the starting water level) in place of the two asked about.'); }],
  '22295': ['Correctness now reads the area from the paired choice 22300 when the text names none. Two cases the draft did not place: gauge 1 with any reason is incorrect (the undeveloped area holds nothing to damage); gauge 2 without both kinds of reason is incorrect. The shared risk_basis rules (conditional flooding is not a flooding reason; damage alone is not a population reason) apply.',
    (c) => { c.correctness.note = PAIR_READ; add(c, 'incorrect', 'C0b: gauge 1 with any reason (the undeveloped area holds nothing to damage); gauge 2 with fewer than both kinds of reason.'); add(c, 'partially-correct', 'C0b: damage stated only as conditional on a flood is a people-or-property reason only (risk_basis rule b).'); }],
  '22305': ['On this likelihood question "could", "possible", "a chance" or "likely" are the claim\'s own modal (SCHEME section 3), not a hedge: a yes stated that way with a good reason is correct; the draft\'s "a hedged yes with a good reason" is removed from partially-correct. A recurring pattern is placed: the answer gives the annual-probability meaning and treats floods as independent, so recent floods make another neither more nor less likely; that is partially-correct (right about the name, misses that four floods in 27 years signal changed conditions), as is the definition alone.',
    (c) => { c.correctness.criteria['partially-correct'] = 'Yes with no reason or only a vague one ("floods happen"); No with a reason that is not about a schedule (levees or repairs will prevent it); C0b: the independence answer (the name read as a fixed small chance each year, with recent floods treated as making another neither more nor less likely) and the definition of the term alone.'; add(c, 'correct', 'C0b: a yes stated as a possibility or a chance counts as yes here (a likelihood is the claim itself).'); }],
  '22326': ['The boundary between a road\'s own users and the region is now drawn: an effect limited to people using the road itself, with no place or service that people cannot reach, is partially-correct; correct needs an effect beyond the road itself (getting in or out of the city, reaching services, emergency access, travel across the region).',
    (c) => { add(c, 'partially-correct', 'C0b: an effect limited to the road\'s own users, with no place or service that people cannot reach, counts as no wider effect.'); }],
  '22327': ['Correctness reads the time period from the paired choice 22325 when the text names none (a text that argues for now under a choice of the past is incorrect, as the choice is). The shared risk_basis rules decide most real answers here: damage or danger named without who or what is there, and more people affected only because more area floods, are exposure-or-extent reasons; technical words for people or property at stake are population reasons.',
    (c) => { c.correctness.note = PAIR_READ; add(c, 'partially-correct', 'C0b: m2_justification_basis follows the shared rules (a) to (d) of its definition.'); }],
  '22329': ['The certainty may come from the paired rating 22328 when the text states none. A general statement that risk or forecasts are uncertain, naming no limit of the model and no evidence, is now placed: incorrect when it is the only reason (it does not use the model), with certainty_reason_kinds general-uncertainty. Two new reason kinds (general-knowledge, general-uncertainty).',
    (c) => { c.correctness.note = PAIR_READ; add(c, 'incorrect', 'C0b: also a general statement that risk or the future is uncertain, naming no limit of the model and no evidence, as the only reason (general-uncertainty).'); }],
  '22357': ['Only the shared risk_basis rules changed (conditional flooding, damage alone, technical words). Most development answers justified the choice by who is there alone; the criteria were applicable as written.', () => {}],
  '22358': ['The link to the levees\' location (P3) may be implied: saying the water was kept from the hospital and sent to the other bank ties the effect to the levees being on the hospital\'s side. An answer that names no area but describes a protective effect is partially-correct (the levees were placed to protect the hospital, so it counts as P1); one that only says the water was redirected is partially-correct (P2).',
    (c) => { add(c, 'correct', 'C0b: the link may be implied by the water being sent to the other bank.'); add(c, 'partially-correct', 'C0b: also a protective effect with no area named (counts as the hospital, P1), or a redirection with no area named.'); }],
  '22360': ['Text that describes the flood but names neither where the levees are nor what happened at the hospital is now incorrect (it does not describe what was asked); text that describes only water elsewhere (across the river, downstream) is partially-correct.',
    (c) => { add(c, 'incorrect', 'C0b: also text that describes the flood but names neither the levees\' place nor the hospital.'); add(c, 'partially-correct', 'C0b: also water elsewhere only (P3 without P1 or P2).'); }],
  '22361': ['A second mechanism occurs often and is physically sound: the levee confines or constricts the river so the water rises higher or flows faster downstream. It now counts as P1 (the levee blocked or contained the water); with Fenton (or downstream) named as getting more or worse flooding it is correct.',
    (c) => { c.completeness[0].part = 'the levee blocked or contained water at Valley Park (C0b: or confined or constricted the river so the water rose higher or ran faster)'; add(c, 'correct', 'C0b: the constriction mechanism (confined channel, water higher or faster) with Fenton or downstream named is correct.'); }],
  '22367': ['Two cases placed. Levees on both sides with a statement that the water went nowhere else or harmed no one is incorrect (MC-F-levee-no-side-effect). A general mechanism that names no side is partially-correct when it says the risk is moved elsewhere, otherwise cannot-tell.',
    (c) => { add(c, 'incorrect', 'C0b: also both sides leveed with the water said to go nowhere else or harm no one (MC-F-levee-no-side-effect).'); add(c, 'partially-correct', 'C0b: also a general mechanism that names no side but says risk is moved elsewhere.'); }],
  '22370': ['Only the two new certainty_reason_kinds values (general-knowledge for what real levees can do, general-uncertainty). Real-world levee limits without model evidence were already partially-correct (reasoning without model evidence).', () => {}],
  '22376': ['A vague impact on people, with no specific direct or indirect effect named, is now placed: partially-correct (P1 without P2).',
    (c) => { add(c, 'partially-correct', 'C0b: also a vague impact on people with no specific effect named.'); }],
  '22384': ['Correctness reads the period from the paired choice 22385 when the text names none. The shared risk_basis rules: abstract terms for people and property at stake count as population reasons; damage alone does not.',
    (c) => { c.correctness.note = PAIR_READ; }],
  '22390': ['A report of which places stayed dry or flooded in the student\'s run counts as evidence from the run (support cites-own-run), whether or not the snapshot or a gauge is named. A bare judgement with neither evidence nor people is now placed: partially-correct.',
    (c) => { c.completeness[1].part = 'evidence from the run: the snapshot, a gauge, the graph, or a report of which places stayed dry or flooded (C0b)'; add(c, 'partially-correct', 'C0b: also a judgement alone (yes, partly, no) with neither evidence nor people.'); }],
  '22392': ['Other places said to flood more, worse or instead (because of the levees) now counts as the link to the levees moving water; other places merely said to have flooded stays partially-correct. An answer that only says the levees fell short (did not stop all the flooding) names no consequence: incorrect, with a new consequence_reported value levees-fell-short.',
    (c) => { add(c, 'correct', 'C0b: other places said to flood more, worse or instead counts as the link.'); add(c, 'incorrect', 'C0b: also an answer that only says the levees fell short (consequence_reported levees-fell-short).'); const f = c.fields.find((x) => x.name === 'consequence_reported'); f.values = [...f.values.slice(0, 5), 'levees-fell-short', ...f.values.slice(5)]; f.definition += ' C0b: levees-fell-short = only that the levees did not stop all the flooding.'; }],
  '22393': ['Both factors named, each with an effect on the water (more water, more runoff, less soaking in), counts as explaining both; the draft could not tell this from "names both with no how".',
    (c) => { add(c, 'correct', 'C0b: both named, each with an effect on the water (more water, more runoff, less soaking in), counts as explaining both.'); }],
  '22260': ['A vague reference to the photos with no feature named is now partially-correct; the two new certainty_reason_kinds values.',
    (c) => { add(c, 'partially-correct', 'C0b: also a vague reference to the photos with no feature named.'); }],
  '22301': ['The tie to the risk choice (P2) is met when what is described supports the paired choice 22300 (supplied); a description of a run at another setting is partially-correct.',
    (c) => { c.correctness.note = PAIR_READ; add(c, 'correct', 'C0b: the tie is met when the description supports the paired choice.'); add(c, 'partially-correct', 'C0b: includes a run at another setting.'); }],
  '22332': ['A bare definition of permeability (what it is, with no consequence for the water) is now incorrect (it does not relate permeability to flooding); a definition that adds what happens to the water (soaks in, runs off) is partially-correct (mechanism only).',
    (c) => { add(c, 'incorrect', 'C0b: also a bare definition of permeability with no consequence for the water.'); add(c, 'partially-correct', 'C0b: a definition plus what happens to the water is mechanism only.'); }],
  '22247': ['Correctness judges the reason: a flat or low reason given for an area other than C is correct here (whether the area was right is 22246\'s key); the draft did not say.',
    (c) => { c.correctness.note = 'C0b: correctness judges the topography reason only; whether the chosen area was right is scored from 22246\'s key.'; }],
  '22348': ['A delay in the water\'s travel, drainage or flow, without the river being named, counts as water still coming (P1): correct.',
    (c) => { add(c, 'correct', 'C0b: a delay in the water\'s travel or flow counts, without the river being named.'); }],
  '22355': ['A physical obstacle (a barrier or wall that blocks, holds back or contains the water) counts as a mechanism; a statement that the levee protects or keeps water out, without how, stays partially-correct.',
    (c) => { add(c, 'correct', 'C0b: barrier, wall, blocks, holds back or contains counts as a mechanism.'); }],
  '22403': ['A general statement that a changing climate dries places out so floods are fewer, with no region named, is now partially-correct (the regional answer, wetter places more and drier places fewer, stays correct).',
    (c) => { add(c, 'partially-correct', 'C0b: also drying named as lowering floods with no region.'); }],
};
for (const [qid, [note, apply]] of Object.entries(C0B)) {
  apply(OPEN[qid]);
  OPEN[qid].version = 'C0b-1';
  OPEN[qid].c0b_changes = note;
}
// Shared-definition changes reach these rubrics through RISK_BASIS and CERT_FIELDS (made above); they are versioned too.
for (const qid of ['22295', '22327', '22357', '22384', '22260', '22329', '22370']) OPEN[qid].version = 'C0b-1';
export const C0B_UNCHANGED = ['22269', '22379', '22256', '22276', '22362', '22368', '22381', '22394', '22397', '22293', '22320'];

// C1-pilot-2 (2026-12-05): changes after the C1 pilot (two coders, 289 real texts on 22268, 22293, 22295, 22327, 22358,
// 22376). Record with counts and the definitions before and after: docs/analysis/flood-data/C1-pilot.md. The scheme-wide
// changes (support derived from four coded parts; mechanism_stated, completeness and factors_named tests; reasoning no
// longer coded) are in SCHEME.md sections 6 to 8 and reach every rubric through it; the rubrics below also changed in
// their own text (which displays on the page are the student's simulation and which are given; one completeness part;
// one question field), so they carry version 'C1-pilot-2'. Each note is prefixed "C1-pilot-2:" inside the field it changes.
const C1P2 = {
  '22268': (c) => { c.support_note = 'C1-pilot-2: a general statement of when floods happen (if, when, the more ... the more) is not a reported observation even though it sums up the student\'s runs; a past-tense report of one particular run or setting (the heavy short storm did not flood) is (reports_observation yes, derived cites-own-run; two settings set side by side by their outcomes: compares_conditions, derived cites-comparison). The town named only as the setting is not the factor map-or-time-period.'; },
  '22295': (c) => { c.support_note = 'C1-pilot-2: the snapshot, the graph and the gauges on this page are the student\'s own simulation (names_source simulation). An area\'s or gauge\'s water stated as a fact (it rose highest, it went over the bank) is a reported observation whether or not the snapshot is named. Comparing gauges within one run is not compares_conditions (derived cites-own-run); comparing runs at different water levels is (derived cites-comparison). A reason about what is there (homes, buildings to damage) is not a mechanism.'; },
  '22327': (c) => {
    c.support_note = 'C1-pilot-2: the Silverton (past) snapshot is given material (names_source given-material when named); the Silver City run and its map, graph and layers are the student\'s own simulation, and a bare "the map" is the simulation. The own run set against the given Silverton snapshot (or numbers from both), by what flooded, is compares_conditions (derived cites-comparison). Features of the two maps without an outcome (more buildings now) are not an observation. Naming development or pavement as the cause, without saying the water cannot soak in or runs off, is not a mechanism.';
    c.completeness[0].part = 'which time is at greater risk (C1-pilot-2: named in the text: now, today, present, currently, past, before, back then, used to, Silver City, Silverton, the old or new map; never supplied by the paired choice 22325)';
  },
  '22358': (c) => { c.support_note = 'C1-pilot-2: the snapshot (22360) is of the student\'s own run with their own levees (names_source simulation when the snapshot, the model, a run or "my levees" is named). What happened at the hospital or across the river, stated as a fact (protected, stayed dry, flooded, got more water), is a reported observation whether or not the snapshot is named (as C0b ruled for 22390). Saying only that the hospital was protected restates the outcome and is not a mechanism; saying the water was held back and went to the other bank is. Text about levees in a real city is off-topic (all support parts off).'; },
  '22376': (c) => {
    c.support_note = 'C1-pilot-2: most answers here predict (would, could, might): those are not observations. A statement of what the run or map showed (the university stayed dry, the roads were under water, a number of acres or days) is reports_observation yes. The flood reaching the roads, so people cannot travel, is the mechanism of an impact; an impact alone, with no link to the water, is not.';
    const f = c.fields.find((x) => x.name === 'university_flooded_reported');
    f.definition = 'What the text says about whether the water reached the university itself. C1-pilot-2: flooded = the text says the university, the campus or its buildings are, were or would be flooded, under water or reached by the water (any tense or modal). not-flooded = the text says the university or campus stays or stayed dry, is above or outside the flood, is not flooded, or that people on the campus are not affected by the water. not-stated = anything else, including damage, closure or cancelled classes with no statement that the water reaches the campus, and statements that people can or cannot get there.';
  },
};
for (const [qid, apply] of Object.entries(C1P2)) { apply(OPEN[qid]); OPEN[qid].version = 'C1-pilot-2'; }
export const C1_PILOT_2_CHANGED = Object.keys(C1P2);
