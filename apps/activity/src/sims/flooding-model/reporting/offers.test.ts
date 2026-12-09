// Plan 019, unit G7 (the owner's "And please draft the entries for the other flood pages", 2026-12-08; review sheet
// docs/pedagogy/review/flood-offers-2026-12-08.md, PROPOSED, NOT APPROVED; docs/completion/019-G7.md): the shape of
// flood's offers for the seven curriculum pages a1p7, a2p6, a3p4, a4p7, a5p2, a5p4 and a5p5, written as a2p1's and
// a4p5's were (plan 010, unit C8). As the open page's offer is tested (extractor-linked.test.ts, unit G2e): each field
// exactly, then the statements with the switch, then that `rate` takes the offer. Synthetic records only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { StreamEvent } from "@hazbot/contracts";
import { DESCRIPTOR_NEEDS, rate, readCtRuleSet, type ActivityOffer } from "@hazbot/reporting";
import pages from "../pages.json";
import { floodExtractor } from "./extractor";
import { floodEntries, floodRecord } from "./fixtures.testkit";
import { floodOffer } from "./offers";

const G7_PAGES = ["a1p7", "a2p6", "a3p4", "a4p7", "a5p2", "a5p4", "a5p5"] as const;
const SETTINGS = ["rain-amount", "storm-length", "starting-water-level", "time-period"];
const BASE_DISPLAYS = ["graph", "time-slider", "pause", "map-click", "map-layer", "permeability-layer"];

// The offer every flood curriculum page has with the switch off, given its gauges and levees.
const expected = (page: string, gauges: boolean, levees: boolean): ActivityOffer => ({
  activity: { sim: "flooding-model", page },
  runs: true,
  settings: [
    { name: "rain-amount", dimension: "materials" },
    { name: "storm-length", dimension: "time" },
    { name: "starting-water-level", dimension: "materials" },
    { name: "time-period", dimension: "materials" },
    ...(levees ? [{ name: "levees", dimension: "space" as const }] : []),
  ],
  zones: false,
  displays: [...BASE_DISPLAYS, ...(gauges ? ["gauge"] : []), ...(levees ? ["levee"] : [])] as ActivityOffer["displays"],
  thinkingBox: false,
  statements: [],
  competing: [],
});

