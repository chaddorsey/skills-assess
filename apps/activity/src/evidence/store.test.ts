// Plan 004, unit S2 (K8): evidence storage namespaced by simulation, the
// session entry's `sim`, and the inspector's refusal of another simulation's file.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { DEFAULT_SIM_KEY } from "../sims/index";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord } from "./record";
import {
  clearEvidence,
  createBrowserStore,
  createMemoryStore,
  DEFAULT_STORE_SIM,
  EVIDENCE_STORAGE_PREFIX,
  evidencePrefix,
  openStore,
  refuseOtherSim,
  simsOfRecord,
} from "./store";

class FakeStorage implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
  keys(): string[] { return [...this.m.keys()]; }
}

const FLOOD = "flooding-model";
const throwingStorage = (): Storage => {
  throw new DOMException("denied", "SecurityError");
};

describe("the storage prefix per simulation", () => {
  it("the store's default simulation is the registry's default", () => {
    expect(DEFAULT_STORE_SIM).toBe(DEFAULT_SIM_KEY);
  });

  it("wildfire keeps the original prefix; another key gets its own, which is not an extension of wildfire's", () => {
    expect(EVIDENCE_STORAGE_PREFIX).toBe("hazbot.evidence.v1.");
    expect(evidencePrefix()).toBe("hazbot.evidence.v1.");
    expect(evidencePrefix("wildfire-model")).toBe("hazbot.evidence.v1.");
    expect(evidencePrefix(FLOOD)).toBe("hazbot.evidence.flooding-model.v1.");
    expect(evidencePrefix(FLOOD).startsWith(evidencePrefix())).toBe(false);
    expect(evidencePrefix().startsWith(evidencePrefix(FLOOD))).toBe(false);
  });
});

describe("a wildfire store and a flood store in one Storage", () => {
  const entry = (seq: number, name: string): EvidenceEntry =>
    ({ seq, at: seq, rung: null, kind: "student-event", name, data: null, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }) as EvidenceEntry;

  it("do not see each other's entries", () => {
    const storage = new FakeStorage();
    const wild = openStore(() => storage);
    const flood = openStore(() => storage, FLOOD);
    wild.append(entry(1, "wild-1"));
    wild.append(entry(2, "wild-2"));
    flood.append(entry(1, "flood-1"));
    const names = (es: readonly EvidenceEntry[]) => es.map((e) => (e as { name: string }).name);
    expect(names(openStore(() => storage).load())).toEqual(["wild-1", "wild-2"]);
    expect(names(openStore(() => storage, FLOOD).load())).toEqual(["flood-1"]);
    expect(storage.keys().sort()).toEqual([
      "hazbot.evidence.flooding-model.v1.0000000001",
      "hazbot.evidence.v1.0000000001",
      "hazbot.evidence.v1.0000000002",
    ]);
  });

  it("clearing one leaves the other", () => {
    const storage = new FakeStorage();
    storage.setItem("hazbot.inspector.width", "400");
    openStore(() => storage).append(entry(1, "wild-1"));
    openStore(() => storage, FLOOD).append(entry(1, "flood-1"));
    expect(clearEvidence(storage, FLOOD)).toBe(1);
    expect(openStore(() => storage, FLOOD).load()).toEqual([]);
    expect(openStore(() => storage).load()).toHaveLength(1);
    expect(clearEvidence(storage)).toBe(1);
    expect(openStore(() => storage).load()).toEqual([]);
    expect(storage.keys()).toEqual(["hazbot.inspector.width"]);
  });

  it("two records continue their own sequences", () => {
    const storage = new FakeStorage();
    const a = createRecord({ store: openStore(() => storage), sessionId: "w" });
    a.setRung("a2p3");
    const b = createRecord({ store: openStore(() => storage, FLOOD), sessionId: "f" });
    expect(b.entries().map((e) => e.seq)).toEqual([1]);
    const a2 = createRecord({ store: openStore(() => storage), sessionId: "w2" });
    expect(a2.entries().map((e) => e.seq)).toEqual([1, 2, 3]);
  });
});

