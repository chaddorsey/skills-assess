// Plan 004, unit S3: the flood adapter, its curriculum pages (nine; seven after plan 020 PA3), and the
// registry entry. The page table is checked against
// `docs/sims/flooding-model/CURRICULUM.md`, read here, never copied.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_ANCHORS, FLOOD_BAR_ANCHORS, FLOOD_KEY, FLOOD_LIVE_PAGE_IDS, FLOOD_PAGE_IDS, FLOOD_RETIRED_PAGES } from "@hazbot/contracts";
import { simByKey, SIM_KEYS } from "../index";
import { resolveFrame } from "../../sim-frame";
import { floodAdapter, floodQuery } from "./adapter";
import { floodLayout } from "./layout";

const CURRICULUM = readFileSync(new URL("../../../../../docs/sims/flooding-model/CURRICULUM.md", import.meta.url), "utf8");

// Section 1a of CURRICULUM.md: one row per embed, the URL character for
// character, with literal newlines written as `\n`.
const exactUrls: Map<string, string> = new Map(
  [...CURRICULUM.matchAll(/^\| (A\dP\d+) \((?:ref )?(\d+)\) \| `(.*)` \|$/gm)].map((m) => [
    m[1]!.toLowerCase(),
    m[3]!.replace(/\\n/g, "\n"),
  ]),
);

// Section 1: the sim pages are the bold rows.
const simPageTitles: Map<string, string> = new Map(
  [...CURRICULUM.matchAll(/^\| \*\*(A\dP\d+)\*\* \| \*\*(.+?)\*\* \| \*\*yes\*\* \|/gm)].map((m) => [m[1]!.toLowerCase(), m[2]!]),
);

// The simulation's own reader (upstream/flooding-model/src/config.ts,
// getURLParam at 083868b), applied to the URL as a browser holds it.
function simReads(href: string, name: string): string | true | null {
  const results = new RegExp(`[?&]${name.replace(/[[\]]/g, "\\$&")}(=([^&#]*)|&|#|$)`).exec(href);
  if (!results) return null;
  if (!results[2]) return true;
  return decodeURIComponent(results[2].replace(/\+/g, " "));
}

// Every key the URL carries: the query split on `&`, with a leading `?` on a
// key dropped (the sim's `[?&]name=` matches `&?name=` too).
function keysOf(href: string): string[] {
  const q = new URL(href).search.slice(1);
  return q
    .split("&")
    .map((seg) => seg.replace(/^\?+/, "").split("=")[0]!)
    .filter((k) => k !== "");
}

