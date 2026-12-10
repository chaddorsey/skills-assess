// Plan 012, unit G14: affordance tours mapped to claim paths.
//  - the affordance table covers exactly the items G3's reveal conditions name;
//  - the claim -> affordances table (generated) equals an independent
//    derivation from G3 as the generated claim map carries it (vary; hold with
//    a value other than "not used"; read; a counterpart's for a claim that
//    points at one; none for a claim the model cannot show);
//  - each tour, as plan 009's page tours are tested (features/tour.test.ts):
//    it parses with the simulation's vocabulary, has only wordless actions of
//    tier indicate from the set lookAt, pointAt, pulse, clearPulse, goHome,
//    ends clearPulse then goHome, waits on no predicate, points only at its
//    affordance's targets, and every target it names is on screen when each
//    of its pages is entered (by the page tables);
//  - the three affordances with no tour each have no target (no anchor);
//  - the use fact on fixtures (literal), the student's events only;
//  - the menu offers the tour only for affordances the claim needs, that have
//    a tour on this page and that the record does not show used; nothing
//    without the facts; never a choice;
//  - no score in the new types.
import {
  ACTION_SPECS,
  FLOOD_AFFORDANCES,
  FLOOD_ANCHORS,
  FLOOD_CLAIM_AFFORDANCES,
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_PAGE_TABLE,
  FLOOD_RETIRED_PAGES,
  MOVES,
  WILDFIRE_AFFORDANCES,
  WILDFIRE_ANCHORS,
  WILDFIRE_CLAIM_AFFORDANCES,
  WILDFIRE_CLAIM_MAP,
  WILDFIRE_CLAIM_PATHS,
  WILDFIRE_PAGE_TABLE,
  type Action,
  type AffordanceEntry,
  type ClaimAffordances,
  type ClaimMap,
  type EvidenceEntry,
  type Target,
} from "@hazbot/contracts";
import type { ReachIn } from "@hazbot/sim-host";
import { floodMapLocator } from "@hazbot/sim-host/sims/flooding-model";
import { describe, expect, it } from "vitest";
import { wordlessOnly } from "../features/tour";
import { FLOOD_PAGES, floodAdapter } from "../sims/flooding-model/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { parseScript, type Script } from "../sources/script/language";
import { affordancesOf, deriveAffordanceUse } from "./affordances";
import { loadedFixtures } from "./load.testkit";
import { deriveTransitionMenu } from "./menu";
import { reachOf } from "./reach-fixtures.testkit";

const SIMS = [
  { sim: "wildfire-model" as const, map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS, table: WILDFIRE_AFFORDANCES, claims: WILDFIRE_CLAIM_AFFORDANCES, vocabulary: wildfireAdapter.vocabulary },
  { sim: "flooding-model" as const, map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS, table: FLOOD_AFFORDANCES, claims: FLOOD_CLAIM_AFFORDANCES, vocabulary: floodAdapter.vocabulary },
];

// ---- an independent derivation from G3 (the generated claim map) -------------------------

function derive(map: ClaimMap, ids: readonly string[]): ClaimAffordances[] {
  return map.claims.map((c) => {
    let reveal = c.reveal;
    let from: string | null = null;
    if (reveal.kind === "see-counterpart") {
      from = reveal.counterpart;
      reveal = map.claims.find((x) => x.id === from)!.reveal;
    }
    const via = new Map<string, Set<"vary" | "hold" | "read">>();
    const add = (id: string, v: "vary" | "hold" | "read") => via.set(id, (via.get(id) ?? new Set()).add(v));
    if (reveal.kind === "conditions") {
      for (const v of reveal.vary) add(v.id, "vary");
      for (const h of reveal.hold) if (!("same" in h && h.same === true) && "values" in h && h.values.some((x) => x !== "not used")) add(h.id, "hold");
      for (const r of reveal.read) add(r.display, "read");
    }
    return { claim: c.id, from, needs: ids.filter((id) => via.has(id)).map((id) => ({ affordance: id, via: (["vary", "hold", "read"] as const).filter((v) => via.get(id)!.has(v)) })) };
  });
}

