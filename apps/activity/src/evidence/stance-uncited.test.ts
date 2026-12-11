// Plan 018, unit I1 (docs/completion/018-I1.md): the uncited stance (TD2; the owner's answer D1) and the `rationale`
// entry (TD3), in the contracts, the record, the parser; read by the idea state and the claim states like any stance.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { EVIDENCE_KINDS, FLOOD_CLAIM_MAP, FLOOD_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveClaimStates } from "../claims/state";
import { ideaState } from "../engine/state/ideas";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord } from "./record";
import { createMemoryStore } from "./store";

const ROOT = new URL("../../../../", import.meta.url);
const FIXTURE = new URL("fixtures/claims-map/stance-uncited-synthetic.jsonl", ROOT);
const text = () => readFileSync(FIXTURE, "utf8");

function jsonlFiles(dir: URL): URL[] {
  const out: URL[] = [];
  for (const name of readdirSync(dir).sort()) {
    const u = new URL(name, dir);
    if (statSync(u).isDirectory()) out.push(...jsonlFiles(new URL(`${name}/`, dir)));
    else if (name.endsWith(".jsonl")) out.push(u);
  }
  return out;
}

describe("contracts", () => {
  it("rationale is the last evidence kind", () => {
    expect(EVIDENCE_KINDS.at(-1)).toBe("rationale");
  });
});

describe("every existing fixture round-trips through the parser byte for byte", () => {
  const all = jsonlFiles(new URL("fixtures/", ROOT)).filter((u) => !u.pathname.endsWith("/stance-uncited-synthetic.jsonl"));
  // 29 measured at f16c110; 31 after the plan 016 L0 merge (529050e) added fixtures/lab/log-stream-a2p5.jsonl and
  // fixtures/lab/log-stream-a3p2.jsonl, which round-trip below like every other fixture.
  // Plan 016, unit L3 (named edit, plan 016 6b.3 L3 amendment 1): was "there are 31 of them (29 at f16c110, + 2 lab
  // fixtures at 529050e)" with toHaveLength(31); L3 added fixtures/claims-map/companion-synthetic.jsonl.
  // Plan 022, unit ER2 (named edit, P11: "stance-uncited.test.ts (32 -> 35)"): was "there are 32 of them (29 at f16c110,
  // + 2 lab fixtures at 529050e, + 1 companion fixture at L3)" with toHaveLength(32); ER2 adds the three captured streams
  // fixtures/evolution-readiness/log-stream-{five-sunlight-one-plant,hawk-rabbit-evolution,dam-plants-rabbits}.jsonl.
  // Plan 022, unit ER3 (named edit: "stance-uncited.test.ts (35 -> 37)"): was "there are 35 of them (..., + 3 Evolution
  // Readiness streams at ER2)" with toHaveLength(35); ER3 adds the two run streams er-seeded captures,
  // fixtures/evolution-readiness/runs-start-{reset,model-stop}.jsonl.
  // Plan 028, unit DB (named edit, 37 -> 38; docs/completion/028-DB.md): was "there are 37 of them (..., + 2 run streams
  // at ER3)" with toHaveLength(37); DB adds fixtures/evolution-readiness/evidence-dashboard.jsonl
  // (src/reporting/dashboard/evo.test.ts), which round-trips below like every other fixture.
  // Plan 025, round 6, SBR-dash, unit RD1 (named edit: "stance-uncited.test.ts (37 -> 38)"): was "there are 37 of them
  // (..., + 2 run streams at ER3)" with toHaveLength(37); RD1 adds the storyboard record
  // fixtures/storyboard/flood-a2p1-storyboard.jsonl (docs/completion/025-RD1.md).
  // Plan 028, unit AP2 (the merge of main into er-028, named edit 38 -> 39): each side added one fixture to 37, so the
  // merged tree holds both: 39.
  it("there are 39 of them (29 at f16c110, + 2 lab fixtures at 529050e, + 1 companion fixture at L3, + 3 Evolution Readiness streams at ER2, + 2 run streams at ER3, + 1 dashboard record at 028 DB, + 1 storyboard record at RD1)", () => expect(all).toHaveLength(39));
  for (const u of all) {
    it(u.pathname.split("/fixtures/")[1]!, () => {
      const t = readFileSync(u, "utf8");
      expect(exportJsonl(parseJsonl(t))).toBe(t);
    });
  }
});

