#!/usr/bin/env node
// Plan 015, unit A1: the flood module's questions against our flood framework.
//
//   node tools/flood-data/build-question-map.mjs           writes tools/flood-data/question-map.json
//   node tools/flood-data/build-question-map.mjs --check   re-derives everything and checks the file on disk;
//                                                          exits 1 on any failure, 0 when every check passes
//   --authoring <file>                                     read another copy of sequence 678 (default: the
//                                                          repository copy, docs/sims/flooding-model/inputs/
//                                                          concord-sequence-678.json)
//
// NO STUDENT DATA. The script reads only the authoring snapshot (curriculum text), our store files and the page
// table. It never reads anything under the data root. Run from the repository root.
//
// What is extracted from the authoring (mechanical): every question embeddable, its activity, page, position on the
// page (order of the question embeddables in the authoring file), its prompt, options, key, feedback, hint, the
// Teacher Edition wrapper attached to it, and the Flood Explorer placement it sits with or most recently follows,
// with that placement's URL parameters.
// What is authored by hand (MAP below, unit A1's reading): for each question the claims (ST-F-*), misconceptions
// (MC-*), experiences (EXP-F-*) and learning points (LP-F-*) it could elicit, with a confidence
// (direct | partial | loose) and one clause of reason each, and the kind of thinking it asks for.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = process.cwd();
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const ai = args.indexOf("--authoring");
const AUTHORING = ai >= 0 ? args[ai + 1] : "docs/sims/flooding-model/inputs/concord-sequence-678.json";
const OUT = "tools/flood-data/question-map.json";
const STORE = "docs/pedagogy/store/authored";
const PAGES_JSON = "apps/activity/src/sims/flooding-model/pages.json";
const PAGE_TABLE = "packages/contracts/src/sims/flood-page-table.ts";

const read = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));

// ---------------------------------------------------------------------------------------------------------------
// Vocabulary
const CONF = { d: "direct", p: "partial", l: "loose" };
const KINDS = [
  // the brief's list
  "predict", "observe-report", "explain-cause", "compare-runs", "interpret-display", "design-decide", "opinion-values", "recall",
  // added by A1 (each used where none of the above fits; see the analysis doc)
  "explain-consequence", "judge-risk", "rate-certainty", "pose-question", "self-report",
];
const EXP_REL = ["presupposes", "part-of"];

