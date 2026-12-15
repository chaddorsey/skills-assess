// @vitest-environment jsdom
// Plan 031, unit Q (Q2; docs/completion/031-Q.md): the caption box (features/tour-captions.ts createCaptionBox) draws a
// control's first-encounter words (`words`: its approved first-use gloss lines, or a proposed draft marked "[draft]"),
// one paragraph per line; a page anchor the bridge does not know is found through `ringRect` and placed in the viewport;
// `show` says whether the words are on screen. A caption row's behaviour is unchanged (tour-captions-box.test.ts).
import { FLOOD_ANCHORS, FLOOD_FRAMING_WORDS, type AnchorLookup, type Rect } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCaptionBox } from "./tour-captions";

const frame = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 700, x: 0, y: 0, right: 1000, bottom: 700, toJSON: () => ({}) }) } as unknown as HTMLIFrameElement;
const rects: Record<string, Rect> = {
  "side-panel": { x: 520, y: 50, width: 480, height: 600 },
  "rain-intensity": { x: 40, y: 600, width: 80, height: 40 },
  "gauge-2-tab": { x: 600, y: 50, width: 60, height: 30 },
};
const lookup = (id: string): AnchorLookup => (rects[id] ? { found: true, testId: id, rect: rects[id]! } : { found: false, testId: id });
const flood = { key: "flooding-model", vocabulary: { anchors: FLOOD_ANCHORS }, layout: { barControls: [], panel: { slides: false, panelAnchor: "side-panel", tabAnchor: null } } } as never;

describe("plan 031 Q: the caption box shows first-encounter words", () => {
  let restore: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    const orig = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (!this.classList.contains("tour-caption")) return orig.call(this);
      const h = 40 * this.querySelectorAll("p").length;
      return { x: 0, y: 0, left: 0, top: 0, width: 240, height: h, right: 240, bottom: h, toJSON: () => ({}) } as DOMRect;
    };
    Object.assign(window, { innerWidth: 1400, innerHeight: 900 });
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

  it("approved gloss lines, one paragraph each, no draft mark; show returns true", () => {
    const box = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS, {
      words: (a, r) => (a === "gauge-2-tab" && r === "W4-river-stage" ? [{ row: "W4-river-stage", text: "River Stage: one.", draft: false }, { row: "W4-cross-section", text: "Blue: two.", draft: false }] : null),
    });
    expect(box.show("gauge-2-tab", "W4-river-stage")).toBe(true);
    const b = boxes()[0]!;
    expect([...b.querySelectorAll("p")].map((p) => [p.dataset.row, p.textContent, p.dataset.wording ?? null])).toEqual([
      ["W4-river-stage", "River Stage: one.", null],
      ["W4-cross-section", "Blue: two.", null],
    ]);
    expect(b.style.pointerEvents).toBe("none");
    expect(box.showing()?.row).toBe("W4-river-stage");
  });

  it("a draft line is marked as a draft gloss line is", () => {
    const box = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS, { words: () => [{ row: "W-Q-x", text: "Proposed.", draft: true }] });
    expect(box.show("rain-intensity", "W-Q-x")).toBe(true);
    const p = boxes()[0]!.querySelector("p")!;
    expect(p.textContent).toBe("Proposed. [draft]");
    expect(p.dataset.wording).toBe("draft");
  });

  it("a row with neither caption nor first-encounter words is refused as before; show returns false", () => {
    const box = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS, { words: () => null });
    expect(box.show("rain-intensity", "W-Q-none")).toBe(false);
    expect(boxes()).toHaveLength(0);
    expect(box.log().at(-1)).toEqual({ row: "W-Q-none", anchor: "rain-intensity", shown: false, why: "the row is not an approved row" });
  });

  it("a page anchor (flood's open page) is found through ringRect and placed in the viewport, outside the frame", () => {
    const question: Rect = { x: 1100, y: 20, width: 200, height: 40 };
    const box = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS, {
      words: () => [{ row: "W4-tour-question", text: "Write the question.", draft: false }],
      ringRect: (a) => (a === "page:question" ? { found: true, testId: "q", rect: question } : null),
    });
    expect(box.show("page:question", "W4-tour-question")).toBe(true);
    expect(box.showing()!.rect.x + box.showing()!.rect.width).toBeGreaterThan(1000);
    // Without ringRect: not on screen, as before.
    const plain = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS, { words: () => [{ row: "W4-tour-question", text: "Write the question.", draft: false }] });
    expect(plain.show("page:question", "W4-tour-question")).toBe(false);
    expect(plain.log().at(-1)).toMatchObject({ shown: false, why: "anchor page:question is not on screen" });
  });

  it("no free place: not shown, show returns false (so the tour writes no tour-words entry)", () => {
    const box = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS, { words: () => [{ row: "W4-x", text: "x", draft: false }], avoid: () => [{ x: 0, y: 0, width: 1000, height: 700 }] });
    expect(box.show("rain-intensity", "W4-x")).toBe(false);
    expect(box.log().at(-1)).toMatchObject({ shown: false, why: "no free place beside rain-intensity" });
  });
});