const g3Items = (map: ClaimMap): Set<string> => {
  const out = new Set<string>();
  for (const c of map.claims) {
    if (c.reveal.kind !== "conditions") continue;
    for (const v of c.reveal.vary) out.add(v.id);
    for (const h of c.reveal.hold) out.add(h.id);
    for (const r of c.reveal.read) out.add(r.display);
  }
  return out;
};

describe("the affordance table covers exactly what G3's reveal conditions name", () => {
  for (const s of SIMS) {
    it(s.sim, () => {
      expect(new Set(s.table.map((a) => a.id))).toEqual(g3Items(s.map));
      expect(new Set(s.table.map((a) => a.id)).size).toBe(s.table.length);
    });
  }
  it("pinned: twelve each, and the three with no tour (no anchor)", () => {
    expect(WILDFIRE_AFFORDANCES.map((a) => a.id)).toEqual(["drought", "vegetation", "terrain", "wind-speed", "wind-direction", "spark-position", "fireline-button", "helitack-button", "graph", "map", "burn-index", "town-markers"]);
    expect(FLOOD_AFFORDANCES.map((a) => a.id)).toEqual(["rain-amount", "storm-length", "starting-water-level", "levees", "time-period", "graph", "gauge1", "gauge2", "gauge3", "maps", "map", "time-slider"]);
    const none = SIMS.flatMap((s) => s.table.filter((a) => a.tour === null).map((a) => `${s.sim} ${a.id}`));
    // Plan 013 (amendment to D5 of 2026-12-05): the flood map has a tour now (the owner approved it on 2026-12-05).
    expect(none).toEqual(["wildfire-model burn-index", "flooding-model time-period"]);
    expect(FLOOD_AFFORDANCES.find((a) => a.id === "map")!.tour).toBe(
      "lookAt region:river-at-gauge-1:0\npointAt region:river-at-gauge-1:0\nwait 1500ms\nlookAt region:river-at-gauge-2:0\npointAt region:river-at-gauge-2:0\nwait 1500ms\nclearPulse\ngoHome\n",
    );
    for (const s of SIMS) for (const a of s.table) expect(a.tour === null, `${s.sim} ${a.id}`).toBe(a.targets.length === 0);
  });
});

describe("the claim -> affordances table is derived from G3, not authored", () => {
  for (const s of SIMS) {
    it(`${s.sim}: equals an independent derivation from the claim map, one row per claim record in its order`, () => {
      expect(s.claims.map((c) => c.claim)).toEqual(s.map.claims.map((c) => c.id));
      expect(JSON.parse(JSON.stringify(s.claims))).toEqual(derive(s.map, s.table.map((a) => a.id)));
    });
  }
  it("spot checks: ST-W-003 takes ST-W-011's; ST-W-007 cannot be shown; ST-F-008 is the owner's example", () => {
    const w = (id: string) => WILDFIRE_CLAIM_AFFORDANCES.find((c) => c.claim === id)!;
    expect(w("ST-W-003")).toEqual({ ...w("ST-W-011"), claim: "ST-W-003", from: "ST-W-011" });
    expect(w("ST-W-007")).toEqual({ claim: "ST-W-007", from: null, needs: [] });
    expect(FLOOD_CLAIM_AFFORDANCES.find((c) => c.claim === "ST-F-008")).toEqual({
      claim: "ST-F-008",
      from: null,
      needs: [
        { affordance: "rain-amount", via: ["vary"] },
        { affordance: "storm-length", via: ["vary"] },
        { affordance: "starting-water-level", via: ["hold"] },
        { affordance: "graph", via: ["read"] },
      ],
    });
  });
});

// ---- the tours, as plan 009's are tested ----------------------------------------------

