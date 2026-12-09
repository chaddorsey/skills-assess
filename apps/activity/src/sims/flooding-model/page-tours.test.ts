// Plan 019, unit F6 (OD11, proceeding on the best guess): flood's wordless page tours, `tour-<page>`, one per curriculum
// page, built from the approved flood affordance tours of that page (sims/flooding-model/scripts.ts). PROPOSED: the
// owner's sheet is docs/pedagogy/review/page-tours-flood.md. Each parses with flood's vocabulary and every action
// validates against it; each is wordless, of tier indicate, has no `moveTo`, ends clearPulse then goHome, and is exactly
// the page's affordance tours joined; what each shows is pinned (the sheet's rows 1 to 9).
// Unit M2 (owner's G2 marks, 2026-12-07; was: one tour per curriculum page, each every control the page has, PROPOSED):
// 3a B, each page's tour is only what is new against the page before it in FLOOD_PAGE_ORDER, a page with nothing new
// has no tour; APPROVED.
import { readFileSync } from "node:fs";
import { ACTION_SPECS, FLOOD_AFFORDANCES, FLOOD_LIVE_PAGE_IDS, FLOOD_PAGE_IDS, type Action, type Target } from "@hazbot/contracts";
import { FLOOD_PAGE_ORDER } from "../../curricula/geo-flood-678/index";
import { describe, expect, it } from "vitest";
import { createValidator } from "../../actions/validate";
import { parseScript, type Script } from "../../sources/script/language";
import { tourScriptName, wordlessOnly } from "../../features/tour";
import { floodAdapter } from "./adapter";
import { FLOOD_PAGE_TOURS, FLOOD_PAGE_TOURS_STATUS, floodPageBefore, floodPageTourParts, floodScripts } from "./scripts";

const vocabulary = floodAdapter.vocabulary;
const parsed = (name: string, text: string): Script => {
  const r = parseScript(text, vocabulary);
  if (!r.ok) throw new Error(`${name}: ${JSON.stringify(r.errors)}`);
  return r.script;
};
const actionsOf = (s: Script): Action[] => s.steps.flatMap((st) => (st.kind === "action" ? [st.action] : []));
const targetName = (t: Target): string => (t.kind === "anchor" ? `anchor:${t.id}` : t.kind === "region" ? `region:${t.region.name}` : t.kind);
const stops = (name: string): string[] => actionsOf(parsed(name, FLOOD_PAGE_TOURS[name]!)).filter((a) => a.type === "pointAt").map((a) => targetName((a as { target: Target }).target));
const SHEET = readFileSync(new URL("../../../../../docs/pedagogy/review/page-tours-flood.md", import.meta.url), "utf8");

// What each page's tour points at, in order (the sheet's "Points at" column).
const COMMON_HEAD = ["anchor:rain-intensity", "anchor:rain-duration", "anchor:starting-water-level"];
const COMMON_TAIL = ["anchor:maps-tab", "region:river-at-gauge-1", "region:river-at-gauge-2", "anchor:time-slider"];
const GAUGES = ["anchor:gauge-1-tab", "anchor:gauge-2-tab", "anchor:gauge-3-tab"];
const A = [...COMMON_HEAD, "anchor:graph-tab", ...COMMON_TAIL];
const B = [...COMMON_HEAD, "anchor:graph-tab", ...GAUGES, ...COMMON_TAIL];
const C = [...COMMON_HEAD, "anchor:levees-button", "anchor:graph-tab", ...GAUGES, ...COMMON_TAIL];
// What each page HAS (F6's pins, kept: the controls on each page).
const HAS: Readonly<Record<string, readonly string[]>> = { a1p7: A, a2p1: A, a2p6: B, a3p4: B, a4p5: C, a4p7: C, a5p2: B, a5p4: B, a5p5: C };
// Unit M2 (owner's G2 marks, 2026-12-07, 3a B; was PINNED = HAS, a tour on every page): what each page's tour points at,
// only what is new against the page before; a page absent here has no tour (a2p1, a3p4, a4p7, a5p2, a5p4).
const PINNED: Readonly<Record<string, readonly string[]>> = { a1p7: A, a2p6: GAUGES, a4p5: ["anchor:levees-button"], a5p5: ["anchor:levees-button"] };
const TOURED = ["a1p7", "a2p6", "a4p5", "a5p5"];

