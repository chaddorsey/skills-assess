import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { EvidenceDraft } from "@hazbot/contracts";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord } from "./record";
import { createMemoryStore } from "./store";

// Plan 007, unit T6: the `statement` posing in its two forms. A posing by the
// page is exactly T2's (no `sibling`, no `shownSeq`); a posing by a sibling
// has `presenter: "sibling"`, `sibling` and `shownSeq`, the `action-dispatched`
// entry that put up that sibling's sign with the statement's id and words.
// Both are checked where they are appended and where a record file is read.

const ID = "ST-TEST-1";
const WORDS = "Test wording, never shown to a student.";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");

function fresh() {
  let t = 1000;
  const r = createRecord({ store: createMemoryStore(), now: () => ++t, sessionId: "s" });
  r.setRung("a2p5");
  return r;
}
const sign = (sibling = "chick", idea = ID, text = WORDS) => ({ sibling, idea, text });
const showSigns = (signs: unknown[]) => ({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", signs, layout: "plain" } }) as unknown as EvidenceDraft;
const pagePosing = { kind: "statement", statementId: ID, presenter: "activity", words: WORDS, response: null, supportSeq: null } as const;
const siblingPosing = (shownSeq: number) =>
  ({ kind: "statement", statementId: ID, presenter: "sibling", sibling: "chick", words: WORDS, response: null, supportSeq: null, shownSeq }) as const;
const appendBad = (r: ReturnType<typeof fresh>, draft: unknown) => () => r.append(draft as EvidenceDraft);

describe("a sibling's posing (plan 007, T6)", () => {
  it("is appended after the sign's entry, its keys in a fixed order; answers tie to it as to any posing", () => {
    const r = fresh();
    const shown = r.append(showSigns([sign()]));
    const reversed = Object.fromEntries(Object.entries(siblingPosing(shown.seq)).reverse()) as unknown as EvidenceDraft;
    const p = r.append(reversed);
    expect(Object.keys(p)).toEqual(["seq", "at", "rung", "kind", "statementId", "presenter", "sibling", "words", "response", "supportSeq", "shownSeq"]);
    expect(p).toMatchObject({ presenter: "sibling", sibling: "chick", shownSeq: shown.seq });
    const a = r.append({ kind: "statement", statementId: ID, posedSeq: p.seq, response: "wonder", evidence: [], prediction: { text: "If I …", frame: null }, assistance: "prompted-content", supportSeq: null });
    expect(a).toMatchObject({ posedSeq: p.seq });
  });

  it("the sign may be one of several on a showSigns, or a changeSign, or a familyDeliberate", () => {
    const r = fresh();
    const many = r.append(showSigns([sign("rabbit", "idea-1", "Other."), sign()]));
    expect(() => r.append(siblingPosing(many.seq))).not.toThrow();
    const change = r.append({ kind: "action-dispatched", source: "rules", action: { type: "changeSign", presenter: "sibling", sibling: "chick", idea: ID, text: WORDS } } as unknown as EvidenceDraft);
    expect(() => r.append(siblingPosing(change.seq))).not.toThrow();
    const huddle = r.append({ kind: "action-dispatched", source: "rules", action: { type: "familyDeliberate", presenter: "sibling", signs: [sign()] } } as unknown as EvidenceDraft);
    expect(() => r.append(siblingPosing(huddle.seq))).not.toThrow();
  });

  const refusals: [string, (shownSeq: number) => unknown, RegExp][] = [
    ["a sibling posing that names no sibling", (s) => {
      const { sibling: _s, ...rest } = siblingPosing(s);
      return rest;
    }, /field "sibling" is missing/],
    ["a sibling posing with no shownSeq", (s) => {
      const { shownSeq: _s, ...rest } = siblingPosing(s);
      return rest;
    }, /field "shownSeq" is missing/],
    ["a sibling who is not one of the siblings", (s) => ({ ...siblingPosing(s), sibling: "mannequin" }), /sibling is not one of the siblings/],
    ["a shownSeq that is not a seq", (_s) => ({ ...siblingPosing(1), shownSeq: null }), /shownSeq is not a seq/],
    ["a page posing that names a sibling", (_s) => ({ ...pagePosing, sibling: "chick" }), /field "sibling" is not part of a statement posing/],
    ["a page posing that names a sign", (s) => ({ ...pagePosing, shownSeq: s }), /field "shownSeq" is not part of a statement posing/],
    ["a shownSeq that put up no sign", (_s) => siblingPosing(1), /shownSeq 1 is not an action in the record that put up a sign/],
    ["a sign held by another sibling", (s) => ({ ...siblingPosing(s), sibling: "rabbit" }), /put up no sign held by rabbit/],
    ["a sign with another idea", (s) => ({ ...siblingPosing(s), statementId: "ST-TEST-2" }), /has the idea ST-TEST-1, not ST-TEST-2/],
    ["a sign with other words", (s) => ({ ...siblingPosing(s), words: "Other words." }), /does not carry the posing's words/],
    ["a score riding along", (s) => ({ ...siblingPosing(s), score: 1 }), /field "score" is not part/],
  ];
  for (const [name, build, message] of refusals) {
    it(`append refuses ${name}, and takes no seq for it`, () => {
      const r = fresh();
      const shown = r.append(showSigns([sign()]));
      const before = r.entries().length;
      expect(appendBad(r, build(shown.seq))).toThrow(message);
      expect(r.entries()).toHaveLength(before);
    });
  }
});

describe("parseJsonl reads both forms, and refuses either form with the other's fields", () => {
  const text = () => {
    const r = fresh();
    r.append(pagePosing);
    const shown = r.append(showSigns([sign()]));
    r.append(siblingPosing(shown.seq));
    return exportJsonl(r.entries());
  };

  it("round-trips a record holding a page posing and a sibling posing, byte for byte", () => {
    const t = text();
    expect(exportJsonl(parseJsonl(t))).toBe(t);
  });

  it("refuses a sibling posing that names no sibling, and a page posing that names one, naming the line", () => {
    const lines = text().trim().split("\n");
    const at = (k: number) => JSON.parse(lines[k]!) as Record<string, unknown>;
    const n = lines.length;
    const noSibling = [...lines];
    const { sibling: _s, ...rest } = at(n - 1);
    noSibling[n - 1] = JSON.stringify(rest);
    expect(() => parseJsonl(noSibling.join("\n") + "\n")).toThrow(new RegExp(`line ${n}: statement entry refused: field "sibling" is missing`));
    const pageWithSibling = [...lines];
    const pageLine = lines.findIndex((l) => l.includes('"presenter":"activity"'));
    pageWithSibling[pageLine] = JSON.stringify({ ...at(pageLine), sibling: "chick" });
    expect(() => parseJsonl(pageWithSibling.join("\n") + "\n")).toThrow(new RegExp(`line ${pageLine + 1}: statement entry refused: field "sibling" is not part of a statement posing`));
  });

  it("T2's fixture (page posings only) reads and writes byte for byte as before", () => {
    const fixture = readFileSync(path.join(ROOT, "fixtures/wildfire-model/evidence-statement.jsonl"), "utf8");
    const entries = parseJsonl(fixture);
    expect(entries.some((e) => e.kind === "statement" && e.response === null && e.presenter === "activity")).toBe(true);
    expect(entries.some((e) => e.kind === "statement" && "sibling" in e)).toBe(false);
    expect(exportJsonl(entries)).toBe(fixture);
  });
});
