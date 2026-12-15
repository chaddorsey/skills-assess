// Plan 019, unit W1m (the owner's "all recommendations", 2026-12-07, item 4: docs/completion/019-G2-review.md "Owner's
// later answers"; the rows docs/completion/018-W1-marks.md W4-graph-peak, W4-relief, W4-permeability-key and
// W4-read-graph b): display marks, the common feature. It reads only the simulation's `marks` member (contracts
// marks.ts; flood's is sims/flooding-model/marks.ts) and mounts behind the EXISTING switch `glosses=1`, the switch of the
// W4 "glosses and keys" rows (plan 018 P3). Without glosses=1 nothing of it is created; on a simulation that declares no
// marks it creates nothing and says so on window.__hazbot.marksAbsent (not a refusal); a malformed member is a stated start-up error
// naming the simulation and the member (`checkMarks`, written as sim-host's `bridgeParts` is).
//
// What a mark is, as a gloss is (features/glosses.ts): an interface element, not Hazbot. It calls no `say` or
// `setPrompt`, dispatches nothing, writes nothing into the record, presses, opens or sets nothing anywhere, and has
// `pointer-events: none`. So the record, the replay and the offline aggregates cannot change because of it.
//
// The four kinds:
//  - `point-first-shown`: a wordless point, the tour ring (ring.ts `placeRing`, class "mark-ring", drawn as Hazbot's
//    pulse ring), at an anchor the first time it is on screen in the student's session: after the opening is dismissed
//    (when it is on), while no tour plays, once the bridge is ready. Not on a page reached after an earlier page (the
//    record at mount holds a `rung` entry for another page: the map was shown there).
//  - `point-graph-peak`: a wordless point at the highest point of a graph series, the first time in a page visit the
//    open graph shows that series past its peak (`graphPeak`). No words: flood's would state ST-F-003.
//  - `own-key`: the simulation's own key (its words verbatim, declared with their source), kept on screen under the
//    simulation's frame, at its left, whenever a setting holds one of the declared values (`settingValue`).
//  - `graph-key`: one wording row's text (only as the row allows, TD5 `shownAs`; "[draft]" with drafts=1 for a draft),
//    under the frame, below the declared anchor (flood: the side panel that holds the graph), whenever the graph is open.
// Both points end at the student's next act on the simulation (tour.ts `isStudentAct`, the simulation's `studentActs`),
// or when their target is gone or moves (ring.ts). A key that has no room under the frame is not drawn (logged); a key
// is never drawn over the simulation.
//
// Debug: window.__hazbot.marks.log() and .showing() (plain data).
import type { AnchorLookup, DisplayMark, EvidenceEntry, GraphPoint, GraphSnapshot, Rect } from "@hazbot/contracts";
import { DISPLAY_MARK_KINDS } from "@hazbot/contracts";
import { drawnSeries } from "@hazbot/sim-host";
import type { EvidenceRecord } from "../evidence/record";
import type { FeatureContext } from "../main";
import { curriculumFor } from "../curricula/index";
import { glossesOn } from "./glosses";
import { placeRing, type Ring } from "./ring";
import { shownAs, wordingRow } from "./scaffold-words";
import { DEFAULT_STUDENT_ACTS, isStudentAct } from "./tour";

export const MARKS_POLL_MS = 250;
// Plan 031 iteration 3, I3-T1 (docs/completion/031-T.md; the owner, 2026-12-14: "The Maps ring stays and keeps blinking
// until clicked"): a point's ring ends after this long even when the student does not act (it ended only at the
// student's next act before, so after a tour it blinked on until a click). The same hold as Hazbot's points (arc.ts).
export const MARK_POINT_HOLD_MS = 10_000;

// Plan 031 iteration 3, I3-T1: whether the record shows `anchor` already rung in this session (a `pulse` of it was
// dispatched, by the page tour or any point): the first-time point at it is then not made, its purpose served. Measured
// cause of the owner's after-tour Maps ring: the W4-relief mark waits while the tour plays (`busy`), then rang the Maps
// tab right after the tour, which had just rung it, while Hazbot pointed at Start (marks-i3t1.test.ts).
export const rungInSession = (entries: readonly EvidenceEntry[], anchor: string): boolean =>
  entries.some((e) => e.kind === "action-dispatched" && e.action.type === "pulse" && (e.action as { readonly anchor?: string }).anchor === anchor);
