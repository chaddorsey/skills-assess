// Wildfire's authored scripts (plan 004, unit S6), by the name a page asks for
// with `?script=<name>`. `features/script.ts` runs one from the page's
// simulation's `scripts` member and from nowhere else.
//
// The source file stays at `apps/activity/src/scripts/fixture-cross.hazbot`
// (milestone M1's script): moving it is not in S6's Files list, and
// `docs/completion/M1.md` cites that path.
//
// Plan 008, unit A5: `family-demo` drives the family (it needs `?family=`:
// `?family=1&script=family-demo`); it lives beside fixture-cross.
//
// Plan 009, unit M2: the three pages' wordless tours (`tour-a2p3`, `tour-a2p4`,
// `tour-a2p5`) and the first completed run's reward (`first-run-reward`),
// played by features/tour.ts with `?tour=1`; and, with the owner's leave (plan
// 009 amendment 14), unit M5's `next-page` (`?script=next-page`).
//
// Plan 031, unit V (V3; docs/completion/031-V.md): `first-run-reward` is NO LONGER REGISTERED. The owner (2026-12-16,
// verbatim): "After the first wildfire run, Hazbot moved to the about this model and celebrated -- that celebration
// shouldn't happen". The celebration was this script (`wait for sim.runEnded`, `emote celebrate`), armed by
// features/tour.ts at every sitting whose record held no completed run. Unregistered, the tour arms nothing (tour.ts reads
// it only from the simulation's scripts). The file stays (apps/activity/src/scripts/first-run-reward.hazbot; the move
// table's `script:first-run-reward` names it), played by nothing. Was: `"first-run-reward": firstRunReward` below.

import type { EvidenceEntry, SimScripts, SimTourCue } from "@hazbot/contracts";
import { closedRunsOn } from "../../evidence/intro-sequence";
import { tourWordsShown } from "../../evidence/tour-words";
import { wildfireRunLifecycle } from "./run-lifecycle";
import fixtureCross from "../../scripts/fixture-cross.hazbot?raw";
import familyDemo from "../../scripts/family-demo.hazbot?raw";
import changeMyMindDemo from "../../scripts/change-my-mind-demo.hazbot?raw";
import changeMyMindInPlace from "../../scripts/change-my-mind-in-place.hazbot?raw";
import nextPage from "../../scripts/next-page.hazbot?raw";
import tourA2p3 from "../../scripts/tour-a2p3.hazbot?raw";
import tourA2p4 from "../../scripts/tour-a2p4.hazbot?raw";
import tourA2p5 from "../../scripts/tour-a2p5.hazbot?raw";

// Plan 031, unit S (S4; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 8", "Unit
// S"; docs/completion/031-S.md). The owner (2026-12-15, verbatim): "After the user's first two sparks are placed and the
// play is enabled, can we have Hazbot point, ring the Start button, and display a caption?". The a2p3 tour's Start stop
// (it looked at Start and rang nothing: Start is disabled until a spark is placed) is no longer played (S2), and this
// stop is played instead once the simulation's own log shows two sparks placed in the page visit and no run started:
// Hazbot moves to Start, points at it and rings it, and it stands (features/tour.ts, a cue's last stop lingers) until
// the student's next act (the Start among them). Its words are a first-encounter caption (features/tour-words.ts):
// wildfire has no approved row for Start, so a PROPOSED draft shows under drafts=1 only (features/tour-words-drafts.ts,
// W-S-W-tour-start; docs/completion/031-S-rows.json); without drafts=1 the stop rings with no words.
// Wordless otherwise; nothing is pressed.
//
// Why "two sparks placed" means Start is enabled (upstream wildfire-model src/models/simulation.ts): `startEnabled` is
// `ready && !simulationEnded`, `ready` is `dataReady && sparks.length > 0`; a spark is placed only with the model's data
// ready (the Spark button is disabled while `canAddSpark` is false, src/components/bottom-bar.tsx) and each placing logs
// SparkPlaced (src/components/view-3d/use-place-spark-interaction.tsx); a run cannot have ended before the first Start,
// and a started run cancels the cue. Clear All (SimulationReloaded) and the top bar's reload empty the sparks
// (`reload()` -> `setInputParamsFromConfig()`), so they set the count back to 0; Restart keeps the sparks and does not.
// Plan 031, unit V (V2; the owner, 2026-12-16, verbatim: "2) Hazbot can stay at home and point for the first ringing of
// Start after the sparks."): Hazbot does NOT travel. From home he looks at Start, points at it, and Start is rung (its
// caption, W-S-W-tour-start, approved in unit V, V1). If the stopped page tour's tidy-up `goHome` is still under way he
// finishes it first (the dispatcher plays Hazbot's actions one at a time), then points from home. Was: lookAt, moveTo,
// pointAt, pulse (he floated to Start first, about 5 s; docs/completion/031-S.md).
const cueA2p3Start = `# Plan 031 (S4, V2): after two sparks, Hazbot rings Start from home. Wordless but for its first-encounter words.
lookAt anchor:start-button
pointAt anchor:start-button
pulse start-button
`;

