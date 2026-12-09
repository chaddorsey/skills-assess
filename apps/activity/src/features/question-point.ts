// Plan 021, unit OX4 (OX-D2 best guess (b), taken by the owner on 2026-12-09; docs/completion/021-OX4.md): Hazbot's ONE
// WORDLESS POINT at the question field when a run starts on the open page with no question in force (the situations'
// row R-question, engine/external/flood-situations.ts FLOOD_QUESTION_ROW). A nudge, never a hold: nothing is disabled,
// no word is said, and the student may run on without a question (plan 021 section 11 rejects gating Start).
//
// THE TARGET: the central question's band (features/question.ts, `data-testid="central-question"`), a control of OUR
// page, is the page anchor `page:question`. ONE SOURCE for that anchor: features/page-anchors.ts (plan 021 OX5's table,
// PAGE_ANCHORS); main.ts adds the page anchors to the actions' vocabulary with tour=1 (OX5) or, for this point, with
// question=1 and open-statements=1 on an open page (withPageTargets's `also`). OX4 first built its own copy here
// (`withPageAnchor`); it was removed at the merge with OX5 so one id has one locator.
//
// THE ACT: through the single gate, source `rules`: lookAt, then pointAt, the band; after QUESTION_POINT_HOLD_MS (or at
// once if the band is gone) Hazbot goes home. No `say`, no `setPrompt`. The record holds the two `action-dispatched`
// entries, as for every point.
import { PAGE_ANCHORS } from "./page-anchors";

export const QUESTION_ANCHOR = "page:question";
export const QUESTION_BAND_SELECTOR = (PAGE_ANCHORS[QUESTION_ANCHOR] as { readonly selector: string }).selector;
// How long Hazbot stays pointing before going home (as the resource tray's usher, features/resources.ts USHER_HOLD_MS).
export const QUESTION_POINT_HOLD_MS = 10_000;

const TARGET = { kind: "anchor", id: QUESTION_ANCHOR } as const;

type Dispatch = (request: { readonly source: "rules"; readonly action: unknown }) => { readonly completed: Promise<{ readonly ok: boolean }> };

export interface QuestionPoint {
  // Carries a delivered R-question out; false when the band is not on the page now (the scheduler records a refusal).
  present(decisionKey: string): boolean;
  // Settles when the acts queued so far have finished (tests).
  idle(): Promise<void>;
}

export function createQuestionPoint(doc: Document, dispatch: Dispatch, timers: { set(fn: () => void, ms: number): unknown } = { set: (fn, ms) => setTimeout(fn, ms) }): QuestionPoint {
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (f: () => Promise<void>): void => {
    queue = queue.then(f).catch((e: unknown) => console.warn("question point: an act failed:", e));
  };
  return {
    present() {
      if (doc.querySelector(QUESTION_BAND_SELECTOR) === null) return false;
      enqueue(async () => {
        const look = await dispatch({ source: "rules", action: { type: "lookAt", target: TARGET } }).completed;
        if (!look.ok) return;
        await dispatch({ source: "rules", action: { type: "pointAt", target: TARGET } }).completed;
        timers.set(() => enqueue(async () => void (await dispatch({ source: "rules", action: { type: "goHome" } }).completed)), QUESTION_POINT_HOLD_MS);
      });
      return true;
    },
    idle: () => queue,
  };
}
