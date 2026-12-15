// Plan 030 WP: the intro sequence's schedule on an engine's page (./engine-intro.ts), pure, on a REAL record with a fake
// clock and a stand-in engine state and presenter. Each case is one rule of the schedule: it waits for the engine (an
// episode, a question, its quiet interval) and holds the engine while a point is held; the drops (a Start, a save, a
// page change); the triad waits while a run is open; a load raises the triad still owed. Also engine/facts/statements.ts
// (BR3-budget = follow): an intro posing is not the visit's one posing.
import { INTRO_TRIADS, type EvidenceEntry, type IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore, type EvidenceStore } from "../../evidence/store";
import { wildfireRunLifecycle } from "../../sims/wildfire-model/run-lifecycle";
import { wildfireIntroReader } from "../../sims/wildfire-model/facts/intro-reader";
import { statementSignals } from "../facts/statements";
import { createEngineIntroSource, type EngineIntroRow } from "./engine-intro";

const ROWS: readonly IntroTriadRow[] = INTRO_TRIADS.filter((r) => r.curriculum === "wildfire-830");
const ORDER = ["a2p3", "a2p4", "a2p5"];
const ZONES = (d2: string) => [
  { terrainType: "Plains", vegetation: "Shrub", droughtLevel: "Mild Drought" },
  { terrainType: "Plains", vegetation: "Shrub", droughtLevel: d2 },
];
const START = (d2 = "Medium Drought") => ({ zones: ZONES(d2), zonesCount: 2, sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3, 1, 2] }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2, 1, -1] }], heightmapMaxElevation: 20000, tpiMarginFraction: 0.02, windSpeed: 0, windDirection: 0, wind: { speed: 0, direction: 0, scaleFactor: 0.2 } });
const zone = (zoneIndex: number, burnRates: number[], pct: number) => ({ zoneIndex, burnPercentage: pct, burnedAcres: pct * 1100, burnRates, maxBurnRate: Math.max(...burnRates), timeOfMaxBurnRate: 2 });
const END = { reason: "ByItself", outcome: { durationMinutes: 3000, durationHours: 50, zones: [zone(0, [0.01, 0.06, 0.13, 0], 3), zone(1, [0.01, 0.2, 0.5, 0], 9)], towns: [] } };

