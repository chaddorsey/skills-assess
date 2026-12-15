// Plan 030 (docs/plans/2026-12-10-030-intro-triads-investigation.md B3.4, B6): the intro sequence on the page, only with
// intro=1 (in flood's and evo's defaults profiles since plan 030 EA; intro=0 turns it off). Unit U6: the shared pure predicates live in evidence/intro-sequence.ts (the flood
// situations, which may import nothing from features/, read them) and flood's reader in
// sims/flooding-model/facts/intro-reader.ts; both are re-exported here, the module B6 names.
//
// Unit U8: the PRESENTER that carries the intro rows a scheduler delivers (flood: engine/external/flood-situations-source.ts
// option `intro`, mounted by features/engine.ts). Family-neutral: it is given the record, the page's single gate, the
// page's intro poser (features/statement-family.ts createIntroTriadPoser), the page's rows and reader port, the start
// control's anchor, and the document. Nothing here writes a word:
//  - R-intro-runs: through the gate, source `rules`: lookAt, then pointAt, the start control's anchor (round 3, the
//    owner's R2-Q3: or the anchor its candidate names, a prescribed setting after a run that flooded nothing); after
//    INTRO_POINT_HOLD_MS Hazbot goes home. Wordless (no `say`, no `setPrompt`).
//  - R-intro-save: the same at the page anchor `page:save-run` ("Save this run"), only while that control is on the page
//    and enabled (the save window is open); else refused (false), and the scheduler records the refusal.
//  - R-intro-triad: the row chosen NOW from the record (evidence/intro-sequence.ts selectIntroTriad, by the saved run;
//    B3.3), refused (false) when none, or when the poser refuses it (the page's rules, a run in progress, the family's
//    size). Else ONE `support` { intent (rival for a misconception target, compare otherwise, as a triad pick's), target:
//    the chosen target, ladderRung 6, source "rules", presenter "sibling", decisionKey "intro:<row>:<saved item>" }, then
//    the row is put up naming it (one familyEnter, ONE showSigns; the student's pick posts the posing with that support,
//    and the card opens: existing). Its `uptake`: "taken" at the answer to the picked posing; "superseded" at another
//    posing first, at a page change, or when a run is started with nothing picked (the signs come down then).
//  - Plan 030 EP (the owner's R4-card-over-signs = wait): once that uptake is written, the first Start sends the intro
//    triad's siblings away (ONE `familyLeave` of the showing's siblings), so the signs are cleared from the screen; the
//    ordinary cards wait until then (evidence/intro-sequence.ts introSignsUp, read by the situations).
// No verdict is shown (B9 Q4's default, INTRO_VERDICT); the card's evidence picker is neither pre-selected nor pointed at
// (B9 Q6/Q9's default, INTRO_PICKER_POINT).
import type { EvidenceDraft, EvidenceEntry, IntroTriadRow, SimRunLifecycle } from "@hazbot/contracts";
import { INTRO_SAVE_ANCHOR, INTRO_SAVE_NUDGES_MAX, introHasClaim, introLiveFor, savedFrom, saveNudgesOn, selectIntroTriad, type IntroReader } from "../evidence/intro-sequence";
import { createFirstFlow, type FirstFlow, type FirstFlowOptions } from "./first-flow";
import type { IntroTriadPoser, TriadPoseResult } from "./statement-family";
import { FLOW_PAGE_ANCHORS } from "./page-anchors";

export * from "../evidence/intro-sequence";

// Plan 031 I3-F7: whether a run of `page` was started (the simulation's own run lifecycle; a companion frame's events are not its).
function runStartedOn(entries: readonly EvidenceEntry[], page: string, lifecycle: SimRunLifecycle): boolean {
  const t = lifecycle.create();
  for (const e of entries) {
    if (e.kind !== "student-event" || (e as { frame?: unknown }).frame !== undefined) continue;
    if (t.observe(e.name, e.data, e.seq).kind === "started" && e.rung === page) return true;
  }
  return false;
}
export { floodIntroReader, floodIntroReaderFor } from "../sims/flooding-model/facts/intro-reader";
// Plan 030 EP: each simulation's port into the sequence (sims/intro-ports.ts).
export { INTRO_PORTS, introPortOf, type IntroPort } from "../sims/intro-ports";

