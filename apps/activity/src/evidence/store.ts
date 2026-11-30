import type { EvidenceEntry } from "@hazbot/contracts";

// Storage behind an interface. `append` never throws; if the backing storage
// fails mid-session the store degrades to memory (keeping every entry) and
// `persisted` turns false.
export interface EvidenceStore {
  readonly persisted: boolean;
  // The simulation the store holds a record of, present only for a simulation
  // other than the default (plan 004, K8). The record copies it onto its
  // session entry; absence means wildfire-model.
  readonly sim?: string;
  load(): readonly EvidenceEntry[];
  append(entry: EvidenceEntry): void;
}

// The simulation whose record lives under the original, unkeyed prefix. It is
// the registry's default (`sims/index.ts`, DEFAULT_SIM_KEY; store.test.ts checks
// the two agree). Not imported from there, so the store, which the fixture
// generators load, does not pull in the registry and every adapter.
export const DEFAULT_STORE_SIM = "wildfire-model";

// `sim` on a store and on a session entry: absent for the default simulation.
const simTag = (sim: string): { sim?: string } => (sim === DEFAULT_STORE_SIM ? {} : { sim });

export function createMemoryStore(initial: readonly EvidenceEntry[] = [], sim: string = DEFAULT_STORE_SIM): EvidenceStore {
  const entries = [...initial];
  return {
    persisted: false,
    ...simTag(sim),
    load: () => [...entries],
    append: (e) => {
      entries.push(e);
    },
  };
}

// One localStorage key per entry (`<prefix><seq>`): an append writes one small
// value and never rewrites earlier data. Load scans the prefix and sorts by seq.
export const EVIDENCE_STORAGE_PREFIX = "hazbot.evidence.v1.";
const PREFIX = EVIDENCE_STORAGE_PREFIX;

// The storage prefix for a simulation's record (plan 004, K8). Wildfire keeps
// the original prefix, so sessions stored before keys existed still load. Any
// other key gets `hazbot.evidence.<key>.v1.`, which neither starts with
// wildfire's prefix nor is started by it, and keys are `[a-z0-9-]` so one
// key's prefix never starts another's.
export function evidencePrefix(sim: string = DEFAULT_STORE_SIM): string {
  return sim === DEFAULT_STORE_SIM ? EVIDENCE_STORAGE_PREFIX : `hazbot.evidence.${sim}.v1.`;
}

export function createBrowserStore(storage: Storage, prefix: string = PREFIX, sim: string = DEFAULT_STORE_SIM): EvidenceStore {
  let degraded = false;
  // Memory mirror: authoritative once storage fails, so nothing is lost.
  const mirror: EvidenceEntry[] = [];
  let loaded = false;

  const readAll = (): EvidenceEntry[] => {
    const found: EvidenceEntry[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key === null || !key.startsWith(prefix)) continue;
      const raw = storage.getItem(key);
      if (raw === null) continue;
      try {
        found.push(JSON.parse(raw) as EvidenceEntry);
      } catch {
        // A corrupt value is skipped rather than blocking the session.
      }
    }
    return found.sort((a, b) => a.seq - b.seq);
  };

  return {
    get persisted() {
      return !degraded;
    },
    ...simTag(sim),
    load() {
      if (!loaded) {
        loaded = true;
        try {
          mirror.push(...readAll());
        } catch {
          degraded = true;
        }
      }
      return [...mirror];
    },
    append(entry) {
      mirror.push(entry);
      if (degraded) return;
      try {
        storage.setItem(prefix + String(entry.seq).padStart(10, "0"), JSON.stringify(entry));
      } catch {
        degraded = true;
      }
    },
  };
}

function usableStorage(getStorage: () => Storage): Storage | null {
  try {
    const s = getStorage();
    const probe = "hazbot.evidence.probe";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

// Browser store when storage is usable, else memory marked not persisted.
// `sim` is the page's simulation key; it picks the storage prefix.
export function openStore(
  getStorage: () => Storage = () => globalThis.localStorage,
  sim: string = DEFAULT_STORE_SIM,
): EvidenceStore {
  const s = usableStorage(getStorage);
  return s ? createBrowserStore(s, evidencePrefix(sim), sim) : createMemoryStore([], sim);
}

// Erases one simulation's record from `storage` (the inspector's "Start over"),
// leaving every other simulation's. Returns how many keys were removed.
export function clearEvidence(storage: Storage, sim: string = DEFAULT_STORE_SIM): number {
  const prefix = evidencePrefix(sim);
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k !== null && k.startsWith(prefix)) keys.push(k);
  }
  for (const k of keys) storage.removeItem(k);
  return keys.length;
}

// The simulations a record's session entries name (absence of `sim` names the
// default), in order of first appearance. A record with no session entry is
// the default's.
export function simsOfRecord(entries: readonly EvidenceEntry[]): readonly string[] {
  const found: string[] = [];
  for (const e of entries) {
    if (e.kind !== "session") continue;
    const sim = e.sim ?? DEFAULT_STORE_SIM;
    if (!found.includes(sim)) found.push(sim);
  }
  return found.length > 0 ? found : [DEFAULT_STORE_SIM];
}

// Why a loaded record may not be shown on a page of simulation `pageSim`, or
// null when it may. The message names both simulations.
export function refuseOtherSim(entries: readonly EvidenceEntry[], pageSim: string = DEFAULT_STORE_SIM): string | null {
  const other = simsOfRecord(entries).find((s) => s !== pageSim);
  if (other === undefined) return null;
  return `the file is a record of the simulation "${other}", and this page shows "${pageSim}"`;
}
