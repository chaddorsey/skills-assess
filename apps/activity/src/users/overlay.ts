// Plan 029, unit DU2b (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D12;
// docs/completion/029-DU2b.md): VIEW mode. A user opened from a link or a typed id, that this browser neither created
// nor chose to continue, is opened as an IN-MEMORY OVERLAY over the loaded user:
//
//  - reads see the loaded data (the record of every simulation, the marks such as the storyboard copy
//    `storyboard:<curriculum>`, and the content pieces, fetched on demand by `fetchPiece`, a read);
//  - writes (the page load's own session / rung entries, a run, a claim, a storyboard edit, a page-arrival mark, a
//    content piece) go to memory only and are gone at reload.
//
// Built at the seam (users/seam.ts OpenUser), so no feature needs to know: the record store, the content store, the
// marks, the tab marks and the inspector's record storage of a viewed user are all the overlay's. Nothing here can
// reach a server write, a sync queue or the browser's storage: it holds no Storage, no IndexedDB and no fetch of its
// own; its only way out is `fetchPiece`, which the shared backing makes a GET.
import type { ContentPiece, EvidenceEntry } from "@hazbot/contracts";
import type { ContentLine, ContentStore } from "../evidence/content";
import { evidencePrefix, openStore, type EvidenceStore } from "../evidence/store";
import type { UserId } from "./id";
import type { OpenUser } from "./seam";

// What a page load (or looking around) writes by itself: a session, its page's rung, a run left open cut short, the
// page's context and question set, background dispatches and student events. Seen in the browser (2026-12-11, flood,
// the record's tail after plain loads). Anything else (a claim, a saved run, a storyboard edit, a run, Change my mind),
// or a content piece put or removed, is the viewer doing something (ViewState.changed): "Continue as this user" asks
// first then. A kind missed here only skips that question; the bar says changes are not saved either way.
// Plan 031, unit Q: and `tour-words` (the page tour's words beside a control, written by the tour as it plays).
export const LOAD_KINDS: ReadonlySet<string> = new Set(["session", "rung", "abandoned", "context", "question-set", "action-dispatched", "student-event", "tour-words"]);

// A Storage in memory, in insertion order (the overlay's record, marks and tab marks).
export function memoryStorage(initial: Iterable<readonly [string, string]> = []): Storage {
  const m = new Map<string, string>(initial);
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

// The loaded user a view is over.
export interface ViewSource {
  // Each simulation's record, as loaded.
  readonly records: Readonly<Record<string, readonly EvidenceEntry[]>>;
  // The marks kept across loads (the storyboard copy), as loaded.
  readonly marks: Readonly<Record<string, string>>;
  // The content pieces the user holds (an index; the values are read by fetchPiece).
  readonly content: readonly { readonly sim: string; readonly item: string; readonly piece: string }[];
  // Reads one piece (null when absent or unreachable). Never writes.
  fetchPiece(sim: string, item: string, piece: ContentPiece): Promise<unknown | null>;
  // False when the user could not be loaded (the view is then empty).
  readonly loaded: boolean;
}

const pad = (seq: number): string => String(seq).padStart(10, "0");
const pieceKey = (item: string, piece: string): string => `${item}\u0000${piece}`;
const byItemThenPiece = (a: ContentLine, b: ContentLine): number =>
  a.content < b.content ? -1 : a.content > b.content ? 1 : a.piece < b.piece ? -1 : a.piece > b.piece ? 1 : 0;

// One simulation's content: the loaded pieces (read on demand) under the viewer's own, in memory.
function overlayContent(sim: string, src: ViewSource, touched: () => void): ContentStore {
  const mem = new Map<string, ContentLine>();
  // Items the viewer removed (their loaded pieces are no longer read); everything after a clear.
  const gone = new Set<string>();
  let cleared = false;
  const index = (): { item: string; piece: string }[] => src.content.filter((c) => c.sim === sim && !cleared && !gone.has(c.item));
  const read = async (item: string, piece: ContentPiece): Promise<ContentLine | null> => {
    const k = pieceKey(item, piece);
    const have = mem.get(k);
    if (have) return { ...have, value: structuredClone(have.value) };
    if (cleared || gone.has(item)) return null;
    const value = await src.fetchPiece(sim, item, piece);
    if (value === null || value === undefined) return null;
    // Kept in memory (never in the browser's storage), so a picture is read once.
    if (!mem.has(k) && !cleared && !gone.has(item)) mem.set(k, { content: item, piece, value });
    return { content: item, piece, value: structuredClone(value) };
  };
  return {
    async put(item, piece, value) {
      touched();
      mem.set(pieceKey(item, piece), { content: item, piece, value: structuredClone(value) });
    },
    get: read,
    async list() {
      for (const c of index()) if (!mem.has(pieceKey(c.item, c.piece))) await read(c.item, c.piece as ContentPiece);
      return [...mem.values()].map((l) => ({ ...l, value: structuredClone(l.value) })).sort(byItemThenPiece);
    },
    async remove(item) {
      touched();
      for (const [k, l] of [...mem.entries()]) if (l.content === item) mem.delete(k);
      gone.add(item);
    },
    async clear() {
      touched();
      const keys = new Set([...mem.keys(), ...index().map((c) => pieceKey(c.item, c.piece))]);
      mem.clear();
      cleared = true;
      return keys.size;
    },
  };
}

// A user open in view mode over `src`. Everything it writes stays in this object.
export function openViewUser(id: UserId, src: ViewSource): OpenUser {
  const store = memoryStorage();
  for (const [sim, entries] of Object.entries(src.records)) for (const e of entries) store.setItem(evidencePrefix(sim) + pad(e.seq), JSON.stringify(e));
  for (const [k, v] of Object.entries(src.marks)) if (!k.startsWith("hazbot.evidence.")) store.setItem(k, v);
  const tab = memoryStorage();
  let changed = false;
  const touched = (): void => void (changed = true);

  const records = new Map<string, EvidenceStore>();
  const record = (sim: string): EvidenceStore => {
    let r = records.get(sim);
    if (r) return r;
    const inner = openStore(() => store, sim);
    const out: EvidenceStore = {
      get persisted() {
        return inner.persisted;
      },
      load: () => inner.load(),
      append: (entry) => {
        if (!LOAD_KINDS.has(entry.kind)) touched();
        inner.append(entry);
      },
    };
    r = inner.sim === undefined ? out : Object.defineProperty(out, "sim", { value: inner.sim, enumerable: true });
    records.set(sim, r);
    return r;
  };
  const contents = new Map<string, ContentStore>();
  const content = (sim: string): ContentStore => {
    let c = contents.get(sim);
    if (!c) contents.set(sim, (c = overlayContent(sim, src, touched)));
    return c;
  };
  return {
    id,
    record,
    content,
    marks: () => store,
    tabMarks: () => tab,
    recordStorage: () => store,
    view: { loaded: src.loaded, changed: () => changed },
  };
}
