// Drawing attention inside the simulation's own terrain rendering (K12), over
// the hook patch 0002 installs: a per-cell colour override, set and cleared
// from outside, which touches no simulation state. The host decides which
// cells (a region, or its boundary) and what colour; blink is the host setting
// and clearing on a timer (Unit 10).
//
// Colour is `[r, g, b, a]`, each 0..1: the hook treats r,g,b as sRGB and `a`
// as a blend factor (1 replaces the cell's colour). The hook clamps the values.
import type { HighlightRequest } from "@hazbot/contracts";
import type { ReachIn } from "./reach-in";

export interface HighlightState {
  // Distinct cells held by the hook (cells outside the grid are counted too).
  readonly count: number;
  // The clamped colour, or null when nothing is highlighted.
  readonly color: readonly number[] | null;
}

// Replaces any previous highlight. False (and nothing changed) when the hook
// is not there yet or the colour is not four finite numbers. Cells with
// non-integer coordinates are dropped by the hook.
export function setHighlight(reach: ReachIn, request: HighlightRequest): boolean {
  const color = Array.from(request.color, Number);
  if (color.length !== 4 || !color.every((c) => Number.isFinite(c))) return false;
  const hook = reach.highlight();
  if (!hook.ok) return false;
  hook.value.set(
    request.cells.map((c) => ({ x: c.x, y: c.y })),
    color,
  );
  return true;
}

// False when the hook is not there yet. Clearing with nothing set is fine.
export function clearHighlight(reach: ReachIn): boolean {
  const hook = reach.highlight();
  if (!hook.ok) return false;
  hook.value.clear();
  return true;
}

export function getHighlight(reach: ReachIn): HighlightState | null {
  const hook = reach.highlight();
  if (!hook.ok) return null;
  const state = hook.value.get();
  return { count: Number(state.count), color: state.color ? Array.from(state.color, Number) : null };
}