// ---------------------------------------------------------------------------------------------------------------
// The hand mapping (unit A1). Keys are the numeric part of the ref id. Fields:
//   k  kinds of thinking          c  claims  [ST-F id, d|p|l, reason]       m  misconceptions [MC id, d|p|l, reason]
//   e  experiences [EXP-F id, presupposes|part-of, reason]                  lp learning points (LP-F ids)
//   n  "none of ours": what the question asks instead (required when c and m are both empty)
//   x  a note on the authoring itself (key or feedback problems, set-up the page does not offer, ...)
const MAP = {
  // ---- A1 Go with the Flow ------------------------------------------------------------------------------------
  "353043": { k: ["self-report"], n: "Demographic survey item (grade in school)." },
  "353045": { k: ["self-report"], n: "Demographic survey item (gender)." },
  "353044": { k: ["self-report"], n: "Demographic survey item (race and ethnicity, select all)." },
  "353046": { k: ["self-report"], n: "Demographic survey item (first language)." },
  "353047": { k: ["self-report"], n: "Self-rating of science achievement." },
  "22229": { k: ["recall", "observe-report"], lp: ["LP-F-C3"], n: "Kinds of impact on people seen in the PBS video (every option is keyed correct); impacts, not a causal claim of ours.", x: "Multi-select with every option correct: the key cannot separate answers except by how many were ticked." },
  "22230": { k: ["self-report"], lp: ["LP-F-C3"], n: "The student's or family's own experience of flooding (lived-experience elicitation, socioscientific framing)." },
  "22231": { k: ["observe-report", "interpret-display"], c: [["ST-F-001", "p", "circling the newly flooded land on a satellite photo locates the low land beside the river, without saying why"]], lp: ["LP-F-C2"] },
  "22232": { k: ["explain-cause"], c: [["ST-F-001", "d", "the TE exemplar expects lower-elevation areas near the river"]], m: [["MC-F-rain-only-in-river", "l", "a student may say only land the rain fell on, or only the river channel, floods"]], lp: ["LP-F-C2", "LP-F-C4"], x: "First elicitation of the topography claim, before any model use (the TE says incomplete answers are expected)." },
  "22233": { k: ["predict", "explain-cause"], c: [["ST-F-001", "d", "the TE exemplar: low areas near the river are where flood water flows again"]], m: [["MC-F-100yr-schedule", "p", "a 'no, it already happened' answer is the schedule idea"], ["MC-R-event-due", "p", "same: a flood just happened so another is not due"]], lp: ["LP-F-C2", "LP-F-C5"] },
  "22236": { k: ["recall"], e: [["EXP-F-met-flood-diamond", "part-of", "meets the diamond as vocabulary only; no question asks how the factors connect (the TE leaves that to a class discussion)"]], lp: ["LP-F-C4", "LP-F-R5"], n: "Vocabulary: which Flood Diamond factor is about slope (topography)." },
  "22237": { k: ["predict", "recall"], c: [["ST-F-001", "l", "only the 'flows down into the river' option touches where water goes"]], lp: ["LP-F-C4"], n: "", x: "All four options are keyed correct (snow, runoff, soaking in, evaporation); the TE says the point is that water flows downhill. A claim 'water runs downhill to the river and the low ground' is not in our store (see proposals)." },
  "22239": { k: ["predict"], lp: ["LP-F-C4"], n: "Where water flows fastest on a stream-profile diagram (steep zone 1): flow speed against slope, which the Flood Explorer does not show.", x: "Option 4 ('the same speed in all three zones') implies a rival idea the store lacks." },
  "22240": { k: ["explain-cause"], lp: ["LP-F-C4"], n: "Why water moves fastest on the steep slope (gravity, slope); flow speed is not in our store or the model." },
  "22241": { k: ["predict"], c: [["ST-F-001", "p", "the low, flat zone 3 of a diagram, not a place on the model's map"]], lp: ["LP-F-C2"] },
  "22242": { k: ["explain-cause"], c: [["ST-F-001", "p", "the TE exemplar adds how far water spreads on flat low land, which ST-F-001 does not say"]], lp: ["LP-F-C2"], x: "Asks about extent (water spreads far on flat land), a second topography idea besides 'low land floods'." },
  "22244": { k: ["interpret-display"], lp: ["LP-F-P1"], n: "Map reading: which lettered area on the shaded-relief map of Silverton is steepest." },
  "22245": { k: ["interpret-display"], lp: ["LP-F-P1"], n: "Map reading: which lettered area is flat (prerequisite for ST-F-001)." },
  "22246": { k: ["predict"], c: [["ST-F-001", "d", "the prediction the Flood Explorer page then tests; key C, the flat low area"]], e: [["EXP-F-predicted-then-ran", "part-of", "this is the prediction half of the experience"]], lp: ["LP-F-C2"], x: "No prediction-specific feedback; A, B, D picks show reasoning not based on low ground, for which no misconception of ours exists." },
  "22247": { k: ["explain-cause"], c: [["ST-F-001", "d", "explains the prediction by topography; TE exemplar names the flat area level with the river"]], e: [["EXP-F-predicted-then-ran", "part-of", "the explained prediction"]], lp: ["LP-F-C2"] },
  "22249": { k: ["observe-report", "compare-runs"], c: [["ST-F-001", "p", "checking a prediction against the run, yes or no; no claim stated"]], e: [["EXP-F-predicted-then-ran", "presupposes", "compares the a1p6 prediction with the run"], ["EXP-F-ran", "presupposes", "needs a completed run"], ["EXP-F-surprising-outcome", "part-of", "a 'No' reports an outcome the student did not predict"]], lp: ["LP-F-P1"], x: "No key (the TE says there is no correct answer)." },
  "22250": { k: ["explain-cause", "observe-report"], c: [["ST-F-001", "d", "TE exemplar: the other areas were also low-lying flat land next to the river"], ["ST-F-004", "p", "the run's rain plus the land decide where water goes, if the student names both"]], m: [["MC-F-one-place-floods", "p", "the prompt itself states that more than one area flooded, so the idea is pre-empted, but an answer can still treat the extra areas as accidental"]], e: [["EXP-F-ran", "presupposes", "explains what the run showed"]], lp: ["LP-F-C2", "LP-F-C4"] },
  "22251": { k: ["interpret-display"], c: [["ST-F-003", "d", "the maximum of the Total Flood Area line is the most acres flooded"]], m: [["MC-F-graph-map-reading", "p", "wrong options are axis-reading errors (the feedback says check the vertical axis)"]], e: [["EXP-F-ran", "presupposes", "a run with heavy rain and a long storm"], ["EXP-F-opened-graph", "presupposes", "reads the graph; the placement opens on the graph tab (activeTab=graph)"]], lp: ["LP-F-P3"], x: "Key is 1400 acres but the keyed option's feedback says 'around 2000 acres': the feedback contradicts the key. Our measured a1p7 run peaked at 1,361 acres (docs/completion/011-F6.md, orchestrator's check)." },
  "22252": { k: ["interpret-display"], c: [["ST-F-003", "p", "reads the flood line along the time axis (duration), not its peak"], ["ST-F-032", "l", "the flood lasts longer than the storm, but the question does not ask about the rain's end"]], m: [["MC-F-floods-stop-with-rain", "l", "a student who counts only the rain days (3) would pick a shorter duration; not an option the key separates"], ["MC-F-graph-map-reading", "p", "wrong options are horizontal-axis reading errors"]], e: [["EXP-F-ran", "presupposes", "a completed run"], ["EXP-F-opened-graph", "presupposes", "reads the graph"], ["EXP-F-saw-flood-after-rain", "part-of", "the 4-day answer includes flooding after the 3-day storm, read off the graph"]], lp: ["LP-F-P3"] },
  "22255": { k: ["explain-cause"], c: [["ST-F-001", "d", "transfer to the Omaha photo; TE exemplar: low-lying flat areas near the river flooded"]], e: [["EXP-F-ran", "presupposes", "the TE exemplar refers back to the Silverton run"]], lp: ["LP-F-C2"] },
  "22256": { k: ["observe-report", "interpret-display"], c: [["ST-F-001", "p", "marks evidence on the photo for the topography explanation"]], lp: ["LP-F-P2"] },
  "22257": { k: ["predict"], c: [["ST-F-001", "p", "yes/no claim that the same low areas flood again"]], m: [["MC-F-100yr-schedule", "p", "a 'No' can come from thinking a big flood will not recur soon"], ["MC-R-event-due", "p", "as above"]], lp: ["LP-F-C2", "LP-F-C5"] },
  "22258": { k: ["explain-cause"], c: [["ST-F-001", "d", "TE exemplar: close to the river and low, so water from higher ground flows there"]], m: [["MC-R-event-due", "p", "a reason of the form 'floods are rare/random' shows it"]], lp: ["LP-F-C2", "LP-F-C5"] },
  "22259": { k: ["rate-certainty"], c: [["ST-F-018", "p", "the rating half of 'say how sure I am and explain'"]], lp: ["LP-F-R2", "LP-F-C5"], x: "No key (TE: no correct answer)." },
  "22260": { k: ["rate-certainty", "explain-cause"], c: [["ST-F-018", "p", "explains certainty, but with evidence from photos, not from the model as ST-F-018 says"], ["ST-F-025", "l", "an answer may say the photos or data are limited"]], lp: ["LP-F-R2", "LP-F-C5"] },
  "22262": { k: ["interpret-display"], lp: ["LP-F-C8"], n: "Reading a real-data map of flood-magnitude trends (which regions show increases)." },
  "22263": { k: ["explain-cause"], c: [["ST-F-026", "p", "TE: answers should discuss changes in precipitation (bigger storms, bigger floods)"], ["ST-F-014", "l", "a student may name land development; valid but not the exemplar"]], m: [["MC-R-climate-only-warming-or-weird", "l", "possible in a free answer about why floods changed"]], lp: ["LP-F-C4", "LP-F-C8"] },
  "22264": { k: ["pose-question"], n: "The student's own questions about floods (a wonder prompt, read by the teacher on the dashboard)." },
  // ---- A2 Here Comes the Flood --------------------------------------------------------------------------------
  "22266": { k: ["interpret-display"], c: [["ST-F-003", "d", "the peak of the flood line is the maximum acres"]], m: [["MC-F-graph-map-reading", "p", "wrong options are reading errors"]], e: [["EXP-F-ran", "presupposes", "heavy rain, long storm"], ["EXP-F-opened-graph", "presupposes", "reads the graph (opens on the graph tab)"]], lp: ["LP-F-P3"], x: "Same set-up and same key (1400) as a1p7's 22251, on a map with different permeabilityValues ([0.001,...] against a1p7's [0.002,...])." },
  "22269": { k: ["compare-runs", "observe-report"], c: [["ST-F-008", "d", "heavy rain does not flood when the storm is short: amount and length act together"], ["ST-F-007", "p", "the prompt holds rain and water level fixed and varies duration (control of variables done for the student)"]], m: [["MC-F-heavy-rain-always-floods", "d", "an answer that heavy rain floods at every duration is this idea"]], e: [["EXP-F-changed-one-setting", "presupposes", "runs differing only in storm length"]], lp: ["LP-F-C4", "LP-F-R3", "LP-F-P4"] },
  "22267": { k: ["compare-runs"], c: [["ST-F-008", "d", "only medium rain with a long storm floods among the three"]], m: [["MC-F-heavy-rain-always-floods", "d", "choosing 'heavy rain with a short duration'"], ["MC-F-long-storm-always-floods", "d", "choosing 'light rain with a very long duration'"]], e: [["EXP-F-ran", "presupposes", "three runs"]], lp: ["LP-F-C4", "LP-F-P4"], x: "The option and the hint ask for a 'very long' storm with light rain, but this placement's URL sets veryLongStorm=false (clean key): Very Long is not offered on a2p1 (measured on our page for a1p7/a2p6 with the same parameter, docs/completion/011-F6.md 6(a)). The student cannot run that option. Also: the hinted three runs each change both settings at once." },
  "22268": { k: ["explain-cause", "compare-runs"], c: [["ST-F-008", "d", "TE exemplar: it takes a combination of amount and duration"], ["ST-F-007", "l", "an answer may describe how the runs were controlled"]], m: [["MC-F-heavy-rain-always-floods", "p", "a one-factor answer about heavy rain"], ["MC-F-long-storm-always-floods", "p", "a one-factor answer about long storms"]], e: [["EXP-F-changed-one-setting", "presupposes", "generalises from runs that differ in one setting"]], lp: ["LP-F-C4", "LP-F-R3"] },
  "22272": { k: ["interpret-display"], lp: ["LP-F-C5"], n: "Comparing two simulated flood-extent images (10-year against 500-year): the larger flood is the rarer one." },
  "22273": { k: ["recall", "interpret-display"], m: [["MC-F-100yr-schedule", "p", "the wrong option's feedback addresses recurrence as frequency"], ["MC-R-format-longer-likelier", "l", "the '500-year' wording may read as more likely"]], lp: ["LP-F-C5"], n: "Recurrence interval: which flood is more likely (10-year)." },
  "22276": { k: ["explain-cause"], c: [["ST-F-026", "p", "TE exemplar names increasing precipitation"], ["ST-F-014", "p", "TE exemplar names land use and impervious surfaces"]], m: [["MC-F-100yr-schedule", "p", "an answer that it was bad luck because floods come on a schedule"], ["MC-R-event-due", "l", "as above"]], lp: ["LP-F-C4", "LP-F-C7", "LP-F-C8"], x: "Elicits permeability (ST-F-014) one activity before the module teaches it." },
  "22278": { k: ["interpret-display"], lp: ["LP-F-C8"], n: "Reading a precipitation-change map (Midwest increased)." },
  "22282": { k: ["interpret-display"], lp: ["LP-F-C8"], n: "Reading a flood-trend map (Southwest decreased)." },
  "22279": { k: ["interpret-display", "explain-cause"], c: [["ST-F-026", "p", "more precipitation, larger floods, from real data, not from model runs"]], lp: ["LP-F-C4", "LP-F-C8", "LP-F-P3"] },
  "22280": { k: ["interpret-display"], c: [["ST-F-026", "p", "cites the two maps as evidence for the precipitation-flood relation"]], m: [["MC-R-single-event-evidence", "l", "could appear as citing one storm"]], lp: ["LP-F-P2", "LP-F-P3"] },
  "22285": { k: ["recall"], lp: ["LP-F-C7"], n: "Uses of stream-gauge data named in the video (every option keyed correct)." },
  "22287": { k: ["recall", "interpret-display"], lp: ["LP-F-C4"], n: "Discharge above normal signals flooding. A gauge-reading claim (stage or discharge above normal means flood) is not in our store.", x: "TE correctExplanation for the earlier gauge item (22285) says gauges measure rainfall and discharge; not curriculum-consistent with this page's text (gauges measure water level and flow)." },
  "22286": { k: ["explain-consequence"], lp: ["LP-F-C7"], n: "How high gauge readings help a community (warning, evacuation): flood warning as a human action that lowers impact." },
  "22290": { k: ["observe-report"], m: [["MC-F-rain-only-in-river", "p", "choosing 'the water table in the river increases' only (not near it)"], ["MC-F-groundwater-lake", "l", "the idea of where underground water sits shapes the choice"]], lp: ["LP-F-C4"], n: "", x: "Lab water model, not the Flood Explorer. 'Rain raises the water table both in and beside the river' is not a claim in our store." },
  "22291": { k: ["observe-report", "interpret-display"], m: [["MC-F-groundwater-lake", "p", "what the student circles as the water table shows where they think underground water is"]], lp: ["LP-F-C4"], n: "" },
  "22292": { k: ["explain-cause"], c: [["ST-F-011", "p", "saturation is the mechanism behind 'a high water table lets a smaller storm flood'"]], m: [["MC-F-start-water-irrelevant", "l", "an answer that ignores the ground already holding water"]], lp: ["LP-F-C4"], x: "Asks for the saturation mechanism (saturated ground cannot absorb more rain). Our store has the condition claim ST-F-011 but no mechanism claim for it." },
  "22293": { k: ["explain-cause"], c: [["ST-F-011", "d", "TE exemplar: a high water table means less absorption before saturation, so flooding is more likely"]], m: [["MC-F-start-water-irrelevant", "d", "the rival idea that how wet the ground already is does not matter"]], lp: ["LP-F-C4"], x: "Elicits ST-F-011 one page before the Flood Explorer page (a2p6) where our store places it, from the Lab water model." },
  "22298": { k: ["compare-runs", "interpret-display"], c: [["ST-F-011", "d", "with a low starting level the same storm floods nowhere"]], m: [["MC-F-start-water-irrelevant", "p", "expecting the same flooding at every starting level"]], e: [["EXP-F-changed-one-setting", "presupposes", "runs differing only in starting water level"], ["EXP-F-opened-gauge", "presupposes", "read at the three gauges"]], lp: ["LP-F-C4", "LP-F-R3"], x: "Keyed answer 'No flooding occurs anywhere' sits in a select-all list with the three places; the key depends on heavy rain and a medium storm (the hint)." },
  "22299": { k: ["compare-runs", "interpret-display"], c: [["ST-F-011", "d", "with a high starting level all three gauge areas flood"]], m: [["MC-F-start-water-irrelevant", "d", "with 22298, a student who reports the same areas at low and high shows it"]], e: [["EXP-F-changed-one-setting", "presupposes", "low against high"], ["EXP-F-opened-gauge", "presupposes", "the three gauges"]], lp: ["LP-F-C4", "LP-F-R3"] },
  "22300": { k: ["judge-risk"], c: [["ST-F-013", "d", "the prompt asks for likelihood and damage together; key is the town (gauge 3)"], ["ST-F-022", "p", "a flood where people live hurts more than one on empty land"]], m: [["MC-R-risk-is-flood-size-only", "d", "choosing gauge 1 (undeveloped, where the TE says flooding is as dramatic) is this idea"]], e: [["EXP-F-opened-gauge", "presupposes", "'check the water level at all three gauges'"], ["EXP-F-ran", "presupposes", "medium starting level run"]], lp: ["LP-F-R1", "LP-F-C6"] },
  "22301": { k: ["observe-report"], c: [["ST-F-013", "p", "a snapshot as evidence for the risk choice"]], e: [["EXP-F-opened-gauge", "presupposes", "snapshot of a gauge or map"]], lp: ["LP-F-P2"], x: "Prompt says 'Question 21': in the activity's question order 22300 is question 21, so the reference holds here." },
  "22295": { k: ["judge-risk", "explain-cause"], c: [["ST-F-013", "d", "TE exemplar: gauge 3 is where people live, so the most to lose"], ["ST-F-022", "p", "homes, roads, the store"], ["ST-F-011", "l", "TE exemplar adds a lower water table would spare the store"]], m: [["MC-R-risk-is-flood-size-only", "p", "a reason given only as 'it floods the most'"], ["MC-R-risk-is-people-only", "p", "a reason given only as 'people live there' without the flooding"]], e: [["EXP-F-opened-gauge", "presupposes", "uses the gauge snapshot"]], lp: ["LP-F-R1", "LP-F-P2"] },
  "22303": { k: ["explain-cause"], c: [["ST-F-011", "p", "'the water table was higher than normal' is keyed"], ["ST-F-026", "p", "'higher than normal amounts of rain' is keyed"]], lp: ["LP-F-C4"], n: "", x: "Distractors ('topography changed', 'much colder weather') imply rival ideas the store lacks; minor." },
  "22304": { k: ["predict"], m: [["MC-F-100yr-schedule", "d", "'No' (a 500-year flood cannot come again soon) is the schedule idea"], ["MC-R-event-due", "d", "same"]], lp: ["LP-F-C5"] },
  "22305": { k: ["predict", "explain-cause"], c: [["ST-F-026", "l", "a reason may name heavier rain"], ["ST-F-011", "l", "or a high water table"]], m: [["MC-F-100yr-schedule", "d", "the reason for a 'No'"], ["MC-R-event-due", "d", "same"]], lp: ["LP-F-C5", "LP-F-C4"] },
  // ---- A3 Permeability Problems -------------------------------------------------------------------------------
  "22308": { k: ["observe-report"], lp: ["LP-F-C7"], n: "Differences between two pictures of Kansas City (every option keyed correct): development and population." },
  "22309": { k: ["predict", "explain-cause"], c: [["ST-F-014", "p", "before the model: buildings and roads change flooding"], ["ST-F-013", "p", "the prompt asks for likelihood and damage together"]], m: [["MC-R-risk-is-people-only", "p", "the TE stresses population; an answer naming only people shows the rival idea"]], lp: ["LP-F-C7", "LP-F-R1"] },
  "22313": { k: ["observe-report"], c: [["ST-F-014", "l", "drawn drop paths on pavement and farmland are the mechanism under ST-F-014"]], lp: ["LP-F-C4"], x: "Lab water model (permeability), not the Flood Explorer." },
  "22314": { k: ["observe-report", "recall"], lp: ["LP-F-C4"], n: "Which surface is less permeable (paved), from the Lab model run." },
  "22312": { k: ["explain-cause"], c: [["ST-F-014", "p", "the runoff mechanism (rain soaks into farmland, runs off pavement) behind 'paving makes floods bigger'"]], m: [["MC-F-sand-more-pore-space", "l", "ideas about how much water a surface lets through"]], lp: ["LP-F-C4", "LP-F-C7"], x: "Prompt refers to 'Question 5' for the snapshot; in the activity's question order the snapshot (22313) is question 3. The authored numbering reference is off (image interactives or an older layout may have been counted)." },
  "22318": { k: ["interpret-display", "observe-report"], lp: ["LP-F-C7"], n: "Circle the areas of the Silver City map that changed most from Silverton (land-use change)." },
  "22319": { k: ["observe-report"], lp: ["LP-F-C7"], n: "Describe the circled changes (roads, city blocks, suburbs replacing farmland)." },
  "22317": { k: ["interpret-display"], lp: ["LP-F-C7"], n: "Which map has more impermeable surface (present): a prerequisite reading for ST-F-014." },
  "22320": { k: ["predict", "explain-cause"], c: [["ST-F-014", "d", "TE exemplar: development adds impermeable surface next to the river, so more flooding"]], m: [["MC-F-flood-size-fixed-by-storm", "p", "a 'No' (the map does not change the flood) shows it"]], lp: ["LP-F-C7"], x: "A prediction of ST-F-014 before the a3p4 run; the page has no simulation." },
  "22323": { k: ["compare-runs", "interpret-display"], c: [["ST-F-014", "p", "the present map floods longer (ST-F-014 says bigger, not longer)"]], m: [["MC-F-flood-size-fixed-by-storm", "d", "'same duration now and in the past'"], ["MC-F-graph-map-reading", "l", "reading duration off two graphs"]], e: [["EXP-F-compared-given-picture", "presupposes", "compares the run with the given Silverton snapshot"], ["EXP-F-ran", "presupposes", "heavy, long, high on Silver City"], ["EXP-F-opened-graph", "presupposes", "'Compare the Acres Flooded vs. Time graphs'"]], lp: ["LP-F-R4", "LP-F-P3"] },
  "22324": { k: ["compare-runs", "interpret-display"], c: [["ST-F-014", "d", "more acres flood on the developed map in the same storm"]], m: [["MC-F-flood-size-fixed-by-storm", "d", "'flooded areas remain the same'"]], e: [["EXP-F-compared-given-picture", "presupposes", "the Silverton snapshot"], ["EXP-F-opened-graph", "presupposes", "the graphs"]], lp: ["LP-F-R4", "LP-F-C7"] },
  "22325": { k: ["judge-risk"], c: [["ST-F-013", "p", "risk is likelihood and what there is to lose"], ["ST-F-014", "p", "the present map floods more"]], m: [["MC-R-risk-is-people-only", "p", "the keyed answer's TE explanation gives only the people reason ('more people are now at risk')"]], lp: ["LP-F-R1", "LP-F-C6"], x: "The TE correctExplanation justifies the key by population alone, which is the reasoning our store frames as the rival idea ST-F-016 / MC-R-risk-is-people-only on this very page." },
  "22327": { k: ["judge-risk", "explain-cause"], c: [["ST-F-013", "d", "the prompt asks for likelihood and people/property together"], ["ST-F-014", "d", "likelihood rises with urbanisation"]], m: [["MC-R-risk-is-people-only", "d", "ST-F-016's page; an answer naming only people (the TE exemplar itself names a hospital, an airport and impervious surfaces)"], ["MC-F-flood-size-fixed-by-storm", "p", "an answer that the flood is the same and only the people differ"]], e: [["EXP-F-compared-given-picture", "presupposes", "uses the comparison"]], lp: ["LP-F-R1", "LP-F-C7"] },
  "22328": { k: ["rate-certainty"], c: [["ST-F-018", "p", "the rating half"]], lp: ["LP-F-R2"], x: "Prompt refers to 'Question 14' for the chosen time period; in the activity's question order 22325 is question 12 (the reference is off by two)." },
  "22329": { k: ["rate-certainty", "explain-cause"], c: [["ST-F-018", "d", "explain certainty with evidence from the model"], ["ST-F-025", "p", "the TE exemplar: students may wonder whether parks or green space change it (what the model does and does not settle)"]], m: [["MC-R-wait-for-certainty", "l", "listed for a3p4 in our store; this prompt does not ask about acting"]], e: [["EXP-F-ran", "presupposes", "evidence from the model"]], lp: ["LP-F-R2", "LP-F-P2"] },
  "22326": { k: ["observe-report", "explain-consequence"], c: [["ST-F-022", "p", "who is hurt by a road being cut"]], m: [["MC-F-only-flooded-places-affected", "d", "ST-F-017's rival idea: the TE exemplar says people across the region are cut off from the airport and hospital"]], e: [["EXP-F-ran", "presupposes", "watching Route 8 during the flood"]], lp: ["LP-F-C3"], x: "The only question on a Flood Explorer page that elicits the true side of MC-F-only-flooded-places-affected; our store has no true claim for it (see proposals)." },
  "22331": { k: ["explain-cause"], c: [["ST-F-014", "p", "fewer permeable surfaces, applied to flash floods"]], lp: ["LP-F-C4", "LP-F-C7"], x: "Distractors (flatter topography, more rainfall, lower water tables in developed areas) imply rival ideas the store lacks; minor." },
  "22332": { k: ["explain-cause"], c: [["ST-F-014", "p", "low permeability makes water build up quickly; the page names a second way floods happen (water staying on the surface), which no claim of ours names"]], lp: ["LP-F-C4"] },
  "22334": { k: ["observe-report"], lp: ["LP-F-C7"], n: "Noticing the grassy park between the river and downtown St. Louis." },
  "22335": { k: ["explain-cause", "design-decide"], c: [["ST-F-014", "p", "the converse: permeable green space absorbs flood water"], ["ST-F-019", "l", "keeping water away from what is protected, by a buffer rather than a levee"]], lp: ["LP-F-C7"], x: "A mitigation claim (a permeable buffer between river and city lowers damage) that our store lacks." },
  "22336": { k: ["recall"], c: [["ST-F-028", "d", "all four factors at their extremes together give the worst flood"]], lp: ["LP-F-R5", "LP-F-C4"], x: "Fill-in key: high, low, low, high. Asks for the combination as recall at the end of Activity 3; our store places ST-F-028 at a5p4/a5p5 with prerequisites on a5p4 (see edges)." },
  // ---- A4 Flood Hazards ----------------------------------------------------------------------------------------
  "22339": { k: ["explain-consequence"], c: [["ST-F-022", "l", "harm depends on who and what is there"]], m: [["MC-F-only-flooded-places-affected", "p", "the TE exemplar lists effects beyond the flooded buildings (blocked roads, pollution)"]], lp: ["LP-F-C3"] },
  "22340": { k: ["opinion-values"], lp: ["LP-F-C3"], n: "Why people stay in flood-prone places (jobs, family, recreation, education; every option keyed correct)." },
  "22341": { k: ["recall", "explain-consequence"], lp: ["LP-F-C3"], n: "Kinds of harm from inundation (every option keyed correct; each option's feedback says there are more)." },
  "22344": { k: ["explain-consequence"], lp: ["LP-F-C3"], n: "Harmful impacts of inundation on a farm; the two unkeyed options are mock benefits ('crops watered', 'tractors washed clean')." },
  "22343": { k: ["design-decide"], c: [["ST-F-019", "l", "keeping water away from property (a levee is one of many answers)"]], lp: ["LP-F-C7"], n: "", x: "Personal protective action; the TE notes equity (who can afford to prepare)." },
  "22342": { k: ["recall"], lp: ["LP-F-C1"], n: "Benefits of floods (soil moisture, nutrients, replenished water): the flood as a natural phenomenon, not only a hazard. Our store has no claim for it (GAP-F-04 covers LP-F-C1, recommended 'leave out')." },
  "22346": { k: ["recall", "explain-consequence"], lp: ["LP-F-C1", "LP-F-C3"], n: "Harms of strong currents seen in the video (erosion, houses, chemicals, cars); unkeyed option 'cleaning the roads'." },
  "22348": { k: ["explain-cause"], c: [["ST-F-032", "d", "TE exemplar: water from upstream keeps flooding after the rain stops"]], m: [["MC-F-floods-stop-with-rain", "d", "the rival idea the prompt confronts"]], lp: ["LP-F-C1", "LP-F-C4"], x: "The module's only explicit elicitation of ST-F-032, on a page with no simulation; the TE tip here says the Flood Explorer does not address what happens up river." },
  "22350": { k: ["recall", "observe-report"], lp: ["LP-F-C3"], n: "Impacts of strong currents shown in the 'Turn Around, Don't Drown' video." },
  "22347": { k: ["opinion-values"], lp: ["LP-F-C3"], n: "Why leaders used a catchy song rather than a newspaper story (risk communication)." },
  "22354": { k: ["recall", "explain-cause"], c: [["ST-F-019", "p", "how a levee works, via the Flood Diamond"]], lp: ["LP-F-C7", "LP-F-R5"], n: "", x: "Keyed 'topography' (a levee raises the bank), but the TE accepts topography, permeability or water table; a key that the TE itself loosens. 'A levee changes the topography of the bank' is not a claim in our store." },
  "22355": { k: ["explain-cause"], c: [["ST-F-019", "d", "how a levee reduces damage: TE exemplar, it raises the banks"]], lp: ["LP-F-C7"] },
  "22359": { k: ["observe-report", "interpret-display"], c: [["ST-F-001", "p", "which places flood is read off the run on the present map"], ["ST-F-022", "l", "the places listed are named for who uses them"]], e: [["EXP-F-ran", "presupposes", "the page says investigate before placing levees (heavy, long, high)"]], lp: ["LP-F-C2", "LP-F-C3"], x: "The question names 'a long storm with heavy rain' but not the starting water level the page prescribes (high); the key (Bend Elementary, Retirement Village) depends on it. It also comes first on the page, above the set-up text." },
  "22360": { k: ["observe-report", "design-decide"], c: [["ST-F-019", "d", "the snapshot shows whether the levees kept water from the hospital"], ["ST-F-021", "p", "where the levees were placed"]], e: [["EXP-F-placed-levee", "presupposes", "levees placed to protect the hospital"], ["EXP-F-ran-with-levee", "presupposes", "run with levees, snapshot at peak"]], lp: ["LP-F-P5"] },
  "22358": { k: ["explain-cause", "compare-runs"], c: [["ST-F-019", "d", "levees blocked water from the hospital"], ["ST-F-021", "d", "TE exemplar: levees must extend far enough up and down stream or water goes around"], ["ST-F-023", "d", "the prompt asks about the area across the river"]], m: [["MC-F-levee-no-side-effect", "d", "an answer that the levee only helped"]], e: [["EXP-F-ran-with-levee", "presupposes", "uses the snapshot"], ["EXP-F-saw-other-bank-worse", "presupposes", "the across-river effect must have been seen to be reported"]], lp: ["LP-F-C7", "LP-F-R6"] },
  "22356": { k: ["design-decide", "opinion-values"], c: [["ST-F-022", "l", "the choice may rest on who is there"]], lp: ["LP-F-R1", "LP-F-C3"], x: "No key (TE: a thought exercise)." },
  "22357": { k: ["judge-risk", "opinion-values"], c: [["ST-F-013", "p", "a justified choice may combine likelihood and what is at stake"], ["ST-F-022", "p", "more people hurt at some places"]], m: [["MC-R-risk-is-people-only", "p", "a reason by importance alone, ignoring whether the place floods"], ["MC-R-risk-is-flood-size-only", "p", "a reason by flooding alone"]], lp: ["LP-F-R1"] },
  "22363": { k: ["interpret-display"], lp: ["LP-F-C7"], n: "Reading a map: which town the Valley Park levee protects." },
  "22361": { k: ["explain-cause"], c: [["ST-F-030", "d", "TE exemplar: the levee blocked water, which flowed on to Fenton downstream"]], m: [["MC-F-levee-no-side-effect", "d", "the rival idea the case confronts"]], lp: ["LP-F-R6", "LP-F-C7"], x: "Elicits ST-F-030 (downstream) on a non-simulation page before a4p7, where our store's order puts ST-F-023 first." },
  "22362": { k: ["design-decide"], c: [["ST-F-021", "p", "placement drawn on the Fenton map"], ["ST-F-030", "l", "protecting the downstream town"]], lp: ["LP-F-P5"] },
  "22366": { k: ["judge-risk", "design-decide"], c: [["ST-F-022", "d", "TE: the retirement village is vulnerable, the park uninhabited"], ["ST-F-013", "p", "risk weighs who is there"]], m: [["MC-R-risk-is-flood-size-only", "l", "choosing by which bank floods more"]], lp: ["LP-F-R1", "LP-F-P5"], x: "Asked before the student runs the model on this page." },
  "22368": { k: ["observe-report", "interpret-display"], c: [["ST-F-023", "p", "the gauge 1 cross-section at peak shows water on both banks"]], e: [["EXP-F-placed-levee", "presupposes", "levees at the chosen place"], ["EXP-F-ran-with-levee", "presupposes", "run and snapshot at peak"], ["EXP-F-opened-gauge", "presupposes", "snapshot of gauge 1"]], lp: ["LP-F-P5"] },
  "22367": { k: ["explain-cause", "judge-risk"], c: [["ST-F-023", "d", "TE exemplar: water fills the other side"], ["ST-F-013", "p", "risk on both sides"]], m: [["MC-F-levee-no-side-effect", "d", "the rival idea"]], e: [["EXP-F-saw-other-bank-worse", "presupposes", "the effect on the far bank"], ["EXP-F-ran-with-levee", "presupposes", "runs with levees"]], lp: ["LP-F-R6", "LP-F-C7"] },
  "22369": { k: ["rate-certainty"], c: [["ST-F-018", "p", "the rating half"]], lp: ["LP-F-R2"] },
  "22370": { k: ["rate-certainty", "explain-cause"], c: [["ST-F-018", "d", "explain certainty with evidence from the model"], ["ST-F-025", "d", "TE exemplar: some students doubt the model's accuracy for levees"]], m: [["MC-R-wait-for-certainty", "p", "listed for a4p7; an answer that one cannot act without certainty"], ["MC-F-levee-no-side-effect", "l", "certainty resting on 'levees only help'"]], e: [["EXP-F-ran-with-levee", "presupposes", "evidence from the model"]], lp: ["LP-F-R2", "LP-F-C5"] },
  // ---- A5 Future Floods ----------------------------------------------------------------------------------------
  "22371": { k: ["interpret-display"], lp: ["LP-F-C8"], n: "Reading a temperature-anomaly graph (recent years warmer)." },
  "22372": { k: ["explain-cause"], c: [["ST-F-026", "p", "a warmer climate, more water vapour, heavier rain (the climate half of ST-F-026)"]], m: [["MC-R-carbon-water-vapour", "p", "the idea that water vapour does not matter"], ["MC-R-ozone-hole-warming", "l", "possible in a free answer"], ["MC-R-climate-only-warming-or-weird", "l", "as above"]], lp: ["LP-F-C8"] },
  "22377": { k: ["interpret-display", "compare-runs"], c: [["ST-F-026", "d", "extreme, very long rain floods more acres"], ["ST-F-003", "p", "reads the maximum of each run's flood line"]], m: [["MC-F-graph-map-reading", "l", "reading the peaks"]], e: [["EXP-F-ran", "presupposes", "two runs"], ["EXP-F-opened-graph", "presupposes", "reads acres"]], lp: ["LP-F-P3", "LP-F-C8"], x: "Fill-in key appears swapped: [blank-1] (heavy and long) matches '3250' and [blank-2] (extreme and very long) matches '1800', while the TE exemplar gives 1800 then 3250. The two runs change rain amount and storm length together." },
  "22378": { k: ["interpret-display", "compare-runs"], c: [["ST-F-026", "d", "bigger and longer: 4 days against more than 11"], ["ST-F-032", "p", "the extreme flood lasts far beyond a 4-day storm"]], m: [["MC-F-floods-stop-with-rain", "p", "a student expecting the flood to end with the rain would pick the shortest pair"]], e: [["EXP-F-ran", "presupposes", "both runs"], ["EXP-F-opened-graph", "presupposes", "days off the time axis"], ["EXP-F-saw-flood-after-rain", "presupposes", "more than 11 days of flooding from a 4-day storm"]], lp: ["LP-F-P3", "LP-F-C8"] },
  "22375": { k: ["judge-risk"], c: [["ST-F-022", "d", "TE: Bend Fields is the only unpopulated place"]], m: [["MC-R-risk-is-flood-size-only", "l", "choosing by which places flood"]], lp: ["LP-F-C3", "LP-F-R1"] },
  "22379": { k: ["judge-risk", "explain-consequence"], c: [["ST-F-022", "d", "justifies who is hurt most"]], m: [["MC-F-only-flooded-places-affected", "p", "the TE exemplar counts travellers, staff and families beyond the flooded buildings"]], lp: ["LP-F-C3"] },
  "22376": { k: ["explain-consequence"], c: [["ST-F-022", "p", "harm to people who are not flooded"]], m: [["MC-F-only-flooded-places-affected", "d", "TE: the university is not flooded but cut off by road closures"]], e: [["EXP-F-ran", "presupposes", "the extreme flood on the map"]], lp: ["LP-F-C3"] },
  "22381": { k: ["interpret-display", "observe-report"], c: [["ST-F-027", "l", "the land change behind the future-map claim"]], lp: ["LP-F-C7", "LP-F-C8"], n: "" },
  "22382": { k: ["observe-report"], lp: ["LP-F-C7"], n: "Describe the changes from Silver City to Silver Metropolis (permeability falls with development)." },
  "22388": { k: ["compare-runs", "interpret-display"], c: [["ST-F-027", "d", "the same storm floods more acres on the future map"]], m: [["MC-F-flood-size-fixed-by-storm", "d", "'the same amount of area'"]], e: [["EXP-F-compared-given-picture", "presupposes", "compares with the given Silver City snapshot"], ["EXP-F-ran", "presupposes", "heavy, long, high on the future map"], ["EXP-F-opened-graph", "presupposes", "'examine the graphs'"]], lp: ["LP-F-R4", "LP-F-P3"] },
  "22383": { k: ["compare-runs", "interpret-display"], c: [["ST-F-027", "p", "longer, where ST-F-027 says 'worse'"]], m: [["MC-F-flood-size-fixed-by-storm", "d", "'the same amount of time'"]], e: [["EXP-F-compared-given-picture", "presupposes", "the given snapshot"], ["EXP-F-opened-graph", "presupposes", "days on the graph"]], lp: ["LP-F-R4", "LP-F-P3"] },
  "22385": { k: ["judge-risk"], c: [["ST-F-013", "p", "likelihood and people together"], ["ST-F-027", "p", "the future map floods worse"]], m: [["MC-R-risk-is-people-only", "p", "the TE explanation gives both reasons; a student may give only population"]], lp: ["LP-F-R1", "LP-F-C8"] },
  "22384": { k: ["judge-risk", "explain-cause"], c: [["ST-F-027", "d", "TE exemplar: the same storm floods more on the future map"], ["ST-F-014", "d", "TE exemplar: permeability is the biggest factor"], ["ST-F-013", "p", "the prompt asks for likelihood and people/property"], ["ST-F-028", "p", "the exemplar reads the change against the Flood Diamond (other factors unchanged)"]], m: [["MC-R-risk-is-people-only", "d", "ST-F-016's other page"], ["MC-F-flood-size-fixed-by-storm", "p", "an answer that only the population changed"]], e: [["EXP-F-compared-given-picture", "presupposes", "uses the comparison"]], lp: ["LP-F-R4", "LP-F-R5", "LP-F-C7"] },
  "22394": { k: ["design-decide", "observe-report"], c: [["ST-F-021", "p", "the snapshot records where the 10 levees went"]], e: [["EXP-F-placed-levee", "presupposes", "10 levees"], ["EXP-F-ran-with-levee", "presupposes", "run after placing"]], lp: ["LP-F-P5"] },
  "22390": { k: ["design-decide", "judge-risk", "interpret-display"], c: [["ST-F-031", "p", "TE exemplar: the city floods wherever the levees go, too much water and impermeable ground"], ["ST-F-022", "p", "protecting the most people"]], m: [["MC-F-levees-stop-all", "d", "an answer that the levees kept everyone dry"]], e: [["EXP-F-saw-levees-not-keep-dry", "presupposes", "levees placed in extreme rain and the city still flooded"], ["EXP-F-opened-gauge", "presupposes", "'your examination of all three gauges'"], ["EXP-F-ran-with-levee", "presupposes", "the run"]], lp: ["LP-F-P5", "LP-F-R6", "LP-F-C8"] },
  "22392": { k: ["explain-cause"], c: [["ST-F-030", "d", "TE exemplar: protecting up river puts more water down river"], ["ST-F-023", "p", "the other bank"]], m: [["MC-F-levee-no-side-effect", "d", "'no unintended consequences'"]], e: [["EXP-F-saw-other-bank-worse", "presupposes", "consequences seen elsewhere"], ["EXP-F-ran-with-levee", "presupposes", "the run"]], lp: ["LP-F-R6"] },
  "22393": { k: ["explain-cause"], c: [["ST-F-031", "d", "TE exemplar: extreme precipitation and low permeability together increase risk"], ["ST-F-028", "p", "two of the four factors moving toward extremes"]], m: [["MC-F-levees-stop-all", "p", "an answer that levees solve it"]], lp: ["LP-F-C8", "LP-F-R5"], x: "The placement offers only the future map with extreme rain allowed; the 'together' comparison ST-F-031's reveal needs (present map, heavy rain) is not on this page." },
  "22395": { k: ["predict", "interpret-display"], c: [["ST-F-026", "p", "heavier rain, wider floodplains"]], lp: ["LP-F-C8"], n: "" },
  "22396": { k: ["predict"], c: [["ST-F-026", "p", "TE: more precipitation and more development"], ["ST-F-027", "l", "development part of the TE explanation"]], m: [["MC-F-100yr-schedule", "l", "frequency reasoning"]], lp: ["LP-F-C8"] },
  "22397": { k: ["design-decide", "opinion-values"], c: [["ST-F-019", "l", "levees are one suggestion"], ["ST-F-014", "l", "reduced development in floodplains is another"]], lp: ["LP-F-C7"] },
  "22400": { k: ["interpret-display"], lp: ["LP-F-C8"], n: "Reading the flood-trend map (largest decrease: Southwest)." },
  "22401": { k: ["explain-cause"], c: [["ST-F-028", "p", "uses several Flood Diamond factors"], ["ST-F-026", "p", "less precipitation, smaller floods"], ["ST-F-011", "l", "TE exemplar: a lower water table"]], lp: ["LP-F-R5", "LP-F-C4"], x: "Prompt refers to 'Question 24' for the chosen region; in the activity's question order 22400 is question 21." },
  "22403": { k: ["explain-cause"], c: [["ST-F-026", "d", "TE exemplar: heavier downpours raise flood risk"], ["ST-F-031", "l", "if the answer adds development"], ["ST-F-011", "l", "TE exemplar: the water table never falls"]], m: [["MC-R-climate-only-warming-or-weird", "p", "a free answer about climate"], ["MC-R-hedged-means-doubtful", "l", "as above"], ["MC-R-single-event-evidence", "l", "as above"]], lp: ["LP-F-C8"] },
};