const actionsOf = (s: Script): Action[] => s.steps.flatMap((st) => (st.kind === "on" ? st.steps : [st])).flatMap((st) => (st.kind === "action" ? [st.action] : []));
const targetName = (t: Target): string => (t.kind === "anchor" ? `anchor:${t.id}` : t.kind === "region" ? `region:${t.region.name}:${t.region.index ?? 0}` : `${t.kind}`);
const targetsOf = (s: Script): string[] => [...new Set(actionsOf(s).flatMap((a) => ("target" in a ? [targetName(a.target as Target)] : a.type === "pulse" ? [`anchor:${a.anchor}`] : [])))];

// What is on screen when a page is entered (Setup and graph panels closed).
const OPENED_ONLY = new Set(["terrain-panel-container", "terrain-next", "terrain-wind", "right-panel"]);
function onEntry(sim: string, page: string): Set<string> {
  if (sim === "wildfire-model") {
    const row = WILDFIRE_PAGE_TABLE.find((r) => r.id === page)!;
    const anchors = Object.keys(WILDFIRE_ANCHORS).filter((id) => !OPENED_ONLY.has(id) && !(id === "fireline-button" && !row.tools.fireLine) && !(id === "helitack-button" && !row.tools.helitack));
    return new Set([
      ...anchors.map((id) => `anchor:${id}`),
      ...Array.from({ length: row.zoneCount }, (_, i) => `region:zone:${i}`),
      ...row.towns.map((_, i) => `region:town:${i}`),
    ]);
  }
  const row = FLOOD_PAGE_TABLE.find((r) => r.id === page)!;
  const shown = new Set<string>(row.displays);
  const anchors = Object.keys(FLOOD_ANCHORS).filter(
    (id) =>
      !(id === "levees-button" && !row.leveesAvailable) &&
      !(id === "graph-tab" && !shown.has("graph")) &&
      !(id === "maps-tab" && !shown.has("maps")) &&
      !(/^gauge-(\d)-tab$/.test(id) && !shown.has(`gauge${/\d/.exec(id)![0]}`)),
  );
  return new Set([
    ...anchors.map((id) => `anchor:${id}`),
    ...[1, 2, 3].filter((n) => shown.has(`gauge${n}`)).map((n) => `region:gauge-${n}:0`),
    ...floodPlacesOnEntry(row),
  ]);
}

