// Plan 010, unit C11: the opening answer's descriptor (RECORDED_DESCRIPTORS),
// the shared helper openingDrafts, and what itemProblem allows for it.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { DESCRIPTORS, RECORDED_DESCRIPTORS, descriptorById, recordedDescriptorById } from "./descriptors";
import { itemsFromDrafts } from "./extract";
import { itemProblem, type EvidenceItem } from "./items";
import { openingDrafts } from "./opening";
import { readRecord } from "./record";

let at = 1000;
const e = (seq: number, body: Record<string, unknown>, rung: string | null = "a2p3") => ({ seq, at: (at += 10), rung, ...body }) as unknown as EvidenceEntry;
const answer = (seq: number, questionId: string, text: string, version = 1, previousSeq: number | null = null) =>
  e(seq, { kind: "opening", openingId: "wildfire-opening", phase: "answer", shownSeq: 3, questionId, question: "Q?", text, version, previousSeq, assistance: "prompted-neutral", supportSeq: null });

function entries(): EvidenceEntry[] {
  const out: EvidenceEntry[] = [
    e(1, { kind: "session", sessionId: "s", persisted: false }, null),
    e(2, { kind: "rung", enteredRung: "a2p3" }),
    e(3, { kind: "opening", openingId: "wildfire-opening", phase: "shown", form: "modal" }),
    answer(4, "know", "Lightning."),
    answer(5, "know", "Lightning and wind.", 2, 4),
    answer(6, "wonder", "Why do fires jump?"),
    e(7, { kind: "opening", openingId: "wildfire-opening", phase: "dismissed", shownSeq: 3 }),
  ];
  return out;
}

describe("the opening answer's descriptor", () => {
  // Its wording is checked for design rule 4's words by boundaries.test.ts, which scans this package's source.
  it("is a recorded descriptor: in no rule-facing list, bearing on no indicator", () => {
    // Plan 012, G15b added the opinion answer's recorded descriptor after it.
    // Plan 020, RS3 added two after it (RP-2 and half of RP-6, the owner's decisions review, round 2, 2026-12-09).
    expect(RECORDED_DESCRIPTORS.map((d) => d.id)).toEqual(["answered-an-opening-question", "chose-the-opinion-answer", "chose-a-question-to-investigate", "detached-a-claim"]);
    const d = recordedDescriptorById("answered-an-opening-question")!;
    expect(d).toMatchObject({ kind: "E5", bearsOn: [], sims: ["wildfire-model", "flooding-model"] });
    expect(descriptorById(d.id)).toBeUndefined();
    expect(DESCRIPTORS.some((x) => x.id === d.id)).toBe(false);
  });
});

describe("openingDrafts", () => {
  it("one draft per question from its latest version, before any run when no run began before it", () => {
    const es = entries();
    const drafts = openingDrafts(es, { page: "a2p3", runs: [] });
    expect(drafts).toEqual([
      { descriptor: "answered-an-opening-question", seqs: [3, 5], act: 5, facets: { question: ["know"] }, beforeAnyRun: true, text: "Lightning and wind." },
      { descriptor: "answered-an-opening-question", seqs: [3, 6], act: 6, facets: { question: ["wonder"] }, beforeAnyRun: true, text: "Why do fires jump?" },
    ]);
  });

  it("not before any run once a completed or an abandoned run began before the answer; other pages' answers are not read", () => {
    const es = entries();
    expect(openingDrafts(es, { page: "a2p3", runs: [{ run: 1, startedSeq: 5, endedSeq: 9, page: "a2p3" }] }).map((d) => d.beforeAnyRun)).toEqual([false, false]);
    expect(openingDrafts(es, { page: "a2p3", runs: [{ run: 1, startedSeq: 6, endedSeq: 9, page: "a2p3" }] }).map((d) => d.beforeAnyRun)).toEqual([true, false]);
    expect(openingDrafts([...es, e(8, { kind: "abandoned", startedSeq: 4 })], { page: "a2p3", runs: [] }).map((d) => d.beforeAnyRun)).toEqual([false, false]);
    expect(openingDrafts(es, { page: "a2p4", runs: [] })).toEqual([]);
  });

  it("items from the drafts are well formed; itemProblem refuses a rated item with no indicator, and a recorded one without its fields", () => {
    const es = entries();
    const rec = readRecord(es, "s", { sim: "wildfire-model", page: "a2p3" }, { s: "learner-1" });
    const items = itemsFromDrafts(rec, openingDrafts(es, { page: "a2p3", runs: [] }));
    expect(items).toHaveLength(2);
    for (const i of items) expect(itemProblem(i)).toBeNull();
    expect(Object.keys(items[0]!)).toEqual(["id", "learner", "activity", "sessionId", "seqs", "kind", "descriptor", "assistance", "at", "bearsOn", "facets", "beforeAnyRun", "text"]);
    expect(items[0]).toMatchObject({ assistance: "prompted-neutral", bearsOn: [], beforeAnyRun: true });
    const rated = { ...items[0]!, descriptor: "ran-a-set-up" } as unknown as EvidenceItem;
    expect(itemProblem(rated)).toMatch(/bears on no indicator/);
    const { text: _t, ...noText } = items[0]! as unknown as Record<string, unknown>;
    expect(itemProblem(noText as unknown as EvidenceItem)).toMatch(/text/);
    const withBearing = { ...items[0]!, bearsOn: [{ framework: "critical-thinking", indicator: "1.1" }] } as unknown as EvidenceItem;
    expect(itemProblem(withBearing)).toMatch(/bears on no indicator/);
    expect(() => itemsFromDrafts(rec, [{ descriptor: "answered-an-opening-question", seqs: [5], act: 5 }])).toThrow(/needs beforeAnyRun and text/);
    expect(() => itemsFromDrafts(rec, [{ descriptor: "ran-a-set-up", seqs: [5], act: 5, text: "x", beforeAnyRun: true }])).toThrow(/only a recorded descriptor/);
  });
});
