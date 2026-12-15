import { describe, expect, it } from "vitest";
import {
  CERTAINTIES,
  EVIDENCE_KINDS,
  STATEMENT_RESPONSES,
  type EvidenceDraft,
  type EvidenceEntry,
  type StatementCitedEntry,
  type StatementEntry,
  type StatementOpinionEntry,
  type StatementPosedEntry,
  type StatementWonderEntry,
} from "./index";

// Plan 007, unit T2: the `statement` entry kind. The shapes are checked by
// `tsc --noEmit` below; the runtime check that rejects a malformed entry read
// from a file or appended lives in apps/activity/src/evidence/statement.ts
// (contracts exports no function, K4) and is tested there.

describe("statement entries (plan 007, T2)", () => {
  // Plan 012, unit G15 changed this expectation: the fourth response,
  // `opinion` ("Can't test -- this statement is an opinion."), last.
  it("statement is an evidence kind, and the responses are agree, disagree, wonder and opinion", () => {
    expect(EVIDENCE_KINDS).toContain("statement");
    expect(STATEMENT_RESPONSES).toEqual(["agree", "disagree", "wonder", "opinion"]);
  });
  // Plan 010, unit C10: the optional certainty field's closed set (an
  // orchestrator's draft, unreviewed), least sure first.
  it("the certainties are four, least sure first", () => {
    expect(CERTAINTIES).toEqual(["not-sure", "a-little-sure", "fairly-sure", "very-sure"]);
  });
});

// ---- Type-level: checked by `tsc --noEmit`, not at runtime. -------------------------

const BASE = { seq: 3, at: 1, rung: "a2p5" } as const;
const WORDS = "Test wording, never shown to a student.";

// The posing: words frozen as posed, who presented it, the support that posed it.
const _posed: StatementPosedEntry = {
  ...BASE,
  kind: "statement",
  statementId: "ST-TEST-1",
  presenter: "activity",
  words: WORDS,
  response: null,
  supportSeq: 2,
};
// Wonder: a prediction, no evidence needed.
const _wonder: StatementWonderEntry = {
  ...BASE,
  kind: "statement",
  statementId: "ST-TEST-1",
  posedSeq: 3,
  response: "wonder",
  evidence: [],
  prediction: { text: "If I put the spark at the base, then the fire will spread uphill faster", frame: null },
  assistance: "prompted-content",
  supportSeq: 2,
};
// Agree and disagree each cite a run.
const _agree: StatementCitedEntry = {
  ...BASE,
  kind: "statement",
  statementId: "ST-TEST-1",
  posedSeq: 3,
  response: "agree",
  evidence: [{ kind: "run", run: 1 }],
  prediction: null,
  assistance: "prompted-content",
  supportSeq: 2,
};
const _disagree: StatementEntry = { ..._agree, response: "disagree" };
const _asEntry: readonly EvidenceEntry[] = [_posed, _wonder, _agree, _disagree];

// Drafts: the record stamps seq, at and rung; the appender supplies assistance.
const _posedDraft: EvidenceDraft = { kind: "statement", statementId: "ST-TEST-1", presenter: "activity", words: WORDS, response: null, supportSeq: null };
const _agreeDraft: EvidenceDraft = {
  kind: "statement",
  statementId: "ST-TEST-1",
  posedSeq: 3,
  response: "agree",
  evidence: [{ kind: "run", run: 1 }],
  prediction: null,
  assistance: "prompted-content",
  supportSeq: null,
};

// @ts-expect-error agree must cite at least one piece of evidence
const _agreeNoEvidence: StatementEntry = { ..._agree, evidence: [] };
// @ts-expect-error disagree must cite at least one piece of evidence
const _disagreeNoEvidence: StatementEntry = { ..._agree, response: "disagree", evidence: [] };
// Plan 031 unit H (H1, named edit): a card-flow Wonder may carry `prediction: null` (was: "@ts-expect-error wonder must
// carry a prediction"); the record's checker allows it only with no evidence (evidence/statement.ts).
const _wonderNoPrediction: StatementEntry = { ..._wonder, prediction: null };
// @ts-expect-error agree and disagree carry no prediction
const _agreeWithPrediction: StatementEntry = { ..._agree, prediction: { text: "x", frame: null } };
// @ts-expect-error a response is one of the three
const _otherResponse: StatementEntry = { ..._agree, response: "unsure" };
// @ts-expect-error an answer names the posing it answers
const _noPosedSeq: EvidenceDraft = { kind: "statement", statementId: "ST-TEST-1", response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null };
// @ts-expect-error an answer's assistance is supplied by whoever appends it
const _noStamp: EvidenceDraft = { kind: "statement", statementId: "ST-TEST-1", posedSeq: 3, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null };
// @ts-expect-error a posing carries no assistance stamp
const _posedStamp: StatementPosedEntry = { ..._posed, assistance: "unaided" };

// No score, verdict, correctness or rating field on any statement entry.
type KeysOf<T> = T extends unknown ? keyof T : never;
type Forbidden = "score" | "verdict" | "correct" | "correctness" | "rating" | "grade" | "points";
const _noScore: Extract<KeysOf<StatementEntry>, Forbidden> extends never ? true : false = true;

// Plan 010, unit C10: an answer may cite two runs, in the order chosen, and
// may carry a certainty; a posing carries none, and only the four values are
// accepted.
const _twoRuns: StatementCitedEntry = { ..._agree, response: "disagree", evidence: [{ kind: "run", run: 2 }, { kind: "run", run: 1 }] };
const _citedSure: StatementCitedEntry = { ..._agree, certainty: "fairly-sure" };
const _wonderSure: StatementWonderEntry = { ..._wonder, certainty: "not-sure" };
const _draftSure: EvidenceDraft = { ..._agreeDraft, certainty: "very-sure" };
// @ts-expect-error a certainty is one of the four
const _otherCertainty: StatementCitedEntry = { ..._agree, certainty: "certain" };
// @ts-expect-error a posing carries no certainty
const _posedSure: StatementPosedEntry = { ..._posed, certainty: "very-sure" };
void [_twoRuns, _citedSure, _wonderSure, _draftSure, _otherCertainty, _posedSure];

void [_posed, _wonder, _agree, _disagree, _asEntry, _posedDraft, _agreeDraft];
void [_agreeNoEvidence, _disagreeNoEvidence, _wonderNoPrediction, _agreeWithPrediction, _otherResponse, _noPosedSeq, _noStamp, _posedStamp, _noScore];

// Plan 012, unit G15: "Can't test -- this statement is an opinion." No
// evidence list and no prediction: the answer has neither field.
const _opinion: StatementOpinionEntry = {
  ...BASE,
  kind: "statement",
  statementId: "ST-TEST-1",
  posedSeq: 3,
  response: "opinion",
  assistance: "prompted-content",
  supportSeq: 2,
};
const _opinionDraft: EvidenceDraft = { kind: "statement", statementId: "ST-TEST-1", posedSeq: 3, response: "opinion", assistance: "prompted-content", supportSeq: null };
// @ts-expect-error an opinion answer carries no evidence list
const _opinionWithEvidence: StatementOpinionEntry = { ..._opinion, evidence: [] };
// @ts-expect-error an opinion answer carries no prediction
const _opinionWithPrediction: StatementOpinionEntry = { ..._opinion, prediction: null };
const _opinionAsEntry: readonly EvidenceEntry[] = [_posed, _opinion];
void [_opinion, _opinionDraft, _opinionWithEvidence, _opinionWithPrediction, _opinionAsEntry];
