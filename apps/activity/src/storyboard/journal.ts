// Plan 025, unit SB-R (round 5, SB-record; docs/completion/025-SBR.md): the storyboard in the evidence record.
// The owner (verbatim): "Edits, storyboard content, and logging of storyboard creation should be saved in the logs and
// the evidence record." (This app has no outward log channel: the record IS the log; see the completion note.)
//
// - `diffStoryboard(prev, next)`: the ops that take `prev` to `next` (contracts StoryboardOp), checked by folding them
//   back; a change the named ops cannot express is written as `block-update` (one block) or `replace` (the document).
// - `applyStoryOp` / `foldStoryboard`: the record's entries rebuild the document, leniently (an op naming a page or
//   block that is not there changes nothing, as the store's own ops do).
// - `createJournaledStore`: the ONE writer. A StoryStore whose `set` diffs, size-checks, appends the ops to the
//   record and saves the working copy to localStorage, so nothing changes the document without an entry. Settling
//   changes (text, titles, a card's moment) are held up to STORYBOARD_SETTLE_MS and written as one diff.
// Loaded only with `storyboard=1` (through live.ts); without the switch none of this exists.
import {
  STORYBOARD_ENTRY_MAX_CHARS,
  type EvidenceDraft,
  type EvidenceEntry,
  type StoryboardBlockData,
  type StoryboardDocData,
  type StoryboardOp,
  type StoryboardVia,
} from "@hazbot/contracts";
import { freshStoryboard, parseStoryboard, saveStoryboard, storyboardKey, type StorageLike, type StoryStore } from "./store";
import type { ArtifactBlock, Block, DrawerItem, Shape, StoryPage, Storyboard } from "./types";
import { userMarks } from "../users/seam";

// The app's document and the record's mirror of it agree, both ways (a compile-time check).
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const AGREE: Same<Storyboard, StoryboardDocData> & Same<Block, StoryboardBlockData> = true;
void AGREE;

export const STORYBOARD_SETTLE_MS = 2000;
// The words this unit adds (W-SB-*, DRAFT defaults until the owner approves them).
export const JOURNAL_WORDS = {
  "W-SB-too-large": "That is too big to keep in the storyboard. Make it smaller, then save again.",
} as const;

type Op = StoryboardOp;
// Plan 031 unit N: a drawer item as the record holds it (a question with its words; a run or claim as before).
const itemData = (d: DrawerItem): DrawerItem => (d.kind === "question" ? { kind: d.kind, ref: d.ref, text: d.text ?? "" } : { kind: d.kind, ref: d.ref });
type StoryboardEntry = Extract<EvidenceEntry, { kind: "storyboard" }>;

// ---- Equality on content (key order and undefined fields ignored, as JSON would keep them) ------------------------

const canon = (x: unknown): unknown => {
  if (Array.isArray(x)) return x.map(canon);
  if (x !== null && typeof x === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(x).sort()) {
      const v = (x as Record<string, unknown>)[k];
      if (v !== undefined) out[k] = canon(v);
    }
    return out;
  }
  return x;
};
export const sameContent = (a: unknown, b: unknown): boolean => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

// ---- Applying one op (pure, lenient) ------------------------------------------------------------------------------

