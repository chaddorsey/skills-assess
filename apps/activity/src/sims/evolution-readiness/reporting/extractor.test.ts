// Plan 023, unit EC10 ("Done when", section 8): on each of the 21 curriculum pages' streams (plan 023 EC7,
// apps/activity/src/curricula/evolution-readiness/streams/) extended with one `statement` entry and one stance, the
// extractor yields at least one evidence item, and the shared scorer (packages/reporting scorer.ts: the request
// builder and the recorded scorer) runs on every packet without a throw. Plus: the items are well formed,
// deterministic, never read a text, and each descriptor the extractor reads fires on a small record of its own.
import { describe, expect, it } from "vitest";
import { CRITICAL_THINKING_RUBRIC, ER_PAGE_TABLE, EVO_PROPOSED_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import {
  DESCRIPTORS,
  buildScorerRequest,
  createRecordedScorer,
  groupIntoPackets,
  itemProblem,
  possibleDescriptors,
  rate,
  readCtRuleSet,
  readRecord,
  scorerResultProblem,
  type EvidenceItem,
  type Extractor,
  type RecordRead,
} from "@hazbot/reporting";
import { readFileSync } from "node:fs";
import { erStreamFiles, erStreamRecord, type ErStreamFile } from "../../../curricula/evolution-readiness/streams.testkit";
import { deriveRunCores, startedRunNumbers } from "../../../evidence/runs";
import { ruleSetFile } from "../../reporting-replay/fixtures";
import { erRunLifecycle } from "../run-lifecycle";
import { ER_SIM, erExtractor, erRunInterventions } from "./extractor";
import { erOffer } from "./offers";

const SESSION = "er-stream";
const LEARNER = "learner-er";
const PAGES = ER_PAGE_TABLE.map((r) => r.id);

// The interface, checked by tsc.
const asExtractor: Extractor = erExtractor;
void asExtractor;

const recordOf = (entries: readonly EvidenceEntry[], page: string): RecordRead => readRecord(entries, SESSION, { sim: ER_SIM, page }, { [SESSION]: LEARNER });

// The stream's record, extended with one posing of the page's first statement (EVO_PROPOSED_STATEMENTS, in table
// order) and one stance on it: "agree", citing the page's last completed run (evidence/runs.ts, plan 022's lifecycle)
// or, when the page has none (a run the student only paused), that run as an unfinished run (`runPoint`) up to the
// stream's last entry. Seqs continue the record's; each entry is 1 s after the one before.
function extended(f: ErStreamFile): { entries: EvidenceEntry[]; statementId: string; posedSeq: number; stanceSeq: number } {
  const entries = erStreamRecord(f.text, f.page, f.states);
  const row = EVO_PROPOSED_STATEMENTS.find((s) => (s.pages as readonly string[]).includes(f.page));
  if (row === undefined) throw new Error(`no statement lists page ${f.page}`);
  const last = entries.at(-1)!;
  const completed = deriveRunCores(entries, erRunLifecycle).filter((r) => r.core.rung === f.page);
  const started = [...startedRunNumbers(entries, erRunLifecycle).keys()].filter((s) => entries[s - 1]!.rung === f.page);
  const evidence =
    completed.length > 0
      ? [{ kind: "run", run: completed.at(-1)!.core.run }]
      : started.length > 0
        ? [{ kind: "runPoint", startedSeq: started.at(-1)!, atSeq: last.seq }]
        : null;
  if (evidence === null) throw new Error(`${f.file}: no run was started on ${f.page}`);
  const posedSeq = last.seq + 1;
  const stanceSeq = last.seq + 2;
  const base = { rung: f.page, statementId: row.id, supportSeq: null };
  entries.push(
    { ...base, seq: posedSeq, at: last.at + 1000, kind: "statement", presenter: "activity", words: row.words, response: null } as unknown as EvidenceEntry,
    { ...base, seq: stanceSeq, at: last.at + 2000, kind: "statement", posedSeq, response: "agree", evidence, prediction: null, assistance: "prompted-content" } as unknown as EvidenceEntry,
  );
  return { entries, statementId: row.id, posedSeq, stanceSeq };
}

const FILES = erStreamFiles();

describe("the Evolution Readiness extractor over the 21 pages' streams, each extended with a statement and a stance", () => {
  it("has at least one stream for each of the 21 curriculum pages", () => {
    expect(PAGES).toHaveLength(21);
    for (const p of PAGES) expect(FILES.filter((f) => f.page === p).length, p).toBeGreaterThan(0);
  });

  for (const f of FILES) {
    it(`${f.file}: at least one evidence item, one resting on the stance, all well formed and deterministic`, () => {
      const x = extended(f);
      const record = recordOf(x.entries, f.page);
      const items = erExtractor.extract(record);
      expect(items.length).toBeGreaterThan(0);
      expect(items.some((i) => i.seqs.includes(x.stanceSeq))).toBe(true);
      const seqs = new Set(x.entries.map((e) => e.seq));
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
      for (const i of items) {
        expect(itemProblem(i), i.id).toBeNull();
        expect(i.activity).toEqual({ sim: ER_SIM, page: f.page });
        for (const s of i.seqs) expect(seqs.has(s), `${i.id} seq ${s}`).toBe(true);
      }
      expect(JSON.stringify(erExtractor.extract(recordOf(structuredClone(x.entries), f.page)))).toBe(JSON.stringify(items));
    });

    it(`${f.file}: the shared scorer runs on every critical-thinking packet without a throw`, async () => {
      const x = extended(f);
      const record = recordOf(x.entries, f.page);
      const items = erExtractor.extract(record);
      const packets = groupIntoPackets(items, "activity").filter((p) => p.indicator.framework === "critical-thinking");
      expect(packets.length).toBeGreaterThan(0);
      const scorer = createRecordedScorer([]);
      for (const p of packets) {
        const request = buildScorerRequest(p, [record], CRITICAL_THINKING_RUBRIC);
        expect(request.learner).toBe(LEARNER);
        const result = await scorer.score(request);
        expect(scorerResultProblem(request.framework, result)).toBeNull();
      }
    });
  }

  it("reports an `interventions` count (a number) for every run of all 24 streams, equal to the sum of its classes", () => {
    expect(FILES).toHaveLength(24);
    for (const f of FILES) {
      const runs = erRunInterventions(recordOf(extended(f).entries, f.page));
      expect(runs.length, f.file).toBeGreaterThan(0);
      for (const r of runs) {
        expect(typeof r.interventions, f.file).toBe("number");
        expect(Object.values(r.byClass).reduce((a, b) => a + b, 0), f.file).toBe(r.interventions);
      }
    }
  });

  it("counts a hand-checked stream exactly: one run, 2 setup, 1 tool, 1 steer, 1 intervention, 1 paused-change (the speed slider and messages left out)", () => {
    const line = (name: string, data: Record<string, unknown>, at: number): string => JSON.stringify({ name, data, at }) + "\n";
    const page = "hawk-rabbit-evolution";
    const t =
      line("ModelLoaded", { model: page, seed: 7, build: "b", tick: 0, phase: "setup" }, 1) +
      line("OrganismsAdded", { species: "rabbits", count: 2, button: "add-1", tick: 0, phase: "setup" }, 2) +
      line("OrganismsAdded", { species: "hawks", count: 1, button: "add-2", tick: 0, phase: "setup" }, 3) +
      line("ControlChanged", { id: "speed-slider", value: 2, tick: 0, phase: "setup" }, 4) +
      line("ModelStarted", { tick: 0, phase: "setup" }, 5) +
      line("ToolSelected", { tool: "inspect", tick: 2, phase: "running" }, 6) +
      line("FieldPressed", { x: 1, y: 1, tick: 3, phase: "running" }, 7) +
      line("OrganismsRemoved", { species: "rabbits", tick: 4, phase: "running" }, 8) +
      line("ModelStopped", { by: "student", tick: 5, phase: "running" }, 9) +
      line("AgentCarried", { species: "hawks", from: { x: 1, y: 1 }, to: { x: 2, y: 2 }, tick: 5, phase: "paused" }, 10) +
      line("MessageShown", { text: "x", tick: 5, phase: "paused" }, 11);
    expect(erRunInterventions(recordOf(erStreamRecord(t, page), page))).toEqual([
      { run: 1, interventions: 6, byClass: { tool: 1, steer: 1, setup: 2, intervention: 1, "paused-change": 1 } },
    ]);
  });

  it("yields, over the 24 extended streams, items of statements, runs and displays (pinned counts)", () => {
    const fired: Record<string, number> = {};
    for (const f of FILES) for (const i of erExtractor.extract(recordOf(extended(f).entries, f.page))) fired[i.descriptor] = (fired[i.descriptor] ?? 0) + 1;
    expect(fired).toEqual(PINNED_DESCRIPTOR_COUNTS);
  });
});

// Measured 2026-12-09 on the 24 streams of plan 023 EC7, each extended as above (docs/completion/023-EC10.md).
const PINNED_DESCRIPTOR_COUNTS: Record<string, number> = {
  "cited-runs-for-a-statement": 24,
  "opened-the-graph": 1,
  // Plan 028 RN / INT2 (the rename; was 28, 13, 3): the two dropped pages' streams are out, copies of a2p7's and
  // a10p8's are in (as RN measured on its tree).
  "paused-a-run-midway": 30,
  "ran-a-set-up": 10,
  "repeated-a-set-up": 2,
};

describe("what the extractor reads, on small records of its own", () => {
  // A record on a1p4 (five-sunlight-three-plants): a session, the page, and the given stream events, 1 s apart.
  function build(page: string, events: readonly [string, unknown][]): EvidenceEntry[] {
    const lines = events.map(([name, data], i) => JSON.stringify({ name, data, at: 1796950000000 + i * 1000 })).join("\n") + "\n";
    return erStreamRecord(lines, page);
  }
  const extract = (page: string, events: readonly [string, unknown][]): readonly EvidenceItem[] => erExtractor.extract(recordOf(build(page, events), page));
  const load = ["ModelLoaded", { model: "five-sunlight-three-plants", seed: 1, build: "er/test" }] as [string, unknown];

  it("a run reset by the student is a completed run; two runs that differ in the seed planted are a pair differing in one setting", () => {
    const items = extract("a1p4", [
      load,
      ["OrganismsAdded", { species: "varied plants", count: 1, button: "add-1" }],
      ["ModelStarted", {}],
      ["ModelReset", {}],
      ["OrganismsAdded", { species: "varied plants", count: 1, button: "add-2" }],
      ["ModelStarted", {}],
      ["ModelReset", {}],
    ]);
    expect(items.filter((i) => i.descriptor === "ran-a-set-up")).toHaveLength(2);
    const pair = items.filter((i) => i.descriptor === "ran-pair-differing-in-one-variable");
    expect(pair).toHaveLength(1);
    expect(pair[0]!.facets).toEqual({ differsIn: ["seed-type"] });
    expect(items.find((i) => i.descriptor === "touched-materials-by-varying-a-setting")).toBeDefined();
  });

  it("a run only paused is no completed run, and the pause is an item", () => {
    const items = extract("a1p4", [load, ["ModelStarted", {}], ["ModelStopped", { by: "student" }]]);
    expect(items.map((i) => i.descriptor)).toEqual(["paused-a-run-midway"]);
  });

  it("the graph opened by Make graph, and by Show Graph on its odd presses only", () => {
    const a = extract("a1p4", [load, ["ControlChanged", { id: "make-graph", value: "Make graph" }], ["ControlChanged", { id: "make-graph", value: "Make graph" }]]);
    expect(a.filter((i) => i.descriptor === "opened-the-graph")).toHaveLength(2);
    const b = extract("a4p3", [load, ["ControlChanged", { id: "chart-visibility", value: "Show Graph" }], ["ControlChanged", { id: "chart-visibility", value: "Hide Graph" }], ["ControlChanged", { id: "chart-visibility", value: "Show Graph" }]]);
    expect(b.filter((i) => i.descriptor === "opened-the-graph").map((i) => i.seqs[0])).toEqual([4, 6]); // seqs: 1 session, 2 page, 3 load, 4-6 the presses
  });

  it("a stance's text is never read: changing a wonder's prediction text changes no item", () => {
    const f = FILES.find((x) => x.page === "a1p4")!;
    const x = extended(f);
    const wonder = (text: string): EvidenceEntry[] => [
      ...x.entries,
      { seq: x.stanceSeq + 1, at: x.entries.at(-1)!.at + 1000, rung: f.page, kind: "statement", statementId: x.statementId, posedSeq: x.posedSeq, response: "wonder", evidence: [], prediction: { text, frame: null }, assistance: "prompted-content", supportSeq: null } as unknown as EvidenceEntry,
    ];
    expect(JSON.stringify(erExtractor.extract(recordOf(wonder("one thing"), f.page)))).toBe(JSON.stringify(erExtractor.extract(recordOf(wonder("something else entirely"), f.page))));
  });

  it("each rated item bears on exactly its descriptor's indicators (descriptors.ts is not edited, plan 023 section 7)", () => {
    for (const f of FILES) {
      for (const i of erExtractor.extract(recordOf(extended(f).entries, f.page))) {
        const d = DESCRIPTORS.find((x) => x.id === i.descriptor);
        if (d !== undefined) expect(i.bearsOn, i.id).toEqual(d.bearsOn);
      }
    }
  });
});

// Measured, not a goal: plan 023 section 4 left Evolution Readiness out of packages/reporting/src/descriptors.ts (no
// descriptor's `sims` named it), so an Evolution Readiness offer had no possible descriptor and `rate` refused the items.
// Plan 028, unit AP2 (the owner's round-2 DB-2 "Apply all as they are", DB-1 "Not yet: bring me a list"; named edit,
// was "an Evolution Readiness offer has no possible descriptor, and rate() refuses the items" with
// `possibleDescriptors(...)` [] and `rate` throwing /gives no opportunity/): the six shared descriptors that fired name
// it now, so the offer's possible descriptors are exactly those six and `rate` accepts a8p4's items (two of the six).
// The dashboard still builds no offer for it (reporting/dashboard/pipeline.ts ER_NOT_WEIGHED).
// Plan 028, unit SB2 (named edit; was "... are the six the owner applied ..." and exactly those six): the owner's
// round-3 DB1-* rows (docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json, all "apply-as-it-is") apply
// 27 more. On a8p4's offer (no question or notebook switch, no competing pair, no statement about the model's limits)
// the possible ones are the six and the 16 run-set and statement descriptors below; the nine notebook descriptors,
// answered-competing-statements and answered-a-statement-about-model-limits have no chance there (the rows said so).
describe("the weighing, as section 4 leaves it", () => {
  it("an Evolution Readiness offer's possible descriptors are the six of DB-2 and the DB1-* ones it gives a chance, and rate() accepts a8p4's items", () => {
    const f = FILES.find((x) => x.page === "a8p4")!;
    const record = recordOf(extended(f).entries, f.page);
    const items = erExtractor.extract(record);
    expect(possibleDescriptors(erOffer(f.page)).map((d) => d.id)).toEqual(["ran-a-set-up", "ran-pair-differing-in-one-variable", "ran-pair-differing-in-two-variables", "ran-pair-differing-in-several-variables", "repeated-a-set-up", "tried-same-change-under-two-circumstances", "returned-to-an-earlier-set-up", "touched-materials-by-varying-a-setting", "touched-space-by-varying-a-setting", "touched-time-by-varying-a-setting", "opened-the-graph", "paused-a-run-midway", "wondered-about-a-statement", "ran-after-wondering", "ran-after-framing-an-idea", "cited-runs-for-a-statement", "cited-run-bearing-on-claim", "tested-statement-before-answering", "disagreed-with-a-misconception-citing-a-run", "cited-an-earlier-run", "cited-a-run-in-the-thinking-box", "gave-a-reason-for-a-stance"]);
    expect(items.map((i) => i.descriptor)).toEqual(["paused-a-run-midway", "cited-runs-for-a-statement"]);
    const rs = readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(2), "utf8")));
    expect(() => rate(rs, { offers: [erOffer(f.page)], records: [record], items })).not.toThrow();
  });
});
