// Plan 025, round 5, SB-record (unit SB-R; docs/completion/025-SBR.md): the storyboard in the evidence record.
// - A scripted session through the one writer (createJournaledStore): `foldStoryboard(record entries)` equals the
//   store's document, every edit is written as its own named op (never `replace`, never `block-update`), and a page
//   reorder (unit SB-G's `movePage`, done here by hand) is `page-order`.
// - The rebuild rule: the record wins over localStorage (missing or different), and an equal copy is left alone.
// - Creation is written at the first change, not at mount; settling changes are held and written once.
// - A drawing over STORYBOARD_ENTRY_MAX_CHARS is refused, visibly, and nothing is written or kept.
import { describe, expect, it } from "vitest";
import { STORYBOARD_ENTRY_MAX_CHARS, type EvidenceEntry, type StoryboardOpName } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { exportJsonl, parseJsonl } from "../evidence/export";
import {
  applyStoryOps,
  createJournaledStore,
  diffStoryboard,
  drawingTooLarge,
  foldStoryboard,
  sameContent,
  storyboardEntries,
  type JournaledStore,
} from "./journal";
import {
  activePage,
  addDrawerItem,
  addPage,
  copyFromDrawer,
  deletePage,
  freshStoryboard,
  insertAfter,
  insertBlock,
  moveBlock,
  removeBlock,
  removeDrawerItem,
  renamePage,
  selectPage,
  storyboardKey,
  updateBlock,
  type StorageLike,
} from "./store";
import type { ArtifactBlock, Block, ClaimBlock, Shape, Storyboard, TextBlock } from "./types";

const CUR = "geo-flood-678";
const memStorage = (init: Record<string, string> = {}): StorageLike & { map: Map<string, string> } => {
  const map = new Map(Object.entries(init));
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
};
let clock = 1_765_400_000_000;
const newRecord = (initial: readonly EvidenceEntry[] = []): EvidenceRecord =>
  createRecord({ store: createMemoryStore(initial, "flooding-model"), now: () => (clock += 1000), sessionId: "sbr" });
// A manual clock for the settle timer.
const manualTimers = () => {
  let pending: (() => void) | null = null;
  return {
    schedule: (fn: () => void) => ((pending = fn), 1),
    cancel: () => void (pending = null),
    fire: () => {
      const f = pending;
      pending = null;
      f?.();
    },
    get pending() {
      return pending !== null;
    },
  };
};
const opsOf = (r: EvidenceRecord): StoryboardOpName[] => storyboardEntries(r.entries(), CUR).map((e) => e.op);
// Points as the annotator stores them: pointer offsets over the slot's size, full floats (e.g. 0.34666666666666668).
const pen = (id: string, n: number): Shape => ({ id, tool: "pen", points: Array.from({ length: n }, (_, i) => [(i % 997) / 997, ((i * 7) % 991) / 991] as const), color: "#d33a2c" });

function journaled(record: EvidenceRecord, storage = memStorage()) {
  const timers = manualTimers();
  const refused: string[] = [];
  const store = createJournaledStore({ curriculum: CUR, record, storage, schedule: timers.schedule, cancel: timers.cancel, onRefused: (r) => refused.push(r) });
  return { store, storage, timers, refused };
}
const edit = (store: JournaledStore, f: (d: Storyboard) => Storyboard): void => store.set(f(store.get()));

