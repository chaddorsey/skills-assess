// @vitest-environment jsdom
// Plan 019, unit F3 (docs/completion/019-F3.md): glosses on wildfire. The wildfire curriculum declares the `glosses`
// member (curricula/wildfire-830/glosses.ts, generated from docs/pedagogy/store/authored/glosses-wildfire.json,
// PROPOSED); features/glosses.ts mounts wherever the member is declared; every row it shows is a draft (contracts
// WILDFIRE_GLOSS_WORDS), so nothing is shown without drafts=1.
// Unit M1 (owner's G2 marks, 2026-12-07; docs/completion/019-M1.md): the table is APPROVED and every row approved, so with
// glosses=1 the glosses show without drafts=1, unmarked. The cases below that pinned "draft" keep the old value in a
// comment.
import { WILDFIRE_ANCHORS, WILDFIRE_GLOSS_WORDS, type AnchorLookup, type EvidenceEntry, type Rect, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { WILDFIRE_GLOSSES } from "../curricula/wildfire-830/glosses";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { SIMS } from "../sims/index";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { GLOSS_ACT_EVENTS, GLOSS_CLEARANCE_PX, FLOOD_GLOSSES, glossActEvents, glossesDue, glossesReadFacts, glossLines, mountGlosses, rectGap, type GlossDue } from "./glosses";

class WildfireRecord {
  private t = 1796095000000;
  readonly record: EvidenceRecord;
  constructor(page: string) {
    this.record = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => (this.t += 1000), sessionId: "f3", runLifecycle: wildfireRunLifecycle });
    this.record.setRung(page);
  }
  ev(name: string, data?: unknown): EvidenceEntry {
    const e = this.record.appendStreamEvent((data === undefined ? { name, at: this.t } : { name, data, at: this.t }) as StreamEvent);
    if (e === null) throw new Error(`${name} was not recorded`);
    return e;
  }
  entries(): readonly EvidenceEntry[] {
    return this.record.entries();
  }
}
const short = (d: GlossDue[]) => d.map((x) => [x.gloss, x.anchor, x.value]);

describe("plan 019 F3: the wildfire gloss table", () => {
  // Unit M1 (owner's G2 marks, 2026-12-07; was "every row a draft W4-W row", status "draft").
  it("is the wildfire curriculum's glosses member; every anchor is a wildfire anchor; every row an approved W4-W row", () => {
    expect(wildfireCurriculum.glosses).toBe(WILDFIRE_GLOSSES);
    // Plan 031, unit G (named edit; was the list ending "graph"): the tour-only Graph-tab gloss, last.
    expect(WILDFIRE_GLOSSES.map((g) => g.id)).toEqual(["drought", "vegetation", "terrain", "wind-speed", "wind-direction", "spark", "graph", "tour-graph-tab"]);
    // Plan 031, unit K (K1; named edit; was `when: { tour: true }`): a first-use gloss at the graph tab's ChartTabShown.
    expect(WILDFIRE_GLOSSES.at(-1)).toEqual({ id: "tour-graph-tab", lines: [{ row: "W4-W-tour-graph-tab" }], anchor: "right-panel-tab", when: { event: "ChartTabShown" } });
    expect(WILDFIRE_GLOSS_WORDS.find((r) => r.id === "W4-W-tour-graph-tab")?.text).toBe("Shows the number of acres burned in each zone.");
    const rows = new Map(WILDFIRE_GLOSS_WORDS.map((r) => [r.id, r]));
    for (const g of WILDFIRE_GLOSSES) {
      expect(Object.keys(WILDFIRE_ANCHORS)).toContain(g.anchor);
      for (const l of g.lines) expect(rows.get(l.row)?.status).toBe("approved");
    }
    expect(WILDFIRE_GLOSS_WORDS.every((r) => r.status === "approved")).toBe(true);
    // Unit M1: the owner's B words (wind-direction B; spark B and graph B, changed from the best guess A).
    expect(["W4-W-wind-direction", "W4-W-spark", "W4-W-graph"].map((id) => rows.get(id)?.text)).toEqual([
      "Rotate the arrow in the compass to set the wind direction.",
      "Each spark you place starts a fire there.",
      "The graph shows the acres burned in each zone as the hours go by.",
    ]);
  });

  it("reads no facts (no moment-timed gloss); flood's does (floodplain)", () => {
    expect(glossesReadFacts(WILDFIRE_GLOSSES)).toBe(false);
    expect(glossesReadFacts(FLOOD_GLOSSES)).toBe(true);
  });

  it("flood's ending acts are unchanged (its triggers are all in GLOSS_ACT_EVENTS); wildfire's add its own triggers", () => {
    expect([...glossActEvents(FLOOD_GLOSSES)].sort()).toEqual([...GLOSS_ACT_EVENTS].sort());
    const w = glossActEvents(WILDFIRE_GLOSSES);
    for (const e of ["ZoneUpdated", "WindUpdated", "SparkPlaced", "ChartTabShown"]) expect(w.has(e)).toBe(true);
  });
});