function world(o: { idle?: () => { why: string; until?: number } | null; present?: (row: EngineIntroRow) => boolean; store?: EvidenceStore; t?: { now: number } } = {}) {
  const t = o.t ?? { now: 1_000_000 };
  const timers: { at: number; fn: () => void; id: number }[] = [];
  let id = 0;
  const store = o.store ?? createMemoryStore();
  const record: EvidenceRecord = createRecord({ store, now: () => t.now, sessionId: "wp-unit" });
  if (o.store === undefined) record.setRung("a2p3");
  const presented: { row: EngineIntroRow; key: string; point?: string }[] = [];
  const source = createEngineIntroSource({
    rows: ROWS,
    pageOrder: ORDER,
    reader: wildfireIntroReader,
    startAnchor: "start-button",
    record,
    lifecycle: wildfireRunLifecycle,
    engineIdle: o.idle ?? (() => null),
    runOpen: (es) => {
      const tr = wildfireRunLifecycle.create();
      for (const e of es) if (e.kind === "student-event") tr.observe(e.name, e.data, e.seq);
      return tr.openSeq !== null;
    },
    present: (row, key, point) => {
      presented.push({ row, key, ...(point !== undefined ? { point } : {}) });
      return o.present?.(row) ?? true;
    },
    holdMs: 10_000,
    now: () => t.now,
    schedule: (fn, ms) => {
      const me = id++;
      timers.push({ at: t.now + ms, fn, id: me });
      return () => {
        const i = timers.findIndex((x) => x.id === me);
        if (i >= 0) timers.splice(i, 1);
      };
    },
  });
  const advance = (ms: number) => {
    const end = t.now + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      const next = timers[0];
      if (!next || next.at > end) break;
      timers.shift();
      t.now = next.at;
      next.fn();
    }
    t.now = end;
  };
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: t.now });
  const run = (d2 = "Medium Drought") => {
    if (record.entries().some((e) => e.kind === "student-event" && e.name === "SimulationStarted")) ev("SimulationRestarted");
    const s = ev("SimulationStarted", START(d2))!.seq;
    advance(30_000);
    ev("SimulationEnded", END);
    return s;
  };
  const save = (startedSeq: number, page = "a2p3") => record.append({ kind: "saved", item: `run:wp-unit:${startedSeq}`, itemKind: "run", sessionId: "wp-unit", startedSeq, pausedSeq: null, page, pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  return { t, record, store, source, presented, advance, ev, run, save };
}

describe("plan 030 WP: the intro schedule on an engine's page", () => {
  // Plan 031 iteration 3, I3-F2 (named edits in this block): the nudge at run 1's close is the save point (never the runs
  // point at Start). Was: R-intro-runs at "start-button" after run 1, the save point after a supporting run 2.
  it("I3-F2: delivers the save point at run 1's close at once when the engine is idle; holds the engine for the hold", () => {
    const w = world();
    w.run();
    w.advance(0);
    expect(w.presented).toMatchObject([{ row: "R-intro-save", key: expect.stringMatching(/^R-intro-save:\d+$/) }]);
    expect(w.source.holding()).toBe(true);
    w.advance(10_000);
    expect(w.source.holding()).toBe(false);
  });

  it("waits for the engine: an open episode with no known end (polled), then its quiet interval (until)", () => {
    let state: { why: string; until?: number } | null = { why: "an engine episode is open" };
    const w = world({ idle: () => state });
    w.run();
    w.advance(5_000);
    expect(w.presented).toEqual([]);
    state = { why: "the engine's quiet interval", until: w.t.now + 20_000 };
    w.advance(19_000);
    expect(w.presented).toEqual([]);
    state = null;
    w.advance(2_000);
    expect(w.presented.map((p) => p.row)).toEqual(["R-intro-save"]);
  });

  it("run 2 supports ST-W-001 (a true sign of IW-6): the save point; dropped by a Start; dropped by a save", () => {
    const w = world({ idle: () => ({ why: "busy" }) });
    w.run();
    w.run();
    // Run 1's runs point was dropped at run 2's Start (the engine busy all along); run 2's close raises the save point.
    expect(w.source.pending().map((p) => p.row)).toEqual(["R-intro-save"]);
    w.ev("SimulationRestarted");
    w.ev("SimulationStarted", START());
    expect(w.source.pending()).toEqual([]);
    expect(w.source.decisions().map((d) => `${d.row} ${d.outcome}: ${d.why}`)).toEqual(["R-intro-save dropped: the student started a run", "R-intro-save dropped: the student started a run"]);
    const v = world({ idle: () => ({ why: "busy" }) });
    v.run();
    const s2 = v.run();
    v.save(s2);
    expect(v.source.decisions().map((d) => `${d.row} ${d.outcome}: ${d.why}`)).toContain("R-intro-save dropped: the student saved a run of the page");
    // Gone from what is pending (the save raised the triad in its place).
    expect(v.source.pending().map((p) => p.row)).toEqual(["R-intro-triad"]);
  });

  it("a save raises the triad; it waits while a run is open, then is presented; a page change drops what is pending", () => {
    const w = world();
    w.run();
    w.advance(20_000);
    const s2 = w.run();
    w.advance(20_000);
    w.ev("SimulationRestarted");
    w.ev("SimulationStarted", START());
    w.save(s2);
    w.advance(5_000);
    expect(w.presented.map((p) => p.row)).toEqual(["R-intro-save", "R-intro-save"]);
    expect(w.source.pending().map((p) => p.row)).toEqual(["R-intro-triad"]);
    w.ev("SimulationEnded", END);
    w.advance(1_000);
    expect(w.presented.map((p) => p.row)).toEqual(["R-intro-save", "R-intro-save", "R-intro-triad"]);
    // A page change drops a pending row.
    const v = world({ idle: () => ({ why: "busy" }) });
    v.run();
    v.record.setRung("a2p4");
    expect(v.source.pending()).toEqual([]);
    expect(v.source.decisions().at(-1)).toMatchObject({ row: "R-intro-save", outcome: "dropped", why: "the page changed" });
  });

  it("nothing on a page with no intro row (a2p4)", () => {
    const w = world();
    w.record.setRung("a2p4");
    w.run();
    w.run();
    w.save(w.record.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!.seq, "a2p4");
    w.advance(60_000);
    expect(w.presented).toEqual([]);
    expect(w.source.decisions()).toEqual([]);
  });

  it("a load with a save of the page and no intro triad shown: the triad is raised at the mount (owed on a later visit)", () => {
    const t = { now: 1_000_000 };
    const first = world({ idle: () => ({ why: "busy" }), t });
    first.run();
    const s2 = first.run();
    first.save(s2);
    first.source.dispose();
    first.record.append({ kind: "session", sessionId: "wp-unit-2" } as never);
    const again = world({ store: first.store, t });
    expect(again.source.pending().map((p) => p.row)).toEqual(["R-intro-triad"]);
    again.advance(1_000);
    expect(again.presented.map((p) => p.row)).toEqual(["R-intro-triad"]);
  });
});

describe("plan 030 WP: engine/facts/statements.ts, BR3-budget = follow", () => {
  it("a posing whose support is an intro row's is not the visit's one posing; it still counts as posed", () => {
    const w = world();
    const sup = w.record.append({ kind: "support", intent: "compare", target: "ST-W-001", ladderRung: 6, source: "rules", presenter: "sibling", decisionKey: "intro:IW-6:run:u:1" } as never);
    const shown = w.record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "chick", idea: "ST-W-001", text: "x" }], layout: "stagger" } } as never);
    w.record.append({ kind: "statement", statementId: "ST-W-001", presenter: "sibling", sibling: "chick", words: "x", response: null, supportSeq: sup.seq, shownSeq: shown.seq } as never);
    const s = statementSignals(w.record.entries() as readonly EvidenceEntry[], "a2p3");
    expect(s.posedThisVisitSeq).toBeNull();
    expect(s.posed).toEqual(["ST-W-001"]);
    const other = w.record.append({ kind: "support", intent: "rival", target: "ST-W-003", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: "statement:2" } as never);
    const posing = w.record.append({ kind: "statement", statementId: "ST-W-003", presenter: "activity", words: "y", response: null, supportSeq: other.seq } as never);
    expect(statementSignals(w.record.entries() as readonly EvidenceEntry[], "a2p3").posedThisVisitSeq).toBe(posing.seq);
  });
});
