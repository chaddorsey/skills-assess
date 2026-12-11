// Plan 025, unit SB-F (docs/plans/2026-12-10-025-feat-storyboard-plan.md, Amendment 1, SB-D15;
// docs/completion/025-SBF.md): the views providers of the simulations other than flood's own runs, and `multiView`.
// Each reads only what the sources hand it (storyboard/sources.ts `StoryViewsInput`): the shelf card's graph, the
// stored pictures (the item's own, the moment pictures a replay took). None writes anything.
import type { Graph } from "../features/run-record";
import { SAVED_RUNS_WORDS, burnedWords, zoneWords } from "../features/saved-runs";
import { wildfireRunData } from "../sims/wildfire-model/run-data";
import { momentViews, renderPicture, type StoryCardFacts, type StoryViewsInput, type StoryViewsProvider } from "./sources";
import type { RunSource, RunView, StoryWords, ViewId } from "./types";

// ---- multiView: several views in one host, in a grid ----------------------------------------------------------------

// One RunView that lays out `views` in a grid filling its host (columns: the ceiling of the square root of the count),
// each in its own cell (position: relative, so an annotator or a view sized by its host works there); `at` is handed
// to every view. Evolution readiness's "all graphs" is one of these.
// Plan 028, unit R4 (the owner's round-4 R4-all-graphs-squeeze = "stack"): `layout: "stack"` puts the views one above
// the other in one column (full width each) instead of the square grid; layout only. Default "grid" (unchanged).
export function multiView(id: ViewId, label: string, views: readonly RunView[], layout: "grid" | "stack" = "grid"): RunView {
  return {
    id,
    label,
    render(host: HTMLElement, at?: number | null) {
      const doc = host.ownerDocument;
      const grid = doc.createElement("div");
      grid.dataset.testid = "story-multiview";
      const cols = layout === "stack" ? 1 : Math.max(1, Math.ceil(Math.sqrt(views.length)));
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

// SB-W: the crop of a wildfire picture to its terrain (the capture is the whole canvas: the terrain is a trapezoid on
// black from about 20% to 89% of its height; measured on a2p4's capture, 480x330). Flood's crop (renderPicture's)
// left a black band along the top.
export const WILDFIRE_PICTURE_CROP = "inset(20% 6% 12% 6%)";
const wildfireCrop = (v: RunView): RunView => ({
  ...v,
  render: (host, at) => {
    v.render(host, at);
    const img = host.querySelector("img");
    if (img) img.style.setProperty("object-view-box", WILDFIRE_PICTURE_CROP);
  },
});

// Wildfire has no run-card face (no `card.face` on its member): its views come from the shelf card's own pieces. The
// graph is the card's graph (area burned per zone, from the run's end entry's outcome; absent for a run still open or
// with no outcome) as `graph:burned`; the map is the item's own picture (at the end, or at the pause) as
// `picture:end`; then the moment pictures. The timeline is the graph's hours.
// SB-W: and the item's chips and stats (`wildfireChips`, `wildfireStats`), from the shelf card's facts.
export function wildfireStoryViews(input: StoryViewsInput): ReturnType<StoryViewsProvider> {
  const { cardGraph, pictures, word, doc } = input;
  const views: RunView[] = [];
  const g = cardGraph ?? null;
  if (g) views.push({ id: "graph:burned", label: SAVED_RUNS_WORDS.graphLabel, render: (host, at) => void renderCardGraph(host, g, SAVED_RUNS_WORDS.graphLabel, at, doc ?? host.ownerDocument) });
  const end = pictures.end;
  if (end) {
    const label = word("W-SB-view-map");
    views.push(wildfireCrop({ id: "picture:end", label, render: (host) => void renderPicture(host, end, label, "end", doc ?? host.ownerDocument) }));
  }
  views.push(...momentViews(pictures.moments ?? [], word, doc).map(wildfireCrop));
  const extra = input.card ? { chips: wildfireChips(input.card, word), stats: wildfireStats(input.card, g, word) } : {};
  return g && g.endHour > 0 ? { views, timeline: { steps: g.endHour, unit: word("W-SB-moment-unit") }, ...extra } : { views, ...extra };
}

// ---- Wildfire: chips and stats (SB-W; the owner, round 5: "add chips and stats") ---------------------------------

// The words no approved row said, DRAFT defaults until the owner approved them (docs/completion/025-SBW.md). A word
// function that knows them (storyboard/words.ts) wins; else these.
// Plan 025, round 6 (unit SB-H, docs/completion/025-SBH.md): the four are APPROVED as drafted. W-SB-wf-fastest is
// kept (approved, its row in the store) but no longer shown: the owner's WF-peak change ("Show the hour the fire
// stopped growing instead") replaced "fastest at hour N" with W-SB-wf-stopped below.
export const WILDFIRE_STORY_WORDS: StoryWords = {
  "W-SB-wf-sparks": "Sparks",
  "W-SB-wf-fastest": "fastest",
  "W-SB-wf-length": "Length",
  "W-SB-wf-hours": "{h} hours",
};
// Plan 025, round 6, unit SB-H: the WF-peak stat's word, drafted as a DRAFT row of the wording store. Plan 025,
// "Owner's answers after round 6" (unit SB-I): approved as drafted ("approve 1&2", item 1), so it shows without
// drafts=1. The map keeps its name; it is now a fixture equal to an approved row.
export const WILDFIRE_STORY_DRAFT_WORDS: StoryWords = {
  "W-SB-wf-stopped": "stopped growing",
};
// Unit SB-G (after the merge): the rows are in the wording store, so the store's word function knows them and gives
// "" where a draft may not be shown (no drafts=1). Then null, and the chip or stat that needs the word is left out
// (never an id, never an empty label). A word function that does not know the id (returns it) still gets the default.
// Was: `string`, the default only for an unknown id.
const wfWord = (word: (id: string) => string, id: string): string | null => {
  const w = word(id);
  if (w === "") return null;
  return w === id ? (WILDFIRE_STORY_WORDS[id] ?? WILDFIRE_STORY_DRAFT_WORDS[id] ?? id) : w;
};

// Plan 025, round 6, WF-peak (unit SB-H): the hour a zone's fire STOPPED GROWING, the first hour after which the zone's
// burned area does not increase again. The burned area at hour h is the sum of the zone's hourly `burnRates` before h
// (evidence/run-card.ts graphFromOutcome: the point [i + 1, sum of rates[0..i]]), so the hour is the index of the last
// positive rate, plus one. Null when the zone never grew (no positive rate), when the rates are missing, and when the
// run never stopped by itself: only a finished run (it ended by itself) has a fire that stopped; a run stopped early,
// a moment (a pause) and a run still open were cut, and their fire may have grown again.
export function stoppedGrowingHour(rates: unknown, status: StoryCardFacts["status"]): number | null {
  if (status !== "finished" || !Array.isArray(rates)) return null;
  for (let i = rates.length - 1; i >= 0; i--) {
    const r = rates[i];
    if (typeof r === "number" && Number.isFinite(r) && r > 0) return i + 1;
  }
  return null;
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});
const finite = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const chipId = (text: string): string => {
  const i = text.indexOf(": ");
  return (i > 0 ? text.slice(0, i) : (text.split(" ")[0] ?? text)).toLowerCase().replace(/\s+/g, "-");
};
const zoneLabel = (i: number): string => zoneWords(i, []).replace(/:\s*$/, "");

// The run's settings as chips: the saved-run card's own setup lines (per zone "Zone 1: Plains, Shrub, Mild Drought",
// then "Wind 10 mph"; evidence/run-card.ts `zoneWords`, `windWords`), then the number of sparks (the run record's
// `setup.sparks`, read from the start entry by `wildfireRunData.readSetup`).
export function wildfireChips(card: StoryCardFacts, word: (id: string) => string): RunSource["chips"] {
  const chips = card.setup.map((text) => ({ id: chipId(text), text }));
  if (card.startData !== null && card.startData !== undefined) {
    const n = wildfireRunData.readSetup(card.startData).sparks.length;
    const sparks = wfWord(word, "W-SB-wf-sparks");
    if (sparks !== null) chips.push({ id: "sparks", text: `${sparks}: ${n}` });
  }
  return chips;
}

// The stats of the flipped side: each chip as label/value (as `runStats` does for a face's chips), the card's outcome
// line ("Burned 10,738 acres"), per zone the acres burned and the hour its fire stopped growing ("Zone 1" | "Burned
// 5,263 acres, stopped growing at hour 4": the simulation's own `burnedAcres` and `stoppedGrowingHour` of its
// `burnRates`), and the run's length in hours (the outcome's `durationHours`, else the graph's last hour). Read from
// the end (or pause) entry's outcome; a run with none (still running) has the settings only.
// Plan 025, round 6, WF-peak (unit SB-H; was ", fastest at hour N", `timeOfMaxBurnRate` when `maxBurnRate` > 0): the
// owner's change, "Show the hour the fire stopped growing instead". The ", stopped growing at hour N" part needs the
// word W-SB-wf-stopped (a draft under SB-H; approved after round 6, unit SB-I); it is left out for runs that never
// stopped (`stoppedGrowingHour`), and would be left out if the word were "" (a draft without drafts=1).
export function wildfireStats(card: StoryCardFacts, graph: Graph | null, word: (id: string) => string): RunSource["stats"] {
  const out: { label: string; value: string }[] = [];
  for (const c of wildfireChips(card, word)) {
    const i = c.text.indexOf(": ");
    out.push(i > 0 ? { label: c.text.slice(0, i), value: c.text.slice(i + 2) } : { label: c.text, value: "" });
  }
  if (card.outcome !== "") out.push({ label: card.outcome, value: "" });
  const outcome = obj(obj(card.endData).outcome);
  const zones = Array.isArray(outcome.zones) ? outcome.zones.map(obj) : [];
  const status = card.status === "running" ? "finished" : card.status;
  zones.forEach((z, i) => {
    const acres = finite(z.burnedAcres);
    if (acres === null) return;
    const idx = finite(z.zoneIndex) ?? i;
    const when = stoppedGrowingHour(z.burnRates, card.status);
    const stoppedWord = when !== null ? wfWord(word, "W-SB-wf-stopped") : null;
    const stopped = stoppedWord !== null && when !== null ? `, ${stoppedWord} ${word("W-SB-stat-peak-at")} ${when}` : "";
    out.push({ label: zoneLabel(idx), value: `${burnedWords(acres, status)}${stopped}` });
  });
  const hours = finite(outcome.durationHours) ?? (zones.length > 0 && graph ? graph.endHour : null);
  const lengthWord = wfWord(word, "W-SB-wf-length");
  const hoursWord = wfWord(word, "W-SB-wf-hours");
  if (hours !== null && lengthWord !== null && hoursWord !== null) out.push({ label: lengthWord, value: hoursWord.replace("{h}", String(Math.round(hours))) });
  return out;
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
