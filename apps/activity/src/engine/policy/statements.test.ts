// Plan 007, unit T5, second part: the statement row (policy/causal.ts,
// `decideStatement`), pure. FRAMEWORK.md part 7's rules, and how many
// statements each wildfire page can pose under them (a finding for the owner,
// plan "Risks").
import { WILDFIRE_STATEMENTS, type EvidenceEntry, type IdeaNodeRow, type StatementRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { MOUNTAIN_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, startPayload, type StartOptions } from "../../../../../fixtures/wildfire-model/engine/generate";
import { deriveFacts } from "../facts/index";
import { statementSignals } from "../facts/statements";
import { deriveState } from "../state/index";
import { decideStatement, poseableOn, statementWhyNot, WILDFIRE_STATEMENT_POLICY, type StatementPolicyTable } from "./causal";

const { FLAT_1, FLAT_2 } = RESULTS;
const MOUNTAINS: StartOptions = { zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B] };

// A tiny record writer: entries with gap-free seqs and the page stamped.
function writer(page: string) {
  const entries: EvidenceEntry[] = [];
  let rung = page;
  const add = (e: object) => {
    const entry = { seq: entries.length + 1, at: 1_000 * (entries.length + 1), rung, ...e } as unknown as EvidenceEntry;
    entries.push(entry);
    return entry;
  };
  const ev = (name: string, data: unknown = null) =>
    add({ kind: "student-event", name, data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
  return {
    entries,
    enter(p: string) {
      rung = p;
      return add({ kind: "rung", enteredRung: p });
    },
    start: (o: StartOptions = MOUNTAINS) => ev("SimulationStarted", startPayload(o)),
    end: () => ev("SimulationEnded", endPayload([FLAT_1, FLAT_2])),
    restart: () => ev("SimulationRestarted"),
    pose: (statementId: string) => add({ kind: "statement", statementId, presenter: "activity", words: "w", response: null, supportSeq: null }),
    support: (intent: string, target: string, ladderRung: number) => add({ kind: "support", intent, target, ladderRung, source: "rules" }),
  };
}

function decideOn(entries: readonly EvidenceEntry[], page: string, table: StatementPolicyTable = WILDFIRE_STATEMENT_POLICY, fired?: ReadonlySet<string>) {
  const facts = deriveFacts(entries, page);
  const state = deriveState(entries, facts, page, table.statements, table.nodes);
  const ctx = { table, signals: statementSignals(entries, page), fired };
  return { decision: decideStatement(facts, state, ctx), why: statementWhyNot(facts, state, ctx) };
}

// One completed run on the page, after entering it.
function afterOneRun(page = "a2p5", o?: StartOptions) {
  const w = writer(page);
  w.enter(page);
  w.start(o);
  w.end();
  return w;
}

describe("which statements each wildfire page can pose (FRAMEWORK part 7 rules 1 and 3)", () => {
  it("per page: misconception statements with a usable test, and knowledge statements beside a testable rival", () => {
    const rows: readonly StatementRow[] = WILDFIRE_STATEMENTS;
    const pages = [...new Set(rows.flatMap((s) => s.pages))].sort();
    const table = Object.fromEntries(
      pages.map((p) => [p, { statements: rows.filter((s) => s.pages.includes(p)).length, poseable: poseableOn(WILDFIRE_STATEMENT_POLICY, p).map((x) => `${x.statementId} ${x.intent}`) }]),
    );
    expect(table).toEqual({
      a2p3: { statements: 6, poseable: ["ST-W-001 compare", "ST-W-002 compare", "ST-W-003 rival", "ST-W-005 rival", "ST-X-001 rival"] },
      a2p4: { statements: 5, poseable: ["ST-W-006 compare", "ST-W-008 rival", "ST-W-009 compare", "ST-W-010 rival"] },
      a2p5: { statements: 6, poseable: ["ST-W-011 compare", "ST-W-012 rival", "ST-W-013 rival", "ST-W-014 rival", "ST-W-015 rival", "ST-X-003 rival"] },
      a3p2: { statements: 5, poseable: ["ST-W-016 compare", "ST-W-018 rival", "ST-W-019 rival", "ST-W-020 rival"] },
      a3p3: { statements: 3, poseable: ["ST-W-021 compare", "ST-W-022 rival"] },
      a3p4: { statements: 4, poseable: ["ST-W-024 compare", "ST-W-025 rival", "ST-W-026 rival", "ST-W-027 rival"] },
      a3p5: { statements: 3, poseable: [] },
      a4p1: { statements: 6, poseable: ["ST-W-031 compare", "ST-W-032 rival", "ST-W-033 compare", "ST-W-034 rival", "ST-W-035 rival", "ST-X-002 rival"] },
      a4p4: { statements: 5, poseable: ["ST-W-036 compare", "ST-W-037 rival", "ST-W-039 compare", "ST-W-040 rival"] },
      a4p6: { statements: 3, poseable: [] },
      a5p5: { statements: 5, poseable: ["ST-W-045 rival"] },
    });
  });

  it("a statement whose test here is none_possible is never poseable, nor a knowledge statement whose only rival is", () => {
    // ST-W-046 (MC-W-wildfire-always-accidental, none_possible) and ST-W-044 (its only rival) on a5p5.
    const ids = poseableOn(WILDFIRE_STATEMENT_POLICY, "a5p5").map((x) => x.statementId);
    expect(ids).not.toContain("ST-W-046");
    expect(ids).not.toContain("ST-W-044");
    // `needs` too (ST-W-007, ST-W-023, ST-W-029, ST-W-038, ST-W-042, ST-X-004).
    for (const p of ["a2p4", "a3p3", "a3p5", "a4p4", "a4p6", "a5p5"]) {
      const got = poseableOn(WILDFIRE_STATEMENT_POLICY, p).map((x) => x.statementId);
      for (const id of ["ST-W-007", "ST-W-023", "ST-W-029", "ST-W-038", "ST-W-042", "ST-X-004"]) expect(got).not.toContain(id);
    }
  });
});

// A test table on a2p5 (ids that are in no generated table), to put each rule alone.
const row = (id: string, nodeId: string, nodeKind: "knowledge" | "misconception"): StatementRow => ({
  id,
  words: `words of ${id}`,
  nodeId,
  nodeKind,
  pages: ["a2p5"],
  responses: ["agree", "disagree", "wonder"],
});
const node = (nodeId: string, nodeKind: "knowledge" | "misconception", test: IdeaNodeRow["test"], competesWith: string[] = []): IdeaNodeRow => ({
  nodeId,
  nodeKind,
  test,
  competesWith,
  shownBy: [],
});

describe("the statement row's rules (decideStatement)", () => {
  it("poses after the first completed run, with intent rival, at the ask rung, keyed to the page visit", () => {
    const w = afterOneRun();
    const { decision } = decideOn(w.entries, "a2p5");
    expect(decision).toEqual({
      row: "statement",
      intent: "rival",
      statementId: "ST-W-012",
      nodeId: "MC-W-gravity",
      startRung: 6,
      ceiling: 6,
      beside: null,
      paired: true,
      raised: false,
      triggerSeq: 1,
      key: "statement:1",
    });
  });

  it("never before the session's first completed run (amendment 11): sparks and a started run are not enough", () => {
    const w = writer("a2p5");
    w.enter("a2p5");
    expect(decideOn(w.entries, "a2p5").decision).toBeNull();
    w.start();
    expect(decideOn(w.entries, "a2p5").decision).toBeNull();
    // An abandoned run is not a completed one.
    w.restart();
    expect(decideOn(w.entries, "a2p5")).toEqual({ decision: null, why: "no run has been completed yet (amendment 11)" });
  });

  it("a run completed on another page counts (any page, amendment 11)", () => {
    const w = afterOneRun("a2p3", { sparks: [SPARK_A, SPARK_B] });
    w.enter("a2p5");
    expect(decideOn(w.entries, "a2p5").decision?.statementId).toBe("ST-W-012");
  });

  it("never while a run is open", () => {
    const w = afterOneRun();
    w.start();
    expect(decideOn(w.entries, "a2p5")).toEqual({ decision: null, why: "a run is in progress" });
    w.end();
    expect(decideOn(w.entries, "a2p5").decision?.statementId).toBe("ST-W-012");
  });

  it("at most one per page visit; a new visit may pose the next, and the same statement is never posed twice", () => {
    const w = afterOneRun();
    w.pose("ST-W-012");
    expect(decideOn(w.entries, "a2p5").decision).toBeNull();
    expect(decideOn(w.entries, "a2p5").why).toMatch(/already posed on this page visit/);
    w.start();
    w.end();
    expect(decideOn(w.entries, "a2p5").decision).toBeNull();
    // A new visit (the page entered again): the knowledge statement, set beside the rival posed.
    w.enter("a2p5");
    const next = decideOn(w.entries, "a2p5").decision!;
    expect([next.statementId, next.intent, next.beside, next.key]).toEqual(["ST-W-011", "compare", "ST-W-012", `statement:${w.entries.at(-1)!.seq}`]);
    // The key fired: nothing.
    expect(decideOn(w.entries, "a2p5", WILDFIRE_STATEMENT_POLICY, new Set([next.key])).decision).toBeNull();
  });

  it("silent on a page that is not causal, and after row 7's page-level hold-back", () => {
    const w = afterOneRun("a2p4", { sparks: [SPARK_A, SPARK_B] });
    expect(decideOn(w.entries, "a2p4").decision).toBeNull();
    const v = afterOneRun();
    v.support("holdBack", "thinking-box", 0);
    expect(decideOn(v.entries, "a2p5").decision).toBeNull();
  });

  it("a misconception whose test here is none_possible or needs is never chosen, even alone", () => {
    for (const test of ["none_possible", "needs", "none"] as const) {
      const table = { statements: [row("ST-T-1", "MC-T-a", "misconception")], nodes: [node("MC-T-a", "misconception", test)] };
      expect(decideOn(afterOneRun().entries, "a2p5", table).decision).toBeNull();
    }
    const usable = { statements: [row("ST-T-1", "MC-T-a", "misconception")], nodes: [node("MC-T-a", "misconception", "usable")] };
    expect(decideOn(afterOneRun().entries, "a2p5", usable).decision?.statementId).toBe("ST-T-1");
  });

  it("prefers a knowledge–misconception pair: a paired rival over an unpaired one with a lower id; then the knowledge statement beside it", () => {
    const table: StatementPolicyTable = {
      statements: [row("ST-T-1", "MC-T-alone", "misconception"), row("ST-T-2", "MC-T-paired", "misconception"), row("ST-T-3", "K-T", "knowledge")],
      nodes: [node("MC-T-alone", "misconception", "usable"), node("MC-T-paired", "misconception", "usable", ["K-T"]), node("K-T", "knowledge", "none")],
    };
    const w = afterOneRun();
    const first = decideOn(w.entries, "a2p5", table).decision!;
    expect([first.statementId, first.intent, first.paired]).toEqual(["ST-T-2", "rival", true]);
    w.pose("ST-T-2");
    w.enter("a2p5");
    const second = decideOn(w.entries, "a2p5", table).decision!;
    expect([second.statementId, second.intent, second.beside]).toEqual(["ST-T-3", "compare", "ST-T-2"]);
    w.pose("ST-T-3");
    w.enter("a2p5");
    expect(decideOn(w.entries, "a2p5", table).decision!.statementId).toBe("ST-T-1");
    // With no pair on the page, the unpaired one is posed.
    const alone = { statements: [table.statements[0]!], nodes: [table.nodes[0]!] };
    expect(decideOn(afterOneRun().entries, "a2p5", alone).decision).toMatchObject({ statementId: "ST-T-1", paired: false });
  });

  it("a knowledge statement is never posed before a rival of it has been", () => {
    const table: StatementPolicyTable = {
      statements: [row("ST-T-0", "K-T", "knowledge"), row("ST-T-9", "MC-T-x", "misconception")],
      nodes: [node("K-T", "knowledge", "none", ["MC-T-x"]), node("MC-T-x", "misconception", "usable")],
    };
    expect(decideOn(afterOneRun().entries, "a2p5", table).decision).toMatchObject({ statementId: "ST-T-9", intent: "rival" });
  });

  it("a shown-by item raises its statement among equals (part 6); ties are broken by id", () => {
    // On a2p3: ST-W-003 (spark location) and ST-W-005 / ST-X-001 (confounded comparison) are all paired rivals.
    const plain = afterOneRun("a2p3", { sparks: [SPARK_A, SPARK_B] });
    expect(decideOn(plain.entries, "a2p3").decision).toMatchObject({ statementId: "ST-W-003", raised: false });
    const confounded = afterOneRun("a2p3", { zones: [["Plains", "Shrub", "Mild Drought"], ["Foothills", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] });
    expect(decideOn(confounded.entries, "a2p3").decision).toMatchObject({ statementId: "ST-W-005", raised: true, paired: true });
  });

  it("is deterministic: the same record gives the same decision", () => {
    const w = afterOneRun("a2p3", { zones: [["Plains", "Shrub", "Mild Drought"], ["Foothills", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] });
    const a = decideOn(w.entries, "a2p3");
    const b = decideOn(JSON.parse(JSON.stringify(w.entries)) as EvidenceEntry[], "a2p3");
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});
