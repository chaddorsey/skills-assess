// Plan 025 round 5, SB-reorder (unit SB-G): `movePage`, in its own file so store.test.ts (unit SB-R's) is untouched.
import { describe, expect, it } from "vitest";
import { addPage, freshStoryboard, movePage, renamePage } from "./store";
import type { Storyboard } from "./types";

const three = (): Storyboard => {
  let d = freshStoryboard();
  d = addPage(addPage(d));
  d.pages.forEach((p, i) => (d = renamePage(d, p.id, ["A", "B", "C"][i]!)));
  return d;
};
const titles = (d: Storyboard): string[] => d.pages.map((p) => p.title);

describe("movePage", () => {
  it("moves a page to the index it ends at; the active page and the blocks unchanged", () => {
    const d = three();
    const [a, b, c] = d.pages.map((p) => p.id);
    expect(titles(movePage(d, a!, 2))).toEqual(["B", "C", "A"]);
    expect(titles(movePage(d, c!, 0))).toEqual(["C", "A", "B"]);
    expect(titles(movePage(d, b!, 0))).toEqual(["B", "A", "C"]);
    expect(movePage(d, a!, 2).active).toBe(d.active);
    expect(movePage(d, a!, 2).pages.find((p) => p.id === a)).toBe(d.pages[0]);
  });
  it("clamps the index; an unknown id or no move returns the same document", () => {
    const d = three();
    const a = d.pages[0]!.id;
    expect(titles(movePage(d, a, 99))).toEqual(["B", "C", "A"]);
    expect(movePage(d, a, -5)).toBe(d);
    expect(movePage(d, a, 0)).toBe(d);
    expect(movePage(d, "nope", 1)).toBe(d);
  });
});
