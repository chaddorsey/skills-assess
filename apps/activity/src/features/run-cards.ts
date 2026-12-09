// Plan 020, unit RN1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, section D and section B;
// docs/completion/020-RN1.md): the RICH run card in the notebook's Runs tab, and the wide Runs tab's sort and filter.
//
// The owner (2026-12-08, verbatim): "We also want to modify run cards so they show a split-screen card with the main
// graph for each run next to an image of the map at the flood peak. When the user clicks on a run card to highlight it
// and display the replay button, mousing over the expanded card and moving left and right should flip through the
// other graphs for that card. Graph thumbnails should all be shown with their full y axis visible so they are
// comparable to each other across cards." And: "When it appears as a full-width extension, the runs tab will have
// sorting and filtering affordances so the user can examine the runs for patterns."
//
// What this file holds (the shelf, features/saved-runs.ts, calls it; it names no simulation):
//  - pure: the thumbnail's scaling on FIXED axes (`seriesPaths`, `yOf`), the flip (`flipIndexAt`, `flipStep`), the
//    picture-at-the-peak tracker (`peakStep`), which items a claim cites (`itemsInClaims`), sort and filter
//    (`arrangeCards`), and which words may be shown (`runCardWords`);
//  - DOM: the card's split face (graph | map, chips), the flip's listeners and dots, the tools in the notebook's
//    `notebook-runs-tools` slot, and the face's style (injected once, `run-cards-style`).
// The simulation's part (its graphs, axes, chips, sorts, filters and live reader) is its `runRecord.card.face`
// (evidence/run-card-face.ts; flood's sims/flooding-model/run-card-face.ts).
//
// When it is drawn: only with notebook=1 (features/notebook.ts), a face on the simulation's member, and every word it
// shows allowed here (rows W-NB-rc-*, drafts until the owner approves them, so only with drafts=1). Otherwise
// `createRichCards` returns null and every card is exactly as before (saved-runs.test.ts, run-cards.test.ts).
//
// Draft marking: a draft word is marked once per surface, not on every chip: the card (and the tools row) carries
// data-wording="draft" and one visible "[draft]" tag. Marking each of a card's ten words would bury the card.
//
// Nothing here writes to the record: sort, filter, flip and selection are presentation only.
import { NOTEBOOK_WORDS, type EvidenceEntry, type SavedEntry, type ScaffoldWordRow } from "@hazbot/contracts";
import type { RunCardFace, RunCardFaceFacts, RunCardGraph } from "../evidence/run-card-face";
import { notebookOn } from "./notebook";
import { shownAs } from "./scaffold-words";

export const RUN_CARDS_STYLE_ID = "run-cards-style";
const DRAFT_MARK = "[draft]";

// ---- Pure: words ---------------------------------------------------------------------------------------------------

// The rows the common part shows (the face adds its own `wordIds`).
export const RUN_CARD_WORD_IDS = [
  "W-NB-rc-pic-peak",
  "W-NB-rc-pic-end",
  "W-NB-rc-pic-pause",
  "W-NB-rc-sort",
  "W-NB-rc-sort-when",
  "W-NB-rc-reverse",
  "W-NB-rc-any",
  "W-NB-rc-kind",
  "W-NB-rc-kind-run",
  "W-NB-rc-kind-moment",
  "W-NB-rc-claim",
  "W-NB-rc-claim-yes",
  "W-NB-rc-claim-no",
  "W-NB-rc-none",
] as const;

export interface RunCardWords {
  word(id: string): string;
  // Whether any of them is a draft (the surface is then marked once).
  readonly draft: boolean;
}

// The words for these ids on a page with this search, or null when any may not be shown (the rich card is then not
// drawn at all: a surface whose words may not be shown renders nothing of itself).
export function runCardWords(search: string, ids: readonly string[], rows: readonly ScaffoldWordRow[] = NOTEBOOK_WORDS): RunCardWords | null {
  const text = new Map<string, string>();
  let draft = false;
  for (const id of ids) {
    const r = rows.find((x) => x.id === id);
    if (!r || r.text === null) return null;
    const as = shownAs(r, search);
    if (as === null) return null;
    if (as === "draft") draft = true;
    text.set(id, r.text);
  }
  return {
    word(id) {
      const t = text.get(id);
      if (t === undefined) throw new Error(`run cards: the word ${id} was not checked`);
      return t;
    },
    draft,
  };
}