const clampAt = (at: number, length: number): number => Math.max(0, Math.min(length, Math.floor(at)));
const insertAt = <T>(xs: readonly T[], at: number, x: T): T[] => {
  const i = clampAt(at, xs.length);
  return [...xs.slice(0, i), x, ...xs.slice(i)];
};
const mapBlock = (doc: Storyboard, id: string, f: (b: Block) => Block): Storyboard => {
  if (!doc.pages.some((p) => p.blocks.some((b) => b.id === id))) return doc;
  return { ...doc, pages: doc.pages.map((p) => (p.blocks.some((b) => b.id === id) ? { ...p, blocks: p.blocks.map((b) => (b.id === id ? f(b) : b)) } : p)) };
};
const sameItem = (a: DrawerItem, b: DrawerItem): boolean => a.kind === b.kind && a.ref === b.ref;
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export function applyStoryOp(doc: Storyboard, op: Op): Storyboard {
  switch (op.op) {
    case "create":
    case "replace":
      return copy(op.doc) as Storyboard;
    case "page-add":
      if (doc.pages.some((p) => p.id === op.page)) return doc;
      return { ...doc, pages: insertAt(doc.pages, op.index, { id: op.page, title: op.title, blocks: [] }) };
    case "page-rename":
      return { ...doc, pages: doc.pages.map((p) => (p.id === op.page ? { ...p, title: op.title } : p)) };
    case "page-delete":
      return { ...doc, pages: doc.pages.filter((p) => p.id !== op.page) };
    case "page-select":
      return doc.pages.some((p) => p.id === op.page) ? { ...doc, active: op.page } : doc;
    case "page-order": {
      const byId = new Map(doc.pages.map((p) => [p.id, p]));
      const named = op.pages.map((id) => byId.get(id)).filter((p): p is StoryPage => p !== undefined);
      const rest = doc.pages.filter((p) => !op.pages.includes(p.id));
      return { ...doc, pages: [...named, ...rest] };
    }
    case "block-insert": {
      if (doc.pages.some((p) => p.blocks.some((b) => b.id === op.block.id))) return doc;
      const block = copy(op.block) as Block;
      return { ...doc, pages: doc.pages.map((p) => (p.id === op.page ? { ...p, blocks: insertAt(p.blocks, op.index, block) } : p)) };
    }
    case "block-move":
      return {
        ...doc,
        pages: doc.pages.map((p) => {
          const b = p.blocks.find((x) => x.id === op.block);
          return b ? { ...p, blocks: insertAt(p.blocks.filter((x) => x.id !== op.block), op.index, b) } : p;
        }),
      };
    case "block-remove":
      return { ...doc, pages: doc.pages.map((p) => (p.blocks.some((b) => b.id === op.block) ? { ...p, blocks: p.blocks.filter((b) => b.id !== op.block) } : p)) };
    case "text":
      return mapBlock(doc, op.block, (b) => (b.kind === "text" ? { ...b, text: op.text } : b));
    case "drawing":
      return mapBlock(doc, op.block, (b) => (b.kind === "artifact" ? { ...b, drawings: { ...(b.drawings ?? {}), [op.view]: copy(op.shapes) as Shape[] } } : b));
    case "artifact":
      return mapBlock(doc, op.block, (b) => {
        if (b.kind !== "artifact") return b;
        const { moment: _old, ...rest } = b;
        void _old;
        const next: ArtifactBlock = { ...rest, views: copy(op.views) as ArtifactBlock["views"], flipped: op.flipped, annotations: copy(op.annotations) as Shape[][] };
        return op.moment !== undefined ? { ...next, moment: op.moment } : next;
      });
    case "claim":
      return mapBlock(doc, op.block, (b) => (b.kind === "claim" ? { ...b, expanded: op.expanded, runs: [...op.runs] } : b));
    case "block-update":
      return mapBlock(doc, op.block.id, () => copy(op.block) as Block);
    case "drawer-add":
      // Plan 031 iteration 2 (I2-N4 e): a question keeps its words (was { kind, ref } only: a blank tile after the fold).
      return doc.drawer.some((d) => sameItem(d, op.item)) ? doc : { ...doc, drawer: insertAt(doc.drawer, op.index, itemData(op.item as DrawerItem)) };
    case "drawer-remove":
      return { ...doc, drawer: doc.drawer.filter((d) => !sameItem(d, op.item)) };
  }
}
export const applyStoryOps = (doc: Storyboard, ops: readonly Op[]): Storyboard => ops.reduce(applyStoryOp, doc);

// The op of a storyboard entry (the entry without kind, curriculum and stamps).
export function opOf(e: StoryboardEntry): Op {
  const { kind: _k, curriculum: _c, seq: _s, at: _a, rung: _r, ...op } = e as StoryboardEntry & { at: number };
  void _k, _c, _s, _a, _r;
  return op as unknown as Op;
}
// The `storyboard` entries of one curriculum, in seq order.
export const storyboardEntries = (entries: readonly EvidenceEntry[], curriculum: string): StoryboardEntry[] =>
  entries.filter((e): e is StoryboardEntry => e.kind === "storyboard" && e.curriculum === curriculum).sort((a, b) => a.seq - b.seq);

// The document the record holds for `curriculum`: its `create` and every later op, in seq order; null when the record
// has no `create` of it.
export function foldStoryboard(entries: readonly EvidenceEntry[], curriculum: string): Storyboard | null {
  let doc: Storyboard | null = null;
  for (const e of storyboardEntries(entries, curriculum)) {
    const op = opOf(e);
    if (op.op === "create") {
      if (doc === null) doc = applyStoryOp(freshStoryboard(), op);
      continue;
    }
    if (doc !== null) doc = applyStoryOp(doc, op);
  }
  return doc;
}

// ---- The diff -----------------------------------------------------------------------------------------------------

