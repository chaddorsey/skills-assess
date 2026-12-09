// Plan 009, unit M2 (2026-12-02, the orchestrator's reading of the defect in
// docs/completion/009-M2.md): when a page's tour may start.
//
// The defect: "ready" was Hazbot on the stage, `bridge.ready()` and no next
// page loading. About 15 s after `bridge.ready()` the simulation's canvas
// changes size (measured: every region point scaled by about 1.65 about the
// frame's top-left), so a tour that started at once found zone 1's centroid
// off-screen and its `lookAt`/`pointAt region:zone:1` was refused.
//
// The rule (pure; tour-mount.ts polls it every 250 ms):
//  - "basic": Hazbot on the stage, the bridge ready, no page loading (as before);
//  - then "settled": every target the tour names resolves to a point (as
//    lookAt/pointAt locate it) inside the simulation frame's box, and each
//    point is within SETTLE_PX of where it was at the previous check (two
//    consecutive checks agreeing). A `surface` target (Hazbot's home, the
//    surface's cells) lies outside the frame by design: it must resolve only;
//  - limits, so a tour can never hold the page (and the engine, which does
//    nothing while a tour waits) for ever: the tour starts anyway
//    SETTLE_LIMIT_MS after "basic" first held, or HARD_LIMIT_MS after it
//    began to wait if "basic" never holds. A target still not found then is
//    refused by its realiser and recorded `action-rejected`, as before.
//
// The limits, justified:
//  - SETTLE_LIMIT_MS 30 s: twice the canvas resize measured on A2P3 and A2P5
//    (14-16 s after the tour would have started, runs of 2026-12-02), so a
//    resize like it is waited out with room on a loaded machine, while a page
//    whose target is truly absent waits no more than half a minute (the
//    student can act at any moment, which stops a waiting tour at once).
//  - HARD_LIMIT_MS 5 min: only for a page that never becomes basically ready
//    (the simulation never loads). It is not a tour's timing: under the e2e
//    machine's load the simulation took about 80 s to become ready, and a
//    page change about 25 s to answer the first hello, so a short hard limit
//    would start tours into a loading page. Five minutes still bounds how
//    long the engine can be held off.
import type { Point, Rect, Target } from "@hazbot/contracts";
import type { Script } from "../sources/script/language";
import { onOurPage } from "./page-anchors";

export const READY_POLL_MS = 250;
export const SETTLE_PX = 1;
export const SETTLE_LIMIT_MS = 30_000;
export const HARD_LIMIT_MS = 300_000;

// Every target the script names: lookAt/pointAt/moveTo/stepTo `target`s and
// `pulse` anchors (as anchor targets), in order, each once.
export function tourTargets(script: Script): Target[] {
  const out: Target[] = [];
  const seen = new Set<string>();
  const add = (t: Target) => {
    const key = JSON.stringify(t);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(t);
    }
  };
  const visit = (steps: Script["steps"]) => {
    for (const s of steps) {
      if (s.kind === "on") visit(s.steps as Script["steps"]);
      if (s.kind !== "action") continue;
      const a = s.action as { type: string; target?: Target; anchor?: string };
      if (a.target && typeof a.target === "object") add(a.target);
      else if (a.type === "pulse" && typeof a.anchor === "string") add({ kind: "anchor", id: a.anchor } as Target);
    }
  };
  visit(script.steps);
  return out;
}

const inside = (p: Point, r: Rect): boolean => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

// Where each target is now, as one check sees it: null if it does not resolve,
// or (other than a surface target) resolves outside the frame.
// Plan 021, unit OX5: an anchor on our page (a page anchor `page:<name>` or a model tab `model-tab:<tab>`,
// features/page-anchors.ts `onOurPage`) is placed as a surface target is: it must resolve only. Was: only `surface`.
export function placed(targets: readonly Target[], points: readonly (Point | null)[], frame: Rect): (Point | null)[] {
  return targets.map((t, i) => {
    const p = points[i] ?? null;
    if (!p) return null;
    return t.kind === "surface" || (t.kind === "anchor" && onOurPage(t.id)) || inside(p, frame) ? p : null;
  });
}

// Two consecutive checks agree: every target placed in both, none moved more than SETTLE_PX.
export function settled(previous: readonly (Point | null)[] | null, now: readonly (Point | null)[]): boolean {
  if (!previous || previous.length !== now.length) return false;
  return now.every((p, i) => {
    const q = previous[i];
    return !!p && !!q && Math.abs(p.x - q.x) <= SETTLE_PX && Math.abs(p.y - q.y) <= SETTLE_PX;
  });
}

export interface ReadyState {
  // ms when waiting began, and when "basic" first held (null until it does).
  readonly since: number;
  readonly basicSince: number | null;
  // The previous check's placements (null until "basic" holds).
  readonly previous: readonly (Point | null)[] | null;
}
export type ReadyVerdict = "wait" | "settled" | "settle-limit" | "hard-limit";

export const startReady = (now: number): ReadyState => ({ since: now, basicSince: null, previous: null });

// One check. `look` is read only when "basic" holds (the targets cannot be
// located before the simulation is ready).
export function checkReady(
  state: ReadyState,
  now: number,
  basic: boolean,
  look: () => (Point | null)[],
): { state: ReadyState; verdict: ReadyVerdict } {
  if (!basic) {
    if (now - state.since >= HARD_LIMIT_MS) return { state, verdict: "hard-limit" };
    // A page that stops being ready (a page change began) starts its settle again.
    return { state: { ...state, basicSince: null, previous: null }, verdict: "wait" };
  }
  const basicSince = state.basicSince ?? now;
  const current = look();
  const next: ReadyState = { since: state.since, basicSince, previous: current };
  if (settled(state.previous, current)) return { state: next, verdict: "settled" };
  if (now - basicSince >= SETTLE_LIMIT_MS) return { state: next, verdict: "settle-limit" };
  if (now - state.since >= HARD_LIMIT_MS) return { state: next, verdict: "hard-limit" };
  return { state: next, verdict: "wait" };
}
