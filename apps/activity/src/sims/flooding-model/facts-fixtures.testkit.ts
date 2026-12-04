// Test helper (plan 011, units F3 and F5), outside facts/ so the facts module's
// boundary scan walks page code only: SYNTHETIC flood streams, written by
// us, not captured from a student or from the simulation. They are built as
// reporting/extractor.test.ts builds streams, with the payload shapes of the
// captured streams in fixtures/flooding-model/runs-*.jsonl (SimulationStarted's
// set-up; SimulationEnded's outcome with three gauges and leveeWaterLevels;
// the cross sections are left out). Imported by tests only.
import type { EvidenceEntry, FloodFacts, StreamEvent } from "@hazbot/contracts";
import { readFloodTimeCourse } from "@hazbot/sim-host/sims/flooding-model";
import type { ReachIn } from "@hazbot/sim-host";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { timeCourseDraft, timeCourseWanted, expectedPointsOf, type TimeCourseSeries } from "../../evidence/time-course";
import { deriveFloodFacts } from "./facts/fold";
import { floodRunLifecycle } from "./run-lifecycle";

export interface SyntheticSetup {
  readonly rain?: string;
  readonly storm?: number;
  readonly water?: string;
  readonly period?: string;
  // Levees in the Start list, as [x, y, segmentIndex].
  readonly levees?: readonly (readonly [number, number, number])[];
}

// A stream with a counter for a clock, so its bytes are the same on every build.
export class SyntheticStream {
  private t = 1796090000000;
  readonly events: StreamEvent[] = [];

  ev(name: string, data?: unknown): this {
    this.t += 1000;
    this.events.push(data === undefined ? ({ name, at: this.t } as StreamEvent) : { name, data, at: this.t });
    return this;
  }

  start(s: SyntheticSetup = {}): this {
    const period = s.period ?? "past";
    return this.ev("SimulationStarted", {
      rainIntensity: s.rain ?? "medium",
      stormDuration: s.storm ?? 2,
      startingWaterLevel: s.water ?? "medium",
      simulationLength: 14,
      presetName: period,
      activeTimePeriod: period,
      levees: (s.levees ?? []).map(([x, y, segmentIndex]) => ({ segmentIndex, x, y, leveeHeight: 1 })),
    });
  }

  // A natural end. `levees` are every levee present at the end, as [x, y, segmentIndex].
  end(s: { period?: string; levees?: readonly (readonly [number, number, number])[]; acres?: number } = {}): this {
    const period = s.period ?? "past";
    return this.ev("SimulationEnded", {
      reason: "ByItself",
      outcome: {
        presetName: period,
        activeTimePeriod: period,
        timeInDays: 14,
        timeInHours: 336,
        floodAreaAcres: s.acres ?? 0,
        baselineGaugeReadings: [
          { gaugeIndex: 0, riverDepth: 1.6667 },
          { gaugeIndex: 1, riverDepth: 1.6667 },
          { gaugeIndex: 2, riverDepth: 3 },
        ],
        finalGaugeReadings: [
          { gaugeIndex: 0, riverDepth: 2.3667 },
          { gaugeIndex: 1, riverDepth: 2.3667 },
          { gaugeIndex: 2, riverDepth: 4.5 },
        ],
        leveeWaterLevels: (s.levees ?? []).map(([x, y, segmentIndex]) => ({ segmentIndex, x, y, baselineWaterDepth: 0, finalWaterDepth: 0 })),
      },
    });
  }

  restart(): this {
    return this.ev("SimulationRestarted");
  }

  // A run to its natural end, then Restart.
  run(s: SyntheticSetup = {}, endLevees?: readonly (readonly [number, number, number])[]): this {
    return this.start(s).end({ period: s.period, levees: endLevees ?? s.levees }).restart();
  }

  tab(value: string): this {
    return this.ev("SidePanelTabChanged", { value });
  }

  jsonl(): string {
    return this.events.map((e) => JSON.stringify(e)).join("\n") + "\n";
  }
}

// ---- The five fixtures of unit F5 (fixtures/flooding-model/facts-synthetic-*.jsonl).

const OUTCOME_SO_FAR = { outcome: { presetName: "past", activeTimePeriod: "past", timeInDays: 0.25, timeInHours: 6, floodAreaAcres: 0 } };

