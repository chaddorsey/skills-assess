// Plan 021, unit OX3 (docs/completion/021-OX3.md; plan 021 section 4.3 and OX3's "Done when"): relevance without a
// model. Chosen questions map exactly to their activity's statements; written questions map to variable sets through
// the PROPOSED keyword table (or the chips the student confirmed); the student's own attached starter claims widen the
// set; an empty set is null (the caller's fallback).
import { FLOOD_CLAIM_MAP, FLOOD_QUESTION_PAGES, FLOOD_QUESTION_VARIABLES, FLOOD_QUESTIONS, FLOOD_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { FLOOD_FADE_VARIABLES } from "./flood-fade";
import { questionWordsOf, stemMatches } from "../../evidence/question-variables";
import { QUESTION_TARGET, attachedTo, claimsOf } from "../../evidence/claims";
import { activityStatements, attachedHere, claimsOfVariables, openRelevance, ownClaimVariables, questionVariables, relevanceVariables, relevantClaims } from "./open-relevance";

const written = (text: string, variables?: readonly string[]) => ({ source: "written" as const, activity: null, text, ...(variables ? { variables } : {}) });
const chosen = (activity: string) => ({ source: "chosen" as const, activity, text: null });

describe("chosen questions: exactly the statements whose pages meet the activity's pages", () => {
  // Computed here from FLOOD_STATEMENTS and FLOOD_QUESTION_PAGES (the metric), not from the module's helper.
  const expected = (activity: string): string[] => {
    const pages = Object.entries(FLOOD_QUESTION_PAGES).filter(([, a]) => a === activity).map(([p]) => p);
    return FLOOD_STATEMENTS.filter((s) => s.pages.some((p) => pages.includes(p))).map((s) => s.id).sort();
  };
  it("the five activities", () => {
    expect(FLOOD_QUESTIONS.map((q) => q.activity)).toEqual(["a1", "a2", "a3", "a4", "a5"]);
    for (const a of ["a1", "a2", "a3", "a4", "a5"]) {
      const want = expected(a);
      expect(want.length, a).toBeGreaterThan(0);
      expect(relevantClaims(chosen(a)), a).toEqual(want);
      expect([...activityStatements(a)].sort(), a).toEqual(want);
    }
  });
  it("the lists, as measured (so a change to a statement's pages shows here)", () => {
    const lists = Object.fromEntries(["a1", "a2", "a3", "a4", "a5"].map((a) => [a, relevantClaims(chosen(a))]));
    expect(lists).toMatchInlineSnapshot(`
      {
        "a1": [
          "ST-F-001",
          "ST-F-002",
          "ST-F-003",
          "ST-F-004",
          "ST-F-009",
          "ST-F-032",
          "ST-F-042",
        ],
        "a2": [
          "ST-F-005",
          "ST-F-006",
          "ST-F-007",
          "ST-F-008",
          "ST-F-009",
          "ST-F-010",
          "ST-F-011",
          "ST-F-012",
          "ST-F-013",
          "ST-F-032",
          "ST-F-034",
          "ST-F-042",
        ],
        "a3": [
          "ST-F-014",
          "ST-F-015",
          "ST-F-016",
          "ST-F-017",
          "ST-F-018",
          "ST-F-033",
          "ST-F-035",
        ],
        "a4": [
          "ST-F-018",
          "ST-F-019",
          "ST-F-020",
          "ST-F-021",
          "ST-F-022",
          "ST-F-023",
          "ST-F-024",
          "ST-F-025",
          "ST-F-036",
        ],
        "a5": [
          "ST-F-009",
          "ST-F-015",
          "ST-F-016",
          "ST-F-017",
          "ST-F-022",
          "ST-F-026",
          "ST-F-027",
          "ST-F-028",
          "ST-F-029",
          "ST-F-030",
          "ST-F-031",
          "ST-F-032",
          "ST-F-033",
          "ST-F-042",
        ],
      }
    `);
  });
});

// The fixture table: at least 10 written questions and the exact variable sets the PROPOSED table gives.
const FIXTURES: readonly [string, readonly string[]][] = [
  ["Do levees make floods worse downstream?", ["levees"]],
  ["What do people do in a flood?", []],
  ["Does more rain always make a bigger flood?", ["rain-amount"]],
  ["Does a longer storm flood more land?", ["rain-amount", "storm-length"]],
  ["How long does it have to rain before the river floods?", ["rain-amount", "storm-length"]],
  ["Does wet ground make floods bigger?", ["starting-water-level"]],
  ["What happens when the water table is high?", ["starting-water-level"]],
  ["Why does the city flood more than the farms did in the past?", ["time-period"]],
  ["Will Silver City flood more in the future?", ["time-period"]],
  ["How do roofs and pavement change where the water goes?", ["time-period"]],
  ["Can a wall protect the houses near the river?", ["levees"]],
  ["What is a 100-year flood?", []],
  ["Where does the water go?", []],
  ["If the soil is soaked and it rains for days, what happens?", ["rain-amount", "storm-length", "starting-water-level"]],
  ["Do LEVEES help when storms last a long time?", ["rain-amount", "storm-length", "levees"]],
  ["Does draining the river help?", []],
];

// Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item OX3 keyword table: "approved
// as drafted"): the table's status is APPROVED (was PROPOSED); the stems and the fixtures below are unchanged.
describe("written questions: the keyword table (APPROVED)", () => {
  it("is APPROVED and names exactly the starter vocabulary", () => {
    expect(FLOOD_QUESTION_VARIABLES.status).toBe("APPROVED");
    expect(FLOOD_QUESTION_VARIABLES.variables.map((v) => v.variable)).toEqual([...FLOOD_FADE_VARIABLES]);
  });
  it.each(FIXTURES)("%s", (text, want) => {
    expect(questionVariables(text)).toEqual(want);
    expect(relevanceVariables(written(text))).toEqual(want);
  });
  it("splits at non-letters, matches word beginnings only, and multi-word stems consecutively", () => {
    expect(questionWordsOf("Rain-fall, in 100 years!")).toEqual(["rain", "fall", "in", "100", "years"]);
    expect(stemMatches(["rainfall"], "rain")).toBe(true);
    expect(stemMatches(["drain"], "rain")).toBe(false);
    expect(stemMatches(["the", "water", "table"], "water table")).toBe(true);
    expect(stemMatches(["water", "the", "table"], "water table")).toBe(false);
    expect(stemMatches(["water"], "water table")).toBe(false);
  });
});

describe("written questions: relevant claims", () => {
  it("are the claim map's claims whose causes meet the set", () => {
    const levees = FLOOD_CLAIM_MAP.claims.filter((c) => c.causes.includes("levees")).map((c) => c.id).sort();
    expect(relevantClaims(written("Do levees make floods worse downstream?"))).toEqual(levees);
    expect(levees).toEqual(["ST-F-019", "ST-F-020", "ST-F-021", "ST-F-023", "ST-F-029", "ST-F-030", "ST-F-036"]);
    expect(claimsOfVariables(["storm-length"])).toEqual(["ST-F-006", "ST-F-008", "ST-F-009", "ST-F-032", "ST-F-042"]);
  });
  it("the chips the student confirmed replace the table's reading; an empty confirmation is the student's none", () => {
    expect(relevanceVariables(written("Does more rain always make a bigger flood?", ["levees"]))).toEqual(["levees"]);
    expect(relevantClaims(written("Does more rain always make a bigger flood?", []))).toBeNull();
  });
  it("an empty set gives null (the caller's fallback to today's behaviour)", () => {
    expect(relevantClaims(null)).toBeNull();
    expect(relevantClaims(written("What do people do in a flood?"))).toBeNull();
    expect(relevantClaims({ source: "activity", activity: "a2", text: null })).toBeNull();
  });
});

// ---- Widening by the student's own claims (synthetic entries) -------------------------------------------------------------

describe("the student's own claims attached to the question widen the set", () => {
  it("a written question naming nothing, with an attached starter claim about levees, gives the levees claims", () => {
    const entries = [
      { seq: 1, at: 1, rung: "open", kind: "question-set", source: "written", activity: null, text: "What do people do in a flood?" },
      { seq: 2, at: 2, rung: "open", kind: "thinking", box: "think", text: "x", claim: "claim-1", form: "claim", starter: { variable: "levees", outcome: "flooded-area", direction: "decrease" } },
      { seq: 3, at: 3, rung: "open", kind: "claim-attached", claim: "claim-1", target: "question", thinkingSeq: 2, runs: [9], items: [] },
    ] as unknown as EvidenceEntry[];
    expect(ownClaimVariables(entries, "open")).toEqual(["levees"]);
    expect(openRelevance(entries, "open")).toEqual(claimsOfVariables(["levees"]).sort());
    // Detached: the set is empty again.
    const detached = [...entries, { seq: 4, at: 4, rung: "open", kind: "claim-detached", claim: "claim-1", target: "question", thinkingSeq: 2, runs: [9], items: [] }] as unknown as EvidenceEntry[];
    expect(openRelevance(detached, "open")).toBeNull();
  });
  it("a chosen question gains the claims of the student's attached variables; an unattached or hand-edited claim adds nothing", () => {
    const base = [
      { seq: 1, at: 1, rung: "open", kind: "question-set", source: "chosen", activity: "a1", text: null },
      { seq: 2, at: 2, rung: "open", kind: "thinking", box: "think", text: "x", claim: "claim-1", form: "claim", starter: { variable: "levees", outcome: "flooded-area", direction: "decrease" } },
      { seq: 3, at: 3, rung: "open", kind: "thinking", box: "think", text: "y", claim: "claim-2", form: "claim", starter: { variable: "rain-amount", outcome: "flooded-area", direction: "increase" } },
      { seq: 4, at: 4, rung: "open", kind: "claim-attached", claim: "claim-1", target: "question", thinkingSeq: 2, runs: [9], items: [] },
    ] as unknown as EvidenceEntry[];
    const want = [...new Set([...activityStatements("a1"), ...claimsOfVariables(["levees"])])].sort();
    expect(openRelevance(base, "open")).toEqual(want);
    // A hand edit of claim-1 dropped its starter (its latest version has none): FD1's reading gives nothing.
    const edited = [...base, { seq: 5, at: 5, rung: "open", kind: "thinking", box: "think", text: "edited", claim: "claim-1", form: "claim" }] as unknown as EvidenceEntry[];
    expect(ownClaimVariables(edited, "open")).toEqual([]);
    expect(openRelevance(edited, "open")).toEqual(activityStatements("a1").sort());
  });
  it("claims attached on an activity page do not widen the open page's set", () => {
    const entries = [
      { seq: 1, at: 1, rung: "a4p5", kind: "thinking", box: "think", text: "x", claim: "claim-1", form: "claim", starter: { variable: "levees", outcome: "flooded-area", direction: "decrease" } },
      { seq: 2, at: 2, rung: "a4p5", kind: "claim-attached", claim: "claim-1", target: "question", thinkingSeq: 1, runs: [9], items: [] },
    ] as unknown as EvidenceEntry[];
    expect(ownClaimVariables(entries, "open")).toEqual([]);
    expect(openRelevance(entries, "open")).toBeNull();
  });
  it("attachedHere reads exactly as CL1's folds (claimsOf's page, attachedTo the question)", () => {
    const entries = [
      { seq: 1, at: 1, rung: "a4p5", kind: "thinking", box: "think", text: "a", claim: "claim-1", form: "claim" },
      { seq: 2, at: 2, rung: "open", kind: "thinking", box: "think", text: "b", claim: "claim-2", form: "claim" },
      { seq: 3, at: 3, rung: "open", kind: "thinking", box: "think", text: "c", claim: "claim-3", form: "claim" },
      { seq: 4, at: 4, rung: "open", kind: "thinking", box: "think", text: "a2", claim: "claim-1", form: "claim" },
      { seq: 5, at: 5, rung: "a4p5", kind: "claim-attached", claim: "claim-1", target: "question", thinkingSeq: 4, runs: [9], items: [] },
      { seq: 6, at: 6, rung: "open", kind: "claim-attached", claim: "claim-3", target: "question", thinkingSeq: 3, runs: [9], items: [] },
      { seq: 7, at: 7, rung: "open", kind: "claim-attached", claim: "claim-2", target: "question", thinkingSeq: 2, runs: [9], items: [] },
      { seq: 8, at: 8, rung: "open", kind: "claim-attached", claim: "claim-2", target: "subq-1", thinkingSeq: 2, runs: [9], items: [] },
      { seq: 9, at: 9, rung: "open", kind: "claim-detached", claim: "claim-3", target: "question", thinkingSeq: 3, runs: [9], items: [] },
      { seq: 10, at: 10, rung: "open", kind: "claim-attached", claim: "claim-3", target: "question", thinkingSeq: 3, runs: [9], items: [] },
    ] as unknown as EvidenceEntry[];
    for (const page of ["open", "a4p5"]) {
      const here = new Set(claimsOf(entries).filter((c) => c.page === page).map((c) => c.claim));
      expect(attachedHere(entries, page), page).toEqual(attachedTo(entries, QUESTION_TARGET).filter((c) => here.has(c)));
    }
    expect(attachedHere(entries, "open")).toEqual(["claim-2", "claim-3"]);
    expect(attachedHere(entries, "a4p5")).toEqual(["claim-1"]);
  });
});
