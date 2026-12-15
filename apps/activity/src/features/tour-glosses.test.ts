// @vitest-environment jsdom
// Plan 031, unit T (T1, T3; docs/completion/031-T.md): a page tour's ring shows the ringed control's approved gloss
// (features/tour-glosses.ts), with the tour (tour=1 alone, no glosses=1); the tour tells the page its rings
// (features/tour.ts `rings`) and sends Hazbot home when a move to a stop is refused.
import { FLOOD_ANCHORS, FLOOD_FRAMING_WORDS, FLOOD_SCAFFOLD_WORDS, WILDFIRE_GLOSS_WORDS, type AnchorLookup, type EvidenceEntry, type Rect } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SIMS } from "../sims/index";
import { curriculumFor } from "../curricula/index";
import { FLOOD_GLOSSES } from "../curricula/geo-flood-678/glosses";
import { WILDFIRE_GLOSSES } from "../curricula/wildfire-830/glosses";
import { floodAdapter } from "../sims/flooding-model/adapter";
import type { ScriptRequest } from "../sources/script/runner";
import { createTour } from "./tour";
import { createCaptionBox } from "./tour-captions";
import { controlGlossLines, createTourGlossBox, RING_OUTSET_PX, tourGlossStops } from "./tour-glosses";
import { playControlOf, shapeTours } from "./tour-stops";

const rowText = (id: string): string | null => [...FLOOD_SCAFFOLD_WORDS, ...WILDFIRE_GLOSS_WORDS].find((r) => r.id === id)!.text;

