// @vitest-environment jsdom
// Plan 025, unit SB-F: multiView and the wildfire and Lab views providers (storyboard/views.ts).
import { describe, expect, it } from "vitest";
import type { SavedEntry } from "@hazbot/contracts";
import { SOURCE_WORDS, type StoryViewsInput } from "./sources";
import { labStoryViews, multiView, wildfireStoryViews } from "./views";
import type { RunView } from "./types";

const word = (id: string): string => SOURCE_WORDS[id] ?? id;
const saved = { item: "run:s:3", itemKind: "run" } as SavedEntry;
const input = (over: Partial<StoryViewsInput> = {}): StoryViewsInput => ({ saved, facts: null, pictures: { peak: null, end: null }, finished: true, faceWord: null, word, ...over });

describe("SB-F multiView", () => {
  it("renders every view in its own cell of one grid, handing each the moment", () => {
    const seen: string[] = [];
    const v = (id: string): RunView => ({ id, label: id, render: (host, at) => (seen.push(`${id}@${at}`), void host.append(id)) });
    const all = multiView("graphs:all", "All graphs", [v("graph:a"), v("graph:b"), v("graph:c")]);
    expect(all.id).toBe("graphs:all");
    const host = document.createElement("div");
    host.append("old");
    all.render(host, 7);
    const grid = host.querySelector('[data-testid="story-multiview"]') as HTMLElement;
    expect(host.children.length).toBe(1);
    expect(grid.dataset.cols).toBe("2");
    const cells = [...grid.querySelectorAll('[data-testid="story-multiview-cell"]')] as HTMLElement[];
    expect(cells.map((c) => [c.dataset.view, c.textContent, c.style.position])).toEqual([
      ["graph:a", "graph:a", "relative"],
      ["graph:b", "graph:b", "relative"],
      ["graph:c", "graph:c", "relative"],
    ]);
    expect(seen).toEqual(["graph:a@7", "graph:b@7", "graph:c@7"]);
  });
});

describe("R4 multiView stack", () => {
  it("lays the views out in one column when asked to stack", () => {
    const v = (id: string): RunView => ({ id, label: id, render: (host) => void host.append(id) });
    const host = document.createElement("div");
    multiView("graph:all", "All graphs", [v("a"), v("b")], "stack").render(host);
    const grid = host.querySelector('[data-testid="story-multiview"]') as HTMLElement;
    expect(grid.dataset.cols).toBe("1");
    expect(grid.querySelectorAll('[data-testid="story-multiview-cell"]').length).toBe(2);
  });
});

describe("SB-F wildfire and Lab providers", () => {
  const graph = { zones: [[[0, 0], [1, 2], [2, 5]] as const, [[0, 0], [1, 1], [2, 1.5]] as const], endHour: 2 };
  it("wildfire: the card's graph, the map picture, the moment pictures; a timeline in hours; a moment marks the graph", () => {
    const r = wildfireStoryViews(input({ cardGraph: graph, pictures: { peak: null, end: "data:END", moments: [{ step: 1, src: "data:M1" }] } }));
    expect(r.views.map((v) => [v.id, v.label])).toEqual([
      ["graph:burned", "Area burned over time"],
      ["picture:end", "Map"],
      ["picture:moment:1", "Hour 1"],
    ]);
    expect(r.timeline).toEqual({ steps: 2, unit: "Hour" });
    const host = document.createElement("div");
    r.views[0]!.render(host, 1);
    expect(host.querySelectorAll('[data-testid="story-card-graph-line"]').length).toBe(2);
    expect(host.querySelector('[data-testid="story-graph-moment"]')!.getAttribute("data-at")).toBe("1");
    r.views[2]!.render(host);
    expect(host.querySelector("img")!.getAttribute("src")).toBe("data:M1");
  });
  it("wildfire with no graph and no picture: no views, no timeline", () => {
    expect(wildfireStoryViews(input())).toEqual({ views: [] });
  });
  it("Lab: the model picture, shown whole, then the moment pictures; no graph", () => {
    const r = labStoryViews(input({ pictures: { peak: "data:P", end: "data:LAB", moments: [{ step: 4, src: "data:M4" }] } }));
    expect(r.views.map((v) => [v.id, v.label])).toEqual([
      ["picture:end", "Model"],
      ["picture:moment:4", "Hour 4"],
    ]);
    const host = document.createElement("div");
    r.views[0]!.render(host);
    expect((host.querySelector("img") as HTMLImageElement).style.objectFit).toBe("contain");
    expect(r.timeline).toBeUndefined();
  });
});
