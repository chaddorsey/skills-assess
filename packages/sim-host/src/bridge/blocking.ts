// Keyboard and assistive-technology blocking of one control of the simulation
// (K3): the `inert` attribute on the anchored element inside the iframe. The
// walking skeleton proved what `inert` does there (probe 4: no focus, Tab
// skips it, Enter and click do nothing). Visual and pointer blocking is the
// surface's job, not this file's.
//
// `inert` is lost whenever the element is replaced, so it is RE-APPLIED:
// - after any DOM change in the simulation's document (a React re-render that
//   swaps the element; an `inert` attribute removed by anyone), and
// - after the iframe loads a new document (a rung change reloads it, K4).
// The simulation's model is never touched.
import type { ReachIn } from "./reach-in";

export interface Blocking {
  // Blocks the control. Returns the function that ends THIS block; calling it
  // twice does nothing the second time. Blocks are counted: two blocks on one
  // anchor need both released before `inert` is removed. Blocking an anchor
  // that does not exist yet is allowed — it is blocked when it appears.
  block(testId: string): () => void;
  // Blocks held now, as plain data.
  blocked(): { testId: string; count: number }[];
  // True while a document observer or a load listener is installed. False
  // again once every block is released (nothing is leaked).
  watching(): boolean;
  // Ends every block and removes `inert` from each.
  releaseAll(): void;
}

export function createBlocking(reach: ReachIn): Blocking {
  const counts = new Map<string, number>();
  let stopObserving: (() => void) | null = null;
  let stopLoadListener: (() => void) | null = null;

  const apply = (): void => {
    for (const testId of counts.keys()) reach.setInert(testId, true);
  };

  // Observe the frame's CURRENT document. Called at the first block and again
  // on every load, because a reload replaces the document.
  const watch = (): void => {
    stopObserving?.();
    stopObserving = null;
    const observing = reach.observe(apply);
    if (observing.ok) stopObserving = observing.value;
    apply();
  };

  const unwatch = (): void => {
    stopObserving?.();
    stopObserving = null;
    stopLoadListener?.();
    stopLoadListener = null;
  };

  const releaseOne = (testId: string): void => {
    const count = counts.get(testId);
    if (count === undefined) return;
    if (count > 1) {
      counts.set(testId, count - 1);
      return;
    }
    counts.delete(testId);
    reach.setInert(testId, false);
    if (counts.size === 0) unwatch();
  };

  return {
    block(testId) {
      counts.set(testId, (counts.get(testId) ?? 0) + 1);
      if (!stopLoadListener) stopLoadListener = reach.onLoad(watch);
      if (stopObserving) apply();
      else watch();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        releaseOne(testId);
      };
    },
    blocked: () => Array.from(counts, ([testId, count]) => ({ testId, count })),
    watching: () => stopObserving !== null || stopLoadListener !== null,
    releaseAll() {
      const held = Array.from(counts.keys());
      counts.clear();
      for (const testId of held) reach.setInert(testId, false);
      unwatch();
    },
  };
}
