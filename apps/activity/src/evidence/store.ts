import type { EvidenceEntry } from "@hazbot/contracts";

// Storage behind an interface. `append` never throws; if the backing storage
// fails mid-session the store degrades to memory (keeping every entry) and
// `persisted` turns false.
export interface EvidenceStore {
  readonly persisted: boolean;
  load(): readonly EvidenceEntry[];
  append(entry: EvidenceEntry): void;
}

export function createMemoryStore(initial: readonly EvidenceEntry[] = []): EvidenceStore {
  const entries = [...initial];
  return {
    persisted: false,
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

export function createBrowserStore(storage: Storage, prefix: string = PREFIX): EvidenceStore {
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
export function openStore(
  getStorage: () => Storage = () => globalThis.localStorage,
): EvidenceStore {
  const s = usableStorage(getStorage);
  return s ? createBrowserStore(s) : createMemoryStore();
}
