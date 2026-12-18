// Plan 033, unit G1: the journal's checks and `foldHistory`. The eight named cases of the goal, then the sinks' shared
// contract.
import { describe, expect, it } from "vitest";
import type { JournalRow } from "@hazbot/contracts";
import { foldHistory, visibleRows } from "./history";
import { createMemorySink, createNoopSink, journalProblem, journalRowProblem, nonCodeString } from "./journal";
import { boundary, closure, cut, decision, delivery, detected, evidence, header, reservation } from "./testkit";

// Boundary at seq 4, a detection resting on seqs 2 and 4, a local pick, a reservation, a delivery, its closure at seq 6.
function journal() {
  const sink = createMemorySink(header());
  sink.append(boundary(4, 0));
  sink.append(detected(4, [2, 4]));
  sink.append(decision(4, 2, "pick:glance-graph-tab"));
  sink.append(reservation(4));
  sink.append(delivery(5));
  sink.append(closure(6));
  return sink;
}

describe("foldHistory and the journal (the goal's eight cases)", () => {
  it("1. a cutoff hides later rows and later evidence", () => {
    const rows = journal().rows();
    const ev = evidence(8);
    const early = foldHistory(rows, ev, cut(4, 2));
    expect(early.rows).toBe(3);
    expect(early.evidence).toEqual({ entries: 4, lastSeq: 4 });
    expect(early.accepted).toBe(0);
    expect(early.lastSupport).toBeNull();
    expect(early.opportunities[0]!.deliveries).toEqual([]);
    expect(early.opportunities[0]!.decisions.map((d) => d.code)).toEqual(["pick:glance-graph-tab"]);
    // A row inside the journal cutoff but written after the native cutoff is hidden too.
    expect(visibleRows(rows, cut(4, 5)).map((r) => r.j)).toEqual([0, 1, 2, 3]);
    // Appending anything later changes nothing at the early cutoff.
    const sink = journal();
    sink.append({ atSeq: 7, elapsedMs: 70, eventId: "late-1", opportunityId: "opp-1", payload: { type: "learner", actor: "student", relation: "on-target", seq: 7, what: "ChartTabShown" } });
    expect(foldHistory(sink.rows(), evidence(20), cut(4, 2))).toEqual(early);
    const full = foldHistory(sink.rows(), ev, cut(8, 99));
    expect(full.accepted).toBe(1);
    expect(full.opportunities[0]!.deliveries[0]).toMatchObject({ realization: "glance-graph-tab", render: "unknown", closure: "student-acted" });
    expect(full.opportunities[0]!.learner).toEqual([{ seq: 7, relation: "on-target", what: "ChartTabShown" }]);
    expect(full.decidedKeys).toEqual(["pk-1"]);
  });

  it("2. the same prefix folds to deeply equal state twice, and the inputs are not changed", () => {
    const rows = journal().rows();
    const ev = evidence(8);
    const frozen = JSON.stringify([rows, ev]);
    const a = foldHistory(rows, ev, cut(8, 99));
    const b = foldHistory(rows, ev, cut(8, 99));
    expect(a).toEqual(b);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify([rows, ev])).toBe(frozen);
  });

  it("3. a duplicate append is a no-op", () => {
    const sink = journal();
    const before = sink.rows();
    const again = sink.append(delivery(5));
    expect(again).toEqual(before[4]);
    expect(sink.rows()).toEqual(before);
  });

  it("4. a conflicting row with a used eventId is rejected", () => {
    const sink = journal();
    expect(() => sink.append(delivery(5, "ep-1", "confirmed"))).toThrow(/eventId v-ep-1 is already used by a different row/);
    expect(sink.rows()).toHaveLength(6);
  });

  it("5. an orphan decision is rejected", () => {
    const sink = createMemorySink(header());
    expect(() => sink.append(decision(4, 0, "wait:goal-uncertain", "opp-9"))).toThrow(/orphan decision: opportunity opp-9 has no boundary or detection/);
    expect(sink.rows()).toEqual([]);
  });

  it("6. an evidence reference beyond the row's cutoff is rejected", () => {
    const sink = createMemorySink(header());
    sink.append(boundary(4, 0));
    expect(() => sink.append(detected(4, [2, 5]))).toThrow(/evidence reference 5 is beyond the row's cutoff \(atSeq 4\)/);
    expect(() => sink.append({ ...decision(4, 1, "wait:busy"), payload: { ...decision(4, 1, "wait:busy").payload, cutoff: cut(9, 0) } as never })).toThrow(/throughSeq 9 is beyond/);
  });

  it("7. an out-of-order journal index is rejected", () => {
    const rows = journal().rows();
    const swapped: JournalRow[] = [rows[0]!, rows[2]!, rows[1]!, ...rows.slice(3)];
    expect(journalProblem(swapped)).toMatch(/row 1: journal index 2 is out of order \(the next index is 1\)/);
    expect(journalRowProblem({ ...rows[1]!, atSeq: 1 }, rows.slice(0, 1))).toMatch(/atSeq 1 goes back before 4/);
    expect(journalProblem(rows)).toBeNull();
  });

  it("8. a second terminal event for one episode is rejected", () => {
    const sink = journal();
    expect(() => sink.append(closure(7, "ep-1", "expired", "x-ep-1-again"))).toThrow(/a second terminal event for episode ep-1/);
    expect(() => sink.append({ ...delivery(7), eventId: "v-ep-1-late" })).toThrow(/episode ep-1 is already closed/);
    expect(() => sink.append(closure(7, "ep-2", "unknown"))).toThrow(/episode ep-2 has no delivery to close/);
  });
});

