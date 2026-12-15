import { describe, expect, it } from "vitest";
import type { EvidenceDraft, EvidenceEntry } from "@hazbot/contracts";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord } from "./record";
import { statementLinkProblem, statementProblem } from "./statement";
import { createMemoryStore } from "./store";

// Plan 007, unit T2: the runtime check on `statement` entries, where they are
// appended (createRecord) and where a record file is read (parseJsonl). The
// type-level shapes are tested in packages/contracts/src/statement.test.ts.

const ID = "ST-TEST-1";
const WORDS = "Test wording, never shown to a student.";

function fresh() {
  let t = 1000;
  return createRecord({ store: createMemoryStore(), now: () => ++t, sessionId: "s" });
}

const posedDraft = { kind: "statement", statementId: ID, presenter: "activity", words: WORDS, response: null, supportSeq: null } as const;
const wonderDraft = (posedSeq: number) =>
  ({
    kind: "statement",
    statementId: ID,
    posedSeq,
    response: "wonder",
    evidence: [],
    prediction: { text: "If I put the spark at the base, then the fire will spread uphill faster", frame: null },
    assistance: "prompted-content",
    supportSeq: null,
  }) as const;
const citedDraft = (posedSeq: number, response: "agree" | "disagree") =>
  ({
    kind: "statement",
    statementId: ID,
    posedSeq,
    response,
    evidence: [{ kind: "run", run: 1 }],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: null,
  }) as const;

// Appends a posing and returns the record and the posing's seq.
function posed() {
  const r = fresh();
  const p = r.append(posedDraft);
  return { r, posedSeq: p.seq };
}

// These drafts are deliberately outside the type (hence `unknown`), to show
// the runtime check refuses what a file or an untyped caller could hand in.
const appendBad = (r: ReturnType<typeof fresh>, draft: unknown) => () => r.append(draft as EvidenceDraft);

