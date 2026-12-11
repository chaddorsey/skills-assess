// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountStoryboard, SHELL_WORDS, type StoryboardMount } from "./shell";
import { gapAt } from "./editor";
import { emptySources, placeholderAnnotate, placeholderDrawShapes, placeholderRenderCard, placeholderRenderDrawerItem } from "./placeholders";
import { activePage, type StorageLike } from "./store";
import type { Storyboard } from "./types";

const memory = (): StorageLike => {
  const data: Record<string, string> = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};
let sb: StoryboardMount;
let debug: Record<string, unknown>;
const q = <T extends Element = HTMLElement>(id: string): T => document.querySelector<T>(`[data-testid="${id}"]`)!;
const qa = (id: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)];

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  debug = {};
  sb = mountStoryboard({
    search: "?storyboard=1",
    curriculum: "geo",
    sources: emptySources,
    renderCard: placeholderRenderCard,
    renderDrawerItem: placeholderRenderDrawerItem,
    annotate: placeholderAnnotate,
    drawShapes: placeholderDrawShapes,
    word: () => "",
    debug,
    storage: memory(),
  });
});
afterEach(() => {
  sb.destroy();
  vi.useRealTimers();
});

describe("gapAt", () => {
  const r = (left: number, top: number, w = 100, h = 50) => ({ left, top, right: left + w, bottom: top + h });
  // Two rows: [0 1 2] at top 0, [3 4] at top 100.
  const rects = [r(0, 0), r(120, 0), r(240, 0), r(0, 100), r(120, 100)];
  it("finds the gap nearest the pointer, row by row", () => {
    expect(gapAt(rects, 10, 10).gap).toBe(0);
    expect(gapAt(rects, 90, 10).gap).toBe(1);
    expect(gapAt(rects, 400, 10).gap).toBe(3);
    expect(gapAt(rects, 30, 120).gap).toBe(3);
    expect(gapAt(rects, 160, 120).gap).toBe(4);
    expect(gapAt(rects, 900, 900).gap).toBe(5);
    expect(gapAt(rects, 900, -50).gap).toBe(3);
    expect(gapAt([], 5, 5).gap).toBe(0);
  });
  it("puts the marker between two blocks", () => {
    const hit = gapAt(rects, 115, 20);
    expect(hit.x).toBe(110);
    expect([hit.top, hit.bottom]).toEqual([0, 50]);
  });
});

describe("the shell", () => {
  it("mounts the toggle, a closed panel, one untitled page and an empty drawer with its hint", () => {
    expect(q("storyboard-toggle").getAttribute("aria-label")).toBe(SHELL_WORDS["W-SB-toggle"]);
    expect(q("storyboard").dataset.open).toBe("false");
    expect(qa("storyboard-tab")).toHaveLength(1);
    expect(q<HTMLInputElement>("storyboard-tab-title").placeholder).toBe("Untitled page");
    expect(qa("storyboard-tab-delete")).toHaveLength(0);
    expect(q("storyboard-drawer-empty").textContent).toBe(SHELL_WORDS["W-SB-drawer-empty"]);
    expect(document.getElementById("storyboard-style")).not.toBeNull();
  });
  it("the toggle and Escape open and close it", () => {
    q("storyboard-toggle").click();
    expect(sb.isOpen()).toBe(true);
    expect(q("storyboard-toggle").getAttribute("aria-expanded")).toBe("true");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(sb.isOpen()).toBe(false);
  });
  it("adds, renames and deletes pages (delete behind a confirm)", () => {
    q("storyboard-add-page").click();
    expect(qa("storyboard-tab")).toHaveLength(2);
    const title = q<HTMLInputElement>("storyboard-tab-title");
    title.value = "Why it floods";
    title.dispatchEvent(new Event("input"));
    expect(activePage(sb.store.get()).title).toBe("Why it floods");
    q("storyboard-tab-select").click();
    expect(sb.status().activeTitle).toBe("");
    expect(q("storyboard-tab-select").textContent).toBe("Why it floods");
    q("storyboard-tab-delete").click();
    expect(q("storyboard-delete-confirm").hidden).toBe(false);
    q("storyboard-delete-no").click();
    expect(sb.status().pages).toBe(2);
    q("storyboard-tab-delete").click();
    q("storyboard-delete-yes").click();
    expect(sb.status().pages).toBe(1);
    expect(sb.status().activeTitle).toBe("Why it floods");
  });
  it("addToDrawer adds once, pulses the toggle while closed, and a tile can be removed", () => {
    sb.addToDrawer({ kind: "run", ref: "item-1" });
    sb.addToDrawer({ kind: "run", ref: "item-1" });
    sb.addToDrawer({ kind: "claim", ref: "claim-2" });
    expect(qa("storyboard-drawer-tile")).toHaveLength(2);
    expect(q("storyboard-toggle").classList.contains("sb-pulse")).toBe(true);
    q("storyboard-drawer-remove").click();
    expect(sb.store.get().drawer).toEqual([{ kind: "claim", ref: "claim-2" }]);
  });
  it("Enter on a tile puts a copy on the page; the tile stays", () => {
    sb.addToDrawer({ kind: "run", ref: "item-1" });
    q("storyboard-drawer-tile").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    q("storyboard-drawer-tile").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const blocks = activePage(sb.store.get()).blocks;
    expect(blocks.map((b) => b.kind)).toEqual(["run", "run"]);
    expect(blocks[0]!.id).not.toBe(blocks[1]!.id);
    expect(qa("storyboard-card")).toHaveLength(2);
    expect(sb.store.get().drawer).toHaveLength(1);
  });
  it("the debug handle", () => {
    const h = debug.storyboard as { open(): void; close(): void; doc(): Storyboard; set(d: Storyboard): void; status(): { open: boolean; tool: string } };
    h.open();
    expect(h.status()).toMatchObject({ open: true, tool: "move" });
    const d = h.doc();
    h.set({ ...d, drawer: [{ kind: "claim", ref: "c" }] });
    expect(qa("storyboard-drawer-tile")).toHaveLength(1);
    h.close();
    expect(sb.isOpen()).toBe(false);
  });
});

