// @vitest-environment jsdom
// Plan 028, unit SB (docs/completion/028-SB.md; docs/handoff/025-storyboard-for-evolution-readiness.md): Evolution
// Readiness's views provider for the storyboard, on synthetic end-entry data in the shape shell/log.js writes
// (`graph`, log.test.ts holds the writer to that shape).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { SavedEntry } from "@hazbot/contracts";
import type { StoryViewsInput } from "../storyboard/sources";
import { storyWord } from "../storyboard/words";
import { ER_SERIES_COLORS, ER_STORY_WORD_IDS, erGraphHistoryOf, erStoryViews, renderErChart, sampleAt } from "./er-story-views";

const HERE = dirname(fileURLToPath(import.meta.url));

// A line chart (rabbits over seconds 0..20) and a bar chart of two rows, sampled at seconds 0, 10 and 20.
const GRAPH = {
  format: "er-graph-history/1",
  charts: [
    { id: "graph", kind: "line", region: null, title: "Number of rabbits", xTitle: "Time (s)", yTitle: "Number of rabbits", categories: [], series: [{ name: "rabbits", label: "Rabbits", token: "--er-series-rabbits", bars: null }] },
    { id: "chart1", kind: "bars", region: "top", title: "Rabbits and plants in top of the field", xTitle: "", yTitle: "", categories: ["Rabbits", "Plants"], series: [{ name: "rabbits", label: "Rabbits", token: null, bars: null }] },
  ],
  samples: [
    [0, [[4], [[4, 30]]]],
    [10, [[9], [[9, 22]]]],
    [20, [[6], [[6, 40]]]],
  ],
};
// Tick 367 is second 20 (367 * 54.5 / 1000 = 20.0).
const END = { by: "student", tick: 367, phase: "running", graph: GRAPH };

const saved = { kind: "saved", seq: 9, at: 0, item: "moment:s:3:8", itemKind: "moment", startedSeq: 3, pausedSeq: 8, page: "a10p5", reproducible: true } as unknown as SavedEntry;
const input = (over: Partial<StoryViewsInput> = {}, search = ""): StoryViewsInput => ({
  saved,
  facts: null,
  pictures: { peak: null, end: "data:image/png;base64,AAAA", moments: [{ step: 12, src: "data:image/png;base64,BBBB" }] },
  card: { setup: ["On the field at the start: 4 rabbits"], outcome: "On the field: 6 rabbits", status: "moment", startData: {}, endData: END },
  finished: false,
  faceWord: null,
  word: storyWord(search),
  ...over,
});

const host = (): HTMLElement => {
  const h = document.createElement("div");
  document.body.append(h);
  return h;
};

describe("the graph history a stop carries", () => {
  it("is read and checked; anything else is null", () => {
    const h = erGraphHistoryOf(END)!;
    expect(h.charts.map((c) => [c.id, c.kind, c.title])).toEqual([
      ["graph", "line", "Number of rabbits"],
      ["chart1", "bars", "Rabbits and plants in top of the field"],
    ]);
    expect(h.samples.map((s) => s[0])).toEqual([0, 10, 20]);
    for (const bad of [null, {}, { graph: {} }, { graph: { ...GRAPH, format: "x" } }, { graph: { ...GRAPH, charts: [] } }, { graph: { ...GRAPH, samples: [] } }, { graph: { ...GRAPH, charts: [{ ...GRAPH.charts[0], id: "bad id" }] } }]) {
      expect(erGraphHistoryOf(bad)).toBeNull();
    }
  });

  it("a moment reads the latest sample at or before it", () => {
    const h = erGraphHistoryOf(END)!;
    expect([null, -1, 0, 9, 10, 15, 99].map((at) => sampleAt(h, at)[0])).toEqual([20, 0, 0, 0, 10, 10, 20]);
  });
});

