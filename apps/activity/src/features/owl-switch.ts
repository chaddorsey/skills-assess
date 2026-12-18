// The owl (docs/completion/034-OWL.md): the `owl=1` switch's parsing, the port the dispatcher's owl realisers act
// through, and where the owl perches. Small on purpose, as family-port.ts is: main.ts imports it statically, while the
// owl itself (./owl.ts, its character and assets) is loaded on demand. Without the switch nothing of the owl exists and
// the page is unchanged (no element, no style, no asset fetched, no record entry); `owlAsk` and `owlLeave` are then
// refused, "this page has no owl".
//
// In no defaults profile.
import type { OwlHandle, OwlPicture, OwlPort, SignOrigin } from "../actions/dispatcher";

export const OWL_PARAM = "owl";
export const owlOn = (search: string): boolean => new URLSearchParams(search).get(OWL_PARAM) === "1";

// The same words as realisers/owl.ts NO_OWL (features may not import realisers; owl.test.ts pins the two alike).
export const OWL_ABSENT = "this page has no owl";

// What the owl offers once it is on the page (features/owl.ts `mountOwl`).
export interface OwlOps {
  ask(text: string, origin: SignOrigin, picture?: OwlPicture): OwlHandle;
  leave(): Promise<void>;
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** A port over an owl that `loading` will put on the page: every call works while it is still loading. */
export function createOwlPort(loading: Promise<OwlOps>): OwlPort {
  let current: OwlOps | null = null;
  let failure: string | null = null;
  const ready = loading.then(
    (owl) => {
      current = owl;
      return owl;
    },
    (e: unknown) => {
      failure = message(e) || "unknown error";
      console.warn("The owl could not be put on the page:", e);
      throw e;
    },
  );
  // A failure is reported through `blocked()`; nobody need be waiting.
  ready.catch(() => {});
  return {
    blocked: () => (failure !== null ? `this page's owl could not be loaded: ${failure}` : null),
    ask(text, origin, picture) {
      if (current) return current.ask(text, origin, picture);
      let cancelled = false;
      let handle: OwlHandle | null = null;
      const done = ready.then(
        (owl) => {
          if (cancelled) return false;
          handle = owl.ask(text, origin, picture);
          return handle.done;
        },
        () => false,
      );
      return {
        done,
        cancel() {
          cancelled = true;
          handle?.cancel();
        },
      };
    },
    leave: () => (current ? current.leave() : ready.then((owl) => owl.leave(), () => {})),
  };
}

// ---- Where the owl perches (pure) ---------------------------------------------------------------------------------------
//
// The perch is a point over the simulation's frame, given as fractions of the frame (a simulation's layout may name its
// own: `owlPerch: { x, y }`, features/actions.ts SurfaceLayout; absent, OWL_PERCH_DEFAULT: the upper right corner, off
// the middle of the model; measured on wildfire at 1280 x 800, 0.72 put the owl on the Zone 2 label and 0.86 clears it). The owl's talons land on it; the question card hangs under it. Both are then kept on the screen: the
// card whole, and room above the perch for the owl itself.

export interface OwlPerch {
  readonly x: number;
  readonly y: number;
}
export const OWL_PERCH_DEFAULT: OwlPerch = { x: 0.86, y: 0.24 };
// The card: its width, the most it may be tall, how far below the talons it hangs (the cords), and the least gap it
// keeps from the screen's edges.
export const OWL_CARD_WIDTH = 300;
export const OWL_CARD_MAX_HEIGHT = 240;
export const OWL_CORD_PX = 22;
export const OWL_EDGE_PX = 10;

type Box = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
type Pt = { readonly x: number; readonly y: number };

export interface OwlPlace {
  // Where the talons land (viewport px).
  readonly perch: Pt;
  // The card's top left corner; its width is `width`.
  readonly card: Pt;
  readonly width: number;
  // Off the top of the screen: where the owl flies in from, and where it flies off to.
  readonly from: Pt;
  readonly exit: Pt;
}

const clampTo = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(Math.max(lo, hi), v));

/** A layout's `owlPerch` when it is two fractions, else the default. */
export function owlPerchOf(layout: unknown): OwlPerch {
  const p = (layout as { readonly owlPerch?: { readonly x?: unknown; readonly y?: unknown } } | null | undefined)?.owlPerch;
  const ok = (v: unknown): v is number => typeof v === "number" && v >= 0 && v <= 1;
  return p && ok(p.x) && ok(p.y) ? { x: p.x, y: p.y } : OWL_PERCH_DEFAULT;
}

/**
 * Where the owl perches and its card hangs, for a simulation frame `sim` on a screen `view`, an owl `owlHeight` px
 * tall. The flight comes down on a slant from over the MIDDLE of the screen out toward the perch, and goes back up the
 * same way, so the whole flight is on the screen (measured on wildfire at 1280 x 800 with the perch at 0.86: coming
 * from the nearer side, the owl started beyond the right edge and was seen only for the last part of its descent).
 */
export function owlPlace(sim: Box, view: { readonly width: number; readonly height: number }, perch: OwlPerch, owlHeight: number): OwlPlace {
  const width = Math.min(OWL_CARD_WIDTH, Math.max(160, view.width - 2 * OWL_EDGE_PX));
  const x = clampTo(sim.x + sim.width * perch.x, OWL_EDGE_PX + width / 2, view.width - OWL_EDGE_PX - width / 2);
  const y = clampTo(sim.y + sim.height * perch.y, owlHeight + OWL_EDGE_PX, view.height - OWL_EDGE_PX - OWL_CARD_MAX_HEIGHT - OWL_CORD_PX);
  // Toward the middle: -1 for a perch on the right half of the screen, +1 on the left.
  const inward = x >= view.width / 2 ? -1 : 1;
  const above = -(owlHeight + 40);
  return {
    perch: { x, y },
    card: { x: x - width / 2, y: y + OWL_CORD_PX },
    width,
    from: { x: x + inward * Math.min(280, view.width * 0.25), y: above },
    exit: { x: x + inward * Math.min(360, view.width * 0.3), y: above },
  };
}
