// Plan 029, unit DU1: a Storage in memory, in insertion order, for the users tests; and an IDBFactory that only
// records the names it is asked to open (the content store opens by name; nothing here answers).
export function memoryStorage(initial: Record<string, string> = {}): Storage {
  const m = new Map<string, string>(Object.entries(initial));
  const s = {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
  return s as Storage;
}

export const keysOf = (s: Storage): string[] => {
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) out.push(s.key(i)!);
  return out.sort();
};

export function recordingIdb(): { idb: IDBFactory; opened: string[] } {
  const opened: string[] = [];
  const idb = {
    open: (name: string) => {
      opened.push(name);
      // A request that never settles: the tests only read the name.
      return {} as IDBOpenDBRequest;
    },
    deleteDatabase: (name: string) => {
      opened.push(`delete:${name}`);
      return {} as IDBOpenDBRequest;
    },
    cmp: () => 0,
    databases: async () => [],
  };
  return { idb: idb as unknown as IDBFactory, opened };
}
