// Plan 018, unit P3 (answers c1, d2, d3, d4; design section 6a, "first use → its key"): glosses and keys at first
// use, behind a NEW page switch `glosses=1` (off by default). Without the switch nothing of this exists: main.ts
// calls `mountGlosses`, which returns at once. On another simulation the switch is refused with a stated reason
// (`window.__hazbot.glossesRefused`), as `facts=1` is.
//
// What a gloss is. An interface caption: a small box of words beside one of the simulation's anchors (its controls,
// tabs and side panel, `FLOOD_ANCHORS`), shown the first time in a page visit that the student uses that control or
// display, and never again in that visit (design 6a: "the first time a control or display is used, its gloss or key
// appears once"). It is not Hazbot speaking and not a move: it calls no `say`, no `setPrompt`, dispatches nothing,
// writes nothing into the record, presses, opens or sets nothing anywhere, and it has `pointer-events: none`, so it
// can never take a click meant for the simulation.
//
// Its words come only through `scaffoldWording` / the W rows (features/scaffold-words.ts, TD5). A row that may not be
// shown gives nothing, so with every W4, W10 and W12 row a draft (today) and no `drafts=1`, no gloss element is ever
// created. With `drafts=1` each line carries `data-wording="draft"` and a visible "[draft]".
//
// When (the table FLOOD_GLOSSES below; each a student-event the simulation itself logs, docs/sims/flooding-model/
// INVENTORY.md "Every event"):
//  - the first RainIntensityUpdated → W4-amount-of-rain beside the rain slider; the first one whose value is "Ext" →
//    W4-extreme (one box when both fall due at once);
//  - StormDurationUpdated → W4-storm-duration; StartingWaterLevelUpdated → W4-starting-water-level;
//  - AddRemoveLeveeModeEnabled (the Levee button pressed) → W4-levee-word and W4-levee-tool;
//  - SimulationStarted ("the first time a run draws a line" on the graph) → W4-read-graph and W4-flood-size beside
//    the Graph tab; SimulationEnded with reason ByItself (the first natural end) → W4-graph-hover. A cut empties the
//    graph (docs/completion/018-M0.md), so a cut does not bring a gloss about pointing at the line;
//  - SidePanelTabChanged to gauge1, gauge2 or gauge3 → W4-river-stage and the three-item key W4-cross-section beside
//    that gauge's tab (once for all three gauges);
//  - MapLayerChanged to topo → W4-topographic; to permeability → W12-permeability (answer d4: "permeability" as the
//    word for the map key, given when the key is first shown). Both beside the Maps tab, the nearest anchor: the
//    layer buttons and the key have no anchor in the vocabulary, and none is added here;
//  - TimePeriodChanged (the open page, plan 018 P2) → W4-map-title: the title of the map switched to (its parts in
//    the row's own order past, present, future) and the row's subtitle;
//  - "floodplain" (answer d2: "only after the student has seen flooding there, as a name for what they saw") → W10-
//    floodplain, at the `time-course` entry that makes the visit's first seen-enough moment WITH FLOODED AREA: a moment
//    of plan 018 F2 (`seenEnough.moments` of the flood snapshot with `tiers: true`) whose read's series is above
//    FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres at some hour up to the moment's hour. Beside the side panel's left
//    edge, which is over the map. Moments exist only where the record holds series: a natural end needs `facts=1`, a
//    pause or a cut needs `facts=1&tiers=1` (features/flood-facts.ts); without them "floodplain" is never shown, which
//    can only under-show. The claims maps know only the nine module pages (plan 018, Amendment (P2) item 5), so on
//    the open page no moment, and so no floodplain gloss, exists yet.
// Answer d3 (the factor names as labels only): no gloss here names how factors act together; the W11 factor-name rows
// are unit P4's card, not shown by this unit (glosses.test.ts checks the words of every row used).
// Not built, each for a stated reason (docs/completion/018-P3.md): W4-acre, W4-river-stage-hover (a hover the
// simulation does not log), W4-clock (no anchor), W4-gauge-place (its "{1, 2 or 3}" slot is not a defined fill-in),
// W4-place-names, W4-route-8 (hover on a pin), W4-downstream (direction unsourced; needs a point), and every row
// whose draft is "no words".
//
// A page visit is from the page's `rung` entry to the next `rung` entry, as the facts read visits (F2): a gloss that
// was due in an earlier visit is due again in a new one.
//
// Where. Beside its anchor and never over any anchor: the box is placed at the free spot nearest the anchor
// (`placeGloss`, pure geometry: no overlap with any anchor's rectangle grown by GLOSS_CLEARANCE_PX, nor with the
// simulation's own bottom bar and top strip (`simBands`), inside the simulation's frame, at most GLOSS_MAX_DISTANCE_PX
// from the anchor). As ring.ts does, the page then polls the
// bridge's anchor lookup every RING_POLL_MS: the box follows its anchor, is placed again if anything now overlaps it,
// and ends when its anchor is gone. If no free spot exists the gloss is not shown (logged, never drawn over a control).
// One box at a time; it ends at the student's next act of another kind (GLOSS_ACT_EVENTS), at the next gloss, or
// when its anchor is gone.
import {
  FLOOD_SCAFFOLD_WORDS,
  FLOOD_TIME_COURSE_FORMAT,
  type AnchorLookup,
  type EvidenceEntry,
  type FloodSeenEnoughMoment,
  type Rect,
  type ScaffoldWordRow,
} from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import type { FeatureContext } from "../main";
import { RING_POLL_MS } from "./ring";
import { shownAs } from "./scaffold-words";

