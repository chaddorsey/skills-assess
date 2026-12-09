// Plan 020, unit RS3: rule set 3 (rules/ct-rules-3.json) on synthetic records. Rule set 3 is rule set 2 plus twelve
// rules weighing plan 020's evidence, approved by the owner's decisions review, round 2 (2026-12-09; plan 020's last
// section), each at the indicator and level docs/pedagogy/review/reporting-020-evidence-2026-12-09.md proposed. One
// test per new rule (it fires on its descriptor's item, at its level, and on nothing else), plus the file's shape,
// the offer fields that open the new evidence, the RP-6 split and RP-11 (an unfinished run weighs the same).
import { readFileSync } from "node:fs";
import type { AssistanceState, EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DESCRIPTOR_NEEDS,
  descriptorById,
  hasOpportunity,
  itemsFromDrafts,
  notebookDrafts,
  rate,
  readCtRuleSet,
  readRecord,
  type ActivityOffer,
  type ActivityRef,
  type CompletedRunRef,
  type CtRuleSet,
  type DescriptorId,
  type EvidenceItem,
  type Rating,
} from "./index";

const fileOf = (v: number): string => readFileSync(new URL(`../rules/ct-rules-${v}.json`, import.meta.url), "utf8");
const RS2: CtRuleSet = readCtRuleSet(JSON.parse(fileOf(2)));
const RS3: CtRuleSet = readCtRuleSet(JSON.parse(fileOf(3)));

// The owner's answer, verbatim (plan 020, "Owner's decisions review, round 2 (2026-12-09, verbatim)").
const ANSWER =
  'OK -- did the decisions review round 2 now. Decisions review: answers (untouched items = best guess)\nW-wf-D2: CHANGED to "Change" — NOTE: "These two runs differ in more than one way. What do you think changed the fire?"\n\nProceed.';

const NEW_RULES = [
  "1.1-exploring-wrote-own-question",
  "1.1-exploring-wrote-a-sub-question",
  "1.1-analyzing-wrote-a-sub-question-unaided",
  "1.1-exploring-marked-a-claim-still-investigating",
  "1.3-exploring-detached-a-claim-after-new-evidence",
  "1.3-exploring-revised-a-claim-after-new-evidence",
  "1.3-analyzing-made-a-claim-after-investigating",
  "2.1-exploring-attached-a-claim-resting-on-two-or-more-pieces",
  "2.2-exploring-attached-a-claim-with-evidence",
  "3.1-exploring-disagreed-with-a-counterclaim-citing-a-run",
  "3.2-analyzing-attached-a-claim-with-evidence",
  "3.2-analyzing-made-a-claim-after-investigating",
];

const FL: ActivityRef = { sim: "flooding-model", page: "a2p1" };

// A flood page with the question (open), the notebook and the counterclaim card, and no statement card: every
// indicator a rule set 2 descriptor could open stays as `runs` alone opens it, so what moves is the new evidence.
function offer(o: Partial<ActivityOffer> = {}): ActivityOffer {
  return {
    activity: FL,
    runs: true,
    settings: [],
    zones: false,
    displays: [],
    thinkingBox: false,
    statements: [],
    competing: [],
    question: "open",
    notebook: true,
    counterclaims: ["ST-F-005"],
    ...o,
  };
}

let n = 0;
function item(descriptor: DescriptorId, o: { assistance?: AssistanceState; facets?: Record<string, readonly string[]> } = {}): EvidenceItem {
  n++;
  const d = descriptorById(descriptor)!;
  return {
    id: `s#${descriptor}@${n}`,
    learner: { id: "learner-1" },
    activity: FL,
    sessionId: "s",
    seqs: [n],
    kind: d.kind,
    descriptor,
    assistance: o.assistance ?? "unaided",
    at: 1_000 + n,
    bearsOn: d.bearsOn,
    ...(o.facets ? { facets: o.facets } : {}),
  };
}