// Plan 013 (amendment to D5 of 2026-12-05): the map's named places on a flood
// page, as the REAL region locator (`floodMapLocator`) gives them for the
// page's time period, over a model shaped like flood's Silver City preset
// (upstream src/presets.ts, getSilverCityPreset: 8000 m square, the three
// cross-sections' riverGauge points, the period's POI image). The page's own
// gauge tabs are left out here (the gauges are counted above, by `displays`).
// A place is "on screen at entry" when its centroid lies on the map's plane
// (cells 0..gridWidth-1, 0..gridHeight-1): at the default camera the whole
// plane is inside the canvas (docs/completion/013-N0.md item 4, measured for
// the points of interest). Whether a place is under flood's own controls at
// entry is a browser measurement, not modelled here.
const SILVER_CITY_RIVER_GAUGES = [
  { x: 187 / 300, y: 223 / 300 },
  { x: 44 / 300, y: 132 / 300 },
  { x: 184 / 300, y: 63 / 300 },
];
function floodPlacesOnEntry(row: (typeof FLOOD_PAGE_TABLE)[number]): string[] {
  // Plan 020, unit PA2 (named edit; was `expect(periods, ...one time period).toHaveLength(1)` and `periods[0]`): a3p4
  // and a5p4 offer every map through their Time Period buttons (pages.json timePeriodButtons=true), but each opens on
  // its preset's map, so the map on entry is pages.json's `preset`; every other page still offers exactly that one.
  // Plan 020, unit PA3 (named edit; was the row's own pages.json entry): a retired page (a4p7, a5p4) is no longer in
  // pages.json; it is read through the page that now serves it (FLOOD_RETIRED_PAGES), whose preset is the retired
  // page's own (present for a4p7 and a4p5, future for a5p4 and a5p5).
  const pageOf = (id: string) => FLOOD_PAGES.find((p) => p.id === ((FLOOD_RETIRED_PAGES as Readonly<Record<string, string>>)[id] ?? id))!;
  const periods = row.offered["time-period"];
  const preset = (pageOf(row.id).params as Record<string, string>).preset!;
  expect(periods as readonly string[], `${row.id}: the preset's map is offered`).toContain(preset);
  if (periods.length !== 1) expect((pageOf(row.id).params as Record<string, string>).timePeriodButtons, row.id).toBe("true");
  const period = preset;
  const crossSections = SILVER_CITY_RIVER_GAUGES.map((riverGauge) => ({ riverGauge }));
  const config = { tabs: [], modelWidth: 8000, modelHeight: 8000, crossSections, pointsOfInterestImg: `data/${period}-maps/${period}_map_03_point_of_interest_labels.png` };
  const grid = { gridWidth: 300, gridHeight: 300, planeWidth: 1, planeHeight: 1, ftToViewUnit: 1 / 8000 };
  const reach = { model: () => ({ ok: true, value: { sim: { config, crossSections }, grid, cellSize: 8000 / 300 } }) } as unknown as ReachIn;
  const regions = floodMapLocator.locate(reach)!.filter((r) => !r.name.startsWith("gauge-"));
  const onPlane = (r: (typeof regions)[number]) =>
    r.centroid.x >= 0 && r.centroid.x <= grid.gridWidth - 1 && r.centroid.y >= 0 && r.centroid.y <= grid.gridHeight - 1;
  return regions.filter(onPlane).map((r) => `region:${r.name}:${r.index}`);
}
const allPages = (sim: string): readonly string[] => (sim === "wildfire-model" ? WILDFIRE_PAGE_TABLE.map((r) => r.id) : FLOOD_PAGE_TABLE.map((r) => r.id));

describe("each tour (plan 009's pattern: look, point, pulse; no words, no hold, never operating)", () => {
  for (const s of SIMS) {
    for (const a of s.table.filter((x): x is AffordanceEntry & { tour: string } => x.tour !== null)) {
      it(`${s.sim} ${a.id}`, () => {
        const r = parseScript(a.tour, s.vocabulary);
        expect(r.ok, JSON.stringify(!r.ok && r.errors)).toBe(true);
        if (!r.ok) return;
        const acts = actionsOf(r.script);
        expect(wordlessOnly(r.script)).toBe(true);
        for (const x of acts) {
          expect(ACTION_SPECS[x.type].words, x.type).toBe(false);
          expect(ACTION_SPECS[x.type].tier, x.type).toBe("indicate");
          expect(["lookAt", "pointAt", "pulse", "clearPulse", "goHome"], x.type).toContain(x.type);
        }
        expect(acts.slice(-2).map((x) => x.type)).toEqual(["clearPulse", "goHome"]);
        // Only plain steps and fixed waits: no `wait for`, `on` or `hold` (flood has no predicates).
        expect(r.script.steps.every((st) => st.kind === "action" || st.kind === "wait"), a.tour).toBe(true);
        // Points only at the affordance's own targets.
        const targets = targetsOf(r.script);
        expect(targets.length).toBeGreaterThan(0);
        const own = a.targets.map((t) => (t.kind === "anchor" ? `anchor:${t.id}` : t.kind === "region" ? `region:${t.name}` : "graph"));
        for (const t of targets) expect(own, t).toContain(t.startsWith("region:") ? t.replace(/:\d+$/, "") : t);
        // Every target is on screen when each of its pages is entered; the pages
        // are exactly those, except terrain, narrowed to the pages that let the
        // student change it.
        const where = allPages(s.sim).filter((p) => targets.every((t) => onEntry(s.sim, p).has(t)));
        for (const p of a.pages) for (const t of targets) expect(onEntry(s.sim, p).has(t), `${p} ${t}`).toBe(true);
        if (a.id === "terrain") expect(a.pages).toEqual(WILDFIRE_PAGE_TABLE.filter((r) => r.offered.terrainEditable).map((r) => r.id));
        else expect(a.pages).toEqual(where);
      });
    }
  }
  it("no tour moves Hazbot (no moveTo or stepTo): plan 004 S9's bar-control placement defect cannot arise in one", () => {
    for (const s of SIMS) for (const a of s.table) if (a.tour) expect(a.tour, `${s.sim} ${a.id}`).not.toMatch(/^(moveTo|stepTo)\b/m);
  });
});