describe("the synthetic fixture (stance-uncited-synthetic.jsonl)", () => {
  it("loads without refusal and round-trips byte for byte", () => {
    const entries = parseJsonl(text());
    expect(entries).toHaveLength(52);
    expect(exportJsonl(entries)).toBe(text());
  });

  it("deriveFloodFacts on it equals the same record with the new entries removed", () => {
    const entries = parseJsonl(text());
    const without = entries.filter((e) => e.seq <= 45 || (e.kind === "statement" && e.response === null));
    for (const page of ["a1p7", "a2p1", "a3p4", "a4p5", "a5p4"]) expect(deriveFloodFacts(entries, page)).toEqual(deriveFloodFacts(without, page));
  });

  it("an uncited answer is a stance like any other (idea state) and a stated piece with no run (claim states)", () => {
    const entries = parseJsonl(text());
    const page = entries.filter((e) => e.rung === "a4p5");
    const items = Object.values(ideaState(page, FLOOD_STATEMENTS)).flatMap((s) => (s.status === "observed" ? s.items : []));
    expect(items.filter((i) => i.kind === "response" && ["ST-F-019", "ST-F-020"].includes((i as { statementId?: string }).statementId ?? "")).map((i) => [i.seq, (i as { statementId?: string }).statementId])).toEqual([[46, "ST-F-019"], [50, "ST-F-020"]]);
    const states = deriveClaimStates(entries, FLOOD_CLAIM_MAP)!;
    const stated = (id: string) => states.claims.find((c) => c.id === id)!.stated as { readonly pieces: readonly unknown[] };
    expect(stated("ST-F-019").pieces).toMatchObject([{ seq: 46, response: "agree", citedRuns: [] }]);
    expect(stated("ST-F-020").pieces).toMatchObject([{ seq: 50, response: "disagree", citedRuns: [] }]);
  });
});

describe("the parser and the record refuse what TD2 and TD3 forbid", () => {
  const lines = () => text().trimEnd().split("\n");
  const withLine = (seq: number, patch: (o: Record<string, unknown>) => void) =>
    lines()
      .map((l) => {
        const o = JSON.parse(l) as Record<string, unknown>;
        if (o.seq === seq) patch(o);
        return JSON.stringify(o);
      })
      .join("\n") + "\n";

  it("a rationale whose stanceSeq names no stance or opening answer", () => {
    expect(() => parseJsonl(withLine(47, (o) => (o.stanceSeq = 45)))).toThrow(/line 47: rationale entry refused: stanceSeq 45 is not a stance/);
    expect(() => parseJsonl(withLine(47, (o) => (o.stanceSeq = 44)))).toThrow(/stanceSeq 44 is not a stance/);
    expect(() => parseJsonl(withLine(47, (o) => (o.stanceSeq = 99)))).toThrow(/stanceSeq 99 is not a stance/);
  });

  it("a rationale with the wrong stamp, no text, a broken version chain, or an extra field", () => {
    expect(() => parseJsonl(withLine(47, (o) => (o.assistance = "unaided")))).toThrow(/stamped prompted-neutral/);
    expect(() => parseJsonl(withLine(47, (o) => (o.supportSeq = 45)))).toThrow(/stamped prompted-neutral/);
    expect(() => parseJsonl(withLine(47, (o) => (o.text = "  ")))).toThrow(/text is missing or empty/);
    expect(() => parseJsonl(withLine(48, (o) => (o.previousSeq = 51)))).toThrow(/previousSeq 51 is not version 1/);
    expect(() => parseJsonl(withLine(47, (o) => (o.score = 1)))).toThrow(/field "score" is not part of a rationale/);
  });

  it("an uncited answer: only agree or disagree, only with an empty list, only a known reason; a cited agree still needs a run", () => {
    expect(() => parseJsonl(withLine(46, (o) => (o.noEvidence = "maybe")))).toThrow(/noEvidence is not one of the reasons/);
    expect(() => parseJsonl(withLine(46, (o) => (o.evidence = [{ kind: "run", run: 1 }])))).toThrow(/cites nothing/);
    expect(() => parseJsonl(withLine(46, (o) => delete o.noEvidence))).toThrow(/agree needs at least one piece of evidence/);
    expect(() => parseJsonl(withLine(46, (o) => ((o.response = "wonder"), (o.prediction = { text: "x", frame: null }))))).toThrow(/only an agree or disagree may cite no evidence/);
  });

  it("the record appends both in their fixed key order, and refuses a rationale on no stance", () => {
    let t = 1_000;
    const r = createRecord({ store: createMemoryStore(parseJsonl(text()).slice(0, 45)), now: () => t++, sessionId: "i1" });
    const s = r.append({ kind: "statement", statementId: "ST-F-019", posedSeq: 45, response: "disagree", evidence: [], noEvidence: "none-of-these", prediction: null, assistance: "prompted-content", supportSeq: null } as never) as EvidenceEntry;
    expect(Object.keys(s)).toEqual(["seq", "at", "rung", "kind", "statementId", "posedSeq", "response", "evidence", "noEvidence", "prediction", "assistance", "supportSeq"]);
    const w = r.append({ supportSeq: null, assistance: "prompted-neutral", previousSeq: null, version: 1, text: "because", question: "Why?", stanceSeq: s.seq, kind: "rationale" });
    expect(Object.keys(w)).toEqual(["seq", "at", "rung", "kind", "stanceSeq", "question", "text", "version", "previousSeq", "assistance", "supportSeq"]);
    expect(() => r.append({ kind: "rationale", stanceSeq: 45, question: "Why?", text: "x", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null })).toThrow(/rationale entry refused: stanceSeq 45/);
  });
});