const ratingsOf = (items: readonly EvidenceItem[], rs: CtRuleSet = RS3, of: ActivityOffer = offer()): Rating[] =>
  rate(rs, { offers: [of], records: [{ learner: { id: "learner-1" }, activity: FL }], items }).ratings.filter((r) => r.scope.kind === "activity");
const at = (rs: readonly Rating[], indicator: string) => {
  const r = rs.find((x) => x.indicator === indicator)!;
  return r.state === "level" ? [r.level, r.rule] : [r.state, r.rule];
};

describe("rule set 3 as data", () => {
  it("is version 3 of ct-rules, status reviewed (rule set 2's review), recording the owner's approval of the twelve new rules verbatim", () => {
    expect(RS3).toMatchObject({ id: "ct-rules", version: 3, status: "reviewed", reviewed: { by: "owner", on: "2026-12-02" } });
    expect(RS3.approved).toMatchObject({ by: "owner", on: "2026-12-09", answer: ANSWER, rules: NEW_RULES });
    expect(RS3.approved!.answers).toContain("docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md");
    expect(RS3.assistanceCeiling).toBeUndefined();
  });

  it("holds every rule of rule set 2 unchanged and in order, plus exactly the approved rules", () => {
    const ids3 = RS3.rules.map((r) => r.id);
    const ids2 = RS2.rules.map((r) => r.id);
    expect(ids3.filter((id) => ids2.includes(id))).toEqual(ids2);
    expect(ids3.filter((id) => !ids2.includes(id)).sort()).toEqual([...NEW_RULES].sort());
    for (const r of RS2.rules) expect(RS3.rules.find((x) => x.id === r.id), r.id).toEqual(r);
    expect(RS3.noRating).toEqual(RS2.noRating);
    // notRuled differs only at 2.1, which now has an Exploring rule.
    const other = (rs: CtRuleSet) => rs.notRuled.filter((x) => x.indicator !== "2.1");
    expect(other(RS3)).toEqual(other(RS2));
    expect(RS3.notRuled.find((x) => x.indicator === "2.1")!.levels).toEqual(["Analyzing", "Integrating", "Extending"]);
  });

  it("each new rule names only plan 020's approved descriptors, one evidence match, atLeast 1, by content", () => {
    const approvedDescriptors = new Set([
      "wrote-own-question",
      "wrote-a-sub-question",
      "attached-a-claim-with-evidence",
      "attached-a-claim-resting-on-two-or-more-pieces",
      "detached-a-claim-after-new-evidence",
      "made-a-claim-after-investigating",
      "marked-a-claim-still-investigating",
      "revised-a-claim-after-new-evidence",
      "disagreed-with-a-counterclaim-citing-a-run",
    ]);
    for (const id of NEW_RULES) {
      const r = RS3.rules.find((x) => x.id === id)!;
      expect(r.evidence.length, id).toBe(1);
      for (const d of r.evidence[0]!.descriptors) expect(approvedDescriptors.has(d), `${id}: ${d}`).toBe(true);
      expect([r.atLeast, r.distinct]).toEqual([1, "content"]);
      expect(["Exploring", "Analyzing"]).toContain(r.level);
    }
    // Every rule set 2 rule names only rule set 2's descriptors (no new descriptor joined an old rule).
    for (const r of RS2.rules) for (const m of r.evidence) for (const d of m.descriptors) expect(approvedDescriptors.has(d), `${r.id}: ${d}`).toBe(false);
  });

  it("refuses an approval naming a rule the set does not hold, or with no answer", () => {
    const raw = JSON.parse(fileOf(3));
    expect(() => readCtRuleSet({ ...raw, approved: { ...raw.approved, rules: ["no-such-rule"] } })).toThrow(/not a rule of the set/);
    expect(() => readCtRuleSet({ ...raw, approved: { ...raw.approved, answer: "" } })).toThrow(/verbatim/);
    expect(() => readCtRuleSet({ ...raw, approved: { ...raw.approved, rules: [] } })).toThrow(/names no rule/);
  });
});

