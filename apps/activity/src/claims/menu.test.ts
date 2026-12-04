// Plan 012, unit G10: the transition menu. The literal menus of every claim
// within reach on every fixture are pinned in reach.test.ts (the expected
// files); here, hand-written menus for one claim per simulation, the guard
// rules (no hold, cover or operation; no words), interest, and refusals.
import { MOVES, WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, WILDFIRE_STATEMENTS, FLOOD_STATEMENTS, type TransitionMenu } from "@hazbot/contracts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT, loadedFixtures } from "./load.testkit";
import { deriveTransitionMenu } from "./menu";
import { mapOf, menusOf, pathsOf, reachOf } from "./reach-fixtures.testkit";

const fixture = (name: string) => loadedFixtures().find((f) => f.name === name)!;
const wf = reachOf("wildfire-model", fixture("claims-wildfire-synthetic").entries());
const fl = reachOf("flooding-model", fixture("claims-flood-synthetic").entries());
const allMenus = (): TransitionMenu[] =>
  loadedFixtures().flatMap((f) => {
    const r = reachOf(f.sim, f.entries());
    return Object.values(menusOf(f.sim, r)).concat(Object.values(menusOf(f.sim, r, { interest: { settings: ["drought", "storm-length"], statements: ["ST-W-010", "ST-F-005"] }, switches: { "engine=causal": false, family: false } })));
  });

describe("hand-written: wildfire ST-W-050 (a strong wind carries a fire across a fire line) on a4p4", () => {
  const m = deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, wf, "ST-W-050");
  it("the moves, least help first, ties in the moves table's order", () => {
    expect(m.order).toBe("least-help-then-moves-table");
    expect(m.items.map((i) => [i.move, i.rung])).toEqual([
      ["ladder:thinking-box", 1],
      ["ladder:setup-button", 1],
      ["ladder:burned-region", 1],
      ["pose:card", 6],
      ["pose:sibling-sign", 6],
      ["attend:hazbot", null],
      ["attend:sibling", null],
    ]);
  });
  it("Setup feeds produced, about the wind; the map feeds only consulted, which is never derivable for the map", () => {
    expect(m.items.find((i) => i.move === "ladder:setup-button")).toMatchObject({ feeds: [{ heading: "produced", now: "empty" }], about: ["wind-speed"], notNow: [] });
    expect(m.items.find((i) => i.move === "ladder:burned-region")).toMatchObject({ about: ["map"], notNow: [{ kind: "heading-not-derivable", heading: "consulted" }] });
  });
  it("posing ST-W-050 is not available on a4p4 (the statement row poses only on a2p3 and a2p5); TR-W-21 uses it", () => {
    expect(m.items.find((i) => i.move === "pose:card")).toMatchObject({ about: ["ST-W-050"], triads: ["TR-W-21"], notNow: [{ kind: "page", page: "a4p4" }] });
  });
  it("the bank's triad TR-W-21 with its own fits: not on a4p4 (its pages are a5p5), experience names listed, not evaluated", () => {
    expect(m.triads).toEqual([
      {
        triad: "TR-W-21",
        kind: "two-rivals",
        interestSettings: [],
        interestStatements: [],
        holds: [],
        notYet: [],
        experiencesNotEvaluated: ["used-firelines-or-helitack", "saw-fire-cross-fireline"],
        onPage: false,
        signsNotInTable: [],
        needs: [],
        openExplorationOnly: false,
      },
    ]);
    // Plan 012, G14: "affordance-tour" is built (tour:affordance), so no longer listed as not built.
    expect(m.notBuilt).toEqual([
      { id: "system-view-question", unit: "G16" },
      { id: "dispute-triad", unit: "G13-posing" },
    ]);
  });
  it("interest: a setting the triad names, and a wonder on its rival, are reported; the menu is otherwise the same", () => {
    const withInterest = deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, wf, "ST-W-050", { interest: { settings: ["wind-speed", "drought"], statements: ["ST-W-037"] } });
    expect(withInterest.interestSupplied).toBe(true);
    expect(withInterest.triads[0]).toMatchObject({ interestSettings: ["wind-speed"], interestStatements: ["ST-W-037"] });
    expect(withInterest.items).toEqual(m.items);
    expect(m.interestSupplied).toBe(false);
  });
  it("a switch known to be off is a reason; an unknown one is only listed", () => {
    const off = deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, wf, "ST-W-050", { switches: { "engine=causal": false } });
    expect(off.items.find((i) => i.move === "ladder:setup-button")!.notNow).toEqual([{ kind: "switch-off", switch: "engine=causal" }]);
    expect(m.items.find((i) => i.move === "ladder:setup-button")!.needsSwitches).toEqual(["engine=causal"]);
  });
});

