import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { contentDbName, createMemoryContent, openContentStore, saveItem, startOver, type ContentStore, type SavedDraft } from "./content";
import { createRecord, type EvidenceRecord } from "./record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY, shelf } from "./saved";
import { createBrowserStore, createMemoryStore, evidencePrefix, type EvidenceStore } from "./store";

// Plan 005, unit V1 (K1): content beside the record, and what a save reports.
// The memory implementation is tested here; IndexedDB is exercised end to end
// (V2's spec), not in Vitest (no IndexedDB in Node).

// A Storage in memory (as store.test.ts uses).
function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  };
}

// A store that says it is persisted, and can be made to fail (degrade).
function persistedStore(): EvidenceStore & { degrade(): void } {
  const entries: EvidenceEntry[] = [];
  let persisted = true;
  return {
    get persisted() {
      return persisted;
    },
    load: () => [],
    append: (e) => void entries.push(e),
    degrade: () => (persisted = false),
  };
}

function aFinishedRun(store: EvidenceStore = persistedStore()) {
  let clock = 0;
  const record = createRecord({ store, now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("a2p3");
  const start = record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: 0 })!;
  record.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself", outcome: {} }, at: 0 });
  const id = itemOf(record.entries(), start.seq)!;
  const draft: SavedDraft = { kind: "saved", ...id, reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY };
  return { record, draft };
}
const savedEntries = (r: EvidenceRecord) => r.entries().filter((e) => e.kind === "saved");

describe("the memory content store", () => {
  it("stores, reads and lists pieces; reading an absent piece is null, not an error", async () => {
    const c = createMemoryContent();
    expect(await c.get("run:s1:3", "picture")).toBeNull();
    const state = { burned: [1, 2] };
    await c.put("run:s1:3", "state", state);
    await c.put("run:s1:3", "picture", "data:image/jpeg;base64,AAAA");
    await c.put("moment:s1:3:4", "picture", "data:image/jpeg;base64,BBBB");
    state.burned.push(3); // stored as a copy
    expect(await c.get("run:s1:3", "state")).toEqual({ content: "run:s1:3", piece: "state", value: { burned: [1, 2] } });
    expect((await c.list()).map((l) => [l.content, l.piece])).toEqual([
      ["moment:s1:3:4", "picture"],
      ["run:s1:3", "picture"],
      ["run:s1:3", "state"],
    ]);
    await c.remove("run:s1:3");
    expect((await c.list()).map((l) => l.content)).toEqual(["moment:s1:3:4"]);
  });

  it("keeps each simulation's pieces apart on one backing; IndexedDB names one database per simulation", async () => {
    const backing = new Map();
    const wildfire = createMemoryContent("wildfire-model", backing);
    const flood = createMemoryContent("flooding-model", backing);
    await wildfire.put("run:a:1", "picture", "w");
    await flood.put("run:a:1", "picture", "f");
    expect((await wildfire.get("run:a:1", "picture"))!.value).toBe("w");
    expect(await wildfire.clear()).toBe(1);
    expect((await flood.list()).map((l) => l.value)).toEqual(["f"]);
    expect([contentDbName(), contentDbName("flooding-model")]).toEqual(["hazbot.content.v1", "hazbot.content.flooding-model.v1"]);
  });

  it("without IndexedDB every write fails and reads find nothing", async () => {
    const c = openContentStore("wildfire-model", undefined);
    await expect(c.put("run:a:1", "picture", "x")).rejects.toThrow(/unavailable/);
    expect(await c.get("run:a:1", "picture")).toBeNull();
    expect(await c.list()).toEqual([]);
    expect(await c.clear()).toBe(0);
  });
});

