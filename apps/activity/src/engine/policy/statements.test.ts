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
    answer: (posing: EvidenceEntry, response: "agree" | "disagree" | "wonder") =>
      add({
        kind: "statement",
        statementId: (posing as { statementId: string }).statementId,
        posedSeq: posing.seq,
        response,
        evidence: response === "wonder" ? [] : [{ kind: "run", run: 1 }],
        prediction: response === "wonder" ? { text: "If I …", frame: null } : null,
        assistance: "prompted-content",
        supportSeq: null,
      }),
    think: (framed: boolean) =>
      add({
        kind: "thinking",
        box: "think",
        version: 1,
        previousSeq: null,
        text: "If I increase drought, then spread will increase",
        because: "",
        frame: framed ? { variable: "drought", outcome: "spread", direction: "increase" } : null,
        evidence: [],
        ideaSource: "student",
        kept: false,
        assistance: "unaided",
        supportSeq: null,
      }),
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
      // Plan 012 G2b (2026-12-03): ST-W-048 (a2p5), ST-W-049 (a3p2) and ST-W-050 (a4p4), approved by the owner, each a
      // knowledge statement beside testable rivals on its page. Plan 012 G13b (2026-12-03): ST-W-048 withdrawn by the
      // owner, so a2p5 is back to its six.
      a2p5: { statements: 6, poseable: ["ST-W-011 compare", "ST-W-012 rival", "ST-W-013 rival", "ST-W-014 rival", "ST-W-015 rival", "ST-X-003 rival"] },
      a3p2: { statements: 6, poseable: ["ST-W-016 compare", "ST-W-018 rival", "ST-W-019 rival", "ST-W-020 rival", "ST-W-049 compare"] },
      // Plan 012 G5c (2026-12-03): ST-W-023 (a3p3) and ST-W-029 (a3p5) retired by the owner, so each page has one
      // statement fewer; neither was poseable (both `needs`), so what each page can pose is unchanged.
      a3p3: { statements: 2, poseable: ["ST-W-021 compare", "ST-W-022 rival"] },
      a3p4: { statements: 4, poseable: ["ST-W-024 compare", "ST-W-025 rival", "ST-W-026 rival", "ST-W-027 rival"] },
      a3p5: { statements: 2, poseable: [] },
      a4p1: { statements: 6, poseable: ["ST-W-031 compare", "ST-W-032 rival", "ST-W-033 compare", "ST-W-034 rival", "ST-W-035 rival", "ST-X-002 rival"] },
      a4p4: { statements: 6, poseable: ["ST-W-036 compare", "ST-W-037 rival", "ST-W-039 compare", "ST-W-040 rival", "ST-W-050 compare"] },
      a4p6: { statements: 3, poseable: [] },
      // Plan 012 G2: ST-W-044 compare, since MC-W-mitigation-always-works competes with K-LP-W-C8 (owner, G1 review item 5).
      a5p5: { statements: 5, poseable: ["ST-W-044 compare", "ST-W-045 rival"] },
    });
  });

  it("a statement whose test here is none_possible is never poseable, nor a knowledge statement whose only rival is", () => {
    // ST-W-046 (MC-W-wildfire-always-accidental, none_possible) on a5p5. Plan 012 G2: ST-W-044's node
    // K-LP-W-C8 now also competes with MC-W-mitigation-always-works (ST-W-045, usable), so ST-W-044 is
    // poseable beside ST-W-045 only; the none_possible ST-W-046 is never its partner.
    const poseable = poseableOn(WILDFIRE_STATEMENT_POLICY, "a5p5");
    const ids = poseable.map((x) => x.statementId);
    expect(ids).not.toContain("ST-W-046");
    expect(poseable.find((x) => x.statementId === "ST-W-044")?.partners).toEqual(["ST-W-045"]);
    // A knowledge statement whose only rival on its page is untestable: ST-W-028 on a3p5 (rival ST-W-029, needs).
    // Plan 012 G5c (2026-12-03): ST-W-029 retired, so ST-W-028 has no rival on a3p5 and is still not poseable.
    expect(poseableOn(WILDFIRE_STATEMENT_POLICY, "a3p5").map((x) => x.statementId)).not.toContain("ST-W-028");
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
const node = (
  nodeId: string,
  nodeKind: "knowledge" | "misconception",
  test: IdeaNodeRow["test"],
  competesWith: string[] = [],
  extra: Partial<Pick<IdeaNodeRow, "procedure" | "shownBy">> = {},
): IdeaNodeRow => ({
  nodeId,
  nodeKind,
  test,
  competesWith,
  procedure: extra.procedure ?? false,
  shownBy: extra.shownBy ?? [],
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

  // Plan 020, WF2: a run on another page still meets amendment 11, but the row now waits for a run completed on THIS page
  // during this visit, so nothing is posed at the page's entry (was: ST-W-012 posed at a2p5's entry).
  it("a run completed on another page meets amendment 11; the row then waits for a run on this page's visit (plan 020 WF2)", () => {
    const w = afterOneRun("a2p3", { sparks: [SPARK_A, SPARK_B] });
    w.enter("a2p5");
    expect(decideOn(w.entries, "a2p5")).toEqual({ decision: null, why: "no run has been completed on this page during this visit (plan 020 WF2)" });
    w.start();
    expect(decideOn(w.entries, "a2p5").decision).toBeNull();
    w.end();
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
    // A new visit (the page entered again): the knowledge statement, set beside the rival posed. Plan 020, WF2: once a
    // run has completed on this visit, not at the entry.
    const visit = w.enter("a2p5");
    expect(decideOn(w.entries, "a2p5").decision).toBeNull();
    w.start();
    w.end();
    const next = decideOn(w.entries, "a2p5").decision!;
    expect([next.statementId, next.intent, next.beside, next.key]).toEqual(["ST-W-011", "compare", "ST-W-012", `statement:${visit.seq}`]);
    // The key fired: nothing.
    expect(decideOn(w.entries, "a2p5", WILDFIRE_STATEMENT_POLICY, new Set([next.key])).decision).toBeNull();
  });

  it("silent on a page that is not causal, and after row 7's page-level hold-back", () => {
    // Plan 020, WF1: a2p4 is causal now; a3p2 is not.
    const w = afterOneRun("a3p2", { sparks: [SPARK_A, SPARK_B] });
    expect(decideOn(w.entries, "a3p2").decision).toBeNull();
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
    w.start(); // plan 020, WF2: a run on each visit
    w.end();
    const second = decideOn(w.entries, "a2p5", table).decision!;
    expect([second.statementId, second.intent, second.beside]).toEqual(["ST-T-3", "compare", "ST-T-2"]);
    w.pose("ST-T-3");
    w.enter("a2p5");
    w.start();
    w.end();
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

  // Changed by plan 007 amendment 18: this test expected the confounded set-up to raise ST-W-005, a
  // procedure statement; now a shown-by item raises only non-procedure statements (shown here with a
  // test table), and the confounded set-up's case is in the amendment 18 tests below.
  it("a shown-by item raises its (non-procedure) statement among equals (part 6); ties are broken by id", () => {
    const plain = afterOneRun("a2p3", { sparks: [SPARK_A, SPARK_B] });
    expect(decideOn(plain.entries, "a2p3").decision).toMatchObject({ statementId: "ST-W-003", raised: false });
    const twoSparks = afterOneRun("a2p3", { sparks: [SPARK_A, { ...SPARK_B, x: 0.3, zoneIdx: 0 }] });
    expect(decideOn(twoSparks.entries, "a2p3").decision).toMatchObject({ statementId: "ST-W-003", raised: true });
    const edge = { page: "a2p3", observable: "setup pattern: test", predicate: "two-sparks-in-one-zone", skipped: null };
    const table = (procedure: boolean): StatementPolicyTable => ({
      statements: [{ ...row("ST-T-1", "MC-T-a", "misconception"), pages: ["a2p3"] }, { ...row("ST-T-2", "MC-T-b", "misconception"), pages: ["a2p3"] }],
      nodes: [node("MC-T-a", "misconception", "usable"), node("MC-T-b", "misconception", "usable", [], { procedure, shownBy: [edge] })],
    });
    expect(decideOn(twoSparks.entries, "a2p3", table(false)).decision).toMatchObject({ statementId: "ST-T-2", raised: true });
    // The same node marked procedure, with a wish to test signalled: eligible, but never raised.
    twoSparks.think(true);
    expect(decideOn(twoSparks.entries, "a2p3", table(true)).decision).toMatchObject({ statementId: "ST-T-1", raised: false });
  });

  it("is deterministic: the same record gives the same decision", () => {
    const w = afterOneRun("a2p3", { zones: [["Plains", "Shrub", "Mild Drought"], ["Foothills", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] });
    const a = decideOn(w.entries, "a2p3");
    const b = decideOn(JSON.parse(JSON.stringify(w.entries)) as EvidenceEntry[], "a2p3");
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});

// Plan 007 amendment 18 (the owner's ruling S7): a statement about procedure only after a wish to test.
describe("procedure statements (plan 007, amendment 18)", () => {
  const CONFOUNDED: StartOptions = { zones: [["Plains", "Shrub", "Mild Drought"], ["Foothills", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] };
  // One completed run on a2p3 whose zones differ on terrain and drought (a shown-by item for
  // MC-X-confounded-comparison). On a2p3 the procedure statements are ST-W-002 (K-LP-W-R1), ST-W-005 and
  // ST-X-001 (MC-X-confounded-comparison); ST-W-003 and ST-W-001 are not procedure.
  const confounded = () => afterOneRun("a2p3", CONFOUNDED);
  // Plan 020, WF2: the row waits for a run completed on the page's current visit, so each new visit below makes one.
  const enterAndRun = (w: ReturnType<typeof writer>, page: string) => {
    w.enter(page);
    w.start(CONFOUNDED);
    w.end();
  };

  it("a confounded set-up with no signal poses no procedure statement, but the non-procedure statement the ranking gives", () => {
    const w = confounded();
    const r = decideOn(w.entries, "a2p3");
    expect(r.decision).toMatchObject({ statementId: "ST-W-003", intent: "rival", raised: false });
    // The shown-by item is still recorded as evidence.
    const facts = deriveFacts(w.entries, "a2p3");
    const ideas = deriveState(w.entries, facts, "a2p3", WILDFIRE_STATEMENTS).ideas!;
    expect(ideas["MC-X-confounded-comparison"]).toMatchObject({ status: "observed", items: [{ kind: "shown-by", polarity: "neither" }] });
  });

  it("the same record with a prediction saved in the thinking box (a frame) on this visit makes the procedure statement eligible", () => {
    const w = confounded();
    w.think(false);
    expect(decideOn(w.entries, "a2p3").decision?.statementId).toBe("ST-W-003");
    w.think(true);
    // Eligible now, but not raised: ST-W-003 (paired, lowest id) still comes first. Each later visit,
    // with a framed prediction saved on it, walks on to the procedure statements.
    expect(decideOn(w.entries, "a2p3").decision).toMatchObject({ statementId: "ST-W-003", raised: false });
    w.pose("ST-W-003");
    enterAndRun(w, "a2p3");
    w.think(true);
    const next = decideOn(w.entries, "a2p3").decision!;
    expect([next.statementId, next.intent]).toEqual(["ST-W-001", "compare"]);
    w.pose("ST-W-001");
    enterAndRun(w, "a2p3");
    w.think(true);
    expect(decideOn(w.entries, "a2p3").decision).toMatchObject({ statementId: "ST-W-002", intent: "compare", raised: false });
    w.pose("ST-W-002");
    enterAndRun(w, "a2p3");
    expect(decideOn(w.entries, "a2p3").decision).toBeNull();
    w.think(true);
    expect(decideOn(w.entries, "a2p3").decision).toMatchObject({ statementId: "ST-W-005", intent: "rival", raised: false });
  });

  it("with no signal and only procedure statements left, nothing is posed", () => {
    const w = confounded();
    for (const id of ["ST-W-003", "ST-W-001"]) {
      w.pose(id);
      enterAndRun(w, "a2p3");
    }
    // Left on a2p3: ST-W-002 (K-LP-W-R1), ST-W-005 and ST-X-001 (MC-X-confounded-comparison), all procedure.
    expect(decideOn(w.entries, "a2p3")).toEqual({ decision: null, why: "no statement on this page is poseable now" });
    // A framed prediction saved on an EARLIER visit does not count on this one.
    w.think(true);
    enterAndRun(w, "a2p3");
    expect(decideOn(w.entries, "a2p3").decision).toBeNull();
  });

  it("a standing Wonder to a statement posed on this page is a signal; a Wonder later followed by a disagree on the same posing is not", () => {
    const base = () => {
      const w = confounded();
      w.pose("ST-W-003");
      const posing = w.pose("ST-W-001");
      return { w, posing };
    };
    // Procedure statements left; a wonder answer to ST-W-001's posing on this page, not followed by agree or disagree.
    const a = base();
    a.w.answer(a.posing, "wonder");
    enterAndRun(a.w, "a2p3");
    expect(decideOn(a.w.entries, "a2p3").decision).toMatchObject({ statementId: "ST-W-002", intent: "compare" });
    // The same wonder, then a disagree to the same posing: no signal, nothing posed.
    const b = base();
    b.w.answer(b.posing, "wonder");
    b.w.answer(b.posing, "disagree");
    enterAndRun(b.w, "a2p3");
    expect(decideOn(b.w.entries, "a2p3").decision).toBeNull();
    // A wonder to a statement posed on ANOTHER page is no signal here.
    const c = base();
    c.w.enter("a2p5");
    const elsewhere = c.w.pose("ST-W-012");
    c.w.answer(elsewhere, "wonder");
    enterAndRun(c.w, "a2p3");
    expect(decideOn(c.w.entries, "a2p3").decision).toBeNull();
  });

  it("per page, the statements poseable with no wish to test signalled (procedure ones left out)", () => {
    const procedure = new Set(WILDFIRE_STATEMENT_POLICY.nodes.filter((n) => n.procedure).map((n) => n.nodeId));
    const rows: readonly StatementRow[] = WILDFIRE_STATEMENTS;
    expect(rows.filter((r) => procedure.has(r.nodeId)).map((r) => `${r.id} ${r.nodeId} ${r.pages.join(",")}`)).toEqual([
      "ST-W-002 K-LP-W-R1 a2p3",
      "ST-W-005 MC-X-confounded-comparison a2p3",
      "ST-W-009 K-LP-W-R1 a2p4",
      "ST-W-017 K-LP-W-R1 a3p2",
      "ST-W-030 K-LP-W-R1 a3p5",
      "ST-W-032 MC-X-single-run a4p1",
      "ST-X-001 MC-X-confounded-comparison a2p3",
      "ST-X-002 MC-X-single-run a4p1",
      "ST-X-005 K-LP-F-R3 ",
    ]);
    const pages = [...new Set(rows.flatMap((s) => s.pages))].sort();
    const without = Object.fromEntries(pages.map((p) => [p, poseableOn(WILDFIRE_STATEMENT_POLICY, p).filter((x) => !procedure.has(x.nodeId)).map((x) => x.statementId)]));
    expect(without).toEqual({
      a2p3: ["ST-W-001", "ST-W-003"],
      a2p4: ["ST-W-006", "ST-W-008", "ST-W-010"],
      // Plan 012 G2b (2026-12-03): ST-W-048, ST-W-049 and ST-W-050 added (approved by the owner; none is on a procedure node).
      // Plan 012 G13b (2026-12-03): ST-W-048 withdrawn by the owner.
      a2p5: ["ST-W-011", "ST-W-012", "ST-W-013", "ST-W-014", "ST-W-015", "ST-X-003"],
      a3p2: ["ST-W-016", "ST-W-018", "ST-W-019", "ST-W-020", "ST-W-049"],
      a3p3: ["ST-W-021", "ST-W-022"],
      a3p4: ["ST-W-024", "ST-W-025", "ST-W-026", "ST-W-027"],
      a3p5: [],
      a4p1: ["ST-W-031", "ST-W-033", "ST-W-034", "ST-W-035"],
      a4p4: ["ST-W-036", "ST-W-037", "ST-W-039", "ST-W-040", "ST-W-050"],
      a4p6: [],
      a5p5: ["ST-W-044", "ST-W-045"], // ST-W-044 added by plan 012 G2's edge MC-W-mitigation-always-works -> K-LP-W-C8
    });
  });

  it("the signal fold: the latest standing signal's seq, or null", () => {
    const w = confounded();
    expect(statementSignals(w.entries, "a2p3").wishToTestSeq).toBeNull();
    const t = w.think(true);
    expect(statementSignals(w.entries, "a2p3").wishToTestSeq).toBe(t.seq);
    expect(statementSignals(w.entries, "a2p5").wishToTestSeq).toBeNull();
  });
});
