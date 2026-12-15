// Plan 028, unit SB (docs/completion/028-SB.md; the brief docs/handoff/025-storyboard-for-evolution-readiness.md, which
// governs; plan 028 section 8c): Evolution Readiness's views provider for the storyboard (storyboard/sources.ts
// `StoryViewsProvider`). Given what the sources read of one saved item, it returns, in the brief's order:
//  - each graph: one view `graph:<chart id>` per chart the page's model showed, labelled with the chart's own title
//    (the words the model already shows the student above that chart), drawn to fill the host at any size; with `at`
//    (a second of model time) a line chart marks that second (a line, a dot and the value on each series) and a bar
//    chart shows its bars as they stood at that second, with their values;
//  - all graphs as one view: `multiView("graph:all", W-SB-view-graphs, <the graph views>)`, only when the run has two
//    or more charts (unit SB2, the owner's SB-all-graphs-one); W-SB-view-graphs was a DRAFT row under unit SB and is
//    approved in round 3 (unit SB2), so it shows without drafts=1 (still never with an empty label);
//  - the model view: the item's own picture as `picture:end` (W-SB-view-model, approved: "Model"), then the pictures
//    a paused replay took, `picture:moment:<second>`;
//  - a timeline `{steps, unit}` in whole seconds of model time (the unit of the models' own line graphs, "Time (s)",
//    and of the film's clock), unit W-SB-er-moment-unit (a DRAFT row under unit SB, approved in round 3, unit SB2:
//    "Second"; were it "" the moment would read as a bare number).
// It also gives the card's chips and stats from the shelf card's own lines (run-record.ts `erCardSetup`,
// `erOutcomeWords`: approved W16 rows), as wildfire's provider does.
//
// Where the graphs come from: a saved run's record holds no series (run-record.ts: "No graph on the card"), so the
// shell's log (shell/log.js, unit SB) adds the graph history to every `ModelStopped` and `ModelReset`: the charts at
// each whole second since the episode began. This provider reads it from the data of the item's end entry (the
// sources' `card.endData`: a run's end, a moment's pause). An item recorded before unit SB has none: then no graph view
// and no "all graphs", only the pictures (and the timeline, from the end entry's tick).
//
// It writes nothing and names no other simulation. It lives here, not under sims/evolution-readiness/, because nothing
// under sims/ may reach the code that acts toward the student (actions/import-graph.test.ts), which the storyboard does.
import { renderPicture, type StoryViewsInput, type StoryViewsProvider } from "../storyboard/sources";
import { multiView } from "../storyboard/views";
import { momentViewId } from "../storyboard/moments";
import type { RunSource, RunView } from "../storyboard/types";
import { erClock, erSecondOfTick } from "../sims/evolution-readiness/run-record";

// ---- The graph history, as the shell's log writes it --------------------------------------------------------------

export const ER_GRAPH_HISTORY_FORMAT = "er-graph-history/1";

export interface ErHistoryBar {
  readonly name: string;
  readonly label: string;
  readonly token: string | null;
  readonly tone?: string;
}
export interface ErHistorySeries {
  readonly name: string;
  readonly label: string;
  readonly token: string | null;
  readonly bars: readonly ErHistoryBar[] | null;
}
export interface ErHistoryChart {
  readonly id: string;
  readonly kind: "line" | "bars";
  readonly region: "top" | "bottom" | null;
  readonly title: string;
  readonly xTitle: string;
  readonly yTitle: string;
  readonly categories: readonly string[];
  readonly series: readonly ErHistorySeries[];
}
// One sample: the second, then per chart per series a line's value or a bar chart's row values.
export type ErHistorySample = readonly [number, readonly (readonly (number | null | readonly (number | null)[])[])[]];
export interface ErGraphHistory {
  readonly format: typeof ER_GRAPH_HISTORY_FORMAT;
  readonly charts: readonly ErHistoryChart[];
  readonly samples: readonly ErHistorySample[];
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const num = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null);
const CHART_ID = /^[A-Za-z][\w-]*$/;

