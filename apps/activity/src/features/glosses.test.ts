// @vitest-environment jsdom
// Plan 018, unit P3 (docs/completion/018-P3.md): glosses and keys at first use (answers c1, d2, d3, d4), behind
// glosses=1, words only through the wording table (TD5).
import { FLOOD_ANCHORS, FLOOD_FRAMING_WORDS, FLOOD_SCAFFOLD_WORDS, FLOOD_TOUR_GLOSS_WORDS, type AnchorLookup, type EvidenceEntry, type FloodSeenEnoughMoment, type Rect } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { curveSeries, HEAVY_LONG, LiveRecord, prefixOf, type Curve } from "../sims/flooding-model/seen-enough.testkit";
import { LAB_GLOSSES } from "../curricula/geo-flood-678/glosses";
import {
  FLOOD_GLOSSES,
  GLOSS_CLEARANCE_PX,
  GLOSS_GAP_PX,
  glossActEvents,
  glossesDue,
  GLOSS_MOMENT_HOLD_MS,
  glossLines,
  mountGlosses,
  placeGloss,
  rectGap,
  simBands,
  type GlossDue,
  type MomentsOf,
} from "./glosses";

const short = (d: GlossDue[]) => d.map((x) => [x.gloss, x.seq, x.anchor, x.value]);
const seqOf = (r: LiveRecord) => r.entries().at(-1)!.seq;

// Every act of the table, then each again: due once each, at the first matching event.
function allActs(r: LiveRecord): Record<string, number> {
  const at: Record<string, number> = {};
  const ev = (name: string, data?: unknown, key?: string) => {
    r.ev(name, data);
    if (key) at[key] = seqOf(r);
  };
  ev("RainIntensityUpdated", { value: "Heavy" }, "rain");
  ev("RainIntensityUpdated", { value: "Light" });
  ev("RainIntensityUpdated", { value: "Ext" }, "ext");
  ev("RainIntensityUpdated", { value: "Ext" });
  ev("StormDurationUpdated", { value: "Long" }, "storm");
  ev("StormDurationUpdated", { value: "Short" });
  ev("StartingWaterLevelUpdated", { value: "High" }, "water");
  ev("StartingWaterLevelUpdated", { value: "Low" });
  ev("AddRemoveLeveeModeEnabled", undefined, "levee");
  ev("AddRemoveLeveeModeDisabled");
  ev("AddRemoveLeveeModeEnabled");
  // Plan 031, unit K (K1; named edit; was without the key "maps"): the Maps tab's press brings the tour-maps gloss.
  ev("SidePanelTabChanged", { value: "maps" }, "maps");
  ev("SidePanelTabChanged", { value: "gauge2" }, "gauge");
  ev("SidePanelTabChanged", { value: "gauge1" });
  ev("MapLayerChanged", { value: "street" });
  ev("MapLayerChanged", { value: "topo" }, "topo");
  ev("MapLayerChanged", { value: "permeability" }, "perm");
  ev("MapLayerChanged", { value: "topo" });
  ev("MapLayerChanged", { value: "permeability" });
  ev("TimePeriodChanged", { value: "past" }, "period");
  ev("TimePeriodChanged", { value: "future" });
  // Plan 031, unit K (K1; added): the time slider (tour-time-slider), twice.
  ev("TimeSliderChanged", { value: 5 }, "slider");
  ev("TimeSliderChanged", { value: 9 });
  return at;
}

const none: MomentsOf = () => [];

