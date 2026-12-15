// Plan 031 unit M (M1; docs/completion/031-M.md): "Change my mind"'s schedule on an engine's page
// (./engine-counterclaims.ts), pure, on a REAL wildfire record (wildfire's run lifecycle) with a fake clock, a stand-in
// raiser (one counterclaim at each run's close) and a stand-in session. Each case is one of flood's counterclaim limits
// as restated there: after the quiet interval; after the visit's last card; one per visit; never during a run; dropped by
// an answer first, by a card naming it, at a page change; waits for the engine and another held point; a refusal is final.
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { wildfireRunLifecycle } from "../../sims/wildfire-model/run-lifecycle";
import type { CounterclaimRaiser } from "./counterclaims";
import { createEngineCounterclaimSource } from "./engine-counterclaims";
import type { FloodCandidate } from "./flood-situations";

const START = {
  zones: [
    { terrainType: "Plains", vegetation: "Shrub", droughtLevel: "Mild Drought" },
    { terrainType: "Plains", vegetation: "Shrub", droughtLevel: "Mild Drought" },
  ],
  zonesCount: 2,
  sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3, 1, 2] }],
  heightmapMaxElevation: 20000,
  tpiMarginFraction: 0.02,
  windSpeed: 0,
  windDirection: 0,
  wind: { speed: 0, direction: 0, scaleFactor: 0.2 },
};
const END = { reason: "ByItself", outcome: { durationMinutes: 3000, durationHours: 50, zones: [], towns: [] } };

// A stand-in raiser: at each close, one counterclaim per name in `claims`.
const stub = (claims: readonly string[]): CounterclaimRaiser => ({
  observe(e, closes) {
    return closes.flatMap((c) =>
      claims.map((claim): FloodCandidate => ({ row: "R-prove", situation: "PW", folded: null, move: "pose:counterclaim", claim, page: c.page, triggerSeq: e.seq, at: e.at, card: false, check: "moment", moment: { claim }, points: [], signPair: null })),
    );
  },
});

