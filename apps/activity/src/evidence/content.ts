import type { ContentPiece, EvidenceDraft, SavedEntry } from "@hazbot/contracts";
import { clearEvidence, DEFAULT_STORE_SIM } from "./store";

// Content beside the record (plan 005, unit V1; K1): what a saved item holds
// that the record does not (a picture, the end state; V7 adds the replay
// record). Kept in the browser's IndexedDB, keyed by item id and piece name,
// namespaced per simulation as the evidence store is (plan 004, K8). Content
// is tens to hundreds of kilobytes per item; the record's `localStorage` would
// run out after a few dozen saves, and it falls back to memory silently.
//
// Nothing persistent is written for a run the student did not save. Content
// is removed only by "Start over" (startOver below); removing an item from
// the shelf keeps its content, because an idea may still have it attached.
//
// Reading a piece that is absent is an ordinary result (null), not an error.
// Folds never read content (saved.ts).

// One piece of one item, as stored and as exported (K14: the export's
// content lines are exactly these, `content` first).
export interface ContentLine {
  // The item id (saved.ts, itemIdOf).
  readonly content: string;
  readonly piece: ContentPiece;
  // JSON: a picture is a `data:image/jpeg;base64,…` URL; a state is the
  // simulation's state object as it sent it.
  readonly value: unknown;
}

export interface ContentStore {
  // Resolves once the piece is stored; rejects when it could not be.
  put(item: string, piece: ContentPiece, value: unknown): Promise<void>;
  // The piece, or null when there is none.
  get(item: string, piece: ContentPiece): Promise<ContentLine | null>;
  // Every piece of this simulation, ordered by item then piece.
  list(): Promise<ContentLine[]>;
  // Removes every piece of one item (best effort after a failed save).
  remove(item: string): Promise<void>;
  // Removes every piece of this simulation; resolves with how many.
  clear(): Promise<number>;
}

// ---- Memory (tests) ----------------------------------------------------------------

// `backing` may be shared by several stores to stand for one browser: each
// store sees only its own simulation's pieces.
export type ContentBacking = Map<string, ContentLine>;

const memoryKey = (sim: string, item: string, piece: string): string => JSON.stringify([sim, item, piece]);
const byItemThenPiece = (a: ContentLine, b: ContentLine): number =>
  a.content < b.content ? -1 : a.content > b.content ? 1 : a.piece < b.piece ? -1 : a.piece > b.piece ? 1 : 0;

export function createMemoryContent(sim: string = DEFAULT_STORE_SIM, backing: ContentBacking = new Map()): ContentStore {
  const mine = (key: string): boolean => (JSON.parse(key) as string[])[0] === sim;
  return {
    async put(item, piece, value) {
      // A structured copy, as IndexedDB stores one.
      backing.set(memoryKey(sim, item, piece), { content: item, piece, value: structuredClone(value) });
    },
    async get(item, piece) {
      const line = backing.get(memoryKey(sim, item, piece));
      return line ? { ...line, value: structuredClone(line.value) } : null;
    },
    async list() {
      return [...backing.entries()].filter(([k]) => mine(k)).map(([, v]) => v).sort(byItemThenPiece);
    },
    async remove(item) {
      for (const [k, v] of [...backing.entries()]) if (mine(k) && v.content === item) backing.delete(k);
    },
    async clear() {
      const keys = [...backing.keys()].filter(mine);
      for (const k of keys) backing.delete(k);
      return keys.length;
    },
  };
}

// ---- IndexedDB (the browser) -------------------------------------------------------

// One database per simulation. Wildfire's has no key in its name, as its
// evidence prefix has none (store.ts, evidencePrefix).
export function contentDbName(sim: string = DEFAULT_STORE_SIM): string {
  return sim === DEFAULT_STORE_SIM ? "hazbot.content.v1" : `hazbot.content.${sim}.v1`;
}
const STORE = "pieces";

const done = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
  });

const committed = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });

// Where IndexedDB is missing or refuses to open, every write fails (so every
// save fails visibly: plan 005, "Risks"), and reads find nothing.
function unavailable(reason: string): ContentStore {
  return {
    put: async () => {
      throw new Error(`content storage is unavailable: ${reason}`);
    },
    get: async () => null,
    list: async () => [],
    remove: async () => undefined,
    clear: async () => 0,
  };
}

