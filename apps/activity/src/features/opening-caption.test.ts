// @vitest-environment jsdom
// Plan 018, unit I3 (docs/completion/018-I3.md): the opening's scenario caption (the owner's answer c5), its words only
// through scaffoldWords (row W7-caption, TD5). The "Why?" I3 also named is withdrawn by the owner (D16): nothing at
// the opening asks it and no `rationale` is written there.
import { FLOOD_OPENING, OPENING_SCENARIO_CAPTIONS, WILDFIRE_OPENING } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { buildOpening } from "./opening";
import { scaffoldWording } from "./scaffold-words";

const on = { save: () => {}, start: () => {} };
const caption = (search: string) => scaffoldWording(OPENING_SCENARIO_CAPTIONS["flood-opening"]!, search);

describe("the scenario caption", () => {
  it("flood's opening names row W7-caption; wildfire's names none; the approved captions and questions are untouched", () => {
    expect(OPENING_SCENARIO_CAPTIONS).toEqual({ "flood-opening": "W7-caption" });
    expect(OPENING_SCENARIO_CAPTIONS[WILDFIRE_OPENING.id]).toBeUndefined();
    expect(FLOOD_OPENING.clip.captions).toEqual(["Floods affect people all over the world.", "They can damage homes and change landscapes.", "Floods may have affected you or people you know."]);
    expect(FLOOD_OPENING.questions.map((q) => q.id)).toEqual(["know", "wonder"]);
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W7-caption is approved (choice a), so the caption is shown without drafts=1, unmarked (was:
  // "with W7 a draft and no drafts=1: no caption element exists", caption null and the opening exactly as built without it).
  it("with W7 approved and no drafts=1: the caption under the clip, unmarked; with no caption, exactly the opening as built without it", () => {
    expect(caption("?opening=modal")).toEqual({ text: "This is Silverton, a small town on a river. A big rain storm is on the way.", draft: false });
    const built = buildOpening(FLOOD_OPENING, "beside", on, {}, caption("?opening=beside"));
    const p = built.root.querySelector<HTMLElement>('[data-testid="opening-caption"]')!;
    expect(p.textContent).toBe("This is Silverton, a small town on a river. A big rain storm is on the way.");
    expect(p.dataset.wording).toBeUndefined();
    // Exactly the opening as built without the caption argument.
    expect(buildOpening(FLOOD_OPENING, "beside", on, {}, null).root.outerHTML.replace(/opening-transcript-\d+|opening-\d+-/g, "")).toBe(buildOpening(FLOOD_OPENING, "beside", on).root.outerHTML.replace(/opening-transcript-\d+|opening-\d+-/g, ""));
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, so not marked with drafts=1 either (was: "marked as a draft", " [draft]" and
  // data-wording="draft").
  it("with drafts=1: the caption under the clip, not marked (approved)", () => {
    const built = buildOpening(FLOOD_OPENING, "beside", on, {}, caption("?opening=beside&drafts=1"));
    const p = built.root.querySelector<HTMLElement>('[data-testid="opening-caption"]')!;
    expect(p.textContent).toBe("This is Silverton, a small town on a river. A big rain storm is on the way.");
    expect(p.dataset.wording).toBeUndefined();
    // Plan 031 iteration 3, I3-T2 (named edit; was "opening-clip"): the caption heads the questions, shown after the clip,
    // not under the playing video; with the context deck it is not drawn (the deck's slide says it).
    expect(p.parentElement?.dataset.testid).toBe("opening-questions");
    expect(p.parentElement?.firstElementChild).toBe(p);
    expect(built.root.querySelector('[data-testid="opening-clip"] [data-testid="opening-caption"]')).toBeNull();
    const steps = { root: document.createElement("div"), adopt: () => {}, enter: () => {}, leave: () => {} };
    expect(buildOpening(FLOOD_OPENING, "beside", on, {}, caption("?opening=beside"), steps as never).root.querySelector('[data-testid="opening-caption"]')).toBeNull();
  });

  it("no Why? at the opening (D16): nothing labelled Why and no rationale control", () => {
    const built = buildOpening(FLOOD_OPENING, "beside", on, {}, caption("?drafts=1"));
    expect(built.root.textContent).not.toMatch(/Why/);
    expect(built.root.querySelectorAll("textarea")).toHaveLength(2);
  });
});
