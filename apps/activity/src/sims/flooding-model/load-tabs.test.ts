import { describe, expect, it } from "vitest";
import pages from "./pages.json";
import { FLOOD_LOAD_TABS } from "./load-tabs";

describe("FLOOD_LOAD_TABS", () => {
  it("equals pages.json's activeTab for every page, and names no other page", () => {
    const fromJson = Object.fromEntries((pages as readonly { id: string; params: Record<string, string> }[]).map((p) => [p.id, p.params.activeTab]));
    expect(FLOOD_LOAD_TABS).toEqual(fromJson);
  });
});
