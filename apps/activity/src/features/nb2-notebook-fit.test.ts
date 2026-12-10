// @vitest-environment jsdom
// Unit NB2 (owner's report 2026-12-10, docs/completion/024-NB2.md): "Long sub-questions seem to expand past the sidebar
// drawer". Measured cause: the card's "Attach to" select lists each sub-question as an option, so its intrinsic width is
// the longest sub-question's; the claim lists' grid items and the inline-flex label passed that min-content up, and the
// thinking region (index.html's `.surface-thinking { align-self: start }`, so fit-content) grew to it, past the page.
// These pin the CSS rules that keep everything in the notebook within its page. jsdom does no layout: the browser check
// is e2e/nb2-notebook-fit.spec.ts.
import { describe, expect, it } from "vitest";
import { CLAIM_CARDS_CSS } from "./claim-cards";
import { NOTEBOOK_FONT_URL, notebookCss } from "./notebook";

function rules(css: string): CSSStyleRule[] {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  const out = [...style.sheet!.cssRules].filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
  style.remove();
  return out;
}
// The declared value of `prop` in the rule whose selector list includes `selector` (the last such rule wins).
function declared(css: string, selector: string, prop: string): string {
  const hits = rules(css).filter((r) => r.selectorText.split(",").map((s) => s.trim()).includes(selector) && r.style.getPropertyValue(prop) !== "");
  return hits.at(-1)?.style.getPropertyValue(prop) ?? "";
}

describe("NB2: nothing in the notebook is wider than its page", () => {
  it("the thinking region is capped at the page's width", () => {
    expect(declared(notebookCss(NOTEBOOK_FONT_URL), ".notebook-page > .surface-thinking", "max-width")).toBe("100%");
  });

  it("each claim list is one column of the list's own width (minmax(0, 1fr))", () => {
    for (const sel of [".claim-pinned", ".claim-list", ".claim-past-list", ".claim-subq-list", ".claim-subq-claims", ".claim-marks", ".claim-edit"]) {
      expect(declared(CLAIM_CARDS_CSS, sel, "grid-template-columns"), sel).toMatch(/^minmax\(0(px)?, 1fr\)$/);
    }
  });

  it("the Attach to label and its select may shrink below their options' width", () => {
    expect(declared(CLAIM_CARDS_CSS, ".claim-attach-label", "min-width")).toBe("0px");
    expect(declared(CLAIM_CARDS_CSS, ".claim-attach-label", "max-width")).toBe("100%");
    expect(declared(CLAIM_CARDS_CSS, ".claim-attach-target", "min-width")).toBe("0px");
    expect(declared(CLAIM_CARDS_CSS, ".claim-edit-run", "min-width")).toBe("0px");
  });

  it("long words wrap (never cut off) in sub-questions, claim text and the attached-claim rows; a Detach button's word does not", () => {
    for (const sel of [".claim-subq", ".claim-subq-text", ".claim-text", ".claim-mark", ".claim-subq-claim"]) {
      expect(declared(CLAIM_CARDS_CSS, sel, "overflow-wrap"), sel).toBe("anywhere");
    }
    expect(declared(CLAIM_CARDS_CSS, ".claim-mark > button", "overflow-wrap")).toBe("normal");
    expect(declared(CLAIM_CARDS_CSS, ".claim-subq-claim > button", "overflow-wrap")).toBe("normal");
  });
});
