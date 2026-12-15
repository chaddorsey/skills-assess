// Plan 030, Part C (docs/plans/2026-12-10-030-intro-triads-investigation.md C3, units C-U3 and C-U5; the owner's answers
// in "Owner's answers on the arc": C-point yes, "Hazbot points, wordlessly, at the adapt and write-your-own controls ...
// within the move budget"): the PRESENTER that carries the arc's row (engine/external/flood-situations.ts
// FLOOD_AUTHOR_ROW) once the scheduler delivers it, only with intro=1 (in flood's and evo's defaults profiles since plan 030 EA; intro=0 turns it off).
//
// Nothing here writes a word: through the page's gate, source `rules`, lookAt then pointAt at the row's page anchor
// (features/page-anchors.ts ARC_PAGE_ANCHORS: the words box for R-author); after ARC_POINT_HOLD_MS Hazbot goes home. No
// `say`, no `setPrompt`, no support entry (a point is not a posing). Only while the control is on the page and shown (not
// hidden, not inside a hidden region, not disabled); else refused (false), and the scheduler records the refusal.
// Family-neutral: it is given the gate, the document and the anchors.
//
// Plan 031 unit M (M2; the owner, 2026-12-15, verbatim: "2) Retire the nudge"; docs/completion/031-M.md): R-adapt (the
// point at the card's "Test this") is RETIRED. Removed here with what served it only: the row id "R-adapt", the
// `statement` argument (the point only on that statement's card, `arcOnCard`), and plan 030 EP's hold behind "Why?"
// (R4-adapt-why = retry: `arcHiddenByWhy`, the held / fired / dropped outcome, the `runOpen` option).
import { ARC_PAGE_ANCHORS } from "./page-anchors";

export const ARC_POINT_HOLD_MS = 10_000;

type Dispatch = (request: { readonly source: "rules"; readonly action: unknown }) => { readonly completed: Promise<{ readonly ok: boolean }> };
export type ArcRowId = "R-author";

export interface ArcPresented {
  readonly row: ArcRowId;
  readonly decisionKey: string;
  readonly at: string;
}

export interface ArcPresenter {
  present(row: ArcRowId, decisionKey: string, anchor: string): boolean;
  carried(): readonly ArcPresented[];
  idle(): Promise<void>;
}

// Whether the control of a page anchor is on the page and shown now.
export function arcControlShown(anchor: string, doc: Document = document): boolean {
  const loc = ARC_PAGE_ANCHORS[anchor];
  if (loc === undefined || loc.by !== "css") return false;
  const el = doc.querySelector<HTMLElement>(loc.selector);
  if (el === null || !el.isConnected || el.closest("[hidden]") !== null) return false;
  return !(el as HTMLButtonElement).disabled;
}

export function createArcPresenter(o: {
  readonly dispatch: Dispatch;
  readonly doc?: Document;
  readonly timers?: { set(fn: () => void, ms: number): unknown };
  // Plan 030 WA (WP's "seen, not decided": on wildfire's engine page Hazbot pointed from wherever the engine's last episode
  // had left him, docs/completion/030-WP.md picture w01): true sends him home first (goHome, awaited) so the point is made
  // from home, as on flood and Evolution Readiness, where nothing leaves him elsewhere. Position only; no word. Absent:
  // exactly as before (flood, Evolution Readiness, the Lab).
  readonly fromHome?: boolean;
}): ArcPresenter {
  const doc = o.doc ?? document;
  const timers = o.timers ?? { set: (fn: () => void, ms: number) => setTimeout(fn, ms) };
  const log: ArcPresented[] = [];
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (f: () => Promise<void>): void => {
    queue = queue.then(f).catch((e: unknown) => console.warn("arc: an act failed:", e));
  };
  function point(anchor: string): void {
    const target = { kind: "anchor", id: anchor } as const;
    enqueue(async () => {
      if (o.fromHome === true) await o.dispatch({ source: "rules", action: { type: "goHome" } }).completed;
      const look = await o.dispatch({ source: "rules", action: { type: "lookAt", target } }).completed;
      if (!look.ok) return;
      await o.dispatch({ source: "rules", action: { type: "pointAt", target } }).completed;
      // Plan 030 BR2 (BR-save-point-aim): the control is ringed (`pulse`), as the intro points and the flood tour's page
      // points are; the ring is cleared before he goes home. Was: lookAt and pointAt only (features/intro-sequence.ts).
      await o.dispatch({ source: "rules", action: { type: "pulse", anchor: anchor as never } }).completed;
      timers.set(
        () =>
          enqueue(async () => {
            await o.dispatch({ source: "rules", action: { type: "clearPulse" } }).completed;
            await o.dispatch({ source: "rules", action: { type: "goHome" } }).completed;
          }),
        ARC_POINT_HOLD_MS,
      );
    });
  }
  return {
    present(row, decisionKey, anchor) {
      if (!arcControlShown(anchor, doc)) return false;
      point(anchor);
      log.push({ row, decisionKey, at: anchor });
      return true;
    },
    carried: () => log.map((x) => ({ ...x })),
    idle: () => queue,
  };
}