const MOMENT_VIEW = "picture:moment:";
// How a block came to be inserted (contracts STORYBOARD_VIAS), read from the block.
export function viaOf(b: Block): StoryboardVia {
  if (b.kind === "text") return "typing";
  if (b.kind === "artifact") return b.views[0].startsWith(MOMENT_VIEW) && typeof b.moment === "number" ? "moment" : "run-card";
  if (b.kind === "run" && b.id.includes(":run:")) return "claim";
  return "drawer";
}

// An inserted block, and its drawings as separate ops, so no one entry holds more than one drawing.
function insertOps(page: string, index: number, b: Block, via: StoryboardVia | null): Op[] {
  if (b.kind !== "artifact" || !b.drawings || Object.values(b.drawings).every((s) => s.length === 0)) return [{ op: "block-insert", page, index, block: b, via }];
  const bare: ArtifactBlock = { ...b, drawings: {} };
  return [
    { op: "block-insert", page, index, block: bare, via },
    ...Object.entries(b.drawings).map(([view, shapes]): Op => ({ op: "drawing", block: b.id, view, shapes })),
  ];
}

// The ops that change block `a` into block `b` (same id, same page), checked by applying them.
function blockOps(a: Block, b: Block): Op[] {
  if (sameContent(a, b)) return [];
  const ops: Op[] = [];
  if (a.kind === "text" && b.kind === "text") ops.push({ op: "text", block: b.id, text: b.text });
  else if (a.kind === "claim" && b.kind === "claim" && a.claim === b.claim) ops.push({ op: "claim", block: b.id, expanded: b.expanded, runs: b.runs });
  else if (a.kind === "artifact" && b.kind === "artifact" && a.item === b.item) {
    const da = a.drawings ?? {};
    const db = b.drawings ?? {};
    for (const [view, shapes] of Object.entries(db)) if (!sameContent(da[view], shapes)) ops.push({ op: "drawing", block: b.id, view, shapes });
    // An object, not a list: a missing moment and a null one differ (JSON keeps null, drops undefined).
    if (!sameContent({ v: a.views, f: a.flipped, n: a.annotations, m: a.moment }, { v: b.views, f: b.flipped, n: b.annotations, m: b.moment })) {
      ops.push({ op: "artifact", block: b.id, views: b.views, flipped: b.flipped, annotations: b.annotations, ...(b.moment !== undefined ? { moment: b.moment } : {}) });
    }
  }
  const page = (x: Block): Storyboard => ({ version: 1, pages: [{ id: "p", title: "", blocks: [x] }], active: "p", drawer: [] });
  if (ops.length > 0 && sameContent(applyStoryOps(page(a), ops), page(b))) return ops;
  return [{ op: "block-update", block: b }];
}

