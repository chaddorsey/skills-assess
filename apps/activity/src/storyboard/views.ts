// Plan 025, unit SB-F (docs/plans/2026-12-10-025-feat-storyboard-plan.md, Amendment 1, SB-D15;
// docs/completion/025-SBF.md): the views providers of the simulations other than flood's own runs, and `multiView`.
// Each reads only what the sources hand it (storyboard/sources.ts `StoryViewsInput`): the shelf card's graph, the
// stored pictures (the item's own, the moment pictures a replay took). None writes anything.
import type { Graph } from "../features/run-record";
import { SAVED_RUNS_WORDS } from "../features/saved-runs";
import { momentViews, renderPicture, type StoryViewsInput, type StoryViewsProvider } from "./sources";
import type { RunView, ViewId } from "./types";

// ---- multiView: several views in one host, in a grid ----------------------------------------------------------------

// One RunView that lays out `views` in a grid filling its host (columns: the ceiling of the square root of the count),
// each in its own cell (position: relative, so an annotator or a view sized by its host works there); `at` is handed
// to every view. Evolution readiness's "all graphs" is one of these.
export function multiView(id: ViewId, label: string, views: readonly RunView[]): RunView {
  return {
    id,
    label,
    render(host: HTMLElement, at?: number | null) {
      const doc = host.ownerDocument;
      const grid = doc.createElement("div");
      grid.dataset.testid = "story-multiview";
      const cols = Math.max(1, Math.ceil(Math.sqrt(views.length)));
      const rows = Math.max(1, Math.ceil(views.length / cols));
      grid.style.cssText = `display:grid;width:100%;height:100%;gap:4px;grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${rows},minmax(0,1fr));`;
      grid.dataset.cols = String(cols);
      host.replaceChildren(grid);
      for (const v of views) {
        const cell = doc.createElement("div");
        cell.dataset.testid = "story-multiview-cell";
        cell.dataset.view = v.id;
        cell.title = v.label;
        cell.style.cssText = "position:relative;min-width:0;min-height:0;overflow:hidden;";
        grid.append(cell);
        v.render(cell, at);
      }
    },
  };
}

// ---- The shelf card's graph (wildfire's area burned per zone) at any size ----------------------------------------

const SVG = "http://www.w3.org/2000/svg";
const ZONE_COLORS = ["#c2571a", "#2f7fd1", "#3f8f3f", "#8a5bb0"];

// The shelf card's graph (evidence/run-card.ts `Graph`: per zone, [hour, thousands of acres]) drawn to fill `host`,
// on the card's own axes (0..endHour, 0..the highest value); with `at` (an hour), a vertical marker there.
export function renderCardGraph(host: HTMLElement, g: Graph, label: string, at?: number | null, doc: Document = host.ownerDocument): SVGSVGElement {
  const svg = doc.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 100 60");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  svg.dataset.testid = "story-card-graph";
  svg.style.cssText = "display:block;width:100%;height:100%;background:#fff;";
  const maxX = Math.max(1, g.endHour);
  const maxY = Math.max(1e-9, ...g.zones.flatMap((z) => z.map((p) => p[1])));
  const x = (h: number): string => ((h / maxX) * 96 + 2).toFixed(2);
  const y = (v: number): string => (58 - (v / maxY) * 54).toFixed(2);
  g.zones.forEach((z, i) => {
    const line = doc.createElementNS(SVG, "polyline");
    line.setAttribute("points", z.map(([h, v]) => `${x(h)},${y(v)}`).join(" "));
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", ZONE_COLORS[i % ZONE_COLORS.length]!);
    line.setAttribute("stroke-width", "2");
    line.setAttribute("vector-effect", "non-scaling-stroke");
    line.dataset.testid = "story-card-graph-line";
    svg.append(line);
  });
  if (typeof at === "number" && Number.isFinite(at)) {
    const m = doc.createElementNS(SVG, "line");
    for (const [k, v] of Object.entries({ x1: x(at), x2: x(at), y1: "2", y2: "58", stroke: "#c48a16", "stroke-width": "1.5", "vector-effect": "non-scaling-stroke" })) m.setAttribute(k, v);
    m.dataset.testid = "story-graph-moment";
    m.dataset.at = String(at);
    svg.append(m);
  }
  host.replaceChildren(svg);
  return svg;
}

// ---- Wildfire: the map and the graph ---------------------------------------------------------------------------

// Wildfire has no run-card face (no `card.face` on its member): its views come from the shelf card's own pieces. The
// graph is the card's graph (area burned per zone, from the run's end entry's outcome; absent for a run still open or
// with no outcome) as `graph:burned`; the map is the item's own picture (at the end, or at the pause) as
// `picture:end`; then the moment pictures. The timeline is the graph's hours.
export function wildfireStoryViews(input: StoryViewsInput): ReturnType<StoryViewsProvider> {
  const { cardGraph, pictures, word, doc } = input;
  const views: RunView[] = [];
  const g = cardGraph ?? null;
  if (g) views.push({ id: "graph:burned", label: SAVED_RUNS_WORDS.graphLabel, render: (host, at) => void renderCardGraph(host, g, SAVED_RUNS_WORDS.graphLabel, at, doc ?? host.ownerDocument) });
  const end = pictures.end;
  if (end) {
    const label = word("W-SB-view-map");
    views.push({ id: "picture:end", label, render: (host) => void renderPicture(host, end, label, "end", doc ?? host.ownerDocument) });
  }
  views.push(...momentViews(pictures.moments ?? [], word, doc));
  return g && g.endHour > 0 ? { views, timeline: { steps: g.endHour, unit: word("W-SB-moment-unit") } } : { views };
}

// ---- Flood's Lab companion runs: the Lab model picture --------------------------------------------------------

// A saved Lab run keeps its picture and its replay record (hashes per tick, inputs), but no series: the Lab member's
// card has no outcome and no graph (sims/lab/run-record.ts). So the Lab's views are its model picture
// (`picture:end`) and the moment pictures; its graph is missing (docs/completion/025-SBF.md).
export function labStoryViews(input: StoryViewsInput): ReturnType<StoryViewsProvider> {
  const { pictures, word, doc } = input;
  const views: RunView[] = [];
  const end = pictures.end;
  if (end) {
    const label = word("W-SB-view-model");
    // The Lab's picture is shown whole (the map's crop is the flood terrain's).
    views.push({
      id: "picture:end",
      label,
      render: (host) => {
        const img = renderPicture(host, end, label, "end", doc ?? host.ownerDocument);
        img.style.objectFit = "contain";
        img.style.removeProperty("object-view-box");
      },
    });
  }
  views.push(...momentViews(pictures.moments ?? [], word, doc));
  return { views };
}