describe("statement entries are appended with their fields in a fixed order", () => {
  it("a posing: kind, statementId, presenter, words, response null, supportSeq", () => {
    const { r } = posed();
    const e = r.entries().at(-1)!;
    expect(Object.keys(e)).toEqual(["seq", "at", "rung", "kind", "statementId", "presenter", "words", "response", "supportSeq"]);
    expect(e).toMatchObject({ kind: "statement", statementId: ID, presenter: "activity", words: WORDS, response: null, supportSeq: null });
  });

  it("each of the three answers, keys in order whatever order the draft had", () => {
    const { r, posedSeq } = posed();
    const order = ["seq", "at", "rung", "kind", "statementId", "posedSeq", "response", "evidence", "prediction", "assistance", "supportSeq"];
    const w = wonderDraft(posedSeq);
    // The same draft, its keys reversed: the record writes the same order.
    const reversed = Object.fromEntries(Object.entries(w).reverse()) as unknown as EvidenceDraft;
    const a = r.append(reversed);
    const b = r.append(citedDraft(posedSeq, "agree"));
    const c = r.append(citedDraft(posedSeq, "disagree"));
    for (const e of [a, b, c]) expect(Object.keys(e)).toEqual(order);
    expect([a, b, c].map((e) => (e.kind === "statement" && e.response !== null ? e.response : null))).toEqual(["wonder", "agree", "disagree"]);
    expect(b).toMatchObject({ evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content" });
    expect(a).toMatchObject({ evidence: [], prediction: { text: w.prediction.text, frame: null } });
  });

  it("a framed prediction keeps its frame, in variable, outcome, direction order", () => {
    const { r, posedSeq } = posed();
    const e = r.append({
      ...wonderDraft(posedSeq),
      prediction: { text: "t", frame: { direction: "increase", outcome: "spread", variable: "terrain" } as never },
    });
    expect(e.kind === "statement" && e.response === "wonder" && Object.keys(e.prediction!.frame!)).toEqual(["variable", "outcome", "direction"]);
  });

  it("round-trips: export then parse then export is byte-identical", () => {
    const { r, posedSeq } = posed();
    r.append(wonderDraft(posedSeq));
    r.append(citedDraft(posedSeq, "agree"));
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
  });
});

describe("append refuses a malformed statement entry, and takes no seq for it", () => {
  const cases: [string, (posedSeq: number) => unknown, RegExp][] = [
    ["agree with empty evidence", (p) => ({ ...citedDraft(p, "agree"), evidence: [] }), /agree needs at least one piece of evidence/],
    ["disagree with empty evidence", (p) => ({ ...citedDraft(p, "disagree"), evidence: [] }), /disagree needs at least one piece of evidence/],
    // Plan 031 unit H (H1, named edit): a card-flow Wonder may carry `prediction: null`, but then cites nothing (was: any
    // null prediction refused, "wonder needs a prediction").
    ["wonder with no prediction (null) citing a run", (p) => ({ ...wonderDraft(p), evidence: [{ kind: "run", run: 1 }], prediction: null }), /a wonder with no prediction cites nothing/],
    ["wonder with no prediction (absent)", (p) => {
      const { prediction: _p, ...rest } = wonderDraft(p);
      return rest;
    }, /field "prediction" is missing/],
    ["wonder with a blank prediction", (p) => ({ ...wonderDraft(p), prediction: { text: "  ", frame: null } }), /prediction with text/],
    ["agree carrying a prediction", (p) => ({ ...citedDraft(p, "agree"), prediction: { text: "x", frame: null } }), /agree carries no prediction/],
    ["an unknown response", (p) => ({ ...citedDraft(p, "agree"), response: "unsure" }), /response is not agree, disagree or wonder/],
    ["a run reference with no run number", (p) => ({ ...citedDraft(p, "agree"), evidence: [{ kind: "run" }] }), /without a run number/],
    ["an answer with no assistance", (p) => {
      const { assistance: _a, ...rest } = citedDraft(p, "agree");
      return rest;
    }, /field "assistance" is missing/],
    ["a score riding along", (p) => ({ ...citedDraft(p, "agree"), score: 1 }), /field "score" is not part/],
    ["a verdict riding along", (p) => ({ ...wonderDraft(p), correct: true }), /field "correct" is not part/],
    ["an answer to a seq that is not a posing", () => citedDraft(1, "agree"), /posedSeq 1 is not a statement posing/],
    ["an answer naming another statement than its posing", (p) => ({ ...citedDraft(p, "agree"), statementId: "ST-TEST-2" }), /poses ST-TEST-1, not ST-TEST-2/],
  ];
  for (const [name, build, message] of cases) {
    it(name, () => {
      const { r, posedSeq } = posed();
      const before = r.entries().length;
      expect(appendBad(r, build(posedSeq))).toThrow(message);
      expect(r.entries()).toHaveLength(before);
      // The next entry still takes the next seq: no gap.
      expect(r.append(wonderDraft(posedSeq)).seq).toBe(posedSeq + 1);
    });
  }

  // Plan 008 (merged 2026-12-02) made "sibling" a presenter, so a sibling may pose
  // a statement (plan 007 T6); the invalid presenter here is one no plan has.
  it("a posing with no words, or a presenter that is not one of the presenters", () => {
    const r = fresh();
    expect(appendBad(r, { ...posedDraft, words: "" })).toThrow(/words are missing or empty/);
    expect(appendBad(r, { ...posedDraft, presenter: "teacher" })).toThrow(/presenter is not one of the presenters/);
    expect(appendBad(r, { ...posedDraft, assistance: "unaided" })).toThrow(/field "assistance" is not part of a statement posing/);
  });
});

describe("parseJsonl refuses a malformed statement entry, naming its line", () => {
  const recordText = (): { text: string; entries: readonly EvidenceEntry[] } => {
    const { r, posedSeq } = posed();
    r.append(wonderDraft(posedSeq));
    return { text: exportJsonl(r.entries()), entries: r.entries() };
  };

  it("reads a well-formed record", () => {
    const { text, entries } = recordText();
    expect(parseJsonl(text)).toEqual(entries);
  });

  it("agree with empty evidence", () => {
    const { text } = recordText();
    const bad = text.replace('"response":"wonder","evidence":[],"prediction":{"text":"If I put the spark at the base, then the fire will spread uphill faster","frame":null}', '"response":"agree","evidence":[],"prediction":null');
    expect(bad).not.toBe(text);
    expect(() => parseJsonl(bad)).toThrow(/line 3: statement entry refused: agree needs at least one piece of evidence/);
  });

  it("disagree with empty evidence", () => {
    const { text } = recordText();
    const bad = text.replace(/"response":"wonder","evidence":\[\],"prediction":\{[^}]*\}/, '"response":"disagree","evidence":[],"prediction":null');
    expect(() => parseJsonl(bad)).toThrow(/line 3: .*disagree needs at least one piece of evidence/);
  });

  // Plan 031 unit H (H1, named edit): a Wonder with `prediction: null` and no evidence is a card-flow Wonder and reads
  // (was: refused, "wonder needs a prediction"); with a prediction that is not {text, frame} it is still refused.
  it("wonder with a malformed prediction", () => {
    const { text } = recordText();
    const bad = text.replace(/"prediction":\{[^}]*\}/, '"prediction":"none"');
    expect(() => parseJsonl(bad)).toThrow(/line 3: .*wonder needs a prediction/);
  });
  it("plan 031 H1: a card-flow wonder (prediction null, no evidence) reads", () => {
    const { text } = recordText();
    expect(() => parseJsonl(text.replace(/"prediction":\{[^}]*\}/, '"prediction":null'))).not.toThrow();
  });

  it("an answer before its posing", () => {
    const { text } = recordText();
    const [session, posing, answer] = text.trimEnd().split("\n");
    expect(() => parseJsonl([session, answer, posing].join("\n") + "\n")).toThrow(/line 2: .*posedSeq 2 is not a statement posing/);
  });
});