describe("entries written under the wildfire prefix before keys existed", () => {
  it("still load, and a record continues their sequence", () => {
    const storage = new FakeStorage();
    // Written as the pre-S2 store wrote them: the original prefix, a ten-digit seq.
    const before = [
      '{"seq":1,"at":1795154101500,"rung":null,"kind":"session","sessionId":"old","persisted":true}',
      '{"seq":2,"at":1795154103000,"rung":"a2p3","kind":"rung","enteredRung":"a2p3"}',
    ];
    storage.setItem("hazbot.evidence.v1.0000000001", before[0]!);
    storage.setItem("hazbot.evidence.v1.0000000002", before[1]!);
    const loaded = openStore(() => storage).load();
    expect(loaded.map((e) => JSON.stringify(e))).toEqual(before);
    const r = createRecord({ store: openStore(() => storage), sessionId: "new" });
    expect(r.entries().map((e) => e.seq)).toEqual([1, 2, 3]);
    expect(createBrowserStore(storage).load()).toHaveLength(3);
    // A flood store on the same storage sees none of them.
    expect(openStore(() => storage, FLOOD).load()).toEqual([]);
  });
});

describe("the session entry's sim", () => {
  it("is absent for wildfire, so the entry's bytes are those written before S2", () => {
    const r = createRecord({ store: createMemoryStore(), sessionId: "fixture-session-1", now: () => 1795154101500 });
    expect(exportJsonl(r.entries())).toBe(
      '{"seq":1,"at":1795154101500,"rung":null,"kind":"session","sessionId":"fixture-session-1","persisted":false}\n',
    );
    const browser = createRecord({ store: openStore(() => new FakeStorage()), sessionId: "s" });
    expect("sim" in browser.entries()[0]!).toBe(false);
  });

  it("names the simulation for any other key, as the last field, in storage and in memory", () => {
    const r = createRecord({ store: openStore(() => new FakeStorage(), FLOOD), sessionId: "s", now: () => 7 });
    expect(exportJsonl(r.entries())).toBe('{"seq":1,"at":7,"rung":null,"kind":"session","sessionId":"s","persisted":true,"sim":"flooding-model"}\n');
    const mem = openStore(throwingStorage, FLOOD);
    expect(mem.persisted).toBe(false);
    expect(mem.sim).toBe(FLOOD);
    const m = createRecord({ store: mem, sessionId: "m" });
    expect(m.entries()[0]).toMatchObject({ kind: "session", persisted: false, sim: FLOOD });
    expect(openStore(throwingStorage).sim).toBeUndefined();
  });
});

describe("the inspector's check on a loaded file", () => {
  const recordOf = (sim?: string): EvidenceEntry[] => {
    const store = sim === undefined ? createMemoryStore() : createMemoryStore([], sim);
    const r = createRecord({ store, sessionId: "x", now: () => 1 });
    r.setRung("p1");
    return parseJsonl(exportJsonl(r.entries()));
  };

  it("accepts a file of the page's own simulation", () => {
    expect(refuseOtherSim(recordOf())).toBeNull();
    expect(refuseOtherSim(recordOf(), "wildfire-model")).toBeNull();
    expect(refuseOtherSim(recordOf(FLOOD), FLOOD)).toBeNull();
    // A file with no session entry is wildfire's (absence means the default).
    expect(simsOfRecord(recordOf().filter((e) => e.kind !== "session"))).toEqual(["wildfire-model"]);
  });

  it("refuses a file whose session names another simulation, naming both", () => {
    const onWildfire = refuseOtherSim(recordOf(FLOOD), "wildfire-model");
    expect(onWildfire).toBe('the file is a record of the simulation "flooding-model", and this page shows "wildfire-model"');
    const onFlood = refuseOtherSim(recordOf(), FLOOD);
    expect(onFlood).toContain('"wildfire-model"');
    expect(onFlood).toContain('"flooding-model"');
  });

  it("refuses a file that mixes simulations on either page", () => {
    const mixed = [...recordOf(), ...recordOf(FLOOD).map((e) => ({ ...e, seq: e.seq + 10 }))] as EvidenceEntry[];
    expect(simsOfRecord(mixed)).toEqual(["wildfire-model", FLOOD]);
    expect(refuseOtherSim(mixed, "wildfire-model")).toContain('"flooding-model"');
    expect(refuseOtherSim(mixed, FLOOD)).toContain('"wildfire-model"');
  });
});