export const GLOSSES_PARAM = "glosses";
export const glossesOn = (search: string): boolean => new URLSearchParams(search).get(GLOSSES_PARAM) === "1";

const FLOOD_KEY = "flooding-model";

// ---- The table ---------------------------------------------------------------------------------------------------

// One line of a gloss: a W row's one string, one of its parts, or a part chosen by the triggering event's value.
export type GlossLine =
  | { readonly row: string }
  | { readonly row: string; readonly part: number }
  | { readonly row: string; readonly partByValue: { readonly [value: string]: number } }
  | { readonly row: string; readonly allParts: true };

export type GlossWhen =
  | { readonly event: string; readonly values?: readonly string[]; readonly reason?: string }
  | { readonly seenFlooded: true };

export interface GlossSpec {
  readonly id: string;
  readonly lines: readonly GlossLine[];
  // The anchor id, or one per event value (the gauge tabs).
  readonly anchor: string | { readonly [value: string]: string };
  readonly when: GlossWhen;
}

export const FLOOD_GLOSSES: readonly GlossSpec[] = [
  { id: "amount-of-rain", lines: [{ row: "W4-amount-of-rain" }], anchor: "rain-intensity", when: { event: "RainIntensityUpdated" } },
  { id: "extreme", lines: [{ row: "W4-extreme" }], anchor: "rain-intensity", when: { event: "RainIntensityUpdated", values: ["Ext"] } },
  { id: "storm-duration", lines: [{ row: "W4-storm-duration" }], anchor: "rain-duration", when: { event: "StormDurationUpdated" } },
  { id: "starting-water-level", lines: [{ row: "W4-starting-water-level" }], anchor: "starting-water-level", when: { event: "StartingWaterLevelUpdated" } },
  { id: "levee", lines: [{ row: "W4-levee-word" }, { row: "W4-levee-tool" }], anchor: "levees-button", when: { event: "AddRemoveLeveeModeEnabled" } },
  { id: "graph", lines: [{ row: "W4-read-graph" }, { row: "W4-flood-size" }], anchor: "graph-tab", when: { event: "SimulationStarted" } },
  { id: "graph-end", lines: [{ row: "W4-graph-hover" }], anchor: "graph-tab", when: { event: "SimulationEnded", reason: "ByItself" } },
  {
    id: "gauge",
    lines: [{ row: "W4-river-stage" }, { row: "W4-cross-section", allParts: true }],
    anchor: { gauge1: "gauge-1-tab", gauge2: "gauge-2-tab", gauge3: "gauge-3-tab" },
    when: { event: "SidePanelTabChanged", values: ["gauge1", "gauge2", "gauge3"] },
  },
  { id: "topographic", lines: [{ row: "W4-topographic" }], anchor: "maps-tab", when: { event: "MapLayerChanged", values: ["topo"] } },
  { id: "permeability", lines: [{ row: "W12-permeability" }], anchor: "maps-tab", when: { event: "MapLayerChanged", values: ["permeability"] } },
  {
    id: "map-title",
    lines: [{ row: "W4-map-title", partByValue: { past: 0, present: 1, future: 2 } }, { row: "W4-map-title", part: 3 }],
    anchor: "maps-tab",
    when: { event: "TimePeriodChanged", values: ["past", "present", "future"] },
  },
  { id: "floodplain", lines: [{ row: "W10-floodplain" }], anchor: "side-panel", when: { seenFlooded: true } },
];

