// Plan 021, unit T2: `approvedSignWords` (actions/sign-words.ts), which the
// changeMyMind realiser consults, gives for every statement exactly the words `signWordsFor` puts on a sign, with
// the tables the pages pose from: wildfire's statements with wildfire's sign wordings (features/statement.ts), and
// flood's triad table (statements, then approved proposals) with flood's sign wordings (features/flood-statement.ts).
import { describe, expect, it } from "vitest";
import { EVO_PROPOSED_STATEMENTS, EVO_SIGN_WORDINGS, FLOOD_SIGN_WORDINGS, FLOOD_TRIAD_STATEMENTS, WILDFIRE_SIGN_WORDINGS, WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { APPROVED_SIGN_WORDS, approvedSignWords, isStatementIdea } from "../actions/sign-words";
import { signWordsFor } from "./statement-family";

describe("approved sign words by id (plan 021, unit T2)", () => {
  it("wildfire: every statement's words are signWordsFor(row, WILDFIRE_SIGN_WORDINGS)", () => {
    for (const row of WILDFIRE_STATEMENTS) expect(approvedSignWords(row.id), row.id).toBe(signWordsFor(row, WILDFIRE_SIGN_WORDINGS));
  });
  it("flood: every statement and approved proposal's words are signWordsFor(row, FLOOD_SIGN_WORDINGS)", () => {
    for (const row of FLOOD_TRIAD_STATEMENTS) expect(approvedSignWords(row.id), row.id).toBe(signWordsFor(row, FLOOD_SIGN_WORDINGS));
  });
  // Plan 031 unit M (M1, named edit): Evolution Readiness's 50 approved statements are appended (was: wildfire and flood).
  it("evo: every statement's words are signWordsFor(row, EVO_SIGN_WORDINGS)", () => {
    for (const row of EVO_PROPOSED_STATEMENTS) expect(approvedSignWords(row.id), row.id).toBe(signWordsFor(row, EVO_SIGN_WORDINGS));
  });
  it("holds those rows and no others (53 wildfire, 43 flood statements, 4 flood proposals, 50 evo statements)", () => {
    expect(WILDFIRE_STATEMENTS).toHaveLength(53);
    expect(FLOOD_TRIAD_STATEMENTS).toHaveLength(47);
    expect(EVO_PROPOSED_STATEMENTS).toHaveLength(50);
    expect([...APPROVED_SIGN_WORDS.keys()]).toEqual([...WILDFIRE_STATEMENTS, ...FLOOD_TRIAD_STATEMENTS, ...EVO_PROPOSED_STATEMENTS].map((r) => r.id));
  });
  it("an id in no approved table has none (a wildfire proposal, an unknown statement, a free idea); which ids are statements", () => {
    expect(approvedSignWords("ST-W-002")).toBe(WILDFIRE_SIGN_WORDINGS["ST-W-002"]);
    expect(approvedSignWords("PROP-F-O1")).toBe("A home right by the river is worth it, even if it floods sometimes.");
    for (const id of ["PROP-W-R1", "ST-W-999", "idea-1", ""]) expect(approvedSignWords(id), id).toBeNull();
    for (const id of ["ST-W-001", "ST-F-001", "PROP-F-O1", "PROP-W-R1"]) expect(isStatementIdea(id), id).toBe(true);
    for (const id of ["idea-1", "idea-23"]) expect(isStatementIdea(id), id).toBe(false);
  });
});