// The ops that take `prev` to `next`: page deletes, adds, renames and order; then block removes (everywhere), moves
// and inserts (per page), and updates; then the drawer; then the active page. Folded back and compared: when they do
// not give `next`, one `replace` with the whole document.
export function diffStoryboard(prev: Storyboard, next: Storyboard): Op[] {
  if (sameContent(prev, next)) return [];
  const ops: Op[] = [];
  const nextIds = new Set(next.pages.map((p) => p.id));
  const prevById = new Map(prev.pages.map((p) => [p.id, p]));
  // Pages.
  for (const p of prev.pages) if (!nextIds.has(p.id)) ops.push({ op: "page-delete", page: p.id });
  let order = prev.pages.filter((p) => nextIds.has(p.id)).map((p) => p.id);
  next.pages.forEach((p, i) => {
    if (prevById.has(p.id)) return;
    ops.push({ op: "page-add", page: p.id, title: p.title, index: i });
    order = insertAt(order, i, p.id);
  });
  for (const p of next.pages) {
    const was = prevById.get(p.id);
    if (was && was.title !== p.title) ops.push({ op: "page-rename", page: p.id, title: p.title });
  }
  if (order.join("\n") !== next.pages.map((p) => p.id).join("\n")) ops.push({ op: "page-order", pages: next.pages.map((p) => p.id) });
  // Blocks: where each block is, before and after.
  const prevBlockPage = new Map<string, string>();
  const prevBlock = new Map<string, Block>();
  for (const p of prev.pages) for (const b of p.blocks) prevBlockPage.set(b.id, p.id), prevBlock.set(b.id, b);
  const nextBlockPage = new Map<string, string>();
  for (const p of next.pages) for (const b of p.blocks) nextBlockPage.set(b.id, p.id);
  // Removes: gone, or now on another page, or on a deleted page (nothing to remove there: the page went).
  for (const p of prev.pages) {
    if (!nextIds.has(p.id)) continue;
    for (const b of p.blocks) if (nextBlockPage.get(b.id) !== p.id) ops.push({ op: "block-remove", block: b.id });
  }
  // Moves among the blocks that stay on their page, then inserts at their final places.
  for (const p of next.pages) {
    const was = prevById.get(p.id);
    if (!was) continue;
    const target = p.blocks.filter((b) => prevBlockPage.get(b.id) === p.id).map((b) => b.id);
    const cur = was.blocks.filter((b) => nextBlockPage.get(b.id) === p.id).map((b) => b.id);
    target.forEach((id, i) => {
      if (cur[i] === id) return;
      ops.push({ op: "block-move", block: id, index: i });
      cur.splice(cur.indexOf(id), 1);
      cur.splice(i, 0, id);
    });
  }
  for (const p of next.pages) {
    p.blocks.forEach((b, i) => {
      if (prevById.has(p.id) && prevBlockPage.get(b.id) === p.id) return;
      ops.push(...insertOps(p.id, i, b, prevBlockPage.has(b.id) ? null : viaOf(b)));
    });
  }
  for (const p of next.pages) {
    if (!prevById.has(p.id)) continue;
    for (const b of p.blocks) {
      const a = prevBlockPage.get(b.id) === p.id ? prevBlock.get(b.id) : undefined;
      if (a) ops.push(...blockOps(a, b));
    }
  }
  // The drawer.
  for (const d of prev.drawer) if (!next.drawer.some((x) => sameItem(x, d))) ops.push({ op: "drawer-remove", item: itemData(d) });
  next.drawer.forEach((d, i) => {
    if (!prev.drawer.some((x) => sameItem(x, d))) ops.push({ op: "drawer-add", item: itemData(d), index: i });
  });
  // The active page.
  if (prev.active !== next.active) ops.push({ op: "page-select", page: next.active });
  return sameContent(applyStoryOps(prev, ops), next) ? ops : [{ op: "replace", doc: next }];
}

// The `create` op and the ops after it, for a document the record has not seen: `create` holds the pages without
// their blocks (and an empty drawer); the blocks and the drawer follow as ops, so each entry stays small.
export function creationOps(doc: Storyboard): Op[] {
  const skeleton: Storyboard = { version: 1, pages: doc.pages.map((p) => ({ id: p.id, title: p.title, blocks: [] })), active: doc.active, drawer: [] };
  return [{ op: "create", doc: skeleton }, ...diffStoryboard(skeleton, doc)];
}

// ---- Size ---------------------------------------------------------------------------------------------------------

// An entry's own JSON length (stamps excluded), as evidence/storyboard.ts counts it.
export const entryChars = (curriculum: string, op: Op): number => JSON.stringify({ kind: "storyboard", curriculum, ...op }).length;
export const opTooLarge = (curriculum: string, op: Op): boolean => entryChars(curriculum, op) > STORYBOARD_ENTRY_MAX_CHARS;
// Whether a drawing of `shapes` on `view` of card `block` is over the cap (cards.ts checks before the tools close).
// A curriculum id is at most 64 characters (evidence/storyboard.ts), so the longest is assumed.
export const drawingTooLarge = (block: string, view: string, shapes: readonly Shape[]): boolean =>
  opTooLarge("x".repeat(64), { op: "drawing", block, view, shapes });

// ---- Settling changes ---------------------------------------------------------------------------------------------

// A change that only settles: text blocks' text, page titles and artifact cards' moments differ, nothing else.
const unsettled = (d: Storyboard): unknown => ({
  ...d,
  pages: d.pages.map((p) => ({
    id: p.id,
    blocks: p.blocks.map((b) => (b.kind === "text" ? { id: b.id, kind: b.kind } : b.kind === "artifact" ? { ...b, moment: 0 } : b)),
  })),
});
export const onlySettles = (prev: Storyboard, next: Storyboard): boolean => sameContent(unsettled(prev), unsettled(next));

// ---- The one writer -----------------------------------------------------------------------------------------------

