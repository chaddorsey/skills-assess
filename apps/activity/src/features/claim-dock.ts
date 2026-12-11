// Plan 020, unit CC1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, "Owner's direction on card
// motion and placement" and the owner's placement answer after it; docs/completion/020-CC1.md): where the claim cards
// sit, and their sparkles.
//
// The owner (2026-12-08, verbatim): "Claim cards in general should show up to the right of the notebook at upper-right
// of the screen (they may appear above the simulation) and should appear with animated sparkle adornments, initially
// several in number and then fading to alternating pulse-sparkles that continue until the card is taken up or
// dismissed." And, on placement: "b -- the notebook stays where it is; the cards appear to the right of the notebook
// sidebar, at the top of that space but under the main question, yes."
//
// What it does, only when the notebook is mounted (notebook=1, and not refused):
//  - The claim card (the page's statement card: R-card, R-revisit and R-suggest all pose through it; features/
//    statement.ts `createStatementCard`) is put in a floating dock instead of the notebook's "My claims" tab, through
//    the card's `moveTo`. The same element, with its listeners and test ids. The dock is `position: fixed`, placed from
//    the measured geometry (`dockPlacement`): just right of the notebook column, at the top of the simulation's slot,
//    under the central question's band (and under a companion's tab row). It may overlay the simulation. It never
//    reaches the band, the notebook, the "Prove me wrong" card or its tab, or the dispute button: its bottom stops above
//    any of them that lies across its columns, and it stops a gap inside the simulation's slot on the right and bottom.
//    It sits under the notebook's wide drawer (z-index 11 < the drawer's 12), so the drawer covers it.
//  - Sparkles (CSS only; no asset): on a card's arrival, SPARKLE.burst sparkles twinkle around it for SPARKLE.arriveMs;
//    then a few (SPARKLE.pulse) pulse in turn, without end, until the card is taken up (the student presses any of its
//    responses, so it leaves its "ask" mode, or it is answered) or dismissed (closed, or replaced). Then the sparkles
//    are removed, so nothing animates. A card brought back by a reload starts at the pulse, without the burst (as
//    PW1's restored card does not pulse). Under `prefers-reduced-motion: reduce`: one static sparkle marker, removed at
//    the same moments; no animation at all.
//  - Without the notebook, `mountClaimDock` returns null and touches nothing: the card stays in the left column.
//
// Debug: __hazbot.claimDock (status(): { phase, placement }).
import type { StatementCard } from "./statement";
import { notebookOn } from "./notebook";

export const CLAIM_DOCK_STYLE_ID = "claim-dock-style";

// ---- Pure: placement -----------------------------------------------------------------------------------------------