describe("one chart drawn to fill its host", () => {
  it("a line: one polyline per series; with a moment, a line, a dot and the value there", () => {
    const h = erGraphHistoryOf(END)!;
    const svg = renderErChart(host(), h, 0, null);
    expect(svg.dataset.graph).toBe("graph");
    expect(svg.querySelectorAll('[data-testid="story-er-graph-line"]')).toHaveLength(1);
    expect(svg.querySelector('[data-testid="story-er-graph-line"]')!.getAttribute("stroke")).toBe(ER_SERIES_COLORS.rabbits);
    expect(svg.querySelector('[data-testid="story-graph-moment"]')).toBeNull();
    expect(svg.querySelector('[data-testid="story-er-graph-title"]')!.textContent).toBe("Number of rabbits");
    const at = renderErChart(host(), h, 0, 12);
    expect(at.querySelector('[data-testid="story-graph-moment"]')!.getAttribute("data-at")).toBe("12");
    expect(at.querySelectorAll('[data-testid="story-graph-moment-dot"]')).toHaveLength(1);
    expect(at.querySelector('[data-testid="story-graph-moment-value"]')!.textContent).toBe("9");
  });

  it("bars: the rows as they stood at the moment (the end without one), with their values when a moment is set", () => {
    const h = erGraphHistoryOf(END)!;
    const end = renderErChart(host(), h, 1, null);
    expect([...end.querySelectorAll('[data-testid="story-er-graph-bar"]')].map((b) => b.getAttribute("data-value"))).toEqual(["6", "40"]);
    expect(end.querySelector('[data-testid="story-graph-moment-value"]')).toBeNull();
    const at = renderErChart(host(), h, 1, 12);
    expect([...at.querySelectorAll('[data-testid="story-er-graph-bar"]')].map((b) => b.getAttribute("data-value"))).toEqual(["9", "22"]);
    expect([...at.querySelectorAll('[data-testid="story-graph-moment-value"]')].map((t) => t.textContent)).toEqual(["9", "22"]);
    expect(at.dataset.at).toBe("10");
  });

  it("its colours are the shell's series tokens (shell/charts-tokens.css)", () => {
    const css = readFileSync(join(HERE, "..", "sims", "evolution-readiness", "shell", "charts-tokens.css"), "utf8");
    const tokens = Object.fromEntries([...css.matchAll(/--er-series-([a-z-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
    expect(ER_SERIES_COLORS).toEqual(tokens);
  });
});

describe("the provider (the brief's list)", () => {
  it("with drafts=1: each graph by its own title, all graphs, the model, the moment pictures; a timeline in seconds", () => {
    const out = erStoryViews(input({}, "?drafts=1"));
    expect(out.views.map((v) => [v.id, v.label])).toEqual([
      ["graph:graph", "Number of rabbits"],
      ["graph:chart1", "Rabbits and plants in top of the field"],
      ["graph:all", "All graphs [draft]"],
      ["picture:end", "Model"],
      ["picture:moment:12", "Second [draft] 12"],
    ]);
    expect(out.timeline).toEqual({ steps: 20, unit: "Second [draft]" });
    expect(out.chips).toEqual([{ id: "on-the-field-at-the-start", text: "On the field at the start: 4 rabbits" }]);
    expect(out.stats).toEqual([
      { label: "On the field at the start: 4 rabbits", value: "" },
      { label: "On the field: 6 rabbits", value: "" },
    ]);
  });

  it("without drafts=1: no draft word is shown; all graphs is left out, a moment reads as the film's clock", () => {
    const out = erStoryViews(input());
    expect(out.views.map((v) => [v.id, v.label])).toEqual([
      ["graph:graph", "Number of rabbits"],
      ["graph:chart1", "Rabbits and plants in top of the field"],
      ["picture:end", "Model"],
      ["picture:moment:12", "0:12"],
    ]);
    expect(out.timeline).toEqual({ steps: 20, unit: "" });
    expect(JSON.stringify(out)).not.toMatch(/W-SB|\[draft\]/);
  });

  it("all graphs is one view laying out every graph in a grid, the moment handed to each", () => {
    const all = erStoryViews(input({}, "?drafts=1")).views.find((v) => v.id === "graph:all")!;
    const h = host();
    all.render(h, 12);
    expect([...h.querySelectorAll('[data-testid="story-multiview-cell"]')].map((c) => c.getAttribute("data-view"))).toEqual(["graph:graph", "graph:chart1"]);
    expect(h.querySelectorAll('[data-testid="story-graph-moment"]')).toHaveLength(1);
  });

  it("a stop recorded before unit SB (no graph): the pictures only, the timeline from the stop's tick", () => {
    const out = erStoryViews(input({ card: { setup: [], outcome: "", status: "moment", startData: {}, endData: { by: "student", tick: 367 } } }));
    expect(out.views.map((v) => v.id)).toEqual(["picture:end", "picture:moment:12"]);
    expect(out.timeline).toEqual({ steps: 20, unit: "" });
  });

  it("a run still running: no timeline", () => {
    expect(erStoryViews(input({ card: { setup: [], outcome: "", status: "running", startData: {}, endData: null } })).timeline).toBeUndefined();
  });

  it("its words are W-SB rows, drafts for the owner", () => {
    for (const id of ER_STORY_WORD_IDS) {
      expect(storyWord("")(id), id).toBe("");
      expect(storyWord("?drafts=1")(id), id).toMatch(/ \[draft\]$/);
    }
  });
});
