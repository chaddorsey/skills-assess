import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord } from "./record";
import type { CreateRecordOptions } from "./record";
import { createBrowserStore, createMemoryStore, openStore } from "./store";
import { upgradeEntry } from "./upgrade";

class FakeStorage implements Storage {
  private m = new Map<string, string>();
  failWrites = false;
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException("quota", "QuotaExceededError");
    this.m.set(k, v);
  }
}

const throwingStorage = (): Storage => {
  throw new DOMException("denied", "SecurityError");
};

const seqs = (r: { entries(): readonly { seq: number }[] }) => r.entries().map((e) => e.seq);
const gapFree = (s: number[]) => s.every((n, i) => n === i + 1);

describe("sequence numbers", () => {
  it("are gap-free and start at 1", () => {
    const r = createRecord({ store: createMemoryStore() });
    r.setRung("rung-1");
    r.appendStreamEvent({ name: "SparkButtonClicked", data: undefined, at: 1 });
    r.append({ kind: "action-rejected", source: "model", action: {}, code: "refused", reason: "x" });
    expect(seqs(r)[0]).toBe(1);
    expect(gapFree(seqs(r))).toBe(true);
    expect(r.entries()[0]!.kind).toBe("session");
  });

  it("stay gap-free across a simulated reload over the same browser storage", () => {
    const storage = new FakeStorage();
    const a = createRecord({ store: createBrowserStore(storage) });
    a.setRung("rung-1");
    a.appendStreamEvent({ name: "SparkButtonClicked", data: undefined, at: 1 });
    const before = a.entries().length;
    const b = createRecord({ store: createBrowserStore(storage) });
    b.appendStreamEvent({ name: "SparkButtonClicked", data: undefined, at: 2 });
    expect(b.entries().length).toBe(before + 2); // prior entries + new session + one event
    expect(gapFree(seqs(b))).toBe(true);
    expect(b.entries().filter((e) => e.kind === "session")).toHaveLength(2);
    // Rung survives the reload.
    expect(b.entries().at(-1)!.rung).toBe("rung-1");
  });

  it("each append writes one small key, never rewriting earlier ones", () => {
    const storage = new FakeStorage();
    const r = createRecord({ store: createBrowserStore(storage) });
    r.append({ kind: "rung", enteredRung: "x" });
    expect(storage.length).toBe(r.entries().length);
  });
});

describe("storage unavailable", () => {
  it("marks the session not persisted and appends still work", () => {
    const store = openStore(throwingStorage);
    expect(store.persisted).toBe(false);
    const r = createRecord({ store });
    expect(r.persisted).toBe(false);
    expect(r.entries()[0]).toMatchObject({ kind: "session", persisted: false });
    expect(() => r.appendStreamEvent({ name: "SparkPlaced", data: {}, at: 1 })).not.toThrow();
    expect(gapFree(seqs(r))).toBe(true);
  });

  it("a usable storage is marked persisted", () => {
    const r = createRecord({ store: openStore(() => new FakeStorage()) });
    expect(r.persisted).toBe(true);
    expect(r.entries()[0]).toMatchObject({ kind: "session", persisted: true });
  });

  it("storage failing mid-session degrades to memory without losing entries", () => {
    const storage = new FakeStorage();
    const r = createRecord({ store: createBrowserStore(storage) });
    r.append({ kind: "rung", enteredRung: "a" });
    storage.failWrites = true;
    expect(() => r.append({ kind: "rung", enteredRung: "b" })).not.toThrow();
    r.append({ kind: "rung", enteredRung: "c" });
    expect(r.persisted).toBe(false);
    expect(r.entries().map((e) => e.kind === "rung" && e.enteredRung)).toEqual([false, "a", "b", "c"]);
    expect(gapFree(seqs(r))).toBe(true);
  });
});

