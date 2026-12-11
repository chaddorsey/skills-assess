// Plan 025, unit SB-F: the moment pictures' keys and index (storyboard/moments.ts).
import { describe, expect, it } from "vitest";
import { createMemoryContent } from "../evidence/content";
import { peakKey } from "../features/run-cards";
import { momentKey, momentOfView, momentsIndexKey, momentsOf, momentViewId, readMoments, storeMoment, withMoment, MOMENT_WORDS } from "./moments";

describe("SB-F moment keys and index", () => {
  const item = "run:s1:12";
  it("keys sit beside the peak's key; view ids round-trip", () => {
    expect(peakKey(item)).toBe("run:s1:12#peak");
    expect(momentKey(item, 36)).toBe("run:s1:12#moment:36");
    expect(momentsIndexKey(item)).toBe("run:s1:12#moments");
    expect(momentViewId(36)).toBe("picture:moment:36");
    expect(momentOfView("picture:moment:36")).toBe(36);
    expect(momentOfView("picture:peak")).toBeNull();
    expect(MOMENT_WORDS["W-SB-create-from-moment"]).toBe("Create a card from this moment");
  });
  it("the index is read safely, ascending, each step once", () => {
    expect(momentsOf(null)).toEqual([]);
    expect(momentsOf({ moments: [5, "x", -1, 2.5, 3, 5] })).toEqual([3, 5]);
    expect(withMoment([3, 9], 6)).toEqual([3, 6, 9]);
    expect(withMoment([3, 6], 6)).toEqual([3, 6]);
  });
  it("store and read: the picture under its key, the step in the index; again at the same step replaces it", async () => {
    const content = createMemoryContent("flooding-model");
    await storeMoment(content, item, 20, "data:A");
    await storeMoment(content, item, 4, "data:B");
    await storeMoment(content, item, 20, "data:C");
    expect((await content.get(momentsIndexKey(item), "state"))?.value).toEqual({ moments: [4, 20] });
    expect(await readMoments(content, item)).toEqual([
      { step: 4, src: "data:B" },
      { step: 20, src: "data:C" },
    ]);
    expect(await readMoments(content, "run:s1:99")).toEqual([]);
  });
});
