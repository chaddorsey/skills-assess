// Plan 030, Part C (docs/plans/2026-12-10-030-intro-triads-investigation.md C3, units C-U3 and C-U5; the owner's answers
// in "Owner's answers on the arc": C-point yes, "Hazbot points, wordlessly, at the adapt and write-your-own controls ...
// within the move budget"): the PRESENTER that carries the arc's two rows (engine/external/flood-situations.ts
// FLOOD_ADAPT_ROW, FLOOD_AUTHOR_ROW) once the scheduler delivers them, only with intro=1 (in flood's and evo's defaults profiles since plan 030 EA; intro=0 turns it off).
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
  // Plan 030 EP (the owner's R4-adapt-why = retry): "held" while the card's "Why?" box hides "Test this"; "fired" once
  // the point was made after it closed; "dropped" when it could not be made then (see `present`). Absent: pointed at
  // once, as before.
  readonly held?: "held" | "fired" | "dropped";
}

export interface ArcPresenter {
  // Plan 030 EA: `statement`, when given (R-adapt raised at a run's close on the rows path), is the statement whose card
  // must hold the control: the point is made only on that card (its `data-statement`); else refused. Absent: any card,
  // as before (flood raises R-adapt at the answer, on the card just answered).
  present(row: ArcRowId, decisionKey: string, anchor: string, statement?: string | null): boolean;
  carried(): readonly ArcPresented[];
  idle(): Promise<void>;
}

// Plan 030 EP (the owner's round-4 answer R4-adapt-why = retry, "Yes: hold it and fire when \"Why?\" closes";
// docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json, rows as seen in
// docs/pedagogy/review/evo-round-4-2026-12-11/extra-sections.json): whether the control of `anchor` is on the page but
// hidden only because its statement card's "Why?" box is open (features/statement.ts: the card's root carries
// `data-mode`, "why" while the box is open, and `syncTest` hides "Test this" while the mode is not "ask").
export function arcHiddenByWhy(anchor: string, doc: Document = document): boolean {
  const loc = ARC_PAGE_ANCHORS[anchor];
  if (loc === undefined || loc.by !== "css") return false;
  const el = doc.querySelector<HTMLElement>(loc.selector);
  if (el === null || !el.isConnected) return false;
  return el.closest<HTMLElement>("[data-mode]")?.dataset.mode === "why";
}

// Plan 030 EA: whether the control of `anchor` sits on the card of `statement` (the card root's `data-statement`).
export function arcOnCard(anchor: string, statement: string, doc: Document = document): boolean {
  const loc = ARC_PAGE_ANCHORS[anchor];
  if (loc === undefined || loc.by !== "css") return false;
  const el = doc.querySelector<HTMLElement>(loc.selector);
  return el !== null && el.closest<HTMLElement>("[data-statement]")?.dataset.statement === statement;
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
  // Plan 030 EP (R4-adapt-why): whether a run is open now (the simulation's facts member). A point held behind "Why?" is
  // dropped, not made, if a run is open when "Why?" closes (the arc's points never come during a run). Absent: never.
  readonly runOpen?: () => boolean;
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
  // Plan 030 EP (R4-adapt-why = retry): the one R-adapt point held while "Why?" is open, and what watches for it to close.
  let holding: { readonly entry: { -readonly [K in keyof ArcPresented]: ArcPresented[K] }; readonly stop: () => void } | null = null;
  const settle = (outcome: "fired" | "dropped"): void => {
    if (holding === null) return;
    const h = holding;
    holding = null;
    h.stop();
    h.entry.held = outcome;
    if (outcome === "fired") point(h.entry.at);
  };
  const check = (): void => {
    if (holding === null) return;
    const anchor = holding.entry.at;
    if (arcControlShown(anchor, doc)) return settle(o.runOpen?.() === true ? "dropped" : "fired");
    if (!arcHiddenByWhy(anchor, doc)) settle("dropped");
  };
  const hold = (entry: ArcPresented & { held: "held" }): void => {
    // A newer hold replaces an older one (one card, one "Test this").
    if (holding !== null) settle("dropped");
    const View = doc.defaultView;
    const observer = View?.MutationObserver ? new View.MutationObserver(() => check()) : null;
    observer?.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-mode", "hidden", "disabled"] });
    holding = { entry, stop: () => observer?.disconnect() };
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
    present(row, decisionKey, anchor, statement) {
      if (typeof statement === "string" && !arcOnCard(anchor, statement, doc)) return false;
      if (!arcControlShown(anchor, doc)) {
        // Plan 030 EP (the owner's R4-adapt-why = retry): R-adapt falling due while the card's "Why?" box hides "Test
        // this" is HELD (accepted now, so the scheduler counts it delivered) and the point is made when "Why?" closes and
        // "Test this" shows. Dropped instead if the control is gone or hidden for another reason first, or a run is open
        // then, or a newer hold replaces it. Was: refused (false) and lost for that run.
        if (row === "R-adapt" && arcHiddenByWhy(anchor, doc)) {
          const entry = { row, decisionKey, at: anchor, held: "held" as const };
          log.push(entry);
          hold(entry);
          return true;
        }
        return false;
      }
      point(anchor);
      log.push({ row, decisionKey, at: anchor });
      return true;
    },
    carried: () => log.map((x) => ({ ...x })),
    idle: () => queue,
  };
}