describe("which gloss a ringed control shows (the curriculum's control glosses, approved lines only)", () => {
  it("flood: the inputs, the graph tab, the gauge tabs and Levees have one; the Maps tab, the time slider and Start have none", () => {
    const rows = (a: string) => controlGlossLines(FLOOD_GLOSSES, a).map((l) => l.row);
    expect(rows("rain-intensity")).toEqual(["W4-amount-of-rain"]);
    expect(rows("rain-duration")).toEqual(["W4-storm-duration"]);
    expect(rows("starting-water-level")).toEqual(["W4-starting-water-level"]);
    expect(rows("graph-tab")).toEqual(["W4-flood-size"]);
    expect(rows("levees-button")).toEqual(["W4-levee-word", "W4-levee-tool"]);
    expect(rows("gauge-2-tab")).toEqual(["W4-river-stage", "W4-cross-section", "W4-cross-section", "W4-cross-section"]);
    // Plan 031, unit G (named edit; was: maps-tab, time-slider, start-stop-button and page:notebook among the "none"):
    // the owner's round-12 tour-only glosses.
    expect(rows("maps-tab")).toEqual(["W4-tour-maps"]);
    expect(rows("time-slider")).toEqual(["W4-tour-time-slider"]);
    expect(rows("start-stop-button")).toEqual(["W4-tour-start"]);
    expect(rows("page:question")).toEqual(["W4-tour-question"]);
    expect(rows("page:notebook")).toEqual(["W4-tour-notebook"]);
    expect(rows("model-tab:lab:a2p5")).toEqual(["W4-tour-lab-tabs"]);
    expect(rows("model-tab:lab:a3p2")).toEqual(["W4-tour-lab-tabs"]);
    expect(controlGlossLines(FLOOD_GLOSSES, "start-stop-button")[0]!.text).toBe("Press the button to start the storm and pause it again.");
    for (const none of ["side-panel"]) expect(rows(none), none).toEqual([]);
    expect(controlGlossLines(FLOOD_GLOSSES, "rain-intensity")).toEqual([{ gloss: "amount-of-rain", row: "W4-amount-of-rain", text: rowText("W4-amount-of-rain") }]);
  });

  // Plan 031, unit G (named edit; was "the graph tab has none"): the graph tab has the owner's tour-only gloss.
  it("wildfire: the Spark has one; the graph tab has the owner's tour-only gloss", () => {
    expect(controlGlossLines(WILDFIRE_GLOSSES, "spark-button").map((l) => [l.row, l.text])).toEqual([["W4-W-spark", rowText("W4-W-spark")]]);
    expect(controlGlossLines(WILDFIRE_GLOSSES, "right-panel-tab")).toEqual([{ gloss: "tour-graph-tab", row: "W4-W-tour-graph-tab", text: "Shows the number of acres burned in each zone." }]);
  });

  it("a draft line is never shown, even with drafts=1; no table: none", () => {
    const draftTable = [{ id: "x", lines: [{ row: "W4-amount-of-rain" }], anchor: "rain-intensity", when: { event: "RainIntensityUpdated" } }] as const;
    expect(controlGlossLines(draftTable, "rain-intensity", "?drafts=1")).toHaveLength(1);
    const draftRow = FLOOD_SCAFFOLD_WORDS.find((r) => r.status === "draft");
    if (draftRow) {
      const t = [{ id: "d", lines: [{ row: draftRow.id }], anchor: "rain-intensity", when: { event: "RainIntensityUpdated" } }];
      expect(controlGlossLines(t, "rain-intensity", "?drafts=1")).toEqual([]);
    }
    expect(controlGlossLines(undefined, "rain-intensity")).toEqual([]);
  });

  it("per family, the ringed stops of every shaped page tour and the gloss rows each shows (docs/completion/031-T.md)", () => {
    const report = (key: string) => {
      const sim = SIMS[key]!;
      const t = Object.fromEntries(Object.entries(sim.scripts ?? {}).filter(([n]) => n.startsWith("tour-")));
      const shaped = shapeTours(t, playControlOf(sim.layout)).scripts;
      return Object.fromEntries(Object.entries(shaped).map(([n, s]) => [n, tourGlossStops(s, curriculumFor(sim)?.glosses as never).map((x) => `${x.anchor}${x.rows.length ? ` ${x.rows.join("+")}` : ""}`)]));
    };
    expect(report("flooding-model")).toEqual({
      // Plan 031, unit G (named edit; was the same lists with no row at maps-tab, time-slider, start-stop-button,
      // page:question, page:notebook and the Lab tabs): every flood stop now has a gloss.
      "tour-a1p7": ["rain-intensity W4-amount-of-rain", "rain-duration W4-storm-duration", "starting-water-level W4-starting-water-level", "graph-tab W4-flood-size", "maps-tab W4-tour-maps", "time-slider W4-tour-time-slider", "start-stop-button W4-tour-start"],
      "tour-a2p6": ["gauge-1-tab W4-river-stage+W4-cross-section", "gauge-2-tab W4-river-stage+W4-cross-section", "gauge-3-tab W4-river-stage+W4-cross-section", "start-stop-button W4-tour-start"],
      "tour-a4p5": ["levees-button W4-levee-word+W4-levee-tool", "start-stop-button W4-tour-start"],
      "tour-a5p5": ["levees-button W4-levee-word+W4-levee-tool", "start-stop-button W4-tour-start"],
      "tour-open": ["page:question W4-tour-question", "maps-tab W4-tour-maps", "page:notebook W4-tour-notebook", "model-tab:lab:a2p5 W4-tour-lab-tabs", "model-tab:lab:a3p2 W4-tour-lab-tabs", "start-stop-button W4-tour-start"],
    });
    expect(report("wildfire-model")).toEqual({ "tour-a2p3": ["spark-button W4-W-spark"], "tour-a2p4": ["right-panel-tab W4-W-tour-graph-tab"], "tour-a2p5": ["spark-button W4-W-spark"] });
    // Plan 031, unit G (named edit; was: no Evolution Readiness or Lab stop has a gloss): every stop has one but
    // Evolution Readiness's White/Sandy/Brown radios (mountains1; the owner rejected its gloss).
    for (const key of ["evolution-readiness", "lab"])
      for (const [n, stops] of Object.entries(report(key)))
        for (const s of stops) {
          if (s === "mountains1") continue;
          expect(s, `${key} ${n}`).toMatch(/ W4-(E-)?tour-[a-z-]+$/);
        }
    expect(Object.values(report("evolution-readiness")).flat()).toContain("mountains1");
    expect(Object.values(report("lab")).flat().filter((s) => / W4-tour-lab-/.test(s)).length).toBeGreaterThan(0);
    expect(Object.keys(report("evolution-readiness"))).toHaveLength(21);
  });
});

