// Plan 016, unit L8 (6b.3 L8 done-when: "each new row fires exactly on the synthetic entries its test lists and on
// nothing in fixtures/flooding-model"): the rows the Lab brings to a page that hosts it (./companion-situations.ts),
// reading both frames, over the SYNTHETIC companion record fixtures/claims-map/companion-synthetic.jsonl (plan 016 L3)
// extended here. Machinery only: posing on the open page waits for plan 019 F5 (docs/completion/016-L8.md).
//
// The host's tiers: the real reading (claims/snapshot-part.ts buildClaimTiersPart) where the test says so; elsewhere a
// stated stand-in, because no synthetic flood record here reaches "exposed" for ST-F-011 or ST-F-014 (ST-F-011 needs
// four runs set against each other, ST-F-014 two time periods, which the open page's records here do not hold).
import { readFileSync } from "node:fs";
import type { EvidenceEntry, FloodClaimTiers } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { FLOOD_LAB_LINKS, labFace } from "../curricula/geo-flood-678/lab";
import { COMPANION_SITUATION_ROWS } from "../curricula/geo-flood-678/situations";
import { parseJsonl } from "../evidence/export";
import { COMPANION_FIXTURE } from "../evidence/frames.testkit";
import { companionSetupView, deriveCompanionCandidates, type CompanionCandidate, type CompanionSituationsOptions } from "./companion-situations";
import { loadedFixtures } from "./load.testkit";

const HIGH = "state/low-res/water-table-high.json";
const stamp = { assistance: "unaided", supportSeq: null } as const;
const fixture = (): EvidenceEntry[] => [...parseJsonl(readFileSync(COMPANION_FIXTURE, "utf8"))];
function extend(base: EvidenceEntry[], drafts: readonly Record<string, unknown>[]): EvidenceEntry[] {
  const out = [...base];
  for (const d of drafts) out.push({ seq: out.length + 1, at: 1796500001000 + out.length, rung: "open", ...d } as unknown as EvidenceEntry);
  return out;
}
const labEv = (name: string, data: unknown) => ({ kind: "student-event", name, data, frame: "lab", actor: "student", causeSeq: null, ...stamp });
const shownLab = (setup: string) => labEv("ModelShown", { from: "flooding-model", to: `lab:${setup}` });
const moment = (endedSeq: number) => ({
  kind: "time-course", sim: "lab", actor: "activity", endedSeq, readAt: "moment",
  ticks: 1050, template: HIGH, bankColumns: 253, saturatedBankColumns: 9, standingBankColumns: 4, riverTopY: -21, farmStanding: null, pavementStanding: null,
});
const savedRun = (item: string, startedSeq: number, page: string, frame?: string) => ({
  kind: "saved", item, itemKind: "run", sessionId: "companion-synthetic-1", startedSeq, pausedSeq: null, page, pieces: [], reproducible: false, reason: "test", ...stamp, ...(frame ? { frame } : {}),
});
const think = (text: string) => ({ kind: "thinking", box: "think", version: 1, previousSeq: null, text, because: "", frame: null, evidence: [], ideaSource: "own", kept: false, ...stamp });
const attach = (item: string, thinkingSeq: number) => ({ kind: "attachment", op: "attach", item, stance: "supports", thinkingSeq, ...stamp });

// Stand-in host tiers: `effect` is exposed (one piece) once the record holds the entry `fromSeq`; every other claim has
// nothing. Only the fields the rows read are given.
const row = (id: string, exposed: number) => ({ id, kind: null, stances: [], exposedDerivable: true, exposed: Array.from({ length: exposed }, () => ({})), attended: [], attested: [], mismatches: [], statedNothingBehind: [], position: { pageCanReveal: true, path: null, position: null } });
const exposedFrom = (effect: string, fromSeq: number) => (entries: readonly EvidenceEntry[], page: string): FloodClaimTiers =>
  ({ page, claims: [row(effect, entries.some((e) => e.seq === fromSeq) ? 1 : 0), row("ST-F-034", 0), row("ST-F-035", 0)] }) as unknown as FloodClaimTiers;

const OPTS: CompanionSituationsOptions = { ...FLOOD_LAB_LINKS, hostPages: floodCurriculum.companions!.pages };
const brief = (c: CompanionCandidate) => [c.row, c.triggerSeq, c.claim, c.effect, c.setup, c.move, c.points];

