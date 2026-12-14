// Plan 031 iteration 2, I2-C1 (docs/completion/031-T.md; the owner, 2026-12-14, verbatim: "The Change My Mind character
// that says only one place will flood does not go away when I show it a run that has multiple places on the run
// flooded."). ST-F-002 ("Only the spot I picked will flood; the rest of the map stays dry.") is shown by its counterpart
// ST-F-001's reading, whose reveal holds the prescribed storm (heavy, long, medium). Before the fix only that one storm
// showed it: a medium or an extreme storm that flooded well past its peak read "not-yet", so the sibling never conceded.
// The session now reads ST-F-001 with no hold (cmm-responder.ts CMM_HOLDS_LIFTED).
import { describe, expect, it } from "vitest";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import { CMM_HOLDS_LIFTED, CMM_RULE_RESPONDER, cmmRunReadings, type CmmSnapshot } from "./cmm-responder";
import { HEAVY_LONG, HEAVY_MEDIUM, LiveRecord, curveSeries } from "./flood-situations.testkit";

const STORMS = [
  ["heavy, long, medium (the prescribed storm)", { rain: "heavy", storm: 3, water: "medium" }, HEAVY_LONG],
  ["medium, 2 days, medium", { rain: "medium", storm: 2, water: "medium" }, HEAVY_MEDIUM],
  ["extreme, 4 days, high", { rain: "extreme", storm: 4, water: "high" }, HEAVY_LONG],
] as const;

// The sibling's moves for ST-F-002 after the student sends one run that flooded, with a reason, in one turn.
function session(setup: (typeof STORMS)[number][1], curve: (typeof STORMS)[number][2]) {
  const r = new LiveRecord("a1p7", `i2c1-${setup.rain}-${setup.storm}`);
  r.start(setup).end(curveSeries(curve, 337));
  const runs = cmmRunReadings(r.record.entries(), [{ kind: "run", run: 1 }]);
  const turns: CmmSnapshot["turns"][number][] = [{ who: "sibling", move: "ask-for-run", text: null, runs: [] } as never, { who: "student", move: null, text: "Water covered lots of places, not just one.", runs } as never];
  const moves: string[] = [];
  for (let i = 0; i < 3; i++) {
    const m = CMM_RULE_RESPONDER.respond({ claim: "ST-F-002", page: "a1p7", turns } as CmmSnapshot);
    if (m === null) break;
    moves.push(m);
    turns.push({ who: "sibling", move: m, text: null, runs: [] } as never);
  }
  return { r, runs, moves };
}

describe("Change my mind, ST-F-002: a run in which the water spread past its peak ends the session, whatever the storm", () => {
  for (const [label, setup, curve] of STORMS) {
    it(`${label}: the run shows ST-F-002; the sibling says reconsider, then concedes`, () => {
      const s = session(setup, curve);
      expect(s.runs[0]!.moments).toContain("ST-F-002");
      expect(s.moves).toEqual(["reconsider", "concede"]);
    });
  }
  it("the cause, kept as evidence: the page's ordinary reading (the reveal's holds) gives ST-F-002 only for the prescribed storm", () => {
    const shown = STORMS.map(([, setup, curve]) => {
      const r = new LiveRecord("a1p7", `i2c1-plain-${setup.rain}`);
      r.start(setup).end(curveSeries(curve, 337));
      return buildFloodSnapshot(r.record.entries(), "a1p7", undefined, { tiers: true }).seenEnough!.moments.some((m) => m.claim === "ST-F-002");
    });
    expect(shown).toEqual([true, false, false]);
    expect(CMM_HOLDS_LIFTED).toEqual({ "ST-F-001": [] });
  });
});