// ---- Pure: the thumbnail on fixed axes -----------------------------------------------------------------------------

export interface PlotBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

// A value's y in the box on the FIXED axis 0..yMax (clamped into it).
export const yOf = (v: number, yMax: number, box: PlotBox): number => box.y + box.h - (Math.min(Math.max(v, 0), yMax) / yMax) * box.h;
export const xOf = (hour: number, xMaxHours: number, box: PlotBox): number => box.x + (Math.min(Math.max(hour, 0), xMaxHours) / xMaxHours) * box.w;

// The series as polyline point lists on the fixed axes: a null value breaks the line. `clipped` counts values above
// yMax (drawn at the top). Never scaled to the run's own range.
export function seriesPaths(series: readonly (number | null)[], yMax: number, xMaxHours: number, box: PlotBox): { readonly paths: readonly string[]; readonly clipped: number } {
  const paths: string[] = [];
  let cur: string[] = [];
  let clipped = 0;
  series.forEach((v, hour) => {
    if (v === null || !Number.isFinite(v)) {
      if (cur.length) paths.push(cur.join(" "));
      cur = [];
      return;
    }
    if (v > yMax) clipped++;
    cur.push(`${xOf(hour, xMaxHours, box).toFixed(2)},${yOf(v, yMax, box).toFixed(2)}`);
  });
  if (cur.length) paths.push(cur.join(" "));
  return { paths, clipped };
}

// A tick's label: whole numbers as they are; others to one decimal.
export const tickLabel = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(1));

// ---- Pure: the flip ------------------------------------------------------------------------------------------------

// The graph under the pointer at `x` across a card `width` wide holding `n` graphs: equal strips, left to right.
export function flipIndexAt(x: number, width: number, n: number): number {
  if (n <= 1 || !(width > 0)) return 0;
  return Math.min(n - 1, Math.max(0, Math.floor((x / width) * n)));
}

// The next graph for an arrow key (no wrap: the ends stay), or null for any other key.
export function flipStep(i: number, n: number, key: string): number | null {
  if (key === "ArrowRight") return Math.min(n - 1, i + 1);
  if (key === "ArrowLeft") return Math.max(0, i - 1);
  if (key === "Home") return 0;
  if (key === "End") return Math.max(0, n - 1);
  return null;
}

// ---- Pure: the picture at the peak ---------------------------------------------------------------------------------

// What the shelf holds for the running run: how many points it has read and the highest value so far (0 at the start,
// so a run that never floods takes no picture at the peak).
export interface PeakState {
  readonly from: number;
  readonly best: number;
}
export const PEAK_START: PeakState = { from: 0, best: 0 };

// After a read of the points from `state.from` on: the new state, and whether a NEW maximum (strictly above every
// earlier value, and above 0) was reached, so a picture is taken now and replaces the one kept.
export function peakStep(state: PeakState, values: readonly (number | null)[]): { readonly state: PeakState; readonly newMax: boolean } {
  let best = state.best;
  for (const v of values) if (v !== null && Number.isFinite(v) && v > best) best = v;
  return { state: { from: state.from + values.length, best }, newMax: best > state.best };
}

// The content store's item key of an item's picture at the peak (a `picture` piece under its own key, so the saved
// entry's `pieces` and the contracts' piece list are unchanged).
export const peakKey = (item: string): string => `${item}#peak`;

// ---- Pure: which items a claim cites -------------------------------------------------------------------------------

