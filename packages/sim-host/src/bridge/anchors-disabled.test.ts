// @vitest-environment jsdom
// Plan 031 iteration 3, I3-T5 (docs/completion/031-T.md): the anchor lookup says when a control is disabled, so Hazbot
// neither points at nor rings it (apps/activity realisers). Wildfire's Start is a MUI Button with `disabled` and the
// test id on the button itself (upstream components/icon-button.tsx).
import { describe, expect, it } from "vitest";
import { controlDisabled } from "./anchors";

const html = (s: string): Element => {
  const d = document.createElement("div");
  d.innerHTML = s;
  return d.firstElementChild!;
};

describe("controlDisabled", () => {
  it("a disabled button, an aria-disabled element, and a wrapper of one disabled control are disabled", () => {
    expect(controlDisabled(html('<button data-testid="start-button" disabled>Start</button>'))).toBe(true);
    expect(controlDisabled(html('<div aria-disabled="true">x</div>'))).toBe(true);
    expect(controlDisabled(html('<div data-testid="rain"><input type="range" disabled></div>'))).toBe(true);
  });
  it("an enabled control, or a wrapper holding several controls, is not", () => {
    expect(controlDisabled(html("<button>Start</button>"))).toBe(false);
    expect(controlDisabled(html("<div><button disabled>a</button><button>b</button></div>"))).toBe(false);
    expect(controlDisabled(html("<div>text</div>"))).toBe(false);
  });
});