// Plan 031, unit V (V4; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 9", "Unit V";
// docs/completion/031-V.md). The owner (2026-12-16, verbatim): "can we not ring save this run after the first wildfire run
// but add a Setup caption so that becomes a stop on an immediately triggered second wildfire tour after the user's first
// run? "Use Setup to adjust conditions in each zone before sparking a wildfire." Hazbot should move to setup and ring it so
// the user opens and adjusts it before a run." At the close of the student's first run on a2p3 (completed, or cut by
// Restart / Clear All: the run lifecycle's close, the moment the intro save nudge used to come), Hazbot looks at Setup,
// moves to it, points and rings it; its first-encounter words are the owner's sentence (W-V-W-tour-setup,
// curricula/wildfire-830/tour-words.ts). Its last stop lingers (features/tour.ts) until the student's next act (opening
// Setup among them). The save nudge does not come at that close (features/engine.ts: wildfire's save nudge waits for the
// second run, the owner's amendment of 2026-12-16).
const cueA2p3Setup = `# Plan 031 (V4): at the first run's close, Hazbot rings Setup. Wordless but for its first-encounter words.
lookAt anchor:terrain-button
moveTo anchor:terrain-button
pointAt anchor:terrain-button
pulse terrain-button
`;

// The Setup cue is played once per record and only at the close of the record's FIRST run on its page: not armed when the
// record already holds words a tour showed at Setup (a `tour-words` entry naming terrain-button: the plan's "Once per
// record") or a run of a2p3 that has already closed (a reload or a return to a2p3 after the first run).
export const setupCueDone = (entries: readonly EvidenceEntry[], page: string): boolean =>
  tourWordsShown(entries).includes("terrain-button") || closedRunsOn(entries, page, wildfireRunLifecycle).length > 0;

// The reading of "the user's first two sparks" (the orchestrator's, recorded in docs/completion/031-S-rows.json,
// S-start-cue-once): the cue is armed only while this record holds no run started (no SimulationStarted student event),
// so it comes before the student's first run and not on later visits.
export const WILDFIRE_TOUR_CUES: readonly SimTourCue[] = [
  {
    page: "a2p3",
    script: "cue-a2p3-start",
    count: { event: "SparkPlaced", n: 2 },
    resetBy: ["SimulationReloaded", "TopBarReloadButtonClicked"],
    cancelBy: ["SimulationStarted"],
    notAfter: ["SimulationStarted"],
  },
  // Plan 031, unit V (V4): Setup at the close of the first run on a2p3.
  {
    page: "a2p3",
    script: "cue-a2p3-setup",
    count: { runCloses: 1 },
    resetBy: [],
    cancelBy: [],
    notAfter: [],
    notArmedWhen: setupCueDone,
  },
];

export const wildfireScripts: SimScripts = {
  "fixture-cross": fixtureCross,
  "family-demo": familyDemo,
  // Plan 021, unit T2: the table set-up (`?family=1&script=change-my-mind-demo`).
  "change-my-mind-demo": changeMyMindDemo,
  // Plan 021 amendment 1: the set-up from on the stage (`?family=1&script=change-my-mind-in-place`).
  "change-my-mind-in-place": changeMyMindInPlace,
  "next-page": nextPage,
  "tour-a2p3": tourA2p3,
  "tour-a2p4": tourA2p4,
  "tour-a2p5": tourA2p5,
  "cue-a2p3-start": cueA2p3Start,
  "cue-a2p3-setup": cueA2p3Setup,
};