export const FACTS_FIXTURES: Readonly<Record<string, () => SyntheticStream>> = {
  // a2p1 (targets rain amount and storm length): one setting changed (more
  // rain), a run cut short, then two settings changed against the last
  // COMPLETED run; the graph opened between runs 1 and 2; the slider moved at the end.
  "facts-synthetic-a2p1-more-rain-then-two-changes": () =>
    new SyntheticStream()
      .run({ rain: "medium", storm: 2, water: "medium" })
      .tab("graph")
      .run({ rain: "heavy", storm: 2, water: "medium" })
      .start({ rain: "light", storm: 1, water: "medium" })
      .ev("SimulationEnded", { reason: "SimulationRestarted", ...OUTCOME_SO_FAR })
      .restart()
      .run({ rain: "light", storm: 3, water: "medium" })
      .ev("TimeSliderChanged", { day: 4 }),

  // a2p1: three identical runs. Run 2 is paused and resumed; after its natural
  // end the student presses Start again (a re-watch, not a run) and Stop (not a
  // pause mid-run: no run is open).
  "facts-synthetic-a2p1-exact-repeat": () =>
    new SyntheticStream()
      .run({ rain: "heavy", storm: 3, water: "medium" })
      .start({ rain: "heavy", storm: 3, water: "medium" })
      .ev("SimulationStopped", OUTCOME_SO_FAR)
      .start({ rain: "heavy", storm: 3, water: "medium" })
      .end()
      .start({ rain: "heavy", storm: 3, water: "medium" })
      .ev("SimulationStopped", OUTCOME_SO_FAR)
      .restart()
      .run({ rain: "heavy", storm: 3, water: "medium" }),

  // a4p5 (levees): run 1 with none; run 2 gains a levee placed mid-run (seen
  // only in the end payload); a second levee placed between runs is in run 3's
  // Start list. Every run is at the page's heavy / long / high.
  "facts-synthetic-a4p5-levee-mid-run": () =>
    new SyntheticStream()
      .run({ rain: "heavy", storm: 3, water: "high", period: "present" })
      .tab("gauge3")
      .start({ rain: "heavy", storm: 3, water: "high", period: "present" })
      .ev("AddRemoveLeveeModeEnabled")
      .ev("LeveeAdded", { x: 0.39, y: 0.45 })
      .ev("AddRemoveLeveeModeDisabled")
      .end({ period: "present", levees: [[0.39, 0.45, 24]] })
      .restart()
      .ev("AddRemoveLeveeModeEnabled")
      .ev("LeveeAdded", { x: 0.61, y: 0.52 })
      .ev("AddRemoveLeveeModeDisabled")
      .run({ rain: "heavy", storm: 3, water: "high", period: "present", levees: [[0.39, 0.45, 24], [0.61, 0.52, 31]] }),

  // a2p6 (target: starting water level): the page's three runs, low, medium,
  // high, at heavy rain and a medium storm; gauges, the graph, a map layer and
  // the places layer opened between runs.
  "facts-synthetic-a2p6-prescribed-water-levels": () =>
    new SyntheticStream()
      .run({ rain: "heavy", storm: 2, water: "low" })
      .tab("gauge1")
      .tab("gauge2")
      .run({ rain: "heavy", storm: 2, water: "medium" })
      .tab("graph")
      .ev("MapLayerChanged", { value: "topo" })
      .ev("PlacesLayerShow")
      .run({ rain: "heavy", storm: 2, water: "high" })
      .tab("gauge1"),

  // a5p2: run 1 at heavy / long / high; run 2 at extreme rain and 4 days; run
  // 3 at medium rain and 2 days; a fourth run started and still open. (Written
  // in unit F5, when Very Long's days were not established, so 4 days was
  // "unknown" against it; plan 011 unit F7 set Very Long to 4 days as measured
  // in F6, and run 2 is now at the page's values. The name is kept.)
  "facts-synthetic-a5p2-unknown-days-open-run": () =>
    new SyntheticStream()
      .run({ rain: "heavy", storm: 3, water: "high", period: "present" })
      .run({ rain: "extreme", storm: 4, water: "high", period: "present" })
      .run({ rain: "medium", storm: 2, water: "high", period: "present" })
      .start({ rain: "extreme", storm: 4, water: "high", period: "present" }),
};