// The history an entry's data carries (`data.graph`), checked; null when absent or not of this shape.
export function erGraphHistoryOf(data: unknown): ErGraphHistory | null {
  const g = isObj(data) ? data.graph : null;
  if (!isObj(g) || g.format !== ER_GRAPH_HISTORY_FORMAT || !Array.isArray(g.charts) || !Array.isArray(g.samples)) return null;
  const charts: ErHistoryChart[] = [];
  for (const c of g.charts) {
    if (!isObj(c) || typeof c.id !== "string" || !CHART_ID.test(c.id) || (c.kind !== "line" && c.kind !== "bars") || !Array.isArray(c.series)) return null;
    charts.push({
      id: c.id,
      kind: c.kind,
      region: c.region === "top" || c.region === "bottom" ? c.region : null,
      title: typeof c.title === "string" ? c.title : "",
      xTitle: typeof c.xTitle === "string" ? c.xTitle : "",
      yTitle: typeof c.yTitle === "string" ? c.yTitle : "",
      categories: Array.isArray(c.categories) ? c.categories.map(String) : [],
      series: c.series.map((s) => {
        const o = isObj(s) ? s : {};
        const bars = Array.isArray(o.bars) ? o.bars.filter(isObj).map((b) => ({ name: String(b.name), label: typeof b.label === "string" ? b.label : "", token: typeof b.token === "string" ? b.token : null, ...(typeof b.tone === "string" ? { tone: b.tone } : {}) })) : null;
        return { name: String(o.name), label: typeof o.label === "string" ? o.label : "", token: typeof o.token === "string" ? o.token : null, bars };
      }),
    });
  }
  const samples: ErHistorySample[] = [];
  for (const s of g.samples) {
    if (!Array.isArray(s) || num(s[0]) === null || !Array.isArray(s[1])) return null;
    samples.push([s[0] as number, (s[1] as unknown[]).map((c) => (Array.isArray(c) ? c.map((v) => (Array.isArray(v) ? v.map(num) : num(v))) : []))]);
  }
  samples.sort((a, b) => a[0] - b[0]);
  return charts.length > 0 && samples.length > 0 ? { format: ER_GRAPH_HISTORY_FORMAT, charts, samples } : null;
}

// The latest sample at or before second `at` (the first sample when `at` is before it; the last when `at` is null).
export function sampleAt(h: ErGraphHistory, at: number | null | undefined): ErHistorySample {
  if (typeof at !== "number" || !Number.isFinite(at)) return h.samples.at(-1)!;
  let best = h.samples[0]!;
  for (const s of h.samples) if (s[0] <= at) best = s;
  return best;
}

// ---- Colours: the series tokens of the shell's charts (shell/charts-tokens.css; story-views.test.ts holds this map to
// that file). The storyboard is drawn in the activity's page, where the frame's CSS variables are not defined.
export const ER_SERIES_COLORS: Readonly<Record<string, string>> = {
  plants: "#35a067",
  rabbits: "#8b8cd6",
  "white-rabbits": "#6289c9",
  "brown-rabbits": "#8f4f12",
  hawks: "#a21b18",
  foxes: "#cf6f19",
  grass: "#35a067",
  "flowers-by-leaf-size": "#a8328f",
  "flowers-by-root-size": "#3b9bd9",
  "by-size-top": "#35a067",
  "by-size-bottom": "#35a067",
};
const colorOf = (token: string | null, name: string): string => {
  const fromToken = token?.startsWith("--er-series-") ? ER_SERIES_COLORS[token.slice("--er-series-".length)] : undefined;
  return fromToken ?? ER_SERIES_COLORS[name] ?? "#5a5147";
};

// ---- One chart, drawn to fill its host -----------------------------------------------------------------------------

const SVG = "http://www.w3.org/2000/svg";
const tick = (v: number): string => (Math.abs(v) >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));

// A round step for about five ticks up to `max`.
function niceStep(max: number): number {
  const raw = max / 5;
  const p = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)));
  return ([1, 2, 5, 10].find((m) => m * p >= raw) ?? 10) * p;
}