// The saved items the student's claims use as evidence: an `item` reference or a completed run's number (`run`,
// mapped by `runStarts`: run number -> its start's seq; the run's own item, not its moments) in a statement answer or a
// words-box entry, and an item whose latest `attachment` is not a detach.
export function itemsInClaims(entries: readonly EvidenceEntry[], runStarts: ReadonlyMap<number, number>, shelfItems: readonly SavedEntry[]): ReadonlySet<string> {
  const out = new Set<string>();
  const byStart = new Map<number, string>();
  for (const s of shelfItems) if (s.itemKind === "run") byStart.set(s.startedSeq, s.item);
  // Plan 020, unit CL1: an attachment to one of the notebook's claim cards is keyed by its claim as well, so detaching an
  // item from one claim leaves it in the others. An attachment to an idea without a claim is keyed by the item alone,
  // as before.
  const claimOf = new Map<number, string>();
  const attach = new Map<string, { item: string; on: boolean }>();
  for (const e of entries) {
    if (e.kind === "thinking" && e.claim !== undefined) claimOf.set(e.seq, e.claim);
    if (e.kind === "attachment") {
      const claim = claimOf.get(e.thinkingSeq);
      attach.set(claim === undefined ? e.item : `${e.item}\u0000${claim}`, { item: e.item, on: e.op !== "detach" });
    }
    const refs = (e.kind === "statement" || e.kind === "thinking") && "evidence" in e && Array.isArray(e.evidence) ? e.evidence : [];
    for (const r of refs as readonly { kind: string; item?: unknown; run?: unknown }[]) {
      if (r.kind === "item" && typeof r.item === "string") out.add(r.item);
      if (r.kind === "run" && typeof r.run === "number") {
        const start = runStarts.get(r.run);
        const item = start !== undefined ? byStart.get(start) : undefined;
        if (item) out.add(item);
      }
    }
  }
  for (const { item, on } of attach.values()) if (on) out.add(item);
  return out;
}

// ---- Pure: sort and filter -----------------------------------------------------------------------------------------

export interface ArrangeCard {
  readonly saved: SavedEntry;
  readonly inClaim: boolean;
  readonly facts: RunCardFaceFacts | null;
}
export interface ArrangeState {
  // "when", or one of the face's sort ids.
  readonly sort: string;
  readonly reverse: boolean;
  // By filter id ("kind", "claim", or the face's): "" is "Any".
  readonly filters: Readonly<Record<string, string>>;
}
export const ARRANGE_START: ArrangeState = { sort: "when", reverse: false, filters: {} };

// The cards shown, in order. "When run": newest first (the shelf's own order). A face sort: its direction first, an
// unknown value last whatever the direction, ties newest first. Reverse turns the order round (unknowns stay last).
export function arrangeCards(cards: readonly ArrangeCard[], state: ArrangeState, face: Pick<RunCardFace, "sorts">): ArrangeCard[] {
  const keep = cards.filter((c) => {
    for (const [id, want] of Object.entries(state.filters)) {
      if (want === "") continue;
      if (id === "kind") {
        if (c.saved.itemKind !== want) return false;
      } else if (id === "claim") {
        if ((want === "yes") !== c.inClaim) return false;
      } else if ((c.facts?.filter[id] ?? null) !== want) return false;
    }
    return true;
  });
  const when = (a: ArrangeCard, b: ArrangeCard): number => b.saved.startedSeq - a.saved.startedSeq || (b.saved.pausedSeq ?? Infinity) - (a.saved.pausedSeq ?? Infinity) || b.saved.seq - a.saved.seq;
  const spec = face.sorts.find((s) => s.id === state.sort);
  const sign = state.reverse ? -1 : 1;
  return [...keep].sort((a, b) => {
    if (!spec) return sign * when(a, b);
    const va = a.facts?.sort[spec.id] ?? null;
    const vb = b.facts?.sort[spec.id] ?? null;
    if (va === null || vb === null) return va === vb ? when(a, b) : va === null ? 1 : -1;
    const d = spec.dir === "asc" ? va - vb : vb - va;
    return d !== 0 ? sign * d : when(a, b);
  });
}

// ---- DOM -----------------------------------------------------------------------------------------------------------

const SVG = "http://www.w3.org/2000/svg";
// The thumbnail's drawing box (viewBox units): tick labels on the left, the plot to the right.
export const GRAPH_VIEW = { w: 150, h: 96 } as const;
export const PLOT: PlotBox = { x: 30, y: 7, w: 116, h: 76 };

