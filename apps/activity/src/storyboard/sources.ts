// Plan 025, unit SB-D (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D1, D7, D12, D13;
// docs/completion/025-SBD.md): the storyboard's sources (storyboard/types.ts `StorySources`), read from what the page
// already has: the evidence record (READ only; nothing here appends), the curriculum's pages, the simulation's run-card
// face (evidence/run-card-face.ts), the content store's pictures and the shelf's replay (features/saved-runs.ts
// `ShelfStory`). It names no simulation (SB-D13): a curriculum whose simulation has no face has runs with no views.
//
// References:
//  - a claim's `ref` is its statement id, `claim-<n>` (evidence/claims.ts; unique in the record, the same on every
//    page of the curriculum, kept across edits: the latest version is read);
//  - a run's `item` is the saved item's id (evidence/saved.ts `itemIdOf`: `run:<session>:<startedSeq>` for a run,
//    `moment:<session>:<startedSeq>:<pausedSeq>` for a moment), the id the shelf and the content store use.
import type { EvidenceEntry, SavedEntry, ScaffoldWordRow } from "@hazbot/contracts";
import { cardWords, claimEvidence, claimsOf } from "../evidence/claims";
import type { RunCardFace, RunCardFaceFacts, RunCardGraph } from "../evidence/run-card-face";
import { deriveRunCores } from "../evidence/runs";
import { shelf } from "../evidence/saved";
import { RUN_CARD_WORD_IDS, peakKey, runCardWords, seriesPaths, tickLabel, xOf, yOf, type PlotBox } from "../features/run-cards";
import { runLifecycleOf, runRecordOf, type CardStatus, type Graph, type RunsSim } from "../features/run-record";
import { cardModel, runEndOf, savedPageLabel, type ShelfStory } from "../features/saved-runs";
import type { ClaimSource, RunSource, RunView, StorySources, StoryWords, ViewId } from "./types";
import { ADD_WORDS } from "./add-button";
import { MOMENT_WORDS, momentViewId, readMoments, storeMoment } from "./moments";

// The unit's words until SB-E enters them in the wording store as draft rows (W-SB-*). Everything else shown here is
// an approved word reused in its own sense: the face's graph labels, units and chips, and the pictures' captions.
export const SOURCE_WORDS: StoryWords = {
  ...ADD_WORDS,
  ...MOMENT_WORDS,
  "W-SB-stat-peak": "Highest",
  "W-SB-stat-peak-at": "at hour",
  // Amendment 1: the shown word for one step of a flood run's timeline (no approved row says "Hour").
  "W-SB-moment-unit": "Hour",
};

