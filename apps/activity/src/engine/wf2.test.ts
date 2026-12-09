// Plan 020, unit WF2 (docs/completion/020-WF2.md): the wildfire follow-ups in the statement row, on synthetic records.
//  1. Nothing is posed at a page's entry: the row waits for a run completed on THIS page during the current visit
//     (`statementSignals(...).completedThisVisitSeq`, the gate in policy/causal.ts `statementGate`).
//  2. On a2p4 ST-W-010 is posed before ST-W-008: a page-level order (policy/causal.ts STATEMENT_PAGE_ORDER), consulted
//     after the ranking's three rules and before the id; no other page's order changes.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, StatementRow, IdeaNodeRow } from "@hazbot/contracts";
import { deriveFacts } from "./facts/index";
import { statementSignals } from "./facts/statements";
import { decideStatement, statementWhyNot, STATEMENT_PAGE_ORDER, WILDFIRE_STATEMENT_POLICY, type StatementPolicyTable } from "./policy/causal";
import { deriveState } from "./state/index";
import { MOUNTAIN_ZONE, RESULTS, Session, SPARK_A, SPARK_B } from "../../../../fixtures/wildfire-model/engine/generate";

const { FLAT_1, FLAT_2 } = RESULTS;
const MOUNTAINS = { zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE] as const, sparks: [SPARK_A, SPARK_B] };
const CALM = { sparks: [SPARK_A, SPARK_B] };
const ENTRY_WAIT = "no run has been completed on this page during this visit (plan 020 WF2)";

function decide(entries: readonly EvidenceEntry[], page: string, table: StatementPolicyTable = WILDFIRE_STATEMENT_POLICY, posed?: readonly string[]) {
  const facts = deriveFacts(entries, page);
  const state = deriveState(entries, facts, page, table.statements, table.nodes);
  const base = statementSignals(entries, page);
  const signals = posed ? { ...base, posed } : base;
  const ctx = { table, signals };
  return { decision: decideStatement(facts, state, ctx), why: statementWhyNot(facts, state, ctx) };
}
const ends = (s: Session) => s.record.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded");

describe("WF2 item 1: the statement row waits for a run on the current page visit", () => {
  it("the signal: null at the entry; the run's end once one completes on this page; reset by a new visit; a run on another page never sets it", () => {
    const s = new Session("wf2-signal", "a2p3").run(CALM, [FLAT_1, FLAT_2]);
    const firstEnd = ends(s)[0]!;
    // On a2p3 (one visit, its run completed): set.
    expect(statementSignals(s.record.entries(), "a2p3")).toMatchObject({ firstCompletedRunSeq: firstEnd.seq, completedThisVisitSeq: firstEnd.seq });
    // a2p5, not yet entered: a run on another page never counts for it.
    expect(statementSignals(s.record.entries(), "a2p5").completedThisVisitSeq).toBeNull();
    s.record.setRung("a2p5");
    expect(statementSignals(s.record.entries(), "a2p5")).toMatchObject({ firstCompletedRunSeq: firstEnd.seq, completedThisVisitSeq: null });
    s.run(MOUNTAINS, [FLAT_1, FLAT_2]);
    const here = ends(s).at(-1)!;
    expect(statementSignals(s.record.entries(), "a2p5").completedThisVisitSeq).toBe(here.seq);
    // A second run on the same visit leaves it at the first.
    s.run(MOUNTAINS, [FLAT_1, FLAT_2]);
    expect(statementSignals(s.record.entries(), "a2p5").completedThisVisitSeq).toBe(here.seq);
    // A new visit to the page resets it.
    s.record.setRung("a2p5");
    expect(statementSignals(s.record.entries(), "a2p5").completedThisVisitSeq).toBeNull();
    // The first completed run of the record is unchanged by any of this (amendment 11's signal).
    expect(statementSignals(s.record.entries(), "a2p5").firstCompletedRunSeq).toBe(firstEnd.seq);
  });

  it("a continuing student entering a2p5: nothing at the entry (the reason named); ST-W-012 after the first run there", () => {
    const s = new Session("wf2-entry", "a2p3").run(CALM, [FLAT_1, FLAT_2]);
    s.record.setRung("a2p5");
    expect(decide(s.record.entries(), "a2p5")).toEqual({ decision: null, why: ENTRY_WAIT });
    s.run(MOUNTAINS, [FLAT_1, FLAT_2]);
    expect(decide(s.record.entries(), "a2p5").decision).toMatchObject({ statementId: "ST-W-012", intent: "rival" });
  });

  it("amendment 11 is still checked first: with no completed run anywhere, its own reason", () => {
    const s = new Session("wf2-none", "a2p5");
    expect(decide(s.record.entries(), "a2p5")).toEqual({ decision: null, why: "no run has been completed yet (amendment 11)" });
  });

  it("the gate holds on every causal page (a2p3, a2p4, a2p5): entry, then a run", () => {
    for (const page of ["a2p3", "a2p4", "a2p5"]) {
      const s = new Session(`wf2-${page}`, "a2p3").run(CALM, [FLAT_1, FLAT_2]);
      s.record.setRung(page);
      expect(decide(s.record.entries(), page).why, page).toBe(ENTRY_WAIT);
      s.run(page === "a2p5" ? MOUNTAINS : CALM, [FLAT_1, FLAT_2]);
      expect(decide(s.record.entries(), page).decision, page).not.toBeNull();
    }
  });
});

