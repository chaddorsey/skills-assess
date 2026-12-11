// Plan 010, unit C11: the `opening` entry's runtime check (opening.ts), on its
// own, through the record's append, and through parseJsonl.
import { describe, expect, it } from "vitest";
import { EVIDENCE_KINDS, WILDFIRE_OPENING, type EvidenceDraft, type EvidenceEntry } from "@hazbot/contracts";
import { exportJsonl, parseJsonl } from "./export";
import { openingLinkProblem, openingProblem, orderedOpening } from "./opening";
import { createRecord } from "./record";
import { createMemoryStore } from "./store";

const Q = WILDFIRE_OPENING.questions[0].text;
const shown = { kind: "opening", openingId: "wildfire-opening", phase: "shown", form: "modal" } as const;
const answer = (o: Partial<Record<string, unknown>> = {}) => ({
  kind: "opening",
  openingId: "wildfire-opening",
  phase: "answer",
  shownSeq: 3,
  questionId: "know",
  question: Q,
  text: "Dry grass burns fast.",
  version: 1,
  previousSeq: null,
  assistance: "prompted-neutral",
  supportSeq: null,
  ...o,
});
const dismissed = { kind: "opening", openingId: "wildfire-opening", phase: "dismissed", shownSeq: 3 } as const;

describe("openingProblem", () => {
  // It was the last of EVIDENCE_KINDS until the merge of saved-runs (docs/completion/MERGE-005-012.md), which keeps
  // each branch's kinds in their own order, claims-map's first: `opening` is eighteenth of 22.
  it("is its own kind of entry (the owner's Q6), eighteenth of EVIDENCE_KINDS, after time-course", () => {
    expect(EVIDENCE_KINDS.indexOf("opening")).toBe(17);
  });

  it("accepts the three phases as written, and ignores every other kind", () => {
    expect(openingProblem(shown)).toBeNull();
    expect(openingProblem({ ...shown, form: "beside" })).toBeNull();
    expect(openingProblem(answer())).toBeNull();
    expect(openingProblem(answer({ version: 2, previousSeq: 4, questionId: "wonder" }))).toBeNull();
    expect(openingProblem(dismissed)).toBeNull();
    // Plan 028, unit OP: the Evolution Readiness opening's id is one of OPENING_IDS.
    expect(openingProblem({ ...shown, openingId: "evo-opening" })).toBeNull();
    expect(openingProblem({ ...dismissed, openingId: "evo-opening" })).toBeNull();
    expect(openingProblem({ ...shown, openingId: "lab-opening" })).toBe("openingId is not one of the openings");
    expect(openingProblem({ ...dismissed, seq: 9, at: 1, rung: "a2p3" })).toBeNull();
    expect(openingProblem({ kind: "statement", whatever: 1 })).toBeNull();
    expect(openingProblem(null)).toBeNull();
  });

  it("refuses an unknown opening, phase, form or question, and any field outside the shape (no score can ride along)", () => {
    expect(openingProblem({ ...shown, openingId: "cbio-opening" })).toMatch(/openingId/);
    expect(openingProblem({ ...shown, phase: "posed" })).toMatch(/phase/);
    expect(openingProblem({ ...shown, form: "overlay" })).toMatch(/form/);
    expect(openingProblem(answer({ questionId: "why" }))).toMatch(/questionId/);
    expect(openingProblem(answer({ score: 3 }))).toMatch(/field "score"/);
    expect(openingProblem({ ...shown, shownSeq: 1 })).toMatch(/field "shownSeq"/);
    const { question: _q, ...noQuestion } = answer();
    expect(openingProblem(noQuestion)).toMatch(/field "question" is missing/);
  });

  it("refuses an empty answer, a bad version chain or stamp", () => {
    expect(openingProblem(answer({ text: "   " }))).toMatch(/text/);
    expect(openingProblem(answer({ version: 0 }))).toMatch(/version/);
    expect(openingProblem(answer({ version: 2, previousSeq: null }))).toMatch(/previousSeq/);
    expect(openingProblem(answer({ version: 1, previousSeq: 4 }))).toMatch(/previousSeq/);
    expect(openingProblem(answer({ assistance: "helped" }))).toMatch(/assistance/);
    expect(openingProblem(answer({ supportSeq: 0 }))).toMatch(/supportSeq/);
    expect(openingProblem({ ...dismissed, shownSeq: "3" })).toMatch(/shownSeq/);
  });
});