describe("each new rule, on synthetic items (rule set 3)", () => {
  it("1.1-exploring-wrote-own-question: a written question is 1.1 Exploring, whatever its stamp (never Analyzing)", () => {
    for (const assistance of ["unaided", "prompted-neutral"] as const) {
      expect(at(ratingsOf([item("wrote-own-question", { assistance })]), "1.1")).toEqual(["Exploring", "1.1-exploring-wrote-own-question"]);
    }
  });

  it("1.1-exploring-wrote-a-sub-question: a sub-question asked for by a support is 1.1 Exploring", () => {
    expect(at(ratingsOf([item("wrote-a-sub-question", { assistance: "prompted-neutral" })]), "1.1")).toEqual(["Exploring", "1.1-exploring-wrote-a-sub-question"]);
  });

  it("1.1-analyzing-wrote-a-sub-question-unaided: an unaided sub-question is 1.1 Analyzing (1.1A Exploring's 'with coaching')", () => {
    for (const assistance of ["unaided", "unaided-after-support"] as const) {
      expect(at(ratingsOf([item("wrote-a-sub-question", { assistance })]), "1.1")).toEqual(["Analyzing", "1.1-analyzing-wrote-a-sub-question-unaided"]);
    }
  });

  it("1.1-exploring-marked-a-claim-still-investigating: Still investigating is 1.1 Exploring", () => {
    expect(at(ratingsOf([item("marked-a-claim-still-investigating")]), "1.1")).toEqual(["Exploring", "1.1-exploring-marked-a-claim-still-investigating"]);
  });

  it("1.3-exploring-detached-a-claim-after-new-evidence: a detach after a run or evidence against is 1.3 Exploring", () => {
    for (const since of [["run-completed"], ["evidence-against"], ["new-version", "run-completed"]]) {
      const i = item("detached-a-claim-after-new-evidence", { facets: { target: ["question"], evidenceThen: ["run"], since } });
      expect(at(ratingsOf([i]), "1.3")).toEqual(["Exploring", "1.3-exploring-detached-a-claim-after-new-evidence"]);
    }
  });

  it("1.3-exploring-revised-a-claim-after-new-evidence: an edit after new evidence is 1.3 Exploring", () => {
    const i = item("revised-a-claim-after-new-evidence", { facets: { after: ["attached"], form: ["claim"] } });
    expect(at(ratingsOf([i]), "1.3")).toEqual(["Exploring", "1.3-exploring-revised-a-claim-after-new-evidence"]);
  });

  it("1.3-analyzing-made-a-claim-after-investigating and 3.2-analyzing-made-a-claim-after-investigating: Make this a Claim is Analyzing on both", () => {
    const rs = ratingsOf([item("made-a-claim-after-investigating", { facets: { evidence: ["run"] } })]);
    expect(at(rs, "1.3")).toEqual(["Analyzing", "1.3-analyzing-made-a-claim-after-investigating"]);
    expect(at(rs, "3.2")).toEqual(["Analyzing", "3.2-analyzing-made-a-claim-after-investigating"]);
  });

  it("2.1-exploring-attached-a-claim-resting-on-two-or-more-pieces: the first rating of 2.1 anywhere, at Exploring", () => {
    const i = item("attached-a-claim-resting-on-two-or-more-pieces", { facets: { target: ["question"], evidence: ["run", "saved-item"] } });
    expect(at(ratingsOf([i]), "2.1")).toEqual(["Exploring", "2.1-exploring-attached-a-claim-resting-on-two-or-more-pieces"]);
    // Rule set 2 has no 2.1 rule: the same item is weighed and no level is given.
    expect(at(ratingsOf([i], RS2), "2.1")).toEqual(["not-enough-evidence", "ct-rules-no-rule-met"]);
  });

  it("2.2-exploring-attached-a-claim-with-evidence and 3.2-analyzing-attached-a-claim-with-evidence: an attach is 2.2 Exploring and 3.2 Analyzing", () => {
    const rs = ratingsOf([item("attached-a-claim-with-evidence", { facets: { target: ["sub-question"], evidence: ["run"] } })]);
    expect(at(rs, "2.2")).toEqual(["Exploring", "2.2-exploring-attached-a-claim-with-evidence"]);
    expect(at(rs, "3.2")).toEqual(["Analyzing", "3.2-analyzing-attached-a-claim-with-evidence"]);
  });

  it("3.1-exploring-disagreed-with-a-counterclaim-citing-a-run: the counterclaim answer is 3.1 Exploring, a reason or not (Integrating needs its words)", () => {
    for (const facets of [{ statement: ["ST-F-005"] }, { statement: ["ST-F-005"], reason: ["given"] }] as Record<string, readonly string[]>[]) {
      const i = item("disagreed-with-a-counterclaim-citing-a-run", { assistance: "prompted-content", facets });
      expect(at(ratingsOf([i]), "3.1")).toEqual(["Exploring", "3.1-exploring-disagreed-with-a-counterclaim-citing-a-run"]);
    }
  });

  it("RP-11: an item resting on an unfinished run weighs as one resting on a completed run", () => {
    const done = item("disagreed-with-a-counterclaim-citing-a-run", { facets: { statement: ["ST-F-005"] } });
    const open = item("disagreed-with-a-counterclaim-citing-a-run", { facets: { statement: ["ST-F-005"], runs: ["unfinished"] } });
    expect(at(ratingsOf([open]), "3.1")).toEqual(at(ratingsOf([done]), "3.1"));
  });

  it("under rule set 2 none of the new descriptors gives a level (the version is what moves a rating)", () => {
    const all = [
      item("wrote-own-question"),
      item("wrote-a-sub-question"),
      item("attached-a-claim-with-evidence"),
      item("attached-a-claim-resting-on-two-or-more-pieces"),
      item("detached-a-claim-after-new-evidence"),
      item("made-a-claim-after-investigating"),
      item("marked-a-claim-still-investigating"),
      item("revised-a-claim-after-new-evidence"),
      item("disagreed-with-a-counterclaim-citing-a-run"),
    ];
    expect(ratingsOf(all, RS2).filter((r) => r.state === "level")).toEqual([]);
    const levels = ratingsOf(all).filter((r) => r.state === "level").map((r) => [r.indicator, (r as { level: string }).level]);
    expect(levels).toEqual([["1.1", "Analyzing"], ["1.3", "Analyzing"], ["2.1", "Exploring"], ["2.2", "Exploring"], ["3.1", "Exploring"], ["3.2", "Analyzing"]]);
  });
});

