// Plan 030 WA: the arc's schedule on an engine's page (./engine-arc.ts), pure, on a REAL record with a fake clock and a
// stand-in engine state and presenter. Each case is one rule of the schedule: raised at a run's close (completed or
// cut); it waits for the engine and for another held point, and holds the engine while its point is held; never during a
// run; the drops (a Start, a page change, the page written on); a refusal is final. The last case runs the REAL shared
// raiser with wildfire's reader and stages (a2p4: ST-W-006 answered citing a calm run, a 20 mph run's close).
// Plan 031 unit M (M2, named edits; the owner's "Retire the nudge"): R-adapt is retired. Removed cases: "R-adapt dropped
// when the student adapts its statement first", "of two R-adapt points one close raised ...", "the statement row waits
// ... (EA-adapt-card-hold = wait)". Changed: the refusal case is R-author's; the real raiser's a2p4 case now raises
// NOTHING (was: R-adapt naming ST-W-006).
import { WILDFIRE_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { planTestClaim } from "../../evidence/claims";
import { wildfireRunLifecycle } from "../../sims/wildfire-model/run-lifecycle";
import { wildfireArcReading } from "../../sims/wildfire-model/facts/arc-reader";
import { createArcRaiser, type ArcRaiser } from "./arc-situations";
import { createEngineArcSource, type EngineArcRow } from "./engine-arc";
import type { FloodCandidate } from "./flood-situations";
import type { IntroClose } from "./intro-situations";

const START = (mph = 0) => ({
  zones: [
    { terrainType: "Plains", vegetation: "Shrub", droughtLevel: "Mild Drought" },
    { terrainType: "Plains", vegetation: "Shrub", droughtLevel: "Mild Drought" },
  ],
  zonesCount: 2,
  sparks: [
    { x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3, 1, 2] },
    { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2, 1, -1] },
  ],
  heightmapMaxElevation: 20000,
  tpiMarginFraction: 0.02,
  windSpeed: mph / 5,
  windDirection: 0,
  wind: { speed: mph / 5, direction: 0, scaleFactor: 0.2 },
});
const zone = (zoneIndex: number, burnRates: number[], pct: number) => ({ zoneIndex, burnPercentage: pct, burnedAcres: pct * 1100, burnRates, maxBurnRate: Math.max(...burnRates), timeOfMaxBurnRate: 2 });
const END = (k = 1) => ({ reason: "ByItself", outcome: { durationMinutes: 3000, durationHours: 50, zones: [zone(0, [0.01 * k, 0.06 * k, 0.13 * k, 0], 3 * k), zone(1, [0.01 * k, 0.07 * k, 0.12 * k, 0], 3 * k)], towns: [] } });

// A stand-in raiser: at each close, the candidates `script` gives for it.
const stub = (script: (close: IntroClose, e: EvidenceEntry) => readonly { row: EngineArcRow; claim?: string }[]): ArcRaiser => ({
  observe(e, closes) {
    return closes.flatMap((c) =>
      script(c, e).map(
        (x): FloodCandidate => ({ row: x.row, situation: "AU", folded: null, move: "", claim: x.claim ?? null, page: c.page, triggerSeq: e.seq, at: e.at, card: false, check: "reach", moment: null, points: ["page:words"], signPair: null }),
      ),
    );
  },
});