export interface BoxLike {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface DockGeometry {
  readonly viewport: { readonly width: number; readonly height: number };
  // The notebook's column (`.surface-left`), as it stands at the side.
  readonly column: BoxLike;
  // The simulation's slot (`.surface-sim`).
  readonly sim: BoxLike;
  // The central question's band, when shown.
  readonly band: BoxLike | null;
  // A companion's tab row inside the slot, when shown.
  readonly tabs: BoxLike | null;
  // What sits at the bottom right and must stay clear: the "Prove me wrong" card or its tab, the dispute button.
  readonly avoid: readonly BoxLike[];
  // Plan 028, unit FX (the owner's D-dock-overlap = yes, 2026-12-10): the simulation's own content box inside the slot,
  // on a simulation whose layout names one (`dockContent`: Evolution Readiness, whose shell centres a frame narrower
  // than the slot). Absent or null (flood, wildfire, the Lab): the placement is exactly as before.
  readonly content?: BoxLike | null;
}

export interface DockPlacement {
  // The card's own edges (the dock's: the sparkles are drawn just outside them, unclipped).
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly maxHeight: number;
}

export const DOCK = {
  // The gap between the card and what it sits beside (the notebook, the band, the slot's edges, the corner cards).
  gap: 12,
  // The card's width (the left column's card was about 264 px inside its region; a little wider here).
  width: 320,
  // The narrowest the card is drawn; below it the dock keeps this width and the slot's right edge is not kept.
  minWidth: 220,
  // Under the notebook's wide drawer (notebook.ts, z-index 12) and every dialog and overlay of ours above it.
  z: 11,
} as const;

const overlapsX = (a: { left: number; right: number }, b: BoxLike): boolean => a.left < b.right && b.left < a.right;

// Plan 028, unit FX: the least height the dock takes below the content (the card's words and its three responses,
// about 100 px, with room to spare); less, and the next rule is tried.
export const DOCK_BELOW_MIN = 120;
// Plan 028, unit FX: where the last rule's dock starts on the content, as a fraction of the content's height from its top.
export const DOCK_LOWER_FROM = 0.55;

// Plan 028, unit FX: with a content box, the dock keeps off the content: in the strip between the notebook and the
// content when it is at least DOCK.minWidth wide (at the top, as before); else in the strip right of the content;
// else below the content, down to the window's bottom (not the slot's: below the slot is the page's own ground), when
// that is at least DOCK_BELOW_MIN tall; else over the content's lower right (never its title strip or the top of its
// field, which the old place covered).
function contentPlacement(g: DockGeometry, c: BoxLike): DockPlacement {
  const base = Math.max(g.column.right, g.sim.left) + DOCK.gap;
  let top = g.sim.top + DOCK.gap;
  if (g.band) top = Math.max(top, g.band.bottom + DOCK.gap);
  if (g.tabs) top = Math.max(top, g.tabs.bottom + DOCK.gap);
  const clear = (left: number, width: number, t: number, bottom: number): DockPlacement => {
    let b = bottom;
    for (const a of g.avoid) {
      if (a.right <= a.left || a.bottom <= a.top) continue;
      if (overlapsX({ left, right: left + width }, a) && a.top > t) b = Math.min(b, a.top - DOCK.gap);
    }
    return { left: Math.round(left), top: Math.round(t), width: Math.round(width), maxHeight: Math.max(0, Math.round(b - t)) };
  };
  const slotBottom = Math.min(g.sim.bottom, g.viewport.height) - DOCK.gap;
  const leftStrip = c.left - DOCK.gap - base;
  if (leftStrip >= DOCK.minWidth) return clear(base, Math.min(DOCK.width, leftStrip), top, slotBottom);
  const rightLeft = Math.max(base, c.right + DOCK.gap);
  const rightStrip = g.sim.right - DOCK.gap - rightLeft;
  if (rightStrip >= DOCK.minWidth) return clear(rightLeft, Math.min(DOCK.width, rightStrip), top, slotBottom);
  const belowTop = Math.max(top, c.bottom + DOCK.gap);
  const below = clear(base, Math.max(DOCK.minWidth, Math.min(DOCK.width, g.sim.right - DOCK.gap - base)), belowTop, g.viewport.height - DOCK.gap);
  if (below.maxHeight >= DOCK_BELOW_MIN) return below;
  // No free room (measured at 1280x800 on a1p1, a4p1 and a10p1, docs/completion/028-FX.md): over the content's lower
  // right, from DOCK_LOWER_FROM of its height down, so the title strip and the top of the field stay clear.
  const width = Math.max(DOCK.minWidth, Math.min(DOCK.width, c.right - c.left - 2 * DOCK.gap));
  const lowerLeft = Math.max(base, c.right - DOCK.gap - width);
  const lowerTop = Math.max(top, c.top + (c.bottom - c.top) * DOCK_LOWER_FROM);
  return clear(lowerLeft, width, lowerTop, g.viewport.height - DOCK.gap);
}

export function dockPlacement(g: DockGeometry): DockPlacement {
  if (g.content) return contentPlacement(g, g.content);
  const left = Math.max(g.column.right, g.sim.left) + DOCK.gap;
  let top = g.sim.top + DOCK.gap;
  if (g.band) top = Math.max(top, g.band.bottom + DOCK.gap);
  if (g.tabs) top = Math.max(top, g.tabs.bottom + DOCK.gap);
  const width = Math.max(DOCK.minWidth, Math.min(DOCK.width, g.sim.right - DOCK.gap - left));
  let bottom = Math.min(g.sim.bottom, g.viewport.height) - DOCK.gap;
  for (const a of g.avoid) {
    if (a.right <= a.left || a.bottom <= a.top) continue;
    if (overlapsX({ left, right: left + width }, a) && a.top > top) bottom = Math.min(bottom, a.top - DOCK.gap);
  }
  return { left: Math.round(left), top: Math.round(top), width: Math.round(width), maxHeight: Math.max(0, Math.round(bottom - top)) };
}

// ---- Pure: the sparkles' states --------------------------------------------------------------------------------------

export type SparklePhase = "arriving" | "pulsing" | "stopped";
// arrived: the burst's time is up. taken-up: the student pressed one of the card's responses. answered: an answer to
// the posing is recorded. dismissed: the card was closed or replaced. collapsed: the card was folded away (no claim
// card folds today; kept so the states match PW1's card, which does).
export type SparkleEvent = "arrived" | "taken-up" | "answered" | "dismissed" | "collapsed";

export const SPARKLE = {
  // The arrival: this many sparkles, each twinkling once (burstMs) from its own start (0 to burstStaggerMs).
  burst: 6,
  burstMs: 2200,
  burstStaggerMs: 400,
  // When the burst is over and the pulse begins (burstMs + burstStaggerMs).
  arriveMs: 2600,
  // The pulse: this many sparkles, one cycle each of pulseMs, started pulseMs / pulse apart, so they take turns.
  pulse: 3,
  pulseMs: 2400,
} as const;

// Where a card starts: arriving, or (brought back by a reload) at the pulse.
export const sparkleStart = (restored: boolean): SparklePhase => (restored ? "pulsing" : "arriving");

export function sparkleNext(phase: SparklePhase, event: SparkleEvent): SparklePhase {
  if (phase === "stopped") return "stopped";
  if (event === "arrived") return phase === "arriving" ? "pulsing" : phase;
  return "stopped";
}

// ---- The dock (DOM) ------------------------------------------------------------------------------------------------

export interface ClaimDockOptions {
  readonly search: string;
  // The notebook, as mounted (null: refused or off; the dock is then not made).
  readonly notebook: { readonly root: HTMLElement } | null;
  // The notebook's column (`.surface-left`).
  readonly column: HTMLElement;
  // The surface's root and the simulation's slot.
  readonly root: HTMLElement;
  readonly simSlot: HTMLElement;
  readonly card: StatementCard;
  readonly debug?: Record<string, unknown>;
  readonly doc?: Document;
  // A test's stand-in for matchMedia("(prefers-reduced-motion: reduce)").matches.
  readonly reducedMotion?: boolean;
  // Plan 028, unit FX: the simulation's content box, in the page's coordinates, or null (DockGeometry `content`).
  // Absent (flood, wildfire, the Lab): none, as before.
  readonly content?: () => BoxLike | null;
  // Plan 028, unit FX: the frame whose window's resize moves that content (the simulation's); the dock is placed again
  // after it, and when the frame loads.
  readonly contentFrame?: HTMLIFrameElement | null;
}

export interface ClaimDockStatus {
  readonly phase: SparklePhase | null;
  readonly motion: "full" | "reduced";
  readonly placement: DockPlacement | null;
}

export interface ClaimDock {
  readonly el: HTMLElement;
  place(): DockPlacement | null;
  status(): ClaimDockStatus;
}

const rectOf = (n: Element | null): BoxLike | null => {
  if (!n || !(n as HTMLElement).isConnected) return null;
  const r = n.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
};

// Plan 028, unit FX: the box of `selector` inside the simulation frame `frame` (same origin), in the page's coordinates,
// or null (no frame, no document, no such element, or an empty box). Used on a simulation whose layout names a
// `dockContent` selector (Evolution Readiness's `.er-frame`).
export function frameContentBox(frame: HTMLIFrameElement | null, selector: string): BoxLike | null {
  if (!frame) return null;
  let inner: Element | null = null;
  try {
    inner = frame.contentDocument?.querySelector(selector) ?? null;
  } catch {
    return null;
  }
  if (!inner) return null;
  const f = frame.getBoundingClientRect();
  const r = inner.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { left: f.left + r.left, top: f.top + r.top, right: f.left + r.right, bottom: f.top + r.bottom };
}

export function mountClaimDock(o: ClaimDockOptions): ClaimDock | null {
  if (!notebookOn(o.search) || o.notebook === null || typeof o.card.moveTo !== "function") return null;
  const doc = o.doc ?? document;
  const win = doc.defaultView;
  injectStyle(doc);
  const reduced = o.reducedMotion ?? (win?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

  const dock = doc.createElement("aside");
  dock.className = "claim-dock";
  dock.dataset.testid = "claim-dock";
  o.root.append(dock);

  let placement: DockPlacement | null = null;
  const place = (): DockPlacement | null => {
    const column = rectOf(o.column);
    const sim = rectOf(o.simSlot);
    if (!column || !sim || !win) return null;
    placement = dockPlacement({
      viewport: { width: win.innerWidth, height: win.innerHeight },
      column,
      sim,
      band: rectOf(doc.querySelector('[data-testid="central-question"]')),
      tabs: rectOf(o.simSlot.querySelector(".companion-tabs")),
      avoid: [...doc.querySelectorAll('[data-testid="prove-card"], [data-testid="prove-tab"], [data-testid="dispute-button"]')]
        .filter((n) => !(n as HTMLElement).hidden)
        .map(rectOf)
        .filter((r): r is BoxLike => r !== null),
      ...(o.content ? { content: o.content() } : {}),
    });
    dock.style.left = `${placement.left}px`;
    dock.style.top = `${placement.top}px`;
    dock.style.width = `${placement.width}px`;
    dock.style.setProperty("--cc-max", `${placement.maxHeight}px`);
    return placement;
  };

  // ---- the sparkles of the card in the dock
  let phase: SparklePhase | null = null;
  let layer: HTMLElement | null = null;
  let shown: HTMLElement | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let watch: MutationObserver | null = null;
  const stop = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    watch?.disconnect();
    watch = null;
    layer?.remove();
    layer = null;
  };
  const step = (event: SparkleEvent): void => {
    if (phase === null) return;
    const next = sparkleNext(phase, event);
    if (next === phase) return;
    phase = next;
    if (next === "stopped") stop();
    else if (layer) layer.dataset.phase = next;
  };
  const sparkleLayer = (start: SparklePhase): HTMLElement => {
    const l = doc.createElement("div");
    l.className = "cc-sparkles";
    l.dataset.testid = "claim-sparkles";
    l.dataset.phase = start;
    l.dataset.motion = reduced ? "reduced" : "full";
    l.setAttribute("aria-hidden", "true");
    const add = (cls: string, n: number): void => {
      for (let i = 0; i < n; i++) {
        const s = doc.createElement("span");
        s.className = `cc-sparkle ${cls}`;
        s.dataset.i = String(i);
        l.append(s);
      }
    };
    if (reduced) add("cc-sparkle--static", 1);
    else {
      add("cc-sparkle--burst", SPARKLE.burst);
      add("cc-sparkle--pulse", SPARKLE.pulse);
    }
    return l;
  };
  const begin = (card: HTMLElement, restored: boolean): void => {
    stop();
    shown = card;
    phase = sparkleStart(restored);
    layer = sparkleLayer(phase);
    dock.append(layer);
    if (phase === "arriving") timer = setTimeout(() => step("arrived"), SPARKLE.arriveMs);
    const View = win;
    if (View && "MutationObserver" in View) {
      watch = new View.MutationObserver(() => {
        if (card.classList.contains("statement-card-quiet")) step("answered");
        else if (card.dataset.mode !== undefined && card.dataset.mode !== "ask") step("taken-up");
      });
      watch.observe(card, { attributes: true, attributeFilter: ["class", "data-mode"] });
    }
    // Answered already (a quiet card brought back): nothing to sparkle.
    if (card.classList.contains("statement-card-quiet")) step("answered");
  };
  const cardIn = (): HTMLElement | null => dock.querySelector<HTMLElement>(":scope > .statement-card");
  let restoring = true;
  const sync = (): void => {
    const card = cardIn();
    if (card !== shown) {
      if (shown !== null) step("dismissed");
      shown = null;
      phase = null;
      stop();
      if (card) begin(card, restoring);
    }
    restoring = false;
    dock.dataset.empty = String(card === null);
    if (card) place();
  };

  if (win && "MutationObserver" in win) new win.MutationObserver(sync).observe(dock, { childList: true });
  // The card shown now (a reload's) moves in at once; every later card is put straight into the dock.
  o.card.moveTo!(dock);
  sync();
  restoring = false;

  // Placement follows the page: the window, the column and the slot, the band (its chips change its height), and what
  // comes and goes at the bottom right (the "Prove me wrong" card is added to the body).
  win?.addEventListener("resize", () => place());
  // Plan 028, unit FX: the simulation frame fits its content on its own resize; place again after it (next frame).
  const frame = o.contentFrame ?? null;
  if (frame) {
    const listen = (): void => {
      frame.contentWindow?.addEventListener("resize", () => win?.requestAnimationFrame(() => place()));
      place();
    };
    frame.addEventListener("load", listen);
    if (frame.contentDocument?.readyState === "complete") listen();
  }
  if (win && "ResizeObserver" in win) {
    const ro = new win.ResizeObserver(() => place());
    ro.observe(o.column);
    ro.observe(o.simSlot);
  }
  if (win && "MutationObserver" in win) {
    let bandSeen = false;
    new win.MutationObserver(() => {
      const band = doc.querySelector('[data-testid="central-question"]');
      if (band && !bandSeen && "ResizeObserver" in win) {
        bandSeen = true;
        new win.ResizeObserver(() => place()).observe(band);
      }
      if (cardIn()) place();
    }).observe(doc.body, { childList: true });
    // The prove card's tab and card swap by `hidden`.
    new win.MutationObserver(() => {
      if (cardIn()) place();
    }).observe(doc.body, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  }
  place();

  const status = (): ClaimDockStatus => ({ phase, motion: reduced ? "reduced" : "full", placement });
  if (o.debug) o.debug.claimDock = { status: () => JSON.parse(JSON.stringify(status())) as ClaimDockStatus, place: () => place() };
  return { el: dock, place, status };
}

function injectStyle(doc: Document): void {
  if (doc.getElementById(CLAIM_DOCK_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = CLAIM_DOCK_STYLE_ID;
  style.textContent = CLAIM_DOCK_CSS;
  doc.head.append(style);
}

// The burst's sparkles sit around the card's edges (top-left, top, top-right, right, bottom-right, left); the pulse's
// three at the top-left, the top-right and the bottom-right corners; the static marker at the top-right corner.
const BURST_AT = [
  "left: -9px; top: -9px",
  "left: 46%; top: -11px",
  "right: -9px; top: -8px",
  "right: -11px; top: 48%",
  "right: 18%; bottom: -10px",
  "left: -11px; top: 58%",
];
const PULSE_AT = ["left: -8px; top: -8px", "right: -8px; top: -8px", "right: -8px; bottom: -8px"];
const step = SPARKLE.pulseMs / SPARKLE.pulse;

export const CLAIM_DOCK_CSS = `
.claim-dock {
  position: fixed;
  z-index: ${DOCK.z};
  display: grid;
  pointer-events: none;
}
.claim-dock[data-empty="true"] {
  display: none;
}
.claim-dock > * {
  grid-area: 1 / 1;
}
.claim-dock > .statement-card {
  pointer-events: auto;
  align-self: start;
  box-sizing: border-box;
  max-height: var(--cc-max, none);
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0;
  box-shadow:
    0 0 0 1px rgba(150, 105, 0, 0.35),
    0 2px 4px rgba(52, 44, 34, 0.12),
    0 10px 24px rgba(52, 44, 34, 0.18);
}
.claim-dock > .statement-card.statement-card-quiet {
  box-shadow:
    0 0 0 1px var(--frame-edge),
    0 2px 4px rgba(52, 44, 34, 0.1),
    0 10px 24px rgba(52, 44, 34, 0.14);
}
/* The sparkles: a four-pointed star drawn by clip-path on a gold square. Decoration only. */
.cc-sparkles {
  position: relative;
  pointer-events: none;
  align-self: stretch;
}
.cc-sparkle {
  position: absolute;
  width: 16px;
  height: 16px;
  background: radial-gradient(circle, #fff7c2 0 18%, #f6c445 40%, #e0a106 100%);
  clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%);
  opacity: 0;
}
${BURST_AT.map((at, i) => `.cc-sparkle--burst[data-i="${i}"] { ${at}; animation-delay: ${Math.round((SPARKLE.burstStaggerMs * i) / (SPARKLE.burst - 1))}ms; }`).join("\n")}
${PULSE_AT.map((at, i) => `.cc-sparkle--pulse[data-i="${i}"] { ${at}; animation-delay: ${Math.round(step * i)}ms; }`).join("\n")}
.cc-sparkle--static {
  right: -8px;
  top: -8px;
  opacity: 1;
}
.cc-sparkles[data-phase="arriving"] > .cc-sparkle--pulse,
.cc-sparkles[data-phase="pulsing"] > .cc-sparkle--burst {
  display: none;
}
.cc-sparkles[data-phase="arriving"] > .cc-sparkle--burst {
  animation-name: cc-burst;
  animation-duration: ${SPARKLE.burstMs}ms;
  animation-timing-function: ease-in-out;
  animation-fill-mode: both;
}
.cc-sparkles[data-phase="pulsing"] > .cc-sparkle--pulse {
  animation-name: cc-pulse;
  animation-duration: ${SPARKLE.pulseMs}ms;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-fill-mode: both;
}
@keyframes cc-burst {
  0% { opacity: 0; transform: scale(0.2) rotate(0deg); }
  20% { opacity: 1; transform: scale(1.25) rotate(30deg); }
  45% { opacity: 0.55; transform: scale(0.75) rotate(60deg); }
  70% { opacity: 1; transform: scale(1.1) rotate(90deg); }
  100% { opacity: 0; transform: scale(0.3) rotate(135deg); }
}
@keyframes cc-pulse {
  0%, 100% { opacity: 0; transform: scale(0.4); }
  ${Math.round(100 / SPARKLE.pulse / 2)}% { opacity: 1; transform: scale(1.05); }
  ${Math.round(100 / SPARKLE.pulse)}% { opacity: 0; transform: scale(0.4); }
}
@media (prefers-reduced-motion: reduce) {
  .cc-sparkle {
    animation: none !important;
  }
}
`;