describe("plan 025 SB-R: a scripted session, folded back from the record", () => {
  it("foldStoryboard(entries) equals the store's document, every edit its own named op", () => {
    const record = newRecord();
    record.setRung("a2p1");
    const { store, timers, storage } = journaled(record);
    // Nothing is written at mount.
    expect(opsOf(record)).toEqual([]);
    const page1 = store.get().active;

    // The drawer: a run and a claim added (the first change writes `create` first).
    edit(store, (d) => addDrawerItem(d, { kind: "run", ref: "item-3" }));
    edit(store, (d) => addDrawerItem(d, { kind: "claim", ref: "claim-7" }));
    expect(opsOf(record)).toEqual(["create", "drawer-add", "drawer-add"]);

    // Cards from the drawer, a text block, typing (held), a claim's checked run, Create Card, a moment card.
    const run = { ...copyFromDrawer({ kind: "run", ref: "item-3" }), id: "run-1" } as Block;
    const claim: ClaimBlock = { id: "claim-1", kind: "claim", claim: "claim-7", expanded: false, runs: [] };
    edit(store, (d) => insertBlock(d, page1, 0, run));
    edit(store, (d) => insertBlock(d, page1, 1, claim));
    const text: TextBlock = { id: "text-1", kind: "text", text: "" };
    edit(store, (d) => insertBlock(d, page1, 0, text));
    edit(store, (d) => updateBlock(d, { ...text, text: "The" }));
    edit(store, (d) => updateBlock(d, { ...text, text: "The town floods" }));
    expect(timers.pending).toBe(true);
    store.flush();
    edit(store, (d) => updateBlock(d, { ...claim, expanded: true, runs: ["item-3"] }));
    edit(store, (d) => insertAfter(d, "claim-1", [{ id: "claim-1:run:item-3", kind: "run", item: "item-3" }]));
    const art: ArtifactBlock = { id: "art-1", kind: "artifact", item: "item-3", views: ["graph:area", "picture:peak"], flipped: false, annotations: [[], []], drawings: {} };
    edit(store, (d) => insertAfter(d, "run-1", [art]));
    const moment: ArtifactBlock = { id: "art-2", kind: "artifact", item: "item-3", views: ["picture:moment:12", "graph:area"], flipped: false, annotations: [[], []], drawings: {}, moment: 12 };
    edit(store, (d) => insertBlock(d, page1, activePage(d).blocks.length, moment));

    // The artifact card: a drawing, a view change, a flip, a moment (held), one view.
    const drawn: ArtifactBlock = { ...art, drawings: { "graph:area": [pen("s1", 30), { id: "s2", tool: "callout", points: [[0.2, 0.3], [0.5, 0.1]], color: "#2c6fd3", text: "peak" }] } };
    edit(store, (d) => updateBlock(d, drawn));
    const viewed: ArtifactBlock = { ...drawn, views: ["gauge1", "picture:peak"], annotations: [[], []] };
    edit(store, (d) => updateBlock(d, viewed));
    edit(store, (d) => updateBlock(d, { ...viewed, flipped: true }));
    edit(store, (d) => updateBlock(d, { ...viewed, flipped: true, moment: 5 }));
    edit(store, (d) => updateBlock(d, { ...viewed, flipped: true, moment: 9 }));
    timers.fire();
    edit(store, (d) => updateBlock(d, { ...viewed, flipped: true, moment: 9, views: ["gauge1"], annotations: [[]] }));

    // Moves and a remove (with the claim's run unchecked, as the editor's removeWithClaim does).
    edit(store, (d) => moveBlock(d, "text-1", activePage(d).blocks.length));
    edit(store, (d) => updateBlock(removeBlock(d, "claim-1:run:item-3"), { ...claim, expanded: true, runs: [] }));

    // Pages: add, title (held), add another, reorder (SB-G's movePage, by hand), select, delete the active one.
    edit(store, (d) => addPage(d));
    const page2 = store.get().active;
    edit(store, (d) => renamePage(d, page2, "Why"));
    edit(store, (d) => renamePage(d, page2, "Why it floods"));
    edit(store, (d) => insertBlock(d, page2, 0, { id: "text-2", kind: "text", text: "Rain" }));
    edit(store, (d) => addPage(d, ""));
    const page3 = store.get().active;
    edit(store, (d) => ({ ...d, pages: [d.pages[2]!, d.pages[0]!, d.pages[1]!] }));
    edit(store, (d) => selectPage(d, page1));
    edit(store, (d) => selectPage(d, page3));
    edit(store, (d) => deletePage(d, page3));
    edit(store, (d) => removeDrawerItem(d, { kind: "claim", ref: "claim-7" }));

    const folded = foldStoryboard(record.entries(), CUR);
    expect(folded).toEqual(store.get());
    // localStorage holds the same document.
    expect(sameContent(JSON.parse(storage.map.get(storyboardKey(CUR))!), store.get())).toBe(true);
    const ops = opsOf(record);
    expect(ops).not.toContain("replace");
    expect(ops).not.toContain("block-update");
    for (const op of ["create", "page-add", "page-rename", "page-delete", "page-select", "page-order", "block-insert", "block-move", "block-remove", "text", "drawing", "artifact", "claim", "drawer-add", "drawer-remove"] as const) {
      expect(ops, op).toContain(op);
    }
    // Typing wrote one `text` entry ("The town floods"), the title one `page-rename`, the held moment one `artifact`.
    const es = storyboardEntries(record.entries(), CUR);
    expect(es.filter((e) => e.op === "text").map((e) => (e.op === "text" ? e.text : ""))).toEqual(["The town floods"]);
    expect(es.filter((e) => e.op === "page-rename").map((e) => (e.op === "page-rename" ? e.title : ""))).toEqual(["Why it floods"]);
    expect(es.filter((e) => e.op === "artifact" && e.moment === 5)).toEqual([]);
    // How each card came in.
    expect(es.filter((e) => e.op === "block-insert").map((e) => (e.op === "block-insert" ? [e.block.id, e.via] : []))).toEqual([
      ["run-1", "drawer"], ["claim-1", "drawer"], ["text-1", "typing"], ["claim-1:run:item-3", "claim"], ["art-1", "run-card"], ["art-2", "moment"], ["text-2", "typing"],
    ]);
    // The drawing as saved, with its view id and shapes.
    const d = es.find((e) => e.op === "drawing");
    expect(d && d.op === "drawing" ? [d.block, d.view, d.shapes.length] : null).toEqual(["art-1", "graph:area", 2]);
    // The record's time stamp is the clock's, never an op's place.
    for (const e of es) expect(e.at).toBeGreaterThan(1_765_400_000_000);
    expect(store.status()).toMatchObject({ source: "fresh", held: false, problem: null });

    // The exported record reads back (every entry passes the check on import) and folds to the same document.
    const back = parseJsonl(exportJsonl(record.entries()));
    expect(exportJsonl(back)).toBe(exportJsonl(record.entries()));
    expect(foldStoryboard(back, CUR)).toEqual(store.get());
  });

  it("diffStoryboard + applyStoryOps reach any document, falling back to `replace` only when they must", () => {
    const a = freshStoryboard();
    const b: Storyboard = { ...addPage(a, "x"), drawer: [{ kind: "run", ref: "i" }] };
    expect(applyStoryOps(a, diffStoryboard(a, b))).toEqual(b);
    // A drawer in a new order has no op: the whole document, once.
    const c: Storyboard = { ...b, drawer: [{ kind: "run", ref: "i" }, { kind: "claim", ref: "j" }] };
    const swapped: Storyboard = { ...c, drawer: [c.drawer[1]!, c.drawer[0]!] };
    expect(diffStoryboard(c, swapped).map((o) => o.op)).toEqual(["replace"]);
    expect(diffStoryboard(c, c)).toEqual([]);
  });
});

