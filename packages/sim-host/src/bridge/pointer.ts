// UNIT 10 ADDITION (minimal): whether a pointer is down on the simulation, and
// a call back when one goes down. Unit 10 needs both — `view` is refused while
// the student is dragging (plan "Interaction defaults", R29), and a highlight
// is cleared when the student next acts on the simulation — and the bridge had
// no way to observe pointer state. Only `reach-in.ts` touches the frame's
// document; this file keeps the state and re-listens after every reload, as
// `blocking.ts` re-applies `inert`.
//
// Listening starts lazily, on the first call to any method, and continues
// until `stop()`. A reload resets the state to "up" (the old document's
// pointer is gone).
import type { ReachIn } from "./reach-in";

export interface PointerWatch {
  // True between a `pointerdown` and the next `pointerup`/`pointercancel` in
  // the simulation's document.
  isDown(): boolean;
  // Calls back on every `pointerdown` in the simulation's document. Returns
  // the function that removes this listener.
  onDown(listener: () => void): () => void;
  // True while listening to the frame (a document listener or a load listener).
  watching(): boolean;
  // Stops listening and drops every listener.
  stop(): void;
}

export function createPointerWatch(reach: ReachIn): PointerWatch {
  let down = false;
  const listeners = new Set<() => void>();
  let stopDocument: (() => void) | null = null;
  let stopLoad: (() => void) | null = null;

  const onPhase = (phase: "down" | "up"): void => {
    down = phase === "down";
    if (!down) return;
    for (const listener of Array.from(listeners)) {
      try {
        listener();
      } catch (error) {
        console.warn("pointer listener failed:", error);
      }
    }
  };

  // Listen to the frame's CURRENT document. Called at start and on every load.
  const attach = (): void => {
    stopDocument?.();
    stopDocument = null;
    down = false;
    const listening = reach.onPointer(onPhase);
    if (listening.ok) stopDocument = listening.value;
  };

  const ensure = (): void => {
    if (stopLoad) return;
    stopLoad = reach.onLoad(attach);
    attach();
  };

  return {
    isDown() {
      ensure();
      // Not yet listening (frame not loaded): no pointer can be down on it.
      if (!stopDocument) attach();
      return down;
    },
    onDown(listener) {
      ensure();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    watching: () => stopDocument !== null || stopLoad !== null,
    stop() {
      stopDocument?.();
      stopDocument = null;
      stopLoad?.();
      stopLoad = null;
      listeners.clear();
      down = false;
    },
  };
}
