// `highlight` and `clearHighlight` (plan Unit 10, K12): attention is drawn
// INSIDE the simulation's own terrain rendering, through the bridge's
// highlight hook (patch 0002). Nothing is drawn over the simulation by our
// canvas or our DOM. The host decides which cells and what colour:
//
// - `tint`    — every cell of the region, in TINT_COLOR.
// - `outline` — the region's boundary cells (thickened inward by
//               OUTLINE_EXTRA_RINGS rings), in OUTLINE_COLOR; interior cells
//               are left as they are.
// - `blink`   — a host timer alternating the tint on and off for BLINK_CYCLES
//               cycles, ending OFF. Under reduced motion it is realised as `tint`.
//
// One highlight at a time: a new one replaces the old. It ends on
// `clearHighlight`, and also without an action when the student next acts on
// the simulation (a pointer-down in its frame, or the next student event on
// the stream), on a restart or reload, and when the frame reloads.
//
// Colour: sRGB `[r,g,b,a]` with `a` a blend factor (docs/completion/U0.md).
// A saturated magenta: nothing in the simulation's palette is near it — green
// to yellow vegetation, brown-to-black burnt ground, orange-red fire, blue
// water — so it reads against burnt ground AND unburnt terrain. Probe 7 of
// the walking skeleton measured [1,0,1,1] as about [164,0,152] on screen.
import type { ActionOf, CellRef, HighlightColor, HighlightStyle, Region, RegionRef, StreamEvent } from "@hazbot/contracts";
import type { HighlightHook, HighlightStatus, RealiserContext, RealiserResult, RealiserTimers } from "./types";

// Blend 0.85 over a burned cell keeps the cell unmistakably magenta while a
// trace of what lies under it still shows.
export const TINT_COLOR: HighlightColor = [1, 0.1, 0.85, 0.85];
// The outline is the thin edge only, so it is fully opaque.
export const OUTLINE_COLOR: HighlightColor = [1, 0.1, 0.85, 1];
// Rings added INSIDE the boundary ring (0 = the boundary cells alone).
// Measured in highlight-burn.spec.ts; see docs/completion/U10.md.
export const OUTLINE_EXTRA_RINGS = 0;
export const BLINK_CYCLES = 3;
// One phase (on, or off). Three cycles take 6 × 400 ms = 2.4 s ("blink only
// briefly", plan "Interaction defaults").
export const BLINK_PHASE_MS = 400;

// Events that are NOT the student acting on the simulation: the run ending
// by itself, the pointer merely crossing the frame, and messages the
// simulation emits on its own.
export const PASSIVE_EVENTS: readonly string[] = [
  "SimulationEnded",
  "SimulationMouseEnter",
  "SimulationMouseLeave",
  "AnalysisEngineActivated",
  "HazbotCoachMarkHiddenByRun",
  "HazbotFeedbackShown",
  "FirstEvent",
  "SecondEvent",
];

const NO_HIGHLIGHT = "the simulation's highlight is not available (simHighlight port not wired)";
const NO_REGIONS = "regions cannot be looked up (findRegion port not wired)";

export const describeRegion = (ref: RegionRef): string => {
  switch (ref.name) {
    case "burned":
      return "burned area";
    case "burning":
      return "fire";
    case "zone":
      return `zone ${(ref.index ?? 0) + 1}`;
    case "spark":
      return "spark";
    case "town":
      return "town";
    // Plan 004 amendment 94(a): another simulation's region (flood's
    // `gauge-1`..`gauge-3`), named as it is, with spaces for hyphens.
    default:
      return ref.name.replace(/-/g, " ");
  }
};
const refText = (ref: RegionRef): string => `region ${ref.name}${ref.index === undefined ? "" : `[${ref.index}]`}`;

// The boundary cells, plus `extra` rings inside them (4-neighbour steps).
export function outlineCells(region: Region, extra: number): CellRef[] {
  const key = (c: CellRef): string => `${c.x},${c.y}`;
  const inRegion = new Set(region.cells.map(key));
  const chosen = new Map<string, CellRef>();
  let frontier: CellRef[] = [];
  for (const c of region.boundary) {
    if (!chosen.has(key(c))) {
      chosen.set(key(c), { x: c.x, y: c.y });
      frontier.push(c);
    }
  }
  for (let ring = 0; ring < extra; ring++) {
    const next: CellRef[] = [];
    for (const c of frontier) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = { x: c.x + dx, y: c.y + dy };
        const k = key(n);
        if (inRegion.has(k) && !chosen.has(k)) {
          chosen.set(k, n);
          next.push(n);
        }
      }
    }
    frontier = next;
  }
  return Array.from(chosen.values());
}

const defaultTimers: RealiserTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

interface Active {
  requested: HighlightStyle;
  realisedAs: HighlightStyle;
  region: RegionRef;
  cells: readonly CellRef[];
  // Blink only.
  phase: "on" | "off" | null;
  cycle: number;
  forced: boolean;
  timer: unknown;
}

