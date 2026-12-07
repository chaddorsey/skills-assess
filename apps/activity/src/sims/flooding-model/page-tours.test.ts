// Plan 019, unit F6 (OD11, proceeding on the best guess): flood's wordless page tours, `tour-<page>`, one per curriculum
// page, built from the approved flood affordance tours of that page (sims/flooding-model/scripts.ts). PROPOSED: the
// owner's sheet is docs/pedagogy/review/page-tours-flood.md. Each parses with flood's vocabulary and every action
// validates against it; each is wordless, of tier indicate, has no `moveTo`, ends clearPulse then goHome, and is exactly
// the page's affordance tours joined; what each shows is pinned (the sheet's rows 1 to 9).
import { readFileSync } from "node:fs";
import { ACTION_SPECS, FLOOD_AFFORDANCES, FLOOD_PAGE_IDS, type Action, type Target } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createValidator } from "../../actions/validate";
import { parseScript, type Script } from "../../sources/script/language";
import { tourScriptName, wordlessOnly } from "../../features/tour";
import { floodAdapter } from "./adapter";
import { FLOOD_PAGE_TOURS, FLOOD_PAGE_TOURS_STATUS, floodPageTourParts, floodScripts } from "./scripts";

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
const PINNED: Readonly<Record<string, readonly string[]>> = { a1p7: A, a2p1: A, a2p6: B, a3p4: B, a4p5: C, a4p7: C, a5p2: B, a5p4: B, a5p5: C };

describe("flood's page tours (plan 019, F6; OD11)", () => {
  it("one per curriculum page, named tour-<page>, beside flood's two existing scripts (unchanged); none for the open page", () => {
    expect(Object.keys(FLOOD_PAGE_TOURS)).toEqual(FLOOD_PAGE_IDS.map(tourScriptName));
    expect(floodAdapter.scripts).toBe(floodScripts);
    expect(Object.keys(floodScripts)).toEqual(["tour", "claims-demo", ...FLOOD_PAGE_IDS.map(tourScriptName)]);
    for (const [name, text] of Object.entries(FLOOD_PAGE_TOURS)) expect(floodScripts[name], name).toBe(text);
    expect(Object.hasOwn(floodScripts, "tour-open")).toBe(false);
    expect(FLOOD_PAGE_TOURS_STATUS).toBe("PROPOSED");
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

  it("each is exactly the page's approved affordance tours, in the table's order, joined with one goHome at the end", () => {
    for (const page of FLOOD_PAGE_IDS) {
      const name = tourScriptName(page);
      const parts = floodPageTourParts(page);
      expect(parts.map((a) => a.id), page).toEqual(FLOOD_AFFORDANCES.filter((a) => a.tour !== null && (a.pages as readonly string[]).includes(page)).map((a) => a.id));
      const joined = parts.flatMap((a) => {
        const steps = parsed(a.id, a.tour!).steps;
        expect(steps.at(-1), a.id).toMatchObject({ kind: "action", action: { type: "goHome" } });
        return steps.slice(0, -1);
      });
      expect(parsed(name, FLOOD_PAGE_TOURS[name]!).steps.map((s) => ({ ...s, line: 0 }))).toEqual([...joined, parsed("home", "goHome\n").steps[0]!].map((s) => ({ ...s, line: 0 })));
    }
  });

  it("what each page tour points at is pinned, and every target is on its page (the affordances' pages)", () => {
    for (const page of FLOOD_PAGE_IDS) expect(stops(tourScriptName(page)), page).toEqual(PINNED[page]);
  });

  it("the owner's sheet is PROPOSED, has one row per page tour with an empty owner column, and names each tour's stops", () => {
    expect(SHEET).toMatch(/\*\*Status: PROPOSED\.\*\*/);
    for (const [i, page] of FLOOD_PAGE_IDS.entries()) {
      const row = SHEET.split("\n").find((l) => l.startsWith(`| ${i + 1} | **${page}** (\`tour-${page}\`)`));
      expect(row, page).toBeDefined();
      expect(row!.trimEnd().endsWith("|  |"), `${page}: owner column empty`).toBe(true);
    }
  });
});
