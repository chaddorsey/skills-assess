// Hazbot's own ring around one of the simulation's controls (plan 004, unit
// S8; plan 003 amendment 66). No React, no dependency.
//
// Adapted from coach-marks (upstream/coachmarks at ace70bc, MIT licence):
//   - corner radii copied from the target, plus the stroke width, so the ring
//     stays parallel to a pill or tab shape: src/outline-ring.tsx (`measure`,
//     `cornerRadius`);
//   - the ring sits exactly one stroke width outside the target on every side
//     (box = target box + stroke width): src/outline-ring.tsx (`outset`);
//   - the ring ends when the target is removed or hidden: src/use-target-watcher.ts;
//   - waiting for a target that is not on screen yet: src/wait-for-target.ts.
// Coach-marks watches the DOM with MutationObserver and autoUpdate. Hazbot's
// target is inside the simulation's iframe, where observers die on a reload,
// so every behaviour here is a poll of the bridge's anchor lookup instead.
//
// Copyright (c) the coach-marks authors. Permission is hereby granted, free of
// charge, to any person obtaining a copy of this software and associated
// documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify,
// merge, publish, distribute, sublicense, and/or sell copies of the Software,
// subject to the following conditions: the above copyright notice and this
// permission notice shall be included in all copies or substantial portions of
// the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
import type { AnchorLookup, Rect } from "@hazbot/contracts";

// The stroke width of `.pulse-ring` (apps/activity/index.html: 4px border),
// used when the page's style cannot be read.
export const RING_STROKE = 4;
// A ring whose control has moved this far from where it started ends: the
// control has changed state (plan 003 amendment 60).
export const RING_MOVED_PX = 24;
export const RING_POLL_MS = 100;

export type AnchorLookupFn = (anchor: string) => AnchorLookup;

export interface RingOptions {
  readonly anchor: string;
  readonly lookup: AnchorLookupFn;
  readonly pollMs?: number;
  readonly movedPx?: number;
  readonly host?: HTMLElement;
  // Plan 019, unit W1m: the ring's class (absent: "pulse-ring", as before). A display mark's ring is "mark-ring", styled
  // as the pulse ring (index.html), so a spec counting Hazbot's rings never counts a mark's.
  readonly className?: string;
}

export interface Ring {
  readonly element: HTMLElement;
  end(): void;
}

type Found = Extract<AnchorLookup, { found: true }>;

const strokeOf = (el: HTMLElement): number => {
  const n = Number.parseFloat(getComputedStyle(el).borderTopWidth);
  return Number.isFinite(n) && n > 0 ? n : RING_STROKE;
};

// Position and shape the ring: the target's box grown by one stroke width on
// every side, each corner radius grown by the same.
function place(ring: HTMLElement, found: Found): void {
  const s = strokeOf(ring);
  const r = found.rect;
  const [tl, tr, br, bl] = found.radii ?? [0, 0, 0, 0];
  Object.assign(ring.style, {
    boxSizing: "border-box",
    left: `${r.x - s}px`,
    top: `${r.y - s}px`,
    width: `${r.width + 2 * s}px`,
    height: `${r.height + 2 * s}px`,
    borderTopLeftRadius: `${tl + s}px`,
    borderTopRightRadius: `${tr + s}px`,
    borderBottomRightRadius: `${br + s}px`,
    borderBottomLeftRadius: `${bl + s}px`,
  });
}

// Puts a ring on the control now. Throws `control <anchor> is not on screen`
// when it is not there (the existing wildfire message). Ends by itself when the
// lookup stops finding the control (removed, `display: none`, zero size, or a
// reloading simulation) or the control moves more than `movedPx` from where it
// started. A control that resizes is followed. A reload that puts the control
// back within one poll interval is not noticed.
export function placeRing(opts: RingOptions): Ring {
  const found = opts.lookup(opts.anchor);
  if (!found.found) throw new Error(`control ${opts.anchor} is not on screen`);
  const movedPx = opts.movedPx ?? RING_MOVED_PX;
  const element = document.createElement("div");
  element.className = opts.className ?? "pulse-ring";
  element.dataset.anchor = opts.anchor;
  element.setAttribute("aria-hidden", "true");
  (opts.host ?? document.body).appendChild(element);
  place(element, found);
  const start = found.rect;
  let timer = 0;
  let ended = false;
  const end = (): void => {
    if (ended) return;
    ended = true;
    window.clearInterval(timer);
    element.remove();
  };
  timer = window.setInterval(() => {
    const now = opts.lookup(opts.anchor);
    if (!now.found || now.rect.width === 0 || moved(start, now.rect, movedPx)) end();
    else place(element, now);
  }, opts.pollMs ?? RING_POLL_MS);
  return { element, end };
}

const moved = (a: Rect, b: Rect, px: number): boolean => Math.hypot(b.x - a.x, b.y - a.y) > px;

// Opt-in waiting: resolves with a ring once the control is on screen, polling
// until `waitMs` has passed; otherwise rejects `control <anchor> never
// appeared within <waitMs> ms`. Without a positive `waitMs` it is `placeRing`
// (an absent control rejects at once with the existing message).
export function placeRingWhenPresent(opts: RingOptions & { readonly waitMs?: number }): Promise<Ring> {
  const waitMs = opts.waitMs ?? 0;
  if (!(waitMs > 0) || opts.lookup(opts.anchor).found) {
    try {
      return Promise.resolve(placeRing(opts));
    } catch (e) {
      return Promise.reject(e);
    }
  }
  return new Promise<Ring>((resolve, reject) => {
    const deadline = Date.now() + waitMs;
    const timer = window.setInterval(() => {
      if (opts.lookup(opts.anchor).found) {
        window.clearInterval(timer);
        resolve(placeRing(opts));
      } else if (Date.now() >= deadline) {
        window.clearInterval(timer);
        reject(new Error(`control ${opts.anchor} never appeared within ${waitMs} ms`));
      }
    }, opts.pollMs ?? RING_POLL_MS);
  });
}
