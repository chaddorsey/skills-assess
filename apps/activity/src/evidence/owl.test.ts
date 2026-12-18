// The owl (docs/completion/034-OWL.md): the `owl-response` entry's check (evidence/owl.ts), on append (createRecord)
// and on import (parseJsonl), as the other kinds are checked; its fixed key order; the reads the feature and reports
// use (owlQuestions, owlOpenQuestion); a record with no `owl-response` reads exactly as before.
import { describe, expect, it } from "vitest";
import { EVIDENCE_KINDS, OWL_RESPONSE_MAX_CHARS, type EvidenceEntry } from "@hazbot/contracts";
import { createRecord } from "./record";
import { createMemoryStore } from "./store";
import { exportJsonl, parseJsonl } from "./export";
import { owlOpenQuestion, owlQuestions, owlResponseLinkProblem, owlResponseProblem } from "./owl";

const Q = "What did you notice about where the fire spread fastest?";
let t = 0;
function asked(question = Q) {
  const r = createRecord({ store: createMemoryStore(), now: () => ++t, sessionId: "owl" });
  r.setRung("a2p3");
  const a = r.append({ kind: "action-dispatched", source: "script", action: { type: "owlAsk", presenter: "sibling", text: question } });
  return { r, a };
}
const response = (askedSeq: number, text = "Uphill, where the brush was dry.") => ({ kind: "owl-response" as const, actor: "student" as const, askedSeq, question: Q, text });

describe("the owl-response entry", () => {
  // 033-O1 (the port onto ux031; a named edit): ux031's `tour-words` already sits right after `opening`, so the owl's
  // kind is twentieth, right after `tour-words`. Was: "nineteenth, right after opening", `toBe(18)`, `opening + 1`.
  it("is its own kind, twentieth, right after tour-words and before saved", () => {
    expect(EVIDENCE_KINDS.indexOf("owl-response")).toBe(19);
    expect(EVIDENCE_KINDS.indexOf("owl-response")).toBe(EVIDENCE_KINDS.indexOf("tour-words") + 1);
    expect(EVIDENCE_KINDS.indexOf("saved")).toBe(EVIDENCE_KINDS.indexOf("owl-response") + 1);
    expect(OWL_RESPONSE_MAX_CHARS).toBe(1000);
  });

  it("is appended in its fixed key order, stamped with the page, and reads back through the import's checks", () => {
    const { r, a } = asked();
    const e = r.append({ text: "Uphill.", question: Q, askedSeq: a.seq, actor: "student", kind: "owl-response" } as never);
    expect(Object.keys(e)).toEqual(["seq", "at", "rung", "kind", "actor", "askedSeq", "question", "text"]);
    expect(e).toMatchObject({ rung: "a2p3", kind: "owl-response", actor: "student", askedSeq: a.seq, question: Q, text: "Uphill." });
    expect(parseJsonl(exportJsonl(r.entries()))).toEqual(r.entries());
  });

  it("refuses a malformed response before it takes a seq", () => {
    const { r, a } = asked();
    const before = r.entries().length;
    const bad: [Record<string, unknown>, RegExp][] = [
      [{ ...response(a.seq), actor: "hazbot" }, /actor is not the student/],
      [{ ...response(a.seq), askedSeq: 0 }, /askedSeq is not a seq/],
      [{ ...response(a.seq), question: " " }, /question is missing or empty/],
      [{ ...response(a.seq), text: "   " }, /text is missing or empty/],
      [{ ...response(a.seq), text: " padded " }, /text is kept trimmed/],
      [{ ...response(a.seq), text: "x".repeat(OWL_RESPONSE_MAX_CHARS + 1) }, /longer than 1000 characters/],
      [{ ...response(a.seq), score: 1 }, /field "score" is not part of an owl-response/],
    ];
    for (const [draft, why] of bad) expect(() => r.append(draft as never), String(why)).toThrow(why);
    const { text: _text, ...missing } = response(a.seq);
    expect(() => r.append(missing as never)).toThrow(/field "text" is missing/);
    expect(r.entries()).toHaveLength(before);
    expect(() => r.append(response(a.seq, "x".repeat(OWL_RESPONSE_MAX_CHARS)))).not.toThrow();
  });

  it("must name an owlAsk of the same question, and one question takes one response", () => {
    const { r, a } = asked();
    expect(() => r.append(response(a.seq + 5))).toThrow(/askedSeq \d+ is not an owlAsk of this question in the record/);
    expect(() => r.append({ ...response(a.seq), question: "Another question?" })).toThrow(/is not an owlAsk of this question/);
    const session = r.entries()[0]!;
    expect(() => r.append(response(session.seq))).toThrow(/is not an owlAsk of this question/);
    r.append(response(a.seq));
    expect(() => r.append(response(a.seq, "Again."))).toThrow(new RegExp(`the question asked at #${a.seq} already has a response`));
    // the same question asked again is a new ask, with its own response
    const again = r.append({ kind: "action-dispatched", source: "script", action: { type: "owlAsk", presenter: "sibling", text: Q } });
    expect(() => r.append(response(again.seq, "Again."))).not.toThrow();
  });

  it("the question recorded is the question as held: the action's text, trimmed", () => {
    const { r, a } = asked(`  ${Q}  `);
    expect(() => r.append(response(a.seq))).not.toThrow();
  });

  it("an import with a response that names no ask is refused, naming the line", () => {
    const { r, a } = asked();
    r.append(response(a.seq));
    const lines = exportJsonl(r.entries()).trimEnd().split("\n");
    const orphan = lines.filter((l) => !l.includes('"action-dispatched"')).map((l, i) => l.replace(/"seq":\d+/, `"seq":${i + 1}`));
    expect(() => parseJsonl(orphan.join("\n") + "\n")).toThrow(/owl-response entry refused: askedSeq/);
  });

  it("every other kind passes the checks untouched", () => {
    expect(owlResponseProblem({ kind: "note" })).toBeNull();
    expect(owlResponseLinkProblem({ kind: "note" }, [])).toBeNull();
    expect(owlResponseProblem(null)).toBeNull();
  });
});

