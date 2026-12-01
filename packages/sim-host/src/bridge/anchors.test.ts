// @vitest-environment jsdom
// Plan 004 amendment 89: the anchor lookup carries the control's corner radii.
import { describe, expect, it } from "vitest";
import { anchorRect } from "./anchors";
import type { ReachIn } from "./reach-in";

function reachFor(el: Element | null): ReachIn {
  return {
    // S7 (merge): anchors are found by locator.
    find: () => ({ ok: true, value: el }),
    frameRect: () => ({ x: 10, y: 20, width: 500, height: 400 }),
  } as unknown as ReachIn;
}
function button(style: string, w = 80, h = 30): HTMLElement {
  const b = document.createElement("button");
  b.setAttribute("style", style);
  document.body.appendChild(b);
  b.getBoundingClientRect = () => ({ left: 5, top: 6, width: w, height: h, right: 5 + w, bottom: 6 + h, x: 5, y: 6, toJSON() {} }) as DOMRect;
  return b;
}

const T = { by: "testId", testId: "t" } as const;

describe("anchorRect radii", () => {
  it("reports four corner radii in px, TL TR BR BL", () => {
    const b = button("border-radius: 8px 4px 2px 0px");
    const r = anchorRect(reachFor(b), "t", T);
    expect(r).toEqual({ found: true, testId: "t", rect: { x: 15, y: 26, width: 80, height: 30 }, radii: [8, 4, 2, 0] });
  });
  it("resolves a percentage against the width, capped at half the shorter side", () => {
    const r = anchorRect(reachFor(button("border-radius: 50%")), "t", T);
    expect(r.found && r.radii).toEqual([15, 15, 15, 15]);
  });
  it("reports zeros for a square control and stays plain data", () => {
    const r = anchorRect(reachFor(button("")), "t", T);
    expect(r.found && r.radii).toEqual([0, 0, 0, 0]);
    expect(structuredClone(r)).toEqual(r);
  });
  it("still reports not-found for a missing or zero-size element", () => {
    expect(anchorRect(reachFor(null), "t", T)).toEqual({ found: false, testId: "t" });
    expect(anchorRect(reachFor(button("", 0, 0)), "t", T)).toEqual({ found: false, testId: "t" });
  });
});
