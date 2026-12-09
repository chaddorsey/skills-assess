import { describe, expect, it } from "vitest";
import pages from "./pages.json";
import { FLOOD_LOAD_TABS } from "./load-tabs";

describe("FLOOD_LOAD_TABS", () => {
  it("equals pages.json's activeTab for every page, and names no other page", () => {
    // Plan 020, unit PA2 (named edit): cast through unknown, since a3p4 and a5p4 alone carry timePeriodButtons (was a
    // direct cast, which TypeScript refuses once the pages' key sets differ in an optional key).
    const fromJson = Object.fromEntries((pages as unknown as readonly { id: string; params: Record<string, string> }[]).map((p) => [p.id, p.params.activeTab]));
    expect(FLOOD_LOAD_TABS).toEqual(fromJson);
  });
});
