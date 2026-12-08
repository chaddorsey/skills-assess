// Plan 016, unit L8 (6b.3 L8 done-when: "each new row fires exactly on the synthetic entries its test lists and on
// nothing in fixtures/flooding-model"): the Lab situations rows on the guided Lab pages (./lab-situations.ts), over
// SYNTHETIC Lab records written here (every value invented; the reads have the shape contracts LabTimeCourseEntry gives
// and the thresholds of LAB_SEEN_ENOUGH_RULES), and the recorded picks they make (fixtures/claims-map/proposals/
// lab-situations.json) held to the Lab's claims part by claims/pick.ts (the moment check for a card, checkPick for a tour).
import { readFileSync } from "node:fs";
import { LAB_PICK_MOVES, LAB_RULE_MOVES, MOVES, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { labFace } from "../curricula/geo-flood-678/lab";
import { LAB_SITUATION_ROWS } from "../curricula/geo-flood-678/situations";
import { parseRecordedFile } from "../engine/external/recorded";
import { createValidator } from "../actions/validate";
import { labAdapter } from "../sims/lab/adapter";
import { checkLabCandidate, deriveLabCandidates, labProposalOf, type LabCandidate } from "./lab-situations";
import { CLAIMS_DIR, loadedFixtures } from "./load.testkit";

const LOW = "state/low-res/water-table-low.json";
const HIGH = "state/low-res/water-table-high.json";
const PERM = "state/low-res/permeability.json";
const stamp = { causeSeq: null, assistance: "unaided", supportSeq: null } as const;

// Entries with seqs 1, 2, ... on `page` (a session, then the page's rung entry, then `drafts`).
function record(page: string, drafts: readonly Record<string, unknown>[]): EvidenceEntry[] {
  const out: EvidenceEntry[] = [
    { seq: 1, at: 1796700000001, rung: null, kind: "session", sessionId: "lab-situations-test", persisted: false, sim: "lab" } as unknown as EvidenceEntry,
    { seq: 2, at: 1796700000002, rung: page, kind: "rung", enteredRung: page } as unknown as EvidenceEntry,
  ];
  for (const d of drafts) out.push({ seq: out.length + 1, at: 1796700000001 + out.length, rung: page, ...d } as unknown as EvidenceEntry);
  return out;
}
const ev = (name: string, data: unknown = null) => ({ kind: "student-event", name, data, actor: "student", ...stamp });
const wt = (endedSeq: number, readAt: string, template: string, standing: number) => ({
  kind: "time-course", sim: "lab", actor: "activity", endedSeq, readAt,
  ticks: 1000, template, bankColumns: 253, saturatedBankColumns: standing + 3, standingBankColumns: standing, riverTopY: -21, farmStanding: null, pavementStanding: null,
});
const perm = (endedSeq: number, readAt: string, farm: number, pavement: number) => ({
  kind: "time-course", sim: "lab", actor: "activity", endedSeq, readAt,
  ticks: 300, template: PERM, bankColumns: null, saturatedBankColumns: null, standingBankColumns: null, riverTopY: null, farmStanding: farm, pavementStanding: pavement,
});
const answer = (statementId: string) => ({ kind: "statement", statementId, posedSeq: 3, response: "wonder", evidence: [], prediction: null, assistance: "unaided", supportSeq: null });

// a2p5: a Low span stopped, read, then Reset (seq 6, the Starting Water Level menu never used: R-lab-tour); the menu set
// to High (7, which reloads the model: 8, no span open); a High span whose moment read holds (10: R-lab-card ST-F-034);
// stopped, read, Reset (13: nothing, the menu was used and ST-F-034 has its moment).
const A2P5 = (): EvidenceEntry[] =>
  record("a2p5", [
    ev("StartedModel", { rainProbability: 0.5, template: LOW }), // 3
    ev("StoppedModel", { rainProbability: 0.5, template: LOW }), // 4
    wt(4, "pause", LOW, 0), // 5
    ev("ReloadedModel", { rainProbability: 0.5, template: LOW }), // 6
    ev("PulldownChanged", { id: "templatePulldown", selected: "High", value: HIGH }), // 7
    ev("ReloadedModel", { rainProbability: 0.5, template: HIGH }), // 8
    ev("StartedModel", { rainProbability: 0.5, template: HIGH }), // 9
    wt(9, "moment", HIGH, 4), // 10
    ev("StoppedModel", { rainProbability: 0.5, template: HIGH }), // 11
    wt(11, "pause", HIGH, 6), // 12
    ev("ReloadedModel", { rainProbability: 0.5, template: HIGH }), // 13
  ]);

// a3p2: one span whose moment read holds (5: R-lab-card ST-F-035), then Reset (6: nothing, the page's only claim needs
// model-view, whose use the record cannot show).
const A3P2 = (): EvidenceEntry[] =>
  record("a3p2", [
    ev("StartedModel", { rainProbability: 0.5, template: PERM }), // 3
    ev("SliderChanged", { id: "rainSlider", endVal: 0.8 }), // 4
    perm(3, "moment", 3, 10), // 5
    ev("ReloadedModel", { rainProbability: 0.8, template: PERM }), // 6
  ]);

const brief = (c: LabCandidate) => [c.row, c.triggerSeq, c.page, c.claim, c.move, c.points];

describe("the Lab face's situations rows (plan 016, unit L8)", () => {
  // Unit G4 (owner, 2026-12-08, "Rows yes"; docs/completion/019-G4.md; was: "…every row is PROPOSED…" and both rows "PROPOSED").
  it("the Lab face names the rows, flood's parameters and the companion rows; every row is APPROVED; ruleMoves are the Lab's widened moves", () => {
    expect(labFace.situations!.rows).toBe(LAB_SITUATION_ROWS);
    expect(LAB_SITUATION_ROWS.map((r) => [r.id, r.move, r.status])).toEqual([
      ["R-lab-card", "pose:flood-card", "APPROVED"],
      ["R-lab-tour", "tour:affordance", "APPROVED"],
    ]);
    expect(labFace.claims!.ruleMoves).toBe(LAB_RULE_MOVES);
    // The widened moves are kept out of MOVES (every menu and snapshot schema keeps its bytes).
    for (const m of LAB_PICK_MOVES) expect(MOVES.includes(m)).toBe(false);
  });

  it("a2p5: R-lab-tour at the Reset of seq 6 (starting-water-level, for ST-F-010), R-lab-card at the moment read of seq 10 (ST-F-034); nothing else", () => {
    expect(deriveLabCandidates(A2P5()).map(brief)).toEqual([
      ["R-lab-tour", 6, "a2p5", "ST-F-010", "tour:affordance", ["starting-water-level"]],
      ["R-lab-card", 10, "a2p5", "ST-F-034", "pose:flood-card", []],
      // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was ST-F-034's card only): ST-F-044 shares ST-F-034's moment (water-table-at-surface), so its card is
      // raised at the same read.
      ["R-lab-card", 10, "a2p5", "ST-F-044", "pose:flood-card", []],
    ]);
  });

  it("a3p2: R-lab-card at the moment read of seq 5 (ST-F-035); the Reset raises no tour", () => {
    expect(deriveLabCandidates(A3P2()).map(brief)).toEqual([["R-lab-card", 5, "a3p2", "ST-F-035", "pose:flood-card", []]]);
  });

  it("an earlier answer to the claim's statement suppresses the card; a menu change before the first Reset suppresses the tour", () => {
    const answered = record("a3p2", [ev("StartedModel", { rainProbability: 0.5, template: PERM }), answer("ST-F-035"), perm(3, "moment", 3, 10)]);
    expect(deriveLabCandidates(answered)).toEqual([]);
    const used = record("a2p5", [ev("PulldownChanged", { id: "templatePulldown", selected: "Low", value: LOW }), ev("StartedModel", { rainProbability: 0.5, template: LOW }), ev("ReloadedModel", { rainProbability: 0.5, template: LOW })]);
    expect(deriveLabCandidates(used)).toEqual([]);
  });

  it("one candidate per row and claim or affordance per visit: a second Reset in the visit raises nothing; a new visit raises the tour again", () => {
    const span = [ev("StartedModel", { rainProbability: 0.5, template: LOW }), ev("ReloadedModel", { rainProbability: 0.5, template: LOW })];
    const twice = record("a2p5", [...span, ...span]);
    expect(deriveLabCandidates(twice).map((c) => [c.row, c.triggerSeq])).toEqual([["R-lab-tour", 4]]);
    const revisit = record("a2p5", [...span, { kind: "rung", enteredRung: "a2p5" }, ...span]);
    expect(deriveLabCandidates(revisit).map((c) => [c.row, c.triggerSeq])).toEqual([["R-lab-tour", 4], ["R-lab-tour", 7]]);
  });

  it("fires on nothing in fixtures/flooding-model (every flood record the claims fixtures load)", () => {
    const flood = loadedFixtures().filter((f) => f.sim === "flooding-model");
    expect(flood.length).toBeGreaterThan(5);
    for (const f of flood) expect([f.name, deriveLabCandidates(f.entries())]).toEqual([f.name, []]);
  });
});

describe("the recorded picks of the Lab rows (fixtures/claims-map/proposals/lab-situations.json)", () => {
  const file = JSON.parse(readFileSync(new URL("proposals/lab-situations.json", CLAIMS_DIR), "utf8"));
  const candidates = [...deriveLabCandidates(A2P5()), ...deriveLabCandidates(A3P2())];

  it("the file is a valid recorded file over the rows' triggers, and holds exactly the picks the rows make, in order", () => {
    const parsed = parseRecordedFile(file, ["lab-seen-enough", "lab-span-closed"]);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.items.map((i) => i.proposal)).toEqual(JSON.parse(JSON.stringify(candidates.map((c) => labProposalOf(c)))));
    expect(parsed.items.map((i) => i.when)).toEqual(candidates.map((c) => (c.row === "R-lab-card" ? "lab-seen-enough" : "lab-span-closed")));
  });

  it("each pick passes its check against the Lab's claims part at its trigger (channel rule), and every action validates against the Lab's vocabulary", () => {
    // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was [A2P5(), A2P5(), A3P2()]): + one A2P5 for ST-F-044's card.
    const records = [A2P5(), A2P5(), A2P5(), A3P2()];
    const validator = createValidator(labAdapter.vocabulary);
    candidates.forEach((c, i) => {
      expect([c.row, c.claim, checkLabCandidate(records[i]!, c)]).toEqual([c.row, c.claim, { ok: true, pick: labProposalOf(c).pick }]);
      const p = labProposalOf(c);
      if ("actions" in p) for (const a of p.actions) expect(validator.validateAction(a), JSON.stringify(a)).toEqual({ ok: true, value: a });
    });
  });

  it("with the Lab ladder, the tour row is carried as ladder:lab-starting-water-level at rung 1 and passes checkPick", () => {
    const tour = deriveLabCandidates(A2P5())[0]!;
    const p = labProposalOf(tour, { ladder: true });
    expect(p).toEqual({ pick: { claim: "ST-F-010", move: "ladder:lab-starting-water-level" }, intent: { name: "notice", target: "lab-starting-water-level", rung: 1 } });
    expect(checkLabCandidate(A2P5(), tour, p)).toEqual({ ok: true, pick: p.pick });
  });

  it("a card pick at the moment is refused for another claim (the moment's claim only), with checkPick's codes", () => {
    const card = deriveLabCandidates(A2P5())[1]!;
    const r = checkLabCandidate(A2P5(), card, { pick: { claim: "ST-F-010", move: "pose:flood-card" }, intent: { name: "compare", target: "ST-F-010", rung: 6 } });
    expect(r).toMatchObject({ ok: false, code: "pick-not-within-reach" });
  });
});