describe("when: each gloss at the first matching student event, never again in the visit", () => {
  it("the literal due list over every act of the table, each act twice", () => {
    const r = new LiveRecord("open", "p3-acts");
    const at = allActs(r);
    r.start();
    at.start = seqOf(r);
    r.ev("SimulationEnded", { reason: "SimulationRestarted", outcome: {} });
    r.ev("SimulationRestarted");
    r.start();
    at.start2 = seqOf(r);
    r.ev("SimulationEnded", { reason: "ByItself", outcome: {} });
    at.end = seqOf(r);
    r.restart().start().ev("SimulationEnded", { reason: "ByItself", outcome: {} });
    // Plan 031, unit K (K1; named edit; was the eleven glosses without tour-maps, tour-time-slider and tour-start): the
    // round-12 glosses are first-use glosses now. Start brings two anchors' glosses; one control's per act (table order):
    // the graph tab's at the first Start, the Start button's at the second.
    expect(short(glossesDue(r.entries(), "open", FLOOD_GLOSSES, none))).toEqual([
      ["amount-of-rain", at.rain, "rain-intensity", "Heavy"],
      ["extreme", at.ext, "rain-intensity", "Ext"],
      ["storm-duration", at.storm, "rain-duration", "Long"],
      ["starting-water-level", at.water, "starting-water-level", "High"],
      ["levee", at.levee, "levees-button", null],
      ["tour-maps", at.maps, "maps-tab", "maps"],
      ["gauge", at.gauge, "gauge-2-tab", "gauge2"],
      ["topographic", at.topo, "maps-tab", "topo"],
      ["permeability", at.perm, "maps-tab", "permeability"],
      ["map-title", at.period, "maps-tab", "past"],
      ["tour-time-slider", at.slider, "time-slider", null],
      ["graph", at.start, "graph-tab", null],
      ["tour-start", at.start2, "start-stop-button", null],
      ["graph-end", at.end, "graph-tab", null],
    ]);
  });

  it("the first Ext as the first rain change brings both rain glosses at that one event", () => {
    const r = new LiveRecord("a5p2", "p3-ext-first");
    r.ev("RainIntensityUpdated", { value: "Ext" });
    expect(short(glossesDue(r.entries(), "a5p2", FLOOD_GLOSSES, none))).toEqual([
      ["amount-of-rain", seqOf(r), "rain-intensity", "Ext"],
      ["extreme", seqOf(r), "rain-intensity", "Ext"],
    ]);
  });

  it("a new visit to the page brings them again; a visit to another page brings none for this page", () => {
    const r = new LiveRecord("a2p1", "p3-visits");
    r.ev("RainIntensityUpdated", { value: "Heavy" });
    const first = seqOf(r);
    r.rung("a2p6");
    r.ev("RainIntensityUpdated", { value: "Light" });
    r.rung("a2p1");
    r.ev("RainIntensityUpdated", { value: "Med" });
    const again = seqOf(r);
    r.ev("RainIntensityUpdated", { value: "Heavy" });
    expect(short(glossesDue(r.entries(), "a2p1", FLOOD_GLOSSES, none))).toEqual([
      ["amount-of-rain", first, "rain-intensity", "Heavy"],
      ["amount-of-rain", again, "rain-intensity", "Med"],
    ]);
  });

  it("an event that is not the student's brings none", () => {
    const entries = [
      { seq: 1, at: 1, rung: null, kind: "rung", enteredRung: "a2p1" },
      { seq: 2, at: 2, rung: "a2p1", kind: "student-event", name: "RainIntensityUpdated", data: { value: "Heavy" }, actor: "hazbot", causeSeq: null },
    ] as unknown as EvidenceEntry[];
    expect(glossesDue(entries, "a2p1", FLOOD_GLOSSES, none)).toEqual([]);
  });
});

describe('"floodplain" (answer d2): only at the first seen-enough moment with flooded area', () => {
  it("a2p1, Heavy and Long: no moment at a pause before any flooding; the gloss at the pause read past the peak, once", () => {
    const long = curveSeries(HEAVY_LONG, 337);
    const r = new LiveRecord("a2p1", "p3-floodplain");
    r.start({ storm: 3 }).pause(50, long);
    const early = r.entries().filter((e) => e.kind === "time-course").at(-1)!.seq;
    r.resume().pause(101, long);
    const course = r.entries().filter((e) => e.kind === "time-course").at(-1)!.seq;
    r.resume().pause(120, long).resume().cut("restart", 130, prefixOf(long, 126));
    const entries = r.entries();
    const moments = buildFloodSnapshot(entries, "a2p1", undefined, { tiers: true }).seenEnough!.moments;
    // Before: the series up to hour 50 holds no water (the curve starts at hour 60): no moment at the early read.
    expect(moments.filter((m) => m.courseSeq === early)).toEqual([]);
    expect(moments.some((m) => m.courseSeq === course)).toBe(true);
    const due = glossesDue(entries, "a2p1").filter((d) => d.gloss === "floodplain");
    expect(short(due)).toEqual([["floodplain", course, "side-panel", null]]);
    // Never before a seen-enough moment with flooded area: no moment exists at any entry before `course`.
    expect(moments.filter((m) => m.courseSeq < course)).toEqual([]);
  });

  it("a moment whose read has no flooded area up to its hour does not bring it; a later flooded one does", () => {
    const r = new LiveRecord("a2p1", "p3-floodplain-stub");
    const dry: Curve = { from: 60, peakHour: 96, until: 188, peak: 0.8 };
    r.start({ storm: 3 }).pause(101, curveSeries(dry, 337));
    const dryCourse = r.entries().at(-1)!.seq;
    r.resume().pause(120, curveSeries(HEAVY_LONG, 337));
    const wetCourse = r.entries().at(-1)!.seq;
    const moment = (courseSeq: number, hour: number): FloodSeenEnoughMoment => ({ claim: "ST-F-001", condition: "A", startedSeq: 2, run: null, seq: courseSeq - 1, courseSeq, hour, how: "pause", staleHours: null, with: [] });
    // The stub stands in for the snapshot: one moment at each read; the dry one first.
    const stub: MomentsOf = (entries) => [dryCourse, wetCourse].filter((s) => entries.some((e) => e.seq === s)).map((s) => moment(s, 100));
    expect(short(glossesDue(r.entries(), "a2p1", FLOOD_GLOSSES, stub).filter((d) => d.gloss === "floodplain"))).toEqual([["floodplain", wetCourse, "side-panel", null]]);
    // A flooded read but the moment's hour before the water came (hour 55; the curve floods from hour 61): not flooded up to its hour.
    const early: MomentsOf = (entries) => (entries.some((e) => e.seq === wetCourse) ? [moment(wetCourse, 55)] : []);
    expect(glossesDue(r.entries(), "a2p1", FLOOD_GLOSSES, early).filter((d) => d.gloss === "floodplain")).toEqual([]);
  });

  it("with no time-course entry in the record (facts=1 off) there is never a floodplain gloss", () => {
    const r = new LiveRecord("a2p1", "p3-no-facts");
    r.start({ storm: 3 }).pause(101).resume().cut("restart", 130);
    expect(glossesDue(r.entries(), "a2p1").filter((d) => d.gloss === "floodplain")).toEqual([]);
  });
});

