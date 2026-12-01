import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_STATEMENTS, FLOOD_STATEMENT_IDS, FLOOD_STATEMENT_KIND } from "./flood";

interface ApprovedRow {
  id: string;
  decision: string;
  original: string;
  new_wording: string | null;
}
const approved = (
  JSON.parse(readFileSync(new URL("../../../../docs/pedagogy/store/approved-statements-flood.json", import.meta.url), "utf8")) as {
    rows: ApprovedRow[];
  }
).rows;
const byId = new Map(approved.map((r) => [r.id, r]));

describe("flood statement table (plan 010, C12)", () => {
  it("holds only statements approved or edited in approved-statements-flood.json, with the approved words", () => {
    expect(FLOOD_STATEMENTS.length).toBeGreaterThan(0);
    for (const s of FLOOD_STATEMENTS) {
      const r = byId.get(s.id);
      expect(r, s.id).toBeDefined();
      expect(["approve", "edit"], s.id).toContain(r!.decision);
      expect(s.words, s.id).toBe(r!.decision === "edit" ? r!.new_wording : r!.original);
    }
  });

  it("holds every approved or edited ST-F statement, sorted by id", () => {
    const want = approved.filter((r) => /^ST-F-/.test(r.id) && (r.decision === "approve" || r.decision === "edit")).map((r) => r.id).sort();
    expect(FLOOD_STATEMENTS.map((s) => s.id)).toEqual(want);
    expect([...FLOOD_STATEMENT_IDS]).toEqual(want);
  });

  it("ids are unique and all start ST-F-", () => {
    const ids = FLOOD_STATEMENTS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id.startsWith("ST-F-"), id).toBe(true);
  });

  it("every statement has a claim kind or an about label, never both", () => {
    expect(Object.keys(FLOOD_STATEMENT_KIND).sort()).toEqual([...FLOOD_STATEMENT_IDS]);
    for (const id of FLOOD_STATEMENT_IDS) {
      const k = FLOOD_STATEMENT_KIND[id] as { claim?: string; about?: string };
      expect(Boolean(k.claim) !== Boolean(k.about), id).toBe(true);
    }
  });
});
