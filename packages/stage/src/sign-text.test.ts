// Task C1: text layout on a sign's board (sign-text.ts). A fixed-width
// stand-in measurer (0.55 em per character, about system-ui's average) keeps
// this in Node; the on-stage check is in e2e/family-ready.spec.ts.
import { describe, expect, it } from "vitest";
import { SIGN_TEXT_MIN_PX, layoutSignText, wrap, type Measure } from "./sign-text";

const measure: Measure = (t, px) => t.length * 0.55 * px;
// on-screen px per 0.5-unit cell at Hazbot's 160 px (~79.7 px per GLB unit): rabbit 1.0, crocodile 0.9, chick 0.62
const CELL = { rabbit: 0.5 * 79.7, crocodile: 0.5 * 79.7 * 0.9, chick: 0.5 * 79.7 * 0.62 };
const LONG = "The heavier ball falls faster because gravity pulls harder on things that weigh more.";

describe("C1: sign text layout", () => {
  it("wraps on words and breaks a word longer than the line", () => {
    expect(wrap("aa bb cc", 10, 0.55 * 10 * 5, measure)).toEqual(["aa bb", "cc"]);
    const broken = wrap("abcdefghijkl", 10, 0.55 * 10 * 6, measure);
    expect(broken.every((l) => measure(l, 10) <= 0.55 * 10 * 6)).toBe(true);
    expect(broken.join("").replace(/-/g, "")).toBe("abcdefghijkl");
  });

  for (const [id, cellPx] of Object.entries(CELL)) {
    it(`${id}: a short answer gets a small board at the preferred size; a long one a bigger board, never under ${SIGN_TEXT_MIN_PX} px`, () => {
      const short = layoutSignText("It floats.", measure, { cellPx });
      expect(short.overflow).toBe(false);
      expect(short.px).toBeGreaterThanOrEqual(SIGN_TEXT_MIN_PX);
      const long = layoutSignText(LONG, measure, { cellPx });
      expect(long.overflow).toBe(false);
      expect(long.px).toBeGreaterThanOrEqual(SIGN_TEXT_MIN_PX);
      expect(long.cols * long.rows).toBeGreaterThan(short.cols * short.rows);
      expect(long.cols).toBeGreaterThanOrEqual(long.rows);
      // every line fits the board's inner width
      for (const l of long.lines) expect(measure(l, long.px)).toBeLessThanOrEqual(long.cols * cellPx);
      expect(long.lines.join(" ")).toBe(LONG);
    });
  }

  it("too much text for the largest board: stays at the minimum size, cut with an ellipsis, overflow flagged", () => {
    const r = layoutSignText(LONG.repeat(6), measure, { cellPx: CELL.chick });
    expect(r.overflow).toBe(true);
    expect(r.px).toBe(SIGN_TEXT_MIN_PX);
    expect(r.lines.at(-1)!.endsWith("…")).toBe(true);
    expect([r.cols, r.rows]).toEqual([9, 4]);
  });
});
