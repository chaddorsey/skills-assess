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
  it("88 rows; two withdrawn (no \"Why?\" at the opening) and, by the owner's W1 marks, 14 more withdrawn, 55 approved, nine approved-reuse, eight draft", () => {
    expect(FLOOD_SCAFFOLD_WORDS).toHaveLength(88);
    const ids = (s: string) => FLOOD_SCAFFOLD_WORDS.filter((r) => r.status === s).map((r) => r.id);
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): withdrawn was only the two D16 rows; the 14 rows that hold no words by the owner's
    // choice are added.
    expect(ids("withdrawn")).toEqual([
      "W1-why-after-wonder", "W1-skip-line", "W1-opening-know-why", "W1-opening-wonder-why", "W1-opening-skip", "W2-no-run-finished",
      "W4-graph-peak", "W4-relief", "W4-map-water", "W4-permeability-key", "W4-lab-water-table", "W4-lab-permeability",
      "W5-warming", "W5-upstream", "W6-one-storm", "W9-hazard-near-people",
    ]);
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W1-skip-line left approved-reuse (withdrawn, read as B).
    expect(ids("approved-reuse")).toEqual([
      "W1-save-button", "W1-saved",
      "W13-risk-013", "W13-risk-012", "W13-risk-016", "W13-recurrence-037", "W13-recurrence-038", "W13-recurrence-039", "W13-recurrence-041",
    ]);
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): 55 approved (was none), 8 draft (was 76).
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: 55 approved, 8 draft).
    expect(ids("approved")).toHaveLength(63);
    expect(ids("draft")).toHaveLength(0);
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
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W1-why-prompt ("Why?") is approved now, so a row still draft is used.
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: W14-heading draft: { text: "Time Period", draft: true } with drafts=1, null
    // without): no row of the table is draft now; W14-heading is shown unmarked with or without drafts=1. A draft shown with
    // drafts=1 and marked is still checked by the unconfirmed reuse rows below (shownAs "draft").
    expect(scaffoldWording("W14-heading", "?drafts=1")).toEqual({ text: "Time Period", draft: false });
    expect(scaffoldWording("W14-heading", "")).toEqual({ text: "Time Period", draft: false });
  });

  it("amendment 2026-12-05 (W0): an approved-reuse row whose place is not confirmed is shown only with drafts=1, as a draft; once confirmed, always", () => {
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the owner confirmed the places of W1-save-button and W1-saved (W1-skip-line is withdrawn),
    // so they are shown without drafts=1 (was: none confirmed, the three W1 reuse strings hidden without drafts=1).
    for (const id of ["W1-save-button", "W1-saved"]) {
      expect(scaffoldWords(id, "")).not.toBeNull();
      expect(scaffoldWording(id, "?drafts=1")).toMatchObject({ draft: false });
    }
    // The W13 sign rows follow the same rule (and carry no words of their own).
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the three risk rows are confirmed (shown); the four recurrence rows are not (was: none confirmed).
    for (const r of FLOOD_SCAFFOLD_WORDS.filter((x) => x.statement !== null)) {
      expect(shownAs(r, "")).toBe(r.id.startsWith("W13-risk-") ? "approved" : null);
      expect(shownAs(r, "?drafts=1")).toBe(r.id.startsWith("W13-risk-") ? "approved" : "draft");
    }
    const row = FLOOD_SCAFFOLD_WORDS.find((x) => x.id === "W1-saved")!;
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W1-saved's place is confirmed (was false); the unconfirmed case is the same row with it false.
    expect(row.placeConfirmed).toBe(true);
    expect(shownAs({ ...row, placeConfirmed: false }, "")).toBeNull();
    expect(shownAs({ ...row, placeConfirmed: false }, "?drafts=1")).toBe("draft");
    expect(shownAs({ ...row, placeConfirmed: true }, "")).toBe("approved");
    expect(shownAs({ ...row, placeConfirmed: true }, "?drafts=1")).toBe("approved");
  });

  it("an id not in the table throws", () => {
    expect(() => scaffoldWords("W99-nothing", "?drafts=1")).toThrow(/no wording row W99-nothing/);
  });
});
