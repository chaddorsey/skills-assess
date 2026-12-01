import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { IDEA_TARGET_IDS, IDEA_TARGET_KIND, ENGINE_TARGET_IDS, NOTICING_TARGET_IDS } from "../engine";
import { WILDFIRE_STATEMENTS, WILDFIRE_STATEMENT_IDS } from "./wildfire";

interface ApprovedRow {
  id: string;
  decision: string;
  original: string;
  new_wording: string | null;
}
const approved = (
  JSON.parse(readFileSync(new URL("../../../../docs/pedagogy/store/approved-statements.json", import.meta.url), "utf8")) as {
    rows: ApprovedRow[];
  }
).rows;
const byId = new Map(approved.map((r) => [r.id, r]));

describe("wildfire statement table (plan 007, T1)", () => {
  it("holds only statements approved or edited in approved-statements.json, with the approved words", () => {
    expect(WILDFIRE_STATEMENTS.length).toBeGreaterThan(0);
    for (const s of WILDFIRE_STATEMENTS) {
      const r = byId.get(s.id);
      expect(r, s.id).toBeDefined();
      expect(["approve", "edit"], s.id).toContain(r!.decision);
      expect(s.words, s.id).toBe(r!.decision === "edit" ? r!.new_wording : r!.original);
    }
  });

  it("holds every approved or edited statement, sorted by id", () => {
    const want = approved.filter((r) => /^ST-[WX]-/.test(r.id) && (r.decision === "approve" || r.decision === "edit")).map((r) => r.id).sort();
    expect(WILDFIRE_STATEMENTS.map((s) => s.id)).toEqual(want);
    expect([...WILDFIRE_STATEMENT_IDS]).toEqual(want);
  });

  it("IDEA_TARGET_IDS has exactly one id per table row, each the row's id", () => {
    expect([...IDEA_TARGET_IDS]).toEqual(WILDFIRE_STATEMENTS.map((s) => s.id));
    expect(new Set(IDEA_TARGET_IDS).size).toBe(IDEA_TARGET_IDS.length);
    expect(IDEA_TARGET_KIND).toBe("idea");
  });

  it("idea targets are not engine or noticing targets", () => {
    for (const id of IDEA_TARGET_IDS) {
      expect(ENGINE_TARGET_IDS as readonly string[]).not.toContain(id);
      expect(NOTICING_TARGET_IDS as readonly string[]).not.toContain(id);
    }
  });
});