describe("what a row may hold", () => {
  it("free text is refused: every string is a code", () => {
    const sink = createMemorySink(header());
    sink.append(boundary(4, 0));
    const sentence = { ...detected(4, [2]), payload: { ...detected(4, [2]).payload, focus: "I think the wind made it worse" } as never };
    expect(() => sink.append(sentence)).toThrow(/a string in the row is not a code/);
    expect(nonCodeString({ a: ["ok-1", { b: "two words" }] })).toBe("two words");
    expect(nonCodeString({ a: "claim-2@v3", b: 4, c: null })).toBeNull();
  });

  it("a decision's code is one of the closed codes", () => {
    const sink = createMemorySink(header());
    sink.append(boundary(4, 0));
    expect(() => sink.append(decision(4, 1, "wait:because" as never))).toThrow(/is not one of the closed codes/);
  });

  it("a held reservation spends one slot once, whatever follows", () => {
    const sink = journal();
    expect(foldHistory(sink.rows(), evidence(8), cut(8, 99)).accepted).toBe(1);
  });
});

describe("the two sinks share one contract", () => {
  const drafts = [boundary(4, 0), detected(4, [2, 4]), decision(4, 2, "pick:glance-graph-tab"), reservation(4), delivery(5), closure(6)];
  it.each([
    ["memory", createMemorySink],
    ["no-op", createNoopSink],
  ] as const)("the %s sink accepts the same valid drafts, a resend included, without throwing", (_name, make) => {
    const sink = make(header());
    for (const d of [...drafts, drafts[4]!]) expect(() => sink.append(d)).not.toThrow();
    expect(sink.header.generation).toBe("gen-1");
    expect(sink.rows()).toHaveLength(sink.keeps ? drafts.length : 0);
    for (const r of sink.rows()) expect(r).toMatchObject({ schema: "interaction.v1", generation: "gen-1", visit: "visit-1" });
  });
  it("the no-op sink keeps nothing and returns null", () => {
    const sink = createNoopSink(header());
    expect(sink.append(drafts[0]!)).toBeNull();
    expect(sink.keeps).toBe(false);
  });
});