describe("WF2 item 2: on a2p4 ST-W-010 before ST-W-008, a page-level order", () => {
  it("the table: a2p4 only", () => {
    expect(STATEMENT_PAGE_ORDER).toEqual({ a2p4: ["ST-W-010", "ST-W-008"] });
  });

  it("a2p4 poses ST-W-010 first, then ST-W-008 (a rival) once ST-W-010 is posed; ST-W-006 beside the lower-id posed rival", () => {
    const s = new Session("wf2-wind", "a2p4").run(CALM, [FLAT_1, FLAT_2]);
    expect(decide(s.record.entries(), "a2p4").decision).toMatchObject({ statementId: "ST-W-010", intent: "rival", paired: true });
    // ST-W-010 posed: a knowledge statement beside a posed rival ranks first (rule unchanged): ST-W-006 beside ST-W-010.
    expect(decide(s.record.entries(), "a2p4", WILDFIRE_STATEMENT_POLICY, ["ST-W-010"]).decision).toMatchObject({ statementId: "ST-W-006", intent: "compare", beside: "ST-W-010" });
    // Both posed: the next rival is ST-W-008.
    expect(decide(s.record.entries(), "a2p4", WILDFIRE_STATEMENT_POLICY, ["ST-W-010", "ST-W-006"]).decision).toMatchObject({ statementId: "ST-W-008", intent: "rival" });
  });

  it("other pages keep the id order (a2p3 ST-W-003, a2p5 ST-W-012)", () => {
    const a = new Session("wf2-a2p3", "a2p3").run(CALM, [FLAT_1, FLAT_2]);
    expect(decide(a.record.entries(), "a2p3").decision?.statementId).toBe("ST-W-003");
    const b = new Session("wf2-a2p5", "a2p5").run(MOUNTAINS, [FLAT_1, FLAT_2]);
    expect(decide(b.record.entries(), "a2p5").decision?.statementId).toBe("ST-W-012");
  });

  it("the page's order never overrides the ranking's rules: a paired rival beats an unpaired one listed first", () => {
    const row = (id: string, nodeId: string, nodeKind: "knowledge" | "misconception"): StatementRow => ({ id, words: `words of ${id}`, nodeId, nodeKind, pages: ["a2p4"], responses: ["agree", "disagree", "wonder"] });
    const node = (nodeId: string, nodeKind: "knowledge" | "misconception", test: IdeaNodeRow["test"], competesWith: string[] = []): IdeaNodeRow => ({ nodeId, nodeKind, test, competesWith, procedure: false, shownBy: [] });
    // ST-W-010 (listed first) unpaired; ST-W-008 paired with a knowledge statement.
    const table: StatementPolicyTable = {
      statements: [row("ST-W-008", "MC-T-paired", "misconception"), row("ST-W-010", "MC-T-alone", "misconception"), row("ST-T-K", "K-T", "knowledge")],
      nodes: [node("MC-T-paired", "misconception", "usable", ["K-T"]), node("MC-T-alone", "misconception", "usable"), node("K-T", "knowledge", "none")],
    };
    const s = new Session("wf2-rule", "a2p4").run(CALM, [FLAT_1, FLAT_2]);
    expect(decide(s.record.entries(), "a2p4", table).decision).toMatchObject({ statementId: "ST-W-008", paired: true });
    // Both paired: the page's order decides.
    const both: StatementPolicyTable = { ...table, nodes: [node("MC-T-paired", "misconception", "usable", ["K-T"]), node("MC-T-alone", "misconception", "usable", ["K-T"]), node("K-T", "knowledge", "none")] };
    expect(decide(s.record.entries(), "a2p4", both).decision).toMatchObject({ statementId: "ST-W-010", paired: true });
  });
});