describe("plan 019 F3: when (the pure reader, with when.field)", () => {
  it("each control's first use, by the data key; a terrain change that forces a vegetation brings both; never again in the visit", () => {
    const r = new WildfireRecord("a2p3");
    r.ev("TerrainPanelButtonClicked");
    r.ev("TerrainPanelZoneChanged", { zone: 1 });
    r.ev("ZoneUpdated", { zone: 1, moisture: "Medium Drought" });
    r.ev("ZoneUpdated", { zone: 0, moisture: "No Drought" });
    r.ev("ZoneUpdated", { zone: 1, terrain: "Mountains", vegetation: "Shrub" });
    r.ev("ZoneUpdated", { zone: 1, vegetation: "Forest" });
    r.ev("WindUpdated", { speed: 20 });
    r.ev("WindUpdated", { angle: 270, direction: "W" });
    r.ev("SparkButtonClicked");
    r.ev("SparkPlaced", { x: 0.3, y: 0.5, elevation: 0 });
    r.ev("SparkPlaced", { x: 0.6, y: 0.5, elevation: 0 });
    r.ev("ChartTabShown");
    expect(short(glossesDue(r.entries(), "a2p3", WILDFIRE_GLOSSES))).toEqual([
      ["drought", "terrain-panel-container", "Medium Drought"],
      ["vegetation", "terrain-panel-container", "Shrub"],
      ["terrain", "terrain-panel-container", "Mountains"],
      ["wind-speed", "terrain-wind", null],
      ["wind-direction", "terrain-wind", null],
      ["spark", "spark-button", null],
      ["graph", "right-panel", null],
    ]);
  });

  it("a ZoneUpdated with no drought key brings no drought gloss; another page's visit brings none for a2p3", () => {
    const r = new WildfireRecord("a2p3");
    r.ev("ZoneUpdated", { zone: 1, vegetation: "Grass" });
    expect(glossesDue(r.entries(), "a2p3", WILDFIRE_GLOSSES).map((d) => d.gloss)).toEqual(["vegetation"]);
    r.record.setRung("a2p4");
    r.ev("ZoneUpdated", { zone: 1, moisture: "Mild Drought" });
    expect(glossesDue(r.entries(), "a2p3", WILDFIRE_GLOSSES).map((d) => d.gloss)).toEqual(["vegetation"]);
    expect(glossesDue(r.entries(), "a2p4", WILDFIRE_GLOSSES).map((d) => d.gloss)).toEqual(["drought"]);
  });
});

// Unit M1 (owner's G2 marks, 2026-12-07; was "draft rows: words only with drafts=1, marked": no line without drafts=1
// ([]), and with it draft: true).
describe("plan 019 F3: what (approved rows since M1: words with glosses=1 alone, unmarked)", () => {
  it("the row's own words without drafts=1, unmarked; the same with drafts=1", () => {
    const drought = WILDFIRE_GLOSSES.find((g) => g.id === "drought")!;
    expect(glossLines(drought, null, "?glosses=1")).toEqual([{ row: "W4-W-drought", text: "Drought is a long period of unusually dry weather.", draft: false }]);
    expect(glossLines(drought, null, "?glosses=1&drafts=1")).toEqual([{ row: "W4-W-drought", text: "Drought is a long period of unusually dry weather.", draft: false }]);
    const spark = WILDFIRE_GLOSSES.find((g) => g.id === "spark")!;
    expect(glossLines(spark, null, "?glosses=1")).toEqual([{ row: "W4-W-spark", text: "Each spark you place starts a fire there.", draft: false }]);
    const graph = WILDFIRE_GLOSSES.find((g) => g.id === "graph")!;
    expect(glossLines(graph, null, "?glosses=1")).toEqual([{ row: "W4-W-graph", text: "The graph shows the acres burned in each zone as the hours go by.", draft: false }]);
  });
});