describe("saving an item (V1's approach)", () => {
  it("writes every piece, then appends one saved entry listing them", async () => {
    const { record, draft } = aFinishedRun();
    const content = createMemoryContent();
    const out = await saveItem(record, content, draft, { picture: "data:image/jpeg;base64,AAAA", state: { s: 1 } });
    expect(out.ok).toBe(true);
    expect(savedEntries(record)).toHaveLength(1);
    expect(out.ok && out.entry.pieces).toEqual(["picture", "state"]);
    expect(shelf(record.entries()).map((e) => e.item)).toEqual(["run:s1:3"]);
    expect((await content.list()).map((l) => l.piece)).toEqual(["picture", "state"]);
  });

  it("a failed content write appends no entry and reports failure", async () => {
    const { record, draft } = aFinishedRun();
    const memory = createMemoryContent();
    const refusing: ContentStore = {
      ...memory,
      put: async (item, piece, value) => {
        if (piece === "state") throw new Error("QuotaExceededError");
        await memory.put(item, piece, value);
      },
    };
    const before = record.entries().length;
    const out = await saveItem(record, refusing, draft, { picture: "p", state: { s: 1 } });
    expect(out).toEqual({ ok: false, reason: "content-write-failed", detail: "the state could not be stored: QuotaExceededError" });
    expect(record.entries()).toHaveLength(before);
    expect(shelf(record.entries())).toEqual([]);
    // The piece written before the failure is removed again.
    expect(await memory.list()).toEqual([]);
  });

  it("a successful content write with a record that is no longer persisted reports failure", async () => {
    const store = persistedStore();
    const { record, draft } = aFinishedRun(store);
    const degrading: EvidenceRecord = Object.create(record, {
      append: { value: (d: Parameters<EvidenceRecord["append"]>[0]) => (store.degrade(), record.append(d)) },
      persisted: { get: () => store.persisted },
    });
    const out = await saveItem(degrading, createMemoryContent(), draft, { picture: "p" });
    expect(out).toEqual({ ok: false, reason: "not-persisted-after-append", detail: "the record fell back to memory as the save was appended" });
  });

  it("with a record already in memory only, writes nothing and appends nothing", async () => {
    const { record, draft } = aFinishedRun(createMemoryStore());
    const content = createMemoryContent();
    const before = record.entries().length;
    expect(await saveItem(record, content, draft, { picture: "p" })).toMatchObject({ ok: false, reason: "record-not-persisted" });
    expect(record.entries()).toHaveLength(before);
    expect(await content.list()).toEqual([]);
  });

  it("an entry the record refuses appends nothing and leaves no content", async () => {
    const { record, draft } = aFinishedRun();
    const content = createMemoryContent();
    const out = await saveItem(record, content, { ...draft, page: "a2p9" }, { picture: "p" });
    expect(out).toMatchObject({ ok: false, reason: "refused" });
    expect(savedEntries(record)).toEqual([]);
    expect(await content.list()).toEqual([]);
  });
});

describe("Start over (integration)", () => {
  it("removes this simulation's content and entries and leaves another simulation's", async () => {
    const storage = memoryStorage();
    const backing = new Map();
    const wildfireContent = createMemoryContent("wildfire-model", backing);
    const floodContent = createMemoryContent("flooding-model", backing);
    const wildfire = aFinishedRun(createBrowserStore(storage, evidencePrefix("wildfire-model"), "wildfire-model"));
    expect((await saveItem(wildfire.record, wildfireContent, wildfire.draft, { picture: "w" })).ok).toBe(true);
    const flood = createRecord({ store: createBrowserStore(storage, evidencePrefix("flooding-model"), "flooding-model"), sessionId: "f1" });
    flood.setRung("flood-1");
    await floodContent.put("run:f1:9", "picture", "f");
    const floodKeys = [...Array(storage.length).keys()].map((i) => storage.key(i)!).filter((k) => k.startsWith(evidencePrefix("flooding-model")));

    const done = await startOver(storage, wildfireContent, "wildfire-model");

    expect(done).toEqual({ pieces: 1, entries: wildfire.record.entries().length });
    expect(await wildfireContent.list()).toEqual([]);
    expect([...Array(storage.length).keys()].map((i) => storage.key(i)!).filter((k) => k.startsWith(evidencePrefix("wildfire-model")))).toEqual([]);
    expect((await floodContent.list()).map((l) => l.value)).toEqual(["f"]);
    expect(floodKeys.every((k) => storage.getItem(k) !== null)).toBe(true);
    expect(floodKeys.length).toBe(flood.entries().length);
  });

  it("erases nothing when the content cannot be removed", async () => {
    const storage = memoryStorage();
    const { record } = aFinishedRun(createBrowserStore(storage));
    const failing: ContentStore = { ...createMemoryContent(), clear: async () => Promise.reject(new Error("blocked")) };
    await expect(startOver(storage, failing)).rejects.toThrow("blocked");
    expect(storage.length).toBe(record.entries().length);
  });
});