export interface Highlighter {
  highlight(action: ActionOf<"highlight">): RealiserResult;
  clearHighlight(): RealiserResult;
  hook: HighlightHook;
}

export function createHighlighter(context: RealiserContext): Highlighter {
  const timers = context.timers ?? defaultTimers;
  let active: Active | null = null;
  let lastEnded: string | null = null;

  const stopTimer = (a: Active): void => {
    if (a.timer !== null) {
      timers.clear(a.timer);
      a.timer = null;
    }
  };

  // Ends the current highlight (if any) and clears the hook.
  const end = (why: string): boolean => {
    if (!active) return false;
    stopTimer(active);
    active = null;
    lastEnded = why;
    context.simHighlight?.clear();
    return true;
  };

  const showPhase = (a: Active, phase: "on" | "off"): void => {
    a.phase = phase;
    if (phase === "on") context.simHighlight?.set({ cells: a.cells, color: TINT_COLOR });
    else context.simHighlight?.clear();
  };

  // on(1) off(1) on(2) off(2) on(3) off(3) → done, OFF.
  const step = (a: Active): void => {
    a.timer = null;
    if (active !== a || a.forced) return;
    if (a.phase === "on") {
      showPhase(a, "off");
      if (a.cycle >= BLINK_CYCLES) {
        active = null;
        lastEnded = "blink-done";
        return;
      }
    } else {
      a.cycle += 1;
      showPhase(a, "on");
    }
    a.timer = timers.set(() => step(a), BLINK_PHASE_MS);
  };

  // The student acting on the simulation ends the highlight.
  context.simPointer?.onDown(() => {
    end("pointer-down");
  });
  context.simEvents?.subscribe((event: StreamEvent) => {
    if (!PASSIVE_EVENTS.includes(event.name)) end(`event:${event.name}`);
  });
  context.simEvents?.onReload(() => {
    end("frame-reload");
  });

  const status = (): HighlightStatus => {
    const a = active;
    return {
      active: a !== null,
      requested: a ? a.requested : null,
      realisedAs: a ? a.realisedAs : null,
      region: a ? { ...a.region } : null,
      cells: a ? a.cells.length : 0,
      phase: a ? a.phase : null,
      cycle: a ? a.cycle : 0,
      forced: a ? a.forced : false,
      lastEnded,
    };
  };

  const hook: HighlightHook = {
    forceBlinkPhase(phase) {
      const a = active;
      if (!a || a.realisedAs !== "blink") return false;
      stopTimer(a);
      a.forced = true;
      showPhase(a, phase);
      return true;
    },
    status,
  };

  return {
    hook,
    highlight(action) {
      const port = context.simHighlight;
      if (!port) return { ok: false, reason: NO_HIGHLIGHT };
      if (!context.findRegion) return { ok: false, reason: NO_REGIONS };
      const region = context.findRegion(action.region);
      if (!region || region.cells.length === 0) {
        return { ok: false, reason: `${refText(action.region)} does not currently exist` };
      }
      const realisedAs: HighlightStyle =
        action.style === "blink" && context.reducedMotion?.() === true ? "tint" : action.style;
      const cells: CellRef[] =
        realisedAs === "outline"
          ? outlineCells(region, OUTLINE_EXTRA_RINGS)
          : region.cells.map((c) => ({ x: c.x, y: c.y }));
      const color = realisedAs === "outline" ? OUTLINE_COLOR : TINT_COLOR;

      // One at a time: the old one stops (its timer too) before the new one shows.
      if (active) {
        stopTimer(active);
        active = null;
        lastEnded = "replaced";
      }
      if (!port.set({ cells, color })) {
        port.clear();
        return { ok: false, reason: "the simulation's highlight hook is not ready" };
      }
      const a: Active = {
        requested: action.style,
        realisedAs,
        region: { ...action.region },
        cells,
        phase: realisedAs === "blink" ? "on" : null,
        cycle: realisedAs === "blink" ? 1 : 0,
        forced: false,
        timer: null,
      };
      active = a;
      if (realisedAs === "blink") a.timer = timers.set(() => step(a), BLINK_PHASE_MS);

      const what = describeRegion(action.region);
      const verb = realisedAs === "outline" ? "outlined" : realisedAs === "blink" ? "blinking" : "highlighted";
      context.announce?.(`The ${what} is ${verb}.`);
      return { ok: true };
    },
    clearHighlight() {
      const port = context.simHighlight;
      if (!port) return { ok: false, reason: NO_HIGHLIGHT };
      const had = end("clearHighlight");
      // Clear the hook even when we hold nothing (e.g. after a frame reload).
      if (!had && !port.clear()) return { ok: false, reason: "the simulation's highlight hook is not ready" };
      if (had) context.announce?.("The highlight is cleared.");
      return { ok: true };
    },
  };
}