function world(o: { raiser?: ArcRaiser; idle?: () => { why: string; until?: number } | null; other?: () => boolean; present?: (row: EngineArcRow) => boolean; page?: string; runOpen?: () => boolean } = {}) {
  const t = { now: 1_000_000 };
  const timers: { at: number; fn: () => void; id: number }[] = [];
  let id = 0;
  const record: EvidenceRecord = createRecord({ store: createMemoryStore(), now: () => t.now, sessionId: "wa-unit" });
  record.setRung(o.page ?? "a2p5");
  const presented: { row: EngineArcRow; key: string; anchor: string; at: number }[] = [];
  const source = createEngineArcSource({
    raiser: o.raiser ?? stub(() => [{ row: "R-author" }]),
    record,
    lifecycle: wildfireRunLifecycle,
    engineIdle: o.idle ?? (() => null),
    ...(o.other ? { otherHolding: o.other } : {}),
    runOpen: (es) => {
      if (o.runOpen) return o.runOpen();
      const tr = wildfireRunLifecycle.create();
      for (const e of es) if (e.kind === "student-event") tr.observe(e.name, e.data, e.seq);
      return tr.openSeq !== null;
    },
    present: (row, key, anchor) => {
      presented.push({ row, key, anchor, at: t.now });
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
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: t.now })!;
  const start = (mph = 0) => {
    if (record.entries().some((e) => e.kind === "student-event" && e.name === "SimulationStarted")) ev("SimulationRestarted");
    return ev("SimulationStarted", START(mph)).seq;
  };
  const run = (mph = 0, k = 1) => {
    const s = start(mph);
    advance(30_000);
    const end = ev("SimulationEnded", END(k));
    return { s, end: end.seq };
  };
  const outcomes = () => source.decisions().map((d) => `${d.row} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  return { t, record, source, presented, advance, ev, start, run, outcomes };
}

describe("plan 030 WA: the arc's schedule on the engine's page", () => {
  it("raised at a run's close and made at once when the engine is idle; held 10 s (the engine's busy); once made, not again", () => {
    const w = world();
    const { end } = w.run();
    expect(w.source.pending()).toEqual([{ row: "R-author", decisionKey: `R-author:${end}` }]);
    w.advance(0);
    expect(w.presented).toEqual([{ row: "R-author", key: `R-author:${end}`, anchor: "page:words", at: w.t.now }]);
    expect(w.outcomes()).toEqual(["R-author delivered"]);
    expect(w.source.holding()).toBe(true);
    w.advance(9_999);
    expect(w.source.holding()).toBe(true);
    w.advance(1);
    expect(w.source.holding()).toBe(false);
    expect(w.presented).toHaveLength(1);
  });

  it("a cut run (Restart while it runs) closes it too", () => {
    const w = world();
    w.start();
    w.advance(5_000);
    w.ev("SimulationRestarted");
    w.advance(0);
    expect(w.outcomes()).toEqual(["R-author delivered"]);
  });

  it("waits while the engine is busy (until it says when), and while another point of the page is held", () => {
    const busyUntil = 1_000_000 + 30_000 + 4_000;
    const w = world({ idle: () => (w.t.now < busyUntil ? { why: "an engine episode is open", until: busyUntil } : null) });
    w.run();
    w.advance(3_000);
    expect(w.presented).toEqual([]);
    w.advance(1_000);
    expect(w.presented.map((p) => p.row)).toEqual(["R-author"]);
    let other = true;
    const v = world({ other: () => other });
    v.run();
    v.advance(5_000);
    expect(v.presented).toEqual([]);
    other = false;
    v.advance(1_000);
    expect(v.presented.map((p) => p.row)).toEqual(["R-author"]);
  });

  it("never during a run: a point found due while a run is open is dropped, not made", () => {
    let open = false;
    const busy = { on: true };
    const w = world({ idle: () => (busy.on ? { why: "busy" } : null), runOpen: () => open });
    w.run();
    open = true;
    busy.on = false;
    w.advance(2_000);
    expect(w.presented).toEqual([]);
    expect(w.outcomes()).toEqual(["R-author dropped: a run is open"]);
  });

  it("dropped when the student starts a run before it is made (never during a run), and at a page change", () => {
    const w = world({ idle: () => ({ why: "an engine episode is open" }) });
    w.run();
    w.start();
    expect(w.outcomes()).toEqual(["R-author dropped: the student started a run"]);
    w.ev("SimulationEnded", END());
    w.record.setRung("a2p4");
    expect(w.outcomes()).toEqual(["R-author dropped: the student started a run", "R-author dropped: the page changed"]);
    w.advance(60_000);
    expect(w.presented).toEqual([]);
  });

  it("R-author dropped when the student writes on the page first", () => {
    const busy = { on: true };
    const w = world({ idle: () => (busy.on ? { why: "busy" } : null), raiser: stub(() => [{ row: "R-author" }]), page: "a2p4" });
    const posing = w.record.append({ kind: "statement", statementId: "ST-W-006", presenter: "activity", words: "w", response: null, supportSeq: null } as never);
    w.record.append({ kind: "statement", statementId: "ST-W-006", posedSeq: posing.seq, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null } as never);
    w.run();
    expect(w.source.pending().map((p) => p.row)).toEqual(["R-author"]);
    w.record.append(planTestClaim(w.record.entries(), { text: "my words", from: "ST-W-006" })! as never);
    expect(w.outcomes()).toEqual(["R-author dropped: the student wrote on the page"]);
    busy.on = false;
    w.advance(5_000);
    expect(w.presented).toEqual([]);
  });

  it("a refusal is final (not retried)", () => {
    const w = world({ present: () => false });
    w.run();
    w.advance(0);
    expect(w.outcomes()).toEqual(["R-author refused"]);
    w.advance(60_000);
    expect(w.presented).toHaveLength(1);
  });

  it("the REAL shared raiser with wildfire's reader and stages: a2p4, ST-W-006 answered citing a calm run; a 20 mph run's close -> nothing (plan 031 M2: R-adapt retired); a calm run's close -> nothing; a2p3 (stage 1) -> nothing", () => {
    const raiser = () => createArcRaiser({ pageOrder: ["a2p3", "a2p4", "a2p5"], stages: { introPages: 1, adaptUntilPage: 2 }, reader: wildfireArcReading });
    expect(WILDFIRE_STATEMENTS.some((s) => s.id === "ST-W-006" && s.pages.includes("a2p4"))).toBe(true);
    const answer = (w: ReturnType<typeof world>) => {
      const posing = w.record.append({ kind: "statement", statementId: "ST-W-006", presenter: "activity", words: "w", response: null, supportSeq: null } as never);
      w.record.append({ kind: "statement", statementId: "ST-W-006", posedSeq: posing.seq, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null } as never);
    };
    const windy = world({ raiser: raiser(), page: "a2p4" });
    windy.run(0, 1);
    answer(windy);
    windy.run(20, 4);
    windy.advance(0);
    expect(windy.presented).toEqual([]);
    const calm = world({ raiser: raiser(), page: "a2p4" });
    calm.run(0, 1);
    answer(calm);
    calm.run(0, 1);
    calm.advance(0);
    expect(calm.presented).toEqual([]);
    const intro = world({ raiser: raiser(), page: "a2p3" });
    intro.run();
    intro.advance(0);
    expect(intro.presented).toEqual([]);
  });
});