// The student's acts that end a showing gloss when they are of another kind than the one that brought it.
export const GLOSS_ACT_EVENTS: ReadonlySet<string> = new Set([
  "RainIntensityUpdated",
  "StormDurationUpdated",
  "StartingWaterLevelUpdated",
  "SimulationStarted",
  "SimulationStopped",
  "SimulationRestarted",
  "SimulationReloaded",
  "SimulationEnded",
  "AddRemoveLeveeModeEnabled",
  "AddRemoveLeveeModeDisabled",
  "MapLayerChanged",
  "TimePeriodChanged",
  "SidePanelTabChanged",
  "TimeSliderChanged",
  "ZoomInClicked",
  "ZoomOutClicked",
  "CameraResetClicked",
]);

// ---- When: the pure reader ---------------------------------------------------------------------------------------

export interface GlossDue {
  readonly gloss: string;
  // The entry it falls due at: the student-event, or (floodplain) the time-course entry.
  readonly seq: number;
  readonly anchor: string;
  // The event's `value` (the gauge, the period), or null.
  readonly value: string | null;
}

// The page's seen-enough moments (F2), from the record. Tests may pass their own.
export type MomentsOf = (entries: readonly EvidenceEntry[], page: string) => readonly FloodSeenEnoughMoment[];
const momentsFromSnapshot: MomentsOf = (entries, page) => buildFloodSnapshot(entries, page, undefined, { tiers: true }).seenEnough?.moments ?? [];

const valueOf = (data: unknown): string | null => {
  const v = (data as { value?: unknown } | null | undefined)?.value;
  return typeof v === "string" ? v : null;
};
const reasonOf = (data: unknown): string | null => {
  const v = (data as { reason?: unknown } | null | undefined)?.reason;
  return typeof v === "string" ? v : null;
};

// Whether the moment's read had flooded area at some hour up to the moment's hour.
export function momentFlooded(m: FloodSeenEnoughMoment, bySeq: ReadonlyMap<number, EvidenceEntry>): boolean {
  const course = bySeq.get(m.courseSeq);
  if (course === undefined || course.kind !== "time-course") return false;
  for (let h = 0; h <= m.hour && h < course.area.length; h++) {
    const a = course.area[h];
    if (a !== null && a !== undefined && a > FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres) return true;
  }
  return false;
}

export interface GlossReader {
  // The glosses that fall due at this entry (the entry must be the record's newest; `entries` the record so far).
  observe(entry: EvidenceEntry, entries: readonly EvidenceEntry[]): GlossDue[];
}

export function createGlossReader(page: string, glosses: readonly GlossSpec[] = FLOOD_GLOSSES, momentsOf: MomentsOf = momentsFromSnapshot): GlossReader {
  let used = new Set<string>();
  let active = true;
  let visitSeq = 0;
  const anchorFor = (g: GlossSpec, value: string | null): string | null =>
    typeof g.anchor === "string" ? g.anchor : value !== null && Object.hasOwn(g.anchor, value) ? g.anchor[value]! : null;
  return {
    observe(entry, entries) {
      if (entry.kind === "rung") {
        active = entry.enteredRung === page;
        used = new Set();
        visitSeq = entry.seq;
        return [];
      }
      if (!active) return [];
      const due: GlossDue[] = [];
      if (entry.kind === "student-event" && entry.actor === "student" && (entry.rung === null || entry.rung === page)) {
        const value = valueOf(entry.data);
        for (const g of glosses) {
          if (used.has(g.id) || !("event" in g.when) || g.when.event !== entry.name) continue;
          if (g.when.values && (value === null || !g.when.values.includes(value))) continue;
          if (g.when.reason !== undefined && reasonOf(entry.data) !== g.when.reason) continue;
          const anchor = anchorFor(g, value);
          if (anchor === null) continue;
          used.add(g.id);
          due.push({ gloss: g.id, seq: entry.seq, anchor, value });
        }
      }
      if (entry.kind === "time-course") {
        const wanting = glosses.filter((g) => !used.has(g.id) && "seenFlooded" in g.when);
        if (wanting.length > 0) {
          let moments: readonly FloodSeenEnoughMoment[] = [];
          try {
            moments = momentsOf(entries, page);
          } catch {
            moments = [];
          }
          const bySeq = new Map(entries.map((e) => [e.seq, e]));
          const now = moments.some((m) => m.courseSeq === entry.seq && m.courseSeq > visitSeq && momentFlooded(m, bySeq));
          if (now) {
            for (const g of wanting) {
              used.add(g.id);
              due.push({ gloss: g.id, seq: entry.seq, anchor: anchorFor(g, null)!, value: null });
            }
          }
        }
      }
      return due;
    },
  };
}