describe("export and stamping", () => {
  it("exportJsonl -> parseJsonl round-trips", () => {
    const r = createRecord({ store: createMemoryStore(), now: () => 5, sessionId: "s" });
    r.setRung("rung-1");
    r.appendStreamEvent({ name: "SimulationStarted", data: { zones: [], nested: { a: [1, 2] } }, at: 1 });
    r.append({ kind: "action-dispatched", source: "script", action: { type: "say", presenter: "hazbot", text: "hi\nthere" } });
    const text = exportJsonl(r.entries());
    expect(text.endsWith("\n")).toBe(true);
    expect(text.split("\n").length - 1).toBe(r.entries().length);
    expect(parseJsonl(text)).toEqual(JSON.parse(JSON.stringify(r.entries())));
    expect(exportJsonl(parseJsonl(text))).toBe(text);
  });

  it("entries are stamped with the current rung, and the clock", () => {
    let t = 100;
    const r = createRecord({ store: createMemoryStore(), now: () => t++ });
    const e1 = r.appendStreamEvent({ name: "A", data: undefined, at: 0 })!;
    expect(e1.rung).toBeNull();
    const rungEntry = r.setRung("rung-1");
    expect(rungEntry.rung).toBe("rung-1");
    const e2 = r.appendStreamEvent({ name: "B", data: undefined, at: 0 })!;
    expect(e2.rung).toBe("rung-1");
    r.setRung("rung-2");
    const e3 = r.append({ kind: "abandoned", startedSeq: 1 });
    expect(e3.rung).toBe("rung-2");
    expect(e3.at).toBeGreaterThan(e2.at);
  });

  it("notifies subscribers and stops after unsubscribe", () => {
    const r = createRecord({ store: createMemoryStore() });
    const seen: number[] = [];
    const off = r.subscribe((e) => seen.push(e.seq));
    r.setRung("r");
    off();
    r.setRung("s");
    expect(seen).toEqual([2]);
  });
});

// ---- Pedagogical engine plan, KE4: who did it, and under what help ------------------

type Entry = EvidenceEntry;
const studentEvents = (r: { entries(): readonly Entry[] }) =>
  r.entries().filter((e): e is Extract<Entry, { kind: "student-event" }> => e.kind === "student-event");

function clocked(extra: Partial<CreateRecordOptions> = {}) {
  const clock = { t: 10_000 };
  const record = createRecord({ store: createMemoryStore(), now: () => clock.t, sessionId: "s", ...extra });
  return { clock, record };
}