export interface StorySourcesOptions {
  // The evidence record (read only).
  readonly record: { entries(): readonly EvidenceEntry[]; subscribe(listener: (entry: EvidenceEntry) => void): () => void };
  // The page's simulation (FeatureContext `sim`): its pages (the labels, each page's params), its `runRecord` member
  // (the face) and its run lifecycle (the run numbers a claim cites).
  readonly sim: RunsSim & { readonly pages: { readonly list: readonly unknown[]; readonly retired?: Readonly<Record<string, string>> } };
  // The page open now (its id): only its runs can be replayed (SB-D12).
  readonly page: string;
  // The page's search (which face words may be shown).
  readonly search: string;
  // The shelf's read (features/saved-runs.ts `SavedRuns.story`): the pictures and the replay. Absent: no pictures, no
  // replay.
  readonly shelf?: ShelfStory | null;
  // Called first by `replay` (the shell slides out).
  readonly onBeforeReplay?: () => void;
  // A shown word by id for the W-SB-* words (default SOURCE_WORDS).
  readonly word?: (id: string) => string;
  // The wording rows of the face's words (default contracts NOTEBOOK_WORDS); a test passes its own.
  readonly rows?: readonly ScaffoldWordRow[];
  readonly doc?: Document;
  // Amendment 1: the simulation's views of one run (default `floodStoryViews`, built on the run-card face only).
  // SB-F adds wildfire's and the Lab's providers, and moment pictures from the replay.
  readonly views?: StoryViewsProvider;
  // SB-F (Amendment 1, SB-D16): given, a replay this starts shows "Create a card from this moment" while paused; a
  // press stores the picture (storyboard/moments.ts) and calls this with the item, the moment (the run's own time
  // step: flood's hour) and the new view's id (`picture:moment:<step>`, now among the run's views).
  readonly onCreateFromMoment?: (c: { item: string; moment: number; view: ViewId }) => void;
  // SB-F: the views of a companion frame's items, by the frame (its simulation's key, `saved.frame`): an item saved in
  // a frame with a provider here is among `runs()` (SB-D left every frame item out); one without stays out. Flood's
  // curriculum gives `{ lab: labStoryViews }` (storyboard/views.ts). The page's own face is never read for them.
  readonly frameViews?: Readonly<Record<string, StoryViewsProvider>>;
  // Plan 025 round 5, SB-replay-other (unit SB-G): goes to another page of the simulation as the activity's own page
  // change does (features/page-change.ts `changeTo`); false when refused. Absent: no page can be gone to, and no card
  // offers the link.
  readonly goToPage?: (page: string) => boolean;
  // Plan 025 round 6, SB-link-quiet (unit SB-H): whether the page change would be allowed now (features/page-change.ts
  // `canChangeTo`, the check `changeTo` makes: no run open, the statement card not waiting, not loading, no replay
  // open), and the moments that may have changed it (`onUpdate`, when the Next page control itself is updated).
  // Absent: the link is never quiet.
  readonly pageNav?: { canChangeTo(page: string): boolean; onUpdate(listener: () => void): () => void };
}

// Plan 025 round 5, SB-replay-other (unit SB-G): what the sources add beyond types.ts `StorySources` (unchanged), for a
// card whose run was made on another page: that page, when the student can go there (null otherwise: the run is of
// this page, unknown, or no page change is given), and the going.
export interface StoryPageNav {
  pageElsewhere(item: string): string | null;
  goToPage(page: string): boolean;
  // Plan 025 round 6, SB-link-quiet (unit SB-H): whether going to `page` is allowed now (true when the sources were
  // given no `pageNav`), and a listener for when that may have changed (returns the unsubscribe).
  canGoToPage(page: string): boolean;
  onPageNavUpdate(listener: () => void): () => void;
}

// Amendment 1: the seam a simulation supplies its views through. Given what the sources read of one saved item, it
// returns the item's views (main graph first) and, when it has one, its timeline.
export interface StoryViewsInput {
  readonly saved: SavedEntry;
  // The face's facts, or null (no face, or its words may not be shown here).
  readonly facts: RunCardFaceFacts | null;
  // The stored pictures (content store), null where none.
  // SB-F: `moments`, the pictures a replay took at a moment, ascending by step (storyboard/moments.ts).
  readonly pictures: { readonly peak: string | null; readonly end: string | null; readonly moments?: readonly MomentPicture[] };
  // SB-F: the shelf card's own graph (features/saved-runs.ts `cardModel`: its simulation's `card.outcome.graph`;
  // wildfire's area burned per zone), or null; read with no end state (the sources never read the `state` piece).
  readonly cardGraph?: Graph | null;
  // SB-W: the shelf card's own facts (features/saved-runs.ts `cardModel`: its simulation's `card.setup` lines and
  // `card.outcome` words, as the saved-run card shows them; its status), and the data of the item's start entry and of
  // its end (a run's end entry, a moment's pause entry; null when none). For a provider whose simulation has no
  // run-card face (wildfire) to give the item's chips and stats.
  readonly card?: StoryCardFacts;
  // Whether the item is a run that ended by itself (its own picture is then "At the end", else "At the pause").
  readonly finished: boolean;
  // The face's words (approved rows W-NB-rc-*), or null when they may not be shown.
  readonly faceWord: ((id: string) => string) | null;
  // The W-SB-* words.
  readonly word: (id: string) => string;
  readonly doc?: Document;
}
export interface MomentPicture { readonly step: number; readonly src: string }
export interface StoryCardFacts {
  readonly setup: readonly string[];
  readonly outcome: string;
  readonly status: CardStatus;
  readonly startData: unknown;
  readonly endData: unknown;
}
// SB-W: a provider may also give the item's `chips` and `stats` (storyboard/types.ts `RunSource`); the sources use them
// when the run-card face gives none (no face: wildfire). Absent: none.
export type StoryViewsProvider = (input: StoryViewsInput) => {
  readonly views: readonly RunView[];
  readonly timeline?: { readonly steps: number; readonly unit: string };
  readonly chips?: RunSource["chips"];
  readonly stats?: RunSource["stats"];
};

