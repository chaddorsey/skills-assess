import { describe, expect, it } from "vitest";
import {
  activePage, addDrawerItem, addPage, copyFromDrawer, createStoryStore, deletePage, freshStoryboard, insertAfter, insertBlock,
  loadStoryboard, moveBlock, parseStoryboard, removeBlock, removeDrawerItem, renamePage, selectPage, storyboardKey, updateBlock,
  type StorageLike,
} from "./store";
import type { Block, Storyboard } from "./types";

const t = (id: string, text = id): Block => ({ id, kind: "text", text });
const withBlocks = (ids: string[]): Storyboard => {
  const d = freshStoryboard();
  return { ...d, pages: [{ ...d.pages[0]!, blocks: ids.map((i) => t(i)) }] };
};
const order = (d: Storyboard): string[] => activePage(d).blocks.map((b) => b.id);
const memory = (init: Record<string, string> = {}): StorageLike & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};

describe("storyboard store: loading", () => {
  it("a missing, malformed or wrong-shaped value gives a fresh document with one empty page", () => {
    for (const raw of [null, "not json", "{}", JSON.stringify({ version: 2, pages: [], active: "", drawer: [] }), JSON.stringify({ version: 1, pages: [{ id: "p", title: "x", blocks: [{ id: "b", kind: "video" }] }], active: "p", drawer: [] })]) {
      const d = loadStoryboard("geo", memory(raw === null ? {} : { [storyboardKey("geo")]: raw }));
      expect(d.version).toBe(1);
      expect(d.pages).toHaveLength(1);
      expect(d.pages[0]!.blocks).toEqual([]);
      expect(d.active).toBe(d.pages[0]!.id);
      expect(d.drawer).toEqual([]);
    }
  });
  it("a storage that throws is treated as empty", () => {
    const d = loadStoryboard("geo", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
    expect(d.pages).toHaveLength(1);
  });
  it("an unknown active page falls back to the first", () => {
    const raw = JSON.stringify({ version: 1, pages: [{ id: "p1", title: "", blocks: [] }], active: "gone", drawer: [] });
    expect(parseStoryboard(raw)!.active).toBe("p1");
  });
  it("the store writes through under storyboard:<curriculum> and reads it back", () => {
    const mem = memory();
    const s = createStoryStore("geo-flood", mem);
    const seen: number[] = [];
    s.subscribe((d) => seen.push(d.pages.length));
    s.set(addPage(s.get(), "Two"));
    expect(seen).toEqual([2]);
    expect(Object.keys(mem.data)).toEqual(["storyboard:geo-flood"]);
    expect(createStoryStore("geo-flood", mem).get().pages.map((p) => p.title)).toEqual(["", "Two"]);
  });
});

describe("storyboard store: pages", () => {
  it("add, rename, select and delete", () => {
    let d = freshStoryboard();
    const first = d.pages[0]!.id;
    d = addPage(d, "B");
    expect(d.pages).toHaveLength(2);
    expect(d.active).toBe(d.pages[1]!.id);
    d = renamePage(d, first, "A");
    expect(d.pages.map((p) => p.title)).toEqual(["A", "B"]);
    d = selectPage(d, first);
    expect(d.active).toBe(first);
    const second = d.pages[1]!.id;
    d = selectPage(d, second);
    d = deletePage(d, second);
    expect(d.pages.map((p) => p.id)).toEqual([first]);
    expect(d.active).toBe(first);
    expect(deletePage(d, first)).toBe(d); // never the last page
  });
  it("ops never change the given document", () => {
    const d = freshStoryboard();
    const before = JSON.stringify(d);
    addPage(d);
    renamePage(d, d.pages[0]!.id, "x");
    insertBlock(d, d.pages[0]!.id, 0, t("a"));
    addDrawerItem(d, { kind: "run", ref: "r1" });
    expect(JSON.stringify(d)).toBe(before);
  });
});

describe("storyboard store: blocks", () => {
  it("insert at a clamped gap", () => {
    const d = withBlocks(["a", "b"]);
    const p = d.pages[0]!.id;
    expect(order(insertBlock(d, p, 1, t("x")))).toEqual(["a", "x", "b"]);
    expect(order(insertBlock(d, p, 99, t("x")))).toEqual(["a", "b", "x"]);
    expect(order(insertBlock(d, p, -3, t("x")))).toEqual(["x", "a", "b"]);
  });
  it("move to a gap counted before the move", () => {
    const d = withBlocks(["a", "b", "c", "d"]);
    expect(order(moveBlock(d, "a", 3))).toEqual(["b", "c", "a", "d"]);
    expect(order(moveBlock(d, "a", 4))).toEqual(["b", "c", "d", "a"]);
    expect(order(moveBlock(d, "d", 0))).toEqual(["d", "a", "b", "c"]);
    expect(order(moveBlock(d, "c", 1))).toEqual(["a", "c", "b", "d"]);
    expect(moveBlock(d, "b", 1)).toBe(d);
    expect(moveBlock(d, "b", 2)).toBe(d);
    expect(moveBlock(d, "zz", 0)).toBe(d);
  });
  it("update, remove and insertAfter find the block's page", () => {
    let d = addPage(withBlocks(["a", "b"]));
    d = updateBlock(d, t("a", "new words"));
    expect(d.pages[0]!.blocks[0]).toEqual(t("a", "new words"));
    d = insertAfter(d, "a", [{ id: "r", kind: "run", item: "i1" }, { id: "r2", kind: "run", item: "i2" }]);
    expect(d.pages[0]!.blocks.map((b) => b.id)).toEqual(["a", "r", "r2", "b"]);
    d = removeBlock(d, "r");
    expect(d.pages[0]!.blocks.map((b) => b.id)).toEqual(["a", "r2", "b"]);
    expect(d.pages[1]!.blocks).toEqual([]);
  });
});

describe("storyboard store: the drawer", () => {
  it("adds without duplicates and removes", () => {
    let d = freshStoryboard();
    d = addDrawerItem(d, { kind: "run", ref: "r1" });
    const same = addDrawerItem(d, { kind: "run", ref: "r1" });
    expect(same).toBe(d);
    d = addDrawerItem(d, { kind: "claim", ref: "r1" });
    expect(d.drawer).toEqual([{ kind: "run", ref: "r1" }, { kind: "claim", ref: "r1" }]);
    d = removeDrawerItem(d, { kind: "run", ref: "r1" });
    expect(d.drawer).toEqual([{ kind: "claim", ref: "r1" }]);
  });
  it("copyFromDrawer makes a new card block with a fresh id each time", () => {
    const a = copyFromDrawer({ kind: "claim", ref: "c7" });
    const b = copyFromDrawer({ kind: "claim", ref: "c7" });
    expect(a).toMatchObject({ kind: "claim", claim: "c7", expanded: false, runs: [] });
    expect(a.id).not.toBe(b.id);
    expect(copyFromDrawer({ kind: "run", ref: "item-3" })).toMatchObject({ kind: "run", item: "item-3" });
  });
});