export const FACTS_FIXTURE_NAMES = Object.keys(FACTS_FIXTURES);

// The page in a fixture's name: `facts-synthetic-<page>-…` (written by us) or,
// plan 011 unit F7, `facts-captured-<page>-…` (captured from the real
// simulation).
export const pageOf = (name: string): string => /^facts-(?:synthetic|captured)-(a\dp\d)-/.exec(name)![1]!;

// ---- Plan 011, unit F7: the real captured two-run record (CAPTURED, not
// synthetic). Its events, fixtures/flooding-model/facts-captured-a1p7-two-runs.jsonl,
// are byte for byte unit F6's capture (docs/completion/011-F6-data/
// a1p7-two-runs.events.jsonl): a1p7, run 1 heavy / Long / medium, a scrub,
// Restart, run 2 medium / Long / medium, each to its natural end. The two runs'
// series, measured in the same sitting by F6's probe (run1-series.json and
// run2-series.json there), are copied beside it as
// `facts-captured-a1p7-two-runs.run1-series.json` and `.run2-series.json`.
// "Captured events plus measured series" is the record those events make with
// a time-course entry after each natural end, built from the measured series
// through the bridge's own reader and the page's own entry builder.
export const CAPTURED_FIXTURE = "facts-captured-a1p7-two-runs";

export interface MeasuredSeries {
  readonly area: readonly ({ readonly x: number; readonly y: number } | null)[];
  readonly gauges: readonly (readonly ({ readonly x: number; readonly y: number } | null)[])[];
}

// A measured series read back through the bridge's flood reader
// (readFloodTimeCourse), from a fake frame holding it as the simulation's
// datasets hold it: so the fixture takes exactly the page's path.
export function seriesThroughTheReader(m: MeasuredSeries, expectedPoints = m.area.length): TimeCourseSeries {
  const stores = { floodAreaDataset: { points: m.area }, gaugeReadingDataset: { points: m.gauges } };
  const reach = { global: (name: string, missing: string) => (name === "stores" ? { ok: true, value: stores } : { ok: false, reason: missing }) } as unknown as ReachIn;
  const r = readFloodTimeCourse(reach, expectedPoints);
  if (!r.ok) throw new Error(`the measured series does not read: ${r.reason}: ${r.detail}`);
  return r;
}

// As floodPageEntries, and after each natural end that closes a run with no
// time course yet, the time-course entry the page would write, built from the
// next of `series` (in order). Throws when there are more such ends than series.
export function floodPageEntriesWithSeries(stream: readonly StreamEvent[], sessionId: string, page: string, series: readonly TimeCourseSeries[]): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId, runLifecycle: floodRunLifecycle });
  r.setRung(page);
  let next = 0;
  for (const e of stream) {
    const entry = r.appendStreamEvent(e);
    if (entry === null || e.name !== "SimulationEnded" || (e.data as { reason?: unknown } | null)?.reason !== "ByItself") continue;
    if (!timeCourseWanted(r.entries(), entry, floodRunLifecycle).ok) continue;
    const s = series[next++];
    if (s === undefined) throw new Error(`no series for the run ended at #${entry.seq}`);
    if (expectedPointsOf(e.data) !== s.points) throw new Error(`the run ended at #${entry.seq} wants ${String(expectedPointsOf(e.data))} points, the series has ${s.points}`);
    r.append(timeCourseDraft(entry.seq, s));
  }
  return [...r.entries()];
}


// The record a flood page on `page` would hold after `stream`: replayed through
// the app's own evidence record with flood's lifecycle and a counter for a clock,
// as reporting/fixtures.testkit.ts floodEntries does (that kit is reports-side;
// this one is not, so it is repeated here).
export function floodPageEntries(stream: readonly StreamEvent[], sessionId: string, page: string): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId, runLifecycle: floodRunLifecycle });
  r.setRung(page);
  for (const e of stream) r.appendStreamEvent(e);
  return [...r.entries()];
}

export const streamOf = (text: string): StreamEvent[] =>
  text
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);

export function factsOfStream(stream: readonly StreamEvent[], name: string, page: string): FloodFacts {
  return deriveFloodFacts(floodPageEntries(stream, `fixture-flood-${name}`, page), page);
}
