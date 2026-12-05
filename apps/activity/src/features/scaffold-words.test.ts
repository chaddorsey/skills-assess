// @vitest-environment jsdom
// Plan 018, unit W0 (TD5): no wording that is not approved reaches a student without drafts=1. Checked over every row
// of the generated table FLOOD_SCAFFOLD_WORDS.
import { FLOOD_SCAFFOLD_WORDS, FLOOD_STATEMENTS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { FLOOD_WORDS } from "./flood-words";
import { STATEMENT_CARD_WORDS_UNREVIEWED } from "./statement-words";
import { draftsOn, scaffoldWordParts, scaffoldWording, scaffoldWords, shownAs } from "./scaffold-words";

const NO_DRAFTS = ["", "?statements=1&claims=1&engine=causal", "?drafts=0", "?drafts=true", "?drafts", "?Drafts=1"];
const DRAFTS = ["?drafts=1", "?statements=1&drafts=1"];

describe("the W0 table's statuses (plan 018, owner answer D16, the drafting sheet's reuse rows)", () => {
  it("88 rows; two withdrawn (no \"Why?\" at the opening), ten approved-reuse, the rest draft, none approved yet", () => {
    expect(FLOOD_SCAFFOLD_WORDS).toHaveLength(88);
    const ids = (s: string) => FLOOD_SCAFFOLD_WORDS.filter((r) => r.status === s).map((r) => r.id);
    expect(ids("withdrawn")).toEqual(["W1-opening-know-why", "W1-opening-wonder-why"]);
    expect(ids("approved-reuse")).toEqual([
      "W1-skip-line", "W1-save-button", "W1-saved",
      "W13-risk-013", "W13-risk-012", "W13-risk-016", "W13-recurrence-037", "W13-recurrence-038", "W13-recurrence-039", "W13-recurrence-041",
    ]);
    expect(ids("approved")).toEqual([]);
    expect(ids("draft")).toHaveLength(76);
  });

  it("the reuse rows' words are the approved strings they cite; the sign rows carry no words and name an approved statement", () => {
    const text = (id: string) => FLOOD_SCAFFOLD_WORDS.find((r) => r.id === id)!.text;
    expect(text("W1-skip-line")).toBe(STATEMENT_CARD_WORDS_UNREVIEWED.certaintySkip);
    expect(text("W1-save-button")).toBe(FLOOD_WORDS.save);
    expect(text("W1-saved")).toBe(FLOOD_WORDS.saved);
    const statementIds = new Set<string>(FLOOD_STATEMENTS.map((s) => s.id));
    for (const r of FLOOD_SCAFFOLD_WORDS.filter((x) => x.statement !== null)) {
      expect(r.id.startsWith("W13-")).toBe(true);
      expect(statementIds.has(r.statement!)).toBe(true);
      expect(r.text).toBeNull();
      expect(r.parts).toEqual([]);
    }
  });
});

describe("scaffoldWords: TD5's guard, over every row id", () => {
  it("drafts=1 is read exactly", () => {
    for (const s of NO_DRAFTS) expect(draftsOn(s)).toBe(false);
    for (const s of DRAFTS) expect(draftsOn(s)).toBe(true);
  });

  for (const r of FLOOD_SCAFFOLD_WORDS) {
    it(`${r.id} (${r.status})`, () => {
      // Amendment 2026-12-05 (W0), by the orchestrator: an approved-reuse row is shown without drafts=1 only once its
      // place is confirmed (none is yet); until then it is a draft (until the amendment: shown whenever approved-reuse).
      const allowed = r.status === "approved" || (r.status === "approved-reuse" && r.placeConfirmed);
      for (const s of NO_DRAFTS) {
        expect(scaffoldWords(r.id, s)).toBe(allowed ? r.text : null);
        expect(scaffoldWordParts(r.id, s)).toEqual(allowed && r.parts.length ? r.parts : null);
        expect(scaffoldWording(r.id, s)).toEqual(allowed && r.text !== null ? { text: r.text, draft: false } : null);
      }
      for (const s of DRAFTS) {
        const shown = allowed || r.status === "draft" || r.status === "approved-reuse";
        expect(scaffoldWords(r.id, s)).toBe(shown ? r.text : null);
        expect(scaffoldWordParts(r.id, s)).toEqual(shown && r.parts.length ? r.parts : null);
        expect(scaffoldWording(r.id, s)).toEqual(shown && r.text !== null ? { text: r.text, draft: !allowed } : null);
      }
    });
  }

  it("no draft or withdrawn row's words are reachable without drafts=1; withdrawn rows are not reachable with it", () => {
    for (const r of FLOOD_SCAFFOLD_WORDS.filter((x) => x.status === "draft" || x.status === "withdrawn")) {
      for (const s of NO_DRAFTS) {
        expect(scaffoldWords(r.id, s)).toBeNull();
        expect(scaffoldWordParts(r.id, s)).toBeNull();
        expect(scaffoldWording(r.id, s)).toBeNull();
      }
    }
    for (const id of ["W1-opening-know-why", "W1-opening-wonder-why"]) {
      expect(scaffoldWords(id, "?drafts=1")).toBeNull();
      expect(scaffoldWording(id, "?drafts=1")).toBeNull();
    }
    // A draft with words is shown with drafts=1, marked as a draft.
    expect(scaffoldWording("W1-why-prompt", "?drafts=1")).toEqual({ text: "Why?", draft: true });
    expect(scaffoldWording("W1-why-prompt", "")).toBeNull();
  });

  it("amendment 2026-12-05 (W0): an approved-reuse row whose place is not confirmed is shown only with drafts=1, as a draft; once confirmed, always", () => {
    // Real rows: none is confirmed yet, so the three W1 reuse strings are hidden without drafts=1.
    for (const id of ["W1-skip-line", "W1-save-button", "W1-saved"]) {
      expect(scaffoldWords(id, "")).toBeNull();
      expect(scaffoldWording(id, "?drafts=1")).toMatchObject({ draft: true });
    }
    // The W13 sign rows follow the same rule (and carry no words of their own).
    for (const r of FLOOD_SCAFFOLD_WORDS.filter((x) => x.statement !== null)) {
      expect(shownAs(r, "")).toBeNull();
      expect(shownAs(r, "?drafts=1")).toBe("draft");
    }
    const row = FLOOD_SCAFFOLD_WORDS.find((x) => x.id === "W1-saved")!;
    expect(row.placeConfirmed).toBe(false);
    expect(shownAs({ ...row, placeConfirmed: true }, "")).toBe("approved");
    expect(shownAs({ ...row, placeConfirmed: true }, "?drafts=1")).toBe("approved");
  });

  it("an id not in the table throws", () => {
    expect(() => scaffoldWords("W99-nothing", "?drafts=1")).toThrow(/no wording row W99-nothing/);
  });
});
