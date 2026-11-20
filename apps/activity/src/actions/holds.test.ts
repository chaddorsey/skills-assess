import { describe, expect, it } from "vitest";
import type { EvidenceDraft, EvidenceEntry, HoldAction, Shield, StreamEvent } from "@hazbot/contracts";
import { createCountingShield, createHoldManager } from "./holds";

function world(shieldOverride?: Shield) {
  let t = 5_000;
  const pending: { at: number; fn: () => void }[] = [];
  const timers = {
    set(fn: () => void, ms: number) {
      const h = { at: t + ms, fn };
      pending.push(h);
      return h;
    },
    clear(h: unknown) {
      const i = pending.indexOf(h as (typeof pending)[number]);
      if (i >= 0) pending.splice(i, 1);
    },
  };
  const advance = (ms: number) => {
    const end = t + ms;
    for (;;) {
      const due = pending.filter((p) => p.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      pending.splice(pending.indexOf(due), 1);
      t = due.at;
      due.fn();
    }
    t = end;
  };
  const log: EvidenceEntry[] = [];
  const record = {
    append(draft: EvidenceDraft) {
      const entry = { seq: log.length + 1, at: t, rung: null, ...draft } as EvidenceEntry;
      log.push(entry);
      return entry;
    },
    entries: () => log,
  };
  const listeners = new Set<(e: StreamEvent) => void>();
  const stream = {
    subscribe(l: (e: StreamEvent) => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
  const emit = (name: string, data?: unknown) => {
    for (const l of [...listeners]) l({ name, data, at: t });
  };
  const shield = createCountingShield();
  const holds = createHoldManager({ shield: shieldOverride ?? shield, record, stream, now: () => t, timers });
  return { holds, shield, emit, advance, log, pending, listeners };
}

const hold = (over: Partial<HoldAction> = {}): HoldAction => ({
  type: "hold",
  presenter: "activity",
  anchor: "start-button",
  reason: "Change the setup, then run again.",
  until: "sim.setupChangedThenRun",
  maxMs: 30_000,
  ...over,
});

// Starts a hold the way the dispatcher does: shield up, then bound to a seq.
const start = (w: ReturnType<typeof world>, action: HoldAction, seq: number, owner?: string) => {
  const s = w.holds.start(action, owner);
  if (!s.ok) throw new Error(`hold refused: ${s.reason}`);
  s.bind(seq);
  return s;
};

describe("createCountingShield", () => {
  it("counts per anchor, and is blocked while the count is above zero", () => {
    const s = createCountingShield();
    expect(s.state()).toEqual({ counts: {} });
    const a = s.put({ kind: "cover", anchor: "terrain-button" });
    const b = s.put({ kind: "hold", anchor: "terrain-button", reason: "r", until: "sim.sparkPlaced", maxMs: 1 });
    expect(a).not.toBe(b);
    expect(s.state()).toEqual({ counts: { "terrain-button": 2 } });
    s.end(a, "uncovered");
    expect(s.isBlocked("terrain-button")).toBe(true);
    s.end(b, "released");
    expect(s.isBlocked("terrain-button")).toBe(false);
    expect(s.state()).toEqual({ counts: {} });
    expect(s.ended().map((e) => e.why)).toEqual(["uncovered", "released"]);
  });
  it("ending an unknown or already-ended shield changes nothing", () => {
    const s = createCountingShield();
    const a = s.put({ kind: "cover", anchor: "spark-button" });
    s.end(a, "uncovered");
    s.end(a, "uncovered");
    s.end(99, "cancelled");
    expect(s.ended()).toHaveLength(1);
  });
  it("state survives structuredClone (plain data)", () => {
    const s = createCountingShield();
    s.put({ kind: "cover", anchor: "spark-button" });
    expect(structuredClone(s.state())).toEqual(s.state());
  });
  it("an anchor is passable only when every shield on it is a passable hold", () => {
    const s = createCountingShield();
    const spec = { kind: "hold", anchor: "start-button", reason: "r", until: "sim.runStarted", maxMs: 1 } as const;
    const a = s.put(spec);
    expect(s.isPassable("start-button")).toBe(false);
    s.setPassable(a, true);
    expect(s.isPassable("start-button")).toBe(true);
    const b = s.put(spec);
    expect(s.isPassable("start-button")).toBe(false);
    s.end(b, "expired");
    const c = s.put({ kind: "cover", anchor: "start-button" });
    s.setPassable(c, true);
    expect(s.isPassable("start-button")).toBe(false);
    expect(s.isPassable("spark-button")).toBe(false);
  });
});

describe("reachability", () => {
  it("rejects a hold whose predicate needs a covered control", () => {
    const w = world();
    expect(w.holds.cover("terrain-button")).toEqual({ ok: true });
    const c = w.holds.check(hold());
    expect(c).toMatchObject({ ok: false, code: "hold-unreachable" });
    expect(w.holds.start(hold())).toMatchObject({ ok: false });
    expect(w.shield.isBlocked("start-button")).toBe(false);
    expect(w.pending).toHaveLength(0);
  });
  it("rejects a hold whose predicate needs a control another hold is holding", () => {
    const w = world();
    start(w, hold({ anchor: "spark-button", until: "sim.setupChanged" }), 1);
    expect(w.holds.check(hold({ anchor: "fireline-button", until: "sim.sparkPlaced" }))).toMatchObject({
      ok: false, code: "hold-unreachable",
    });
  });
  it("does not count the hold's own anchor as held, but does count a cover on it", () => {
    const w = world();
    expect(w.holds.check(hold())).toEqual({ ok: true });
    w.holds.cover("start-button");
    expect(w.holds.check(hold())).toMatchObject({ ok: false, code: "hold-unreachable" });
    // A hold whose predicate does not need Start may still sit on a covered Start.
    expect(w.holds.check(hold({ until: "sim.sparkPlaced" }))).toEqual({ ok: true });
  });
  it("rejects a hold that would block a control an active hold still needs", () => {
    const w = world();
    start(w, hold(), 1);
    expect(w.holds.check(hold({ anchor: "terrain-button", until: "sim.sparkPlaced" }))).toMatchObject({
      ok: false, code: "hold-unreachable",
    });
    // Once the setup change has been seen, Setup is no longer needed.
    w.emit("WindUpdated", { speed: 5 });
    expect(w.holds.check(hold({ anchor: "terrain-button", until: "sim.sparkPlaced" }))).toEqual({ ok: true });
  });
  it("refuses a cover that would strand an active hold, including on its own anchor", () => {
    const w = world();
    start(w, hold(), 1);
    expect(w.holds.cover("terrain-button")).toMatchObject({ ok: false });
    expect(w.holds.cover("start-button")).toMatchObject({ ok: false });
    expect(w.holds.cover("fireline-button")).toEqual({ ok: true });
    expect(w.holds.covered()).toEqual(["fireline-button"]);
  });
});

describe("lifecycle", () => {
  it("released by the stream: one hold-released entry, shield down, timer cleared", async () => {
    const w = world();
    const s = start(w, hold(), 7);
    expect(w.holds.active()).toMatchObject([
      { holdSeq: 7, anchor: "start-button", until: "sim.setupChangedThenRun", startedAt: 5_000, expiresAt: 35_000 },
    ]);
    w.emit("SimulationStarted");
    expect(w.log).toEqual([]);
    w.emit("ZonesCountChanged", { count: 3 });
    w.emit("SimulationStarted");
    expect(w.log).toMatchObject([
      { kind: "hold-released", holdSeq: 7, anchor: "start-button", until: "sim.setupChangedThenRun" },
    ]);
    expect(w.shield.state().counts).toEqual({});
    expect(w.pending).toHaveLength(0);
    expect(w.holds.active()).toEqual([]);
    await expect(s.ended).resolves.toBe("released");
  });
  it("expired at its maximum: one hold-expired entry and never a released one", async () => {
    const w = world();
    const s = start(w, hold(), 3);
    w.advance(29_999);
    expect(w.log).toEqual([]);
    w.advance(1);
    expect(w.log).toMatchObject([{ kind: "hold-expired", holdSeq: 3, anchor: "start-button", maxMs: 30_000, at: 35_000 }]);
    w.emit("ZoneUpdated");
    w.emit("SimulationStarted");
    expect(w.log).toHaveLength(1);
    expect(w.shield.ended().map((e) => e.why)).toEqual(["expired"]);
    await expect(s.ended).resolves.toBe("expired");
  });
  it("a hold started mid-run until the run ends needs nothing more, so it is not passable", () => {
    const w = world();
    w.emit("SimulationStarted");
    start(w, hold({ until: "sim.runEnded" }), 1);
    expect(w.holds.active()[0]).toMatchObject({ passable: false, remaining: [] });
    w.emit("SimulationEnded", { reason: "ByItself" });
    expect(w.log).toMatchObject([{ kind: "hold-released", until: "sim.runEnded" }]);
  });
  it("a hold whose only remaining step is its own control is passable from the start", () => {
    const w = world();
    start(w, hold({ until: "sim.runStarted" }), 1);
    expect(w.holds.active()[0]).toMatchObject({ passable: true, remaining: ["start-button"] });
    expect(w.shield.isPassable("start-button")).toBe(true);
  });
  it("cancelled by owner: no hold, no shield, no timer, no evidence entry", async () => {
    const w = world();
    const mine = start(w, hold(), 1, "script-a");
    start(w, hold({ until: "sim.sparkPlaced" }), 2, "script-b");
    start(w, hold({ until: "sim.sparkPlaced" }), 3);
    expect(w.holds.cancelOwner("script-a")).toBe(1);
    await expect(mine.ended).resolves.toBe("cancelled");
    expect(w.holds.active().map((h) => h.holdSeq)).toEqual([2, 3]);
    expect(w.holds.cancelAll()).toBe(2);
    expect(w.shield.state().counts).toEqual({});
    expect(w.pending).toHaveLength(0);
    expect(w.log).toEqual([]);
  });
  it("notifies subscribers on start, passable change and end", () => {
    const w = world();
    let n = 0;
    const off = w.holds.subscribe(() => { n++; });
    start(w, hold(), 1);
    expect(n).toBe(1);
    w.emit("SimulationMouseEnter");
    expect(n).toBe(1);
    w.emit("ZoneUpdated");
    expect(n).toBe(2);
    w.emit("SimulationStarted");
    expect(n).toBe(3);
    off();
    start(w, hold(), 2);
    expect(n).toBe(3);
  });
  it("works with a Shield that has no setPassable, and survives one whose end throws", () => {
    const ends: string[] = [];
    const bare: Shield = {
      put: () => 1,
      end: (_id, why) => { ends.push(why); throw new Error("presentation failed"); },
      isBlocked: () => false,
      state: () => ({ counts: {} }),
    };
    const w = world(bare);
    start(w, hold(), 4);
    w.emit("ZoneUpdated");
    w.emit("SimulationStarted");
    expect(ends).toEqual(["released"]);
    expect(w.log).toMatchObject([{ kind: "hold-released", holdSeq: 4 }]);
  });
  it("an ending that arrives before the hold is bound is written when it is bound", () => {
    const w = world();
    const s = w.holds.start(hold({ until: "sim.sparkPlaced" }));
    if (!s.ok) throw new Error("refused");
    w.emit("SparkPlaced");
    expect(w.log).toEqual([]);
    s.bind(9);
    expect(w.log).toMatchObject([{ kind: "hold-released", holdSeq: 9 }]);
  });
  it("dispose stops reading the stream and cancels holds", () => {
    const w = world();
    start(w, hold(), 1);
    w.holds.dispose();
    expect(w.listeners.size).toBe(0);
    expect(w.shield.state().counts).toEqual({});
    expect(w.pending).toHaveLength(0);
  });
});