export function openContentStore(sim: string = DEFAULT_STORE_SIM, idb: IDBFactory | undefined = globalThis.indexedDB): ContentStore {
  if (!idb) return unavailable("this browser has no IndexedDB");
  let opening: Promise<IDBDatabase> | null = null;
  const db = (): Promise<IDBDatabase> =>
    (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      let req: IDBOpenDBRequest;
      try {
        req = idb.open(contentDbName(sim), 1);
      } catch (error) {
        reject(error);
        return;
      }
      req.onupgradeneeded = () => {
        req.result.createObjectStore(STORE, { keyPath: ["content", "piece"] });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("IndexedDB would not open"));
      req.onblocked = () => reject(new Error("IndexedDB is blocked by another tab"));
    }).catch((error: unknown) => {
      opening = null;
      throw error;
    }));
  const run = async <T>(mode: IDBTransactionMode, body: (s: IDBObjectStore) => Promise<T> | T): Promise<T> => {
    const tx = (await db()).transaction(STORE, mode);
    // Listen for the end before any request is made, so it cannot be missed.
    const finished = committed(tx);
    finished.catch(() => undefined);
    const result = await body(tx.objectStore(STORE));
    await finished;
    return result;
  };
  return {
    put: (item, piece, value) =>
      run("readwrite", (s) => {
        void done(s.put({ content: item, piece, value })).catch(() => undefined);
      }),
    get: async (item, piece) => {
      try {
        const line = await run("readonly", (s) => done(s.get([item, piece]) as IDBRequest<ContentLine | undefined>));
        return line ?? null;
      } catch {
        return null;
      }
    },
    list: () => run("readonly", (s) => done(s.getAll() as IDBRequest<ContentLine[]>)).then((xs) => xs.sort(byItemThenPiece)),
    remove: (item) =>
      run("readwrite", (s) => {
        void done(s.delete(IDBKeyRange.bound([item, ""], [item, "\uffff"]))).catch(() => undefined);
      }),
    clear: () =>
      run("readwrite", (s) => {
        // Both requests are made at once; IndexedDB runs them in order.
        const counted = done(s.count());
        void done(s.clear()).catch(() => undefined);
        return counted;
      }),
  };
}

// ---- Saving (the approach of V1) -------------------------------------------------------

export type SavedDraft = Omit<Extract<EvidenceDraft, { kind: "saved" }>, "pieces">;

export type SaveOutcome =
  | { readonly ok: true; readonly entry: SavedEntry }
  | {
      readonly ok: false;
      // record-not-persisted: the record was in memory only before the save;
      //   nothing was written or appended.
      // content-write-failed: a piece could not be stored; nothing appended.
      // refused: the record refused the entry (saved.ts); nothing appended.
      // not-persisted-after-append: the entry was appended, but the record is
      //   in memory only now, so it will not survive a reload.
      readonly reason: "record-not-persisted" | "content-write-failed" | "refused" | "not-persisted-after-append";
      readonly detail: string;
    };

// The record as a save needs it (evidence/record.ts EvidenceRecord).
export interface SaveRecord {
  append(draft: EvidenceDraft): { readonly kind: string };
  readonly persisted: boolean;
}

// Writes every piece, then appends the `saved` entry. Reported done only if
// every piece was written AND the record is still persisted after the append;
// otherwise reported failed, with why. A failure before the append appends
// nothing and removes what pieces it wrote. The caller (the student's press)
// tells the student; nothing here retries or appends anything else.
export async function saveItem(
  record: SaveRecord,
  content: ContentStore,
  draft: SavedDraft,
  pieces: Partial<Record<ContentPiece, unknown>>,
): Promise<SaveOutcome> {
  if (!record.persisted) return { ok: false, reason: "record-not-persisted", detail: "the record is kept in memory only" };
  const written: ContentPiece[] = [];
  const cleanUp = () => content.remove(draft.item).catch(() => undefined);
  for (const piece of Object.keys(pieces) as ContentPiece[]) {
    try {
      await content.put(draft.item, piece, pieces[piece]);
    } catch (error) {
      await cleanUp();
      return { ok: false, reason: "content-write-failed", detail: `the ${piece} could not be stored: ${String((error as Error)?.message ?? error)}` };
    }
    written.push(piece);
  }
  let entry: SavedEntry;
  try {
    entry = record.append({ ...draft, pieces: written }) as SavedEntry;
  } catch (error) {
    await cleanUp();
    return { ok: false, reason: "refused", detail: String((error as Error)?.message ?? error) };
  }
  if (!record.persisted) return { ok: false, reason: "not-persisted-after-append", detail: "the record fell back to memory as the save was appended" };
  return { ok: true, entry };
}

// ---- Start over ------------------------------------------------------------------------

// The inspector's "Start over" (plan 005, V1): removes this simulation's
// content, and only once that has finished, its record; another simulation's
// content and record stay. The caller reloads after this resolves. If the
// content cannot be removed, nothing is erased and this rejects.
export async function startOver(storage: Storage, content: ContentStore, sim: string = DEFAULT_STORE_SIM): Promise<{ readonly pieces: number; readonly entries: number }> {
  const pieces = await content.clear();
  const entries = clearEvidence(storage, sim);
  return { pieces, entries };
}