// One graph on its fixed axes, with the full y axis and its tick labels.
export function graphSvg(doc: Document, g: RunCardGraph): SVGSVGElement {
  const svg = doc.createElementNS(SVG, "svg");
  const attr = (n: Element, a: Record<string, string>): void => {
    for (const [k, v] of Object.entries(a)) n.setAttribute(k, v);
  };
  attr(svg, {
    class: "run-card-svg",
    viewBox: `0 0 ${GRAPH_VIEW.w} ${GRAPH_VIEW.h}`,
    role: "img",
    "aria-label": g.label,
    "data-testid": "run-card-svg",
    "data-graph": g.id,
    "data-y-max": String(g.yMax),
    "data-x-max-hours": String(g.xMaxHours),
  });
  const add = (tag: string, a: Record<string, string>, text?: string): Element => {
    const n = doc.createElementNS(SVG, tag);
    attr(n, a);
    if (text !== undefined) n.textContent = text;
    svg.append(n);
    return n;
  };
  add("rect", { x: String(PLOT.x), y: String(PLOT.y), width: String(PLOT.w), height: String(PLOT.h), class: "run-card-plot" });
  for (const t of g.yTicks) {
    const y = yOf(t, g.yMax, PLOT).toFixed(2);
    add("line", { x1: String(PLOT.x - 2), x2: String(PLOT.x + PLOT.w), y1: y, y2: y, class: t === 0 ? "run-card-axis" : "run-card-grid" });
    add("text", { x: String(PLOT.x - 3), y, class: "run-card-tick", "text-anchor": "end", "dominant-baseline": "middle", "data-testid": "run-card-tick" }, tickLabel(t));
  }
  add("line", { x1: String(PLOT.x), x2: String(PLOT.x), y1: String(PLOT.y), y2: String(PLOT.y + PLOT.h), class: "run-card-axis" });
  add("text", { x: String(PLOT.x + 2), y: String(PLOT.y + 7), class: "run-card-unit", "data-testid": "run-card-unit" }, g.unit);
  if (g.stage) {
    const y = yOf(g.stage.value, g.yMax, PLOT).toFixed(2);
    add("line", { x1: String(PLOT.x), x2: String(PLOT.x + PLOT.w), y1: y, y2: y, class: "run-card-stage", stroke: g.stage.color });
  }
  if (g.series) {
    const { paths, clipped } = seriesPaths(g.series, g.yMax, g.xMaxHours, PLOT);
    svg.setAttribute("data-points", String(g.series.length));
    svg.setAttribute("data-clipped", String(clipped));
    for (const p of paths) add("polyline", { points: p, class: "run-card-line", "data-testid": "run-card-line" });
  } else svg.setAttribute("data-points", "0");
  return svg;
}

export interface RichCardsOptions {
  readonly search: string;
  // The simulation's face (its `runRecord.card.face`), or undefined.
  readonly face: RunCardFace | undefined;
  readonly doc?: Document;
  // The wording rows (default contracts NOTEBOOK_WORDS); a test passes its own.
  readonly rows?: readonly ScaffoldWordRow[];
}

export interface CardPictures {
  // The picture at the peak (taken during the run), or null.
  readonly peak: string | null;
  // The item's own picture (at the end of a finished run; else at the pause or the press), or null.
  readonly end: string | null;
  // Whether the item is a run that ended by itself (its own picture is then "At the end"; otherwise "At the pause").
  readonly finished: boolean;
}

export interface RichCards {
  readonly face: RunCardFace;
  readonly words: RunCardWords;
  // The summary's face: the split (graph | map) and the chips. The graph shown is the item's flip index.
  summary(saved: SavedEntry, facts: RunCardFaceFacts, pictures: CardPictures): HTMLElement;
  // Binds the flip on an opened card (pointer across it, arrow keys) to the graph in its summary.
  bind(details: HTMLDetailsElement, item: string, facts: RunCardFaceFacts): void;
  // The item's flip index now (0 when closed).
  flipOf(item: string): number;
  // The arrangement state (sort, filter); applied only while the notebook is wide.
  state(): ArrangeState;
  setState(next: ArrangeState): void;
  // The tools in the slot (once); `changed` re-renders the shelf.
  mountTools(slot: HTMLElement, changed: () => void): void;
}