// How long Hazbot stays pointing before going home (as the question point's, features/question-point.ts).
export const INTRO_POINT_HOLD_MS = 10_000;
// Plan 031 iteration 3 (I3-F2): unit N's stable anchor `runs:save` (was page:save-run, the shelf's test id).
export const INTRO_SAVE_SELECTOR = (FLOW_PAGE_ANCHORS[INTRO_SAVE_ANCHOR] as { readonly selector: string }).selector;

type Dispatch = (request: { readonly source: "rules"; readonly action: unknown }) => { readonly completed: Promise<{ readonly ok: boolean }> };
export type IntroRowId = "R-intro-runs" | "R-intro-save" | "R-intro-triad";

export interface IntroPresented {
  readonly row: IntroRowId;
  readonly decisionKey: string;
  // The anchor pointed at, or the triad support's decision key.
  readonly at: string;
}

export interface IntroPresenter {
  // Carries a delivered intro candidate out; false when it could not be shown now.
  // Plan 030 round 3 (the owner's R2-Q3): `point` is the anchor R-intro-runs points at (its candidate's; default Start).
  present(row: IntroRowId, decisionKey: string, point?: string): boolean;
  // What it carried (ids only), for the debug handle.
  carried(): readonly IntroPresented[];
  // Plan 031 iteration 3, I3-F7: whether the first-time flow is pending on the page now (F2: a save point held or still
  // owed; F3: the intro triad owed; F4: the guide active; F5: the celebration playing). The Next Page point waits while
  // it is (main.ts). Without `flow` only F2 and F3 are read.
  pending(): boolean;
  // The flow (I3-F4..F6), when given.
  readonly flow: FirstFlow | null;
  // The latest intro triad's showing, as the poser holds it.
  showing(): ReturnType<IntroTriadPoser["showing"]>;
  // Settles when the acts queued so far have finished (tests).
  idle(): Promise<void>;
  dispose(): void;
}

