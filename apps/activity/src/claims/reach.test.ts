// Plan 012, unit G8 (and the G10 menus of the same fixtures): literal expected
// outputs for every fixture of ./load.testkit.ts (both simulations), checked
// three ways on the pattern of ./fixtures.test.ts:
//  1. for every fixture, what is within reach on the page the record ends on,
//     and the menu of every claim within reach, equal the committed
//     fixtures/claims-map/reach/<name>.expected.json exactly
//     (HAZBOT_WRITE_FIXTURES=1 rewrites them);
//  2. over every fixture: no claim with an unobserved gating edge, or with no
//     complete route of an "any of" group, is ever within reach;
//  3. hand-written assertions, below, on at least one fixture per simulation,
//     and on states changed to reach both routes of an "any of" group.
import { readFileSync, writeFileSync } from "node:fs";
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  WILDFIRE_CLAIM_MAP,
  WILDFIRE_CLAIM_PATHS,
  type ClaimEvidenceState,
  type ClaimEvidenceStates,
  type ClaimReachFacts,
  type ClaimsWithinReach,
  type EvidenceEntry,
  type ExperienceFacts,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveFacts } from "../engine/facts/index";
import { deriveState } from "../engine/state/index";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { deriveExperiences } from "./experiences";
import { CLAIMS_DIR, loadedFixtures } from "./load.testkit";
import { deriveClaimsWithinReach } from "./reach";
import { outputOf, reachOf } from "./reach-fixtures.testkit";
import { deriveClaimStates } from "./state";

const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const expectedOf = (name: string) => new URL(`reach/${name}.expected.json`, CLAIMS_DIR);
const fixture = (name: string) => loadedFixtures().find((f) => f.name === name)!;
const claim = (r: ClaimsWithinReach, id: string): ClaimReachFacts => r.claims.find((c) => c.id === id)!;

describe("within reach and the menus equal the committed expected files", () => {
  for (const f of loadedFixtures()) {
    it(f.name, () => {
      const got = outputOf(f);
      const text = JSON.stringify(got, null, 2) + "\n";
      expect(JSON.parse(text)).toEqual(got);
      if (WRITE) writeFileSync(expectedOf(f.name), text);
      expect(readFileSync(expectedOf(f.name), "utf8")).toBe(text);
    });
  }
});