describe("the flood pages", () => {
  const list = floodAdapter.pages.list;

  // Plan 020, unit PA3 (named edit; was: the nine pages, list equal to CURRICULUM.md's and FLOOD_PAGE_IDS): a4p7 and a5p4
  // are retired into a4p5 and a5p5 (FLOOD_RETIRED_PAGES), so the list is the seven pages served, in the curriculum's
  // order: CURRICULUM.md's nine without the retired two.
  it("are the seven embedding pages of sequence 678 served after PA3's combines, in the curriculum's order", () => {
    expect(simPageTitles.size).toBe(9);
    expect(exactUrls.size).toBe(9);
    expect([...FLOOD_PAGE_IDS]).toEqual([...simPageTitles.keys()]);
    expect(list.map((p) => p.id)).toEqual([...simPageTitles.keys()].filter((id) => !(id in FLOOD_RETIRED_PAGES)));
    expect(list.map((p) => p.id)).toEqual([...FLOOD_LIVE_PAGE_IDS]);
    for (const p of list) expect(p.title).toBe(simPageTitles.get(p.id));
    expect(FLOOD_RETIRED_PAGES).toEqual({ a4p7: "a4p5", a5p4: "a5p5" });
    expect(floodAdapter.pages.retired).toBe(FLOOD_RETIRED_PAGES);
  });

  // Plan 020, unit PA2 (named edit; was: every key of pages.json compared, with no exception): the owner's fixes 2
  // and 3 ("Turn on the past/present for 2. Add a Present for 3.") add timePeriodButtons=true to a3p4 and a5p4, a
  // deliberate departure from CURRICULUM.md's URLs; those keys are checked apart, every other key as before.
  // Plan 020, unit PA3 (named edit; was a3p4 and a5p4): a5p4 is retired into a5p5, whose URL carries a5p4's
  // timePeriodButtons=true (the combined page keeps fix 3's Present button).
  // Plan 031 iteration 3, I3-T4 (named edit; was a3p4 and a5p5 only): the owner's "start the user's first activity/run
  // with the rain amount set to Heavy" adds rainIntensity=heavy to a1p7, the simulation's own initial-slider parameter
  // (upstream config.ts `rainIntensity`), a deliberate departure from CURRICULUM.md's URL, checked apart.
  const PA2_ADDED: Readonly<Record<string, Readonly<Record<string, string>>>> = { a1p7: { rainIntensity: "heavy" }, a3p4: { timePeriodButtons: "true" }, a5p5: { timePeriodButtons: "true" } };
  it("each page id yields exactly CURRICULUM.md's key and value pairs", () => {
    for (const p of list) {
      const raw = exactUrls.get(p.id)!;
      // A browser's URL parser strips surrounding spaces and drops newlines.
      const href = new URL(raw.trim()).href;
      const added = PA2_ADDED[p.id] ?? {};
      for (const [key, value] of Object.entries(added)) expect((p.params as Record<string, string>)[key], `${p.id} ${key} (PA2)`).toBe(value);
      const params = Object.entries(p.params).filter(([key]) => !(key in added));
      expect(params.map(([key]) => key), p.id).toEqual(keysOf(href));
      for (const [key, value] of params) expect(value, `${p.id} ${key}`).toBe(simReads(href, key));
    }
  });

  it("matches the curriculum's per-page table on the values that switch things on", () => {
    const by = (id: string) => list.find((p) => p.id === id)!.params;
    expect(by("a1p7")).toMatchObject({ preset: "past", maxLevees: "0", tabs: "[maps,graph]", mapType: "topo", view3d: "true", extremeRain: "false", veryLongStorm: "false", activeTab: "graph" });
    expect(by("a2p6").rainStrength).toBe(" [0.0025, 0.005, 0.009, 0.02]");
    expect(by("a3p4")).toMatchObject({ preset: "present", tabs: "[maps,graph,gauge1,gauge2,gauge3]", mapType: "permeability", view3d: "true" });
    expect(by("a4p5").maxLevees).toBe("10");
    expect(by("a5p2")).not.toHaveProperty("view3d");
    expect(by("a5p2")).not.toHaveProperty("extremeRain");
    // Plan 020, unit PA3 (named edit; was a5p4's preset future, mapType perm and rainStrength): a5p4 is retired into
    // a5p5, which keeps its own street map and has the same preset and rainStrength.
    expect(by("a5p5")).toMatchObject({ preset: "future", mapType: "street", maxLevees: "10", rainStrength: "[0.0025,0.005,0.0125,0.01]", timePeriodButtons: "true" });
    // Six of the seven set view3d=true; A5P2 leaves it unset (PA3 named edit; was eight of the nine).
    expect(list.filter((p) => p.params.view3d === "true").map((p) => p.id)).toEqual(FLOOD_LIVE_PAGE_IDS.filter((id) => id !== "a5p2"));
  });

  it("builds a query the simulation reads back to the same values, with no newline or bare space", () => {
    for (const p of list) {
      const q = floodQuery(p);
      expect(q).not.toMatch(/[\s?#]/);
      const href = new URL(`http://localhost/sim/flooding-model/index.html?${q}`).href;
      expect(keysOf(href)).toEqual(Object.keys(p.params));
      for (const [key, value] of Object.entries(p.params)) expect(simReads(href, key), `${p.id} ${key}`).toBe(value);
    }
    expect(floodQuery(list.find((p) => p.id === "a2p1")!)).toBe(
      "permeabilityValues=[0.001,0.002,0.0008]&maxLevees=0&tabs=[maps,graph]&mapType=topo&activeTab=graph&extremeRain=false&view3d=true&preset=past&veryLongStorm=false",
    );
  });
});

describe("the flood adapter", () => {
  it("is registered under its key, after wildfire", () => {
    expect(FLOOD_KEY).toBe("flooding-model");
    expect(floodAdapter.key).toBe(FLOOD_KEY);
    expect(SIM_KEYS).toEqual(["wildfire-model", "flooding-model", "connected-bio-spaces", "evolution-readiness", "lab"]); // Plan 022, unit ER2 (P11 named edit); old value ["wildfire-model", "flooding-model", "connected-bio-spaces", "lab"]
    expect(simByKey("flooding-model")).toEqual({ ok: true, key: "flooding-model", adapter: floodAdapter });
  });

  it("resolves ?sim=flooding-model&page=<id> to that page's query, and defaults to the first page", () => {
    const r = resolveFrame("?sim=flooding-model&page=a3p4", simByKey);
    expect(r.ok && r.page.id).toBe("a3p4");
    expect(r.ok && r.params).toBe(floodQuery(floodAdapter.pages.list[3]!));
    const d = resolveFrame("?sim=flooding-model", simByKey);
    expect(d.ok && d.page.id).toBe("a1p7");
    const bad = resolveFrame("?sim=flooding-model&page=a2p3", simByKey);
    // PA3 named edit: the known pages are the seven served (was FLOOD_PAGE_IDS, the nine).
    expect(bad).toEqual({ ok: false, message: `Unknown page "a2p3" for the simulation "flooding-model". Known pages: ${FLOOD_LIVE_PAGE_IDS.join(", ")}.` });
  });

  // Plan 020, unit PA3: a retired page id loads the page that now serves it (SimPages.retired), with that page's query.
  it("resolves a retired page id (a4p7, a5p4) to its survivor (a4p5, a5p5)", () => {
    for (const [retired, survivor] of Object.entries(FLOOD_RETIRED_PAGES)) {
      const r = resolveFrame(`?sim=flooding-model&page=${retired}`, simByKey);
      expect(r.ok && r.page.id, retired).toBe(survivor);
      expect(r.ok && r.params, retired).toBe(floodQuery(floodAdapter.pages.list.find((p) => p.id === survivor)!));
    }
  });

  it("supplies none of the capabilities S9 does not build (K7: absent, not stubbed)", () => {
    for (const member of ["graphControl", "highlight", "predicates", "engine"] as const) {
      expect(floodAdapter, member).not.toHaveProperty(member);
    }
  });

  it("has an empty layout and vocabulary until S9 fills them, and every layout id is in the vocabulary (K3)", () => {
    // Plan 024, unit CM1 (CM-D9; a named edit): + `familyTable` (where the "Change my mind" table stands: centred at a
    // quarter of the frame's width, kept left of its middle, clear of the graph panel). Was the same object without it.
    // Plan 031, unit T (T2; a named edit): + `playControl` (the control a page tour ends on, features/tour-stops.ts). Was the
    // same object without it.
    expect(floodAdapter.layout).toEqual({ barControls: Object.keys(FLOOD_BAR_ANCHORS), panel: { slides: false, panelAnchor: "side-panel", tabAnchor: null }, reachPoints: true, reachControls: true, standAboveBar: true, familyTable: { centre: 0.25, right: 0.5 }, playControl: "start-stop-button" });
    expect(floodAdapter.vocabulary).toEqual({ anchors: FLOOD_ANCHORS, regions: ["gauge-1", "gauge-2", "gauge-3", "river-at-gauge-1", "river-at-gauge-2", "river-at-gauge-3", "poi-general-store", "poi-brookside-university", "poi-retirement-village", "poi-bend-elementary", "poi-grocery-store", "poi-hospital", "poi-airport", "poi-3d-movie-theater", "poi-silver-high-school", "poi-riverdale-mall", "poi-amusement-park"], graphSeries: ["flood-area"] });
    const ids = [...floodAdapter.layout.barControls, floodLayout.playControl];
    for (const id of ids) expect(Object.keys(floodAdapter.vocabulary.anchors)).toContain(id);
  });
});

describe("fixtures/flooding-model/log-stream-a2p1.jsonl", () => {
  it("is a stream of {name, data?, at} events with SimulationStarted and a natural SimulationEnded", () => {
    const stream = readFileSync(new URL("../../../../../fixtures/flooding-model/log-stream-a2p1.jsonl", import.meta.url), "utf8");
    const events = stream
      .split("\n")
      .filter((l) => l.trim() !== "")
      .map((l) => JSON.parse(l) as { name: string; data?: any; at: number });
    for (const e of events) {
      expect(Object.keys(e).filter((k) => k !== "data").sort()).toEqual(["at", "name"]);
      expect(typeof e.at).toBe("number");
    }
    const names = events.map((e) => e.name);
    expect(names).toContain("SimulationStarted");
    const started = events.find((e) => e.name === "SimulationStarted")!;
    expect(started.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", presetName: "past" });
    const ended = events.find((e) => e.name === "SimulationEnded")!;
    expect(ended.data.reason).toBe("ByItself");
    expect(ended.data.outcome.timeInDays).toBe(14);
    expect(names.indexOf("SimulationStarted")).toBeLessThan(names.indexOf("SimulationEnded"));
  });
});
