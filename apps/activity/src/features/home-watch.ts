// Hazbot's resting place follows its home's box (plan 005, Layout A; the
// orchestrator's ruling, 2026-12-03). Hazbot mounts before `thinking.ts` sets
// `data-engine="causal"`, which narrows the home; until then the resting place
// was re-measured only on a window resize, so Hazbot rested at the old home's
// centre. Now a ResizeObserver on the home re-measures it, through the same
// `rehome` the window-resize handler uses.
import type { Point } from "@hazbot/contracts";

// What `rehome` needs of a character (`@hazbot/stage`'s Character has it).
export interface HomeFollower {
  readonly home: Point;
  setHome(x: number, y: number): void;
  setPosition(x: number, y: number): void;
  footPoint(): Point;
}

// Sets the new resting place. A character resting at its old home (foot
// within `tolerance` px of it) is put at the new one at once; one that is
// elsewhere keeps its place and goes to the new home when next sent there.
export function rehome(c: HomeFollower, next: Point, tolerance = 1): void {
  const was = c.home;
  const foot = c.footPoint();
  c.setHome(next.x, next.y);
  if (Math.hypot(foot.x - was.x, foot.y - was.y) <= tolerance) c.setPosition(next.x, next.y);
}

type ObserverCtor = new (cb: () => void) => { observe(el: Element): void; disconnect(): void };

// Calls `onChange` whenever `el`'s box changes (and once when observing
// starts). Returns the disconnect. Where ResizeObserver is absent (jsdom),
// does nothing.
export function watchHome(el: Element, onChange: () => void, Observer: ObserverCtor | null | undefined = (globalThis as { ResizeObserver?: ObserverCtor }).ResizeObserver): () => void {
  if (typeof Observer !== "function") return () => undefined;
  const ro = new Observer(() => onChange());
  ro.observe(el);
  return () => ro.disconnect();
}