// The run's length in hours: the longest series' last hour, else the face's fixed x axis.
export function timelineSteps(facts: RunCardFaceFacts): number | null {
  const n = Math.max(0, ...facts.graphs.map((g) => g.series?.length ?? 0));
  if (n > 1) return n - 1;
  return facts.graphs[0]?.xMaxHours ?? null;
}

// Flood's views (named for the first curriculum; it reads only the run-card face, so any simulation with a face gets
// it): one graph per face graph, then the picture at the peak (runs only), then the item's own picture.
export function floodStoryViews(input: StoryViewsInput): ReturnType<StoryViewsProvider> {
  const { facts, pictures, faceWord, saved, doc } = input;
  const views: RunView[] = (facts?.graphs ?? []).map((g) => ({ id: `graph:${g.id}`, label: g.label, render: (host: HTMLElement, at?: number | null) => void renderGraph(host, g, doc, at, input.word("W-SB-axis-hours")) }));
  if (faceWord) {
    const pic = (id: string, src: string | null, wordId: string): void => {
      // A picture ignores `at` (SB-F: moment pictures from the replay).
      if (src) views.push({ id, label: faceWord(wordId), render: (host) => void renderPicture(host, src, faceWord(wordId), id.slice(8), doc) });
    };
    if (saved.itemKind === "run") pic("picture:peak", pictures.peak, "W-NB-rc-pic-peak");
    pic("picture:end", pictures.end, input.finished ? "W-NB-rc-pic-end" : "W-NB-rc-pic-pause");
  }
  views.push(...momentViews(pictures.moments ?? [], input.word, doc));
  const steps = facts ? timelineSteps(facts) : null;
  return steps !== null && steps > 0 ? { views, timeline: { steps, unit: input.word("W-SB-moment-unit") } } : { views };
}

// SB-F: one view per moment picture, `picture:moment:<step>`, labelled with the moment ("Hour 36"); any provider may
// append these (a picture taken by the replay is the simulation's model as it stood, whatever the simulation).
export function momentViews(moments: readonly MomentPicture[], word: (id: string) => string, doc?: Document): RunView[] {
  return moments.map((m) => {
    const id = momentViewId(m.step);
    const label = `${word("W-SB-moment-unit")} ${m.step}`;
    return { id, label, render: (host: HTMLElement) => void renderPicture(host, m.src, label, `moment:${m.step}`, doc ?? host.ownerDocument) };
  });
}

// ---- Pure ----------------------------------------------------------------------------------------------------------

// A value in words: whole above 100, else to one decimal (a trailing ".0" dropped).
export const statValue = (v: number): string => (Math.abs(v) >= 100 ? String(Math.round(v)) : tickLabel(Math.round(v * 10) / 10));