describe("flood's page tours (plan 019, F6; OD11)", () => {
  // Unit M2 (owner's G2 marks, 2026-12-07; was: "one per curriculum page", keys FLOOD_PAGE_IDS.map(tourScriptName), and
  // FLOOD_PAGE_TOURS_STATUS "PROPOSED"): one per page with something new (3a B), APPROVED.
  it("one per page with something new against the page before (a1p7, a2p6, a4p5, a5p5), named tour-<page>, beside flood's two existing scripts (unchanged); none for the other five pages or the open page", () => {
    // Plan 020, unit PA3 (named edit; was toEqual(FLOOD_PAGE_IDS)): a4p7 and a5p4 are retired into a4p5 and a5p5, so the
    // order is the seven pages served. The four tours, and what each points at, are unchanged: a5p5's page before is
    // now a5p2 (was a5p4), and against either the levee button is the one new control.
    expect(FLOOD_PAGE_ORDER).toEqual(FLOOD_LIVE_PAGE_IDS);
    expect(Object.keys(FLOOD_PAGE_TOURS)).toEqual(TOURED.map(tourScriptName));
    expect(floodAdapter.scripts).toBe(floodScripts);
    // Plan 021, unit OX5 (named edit; was toEqual(["tour", "claims-demo", ...TOURED.map(tourScriptName)]) and "open" in
    // the list of pages with no tour): + `tour-open` (OX-D14 (a)), last; it is not one of FLOOD_PAGE_TOURS (the open
    // page is not in FLOOD_PAGE_ORDER), and is tested in open-tour.test.ts.
    expect(Object.keys(floodScripts)).toEqual(["tour", "claims-demo", ...TOURED.map(tourScriptName), "tour-open"]);
    for (const [name, text] of Object.entries(FLOOD_PAGE_TOURS)) expect(floodScripts[name], name).toBe(text);
    expect(Object.hasOwn(FLOOD_PAGE_TOURS, tourScriptName("open"))).toBe(false);
    for (const p of ["a2p1", "a3p4", "a4p7", "a5p2", "a5p4"]) expect(Object.hasOwn(floodScripts, tourScriptName(p)), p).toBe(false);
    expect(FLOOD_PAGE_TOURS_STATUS).toBe("APPROVED");
  });

  it("the page before each page is the previous one in FLOOD_PAGE_ORDER; a1p7 has none", () => {
    // PA3 named edit (was [..., "a4p5", "a4p7", "a5p2", "a5p4"] over the nine): the seven pages served.
    expect(FLOOD_PAGE_ORDER.map((p) => floodPageBefore(p))).toEqual([null, "a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2"]);
    expect(floodPageBefore("open")).toBeNull();
  });

  it("each parses with flood's vocabulary, every action validates, and each is wordless, tier indicate, no moveTo, ending clearPulse then goHome", () => {
    const validator = createValidator(vocabulary);
    for (const [name, text] of Object.entries(FLOOD_PAGE_TOURS)) {
      const s = parsed(name, text);
      const actions = actionsOf(s);
      expect(actions.length, name).toBeGreaterThan(0);
      expect(s.steps.every((st) => st.kind === "action" || st.kind === "wait"), name).toBe(true);
      expect(wordlessOnly(s), name).toBe(true);
      for (const a of actions) {
        expect(validator.validateAction(a), `${name}: ${JSON.stringify(a)}`).toEqual({ ok: true, value: a });
        expect(ACTION_SPECS[a.type].words, `${name}: ${a.type}`).toBe(false);
        expect(ACTION_SPECS[a.type].tier, `${name}: ${a.type}`).toBe("indicate");
      }
      expect(actions.some((a) => a.type === "moveTo"), name).toBe(false);
      expect(actions.filter((a) => a.type === "goHome"), name).toHaveLength(1);
      expect(actions.slice(-2).map((a) => a.type), name).toEqual(["clearPulse", "goHome"]);
    }
  });

  // Unit M2 (owner's G2 marks, 2026-12-07, 3a B; was: the affordances on the page, on every page): the affordances on the
  // page and not on the page before.
  it("each is exactly the approved affordance tours new on its page, in the table's order, joined with one goHome at the end", () => {
    for (const page of FLOOD_PAGE_ORDER) { // PA3 named edit: was FLOOD_PAGE_IDS (the retired pages have no tour, no page before)
      const name = tourScriptName(page);
      const parts = floodPageTourParts(page);
      const before = floodPageBefore(page);
      const on = (a: (typeof FLOOD_AFFORDANCES)[number], p: string | null): boolean => p !== null && (a.pages as readonly string[]).includes(p);
      expect(parts.map((a) => a.id), page).toEqual(FLOOD_AFFORDANCES.filter((a) => a.tour !== null && on(a, page) && !on(a, before)).map((a) => a.id));
      if (parts.length === 0) {
        expect(FLOOD_PAGE_TOURS[name], page).toBeUndefined();
        continue;
      }
      const joined = parts.flatMap((a) => {
        const steps = parsed(a.id, a.tour!).steps;
        expect(steps.at(-1), a.id).toMatchObject({ kind: "action", action: { type: "goHome" } });
        return steps.slice(0, -1);
      });
      expect(parsed(name, FLOOD_PAGE_TOURS[name]!).steps.map((s) => ({ ...s, line: 0 }))).toEqual([...joined, parsed("home", "goHome\n").steps[0]!].map((s) => ({ ...s, line: 0 })));
    }
  });

  // Unit M2 (owner's G2 marks, 2026-12-07; was: every page's stops equal what the page has, PINNED = HAS).
  it("what each page tour points at is pinned: what is new against the page before", () => {
    for (const page of TOURED) expect(stops(tourScriptName(page)), page).toEqual(PINNED[page]);
    // The rule against F6's per-page sets: each tour's stops are the page's stops not on the page before.
    // PA3 named edit (was over FLOOD_PAGE_IDS, the nine): over the order of the seven pages served.
    for (const [i, page] of FLOOD_PAGE_ORDER.entries()) {
      const before = i === 0 ? [] : HAS[FLOOD_PAGE_ORDER[i - 1]!]!;
      const fresh = HAS[page]!.filter((t) => !before.includes(t));
      if (fresh.length === 0) expect(Object.hasOwn(FLOOD_PAGE_TOURS, tourScriptName(page)), page).toBe(false);
      else expect(stops(tourScriptName(page)), page).toEqual(fresh);
    }
  });

  // Unit M2 (owner's G2 marks, 2026-12-07; was: the sheet PROPOSED, every owner column empty): APPROVED, every row's
  // owner column "B" (3a=B) and the four general questions answered A (3b to 3e).
  it("the owner's sheet is APPROVED, has one row per page with the owner's mark B, and the general questions answered", () => {
    expect(SHEET).toMatch(/\*\*Status: APPROVED\*\*/);
    expect(SHEET).not.toMatch(/\*\*Status: PROPOSED\.\*\*/);
    // The approved sheet (2026-12-07) has a row for each of Concord's nine pages; PA3 does not edit an approved sheet.
    for (const [i, page] of FLOOD_PAGE_IDS.entries()) {
      const row = SHEET.split("\n").find((l) => l.startsWith(`| ${i + 1} | **${page}** (\`tour-${page}\`)`));
      expect(row, page).toBeDefined();
      expect(row!.trimEnd().endsWith("| B |"), `${page}: owner column B`).toBe(true);
    }
    for (const g of ["gen-flood-pt-gate", "gen-flood-pt-stop", "gen-flood-pt-length", "gen-flood-pt-next"]) expect(SHEET, g).toMatch(new RegExp(`\\*\\*${g}\\*\\*[\\s\\S]*?Owner: A\\b`));
  });
});