// The side of the square a graph point's ring is drawn around.
export const MARK_POINT_PX = 16;
// The gap between the simulation's frame and a key under it, and between two keys.
export const MARK_KEY_GAP_PX = 6;
export const MARK_RING_CLASS = "mark-ring";

// ---- The member's check ------------------------------------------------------------------------------------------

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === "string" && x !== "";
const isMark = (m: unknown): boolean => {
  if (!isObject(m) || !isText(m.id) || !(DISPLAY_MARK_KINDS as readonly unknown[]).includes(m.kind)) return false;
  switch (m.kind) {
    case "point-first-shown":
      return isText(m.anchor);
    case "point-graph-peak":
      return isText(m.series);
    case "graph-key":
      return isText(m.row) && isText(m.under);
    case "own-key": {
      const s = m.shownWhile;
      return (
        isText(m.title) &&
        Array.isArray(m.items) &&
        m.items.length > 0 &&
        m.items.every((i) => isObject(i) && isText(i.color) && isText(i.text)) &&
        isObject(s) &&
        isText(s.param) &&
        isText(s.fallback) &&
        isText(s.event) &&
        Array.isArray(s.values) &&
        s.values.length > 0 &&
        s.values.every(isText)
      );
    }
    default:
      return false;
  }
};

// Absent: null. Present and malformed (or two marks with one id): a stated error naming the simulation and the member.
export function checkMarks(sim: { readonly key?: string; readonly marks?: unknown }): readonly DisplayMark[] | null {
  if (sim.marks === undefined) return null;
  const who = `the simulation${sim.key ? ` "${sim.key}"` : ""}`;
  const m = sim.marks;
  if (!Array.isArray(m) || m.length === 0 || !m.every(isMark) || new Set(m.map((x: { id: string }) => x.id)).size !== m.length) {
    throw new Error(`${who} has a marks member that is not a list of display marks ([{id, kind: ${DISPLAY_MARK_KINDS.join(" | ")}, ...}], ids distinct)`);
  }
  return m as readonly DisplayMark[];
}

// ---- Pure readers ------------------------------------------------------------------------------------------------

const insideRect = (p: { x: number; y: number }, r: Rect): boolean => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

// The highest point of the series `zone` draws now, once the line has passed it: the panel open, the line drawn, its
// highest point (the first, if several are equal) above zero and before the last point, the last point lower than it.
// A highest point at the first point drawn is no peak (the line starts there; or, showing only recent data, the real
// peak may be off the left edge). Null unless the point lies inside the plot and inside `visible` (the frame's box).
export function graphPeak(snapshot: GraphSnapshot | null, zone: number, visible: Rect): GraphPoint | null {
  const s = drawnSeries(snapshot, zone);
  if (!s || !snapshot?.plot) return null;
  const pts = s.points;
  if (pts.length < 3) return null;
  let top = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i]!.acres > pts[top]!.acres) top = i;
  const peak = pts[top]!;
  const last = pts[pts.length - 1]!;
  if (!(peak.acres > 0) || top === 0 || top === pts.length - 1 || !(last.acres < peak.acres)) return null;
  return insideRect(peak, snapshot.plot) && insideRect(peak, visible) ? peak : null;
}

type OwnKey = Extract<DisplayMark, { kind: "own-key" }>;

// The setting's value now: the last of its events (the page's own simulation, a string `value`), else the page's
// parameter, else the simulation's default.
export function settingValue(setting: OwnKey["shownWhile"], params: { readonly [key: string]: unknown }, events: readonly EvidenceEntry[]): string {
  let v: string = typeof params[setting.param] === "string" ? (params[setting.param] as string) : setting.fallback;
  for (const e of events) {
    if (e.kind !== "student-event" || e.frame !== undefined || e.name !== setting.event) continue;
    const value = (e.data as { value?: unknown } | null | undefined)?.value;
    if (typeof value === "string") v = value;
  }
  return v;
}

// Whether a point that waits for its first showing has been shown already in this session: the record at mount holds a
// `rung` entry for a page other than this one (the student came from an earlier page, where it was shown).
export const shownOnEarlierPage = (entries: readonly EvidenceEntry[], page: string): boolean =>
  entries.some((e) => e.kind === "rung" && e.enteredRung !== page);

// ---- The page ----------------------------------------------------------------------------------------------------

export type MarkLogLine =
  | { readonly mark: string; readonly shown: true; readonly rect: Rect }
  | { readonly mark: string; readonly shown: false; readonly why: string }
  | { readonly mark: string; readonly ended: string };

