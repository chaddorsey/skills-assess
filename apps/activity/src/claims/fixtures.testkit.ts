// Test helper (plan 012, units G6 and G7): two SYNTHETIC records, written by
// us, not captured from a student or the simulation, built through the app's
// own evidence record so their entries have exactly the shape the record
// writes. They exist to reach headings and experiences no existing fixture
// reaches (fire lines, helitack drops, a spark at the top and the bottom of a
// mountain, statements of the claims map, the opening, a sign pick; flood runs
// on three pages with levees, a statement answer and a wonder). Committed as
// fixtures/claims-map/<name>.jsonl; fixtures.test.ts checks the files on disk
// equal what these builders build (HAZBOT_WRITE_FIXTURES=1 rewrites them).
// Imported by tests only. Every value is invented.

import type { AssistanceStamp, EvidenceEntry, StreamEvent, ThinkingFrame } from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { SyntheticStream } from "../sims/flooding-model/facts-fixtures.testkit";
import { DEFAULT_ZONE, RESULTS, SPARK_A, SPARK_B, Session, endPayload, startPayload, type Spark, type Zone } from "../../../../fixtures/wildfire-model/engine/generate";

const NO_DROUGHT_PLAINS: Zone = ["Plains", "Shrub", "No Drought"];
const MOUNTAIN: Zone = ["Mountains", "Shrub", "Mild Drought"];
// tpi means well above and below 2% of heightmapMaxElevation (20000): top and bottom (engine/facts/setup.ts sparkPosition).
const SPARK_TOP: Spark = { x: 0.25, y: 0.4, zoneIdx: 0, tpi: [600, 700, 800] };
const SPARK_BOTTOM: Spark = { x: 0.75, y: 0.6, zoneIdx: 1, tpi: [-600, -700, -800] };
const A4P4_ZONES = (drought: string): Zone[] => [
  ["Mountains", "Shrub", drought],
  ["Foothills", "Shrub", drought],
  ["Plains", "Shrub", drought],
];
const THREE_SPARKS: Spark[] = [
  { x: 0.4, y: 0.5, zoneIdx: 0, tpi: [1, 1, 1] },
  { x: 0.42, y: 0.5, zoneIdx: 1, tpi: [1, 1, 1] },
  { x: 0.44, y: 0.5, zoneIdx: 2, tpi: [1, 1, 1] },
];
const DROUGHT_UP: ThinkingFrame = { variable: "drought", outcome: "spread", direction: "increase" };
const WIND_UP: ThinkingFrame = { variable: "wind-speed", outcome: "burned-area", direction: "increase" };
const PROMPTED: AssistanceStamp = { assistance: "prompted-content", supportSeq: null };
const R = RESULTS;

function wildfireRun(s: Session, start: Parameters<typeof startPayload>[0], during: () => void, zones: number, towns: { name: string; burned: boolean }[] = []) {
  s.ev("SimulationStarted", startPayload(start));
  during();
  s.ev("SimulationEnded", endPayload(Array.from({ length: zones }, () => R.FLAT_1), "ByItself", towns));
  s.ev("SimulationEnded", endPayload(Array.from({ length: zones }, () => R.FLAT_1), "SimulationRestarted"));
  s.ev("SimulationRestarted");
}

