// Plan 025, unit SB-R (round 5, SB-record; docs/completion/025-SBR.md): the runtime check for `storyboard` entries
// (contracts evidence.ts StoryboardEntry), modelled on cmm.ts: for entries read from a file (parseExport) and drafts
// appended (createRecord's append).
//
// What it requires:
//  - exactly the op's fields (KEYS below), plus `kind`, `curriculum`, `op` and the stamps;
//  - `curriculum` matches CURRICULUM; ids non-blank strings of at most ID_MAX characters; `index` a whole number from 0;
//    titles at most TITLE_MAX characters;
//  - blocks of the four kinds with exactly their fields; shapes with a known tool, points in 0..1, a colour, and an
//    optional text of at most SHAPE_TEXT_MAX characters; `views` one or two view ids; `moment` a finite number or null;
//  - a drawer item `{kind: "run" | "claim", ref}`; `pages` distinct ids; `via` one of STORYBOARD_VIAS or null;
//  - `doc` a well-formed storyboard (version 1, at least one page, distinct page ids, `active` one of them);
//  - the entry's JSON (stamps excluded) at most STORYBOARD_ENTRY_MAX_CHARS characters;
//  - in the record: a `create` only when the record has no earlier `create` of that curriculum; any other op only after
//    one. Whether an op names a page or block that exists is not checked: the fold applies ops leniently, as the
//    storyboard's own ops are applied (journal.ts).
// Only `storyboard` entries are looked at; every other kind passes untouched.
import {
  STORYBOARD_ENTRY_MAX_CHARS,
  STORYBOARD_OPS,
  STORYBOARD_SHAPE_TOOLS,
  STORYBOARD_VIAS,
  type EvidenceDraft,
  type EvidenceEntry,
  type StoryboardOpName,
} from "@hazbot/contracts";

type StoryboardDraft = Extract<EvidenceDraft, { kind: "storyboard" }>;

export const CURRICULUM = /^[A-Za-z0-9._:-]{1,64}$/;
const ID_MAX = 200;
const TITLE_MAX = 200;
const SHAPE_TEXT_MAX = 500;
const COLOR_MAX = 64;

