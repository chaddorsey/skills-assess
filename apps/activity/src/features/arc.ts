// Plan 030, Part C (docs/plans/2026-12-10-030-intro-triads-investigation.md C3, units C-U3 and C-U5; the owner's answers
// in "Owner's answers on the arc": C-point yes, "Hazbot points, wordlessly, at the adapt and write-your-own controls ...
// within the move budget"): the PRESENTER that carries the arc's two rows (engine/external/flood-situations.ts
// FLOOD_ADAPT_ROW, FLOOD_AUTHOR_ROW) once the scheduler delivers them, only with intro=1 (in no defaults profile).
//
// Nothing here writes a word: through the page's gate, source `rules`, lookAt then pointAt at the row's page anchor
// (features/page-anchors.ts ARC_PAGE_ANCHORS: "Test this" for R-adapt, the words box for R-author); after
// ARC_POINT_HOLD_MS Hazbot goes home. No `say`, no `setPrompt`, no support entry (a point is not a posing). Only while the
// control is on the page and shown (not hidden, not inside a hidden region, not disabled); else refused (false), and the
// scheduler records the refusal. Family-neutral: it is given the gate, the document and the anchors.
import { ARC_PAGE_ANCHORS } from "./page-anchors";

export const ARC_POINT_HOLD_MS = 10_000;

type Dispatch = (request: { readonly source: "rules"; readonly action: unknown }) => { readonly completed: Promise<{ readonly ok: boolean }> };
export type ArcRowId = "R-adapt" | "R-author";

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

export function createArcPresenter(o: { readonly dispatch: Dispatch; readonly doc?: Document; readonly timers?: { set(fn: () => void, ms: number): unknown } }): ArcPresenter {
  const doc = o.doc ?? document;
  const timers = o.timers ?? { set: (fn: () => void, ms: number) => setTimeout(fn, ms) };
  const log: ArcPresented[] = [];
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (f: () => Promise<void>): void => {
    queue = queue.then(f).catch((e: unknown) => console.warn("arc: an act failed:", e));
  };
  return {
    present(row, decisionKey, anchor) {
      if (!arcControlShown(anchor, doc)) return false;
      const target = { kind: "anchor", id: anchor } as const;
      enqueue(async () => {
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
      log.push({ row, decisionKey, at: anchor });
      return true;
    },
    carried: () => log.map((x) => ({ ...x })),
    idle: () => queue,
  };
}