// The highest value of a series and the first hour it is reached, or null with no finite value.
export function seriesPeak(series: readonly (number | null)[] | null): { readonly value: number; readonly hour: number } | null {
  if (!series) return null;
  let best: { value: number; hour: number } | null = null;
  series.forEach((v, hour) => {
    if (v !== null && Number.isFinite(v) && (best === null || v > best.value)) best = { value: v, hour };
  });
  return best;
}

// The stats of a run: each chip as label/value ("Rain: heavy" -> Rain | heavy), then per graph its peak
// ("Flood area" | "Highest 1800 acres at hour 20").
export function runStats(facts: RunCardFaceFacts, word: (id: string) => string): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  for (const c of facts.chips) {
    const i = c.text.indexOf(": ");
    out.push(i > 0 ? { label: c.text.slice(0, i), value: c.text.slice(i + 2) } : { label: c.text, value: "" });
  }
  for (const g of facts.graphs) {
    const p = seriesPeak(g.series);
    if (p) out.push({ label: g.label, value: `${word("W-SB-stat-peak")} ${statValue(p.value)} ${g.unit} ${word("W-SB-stat-peak-at")} ${p.hour}` });
  }
  return out;
}

// The saved items a statement cites, in order: its run slot's runs (by the record's run number, as the claim cards'
// chips read them) then its attached items; only items on the shelf, each once.
export function claimItems(entries: readonly EvidenceEntry[], claim: string, onShelf: readonly SavedEntry[], sim: RunsSim): string[] {
  const ev = claimEvidence(entries, claim);
  const out: string[] = [];
  const push = (item: string | undefined): void => {
    if (item !== undefined && !out.includes(item) && onShelf.some((s) => s.item === item)) out.push(item);
  };
  if (ev.runs.length > 0) {
    const starts = new Map(deriveRunCores(entries, runLifecycleOf(sim)).map((r) => [r.core.run, r.core.startedSeq]));
    for (const n of ev.runs) {
      const start = starts.get(n);
      push(onShelf.find((s) => s.itemKind === "run" && s.startedSeq === start)?.item);
    }
  }
  for (const i of ev.items) push(i.item);
  return out;
}

// Plan 025 round 5, SB-axis (unit SB-G): the hour ticks along the bottom of a card graph: round steps (1, 2, 5 times a
// power of ten: 0, 50, 100, ... hours), at most 8 ticks from 0; then, while two labels would be closer than a label's
// width and a gap (`fontPx` sized, `plotWidthPx` wide), every other tick is dropped. Always holds 0.
// (Tried live first with day multiples, 0, 48, 96, ...: read as odd numbers under the word "Hours".)
export const HOUR_STEPS: readonly number[] = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
export function hourTicks(maxHours: number, plotWidthPx: number, fontPx: number): number[] {
  if (!(maxHours > 0) || !(plotWidthPx > 0)) return [0];
  let step = HOUR_STEPS.find((s) => maxHours / s <= 7) ?? Math.ceil(maxHours / 7);
  const label = fontPx * 0.62 * String(Math.floor(maxHours)).length + fontPx * 0.8;
  while ((step / maxHours) * plotWidthPx < label && step < maxHours) step *= 2;
  const out: number[] = [];
  for (let t = 0; t <= maxHours + 1e-9; t += step) out.push(t);
  return out;
}

// ---- DOM: a graph that fills its host ------------------------------------------------------------------------------

const SVG = "http://www.w3.org/2000/svg";