// Every gloss that falls due over a record, in order (each at most once per visit).
export function glossesDue(entries: readonly EvidenceEntry[], page: string, glosses: readonly GlossSpec[] = FLOOD_GLOSSES, momentsOf: MomentsOf = momentsFromSnapshot): GlossDue[] {
  const reader = createGlossReader(page, glosses, momentsOf);
  const out: GlossDue[] = [];
  entries.forEach((e, i) => out.push(...reader.observe(e, entries.slice(0, i + 1))));
  return out;
}

// ---- What: the words ---------------------------------------------------------------------------------------------

export interface GlossText {
  readonly row: string;
  readonly text: string;
  readonly draft: boolean;
}

const ROWS: ReadonlyMap<string, ScaffoldWordRow> = new Map(FLOOD_SCAFFOLD_WORDS.map((r) => [r.id, r]));

// The lines a gloss shows on a page with this search: only words its rows allow (TD5); none when none may be shown.
export function glossLines(g: GlossSpec, value: string | null, search: string): GlossText[] {
  const out: GlossText[] = [];
  for (const line of g.lines) {
    const r = ROWS.get(line.row);
    if (!r) throw new Error(`glosses: no wording row ${line.row}`);
    const as = shownAs(r, search);
    if (as === null) continue;
    const draft = as === "draft";
    if ("allParts" in line) for (const p of r.parts) out.push({ row: r.id, text: p, draft });
    else if ("part" in line) {
      const p = r.parts[line.part];
      if (p !== undefined) out.push({ row: r.id, text: p, draft });
    } else if ("partByValue" in line) {
      const i = value !== null && Object.hasOwn(line.partByValue, value) ? line.partByValue[value]! : undefined;
      const p = i === undefined ? undefined : r.parts[i];
      if (p !== undefined) out.push({ row: r.id, text: p, draft });
    } else if (r.text !== null) out.push({ row: r.id, text: r.text, draft });
  }
  return out;
}

// ---- Where: pure placement ---------------------------------------------------------------------------------------

export const GLOSS_GAP_PX = 8;
export const GLOSS_CLEARANCE_PX = 4;
export const GLOSS_MAX_DISTANCE_PX = 200;
export const GLOSS_STEP_PX = 4;

const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const grow = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, width: r.width + 2 * d, height: r.height + 2 * d });
// The gap between two rectangles (0 when they touch or overlap).
export function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(0, b.x - (a.x + a.width), a.x - (b.x + b.width));
  const dy = Math.max(0, b.y - (a.y + a.height), a.y - (b.y + b.height));
  return Math.hypot(dx, dy);
}

// The free spot nearest the anchor for a box of `size`: inside `bounds`, at least GLOSS_GAP_PX from the anchor, not
// overlapping any obstacle (every anchor's rectangle, the target's own included) grown by GLOSS_CLEARANCE_PX, and at
// most GLOSS_MAX_DISTANCE_PX from the anchor. Nearest by gap, then by centre distance; null when there is none.
export function placeGloss(anchor: Rect, size: { readonly width: number; readonly height: number }, obstacles: readonly Rect[], bounds: Rect): Rect | null {
  const w = Math.ceil(size.width);
  const h = Math.ceil(size.height);
  if (!(w > 0 && h > 0)) return null;
  const blocked = [...obstacles.map((o) => grow(o, GLOSS_CLEARANCE_PX)), grow(anchor, GLOSS_GAP_PX)];
  const reach = GLOSS_MAX_DISTANCE_PX;
  const x0 = Math.max(bounds.x, Math.floor(anchor.x - reach - w));
  const x1 = Math.min(bounds.x + bounds.width - w, Math.ceil(anchor.x + anchor.width + reach));
  const y0 = Math.max(bounds.y, Math.floor(anchor.y - reach - h));
  const y1 = Math.min(bounds.y + bounds.height - h, Math.ceil(anchor.y + anchor.height + reach));
  const acx = anchor.x + anchor.width / 2;
  const acy = anchor.y + anchor.height / 2;
  let best: Rect | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let y = y0; y <= y1; y += GLOSS_STEP_PX) {
    for (let x = x0; x <= x1; x += GLOSS_STEP_PX) {
      const c: Rect = { x, y, width: w, height: h };
      const gap = rectGap(c, anchor);
      if (gap > reach) continue;
      if (blocked.some((b) => overlaps(c, b))) continue;
      const score = gap * 10_000 + Math.hypot(x + w / 2 - acx, y + h / 2 - acy);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
  }
  return best;
}