// ---------------------------------------------------------------------------------------------------------------
// Authoring extraction
const strip = (h) =>
  String(h ?? "")
    .replace(/<img[^>]*src="([^"]*)"[^>]*>/gi, " [image $1] ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/﻿/g, "")
    .replace(/\s+/g, " ").trim();

const QTYPE = { "Multiple Choice": "multiple_choice", "Open Response": "open_response", "Image Question": "image_question", "Fill In The Blank": "fill_in" };
const DATA_TYPE = { multiple_choice: "multiple_choice", open_response: "open_response", image_question: "image_question", fill_in: "iframe_interactive" };

function classifyMw(url) {
  if (/flood\.concord\.org/.test(url)) return "flood_explorer";
  if (/lab\.concord\.org/.test(url)) return "lab_water_model";
  if (/pbs\.org/.test(url)) return "video";
  return "other";
}

function parseUrl(url) {
  const raw = String(url);
  const q = raw.slice(raw.indexOf("?") + 1);
  const params = {};
  const oddities = [];
  if (/\n/.test(raw.trim())) oddities.push("the URL contains a line break inside it (between parameters)");
  if (!/index\.html/.test(raw)) oddities.push("no index.html in the path");
  for (const part of q.split("&")) {
    const s = part.trim();
    if (!s) continue;
    const eq = s.indexOf("=");
    const rawKey = eq < 0 ? s : s.slice(0, eq);
    const value = eq < 0 ? "" : s.slice(eq + 1);
    const key = rawKey.replace(/^\?/, "").trim();
    if (rawKey.startsWith("?")) oddities.push(`key written "${rawKey}" (a question mark inside the name)`);
    params[key] = { value, rawKey };
  }
  return { raw, params, oddities };
}