describe("reading the owl's questions from the record", () => {
  const entries = (r: { entries(): readonly EvidenceEntry[] }) => r.entries();

  it("owlQuestions: every ask in order, each with its response when it has one", () => {
    const { r, a } = asked();
    const b = r.append({ kind: "action-dispatched", source: "rules", action: { type: "owlAsk", presenter: "sibling", text: "And the wind?" } });
    const e = r.append(response(a.seq));
    expect(owlQuestions(entries(r))).toEqual([
      // 033-O2 (a named edit: each question now says its picture, null for a plain `owlAsk`).
      { askedSeq: a.seq, page: "a2p3", question: Q, picture: null, response: { seq: e.seq, text: "Uphill, where the brush was dry." } },
      { askedSeq: b.seq, page: "a2p3", question: "And the wind?", picture: null, response: null },
    ]);
  });

  it("owlOpenQuestion: the page's last ask while it has no response and was not withdrawn", () => {
    const { r, a } = asked();
    expect(owlOpenQuestion(entries(r), "a2p3")).toEqual({ askedSeq: a.seq, page: "a2p3", question: Q, picture: null, response: null });
    expect(owlOpenQuestion(entries(r), "a2p4")).toBeNull();
    r.append(response(a.seq));
    expect(owlOpenQuestion(entries(r), "a2p3")).toBeNull();
  });

  it("owlOpenQuestion: an owlLeave, or leaving the page, withdraws it; a later ask replaces it", () => {
    const one = asked();
    one.r.append({ kind: "action-dispatched", source: "script", action: { type: "owlLeave" } });
    expect(owlOpenQuestion(entries(one.r), "a2p3")).toBeNull();

    const two = asked();
    two.r.setRung("a2p4");
    two.r.setRung("a2p3");
    expect(owlOpenQuestion(entries(two.r), "a2p3")).toBeNull();

    // a reload re-enters the same page (its own `rung` entry): the question is still open
    const reloaded = asked();
    reloaded.r.append({ kind: "rung", enteredRung: "a2p3" });
    expect(owlOpenQuestion(entries(reloaded.r), "a2p3")).toMatchObject({ askedSeq: reloaded.a.seq });

    const three = asked();
    const next = three.r.append({ kind: "action-dispatched", source: "script", action: { type: "owlAsk", presenter: "sibling", text: "And the wind?" } });
    expect(owlOpenQuestion(entries(three.r), "a2p3")).toMatchObject({ askedSeq: next.seq, question: "And the wind?" });
  });

  it("a record with no owl entry has no questions", () => {
    const r = createRecord({ store: createMemoryStore(), now: () => ++t, sessionId: "none" });
    expect(owlQuestions(r.entries())).toEqual([]);
    expect(owlOpenQuestion(r.entries(), "a2p3")).toBeNull();
  });
});

// Plan 033, unit O2: a question with a picture (`owlAskPicture`) is a question in every reading.
describe("a pictured question in the record (plan 033, unit O2)", () => {
  const pictured = () => {
    const r = createRecord({ store: createMemoryStore(), now: () => ++t, sessionId: "owl" });
    r.setRung("a3p3");
    const a = r.append({ kind: "action-dispatched", source: "script", action: { type: "owlAskPicture", presenter: "sibling", text: Q, picture: "wildfire-two-forests" } });
    return { r, a };
  };

  it("is read with its picture's ID, comes back as the open question, and takes a response that names it", () => {
    const { r, a } = pictured();
    expect(owlOpenQuestion(r.entries(), "a3p3")).toEqual({ askedSeq: a.seq, page: "a3p3", question: Q, picture: "wildfire-two-forests", response: null });
    expect(owlResponseLinkProblem(response(a.seq), r.entries())).toBeNull();
    const e = r.append(response(a.seq));
    expect(owlQuestions(r.entries())).toEqual([{ askedSeq: a.seq, page: "a3p3", question: Q, picture: "wildfire-two-forests", response: { seq: e.seq, text: "Uphill, where the brush was dry." } }]);
    expect(owlOpenQuestion(r.entries(), "a3p3")).toBeNull();
    expect(parseJsonl(exportJsonl(r.entries()))).toEqual(r.entries());
  });
});