describe("the offer fields that open the new evidence (plan 020, RS3)", () => {
  const ct = (indicator: "2.1" | "3.1") => ({ framework: "critical-thinking", indicator }) as const;
  const BARE = offer({ question: undefined, notebook: undefined, counterclaims: undefined });

  it("an offer without them (every offer before plan 020, and the replay's) opens nothing new: 2.1 and 3.1 stay closed", () => {
    for (const id of NEW_RULES.flatMap((r) => RS3.rules.find((x) => x.id === r)!.evidence[0]!.descriptors)) {
      expect(DESCRIPTOR_NEEDS[id as DescriptorId](BARE), id).toBe(false);
    }
    expect(hasOpportunity(BARE, ct("2.1"))).toBe(false);
    expect(hasOpportunity(BARE, ct("3.1"))).toBe(false);
    expect(() => ratingsOf([item("wrote-own-question")], RS3, BARE)).toThrow(/no opportunity/);
  });

  it("each need is the sheet's Offer line", () => {
    const needs = (o: Partial<ActivityOffer>) =>
      (Object.keys(DESCRIPTOR_NEEDS) as DescriptorId[]).filter((d) => DESCRIPTOR_NEEDS[d](offer({ question: undefined, notebook: undefined, counterclaims: undefined, ...o })));
    const added = (o: Partial<ActivityOffer>) => needs(o).filter((d) => !needs({}).includes(d)).sort();
    expect(added({ question: "fixed" })).toEqual([]);
    expect(added({ question: "open" })).toEqual(["wrote-own-question"]);
    expect(added({ notebook: true })).toEqual(["made-a-claim-after-investigating", "marked-a-claim-still-investigating", "revised-a-claim-after-new-evidence"]);
    expect(added({ question: "fixed", notebook: true })).toEqual([
      "attached-a-claim-resting-on-two-or-more-pieces",
      "attached-a-claim-with-evidence",
      "detached-a-claim-after-new-evidence",
      "made-a-claim-after-investigating",
      "marked-a-claim-still-investigating",
      "revised-a-claim-after-new-evidence",
      "wrote-a-sub-question",
    ]);
    expect(added({ counterclaims: ["ST-F-005"] })).toEqual(["disagreed-with-a-counterclaim-citing-a-run"]);
    expect(added({ counterclaims: [] })).toEqual([]);
    // Runs are needed where the sheet names them.
    expect(DESCRIPTOR_NEEDS["disagreed-with-a-counterclaim-citing-a-run"](offer({ runs: false }))).toBe(false);
    expect(DESCRIPTOR_NEEDS["attached-a-claim-resting-on-two-or-more-pieces"](offer({ runs: false }))).toBe(false);
  });
});

