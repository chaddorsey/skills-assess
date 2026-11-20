import { describe, expect, it } from "vitest";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord } from "./record";
import { createBrowserStore, createMemoryStore, openStore } from "./store";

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
    const e1 = r.appendStreamEvent({ name: "A", data: undefined, at: 0 });
    expect(e1.rung).toBeNull();
    const rungEntry = r.setRung("rung-1");
    expect(rungEntry.rung).toBe("rung-1");
    const e2 = r.appendStreamEvent({ name: "B", data: undefined, at: 0 });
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
