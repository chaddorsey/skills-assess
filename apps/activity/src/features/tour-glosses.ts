// Plan 031, unit T (T1; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Tours (unit T)";
// docs/completion/031-T.md): while a page tour rings a control, that control's approved gloss shows beside it.
//
// Plan 031, unit K (K1; docs/completion/031-K.md): NO LONGER USED FOR GLOSSES. The owner (2026-12-15): glosses are
// first-use notes, tours show captions only. features/tour-mount.ts gives this box an empty table, so `ring` shows
// nothing; the box still tracks the ringed control for `keepClear` (Hazbot's stand-aside). `controlGlossLines` and
// `tourGlossStops` remain as pure readers (their tests). The text below is unit T's design, kept as the record.
//
// The owner, 2026-12-14 (verbatim in the plan): "when a tour happens, the appropriate glosses should show up along with
// each ring/highlight." So a tour gloss shows WITH THE TOUR, by default: it needs only tour=1 (whatever turns the tour
// on), not glosses=1. glosses=1 still governs only the first-use glosses (features/glosses.ts) and the term glosses
// (features/vocabulary.ts), exactly as before.
//
// Which gloss. Family-neutral: the curriculum's `glosses` member (contracts K7; flood's FLOOD_GLOSSES, wildfire's
// WILDFIRE_GLOSSES; the same table features/glosses.ts reads), and only its CONTROL glosses for the ringed anchor: a
// gloss whose `when` is a student event with no `reason` (or, plan 031 unit G, a tour-only gloss, `when: { tour: true }`) (not a moment such as flood's floodplain, not an invitation
// after a run, not the after-a-natural-end graph line), and whose anchor is
//  - the ringed anchor itself, with no `values` restriction (a gloss for one setting of the control, such as flood's
//    "extreme" or the Maps tab's per-layer glosses, is about that setting, not the control); or
//  - a per-value anchor table naming the ringed anchor (flood's gauge tabs: the value is the tab's).
// Its lines are the gloss's own (features/glosses.ts `glossLines`), and only APPROVED lines: a draft line is never
// shown here, even with drafts=1 (the brief admits approved wording only). A ringed control with no such line shows
// no gloss; those stops are listed per family in docs/completion/031-T.md and docs/completion/031-T-rows.json.
// Evolution Readiness's `vocabulary` (contracts Curriculum.vocabulary, features/vocabulary.ts) glosses science terms
// in text, not controls, and its `glosses` member is empty, so no Evolution Readiness stop has a gloss; the Lab's face
// has no glosses member (plan 016 OL11). Rejected: matching a term gloss to a control by its label (no control's label
// is one of the twelve terms, and a guessed match would be new pairing the owner has not approved).
//
// The box. GLOSS_BOX_STYLE (the same box as features/glosses.ts), class "gloss tour-gloss", data-testid "tour-gloss",
// role "note", pointer-events none; it writes nothing into the record and dispatches nothing. Placed by `placeGloss`
// beside the anchor and never over any anchor, the simulation's bands, the tour's caption box (features/tour-captions.ts)
// or anything the caller names in `avoid` (and, when it is placed, in `placeAvoid`: Hazbot's box at the stop, so the
// gloss goes beside him); followed by polling as a gloss is; it ends at the tour's `clearPulse`, the
// next ring, the tour's end, or when its anchor is gone. No free place: not shown (logged).
import type { AnchorLookup, Rect } from "@hazbot/contracts";
import type { FeatureContext } from "../main";
import { GLOSS_BOX_STYLE, GLOSS_CLEARANCE_PX, glossLines, placeGloss, simBands, type GlossSpec } from "./glosses";
import { RING_POLL_MS } from "./ring";
import { tourParts } from "./tour-stops";

export interface TourGlossLine {
  readonly gloss: string;
  readonly row: string;
  readonly text: string;
}