describe("plan 025 SB-R: the rebuild rule (the record wins)", () => {
  const session = () => {
    const record = newRecord();
    const first = journaled(record);
    const p = first.store.get().active;
    edit(first.store, (d) => insertBlock(d, p, 0, { id: "text-1", kind: "text", text: "Kept in the record" }));
    edit(first.store, (d) => addDrawerItem(d, { kind: "run", ref: "item-1" }));
    return { record, doc: first.store.get(), storage: first.storage };
  };

  it("no localStorage document (another device, cleared storage): rebuilt from the record, and saved", () => {
    const { record, doc } = session();
    const storage = memStorage();
    const again = journaled(record, storage);
    expect(again.store.get()).toEqual(doc);
    expect(again.store.status().source).toBe("rebuilt");
    expect(JSON.parse(storage.map.get(storyboardKey(CUR))!)).toEqual(doc);
  });

  it("a different localStorage document: the record wins and overwrites it", () => {
    const { record, doc } = session();
    const other = addPage(freshStoryboard(), "Not in the record");
    const storage = memStorage({ [storyboardKey(CUR)]: JSON.stringify(other) });
    const again = journaled(record, storage);
    expect(again.store.get()).toEqual(doc);
    expect(again.store.status().source).toBe("rebuilt");
    expect(JSON.parse(storage.map.get(storyboardKey(CUR))!)).toEqual(doc);
  });

  it("the same document in both: read from the record, localStorage untouched", () => {
    const { record, doc, storage } = session();
    const before = storage.map.get(storyboardKey(CUR));
    const again = journaled(record, storage);
    expect(again.store.get()).toEqual(doc);
    expect(again.store.status().source).toBe("record");
    expect(storage.map.get(storyboardKey(CUR))).toBe(before);
  });

  it("a storyboard made before SB-R (localStorage only) enters the record at its first change, blocks and all", () => {
    let old = addDrawerItem(freshStoryboard(), { kind: "claim", ref: "claim-2" });
    old = insertBlock(old, old.active, 0, { id: "text-0", kind: "text", text: "Old words" });
    old = insertBlock(old, old.active, 1, { id: "art-0", kind: "artifact", item: "item-1", views: ["graph:area"], flipped: false, annotations: [[]], drawings: { "graph:area": [pen("s", 5)] } });
    const record = newRecord();
    const { store } = journaled(record, memStorage({ [storyboardKey(CUR)]: JSON.stringify(old) }));
    expect(store.status().source).toBe("local");
    expect(opsOf(record)).toEqual([]);
    edit(store, (d) => renamePage(d, d.active, "Mine"));
    // `create` holds the pages without blocks; the blocks (the drawing apart) and the drawer follow, then the change.
    expect(opsOf(record)).toEqual(["create", "block-insert", "block-insert", "drawing", "drawer-add", "page-rename"]);
    expect(foldStoryboard(record.entries(), CUR)).toEqual(store.get());
  });

  it("another curriculum's entries are not this one's", () => {
    const { record } = session();
    expect(foldStoryboard(record.entries(), "wildfire-830")).toBeNull();
    expect(journaled(record, memStorage()).store.get()).toBeDefined();
  });
});