// The rich cards, or null when they are not drawn here (no notebook=1, no face, or a word that may not be shown).
export function createRichCards(o: RichCardsOptions): RichCards | null {
  if (!notebookOn(o.search) || !o.face) return null;
  const face = o.face;
  const ids = [...RUN_CARD_WORD_IDS, ...face.wordIds];
  const words = runCardWords(o.search, ids, o.rows);
  if (!words) return null;
  const doc = o.doc ?? document;
  injectStyle(doc);
  const W = words.word;
  const flip = new Map<string, number>();
  const graphHolders = new Map<string, { fig: HTMLElement; facts: RunCardFaceFacts }>();
  let state: ArrangeState = ARRANGE_START;

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
    const n = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };

  const drawGraph = (fig: HTMLElement, facts: RunCardFaceFacts, i: number): void => {
    const g = facts.graphs[i] ?? facts.graphs[0];
    fig.dataset.flip = String(i);
    fig.dataset.graph = g?.id ?? "";
    const svg = fig.querySelector(":scope > svg");
    const fresh = g ? graphSvg(doc, g) : null;
    if (svg && fresh) svg.replaceWith(fresh);
    else if (fresh) fig.prepend(fresh);
    const dots = fig.querySelectorAll<HTMLElement>(":scope > .run-card-dots > span");
    dots.forEach((d, k) => d.classList.toggle("run-card-dot-on", k === i));
    const name = fig.querySelector<HTMLElement>(":scope > .run-card-graph-name");
    if (name && g) name.textContent = g.label;
  };

  const rich: RichCards = {
    face,
    words,
    flipOf: (item) => flip.get(item) ?? 0,
    summary(saved, facts, pictures) {
      const wrap = make("div", { class: "run-card-face", "data-testid": "run-card-face" });
      const split = make("div", { class: "run-card-split" });
      const fig = make("div", { class: "run-card-graph", "data-testid": "run-card-graph" });
      fig.append(make("span", { class: "run-card-graph-name", "data-testid": "run-card-graph-name" }));
      if (facts.graphs.length > 1) {
        const dots = make("span", { class: "run-card-dots", "data-testid": "run-card-dots", "aria-hidden": "true" });
        for (const g of facts.graphs) dots.append(make("span", { "data-graph": g.id, title: g.label }));
        fig.append(dots);
      }
      drawGraph(fig, facts, rich.flipOf(saved.item));
      graphHolders.set(saved.item, { fig, facts });
      const map = make("figure", { class: "run-card-map", "data-testid": "run-card-map" });
      // The picture at the peak when one was kept (a run played in this page load that flooded); else the item's own:
      // a finished run's is at its end; a moment's, or a run saved open, at the pause (or the press).
      const which: "peak" | "end" | "pause" = saved.itemKind === "moment" ? "pause" : pictures.peak ? "peak" : pictures.finished ? "end" : "pause";
      const src = which === "peak" ? pictures.peak : pictures.end;
      if (src) map.append(make("img", { class: "run-card-map-img", src, alt: W(`W-NB-rc-pic-${which}`), "data-testid": "saved-card-picture", "data-picture": which }));
      else map.append(make("span", { class: "run-card-map-img run-card-nomap", "data-testid": "saved-card-nopicture", "data-picture": "none" }));
      map.append(make("figcaption", { class: "run-card-map-caption", "data-testid": "run-card-map-caption" }, W(`W-NB-rc-pic-${which}`)));
      split.append(fig, map);
      const chips = make("ul", { class: "run-card-chips", "data-testid": "run-card-chips" });
      for (const c of facts.chips) chips.append(make("li", { class: "run-card-chip", "data-chip": c.id }, c.text));
      wrap.append(split, chips);
      if (words.draft) {
        wrap.dataset.wording = "draft";
        wrap.append(make("span", { class: "run-card-draft", "data-testid": "run-card-draft" }, DRAFT_MARK));
      }
      return wrap;
    },
    bind(details, item, facts) {
      const n = facts.graphs.length;
      const set = (i: number): void => {
        if (i === rich.flipOf(item)) return;
        flip.set(item, i);
        const h = graphHolders.get(item);
        if (h) drawGraph(h.fig, h.facts, i);
      };
      details.addEventListener("toggle", () => {
        if (!details.open) set(0);
      });
      details.addEventListener("pointermove", (ev) => {
        if (!details.open || n <= 1) return;
        const r = details.getBoundingClientRect();
        set(flipIndexAt(ev.clientX - r.left, r.width, n));
      });
      details.addEventListener("keydown", (ev) => {
        if (!details.open || n <= 1) return;
        const t = ev.target instanceof Element ? ev.target : null;
        if (t?.closest("input, textarea, select")) return;
        const next = flipStep(rich.flipOf(item), n, ev.key);
        if (next === null) return;
        ev.preventDefault();
        set(next);
      });
    },
    state: () => state,
    setState(next) {
      state = next;
    },
    mountTools(slot, changed) {
      if (slot.querySelector(":scope > .run-cards-tools")) return;
      const box = make("div", { class: "run-cards-tools", "data-testid": "run-cards-tools" });
      if (words.draft) box.dataset.wording = "draft";
      const select = (id: string, label: string, options: readonly { value: string; text: string }[], value: string, on: (v: string) => void): HTMLLabelElement => {
        const l = make("label", { class: "run-cards-tool" });
        l.append(make("span", { class: "run-cards-tool-label" }, label));
        const s = make("select", { "data-testid": `run-cards-${id}` });
        for (const op of options) {
          const el = make("option", { value: op.value }, op.text);
          s.append(el);
        }
        s.value = value;
        s.addEventListener("change", () => {
          on(s.value);
          changed();
        });
        l.append(s);
        return l;
      };
      const sorts = [{ value: "when", text: W("W-NB-rc-sort-when") }, ...face.sorts.map((s) => ({ value: s.id, text: W(s.wordId) }))];
      box.append(select("sort", W("W-NB-rc-sort"), sorts, state.sort, (v) => (state = { ...state, sort: v })));
      const reverse = make("button", { type: "button", class: "run-cards-reverse", "data-testid": "run-cards-reverse", "aria-pressed": "false", "aria-label": W("W-NB-rc-reverse"), title: W("W-NB-rc-reverse") });
      reverse.addEventListener("click", () => {
        state = { ...state, reverse: !state.reverse };
        reverse.setAttribute("aria-pressed", String(state.reverse));
        changed();
      });
      box.append(reverse);
      const any = { value: "", text: W("W-NB-rc-any") };
      const filter = (id: string, label: string, options: readonly { value: string; text: string }[]): HTMLLabelElement =>
        select(`filter-${id}`, label, [any, ...options], state.filters[id] ?? "", (v) => (state = { ...state, filters: { ...state.filters, [id]: v } }));
      for (const f of face.filters) box.append(filter(f.id, W(f.wordId), f.options.map((op) => ({ value: op.value, text: W(op.wordId) }))));
      box.append(filter("kind", W("W-NB-rc-kind"), [{ value: "run", text: W("W-NB-rc-kind-run") }, { value: "moment", text: W("W-NB-rc-kind-moment") }]));
      box.append(filter("claim", W("W-NB-rc-claim"), [{ value: "yes", text: W("W-NB-rc-claim-yes") }, { value: "no", text: W("W-NB-rc-claim-no") }]));
      if (words.draft) box.append(make("span", { class: "run-card-draft" }, DRAFT_MARK));
      slot.append(box);
    },
  };
  return rich;
}

