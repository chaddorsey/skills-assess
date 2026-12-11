// @vitest-environment jsdom
// Plan 025 round 5, SB-reorder (unit SB-G): the page tabs reorder by drag (an insertion marker) and by Alt+Arrow.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mountStoryboard, type StoryboardMount } from "./shell";
import { emptySources, placeholderAnnotate, placeholderDrawShapes, placeholderRenderCard, placeholderRenderDrawerItem } from "./placeholders";
import { addPage, renamePage, type StorageLike } from "./store";

const memory = (): StorageLike => {
  const data: Record<string, string> = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};
let sb: StoryboardMount;
const tabs = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[data-testid="storyboard-tab"]')];
const titles = (): string[] => sb.store.get().pages.map((p) => p.title);
// jsdom lays nothing out: each tab is 100 px wide, side by side from x = 0.
const layOut = (): void => {
  tabs().forEach((t, i) => {
    t.getBoundingClientRect = () => ({ left: i * 100, right: i * 100 + 96, width: 96, top: 0, bottom: 40, height: 40, x: i * 100, y: 0, toJSON: () => ({}) }) as DOMRect;
  });
};
const pointer = (target: EventTarget, type: string, x: number): void => {
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 10, button: 0 }));
};

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  sb = mountStoryboard({ search: "", curriculum: "geo", sources: emptySources, renderCard: placeholderRenderCard, renderDrawerItem: placeholderRenderDrawerItem, annotate: placeholderAnnotate, drawShapes: placeholderDrawShapes, storage: memory() });
  let d = addPage(addPage(sb.store.get()));
  d.pages.forEach((p, i) => (d = renamePage(d, p.id, ["A", "B", "C"][i]!)));
  // The first page active.
  sb.store.set({ ...d, active: d.pages[0]!.id });
});
afterEach(() => sb.destroy());

describe("SB-reorder: page tabs", () => {
  it("a drag past the threshold shows the marker and drops the tab at the gap; the click after it selects nothing", () => {
    layOut();
    const active = sb.store.get().active;
    const b = tabs()[1]!.querySelector<HTMLElement>(".sb-tab-title")!;
    pointer(b, "pointerdown", 150);
    pointer(document, "pointermove", 152);
    const marker = document.querySelector<HTMLElement>('[data-testid="storyboard-tab-marker"]')!;
    expect(marker.hidden).toBe(true);
    pointer(document, "pointermove", 290);
    expect(marker.hidden).toBe(false);
    expect(marker.dataset.gap).toBe("3");
    pointer(document, "pointerup", 290);
    // The click the browser sends after the pointerup lands on the tab under the pointer (now B, the last tab).
    tabs()[2]!.querySelector<HTMLElement>(".sb-tab-title")!.click();
    expect(titles()).toEqual(["A", "C", "B"]);
    expect(marker.hidden).toBe(true);
    expect(sb.store.get().active).toBe(active);
  });
  it("a press without a drag still selects the tab, and moves nothing", () => {
    layOut();
    const b = tabs()[1]!.querySelector<HTMLElement>(".sb-tab-title")!;
    pointer(b, "pointerdown", 150);
    pointer(document, "pointerup", 151);
    b.click();
    expect(titles()).toEqual(["A", "B", "C"]);
    expect(sb.store.get().active).toBe(sb.store.get().pages[1]!.id);
  });
  it("Alt+ArrowRight / Alt+ArrowLeft on a focused tab move it one place and keep the focus on it", () => {
    const id = sb.store.get().pages[0]!.id;
    const key = (k: string, alt = true): void => {
      const t = tabs().find((x) => x.dataset.pageId === id)!.querySelector<HTMLElement>(".sb-tab-title")!;
      t.focus();
      t.dispatchEvent(new KeyboardEvent("keydown", { key: k, altKey: alt, bubbles: true, cancelable: true }));
    };
    key("ArrowRight");
    expect(titles()).toEqual(["B", "A", "C"]);
    expect((document.activeElement as HTMLElement).closest<HTMLElement>(".sb-tab")!.dataset.pageId).toBe(id);
    key("ArrowRight");
    key("ArrowRight");
    expect(titles()).toEqual(["B", "C", "A"]);
    key("ArrowLeft");
    expect(titles()).toEqual(["B", "A", "C"]);
    key("ArrowLeft", false);
    expect(titles()).toEqual(["B", "A", "C"]);
  });
});