describe("hand-written: flood ST-F-008 (rain amount and storm length together) on a4p5", () => {
  const m = deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, fl, "ST-F-008");
  it("no ladder, no engine: pointing by script, and the flood card reachable only from the debug handle", () => {
    expect(m.items.map((i) => [i.move, i.channels, i.about])).toEqual([
      ["attend:hazbot", ["script"], ["rain-amount", "storm-length", "graph"]],
      ["attend:sibling", ["script"], ["rain-amount", "storm-length", "graph"]],
      ["pose:flood-card", ["debug-handle"], ["ST-F-008"]],
    ]);
    expect(m.items[2]!.notNow).toEqual([
      { kind: "statement-not-on-page", statement: "ST-F-008", page: "a4p5" },
      { kind: "no-chooser-channel", channels: ["debug-handle"] },
    ]);
  });
  it("TR-F-03 (interaction) fits a4p5; TR-F-04 (opinion) needs G15 and a proposal's wording", () => {
    expect(m.triads.map((t) => [t.triad, t.onPage, t.needs, t.signsNotInTable, t.notYet])).toEqual([
      ["TR-F-03", true, [], [], [{ statement: "ST-F-008", status: "not-observed" }]],
      ["TR-F-04", true, ["G15"], ["PROP-F-O3"], [{ statement: "ST-F-008", status: "not-observed" }]],
    ]);
    // Plan 012, G14: "affordance-tour" is built (tour:affordance), so no longer listed as not built.
    expect(m.notBuilt.map((n) => n.id)).toEqual(["cannot-test-answer", "system-view-question", "dispute-triad", "flood-posing-rule"]);
  });
  it("interest in storm length (the owner's example) is matched by TR-F-03's own settingsVaried", () => {
    const i = deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, fl, "ST-F-008", { interest: { settings: ["storm-length"] } });
    expect(i.triads.map((t) => [t.triad, t.interestSettings])).toEqual([
      ["TR-F-03", ["storm-length"]],
      ["TR-F-04", ["storm-length"]],
    ]);
  });
});

describe("the guard rules on every menu of every fixture", () => {
  const menus = allMenus();
  const tierOf = new Map(MOVES.map((m) => [m.id, m.tier]));
  it("menus exist for both simulations", () => {
    expect(menus.some((m) => m.sim === "wildfire-model")).toBe(true);
    expect(menus.some((m) => m.sim === "flooding-model")).toBe(true);
  });
  it("no candidate is of tier operate or gate, and every candidate is a G9 move the table offers", () => {
    for (const m of menus) {
      for (const i of m.items) {
        expect(["operate", "gate"]).not.toContain(tierOf.get(i.move));
        expect(MOVES.find((x) => x.id === i.move)?.menu.offered).toBe(true);
      }
    }
  });
  it("no candidate carries words: every string is an id or a closed word, never a statement's wording", () => {
    const wordings = new Set<string>([...WILDFIRE_STATEMENTS, ...FLOOD_STATEMENTS].map((s) => s.words));
    const strings: string[] = [];
    const walk = (v: unknown, key: string) => {
      if (typeof v === "string") strings.push(`${key}=${v}`);
      else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
    };
    for (const m of menus) walk(m, "");
    for (const s of strings) {
      const value = s.slice(s.indexOf("=") + 1);
      expect(wordings.has(value)).toBe(false);
      expect(value).not.toMatch(/\s/);
    }
    for (const m of menus) for (const i of m.items) expect(Object.keys(i)).not.toContain("text");
  });
  it("interest changes only the triads' interest lists; switches only add switch-off reasons", () => {
    for (const f of loadedFixtures()) {
      const r = reachOf(f.sim, f.entries());
      for (const id of r.withinReach) {
        const plain = deriveTransitionMenu(mapOf(f.sim), pathsOf(f.sim), r, id);
        const withI = deriveTransitionMenu(mapOf(f.sim), pathsOf(f.sim), r, id, { interest: { settings: ["drought"], statements: [id] } });
        expect(withI.items).toEqual(plain.items);
        expect(withI.triads.map((t) => ({ ...t, interestSettings: [], interestStatements: [] }))).toEqual(plain.triads);
      }
    }
  });
});

describe("refusals", () => {
  it("a claim not within reach is refused, naming why", () => {
    expect(() => deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, wf, "ST-W-021")).toThrow(/ST-W-021 is not within reach \(requires\)/);
  });
  it("an id that is no claim, and the other simulation's paths, are refused", () => {
    expect(() => deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, wf, "ST-X-001")).toThrow(/not a claim/);
    expect(() => deriveTransitionMenu(WILDFIRE_CLAIM_MAP, FLOOD_CLAIM_PATHS, wf, "ST-W-050")).toThrow(/the paths of flooding-model/);
  });
});

// Plan 012 G10b (2026-12-03): the triads' experience names are mapped onto G4's ids as PROPOSED data
// (`experienceMapping` in docs/pedagogy/store/authored/triads-<sim>.json; the owner: "3) Create and I'll review.").
// Until the owner approves it nothing consumes it: the menu keeps listing the triads' own names as not evaluated.
// When the mapping is approved, this test fails on purpose: wire the mapping into the menu with it.
describe("the proposed experience mapping is not consumed until approved", () => {
  const mappingOf = (short: string) =>
    (JSON.parse(readFileSync(new URL(`docs/pedagogy/store/authored/triads-${short}.json`, ROOT), "utf8")) as { experienceMapping: { status: string; entries: { name: string }[] } }).experienceMapping;
  it("both mappings are proposed; every menu lists triad names, never a G4 id, under experiencesNotEvaluated", () => {
    const names = new Set<string>();
    for (const short of ["wildfire", "flood"]) {
      const m = mappingOf(short);
      expect(m.status, short).toBe("proposed");
      for (const e of m.entries) names.add(e.name);
    }
    let seen = 0;
    for (const menu of allMenus()) {
      for (const t of menu.triads) {
        for (const n of t.experiencesNotEvaluated) {
          expect(names.has(n), n).toBe(true);
          expect(n).not.toMatch(/^(EXP|SK)-/);
          seen++;
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
    for (const p of [WILDFIRE_CLAIM_PATHS, FLOOD_CLAIM_PATHS]) {
      for (const t of p.triads) for (const n of [...t.fits.holdsExperiences, ...t.fits.notYetExperiences]) expect(n).not.toMatch(/^(EXP|SK)-/);
    }
  });
});