describe("from a record to a rating (notebook.ts, then rule set 3)", () => {
  const P = "a2p1";
  let t = 1000;
  const e = (seq: number, x: Record<string, unknown>, rung: string | null = P): EvidenceEntry => ({ seq, at: (t += 10), rung, ...x }) as unknown as EvidenceEntry;
  const version = (seq: number, claim: string, v: number, prev: number | null, form: "think" | "claim", runs: number[] = []) =>
    e(seq, { kind: "thinking", box: "think", version: v, previousSeq: prev, text: "(not read)", because: "", frame: null, evidence: runs.map((run) => ({ kind: "run", run })), ideaSource: "own", kept: false, actor: "student", assistance: "unaided", supportSeq: null, claim, form });
  const ev = (seq: number, name: string) => e(seq, { kind: "student-event", name, actor: "student", data: null, assistance: "unaided", supportSeq: null });
  const ENTRIES = [
    e(1, { kind: "session", sessionId: "s", persisted: false, sim: "flooding-model" }, null),
    e(2, { kind: "question-set", source: "chosen", activity: "a3", text: null }),
    version(3, "claim-1", 1, null, "think"),
    ev(4, "SimulationStarted"),
    ev(5, "SimulationEnded"),
    version(6, "claim-1", 2, 3, "claim", [1]),
    e(7, { kind: "claim-attached", claim: "claim-1", target: "question", thinkingSeq: 6, runs: [1], items: [] }),
    e(8, { kind: "claim-detached", claim: "claim-1", target: "question", thinkingSeq: 6, runs: [1], items: [] }),
  ];
  const RUNS: CompletedRunRef[] = [{ run: 1, startedSeq: 4, endedSeq: 5, page: P }];

  it("a chosen question and a detach with nothing in between are recorded and rate nothing; the claim and its attach are rated", () => {
    const record = readRecord(ENTRIES, "s", { sim: "flooding-model", page: P }, { s: "learner-1" });
    const items = itemsFromDrafts(record, notebookDrafts(ENTRIES, { page: P, runs: RUNS }));
    expect(items.map((i) => [i.descriptor, i.bearsOn.length])).toEqual([
      ["chose-a-question-to-investigate", 0],
      ["made-a-claim-after-investigating", 2],
      ["attached-a-claim-with-evidence", 2],
      ["detached-a-claim", 0],
    ]);
    const rs = rate(RS3, { offers: [offer({ question: "open" })], records: [record], items }).ratings.filter((r) => r.scope.kind === "activity");
    expect(rs.filter((r) => r.state === "level").map((r) => [r.indicator, (r as { level: string }).level, r.rule])).toEqual([
      ["1.3", "Analyzing", "1.3-analyzing-made-a-claim-after-investigating"],
      ["2.2", "Exploring", "2.2-exploring-attached-a-claim-with-evidence"],
      ["3.2", "Analyzing", "3.2-analyzing-attached-a-claim-with-evidence"],
    ]);
  });
});