const frame = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900, x: 0, y: 0, right: 1440, bottom: 900, toJSON: () => ({}) }) } as unknown as HTMLIFrameElement;
const rects: Record<string, Rect> = {
  "side-panel": { x: 720, y: 50, width: 720, height: 690 },
  "rain-intensity": { x: 100, y: 743, width: 120, height: 60 },
  "maps-tab": { x: 730, y: 50, width: 80, height: 30 },
  "start-stop-button": { x: 560, y: 743, width: 60, height: 60 },
};
const lookup = (id: string): AnchorLookup => (rects[id] ? { found: true, testId: id, rect: rects[id]! } : { found: false, testId: id });
const flood = { key: "flooding-model", vocabulary: { anchors: FLOOD_ANCHORS }, layout: { barControls: ["rain-intensity", "start-stop-button"], panel: { slides: false, panelAnchor: "side-panel", tabAnchor: null } } } as never;
const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe("the tour gloss box", () => {
  let restore: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom lays nothing out: a box is 240 wide and 40 high per line.
    const orig = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (!this.classList.contains("tour-gloss") && !this.classList.contains("tour-caption")) return orig.call(this);
      const h = 40 * this.querySelectorAll("p").length;
      return { x: 0, y: 0, left: 0, top: 0, width: 240, height: h, right: 240, bottom: h, toJSON: () => ({}) } as DOMRect;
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
  const glosses = () => [...document.querySelectorAll<HTMLElement>("[data-testid=tour-gloss]")];

  it("a ring shows the control's gloss beside it, never over it or its ring, and unring removes it; keepClear names the ring and the box", () => {
    const box = createTourGlossBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_GLOSSES);
    box.ring("rain-intensity");
    expect(glosses()).toHaveLength(1);
    const g = glosses()[0]!;
    expect(g.textContent).toBe(rowText("W4-amount-of-rain"));
    expect(g.dataset.anchor).toBe("rain-intensity");
    expect(g.style.pointerEvents).toBe("none");
    expect(g.getAttribute("role")).toBe("note");
    const at = box.showing()!.rect;
    const ring = { x: 100 - RING_OUTSET_PX, y: 743 - RING_OUTSET_PX, width: 120 + 2 * RING_OUTSET_PX, height: 60 + 2 * RING_OUTSET_PX };
    expect(overlaps(at, ring)).toBe(false);
    expect(box.keepClear()).toEqual([ring, at]);
    box.unring("the tour cleared its ring");
    expect(glosses()).toHaveLength(0);
    expect(box.keepClear()).toEqual([]);
    expect(box.log().map((l) => ("shown" in l ? (l.shown ? `shown ${l.anchor}` : `not ${l.anchor}: ${l.why}`) : `ended ${l.anchor}: ${l.ended}`))).toEqual([
      "shown rain-intensity",
      "ended rain-intensity: the tour cleared its ring",
    ]);
  });

  it("a control with no approved gloss shows none, but its ring is still kept clear; an absent anchor shows none", () => {
    // Plan 031, unit G (named edit; was flood's FLOOD_GLOSSES, whose Start now has a gloss): a table with no gloss for Start.
    const box = createTourGlossBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_GLOSSES.filter((g) => !("tour" in g.when)));
    box.ring("start-stop-button");
    expect(glosses()).toHaveLength(0);
    expect(box.keepClear()).toEqual([{ x: 552, y: 735, width: 76, height: 76 }]);
    box.ring("rain-duration");
    expect(box.log().at(-1)).toEqual({ anchor: "rain-duration", shown: false, why: "anchor rain-duration is not on screen" });
  });

  // Plan 031, unit G (G1): a page anchor (the open page's notebook) is found through the tour's own lookup (ringRect),
  // which the bridge does not know, and its gloss is placed in the page's viewport (the control is outside the frame).
  it("plan 031 G1: a page anchor's gloss is found by the tour's lookup and shown; without that lookup it is not on screen", () => {
    const notebook: Rect = { x: 880, y: 300, width: 120, height: 40 }; // inside jsdom's 1024 x 768 viewport
    const ringRect = (id: string): AnchorLookup => (id === "page:notebook" ? { found: true, testId: id, rect: notebook } : lookup(id));
    const box = createTourGlossBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_GLOSSES, { ringRect });
    box.ring("page:notebook");
    expect(glosses()).toHaveLength(1);
    expect(glosses()[0]!.textContent).toBe("Find your questions, claims and runs in the notebook.");
    const grown = { x: notebook.x - RING_OUTSET_PX, y: notebook.y - RING_OUTSET_PX, width: notebook.width + 2 * RING_OUTSET_PX, height: notebook.height + 2 * RING_OUTSET_PX };
    expect(overlaps(box.showing()!.rect, grown)).toBe(false);
    const bare = createTourGlossBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_GLOSSES);
    bare.ring("page:notebook");
    expect(bare.log().at(-1)).toEqual({ anchor: "page:notebook", shown: false, why: "anchor page:notebook is not on screen" });
  });

  it("the gloss and the tour's caption keep off each other", () => {
    let gloss: ReturnType<typeof createTourGlossBox> | null = null;
    const caption = createCaptionBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_FRAMING_WORDS, { avoid: () => (gloss?.rect() ? [gloss.rect()!] : []) });
    gloss = createTourGlossBox({ sim: flood, frame }, { anchorRect: lookup }, FLOOD_GLOSSES, { avoid: () => (caption.showing() ? [caption.showing()!.rect] : []) });
    gloss.ring("rain-intensity");
    caption.show("rain-intensity", "W-FR-a1p7-aff-1");
    expect(overlaps(gloss.showing()!.rect, caption.showing()!.rect)).toBe(false);
  });
});