export interface JournalRecord {
  entries(): readonly EvidenceEntry[];
  append(draft: EvidenceDraft): EvidenceEntry;
}
export interface JournaledStoreOptions {
  readonly curriculum: string;
  readonly record: JournalRecord;
  readonly storage?: StorageLike | null;
  // A change refused because one of its ops is over STORYBOARD_ENTRY_MAX_CHARS.
  readonly onRefused?: (reason: string) => void;
  readonly settleMs?: number;
  readonly schedule?: (fn: () => void, ms: number) => unknown;
  readonly cancel?: (handle: unknown) => void;
}
export interface JournalStatus {
  // How the document was read at mount: "record" (folded from the record), "rebuilt" (folded, and localStorage was
  // missing it or held another document, now overwritten), "local" (the record had none; localStorage's) or "fresh".
  readonly source: "record" | "rebuilt" | "local" | "fresh";
  // Settling changes not yet written to the record.
  readonly held: boolean;
  // Entries this writer appended.
  readonly written: number;
  // The last refusal or append failure, or null.
  readonly problem: string | null;
}
export interface JournaledStore extends StoryStore {
  // Writes any held settling change now.
  flush(): void;
  status(): JournalStatus;
}

// Plan 029, unit DU1: the current user's marks (users/seam.ts userMarks); without users=1, localStorage as before.
const defaultStorage = (): StorageLike | null => userMarks();

export function createJournaledStore(o: JournaledStoreOptions): JournaledStore {
  const storage = o.storage === undefined ? defaultStorage() : o.storage;
  const settleMs = o.settleMs ?? STORYBOARD_SETTLE_MS;
  const schedule = o.schedule ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const cancel = o.cancel ?? ((h: unknown) => clearTimeout(h as ReturnType<typeof setTimeout>));
  let local: Storyboard | null = null;
  try {
    local = parseStoryboard(storage?.getItem(storyboardKey(o.curriculum)) ?? null);
  } catch {
    local = null;
  }
  // The rebuild rule: the record wins.
  const folded = foldStoryboard(o.record.entries(), o.curriculum);
  let doc: Storyboard;
  let recorded: Storyboard | null;
  let source: JournalStatus["source"];
  if (folded) {
    doc = folded;
    recorded = folded;
    source = local !== null && sameContent(local, folded) ? "record" : "rebuilt";
    if (source === "rebuilt") saveStoryboard(o.curriculum, doc, storage);
  } else {
    doc = local ?? freshStoryboard();
    recorded = null;
    source = local ? "local" : "fresh";
  }
  let timer: unknown = null;
  let written = 0;
  let problem: string | null = null;
  const subs = new Set<(doc: Storyboard) => void>();

  // The ops that bring the record from what it holds to `target` (a `create` first when it holds nothing).
  const opsTo = (target: Storyboard, base: Storyboard): Op[] => (recorded === null ? [...creationOps(base), ...diffStoryboard(base, target)] : diffStoryboard(recorded, target));
  const write = (ops: readonly Op[], target: Storyboard): void => {
    for (const op of ops) {
      try {
        o.record.append({ kind: "storyboard", curriculum: o.curriculum, ...op } as EvidenceDraft);
        written += 1;
      } catch (err) {
        // A refusal by the record's check is a bug here (the ops were built to pass it): kept for the debug handle,
        // and the rest of this change is not written. The working copy still holds the change.
        problem = `the record refused a storyboard ${op.op}: ${err instanceof Error ? err.message : String(err)}`;
        recorded = foldStoryboard(o.record.entries(), o.curriculum);
        return;
      }
    }
    recorded = target;
  };
  const clearTimer = (): void => {
    if (timer !== null) cancel(timer);
    timer = null;
  };
  const flush = (): void => {
    clearTimer();
    // Nothing is held before the record has the document (the first change is written at once, with its `create`).
    if (recorded === null || sameContent(recorded, doc)) return;
    write(diffStoryboard(recorded, doc), doc);
  };

  return {
    get: () => doc,
    set(next) {
      if (next === doc) return;
      const ops = opsTo(next, doc);
      const big = ops.find((op) => opTooLarge(o.curriculum, op));
      if (big) {
        problem = `a storyboard ${big.op} of ${entryChars(o.curriculum, big)} characters is over the limit of ${STORYBOARD_ENTRY_MAX_CHARS}; the change was not kept`;
        o.onRefused?.(problem);
        return;
      }
      const settles = recorded !== null && onlySettles(doc, next);
      doc = next;
      if (settles) {
        clearTimer();
        timer = schedule(flush, settleMs);
      } else {
        clearTimer();
        write(ops, next);
      }
      saveStoryboard(o.curriculum, doc, storage);
      for (const fn of [...subs]) fn(doc);
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    flush,
    status: () => ({ source, held: timer !== null, written, problem }),
  };
}