function extract(seq) {
  const questions = [];
  const placements = [];
  const nonQuestions = [];
  const pageText = {};
  let lastFE = null;
  let modulePageIndex = 0;
  seq.activities.forEach((act, ai0) => {
    const aNum = ai0 + 1;
    let qInActivity = 0;
    act.pages.forEach((page) => {
      modulePageIndex += 1;
      const pageId = `a${aNum}p${page.position}`;
      const wraps = {};
      const embeds = [];
      for (const sec of page.sections) for (const e of sec.embeddables) {
        if (e.embeddable_ref_id) {
          const ad = JSON.parse(e.plugin?.author_data || "{}");
          wraps[e.embeddable_ref_id] = ad.questionWrapper || {};
        } else embeds.push({ e, sectionHidden: !!sec.is_hidden });
      }
      pageText[pageId] = embeds.map(({ e }) => {
        if (e.type === "Embeddable::Xhtml") return e.content;
        if (e.type === "ManagedInteractive" && e.authored_state) { const st = JSON.parse(e.authored_state); return [st.prompt, st.answerPrompt, st.hint].filter(Boolean).join(" "); }
        return "";
      }).join(" ");
      // interactives on this page
      const pageInteractives = [];
      for (const { e } of embeds) {
        if (e.type === "MwInteractive") {
          const kind = classifyMw(e.url);
          const id = e.ref_id;
          const it = { ref_id: id, kind, url: e.url, page: pageId };
          pageInteractives.push(it);
          if (kind === "flood_explorer") placements.push({ pageId, ref_id: id, url: parseUrl(e.url), modulePageIndex, activity: aNum, page: page.position, title: page.name });
        } else if (e.type === "ManagedInteractive" && e.library_interactive?.data?.name === "Video Player") {
          pageInteractives.push({ ref_id: e.ref_id, kind: "video", page: pageId });
        }
      }
      const fe = pageInteractives.find((i) => i.kind === "flood_explorer");
      if (fe) lastFE = { pageId, ref_id: fe.ref_id, modulePageIndex };
      let posOnPage = 0;
      for (const { e, sectionHidden } of embeds) {
        if (e.type !== "ManagedInteractive") continue;
        const lib = e.library_interactive?.data?.name;
        const st = e.authored_state ? JSON.parse(e.authored_state) : {};
        const hidden = !!(e.is_hidden || sectionHidden || page.is_hidden);
        if (!QTYPE[lib]) {
          nonQuestions.push({ ref_id: e.ref_id, library: lib, page: pageId, hidden });
          continue;
        }
        posOnPage += 1;
        qInActivity += 1;
        const type = QTYPE[lib];
        const w = wraps[e.ref_id] || null;
        const choices = (st.choices || []).map((c) => ({ id: String(c.id), text: strip(c.content), correct: !!c.correct, feedback: c.choiceFeedback ? strip(c.choiceFeedback) : null }));
        const keyed = choices.filter((c) => c.correct).map((c) => c.id);
        const blanks = (st.blanks || []).map((b) => ({ id: b.id, matchTerm: b.matchTerm }));
        const others = pageInteractives.filter((i) => i.kind !== "flood_explorer").map((i) => ({ ref_id: i.ref_id, kind: i.kind }));
        questions.push({
          answer_question_id: `managed_interactive_${e.ref_id.split("-")[0]}`,
          ref_id: e.ref_id,
          activity: aNum,
          activity_id: act.id,
          activity_name: act.name,
          page: page.position,
          page_id: pageId,
          page_name: page.name,
          position_on_page: posOnPage,
          authored_position: e.position,
          question_number_in_activity: qInActivity,
          type,
          answers_question_type: DATA_TYPE[type],
          hidden,
          prompt: [strip(st.prompt), strip(st.answerPrompt)].filter(Boolean).join(" "),
          hint: st.hint ? strip(st.hint) : null,
          multiple_answers: !!st.multipleAnswers,
          options: type === "multiple_choice" ? choices : null,
          key: type === "multiple_choice" ? (keyed.length ? keyed : null) : type === "fill_in" ? blanks : null,
          all_options_keyed: type === "multiple_choice" && choices.length > 0 && keyed.length === choices.length,
          check_answer_enabled: !!st.enableCheckAnswer,
          choice_feedback: choices.some((c) => c.feedback),
          required: st.required === true,
          linked_interactives: (e.linked_interactives || []).map((l) => l.ref_id),
          teacher_edition: w ? Object.fromEntries(["correctExplanation", "distractorsExplanation", "exemplar", "teacherTip"].filter((k) => w[k] && strip(w[k])).map((k) => [k, strip(w[k])])) : null,
          placement: fe ? { relation: "same-page", page_id: pageId, ref_id: fe.ref_id } : lastFE ? { relation: "follows", page_id: lastFE.pageId, ref_id: lastFE.ref_id, pages_after: modulePageIndex - lastFE.modulePageIndex } : null,
          other_interactives_on_page: others,
        });
      }
    });
  });
  return { questions, placements, nonQuestions, pageText };
}

