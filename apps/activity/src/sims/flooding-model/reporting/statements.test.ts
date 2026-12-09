// Plan 010, unit C13: flood's extractor reads statement answers as wildfire's
// does, through the shared helper (packages/reporting statements.ts), with
// flood's completed runs from its existing lifecycle and no fact derivation.
// Records are built as the live page builds them (createRecord with flood's
// lifecycle) and hold the statement entries plan 007's card appends on flood
// (features/flood-statement.ts). Also: the flood offer lists the page's
// statements only with the `statements=1` switch.
import { describe, expect, it } from "vitest";
import { FLOOD_STATEMENTS, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { DESCRIPTOR_NEEDS, DESCRIPTORS, itemProblem, readRecord, type DescriptorId, type EvidenceItem } from "@hazbot/reporting";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { floodRunLifecycle } from "../run-lifecycle";
import { floodExtractor, floodStatementsCompete } from "./extractor";
import { floodOffer, floodStatementsOffered } from "./offers";

type Posing = Extract<EvidenceEntry, { kind: "statement"; response: null }>;
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = (rain = "medium", storm = 3): StreamEvent =>
  ev("SimulationStarted", { rainIntensity: rain, stormDuration: storm, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });
const run = (r: EvidenceRecord, rain = "medium", storm = 3): void => {
  for (const e of [started(rain, storm), ended, ev("SimulationRestarted")]) r.appendStreamEvent(e);
};
const words = (id: string) => FLOOD_STATEMENTS.find((s) => s.id === id)!.words;

let t = 1_000;
function newRecord(page: string): EvidenceRecord {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: `c13-${page}`, runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
}
const pose = (r: EvidenceRecord, id: string): Posing =>
  r.append({ kind: "statement", statementId: id, presenter: "activity", words: words(id), response: null, supportSeq: null }) as Posing;
const cite = (r: EvidenceRecord, p: Posing, response: "agree" | "disagree", runs: number[]) =>
  r.append({ kind: "statement", statementId: p.statementId, posedSeq: p.seq, response, evidence: runs.map((run) => ({ kind: "run" as const, run })) as never, prediction: null, assistance: "prompted-content", supportSeq: null });
const wonder = (r: EvidenceRecord, p: Posing) =>
  r.append({ kind: "statement", statementId: p.statementId, posedSeq: p.seq, response: "wonder", evidence: [], prediction: { text: "If I make the rain heavy, then the town will flood because more water falls.", frame: null }, assistance: "prompted-content", supportSeq: null });

const extract = (r: EvidenceRecord, page: string): readonly EvidenceItem[] =>
  floodExtractor.extract(readRecord(r.entries(), `c13-${page}`, { sim: "flooding-model", page }, { [`c13-${page}`]: "learner-1" }));

// The statement-reading descriptors (packages/reporting descriptors.ts) and the
// thinking box's, which flood (no thinking box) can never give.
const STATEMENT_DESCRIPTORS: readonly DescriptorId[] = [
  "wondered-about-a-statement",
  "ran-after-wondering",
  "cited-runs-for-a-statement",
  "cited-run-bearing-on-claim",
  "tested-statement-before-answering",
  "answered-competing-statements",
  "disagreed-with-a-misconception-citing-a-run",
  "answered-a-statement-about-model-limits",
  "cited-an-earlier-run",
];
const THINKING_BOX_DESCRIPTORS: readonly DescriptorId[] = [
  "touched-materials-in-a-framed-idea",
  "touched-space-in-a-framed-idea",
  "touched-time-in-a-framed-idea",
  "ran-after-framing-an-idea",
  "cited-a-run-in-the-thinking-box",
];

// a2p1: ST-F-005 (misconception, condition) wondered, tested by a run, then
// disagreed citing two runs; ST-F-008 (interaction) agreed citing an earlier
// run and a pair differing in two settings; ST-F-006 (misconception) agreed
// after ST-F-005 (ST-F-005 and ST-F-006 each compete with the idea of ST-F-008, by
// FLOOD_IDEA_NODES, plan 012 G5; ST-F-005 and ST-F-006 do not compete with each other).
function a2p1Record(): EvidenceRecord {
  const r = newRecord("a2p1");
  run(r); // run 1
  const p5 = pose(r, "ST-F-005");
  wonder(r, p5);
  run(r, "heavy"); // run 2
  cite(r, p5, "disagree", [1, 2]);
  run(r, "heavy", 1); // run 3: rain and storm differ from run 1
  const p8 = pose(r, "ST-F-008");
  cite(r, p8, "agree", [1, 3]);
  const p6 = pose(r, "ST-F-006");
  cite(r, p6, "agree", [3]);
  return r;
}

// a4p7: ST-F-025 (about model limits) agreed citing a run.
function a4p7Record(): EvidenceRecord {
  const r = newRecord("a4p7");
  run(r);
  cite(r, pose(r, "ST-F-025"), "agree", [1]);
  return r;
}

const firedIn = (items: readonly EvidenceItem[]) => new Set(items.map((i) => i.descriptor as DescriptorId));

describe("flood's extractor reads statement answers (plan 010, C13)", () => {
  it("every statement descriptor fires on flood records, each item well formed", () => {
    const items = [...extract(a2p1Record(), "a2p1"), ...extract(a4p7Record(), "a4p7")];
    for (const i of items) expect(itemProblem(i), i.id).toBeNull();
    const fired = firedIn(items);
    expect(STATEMENT_DESCRIPTORS.filter((d) => fired.has(d))).toEqual([...STATEMENT_DESCRIPTORS]);
    for (const d of THINKING_BOX_DESCRIPTORS) expect(fired.has(d), d).toBe(false);
  });

  it("the cited runs are the record's run numbers, and the claim is the flood table's kind", () => {
    const items = extract(a2p1Record(), "a2p1");
    const disagreed = items.find((i) => i.descriptor === "disagreed-with-a-misconception-citing-a-run")!;
    expect(disagreed.claim).toMatchObject({ statementId: "ST-F-005", claimKind: "condition" });
    const bearing = items.filter((i) => i.descriptor === "cited-run-bearing-on-claim").map((i) => i.claim);
    expect(bearing).toEqual([{ statementId: "ST-F-008", claimKind: "interaction", bearsOnClaim: true }]);
    expect(items.filter((i) => i.descriptor === "cited-an-earlier-run").map((i) => i.claim?.statementId)).toEqual(["ST-F-005", "ST-F-008"]);
  });

  it("every descriptor that fires is one the offer with statements=1 allows; without the switch the statement ones are not offered", () => {
    for (const [r, page] of [[a2p1Record(), "a2p1"], [a4p7Record(), "a4p7"]] as const) {
      const on = { ...floodOffer("a2p1", { statements: true }), activity: { sim: "flooding-model", page }, statements: floodStatementsOffered(page) };
      const off = { ...floodOffer("a2p1"), activity: { sim: "flooding-model", page } };
      for (const d of firedIn(extract(r, page))) {
        expect(DESCRIPTOR_NEEDS[d](on), `${page} ${d}`).toBe(true);
        if (STATEMENT_DESCRIPTORS.includes(d)) expect(DESCRIPTOR_NEEDS[d](off), `${page} ${d}`).toBe(false);
      }
    }
  });

  it("only descriptors marked for flood fire on flood", () => {
    const flood = new Set<string>(DESCRIPTORS.filter((d) => (d.sims as readonly string[]).includes("flooding-model")).map((d) => d.id));
    for (const d of firedIn([...extract(a2p1Record(), "a2p1"), ...extract(a4p7Record(), "a4p7")])) expect(flood.has(d), d).toBe(true);
  });
});

describe("flood's competing statements (plan 012, G5)", () => {
  const competing = (r: EvidenceRecord, page: string) =>
    extract(r, page).filter((i) => i.descriptor === "answered-competing-statements");

  it("answering ST-F-005 then ST-F-008 (nodes MC-F-heavy-rain-always-floods and K-LP-F-C4, joined by competes-with) fires it", () => {
    expect(floodStatementsCompete("ST-F-005", "ST-F-008")).toBe(true);
    expect(floodStatementsCompete("ST-F-008", "ST-F-005")).toBe(true);
    const r = newRecord("a2p1");
    run(r);
    cite(r, pose(r, "ST-F-005"), "disagree", [1]);
    cite(r, pose(r, "ST-F-008"), "agree", [1]);
    const items = competing(r, "a2p1");
    expect(items.length).toBe(1);
    for (const i of items) expect(itemProblem(i), i.id).toBeNull();
  });

  it("answering ST-F-005 and ST-F-006 (nodes that do not compete) does not fire it", () => {
    expect(floodStatementsCompete("ST-F-005", "ST-F-006")).toBe(false);
    const r = newRecord("a2p1");
    run(r);
    cite(r, pose(r, "ST-F-005"), "disagree", [1]);
    cite(r, pose(r, "ST-F-006"), "disagree", [1]);
    expect(competing(r, "a2p1")).toEqual([]);
  });

  it("a statement does not compete with itself or with an unknown id", () => {
    expect(floodStatementsCompete("ST-F-005", "ST-F-005")).toBe(false);
    expect(floodStatementsCompete("ST-F-005", "ST-F-999")).toBe(false);
  });
});

describe("flood's offer and the statements switch", () => {
  it("without the switch the offer is as before C13: no statements, no competing pair, no thinking box", () => {
    for (const page of ["a2p1", "a4p5"]) {
      const o = floodOffer(page);
      expect(o.statements).toEqual([]);
      expect(o.competing).toEqual([]);
      expect(o.thinkingBox).toBe(false);
      expect(floodOffer(page, {})).toEqual(o);
      expect(floodOffer(page, { statements: false })).toEqual(o);
    }
  });

  it("with it, the page's approved flood statements, by the table's pages, misconception from the node kind", () => {
    expect(floodOffer("a2p1", { statements: true }).statements).toEqual([
      { id: "ST-F-005", misconception: true },
      { id: "ST-F-006", misconception: true },
      { id: "ST-F-007", misconception: false },
      { id: "ST-F-008", misconception: false },
      { id: "ST-F-009", misconception: true },
      // Plan 012 G2b (2026-12-03): ST-F-032, approved by the owner, on a1p7, a2p1 and a5p2.
      { id: "ST-F-032", misconception: false },
      // Plan 018 unit 015-F2 (2026-12-05): + ST-F-042 (ST-F-032's reason, the owner's Draft A), on ST-F-032's pages.
      { id: "ST-F-042", misconception: false },
    ]);
    // Plan 015 A2c (2026-12-05): + ST-F-036 (a levee raises the bank), approved by the owner, posed on a4p5.
    // Plan 020, unit PA3 (named edit; was ST-F-019, 020, 021, 022, 036): a4p7 is retired into a4p5, so a4p5 also poses
    // a4p7's statements (ST-F-018, 023, 024, 025; ST-F-020 was on both), the union.
    expect(floodOffer("a4p5", { statements: true }).statements.map((s) => s.id)).toEqual(["ST-F-018", "ST-F-019", "ST-F-020", "ST-F-021", "ST-F-022", "ST-F-023", "ST-F-024", "ST-F-025", "ST-F-036"]);
    const { statements: _a, competing: competingOn, ...restOn } = floodOffer("a4p5", { statements: true });
    const { statements: _b, competing: competingOff, ...restOff } = floodOffer("a4p5");
    expect(restOn).toEqual(restOff);
    // Plan 012 G5: with the switch the offer also lists the competing pairs among them (ST-F-019 and
    // ST-F-020 sit on the nodes K-LP-F-C7 and MC-F-levee-no-side-effect, joined by competes-with).
    // Plan 015 A2c (2026-12-05): + ST-F-020 and ST-F-036 (ST-F-036 also sits on K-LP-F-C7).
    // PA3 (named edit; was the two pairs ST-F-019/020 and ST-F-020/036): with a4p7's statements, also a4p7's pairs.
    expect(competingOn).toEqual([["ST-F-018", "ST-F-024"], ["ST-F-019", "ST-F-020"], ["ST-F-020", "ST-F-023"], ["ST-F-020", "ST-F-036"]]);
    expect(competingOff).toEqual([]);
    // Every page of the table has its statements.
    for (const s of FLOOD_STATEMENTS) for (const p of s.pages) expect(floodStatementsOffered(p).map((x) => x.id)).toContain(s.id);
  });
});