export interface MarksHandle {
  log(): MarkLogLine[];
  // The marks drawn now, each with its rectangle.
  showing(): { readonly mark: string; readonly rect: Rect }[];
}

export interface MarksBridge {
  readonly anchorRect: (anchor: string) => AnchorLookup;
  readonly ready: () => boolean;
  readonly graph: { readonly read: () => GraphSnapshot | null };
}

export interface MarksOptions {
  // The pre-simulation opening's dismissal, when it is on: the map is not shown before it.
  readonly after?: Promise<void>;
  // True while a tour waits or plays (main.ts `busy`): no first-shown point then.
  readonly busy?: () => boolean;
  readonly pollMs?: number;
  readonly host?: HTMLElement;
  // Plan 031 iteration 3, I3-T1: how long a point's ring lasts at most (tests). Default MARK_POINT_HOLD_MS.
  readonly holdMs?: number;
}

// The tour ring's look (index.html `.pulse-ring`), given inline so a mark's ring is drawn as Hazbot's is without
// being one (a spec counting `.pulse-ring` never counts it). The keyframes `pulse-ring` are index.html's.
const ringStyle = (el: HTMLElement): void => {
  const still = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  Object.assign(el.style, {
    position: "fixed",
    zIndex: "15",
    pointerEvents: "none",
    border: "4px solid #ff8f00",
    boxShadow: "0 0 0 2px #fff, 0 0 18px 6px rgba(255, 143, 0, 0.75)",
    animation: still ? "none" : "pulse-ring 1.1s ease-in-out infinite",
  });
};

const keyStyle = (el: HTMLElement): void => {
  Object.assign(el.style, {
    position: "fixed",
    zIndex: "15",
    pointerEvents: "none",
    boxSizing: "border-box",
    padding: "3px 8px",
    background: "#fff",
    color: "#434343",
    border: "1px solid #d6d0c4",
    borderRadius: "6px",
    font: "12px/1.35 system-ui, sans-serif",
    left: "0px",
    top: "0px",
    visibility: "hidden",
    whiteSpace: "nowrap",
  });
};

