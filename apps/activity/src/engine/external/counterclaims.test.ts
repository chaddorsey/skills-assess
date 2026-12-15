// Plan 031 unit M (M1; docs/completion/031-M.md): the family-neutral counterclaims (./counterclaims.ts). The counterable
// claims of each page and their counterparts are read from the REAL curriculum members and counterclaim ports
// (sims/counterclaim-ports.ts) of wildfire and Evolution Readiness, and pinned here so a change to a member shows; the
// raiser's rules (the run bears on it, no stance, never presented, poseable, once per visit) are pinned with a stand-in
// reader over a real record.
import { EVO_CLAIM_MAP, EVO_PROPOSED_STATEMENTS, EVO_TRIADS, WILDFIRE_CLAIM_MAP, WILDFIRE_STATEMENTS, WILDFIRE_TRIADS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { COUNTERCLAIM_PORTS, counterclaimPortOf } from "../../sims/counterclaim-ports";
import { counterclaimsOf, createCounterclaimRaiser, runBearsOn } from "./counterclaims";
import type { IntroClose } from "./intro-situations";

const wf = counterclaimsOf({ table: WILDFIRE_STATEMENTS, map: WILDFIRE_CLAIM_MAP, triads: WILDFIRE_TRIADS, reads: COUNTERCLAIM_PORTS["wildfire-model"]!.reads });
const er = counterclaimsOf({ table: EVO_PROPOSED_STATEMENTS, map: EVO_CLAIM_MAP, triads: EVO_TRIADS, reads: COUNTERCLAIM_PORTS["evolution-readiness"]!.reads });

describe("plan 031 M1: the ports", () => {
  it("wildfire and Evolution Readiness have one; flood (its own counterclaims) and the Lab (the owner: not the Lab) do not", () => {
    expect(Object.keys(COUNTERCLAIM_PORTS).sort()).toEqual(["evolution-readiness", "wildfire-model"]);
    expect(counterclaimPortOf({ key: "lab" })).toBeNull();
    expect(counterclaimPortOf({ key: "flooding-model" })).toBeNull();
  });
});

describe("plan 031 M1: the counterable claims, from the real members", () => {
  it("wildfire's three pages (its page order): a2p3 ST-W-003; a2p4 ST-W-008, ST-W-010; a2p5 ST-W-012..015", () => {
    expect(["a2p3", "a2p4", "a2p5"].map((p) => [p, wf.counterable(p)])).toEqual([
      ["a2p3", ["ST-W-003"]],
      ["a2p4", ["ST-W-008", "ST-W-010"]],
      ["a2p5", ["ST-W-012", "ST-W-013", "ST-W-014", "ST-W-015"]],
    ]);
    expect(wf.counterparts("ST-W-012")).toEqual(["ST-W-011"]);
    // ST-W-010, a rival of triad TR-W-03 (target ST-W-006) and the misconception side of ST-W-024.
    expect(wf.counterparts("ST-W-010")).toEqual(["ST-W-006", "ST-W-024"]);
  });

  it("Evolution Readiness: each page's, false in the model, read on the page (itself or a counterpart)", () => {
    const pages = ["a1p3", "a1p4", "a2p2", "a2p7", "a3p5", "a4p3", "a5p4", "a6p4", "a7p3", "a8p4", "a9p5", "a10p5"];
    expect(Object.fromEntries(pages.map((p) => [p, er.counterable(p)]))).toEqual({
      a1p3: ["ST-E-004"],
      a1p4: ["ST-E-004", "ST-E-007", "ST-E-008"],
      a2p2: ["ST-E-051"],
      a2p7: ["ST-E-015", "ST-E-016", "ST-E-018"],
      a3p5: ["ST-E-015", "ST-E-018"],
      a4p3: ["ST-E-022"],
      a5p4: ["ST-E-015"],
      a6p4: ["ST-E-032"],
      a7p3: ["ST-E-034"],
      a8p4: ["ST-E-038"],
      a9p5: ["ST-E-045"],
      a10p5: ["ST-E-047"],
    });
    expect(er.counterparts("ST-E-015")).toEqual(["ST-E-014", "ST-E-020"]);
    // Every counterable claim is false in the model.
    for (const p of pages) for (const id of er.counterable(p)) expect(EVO_CLAIM_MAP.claims.find((c) => c.id === id)!.trueInModel, id).toBe(false);
  });

  it("a true statement is never counterable; a statement off the page is not", () => {
    expect(er.counterable("a2p7")).not.toContain("ST-E-014");
    expect(wf.counterable("a2p3")).not.toContain("ST-W-012");
  });

  it("runBearsOn: the run showed it (discounted) or a counterpart (supported)", () => {
    expect(runBearsOn(new Set(["ST-E-014"]), "ST-E-015", er)).toBe(true);
    expect(runBearsOn(new Set(["ST-E-015"]), "ST-E-015", er)).toBe(true);
    expect(runBearsOn(new Set(["ST-E-001"]), "ST-E-015", er)).toBe(false);
  });
});

describe("plan 031 M1: the raiser (a stand-in reader over a real record)", () => {
  function world(shown: readonly string[], poseable: (page: string, claim: string) => boolean = () => true) {
    let t = 1_000_000;
    const r = createRecord({ store: createMemoryStore(), now: () => (t += 1000), sessionId: "cc-raiser" });
    r.setRung("a2p7");
    const raiser = createCounterclaimRaiser({ counterclaims: er, reader: () => ({ shown: new Set(shown), canTell: () => true }), poseable });
    const seen: EvidenceEntry[] = [];
    for (const e of r.entries()) seen.push(e), raiser.observe(e, []);
    const close = (page = "a2p7"): string[] => {
      const e = r.append({ kind: "student-event", name: "ModelStopped", data: {}, actor: "student" } as never);
      const closes: IntroClose[] = [{ page, startedSeq: e.seq - 1, run: "1" }];
      return raiser.observe(e, closes).map((c) => `${c.row} ${c.claim} @${c.triggerSeq === e.seq ? "close" : c.triggerSeq} moment=${c.moment?.claim}`);
    };
    const feed = (draft: unknown): EvidenceEntry => {
      const e = r.append(draft as never);
      raiser.observe(e, []);
      return e;
    };
    return { r, close, feed };
  }

  it("a close whose run showed ST-E-014 raises R-prove for ST-E-015 (its counterpart showed), once per visit", () => {
    const w = world(["ST-E-014"]);
    expect(w.close()).toEqual(["R-prove ST-E-015 @close moment=ST-E-014"]);
    expect(w.close()).toEqual([]);
    w.feed({ kind: "rung", enteredRung: "a2p7" });
    expect(w.close()).toEqual(["R-prove ST-E-015 @close moment=ST-E-014"]);
  });

  it("not once the student has a stance on it (any answer), not once it was presented in a session, not when the page cannot pose it", () => {
    const a = world(["ST-E-014"]);
    const p = a.feed({ kind: "statement", statementId: "ST-E-015", presenter: "activity", words: "w", response: null, supportSeq: null });
    a.feed({ kind: "statement", statementId: "ST-E-015", posedSeq: p.seq, response: "wonder", evidence: [], prediction: null, assistance: "unaided", supportSeq: null });
    expect(a.close()).toEqual([]);
    const b = world(["ST-E-014"]);
    const s = b.feed({ kind: "support", intent: "rival", target: "ST-E-015", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: "R-prove:1:ST-E-015" });
    b.feed({ kind: "statement", statementId: "ST-E-015", presenter: "activity", words: "w", response: null, supportSeq: s.seq });
    expect(b.close()).toEqual([]);
    expect(world(["ST-E-014"], () => false).close()).toEqual([]);
  });

  it("a run that shows nothing it bears on raises nothing", () => {
    expect(world(["ST-E-001"]).close()).toEqual([]);
    expect(world([]).close()).toEqual([]);
  });
});
