import { describe, expect, it } from "vitest";
import { PRESENTERS, type EvidenceDraft, type StatementPosedEntry } from "./index";

// Plan 007, unit T6: a sibling poses a statement by holding a sign with its
// words. The sibling posing names the sibling and the `action-dispatched`
// entry that put the sign up; a page posing names neither. The runtime check
// (apps/activity/src/evidence/statement.ts) is tested there.

describe("a statement posed by a sibling (plan 007, T6)", () => {
  it("sibling is a presenter", () => {
    expect(PRESENTERS).toContain("sibling");
  });
});

// ---- Type-level: checked by `tsc --noEmit`, not at runtime. -------------------------

const BASE = { seq: 9, at: 1, rung: "a2p5" } as const;
const WORDS = "Test wording, never shown to a student.";

const _bySibling: StatementPosedEntry = {
  ...BASE,
  kind: "statement",
  statementId: "ST-TEST-1",
  presenter: "sibling",
  sibling: "chick",
  words: WORDS,
  response: null,
  supportSeq: 7,
  shownSeq: 8,
};
const _bySiblingDraft: EvidenceDraft = {
  kind: "statement",
  statementId: "ST-TEST-1",
  presenter: "sibling",
  sibling: "rabbit",
  words: WORDS,
  response: null,
  supportSeq: null,
  shownSeq: 8,
};
// @ts-expect-error a sibling posing names the sibling
const _noSibling: StatementPosedEntry = { ...BASE, kind: "statement", statementId: "ST-TEST-1", presenter: "sibling", words: WORDS, response: null, supportSeq: 7, shownSeq: 8 };
// @ts-expect-error a sibling posing names the action that put the sign up
const _noShown: StatementPosedEntry = { ...BASE, kind: "statement", statementId: "ST-TEST-1", presenter: "sibling", sibling: "chick", words: WORDS, response: null, supportSeq: 7 };
// @ts-expect-error a page posing names no sibling
const _pageWithSibling: StatementPosedEntry = { ...BASE, kind: "statement", statementId: "ST-TEST-1", presenter: "activity", sibling: "chick", words: WORDS, response: null, supportSeq: null };
// @ts-expect-error only the three built siblings
const _unknownSibling: StatementPosedEntry = { ..._bySibling, sibling: "mannequin" };

void [_bySibling, _bySiblingDraft, _noSibling, _noShown, _pageWithSibling, _unknownSibling];
