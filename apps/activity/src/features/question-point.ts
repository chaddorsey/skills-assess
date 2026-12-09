// Plan 021, unit OX4 (OX-D2 best guess (b), taken by the owner on 2026-12-09; docs/completion/021-OX4.md): Hazbot's ONE
// WORDLESS POINT at the question field when a run starts on the open page with no question in force (the situations'
// row R-question, engine/external/flood-situations.ts FLOOD_QUESTION_ROW). A nudge, never a hold: nothing is disabled,
// no word is said, and the student may run on without a question (plan 021 section 11 rejects gating Start).
//
// THE TARGET: the central question's band (features/question.ts, `data-testid="central-question"`) is a control of OUR
// page, not of the simulation, so it joins the actions' vocabulary as the anchor `page:question` (a css locator),
// located on our page, as plan 016 L7 added the companion's model tabs (`withPageAnchor` below, the same seam:
// features/actions.ts CompanionTargets). Only on a page that may show the point (main.ts: question=1 on an open page);
// everywhere else the vocabulary and the actions are exactly as before.
//
// THE ACT: through the single gate, source `rules`: lookAt, then pointAt, the band; after QUESTION_POINT_HOLD_MS (or at
// once if the band is gone) Hazbot goes home. No `say`, no `setPrompt`. The record holds the two `action-dispatched`
// entries, as for every point.
import type { AnchorLookup, SimVocabulary } from "@hazbot/contracts";
import type { CompanionTargets } from "./actions";

export const QUESTION_ANCHOR = "page:question";
export const QUESTION_BAND_SELECTOR = '[data-testid="central-question"]';
// How long Hazbot stays pointing before going home (as the resource tray's usher, features/resources.ts USHER_HOLD_MS).
export const QUESTION_POINT_HOLD_MS = 10_000;

const TARGET = { kind: "anchor", id: QUESTION_ANCHOR } as const;

// The actions' targets with the question band added as an anchor located on our page. `base`: the companion's targets
// (companion=), or none; every other anchor is the base's (or the simulation's) exactly as before.
export function withPageAnchor(doc: Document, vocabulary: SimVocabulary, base: CompanionTargets | undefined): CompanionTargets {
  const anchors = { ...(base?.vocabulary ?? vocabulary).anchors, [QUESTION_ANCHOR]: { by: "css", selector: QUESTION_BAND_SELECTOR } as const };
  return {
    vocabulary: { ...(base?.vocabulary ?? vocabulary), anchors },
    anchorRect(id: string): AnchorLookup | null {
      if (id !== QUESTION_ANCHOR) return base?.anchorRect(id) ?? null;
      const el = doc.querySelector(QUESTION_BAND_SELECTOR);
      const r = el?.getBoundingClientRect();
      if (!el || !el.isConnected || !r || r.width <= 0 || r.height <= 0) return { found: false, testId: id };
      return { found: true, testId: id, rect: { x: r.left, y: r.top, width: r.width, height: r.height } };
    },
    inView: (action) => base?.inView(action) ?? null,
  };
}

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
