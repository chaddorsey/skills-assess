// Plan 010, unit C13: flood's idea targets are a separate list (plan 007
// amendment 15's pattern), one per approved flood statement, and the wildfire
// list is untouched by them.
import { describe, expect, it } from "vitest";
import { ENGINE_TARGET_IDS, FLOOD_IDEA_TARGET_IDS, IDEA_TARGET_IDS } from "../engine";
import { FLOOD_STATEMENTS } from "./flood";
import { WILDFIRE_STATEMENTS } from "./wildfire";

describe("flood idea targets (plan 010, C13)", () => {
  it("FLOOD_IDEA_TARGET_IDS has exactly one id per flood table row, each the row's id", () => {
    expect([...FLOOD_IDEA_TARGET_IDS]).toEqual(FLOOD_STATEMENTS.map((s) => s.id));
    expect(new Set(FLOOD_IDEA_TARGET_IDS).size).toBe(FLOOD_IDEA_TARGET_IDS.length);
  });

  it("is not part of IDEA_TARGET_IDS (still wildfire's table) or ENGINE_TARGET_IDS", () => {
    expect([...IDEA_TARGET_IDS]).toEqual(WILDFIRE_STATEMENTS.map((s) => s.id));
    for (const id of FLOOD_IDEA_TARGET_IDS) {
      expect(IDEA_TARGET_IDS as readonly string[]).not.toContain(id);
      expect(ENGINE_TARGET_IDS as readonly string[]).not.toContain(id);
    }
  });
});