export function createIntroPresenter(o: {
  readonly record: { entries(): readonly EvidenceEntry[]; append(draft: EvidenceDraft): EvidenceEntry; subscribe(listener: (entry: EvidenceEntry) => void): () => void };
  readonly dispatch: Dispatch;
  readonly poser: IntroTriadPoser;
  // The page now (the situations' page) and its rows (evidence/intro-sequence.ts introRowsOn over the eligible rows).
  readonly page: () => string;
  readonly rows: (page: string) => readonly IntroTriadRow[];
  readonly reader: IntroReader;
  // Whether `sign` may be the poser's target (a statement of the page).
  readonly targetOk: (sign: string) => boolean;
  // A misconception's node kind gives the support's intent "rival".
  readonly nodeKindOf: (id: string) => string | null;
  // The situations' D8 allowance (a triad may come up at a pause past the peak).
  readonly pausedPastPeak: boolean;
  // Whether the open run is paused past the peak now (flood: floodPausedPastPeak). With `pausedPastPeak`, a triad shown
  // at such a pause stays while the pause lasts: a pointer move over the simulation is a student-event too, and took the
  // family away about 3 s after the signs came up (the owner's live report, 2026-12-15; plan 031 iteration 7). The
  // poser's own rule (statement-family.ts `blocked`) already had this allowance; this presenter did not. Absent: never.
  readonly pausedNow?: (entries: readonly EvidenceEntry[]) => boolean;
  // Whether a run is open now (the simulation's facts member).
  readonly runOpen: (entries: readonly EvidenceEntry[]) => boolean;
  // The start control's anchor (flood: "start-stop-button", the one R-first-run points at).
  readonly startAnchor: string;
  readonly doc?: Document;
  readonly timers?: { set(fn: () => void, ms: number): unknown };
  // Plan 030 WA (WP's "seen, not decided", docs/completion/030-WP.md picture w01: on wildfire's engine page Hazbot pointed
  // at Start from the graph panel, where the engine's last episode had left him): true sends him home first (goHome,
  // awaited) before each wordless point, so it is made from home, as on flood and Evolution Readiness. Position only; no
  // word. Absent: exactly as before (flood, Evolution Readiness).
  readonly fromHome?: boolean;
  // Plan 031 iteration 3 (I3-F4, F5, F6; features/first-flow.ts): the first-time flow, a part of this presenter (its act
  // queue and its hold are shared). Absent: none of it (as before).
  readonly flow?: FirstFlowOptions;
}): IntroPresenter {
  const doc = o.doc ?? document;
  const timers = o.timers ?? { set: (fn: () => void, ms: number) => setTimeout(fn, ms) };
  const log: IntroPresented[] = [];
  // Plan 031 I3-F4: a point of this presenter is held (its 10 s), so the flow waits its turn.
  let held = false;
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (f: () => Promise<void>): void => {
    queue = queue.then(f).catch((e: unknown) => console.warn("intro sequence: an act failed:", e));
  };
  const point = (anchor: string): void => {
    const target = { kind: "anchor", id: anchor } as const;
    enqueue(async () => {
      if (o.fromHome === true) await o.dispatch({ source: "rules", action: { type: "goHome" } }).completed;
      const look = await o.dispatch({ source: "rules", action: { type: "lookAt", target } }).completed;
      if (!look.ok) return;
      await o.dispatch({ source: "rules", action: { type: "pointAt", target } }).completed;
      // Plan 030 BR2 (BR-save-point-aim, traced in docs/completion/030-BR2.md): Hazbot's pointAt is a fixed "point"
      // clip played where he stands (packages/stage character.ts pointAt: a three-quarter turn, the gaze, the clip), so
      // from home it cannot reach a control above him in the notebook column. The page's other points at page anchors
      // (the flood tour's `page:question`, `page:notebook`: sims/flooding-model/scripts.ts fiveSteps) ring the control
      // with `pulse`; so does this point now, cleared before he goes home. Was: lookAt and pointAt only.
      await o.dispatch({ source: "rules", action: { type: "pulse", anchor: anchor as never } }).completed;
      held = true;
      timers.set(
        () =>
          enqueue(async () => {
            await o.dispatch({ source: "rules", action: { type: "clearPulse" } }).completed;
            await o.dispatch({ source: "rules", action: { type: "goHome" } }).completed;
            held = false;
          }),
        INTRO_POINT_HOLD_MS,
      );
    });
  };

  // The triad's support awaiting its uptake (see the header): its seq, and the posing the pick opened (null before).
  let open: { support: number; posed: number | null } | null = null;
  const uptake = (outcome: "taken" | "superseded") => {
    const s = open!.support;
    open = null;
    o.record.append({ kind: "uptake", supportSeq: s, outcome });
  };
  // Plan 030 EP (the owner's round-4 R4-card-over-signs = wait, "Yes: the ordinary card waits until the signs are
  // cleared"): the siblings standing with the intro triad's signs (its showing), until they are sent away. Nothing
  // cleared them before: a pick lowers the other signs (they rest on screen, features/family.ts `lowerSigns`) and an
  // unpicked showing's signs are lowered at the next Start (statement-family.ts, T3). Now, at the first Start after the
  // intro triad is answered or passed by (its uptake written), the family leaves (`familyLeave` of the showing's
  // siblings, the leave "Change my mind" uses). The ordinary cards the situations hold meanwhile read the record's
  // showSigns and familyLeave (evidence/intro-sequence.ts introSignsUp). A page change or a load rebuilds the stage.
  let standing: readonly string[] | null = null;
  // A run that takes an unpicked triad away: open, and not the pause past the peak the triad was allowed to come up at.
  const runBlocks = (): boolean => {
    const entries = o.record.entries();
    if (!o.runOpen(entries)) return false;
    return !(o.pausedPastPeak && o.pausedNow !== undefined && o.pausedNow(entries));
  };
  const unsubscribe = o.record.subscribe((e) => {
    if (e.kind === "rung" || e.kind === "session") standing = null;
    // Plan 031 unit N (N8): a pick of the showing's sign sends its siblings away at once (features/statement-family.ts
    // createTriadPoser), so they no longer stand to be sent away at the next Start.
    if (e.kind === "sign-pick" && standing !== null && o.poser.showing()?.shownSeq === e.shownSeq) standing = null;
    if (open === null) return leaveAtStart(e);
    if (e.kind === "rung") return uptake("superseded");
    if (e.kind === "statement") {
      if (e.response === null) {
        if (open.posed === null && e.supportSeq === open.support) open.posed = e.seq;
        else uptake("superseded");
      } else if (open.posed !== null && e.posedSeq === open.posed) uptake("taken");
      return;
    }
    if (e.kind === "student-event" && open.posed === null && o.poser.showing() !== null && runBlocks()) uptake("superseded");
    if (open === null) leaveAtStart(e);
  });
  function leaveAtStart(e: EvidenceEntry): void {
    if (standing === null || e.kind !== "student-event" || !runBlocks()) return;
    const siblings = standing;
    standing = null;
    enqueue(async () => {
      await o.dispatch({ source: "rules", action: { type: "familyLeave", siblings } }).completed;
    });
  }

  const presentTriad = (decisionKey: string): boolean => {
    const entries = o.record.entries();
    const page = o.page();
    // Plan 031 iteration 3, I3-F3: no intro triad for a student who already has a claim (pinned or posted, not discarded).
    if (introHasClaim(entries)) return false;
    const choice = selectIntroTriad({ entries, page, rows: o.rows(page), reader: o.reader, targetOk: o.targetOk });
    if (choice === null) return false;
    const extra = o.pausedPastPeak ? { pausedPastPeak: true } : undefined;
    if (o.poser.whyNot(choice.row, choice.target, extra) !== null) return false;
    if (open !== null) uptake("superseded");
    const support = o.record.append({
      kind: "support",
      intent: o.nodeKindOf(choice.target) === "misconception" ? "rival" : "compare",
      target: choice.target as never,
      ladderRung: 6,
      source: "rules",
      presenter: "sibling",
      decisionKey: choice.decisionKey,
    });
    open = { support: support.seq, posed: null };
    log.push({ row: "R-intro-triad", decisionKey, at: choice.decisionKey });
    enqueue(async () => {
      const r: TriadPoseResult = await o.poser.pose(choice.row, choice.target, { supportSeq: support.seq, ...(extra ?? {}) });
      if (!r.ok && open !== null && open.support === support.seq) uptake("superseded");
      // Plan 030 EP (R4-card-over-signs): the showing's siblings stand until sent away (see `standing`).
      if (r.ok) standing = r.showing.signs.map((x) => x.sibling);
    });
    return true;
  };

  const flow: FirstFlow | null =
    o.flow === undefined
      ? null
      : createFirstFlow({ ...o.flow, record: o.record, dispatch: o.dispatch, doc, timers, page: o.page, runOpen: o.runOpen, presenterHolding: () => held, enqueue });
  const introPending = (): boolean => {
    if (held) return true;
    const entries = o.record.entries();
    const page = o.page();
    const rows = o.rows(page);
    if (rows.length === 0 || o.flow === undefined) return false;
    const saved = savedFrom(entries, page).length;
    // F2 owed: a run of the page was started (a family's close may be a pause, which its lifecycle does not count as
    // closed: Evolution Readiness), nothing saved, fewer than the cap of save points made.
    if (saved === 0) return runStartedOn(entries, page, o.flow.lifecycle) && saveNudgesOn(entries, page) < INTRO_SAVE_NUDGES_MAX;
    return introLiveFor(entries, rows, false);
  };

  return {
    pending: () => introPending() || (flow?.active() ?? false),
    flow,
    present(row, decisionKey, at) {
      if (row === "R-intro-triad") return presentTriad(decisionKey);
      if (row === "R-intro-save") {
        const el = doc.querySelector<HTMLButtonElement>(INTRO_SAVE_SELECTOR);
        if (el === null || el.disabled || el.hidden) return false;
        point(INTRO_SAVE_ANCHOR);
      } else point(at ?? o.startAnchor);
      log.push({ row, decisionKey, at: row === "R-intro-save" ? INTRO_SAVE_ANCHOR : (at ?? o.startAnchor) });
      return true;
    },
    carried: () => log.map((x) => ({ ...x })),
    showing: () => o.poser.showing(),
    idle: () => queue,
    dispose() {
      unsubscribe();
      flow?.dispose();
      o.poser.dispose();
    },
  };
}