describe("the check looks only at statement entries", () => {
  it("every other kind passes untouched", () => {
    const others: unknown[] = [
      { kind: "session", sessionId: "s", persisted: false },
      { kind: "elicitation", questionId: "q", format: "short-question", question: "?", response: null, assistance: "prompted-neutral", supportSeq: null },
      { kind: "support", intent: "notice", target: "graph-tab", ladderRung: 2, source: "rules", score: 1 },
      null,
      "text",
    ];
    for (const x of others) {
      expect(statementProblem(x)).toBeNull();
      expect(statementLinkProblem(x, [])).toBeNull();
    }
  });
});

// Plan 010, unit C10: two cited runs in one answer, and the one optional field
// `certainty` (its own amendment, an orchestrator's draft for the owner).
describe("C10: two runs in one answer, and the optional certainty", () => {
  const ORDER = ["seq", "at", "rung", "kind", "statementId", "posedSeq", "response", "evidence", "prediction", "assistance", "supportSeq"];

  it("a disagree citing two runs is accepted and keeps them in the order given", () => {
    const { r, posedSeq } = posed();
    const e = r.append({ ...citedDraft(posedSeq, "disagree"), evidence: [{ kind: "run", run: 2 }, { kind: "run", run: 1 }] });
    expect(e).toMatchObject({ response: "disagree", evidence: [{ kind: "run", run: 2 }, { kind: "run", run: 1 }] });
    expect(Object.keys(e)).toEqual(ORDER);
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
    expect(text).toContain('"evidence":[{"kind":"run","run":2},{"kind":"run","run":1}]');
  });

  it("certainty present: on an agree, a disagree and a wonder, written last, round-tripping byte for byte", () => {
    const { r, posedSeq } = posed();
    const a = r.append({ ...citedDraft(posedSeq, "agree"), certainty: "very-sure" } as EvidenceDraft);
    const d = r.append({ ...citedDraft(posedSeq, "disagree"), certainty: "not-sure" } as EvidenceDraft);
    // Keys given in reverse: the record still writes certainty last.
    const w = r.append(Object.fromEntries(Object.entries({ ...wonderDraft(posedSeq), certainty: "a-little-sure" }).reverse()) as unknown as EvidenceDraft);
    for (const e of [a, d, w]) expect(Object.keys(e)).toEqual([...ORDER, "certainty"]);
    expect([a, d, w].map((e) => (e as { certainty?: string }).certainty)).toEqual(["very-sure", "not-sure", "a-little-sure"]);
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
    expect(parseJsonl(text)).toEqual(r.entries());
  });

  it("certainty absent: the answer is written exactly as before C10 (no key at all)", () => {
    const { r, posedSeq } = posed();
    const e = r.append(citedDraft(posedSeq, "agree"));
    expect(Object.keys(e)).toEqual(ORDER);
    expect("certainty" in e).toBe(false);
    expect(exportJsonl(r.entries())).not.toContain("certainty");
  });

  it("certainty invalid: a value outside the four, null, an explicit undefined, or on a posing is refused", () => {
    for (const bad of ["certain", "", null, 3, "Very sure", undefined]) {
      const { r, posedSeq } = posed();
      const before = r.entries().length;
      expect(appendBad(r, { ...citedDraft(posedSeq, "agree"), certainty: bad })).toThrow(/certainty is not one of the certainties/);
      expect(r.entries()).toHaveLength(before);
    }
    const r = fresh();
    expect(appendBad(r, { ...posedDraft, certainty: "very-sure" })).toThrow(/field "certainty" is not part of a statement posing/);
    expect(statementProblem({ ...wonderDraft(2), certainty: "sure" })).toBe("certainty is not one of the certainties");
  });

  it("parseJsonl refuses a record line whose certainty is not one of the four, naming its line", () => {
    const { r, posedSeq } = posed();
    r.append({ ...wonderDraft(posedSeq), certainty: "fairly-sure" } as EvidenceDraft);
    const text = exportJsonl(r.entries());
    const bad = text.replace('"certainty":"fairly-sure"', '"certainty":"totally"');
    expect(bad).not.toBe(text);
    expect(() => parseJsonl(bad)).toThrow(/line 3: .*certainty is not one of the certainties/);
  });
});
