// Plan 018, unit F4 (docs/completion/018-F4.md): the stance history per flood
// claim, `deriveStances` (./stances.ts, whose header gives every rule).
// Checked: literal stances with their rationale links on unit I1's synthetic
// record fixtures/claims-map/stance-uncited-synthetic.jsonl; a revision names
// the stance before it; wonder and the opinion answer are stances too; a stance
// on a rival statement carries exactly the fields any stance carries; no
// rationale's words are copied.
import { readFileSync } from "node:fs";
import { FLOOD_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { parseJsonl } from "../evidence/export";
import { LiveRecord, HEAVY_MEDIUM, curveSeries } from "../sims/flooding-model/seen-enough.testkit";
import { CLAIMS_DIR } from "./load.testkit";
import { deriveStances } from "./stances";

const uncitedRecord = (): EvidenceEntry[] => [...parseJsonl(readFileSync(new URL("stance-uncited-synthetic.jsonl", CLAIMS_DIR), "utf8"))];
const stancesOf = (entries: readonly EvidenceEntry[], id: string) => deriveStances(entries, FLOOD_CLAIM_MAP).find((c) => c.id === id)!.stances;

const STANCE_KEYS = ["seq", "page", "posedSeq", "response", "form", "citedRuns", "noEvidence", "assistance", "supportSeq", "revises", "rationales"];

// a2p1 (seqs: session 1, page 2, run 3 to 4 with its time course 5): one run
// to its natural end; ST-F-005 (a rival statement: its node is a
// misconception) agreed citing run 1, its "Why?" written twice; then disagreed
// with "none of these"; then wondered; ST-F-024's opinion answer is not a claim
// of the map and so is in no claim's history.
function revisions(): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "fixture-f4-stances");
  r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337));
  const pose = (id: string) => r.record.append({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null } as never).seq;
  const answer = (id: string, a: Record<string, unknown>) => r.record.append({ kind: "statement", statementId: id, posedSeq: pose(id), assistance: "prompted-content", supportSeq: null, ...a } as never).seq;
  const why = (stanceSeq: number, version: number, previousSeq: number | null) =>
    r.record.append({ kind: "rationale", stanceSeq, question: "q", text: "invented", version, previousSeq, assistance: "prompted-neutral", supportSeq: null } as never).seq;
  const first = answer("ST-F-005", { response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null });
  const w1 = why(first, 1, null);
  why(first, 2, w1);
  answer("ST-F-005", { response: "disagree", evidence: [], noEvidence: "none-of-these", prediction: null });
  answer("ST-F-005", { response: "wonder", evidence: [], prediction: { text: "invented", frame: null } });
  answer("ST-F-024", { response: "opinion" });
  return r.entries();
}

describe("the stance history (unit I1's synthetic record)", () => {
  const e = uncitedRecord();

  it("the four claims with stances, literally, with their rationale links", () => {
    const withStances = deriveStances(e, FLOOD_CLAIM_MAP).filter((c) => c.stances.length > 0);
    expect(withStances.map((c) => c.id)).toEqual(["ST-F-014", "ST-F-019", "ST-F-020", "ST-F-027"]);
    expect(stancesOf(e, "ST-F-014")).toEqual([
      { seq: 14, page: "a3p4", posedSeq: 13, response: "wonder", form: "statement-card", citedRuns: [], noEvidence: null, assistance: "prompted-content", supportSeq: null, revises: null, rationales: [{ seq: 52, version: 1 }] },
    ]);
    expect(stancesOf(e, "ST-F-019")).toEqual([
      { seq: 46, page: "a4p5", posedSeq: 45, response: "agree", form: "statement-card", citedRuns: [], noEvidence: "not-seen-yet", assistance: "prompted-content", supportSeq: null, revises: null, rationales: [{ seq: 47, version: 1 }, { seq: 48, version: 2 }] },
    ]);
    expect(stancesOf(e, "ST-F-020")).toEqual([
      { seq: 50, page: "a4p5", posedSeq: 49, response: "disagree", form: "statement-card", citedRuns: [], noEvidence: "none-of-these", assistance: "prompted-content", supportSeq: null, revises: null, rationales: [] },
    ]);
    expect(stancesOf(e, "ST-F-027")).toEqual([
      { seq: 29, page: "a5p4", posedSeq: 28, response: "agree", form: "statement-card", citedRuns: [1], noEvidence: null, assistance: "unaided", supportSeq: null, revises: null, rationales: [{ seq: 51, version: 1 }] },
    ]);
  });

  it("no rationale's words (nor a wonder's prediction) are copied", () => {
    const text = JSON.stringify(deriveStances(e, FLOOD_CLAIM_MAP));
    expect(text).not.toContain("invented");
    expect(text).not.toMatch(/"(text|question|words)"/);
  });
});

describe("revisions, wonder and the opinion answer", () => {
  const e = revisions();

  it("a later stance on the same claim names the one before it; every response is a stance", () => {
    const s = stancesOf(e, "ST-F-005");
    expect(s.map((x) => [x.seq, x.response, x.revises, x.citedRuns, x.noEvidence, x.rationales])).toEqual([
      [7, "agree", null, [1], null, [{ seq: 8, version: 1 }, { seq: 9, version: 2 }]],
      [11, "disagree", 7, [], "none-of-these", []],
      [13, "wonder", 11, [], null, []],
    ]);
  });

  it("a stance on a rival statement carries exactly the fields any stance carries: no label of error", () => {
    expect(FLOOD_CLAIM_MAP.claims.find((c) => c.id === "ST-F-005")!.nodeKind).toBe("misconception");
    for (const x of stancesOf(e, "ST-F-005")) expect(Object.keys(x)).toEqual(STANCE_KEYS);
    for (const x of stancesOf(uncitedRecord(), "ST-F-019")) expect(Object.keys(x)).toEqual(STANCE_KEYS);
  });

  it("a statement that is not a claim of the map (ST-F-024, an opinion answer) is in no claim's history", () => {
    expect(FLOOD_CLAIM_MAP.claims.some((c) => c.id === "ST-F-024")).toBe(false);
    expect(deriveStances(e, FLOOD_CLAIM_MAP).flatMap((c) => c.stances).map((x) => x.seq)).toEqual([7, 11, 13]);
  });

  it("a record with no answer gives every claim an empty history; the same entries give the same output", () => {
    const none = new LiveRecord("a2p1", "x").entries();
    expect(deriveStances(none, FLOOD_CLAIM_MAP).every((c) => c.stances.length === 0)).toBe(true);
    expect(JSON.stringify(deriveStances(e, FLOOD_CLAIM_MAP))).toBe(JSON.stringify(deriveStances(e, FLOOD_CLAIM_MAP)));
  });
});
