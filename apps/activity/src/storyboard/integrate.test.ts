// Plan 025, unit SB-E: the editor's remove unchecks a claim's run; the moment card's shape; the one word table.
import { describe, expect, it } from "vitest";
import { removeWithClaim } from "./editor";
import { momentCard } from "./live";
import { freshStoryboard } from "./store";
import { storyWord } from "./words";
import type { Storyboard } from "./types";

describe("plan 025 SB-E", () => {
  it("removing a claim's run card unchecks that run in the claim", () => {
    const d0 = freshStoryboard();
    const page = d0.pages[0]!;
    const doc: Storyboard = {
      ...d0,
      pages: [{ ...page, blocks: [
        { id: "c1", kind: "claim", claim: "claim-1", expanded: true, runs: ["run:s:1", "run:s:2"] },
        { id: "c1:run:run:s:1", kind: "run", item: "run:s:1" },
        { id: "c1:run:run:s:2", kind: "run", item: "run:s:2" },
      ] }],
    };
    const next = removeWithClaim(doc, "c1:run:run:s:1");
    const blocks = next.pages[0]!.blocks;
    expect(blocks.map((b) => b.id)).toEqual(["c1", "c1:run:run:s:2"]);
    expect(blocks[0]).toMatchObject({ runs: ["run:s:2"] });
    expect(removeWithClaim(doc, "c1").pages[0]!.blocks.length).toBe(2);
  });
  it("a moment card shows the moment's picture and the first graph, or the picture alone", () => {
    expect(momentCard("i", 12, "picture:moment:12", "graph:area")).toMatchObject({ kind: "artifact", item: "i", views: ["picture:moment:12", "graph:area"], annotations: [[], []], drawings: {}, moment: 12, flipped: false });
    expect(momentCard("i", 3, "picture:moment:3", null)).toMatchObject({ views: ["picture:moment:3"], annotations: [[]] });
  });
  // Unit SB-G (named edit; was: "every unit's W-SB words", read from the merged in-code STORY_WORDS): the words are the
  // wording store's rows (storyboard/words.test.ts).
  it("one word function: the W-SB rows of the wording store, and the reused approved words", () => {
    const w = storyWord("");
    expect(w("W-SB-create-card")).toBe("Create Card");
    expect(w("W-SB-create-from-moment")).toBe("Create a card from this moment");
    expect(w("W-CL-think")).toBeTruthy();
    expect(w("W-CL-think")).not.toBe("W-CL-think");
  });
});
