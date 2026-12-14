// Plan 025, unit SB-A (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D1): the storyboard's stored document.
// One `Storyboard` per curriculum, in localStorage under `storyboard:<curriculum id>`, so every page of the section
// opens the same storyboard. It is NOT the evidence record: no record entry is written, no entry kind is added.
//
// Pure operations (each returns a new document; the given one is never changed) and a tiny observable store that
// writes through to storage. A missing, unreadable or malformed stored value gives a fresh document with one empty
// page; a storage that throws (private windows, blocked site data) is treated as empty and writes are dropped.
import type { Block, CardBlock, ClaimBlock, DrawerItem, RunBlock, StoryPage, Storyboard, TextBlock } from "./types";
import { userMarks } from "../users/seam";

export const storyboardKey = (curriculum: string): string => `storyboard:${curriculum}`;

// ---- Ids --------------------------------------------------------------------------------------------------------

let fallbackCounter = 0;
// A fresh id: crypto.randomUUID where present, else time + counter + random (unique within a session).
export function newId(prefix = "sb"): string {
  try {
    const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
    if (c?.randomUUID) return `${prefix}-${c.randomUUID()}`;
  } catch {
    // fall through
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${fallbackCounter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---- The document -----------------------------------------------------------------------------------------------

export function emptyPage(title = ""): StoryPage {
  return { id: newId("page"), title, blocks: [] };
}
export function freshStoryboard(): Storyboard {
  const page = emptyPage();
  return { version: 1, pages: [page], active: page.id, drawer: [] };
}

const isStr = (x: unknown): x is string => typeof x === "string";
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
function isBlock(x: unknown): x is Block {
  if (!isObj(x) || !isStr(x.id)) return false;
  switch (x.kind) {
    case "text":
      return isStr(x.text);
    case "claim":
      return isStr(x.claim) && typeof x.expanded === "boolean" && Array.isArray(x.runs) && x.runs.every(isStr);
    case "run":
      return isStr(x.item);
    case "artifact":
      return isStr(x.item) && Array.isArray(x.views) && (x.views.length === 1 || x.views.length === 2) && x.views.every(isStr) && typeof x.flipped === "boolean" && Array.isArray(x.annotations);
    default:
      return false;
  }
}
const isPage = (x: unknown): x is StoryPage => isObj(x) && isStr(x.id) && isStr(x.title) && Array.isArray(x.blocks) && x.blocks.every(isBlock);
// Plan 031 unit N: a question item carries its words (`text`).
const isDrawerItem = (x: unknown): x is DrawerItem => isObj(x) && isStr(x.ref) && (x.kind === "run" || x.kind === "claim" || (x.kind === "question" && isStr(x.text)));

// A stored value read back: the document when it has the shape, else null.
export function parseStoryboard(raw: string | null): Storyboard | null {
  if (raw === null) return null;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObj(v) || v.version !== 1 || !Array.isArray(v.pages) || v.pages.length === 0 || !v.pages.every(isPage)) return null;
  if (!Array.isArray(v.drawer) || !v.drawer.every(isDrawerItem)) return null;
  const pages = v.pages as StoryPage[];
  const active = isStr(v.active) && pages.some((p) => p.id === v.active) ? v.active : pages[0]!.id;
  return { version: 1, pages, active, drawer: v.drawer as DrawerItem[] };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
// Plan 029, unit DU1: the current user's marks (users/seam.ts userMarks); without users=1, localStorage as before.
const defaultStorage = (): StorageLike | null => userMarks();

export function loadStoryboard(curriculum: string, storage: StorageLike | null = defaultStorage()): Storyboard {
  try {
    return parseStoryboard(storage?.getItem(storyboardKey(curriculum)) ?? null) ?? freshStoryboard();
  } catch {
    return freshStoryboard();
  }
}
export function saveStoryboard(curriculum: string, doc: Storyboard, storage: StorageLike | null = defaultStorage()): boolean {
  try {
    if (!storage) return false;
    storage.setItem(storyboardKey(curriculum), JSON.stringify(doc));
    return true;
  } catch {
    return false;
  }
}

// ---- Pages ------------------------------------------------------------------------------------------------------

export const activePage = (doc: Storyboard): StoryPage => doc.pages.find((p) => p.id === doc.active) ?? doc.pages[0]!;

// Adds an empty page at the end and makes it active.
export function addPage(doc: Storyboard, title = ""): Storyboard {
  const page = emptyPage(title);
  return { ...doc, pages: [...doc.pages, page], active: page.id };
}
export function renamePage(doc: Storyboard, id: string, title: string): Storyboard {
  if (!doc.pages.some((p) => p.id === id)) return doc;
  return { ...doc, pages: doc.pages.map((p) => (p.id === id ? { ...p, title } : p)) };
}
// Deletes a page, only when more than one exists; the active page moves to its neighbour (the one before, else after).
export function deletePage(doc: Storyboard, id: string): Storyboard {
  const i = doc.pages.findIndex((p) => p.id === id);
  if (i < 0 || doc.pages.length <= 1) return doc;
  const pages = doc.pages.filter((p) => p.id !== id);
  const active = doc.active === id ? pages[Math.max(0, i - 1)]!.id : doc.active;
  return { ...doc, pages, active };
}
export function selectPage(doc: Storyboard, id: string): Storyboard {
  if (doc.active === id || !doc.pages.some((p) => p.id === id)) return doc;
  return { ...doc, active: id };
}

// ---- Blocks -----------------------------------------------------------------------------------------------------

const withPage = (doc: Storyboard, pageId: string, f: (blocks: readonly Block[]) => readonly Block[]): Storyboard => {
  if (!doc.pages.some((p) => p.id === pageId)) return doc;
  return { ...doc, pages: doc.pages.map((p) => (p.id === pageId ? { ...p, blocks: f(p.blocks) } : p)) };
};
// The page holding a block, or null.
export const pageOfBlock = (doc: Storyboard, blockId: string): StoryPage | null => doc.pages.find((p) => p.blocks.some((b) => b.id === blockId)) ?? null;

// Inserts `block` at gap `index` (0 = before the first block; clamped) of a page.
export function insertBlock(doc: Storyboard, pageId: string, index: number, block: Block): Storyboard {
  return withPage(doc, pageId, (bs) => {
    const at = Math.max(0, Math.min(bs.length, Math.floor(index)));
    return [...bs.slice(0, at), block, ...bs.slice(at)];
  });
}
// Moves a block to gap `toGap`, counted in the page as it is BEFORE the move (0..length), so a gap read off the
// screen can be passed as is. Moving to either gap beside the block leaves the page unchanged.
export function moveBlock(doc: Storyboard, blockId: string, toGap: number): Storyboard {
  const page = pageOfBlock(doc, blockId);
  if (!page) return doc;
  const from = page.blocks.findIndex((b) => b.id === blockId);
  const gap = Math.max(0, Math.min(page.blocks.length, Math.floor(toGap)));
  if (gap === from || gap === from + 1) return doc;
  const block = page.blocks[from]!;
  const rest = page.blocks.filter((b) => b.id !== blockId);
  const at = gap > from ? gap - 1 : gap;
  return withPage(doc, page.id, () => [...rest.slice(0, at), block, ...rest.slice(at)]);
}
// Replaces the block with the same id, wherever it is.
export function updateBlock(doc: Storyboard, block: Block): Storyboard {
  const page = pageOfBlock(doc, block.id);
  if (!page) return doc;
  return withPage(doc, page.id, (bs) => bs.map((b) => (b.id === block.id ? block : b)));
}
export function removeBlock(doc: Storyboard, blockId: string): Storyboard {
  const page = pageOfBlock(doc, blockId);
  if (!page) return doc;
  return withPage(doc, page.id, (bs) => bs.filter((b) => b.id !== blockId));
}
// Puts `blocks` right after block `after`, in its page.
export function insertAfter(doc: Storyboard, after: string, blocks: readonly Block[]): Storyboard {
  const page = pageOfBlock(doc, after);
  if (!page || blocks.length === 0) return doc;
  return withPage(doc, page.id, (bs) => {
    const i = bs.findIndex((b) => b.id === after) + 1;
    return [...bs.slice(0, i), ...blocks, ...bs.slice(i)];
  });
}

// ---- The drawer -------------------------------------------------------------------------------------------------

const sameItem = (a: DrawerItem, b: DrawerItem): boolean => a.kind === b.kind && a.ref === b.ref;
export const inDrawer = (doc: Storyboard, item: DrawerItem): boolean => doc.drawer.some((d) => sameItem(d, item));
// Adds an item at the end of the drawer; an item already there is not added twice.
export function addDrawerItem(doc: Storyboard, item: DrawerItem): Storyboard {
  if (inDrawer(doc, item)) return doc;
  return { ...doc, drawer: [...doc.drawer, item.kind === "question" ? { kind: item.kind, ref: item.ref, text: item.text ?? "" } : { kind: item.kind, ref: item.ref }] };
}
export function removeDrawerItem(doc: Storyboard, item: DrawerItem): Storyboard {
  if (!inDrawer(doc, item)) return doc;
  return { ...doc, drawer: doc.drawer.filter((d) => !sameItem(d, item)) };
}
// A drawer item dragged onto the paper: a COPY, as a new card block with a fresh id (the tile stays in the drawer).
// Plan 031 unit N: a question becomes a text block holding its words.
export function copyFromDrawer(item: DrawerItem): ClaimBlock | RunBlock | TextBlock {
  if (item.kind === "question") return { id: newId("text"), kind: "text", text: item.text ?? "" };
  return item.kind === "claim"
    ? { id: newId("claim"), kind: "claim", claim: item.ref, expanded: false, runs: [] }
    : { id: newId("run"), kind: "run", item: item.ref };
}

export const isCard = (b: Block): b is CardBlock => b.kind !== "text";

// ---- The observable store ---------------------------------------------------------------------------------------

export interface StoryStore {
  get(): Storyboard;
  // Replaces the document, writes it to storage, and tells subscribers (not when it is the same document).
  set(doc: Storyboard): void;
  subscribe(fn: (doc: Storyboard) => void): () => void;
}
export function createStoryStore(curriculum: string, storage: StorageLike | null = defaultStorage()): StoryStore {
  let doc = loadStoryboard(curriculum, storage);
  const subs = new Set<(doc: Storyboard) => void>();
  return {
    get: () => doc,
    set(next) {
      if (next === doc) return;
      doc = next;
      saveStoryboard(curriculum, doc, storage);
      for (const fn of [...subs]) fn(doc);
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

// Plan 025 round 5, SB-reorder (unit SB-G): the page `id` moved so that it ends at `toIndex` among the pages (clamped
// to 0..pages-1); the active page and every page's blocks unchanged. The same document when nothing moves (an unknown
// id, or the page already there).
export function movePage(doc: Storyboard, id: string, toIndex: number): Storyboard {
  const from = doc.pages.findIndex((p) => p.id === id);
  if (from < 0) return doc;
  const to = Math.max(0, Math.min(doc.pages.length - 1, Math.trunc(toIndex)));
  if (to === from || !Number.isFinite(to)) return doc;
  const pages = doc.pages.filter((p) => p.id !== id);
  pages.splice(to, 0, doc.pages[from]!);
  return { ...doc, pages };
}