// Draws the graph on its FIXED axes (features/run-cards.ts `seriesPaths`, `yOf`, as the run card's thumbnail) into an
// SVG whose viewBox is the host's own size in px, so lines and words are crisp at any size; redrawn when the host is
// resized.
// Amendment 1: with `at` (an hour), a vertical marker at that hour, a dot on the series and the value there with its
// unit; `at` null or absent draws the whole run.
// Round 5, SB-axis (unit SB-G): hour tick labels along the bottom (`hourTicks`) and, given `axisWord` (W-SB-axis-hours,
// "Hours"), that word in the bottom-left corner beside the first tick. Without `axisWord`, the ticks only.
export function renderGraph(host: HTMLElement, g: RunCardGraph, doc: Document = host.ownerDocument, at?: number | null, axisWord?: string): SVGSVGElement {
  const svg = doc.createElementNS(SVG, "svg");
  const attr = (n: Element, a: Record<string, string>): void => {
    for (const [k, v] of Object.entries(a)) n.setAttribute(k, v);
  };
  attr(svg, { class: "story-graph", role: "img", "aria-label": g.label, "data-testid": "story-graph", "data-graph": g.id, "data-y-max": String(g.yMax), preserveAspectRatio: "none" });
  svg.style.display = "block";
  svg.style.width = "100%";
  svg.style.height = "100%";
  const draw = (): void => {
    const w = Math.max(120, Math.round(host.clientWidth || 320));
    const h = Math.max(80, Math.round(host.clientHeight || 200));
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.replaceChildren();
    const font = Math.max(10, Math.min(14, Math.round(h / 16)));
    const box: PlotBox = { x: font * 3.4, y: font * 1.8, w: w - font * 3.4 - 10, h: h - font * 1.8 - 10 - font * 1.5 };
    const add = (tag: string, a: Record<string, string>, text?: string): void => {
      const n = doc.createElementNS(SVG, tag);
      attr(n, a);
      if (text !== undefined) n.textContent = text;
      svg.append(n);
    };
    add("rect", { x: String(box.x), y: String(box.y), width: String(box.w), height: String(box.h), fill: "#fff" });
    for (const t of g.yTicks) {
      const y = yOf(t, g.yMax, box).toFixed(1);
      add("line", { x1: String(box.x - 4), x2: String(box.x + box.w), y1: y, y2: y, stroke: t === 0 ? "#5a5147" : "rgba(90,81,71,0.22)", "stroke-width": t === 0 ? "1.2" : "1" });
      add("text", { x: String(box.x - 6), y, "text-anchor": "end", "dominant-baseline": "middle", "font-size": String(font), "font-family": "system-ui, sans-serif", fill: "#3c352d", "data-testid": "story-graph-tick" }, tickLabel(t));
    }
    add("line", { x1: String(box.x), x2: String(box.x), y1: String(box.y), y2: String(box.y + box.h), stroke: "#5a5147", "stroke-width": "1.2" });
    // SB-axis: the hour ticks and their labels under the plot; a label that would run past the right edge ends there.
    const tickY = box.y + box.h + font * 1.15;
    for (const t of hourTicks(g.xMaxHours, box.w, font)) {
      const x = xOf(t, g.xMaxHours, box);
      add("line", { x1: x.toFixed(1), x2: x.toFixed(1), y1: String(box.y + box.h), y2: String(box.y + box.h + 4), stroke: "#5a5147", "stroke-width": "1" });
      const half = (tickLabel(t).length * font * 0.62) / 2;
      add("text", { x: x.toFixed(1), y: tickY.toFixed(1), "text-anchor": x + half > w - 2 ? "end" : "middle", "font-size": String(font), "font-family": "system-ui, sans-serif", fill: "#3c352d", "data-testid": "story-graph-hour-tick" }, tickLabel(t));
    }
    // The axis word in the corner left of the first tick, its size cut to fit there (a small graph); left out below 7 px.
    const wordFont = axisWord ? Math.min(font, Math.floor((box.x - 7) / (axisWord.length * 0.6))) : 0;
    if (axisWord && wordFont >= 7) add("text", { x: String(box.x - 7), y: tickY.toFixed(1), "text-anchor": "end", "font-size": String(wordFont), "font-family": "system-ui, sans-serif", fill: "#6b6157", "data-testid": "story-graph-axis-word" }, axisWord);
    add("text", { x: String(box.x), y: String(box.y - font * 0.6), "font-size": String(font), "font-family": "system-ui, sans-serif", fill: "#6b6157", "data-testid": "story-graph-unit" }, g.unit);
    if (g.stage) {
      const y = yOf(g.stage.value, g.yMax, box).toFixed(1);
      add("line", { x1: String(box.x), x2: String(box.x + box.w), y1: y, y2: y, stroke: g.stage.color, "stroke-width": "1.5", "stroke-dasharray": "6 4", "data-testid": "story-graph-stage" });
    }
    if (g.series) for (const p of seriesPaths(g.series, g.yMax, g.xMaxHours, box).paths) add("polyline", { points: p, fill: "none", stroke: "#2f7fd1", "stroke-width": "2.5", "stroke-linejoin": "round", "data-testid": "story-graph-line" });
    if (typeof at === "number" && Number.isFinite(at)) {
      const x = xOf(at, g.xMaxHours, box);
      add("line", { x1: x.toFixed(1), x2: x.toFixed(1), y1: String(box.y), y2: String(box.y + box.h), stroke: "#c48a16", "stroke-width": "1.5", "data-testid": "story-graph-moment", "data-at": String(at) });
      const v = g.series?.[Math.round(at)] ?? null;
      if (v !== null && Number.isFinite(v)) {
        const y = yOf(v, g.yMax, box);
        add("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: "4", fill: "#c48a16", stroke: "#fff", "stroke-width": "1.5", "data-testid": "story-graph-moment-dot" });
        const right = x > box.x + box.w * 0.7;
        add("text", { x: (right ? x - 7 : x + 7).toFixed(1), y: Math.max(box.y + font, y - 7).toFixed(1), "text-anchor": right ? "end" : "start", "font-size": String(font), "font-family": "system-ui, sans-serif", "font-weight": "600", fill: "#2f2a24", "data-testid": "story-graph-moment-value" }, `${statValue(v)} ${g.unit}`);
      }
    }
  };
  draw();
  host.replaceChildren(svg);
  const RO = (doc.defaultView as (Window & { ResizeObserver?: typeof ResizeObserver }) | null)?.ResizeObserver;
  if (RO) {
    let last = `${host.clientWidth}x${host.clientHeight}`;
    const ro = new RO(() => {
      if (!svg.isConnected) return ro.disconnect();
      const now = `${host.clientWidth}x${host.clientHeight}`;
      if (now === last) return;
      last = now;
      draw();
    });
    ro.observe(host);
  }
  return svg;
}

// A picture that fills its host (object-fit: cover), cropped to the terrain as the run card's map is.
export function renderPicture(host: HTMLElement, src: string, alt: string, which: string, doc: Document = host.ownerDocument): HTMLImageElement {
  const img = doc.createElement("img");
  img.src = src;
  img.alt = alt;
  img.dataset.testid = "story-picture";
  img.dataset.picture = which;
  img.draggable = false;
  img.style.cssText = "display:block;width:100%;height:100%;object-fit:cover;object-view-box:inset(17% 7% 11% 7%);";
  host.replaceChildren(img);
  return img;
}

// ---- The sources ---------------------------------------------------------------------------------------------------

const WATCHED: ReadonlySet<string> = new Set(["thinking", "attachment", "saved", "unsaved", "time-course", "student-event", "session", "rung", "replay", "claim-attached", "claim-detached"]);

export function createStorySources(o: StorySourcesOptions): StorySources & StoryPageNav {
  const word = o.word ?? ((id: string) => SOURCE_WORDS[id] ?? id);
  const viewsOf = o.views ?? floodStoryViews;
  const member = runRecordOf(o.sim);
  const face: RunCardFace | null = member?.card.face ?? null;
  const faceWords = face ? runCardWords(o.search, [...RUN_CARD_WORD_IDS, ...face.wordIds], o.rows) : null;
  const pageParams = (page: string | null): Readonly<Record<string, string>> | null => {
    const id = o.sim.pages.retired?.[page ?? ""] ?? page;
    return (o.sim.pages.list.find((x) => (x as { id?: unknown }).id === id) as { params?: Readonly<Record<string, string>> } | undefined)?.params ?? null;
  };
  const pageLabel = (page: string | null): string => savedPageLabel(o.sim.pages, page);

  // Pictures, read once per item from the content store; a read that lands tells the subscribers.
  const pictures = new Map<string, { peak: string | null; end: string | null; moments: MomentPicture[] }>();
  const loading = new Set<string>();
  const listeners = new Set<() => void>();
  let queued = false;
  const notify = (): void => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      for (const fn of [...listeners]) fn();
    });
  };
  const str = (x: { value: unknown } | null): string | null => (typeof x?.value === "string" ? x.value : null);
  const load = (item: string): void => {
    const content = o.shelf?.content;
    if (!content || pictures.has(item) || loading.has(item)) return;
    loading.add(item);
    void Promise.all([content.get(peakKey(item), "picture"), content.get(item, "picture"), readMoments(content, item)])
      .then(([peak, end, moments]) => pictures.set(item, { peak: str(peak), end: str(end), moments }))
      .catch(() => pictures.set(item, { peak: null, end: null, moments: [] }))
      .finally(() => {
        loading.delete(item);
        notify();
      });
  };

  const frameViews = o.frameViews ?? {};
  const onShelf = (entries: readonly EvidenceEntry[]): SavedEntry[] => [...shelf(entries)].reverse().filter((s) => s.frame === undefined || Object.hasOwn(frameViews, s.frame));

  // SB-W: the data of an item's start entry and of its end (a run's end entry by its lifecycle; a moment's pause).
  const dataAt = (entries: readonly EvidenceEntry[], seq: number | null): unknown => {
    const e = seq === null ? undefined : entries.find((x) => x.seq === seq);
    return e?.kind === "student-event" ? e.data : null;
  };
  const cardData = (entries: readonly EvidenceEntry[], saved: SavedEntry): { startData: unknown; endData: unknown } => {
    if (saved.itemKind === "moment") return { startData: dataAt(entries, saved.startedSeq), endData: dataAt(entries, saved.pausedSeq) };
    const end = runEndOf(entries, saved.startedSeq, runLifecycleOf(o.sim));
    return { startData: dataAt(entries, saved.startedSeq), endData: end && end.kind !== "open" ? end.endData : null };
  };

  const runOf = (entries: readonly EvidenceEntry[], saved: SavedEntry): RunSource => {
    const model = cardModel(entries, saved, null, { loadSeq: 0, liveStartedSeq: null, pageLabel, timeOf: (at) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), sim: o.sim });
    let facts: RunCardFaceFacts | null = null;
    if (face && faceWords && saved.frame === undefined) {
      const end = saved.itemKind === "run" ? runEndOf(entries, saved.startedSeq, runLifecycleOf(o.sim)) : null;
      try {
        facts = face.facts({ entries, saved, endSeq: end && end.kind !== "open" ? end.endSeq : null, pageParams: pageParams(saved.page), word: faceWords.word });
      } catch {
        facts = null;
      }
    }
    load(saved.item);
    const pics = pictures.get(saved.item) ?? { peak: null, end: null, moments: [] };
    const provider = saved.frame !== undefined ? frameViews[saved.frame]! : viewsOf;
    const card: StoryCardFacts = { setup: model.setup, outcome: model.burned, status: model.status, ...cardData(entries, saved) };
    const shown = provider({ saved, facts, cardGraph: model.graph, card, pictures: pics, finished: model.status === "finished", faceWord: faceWords ? faceWords.word : null, word, ...(o.doc ? { doc: o.doc } : {}) });
    return {
      item: saved.item,
      label: model.pageLabel ? `${model.title}, ${model.pageLabel}` : model.title,
      chips: facts ? facts.chips.map((c) => ({ id: c.id, text: c.text })) : (shown.chips ?? []),
      stats: facts ? runStats(facts, word) : (shown.stats ?? []),
      views: shown.views,
      ...(shown.timeline ? { timeline: shown.timeline } : {}),
      canReplay: saved.page === o.page && (o.shelf?.canReplay(saved.item) ?? false),
    };
  };

  const claimOf = (entries: readonly EvidenceEntry[], items: readonly SavedEntry[], c: ReturnType<typeof claimsOf>[number]): ClaimSource => ({
    ref: c.claim,
    // Plan 031 iteration 2 (I2-N4 c): a pinned statement the student has not put in words shows the statement's words
    // (it was left out, so its drawer tile said "This claim was removed.").
    text: cardWords(entries, c),
    state: c.form === "think" ? "think" : "claim",
    runs: claimItems(entries, c.claim, items, o.sim),
    where: c.page === null ? "" : pageLabel(c.page),
  });
  const allClaims = (): ClaimSource[] => {
    const entries = o.record.entries();
    const items = onShelf(entries);
    // Newest first, as the notebook lists them; a statement emptied of its words is left out (plan 031 iteration 2: a
    // pinned statement's words are the statement's; a discarded one is still listed, so its tile says which it was).
    return claimsOf(entries)
      .reverse()
      .filter((c) => cardWords(entries, c).trim() !== "")
      .map((c) => claimOf(entries, items, c));
  };

  return {
    claims: allClaims,
    claim: (ref) => allClaims().find((c) => c.ref === ref) ?? null,
    runs() {
      const entries = o.record.entries();
      return onShelf(entries).map((s) => runOf(entries, s));
    },
    run(item) {
      const entries = o.record.entries();
      const saved = onShelf(entries).find((s) => s.item === item);
      return saved ? runOf(entries, saved) : null;
    },
    replay(item) {
      const entries = o.record.entries();
      const saved = onShelf(entries).find((s) => s.item === item);
      if (!saved || saved.page !== o.page || !o.shelf?.canReplay(item)) return;
      o.onBeforeReplay?.();
      const shelf = o.shelf;
      const made = o.onCreateFromMoment;
      if (!made) {
        shelf.replay(item);
        return;
      }
      // SB-F: "Create a card from this moment": the picture kept, the item's pictures read again, then the card.
      shelf.replay(item, {
        moment: {
          label: word("W-SB-create-from-moment"),
          failed: word("W-SB-moment-failed"),
          create: async ({ step, picture }) => {
            try {
              await storeMoment(shelf.content, item, step, picture);
            } catch {
              return false;
            }
            // Known at once (the card is inserted now), not after a read.
            const had = pictures.get(item);
            if (had) pictures.set(item, { ...had, moments: [...had.moments.filter((m) => m.step !== step), { step, src: picture }].sort((x, y) => x.step - y.step) });
            notify();
            made({ item, moment: step, view: momentViewId(step) });
            return true;
          },
        },
      });
    },
    pageElsewhere(item) {
      if (!o.goToPage) return null;
      const saved = onShelf(o.record.entries()).find((s) => s.item === item);
      const page = saved?.page ? (o.sim.pages.retired?.[saved.page] ?? saved.page) : null;
      if (page === null || page === o.page || saved?.page === o.page) return null;
      return o.sim.pages.list.some((x) => (x as { id?: unknown }).id === page) ? page : null;
    },
    goToPage(page) {
      return o.goToPage?.(page) ?? false;
    },
    canGoToPage(page) {
      return o.pageNav ? o.pageNav.canChangeTo(page) : true;
    },
    onPageNavUpdate(listener) {
      return o.pageNav ? o.pageNav.onUpdate(listener) : () => undefined;
    },
    subscribe(fn) {
      listeners.add(fn);
      const off = o.record.subscribe((e) => {
        if (WATCHED.has(e.kind)) notify();
      });
      return () => {
        listeners.delete(fn);
        off();
      };
    },
  };
}
