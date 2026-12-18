// Plan 033, unit G2: the observer changes nothing. One scripted Wildfire world (the real engine, its ladder and
// budget, a fake clock) and one scripted Flood world (the real situations source and scheduler), each run twice from
// the same start: unobserved ("off"), and with the passive observer writing a journal ("shadow"). The native record's
// export is byte-identical, the dispatched and rejected actions are equal, and so is the number of timers set.
// Then: what the observer writes (render unknown; target-removed, never declined), what it never writes (learner
// text), and that a record with history is not backfilled.
import { describe, expect, it } from "vitest";
import type { ActionRequest, EvidenceEntry, JournalRow } from "@hazbot/contracts";
import { exportJsonl } from "../evidence/export";
import type { EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createFloodExternal } from "../engine/external/flood";
import { createFloodSituationsSource } from "../engine/external/flood-situations-source";
import { HEAVY_LONG, LiveRecord, curveSeries, prefixOf } from "../engine/external/flood-situations.testkit";
import { FAIR, FLAT_1_RESULT, fakeClock, guardNetwork, load, runFor, sparks } from "../engine/external/world.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createMemorySink, journalJsonl, journalProblem } from "./journal";
import { createObserver } from "./observe";
import { header } from "./testkit";

guardNetwork();

const CANARY = "CANARY-LEARNER-TEXT-7f3a";
const flush = () => new Promise<void>((r) => setImmediate(r));

// ---- Wildfire: the engine page -----------------------------------------------------------------------------------------
async function wildfire(observed: boolean) {
  const clock = fakeClock();
  let timersSet = 0;
  const counted = { ...clock, schedule: (fn: () => void, ms: number) => (timersSet++, clock.schedule(fn, ms)) };
  const w = load({ shared: { store: createMemoryStore(), clock: counted } });
  const sink = createMemorySink(header());
  const observer = observed ? createObserver(w.record, sink) : null;
  // The student writes an idea (learner text), sets two sparks, runs a fair test and then does nothing for a while:
  // the engine's own policy and ladder act (supports, uptakes). Then they open the graph themselves, and leave the page.
  w.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: `${CANARY} more drought, more fire`, because: CANARY, frame: null, evidence: [], ideaSource: "student" });
  sparks(w);
  await runFor(w, FAIR, FLAT_1_RESULT);
  await w.clock.advance(180_000);
  w.ev("ChartTabShown");
  await w.clock.advance(60_000);
  w.record.setRung("a2p4");
  await w.clock.advance(1_000);
  await flush();
  return { native: exportJsonl(w.record.entries()), entries: w.record.entries(), requests: w.requests, rejected: w.of("action-rejected"), timersSet, rows: sink.rows(), observer };
}

// ---- Flood: the situations page ----------------------------------------------------------------------------------------
function floodClock(start: number) {
  let now = start;
  let set = 0;
  let timers: { fn: () => void; due: number }[] = [];
  return {
    now: () => now,
    set: () => set,
    schedule(fn: () => void, ms: number) {
      set++;
      const t = { fn, due: now + ms };
      timers.push(t);
      return () => {
        timers = timers.filter((x) => x !== t);
      };
    },
    to(at: number) {
      now = Math.max(now, at);
      for (;;) {
        const due = timers.filter((t) => t.due <= now).sort((a, b) => a.due - b.due)[0];
        if (!due) break;
        timers = timers.filter((x) => x !== due);
        due.fn();
      }
    },
  };
}

async function flood(observed: boolean) {
  const r = new LiveRecord("a2p1", "g2-flood");
  const c = floodClock(r.entries().at(-1)!.at);
  const requests: ActionRequest[] = [];
  const record = r.record as EvidenceRecord;
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const sink = createMemorySink(header({ sim: "flooding-model", task: "a2p1" }));
  const observer = observed ? createObserver(record, sink) : null;
  const external = createFloodExternal({ record: r.record, dispatch, page: "a2p1", vocabulary: floodAdapter.vocabulary, switches: { "statements=1": true, family: false, "model=recorded": false }, rules: { pausedPastPeak: true } });
  createFloodSituationsSource({ record: r.record, external, schedule: c.schedule, now: c.now });
  // A run cut before its peak; twenty quiet seconds later the situations point at the time slider. Then another run.
  r.start({ storm: 3 }).cut("restart", 10, prefixOf(curveSeries(HEAVY_LONG, 337), 8));
  const cutAt = r.entries().at(-1)!.at;
  c.to(cutAt + 20_000);
  await flush();
  c.to(cutAt + 90_000);
  await flush();
  r.start({ storm: 3 }).cut("restart", 10, prefixOf(curveSeries(HEAVY_LONG, 337), 8));
  c.to(r.entries().at(-1)!.at + 60_000);
  await flush();
  return { native: exportJsonl(r.entries() as EvidenceEntry[]), requests, timersSet: c.set(), rows: sink.rows(), observer };
}

