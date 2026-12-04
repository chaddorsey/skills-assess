// Plan 012, unit G15b: the owner's ruling 10 of 2026-12-04 ("it should be
// recorded, since it's evidence of the student's discriminating between
// testable claims and opinions"). An opinion answer is described, unscored, by
// the recorded descriptor `chose-the-opinion-answer`: which statement, and
// which triads of kind opinion / cannot-be-tested-here have it as a position
// (a fact from the tables). It bears on no indicator, enters no packet, and
// changes no other item.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { DESCRIPTORS, descriptorById, recordedDescriptorById } from "./descriptors";
import { itemsFromDrafts } from "./extract";
import { groupIntoPackets, itemProblem, type EvidenceItem } from "./items";
import { opinionDrafts, untestableTriadsOf } from "./opinion";
import { readRecord } from "./record";
import { statementDrafts } from "./statements";

const page = "a2p5";
const e = (seq: number, body: Record<string, unknown>, rung: string | null = page) => ({ seq, at: 1000 + seq * 10, rung, ...body }) as unknown as EvidenceEntry;
const posing = (seq: number, id: string) => e(seq, { kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null });
const opinion = (seq: number, id: string, posedSeq: number, rung: string | null = page) =>
  e(seq, { kind: "statement", statementId: id, posedSeq, response: "opinion", assistance: "prompted-content", supportSeq: null }, rung);
const disagree = (seq: number, id: string, posedSeq: number) =>
  e(seq, { kind: "statement", statementId: id, posedSeq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: null });
const ev = (seq: number, name: string) => e(seq, { kind: "student-event", name, data: {}, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });

function entries(): EvidenceEntry[] {
  return [
    e(1, { kind: "session", sessionId: "s", persisted: false }, null),
    e(2, { kind: "rung", enteredRung: page }),
    posing(3, "ST-W-015"),
    opinion(4, "ST-W-015", 3),
    posing(5, "ST-W-012"),
    opinion(6, "ST-W-012", 5),
    ev(7, "start"),
    ev(8, "end"),
    posing(9, "ST-W-011"),
    disagree(10, "ST-W-011", 9),
    opinion(11, "ST-W-046", 99, "a5p5"), // another page: not this activity's
  ];
}

const ctx = {
  page,
  runs: [{ run: 1, startedSeq: 7, endedSeq: 8, page }],
  competes: () => false,
  isMisconception: () => false,
  bears: () => true,
};

describe("the opinion answer's descriptor (G15b)", () => {
  it("is a recorded descriptor, not shown as written, bearing on no indicator, in no rule-facing list", () => {
    const d = recordedDescriptorById("chose-the-opinion-answer")!;
    expect(d).toMatchObject({ kind: "E3", bearsOn: [], sims: ["wildfire-model", "flooding-model"], asWritten: false });
    expect(descriptorById(d.id)).toBeUndefined();
    expect(DESCRIPTORS.some((x) => x.id === d.id)).toBe(false);
    expect(recordedDescriptorById("answered-an-opening-question")!.asWritten).toBe(true);
  });
});

describe("untestableTriadsOf: a fact from the triad tables", () => {
  it("names the active triads of kind opinion or cannot-be-tested-here with the statement as a position", () => {
    expect(untestableTriadsOf("ST-W-015")).toEqual(["TR-W-07"]);
    expect(untestableTriadsOf("ST-W-046")).toEqual(["TR-W-11"]);
    expect(untestableTriadsOf("ST-F-005")).toEqual(["TR-F-04", "TR-F-17"]);
    expect(untestableTriadsOf("ST-F-020")).toEqual(["TR-F-10", "TR-F-11"]);
    // ST-W-012 is a position of TR-W-19 only among such triads, and TR-W-19 is retired.
    expect(untestableTriadsOf("ST-W-012")).toEqual([]);
    expect(untestableTriadsOf("ST-W-003")).toEqual([]);
  });
});

describe("opinionDrafts", () => {
  it("one draft per opinion answer on the page: posing and answer seqs, the statement, its untestable triads; no verdict field", () => {
    expect(opinionDrafts(entries(), { page })).toEqual([
      { descriptor: "chose-the-opinion-answer", seqs: [3, 4], act: 4, facets: { statement: ["ST-W-015"], untestableTriads: ["TR-W-07"] } },
      { descriptor: "chose-the-opinion-answer", seqs: [5, 6], act: 6, facets: { statement: ["ST-W-012"], untestableTriads: [] } },
    ]);
  });

  it("makes well-formed items in no packet; the statement items are the same with or without the opinion answers", () => {
    const es = entries();
    const rec = readRecord(es, "s", { sim: "wildfire-model", page }, { s: "learner-1" });
    const items = itemsFromDrafts(rec, opinionDrafts(es, { page }));
    expect(items).toHaveLength(2);
    for (const i of items) expect(itemProblem(i)).toBeNull();
    expect(Object.keys(items[0]!)).toEqual(["id", "learner", "activity", "sessionId", "seqs", "kind", "descriptor", "assistance", "at", "bearsOn", "facets"]);
    expect(items[0]).toMatchObject({ id: "s#chose-the-opinion-answer@3.4", kind: "E3", assistance: "prompted-content", bearsOn: [] });
    expect(groupIntoPackets(items, "activity")).toEqual([]);
    const without = es.filter((x) => !(x.kind === "statement" && x.response === "opinion"));
    expect(statementDrafts(es, ctx)).toEqual(statementDrafts(without, ctx));
    // Its item carries neither `text` nor `beforeAnyRun`, and refuses them.
    expect(itemProblem({ ...items[0]!, text: "x" } as unknown as EvidenceItem)).toMatch(/carries no beforeAnyRun or text/);
    expect(() => itemsFromDrafts(rec, [{ descriptor: "chose-the-opinion-answer", seqs: [4], act: 4, text: "x", beforeAnyRun: true }])).toThrow(/carries no beforeAnyRun or text/);
  });

  it("a record with no opinion answer makes no draft", () => {
    expect(opinionDrafts(entries().filter((x) => !(x.kind === "statement" && x.response === "opinion")), { page })).toEqual([]);
  });
});
