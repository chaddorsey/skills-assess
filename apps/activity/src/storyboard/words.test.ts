// Plan 025, unit SB-G (docs/completion/025-SBG.md): the storyboard's words come from the wording store's W-SB rows
// (contracts STORYBOARD_WORDS) through features/scaffold-words.ts's rules. The units' in-code default maps are only
// fixtures now: each of their words is an approved row with exactly those words.
import { STORYBOARD_WORDS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ADD_WORDS } from "./add-button";
import { ANNOTATE_WORDS } from "./annotate";
import { CARD_WORDS } from "./cards";
import { MOMENT_WORDS } from "./moments";
import { SHELL_WORDS } from "./shell";
import { SOURCE_WORDS } from "./sources";
import { isDraftWord, storyWord } from "./words";
import { JOURNAL_WORDS } from "./journal";
import { WILDFIRE_STORY_DRAFT_WORDS, WILDFIRE_STORY_WORDS } from "./views";

const FIXTURES = { ...SHELL_WORDS, ...CARD_WORDS, ...ANNOTATE_WORDS, ...SOURCE_WORDS, ...MOMENT_WORDS, ...ADD_WORDS };

describe("plan 025 SB-G: the storyboard's words", () => {
  it("every unit default is an approved W-SB row with the same words", () => {
    expect(Object.keys(FIXTURES).length).toBe(55);
    for (const [id, text] of Object.entries(FIXTURES)) {
      const row = STORYBOARD_WORDS.find((r) => r.id === id);
      expect(row?.status, id).toBe("approved");
      expect(row?.text, id).toBe(text);
    }
  });
  // Unit SB-G after the merge: SB-R's and SB-W's defaults were DRAFT rows with exactly those words.
  // Plan 025, round 6, unit SB-H (named edit; was: draft rows, "" without drafts=1 and "[draft]" with it): approved as
  // drafted ("Words: approved as drafted"), so they show unmarked with or without drafts=1.
  it("SB-R's and SB-W's default words are approved rows with the same words (round 6); shown unmarked", () => {
    for (const [id, text] of Object.entries({ ...JOURNAL_WORDS, ...WILDFIRE_STORY_WORDS })) {
      const row = STORYBOARD_WORDS.find((r) => r.id === id);
      expect(row?.status, id).toBe("approved");
      expect(row?.text, id).toBe(text);
      expect(storyWord("")(id), id).toBe(text);
      expect(storyWord("?drafts=1")(id), id).toBe(text);
    }
  });
  // SB-H (added): the WF-peak word is a DRAFT row with the default's words.
  // Plan 025, "Owner's answers after round 6", unit SB-I (named edit; was: status "draft", "" without drafts=1 and
  // "stopped growing [draft]" with it): approved as drafted ("approve 1&2", item 1), shown unmarked either way.
  it("SB-H's W-SB-wf-stopped is an approved row with the same words (after round 6); shown unmarked", () => {
    for (const [id, text] of Object.entries(WILDFIRE_STORY_DRAFT_WORDS)) {
      const row = STORYBOARD_WORDS.find((r) => r.id === id);
      expect(row?.status, id).toBe("approved");
      expect(row?.text, id).toBe(text);
      expect(storyWord("")(id), id).toBe(text);
      expect(storyWord("?drafts=1")(id), id).toBe(text);
    }
  });
  // Unit SB-I (added): no storyboard row is a draft now.
  // Plan 028, unit SB (named edit; was "no W-SB row is a draft", []): no flood or wildfire storyboard row is a draft; the
  // two drafts are Evolution Readiness's view words (docs/completion/028-SB.md), read only by its provider.
  // Plan 028, unit SB2 (named edit; was "... but Evolution Readiness's two (plan 028 SB)" and those two ids): the
  // owner's round-3 answers approve W-SB-view-graphs and W-SB-er-moment-unit as drafted (docs/completion/028-SB2.md).
  it("no W-SB row is a draft (plan 025 after round 6; plan 028 SB2 after round 3)", () => {
    expect(STORYBOARD_WORDS.filter((r) => r.status === "draft").map((r) => r.id)).toEqual([]);
  });
  it("approved words show without drafts=1; the reused claim words are the claim cards' rows", () => {
    const w = storyWord("");
    expect(w("W-SB-axis-hours")).toBe("Hours");
    expect(w("W-SB-flip")).toBe("Flip");
    expect(w("W-CL-claim")).toBe("I claim");
    expect(storyWord("?drafts=1")("W-SB-flip")).toBe("Flip");
  });
  // Plan 025, round 6, unit SB-H (named edit; was: the draft W-SB-replay-goto, "" without drafts=1 and
  // "Go to that page to replay it [draft]" with it): approved as drafted.
  it("W-SB-replay-goto is approved (round 6): shown unmarked with or without drafts=1", () => {
    expect(storyWord("")("W-SB-replay-goto")).toBe("Go to that page to replay it");
    const d = storyWord("?drafts=1")("W-SB-replay-goto");
    expect(d).toBe("Go to that page to replay it");
    expect(isDraftWord(d)).toBe(false);
  });
  it("an id that is not a row throws", () => {
    expect(() => storyWord("")("W-SB-nope")).toThrow(/no wording row W-SB-nope/);
  });
});
