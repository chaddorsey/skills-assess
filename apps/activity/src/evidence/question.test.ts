// Plan 020, unit CQ1: the `question-set` entry (contracts evidence.ts QuestionSetEntry; question.ts): its kind's place,
// its runtime check, its key order in the record and the export, and the fold that gives the question in force.
import { EVIDENCE_KINDS, QUESTION_MAX_CHARS, QUESTION_SOURCES } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { exportJsonl, parseExport } from "./export";
import { questionChanges, questionOf, questionProblem, questionText } from "./question";
import { createRecord, type EvidenceRecord } from "./record";
import type { EvidenceStore } from "./store";

let clock = 1_000;
let record: EvidenceRecord;
const store = (): EvidenceStore => ({ persisted: true, load: () => [], append: () => undefined });
beforeEach(() => {
  clock = 1_000;
  record = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("open");
});

describe("the question-set entry (plan 020, CQ1)", () => {
  it("is its own kind, before note; note stays just before rationale, which stays last", () => {
    // The merges of CQ1, CX1 and CL1 (2026-12-08): CL1's `claim-attached`, `claim-detached`, `sub-question`, then
    // CX1's `context`, sit between `question-set` and `note` (was: note - 1 on cq1; note - 2 after CX1; note - 4 on cl1).
    expect(EVIDENCE_KINDS.indexOf("question-set")).toBe(EVIDENCE_KINDS.indexOf("note") - 5);
    expect(EVIDENCE_KINDS.indexOf("context")).toBe(EVIDENCE_KINDS.indexOf("note") - 1);
    expect(EVIDENCE_KINDS.indexOf("note")).toBe(EVIDENCE_KINDS.indexOf("rationale") - 1);
    expect(EVIDENCE_KINDS.at(-1)).toBe("rationale");
    expect(QUESTION_SOURCES).toEqual(["activity", "chosen", "written"]);
    expect(QUESTION_MAX_CHARS).toBe(140);
  });

  it("keeps a written question as one trimmed line of at most 140 characters (as a note is kept)", () => {
    expect(questionText("  Does   rain\nmatter more than soil?  ")).toBe("Does rain matter more than soil?");
    expect(questionText(" \n ")).toBeNull();
    expect([...questionText("é".repeat(300))!]).toHaveLength(QUESTION_MAX_CHARS);
  });

  it("refuses malformed entries with a stated reason", () => {
    const ok = { kind: "question-set", source: "chosen", activity: "a2", text: null };
    expect(questionProblem(ok)).toBeNull();
    expect(questionProblem({ kind: "note" })).toBeNull();
    expect(questionProblem({ ...ok, extra: 1 })).toBe('field "extra" is not part of a question-set entry');
    expect(questionProblem({ kind: "question-set", source: "chosen", activity: "a2" })).toBe('field "text" is missing');
    expect(questionProblem({ ...ok, source: "typed" })).toMatch(/^source "typed" is not one of/);
    expect(questionProblem({ ...ok, activity: "two" })).toBe("activity is not a<n>");
    expect(questionProblem({ ...ok, text: "What causes floods to be different sizes?" })).toMatch(/carries no text/);
    expect(questionProblem({ kind: "question-set", source: "written", activity: null, text: "Why?" })).toBeNull();
    expect(questionProblem({ kind: "question-set", source: "written", activity: "a1", text: "Why?" })).toBe("a written question names no activity");
    expect(questionProblem({ kind: "question-set", source: "written", activity: null, text: " Why? " })).toBe("text is not one trimmed line");
    expect(questionProblem({ kind: "question-set", source: "written", activity: null, text: "x".repeat(141) })).toMatch(/longer than 140/);
    expect(() => record.append({ kind: "question-set", source: "written", activity: null, text: "" })).toThrow(/question-set entry refused/);
  });

  // Plan 028, unit QK (DEC-bg39 yes; docs/completion/028-QK.md): Evolution Readiness keys its four central questions
  // by investigation, i1 … i4; those four are accepted beside a<n>, and nothing else is.
  it("accepts the investigations i1 … i4 as a question's activity, and only those beside a<n>", () => {
    const ok = { kind: "question-set", source: "activity", activity: "i1", text: null };
    for (const a of ["i1", "i2", "i3", "i4", "a1", "a101"]) expect([a, questionProblem({ ...ok, activity: a })]).toEqual([a, null]);
    for (const a of ["i0", "i5", "i10", "i", "I1", "open"]) expect([a, questionProblem({ ...ok, activity: a })]).toEqual([a, "activity is not a<n>"]);
    const e = record.append({ kind: "question-set", source: "chosen", activity: "i2", text: null });
    expect(parseExport(exportJsonl(record.entries())).entries.at(-1)).toEqual(e);
  });

  it("is appended in its fixed key order, with no assistance stamp, and read back from the export", () => {
    const e = record.append({ text: null, activity: "a3", source: "chosen", kind: "question-set" });
    expect(Object.keys(e)).toEqual(["seq", "at", "rung", "kind", "source", "activity", "text"]);
    expect(e).toMatchObject({ rung: "open", kind: "question-set", source: "chosen", activity: "a3", text: null });
    const back = parseExport(exportJsonl(record.entries()));
    expect(back.entries).toEqual(record.entries());
    const bad = exportJsonl(record.entries()).replace('"activity":"a3"', '"activity":"x"');
    expect(() => parseExport(bad)).toThrow(/question-set entry refused: activity is not a<n>/);
  });

  it("the question in force is the page's latest entry; a change is any difference", () => {
    expect(questionOf(record.entries(), "open")).toBeNull();
    record.append({ kind: "question-set", source: "chosen", activity: "a3", text: null });
    record.append({ kind: "question-set", source: "written", activity: null, text: "Why does the river rise?" });
    record.setRung("a2p1");
    record.append({ kind: "question-set", source: "activity", activity: "a2", text: null });
    expect(questionOf(record.entries(), "open")).toMatchObject({ source: "written", text: "Why does the river rise?" });
    expect(questionOf(record.entries(), "a2p1")).toMatchObject({ source: "activity", activity: "a2" });
    const now = questionOf(record.entries(), "a2p1");
    expect(questionChanges(now, { source: "activity", activity: "a2", text: null })).toBe(false);
    expect(questionChanges(now, { source: "chosen", activity: "a2", text: null })).toBe(true);
    expect(questionChanges(null, { source: "activity", activity: "a2", text: null })).toBe(true);
  });
});
