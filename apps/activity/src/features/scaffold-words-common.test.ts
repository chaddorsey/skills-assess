// Plan 019, unit A5 (option (b)): a wording row is read from the curriculum's table (K5), then from the common table.
import { COMMON_SCAFFOLD_WORDS, FLOOD_SCAFFOLD_WORDS, type ScaffoldWordRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { scaffoldWording, wordingRow } from "./scaffold-words";

describe("the curriculum's wording, then the common table", () => {
  it("the flood curriculum's wording member is the flood table; every common row is one of its rows, the same object's bytes", () => {
    expect(floodCurriculum.wording).toBe(FLOOD_SCAFFOLD_WORDS);
    const flood = new Map(FLOOD_SCAFFOLD_WORDS.map((r) => [r.id, r]));
    for (const r of COMMON_SCAFFOLD_WORDS) expect(JSON.stringify(r)).toBe(JSON.stringify(flood.get(r.id)));
  });

  it("with no table named, a row is the flood table's, as before A5; with no curriculum table, the common rows still read", () => {
    for (const r of FLOOD_SCAFFOLD_WORDS) expect(wordingRow(r.id)).toBe(r);
    for (const r of COMMON_SCAFFOLD_WORDS) expect(wordingRow(r.id, null)).toEqual(r);
    expect(() => wordingRow("W4-acre", null)).toThrow("scaffoldWords: no wording row W4-acre");
  });

  it("the curriculum's own row wins over the common one; an id in neither throws", () => {
    const own: readonly ScaffoldWordRow[] = [{ id: "W1-why-prompt", status: "approved", text: "Why do you say so?", parts: [], statement: null, placeConfirmed: false }];
    expect(scaffoldWording("W1-why-prompt", "", own)).toEqual({ text: "Why do you say so?", draft: false });
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W1-saved's place is confirmed, so it is no longer a draft (was draft: true).
    expect(scaffoldWording("W1-saved", "?drafts=1", own)).toEqual({ text: "Saved.", draft: false });
    expect(() => wordingRow("W9-nope", own)).toThrow("scaffoldWords: no wording row W9-nope");
  });
});