// The approved lines of the control glosses of `anchor` (see above), in table order, each (row, text) once.
export function controlGlossLines(table: readonly GlossSpec[] | undefined, anchor: string, search = ""): readonly TourGlossLine[] {
  const out: TourGlossLine[] = [];
  const seen = new Set<string>();
  for (const g of table ?? []) {
    // Plan 031, unit G (G1): a tour-only gloss (`when: { tour: true }`, curricula/geo-flood-678/glosses.ts) is a control
    // gloss too. Was: event glosses only.
    const tourOnly = "tour" in g.when;
    if (!tourOnly && (!("event" in g.when) || g.when.reason !== undefined)) continue;
    let value: string | null = null;
    if (typeof g.anchor === "string") {
      if (g.anchor !== anchor || ("values" in g.when && g.when.values !== undefined)) continue;
    } else {
      const v = Object.keys(g.anchor).find((k) => (g.anchor as Record<string, string>)[k] === anchor);
      if (v === undefined) continue;
      value = v;
    }
    for (const l of glossLines(g, value, search)) {
      if (l.draft) continue;
      const key = `${l.row}\n${l.text}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ gloss: g.id, row: l.row, text: l.text });
    }
  }
  return out;
}

// For the report and its test: every stop of a tour that rings an anchor, and the gloss rows it shows (none: []).
export function tourGlossStops(text: string, table: readonly GlossSpec[] | undefined): readonly { readonly anchor: string; readonly rows: readonly string[] }[] {
  const out: { anchor: string; rows: string[] }[] = [];
  for (const s of tourParts(text).stops) {
    for (const l of s.lines) {
      const m = /^pulse\s+(\S+)\s*$/.exec(l.trim());
      if (m === null) continue;
      out.push({ anchor: m[1]!, rows: [...new Set(controlGlossLines(table, m[1]!).map((x) => x.row))] });
    }
  }
  return out;
}

export type TourGlossLogLine =
  | { readonly anchor: string; readonly shown: true; readonly rows: readonly string[]; readonly rect: Rect }
  | { readonly anchor: string; readonly shown: false; readonly why: string }
  | { readonly anchor: string; readonly ended: string };

export interface TourGlossBox {
  // The tour rang `anchor`: show its gloss (replacing any showing). Remembers the ring for `keepClear`.
  ring(anchor: string): void;
  // The tour cleared its rings (`clearPulse`), or ended: the gloss goes.
  unring(why: string): void;
  // What Hazbot must not cover while the tour stands at a stop: the ringed control with its ring, and the gloss box.
  keepClear(): readonly Rect[];
  // The box showing now (for the caption box to avoid), or null.
  rect(): Rect | null;
  showing(): { readonly anchor: string; readonly rows: readonly string[]; readonly rect: Rect } | null;
  log(): TourGlossLogLine[];
}

// The ring's outset beyond its control on every side: one stroke width of gap plus the 4 px stroke (features/ring.ts).
export const RING_OUTSET_PX = 8;

export function createTourGlossBox(
  ctx: Pick<FeatureContext, "sim" | "frame">,
  bridge: { readonly anchorRect: (anchor: string) => AnchorLookup },
  table: readonly GlossSpec[] | undefined,
  // `ringRect`: where a ringed anchor is, for `keepClear` (the actions' lookup, which also finds page and companion
  // anchors; absent: `bridge.anchorRect`).
  opts: { readonly search?: string; readonly avoid?: () => readonly Rect[]; readonly placeAvoid?: () => readonly Rect[]; readonly pollMs?: number; readonly host?: HTMLElement; readonly ringRect?: (anchor: string) => AnchorLookup } = {},
): TourGlossBox {
  const log: TourGlossLogLine[] = [];
  const anchors = Object.keys(ctx.sim.vocabulary.anchors);
  const barIds = new Set(ctx.sim.layout.barControls);
  const panelId = ctx.sim.layout.panel?.panelAnchor ?? null;
  const frameBox = (): Rect => {
    const r = ctx.frame.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  };
  const obstacles = (placing = false): Rect[] => {
    const found = anchors.flatMap((id) => {
      const a = bridge.anchorRect(id);
      return a.found && a.rect.width > 0 && a.rect.height > 0 ? [{ id, rect: a.rect }] : [];
    });
    const bands = simBands(frameBox(), found.filter((f) => barIds.has(f.id)).map((f) => f.rect), found.find((f) => f.id === panelId)?.rect ?? null);
    return [...found.map((f) => f.rect), ...bands, ...(opts.avoid?.() ?? []), ...(placing ? (opts.placeAvoid?.() ?? []) : [])];
  };
  const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const grow = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, width: r.width + 2 * d, height: r.height + 2 * d });

  let ringed: string | null = null;
  let showing: { anchor: string; rows: string[]; element: HTMLElement; rect: Rect; anchorRect: Rect; timer: number } | null = null;
  const end = (why: string): void => {
    if (showing === null) return;
    window.clearInterval(showing.timer);
    showing.element.remove();
    log.push({ anchor: showing.anchor, ended: why });
    showing = null;
  };
  // Plan 031, unit G (G1): where the ringed control is. The simulation's own anchors through the bridge, as before; a
  // page or companion anchor (flood's open page: page:question, page:notebook, model-tab:lab:*), which the bridge does
  // not know, through the tour's own lookup (`ringRect`, the actions' lookup that rings it). Such a gloss is placed in the
  // page's viewport, not the simulation's frame (the control is outside the frame). Was: the bridge only, so those stops
  // logged "not on screen" (none of them had a gloss before unit G).
  const simAnchors = new Set(anchors);
  const lookup = (anchor: string): AnchorLookup => {
    const a = bridge.anchorRect(anchor);
    if (a.found || simAnchors.has(anchor) || opts.ringRect === undefined) return a;
    return opts.ringRect(anchor) ?? a;
  };
  const viewport = (): Rect => ({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight });
  const boundsFor = (anchor: string): Rect => (simAnchors.has(anchor) ? frameBox() : viewport());
  const ring = (anchor: string): void => {
    end("the next ring");
    ringed = anchor;
    const lines = controlGlossLines(table, anchor, opts.search ?? "");
    if (lines.length === 0) return void log.push({ anchor, shown: false, why: "no approved gloss for this control" });
    const target = lookup(anchor);
    if (!target.found) return void log.push({ anchor, shown: false, why: `anchor ${anchor} is not on screen` });
    const element = document.createElement("div");
    element.className = "gloss tour-gloss";
    element.setAttribute("data-testid", "tour-gloss");
    element.dataset.anchor = anchor;
    element.dataset.gloss = [...new Set(lines.map((l) => l.gloss))].join(" ");
    element.setAttribute("role", "note");
    Object.assign(element.style, { ...GLOSS_BOX_STYLE, left: "0px", top: "0px", visibility: "hidden" });
    for (const l of lines) {
      const p = document.createElement("p");
      p.style.margin = "0";
      p.dataset.row = l.row;
      p.textContent = l.text;
      element.appendChild(p);
    }
    (opts.host ?? document.body).appendChild(element);
    const box = element.getBoundingClientRect();
    const at = placeGloss(grow(target.rect, RING_OUTSET_PX), { width: box.width, height: box.height }, obstacles(true), boundsFor(anchor));
    if (at === null) {
      element.remove();
      return void log.push({ anchor, shown: false, why: `no free place beside ${anchor}` });
    }
    Object.assign(element.style, { left: `${at.x}px`, top: `${at.y}px`, visibility: "visible" });
    const rows = lines.map((l) => l.row);
    const s = { anchor, rows, element, rect: at, anchorRect: target.rect, timer: 0 };
    showing = s;
    log.push({ anchor, shown: true, rows, rect: at });
    s.timer = window.setInterval(() => {
      if (showing !== s) return;
      const now = lookup(anchor);
      if (!now.found || now.rect.width === 0) return end(`anchor ${anchor} is gone`);
      const obs = obstacles();
      const moved = Math.abs(now.rect.x - s.anchorRect.x) > 1 || Math.abs(now.rect.y - s.anchorRect.y) > 1;
      const hit = obs.some((o) => overlaps(s.rect, grow(o, GLOSS_CLEARANCE_PX)));
      if (!moved && !hit) return;
      const again = placeGloss(grow(now.rect, RING_OUTSET_PX), { width: s.rect.width, height: s.rect.height }, obs, boundsFor(anchor));
      if (again === null) return end(`no free place beside ${anchor}`);
      s.rect = again;
      s.anchorRect = now.rect;
      Object.assign(s.element.style, { left: `${again.x}px`, top: `${again.y}px` });
    }, opts.pollMs ?? RING_POLL_MS);
  };
  return {
    ring,
    unring(why) {
      ringed = null;
      end(why);
    },
    keepClear() {
      const out: Rect[] = [];
      if (ringed !== null) {
        const a = (opts.ringRect ?? bridge.anchorRect)(ringed);
        if (a.found && a.rect.width > 0) out.push(grow(a.rect, RING_OUTSET_PX));
      }
      if (showing !== null) out.push({ ...showing.rect });
      return out;
    },
    rect: () => (showing === null ? null : { ...showing.rect }),
    showing: () => (showing === null ? null : { anchor: showing.anchor, rows: [...showing.rows], rect: { ...showing.rect } }),
    log: () => JSON.parse(JSON.stringify(log)) as TourGlossLogLine[],
  };
}