describe("attribution of stream events", () => {
  it("a stream event is the student's, unaided, by default — with the fields in a fixed order", () => {
    const { record } = clocked();
    const e = record.appendStreamEvent({ name: "ChartTabShown", data: { a: 1 }, at: 0 })!;
    expect(e).toEqual({
      seq: 2, at: 10_000, rung: null, kind: "student-event", name: "ChartTabShown", data: { a: 1 },
      actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null,
    });
    expect(Object.keys(e)).toEqual([
      "seq", "at", "rung", "kind", "name", "data", "actor", "causeSeq", "assistance", "supportSeq",
    ]);
  });

  it("an expected echo stamps the next matching event as Hazbot's, with its cause, once", () => {
    const { clock, record } = clocked();
    record.expectEcho("ChartTabShown", 7, 2_000);
    clock.t += 500;
    record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 });
    record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 });
    expect(studentEvents(record).map((e) => [e.name, e.actor, e.causeSeq])).toEqual([
      ["ChartTabShown", "hazbot", 7],
      ["ChartTabShown", "student", null],
    ]);
  });

  it("an event with another name does not use the expectation up, and is the student's", () => {
    const { record } = clocked();
    record.expectEcho("ChartTabShown", 7, 2_000);
    record.appendStreamEvent({ name: "ChartTabHidden", data: undefined, at: 0 });
    record.appendStreamEvent({ name: "SparkPlaced", data: {}, at: 0 });
    record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 });
    expect(studentEvents(record).map((e) => [e.name, e.actor, e.causeSeq])).toEqual([
      ["ChartTabHidden", "student", null],
      ["SparkPlaced", "student", null],
      ["ChartTabShown", "hazbot", 7],
    ]);
  });

  it("the window closes: at the limit the echo is Hazbot's, one millisecond later the student's", () => {
    const atLimit = clocked();
    atLimit.record.expectEcho("ChartTabShown", 7, 2_000);
    atLimit.clock.t += 2_000;
    expect(atLimit.record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({
      actor: "hazbot", causeSeq: 7,
    });

    const late = clocked();
    late.record.expectEcho("ChartTabShown", 7, 2_000);
    late.clock.t += 2_001;
    expect(late.record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({
      actor: "student", causeSeq: null,
    });
    // An expired expectation is gone for good, even if the clock is the same later.
    expect(late.record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({
      actor: "student", causeSeq: null,
    });
  });

  it("expectations for one name are used oldest first, and an expired one is skipped", () => {
    const { clock, record } = clocked();
    record.expectEcho("ChartTabShown", 3, 1_000);
    record.expectEcho("ChartTabHidden", 4, 5_000);
    record.expectEcho("ChartTabShown", 5, 5_000);
    record.expectEcho("ChartTabShown", 6, 5_000);
    clock.t += 1_500; // the first has run out
    for (const name of ["ChartTabShown", "ChartTabShown", "ChartTabHidden", "ChartTabShown"]) {
      record.appendStreamEvent({ name, data: undefined, at: 0 });
    }
    expect(studentEvents(record).map((e) => [e.name, e.actor, e.causeSeq])).toEqual([
      ["ChartTabShown", "hazbot", 5],
      ["ChartTabShown", "hazbot", 6],
      ["ChartTabHidden", "hazbot", 4],
      ["ChartTabShown", "student", null],
    ]);
  });

  it("a window that is not a positive finite number registers nothing", () => {
    const { record } = clocked();
    for (const ttl of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) record.expectEcho("ChartTabShown", 7, ttl);
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({ actor: "student" });
  });

  it("a Hazbot-caused start still opens a run for the tracker (attribution changes nothing else)", () => {
    const { record } = clocked();
    record.expectEcho("SimulationStarted", 9, 1_000);
    record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: 0 });
    record.appendStreamEvent({ name: "SimulationRestarted", data: undefined, at: 0 });
    expect(record.entries().filter((e) => e.kind === "abandoned")).toHaveLength(1);
  });
});