export function wildfireSynthetic(): readonly EvidenceEntry[] {
  const s = new Session("claims-wildfire-synthetic", "a2p3");
  const r = s.record;
  // The opening, answered (plan 010 C11).
  const shown = r.append({ kind: "opening", openingId: "wildfire-opening", phase: "shown", form: "modal" });
  r.append({ kind: "opening", openingId: "wildfire-opening", phase: "answer", shownSeq: shown.seq, questionId: "wonder", question: "Q?", text: "invented", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null });
  r.append({ kind: "opening", openingId: "wildfire-opening", phase: "dismissed", shownSeq: shown.seq });
  // A framed prediction about drought, and a free-text one.
  const v1 = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_UP);
  s.think("maybe", 1, null, "invented free text", null);
  // ST-W-001 posed; the student wonders, with a framed prediction.
  const p1 = r.append({ kind: "statement", statementId: "ST-W-001", presenter: "activity", words: "w", response: null, supportSeq: null });
  r.append({ kind: "statement", statementId: "ST-W-001", posedSeq: p1.seq, response: "wonder", evidence: [], prediction: { text: "invented", frame: DROUGHT_UP }, ...PROMPTED });
  // Run 1: the zones differ in drought only, no wind.
  s.setup([{ zone: 1, moisture: "No Drought" }]);
  s.sparks([SPARK_A, SPARK_B]);
  wildfireRun(s, { zones: [NO_DROUGHT_PLAINS, DEFAULT_ZONE], sparks: [SPARK_A, SPARK_B] }, () => {}, 2);
  s.ev("ChartTabShown");
  // Runs 2 and 3: the same zones with 20 mph of wind (a repeat): ST-W-006's comparison twice.
  s.setup([], { mph: 20 });
  wildfireRun(s, { zones: [NO_DROUGHT_PLAINS, DEFAULT_ZONE], sparks: [SPARK_A, SPARK_B], mph: 20 }, () => {}, 2);
  wildfireRun(s, { zones: [NO_DROUGHT_PLAINS, DEFAULT_ZONE], sparks: [SPARK_A, SPARK_B], mph: 20 }, () => {}, 2);
  s.think("think", 2, v1.seq, "If I increase wind-speed, then burned-area will increase", WIND_UP);
  const p2 = r.append({ kind: "statement", statementId: "ST-W-006", presenter: "activity", words: "w", response: null, supportSeq: null });
  r.append({ kind: "statement", statementId: "ST-W-006", posedSeq: p2.seq, response: "agree", evidence: [{ kind: "run", run: 1 }, { kind: "run", run: 2 }], prediction: null, ...PROMPTED });
  // A sign picked (plan 008).
  r.append({ kind: "sign-pick", actor: "student", sibling: "chick", slot: 0, idea: "ST-W-003", text: "w", shownSeq: null });

  // a2p5: a spark at the top of the mountain in zone 1 and at the bottom in zone 2, no wind.
  r.setRung("a2p5");
  s.sparks([SPARK_TOP, SPARK_BOTTOM]);
  wildfireRun(s, { zones: [MOUNTAIN, MOUNTAIN], sparks: [SPARK_TOP, SPARK_BOTTOM], preset: "mountainTwoZoneFixedTerrain" }, () => {}, 2);
  s.hazbotOpensGraph({ assistance: "revealed", supportSeq: null });
  const p3 = r.append({ kind: "statement", statementId: "ST-W-003", presenter: "activity", words: "w", response: null, supportSeq: null });
  r.append({ kind: "statement", statementId: "ST-W-003", posedSeq: p3.seq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null });

  // a4p4: fire lines and helitack drops during runs, towns.
  r.setRung("a4p4");
  s.setup([], { angle: 100, direction: "E" });
  const towns = [
    { name: "Skyview", burned: true },
    { name: "Peaksburg", burned: true },
    { name: "Evensville", burned: false },
  ];
  const a4p4 = (drought: string) => ({ zones: A4P4_ZONES(drought), sparks: THREE_SPARKS, mph: 20, direction: 100, preset: "townsThreeZone" });
  // Run 1: a fire line and a drop. Run 2: the same set-up, both moved.
  wildfireRun(s, a4p4("No Drought"), () => {
    s.ev("FireLineAdded", { x1: 0.3, y1: 0.3, elevation1: 1, x2: 0.3, y2: 0.5, elevation2: 1 });
    s.ev("Helitack", { x: 0.35, y: 0.4, elevation: 1 });
  }, 3, towns);
  wildfireRun(s, a4p4("No Drought"), () => {
    s.ev("FireLineAdded", { x1: 0.5, y1: 0.3, elevation1: 1, x2: 0.5, y2: 0.5, elevation2: 1 });
    s.ev("Helitack", { x: 0.55, y: 0.4, elevation: 1 });
  }, 3, towns);
  // Runs 3 and 4: Medium drought, without and then with both tools.
  wildfireRun(s, a4p4("Medium Drought"), () => {}, 3, towns);
  wildfireRun(s, a4p4("Medium Drought"), () => {
    s.ev("FireLineAdded", { x1: 0.3, y1: 0.3, elevation1: 1, x2: 0.3, y2: 0.5, elevation2: 1 });
    s.ev("Helitack", { x: 0.35, y: 0.4, elevation: 1 });
  }, 3, towns);
  return s.entries();
}