export function mountMarks(
  ctx: Pick<FeatureContext, "sim" | "debug" | "frame">,
  bridge: MarksBridge,
  record: Pick<EvidenceRecord, "entries" | "subscribe">,
  page: { readonly id: string; readonly params: { readonly [key: string]: unknown } },
  search: string,
  opts: MarksOptions = {},
): MarksHandle | null {
  if (!glossesOn(search)) return null;
  const marks = checkMarks(ctx.sim as { key?: string; marks?: unknown });
  if (marks === null) {
    // Not a refusal (no "…Refused" key): an absent member means the feature is off there (RR1's pattern), and
    // glosses=1 is on by default on wildfire, whose page would then report a refusal at boot (defaults-on.spec.ts).
    ctx.debug.marksAbsent = `glosses=1: the simulation "${ctx.sim.key}" declares no display marks (adapter member \`marks\`)`;
    return null;
  }
  const host = opts.host ?? document.body;
  const acts = ctx.sim.studentActs ?? DEFAULT_STUDENT_ACTS;
  const log: MarkLogLine[] = [];
  const said = new Set<string>();
  const once = (line: MarkLogLine & { why: string }): void => {
    const k = `${line.mark}\u0000${line.why}`;
    if (said.has(k)) return;
    said.add(k);
    log.push(line);
  };
  const frameBox = (): Rect => {
    const r = ctx.frame.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  };
  const zoneOf = (series: string): number => ctx.sim.vocabulary.graphSeries.indexOf(series) + 1;
  const wording = curriculumFor(ctx.sim)?.wording ?? null;

  // The record at mount: earlier pages (and this page's start). Settings are read from the events that follow.
  const atMount = record.entries();
  const earlier = shownOnEarlierPage(atMount, page.id);
  const events: EvidenceEntry[] = [];

  // ---- Points ----
  interface PointState {
    readonly mark: DisplayMark;
    done: boolean;
    ring: Ring | null;
  }
  const points: PointState[] = marks.filter((m) => m.kind === "point-first-shown" || m.kind === "point-graph-peak").map((mark) => ({ mark, done: false, ring: null }));
  for (const p of points) {
    if (p.mark.kind === "point-first-shown" && earlier) {
      p.done = true;
      log.push({ mark: p.mark.id, shown: false, why: "shown on an earlier page of this session" });
    }
  }
  const endRing = (p: PointState, why: string): void => {
    if (p.ring === null) return;
    const live = p.ring.element.isConnected;
    p.ring.end();
    p.ring = null;
    log.push({ mark: p.mark.id, ended: live ? why : "its target is gone or moved" });
  };
  const ringRect = (p: PointState): Rect | null => (p.ring === null || !p.ring.element.isConnected ? null : rectOf(p.ring.element));
  const rectOf = (el: HTMLElement): Rect => {
    const b = el.getBoundingClientRect();
    return { x: b.left, y: b.top, width: b.width, height: b.height };
  };
  const peakLookup = (mark: Extract<DisplayMark, { kind: "point-graph-peak" }>) => (anchor: string): AnchorLookup => {
    const at = graphPeak(bridge.graph.read(), zoneOf(mark.series), frameBox());
    if (at === null) return { found: false, testId: anchor };
    const h = MARK_POINT_PX / 2;
    return { found: true, testId: anchor, rect: { x: at.x - h, y: at.y - h, width: MARK_POINT_PX, height: MARK_POINT_PX }, radii: [h, h, h, h] };
  };
  const tryPoint = (p: PointState): void => {
    if (p.done) return;
    const m = p.mark;
    if (m.kind === "point-first-shown") {
      if (!bridge.ready() || (opts.busy?.() ?? false)) return;
      // Plan 031 iteration 3, I3-T1: not after the tour (or any point) has rung the anchor in this session.
      if (rungInSession(record.entries(), m.anchor)) {
        p.done = true;
        log.push({ mark: m.id, shown: false, why: `${m.anchor} was already rung in this session (the page tour)` });
        return;
      }
      const a = bridge.anchorRect(m.anchor);
      if (!a.found || a.rect.width === 0) return;
      p.done = true;
      p.ring = placeRing({ anchor: m.anchor, lookup: bridge.anchorRect, host, className: MARK_RING_CLASS });
    } else if (m.kind === "point-graph-peak") {
      const lookup = peakLookup(m);
      if (!lookup(m.id).found) return;
      p.done = true;
      p.ring = placeRing({ anchor: m.id, lookup, host, className: MARK_RING_CLASS });
    } else return;
    ringStyle(p.ring.element);
    // Plan 031 iteration 3, I3-T1: and it ends after MARK_POINT_HOLD_MS, whatever the student does.
    const mine = p.ring;
    window.setTimeout(() => {
      if (p.ring === mine) endRing(p, "its hold ended");
    }, opts.holdMs ?? MARK_POINT_HOLD_MS);
    p.ring.element.dataset.mark = m.id;
    p.ring.element.dataset.testid = "mark-point";
    log.push({ mark: m.id, shown: true, rect: rectOf(p.ring.element) });
  };

  // ---- Keys ----
  interface KeyState {
    readonly mark: Extract<DisplayMark, { kind: "own-key" | "graph-key" }>;
    element: HTMLElement | null;
  }
  const keys: KeyState[] = marks.flatMap((mark) => (mark.kind === "own-key" || mark.kind === "graph-key" ? [{ mark, element: null }] : []));
  const build = (mark: KeyState["mark"]): HTMLElement | null => {
    const el = document.createElement("div");
    el.className = "mark-key";
    el.dataset.testid = "mark-key";
    el.dataset.mark = mark.id;
    el.setAttribute("role", "note");
    keyStyle(el);
    if (mark.kind === "own-key") {
      Object.assign(el.style, { display: "flex", alignItems: "center", gap: "10px" });
      const title = document.createElement("span");
      title.style.fontWeight = "bold";
      title.textContent = mark.title;
      el.appendChild(title);
      for (const item of mark.items) {
        const it = document.createElement("span");
        Object.assign(it.style, { display: "inline-flex", alignItems: "center", gap: "4px" });
        const dot = document.createElement("span");
        dot.dataset.swatch = item.color;
        Object.assign(dot.style, { display: "inline-block", width: "10px", height: "10px", borderRadius: "10px", border: "1px solid #797979", background: item.color });
        const text = document.createElement("span");
        text.textContent = item.text;
        it.append(dot, text);
        el.appendChild(it);
      }
    } else {
      const row = wordingRow(mark.row, wording);
      const as = shownAs(row, search);
      if (as === null || row.text === null) return null;
      const p = document.createElement("p");
      p.style.margin = "0";
      p.dataset.row = row.id;
      p.textContent = as === "draft" ? `${row.text} [draft]` : row.text;
      if (as === "draft") p.dataset.wording = "draft";
      el.appendChild(p);
    }
    return el;
  };
  const hideKey = (k: KeyState, why: string): void => {
    if (k.element === null) return;
    k.element.remove();
    k.element = null;
    log.push({ mark: k.mark.id, ended: why });
  };
  // Where a key goes: under the frame (never over it), at the frame's left (own key) or below its anchor (graph key).
  const keyRect = (k: KeyState, el: HTMLElement): Rect | { why: string } => {
    const frame = frameBox();
    const b = el.getBoundingClientRect();
    const y = frame.y + frame.height + MARK_KEY_GAP_PX;
    if (y + b.height > window.innerHeight) return { why: "no room under the simulation" };
    if (k.mark.kind === "graph-key") {
      const a = bridge.anchorRect(k.mark.under);
      if (!a.found || a.rect.width === 0) return { why: `anchor ${k.mark.under} is not on screen` };
      return { x: a.rect.x, y, width: b.width, height: b.height };
    }
    return { x: frame.x, y, width: b.width, height: b.height };
  };
  const overlaps = (a: Rect, c: Rect): boolean => a.x < c.x + c.width && c.x < a.x + a.width && a.y < c.y + c.height && c.y < a.y + a.height;
  const updateKeys = (): void => {
    let snapshot: GraphSnapshot | null | undefined;
    const graphOpen = (): boolean => (snapshot === undefined ? (snapshot = bridge.graph.read()) : snapshot)?.open === true;
    const placed: Rect[] = [];
    // Graph keys first: they sit at a fixed place under their anchor; an own key that would overlap one is not drawn.
    const ordered = [...keys.filter((k) => k.mark.kind === "graph-key"), ...keys.filter((k) => k.mark.kind === "own-key")];
    for (const k of ordered) {
      const m = k.mark;
      const on = m.kind === "own-key" ? m.shownWhile.values.includes(settingValue(m.shownWhile, page.params, events)) : graphOpen();
      if (!on) {
        hideKey(k, m.kind === "own-key" ? `the setting ${m.shownWhile.param} is off its values` : "the graph is closed");
        continue;
      }
      const fresh = k.element === null;
      const el = k.element ?? build(m);
      if (el === null) {
        once({ mark: m.id, shown: false, why: "no words of its row may be shown (TD5)" });
        continue;
      }
      if (fresh) host.appendChild(el);
      const at = keyRect(k, el);
      const clash = "why" in at ? null : placed.find((r) => overlaps(r, at));
      if ("why" in at || clash !== undefined) {
        if (fresh) el.remove();
        else hideKey(k, "why" in at ? at.why : "another key is there");
        once({ mark: m.id, shown: false, why: "why" in at ? at.why : "another key is there" });
        continue;
      }
      Object.assign(el.style, { left: `${at.x}px`, top: `${at.y}px`, visibility: "visible" });
      placed.push(at);
      if (fresh) {
        k.element = el;
        log.push({ mark: m.id, shown: true, rect: at });
      }
    }
  };

  // ---- Wiring ----
  record.subscribe((entry) => {
    if (entry.kind === "rung") {
      // A new visit to this page: its peak may be pointed at again.
      if (entry.enteredRung === page.id) for (const p of points) if (p.mark.kind === "point-graph-peak" && p.ring === null) p.done = false;
      return;
    }
    if (entry.kind !== "student-event" || entry.frame !== undefined) return;
    events.push(entry);
    if (entry.actor === "student" && isStudentAct(entry.name, acts)) for (const p of points) endRing(p, `the student's ${entry.name}`);
  });
  let started = false;
  const start = (): void => {
    if (started) return;
    started = true;
    const tick = (): void => {
      for (const p of points) {
        if (p.ring !== null && !p.ring.element.isConnected) endRing(p, "its target is gone or moved");
        tryPoint(p);
      }
      updateKeys();
    };
    tick();
    window.setInterval(tick, opts.pollMs ?? MARKS_POLL_MS);
  };
  if (opts.after) void opts.after.then(start, start);
  else start();

  const handle: MarksHandle = {
    log: () => JSON.parse(JSON.stringify(log)) as MarkLogLine[],
    showing: () => [
      ...points.flatMap((p) => {
        const r = ringRect(p);
        return r === null ? [] : [{ mark: p.mark.id, rect: r }];
      }),
      ...keys.flatMap((k) => (k.element === null ? [] : [{ mark: k.mark.id, rect: rectOf(k.element) }])),
    ],
  };
  ctx.debug.marks = handle;
  return handle;
}