// The simulation's own top strip and bottom bar, as two more obstacles, so a box never covers the bar's labels (which
// sit above its controls' rectangles) or the strip above the side panel (the simulation's top bar: reload, share,
// about). From the anchors only: the bar band runs from the highest bar control's top to the frame's bottom; the top
// band from the frame's top to the side panel's top. Either is absent when its anchors are not found.
export function simBands(frame: Rect, barRects: readonly Rect[], panel: Rect | null): Rect[] {
  const out: Rect[] = [];
  if (barRects.length > 0) {
    const top = Math.min(...barRects.map((r) => r.y));
    out.push({ x: frame.x, y: top, width: frame.width, height: Math.max(0, frame.y + frame.height - top) });
  }
  if (panel !== null && panel.y > frame.y) out.push({ x: frame.x, y: frame.y, width: frame.width, height: panel.y - frame.y });
  return out;
}

// ---- The page ----------------------------------------------------------------------------------------------------

export type GlossLogLine =
  | { readonly glosses: readonly string[]; readonly seq: number; readonly anchor: string; readonly shown: true; readonly rect: Rect; readonly anchorRect: Rect; readonly rows: readonly string[] }
  | { readonly glosses: readonly string[]; readonly seq: number; readonly anchor: string; readonly shown: false; readonly why: string }
  | { readonly glosses: readonly string[]; readonly ended: string };

export interface GlossesHandle {
  // Everything shown, not shown (and why), and ended, in order.
  log(): GlossLogLine[];
  // The glosses showing now, or null.
  showing(): { readonly glosses: readonly string[]; readonly anchor: string; readonly rect: Rect } | null;
  // Every gloss due over the record so far (the pure reader).
  due(): GlossDue[];
}

export interface GlossesOptions {
  readonly pollMs?: number;
  readonly host?: HTMLElement;
  readonly momentsOf?: MomentsOf;
}

type Lookup = (anchor: string) => AnchorLookup;

