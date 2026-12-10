// @vitest-environment jsdom
// Plan 024, round 4, FR-a4p7 (unit AP4; docs/completion/024-AP4.md; the owner, 2026-12-09, verbatim: "FR-a4p7: CHANGED
// to \"Put it on the Levees caption\""): the caption box (features/tour-captions.ts createCaptionBox) draws a second row
// for the anchor it is already captioning as a second line of the same box, in order; a row for another anchor still
// replaces it (a1p7's two stops); clearing ends every row shown.
import { FLOOD_ANCHORS, FLOOD_FRAMING_WORDS, type AnchorLookup, type Rect } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCaptionBox } from "./tour-captions";

const frame = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900, x: 0, y: 0, right: 1440, bottom: 900, toJSON: () => ({}) }) } as unknown as HTMLIFrameElement;
const rects: Record<string, Rect> = {
  "side-panel": { x: 720, y: 50, width: 720, height: 690 },
  "maps-tab": { x: 730, y: 50, width: 80, height: 30 },
  "levees-button": { x: 440, y: 743, width: 60, height: 60 },
  "start-stop-button": { x: 560, y: 743, width: 60, height: 60 },
};
const lookup = (id: string): AnchorLookup => (rects[id] ? { found: true, testId: id, rect: rects[id]! } : { found: false, testId: id });
const flood = { key: "flooding-model", vocabulary: { anchors: FLOOD_ANCHORS }, layout: { barControls: ["levees-button", "start-stop-button"], panel: { slides: false, panelAnchor: "side-panel", tabAnchor: null } } } as never;
const text = (id: string): string => FLOOD_FRAMING_WORDS.find((r) => r.id === id)!.text!;

describe("plan 024 AP4 (FR-a4p7): two rows on one anchor share the caption box", () => {
  let restore: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom lays nothing out: a caption box is 240 wide and 40 high per line.
    const orig = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (!this.classList.contains("tour-caption")) return orig.call(this);
      const h = 40 * this.querySelectorAll("p").length;
      return { x: 0, y: 0, left: 0, top: 0, width: 240, height: h, right: 240, bottom: h, toJSON: () => ({}) } as DOMRect;
    };
    restore = () => {
      HTMLElement.prototype.getBoundingClientRect = orig;
    };
  });
  afterEach(() => {
    restore();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });
  const boxes = () => [...document.querySelectorAll<HTMLElement>("[data-testid=tour-caption]")];

  it("the Levees step: a4p5's line, then a4p7's added below it in the one box; cleared together", () => {
    const box = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS);
    box.show("levees-button", "W-FR-a4p5-aff-1");
    box.show("levees-button", "W-FR-a4p7-aff-1");
    expect(boxes()).toHaveLength(1);
    const b = boxes()[0]!;
    expect([...b.querySelectorAll("p")].map((p) => [p.dataset.row, p.textContent])).toEqual([
      ["W-FR-a4p5-aff-1", text("W-FR-a4p5-aff-1")],
      ["W-FR-a4p7-aff-1", "To try another plan, press Restart and move your levees."],
    ]);
    expect(b.dataset.row).toBe("W-FR-a4p5-aff-1");
    expect(b.dataset.rows).toBe("W-FR-a4p5-aff-1 W-FR-a4p7-aff-1");
    expect(b.style.pointerEvents).toBe("none");
    const showing = box.showing()!;
    expect(showing.rows).toEqual(["W-FR-a4p5-aff-1", "W-FR-a4p7-aff-1"]);
    expect(showing.rect.height).toBe(80);
    box.clear("the tour finished");
    expect(boxes()).toHaveLength(0);
    expect(box.log().map((l) => ("shown" in l ? [l.row, l.shown] : [l.row, l.ended]))).toEqual([
      ["W-FR-a4p5-aff-1", true],
      ["W-FR-a4p7-aff-1", true],
      ["W-FR-a4p5-aff-1", "the tour finished"],
      ["W-FR-a4p7-aff-1", "the tour finished"],
    ]);
  });

  it("a row for another anchor still replaces the box (one at a time, as FR2 built)", () => {
    const box = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS);
    box.show("maps-tab", "W-FR-a1p7-aff-3");
    box.show("levees-button", "W-FR-a4p5-aff-1");
    expect(boxes().map((b) => b.dataset.rows)).toEqual(["W-FR-a4p5-aff-1"]);
    expect(box.log().map((l) => ("shown" in l ? [l.row, l.shown] : [l.row, l.ended]))).toEqual([
      ["W-FR-a1p7-aff-3", true],
      ["W-FR-a1p7-aff-3", "the next caption"],
      ["W-FR-a4p5-aff-1", true],
    ]);
  });

  it("a second row that is not approved is never drawn: FR2's guard (clear, then refuse and log) is unchanged", () => {
    const draft = FLOOD_FRAMING_WORDS.map((r) => (r.id === "W-FR-a4p7-aff-1" ? { ...r, status: "draft" as const } : r));
    const box = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, draft);
    box.show("levees-button", "W-FR-a4p5-aff-1");
    box.show("levees-button", "W-FR-a4p7-aff-1");
    expect(document.body.textContent).not.toContain(text("W-FR-a4p7-aff-1"));
    expect(box.log().at(-1)).toEqual({ row: "W-FR-a4p7-aff-1", anchor: "levees-button", shown: false, why: "the row is not an approved row" });
  });
});