describe("a claim with an unmet dependency is never within reach (every fixture, every page of its simulation)", () => {
  it("every gating edge observed, every any-of group with a complete route, not evidenced, and the page reveals it", () => {
    let checked = 0;
    for (const f of loadedFixtures()) {
      const entries = f.entries();
      const pages = f.sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP.claims.flatMap((c) => (c.reveal.kind === "conditions" ? c.reveal.availableOn.map((a) => a.page) : [])) : [...new Set(FLOOD_CLAIM_MAP.claims.flatMap((c) => (c.reveal.kind === "conditions" ? c.reveal.availableOn.map((a) => a.page) : [])))];
      for (const page of [...new Set(pages), null]) {
        const r = reachOf(f.sim, entries, page);
        for (const c of r.claims) {
          const blocked =
            c.requires.some((e) => e.status !== "observed") ||
            c.anyOf.some((g) => g.completeRoutes.length === 0) ||
            c.evidence.produced === "pieces" ||
            c.evidence.stated === "pieces" ||
            !["in-full", "separate-page-piece"].includes(c.page.reveals);
          expect(c.inReach).toBe(!blocked);
          expect(r.withinReach.includes(c.id)).toBe(c.inReach);
          expect(c.inReach).toBe(c.outOfReachBecause.length === 0);
          expect(c.notGating.every((e) => !e.gates)).toBe(true);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  // Plan 018 unit P1 (the owner's answer c8, 2026-12-05: "remove three existing gates"; docs/completion/018-P1.md): DE-F-06, the only edge of
  // ANY-F-028-routes' route connections-first, is order-only, so that route is now made only of non-gating edges and
  // is complete at once (the rule stated in reach.ts). It is the one such route; every other route still has a gating
  // edge (until then this test asserted there was none).
  it("the only route made only of non-gating edges is ANY-F-028-routes / connections-first (c8); every other route has a gating edge", () => {
    const allNonGating: string[] = [];
    for (const p of [WILDFIRE_CLAIM_PATHS, FLOOD_CLAIM_PATHS]) {
      for (const g of p.anyOf) for (const route of g.routes) if (!p.edges.some((e) => e.gates && e.route?.group === g.id && e.route.route === route)) allNonGating.push(`${g.id}/${route}`);
    }
    // Unit G2a (owner's L5 marks, sheet row 12 (a): ANY-F-034-routes and ANY-F-035-routes entered; was
    // `["ANY-F-028-routes/connections-first"]`): each new route's edge gates nothing today (DE-F-24 and DE-F-25 await
    // review, D4; DE-F-L01 and DE-F-L02 are order-only, sheet row 11 (a)), so all four new routes are complete at once.
    expect(allNonGating).toEqual(["ANY-F-028-routes/connections-first", "ANY-F-034-routes/effect-first", "ANY-F-034-routes/mechanism-first", "ANY-F-035-routes/effect-first", "ANY-F-035-routes/mechanism-first"]);
    expect(FLOOD_CLAIM_PATHS.edges.filter((e) => e.route?.route === "connections-first").map((e) => [e.id, e.strength, e.gates])).toEqual([["DE-F-06", "order-only", false]]);
  });
});

describe("hand-written: wildfire, the synthetic record, on the page it ends on (a4p4)", () => {
  const r = reachOf("wildfire-model", fixture("claims-wildfire-synthetic").entries());
  it("the list within reach, in the map's order", () => {
    expect(r.page).toBe("a4p4");
    expect(r.order).toBe("claims-file");
    expect(r.withinReach).toEqual(["ST-W-016", "ST-W-018", "ST-W-022", "ST-W-036", "ST-W-049", "ST-W-050"]);
  });
  it("ST-W-021 (suppression leaves fuel) is out: it requires ST-W-016 (DE-W-13), which nothing evidences", () => {
    expect(claim(r, "ST-W-021").outOfReachBecause).toEqual([{ kind: "requires", edge: "DE-W-13", to: "ST-W-016", status: "not-observed" }]);
  });
  it("ST-W-022, the rival of ST-W-021, does not inherit its edge (the owner's answer 3 on G4) and is within reach", () => {
    expect(claim(r, "ST-W-022")).toMatchObject({ inReach: true, requires: [], page: { reveals: "in-full", via: "ST-W-021" } });
  });
  it("ST-W-050: DE-W-26 is gone (the owner dropped it, 2026-12-03); DE-W-27 (a fire line used) is observed", () => {
    const c = claim(r, "ST-W-050");
    expect(c.requires).toEqual([{ edge: "DE-W-27", to: "EXP-W-used-fireline", toKind: "experience", strength: "requires", gates: true, status: "observed", reason: null }]);
    // Before plan 012 G10b: notGating [{ edge: "DE-W-26", to: "ST-W-006", gates: false, status: "observed" }], awaiting review.
    expect(c.notGating).toEqual([]);
    expect(WILDFIRE_CLAIM_PATHS.edges.some((e) => e.id === "DE-W-26")).toBe(false);
    expect(c.inReach).toBe(true);
  });
  it("ST-W-044 is evidenced and a4p4 offers it only in part (no Severe drought); ST-W-007 cannot be shown", () => {
    expect(claim(r, "ST-W-044").outOfReachBecause).toEqual([
      { kind: "evidenced", headings: ["produced"] },
      { kind: "page", reveals: "in-part-only" },
    ]);
    expect(claim(r, "ST-W-044").page).toMatchObject({ missing: ["drought Severe Drought"], inFullOn: ["a5p5"] });
    expect(claim(r, "ST-W-007").page.reveals).toBe("cannot-show");
  });
  it("with no page, nothing is within reach", () => {
    const none = reachOf("wildfire-model", fixture("claims-wildfire-synthetic").entries(), null);
    expect(none.withinReach).toEqual([]);
    expect(claim(none, "ST-W-016").outOfReachBecause).toEqual([{ kind: "page", reveals: "no-page" }]);
  });
});

describe("hand-written: flood, the synthetic record (ends on a4p5)", () => {
  const r = reachOf("flooding-model", fixture("claims-flood-synthetic").entries());
  it("the list within reach", () => {
    expect(r.page).toBe("a4p5");
    // Plan 015 A2c (2026-12-05): + ST-F-034 (saturation, revealed on a4p5 through the gauge water-table line; its edge
    // DE-F-24 to ST-F-011 awaits the owner's review and so does not gate, decision D4).
    // Plan 015 015-F1 (f6, 2026-12-05): - ST-F-020 and ST-F-023, now evidenced (run 2's levee is on one bank).
    // Plan 015 015-F1 (f5, 2026-12-05): + ST-F-015. It compares past, present and future; this record has runs in the
    // present and future arms only, so it is no longer evidenced (a claim needs every arm).
    // Plan 018 unit P1 (the owner's answer c8, 2026-12-05: "remove three existing gates"; docs/completion/018-P1.md): + ST-F-011, whose edge DE-F-08 to
    // ST-F-008 is order-only (it was its only reason for being out of reach here).
    // Unit CG2 (plan 020, 2026-12-09, CG1's best guess CG-04; docs/completion/020-CG2.md; was without ST-F-016): + ST-F-016,
    // which reads ST-F-014's reveal (a separate-page piece on a4p5) and, unlike ST-F-014, has no stance yet. ST-F-033 and
    // ST-F-017 are already evidenced (produced: the record's present heavy/long/high run with no levees); ST-F-012 and
    // ST-F-013 are offered on a4p5 in part only (missing the past map).
    expect(r.withinReach).toEqual(["ST-F-004", "ST-F-005", "ST-F-006", "ST-F-008", "ST-F-011", "ST-F-015", "ST-F-016", "ST-F-034"]);
  });
  // Plan 018 unit P1 (the owner's answer c8, 2026-12-05: "remove three existing gates"; docs/completion/018-P1.md): DE-F-08 no longer gates. Until then:
  // "ST-F-011 requires ST-F-008 (DE-F-08), not yet evidenced", outOfReachBecause [requires DE-F-08 not-observed].
  it("ST-F-011: DE-F-08 to ST-F-008 is order-only (c8), reported as not gating and not observed; nothing keeps it out", () => {
    expect(claim(r, "ST-F-011").outOfReachBecause).toEqual([]);
    expect(claim(r, "ST-F-011").notGating).toMatchObject([{ edge: "DE-F-08", to: "ST-F-008", strength: "order-only", gates: false, status: "not-observed" }]);
  });
  // Plan 018 unit P1 (the owner's answer c8, 2026-12-05: "remove three existing gates"; docs/completion/018-P1.md): DE-F-06 is order-only, so the route
  // connections-first has no gating edge and is complete at once. Until then the group had no complete route and was a
  // reason ("any-of"), connections-first held DE-F-06 (cannot-observe) and notGating was ["DE-F-05"].
  it("ST-F-028: evidenced and a4p5 does not offer it; its any-of group is met by connections-first, which no longer gates (c8)", () => {
    const c = claim(r, "ST-F-028");
    expect(c.outOfReachBecause).toEqual([{ kind: "evidenced", headings: ["produced"] }, { kind: "page", reveals: "not-offered" }]);
    const connections = c.anyOf[0]!.routes.find((x) => x.route === "connections-first")!;
    expect(connections).toEqual({ route: "connections-first", edges: [], complete: true });
    expect(c.anyOf[0]!.completeRoutes).toEqual(["connections-first"]);
    expect(c.notGating.map((e) => e.edge)).toEqual(["DE-F-05", "DE-F-06"]);
  });
  // Plan 015 015-F1 (f6, 2026-12-05): until then G6 could not derive their produced heading (a levee's bank) and both
  // were within reach ("produced: not-derivable").
  it("ST-F-020 and ST-F-023 are evidenced by run 2's levee on one bank, and so out of reach", () => {
    expect(claim(r, "ST-F-020").evidence).toEqual({ predicted: "empty", produced: "pieces", consulted: "pieces", stated: "empty" });
    for (const id of ["ST-F-020", "ST-F-023"]) {
      expect(claim(r, id).evidence.produced, id).toBe("pieces");
      expect(claim(r, id).outOfReachBecause, id).toEqual([{ kind: "evidenced", headings: ["produced"] }]);
    }
  });
  // Plan 020, unit PA2 (named edit; was this case on a5p4 with `inFullOn: []`): a5p4 and a3p4 now show the Time
  // Period buttons, so a5p4 reveals ST-F-027 in full; a5p5 (future, buttons off) is the page that offers one period.
  // Plan 020, unit PA3 (named edit; was: on a5p5 a separate-page piece missing "time-period present", inFullOn a3p4 and
  // a5p4; on a5p4 in full): a5p4 is retired into a5p5, whose URL now has a5p4's Time Period buttons, so a5p5 reveals
  // ST-F-027 in full, and a5p4 is in no claim's availableOn (not offered there).
  it("on a5p5 (plan 020 PA3: the combined page, with a5p4's Time Period buttons), ST-F-027 is revealed in full", () => {
    const on = reachOf("flooding-model", fixture("claims-flood-synthetic").entries(), "a5p5");
    expect(claim(on, "ST-F-027").page).toMatchObject({ reveals: "in-full", missing: [], inFullOn: ["a3p4", "a5p5"] });
  });
  it("on a5p4 (retired by PA3), ST-F-027 is not offered", () => {
    const on = reachOf("flooding-model", fixture("claims-flood-synthetic").entries(), "a5p4");
    expect(claim(on, "ST-F-027").page).toMatchObject({ reveals: "not-offered", inFullOn: ["a3p4", "a5p5"] });
  });
});

// States changed by hand to reach both routes of a group: a claim's own pieces
// removed (so it is not evidenced), an experience's pieces removed.
function unevidenced(s: ClaimEvidenceStates, id: string): ClaimEvidenceStates {
  const empty = { derivable: true as const, pieces: [], limits: [] };
  return { ...s, claims: s.claims.map((c): ClaimEvidenceState => (c.id === id ? { ...c, produced: empty, stated: empty, predicted: empty } : c)) };
}
function withExperienceEmptied(x: ExperienceFacts, id: string): ExperienceFacts {
  return { ...x, experiences: x.experiences.map((e) => (e.id === id && e.observable ? { ...e, pieces: [] } : e)) };
}
function withClaimStated(s: ClaimEvidenceStates, id: string): ClaimEvidenceStates {
  const piece = { page: "a5p4", seq: 1, posedSeq: 1, response: "agree" as const, citedRuns: [1], assistance: "unaided" as const, supportSeq: null };
  return { ...s, claims: s.claims.map((c) => (c.id === id ? { ...c, stated: { derivable: true as const, pieces: [piece], limits: [] } } : c)) };
}

describe("an any-of group is satisfied by either route", () => {
  it("wildfire ST-W-044 on a5p5: fire line only, helitack only, both, neither", () => {
    const entries: readonly EvidenceEntry[] = fixture("claims-wildfire-synthetic").entries();
    const states = unevidenced(deriveClaimStates(entries, WILDFIRE_CLAIM_MAP)!, "ST-W-044");
    const exp = deriveExperiences(entries, WILDFIRE_CLAIM_MAP)!;
    const at = (x: ExperienceFacts) => claim(deriveClaimsWithinReach(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, states, x, "a5p5"), "ST-W-044");
    const both = at(exp);
    expect(both.inReach).toBe(true);
    expect(both.anyOf).toMatchObject([{ group: "ANY-W-044-tools", completeRoutes: ["fire-line", "helitack"] }]);
    const fireLineOnly = at(withExperienceEmptied(exp, "EXP-W-used-helitack"));
    expect(fireLineOnly).toMatchObject({ inReach: true, anyOf: [{ completeRoutes: ["fire-line"] }] });
    const helitackOnly = at(withExperienceEmptied(exp, "EXP-W-used-fireline"));
    expect(helitackOnly).toMatchObject({ inReach: true, anyOf: [{ completeRoutes: ["helitack"] }] });
    const neither = at(withExperienceEmptied(withExperienceEmptied(exp, "EXP-W-used-fireline"), "EXP-W-used-helitack"));
    expect(neither.inReach).toBe(false);
    expect(neither.outOfReachBecause).toEqual([{ kind: "any-of", group: "ANY-W-044-tools" }]);
  });

  // Plan 018 unit P1 (the owner's answer c8, 2026-12-05: "remove three existing gates"; docs/completion/018-P1.md): the connections-first route is
  // complete at once (DE-F-06 order-only), so ST-F-028 is within reach on a5p4 before the factors. Until then: not within
  // reach until ST-F-008 and 011 were stated, and then through each-factor-first only.
  // Plan 020, unit PA2 (named edit; was on a5p4, which now reveals ST-F-028 in full): on a5p5, a future page with one
  // period, so the page fact stays "separate-page-piece" as the case was written.
  it("flood ST-F-028 on a5p5: the each-factor route complete once ST-F-001, 008, 011 and 014 are observed; the connections-first route complete at once (c8)", () => {
    const entries = fixture("claims-flood-synthetic").entries();
    let states = unevidenced(deriveClaimStates(entries, FLOOD_CLAIM_MAP)!, "ST-F-028");
    const exp = deriveExperiences(entries, FLOOD_CLAIM_MAP)!;
    const at = () => claim(deriveClaimsWithinReach(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, states, exp, "a5p5"), "ST-F-028");
    expect(at().anyOf[0]!.routes.find((r) => r.route === "each-factor-first")!.edges.filter((e) => e.status !== "observed").map((e) => e.to)).toEqual(["ST-F-008", "ST-F-011"]);
    // Plan 020, unit PA3 (named edit; was page { reveals: "separate-page-piece" } twice): a5p5 now has a5p4's Time
    // Period buttons, so it reveals ST-F-028 in full (CG-15: ST-F-028 and ST-F-031 become reachable there).
    expect(at()).toMatchObject({ inReach: true, anyOf: [{ completeRoutes: ["connections-first"] }], page: { reveals: "in-full" } });
    states = withClaimStated(withClaimStated(states, "ST-F-008"), "ST-F-011");
    expect(at()).toMatchObject({ inReach: true, anyOf: [{ completeRoutes: ["each-factor-first", "connections-first"] }], page: { reveals: "in-full" } });
  });
});

describe("existing outputs are byte-identical whether or not within reach and the menus ran", () => {
  const json = (x: unknown) => JSON.stringify(x, null, 2) + "\n";
  function deepFreeze<T>(x: T): T {
    if (x !== null && typeof x === "object" && !Object.isFrozen(x)) {
      Object.freeze(x);
      for (const v of Object.values(x as object)) deepFreeze(v);
    }
    return x;
  }
  for (const f of loadedFixtures()) {
    it(f.name, () => {
      const entries = deepFreeze(f.entries()) as readonly EvidenceEntry[];
      const pages = [...new Set(entries.flatMap((e) => (e.kind === "student-event" && e.rung !== null ? [e.rung] : [])))];
      const existing = () =>
        f.sim === "wildfire-model"
          ? pages.map((p) => {
              const facts = deriveFacts(entries, p);
              return json(facts) + json(deriveState(entries, facts, p));
            })
          : pages.map((p) => json(deriveFloodFacts(entries, p)) + json(buildFloodSnapshot(entries, p)));
      const before = existing();
      const map = f.sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP;
      const states = deriveClaimStates(entries, map);
      const out = outputOf(f);
      expect(out.reach.claims).toHaveLength(map.claims.length);
      expect(json(deriveClaimStates(entries, map))).toBe(json(states));
      expect(existing()).toEqual(before);
    });
  }
});

// Plan 015 015-F1, item f4 (the owner's answer f4-reveal-026 of 2026-12-05: "Record the page as unable to reveal the
// claim; do not loosen the condition."): a5p2's instruction changes the storm length with the rain, so it cannot reveal
// ST-F-026; a5p4 and a5p5 still can.
describe("ST-F-026 on a5p2: the page's instruction cannot reveal it (015-F1, f4)", () => {
  const entries = fixture("flood-facts-synthetic-a5p2-unknown-days-open-run").entries();
  it("on a5p2 the page fact is instruction-cannot-reveal and the claim is out of reach for that reason alone", () => {
    const c = claim(reachOf("flooding-model", entries, "a5p2"), "ST-F-026");
    // PA3 named edit (was inFullOn a5p2, a5p4, a5p5): a5p4 is retired into a5p5.
    expect(c.page).toMatchObject({ page: "a5p2", reveals: "instruction-cannot-reveal", inFullOn: ["a5p2", "a5p5"] });
    expect(c.outOfReachBecause).toEqual([{ kind: "page", reveals: "instruction-cannot-reveal" }]);
  });
  // Unit CG2 (plan 020, 2026-12-09, CG1's finding 4.1, a best guess; docs/completion/020-CG2.md; was "on a5p4 the same
  // record leaves it in full", reveals "in-full"): a5p4 and a5p5 are now recorded in instructionCannotReveal too (their
  // rainStrength makes extreme weaker than heavy), so a5p4 is instruction-cannot-reveal as a5p2 is; inFullOn is unchanged.
  // Plan 020, unit PA3 (named edit; was on a5p4): a5p4 is retired into a5p5, whose instructionCannotReveal entry (the
  // same rainStrength) stands; a5p4's was removed.
  it("on a5p5 the same record is instruction-cannot-reveal too (CG2: extreme is weaker than heavy there)", () => {
    expect(claim(reachOf("flooding-model", entries, "a5p5"), "ST-F-026").page.reveals).toBe("instruction-cannot-reveal");
  });
});
