// Rule set 1 and its application (plan 010, unit C5; goal two's C5 metric).
// Items here are made by hand, or by the package's own run-set helper over
// hand-made set-ups; nothing is imported from apps/.
import { readFileSync } from "node:fs";
import { CRITICAL_THINKING_RUBRIC, type AssistanceState, type CtIndicatorId, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DESCRIPTORS,
  DESCRIPTOR_NEEDS,
  MixedRuleSetsError,
  assembleReport,
  descriptorById,
  distinctPieces,
  itemsFromDrafts,
  oneRuleSet,
  rate,
  ratingProblem,
  readCtRuleSet,
  readRuleSet,
  runSetDrafts,
  traceRating,
  valuesComparator,
  type ActivityOffer,
  type ActivityRef,
  type ClaimKind,
  type CtRuleSet,
  type DescriptorId,
  type EvidenceItem,
  type ItemClaim,
  type ProfileEntry,
  type RateOutput,
  type Rating,
  type RecordRead,
  type RunView,
} from "./index";

const RAW = JSON.parse(readFileSync(new URL("../rules/ct-rules-1.json", import.meta.url), "utf8")) as unknown;
const RS: CtRuleSet = readCtRuleSet(RAW);

const STATES = ["unaided", "cued", "revealed", "prompted-neutral", "prompted-content", "told", "unaided-after-support"] as const satisfies readonly AssistanceState[];
const PROMPTED_OR_TOLD = ["prompted-neutral", "prompted-content", "told"] as const satisfies readonly AssistanceState[];
const LEVELS = ["Exploring", "Analyzing", "Integrating", "Extending"] as const;
const CT = CRITICAL_THINKING_RUBRIC.indicators.map((i) => i.id) as CtIndicatorId[];

// Statement ids from the claim-kinds table, one per kind.
const STATEMENT_OF: Readonly<Record<ClaimKind, string>> = {
  effect: "ST-C-006",
  condition: "ST-C-005",
  interaction: "ST-F-004",
  mechanism: "ST-C-001",
  whole: "ST-C-033",
};
const MODEL_LIMITS = "ST-F-025";

const WF: ActivityRef = { sim: "wildfire-model", page: "a2p5" };
const WF2: ActivityRef = { sim: "wildfire-model", page: "a2p6" };
const FL: ActivityRef = { sim: "flooding-model", page: "a2p1" };

function fullOffer(activity: ActivityRef): ActivityOffer {
  return {
    activity,
    runs: true,
    settings: [
      { name: "a", dimension: "materials" },
      { name: "b", dimension: "space" },
      { name: "c", dimension: "time" },
    ],
    zones: true,
    displays: ["graph", "graph-range", "vegetation-key", "gauge", "time-slider", "pause", "levee", "map-click", "permeability-layer", "map-layer"],
    thinkingBox: true,
    statements: [...Object.values(STATEMENT_OF), MODEL_LIMITS].map((id) => ({ id, misconception: id === STATEMENT_OF.effect })),
    competing: [[STATEMENT_OF.effect, STATEMENT_OF.condition]],
  };
}
const OFFERS = [fullOffer(WF), fullOffer(WF2), fullOffer(FL)];

// ---- Making items -----------------------------------------------------------------

interface ItemOpts {
  learner?: string;
  activity?: ActivityRef;
  assistance?: AssistanceState;
  claim?: ItemClaim;
  facets?: Readonly<Record<string, readonly string[]>>;
}

function factory() {
  let n = 0;
  return (descriptor: DescriptorId, o: ItemOpts = {}): EvidenceItem => {
    n++;
    const d = descriptorById(descriptor)!;
    const activity = o.activity ?? WF;
    const learner = o.learner ?? "learner-1";
    return {
      id: `${learner}#${activity.page}#${String(n).padStart(5, "0")}-${descriptor}`,
      learner: { id: learner },
      activity,
      sessionId: `s-${learner}-${activity.sim}-${activity.page}`,
      seqs: [n],
      kind: d.kind,
      descriptor,
      assistance: o.assistance ?? "unaided",
      at: 1_000_000 + n,
      bearsOn: d.bearsOn,
      ...(o.claim ? { claim: o.claim } : {}),
      ...(o.facets ? { facets: o.facets } : {}),
    };
  };
}

const claimOf = (kind: ClaimKind, bears: boolean): ItemClaim => ({ statementId: STATEMENT_OF[kind], claimKind: kind, bearsOnClaim: bears });

const recordsFor = (items: readonly EvidenceItem[], extra: readonly { learner: string; activity: ActivityRef }[] = []) => {
  const seen = new Map<string, { learner: { id: string }; activity: ActivityRef }>();
  for (const x of [...items.map((i) => ({ learner: i.learner.id, activity: i.activity })), ...extra]) {
    seen.set(`${x.learner}|${x.activity.sim}|${x.activity.page}`, { learner: { id: x.learner }, activity: x.activity });
  }
  return [...seen.values()];
};

const RULE_IDS = new Set([...RS.rules.map((r) => r.id), RS.noRating["no-opportunity"].id, RS.noRating["not-enough-evidence"].id]);