// The attribution-race fix (docs/completion/E11.md, "Attribution race"): the
// expectation is registered BEFORE the press (pendEcho) and bound to the
// dispatch's seq once it is written, whichever of the two comes first.
describe("pending echoes (pendEcho): attribution does not depend on arrival order", () => {
  // A clock-driven `schedule`: due callbacks run when the test says so.
  function timed() {
    const timers: { at: number; fn: () => void }[] = [];
    const c = clocked({ schedule: (fn, ms) => void timers.push({ at: c.clock.t + ms, fn }) });
    const advance = (ms: number) => {
      c.clock.t += ms;
      for (const x of timers.splice(0).sort((a, b) => a.at - b.at)) {
        if (x.at <= c.clock.t) x.fn();
        else timers.push(x);
      }
    };
    return { ...c, advance, timers };
  }
  const dispatched = (record: ReturnType<typeof clocked>["record"]) =>
    record.append({ kind: "action-dispatched", source: "rules", action: { type: "openGraph" } });

  it("echo AFTER the bind (the browser's order): Hazbot's, causeSeq = the dispatch, appended at once", () => {
    const { clock, record } = timed();
    const ticket = record.pendEcho("ChartTabShown", 2_000);
    const d = dispatched(record);
    ticket.bind(d.seq);
    clock.t += 500;
    const e = record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 });
    expect(e).toMatchObject({ seq: d.seq + 1, actor: "hazbot", causeSeq: d.seq });
  });

  it("echo BEFORE the bind: held, then appended at the bind as Hazbot's, after its cause, with later events kept in order", () => {
    const { clock, record } = timed();
    const ticket = record.pendEcho("ChartTabShown", 2_000);
    clock.t += 5;
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: { n: 1 }, at: 0 })).toBeNull();
    // Anything after it waits too, so the record keeps the arrival order.
    expect(record.appendStreamEvent({ name: "SparkPlaced", data: {}, at: 0 })).toBeNull();
    expect(studentEvents(record)).toEqual([]);
    const d = dispatched(record);
    ticket.bind(d.seq);
    expect(studentEvents(record).map((e) => [e.seq, e.name, e.actor, e.causeSeq])).toEqual([
      [d.seq + 1, "ChartTabShown", "hazbot", d.seq],
      [d.seq + 2, "SparkPlaced", "student", null],
    ]);
    // The cause's entry precedes its echo; nothing was written twice.
    expect(seqs(record)).toEqual([1, 2, 3, 4]);
    // Once released, events are appended at once again.
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({ actor: "student", causeSeq: null });
  });

  it("a bind that comes after the window, for an echo that arrived inside it, is still Hazbot's", () => {
    const { clock, record } = timed();
    const ticket = record.pendEcho("ChartTabShown", 2_000);
    clock.t += 1_999;
    record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 });
    clock.t += 500; // past the window, but no timer has fired yet
    ticket.bind(dispatched(record).seq);
    expect(studentEvents(record).map((e) => [e.actor, e.causeSeq])).toEqual([["hazbot", 2]]);
  });

  it("expiry: an unbound expectation that runs out releases its held event as the student's", () => {
    const { record, advance } = timed();
    const ticket = record.pendEcho("ChartTabShown", 2_000);
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toBeNull();
    advance(2_000);
    expect(studentEvents(record)).toEqual([]); // at the limit it still waits
    advance(1);
    expect(studentEvents(record).map((e) => [e.name, e.actor, e.causeSeq])).toEqual([["ChartTabShown", "student", null]]);
    // A bind that comes later changes nothing and stamps nothing later.
    ticket.bind(99);
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({ actor: "student", causeSeq: null });
  });

  it("expiry: a bound expectation whose echo never comes is gone after the window", () => {
    const { clock, record } = timed();
    record.pendEcho("ChartTabShown", 2_000).bind(dispatched(record).seq);
    clock.t += 2_001;
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({ actor: "student", causeSeq: null });
  });

  it("a non-matching event name neither uses the expectation up nor waits for it", () => {
    const { record } = timed();
    const ticket = record.pendEcho("ChartTabShown", 2_000);
    expect(record.appendStreamEvent({ name: "ChartTabHidden", data: undefined, at: 0 })).toMatchObject({ actor: "student", causeSeq: null });
    expect(record.appendStreamEvent({ name: "GraphDataRangeToggled", data: { showAll: true }, at: 0 })).toMatchObject({ actor: "student" });
    const d = dispatched(record);
    ticket.bind(d.seq);
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({ actor: "hazbot", causeSeq: d.seq });
  });

  it("a student press after the window is the student's; inside the window, before the echo, it would be taken as the echo", () => {
    const after = timed();
    after.record.pendEcho("GraphDataRangeToggled", 2_000).bind(dispatched(after.record).seq);
    after.clock.t += 300;
    expect(after.record.appendStreamEvent({ name: "GraphDataRangeToggled", data: { showAll: true }, at: 0 })).toMatchObject({ actor: "hazbot" });
    after.clock.t += 2_500;
    expect(after.record.appendStreamEvent({ name: "GraphDataRangeToggled", data: { showAll: false }, at: 0 })).toMatchObject({ actor: "student", causeSeq: null });

    // The documented limit: one echo is expected, and the FIRST event of that
    // name inside the window takes it. The simulation's log is in order and
    // its echo was posted during the press, so a student's press can only come
    // after the echo — unless the echo never comes, when a student press
    // inside the window is (wrongly) taken as Hazbot's.
    const lost = timed();
    lost.record.pendEcho("GraphDataRangeToggled", 2_000).bind(dispatched(lost.record).seq);
    lost.clock.t += 1_000;
    expect(lost.record.appendStreamEvent({ name: "GraphDataRangeToggled", data: { showAll: false }, at: 0 })).toMatchObject({ actor: "hazbot" });
  });

  it("close (the fence) after bind ends the expectation: a press after it, inside the backstop, is the student's", () => {
    const { clock, record } = timed();
    // The echo arrived before the fence: Hazbot's; the fence then changes nothing.
    const a = record.pendEcho("ChartTabShown", 60_000);
    const d = dispatched(record);
    a.bind(d.seq);
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({ actor: "hazbot", causeSeq: d.seq });
    a.close();
    // The echo never came: once the fence has arrived, the next event of that
    // name — a student's press 1 s later, well inside the 60 s backstop — is the student's.
    const b = record.pendEcho("GraphDataRangeToggled", 60_000);
    b.bind(dispatched(record).seq);
    b.close();
    clock.t += 1_000;
    expect(record.appendStreamEvent({ name: "GraphDataRangeToggled", data: { showAll: false }, at: 0 })).toMatchObject({ actor: "student", causeSeq: null });
  });

  it("close before bind does nothing (the fence is posted only after the bind)", () => {
    const { record } = timed();
    const t = record.pendEcho("ChartTabShown", 60_000);
    t.close();
    const d = dispatched(record);
    t.bind(d.seq);
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({ actor: "hazbot", causeSeq: d.seq });
  });

  it("cancel withdraws the expectation and releases a held event as if it had never existed", () => {
    const { record } = timed();
    const first = record.pendEcho("ChartTabShown", 2_000);
    const second = record.pendEcho("ChartTabShown", 2_000);
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toBeNull();
    first.cancel(); // nothing was pressed for the first; the event now waits on the second
    expect(studentEvents(record)).toEqual([]);
    second.cancel();
    expect(studentEvents(record).map((e) => [e.actor, e.causeSeq])).toEqual([["student", null]]);
  });

  it("a ticket bound from inside a record listener (as the dispatcher does) releases correctly", () => {
    const { record } = timed();
    const ticket = record.pendEcho("ChartTabShown", 2_000);
    record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 });
    record.subscribe((e) => {
      if (e.kind === "action-dispatched") ticket.bind(e.seq);
    });
    const d = dispatched(record);
    expect(studentEvents(record).map((e) => [e.seq, e.actor, e.causeSeq])).toEqual([[d.seq + 1, "hazbot", d.seq]]);
  });

  it("a window that is not a positive finite number registers nothing, and nothing is held", () => {
    const { record } = timed();
    for (const ttl of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) record.pendEcho("ChartTabShown", ttl);
    expect(record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 })).toMatchObject({ actor: "student" });
  });
});

