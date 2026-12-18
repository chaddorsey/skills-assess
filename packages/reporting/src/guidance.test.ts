// Plan 033, unit F2: the research join (guidance.ts), on synthetic journals with a zero-exposure, a one-exposure and a
// many-exposure opportunity. Joined by explicit ids and seqs only.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, JournalRow } from "@hazbot/contracts";
import { joinGuidance } from "./guidance";

const cut = (throughSeq: number, j: number) => ({ throughSeq, throughJournalIndex: j, uiRevision: "ui-1" });
let j = 0;
const row = (opportunityId: string, atSeq: number, payload: JournalRow["payload"], ids: Partial<Pick<JournalRow, "decisionId" | "episodeId" | "exchangeId">> = {}): JournalRow => ({ schema: "interaction.v1", generation: "gen-1", visit: "visit-1", j: j++, atSeq, elapsedMs: atSeq * 10, eventId: `e-${j}`, opportunityId, ...ids, payload });
const decision = (opp: string, atSeq: number, source: "local" | "partner", code: string, passive = false): JournalRow =>
  row(opp, atSeq, { type: "decision", source, code: code as never, passive, legal: [], offered: [], omitted: [], nto: null, cutoff: cut(atSeq, j - 1) }, { decisionId: `${opp}.${source}` });
const delivery = (opp: string, atSeq: number, episodeId: string, realization: string, render: "confirmed" | "unknown" | "absent", step: string | null = null): JournalRow =>
  row(opp, atSeq, { type: "delivery", realization, presenter: "tutor", target: null, render, step, nativeSeq: null }, { episodeId });