describe("flood's offers for the seven other curriculum pages (unit G7)", () => {
  it("each has exactly the fields its pages.json row gives: gauges where a gauge tab is listed, levees where maxLevees is above 0", () => {
    expect(floodOffer("a1p7")).toEqual(expected("a1p7", false, false));
    expect(floodOffer("a2p6")).toEqual(expected("a2p6", true, false));
    expect(floodOffer("a3p4")).toEqual(expected("a3p4", true, false));
    expect(floodOffer("a4p7")).toEqual(expected("a4p7", true, true));
    expect(floodOffer("a5p2")).toEqual(expected("a5p2", true, false));
    expect(floodOffer("a5p4")).toEqual(expected("a5p4", true, false));
    expect(floodOffer("a5p5")).toEqual(expected("a5p5", true, true));
  });

  // Plan 020, unit PA3 (named edit; was the nine pages): a4p7 and a5p4 are retired into a4p5 and a5p5 and leave
  // pages.json; their offers stay (each retired page's own, above), so an old record still reports.
  it("every page of pages.json has an offer, read from its own tabs and maxLevees by C8's rule", () => {
    expect(pages.map((p) => p.id)).toEqual(["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"]);
    for (const p of pages) {
      const o = floodOffer(p.id);
      const gauges = /gauge\d/.test(p.params.tabs);
      const levees = Number(p.params.maxLevees) > 0;
      expect(o.displays.includes("gauge"), p.id).toBe(gauges);
      expect(o.displays.includes("levee"), p.id).toBe(levees);
      expect(o.settings.map((s) => s.name), p.id).toEqual(levees ? [...SETTINGS, "levees"] : SETTINGS);
      expect([o.thinkingBox, "companions" in o], p.id).toEqual([false, false]);
    }
  });

  it("a2p1 and a4p5 are unchanged by G7 (the replay's pages)", () => {
    expect(floodOffer("a2p1")).toEqual(expected("a2p1", false, false));
    expect(floodOffer("a4p5")).toEqual(expected("a4p5", true, true));
  });

  it("with statements=1: the page's approved statements by the table's pages, and their competing pairs; nothing else moves", () => {
    const on = (page: string) => floodOffer(page, { statements: true });
    const ids = (page: string) => on(page).statements.map((s) => `${s.id}${s.misconception ? " MC" : ""}`);
    expect(ids("a1p7")).toEqual(["ST-F-001", "ST-F-002 MC", "ST-F-003", "ST-F-004", "ST-F-009 MC", "ST-F-032", "ST-F-042"]);
    expect(on("a1p7").competing).toEqual([["ST-F-001", "ST-F-002"], ["ST-F-004", "ST-F-009"], ["ST-F-009", "ST-F-032"], ["ST-F-009", "ST-F-042"]]);
    expect(ids("a2p6")).toEqual(["ST-F-007", "ST-F-010 MC", "ST-F-011", "ST-F-012 MC", "ST-F-013", "ST-F-034"]);
    expect(on("a2p6").competing).toEqual([["ST-F-010", "ST-F-011"], ["ST-F-010", "ST-F-034"], ["ST-F-012", "ST-F-013"]]);
    expect(ids("a3p4")).toEqual(["ST-F-014", "ST-F-015 MC", "ST-F-016 MC", "ST-F-017 MC", "ST-F-018", "ST-F-033", "ST-F-035"]);
    expect(on("a3p4").competing).toEqual([["ST-F-014", "ST-F-015"], ["ST-F-015", "ST-F-035"], ["ST-F-017", "ST-F-033"]]);
    // Plan 020, unit PA3 (named edit; was a4p7's own five statements and two pairs): a4p7 is retired into a4p5, and a
    // retired page's statements are its survivor's, the union of the two pages' (a4p5's ST-F-019, 021, 022, 036 added).
    expect(ids("a4p7")).toEqual(["ST-F-018", "ST-F-019", "ST-F-020 MC", "ST-F-021", "ST-F-022", "ST-F-023", "ST-F-024 MC", "ST-F-025", "ST-F-036"]);
    expect(on("a4p7").competing).toEqual([["ST-F-018", "ST-F-024"], ["ST-F-019", "ST-F-020"], ["ST-F-020", "ST-F-023"], ["ST-F-020", "ST-F-036"]]);
    expect(ids("a5p2")).toEqual(["ST-F-009 MC", "ST-F-017 MC", "ST-F-022", "ST-F-026", "ST-F-032", "ST-F-033", "ST-F-042"]);
    expect(on("a5p2").competing).toEqual([["ST-F-009", "ST-F-032"], ["ST-F-009", "ST-F-042"], ["ST-F-017", "ST-F-022"], ["ST-F-017", "ST-F-033"]]);
    // Plan 020, unit PA3 (named edit; was a5p4's four and a5p5's four, one pair each): a5p4 is retired into a5p5, so
    // both name the union (ST-F-028 was on both) and both pairs.
    const a5Union = ["ST-F-015 MC", "ST-F-016 MC", "ST-F-027", "ST-F-028", "ST-F-029 MC", "ST-F-030", "ST-F-031"];
    expect(ids("a5p4")).toEqual(a5Union);
    expect(on("a5p4").competing).toEqual([["ST-F-015", "ST-F-027"], ["ST-F-029", "ST-F-031"]]);
    expect(ids("a5p5")).toEqual(a5Union);
    expect(on("a5p5").competing).toEqual([["ST-F-015", "ST-F-027"], ["ST-F-029", "ST-F-031"]]);
    for (const page of G7_PAGES) {
      const { statements: _a, competing: _b, ...restOn } = on(page);
      const { statements: _c, competing: _d, ...restOff } = floodOffer(page);
      expect(restOn, page).toEqual(restOff);
    }
  });

  it("the levee descriptor's need is met on a4p7 and a5p5 only; the gauge descriptors' on every page but a1p7", () => {
    for (const page of G7_PAGES) {
      expect(DESCRIPTOR_NEEDS["placed-or-removed-a-levee"](floodOffer(page)), page).toBe(page === "a4p7" || page === "a5p5");
      expect(DESCRIPTOR_NEEDS["opened-a-gauge"](floodOffer(page)), page).toBe(page !== "a1p7");
    }
  });

  it("rate (rule set 2) takes each offer: a record with a paused run, a gauge opened and, where offered, a levee placed is rated on its page", () => {
    const rs = readCtRuleSet(JSON.parse(readFileSync(new URL("../../../../../../packages/reporting/rules/ct-rules-2.json", import.meta.url), "utf8")));
    const ev = (name: string, data: unknown = {}): StreamEvent => ({ name, data, at: 0 });
    const start = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "present", activeTimePeriod: "present", levees: [] };
    for (const page of G7_PAGES) {
      const o = floodOffer(page);
      const stream: StreamEvent[] = [
        ...(o.displays.includes("gauge") ? [ev("SidePanelTabChanged", { value: "gauge1" })] : []),
        ...(o.displays.includes("levee") ? [ev("LeveeAdded", { x: 1, y: 1 })] : []),
        ev("SimulationStarted", start),
        ev("SimulationStopped"),
        ev("SimulationStarted", start),
        ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } }),
      ];
      const sid = `synthetic-g7-${page}`;
      const record = floodRecord(floodEntries(stream, sid, page), sid, page);
      const items = floodExtractor.extract(record);
      expect(items.map((i) => i.descriptor), page).toContain("paused-a-run-midway");
      if (o.displays.includes("gauge")) expect(items.map((i) => i.descriptor), page).toContain("opened-a-gauge");
      const { ratings } = rate(rs, { offers: [o], records: [record], items });
      const onPage = ratings.filter((r) => r.scope.kind === "activity" && r.scope.activity.page === page);
      expect(onPage.length, page).toBeGreaterThan(0);
      expect(onPage.find((r) => r.indicator === "1.2")!.state, page).not.toBe("no-opportunity");
    }
  });

  // The owner's answers of 2026-12-08, verbatim: "1) yes; 2) c; 3) go with your guess". C1 (c): a `thinking` switch.
  it("the thinking switch (C1 (c)): on every curriculum page it turns on the thinking box and nothing else; open keeps its box either way", () => {
    for (const p of pages) {
      for (const statements of [false, true]) {
        const off = floodOffer(p.id, { statements });
        const on = floodOffer(p.id, { statements, thinking: true });
        expect(off.thinkingBox, p.id).toBe(false);
        expect(on.thinkingBox, p.id).toBe(true);
        expect({ ...on, thinkingBox: false }, p.id).toEqual(off);
        expect(floodOffer(p.id, { statements, thinking: false }), p.id).toEqual(off);
        expect(DESCRIPTOR_NEEDS["cited-a-run-in-the-thinking-box"](off), p.id).toBe(false);
        expect(DESCRIPTOR_NEEDS["cited-a-run-in-the-thinking-box"](on), p.id).toBe(true);
      }
    }
    expect(floodOffer("open").thinkingBox).toBe(true);
    expect(floodOffer("open", { thinking: false }).thinkingBox).toBe(true);
    expect(floodOffer("open", { thinking: true })).toEqual(floodOffer("open"));
  });
});