// Every rating in every test output: a rule id of the set, the set's id and
// version, a valid shape, and (for a level) at least one item id, each an item
// given that bears on the indicator and is in the rating's scope.
function checked(out: RateOutput, items: readonly EvidenceItem[], rs: CtRuleSet = RS): RateOutput {
  const byId = new Map(items.map((i) => [i.id, i]));
  for (const r of out.ratings) {
    expect(ratingProblem(r)).toBeNull();
    expect(r.rule).not.toBe("");
    expect(rs.rules.some((x) => x.id === r.rule) || r.rule === rs.noRating["no-opportunity"].id || r.rule === rs.noRating["not-enough-evidence"].id).toBe(true);
    expect(r.ruleSet).toEqual({ id: rs.id, version: rs.version });
    if (r.state === "level") {
      expect(r.basis.length).toBeGreaterThan(0);
      const rule = rs.rules.find((x) => x.id === r.rule)!;
      expect(rule.level).toBe(r.level);
      expect(rule.indicator).toBe(r.indicator);
    }
    for (const id of r.basis) {
      const item = byId.get(id);
      expect(item, id).toBeDefined();
      expect(item!.bearsOn.some((b) => b.framework === r.framework && b.indicator === r.indicator)).toBe(true);
      expect(item!.learner.id).toBe(r.learner.id);
    }
  }
  for (const p of out.profile) expect(Object.keys(p)).not.toContain("level");
  return out;
}

const run = (items: readonly EvidenceItem[], rs: CtRuleSet = RS, offers: readonly ActivityOffer[] = OFFERS, extra: { learner: string; activity: ActivityRef }[] = []) =>
  checked(rate(rs, { offers, records: recordsFor(items, extra), items }), items, rs);

const scopeKeyOf = (r: Rating | ProfileEntry): string =>
  `${r.learner.id}|${r.scope.kind === "activity" ? `${r.scope.activity.sim}/${r.scope.activity.page}` : r.scope.sim}|${r.indicator}`;

// not-enough-evidence 0, Exploring 1 ... Extending 4; no-opportunity -1.
const rank = (r: Rating): number => (r.state === "level" ? 1 + LEVELS.indexOf(r.level as (typeof LEVELS)[number]) : r.state === "not-enough-evidence" ? 0 : -1);
const ratingOf = (out: RateOutput, indicator: string, scope: "activity" | "simulation" = "activity", activity: ActivityRef = WF, learner = "learner-1"): Rating =>
  out.ratings.find(
    (r) =>
      r.learner.id === learner &&
      r.indicator === indicator &&
      (scope === "activity" ? r.scope.kind === "activity" && r.scope.activity.page === activity.page && r.scope.activity.sim === activity.sim : r.scope.kind === "simulation" && r.scope.sim === activity.sim),
  )!;

// ---- A seeded generator --------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLAIM_DESCRIPTORS = new Set([
  "cited-runs-for-a-statement",
  "cited-run-bearing-on-claim",
  "tested-statement-before-answering",
  "disagreed-with-a-misconception-citing-a-run",
  "cited-an-earlier-run",
]);
const FACET_DESCRIPTORS: Readonly<Record<string, number>> = {
  "ran-pair-differing-in-one-variable": 1,
  "ran-pair-differing-in-two-variables": 2,
  "ran-pair-differing-in-several-variables": 3,
  "ran-zones-differing-in-one-variable": 1,
  "ran-zones-differing-in-two-variables": 2,
  "ran-zones-differing-in-several-variables": 3,
};

function randomItem(rnd: () => number, make: ReturnType<typeof factory>, o: { states?: readonly AssistanceState[]; learner?: string } = {}): EvidenceItem {
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)]!;
  const activity = pick([WF, WF2, FL]);
  const ds = DESCRIPTORS.filter((d) => (d.sims as readonly string[]).includes(activity.sim));
  const d = pick(ds).id;
  const assistance = pick(o.states ?? STATES);
  let claim: ItemClaim | undefined;
  if (CLAIM_DESCRIPTORS.has(d)) {
    const kind = pick(["effect", "condition", "interaction", "mechanism", "whole"] as const);
    claim = claimOf(kind, d === "cited-run-bearing-on-claim" ? true : rnd() < 0.5);
  } else if (d === "answered-a-statement-about-model-limits") claim = { statementId: MODEL_LIMITS, about: "model-limits" };
  let facets: Record<string, string[]> | undefined;
  if (FACET_DESCRIPTORS[d] !== undefined) {
    const all = ["a", "b", "c", "d"];
    const k = FACET_DESCRIPTORS[d]!;
    const start = Math.floor(rnd() * 2);
    facets = { differsIn: all.slice(start, start + k) };
  } else if (d === "tried-same-change-under-two-circumstances") facets = { change: [pick(["a", "b"])], circumstance: [pick(["c", "d"])] };
  return make(d, { activity, assistance, learner: o.learner, ...(claim ? { claim } : {}), ...(facets ? { facets } : {}) });
}