// ---- the use fact ---------------------------------------------------------------------

const fixture = (name: string): EvidenceEntry[] => loadedFixtures().find((f) => f.name === name)!.entries();

describe("the use fact: what the record shows of each affordance (the student's events only)", () => {
  it("claims-wildfire-synthetic (literal)", () => {
    expect(deriveAffordanceUse(fixture("claims-wildfire-synthetic"), "wildfire-model").affordances).toEqual([
      { id: "drought", observable: true, used: true, pieces: [{ page: "a2p3", seq: 12 }] },
      { id: "vegetation", observable: true, used: false, pieces: [] },
      { id: "terrain", observable: true, used: false, pieces: [] },
      { id: "wind-speed", observable: true, used: true, pieces: [{ page: "a2p3", seq: 26 }] },
      { id: "wind-direction", observable: true, used: true, pieces: [{ page: "a4p4", seq: 56 }] },
      { id: "spark-position", observable: true, used: true, pieces: [{ page: "a2p3", seq: 16 }, { page: "a2p3", seq: 18 }, { page: "a2p5", seq: 42 }, { page: "a2p5", seq: 44 }] },
      { id: "fireline-button", observable: true, used: true, pieces: [{ page: "a4p4", seq: 59 }, { page: "a4p4", seq: 65 }, { page: "a4p4", seq: 75 }] },
      { id: "helitack-button", observable: true, used: true, pieces: [{ page: "a4p4", seq: 60 }, { page: "a4p4", seq: 66 }, { page: "a4p4", seq: 76 }] },
      { id: "graph", observable: true, used: true, pieces: [{ page: "a2p3", seq: 23 }] },
      { id: "map", observable: false },
      { id: "burn-index", observable: false },
      { id: "town-markers", observable: false },
    ]);
  });
  it("claims-flood-synthetic (literal): the consulted fold's tabs, layers and slider; levees from LeveeAdded", () => {
    expect(deriveAffordanceUse(fixture("claims-flood-synthetic"), "flooding-model").affordances).toEqual([
      { id: "rain-amount", observable: true, used: false, pieces: [] },
      { id: "storm-length", observable: true, used: false, pieces: [] },
      { id: "starting-water-level", observable: true, used: false, pieces: [] },
      { id: "levees", observable: true, used: true, pieces: [{ page: "a4p5", seq: 37 }, { page: "a4p5", seq: 40 }] },
      { id: "time-period", observable: false },
      { id: "graph", observable: true, used: true, pieces: [{ page: "a5p4", seq: 20 }] },
      { id: "gauge1", observable: true, used: true, pieces: [{ page: "a3p4", seq: 8 }] },
      { id: "gauge2", observable: true, used: true, pieces: [{ page: "a5p4", seq: 19 }] },
      { id: "gauge3", observable: true, used: false, pieces: [] },
      { id: "maps", observable: true, used: true, pieces: [{ page: "a3p4", seq: 9 }] },
      { id: "map", observable: false },
      { id: "time-slider", observable: true, used: true, pieces: [{ page: "a5p4", seq: 27 }] },
    ]);
  });
  it("flood's settings: the student's RainIntensityUpdated and StormDurationUpdated (the captured a1p7 record)", () => {
    const facts = deriveAffordanceUse(fixture("flood-facts-captured-a1p7-two-runs"), "flooding-model").affordances;
    const used = (id: string) => facts.find((f) => f.id === id)!;
    expect(used("rain-amount")).toMatchObject({ observable: true, used: true });
    expect(used("storm-length")).toMatchObject({ observable: true, used: true });
    expect(facts.filter((f) => f.observable && f.used).map((f) => f.id)).toEqual(["rain-amount", "storm-length", "time-slider"]);
  });
  it("an event our own action caused (actor hazbot) never counts; the data key decides drought against vegetation", () => {
    const base = fixture("wildfire-engine-never-ran");
    const last = base.at(-1)!.seq;
    const page = base.find((e) => e.kind === "rung")!.rung;
    const ev = (seq: number, name: string, data: unknown, actor: string) => ({ seq, at: seq, rung: page, kind: "student-event", name, data, actor, assistance: "unaided", supportSeq: null }) as unknown as EvidenceEntry;
    const entries = [...base, ev(last + 1, "ChartTabShown", null, "hazbot"), ev(last + 2, "ZoneUpdated", { zone: 0, vegetation: "Grass" }, "student")];
    const f = deriveAffordanceUse(entries, "wildfire-model").affordances;
    const before = deriveAffordanceUse(base, "wildfire-model").affordances;
    expect(f.find((x) => x.id === "graph")).toEqual(before.find((x) => x.id === "graph"));
    expect(f.find((x) => x.id === "vegetation")).toEqual({ id: "vegetation", observable: true, used: true, pieces: [{ page, seq: last + 2 }] });
    expect(f.find((x) => x.id === "drought")).toEqual(before.find((x) => x.id === "drought"));
  });
  it("refuses a record of the other simulation", () => {
    expect(() => deriveAffordanceUse(fixture("claims-flood-synthetic"), "wildfire-model")).toThrow(/the record is of flooding-model/);
  });
});