describe("plan 019 F3: the page on wildfire (mountGlosses with the wildfire adapter)", () => {
  const wildfire = SIMS["wildfire-model"]!;
  const frame = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900, x: 0, y: 0, right: 1440, bottom: 900, toJSON: () => ({}) }) } as unknown as HTMLIFrameElement;
  // Measured shapes only roughly: the Setup panel over the middle of the map, the bottom bar, the graph tab at the right.
  const rects: Record<string, Rect> = {
    "terrain-panel-container": { x: 420, y: 150, width: 600, height: 480 },
    "restart-button": { x: 40, y: 820, width: 60, height: 60 },
    "clear-all-button": { x: 110, y: 820, width: 60, height: 60 },
    "terrain-button": { x: 180, y: 820, width: 60, height: 60 },
    "spark-button": { x: 250, y: 820, width: 60, height: 60 },
    "start-button": { x: 320, y: 820, width: 60, height: 60 },
    "right-panel-tab": { x: 1400, y: 300, width: 40, height: 120 },
    "right-panel": { x: 1440, y: 60, width: 500, height: 700 },
  };
  const lookup = (id: string): AnchorLookup => (rects[id] ? { found: true, testId: id, rect: rects[id]! } : { found: false, testId: id });
  let restore: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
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
  const mount = (search: string) => {
    const r = new WildfireRecord("a2p3");
    const debug: Record<string, unknown> = {};
    const h = mountGlosses({ sim: wildfire, debug: debug as never, frame }, { anchorRect: lookup }, r.record, "a2p3", search);
    return { r, h, debug };
  };
  const boxes = () => [...document.querySelectorAll('[data-testid="gloss"]')] as HTMLElement[];

  // Unit M1 (owner's G2 marks, 2026-12-07; was "no gloss element ever (every row a draft)": no box, and both log entries
  // "no words of its rows may be shown (TD5)"). Now the drought gloss shows unmarked, then the spark gloss.
  it("glosses=1 without drafts=1: mounted, not refused, and the approved glosses show unmarked (M1)", () => {
    const { r, h, debug } = mount("?glosses=1");
    expect(h).not.toBeNull();
    expect(debug.glossesRefused).toBeUndefined();
    r.ev("ZoneUpdated", { zone: 1, moisture: "Medium Drought" });
    expect(boxes().map((b) => [b.dataset.gloss, b.textContent, b.querySelector("p")!.dataset.wording ?? null])).toEqual([["drought", "Drought is a long period of unusually dry weather.", null]]);
    r.ev("SparkPlaced", { x: 0.3, y: 0.5, elevation: 0 });
    expect(boxes().map((b) => [b.dataset.gloss, b.textContent])).toEqual([["spark", "Each spark you place starts a fire there."]]);
    expect(document.querySelectorAll('[data-wording="draft"]')).toHaveLength(0);
    // The drought box shown, ended by the spark (an act of another kind), the spark box shown.
    expect(h!.log().map((l) => ("shown" in l ? [l.glosses, l.shown] : ["ended", (l as { ended: string }).ended !== undefined]))).toEqual([[["drought"], true], ["ended", true], [["spark"], true]]);
  });

  it("without glosses=1: nothing is mounted", () => {
    expect(mount("?drafts=1").h).toBeNull();
  });

  // Unit M1 (owner's G2 marks, 2026-12-07; was "marked [draft]": text "Drought is a long period of unusually dry weather.
  // [draft]" and its line's data-wording "draft"). An approved row is unmarked with drafts=1 too.
  it("with drafts=1: the first drought change shows exactly one box, unmarked (M1), beside the Setup panel and over no anchor", () => {
    const { r, h } = mount("?glosses=1&drafts=1");
    r.ev("TerrainPanelButtonClicked");
    r.ev("TerrainPanelZoneChanged", { zone: 1 });
    expect(boxes()).toHaveLength(0);
    r.ev("ZoneUpdated", { zone: 1, moisture: "Medium Drought" });
    expect(boxes()).toHaveLength(1);
    const box = boxes()[0]!;
    expect(box.dataset.gloss).toBe("drought");
    expect(box.dataset.anchor).toBe("terrain-panel-container");
    expect(box.textContent).toBe("Drought is a long period of unusually dry weather.");
    expect(box.querySelector("p")!.dataset.wording).toBeUndefined();
    const shown = h!.showing()!;
    for (const a of Object.values(rects)) expect(rectGap(shown.rect, a)).toBeGreaterThanOrEqual(GLOSS_CLEARANCE_PX);
    expect(rectGap(shown.rect, rects["terrain-panel-container"]!)).toBeLessThanOrEqual(200);
    // The same control again: nothing new.
    r.ev("ZoneUpdated", { zone: 0, moisture: "Mild Drought" });
    vi.advanceTimersByTime(500);
    expect(boxes().map((b) => b.dataset.gloss)).toEqual(["drought"]);
    // The panel closes (Setup saved): its anchor is gone, so the box ends.
    const saved = rects["terrain-panel-container"]!;
    delete rects["terrain-panel-container"];
    vi.advanceTimersByTime(150);
    expect(boxes()).toHaveLength(0);
    rects["terrain-panel-container"] = saved;
    // A spark brings its own gloss; a start (an act of another kind) ends it.
    r.ev("SparkPlaced", { x: 0.3, y: 0.5, elevation: 0 });
    expect(boxes().map((b) => b.dataset.gloss)).toEqual(["spark"]);
    r.ev("SimulationStarted", {});
    expect(boxes()).toHaveLength(0);
    expect(r.entries().every((e) => e.kind === "rung" || e.kind === "session" || e.kind === "student-event")).toBe(true);
  });
});