function journal(): JournalRow[] {
  j = 0;
  return [
    // ZERO exposures: a boundary where the local selector waited.
    row("opp-zero", 4, { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(4, -1) }),
    row("opp-zero", 4, { type: "eligibility", eligible: true, exclusions: [], budgetLeft: 3 }),
    row("opp-zero", 4, { type: "ownership", mode: "local", owner: "local", displayOwner: "local", transport: "none" }),
    decision("opp-zero", 4, "local", "wait:goal-uncertain"),
    // ONE exposure: a local glance, render unknown, closed when the student acted.
    row("opp-one", 9, { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(9, 3) }),
    row("opp-one", 9, { type: "detected", rule: "inspect", binding: "B-W-inspect-a2p3", shape: "overlooking-available-evidence", focus: "run:9", basis: [8, 9], confidence: "confirmed", competing: null, progressKey: "inspect/run:9/drought", missing: [] }),
    row("opp-one", 9, { type: "eligibility", eligible: true, exclusions: [], budgetLeft: 3 }),
    row("opp-one", 9, { type: "ownership", mode: "local", owner: "local", displayOwner: "local", transport: "none" }),
    decision("opp-one", 9, "local", "pick:glance-graph-tab"),
    row("opp-one", 9, { type: "reservation", held: true, reason: null }),
    delivery("opp-one", 10, "ep-one", "glance-graph-tab", "unknown"),
    row("opp-one", 12, { type: "learner", actor: "student", relation: "on-target", seq: 12, what: "ChartTabShown" }),
    row("opp-one", 12, { type: "closure", cause: "student-acted" }, { episodeId: "ep-one" }),
    // MANY exposures: a partner reply with a message and a two-step tour; the second step was not shown.
    row("opp-many", 20, { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(20, 12) }),
    row("opp-many", 20, { type: "eligibility", eligible: true, exclusions: [], budgetLeft: 2 }),
    row("opp-many", 20, { type: "ownership", mode: "partner", owner: "partner", displayOwner: "partner", transport: "recorded" }),
    decision("opp-many", 20, "partner", "route:partner"),
    decision("opp-many", 20, "local", "wait:goal-optimization", true),
    row("opp-many", 20, { type: "exchange", attempt: 1, outcome: "pending", reason: null, fingerprint: "fp-1", sentAtMs: 0, receivedAtMs: null, requestToDisplayMs: null, requestToTerminalMs: null }, { exchangeId: "x-1" }),
    row("opp-many", 20, { type: "reservation", held: true, reason: null }),
    delivery("opp-many", 20, "ep-many", "partner:message", "confirmed"),
    delivery("opp-many", 20, "ep-many", "partner:tour", "confirmed", "step-1"),
    delivery("opp-many", 21, "ep-many", "partner:tour", "absent", "step-2"),
    row("opp-many", 21, { type: "exchange", attempt: 1, outcome: "reply", reason: "useful_intervention", fingerprint: "fp-1", sentAtMs: 0, receivedAtMs: 900, requestToDisplayMs: 900, requestToTerminalMs: 5000 }, { exchangeId: "x-1" }),
    // A partner-owned opportunity the partner answered with silence: routed, never exposed.
    row("opp-silent", 30, { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(30, 23) }),
    row("opp-silent", 30, { type: "eligibility", eligible: true, exclusions: [], budgetLeft: 1 }),
    row("opp-silent", 30, { type: "ownership", mode: "partner", owner: "partner", displayOwner: "partner", transport: "recorded" }),
    decision("opp-silent", 30, "partner", "route:partner"),
    row("opp-silent", 30, { type: "exchange", attempt: 1, outcome: "no-reply", reason: "no_intervention_needed", fingerprint: "fp-2", sentAtMs: 0, receivedAtMs: 700, requestToDisplayMs: null, requestToTerminalMs: 700 }, { exchangeId: "x-2" }),
    decision("opp-silent", 30, "partner", "partner:no-reply"),
  ];
}
const claim = (seq: number): EvidenceEntry => ({ seq, at: seq, rung: "a2p3", kind: "thinking", box: "think", version: 1, previousSeq: null, text: "", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-1", form: "claim", assistance: "unaided", supportSeq: null }) as unknown as EvidenceEntry;

describe("the guidance join", () => {
  const t = joinGuidance(journal(), [claim(6), claim(15), claim(40)]);

  it("a zero-exposure opportunity is a row like any other, with how far it got and why", () => {
    const zero = t.opportunities.find((o) => o.opportunityId === "opp-zero")!;
    expect(zero).toMatchObject({ reached: "boundary", exposures: 0, owner: "local", eligible: true, boundary: "run-end", boundarySeq: 4, rule: null });
    expect(t.decisions.filter((d) => d.opportunityId === "opp-zero").map((d) => d.code)).toEqual(["wait:goal-uncertain"]);
    const silent = t.opportunities.find((o) => o.opportunityId === "opp-silent")!;
    expect(silent).toMatchObject({ reached: "routed", exposures: 0 });
    expect(t.exchanges.find((x) => x.exchangeId === "x-2")).toMatchObject({ outcome: "no-reply", requestToDisplayMs: null, requestToTerminalMs: 700 });
  });

  it("a one-exposure opportunity: its exposure, its closure and the learner's own act, linked by id", () => {
    expect(t.opportunities.find((o) => o.opportunityId === "opp-one")).toMatchObject({ reached: "exposed", exposures: 1, rule: "inspect", focus: "run:9" });
    expect(t.exposures.filter((x) => x.opportunityId === "opp-one")).toEqual([{ opportunityId: "opp-one", episodeId: "ep-one", j: 10, atSeq: 10, realization: "glance-graph-tab", presenter: "tutor", step: null, render: "unknown", closure: "student-acted" }]);
    expect(t.learner).toEqual([{ opportunityId: "opp-one", seq: 12, relation: "on-target", what: "ChartTabShown" }]);
  });

  it("a many-exposure opportunity: each component is its own exposure; a step known not shown is not one", () => {
    const many = t.opportunities.find((o) => o.opportunityId === "opp-many")!;
    expect(many).toMatchObject({ reached: "exposed", exposures: 2, owner: "partner" });
    expect(t.exposures.filter((x) => x.opportunityId === "opp-many").map((x) => [x.realization, x.step, x.render])).toEqual([["partner:message", null, "confirmed"], ["partner:tour", "step-1", "confirmed"], ["partner:tour", "step-2", "absent"]]);
    expect(t.exchanges.find((x) => x.exchangeId === "x-1")).toMatchObject({ attempts: 1, outcome: "reply", requestToDisplayMs: 900, requestToTerminalMs: 5000 });
    // The local selector's passive comparison is kept, and marked passive.
    expect(t.decisions.filter((d) => d.opportunityId === "opp-many").map((d) => [d.source, d.code, d.passive])).toEqual([["partner", "route:partner", false], ["local", "wait:goal-optimization", true]]);
  });

  it("a later artifact is linked to every exposure before it, by seq; no single one is credited", () => {
    expect(t.artifacts.map((a) => [a.seq, a.interveningExposures])).toEqual([
      [6, []],
      [15, ["ep-one/glance-graph-tab"]],
      [40, ["ep-one/glance-graph-tab", "ep-many/partner:message", "ep-many/partner:tour"]],
    ]);
  });

  it("the funnel's denominator is opportunities, not messages", () => {
    expect(t.funnel).toEqual({ opportunities: 4, eligible: 4, decidedToAct: 3, routed: 2, reserved: 2, exposed: 2, unknownRender: 1 });
  });

  it("is pure: the same inputs give equal tables, and an empty journal gives empty ones", () => {
    expect(joinGuidance(journal(), [claim(6)])).toEqual(joinGuidance(journal(), [claim(6)]));
    expect(joinGuidance([], []).funnel.opportunities).toBe(0);
  });
});

// Plan 033, unit Q1: a question put through the owl, in the opportunity table.
describe("questions in the join (plan 033, unit Q1)", () => {
  const ask = (opp: string, atSeq: number, id: string): JournalRow[] => [
    row(opp, atSeq, { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(atSeq, j - 1) }),
    decision(opp, atSeq, "local", `pick:ask-owl-${id}`),
  ];
  const shown = (opp: string, atSeq: number, id: string): JournalRow =>
    row(opp, atSeq, { type: "delivery", realization: `ask-owl-${id}`, presenter: "sibling", target: "owl-card", render: "unknown", step: null, nativeSeq: atSeq }, { episodeId: `${opp}.ep` });
  const closed = (opp: string, atSeq: number, cause: "student-acted" | "declined"): JournalRow => row(opp, atSeq, { type: "closure", cause }, { episodeId: `${opp}.ep` });

  it("lists the question id and whether a response arrived, per opportunity; never the words", () => {
    j = 0;
    const journal: JournalRow[] = [
      ...ask("opp-a", 10, "q-w-a2p3-difference"),
      row("opp-a", 11, { type: "reservation", held: true, reason: null }),
      shown("opp-a", 12, "q-w-a2p3-difference"),
      row("opp-a", 14, { type: "learner", actor: "student", relation: "on-target", seq: 14, what: "owl-response" }),
      closed("opp-a", 14, "student-acted"),
      ...ask("opp-b", 20, "q-w-a2p3-moisture"),
      row("opp-b", 21, { type: "reservation", held: true, reason: null }),
      shown("opp-b", 22, "q-w-a2p3-moisture"),
      closed("opp-b", 25, "declined"),
      ...ask("opp-c", 30, "q-f-a2p1-together"),
      row("opp-c", 31, { type: "reservation", held: true, reason: null }),
      shown("opp-c", 32, "q-f-a2p1-together"),
      ...ask("opp-d", 40, "q-f-a2p1-combinations"),
      row("opp-e", 50, { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(50, j - 1) }),
      decision("opp-e", 50, "local", "pick:glance-graph-tab"),
    ];
    const t = joinGuidance(journal, []);
    expect(t.opportunities.map((o) => [o.opportunityId, o.question, o.response])).toEqual([
      ["opp-a", "q-w-a2p3-difference", "answered"],
      ["opp-b", "q-w-a2p3-moisture", "declined"],
      ["opp-c", "q-f-a2p1-together", "asked"],
      ["opp-d", "q-f-a2p1-combinations", "none"],
      ["opp-e", null, null],
    ]);
    expect(t.learner.filter((l) => l.what === "owl-response")).toEqual([{ opportunityId: "opp-a", seq: 14, relation: "on-target", what: "owl-response" }]);
  });
});

// Plan 033, NTO as measurement: offered, chosen and observed acts, kept apart.
describe("tutoring acts in the join (NTO as measurement)", () => {
  const picked = (opp: string, atSeq: number, move: string, nto: string | null, offered: [string, string | null][], source: "local" | "partner" = "local"): JournalRow[] => [
    row(opp, atSeq, { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(atSeq, j - 1) }),
    row(opp, atSeq, { type: "decision", source, code: `pick:${move}` as never, passive: false, legal: [], offered: offered.map((o) => o[0]), omitted: [], nto, ...(offered.some((o) => o[1] !== null) ? { offeredNto: offered.map((o) => o[1]) } : {}), cutoff: cut(atSeq, j - 1) }, { decisionId: `${opp}.${source}` }),
  ];
  const said = (opp: string, atSeq: number, realization: string): JournalRow => row(opp, atSeq, { type: "delivery", realization, presenter: "sibling", target: "owl-card", render: "unknown", step: null, nativeSeq: atSeq }, { episodeId: `${opp}.ep` });
  const read = (opp: string, atSeq: number, source: string, codes: string[], status: "supported" | "provisional" | "unresolved"): JournalRow =>
    row(opp, atSeq, { type: "interpretation", source, rubric: "nto.v1", status, effectiveCutoff: cut(atSeq, j - 1), supersedes: null, codes }, { episodeId: `${opp}.ep` });

  it("lists what was offered, what was chosen and by whom, and what each coder observed; `enacted` compares intention with observation", () => {
    j = 0;
    const menu: [string, string | null][] = [["wait", null], ["glance-graph-tab", null], ["ask-owl-q1", "PROMPTING_SELF_EXPLANATION"]];
    const journal: JournalRow[] = [
      // Intended and observed agree.
      ...picked("opp-a", 10, "ask-owl-q1", "PROMPTING_SELF_EXPLANATION", menu),
      said("opp-a", 11, "ask-owl-q1"),
      read("opp-a", 12, "human-r1", ["PROMPTING_SELF_EXPLANATION"], "supported"),
      // A partner's reply read as something else: two clauses, neither the intended act.
      ...picked("opp-b", 20, "ask-owl-q1", "PROMPTING_SELF_EXPLANATION", menu, "partner"),
      said("opp-b", 21, "partner-message"),
      read("opp-b", 22, "human-r1", ["REVOICING", "GIVING_HINT"], "provisional"),
      // Chosen, with an intended act, not read yet.
      ...picked("opp-c", 30, "ask-owl-q1", "PROMPTING_SELF_EXPLANATION", menu),
      // The readers disagree: nothing is concluded.
      ...picked("opp-d", 40, "ask-owl-q1", "PROMPTING_SELF_EXPLANATION", menu),
      said("opp-d", 41, "ask-owl-q1"),
      read("opp-d", 42, "human-r1", ["PROMPTING_NEXT_STEP"], "unresolved"),
      // A wordless pick from a menu that offered a worded move: the gesture has no act; the offer is still recorded.
      ...picked("opp-e", 50, "glance-graph-tab", null, menu),
      // Nothing with a code anywhere: no acts row at all.
      ...picked("opp-f", 60, "glance-graph-tab", null, [["wait", null], ["glance-graph-tab", null]]),
    ];
    const t = joinGuidance(journal, []);
    expect(t.acts.map((a) => [a.opportunityId, a.chosen?.move ?? null, a.chosen?.nto ?? null, a.chosen?.by ?? null, a.enacted])).toEqual([
      ["opp-a", "ask-owl-q1", "PROMPTING_SELF_EXPLANATION", "local", true],
      ["opp-b", "ask-owl-q1", "PROMPTING_SELF_EXPLANATION", "partner", false],
      ["opp-c", "ask-owl-q1", "PROMPTING_SELF_EXPLANATION", "local", null],
      ["opp-d", "ask-owl-q1", "PROMPTING_SELF_EXPLANATION", "local", null],
      ["opp-e", "glance-graph-tab", null, "local", null],
    ]);
    expect(t.acts[0]!.offered).toEqual([{ move: "wait", nto: null }, { move: "glance-graph-tab", nto: null }, { move: "ask-owl-q1", nto: "PROMPTING_SELF_EXPLANATION" }]);
    expect(t.acts[1]!.observed).toEqual([{ episodeId: "opp-b.ep", source: "human-r1", status: "provisional", codes: ["REVOICING", "GIVING_HINT"] }]);
    expect(t.acts[2]!.observed).toEqual([]);
    expect(t.acts.some((a) => a.opportunityId === "opp-f")).toBe(false);
  });

  it("a journal written before acts were recorded joins as before, with no acts rows", () => {
    j = 0;
    const t = joinGuidance([row("opp-old", 5, { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(5, j - 1) }), decision("opp-old", 5, "local", "pick:glance-graph-tab")], []);
    expect(t.acts).toEqual([]);
    expect(t.opportunities).toHaveLength(1);
  });
});
