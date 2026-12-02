// Plan 010, unit C4: the simulation-agnostic parts of extraction: sets of runs
// described by what differs between them, design rule 2's "bears on it", the
// claim-kinds table, and drafts made into items.
import { readFileSync } from "node:fs";
import { FLOOD_STATEMENT_KIND, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DESCRIPTORS,
  STATEMENT_KINDS,
  bearsOnClaimKind,
  crossingsOf,
  itemProblem,
  itemsFromDrafts,
  readRecord,
  runSetDrafts,
  summarise,
  valuesComparator,
  type EvidenceItem,
} from "./index";

const cmp = valuesComparator(["a", "b", "c"]);
const c = (a: string, b = "0", cc = "0") => ({ a, b, c: cc });

describe("sets of runs", () => {
  it("the same change under two circumstances is found, and a lone change is not", () => {
    const cross = crossingsOf([c("0"), c("1"), c("0", "1"), c("1", "1")], cmp);
    // A two-by-two shows each setting's change under both values of the other.
    expect(cross).toEqual([
      { first: [0, 1], second: [2, 3], setting: "a", circumstance: ["b"] },
      { first: [0, 2], second: [1, 3], setting: "b", circumstance: ["a"] },
    ]);
    expect(crossingsOf([c("0"), c("1"), c("0", "1")], cmp)).toEqual([]);
    // Two different changes in the same setting are not the same change.
    expect(crossingsOf([c("0"), c("1"), c("0", "1"), c("2", "1")], cmp)).toEqual([]);
  });

  it("bears on each kind of claim as design rule 2 says", () => {
    const one = summarise([c("0"), c("1")], cmp);
    const twoAtOnce = summarise([c("0"), c("1", "1")], cmp);
    const crossing = summarise([c("0"), c("1"), c("0", "1"), c("1", "1")], cmp);
    const none = summarise([c("0")], cmp);
    expect(bearsOnClaimKind("effect", [one], false)).toBe(true);
    expect(bearsOnClaimKind("effect", [twoAtOnce], false)).toBe(false);
    expect(bearsOnClaimKind("condition", [one], false)).toBe(false);
    expect(bearsOnClaimKind("condition", [crossing], false)).toBe(true);
    expect(bearsOnClaimKind("interaction", [one], false)).toBe(false);
    expect(bearsOnClaimKind("interaction", [twoAtOnce], false)).toBe(true);
    expect(bearsOnClaimKind("interaction", [crossing], false)).toBe(true);
    expect(bearsOnClaimKind("mechanism", [none], true)).toBe(true);
    expect(bearsOnClaimKind("mechanism", [crossing], false)).toBe(false);
    expect(bearsOnClaimKind("whole", [one], false)).toBe(false);
    expect(bearsOnClaimKind("whole", [twoAtOnce], false)).toBe(true);
  });

  it("run-set drafts only grow when a run is added", () => {
    const runs = [c("0"), c("1"), c("0", "1"), c("1", "1"), c("0")].map((setup, k) => ({ run: k + 1, startedSeq: 10 * k + 1, endedSeq: 10 * k + 2, setup }));
    const dim = (s: string) => (s === "a" ? ("materials" as const) : s === "b" ? ("space" as const) : null);
    for (let n = 1; n < runs.length; n++) {
      const before = runSetDrafts(runs.slice(0, n), cmp, { dimensionOf: dim }).map((d) => JSON.stringify(d));
      const after = new Set(runSetDrafts(runs.slice(0, n + 1), cmp, { dimensionOf: dim }).map((d) => JSON.stringify(d)));
      for (const d of before) expect(after.has(d)).toBe(true);
    }
    const all = runSetDrafts(runs, cmp, { dimensionOf: dim }).map((d) => d.descriptor);
    expect(all).toContain("tried-same-change-under-two-circumstances");
    expect(all).toContain("returned-to-an-earlier-set-up");
    expect(all).toContain("repeated-a-set-up");
  });
});

describe("the claim-kinds table", () => {
  const data = JSON.parse(readFileSync(new URL("../../../docs/pedagogy/store/authored/claim-kinds.json", import.meta.url), "utf8")) as {
    classified: Record<string, { kind: string }>;
    unclassified: Record<string, { about: string }>;
  };
  it("has every statement of claim-kinds.json once, as written there", () => {
    const expected: Record<string, unknown> = {};
    for (const [id, v] of Object.entries(data.classified)) expected[id] = { claim: v.kind };
    for (const [id, v] of Object.entries(data.unclassified)) expected[id] = { about: v.about };
    expect(STATEMENT_KINDS).toEqual(expected);
  });
  it("agrees with flood's generated kinds (packages/contracts/src/statements/flood.ts)", () => {
    for (const [id, k] of Object.entries(FLOOD_STATEMENT_KIND)) expect(STATEMENT_KINDS[id], id).toEqual(k);
  });
});

describe("drafts into items", () => {
  const entries = [
    { seq: 1, at: 100, rung: null, kind: "session", sessionId: "s", persisted: false, sim: "any" },
    { seq: 2, at: 200, rung: "p", kind: "rung", enteredRung: "p" },
    { seq: 3, at: 300, rung: "p", kind: "student-event", name: "X", data: null, actor: "student", causeSeq: null, assistance: "cued", supportSeq: null },
  ] as EvidenceEntry[];
  const record = readRecord(entries, "s", { sim: "any", page: "p" }, { s: "learner-9" });

  it("take the act's assistance, the latest entry's time and the descriptor's kind and indicators", () => {
    const [item] = itemsFromDrafts(record, [{ descriptor: "opened-the-graph", seqs: [3, 2], act: 3 }]);
    const d = DESCRIPTORS.find((x) => x.id === "opened-the-graph")!;
    expect(item).toMatchObject({ seqs: [2, 3], assistance: "cued", at: 300, kind: d.kind, bearsOn: d.bearsOn, learner: { id: "learner-9" } });
    expect(itemProblem(item as EvidenceItem)).toBeNull();
  });

  it("refuse a seq the record does not hold, an act outside the seqs, and an unknown descriptor", () => {
    expect(() => itemsFromDrafts(record, [{ descriptor: "opened-the-graph", seqs: [9], act: 9 }])).toThrow(/seq 9/);
    expect(() => itemsFromDrafts(record, [{ descriptor: "opened-the-graph", seqs: [2], act: 3 }])).toThrow(/act/);
    expect(() => itemsFromDrafts(record, [{ descriptor: "no-such" as "opened-the-graph", seqs: [2], act: 2 }])).toThrow(/unknown descriptor/);
  });

  it("an item's facets are names, never numbers", () => {
    const [item] = itemsFromDrafts(record, [{ descriptor: "opened-the-graph", seqs: [3], act: 3, facets: { gauge: ["2"] } }]);
    expect(itemProblem(item!)).toMatch(/no numbers/);
  });
});