// Each op's own fields, in their written order (`moment` on `artifact` is optional).
const KEYS: { readonly [O in StoryboardOpName]: readonly string[] } = {
  create: ["doc"],
  "page-add": ["page", "title", "index"],
  "page-rename": ["page", "title"],
  "page-delete": ["page"],
  "page-select": ["page"],
  "page-order": ["pages"],
  "block-insert": ["page", "index", "block", "via"],
  "block-move": ["block", "index"],
  "block-remove": ["block"],
  text: ["block", "text"],
  drawing: ["block", "view", "shapes"],
  artifact: ["block", "views", "flipped", "annotations", "moment"],
  claim: ["block", "expanded", "runs"],
  "block-update": ["block"],
  "drawer-add": ["item", "index"],
  "drawer-remove": ["item"],
  replace: ["doc"],
};
const OPTIONAL: { readonly [O in StoryboardOpName]?: readonly string[] } = { artifact: ["moment"] };
const HEAD = ["kind", "curriculum", "op"];
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isId = (x: unknown): x is string => typeof x === "string" && x.trim() !== "" && x.length <= ID_MAX;
// A place in a list (`index`; not `at`, which is the record's time stamp).
const isIndex = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 0;
const isTitle = (x: unknown): boolean => typeof x === "string" && x.length <= TITLE_MAX;
const exactly = (x: Record<string, unknown>, keys: readonly string[], optional: readonly string[] = []): string | null => {
  const extra = Object.keys(x).find((k) => !keys.includes(k) && !optional.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of it`;
  const missing = keys.find((k) => !(k in x) && !optional.includes(k));
  return missing !== undefined ? `field "${missing}" is missing` : null;
};

export function shapeProblem(s: unknown): string | null {
  if (!isRecord(s)) return "a shape is not an object";
  const e = exactly(s, ["id", "tool", "points", "color"], ["text"]);
  if (e !== null) return `a shape: ${e}`;
  if (!isId(s.id)) return "a shape's id is not an id";
  if (!(STORYBOARD_SHAPE_TOOLS as readonly unknown[]).includes(s.tool)) return "a shape's tool is not one of the drawing tools";
  if (!Array.isArray(s.points)) return "a shape's points are not a list";
  for (const p of s.points) {
    if (!Array.isArray(p) || p.length !== 2 || !p.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1)) return "a shape's point is not two numbers in 0..1";
  }
  if (typeof s.color !== "string" || s.color.trim() === "" || s.color.length > COLOR_MAX) return "a shape's colour is not a colour";
  if ("text" in s && (typeof s.text !== "string" || s.text.length > SHAPE_TEXT_MAX)) return `a shape's text is not a string of at most ${SHAPE_TEXT_MAX} characters`;
  return null;
}
const shapesProblem = (x: unknown): string | null => {
  if (!Array.isArray(x)) return "shapes are not a list";
  for (const s of x) {
    const p = shapeProblem(s);
    if (p !== null) return p;
  }
  return null;
};
const viewsProblem = (x: unknown): string | null =>
  Array.isArray(x) && (x.length === 1 || x.length === 2) && x.every(isId) ? null : "views are not one or two view ids";
const momentProblem = (x: unknown): string | null => (x === null || (typeof x === "number" && Number.isFinite(x)) ? null : "moment is not a number or null");
const annotationsProblem = (x: unknown): string | null => {
  if (!Array.isArray(x)) return "annotations are not a list";
  for (const a of x) {
    const p = shapesProblem(a);
    if (p !== null) return p;
  }
  return null;
};

export function blockProblem(b: unknown): string | null {
  if (!isRecord(b)) return "a block is not an object";
  if (!isId(b.id)) return "a block's id is not an id";
  switch (b.kind) {
    case "text":
      return exactly(b, ["id", "kind", "text"]) ?? (typeof b.text === "string" ? null : "a text block's text is not a string");
    case "claim":
      return (
        exactly(b, ["id", "kind", "claim", "expanded", "runs"]) ??
        (isId(b.claim) && typeof b.expanded === "boolean" && Array.isArray(b.runs) && b.runs.every(isId) ? null : "a claim block is not {claim, expanded, runs}")
      );
    case "run":
      return exactly(b, ["id", "kind", "item"]) ?? (isId(b.item) ? null : "a run block's item is not an id");
    case "artifact": {
      const e = exactly(b, ["id", "kind", "item", "views", "flipped", "annotations"], ["drawings", "moment"]);
      if (e !== null) return `an artifact block: ${e}`;
      if (!isId(b.item)) return "an artifact block's item is not an id";
      if (typeof b.flipped !== "boolean") return "an artifact block's flipped is not true or false";
      const v = viewsProblem(b.views) ?? annotationsProblem(b.annotations);
      if (v !== null) return v;
      if ("moment" in b) {
        const m = momentProblem(b.moment);
        if (m !== null) return m;
      }
      if ("drawings" in b) {
        if (!isRecord(b.drawings)) return "an artifact block's drawings are not an object";
        for (const [view, shapes] of Object.entries(b.drawings)) {
          if (!isId(view)) return "a drawing's view is not an id";
          const p = shapesProblem(shapes);
          if (p !== null) return p;
        }
      }
      return null;
    }
    default:
      return "a block is not text, claim, run or artifact";
  }
}

// Plan 031 unit N: or a question, {kind: "question", ref, text} (its words, one trimmed line of at most 200 characters).
const itemProblem = (x: unknown): string | null =>
  isRecord(x) &&
  ((exactly(x, ["kind", "ref"]) === null && (x.kind === "run" || x.kind === "claim")) ||
    (exactly(x, ["kind", "ref", "text"]) === null && x.kind === "question" && typeof x.text === "string" && x.text.trim() !== "" && x.text.length <= ID_MAX)) &&
  isId(x.ref)
    ? null
    : "item is not {kind: run | claim, ref} or {kind: question, ref, text}";

export function docProblem(d: unknown): string | null {
  if (!isRecord(d)) return "doc is not an object";
  const e = exactly(d, ["version", "pages", "active", "drawer"]);
  if (e !== null) return `doc: ${e}`;
  if (d.version !== 1) return "doc's version is not 1";
  if (!Array.isArray(d.pages) || d.pages.length === 0) return "doc has no pages";
  const ids = new Set<string>();
  const blockIds = new Set<string>();
  for (const p of d.pages) {
    if (!isRecord(p) || exactly(p, ["id", "title", "blocks"]) !== null || !isId(p.id) || !isTitle(p.title) || !Array.isArray(p.blocks)) return "a page is not {id, title, blocks}";
    if (ids.has(p.id)) return "two pages have one id";
    ids.add(p.id);
    for (const b of p.blocks) {
      const bp = blockProblem(b);
      if (bp !== null) return bp;
      const id = (b as { id: string }).id;
      if (blockIds.has(id)) return "two blocks have one id";
      blockIds.add(id);
    }
  }
  if (typeof d.active !== "string" || !ids.has(d.active)) return "doc's active page is not one of its pages";
  if (!Array.isArray(d.drawer)) return "doc's drawer is not a list";
  for (const i of d.drawer) {
    const ip = itemProblem(i);
    if (ip !== null) return ip;
  }
  return null;
}

// The entry's own size, stamps excluded (what STORYBOARD_ENTRY_MAX_CHARS caps).
export function storyboardEntryChars(x: Record<string, unknown>): number {
  const own: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(x)) if (!STAMPS.includes(k)) own[k] = v;
  return JSON.stringify(own).length;
}