describe("the companion rows (plan 016, unit L8)", () => {
  // Unit G4 (owner, 2026-12-08, "Rows yes"; docs/completion/019-G4.md; was: the test name "…as `hosted`, PROPOSED…" and both rows "PROPOSED").
  it("the Lab face carries them as `hosted`, APPROVED; flood's curriculum is unchanged (its situations rows are flood's own)", () => {
    expect(labFace.situations!.hosted).toBe(COMPANION_SITUATION_ROWS);
    expect(COMPANION_SITUATION_ROWS.map((r) => [r.id, r.move, r.card, r.status])).toEqual([
      ["R-co-model-tab", "tour:model-tab", false, "APPROVED"],
      ["R-co-link", "ask:link", true, "APPROVED"],
    ]);
    expect(floodCurriculum.situations!.rows.some((r) => (r.id as string).startsWith("R-co-") || (r.id as string).startsWith("R-lab-"))).toBe(false);
  });

  it("companion-synthetic.jsonl with the real host tiers: nothing (no effect claim is exposed on the open page)", () => {
    expect(deriveCompanionCandidates(fixture(), OPTS)).toEqual([]);
  });

  it("R-co-model-tab: ST-F-011 exposed at seq 4 (the first flood run's end), nothing of ST-F-034 in either model, the town model in view: the tour of the a2p5 tab at seq 4, once", () => {
    const got = deriveCompanionCandidates(fixture(), { ...OPTS, hostTiers: exposedFrom("ST-F-011", 4) });
    expect(got.map(brief)).toEqual([["R-co-model-tab", 4, "ST-F-034", "ST-F-011", "lab:a2p5", "tour:model-tab", ["model-tab:lab:a2p5"]]]);
  });

  it("R-co-model-tab is not raised once the mechanism's setup has a Lab span, or while the Lab is in view", () => {
    // ST-F-011 exposed only from seq 16 (back to the town model after two Lab spans on a2p5): the setup has spans.
    expect(deriveCompanionCandidates(fixture(), { ...OPTS, hostTiers: exposedFrom("ST-F-011", 16) })).toEqual([]);
    // Exposed at seq 6, the Lab tab just pressed (no span yet): the Lab is in view, so no tour; at seq 7 the span opens.
    expect(deriveCompanionCandidates(fixture(), { ...OPTS, hostTiers: exposedFrom("ST-F-011", 6) })).toEqual([]);
  });

  it("R-co-model-tab for ST-F-014: the a3p2 tab, only where the page offers the a3p2 setup", () => {
    const got = deriveCompanionCandidates(fixture(), { ...OPTS, hostTiers: exposedFrom("ST-F-014", 4) });
    expect(got.map(brief)).toEqual([["R-co-model-tab", 4, "ST-F-035", "ST-F-014", "lab:a3p2", "tour:model-tab", ["model-tab:lab:a3p2"]]]);
    const a2p5Only = { ...OPTS, hostPages: { open: [{ sim: "lab", page: "a2p5" }] } };
    expect(deriveCompanionCandidates(fixture(), { ...a2p5Only, hostTiers: exposedFrom("ST-F-014", 4) })).toEqual([]);
  });

  it("R-co-link: after the fixture, the a2p5 tab (27), a High span (28) and its moment read (29): ask:link at seq 29 for ST-F-034 with ST-F-011", () => {
    const entries = extend(fixture(), [shownLab("a2p5"), labEv("StartedModel", { rainProbability: 1, template: HIGH }), moment(28)]);
    const got = deriveCompanionCandidates(entries, { ...OPTS, hostTiers: exposedFrom("ST-F-011", 4) });
    expect(got.map(brief)).toEqual([
      ["R-co-model-tab", 4, "ST-F-034", "ST-F-011", "lab:a2p5", "tour:model-tab", ["model-tab:lab:a2p5"]],
      ["R-co-link", 29, "ST-F-034", "ST-F-011", "lab:a2p5", "ask:link", []],
    ]);
    // The companion's view places the Lab's entries on the setup shown (a2p5), so its facts give the moment.
    const view = companionSetupView(entries, "lab", "lab");
    expect(view.find((e) => e.seq === 28)!.rung).toBe("a2p5");
    expect(view.find((e) => e.seq === 2)!.rung).toBe("open"); // the page's own rung entry, shared
    expect(view.some((e) => e.seq === 3)).toBe(false); // a Flood Explorer event is not in the Lab's view
  });

  it("R-co-link is not raised when a linked piece for the pair already exists, nor without the effect exposed", () => {
    const linked = extend(fixture(), [
      savedRun("lab-span-1", 7, "a2p5", "lab"), // 27
      savedRun("flood-run-1", 3, "open"), // 28
      think("full ground makes the town flood"), // 29
      attach("lab-span-1", 29), // 30
      attach("flood-run-1", 29), // 31
      shownLab("a2p5"), // 32
      labEv("StartedModel", { rainProbability: 1, template: HIGH }), // 33
      moment(33), // 34
    ]);
    expect(deriveCompanionCandidates(linked, { ...OPTS, hostTiers: exposedFrom("ST-F-011", 4) }).map((c) => c.row)).toEqual(["R-co-model-tab"]);
    const noEffect = extend(fixture(), [shownLab("a2p5"), labEv("StartedModel", { rainProbability: 1, template: HIGH }), moment(28)]);
    expect(deriveCompanionCandidates(noEffect, OPTS)).toEqual([]);
  });

  it("fires on nothing in fixtures/flooding-model (every flood record the claims fixtures load), with the real host tiers", () => {
    const flood = loadedFixtures().filter((f) => f.sim === "flooding-model");
    expect(flood.length).toBeGreaterThan(5);
    for (const f of flood) expect([f.name, deriveCompanionCandidates(f.entries(), OPTS)]).toEqual([f.name, []]);
  });
});