describe("off versus shadow: the observer changes nothing", () => {
  it("Wildfire: native export byte-identical; dispatched and rejected actions equal; the same number of timers set", async () => {
    const off = await wildfire(false);
    const shadow = await wildfire(true);
    expect(shadow.native).toBe(off.native);
    expect(shadow.requests).toEqual(off.requests);
    expect(shadow.rejected).toEqual(off.rejected);
    expect(shadow.timersSet).toBe(off.timersSet);
    // The scenario is not empty: the engine acted, and the observer saw it.
    expect(off.requests.length).toBeGreaterThan(0);
    expect(off.entries.filter((e) => e.kind === "support").length).toBeGreaterThan(0);
    expect(off.rows).toEqual([]);
    expect(shadow.rows.length).toBeGreaterThan(0);
    expect(journalProblem(shadow.rows)).toBeNull();
  });

  it("Flood: native export byte-identical; dispatched actions equal; the same number of timers set", async () => {
    const off = await flood(false);
    const shadow = await flood(true);
    expect(shadow.native).toBe(off.native);
    expect(shadow.requests).toEqual(off.requests);
    expect(shadow.timersSet).toBe(off.timersSet);
    expect(off.requests.length).toBeGreaterThan(0);
    expect(journalProblem(shadow.rows)).toBeNull();
  });

  it("two shadow runs give the same journal bytes", async () => {
    expect(journalJsonl((await wildfire(true)).rows)).toBe(journalJsonl((await wildfire(true)).rows));
  });
});

describe("what the observer writes", () => {
  const of = (rows: readonly JournalRow[], type: string) => rows.filter((r) => r.payload.type === type);

  it("learner text never reaches the journal: the canary is in the native record and absent from the journal", async () => {
    const shadow = await wildfire(true);
    expect(shadow.native).toContain(CANARY);
    expect(journalJsonl(shadow.rows)).not.toContain(CANARY);
    expect(JSON.stringify(shadow.rows)).not.toContain("more drought");
  });

  it("a native support with no render callback is journaled with render unknown, and names its native seq", async () => {
    const shadow = await wildfire(true);
    const supports = shadow.entries.filter((e) => e.kind === "support");
    const deliveries = of(shadow.rows, "delivery");
    expect(deliveries).toHaveLength(supports.length);
    for (const d of deliveries) {
      expect(d.payload).toMatchObject({ type: "delivery", render: "unknown" });
      expect(supports.map((s) => s.seq)).toContain((d.payload as { nativeSeq: number }).nativeSeq);
    }
    expect(of(shadow.rows, "delivery").some((d) => (d.payload as { render: string }).render === "confirmed")).toBe(false);
  });

  it("each native uptake closes its episode once, with the cause the record gives", async () => {
    const shadow = await wildfire(true);
    const uptakes = shadow.entries.filter((e) => e.kind === "uptake");
    const closures = of(shadow.rows, "closure");
    expect(closures.length).toBeGreaterThanOrEqual(uptakes.length);
    expect(new Set(closures.map((c) => c.episodeId)).size).toBe(closures.length);
    for (const c of closures) expect(["student-acted", "expired", "withdrawn", "target-removed"]).toContain((c.payload as { cause: string }).cause);
  });

  it("a page change while a support is open is target-removed, never declined", () => {
    const store = createMemoryStore();
    const clock = fakeClock();
    const w = load({ shared: { store, clock } });
    const sink = createMemorySink(header());
    const observer = createObserver(w.record, sink);
    const s = w.record.append({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 1, source: "rules", presenter: "hazbot" } as never);
    w.record.setRung("a2p4");
    observer.flush();
    const rows = sink.rows();
    expect(rows.map((r) => r.payload.type)).toEqual(["boundary", "delivery", "closure"]);
    expect(rows[2]).toMatchObject({ episodeId: `native-ep-${s.seq}`, payload: { type: "closure", cause: "target-removed" } });
    expect(JSON.stringify(rows)).not.toContain("declined");
    expect(observer.open()).toEqual([]);
  });

  it("a graph the student opens during a graph-tab support is a learner row; one the support opened is not", () => {
    const w = load({ shared: { store: createMemoryStore(), clock: fakeClock() } });
    const sink = createMemorySink(header());
    const observer = createObserver(w.record, sink);
    const s = w.record.append({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 1, source: "rules", presenter: "hazbot" } as never);
    w.record.expectEcho("ChartTabShown", s.seq, 3000);
    w.ev("ChartTabShown"); // the echo of something Hazbot did: actor hazbot
    w.ev("ChartTabHidden");
    const mine = w.ev("ChartTabShown"); // the student's own
    observer.flush();
    const learner = sink.rows().filter((r) => r.payload.type === "learner");
    expect(learner).toHaveLength(1);
    expect(learner[0]!.payload).toMatchObject({ actor: "student", relation: "on-target", seq: mine.seq });
  });

  it("a record with history is not backfilled: no support row and no render row for what happened before", () => {
    const store = createMemoryStore();
    const first = load({ shared: { store, clock: fakeClock() } });
    const old = first.record.append({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 1, source: "rules", presenter: "hazbot" } as never);
    // A reload: the same store, a new record, the observer starts now.
    const again = load({ shared: { store, clock: fakeClock() } });
    const sink = createMemorySink(header());
    const observer = createObserver(again.record, sink);
    observer.flush();
    expect(sink.rows()).toEqual([]);
    expect(observer.open()).toContain(old.seq);
    // Its uptake arrives after the reload: nothing was journaled for it, so nothing is closed.
    again.record.append({ kind: "uptake", supportSeq: old.seq, outcome: "timed-out" });
    observer.flush();
    expect(sink.rows().filter((r) => r.payload.type === "delivery" || r.payload.type === "closure")).toEqual([]);
    expect(observer.written()).toBe(0);
  });
});