function injectStyle(doc: Document): void {
  if (doc.getElementById(RUN_CARDS_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = RUN_CARDS_STYLE_ID;
  style.textContent = RUN_CARDS_CSS;
  doc.head.append(style);
}

// The face's style. One card per row at the side (the split needs the column's width); as many as fit while wide.
export const RUN_CARDS_CSS = `
.notebook .saved-runs-shelf[data-rich] {
  grid-template-columns: minmax(0, 1fr);
}
.surface-left[data-notebook="wide"] .notebook .saved-runs-shelf[data-rich] {
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
}
.notebook .saved-card[data-face="rich"] .saved-card-summary {
  padding: 6px 6px 4px;
}
.notebook .saved-card[data-face="rich"] .saved-card-summary::after {
  top: 6px;
  right: 6px;
}
.notebook .saved-card[data-face="rich"] .saved-card-words {
  display: flex;
  flex-wrap: wrap;
  margin: 0 22px 4px 0;
  gap: 0 6px;
  align-items: baseline;
  overflow-wrap: normal;
}
.notebook .saved-card[data-face="rich"] .saved-card-details[open] {
  outline: 2px solid #c48a16;
  outline-offset: 1px;
  border-radius: 2px;
}
.run-card-face {
  position: relative;
  display: grid;
  gap: 4px;
}
.run-card-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
  align-items: start;
}
.run-card-graph {
  position: relative;
  display: grid;
  margin: 0;
  padding: 2px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.72);
}
.run-card-svg {
  display: block;
  width: 100%;
  height: auto;
}
.run-card-plot {
  fill: #fff;
}
.run-card-axis {
  stroke: #5a5147;
  stroke-width: 0.8;
}
.run-card-grid {
  stroke: rgba(90, 81, 71, 0.22);
  stroke-width: 0.6;
}
.run-card-stage {
  stroke-width: 0.9;
  stroke-dasharray: 3 2;
}
.run-card-tick,
.run-card-unit {
  font: 8px/1 system-ui, sans-serif;
  fill: #3c352d;
}
.run-card-unit {
  fill: #6b6157;
}
.run-card-line {
  fill: none;
  stroke: #2f7fd1;
  stroke-width: 1.6;
  stroke-linejoin: round;
}
.run-card-graph-name {
  font: 400 13px/1.1 var(--nb-hand, system-ui);
  color: #2f2a24;
  padding: 0 2px;
}
.run-card-dots {
  display: none;
  justify-content: center;
  gap: 4px;
  padding: 2px 0 1px;
}
.saved-card-details[open] .run-card-dots {
  display: flex;
}
.run-card-dots > span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(52, 44, 34, 0.25);
}
.run-card-dots > span.run-card-dot-on {
  background: #2f2a24;
}
.run-card-map {
  display: grid;
  gap: 2px;
  margin: 0;
}
.run-card-map-img {
  display: block;
  box-sizing: border-box;
  width: 100%;
  aspect-ratio: 403 / 229;
  height: auto;
  object-fit: cover;
  object-view-box: inset(17% 7% 11% 7%);
  border-radius: 3px;
  background: #e4ded4;
}
.run-card-nomap {
  border: 1px dashed rgba(52, 44, 34, 0.35);
}
.run-card-map-caption {
  font: 400 13px/1.1 var(--nb-hand, system-ui);
  color: #2f2a24;
  text-align: center;
}
.run-card-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.run-card-chip {
  padding: 1px 6px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.75);
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.18);
  font-size: 10.5px;
  line-height: 1.35;
  white-space: nowrap;
}
.run-card-draft {
  justify-self: end;
  font-size: 10px;
  color: #8a3b12;
}
.run-cards-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  padding: 4px 0;
  font-size: 12px;
}
.run-cards-tool {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.run-cards-tool-label {
  font: 400 15px/1 var(--nb-hand, system-ui);
}
.run-cards-tool select {
  font-size: 12px;
  max-width: 130px;
}
.run-cards-reverse {
  width: 24px;
  height: 22px;
  padding: 0;
  border: 1px solid rgba(52, 44, 34, 0.35);
  border-radius: 4px;
  background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M5 3v10M2.5 10.5 5 13l2.5-2.5M11 13V3M8.5 5.5 11 3l2.5 2.5' fill='none' stroke='%232f2a24' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 14px 14px no-repeat;
  cursor: pointer;
}
.run-cards-reverse[aria-pressed="true"] {
  background-color: #fff3a6;
}
.saved-runs-none {
  margin: 4px 0;
  font-size: 12px;
  color: #5a5147;
}
`;
