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

  it("with W7 a draft and no drafts=1: no caption element exists", () => {
    expect(caption("?opening=modal")).toBeNull();
    const built = buildOpening(FLOOD_OPENING, "beside", on, {}, caption("?opening=beside"));
    expect(built.root.querySelector('[data-testid="opening-caption"]')).toBeNull();
    // Exactly the opening as built without the caption argument.
    expect(built.root.outerHTML.replace(/opening-transcript-\d+|opening-\d+-/g, "")).toBe(buildOpening(FLOOD_OPENING, "beside", on).root.outerHTML.replace(/opening-transcript-\d+|opening-\d+-/g, ""));
  });

  it("with drafts=1: the caption under the clip, marked as a draft", () => {
    const built = buildOpening(FLOOD_OPENING, "beside", on, {}, caption("?opening=beside&drafts=1"));
    const p = built.root.querySelector<HTMLElement>('[data-testid="opening-caption"]')!;
    expect(p.textContent).toBe("This is Silverton, a small town on a river. A big rain storm is on the way. [draft]");
    expect(p.dataset.wording).toBe("draft");
    expect(p.parentElement?.dataset.testid).toBe("opening-clip");
  });

  it("no Why? at the opening (D16): nothing labelled Why and no rationale control", () => {
    const built = buildOpening(FLOOD_OPENING, "beside", on, {}, caption("?drafts=1"));
    expect(built.root.textContent).not.toMatch(/Why/);
    expect(built.root.querySelectorAll("textarea")).toHaveLength(2);
  });
});