describe("the editor", () => {
  const page = (): Storyboard => sb.store.get();
  const put = (blocks: Storyboard["pages"][number]["blocks"]): void => {
    const d = page();
    sb.store.set({ ...d, pages: d.pages.map((p) => (p.id === d.active ? { ...p, blocks } : p)) });
  };
  it("cards move with Alt+Arrow and are removed with Delete", () => {
    put([{ id: "a", kind: "run", item: "1" }, { id: "b", kind: "run", item: "2" }, { id: "c", kind: "claim", claim: "3", expanded: false, runs: [] }]);
    const card = (id: string) => document.querySelector<HTMLElement>(`[data-block-id="${id}"]`)!;
    card("a").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, bubbles: true }));
    expect(activePage(page()).blocks.map((b) => b.id)).toEqual(["b", "a", "c"]);
    expect(qa("storyboard-card").map((e) => e.dataset.blockId)).toEqual(["b", "a", "c"]);
    card("c").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", altKey: true, bubbles: true }));
    expect(activePage(page()).blocks.map((b) => b.id)).toEqual(["b", "c", "a"]);
    card("b").dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
    expect(activePage(page()).blocks.map((b) => b.id)).toEqual(["c", "a"]);
    document.querySelector<HTMLElement>(`[data-block-id="a"] [data-testid="storyboard-card-remove"]`)!.click();
    expect(activePage(page()).blocks.map((b) => b.id)).toEqual(["c"]);
  });
  it("typing saves after a pause without rebuilding the editable; an emptied block is removed on blur", () => {
    vi.useFakeTimers();
    put([{ id: "t", kind: "text", text: "Rain" }]);
    const edit = q("storyboard-text-edit");
    expect(edit.textContent).toBe("Rain");
    edit.focus();
    edit.textContent = "Rain falls";
    edit.dispatchEvent(new Event("input"));
    expect(activePage(page()).blocks[0]).toMatchObject({ text: "Rain" });
    vi.advanceTimersByTime(350);
    expect(activePage(page()).blocks[0]).toMatchObject({ text: "Rain falls" });
    expect(q("storyboard-text-edit")).toBe(edit);
    edit.textContent = "  ";
    edit.dispatchEvent(new Event("input"));
    edit.dispatchEvent(new FocusEvent("blur"));
    expect(activePage(page()).blocks).toEqual([]);
  });
  it("double-clicking empty paper starts a text block; the T tool starts one with a click", () => {
    q("storyboard-flow").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect(activePage(page()).blocks.map((b) => b.kind)).toEqual(["text"]);
    expect(document.activeElement).toBe(q("storyboard-text-edit"));
    q("storyboard-tool-type").click();
    expect(sb.status().tool).toBe("type");
    q("storyboard-flow").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(activePage(page()).blocks).toHaveLength(1); // the first, emptied, was removed on blur; a new one is focused
    expect(document.activeElement).toBe(q("storyboard-text-edit"));
  });
  it("a changed card block is redrawn; an unchanged one is kept", () => {
    put([{ id: "a", kind: "run", item: "1" }, { id: "b", kind: "run", item: "2" }]);
    const [a, b] = qa("storyboard-card").map((e) => e.firstElementChild);
    put([{ id: "a", kind: "run", item: "1" }, { id: "b", kind: "run", item: "9" }]);
    const [a2, b2] = qa("storyboard-card").map((e) => e.firstElementChild);
    expect(a2).toBe(a);
    expect(b2).not.toBe(b);
    expect(b2!.textContent).toContain("9");
  });
});
