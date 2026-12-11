// Plan 012, unit G10: the transition menu. The literal menus of every claim
// within reach on every fixture are pinned in reach.test.ts (the expected
// files); here, hand-written menus for one claim per simulation, the guard
// rules (no hold, cover or operation; no words), interest, and refusals.
import { MOVES, WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, FLOOD_LEVEE_BANKS, WILDFIRE_STATEMENTS, FLOOD_STATEMENTS, type EvidenceEntry, type StreamEvent, type TransitionMenu } from "@hazbot/contracts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT, loadedFixtures } from "./load.testkit";
import { deriveExperiences } from "./experiences";
import { deriveTransitionMenu } from "./menu";
import { mapOf, menusOf, pathsOf, reachOf } from "./reach-fixtures.testkit";
import { floodRecord } from "./fixtures.testkit";
import { SyntheticStream } from "../sims/flooding-model/facts-fixtures.testkit";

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
      // Plan 018 FT2 (re-pin; FT2 scope "Cleanup"): pose:triad is a row of MOVES; ST-W-050 is TR-W-21's target.
      ["pose:triad", 6],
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
  it("the bank's triad TR-W-21 with its own fits: not on a4p4 (its pages are a5p5); given no G7 facts, experience names listed, not evaluated", () => {
    expect(m.triads).toEqual([
      {
        triad: "TR-W-21",
        kind: "two-rivals",
        interestSettings: [],
        interestStatements: [],
        holds: [],
        notYet: [],
        holdsExperiences: [],
        notYetExperiences: [],
        experiencesNotEvaluated: ["used-firelines-or-helitack", "saw-fire-cross-fireline"],
        onPage: false,
        signsNotInTable: [],
        needs: [],
        openExplorationOnly: false,
      },
    ]);
    // Plan 012, G14: "affordance-tour" is built (tour:affordance), so no longer listed as not built.
    // Plan 018 FT2 (re-pin): "dispute-triad" is built (pose:triad), so no longer listed as not built.
    expect(m.notBuilt).toEqual([{ id: "system-view-question", unit: "G16" }]);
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
    // Plan 018 FT2 (re-pin): pose:triad, a row of MOVES (ST-F-008 is TR-F-03's and TR-F-04's target), rung 6 first;
    // without floodRules its rule channel is not kept on flood.
    expect(m.items.map((i) => [i.move, i.channels, i.about])).toEqual([
      ["pose:triad", ["debug-handle"], ["ST-F-008"]],
      ["attend:hazbot", ["script"], ["rain-amount", "storm-length", "graph"]],
      ["attend:sibling", ["script"], ["rain-amount", "storm-length", "graph"]],
      ["pose:flood-card", ["debug-handle"], ["ST-F-008"]],
    ]);
    expect(m.items[3]!.notNow).toEqual([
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
    // Plan 018 FT2 (re-pin): "dispute-triad" is built (pose:triad).
    expect(m.notBuilt.map((n) => n.id)).toEqual(["cannot-test-answer", "system-view-question", "flood-posing-rule"]);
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

// Plan 012 G10b (2026-12-03) drafted the mapping of the triads' experience names onto G4's ids as PROPOSED data
// (`experienceMapping` in docs/pedagogy/store/authored/triads-<sim>.json), and pinned that nothing read it. Plan 012 R1:
// the owner approved it on 2026-12-04 (placed-levees changed by ruling 9 to EXP-F-ran-with-levee), so the menu, given
// G7's facts, evaluates the names: observed when G7 shows any target, not observed when G7 reads every target and
// shows none; a name with a target G7 cannot observe (and none observed), or any name when no facts are given, stays
// under experiencesNotEvaluated.
describe("the approved experience mapping, read by the menu", () => {
  const mappingOf = (short: string) =>
    (JSON.parse(readFileSync(new URL(`docs/pedagogy/store/authored/triads-${short}.json`, ROOT), "utf8")) as { experienceMapping: { status: string; approval?: { date: string }; entries: { name: string; targets: string[] }[] } }).experienceMapping;
  const withEntries = (entries: readonly EvidenceEntry[], sim: "wildfire-model" | "flooding-model", claim: string) =>
    deriveTransitionMenu(mapOf(sim), pathsOf(sim), reachOf(sim, entries), claim, { experiences: deriveExperiences(entries, mapOf(sim))! });
  const withFacts = (name: string, sim: "wildfire-model" | "flooding-model", claim: string) => withEntries(fixture(name).entries(), sim, claim);
  it("both mappings are approved (2026-12-04), and the generated paths carry exactly their rows", () => {
    for (const [short, paths] of [["wildfire", WILDFIRE_CLAIM_PATHS], ["flood", FLOOD_CLAIM_PATHS]] as const) {
      const m = mappingOf(short);
      expect(m.status, short).toBe("approved");
      expect(m.approval?.date, short).toBe("2026-12-04");
      expect(paths.experienceMapping).toEqual(m.entries.map((e) => ({ name: e.name, targets: e.targets })));
    }
    expect(FLOOD_CLAIM_PATHS.experienceMapping.find((e) => e.name === "placed-levees")?.targets).toEqual(["EXP-F-ran-with-levee"]);
  });
  it("wildfire ST-W-050 on a4p4, TR-W-21: used-firelines-or-helitack is observed; saw-fire-cross-fireline (never observable) stays not evaluated", () => {
    const t = withFacts("claims-wildfire-synthetic", "wildfire-model", "ST-W-050").triads.find((x) => x.triad === "TR-W-21")!;
    expect([t.holdsExperiences, t.notYetExperiences, t.experiencesNotEvaluated]).toEqual([
      [{ name: "used-firelines-or-helitack", targets: ["EXP-W-used-fireline", "EXP-W-used-helitack"], status: "observed" }],
      [],
      ["saw-fire-cross-fireline"],
    ]);
  });
  // Plan 015 015-F1 (f6, 2026-12-05): this used the fixture flood-facts-synthetic-a4p5-levee-mid-run, whose levee at
  // segment 24 is on one bank of the present map (packages/contracts/src/sims/flood-levee-banks.ts), so ST-F-020 is now
  // evidenced there and out of reach, and the menu is asked only for a claim within reach. The same record here places
  // its two levees mid-run on two banks, so ST-F-020 stays within reach; the assertion is unchanged.
  it("flood a4p5 (levees placed mid-run on two banks, kept to the natural end): placed-levees is observed for TR-F-09; saw-levee-worsen-other-bank stays not evaluated", () => {
    const present = FLOOD_LEVEE_BANKS.find((m) => m.period === "present")!;
    const at = (i: number) => [present.segments[i]!.cellX / 300, present.segments[i]!.cellY / 300, i] as const;
    const r = floodRecord("menu-levees-two-banks");
    r.setRung("a4p5");
    const storm = { rain: "heavy", storm: 3, water: "high", period: "present" } as const;
    const s = new SyntheticStream()
      .run(storm)
      .start(storm)
      .ev("AddRemoveLeveeModeEnabled")
      .ev("LeveeAdded", { x: at(24)[0], y: at(24)[1] })
      .ev("LeveeAdded", { x: at(40)[0], y: at(40)[1] })
      .end({ period: "present", levees: [at(24), at(40)] })
      .restart();
    for (const e of s.events as StreamEvent[]) r.appendStreamEvent(e);
    const t = withEntries(r.entries(), "flooding-model", "ST-F-020").triads.find((x) => x.triad === "TR-F-09")!;
    expect([t.holdsExperiences, t.notYetExperiences, t.experiencesNotEvaluated]).toEqual([
      [{ name: "placed-levees", targets: ["EXP-F-ran-with-levee"], status: "observed" }],
      [],
      ["saw-levee-worsen-other-bank"],
    ]);
  });
  it("flood a4p5, TR-F-05: the graph was never opened and no run has a time course, so both names are not observed", () => {
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was `withFacts(...)`. The fixture's runs
    // are all 3-day storms; with no hold each completed run is a produced piece of ST-F-009 (and of ST-F-032, TR-F-05's
    // other served claim), so both are evidenced and out of reach, and the plain menu throws. Asked with `atMoment`
    // (menu.ts: it skips only the within-reach assertion; this record has no time course, so no real moment: the option
    // is used only to keep the experience fits under test), same entries, same facts, same expected rows.
    const entries = fixture("flood-facts-synthetic-a4p5-levee-mid-run").entries();
    const sim = "flooding-model" as const;
    const t = deriveTransitionMenu(mapOf(sim), pathsOf(sim), reachOf(sim, entries), "ST-F-009", { experiences: deriveExperiences(entries, mapOf(sim))!, atMoment: true }).triads.find((x) => x.triad === "TR-F-05")!;
    expect([t.holdsExperiences, t.notYetExperiences, t.experiencesNotEvaluated]).toEqual([
      [{ name: "read-the-graph", targets: ["EXP-F-opened-graph"], status: "not-observed" }],
      [{ name: "saw-flood-continue-after-rain", targets: ["EXP-F-saw-flood-after-rain"], status: "not-observed" }],
      [],
    ]);
  });
  it("every menu of every fixture, given G7's facts: each triad name is in exactly one place, names only (never a G4 id) under experiencesNotEvaluated, and only names with an unobservable target there", () => {
    const names = new Set<string>();
    for (const short of ["wildfire", "flood"]) for (const e of mappingOf(short).entries) names.add(e.name);
    let evaluated = 0;
    for (const f of loadedFixtures()) {
      const entries = f.entries();
      const facts = deriveExperiences(entries, mapOf(f.sim))!;
      const unobservable = new Set([...facts.experiences, ...facts.skills].filter((x) => !x.observable).map((x) => x.id));
      const targetsOf = new Map(pathsOf(f.sim).experienceMapping.map((e) => [e.name, e.targets]));
      for (const menu of Object.values(menusOf(f.sim, reachOf(f.sim, entries), { experiences: facts }))) {
        for (const t of menu.triads) {
          const triad = pathsOf(f.sim).triads.find((x) => x.id === t.triad)!;
          expect(t.holdsExperiences.map((x) => x.name)).toEqual(triad.fits.holdsExperiences.filter((n) => !t.experiencesNotEvaluated.includes(n)));
          expect(t.notYetExperiences.map((x) => x.name)).toEqual(triad.fits.notYetExperiences.filter((n) => !t.experiencesNotEvaluated.includes(n)));
          for (const n of t.experiencesNotEvaluated) {
            expect(names.has(n), n).toBe(true);
            expect(n).not.toMatch(/^(EXP|SK)-/);
            expect(targetsOf.get(n)!.some((id) => unobservable.has(id)), n).toBe(true);
          }
          evaluated += t.holdsExperiences.length + t.notYetExperiences.length;
        }
      }
    }
    expect(evaluated).toBeGreaterThan(0);
  });
  it("with no G7 facts the menu evaluates nothing (every name listed), and facts of the other simulation are refused", () => {
    for (const menu of allMenus()) for (const t of menu.triads) expect([t.holdsExperiences, t.notYetExperiences]).toEqual([[], []]);
    const facts = deriveExperiences(fixture("claims-flood-synthetic").entries(), FLOOD_CLAIM_MAP)!;
    expect(() => deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, wf, "ST-W-050", { experiences: facts })).toThrow(/the experience facts are of flooding-model/);
  });
});