describe("the tour tells the page its rings, and a refused move sends Hazbot home", () => {
  const settle = async () => {
    for (let i = 0; i < 5000; i++) await Promise.resolve();
  };
  function harness(script: string, refuse: (r: ScriptRequest) => boolean = () => false) {
    const entries: EvidenceEntry[] = [{ seq: 1, kind: "rung", enteredRung: "a1p7" } as unknown as EvidenceEntry];
    const dispatched: string[] = [];
    const told: string[] = [];
    const tour = createTour({
      record: { entries: () => entries, subscribe: () => () => {} },
      stream: { subscribe: () => () => {} },
      scripts: { "tour-a1p7": script },
      vocabulary: floodAdapter.vocabulary,
      studentActs: floodAdapter.studentActs,
      dispatch: (r) => {
        const a = r.action as { type: string; anchor?: string; target?: { id?: string } };
        dispatched.push(`${a.type}${a.anchor ? ` ${a.anchor}` : a.target?.id ? ` ${a.target.id}` : ""}`);
        const outcome = refuse(r) ? { ok: false } : { ok: true };
        return { accepted: Promise.resolve(outcome), completed: Promise.resolve(outcome) };
      },
      cancelOwner: () => 0,
      ready: () => Promise.resolve(),
      timers: { set: (fn) => (queueMicrotask(fn), 0), clear: () => {} },
      defer: (fn) => fn(),
      rings: { ring: (a) => told.push(`ring ${a}`), unring: (why) => told.push(`unring: ${why}`) },
    });
    return { tour, dispatched, told };
  }

  it("ring at each pulse, unring at clearPulse and at the end", async () => {
    const h = harness("pulse rain-intensity\nmoveTo anchor:rain-intensity\npointAt anchor:rain-intensity\nwait 1s\nclearPulse\npulse start-stop-button\nwait 1s\nclearPulse\ngoHome\n");
    await settle();
    expect(h.tour.status().visits.map((v) => v.end)).toEqual(["finished"]);
    expect(h.told).toEqual(["ring rain-intensity", "unring: the tour cleared its ring", "ring start-stop-button", "unring: the tour cleared its ring", "unring: the tour finished"]);
    expect(h.dispatched).toEqual(["pulse rain-intensity", "moveTo rain-intensity", "pointAt rain-intensity", "clearPulse", "pulse start-stop-button", "clearPulse", "goHome"]);
  });

  it("a refused moveTo is followed by goHome, and the tour goes on", async () => {
    const h = harness("pulse rain-intensity\nmoveTo anchor:rain-intensity\npointAt anchor:rain-intensity\nwait 1s\nclearPulse\ngoHome\n", (r) => r.action.type === "moveTo");
    await settle();
    expect(h.dispatched).toEqual(["pulse rain-intensity", "moveTo rain-intensity", "goHome", "pointAt rain-intensity", "clearPulse", "goHome"]);
    expect(h.tour.status().visits.map((v) => v.end)).toEqual(["finished"]);
  });
});