describe("the assist hook", () => {
  const thinking = {
    kind: "thinking", box: "think", version: 1, previousSeq: null, text: "Dry burns faster", because: "it lit quicker",
    frame: null, evidence: [{ kind: "run", run: 1 }], ideaSource: "student",
  } as const;

  it("is called for stream events and thinking entries only, and its stamp is written", () => {
    const seen: unknown[] = [];
    const { record } = clocked({
      assist: (subject) => {
        seen.push(subject);
        return { assistance: "cued", supportSeq: 4 };
      },
    });
    record.expectEcho("ChartTabShown", 7, 1_000);
    const shown = record.appendStreamEvent({ name: "ChartTabShown", data: undefined, at: 0 });
    const thought = record.append(thinking);
    record.setRung("rung-1");
    record.append({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 2, source: "rules" });
    record.append({ kind: "uptake", supportSeq: 5, outcome: "taken" });
    record.append({
      kind: "elicitation", questionId: "q1", format: "short-question", question: "What were you trying to find out?",
      response: null, assistance: "prompted-neutral", supportSeq: 5,
    });
    expect(shown).toMatchObject({ actor: "hazbot", causeSeq: 7, assistance: "cued", supportSeq: 4 });
    expect(thought).toMatchObject({ ...thinking, assistance: "cued", supportSeq: 4 });
    // The hook saw exactly the two, complete but for their stamps, with the actor already decided.
    expect(seen).toEqual([
      { kind: "student-event", name: "ChartTabShown", data: undefined, actor: "hazbot", causeSeq: 7 },
      // Changed by Unit E7: the record fills `kept` (plan amendment 19) before the hook sees the entry.
      { ...thinking, kept: false },
    ]);
    expect(record.entries().at(-1)).toMatchObject({ kind: "elicitation", assistance: "prompted-neutral", supportSeq: 5 });
    expect(record.entries().find((e) => e.kind === "support")).toMatchObject({ rung: "rung-1", ladderRung: 2 });
  });

  it("defaults to unaided / null when absent, and when it throws", () => {
    const plain = clocked();
    expect(plain.record.append(thinking)).toMatchObject({ assistance: "unaided", supportSeq: null });
    const broken = clocked({
      assist: () => {
        throw new Error("boom");
      },
    });
    expect(broken.record.appendStreamEvent({ name: "A", data: undefined, at: 0 })).toMatchObject({
      assistance: "unaided", supportSeq: null,
    });
    expect(broken.record.append(thinking)).toMatchObject({ assistance: "unaided", supportSeq: null });
  });

  it("a stamp given in the draft is kept, and the hook is not asked", () => {
    let calls = 0;
    const { record } = clocked({
      assist: () => {
        calls++;
        return { assistance: "told", supportSeq: 99 };
      },
    });
    const e = record.append({ ...thinking, assistance: "revealed", supportSeq: 3 });
    expect(e).toMatchObject({ assistance: "revealed", supportSeq: 3 });
    const activity = record.append({ kind: "student-event", name: "X", data: null, actor: "activity", assistance: "unaided", supportSeq: null });
    expect(activity).toMatchObject({ actor: "activity", causeSeq: null, assistance: "unaided", supportSeq: null });
    expect(calls).toBe(0);
  });

  it("the new entry kinds survive export and parse unchanged", () => {
    const { record } = clocked();
    record.append(thinking);
    record.append({ kind: "support", intent: "elicit", target: "thinking-box", ladderRung: 0, source: "rules" });
    record.append({
      kind: "elicitation", questionId: "q1", format: "short-question", question: "Why?",
      response: { choice: null, text: "to see" }, assistance: "prompted-neutral", supportSeq: 3,
    });
    record.append({ kind: "uptake", supportSeq: 3, outcome: "timed-out" });
    const text = exportJsonl(record.entries());
    expect(parseJsonl(text)).toEqual(record.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
  });
});

describe("records written before KE4 still load", () => {
  // Exactly what the record wrote before the four fields existed.
  const OLD = [
    { seq: 1, at: 1, rung: null, kind: "session", sessionId: "old", persisted: true },
    { seq: 2, at: 2, rung: "rung-1", kind: "rung", enteredRung: "rung-1" },
    { seq: 3, at: 3, rung: "rung-1", kind: "student-event", name: "SparkButtonClicked" },
    { seq: 4, at: 4, rung: "rung-1", kind: "student-event", name: "SimulationStarted", data: { zones: [] } },
    { seq: 5, at: 5, rung: "rung-1", kind: "action-dispatched", source: "script", action: { type: "goHome" } },
  ];
  const NEW_FIELDS = { actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null };

  it("from browser storage: missing fields read as student / unaided / null, storage not rewritten", () => {
    const storage = new FakeStorage();
    for (const e of OLD) storage.setItem(`hazbot.evidence.v1.${String(e.seq).padStart(10, "0")}`, JSON.stringify(e));
    const before = JSON.stringify([...Array(storage.length).keys()].map((i) => storage.getItem(storage.key(i)!)));
    const r = createRecord({ store: createBrowserStore(storage), sessionId: "new" });
    expect(r.entries().slice(0, 5)).toEqual([
      OLD[0],
      OLD[1],
      { ...OLD[2], ...NEW_FIELDS },
      { ...OLD[3], ...NEW_FIELDS },
      OLD[4],
    ]);
    // The sequence continues, the rung survives, and the open run is still known.
    expect(r.entries()[5]).toMatchObject({ seq: 6, kind: "session", sessionId: "new" });
    r.appendStreamEvent({ name: "SimulationRestarted", data: undefined, at: 0 });
    expect(r.entries().at(-1)).toMatchObject({ seq: 8, kind: "abandoned", startedSeq: 4, rung: "rung-1" });
    // The five old keys hold their old bytes.
    const after = JSON.stringify(OLD.map((e) => storage.getItem(`hazbot.evidence.v1.${String(e.seq).padStart(10, "0")}`)));
    expect(after).toBe(JSON.stringify(OLD.map((e) => JSON.stringify(e))));
    expect(before).toBe(after);
  });

  it("from JSONL: parse upgrades, and the upgraded export is stable", () => {
    const oldText = OLD.map((e) => JSON.stringify(e) + "\n").join("");
    const parsed = parseJsonl(oldText);
    expect(parsed[2]).toEqual({ ...OLD[2], ...NEW_FIELDS });
    expect(parsed[0]).toEqual(OLD[0]);
    const upgraded = exportJsonl(parsed);
    expect(upgraded).not.toBe(oldText);
    expect(exportJsonl(parseJsonl(upgraded))).toBe(upgraded);
    // Only the stream events grew, and only by the four fields at the end.
    const suffix = ',"actor":"student","causeSeq":null,"assistance":"unaided","supportSeq":null}';
    expect(upgraded.split("\n")[2]).toBe(JSON.stringify(OLD[2]).slice(0, -1) + suffix);
    expect(upgraded.split("\n")[4]).toBe(JSON.stringify(OLD[4]));
  });

  // Unit E7 (plan amendment 19): `kept` on thinking entries.
  it("a thinking entry stored before Unit E7 is read as kept: false; a draft without it is written kept: false", () => {
    const old = { seq: 3, at: 1, rung: "a2p3", kind: "thinking", box: "think", version: 1, previousSeq: null, text: "t", because: "", frame: null, evidence: [], ideaSource: "student", assistance: "unaided", supportSeq: null };
    expect(upgradeEntry(old as never)).toEqual({ ...old, kept: false });
    const now = { ...old, kept: true };
    expect(upgradeEntry(now as never)).toBe(now);
    const reloaded = createRecord({ store: createMemoryStore([old as never]) });
    expect(reloaded.entries()[0]).toMatchObject({ kind: "thinking", kept: false });
    const written = reloaded.append({ kind: "thinking", box: "think", version: 2, previousSeq: 3, text: "t", because: "", frame: null, evidence: [], ideaSource: "student" });
    expect(written).toMatchObject({ kept: false });
    expect(Object.keys(written).slice(-3)).toEqual(["kept", "assistance", "supportSeq"]);
    expect(reloaded.append({ kind: "thinking", box: "think", version: 3, previousSeq: written.seq, text: "t", because: "", frame: null, evidence: [], ideaSource: "student", kept: true })).toMatchObject({ kept: true });
  });

  it("upgradeEntry keeps what is present and returns an up-to-date entry as the same object", () => {
    const hazbot = { seq: 9, at: 9, rung: null, kind: "student-event", name: "ChartTabShown", data: null, actor: "hazbot", causeSeq: 8, assistance: "revealed", supportSeq: 7 } as const;
    expect(upgradeEntry(hazbot)).toBe(hazbot);
    const partial = { seq: 9, at: 9, rung: null, kind: "student-event", name: "X", data: null, actor: "hazbot", causeSeq: 8 };
    expect(upgradeEntry(partial as never)).toEqual({ ...partial, assistance: "unaided", supportSeq: null });
    const other = { seq: 1, at: 1, rung: null, kind: "abandoned", startedSeq: 1 } as const;
    expect(upgradeEntry(other)).toBe(other);
  });
});