describe("openingLinkProblem", () => {
  const earlier = [
    { seq: 3, at: 1, rung: "a2p3", ...shown },
    { seq: 4, at: 2, rung: "a2p3", ...answer() },
  ] as unknown as EvidenceEntry[];
  it("an answer or dismissal names an earlier showing of the same opening; a later version names the version before", () => {
    expect(openingLinkProblem(answer({ version: 2, previousSeq: 4 }), earlier)).toBeNull();
    expect(openingLinkProblem(dismissed, earlier)).toBeNull();
    expect(openingLinkProblem(answer({ shownSeq: 4 }), earlier)).toMatch(/shownSeq 4/);
    expect(openingLinkProblem({ ...dismissed, openingId: "flood-opening" }, earlier)).toMatch(/not a showing of flood-opening/);
    expect(openingLinkProblem(answer({ version: 2, previousSeq: 4, questionId: "wonder" }), earlier)).toMatch(/previousSeq 4/);
    expect(openingLinkProblem(answer({ version: 3, previousSeq: 4 }), earlier)).toMatch(/previousSeq 4/);
    expect(openingLinkProblem(shown, [])).toBeNull();
  });
});

describe("through the record", () => {
  const fresh = () => createRecord({ store: createMemoryStore(), now: () => 1000, sessionId: "s" });
  it("appends a showing, two versions and a dismissal in a fixed key order, and parseJsonl reads them back byte for byte", () => {
    const r = fresh();
    r.setRung("a2p3");
    // Keys given out of order: the record writes them in the type's order.
    const s = r.append({ phase: "shown", form: "beside", openingId: "wildfire-opening", kind: "opening" } as EvidenceDraft);
    const v1 = r.append({ ...answer({ shownSeq: s.seq }), text: "Wind." } as EvidenceDraft);
    const v2 = r.append({ ...answer({ shownSeq: s.seq, version: 2, previousSeq: v1.seq }), text: "Wind and dry grass." } as EvidenceDraft);
    r.append({ ...dismissed, shownSeq: s.seq });
    expect(Object.keys(s)).toEqual(["seq", "at", "rung", "kind", "openingId", "phase", "form"]);
    expect(Object.keys(v2)).toEqual(["seq", "at", "rung", "kind", "openingId", "phase", "shownSeq", "questionId", "question", "text", "version", "previousSeq", "assistance", "supportSeq"]);
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
  });

  it("refuses a malformed entry before it takes a seq", () => {
    const r = fresh();
    const before = r.entries().length;
    expect(() => r.append(answer({ shownSeq: 1 }) as EvidenceDraft)).toThrow(/opening entry refused: shownSeq 1/);
    expect(() => r.append({ ...shown, form: "popup" } as unknown as EvidenceDraft)).toThrow(/opening entry refused: form/);
    expect(r.entries()).toHaveLength(before);
  });

  it("parseJsonl names the line of a malformed opening entry", () => {
    const line = (o: object) => JSON.stringify(o) + "\n";
    const text = line({ seq: 1, at: 1, rung: null, kind: "session", sessionId: "s", persisted: false }) + line({ seq: 2, at: 2, rung: "a2p3", ...answer({ shownSeq: 1 }) });
    expect(() => parseJsonl(text)).toThrow(/line 2: opening entry refused/);
  });

  it("orderedOpening copies only the shape's fields", () => {
    expect(orderedOpening({ ...dismissed })).toEqual(dismissed);
    expect(Object.keys(orderedOpening(answer() as never))).toEqual(Object.keys(answer()));
  });
});
