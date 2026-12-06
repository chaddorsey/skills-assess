// Test helper (plan 018, unit F2), outside facts/ so the facts module's
// boundary scan walks page code only: SYNTHETIC flood records with series,
// written by us (not captured from a student or the simulation). A record is
// built through the app's own evidence record with flood's lifecycle and a
// counter for a clock, as facts-fixtures.testkit.ts builds its records, and the
// `time-course` entries the page writes with tiers=1 (a natural end, a pause,
// a cut) are appended with the page's own builder (`timeCourseDraft`), so the
// record's checks (time-course.ts) hold every one of them. Imported by tests only.
import type { EvidenceEntry, StreamEvent, TimeCourseReadPoint } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { timeCourseDraft, type TimeCourseSeries } from "../../evidence/time-course";
import { floodRunLifecycle } from "./run-lifecycle";

// A made-up flood curve, hour by hour (0..points-1): no water before `from`, a
// straight rise to `peak` acres at `peakHour`, a straight fall to 0 at `until`.
// Three gauges: a baseline, up while the area is up. Values are exact to three
// decimals so a stored series equals the curve.
export interface Curve {
  readonly from: number;
  readonly peakHour: number;
  readonly until: number;
  readonly peak: number;
}
const r3 = (v: number): number => Math.round(v * 1000) / 1000;
export function curveArea(c: Curve, h: number): number {
  if (h <= c.from || h >= c.until) return 0;
  return r3(h <= c.peakHour ? (c.peak * (h - c.from)) / (c.peakHour - c.from) : (c.peak * (c.until - h)) / (c.until - c.peakHour));
}
export function curveSeries(c: Curve, points: number): TimeCourseSeries {
  const area = Array.from({ length: points }, (_, h) => curveArea(c, h));
  const gauge = (base: number) => area.map((a) => r3(base + a / 500));
  return { points, holes: 0, nonFinite: 0, area, gauges: [gauge(5.468), gauge(5.468), gauge(9.843)] };
}
export const prefixOf = (s: TimeCourseSeries, points: number): TimeCourseSeries => ({
  points,
  holes: 0,
  nonFinite: 0,
  area: s.area.slice(0, points),
  gauges: s.gauges.map((g) => g.slice(0, points)),
});

// a2p1, Heavy, Long (3 days): the rain stops at hour 96 (FLOOD_STORM_LENGTHS);
// the peak at hour 96, as M0 measured (docs/completion/018-M0.md section 1).
export const HEAVY_LONG: Curve = { from: 60, peakHour: 96, until: 188, peak: 1405.354 };
// Heavy, Medium (2 days): the rain stops at hour 72 (a made-up curve).
export const HEAVY_MEDIUM: Curve = { from: 48, peakHour: 74, until: 150, peak: 900 };

export interface Setup {
  readonly rain?: string;
  readonly storm?: number;
  readonly water?: string;
  readonly period?: string;
}

const gaugeReadings = [
  { gaugeIndex: 0, riverDepth: 1.6667 },
  { gaugeIndex: 1, riverDepth: 1.6667 },
  { gaugeIndex: 2, riverDepth: 3 },
];

export class LiveRecord {
  private t = 1796095000000;
  readonly record: EvidenceRecord;
  private setup: Setup = {};