// ---- Flood: one record over three pages.

export function floodRecord(name: string) {
  let t = 1796084130000;
  return createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: name, runLifecycle: floodRunLifecycle });
}

export function floodSynthetic(): readonly EvidenceEntry[] {
  const r = floodRecord("claims-flood-synthetic");
  const play = (s: SyntheticStream) => {
    for (const e of s.events as StreamEvent[]) r.appendStreamEvent(e);
  };
  const shown = r.append({ kind: "opening", openingId: "flood-opening", phase: "shown", form: "beside" });
  r.append({ kind: "opening", openingId: "flood-opening", phase: "answer", shownSeq: shown.seq, questionId: "know", question: "Q?", text: "invented", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null });

  // a3p4 (present): heavy / long / high, then heavy / long / medium; a gauge and the permeability layer.
  r.setRung("a3p4");
  play(
    new SyntheticStream()
      .run({ rain: "heavy", storm: 3, water: "high", period: "present" })
      .tab("gauge1")
      .ev("MapLayerChanged", { value: "permeability" })
      .run({ rain: "heavy", storm: 3, water: "medium", period: "present" }),
  );
  const p1 = r.append({ kind: "statement", statementId: "ST-F-014", presenter: "activity", words: "w", response: null, supportSeq: null });
  r.append({ kind: "statement", statementId: "ST-F-014", posedSeq: p1.seq, response: "wonder", evidence: [], prediction: { text: "invented", frame: null }, assistance: "prompted-content", supportSeq: null });

  // a5p4 (future): heavy then extreme rain at high water, long storm; a short storm; the graph tab and the slider.
  r.setRung("a5p4");
  play(
    new SyntheticStream()
      .run({ rain: "heavy", storm: 3, water: "high", period: "future" })
      .tab("gauge2")
      .tab("graph")
      .run({ rain: "extreme", storm: 3, water: "high", period: "future" })
      .run({ rain: "heavy", storm: 1, water: "high", period: "future" })
      .ev("TimeSliderChanged", { day: 3 }),
  );
  const p2 = r.append({ kind: "statement", statementId: "ST-F-027", presenter: "activity", words: "w", response: null, supportSeq: null });
  r.append({ kind: "statement", statementId: "ST-F-027", posedSeq: p2.seq, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null });
  r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "invented", because: "", frame: null, evidence: [], ideaSource: "student" });

  // a4p5 (present, levees): none; one placed mid-run; then a levee at another place.
  r.setRung("a4p5");
  play(
    new SyntheticStream()
      .run({ rain: "heavy", storm: 3, water: "high", period: "present" })
      .start({ rain: "heavy", storm: 3, water: "high", period: "present" })
      .ev("AddRemoveLeveeModeEnabled")
      .ev("LeveeAdded", { x: 0.39, y: 0.45 })
      .end({ period: "present", levees: [[0.39, 0.45, 24]] })
      .restart()
      .ev("LeveeAdded", { x: 0.61, y: 0.52 })
      .ev("LeveeRemoved", { x: 0.39, y: 0.45 })
      .run({ rain: "heavy", storm: 3, water: "high", period: "present", levees: [[0.61, 0.52, 31]] }),
  );
  return r.entries();
}

export const SYNTHETIC: Readonly<Record<string, { sim: "wildfire-model" | "flooding-model"; build: () => readonly EvidenceEntry[] }>> = {
  "claims-wildfire-synthetic": { sim: "wildfire-model", build: wildfireSynthetic },
  "claims-flood-synthetic": { sim: "flooding-model", build: floodSynthetic },
};

export const jsonlOfEntries = (entries: readonly EvidenceEntry[]): string => entries.map((e) => JSON.stringify(e)).join("\n") + "\n";