// ---- the menu offers the tour ---------------------------------------------------------

describe("the menu offers tour:affordance for affordances a claim within reach needs and the student has not used", () => {
  it("claims-wildfire-synthetic on a4p4, ST-W-050: vegetation (held, not used) and the map (read, cannot be shown used); not wind, drought or the fire line (used)", () => {
    const entries = fixture("claims-wildfire-synthetic");
    const reach = reachOf("wildfire-model", entries);
    const use = deriveAffordanceUse(entries, "wildfire-model");
    const m = deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, reach, "ST-W-050", { affordanceUse: use });
    expect(m.items.find((i) => i.move === "tour:affordance")).toEqual({
      move: "tour:affordance",
      rung: null,
      feeds: [{ heading: "produced", now: "empty" }, { heading: "consulted", now: "not-derivable" }],
      about: ["vegetation", "map"],
      addresses: [],
      triads: [],
      channels: ["script", "proposal"],
      needsSwitches: [],
      notNow: [],
    });
    // Without the facts the menu cannot tell what is used, and offers no tour; the rest is the same.
    const without = deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, reach, "ST-W-050");
    expect(without.items.some((i) => i.move === "tour:affordance")).toBe(false);
    expect(without.items).toEqual(m.items.filter((i) => i.move !== "tour:affordance"));
  });
  it("claims-flood-synthetic on a4p5, ST-F-008: the three settings (script channel only); not the graph (consulted)", () => {
    const entries = fixture("claims-flood-synthetic");
    const reach = reachOf("flooding-model", entries);
    const m = deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, reach, "ST-F-008", { affordanceUse: deriveAffordanceUse(entries, "flooding-model") });
    expect(m.items.find((i) => i.move === "tour:affordance")).toMatchObject({ about: ["rain-amount", "storm-length", "starting-water-level"], feeds: [{ heading: "produced", now: "empty" }], channels: ["script"], notNow: [] });
  });
  it("a tour not on this page is not offered (the fire line on a2p3); every used affordance drops out; with all used, no item", () => {
    const entries = fixture("wildfire-engine-never-ran");
    const reach = reachOf("wildfire-model", entries);
    const use = deriveAffordanceUse(entries, "wildfire-model");
    for (const id of reach.withinReach) {
      const m = deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, reach, id, { affordanceUse: use });
      const t = m.items.find((i) => i.move === "tour:affordance");
      const needs = WILDFIRE_CLAIM_AFFORDANCES.find((c) => c.claim === id)!.needs.map((n) => n.affordance);
      const want = needs.filter((a) => {
        const e = WILDFIRE_AFFORDANCES.find((x) => x.id === a)!;
        const f = use.affordances.find((x) => x.id === a)!;
        return e.tour !== null && e.pages.includes(reach.page!) && !(f.observable && f.used);
      });
      expect(t?.about ?? [], id).toEqual(want);
      expect(t?.about ?? [], id).not.toContain("fireline-button");
    }
    const allUsed = { ...use, affordances: use.affordances.map((f) => (f.observable ? { ...f, used: true, pieces: [{ page: "a2p3", seq: 1 }] } : f)) };
    const usedMenu = deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, reach, "ST-W-001", { affordanceUse: allUsed });
    expect(usedMenu.items.some((i) => i.move === "tour:affordance")).toBe(false);
  });
  it("affordance facts of the other simulation are refused", () => {
    const entries = fixture("claims-flood-synthetic");
    const reach = reachOf("wildfire-model", fixture("claims-wildfire-synthetic"));
    expect(() => deriveTransitionMenu(WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, reach, "ST-W-050", { affordanceUse: deriveAffordanceUse(entries, "flooding-model") })).toThrow(/affordance facts are of flooding-model/);
  });
});