function world(o: { claims?: readonly string[]; idle?: () => { why: string; until?: number } | null; other?: () => boolean; present?: (claim: string) => boolean } = {}) {
  const t = { now: 1_000_000 };
  const timers: { at: number; fn: () => void; id: number }[] = [];
  let id = 0;
  const record: EvidenceRecord = createRecord({ store: createMemoryStore(), now: () => t.now, sessionId: "cc-engine" });
  record.setRung("a2p5");
  const presented: { claim: string; key: string; at: number }[] = [];
  const source = createEngineCounterclaimSource({
    raiser: stub(o.claims ?? ["ST-W-012"]),
    record,
    lifecycle: wildfireRunLifecycle,
    engineIdle: o.idle ?? (() => null),
    ...(o.other ? { otherHolding: o.other } : {}),
    runOpen: (es) => {
      const tr = wildfireRunLifecycle.create();
      for (const e of es) if (e.kind === "student-event") tr.observe(e.name, e.data, e.seq);
      return tr.openSeq !== null;
    },
    present: (claim, key) => {
      presented.push({ claim, key, at: t.now });
      return o.present?.(claim) ?? true;
    },
    quietMs: 20_000,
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
  const run = () => {
    if (record.entries().some((e) => e.kind === "student-event" && e.name === "SimulationStarted")) ev("SimulationRestarted");
    ev("SimulationStarted", START);
    advance(30_000);
    return ev("SimulationEnded", END).seq;
  };
  const outcomes = () => source.decisions().map((d) => `${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  const posing = (statementId: string, supportSeq: number | null = null): EvidenceEntry => record.append({ kind: "statement", statementId, presenter: "activity", words: "w", response: null, supportSeq } as never);
  return { t, record, source, presented, advance, ev, run, outcomes, posing };
}

describe("plan 031 M1: Change my mind's schedule on the engine's page", () => {
  it("raised at a run's close; posed only after the quiet interval (20 s after the student's last act), with key R-prove:<close>:<claim>", () => {
    const w = world();
    const close = w.run();
    // This test record has no vocabulary, so its every stream event is the student's: the run's end is the last act.
    w.advance(19_999);
    expect(w.presented).toEqual([]);
    w.advance(1);
    expect(w.presented).toEqual([{ claim: "ST-W-012", key: `R-prove:${close}:ST-W-012`, at: w.t.now }]);
    expect(w.outcomes()).toEqual(["ST-W-012 delivered"]);
  });

  it("waits for the quiet interval after a later student act", () => {
    const w = world();
    w.run();
    w.ev("ZoneUpdated", {});
    w.advance(19_000);
    expect(w.presented).toEqual([]);
    w.advance(1_000);
    expect(w.presented.map((p) => p.claim)).toEqual(["ST-W-012"]);
  });

  it("waits a quiet interval after the visit's last statement card (the card goes first)", () => {
    const w = world();
    w.run();
    w.posing("ST-W-011");
    w.advance(10_000);
    expect(w.presented).toEqual([]);
    w.advance(10_000);
    expect(w.presented.map((p) => p.claim)).toEqual(["ST-W-012"]);
  });

  it("one per visit: a second counterclaim raised at the same close is suppressed; the next visit may have one", () => {
    const w = world({ claims: ["ST-W-012", "ST-W-013"] });
    w.run();
    w.advance(20_000);
    expect(w.outcomes()).toEqual(["ST-W-012 delivered", "ST-W-013 suppressed: budget: one counterclaim already this visit"]);
    w.record.setRung("a2p5");
    w.run();
    w.advance(20_000);
    expect(w.outcomes().slice(2)).toEqual(["ST-W-012 delivered", "ST-W-013 suppressed: budget: one counterclaim already this visit"]);
  });

  it("never during a run: a run started before it is due makes it wait for that run's close", () => {
    const until = 1_000_000 + 30_000 + 25_000;
    const w = world({ idle: () => (w.t.now < until ? { why: "busy", until } : null) });
    w.run();
    w.ev("SimulationRestarted");
    w.ev("SimulationStarted", START);
    w.advance(60_000);
    expect(w.presented).toEqual([]);
    w.ev("SimulationEnded", END);
    w.advance(25_000);
    expect(w.presented.map((p) => p.claim)).toEqual(["ST-W-012"]);
  });

  it("suppressed by an answer to it first, by a card naming it on the visit, and at a page change", () => {
    const a = world({ idle: () => ({ why: "busy" }) });
    a.run();
    const p = a.posing("ST-W-012");
    a.record.append({ kind: "statement", statementId: "ST-W-012", posedSeq: p.seq, response: "wonder", evidence: [], prediction: null, assistance: "unaided", supportSeq: null } as never);
    expect(a.outcomes()).toEqual(["ST-W-012 suppressed: answered unaided first"]);
    const b = world();
    b.run();
    b.posing("ST-W-012");
    b.advance(0);
    expect(b.outcomes()).toEqual(["ST-W-012 suppressed: a card for the same claim this visit"]);
    const c = world({ idle: () => ({ why: "busy" }) });
    c.run();
    c.record.setRung("a2p4");
    expect(c.outcomes()).toEqual(["ST-W-012 suppressed: no quiet moment before the student left"]);
  });

  it("waits while the engine is busy and while another point of the page is held; a refusal is final", () => {
    let busy = true;
    const w = world({ idle: () => (busy ? { why: "an engine episode is open" } : null) });
    w.run();
    w.advance(25_000);
    expect(w.presented).toEqual([]);
    busy = false;
    w.advance(1_000);
    expect(w.presented).toHaveLength(1);
    let held = true;
    const v = world({ other: () => held });
    v.run();
    v.advance(23_000);
    expect(v.presented).toEqual([]);
    held = false;
    v.advance(1_000);
    expect(v.presented).toHaveLength(1);
    const r = world({ present: () => false });
    r.run();
    r.advance(60_000);
    expect(r.outcomes()).toEqual(["ST-W-012 refused"]);
    expect(r.presented).toHaveLength(1);
  });
});