  constructor(page: string, sessionId: string) {
    this.record = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (this.t += 1000), sessionId, runLifecycle: floodRunLifecycle });
    this.record.setRung(page);
  }

  ev(name: string, data?: unknown): EvidenceEntry {
    const e = this.record.appendStreamEvent((data === undefined ? { name, at: this.t } : { name, data, at: this.t }) as StreamEvent);
    if (e === null) throw new Error(`${name} was not recorded`);
    return e;
  }

  rung(page: string): this {
    this.record.setRung(page);
    return this;
  }

  private startData(s: Setup) {
    const period = s.period ?? "past";
    return {
      rainIntensity: s.rain ?? "heavy",
      stormDuration: s.storm ?? 3,
      startingWaterLevel: s.water ?? "medium",
      simulationLength: 14,
      presetName: period,
      activeTimePeriod: period,
      levees: [],
    };
  }

  start(s: Setup = {}): this {
    this.setup = s;
    this.ev("SimulationStarted", this.startData(s));
    return this;
  }

  // A resume after a pause: flood logs Started again (not a new run).
  resume(): this {
    this.ev("SimulationStarted", this.startData(this.setup));
    return this;
  }

  private outcome(hour: number, acres: number) {
    const period = this.setup.period ?? "past";
    return { presetName: period, activeTimePeriod: period, timeInDays: hour / 24, timeInHours: hour, floodAreaAcres: acres, baselineGaugeReadings: gaugeReadings, finalGaugeReadings: gaugeReadings, leveeWaterLevels: [] };
  }

  private course(endedSeq: number, s: TimeCourseSeries, readAt?: TimeCourseReadPoint): void {
    this.record.append(timeCourseDraft(endedSeq, s, readAt));
  }

  // A pause at `hour`; with `series`, the page's pause read (hour + 1 points).
  pause(hour: number, series?: TimeCourseSeries): this {
    const e = this.ev("SimulationStopped", { outcome: this.outcome(hour, series ? series.area[hour] ?? 0 : 0) });
    if (series) this.course(e.seq, prefixOf(series, hour + 1), "pause");
    return this;
  }

  // A cut by Restart or Reload at `hour`; with `kept`, the page's kept series
  // (its points may lag the cut). The outcome's area is the live value, not a
  // point of the series (M0); here it is 1 acre more, to keep the two apart.
  cut(button: "restart" | "reload", hour: number, kept?: TimeCourseSeries): this {
    const reason = button === "restart" ? "SimulationRestarted" : "SimulationReloaded";
    const e = this.ev("SimulationEnded", { reason, outcome: this.outcome(hour, (kept?.area[kept.points - 1] ?? 0) + 1) });
    if (kept) this.course(e.seq, kept, "cut");
    this.ev(reason);
    return this;
  }

  // A natural end at hour 336 with the whole series (337 points), then Restart.
  end(series: TimeCourseSeries): this {
    const e = this.ev("SimulationEnded", { reason: "ByItself", outcome: this.outcome(336, series.area[336] ?? 0) });
    this.course(e.seq, series);
    return this;
  }

  restart(): this {
    this.ev("SimulationRestarted");
    return this;
  }

  tab(value: string): this {
    this.ev("SidePanelTabChanged", { value });
    return this;
  }

  entries(): EvidenceEntry[] {
    return [...this.record.entries()];
  }
}

// A record's entries as committed: a JSON array, one entry per line.
export const entriesText = (entries: readonly EvidenceEntry[]): string => `[\n${entries.map((e) => JSON.stringify(e)).join(",\n")}\n]\n`;

// ---- The two fixtures of unit F2 (fixtures/flooding-model/facts-synthetic-*.entries.json).
// Committed as JSON arrays of record entries, not as .jsonl: every `.jsonl`
// under fixtures/ is counted by evidence/stance-uncited.test.ts ("there are 29
// of them") and read as a simulation stream by the facts tests, and these are
// records with `time-course` entries, not streams (docs/completion/018-F2.md).
export const LOW_WATER: Curve = { from: 45, peakHour: 80, until: 160, peak: 600 };
export const HIGH_WATER: Curve = { from: 38, peakHour: 74, until: 170, peak: 1100 };

export const SEEN_ENOUGH_FIXTURES: Readonly<Record<string, { readonly page: string; readonly build: () => LiveRecord }>> = {
  // a2p1: run 1 Heavy / Medium to its natural end; run 2 Heavy / Long cut by
  // Restart at hour 120 with the series kept to hour 110 (24 hours after the
  // peak, 10 stale); run 3 the same cut by Reload at hour 85, kept to 79 (before
  // the peak); run 4 the same paused at hour 101 (a pause read), the page left
  // for a2p6 and entered again, resumed (by the facts' rule, not a new run), and
  // cut by Restart at hour 130, kept to 125.
  "facts-synthetic-a2p1-cut-past-peak": {
    page: "a2p1",
    build: () => {
      const long = curveSeries(HEAVY_LONG, 337);
      const r = new LiveRecord("a2p1", "fixture-f2-a2p1-cut-past-peak");
      r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337)).restart();
      r.start({ storm: 3 }).cut("restart", 120, prefixOf(long, 111));
      r.start({ storm: 3 }).cut("reload", 85, prefixOf(long, 80));
      r.start({ storm: 3 }).pause(101, long).rung("a2p6").rung("a2p1").resume().cut("restart", 130, prefixOf(long, 126));
      return r;
    },
  },
  // a2p6: run 1 Heavy / Medium with the water level low, cut by Restart at hour
  // 70, kept to hour 62 (flooded from hour 46); run 2 the same with the water
  // level high, paused at hour 50 (a pause read; flooded from hour 39), resumed,
  // and run to its natural end.
  "facts-synthetic-a2p6-water-table": {
    page: "a2p6",
    build: () => {
      const r = new LiveRecord("a2p6", "fixture-f2-a2p6-water-table");
      r.start({ water: "low", storm: 2 }).cut("restart", 70, prefixOf(curveSeries(LOW_WATER, 337), 63));
      const high = curveSeries(HIGH_WATER, 337);
      r.start({ water: "high", storm: 2 }).pause(50, high).resume().end(high);
      return r;
    },
  },
};