describe("no score in G14's types", () => {
  it("no field of the table, the derived table or the facts is named or holds a score, level, rank, weight or percentage", () => {
    const banned = /score|level|rank|weight|percent|average|grade|rating/i;
    const keys = (x: unknown, out = new Set<string>()): Set<string> => {
      if (Array.isArray(x)) x.forEach((v) => keys(v, out));
      else if (x !== null && typeof x === "object") for (const [k, v] of Object.entries(x)) (out.add(k), keys(v, out));
      return out;
    };
    const facts = loadedFixtures().map((f) => deriveAffordanceUse(f.entries(), f.sim));
    const all = [...keys([WILDFIRE_AFFORDANCES, FLOOD_AFFORDANCES, WILDFIRE_CLAIM_AFFORDANCES, FLOOD_CLAIM_AFFORDANCES, facts])];
    // "starting-water-level" is a setting id held as a value, never a key.
    expect(all.filter((k) => banned.test(k))).toEqual([]);
    // The only numbers are seqs of the record.
    const numbers: string[] = [];
    const walk = (x: unknown, path: string) => {
      if (typeof x === "number") numbers.push(path);
      else if (Array.isArray(x)) x.forEach((v) => walk(v, `${path}[]`));
      else if (x !== null && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, `${path}.${k}`);
    };
    walk([WILDFIRE_AFFORDANCES, FLOOD_AFFORDANCES, WILDFIRE_CLAIM_AFFORDANCES, FLOOD_CLAIM_AFFORDANCES], "tables");
    facts.forEach((f) => walk(f, "facts"));
    expect([...new Set(numbers)]).toEqual(["facts.affordances[].pieces[].seq"]);
  });
  it("the moves table's tour:affordance reaches exactly the affordances with a tour (both simulations, each once)", () => {
    const withTour = [...WILDFIRE_AFFORDANCES, ...FLOOD_AFFORDANCES].filter((a) => a.tour !== null).map((a) => a.id);
    expect(MOVES.find((m) => m.id === "tour:affordance")!.reaches).toEqual([...new Set(withTour)]);
  });
  it("affordancesOf gives each simulation's table", () => {
    expect(affordancesOf("wildfire-model")).toBe(WILDFIRE_AFFORDANCES);
    expect(affordancesOf("flooding-model")).toBe(FLOOD_AFFORDANCES);
  });
});
