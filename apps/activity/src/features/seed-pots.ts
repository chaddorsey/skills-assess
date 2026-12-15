// Plan 031 iteration 3, I3-T6 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "iteration 3";
// docs/completion/031-T.md). The owner, 2026-12-14: "In Evolution, when the user clicks on the Seeds button for the
// first time, the flowerpots should ring-pulse in sequence, once each, from top to bottom, to indicate that the seeds
// should be planted there."
//
// Declared by the simulation's layout (`seedPots`: Evolution Readiness only), so no family's code names another's:
//   { buttons: a CSS selector for the seed buttons inside the simulation's frame,
//     places: the region names to ring, in order (flowerbox-1 … flowerbox-5) }.
// On the FIRST press of a seed button in the page visit (a click inside the simulation's frame whose target is in
// `buttons`; the model logs nothing when a seed button only arms its planting mode, so the click itself is read, in
// the frame, which is our own origin), each named place that the page's model has (sim-host's region locator: the five
// sunlight boxes top to bottom, three-sunlight's three, and the water model's five boxes, which run left to right) is
// ringed in turn, POT_RING_MS each, with POT_GAP_MS between: the pulse ring's look (`.pulse-ring`), drawn around the
// place's box on screen. A field model has no flowerbox regions, so nothing happens there. Wordless; it writes nothing
// into the record and dispatches nothing (Hazbot does not move); `pots=0` in the URL turns it off. Debug:
// __hazbot.seedPots.
import type { AnchorLookup, Rect } from "@hazbot/contracts";
import { placeRing, type Ring } from "./ring";

export const POTS_PARAM = "pots";
export const potsOff = (search: string): boolean => new URLSearchParams(search).get(POTS_PARAM) === "0";
export const POT_RING_MS = 700;
export const POT_GAP_MS = 150;
export const POT_POLL_MS = 250;

export interface SeedPots {
  readonly buttons: string;
  readonly places: readonly string[];
}
export const seedPotsOf = (layout: unknown): SeedPots | null => {
  const p = (layout as { readonly seedPots?: SeedPots } | null | undefined)?.seedPots;
  return p && typeof p.buttons === "string" && Array.isArray(p.places) ? p : null;
};

export interface PotsBridge {
  regions(): readonly { readonly name: string; readonly bounds: { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number } }[];
  projectCells(cells: readonly { readonly x: number; readonly y: number }[]): readonly { readonly x: number; readonly y: number }[] | null;
}

// A place's box on screen, or null when the model has no such place (or it cannot be projected).
export function placeBox(bridge: PotsBridge, name: string): Rect | null {
  const region = bridge.regions().find((r) => r.name === name);
  if (region === undefined) return null;
  const b = region.bounds;
  const pts = bridge.projectCells([
    { x: b.minX, y: b.minY },
    { x: b.maxX, y: b.minY },
    { x: b.minX, y: b.maxY },
    { x: b.maxX, y: b.maxY },
  ]);
  if (!pts || pts.length !== 4) return null;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const width = Math.max(...xs) - x;
  const height = Math.max(...ys) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}

export interface SeedPotsHandle {
  // What was rung, in order (place names), and whether the sequence has run.
  status(): { readonly ran: boolean; readonly rung: readonly string[]; readonly missing: readonly string[] };
  // Runs the sequence now, as a first press does (tests; the page never calls it).
  run(): void;
  dispose(): void;
}

export function mountSeedPots(o: {
  readonly frame: HTMLIFrameElement;
  readonly layout: unknown;
  readonly bridge: PotsBridge;
  readonly search: string;
  readonly debug?: Record<string, unknown>;
  readonly host?: HTMLElement;
  readonly timers?: { set(fn: () => void, ms: number): unknown };
}): SeedPotsHandle | null {
  const pots = seedPotsOf(o.layout);
  if (pots === null || potsOff(o.search)) return null;
  const timers = o.timers ?? { set: (fn: () => void, ms: number) => setTimeout(fn, ms) };
  let ran = false;
  const rung: string[] = [];
  const missing: string[] = [];
  let ring: Ring | null = null;
  const step = (i: number): void => {
    ring?.end();
    ring = null;
    if (i >= pots.places.length) return;
    const name = pots.places[i]!;
    const box = placeBox(o.bridge, name);
    if (box === null) {
      missing.push(name);
      step(i + 1);
      return;
    }
    const lookup = (anchor: string): AnchorLookup => {
      const now = placeBox(o.bridge, name);
      return now === null ? { found: false, testId: anchor } : { found: true, testId: anchor, rect: now };
    };
    ring = placeRing({ anchor: `place:${name}`, lookup, className: "pulse-ring seed-pot-ring", ...(o.host ? { host: o.host } : {}) });
    ring.element.dataset.testid = "seed-pot-ring";
    rung.push(name);
    timers.set(() => {
      ring?.end();
      ring = null;
      timers.set(() => step(i + 1), POT_GAP_MS);
    }, POT_RING_MS);
  };
  const run = (): void => {
    if (ran) return;
    ran = true;
    step(0);
  };
  // The frame's document, watched for the first press of a seed button (a reload gives a new document: watched anew).
  const watched = new WeakSet<Document>();
  const onClick = (ev: Event): void => {
    const t = ev.target as Element | null;
    if (t && typeof t.closest === "function" && t.closest(pots.buttons) !== null) run();
  };
  const watch = (): void => {
    let doc: Document | null = null;
    try {
      doc = o.frame.contentDocument;
    } catch {
      doc = null;
    }
    if (doc === null || watched.has(doc)) return;
    watched.add(doc);
    doc.addEventListener("click", onClick, true);
  };
  watch();
  const poll = setInterval(watch, POT_POLL_MS);
  const handle: SeedPotsHandle = {
    status: () => ({ ran, rung: [...rung], missing: [...missing] }),
    run,
    dispose() {
      clearInterval(poll);
      ring?.end();
    },
  };
  if (o.debug) o.debug.seedPots = { status: () => handle.status(), run: () => handle.run() };
  return handle;
}