// The chart `index` of history `h`, at second `at` (null: the whole run), into `host`: an SVG whose viewBox is the
// host's own size, redrawn when the host is resized (as the storyboard's own graphs, storyboard/sources.ts renderGraph).
export function renderErChart(host: HTMLElement, h: ErGraphHistory, index: number, at?: number | null, doc: Document = host.ownerDocument): SVGSVGElement {
  const chart = h.charts[index]!;
  const svg = doc.createElementNS(SVG, "svg");
  const attr = (n: Element, a: Record<string, string>): void => {
    for (const [k, v] of Object.entries(a)) n.setAttribute(k, v);
  };
  attr(svg, { role: "img", "aria-label": chart.title, "data-testid": "story-er-graph", "data-graph": chart.id, "data-kind": chart.kind, preserveAspectRatio: "none" });
  svg.style.cssText = "display:block;width:100%;height:100%;background:#fff;";
  const marked = typeof at === "number" && Number.isFinite(at);
  const draw = (): void => {
    const w = Math.max(120, Math.round(host.clientWidth || 320));
    const hh = Math.max(80, Math.round(host.clientHeight || 200));
    svg.setAttribute("viewBox", `0 0 ${w} ${hh}`);
    svg.replaceChildren();
    const font = Math.max(9, Math.min(13, Math.round(hh / 17)));
    const add = (tag: string, a: Record<string, string>, text?: string): SVGElement => {
      const n = doc.createElementNS(SVG, tag) as SVGElement;
      attr(n, a);
      if (text !== undefined) n.textContent = text;
      svg.append(n);
      return n;
    };
    const text = (x: number, y: number, s: string, a: Record<string, string> = {}): SVGElement =>
      add("text", { x: x.toFixed(1), y: y.toFixed(1), "font-size": String(font), "font-family": "system-ui, sans-serif", fill: "#3c352d", ...a }, s);
    // The chart's own title at the top (its label), the plot below it.
    text(6, font + 2, chart.title, { "font-weight": "600", "data-testid": "story-er-graph-title" });
    const box = { x: font * 3.2, y: font * 2.4, w: w - font * 3.2 - 10, h: hh - font * 2.4 - font * 2 - 6 };
    const values = (s: ErHistorySample): number[] =>
      s[1][index]?.flatMap((v) => (Array.isArray(v) ? v.filter((x): x is number => x !== null) : v === null ? [] : [v as number])) ?? [];
    const yMax = Math.max(1, ...h.samples.flatMap(values));
    const step = niceStep(yMax);
    const top = Math.ceil(yMax / step) * step;
    const yOf = (v: number): number => box.y + box.h - (v / top) * box.h;
    add("rect", { x: String(box.x), y: String(box.y), width: String(box.w), height: String(box.h), fill: "#fff" });
    for (let t = 0; t <= top + 1e-9; t += step) {
      const y = yOf(t).toFixed(1);
      add("line", { x1: String(box.x - 4), x2: String(box.x + box.w), y1: y, y2: y, stroke: t === 0 ? "#5a5147" : "rgba(90,81,71,0.22)", "stroke-width": "1" });
      text(box.x - 6, Number(y), tick(t), { "text-anchor": "end", "dominant-baseline": "middle", "data-testid": "story-er-graph-tick" });
    }
    add("line", { x1: String(box.x), x2: String(box.x), y1: String(box.y), y2: String(box.y + box.h), stroke: "#5a5147", "stroke-width": "1.2" });

    if (chart.kind === "line") {
      const first = h.samples[0]![0];
      const last = Math.max(first + 1, h.samples.at(-1)![0]);
      const xOf = (s: number): number => box.x + ((s - first) / (last - first)) * box.w;
      // Seconds along the bottom: the first and the last, and the chart's own x words ("Time (s)") between them.
      const by = box.y + box.h + font * 1.2;
      text(box.x, by, String(first), { "text-anchor": "start", "data-testid": "story-er-graph-x" });
      text(box.x + box.w, by, String(last), { "text-anchor": "end", "data-testid": "story-er-graph-x" });
      if (chart.xTitle) text(box.x + box.w / 2, by, chart.xTitle, { "text-anchor": "middle", fill: "#6b6157" });
      chart.series.forEach((se, si) => {
        const pts = h.samples.flatMap((s) => {
          const v = s[1][index]?.[si];
          return typeof v === "number" ? [`${xOf(s[0]).toFixed(1)},${yOf(v).toFixed(1)}`] : [];
        });
        if (pts.length > 0) add("polyline", { points: pts.join(" "), fill: "none", stroke: colorOf(se.token, se.name), "stroke-width": "2.5", "stroke-linejoin": "round", "data-testid": "story-er-graph-line", "data-series": se.name });
      });
      if (marked) {
        const x = xOf(Math.min(Math.max(at as number, first), last));
        add("line", { x1: x.toFixed(1), x2: x.toFixed(1), y1: String(box.y), y2: String(box.y + box.h), stroke: "#c48a16", "stroke-width": "1.5", "data-testid": "story-graph-moment", "data-at": String(at) });
        const s = sampleAt(h, at);
        const right = x > box.x + box.w * 0.7;
        chart.series.forEach((se, si) => {
          const v = s[1][index]?.[si];
          if (typeof v !== "number") return;
          const y = yOf(v);
          add("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: "4", fill: colorOf(se.token, se.name), stroke: "#fff", "stroke-width": "1.5", "data-testid": "story-graph-moment-dot" });
          text(right ? x - 7 : x + 7, Math.max(box.y + font, y - 7), tick(v), { "text-anchor": right ? "end" : "start", "font-weight": "600", fill: "#2f2a24", "data-testid": "story-graph-moment-value" });
        });
      }
    } else {
      // Bars: per category (row) a group, one bar per series; as at `at` (the latest sample at or before it), else at the
      // end. A per-row organism (`bars`) colours its row.
      const s = sampleAt(h, at);
      const rows = Math.max(chart.categories.length, ...chart.series.map((_, si) => {
        const v = s[1][index]?.[si];
        return Array.isArray(v) ? v.length : 0;
      }));
      const n = Math.max(1, chart.series.length);
      const groupW = box.w / Math.max(1, rows);
      const barW = Math.max(2, (groupW * 0.7) / n);
      for (let r = 0; r < rows; r++) {
        chart.series.forEach((se, si) => {
          const arr = s[1][index]?.[si];
          const v = Array.isArray(arr) ? (arr[r] ?? null) : null;
          if (v === null) return;
          const bar = se.bars?.[r];
          const x = box.x + r * groupW + groupW * 0.15 + si * barW;
          const y = yOf(v);
          const rect = add("rect", { x: x.toFixed(1), y: y.toFixed(1), width: barW.toFixed(1), height: Math.max(0, box.y + box.h - y).toFixed(1), fill: colorOf(bar?.token ?? se.token, bar?.name ?? se.name), "data-testid": "story-er-graph-bar", "data-row": String(r), "data-series": se.name, "data-value": String(v) });
          if (bar?.tone === "light") rect.setAttribute("fill-opacity", "0.55");
          if (marked) text(x + barW / 2, Math.max(box.y + font, y - 4), tick(v), { "text-anchor": "middle", "font-weight": "600", fill: "#2f2a24", "data-testid": "story-graph-moment-value" });
        });
        const label = chart.categories[r];
        if (label !== undefined) text(box.x + r * groupW + groupW / 2, box.y + box.h + font * 1.2, label, { "text-anchor": "middle", "data-testid": "story-er-graph-x" });
      }
      if (marked) svg.dataset.at = String(s[0]);
    }
  };
  draw();
  host.replaceChildren(svg);
  const RO = (doc.defaultView as (Window & { ResizeObserver?: typeof ResizeObserver }) | null)?.ResizeObserver;
  if (RO) {
    let lastSize = `${host.clientWidth}x${host.clientHeight}`;
    const ro = new RO(() => {
      if (!svg.isConnected) return ro.disconnect();
      const now = `${host.clientWidth}x${host.clientHeight}`;
      if (now === lastSize) return;
      lastSize = now;
      draw();
    });
    ro.observe(host);
  }
  return svg;
}

// ---- The provider --------------------------------------------------------------------------------------------------

// The rows this provider needs (drafts under unit SB; approved in round 3, unit SB2) (docs/pedagogy/store/authored/scaffold-wording-flood.json `storyboard`).
export const ER_STORY_WORD_IDS = ["W-SB-view-graphs", "W-SB-er-moment-unit"] as const;

const chipId = (text: string): string => {
  const i = text.indexOf(": ");
  return (i > 0 ? text.slice(0, i) : (text.split(" ")[0] ?? text)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
};

// The second the item ends at: its end entry's tick (log.js stamps every event with it), else the history's last.
function endSecond(endData: unknown, h: ErGraphHistory | null): number | null {
  const t = isObj(endData) ? num(endData.tick) : null;
  if (t !== null && t >= 0) return erSecondOfTick(t);
  return h ? h.samples.at(-1)![0] : null;
}

export function erStoryViews(input: StoryViewsInput): ReturnType<StoryViewsProvider> {
  const { pictures, word, doc } = input;
  const endData = input.card?.endData ?? null;
  const history = erGraphHistoryOf(endData);
  const views: RunView[] = [];
  const graphs: RunView[] = (history?.charts ?? []).map((c, i) => ({
    id: `graph:${c.id}`,
    label: c.title !== "" ? c.title : c.id,
    render: (host: HTMLElement, at?: number | null) => void renderErChart(host, history!, i, at, doc ?? host.ownerDocument),
  }));
  views.push(...graphs);
  const allLabel = word("W-SB-view-graphs");
  // Plan 028, unit SB2 (the owner's round-3 SB-all-graphs-one = "only-with-two-or-more-charts"; docs/completion/
  // 028-SB2.md): "All graphs" only when the run has two or more charts (the dam pages), so a one-chart page has no
  // near-duplicate in the picker. Was `graphs.length > 0`.
  if (graphs.length >= 2 && allLabel !== "") views.push(multiView("graph:all", allLabel, graphs, "stack"));
  const end = pictures.end;
  if (end) {
    const label = word("W-SB-view-model");
    // The model's field is shown whole (the flood map's crop is the flood terrain's), as the Lab's.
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
  const unit = word("W-SB-er-moment-unit");
  for (const m of pictures.moments ?? []) {
    const label = unit !== "" ? `${unit} ${m.step}` : erClock(m.step * 1000);
    views.push({
      id: momentViewId(m.step),
      label,
      render: (host) => {
        const img = renderPicture(host, m.src, label, `moment:${m.step}`, doc ?? host.ownerDocument);
        img.style.objectFit = "contain";
        img.style.removeProperty("object-view-box");
      },
    });
  }
  const card = input.card;
  const extra: { chips?: RunSource["chips"]; stats?: RunSource["stats"] } = {};
  if (card) {
    extra.chips = card.setup.map((text) => ({ id: chipId(text), text }));
    extra.stats = [...card.setup.map((text) => ({ label: text, value: "" })), ...(card.outcome !== "" ? [{ label: card.outcome, value: "" }] : [])];
  }
  const steps = card && card.status !== "running" ? endSecond(endData, history) : null;
  return steps !== null && steps > 0 ? { views, timeline: { steps, unit }, ...extra } : { views, ...extra };
}

// ---- Plan 031 unit H (H5): the run card's graphs, drawn ---------------------------------------------------------------
//
// The owner, 2026-12-15: "Evo cards in the notebook show numbers on the graphs, not visual bars." A saved run's card
// (features/saved-runs.ts, option `cardFigure`, given by main.ts for Evolution Readiness only) shows the charts the
// page's model showed, as they stood at the item's end, drawn with the storyboard's own chart (`renderErChart`: bars as
// bars, lines as lines, each chart's own title and axis labels; no new words). From the end entry's graph history (the
// shell's log, unit SB); an item recorded before unit SB, or a page with no chart, has none (null: the card is as before).
export function erCardFigure(endData: unknown, doc: Document = document): HTMLElement | null {
  const h = erGraphHistoryOf(endData);
  if (h === null || h.charts.length === 0 || h.samples.length === 0) return null;
  const box = doc.createElement("div");
  box.className = "saved-card-figures";
  box.dataset.testid = "saved-card-figures";
  h.charts.forEach((c, i) => {
    const host = doc.createElement("div");
    host.className = "saved-card-figure";
    host.dataset.testid = "saved-card-figure";
    host.dataset.graph = c.id;
    host.style.cssText = "height:120px;min-width:0;";
    box.append(host);
    renderErChart(host, h, i, null, doc);
  });
  return box;
}