describe("what: words only through the wording table (TD5)", () => {
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): every gloss row is approved, so without drafts=1 each gloss has its lines, none marked (was:
  // "with every row a draft and no drafts=1, no gloss has a line", each toEqual([])).
  it("with every row approved and no drafts=1, each gloss has the same lines as with drafts=1, none marked a draft", () => {
    for (const g of FLOOD_GLOSSES) for (const search of ["", "?glosses=1", "?glosses=1&drafts=0", "?drafts=true"]) {
      const lines = glossLines(g, "past", search);
      expect(lines).toEqual(glossLines(g, "past", "?glosses=1&drafts=1"));
      for (const l of lines) expect(l.draft).toBe(false);
    }
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the rows are approved (was: "every row used is a draft today ... marked a draft", status "draft",
  // l.draft true).
  it("every row used is approved; with drafts=1 each line is the row's own words, not marked", () => {
    // Named edit (plan 020, unit FR2): the invitations' rows are flood's framing rows (FLOOD_FRAMING_WORDS), read with
    // the flood table's. Was new Map(FLOOD_SCAFFOLD_WORDS.map(...)).
    // Plan 031, unit G (named edit; was without FLOOD_TOUR_GLOSS_WORDS): and the tour-only glosses' rows.
    const byId = new Map([...FLOOD_SCAFFOLD_WORDS, ...FLOOD_FRAMING_WORDS, ...FLOOD_TOUR_GLOSS_WORDS].map((r) => [r.id, r]));
    const rows = [...new Set(FLOOD_GLOSSES.flatMap((g) => g.lines.map((l) => l.row)))];
    // Unit W1m (owner's W1 marks; was … "W4-levee-tool", "W4-read-graph", "W4-flood-size", …): W4-read-graph is the key
    // under the graph now (features/marks.ts), not a line of the graph gloss.
    // Named edit (plan 020, unit FR2): the two invitations' rows, last (was the list ending "W10-floodplain").
    // Plan 031, unit G (named edit; was the list ending "W-FR-a5p4-aff-1"): the six tour-only glosses' rows, last.
    // Plan 031, unit K (K1; named edit; was ending "W4-tour-start", "W4-tour-question", "W4-tour-notebook", "W4-tour-lab-tabs"): the three rows
    // on page anchors are not in the table (no first use can be read there; curricula/geo-flood-678/glosses.ts).
    expect(rows).toEqual(["W4-amount-of-rain", "W4-extreme", "W4-storm-duration", "W4-starting-water-level", "W4-levee-word", "W4-levee-tool", "W4-flood-size", "W4-graph-hover", "W4-river-stage", "W4-cross-section", "W4-topographic", "W12-permeability", "W4-map-title", "W10-floodplain", "W-FR-a3p4-aff-1", "W-FR-a5p4-aff-1", "W4-tour-maps", "W4-tour-time-slider", "W4-tour-start"]);
    for (const id of rows) expect(byId.get(id)!.status).toBe("approved");
    for (const g of FLOOD_GLOSSES) {
      const lines = glossLines(g, g.id === "map-title" ? "future" : null, "?glosses=1&drafts=1");
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) {
        expect(l.draft).toBe(false);
        const row = byId.get(l.row)!;
        expect(row.text === l.text || row.parts.includes(l.text)).toBe(true);
      }
    }
    const gauge = glossLines(FLOOD_GLOSSES.find((g) => g.id === "gauge")!, "gauge1", "?drafts=1").map((l) => l.text);
    expect(gauge).toEqual([byId.get("W4-river-stage")!.text, ...byId.get("W4-cross-section")!.parts]);
    const title = (v: string) => glossLines(FLOOD_GLOSSES.find((g) => g.id === "map-title")!, v, "?drafts=1").map((l) => l.text);
    const parts = byId.get("W4-map-title")!.parts;
    expect(title("past")).toEqual([parts[0], parts[3]]);
    expect(title("present")).toEqual([parts[1], parts[3]]);
    expect(title("future")).toEqual([parts[2], parts[3]]);
  });

  it('answers d3 and d4: no line names how factors act together; the W11 card rows are not used; "permeability" is W12, at the map layer', () => {
    const texts = FLOOD_GLOSSES.flatMap((g) => glossLines(g, "past", "?drafts=1").map((l) => l.text.toLowerCase()));
    for (const t of texts) for (const w of ["together", "decide", "because", "cause", "depends"]) expect(t).not.toContain(w);
    expect(FLOOD_GLOSSES.some((g) => g.lines.some((l) => l.row.startsWith("W11")))).toBe(false);
    const perm = FLOOD_GLOSSES.find((g) => g.id === "permeability")!;
    expect(perm.lines).toEqual([{ row: "W12-permeability" }]);
    expect(perm.when).toEqual({ event: "MapLayerChanged", values: ["permeability"] });
    const floodplain = FLOOD_GLOSSES.filter((g) => g.lines.some((l) => l.row === "W10-floodplain"));
    expect(floodplain.map((g) => g.when)).toEqual([{ seenFlooded: true }]);
  });

  // Plan 031, unit G (named edit; was every anchor in the flood vocabulary): or, for a tour-only gloss, a page anchor
  // (page:question, page:notebook) or a companion model tab (model-tab:lab:*) that the open page's tour rings.
  // Plan 031, unit K (K1; named edit; was with the tour-only exception): no tour-only gloss is left, so every anchor is the simulation's.
  it("every anchor the table names is in the flood vocabulary", () => {
    for (const g of FLOOD_GLOSSES)
      for (const a of typeof g.anchor === "string" ? [g.anchor] : Object.values(g.anchor)) expect(Object.keys(FLOOD_ANCHORS)).toContain(a);
  });

  // Plan 031, unit K (K1; replaces unit G's "a tour-only gloss is never due"): the round-12 glosses are first-use
  // glosses, each due at its control's first act in a visit; the page-anchor rows have no entry; the Lab's three are due
  // at the Lab's own acts.
  it("plan 031 K1: the round-12 glosses are first-use glosses (flood's three, the Lab's three)", () => {
    expect(FLOOD_GLOSSES.filter((g) => g.id.startsWith("tour-")).map((g) => [g.id, g.anchor, g.when])).toEqual([
      ["tour-maps", "maps-tab", { event: "SidePanelTabChanged", values: ["maps"] }],
      ["tour-time-slider", "time-slider", { event: "TimeSliderChanged" }],
      ["tour-start", "start-stop-button", { event: "SimulationStarted" }],
    ]);
    for (const row of ["W4-tour-question", "W4-tour-notebook", "W4-tour-lab-tabs"]) expect(FLOOD_GLOSSES.some((g) => g.lines.some((l) => l.row === row))).toBe(false);
    const r = new LiveRecord("a1p7", "k031-first-use");
    r.ev("TimeSliderChanged", { value: 4 });
    const slid = seqOf(r);
    r.ev("TimeSliderChanged", { value: 6 });
    r.ev("SidePanelTabChanged", { value: "maps" });
    const maps = seqOf(r);
    expect(short(glossesDue(r.entries(), "a1p7", FLOOD_GLOSSES, none))).toEqual([
      ["tour-time-slider", slid, "time-slider", null],
      ["tour-maps", maps, "maps-tab", "maps"],
    ]);
    expect(LAB_GLOSSES.map((g) => [g.id, g.anchor, g.when])).toEqual([
      ["tour-lab-water", "template-pulldown", { event: "PulldownChanged" }],
      ["tour-lab-rain", "rain-slider", { event: "SliderChanged" }],
      ["tour-lab-start", "start-pause", { event: "StartedModel" }],
    ]);
    const lab = new LiveRecord("a2p5", "k031-lab");
    lab.ev("SliderChanged", { id: "rainSlider" });
    const rain = seqOf(lab);
    lab.ev("StartedModel", {});
    const started = seqOf(lab);
    lab.ev("StartedModel", {});
    expect(short(glossesDue(lab.entries(), "a2p5", LAB_GLOSSES, none))).toEqual([
      ["tour-lab-rain", rain, "rain-slider", null],
      ["tour-lab-start", started, "start-pause", null],
    ]);
    // and the Lab's acts end a showing gloss (the table's own triggers)
    for (const e of ["PulldownChanged", "SliderChanged", "StartedModel"]) expect(glossActEvents(LAB_GLOSSES).has(e)).toBe(true);
  });
});

describe("where: simBands", () => {
  it("the bar band from the highest bar control to the frame's bottom; the top band down to the side panel", () => {
    const frame: Rect = { x: 160, y: 15, width: 1260, height: 805 };
    expect(simBands(frame, [{ x: 440, y: 773, width: 80, height: 28 }, { x: 724, y: 743, width: 64, height: 76 }], { x: 795, y: 38, width: 625, height: 715 })).toEqual([
      { x: 160, y: 743, width: 1260, height: 77 },
      { x: 160, y: 15, width: 1260, height: 23 },
    ]);
    expect(simBands(frame, [], null)).toEqual([]);
  });
});

describe("where: placeGloss never over an anchor", () => {
  const bounds: Rect = { x: 0, y: 0, width: 1440, height: 900 };
  const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  it("beside a bar control with neighbours: free of every obstacle, at least the gap from the anchor, within bounds", () => {
    const bar: Rect[] = [
      { x: 20, y: 773, width: 160, height: 28 },
      { x: 200, y: 782, width: 120, height: 30 },
      { x: 340, y: 743, width: 60, height: 60 },
      { x: 720, y: 0, width: 720, height: 740 },
    ];
    const at = placeGloss(bar[0]!, { width: 240, height: 40 }, bar, bounds)!;
    expect(at).not.toBeNull();
    for (const o of bar) expect(overlaps(at, { x: o.x - GLOSS_CLEARANCE_PX, y: o.y - GLOSS_CLEARANCE_PX, width: o.width + 2 * GLOSS_CLEARANCE_PX, height: o.height + 2 * GLOSS_CLEARANCE_PX })).toBe(false);
    expect(rectGap(at, bar[0]!)).toBeGreaterThanOrEqual(GLOSS_GAP_PX);
    expect(at.x).toBeGreaterThanOrEqual(0);
    expect(at.y + at.height).toBeLessThanOrEqual(900);
  });

  it("a tab inside a side panel that reaches the frame's top: the box goes left of the panel, over the map", () => {
    const panel: Rect = { x: 720, y: 0, width: 720, height: 740 };
    const tab: Rect = { x: 730, y: 10, width: 80, height: 30 };
    const at = placeGloss(tab, { width: 240, height: 50 }, [panel, tab], bounds)!;
    expect(at.x + at.width).toBeLessThanOrEqual(panel.x - GLOSS_CLEARANCE_PX);
  });

  it("no free place: null (the gloss is then not shown)", () => {
    const anchor: Rect = { x: 100, y: 100, width: 50, height: 20 };
    expect(placeGloss(anchor, { width: 200, height: 40 }, [bounds], bounds)).toBeNull();
    expect(placeGloss(anchor, { width: 0, height: 0 }, [], bounds)).toBeNull();
  });
});

describe("the page: mountGlosses", () => {
  const frame = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900, x: 0, y: 0, right: 1440, bottom: 900, toJSON: () => ({}) }) } as unknown as HTMLIFrameElement;
  const rects: Record<string, Rect> = {
    "side-panel": { x: 720, y: 50, width: 720, height: 690 },
    "maps-tab": { x: 730, y: 50, width: 80, height: 30 },
    "graph-tab": { x: 815, y: 50, width: 80, height: 30 },
    "rain-intensity": { x: 20, y: 773, width: 160, height: 28 },
    "rain-duration": { x: 200, y: 782, width: 120, height: 30 },
    "starting-water-level": { x: 340, y: 773, width: 160, height: 28 },
    "start-stop-button": { x: 560, y: 743, width: 60, height: 60 },
  };
  const lookup = (id: string): AnchorLookup => (rects[id] ? { found: true, testId: id, rect: rects[id]! } : { found: false, testId: id });
  const flood = { key: "flooding-model", vocabulary: { anchors: FLOOD_ANCHORS }, layout: { barControls: ["rain-intensity", "rain-duration", "starting-water-level", "levees-button", "start-stop-button"], panel: { slides: false, panelAnchor: "side-panel", tabAnchor: null } } } as never;
  let restore: () => void;

  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom lays nothing out: a gloss box is 240 x 40.
    const orig = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      return this.classList.contains("gloss") ? ({ x: 0, y: 0, left: 0, top: 0, width: 240, height: 40, right: 240, bottom: 40, toJSON: () => ({}) } as DOMRect) : orig.call(this);
    };
    restore = () => {
      HTMLElement.prototype.getBoundingClientRect = orig;
    };
  });
  afterEach(() => {
    restore();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  const mount = (search: string, page = "a2p1") => {
    const r = new LiveRecord(page, "p3-mount");
    const debug: Record<string, unknown> = {};
    const h = mountGlosses({ sim: flood, debug: debug as never, frame }, { anchorRect: lookup }, r.record, page, search);
    return { r, h, debug };
  };
  const boxes = () => [...document.querySelectorAll('[data-testid="gloss"]')] as HTMLElement[];

  it("without glosses=1: nothing is mounted", () => {
    expect(mount("?drafts=1").h).toBeNull();
    expect(mount("").h).toBeNull();
  });

  // Plan 019, unit F3 (orchestrator-named edit, 2026-12-07): the stub's key was "wildfire-model", which now declares
  // glosses; the refusal is kept on a simulation with no glosses member (Connected Bio).
  it("refused on another simulation, with a stated reason", () => {
    const debug: Record<string, unknown> = {};
    const r = new LiveRecord("a2p1", "p3-wildfire");
    expect(mountGlosses({ sim: { key: "connected-bio-spaces", vocabulary: { anchors: {} } } as never, debug: debug as never, frame }, { anchorRect: lookup }, r.record, "a2p1", "?glosses=1")).toBeNull();
    expect(debug.glossesRefused).toMatch(/glosses=1 is refused/);
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): every gloss row is approved, so glosses=1 alone shows them, as drafts=1 does, unmarked (was:
  // "glosses=1 with every row a draft and no drafts=1: no gloss element ever, and the reason logged": no box, ten log
  // lines each { shown: false, why: "no words of its rows may be shown (TD5)" }).
  it("glosses=1 with every row approved and no drafts=1: the same glosses as with drafts=1, none marked", () => {
    const run = (search: string) => {
      document.body.innerHTML = "";
      const { r, h } = mount(search);
      allActs(r);
      r.start();
      return { log: h!.log(), boxes: boxes().map((b) => b.outerHTML), marked: document.querySelectorAll("[data-wording]").length };
    };
    const plain = run("?glosses=1");
    expect(plain).toEqual(run("?glosses=1&drafts=1"));
    expect(plain.marked).toBe(0);
    // 17 log lines now that glosses are shown (shown and ended lines; was 10, every gloss refused).
    // Plan 031, unit K (K1; named edit; was 17): + the Maps tab's gloss (shown, ended) and the time slider's (shown;
    // ended by the next gloss's showing, counted once with it): 20.
    expect(plain.log.length).toBe(20);
    for (const l of plain.log) expect(l).not.toMatchObject({ why: "no words of its rows may be shown (TD5)" });
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the rows are approved, so not marked (was: "marked", data-wording "draft", " [draft]", two
  // p[data-wording="draft"]).
  it("with drafts=1: shown at the first use beside its anchor, not marked (approved), never over an anchor; not again; ended by an act of another kind; writes nothing", () => {
    const { r, h, debug } = mount("?glosses=1&drafts=1");
    expect(debug.glosses).toBe(h);
    r.ev("RainIntensityUpdated", { value: "Heavy" });
    expect(boxes()).toHaveLength(1);
    const box = boxes()[0]!;
    expect(box.dataset.gloss).toBe("amount-of-rain");
    expect(box.style.pointerEvents).toBe("none");
    expect(box.querySelector("p")!.dataset.wording).toBeUndefined();
    expect(box.textContent).toBe("Amount of Rain: how heavy the rain is while it falls.");
    const shown = h!.showing()!;
    for (const a of Object.values(rects)) expect(rectGap(shown.rect, a)).toBeGreaterThanOrEqual(GLOSS_CLEARANCE_PX);
    // Above the bar entirely (its highest control's top is 743) and below the strip over the side panel (50).
    expect(shown.rect.y + shown.rect.height).toBeLessThanOrEqual(743 - GLOSS_CLEARANCE_PX);
    expect(shown.rect.y).toBeGreaterThanOrEqual(50 + GLOSS_CLEARANCE_PX);
    // The same control again: still the one box, nothing new.
    r.ev("RainIntensityUpdated", { value: "Light" });
    vi.advanceTimersByTime(500);
    expect(boxes()).toHaveLength(1);
    // An act of another kind ends it; that act's own gloss comes instead.
    r.ev("StormDurationUpdated", { value: "Long" });
    expect(boxes().map((b) => b.dataset.gloss)).toEqual(["storm-duration"]);
    r.ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
    expect(boxes().map((b) => b.dataset.gloss)).toEqual(["graph"]);
    // Unit W1m (owner's W1 marks; was toHaveLength(2)): the graph gloss's one line is W4-flood-size; W4-read-graph is
    // the key under the graph (features/marks.ts).
    expect(boxes()[0]!.querySelectorAll("p:not([data-wording])")).toHaveLength(1);
    r.ev("SimulationStopped", { outcome: {} });
    expect(boxes()).toHaveLength(0);
    // Never again in the visit.
    r.ev("RainIntensityUpdated", { value: "Med" });
    r.ev("StormDurationUpdated", { value: "Short" });
    expect(boxes()).toHaveLength(0);
    const shownLines = h!.log().filter((l) => "shown" in l && l.shown);
    expect(shownLines.map((l) => (l as { readonly glosses: readonly string[] }).glosses)).toEqual([["amount-of-rain"], ["storm-duration"], ["graph"]]);
    // Nothing of ours in the record: only the setRung entry and the student's events.
    expect(r.entries().every((e) => e.kind === "rung" || e.kind === "session" || e.kind === "student-event")).toBe(true);
  });

  // Plan 020, unit FR2 (G-3 A): the a3p4 invitation, beside the Maps tab, after a present-map run ends by itself; gone
  // at the student's next act; writes nothing; not there without glosses=1.
  it("FR2: the a3p4 invitation shows beside the Maps tab after a present-map run ends, and is gone at the next act", () => {
    const { r, h } = mount("?glosses=1", "a3p4");
    r.start({ period: "present" });
    r.ev("SimulationEnded", { reason: "ByItself", outcome: { activeTimePeriod: "present" } });
    expect(boxes().map((b) => [b.dataset.gloss, b.dataset.anchor, b.textContent])).toEqual([["invite-past", "maps-tab", "To compare, open the Maps tab and press Past to run the same storm on Silverton."]]);
    expect(boxes()[0]!.style.pointerEvents).toBe("none");
    for (const a of Object.values(rects)) expect(rectGap(h!.showing()!.rect, a)).toBeGreaterThanOrEqual(GLOSS_CLEARANCE_PX);
    r.ev("SidePanelTabChanged", { value: "maps" });
    expect(boxes().map((b) => b.dataset.gloss)).not.toContain("invite-past");
    expect(r.entries().every((e) => e.kind === "rung" || e.kind === "session" || e.kind === "student-event")).toBe(true);
    document.body.innerHTML = "";
    const off = mount("", "a3p4");
    expect(off.h).toBeNull();
    off.r.start({ period: "present" });
    off.r.ev("SimulationEnded", { reason: "ByItself", outcome: { activeTimePeriod: "present" } });
    expect(boxes()).toHaveLength(0);
  });

  it("the box follows its anchor and ends when the anchor is gone", () => {
    const { r, h } = mount("?glosses=1&drafts=1");
    r.ev("StartingWaterLevelUpdated", { value: "High" });
    const before = h!.showing()!.rect;
    const saved = rects["starting-water-level"]!;
    rects["starting-water-level"] = { ...saved, x: saved.x + 40 };
    vi.advanceTimersByTime(150);
    const after = h!.showing()!.rect;
    expect(after).not.toEqual(before);
    for (const a of Object.values(rects)) expect(rectGap(after, a)).toBeGreaterThanOrEqual(GLOSS_CLEARANCE_PX);
    delete rects["starting-water-level"];
    vi.advanceTimersByTime(150);
    expect(boxes()).toHaveLength(0);
    expect(h!.log().at(-1)).toEqual({ glosses: ["starting-water-level"], ended: "anchor starting-water-level is gone" });
    rects["starting-water-level"] = saved;
  });

  // Plan 031, unit G (G2; the owner, 2026-12-15: "Make floodplain gloss disappear after a standard display period."):
  // the floodplain gloss falls due during a run (no act ends it); it goes by itself after GLOSS_MOMENT_HOLD_MS, the
  // app's standard 10 s hold (the same value as MARK_POINT_HOLD_MS). Event glosses are unchanged: no period.
  it("plan 031 G2: the floodplain gloss goes by itself after the standard display period; an event gloss does not", async () => {
    const { MARK_POINT_HOLD_MS } = await import("./marks");
    expect(GLOSS_MOMENT_HOLD_MS).toBe(MARK_POINT_HOLD_MS);
    expect(GLOSS_MOMENT_HOLD_MS).toBe(10_000);
    const r = new LiveRecord("a2p1", "g031-floodplain-hold");
    const lastCourse = (entries: readonly EvidenceEntry[]) => entries.filter((e) => e.kind === "time-course").at(-1)?.seq;
    const stub: MomentsOf = (entries) => {
      const c = lastCourse(entries);
      return c === undefined ? [] : [{ claim: "ST-F-001", condition: "A", startedSeq: 2, run: null, seq: c - 1, courseSeq: c, hour: 100, how: "pause", staleHours: null, with: [] } as FloodSeenEnoughMoment];
    };
    const debug: Record<string, unknown> = {};
    const h = mountGlosses({ sim: flood, debug: debug as never, frame }, { anchorRect: lookup }, r.record, "a2p1", "?glosses=1", { momentsOf: stub })!;
    r.start({ storm: 3 }).pause(101, curveSeries(HEAVY_LONG, 337));
    expect(h.showing()?.glosses).toEqual(["floodplain"]);
    vi.advanceTimersByTime(GLOSS_MOMENT_HOLD_MS - 500);
    expect(h.showing()?.glosses).toEqual(["floodplain"]);
    vi.advanceTimersByTime(600);
    expect(h.showing()).toBeNull();
    expect(boxes()).toHaveLength(0);
    expect(h.log().at(-1)).toEqual({ glosses: ["floodplain"], ended: `the display period (${GLOSS_MOMENT_HOLD_MS} ms)` });
    // an event gloss (Amount of Rain) stays past the period, until the student's next act of another kind
    r.ev("RainIntensityUpdated", { value: "Heavy" });
    expect(h.showing()?.glosses).toEqual(["amount-of-rain"]);
    vi.advanceTimersByTime(GLOSS_MOMENT_HOLD_MS * 3);
    expect(h.showing()?.glosses).toEqual(["amount-of-rain"]);
  });

  it("an anchor not on screen: not shown, logged", () => {
    const { r, h } = mount("?glosses=1&drafts=1");
    r.ev("AddRemoveLeveeModeEnabled");
    expect(boxes()).toHaveLength(0);
    expect(h!.log()).toEqual([{ glosses: ["levee"], seq: seqOf(r), anchor: "levees-button", shown: false, why: "anchor levees-button is not on screen" }]);
  });
});

// Plan 020, unit FR2 (G-3 A, round 3; the F1 sheet docs/pedagogy/review/framing-flood-2026-12-09.md section 10): the
// invitations, a gloss trigger kind of their own (`runEnded`). I-a3p4: after a3p4's first run on the present map that
// ends by itself, when the record holds no past-map run on a3p4, the Past line beside the Maps tab. I-a5p4 on a5p5 (a5p4
// is retired into it): after a future-map run, when no present-map run, the Present line. Once per visit; it is shown
// alone (the graph-end gloss due at the same end waits for the next natural end); it ends at the next act; nothing is
// written.
describe("the invitations (plan 020, unit FR2)", () => {
  const PAST = "To compare, open the Maps tab and press Past to run the same storm on Silverton.";
  const PRESENT = "To compare, open the Maps tab and press Present to run the same storm on Silver City today.";
  const end = (r: LiveRecord) => r.ev("SimulationEnded", { reason: "ByItself", outcome: { activeTimePeriod: (r as unknown as { setup: { period?: string } }).setup.period ?? "past" } });
  const ids = (r: LiveRecord, page: string) => glossesDue(r.entries(), page, FLOOD_GLOSSES, none).map((d) => [d.gloss, d.anchor]);

  it("the table: two runEnded glosses beside the Maps tab, each an approved W-FR row, the line the card also shows", () => {
    const inv = FLOOD_GLOSSES.filter((g) => "runEnded" in g.when);
    expect(inv.map((g) => [g.id, g.anchor, g.lines, g.when])).toEqual([
      ["invite-past", "maps-tab", [{ row: "W-FR-a3p4-aff-1" }], { runEnded: { period: "present", unlessRunOn: "past", pages: ["a3p4"] } }],
      ["invite-present", "maps-tab", [{ row: "W-FR-a5p4-aff-1" }], { runEnded: { period: "future", unlessRunOn: "present", pages: ["a5p5"] } }],
    ]);
    expect(glossLines(inv[0]!, null, "?glosses=1").map((l) => [l.text, l.draft])).toEqual([[PAST, false]]);
    expect(glossLines(inv[1]!, null, "?glosses=1").map((l) => [l.text, l.draft])).toEqual([[PRESENT, false]]);
  });

  it("a3p4: due at the first present-map run that ends by itself, alone (graph-end waits), once per visit", () => {
    const r = new LiveRecord("a3p4", "fr2-a3p4");
    r.start({ period: "present" });
    end(r);
    r.start({ period: "present" });
    end(r);
    // Plan 031, unit K (K1; named edit; was without tour-start): the second Start brings the Start button's first-use gloss (the first
    // brought the graph tab's: one control's glosses per act).
    expect(ids(r, "a3p4")).toEqual([["graph", "graph-tab"], ["invite-past", "maps-tab"], ["tour-start", "start-stop-button"], ["graph-end", "graph-tab"]]);
  });

  it("a3p4: not due after a cut, nor on a past-map run, nor once the record holds a past-map run on a3p4, nor on another page", () => {
    const cut = new LiveRecord("a3p4", "fr2-cut");
    cut.start({ period: "present" }).cut("restart", 100);
    expect(ids(cut, "a3p4").map(([g]) => g)).not.toContain("invite-past");
    const past = new LiveRecord("a3p4", "fr2-past");
    past.start({ period: "past" });
    end(past);
    past.start({ period: "present" });
    end(past);
    expect(ids(past, "a3p4").map(([g]) => g)).not.toContain("invite-past");
    const other = new LiveRecord("a2p1", "fr2-other");
    other.start({ period: "present" });
    end(other);
    expect(ids(other, "a2p1").map(([g]) => g)).toEqual(["graph", "graph-end"]);
  });

  it("a5p5: due at a future-map run's natural end unless a present-map run is in the record", () => {
    const r = new LiveRecord("a5p5", "fr2-a5p5");
    r.start({ period: "future" });
    end(r);
    expect(ids(r, "a5p5").map(([g]) => g)).toEqual(["graph", "invite-present"]);
    const done = new LiveRecord("a5p5", "fr2-a5p5-done");
    done.start({ period: "present" });
    end(done);
    done.start({ period: "future" });
    end(done);
    expect(ids(done, "a5p5").map(([g]) => g)).not.toContain("invite-present");
  });
});
