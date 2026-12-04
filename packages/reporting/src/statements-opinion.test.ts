// Plan 012, unit G15: an `opinion` answer ("Can't test -- this statement is an
// opinion.") makes no reporting item and is never one side of a pair, so
// choosing it, or not choosing it, changes nothing the reporting layer
// derives (no verdict either way).
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { statementDrafts } from "./index";

const page = "a2p5";
const posing = (seq: number, id: string) => ({ seq, at: seq * 10, rung: page, kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null });
const opinion = (seq: number, id: string, posedSeq: number) => ({ seq, at: seq * 10, rung: page, kind: "statement", statementId: id, posedSeq, response: "opinion", assistance: "prompted-content", supportSeq: null });
const wonder = (seq: number, id: string, posedSeq: number) => ({ seq, at: seq * 10, rung: page, kind: "statement", statementId: id, posedSeq, response: "wonder", evidence: [], prediction: { text: "p", frame: null }, assistance: "prompted-content", supportSeq: null });
const run = (seq: number, name: string) => ({ seq, at: seq * 10, rung: page, kind: "student-event", name, data: {}, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
const disagree = (seq: number, id: string, posedSeq: number) => ({ seq, at: seq * 10, rung: page, kind: "statement", statementId: id, posedSeq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: null });
const ctx = {
  page,
  runs: [{ run: 1, startedSeq: 3, endedSeq: 4, page }],
  competes: (a: string, b: string) => a !== b,
  isMisconception: () => true,
  bears: () => true,
  kindOf: () => ({ about: "model-limits" }) as never,
};

describe("an opinion answer in the reporting layer (plan 012, G15)", () => {
  it("makes no item, even after a Wonder and a run on the same posing, or about model limits", () => {
    const entries = [posing(1, "ST-A"), wonder(2, "ST-A", 1), run(3, "start"), run(4, "end"), opinion(5, "ST-A", 1)] as unknown as EvidenceEntry[];
    const withOpinion = statementDrafts(entries, ctx);
    const without = statementDrafts(entries.slice(0, 4), ctx);
    expect(withOpinion).toEqual(without);
    expect(withOpinion.some((d) => d.seqs.includes(5))).toBe(false);
  });

  it("is never one side of a pair of competing answers", () => {
    const entries = [posing(1, "ST-A"), opinion(2, "ST-A", 1), run(3, "start"), run(4, "end"), posing(5, "ST-B"), disagree(6, "ST-B", 5)] as unknown as EvidenceEntry[];
    const drafts = statementDrafts(entries, ctx);
    expect(drafts.some((d) => d.descriptor === "answered-competing-statements")).toBe(false);
    expect(drafts.some((d) => d.seqs.includes(2))).toBe(false);
    // The disagree still makes its own items, exactly as with no opinion answer before it.
    const noOpinion = statementDrafts(entries.filter((e) => e.seq !== 2), ctx);
    expect(drafts).toEqual(noOpinion);
  });
});
