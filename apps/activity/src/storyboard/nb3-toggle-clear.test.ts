// @vitest-environment jsdom
// Plan 029, "Owner's answers (2026-12-11, verbatim), and a bug report", unit NB3 (docs/completion/029-NB3.md): on a
// page without the central-question band (wildfire), the wide notebook's top row starts at the top of the page, and
// the storyboard toggle (fixed, top 10px, right 14px, 44x44) sat exactly over its contract control (measured live:
// at 1440x900 the control at x 1384..1414, y 22..48; the toggle at x 1382..1426, y 10..54). The storyboard's style
// moves the control left, clear of the toggle, only there: wide, and no band. Narrow, or with the band (flood, whose
// notebook starts below the band at y 80), nothing changes.
import { beforeEach, describe, expect, it } from "vitest";
import { NB3_EXPAND_CLEAR_PX, storyboardCss } from "./shell";

// The toggle's place (shell.ts `.sb-toggle`) and the wide notebook's measured right inset of its control (the
// control's right edge at 100vw - 26px, at 1440x900 and 1280x800).
const TOGGLE_RIGHT = 14;
const TOGGLE_WIDTH = 44;
const EXPAND_RIGHT_INSET = 26;

function page(band: boolean, wide: boolean): HTMLElement {
  document.head.innerHTML = `<style>${storyboardCss("font.ttf")}</style>`;
  // The band is a child of <body> (features/question.ts), as measured live on flood a2p1.
  document.body.innerHTML = `${band ? '<section class="cq-band"></section>' : ""}<main class="surface"><div class="surface-left" data-notebook="${wide ? "wide" : "side"}"><section class="notebook"><div class="notebook-tabs"><button class="notebook-expand"></button></div></section></div></main>`;
  return document.querySelector<HTMLElement>(".notebook-expand")!;
}

describe("NB3: the wide notebook's contract control clear of the storyboard toggle", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = "";
  });

  it("the shift puts the control's right edge at least 8px left of the toggle's left edge", () => {
    const expandRight = EXPAND_RIGHT_INSET + NB3_EXPAND_CLEAR_PX;
    expect(expandRight - (TOGGLE_RIGHT + TOGGLE_WIDTH)).toBeGreaterThanOrEqual(8);
  });

  it("wide, without the band: the control is moved left", () => {
    expect(getComputedStyle(page(false, true)).marginRight).toBe(`${NB3_EXPAND_CLEAR_PX}px`);
  });

  it("narrow, or with the band: no rule applies", () => {
    expect(getComputedStyle(page(false, false)).marginRight).not.toBe(`${NB3_EXPAND_CLEAR_PX}px`);
    expect(getComputedStyle(page(true, true)).marginRight).not.toBe(`${NB3_EXPAND_CLEAR_PX}px`);
  });

  it("the rule is in the storyboard's style only (without the storyboard, nothing of it exists)", () => {
    expect(storyboardCss("f")).toContain(`body:not(:has(.cq-band)) .surface-left[data-notebook="wide"] .notebook-expand { margin-right: ${NB3_EXPAND_CLEAR_PX}px; }`);
  });
});