export function mountGlosses(
  ctx: Pick<FeatureContext, "sim" | "debug" | "frame">,
  bridge: { readonly anchorRect: Lookup },
  record: Pick<EvidenceRecord, "entries" | "subscribe">,
  page: string,
  search: string,
  opts: GlossesOptions = {},
): GlossesHandle | null {
  if (!glossesOn(search)) return null;
  if (ctx.sim.key !== FLOOD_KEY) {
    const reason = `glosses=1 is refused: it is flood's switch, and the simulation is "${ctx.sim.key}"`;
    ctx.debug.glossesRefused = reason;
    console.warn(reason);
    return null;
  }
  const momentsOf = opts.momentsOf ?? momentsFromSnapshot;
  const anchors = Object.keys(ctx.sim.vocabulary.anchors);
  const log: GlossLogLine[] = [];
  const reader = createGlossReader(page, FLOOD_GLOSSES, momentsOf);
  // The record as it stands at mount belongs to earlier visits (or this one's start): read, never shown.
  {
    const seen: EvidenceEntry[] = [];
    for (const e of record.entries()) {
      seen.push(e);
      reader.observe(e, seen);
    }
  }

  interface Showing {
    readonly glosses: readonly string[];
    readonly trigger: string | null;
    readonly anchor: string;
    readonly element: HTMLElement;
    rect: Rect;
    anchorRect: Rect;
    timer: number;
  }
  let showing: Showing | null = null;

  const frameBox = (): Rect => {
    const r = ctx.frame.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  };
  const barIds = new Set(ctx.sim.layout.barControls);
  const panelId = ctx.sim.layout.panel?.panelAnchor ?? null;
  const obstacles = (): Rect[] => {
    const found = anchors.flatMap((id) => {
      const a = bridge.anchorRect(id);
      return a.found && a.rect.width > 0 && a.rect.height > 0 ? [{ id, rect: a.rect }] : [];
    });
    const bands = simBands(
      frameBox(),
      found.filter((f) => barIds.has(f.id)).map((f) => f.rect),
      found.find((f) => f.id === panelId)?.rect ?? null,
    );
    return [...found.map((f) => f.rect), ...bands];
  };
  const setRect = (el: HTMLElement, r: Rect): void => {
    Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px` });
  };
  const end = (why: string): void => {
    if (showing === null) return;
    window.clearInterval(showing.timer);
    showing.element.remove();
    log.push({ glosses: showing.glosses, ended: why });
    showing = null;
  };

  const show = (due: readonly GlossDue[], trigger: string | null): void => {
    end("another gloss");
    const ids = due.map((d) => d.gloss);
    const first = due[0]!;
    const lines = due.flatMap((d) => glossLines(FLOOD_GLOSSES.find((g) => g.id === d.gloss)!, d.value, search));
    if (lines.length === 0) return void log.push({ glosses: ids, seq: first.seq, anchor: first.anchor, shown: false, why: "no words of its rows may be shown (TD5)" });
    const target = bridge.anchorRect(first.anchor);
    if (!target.found) return void log.push({ glosses: ids, seq: first.seq, anchor: first.anchor, shown: false, why: `anchor ${first.anchor} is not on screen` });
    const element = document.createElement("div");
    element.className = "gloss";
    element.setAttribute("data-testid", "gloss");
    element.dataset.gloss = ids.join(" ");
    element.dataset.anchor = first.anchor;
    element.setAttribute("role", "note");
    Object.assign(element.style, {
      position: "fixed",
      zIndex: "15",
      pointerEvents: "none",
      maxWidth: "260px",
      boxSizing: "border-box",
      padding: "6px 8px",
      background: "#fffbea",
      color: "#222",
      border: "1px solid #c9a227",
      borderRadius: "6px",
      boxShadow: "0 1px 4px rgba(0,0,0,0.25)",
      font: "13px/1.35 system-ui, sans-serif",
      left: "0px",
      top: "0px",
      visibility: "hidden",
    });
    for (const l of lines) {
      const p = document.createElement("p");
      p.style.margin = "0";
      p.dataset.row = l.row;
      p.textContent = l.draft ? `${l.text} [draft]` : l.text;
      if (l.draft) p.dataset.wording = "draft";
      element.appendChild(p);
    }
    (opts.host ?? document.body).appendChild(element);
    const box = element.getBoundingClientRect();
    const size = { width: box.width, height: box.height };
    const at = placeGloss(target.rect, size, obstacles(), frameBox());
    if (at === null) {
      element.remove();
      return void log.push({ glosses: ids, seq: first.seq, anchor: first.anchor, shown: false, why: `no free place beside ${first.anchor}` });
    }
    setRect(element, at);
    element.style.visibility = "visible";
    const s: Showing = { glosses: ids, trigger, anchor: first.anchor, element, rect: at, anchorRect: target.rect, timer: 0 };
    showing = s;
    log.push({ glosses: ids, seq: first.seq, anchor: first.anchor, shown: true, rect: at, anchorRect: target.rect, rows: lines.map((l) => l.row) });
    s.timer = window.setInterval(() => {
      if (showing !== s) return;
      const now = bridge.anchorRect(s.anchor);
      if (!now.found || now.rect.width === 0) return end(`anchor ${s.anchor} is gone`);
      const obs = obstacles();
      const moved = Math.abs(now.rect.x - s.anchorRect.x) > 1 || Math.abs(now.rect.y - s.anchorRect.y) > 1;
      const hit = obs.some((o) => overlaps(s.rect, grow(o, GLOSS_CLEARANCE_PX)));
      if (!moved && !hit) return;
      const again = placeGloss(now.rect, { width: s.rect.width, height: s.rect.height }, obs, frameBox());
      if (again === null) return end(`no free place beside ${s.anchor}`);
      s.rect = again;
      s.anchorRect = now.rect;
      setRect(s.element, again);
    }, opts.pollMs ?? RING_POLL_MS);
  };

  record.subscribe((entry) => {
    const due = reader.observe(entry, record.entries());
    if (due.length > 0) return show(due, entry.kind === "student-event" ? entry.name : null);
    if (showing !== null && entry.kind === "student-event" && entry.actor === "student" && GLOSS_ACT_EVENTS.has(entry.name) && entry.name !== showing.trigger) {
      end(`the student's ${entry.name}`);
    }
  });

  const handle: GlossesHandle = {
    log: () => JSON.parse(JSON.stringify(log)) as GlossLogLine[],
    showing: () => (showing === null ? null : { glosses: [...showing.glosses], anchor: showing.anchor, rect: { ...showing.rect } }),
    due: () => glossesDue(record.entries(), page, FLOOD_GLOSSES, momentsOf),
  };
  ctx.debug.glosses = handle;
  return handle;
}