export function storyboardProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "storyboard") return null;
  if (typeof x.op !== "string" || !(STORYBOARD_OPS as readonly string[]).includes(x.op)) return "op is not one of the storyboard's ops";
  const op = x.op as StoryboardOpName;
  const e = exactly(x, [...HEAD, ...KEYS[op]], [...(OPTIONAL[op] ?? []), ...STAMPS]);
  if (e !== null) return `${op}: ${e}`;
  if (typeof x.curriculum !== "string" || !CURRICULUM.test(x.curriculum)) return "curriculum is not a curriculum id";
  const size = storyboardEntryChars(x);
  if (size > STORYBOARD_ENTRY_MAX_CHARS) return `the entry is ${size} characters; the limit is ${STORYBOARD_ENTRY_MAX_CHARS}`;
  switch (op) {
    case "create":
    case "replace":
      return docProblem(x.doc);
    case "page-add":
      return isId(x.page) && isTitle(x.title) && isIndex(x.index) ? null : "page-add is not {page, title, index}";
    case "page-rename":
      return isId(x.page) && isTitle(x.title) ? null : "page-rename is not {page, title}";
    case "page-delete":
    case "page-select":
      return isId(x.page) ? null : `${op}'s page is not an id`;
    case "page-order":
      return Array.isArray(x.pages) && x.pages.length > 0 && x.pages.every(isId) && new Set(x.pages).size === x.pages.length ? null : "page-order's pages are not distinct ids";
    case "block-insert":
      if (!isId(x.page) || !isIndex(x.index)) return "block-insert's page or index is not valid";
      if (x.via !== null && !(STORYBOARD_VIAS as readonly unknown[]).includes(x.via)) return "block-insert's via is not one of the ways a block is added";
      return blockProblem(x.block);
    case "block-move":
      return isId(x.block) && isIndex(x.index) ? null : "block-move is not {block, index}";
    case "block-remove":
      return isId(x.block) ? null : "block-remove's block is not an id";
    case "text":
      return isId(x.block) && typeof x.text === "string" ? null : "text is not {block, text}";
    case "drawing":
      if (!isId(x.block) || !isId(x.view)) return "drawing's block or view is not an id";
      return shapesProblem(x.shapes);
    case "artifact":
      if (!isId(x.block) || typeof x.flipped !== "boolean") return "artifact's block or flipped is not valid";
      return viewsProblem(x.views) ?? annotationsProblem(x.annotations) ?? ("moment" in x ? momentProblem(x.moment) : null);
    case "claim":
      return isId(x.block) && typeof x.expanded === "boolean" && Array.isArray(x.runs) && x.runs.every(isId) ? null : "claim is not {block, expanded, runs}";
    case "block-update":
      return blockProblem(x.block);
    case "drawer-add":
      return itemProblem(x.item) ?? (isIndex(x.index) ? null : "drawer-add's index is not a whole number");
    case "drawer-remove":
      return itemProblem(x.item);
  }
}

// A `create` comes first, once per curriculum; every other op follows one. Null when linked (or for another kind).
export function storyboardLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "storyboard") return null;
  const created = earlier.some((e) => e.kind === "storyboard" && e.op === "create" && e.curriculum === x.curriculum);
  if (x.op === "create") return created ? `the storyboard of ${String(x.curriculum)} was already created in the record` : null;
  return created ? null : `no storyboard of ${String(x.curriculum)} was created in the record before this ${String(x.op)}`;
}

// A checked draft rebuilt in its fixed key order (kind, curriculum, op, the op's fields in KEYS order), so the
// exported bytes do not depend on how a draft was built.
export function orderedStoryboard(x: StoryboardDraft): object {
  const src = x as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = { kind: x.kind, curriculum: x.curriculum, op: x.op };
  for (const k of KEYS[x.op]) if (k in src && src[k] !== undefined) out[k] = src[k];
  return out;
}