// ---------------------------------------------------------------------------------------------------------------
// Placement configuration against pages.json and the page table
function comparePlacements(placements, pagesJson, pageTable, pageText) {
  return placements.map((pl) => {
    const ours = pagesJson.find((p) => p.id === pl.pageId);
    const row = pageTable.find((r) => r.id === pl.pageId);
    const diffs = [];
    const a = Object.fromEntries(Object.entries(pl.url.params).map(([k, v]) => [k, v.value.trim()]));
    if (!ours) diffs.push("no pages.json entry");
    else {
      if (`${ours.embedRef}-MwInteractive` !== pl.ref_id) diffs.push(`embedRef ${ours.embedRef} against authoring ${pl.ref_id}`);
      const o = Object.fromEntries(Object.entries(ours.params).map(([k, v]) => [k, String(v).trim()]));
      for (const k of new Set([...Object.keys(a), ...Object.keys(o)])) {
        if (!(k in o)) diffs.push(`authoring has ${k}=${a[k]}; pages.json has no ${k}`);
        else if (!(k in a)) diffs.push(`pages.json has ${k}=${o[k]}; the authoring URL has no ${k}`);
        else if (a[k].replace(/\s+/g, "") !== o[k].replace(/\s+/g, "")) diffs.push(`${k}: authoring ${a[k]} against pages.json ${o[k]}`);
      }
    }
    for (const odd of pl.url.oddities) diffs.push(`authoring URL: ${odd}`);
    const tableDiffs = [];
    const tableNotes = [];
    if (row) {
      const norm = (t) => strip(t).replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, "").toLowerCase();
      const text = norm(pageText[pl.pageId] || "");
      for (const src of row.askSources) if (!text.includes(norm(src.quote))) tableDiffs.push(`askSources quote not found in the current authoring page text: "${src.quote}"`);
      const max = Number(a.maxLevees ?? 0);
      if (row.leveesMax !== max) tableDiffs.push(`leveesMax ${row.leveesMax} against maxLevees=${max}`);
      if (row.leveesAvailable !== max > 0) tableDiffs.push(`leveesAvailable ${row.leveesAvailable} against maxLevees=${max}`);
      const tabs = (a.tabs || "").replace(/[[\]]/g, "").split(",").filter(Boolean);
      if (JSON.stringify([...row.displays]) !== JSON.stringify(tabs)) tableDiffs.push(`displays ${row.displays.join(",")} against tabs=${a.tabs}`);
      const preset = a.preset ?? "(none: the simulation's default)";
      if (JSON.stringify([...row.offered["time-period"]]) !== JSON.stringify([a.preset])) tableDiffs.push(`time-period offered ${row.offered["time-period"].join(",")} against preset=${preset}`);
      const extreme = row.offered["rain-amount"].includes("extreme");
      const er = a.extremeRain;
      const erKeyOk = pl.url.params.extremeRain && !pl.url.params.extremeRain.rawKey.startsWith("?");
      if (er === undefined) tableNotes.push(`extreme rain ${extreme ? "offered" : "not offered"} in the table; the URL sets no extremeRain (the upstream default applies)`);
      else if (erKeyOk && (er === "true") !== extreme) tableDiffs.push(`extreme rain ${extreme} in the table against extremeRain=${er}`);
      const vl = row.offered["storm-length"].includes("very long");
      const vp = pl.url.params.veryLongStorm;
      if (!vp) tableNotes.push(`very long storm ${vl ? "offered" : "not offered"} in the table; the URL sets no veryLongStorm (the upstream default applies)`);
      else if (vp.rawKey.startsWith("?")) tableNotes.push(`very long storm ${vl ? "offered" : "not offered"} in the table; the URL's key is "${vp.rawKey}", so whether Concord's own page applied veryLongStorm=${vp.value.trim()} depends on how the simulation reads a key with a question mark (not verified)`);
      else if ((vp.value.trim() === "true") !== vl) tableDiffs.push(`very long storm ${vl} in the table against veryLongStorm=${vp.value.trim()}`);
      const rs = pl.url.params.rainStrength;
      if (rs && rs.rawKey.startsWith("?")) tableNotes.push(`rainStrength: the URL's key is "${rs.rawKey}"; the table's flags record our page applying ${rs.value.trim()}, which Concord's own page may not have done (not verified)`);
    } else tableDiffs.push("no page-table row");
    return { page_id: pl.pageId, ref_id: pl.ref_id, title: pl.title, url: pl.url.raw, params: Object.fromEntries(Object.entries(pl.url.params).map(([k, v]) => [k, v.value.trim()])), differences_from_pages_json: diffs, differences_from_page_table: tableDiffs, notes_on_page_table: tableNotes };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Store ids
function storeIds() {
  const st = read(`${STORE}/statements-flood.json`).statements;
  const mc = read(`${STORE}/misconceptions-flood.json`).nodes;
  const dep = read(`${STORE}/dependencies-flood.json`);
  const lesson = read(`${STORE}/lesson-flooding-model.json`);
  const claims = read(`${STORE}/claims-flood.json`);
  return {
    statements: new Map(st.map((s) => [s.id, s])),
    misconceptions: new Map(mc.map((m) => [m.id, m])),
    experiences: new Map(dep.experiences.map((x) => [x.id, x])),
    learningPoints: new Map(lesson.learning_points.map((l) => [l.id, l])),
    claimRecords: new Set(claims.claims.map((c) => c.id)),
    aboutRecords: new Set(claims.about.map((c) => c.id)),
  };
}

function build() {
  const seq = read(AUTHORING);
  const { questions, placements, nonQuestions, pageText } = extract(seq);
  const ids = storeIds();
  const pagesJson = read(PAGES_JSON);
  return import(resolve(ROOT, PAGE_TABLE)).then(({ FLOOD_PAGE_TABLE }) => {
    const placementRows = comparePlacements(placements, pagesJson, FLOOD_PAGE_TABLE, pageText);
    const entries = {};
    for (const q of questions) {
      const n = q.ref_id.split("-")[0];
      const m = MAP[n] || {};
      const claims = (m.c || []).map(([id, c, reason]) => ({ id, confidence: CONF[c] ?? c, reason, statement: ids.statements.get(id)?.text ?? null, kind: ids.statements.get(id)?.knowledge ? "knowledge" : ids.statements.get(id)?.misconception ? "misconception-statement" : null, record: ids.claimRecords.has(id) ? "claim" : ids.aboutRecords.has(id) ? "about" : null }));
      const misconceptions = (m.m || []).map(([id, c, reason]) => ({ id, confidence: CONF[c] ?? c, reason }));
      const experiences = (m.e || []).map(([id, relation, reason]) => ({ id, relation, reason, detectable: ids.experiences.get(id)?.detectable ?? null }));
      const mapped = claims.length + misconceptions.length > 0;
      const best = ["direct", "partial", "loose"].find((c) => [...claims, ...misconceptions].some((x) => x.confidence === c)) ?? null;
      entries[q.answer_question_id] = {
        ...q,
        mapping: {
          status: mapped ? "mapped" : "none-of-ours",
          best_confidence: best,
          thinking: m.k || [],
          claims,
          misconceptions,
          experiences,
          learning_points: m.lp || [],
          asks_instead: m.n ? m.n : null,
          authoring_note: m.x || null,
        },
      };
    }
    // framework -> questions
    const byClaim = {};
    for (const [sid] of ids.statements) byClaim[sid] = [];
    const byMc = {};
    for (const [mid] of ids.misconceptions) byMc[mid] = [];
    const byExp = {};
    for (const [eid] of ids.experiences) byExp[eid] = [];
    for (const [qid, q] of Object.entries(entries)) {
      const where = q.placement ? `${q.placement.relation === "same-page" ? "on" : "after"} ${q.placement.page_id}` : "before any placement";
      for (const c of q.mapping.claims) (byClaim[c.id] ||= []).push({ question: qid, page_id: q.page_id, type: q.type, confidence: c.confidence, placement: where });
      for (const c of q.mapping.misconceptions) {
        (byMc[c.id] ||= []).push({ question: qid, page_id: q.page_id, type: q.type, confidence: c.confidence, placement: where });
        // a misconception statement (ST-F-* with a misconception node) is elicited through its node
        for (const [sid, s] of ids.statements) if (s.misconception === c.id) (byClaim[sid] ||= []).push({ question: qid, page_id: q.page_id, type: q.type, confidence: c.confidence, placement: where, via: c.id });
      }
      for (const c of q.mapping.experiences) (byExp[c.id] ||= []).push({ question: qid, page_id: q.page_id, relation: c.relation });
    }
    // older ids: what the authoring alone says (numeric gaps in the 22229..22410 run)
    const allMi = new Set();
    for (const a of seq.activities) for (const p of a.pages) for (const s of p.sections) for (const e of s.embeddables) if (e.type === "ManagedInteractive") allMi.add(Number(e.ref_id.split("-")[0]));
    const gaps = [];
    for (let i = 22229; i <= 22410; i++) if (!allMi.has(i)) gaps.push(i);
    const counts = {
      questions: questions.length,
      by_type: tally(questions.map((q) => q.type)),
      by_activity: tally(questions.map((q) => `${q.activity} ${q.activity_name}`)),
      hidden_questions: questions.filter((q) => q.hidden).length,
      managed_interactives: questions.length + nonQuestions.length,
      non_question_managed_interactives: tally(nonQuestions.map((x) => x.library)),
      hidden_non_questions: nonQuestions.filter((x) => x.hidden).length,
      mapped: Object.values(entries).filter((e) => e.mapping.status === "mapped").length,
      none_of_ours: Object.values(entries).filter((e) => e.mapping.status === "none-of-ours").length,
      by_best_confidence: tally(Object.values(entries).map((e) => e.mapping.best_confidence ?? "none")),
    };
    return {
      _about: "Plan 015 unit A1 (2026-12-05): every question of the flood module's current authoring (sequence 678) with its page, prompt, type, options, key, Teacher Edition wrapper, the Flood Explorer placement it sits with or follows, and our framework's claims (ST-F-*), misconceptions, experiences and learning points it could elicit. Built by tools/flood-data/build-question-map.mjs from the authoring snapshot and the store; the mapping is unit A1's reading (Claude Opus 5.5), NOT reviewed by the owner. No student data.",
      sources: { authoring: AUTHORING, store: STORE, pages_json: PAGES_JSON, page_table: PAGE_TABLE },
      vocabulary: { confidence: Object.values(CONF), thinking: KINDS, experience_relation: EXP_REL },
      counts,
      older_question_ids: {
        known_from_orientation: "ORIENTATION section 7: the answer files hold 153 distinct question_ids, 128 of which match the current authoring; 25 are from earlier versions. Section 7 names managed_interactive_22404 as a fill-in-the-blank (iframe_interactive) item; it is not in the current authoring, so it is one of the 25. Section 8: 23 log interactive_ids are also not in the snapshot.",
        candidate_numeric_gaps: gaps,
        how_to_map: "Mapping the 25 needs the Student Answers report's prompt row (row 2 of flood-2517-completers-student-answers.csv) or the answer records' question_type, which are on the data side; A1 did not open them (no student data in this unit).",
      },
      placements: placementRows,
      questions: entries,
      framework_to_questions: { claims: byClaim, misconceptions: byMc, experiences: byExp },
    };
  });
}

function tally(xs) {
  const t = {};
  for (const x of xs) t[x] = (t[x] || 0) + 1;
  return t;
}

// ---------------------------------------------------------------------------------------------------------------
// Checks
function check(doc, fresh) {
  const ids = storeIds();
  const fails = [];
  const qs = doc.questions || {};
  const expected = Object.keys(fresh.questions);
  if (expected.length !== 128) fails.push(`the authoring has ${expected.length} questions, expected 128`);
  for (const q of expected) if (!qs[q]) fails.push(`no entry for ${q}`);
  for (const q of Object.keys(qs)) if (!fresh.questions[q]) fails.push(`entry ${q} is not a current question`);
  for (const n of Object.keys(MAP)) if (!fresh.questions[`managed_interactive_${n}`]) fails.push(`MAP has ${n}, which is not a current question`);
  for (const [qid, q] of Object.entries(qs)) {
    const m = q.mapping;
    if (!m) { fails.push(`${qid}: no mapping`); continue; }
    if (!m.thinking.length) fails.push(`${qid}: no kind of thinking`);
    for (const k of m.thinking) if (!KINDS.includes(k)) fails.push(`${qid}: unknown thinking kind ${k}`);
    for (const c of m.claims) {
      if (!/^ST-F-\d{3}$/.test(c.id) || !ids.statements.has(c.id)) fails.push(`${qid}: claim ${c.id} not in statements-flood.json`);
      if (!Object.values(CONF).includes(c.confidence)) fails.push(`${qid}: ${c.id} confidence ${c.confidence}`);
      if (!c.reason) fails.push(`${qid}: ${c.id} has no reason`);
    }
    for (const c of m.misconceptions) {
      if (!ids.misconceptions.has(c.id)) fails.push(`${qid}: misconception ${c.id} not in misconceptions-flood.json`);
      if (!Object.values(CONF).includes(c.confidence)) fails.push(`${qid}: ${c.id} confidence ${c.confidence}`);
      if (!c.reason) fails.push(`${qid}: ${c.id} has no reason`);
    }
    for (const e of m.experiences) {
      if (!ids.experiences.has(e.id)) fails.push(`${qid}: experience ${e.id} not in dependencies-flood.json`);
      if (!EXP_REL.includes(e.relation)) fails.push(`${qid}: ${e.id} relation ${e.relation}`);
    }
    for (const l of m.learning_points) if (!ids.learningPoints.has(l)) fails.push(`${qid}: learning point ${l} not in lesson-flooding-model.json`);
    if (m.status === "none-of-ours" && !m.asks_instead) fails.push(`${qid}: none-of-ours without asks_instead`);
    if (m.status === "mapped" && m.claims.length + m.misconceptions.length === 0) fails.push(`${qid}: mapped with nothing`);
  }
  if (JSON.stringify(doc) !== JSON.stringify(fresh)) fails.push(`${OUT} differs from a fresh build (rebuild it)`);
  return fails;
}

const fresh = await build();
if (CHECK) {
  let doc;
  try { doc = read(OUT); } catch (err) { console.error(`cannot read ${OUT}: ${err.message}`); process.exit(1); }
  const fails = check(doc, fresh);
  if (fails.length) { for (const f of fails) console.error("FAIL", f); console.error(`${fails.length} failure(s)`); process.exit(1); }
  const c = doc.counts;
  console.log(`OK: ${Object.keys(doc.questions).length} questions (${JSON.stringify(c.by_type)}); mapped ${c.mapped}, none-of-ours ${c.none_of_ours}; every ST-F, MC, EXP-F and LP-F id exists in the store.`);
} else {
  const fails = check(fresh, fresh);
  if (fails.length) { for (const f of fails) console.error("FAIL", f); process.exit(1); }
  writeFileSync(resolve(ROOT, OUT), JSON.stringify(fresh, null, 2) + "\n");
  console.log(`wrote ${OUT}: ${fresh.counts.questions} questions`);
}