// ---- The rule set as data -------------------------------------------------------------

describe("rule set 1 as data", () => {
  it("validates with C3's readRuleSet and with the rule shape; id ct-rules, version 1, a draft", () => {
    expect(() => readRuleSet(RAW)).not.toThrow();
    expect(RS.id).toBe("ct-rules");
    expect(RS.version).toBe(1);
    expect(RS.status).toBe("draft");
    expect(RS.rules.length).toBeGreaterThan(0);
  });

  it("every rule cites rubric cells that exist in the generated rubric table, of its indicator and at its level", () => {
    for (const r of RS.rules) {
      expect(r.cells.length, r.id).toBeGreaterThan(0);
      for (const c of r.cells) {
        const cell = CRITICAL_THINKING_RUBRIC.cells.find((x) => x.part === c.part && x.level === c.level);
        expect(cell, `${r.id}: ${c.part} ${c.level}`).toBeDefined();
        expect(CRITICAL_THINKING_RUBRIC.parts.find((p) => p.id === c.part)!.indicator).toBe(r.indicator);
        expect(c.level).toBe(r.level);
      }
      if (r.assistance) {
        const cell = CRITICAL_THINKING_RUBRIC.cells.find((x) => x.part === r.assistance!.basis.part && x.level === r.assistance!.basis.level)!;
        expect(cell.text).toContain(r.assistance.basis.words);
      }
    }
  });

  it("has rules for 1.1, 1.2, 1.3, 2.2, 3.1, 3.2, 4.1 and 4.2, and none for 2.1", () => {
    const ruled = [...new Set(RS.rules.map((r) => r.indicator))].sort();
    expect(ruled).toEqual(["1.1", "1.2", "1.3", "2.2", "3.1", "3.2", "4.1", "4.2"]);
    expect(RS.notRuled.find((n) => n.indicator === "2.1")!.levels).toEqual(LEVELS);
  });

  it("every level of every indicator is either ruled or listed as not ruled, never both", () => {
    for (const ind of CT) {
      for (const l of LEVELS) {
        const ruled = RS.rules.some((r) => r.indicator === ind && r.level === l);
        const not = RS.notRuled.some((n) => n.indicator === ind && n.levels.includes(l));
        expect(ruled !== not, `${ind} ${l}`).toBe(true);
      }
    }
  });

  it("4.2 is never rated above Analyzing, and its rules say so", () => {
    const r42 = RS.rules.filter((r) => r.indicator === "4.2");
    expect(r42.length).toBeGreaterThan(0);
    for (const r of r42) {
      expect(["Exploring", "Analyzing"]).toContain(r.level);
      expect(r.reason).toMatch(/no higher than Analyzing/);
    }
  });

  it("no rule id, reason or other text of the set holds a word design rule 4 forbids", () => {
    // Design rule 4's list and the goal's two additions, built from pieces so
    // that this file's own text holds none of them (boundaries.test.ts scans it).
    const FORBIDDEN = [["cor", "rect"], ["incor", "rect"], ["wr", "ong"], ["fai", "led"], ["mis", "take"], ["prop", "erly"], ["fa", "ir"], ["confoun", "ded"]].map((p) => p.join(""));
    expect(FORBIDDEN).toHaveLength(8);
    const texts = [
      ...RS.rules.flatMap((r) => [r.id, r.reason]),
      ...RS.notRuled.map((n) => n.reason),
      RS.assistanceCeiling.reason,
      RS.noRating["no-opportunity"].id,
      RS.noRating["no-opportunity"].reason,
      RS.noRating["not-enough-evidence"].id,
      RS.noRating["not-enough-evidence"].reason,
    ];
    const hits = texts.flatMap((t) => FORBIDDEN.filter((w) => t.toLowerCase().includes(w)).map((w) => `${w}: ${t}`));
    expect(hits).toEqual([]);
    expect(readFileSync(new URL("../rules/ct-rules-1.json", import.meta.url), "utf8").toLowerCase()).not.toMatch(new RegExp(FORBIDDEN.join("|")));
  });

  it("every rule at Integrating or above counts only relationship evidence (design rule 3)", () => {
    for (const r of RS.rules.filter((x) => x.level === "Integrating" || x.level === "Extending")) {
      for (const m of r.evidence) {
        const byDescriptor = m.descriptors.every((d) => d === "tried-same-change-under-two-circumstances");
        const byClaim = m.bearsOnClaim === true && (m.claimKinds ?? []).length > 0 && m.claimKinds!.every((k) => ["condition", "interaction", "whole"].includes(k));
        expect(byDescriptor || byClaim, r.id).toBe(true);
      }
    }
  });

  it("the reader refuses a rule set that breaks the rule shape", () => {
    const base = JSON.parse(JSON.stringify(RAW)) as { rules: Record<string, unknown>[]; notRuled: unknown[] };
    const variant = (f: (x: typeof base) => void): unknown => {
      const x = JSON.parse(JSON.stringify(base)) as typeof base;
      f(x);
      return x;
    };
    const r0 = (x: typeof base) => x.rules.find((r) => r.id === "1.2-analyzing-varied-one-setting")!;
    expect(() => readCtRuleSet(variant((x) => (r0(x).cells = [{ part: "1.2A", level: "Unknown" }])))).toThrow(/not in the rubric table/);
    expect(() => readCtRuleSet(variant((x) => (r0(x).cells = [{ part: "4.1A", level: "Analyzing" }])))).toThrow(/not a part of 1.2/);
    expect(() => readCtRuleSet(variant((x) => (r0(x).cells = [{ part: "1.2A", level: "Exploring" }])))).toThrow(/not at the rule's level/);
    expect(() => readCtRuleSet(variant((x) => (r0(x).evidence = [{ descriptors: ["wondered-about-a-statement"] }])))).toThrow(/does not bear on 1.2/);
    // Single-variable evidence at Integrating is refused (design rule 3).
    expect(() => readCtRuleSet(variant((x) => {
      r0(x).level = "Integrating";
      r0(x).cells = [{ part: "1.2A", level: "Integrating" }];
      x.rules = x.rules.filter((r) => r.id !== "1.2-integrating-same-change-two-circumstances");
    }))).toThrow(/relationship evidence/);
    expect(() => readCtRuleSet(variant((x) => (r0(x).assistance = { states: ["unaided"], basis: { part: "1.2A", level: "Analyzing", words: "Independently" } })))).toThrow(/are not in cell/);
    // Assistance may move a level only where a cell's words are about support.
    expect(() => readCtRuleSet(variant((x) => (r0(x).assistance = { states: ["unaided"], basis: { part: "1.2A", level: "Analyzing", words: "relevant" } })))).toThrow(/not wording about support/);
    expect(() => readCtRuleSet(variant((x) => (r0(x).atLeast = 0)))).toThrow(/positive integer/);
    expect(() => readCtRuleSet(variant((x) => x.notRuled.push({ indicator: "1.2", levels: ["Analyzing"], reason: "x" })))).toThrow(/has a rule/);
    expect(() => readCtRuleSet(variant((x) => x.rules.push({ ...r0(x) })))).toThrow(/appears twice/);
  });
});

// ---- Applying it ------------------------------------------------------------------------

describe("weighing: best evidence, never an average", () => {
  it("rests on the highest level any rule supports, naming that rule and its items", () => {
    const make = factory();
    const items = [
      make("ran-a-set-up"),
      make("ran-pair-differing-in-one-variable", { facets: { differsIn: ["a"] } }),
      make("tried-same-change-under-two-circumstances", { facets: { change: ["a"], circumstance: ["b"] } }),
      make("repeated-a-set-up"),
    ];
    const out = run(items);
    const r = ratingOf(out, "1.2");
    expect(r).toMatchObject({ state: "level", level: "Integrating", rule: "1.2-integrating-same-change-two-circumstances" });
    expect(r.basis).toEqual([items[2]!.id]);
    expect(ratingOf(run(items.slice(0, 2)), "1.2")).toMatchObject({ level: "Analyzing", rule: "1.2-analyzing-varied-one-setting" });
    expect(ratingOf(run([items[0]!]), "1.2")).toMatchObject({ level: "Exploring", rule: "1.2-exploring-sought-information" });
  });

  it("adding any item never lowers any rating, per activity or per simulation (seeded, 400 trials)", () => {
    const rnd = mulberry32(20261202);
    let trials = 0;
    for (let t = 0; t < 400; t++) {
      const make = factory();
      const n = Math.floor(rnd() * 12);
      const items = Array.from({ length: n }, () => randomItem(rnd, make));
      const extra = randomItem(rnd, make);
      const all = [WF, WF2, FL].map((activity) => ({ learner: "learner-1", activity }));
      const before = run(items, RS, OFFERS, all);
      const after = run([...items, extra], RS, OFFERS, all);
      const was = new Map(before.ratings.map((r) => [scopeKeyOf(r), r]));
      for (const r of after.ratings) {
        const b = was.get(scopeKeyOf(r))!;
        expect(rank(r), `${scopeKeyOf(r)} after adding ${extra.descriptor}`).toBeGreaterThanOrEqual(rank(b));
      }
      // A simulation's rating is never below any of its activities'.
      for (const r of after.ratings.filter((x) => x.scope.kind === "activity")) {
        const s = ratingOf(after, r.indicator, "simulation", (r.scope as { activity: ActivityRef }).activity);
        expect(rank(s)).toBeGreaterThanOrEqual(rank(r));
      }
      trials++;
    }
    expect(trials).toBe(400);
  });

  it("adding a run never lowers a rating (runs from the run-set helper, seeded)", () => {
    const rnd = mulberry32(7);
    const cmpr = valuesComparator(["a", "b", "c"]);
    for (let t = 0; t < 60; t++) {
      const setups = Array.from({ length: 6 }, () => ({ a: String(Math.floor(rnd() * 3)), b: String(Math.floor(rnd() * 2)), c: String(Math.floor(rnd() * 2)) }));
      let prev: RateOutput | null = null;
      for (let k = 1; k <= setups.length; k++) {
        const items = itemsFromRuns(setups.slice(0, k), cmpr, WF);
        const out = run(items, RS, OFFERS, [{ learner: "learner-1", activity: WF }]);
        if (prev !== null) {
          const was = new Map(prev.ratings.map((r) => [scopeKeyOf(r), r]));
          for (const r of out.ratings) expect(rank(r)).toBeGreaterThanOrEqual(rank(was.get(scopeKeyOf(r))!));
        }
        prev = out;
      }
    }
  });
});

// A fake record of `n` entries on one page, each unaided unless `stamp` says otherwise.
function fakeRecord(activity: ActivityRef, n: number, learner = "learner-1", stamp: (seq: number) => AssistanceState = () => "unaided"): RecordRead {
  const sessionId = `s-${learner}-${activity.sim}-${activity.page}`;
  const entries = Array.from({ length: n }, (_, i) => ({
    seq: i + 1,
    at: 2_000_000 + (i + 1) * 10,
    rung: activity.page,
    kind: "student-event",
    name: "X",
    data: {},
    actor: "student",
    causeSeq: null,
    assistance: stamp(i + 1),
    supportSeq: null,
  })) as unknown as EvidenceEntry[];
  return { sessionId, learner: { id: learner }, activity, entries, from: entries[0]!.at, to: entries.at(-1)!.at };
}

function itemsFromRuns(
  setups: readonly Record<string, string>[],
  cmpr: ReturnType<typeof valuesComparator>,
  activity: ActivityRef,
  record: RecordRead = fakeRecord(activity, 2 + setups.length * 2 + 2),
): EvidenceItem[] {
  const runs: RunView<Readonly<Record<string, string>>>[] = setups.map((setup, i) => ({ run: i + 1, startedSeq: 2 + i * 2, endedSeq: 3 + i * 2, setup }));
  const dims: Record<string, "materials" | "space" | "time"> = { a: "materials", b: "space" };
  return itemsFromDrafts(record, runSetDrafts(runs, cmpr, { dimensionOf: (s) => dims[s] ?? null }));
}

describe("the level cues (ruling S3, design rule 3)", () => {
  it("a packet holding only pairs of runs differing in one variable, and items derived from them, is never above Analyzing (seeded)", () => {
    const rnd = mulberry32(31);
    const cmpr = valuesComparator(["a", "b", "c"]);
    for (let t = 0; t < 80; t++) {
      // Runs that vary one setting only, so every pair differs in one variable (or none).
      const k = 2 + Math.floor(rnd() * 5);
      const setups = Array.from({ length: k }, () => ({ a: String(Math.floor(rnd() * 4)), b: "0", c: "0" }));
      const items = itemsFromRuns(setups, cmpr, WF);
      expect(items.some((i) => i.descriptor === "ran-pair-differing-in-two-variables" || i.descriptor === "tried-same-change-under-two-circumstances")).toBe(false);
      const make = factory();
      // Derived from those pairs: answers and checks citing them, unaided.
      const derived = [
        make("ran-zones-differing-in-one-variable", { facets: { differsIn: ["a"] } }),
        make("cited-runs-for-a-statement", { claim: claimOf("effect", true) }),
        make("cited-run-bearing-on-claim", { claim: claimOf("effect", true) }),
        make("tested-statement-before-answering", { claim: claimOf("effect", true) }),
        make("cited-runs-for-a-statement", { claim: claimOf("condition", false) }),
        make("cited-runs-for-a-statement", { claim: claimOf("interaction", false) }),
        make("tested-statement-before-answering", { claim: claimOf("whole", false) }),
        make("cited-an-earlier-run", { claim: claimOf("effect", true) }),
        make("disagreed-with-a-misconception-citing-a-run", { claim: claimOf("effect", true) }),
        make("ran-after-wondering"),
        make("ran-after-framing-an-idea"),
        make("cited-a-run-in-the-thinking-box"),
      ].slice(0, 1 + Math.floor(rnd() * 12));
      const out = run([...items, ...derived], RS, OFFERS, [{ learner: "learner-1", activity: WF }]);
      for (const r of out.ratings) expect(rank(r), `${r.indicator} ${r.state === "level" ? r.level : r.state}`).toBeLessThanOrEqual(2);
    }
  });

  it("Integrating needs relationship evidence, never more of the same single-variable evidence", () => {
    const make = factory();
    const many = Array.from({ length: 50 }, (_, i) =>
      make("ran-pair-differing-in-one-variable", { facets: { differsIn: [["a", "b", "c", "d"][i % 4]!] } }),
    );
    const checks = Array.from({ length: 20 }, () => make("tested-statement-before-answering", { claim: claimOf("effect", true) }));
    const out = run([...many, ...checks]);
    for (const r of out.ratings) expect(rank(r)).toBeLessThanOrEqual(2);
    // One piece of relationship evidence lifts each indicator it bears on.
    const crossing = make("tried-same-change-under-two-circumstances", { facets: { change: ["a"], circumstance: ["b"] } });
    expect(ratingOf(run([...many, crossing]), "1.2")).toMatchObject({ level: "Integrating", basis: [crossing.id] });
    const relCheck = make("tested-statement-before-answering", { claim: claimOf("interaction", true) });
    expect(ratingOf(run([...checks, relCheck]), "1.3")).toMatchObject({ level: "Integrating", basis: [relCheck.id] });
    // A relationship claim whose runs do not bear on it is not relationship evidence.
    expect(ratingOf(run([...checks, make("tested-statement-before-answering", { claim: claimOf("interaction", false) })]), "1.3")).toMatchObject({ level: "Analyzing" });
  });

  it("no indicator reaches Extending under rule set 1", () => {
    const rnd = mulberry32(99);
    const make = factory();
    const items = Array.from({ length: 300 }, () => randomItem(rnd, make, { states: ["unaided"] }));
    for (const r of run(items).ratings) expect(r.state === "level" ? r.level : "").not.toBe("Extending");
  });
});

describe("assistance (the progression's own wording, and the rule set's ceiling)", () => {
  it("a packet whose every item was prompted or told is never rated above Exploring (seeded)", () => {
    const rnd = mulberry32(5);
    for (let t = 0; t < 200; t++) {
      const make = factory();
      const items = Array.from({ length: 1 + Math.floor(rnd() * 15) }, () => randomItem(rnd, make, { states: PROMPTED_OR_TOLD }));
      for (const r of run(items).ratings) expect(rank(r)).toBeLessThanOrEqual(1);
    }
  });

  it("4.1: with support Exploring, independently Analyzing (4.1A's 'with support' and 'Independently')", () => {
    for (const [state, level] of [
      ["unaided", "Analyzing"],
      ["unaided-after-support", "Analyzing"],
      ["cued", "Exploring"],
      ["revealed", "Exploring"],
      ["prompted-content", "Exploring"],
      ["told", "Exploring"],
    ] as const) {
      const make = factory();
      const r = ratingOf(run([make("tested-statement-before-answering", { assistance: state, claim: claimOf("effect", true) })]), "4.1");
      expect(r, state).toMatchObject({ state: "level", level });
    }
  });

  it("1.1: a Wonder with coaching is Exploring; without, Analyzing", () => {
    const make = factory();
    expect(ratingOf(run([make("wondered-about-a-statement", { assistance: "prompted-content" })]), "1.1")).toMatchObject({ level: "Exploring" });
    expect(ratingOf(run([make("wondered-about-a-statement", { assistance: "cued" })]), "1.1")).toMatchObject({ level: "Exploring" });
    expect(ratingOf(run([make("wondered-about-a-statement", { assistance: "unaided" })]), "1.1")).toMatchObject({ level: "Analyzing" });
  });

  it("where no cell's wording names support, cued or revealed evidence counts at every level the rule allows", () => {
    const make = factory();
    const crossing = make("tried-same-change-under-two-circumstances", { assistance: "revealed", facets: { change: ["a"], circumstance: ["b"] } });
    expect(ratingOf(run([crossing]), "1.2")).toMatchObject({ level: "Integrating" });
  });

  it("not-enough-evidence when there was opportunity and no rule is met, naming the items weighed", () => {
    const make = factory();
    const told = make("cited-run-bearing-on-claim", { assistance: "told", claim: claimOf("effect", true) });
    const r = ratingOf(run([told]), "4.2");
    expect(r).toMatchObject({ state: "not-enough-evidence", rule: RS.noRating["not-enough-evidence"].id, basis: [told.id] });
    // The same item gives 2.2 its first level (2.2's Exploring rule counts any assistance).
    expect(ratingOf(run([told]), "2.2")).toMatchObject({ state: "level", level: "Exploring" });
  });
});

describe("opportunity comes from the activity offer alone", () => {
  it("two learners with different behaviour on the same activity get the same opportunity answer", () => {
    const rnd = mulberry32(11);
    const make = factory();
    const a = Array.from({ length: 25 }, () => randomItem(rnd, make, { learner: "learner-a" })).filter((i) => i.activity === WF);
    const b = [make("ran-a-set-up", { learner: "learner-b" })];
    const records = [
      { learner: { id: "learner-a" }, activity: WF },
      { learner: { id: "learner-b" }, activity: WF },
      { learner: { id: "learner-c" }, activity: WF },
    ];
    for (const offers of [OFFERS, [{ ...fullOffer(WF), statements: [], competing: [], thinkingBox: false }, fullOffer(WF2), fullOffer(FL)]]) {
      const usable = offers === OFFERS ? [...a, ...b] : [...a, ...b].filter((i) => !i.descriptor.includes("statement") && !i.descriptor.includes("wonder") && !i.descriptor.includes("framed") && !i.descriptor.includes("framing") && !i.descriptor.includes("thinking") && !i.descriptor.includes("cited") && !i.descriptor.includes("misconception"));
      const out = checked(rate(RS, { offers, records, items: usable }), usable);
      const noOpp = (learner: string) => out.ratings.filter((r) => r.learner.id === learner && r.state === "no-opportunity").map((r) => `${r.scope.kind}|${r.indicator}`);
      const opp = (learner: string) => out.profile.filter((p) => p.learner.id === learner).map((p) => `${p.scope.kind}|${p.indicator}|${p.opportunity}`);
      expect(noOpp("learner-a")).toEqual(noOpp("learner-b"));
      expect(noOpp("learner-b")).toEqual(noOpp("learner-c"));
      expect(opp("learner-a")).toEqual(opp("learner-c"));
    }
  });

  it("an activity with no statements and no thinking box offers no opportunity for 1.1, 1.3, 2.2, 3.1, 3.2, 4.1, 4.2; 2.1 has none anywhere", () => {
    const bare: ActivityOffer = { ...fullOffer(WF), statements: [], competing: [], thinkingBox: false };
    const out = checked(rate(RS, { offers: [bare], records: [{ learner: { id: "learner-1" }, activity: WF }], items: [] }), []);
    const states = Object.fromEntries(out.ratings.filter((r) => r.scope.kind === "activity").map((r) => [r.indicator, r.state]));
    expect(states).toEqual({
      "1.1": "no-opportunity",
      "1.2": "not-enough-evidence",
      "1.3": "no-opportunity",
      "2.1": "no-opportunity",
      "2.2": "no-opportunity",
      "3.1": "no-opportunity",
      "3.2": "no-opportunity",
      "4.1": "no-opportunity",
      "4.2": "no-opportunity",
    });
    const full = checked(rate(RS, { offers: OFFERS, records: [{ learner: { id: "learner-1" }, activity: WF }], items: [] }), []);
    for (const r of full.ratings) expect(r.state).toBe(r.indicator === "2.1" ? "no-opportunity" : "not-enough-evidence");
  });

  it("an item on an activity whose offer rules it out is refused, not rated", () => {
    const make = factory();
    const bare: ActivityOffer = { ...fullOffer(WF), statements: [], competing: [] };
    expect(() => rate(RS, { offers: [bare], records: recordsFor([]).concat([{ learner: { id: "learner-1" }, activity: WF }]), items: [make("wondered-about-a-statement")] })).toThrow(/no opportunity/);
  });

  it("every descriptor has a need over the offer", () => {
    expect(Object.keys(DESCRIPTOR_NEEDS).sort()).toEqual(DESCRIPTORS.map((d) => d.id).sort());
  });
});

describe("per activity and per simulation", () => {
  it("a simulation's rating uses the learner's items across its activities, and its best evidence", () => {
    const make = factory();
    const items = [
      make("ran-pair-differing-in-one-variable", { activity: WF, facets: { differsIn: ["a"] } }),
      make("tried-same-change-under-two-circumstances", { activity: WF2, facets: { change: ["a"], circumstance: ["b"] } }),
      make("ran-a-set-up", { activity: FL }),
    ];
    const out = run(items);
    expect(ratingOf(out, "1.2", "activity", WF)).toMatchObject({ level: "Analyzing" });
    expect(ratingOf(out, "1.2", "activity", WF2)).toMatchObject({ level: "Integrating" });
    expect(ratingOf(out, "1.2", "simulation", WF)).toMatchObject({ level: "Integrating", basis: [items[1]!.id] });
    expect(ratingOf(out, "1.2", "simulation", FL)).toMatchObject({ level: "Exploring" });
  });

  it("the output does not depend on the order of the input, and is the same twice", () => {
    const rnd = mulberry32(3);
    const make = factory();
    const items = Array.from({ length: 40 }, () => randomItem(rnd, make));
    const records = recordsFor(items);
    const a = JSON.stringify(rate(RS, { offers: OFFERS, records, items }));
    const b = JSON.stringify(rate(RS, { offers: [...OFFERS].reverse(), records: [...records].reverse(), items: [...items].reverse() }));
    expect(b).toBe(a);
  });
});

describe("distinct pieces, not raw items", () => {
  it("counts by content: pairs differing in the same settings are one piece", () => {
    const make = factory();
    const same = [1, 2, 3].map(() => make("ran-pair-differing-in-one-variable", { facets: { differsIn: ["a"] } }));
    expect(distinctPieces(same, "content")).toBe(1);
    expect(distinctPieces([...same, make("ran-pair-differing-in-one-variable", { facets: { differsIn: ["b"] } })], "content")).toBe(2);
    expect(distinctPieces([...same, make("ran-pair-differing-in-two-variables", { facets: { differsIn: ["a", "b"] } })], "facet:differsIn")).toBe(2);
  });

  it("a rule needing two distinct settings is not met by many pairs on one setting", () => {
    const test = readCtRuleSet({
      ...(JSON.parse(JSON.stringify(RAW)) as object),
      id: "ct-rules-test",
      rules: [
        { ...RS.rules.find((r) => r.id === "1.2-analyzing-varied-one-setting")!, atLeast: 2, distinct: "facet:differsIn" },
      ],
      notRuled: [],
    });
    const make = factory();
    const one = [1, 2, 3, 4].map(() => make("ran-pair-differing-in-one-variable", { facets: { differsIn: ["a"] } }));
    expect(ratingOf(run(one, test), "1.2")).toMatchObject({ state: "not-enough-evidence" });
    const two = [...one, make("ran-pair-differing-in-one-variable", { facets: { differsIn: ["b"] } })];
    expect(ratingOf(run(two, test), "1.2")).toMatchObject({ state: "level", level: "Analyzing" });
  });
});

describe("the systems profile gets no level", () => {
  it("no profile entry carries a level or a state; each has its items, distinct pieces and opportunity", () => {
    const rnd = mulberry32(17);
    const make = factory();
    const items = Array.from({ length: 60 }, () => randomItem(rnd, make));
    const out = run(items);
    expect(out.profile.length).toBeGreaterThan(0);
    for (const p of out.profile) {
      expect(p.framework).toBe("systems-reasoning");
      expect("level" in p).toBe(false);
      expect("state" in p).toBe(false);
      expect(Object.keys(p).sort()).toEqual(["distinctPieces", "framework", "indicator", "itemIds", "learner", "opportunity", "scope"]);
      expect(p.distinctPieces).toBeLessThanOrEqual(p.itemIds.length);
      if (p.itemIds.length > 0) expect(p.distinctPieces).toBeGreaterThan(0);
    }
    // Ratings are critical thinking only.
    expect(out.ratings.every((r) => r.framework === "critical-thinking")).toBe(true);
  });

  it("the type refuses a level on a profile entry", () => {
    const base = { learner: { id: "l" }, scope: { kind: "simulation", sim: "wildfire-model" }, framework: "systems-reasoning", indicator: "S3", opportunity: true, itemIds: [], distinctPieces: 0 } as const;
    // @ts-expect-error: a profile entry cannot hold a level.
    const bad: ProfileEntry = { ...base, level: "Analyzing" };
    const ok: ProfileEntry = base;
    expect(bad).toBeDefined();
    expect(ok).toBeDefined();
  });

  it("S3 counts distinct interactions, not every pair", () => {
    const make = factory();
    const pairs = [1, 2, 3, 4, 5].map(() => make("ran-pair-differing-in-two-variables", { facets: { differsIn: ["a", "b"] } }));
    const s3 = run(pairs).profile.find((p) => p.indicator === "S3" && p.scope.kind === "activity")!;
    expect(s3.itemIds.length).toBe(5);
    expect(s3.distinctPieces).toBe(1);
  });
});

describe("versions, and tracing to the record", () => {
  it("two rule sets with different versions are refused on one report", () => {
    const make = factory();
    const items = [make("ran-pair-differing-in-one-variable", { facets: { differsIn: ["a"] } })];
    const v2 = readCtRuleSet({ ...(JSON.parse(JSON.stringify(RAW)) as object), version: 2 });
    const r1 = run(items).ratings;
    const r2 = run(items, v2).ratings;
    expect(r2[0]!.ruleSet).toEqual({ id: "ct-rules", version: 2 });
    expect(oneRuleSet([...r1, ...r2])).toEqual({ ok: false, found: [{ id: "ct-rules", version: 1 }, { id: "ct-rules", version: 2 }] });
    expect(oneRuleSet(r1)).toEqual({ ok: true, ruleSet: { id: "ct-rules", version: 1 } });
  });

  it("ratings from runs in a record assemble into a report, and every level traces to sequence numbers in the record", () => {
    const cmpr = valuesComparator(["a", "b", "c"]);
    const setups = [
      { a: "0", b: "0", c: "0" },
      { a: "1", b: "0", c: "0" },
      { a: "0", b: "1", c: "0" },
      { a: "1", b: "1", c: "0" },
    ];
    const recW = fakeRecord(WF, 20);
    const recF = fakeRecord(FL, 20);
    const items = [...itemsFromRuns(setups, cmpr, WF, recW), ...itemsFromRuns(setups.slice(0, 2), cmpr, FL, recF)];
    const out = run(items);
    expect(ratingOf(out, "1.2")).toMatchObject({ level: "Integrating" });
    const report = assembleReport({ records: [recW, recF], items, ratings: out.ratings });
    const levels = out.ratings.filter((r) => r.state === "level");
    expect(levels.length).toBeGreaterThan(0);
    for (const r of levels) {
      const traced = traceRating(report, r);
      expect(traced.length).toBeGreaterThan(0);
      for (const t of traced) {
        const rec = [recW, recF].find((x) => x.sessionId === t.sessionId)!;
        for (const s of t.seqs) expect(rec.entries[s - 1]!.seq).toBe(s);
      }
    }
    const v2 = readCtRuleSet({ ...(JSON.parse(JSON.stringify(RAW)) as object), version: 2 });
    const mixed = [...out.ratings.filter((r) => r.scope.kind === "activity"), ...run(items, v2).ratings.filter((r) => r.scope.kind === "simulation")];
    expect(() => assembleReport({ records: [recW, recF], items, ratings: mixed })).toThrow(MixedRuleSetsError);
  });
});