describe("plan 025 SB-R: size", () => {
  it("a drawing over the cap is refused: the document is unchanged, nothing is written, the refusal is told", () => {
    const record = newRecord();
    const { store, refused } = journaled(record);
    const p = store.get().active;
    const art: ArtifactBlock = { id: "art-1", kind: "artifact", item: "item-3", views: ["graph:area"], flipped: false, annotations: [[]], drawings: {} };
    edit(store, (d) => insertBlock(d, p, 0, art));
    const before = store.get();
    const count = record.entries().length;
    const huge = [pen("big", 4000)];
    expect(drawingTooLarge("art-1", "graph:area", huge)).toBe(true);
    expect(drawingTooLarge("art-1", "graph:area", [pen("small", 300)])).toBe(false);
    // The measure behind the cap's comment (contracts STORYBOARD_ENTRY_MAX_CHARS): about 40 characters a point, so
    // about 3,200 points fit.
    expect(drawingTooLarge("art-1", "graph:area", [pen("fits", 3150)])).toBe(false);
    expect(drawingTooLarge("art-1", "graph:area", [pen("over", 3300)])).toBe(true);
    edit(store, (d) => updateBlock(d, { ...art, drawings: { "graph:area": huge } }));
    expect(store.get()).toBe(before);
    expect(record.entries().length).toBe(count);
    expect(refused).toHaveLength(1);
    expect(refused[0]).toContain(String(STORYBOARD_ENTRY_MAX_CHARS));
    expect(store.status().problem).toContain("drawing");
  });
});
