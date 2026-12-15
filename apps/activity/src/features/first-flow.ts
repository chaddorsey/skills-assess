// Plan 031 iteration 3, unit F (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "iteration
// 3", I3-F4, I3-F5, I3-F6; docs/completion/031-F.md). The owner, 2026-12-14, verbatim (the parts this module builds):
//   "Once the user has chosen a claim, we'd ideally like to prompt them through their first attaching and claim posting
//   process. That means sensing whether they have a run that supports the claim (if agreed) or contradicts the claim (if
//   disagree) and then--after the claim is pinned, or if needed after a qualifying run is completed--ringing the Attach
//   saved runs button, then the runs box, then the choose... pulldown after the checkbox is checked, then the Attach
//   button, then the Post my claim button. Once the user has posted their first claim, the posted claim pill should pulse
//   and the robot should do a significant celebration. ... if the user has not yet opened the storyboard but has
//   accumulated three or more runs in the drawer, the storyboard button should blink and the robot should point from home
//   toward the pulsing storyboard button until the user opens it."
//
// NOT A PARALLEL MECHANISM: this is a part of the intro presenter (features/intro-sequence.ts createIntroPresenter
// creates it when given `flow`, shares its act queue and its hold, and reads the same reader port and switch: intro=1).
// So it exists exactly where the intro presenter does: flood (every page), Evolution Readiness (its rows path, every
// page), wildfire (the engine's page, every page). The Lab face has no intro presenter (its curriculum face has no intro
// rows: features/engine.ts introCurriculumRefusal), so none of this runs there (row F-lab).
//
// Everything is WORDLESS (no `say`, no prompt): lookAt, pointAt, `pulse` at a stable page anchor (unit N's
// `data-anchor` names, features/page-anchors.ts FLOW_PAGE_ANCHORS), `emote`, goHome. Nothing is written to the record
// except what the gate writes for every action. Everything it remembers is read from the record, except whether the
// storyboard was ever opened (the record holds that only when the student edited it): a mark in the user's marks storage
// (users/seam.ts userMarks, where the storyboard keeps its own working copy), key `hazbot-flow:storyboard-opened:<curriculum>`.
//
// TURNS: a ring of this module is made only when no run is open, the page is not busy (a tour, the opening, a re-opened
// deck: main.ts busyOf), the family is not on the stage (a triad's signs, a "Change my mind" table: the record's
// familyEnter / showSigns / changeMyMind since the last familyLeave of the visit, as features/next-point.ts reads it), the
// intro presenter holds no point, and no other feature's ring is up (a `pulse` of an anchor not this module's, in the
// visit, not followed by a `clearPulse`). The celebration (F5) is the student's own moment and is made at once.
import type { EvidenceEntry, SimRunLifecycle } from "@hazbot/contracts";
import { closedRunsOn, INTRO_SAVE_ANCHOR, savedFrom, type IntroReader } from "../evidence/intro-sequence";
import { closedRunQualifies, firstAttachReading, isFirstPost, keptRunCount, storyboardEditedInRecord, STORYBOARD_NUDGE_RUNS, type FirstAttachNeed } from "../evidence/first-flow";

export const FLOW_POINT_HOLD_MS = 10_000;
export const FLOW_CHECK_MS = 1_000;
// The storyboard ring, once cleared by another feature, is made again no sooner than this.
export const FLOW_STORYBOARD_REPEAT_MS = 60_000;
// I3-F4's ring order (unit N's anchors).
export const FIRST_ATTACH_STEPS = ["claim:attach-open", "claim:runs-box", "claim:run-choose", "claim:attach", "claim:post"] as const;
export type FirstAttachStep = (typeof FIRST_ATTACH_STEPS)[number];
export const FLOW_STORYBOARD_ANCHOR = "storyboard:open";
export const FLOW_PILL_ANCHOR = "claim:posted-pill";
// When the first claim's card is on a hidden notebook tab (saving a run shows My Runs: smoke run f031b, measured), the
// guide rings the notebook's tab strip (the existing page anchor, features/page-anchors.ts PAGE_ANCHORS) until the
// student opens My Claims; nothing is opened for the student (as unit N's N9). Row F-tab-ring.
export const FLOW_TABS_ANCHOR = "page:notebook";
// I3-F5: the celebration, composed from Hazbot's existing emotes (contracts EMOTES; assets/hazbot/clips.json): his
// biggest, `celebrate`, then `react-positive`, then `celebrate` again. There is no bigger celebration clip (row F-art).
export const FLOW_CELEBRATION = ["celebrate", "react-positive", "celebrate"] as const;
export const storyboardOpenedKey = (curriculum: string): string => `hazbot-flow:storyboard-opened:${curriculum}`;

const OURS = (anchor: string): boolean => anchor.startsWith("claim:") || anchor.startsWith("runs:") || anchor.startsWith("storyboard:");
const FAMILY_ON = new Set(["familyEnter", "showSigns", "changeMyMind"]);
const sel = (anchor: string): string => `[data-anchor="${anchor}"]:not([hidden])`;

type Dispatch = (request: { readonly source: "rules"; readonly action: unknown }) => { readonly completed: Promise<{ readonly ok: boolean }> };
export interface MarksLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// The record since the visit began (the last `rung` or `session` entry).
function visitOf(entries: readonly EvidenceEntry[]): readonly EvidenceEntry[] {
  for (let i = entries.length - 1; i >= 0; i--) if (entries[i]!.kind === "rung" || entries[i]!.kind === "session") return entries.slice(i + 1);
  return entries;
}
export function familyOnStage(entries: readonly EvidenceEntry[]): boolean {
  let on = false;
  for (const e of visitOf(entries)) {
    if (e.kind !== "action-dispatched") continue;
    if (FAMILY_ON.has(e.action.type)) on = true;
    else if (e.action.type === "familyLeave") on = false;
  }
  return on;
}
// The anchors ringed now, by the record (pulses since the last clearPulse of the visit).
export function ringsUp(entries: readonly EvidenceEntry[]): Set<string> {
  const up = new Set<string>();
  for (const e of visitOf(entries)) {
    if (e.kind !== "action-dispatched") continue;
    if (e.action.type === "pulse") up.add(String((e.action as { anchor?: unknown }).anchor));
    else if (e.action.type === "clearPulse") up.clear();
  }
  return up;
}

// A control is shown when nothing above it is hidden (jsdom has no layout) and it is not disabled.
const shown = (el: Element | null): el is HTMLElement => el !== null && el.closest("[hidden]") === null && !(el as HTMLButtonElement).disabled;

// I3-F4: the step the first claim's card is at, from its controls (null: none to ring). "Skip steps the student has
// already done": the furthest step whose control shows is the one rung.
export function firstAttachStep(doc: Document, claim: string): FirstAttachStep | null {
  const card = doc.querySelector(`[data-testid="claim-card"][data-claim="${claim}"]`);
  if (card === null || card.closest("[hidden]") !== null) return null;
  const q = (a: string) => card.querySelector(sel(a));
  if (shown(q("claim:post"))) return "claim:post";
  const box = q("claim:runs-box");
  if (box !== null && box.closest("[hidden]") === null) {
    const choose = q("claim:run-choose") as HTMLSelectElement | null;
    if (choose === null) return "claim:runs-box";
    if (choose.value === "") return "claim:run-choose";
    return shown(q("claim:attach")) ? "claim:attach" : "claim:run-choose";
  }
  return shown(q("claim:attach-open")) ? "claim:attach-open" : null;
}

export interface FirstFlowOptions {
  // I3-F4's reader (the intro port's, over the curriculum's eligible rows) and a statement's truth (true / false; null:
  // unknown, so no reader can say "supports" or "discounts").
  readonly reader: IntroReader;
  readonly truthOf: (id: string) => boolean | null;
  readonly lifecycle: SimRunLifecycle;
  // The page's busy (a tour, the opening, a re-opened deck).
  readonly busy: () => boolean;
  readonly marks: MarksLike | null;
  readonly curriculum: string;
}

export interface FirstFlowStatus {
  readonly need: FirstAttachNeed;
  readonly claim: string | null;
  readonly step: FirstAttachStep | null;
  readonly ringing: string | null;
  // A point of this flow is held now (its FLOW_POINT_HOLD_MS).
  readonly held: boolean;
  readonly why: string | null;
  readonly celebrated: boolean;
  readonly storyboardOpened: boolean;
  readonly keptRuns: number;
}

export interface FirstFlow {
  check(): void;
  // F7: the guide (F4) has a ring to make or up, or the celebration (F5) is playing.
  active(): boolean;
  status(): FirstFlowStatus;
  log(): readonly { readonly what: string; readonly at: string }[];
  dispose(): void;
}

export function createFirstFlow(
  o: FirstFlowOptions & {
    readonly record: { entries(): readonly EvidenceEntry[]; subscribe(listener: (entry: EvidenceEntry) => void): () => void };
    readonly dispatch: Dispatch;
    readonly doc: Document;
    readonly timers: { set(fn: () => void, ms: number): unknown };
    readonly page: () => string;
    readonly runOpen: (entries: readonly EvidenceEntry[]) => boolean;
    // The intro presenter's own point is held (its 10 s), or its acts are queued.
    readonly presenterHolding: () => boolean;
    // The intro presenter's act queue (shared, so acts never interleave).
    readonly enqueue: (f: () => Promise<void>) => void;
  },
): FirstFlow {
  const log: { what: string; at: string }[] = [];
  let ringing: string | null = null; // the anchor this module rang last and has not cleared
  let busyActs = 0; // acts of this module queued and not finished
  let holding = false;
  let celebrating = false;
  let celebrated = false;
  let lastStoryRing = Number.NEGATIVE_INFINITY;
  let why: string | null = null;
  let disposed = false;
  const promptedRuns = new Set<number>();
  const opened = (entries: readonly EvidenceEntry[]): boolean => o.marks?.getItem(storyboardOpenedKey(o.curriculum)) === "1" || storyboardEditedInRecord(entries);
  const act = (f: () => Promise<void>): void => {
    busyActs++;
    o.enqueue(async () => {
      try {
        await f();
      } finally {
        busyActs--;
      }
    });
  };
  const send = (action: unknown) => o.dispatch({ source: "rules", action }).completed;

  // A wordless point with its ring: (home first,) look, point, ring; held FLOW_POINT_HOLD_MS, then home. The ring STAYS
  // until the student acts (the next step clears it) or another feature clears it.
  const ring = (anchor: string, opts: { readonly fromHome?: boolean } = {}): void => {
    const prior = ringing;
    ringing = anchor;
    holding = true;
    log.push({ what: "ring", at: anchor });
    act(async () => {
      if (prior !== null) await send({ type: "clearPulse" });
      if (opts.fromHome === true) await send({ type: "goHome" });
      const target = { kind: "anchor", id: anchor } as const;
      await send({ type: "lookAt", target });
      await send({ type: "pointAt", target });
      const r = await send({ type: "pulse", anchor });
      if (!r.ok && ringing === anchor) ringing = null; // the control was not found: tried again at a later check
      o.timers.set(() => {
        if (ringing !== anchor && ringing !== null) return void (holding = false);
        act(async () => {
          await send({ type: "goHome" });
          holding = false;
          schedule();
        });
      }, FLOW_POINT_HOLD_MS);
    });
  };
  const clearOurs = (): void => {
    if (ringing === null) return;
    ringing = null;
    act(async () => {
      await send({ type: "clearPulse" });
    });
  };

  const blocked = (entries: readonly EvidenceEntry[]): string | null => {
    if (o.runOpen(entries)) return "a run is open";
    if (o.busy()) return "the page is busy (a tour, the opening or a re-opened deck)";
    if (familyOnStage(entries)) return "the family is on the stage (a triad or Change my mind)";
    if (o.presenterHolding()) return "the intro presenter holds a point";
    // Its own acts still queued (a ring being made). Its own 10 s hold does NOT block the next step: the student's act
    // on the ringed control moves the guide on at once (the hold's goHome is then skipped).
    if (busyActs > 0) return "this flow's acts are being made";
    const foreign = [...ringsUp(entries)].filter((a) => !OURS(a) && a !== ringing);
    if (foreign.length > 0) return `another ring is up (${foreign.join(", ")})`;
    return null;
  };

  const check = (): void => {
    if (disposed || celebrating) return;
    const entries = o.record.entries();
    const page = o.page();
    const toggle = o.doc.querySelector(sel(FLOW_STORYBOARD_ANCHOR));
    if (toggle?.getAttribute("aria-expanded") === "true") markOpened();
    const reading = firstAttachReading({ entries, page, reader: o.reader, truthOf: o.truthOf });
    const up = ringsUp(entries);
    // Our ring cleared by someone else: forget it (it is made again when allowed).
    if (ringing !== null && !up.has(ringing) && busyActs === 0) ringing = null;
    why = blocked(entries);

    // ---- I3-F4 ----
    if (reading.need === "guide" && reading.claim !== null) {
      const step = firstAttachStep(o.doc, reading.claim);
      // The anchor resolves to the FIRST match in the document (unit N): only ring when that is the first claim's own.
      const first = step === null ? null : o.doc.querySelector(sel(step));
      const card = o.doc.querySelector(`[data-testid="claim-card"][data-claim="${reading.claim}"]`);
      if (step !== null && (first === null || card === null || !card.contains(first))) {
        why = `the first match of ${step} is not on the first claim's card`;
        return;
      }
      if (step === null) {
        const onHiddenTab = card !== null && card.closest('[role="tabpanel"][hidden]') !== null;
        if (onHiddenTab && o.doc.querySelector('[data-testid="notebook-tabs"]') !== null) {
          if (why === null && ringing !== FLOW_TABS_ANCHOR) ring(FLOW_TABS_ANCHOR);
          return;
        }
        if (ringing !== null && (ringing.startsWith("claim:") || ringing === FLOW_TABS_ANCHOR) && why === null) clearOurs();
        return;
      }
      if (why !== null) return;
      if (ringing !== step) ring(step);
      return;
    }
    if (ringing !== null && (ringing.startsWith("claim:") || ringing === FLOW_TABS_ANCHOR) && why === null) clearOurs();
    if (reading.need === "await-run" && reading.claim !== null && reading.statement !== null && why === null) {
      // "if needed after a qualifying run is completed": the save point for the latest closed run of the page, while its
      // save window is open ("Save this run" shown and enabled), once per run, when that run qualifies.
      const closes = closedRunsOn(entries, page, o.lifecycle);
      const last = closes[closes.length - 1];
      const saved = new Set(savedFrom(entries, page).map((s) => s.startedSeq));
      const save = o.doc.querySelector(sel(INTRO_SAVE_ANCHOR));
      if (last !== undefined && !saved.has(last.startedSeq) && !promptedRuns.has(last.startedSeq) && shown(save) && closedRunQualifies({ entries, page, startedSeq: last.startedSeq, reader: o.reader, truthOf: o.truthOf, statement: reading.statement, claim: reading.claim })) {
        promptedRuns.add(last.startedSeq);
        log.push({ what: "save-prompt", at: String(last.startedSeq) });
        ring(INTRO_SAVE_ANCHOR);
        return;
      }
    }
    if (ringing === INTRO_SAVE_ANCHOR && why === null && !shown(o.doc.querySelector(sel(INTRO_SAVE_ANCHOR)))) clearOurs();

    // ---- I3-F6 ----
    if (opened(entries) || toggle === null) {
      if (ringing === FLOW_STORYBOARD_ANCHOR && why === null) clearOurs();
      return;
    }
    if (keptRunCount(entries) < STORYBOARD_NUDGE_RUNS) return;
    if (ringing === FLOW_STORYBOARD_ANCHOR || why !== null) return;
    if (Date.now() - lastStoryRing < FLOW_STORYBOARD_REPEAT_MS) return;
    lastStoryRing = Date.now();
    ring(FLOW_STORYBOARD_ANCHOR, { fromHome: true });
  };

  function markOpened(): void {
    // The ring goes whether or not the mark was already set (another tab of the page may have set it).
    if (ringing === FLOW_STORYBOARD_ANCHOR) clearOurs();
    if (o.marks?.getItem(storyboardOpenedKey(o.curriculum)) === "1") return;
    try {
      o.marks?.setItem(storyboardOpenedKey(o.curriculum), "1");
    } catch {
      /* storage refused: the record's own edits still count */
    }
    log.push({ what: "storyboard-opened", at: FLOW_STORYBOARD_ANCHOR });
  }

  // ---- I3-F5: the first post ----
  const celebrate = (): void => {
    celebrating = true;
    celebrated = true;
    ringing = null;
    log.push({ what: "celebrate", at: FLOW_PILL_ANCHOR });
    act(async () => {
      await send({ type: "clearPulse" });
      // The pill is drawn by the claim cards from the same record entry; it is looked for once the queue reaches here.
      const pill = o.doc.querySelector(sel(FLOW_PILL_ANCHOR));
      if (pill !== null) {
        const target = { kind: "anchor", id: FLOW_PILL_ANCHOR } as const;
        await send({ type: "lookAt", target });
        await send({ type: "pulse", anchor: FLOW_PILL_ANCHOR });
      }
      for (const name of FLOW_CELEBRATION) await send({ type: "emote", name });
      o.timers.set(
        () =>
          act(async () => {
            await send({ type: "clearPulse" });
            await send({ type: "goHome" });
            celebrating = false;
            schedule();
          }),
        FLOW_POINT_HOLD_MS,
      );
    });
  };

  let queued = false;
  function schedule(): void {
    if (queued || disposed) return;
    queued = true;
    o.timers.set(() => {
      queued = false;
      check();
    }, 0);
  }
  const unsub = o.record.subscribe((e) => {
    if (isFirstPost(o.record.entries(), e)) return celebrate();
    schedule();
  });
  const onDom = (e: Event): void => {
    if ((e.target as Element | null)?.closest?.(sel(FLOW_STORYBOARD_ANCHOR)) && e.type === "click") markOpened();
    schedule();
  };
  o.doc.addEventListener("click", onDom, true);
  o.doc.addEventListener("change", onDom, true);
  const tick = (): void => {
    if (disposed) return;
    check();
    o.timers.set(tick, FLOW_CHECK_MS);
  };
  o.timers.set(tick, FLOW_CHECK_MS);

  return {
    check,
    active: () => {
      if (celebrating) return true;
      const entries = o.record.entries();
      return firstAttachReading({ entries, page: o.page(), reader: o.reader, truthOf: o.truthOf }).need === "guide" || (ringing !== null && (ringing.startsWith("claim:") || ringing === FLOW_TABS_ANCHOR));
    },
    status: () => {
      const entries = o.record.entries();
      const r = firstAttachReading({ entries, page: o.page(), reader: o.reader, truthOf: o.truthOf });
      return { need: r.need, claim: r.claim, step: r.claim === null ? null : firstAttachStep(o.doc, r.claim), ringing, held: holding, why, celebrated, storyboardOpened: opened(entries), keptRuns: keptRunCount(entries) };
    },
    log: () => log.map((x) => ({ ...x })),
    dispose() {
      disposed = true;
      unsub();
      o.doc.removeEventListener("click", onDom, true);
      o.doc.removeEventListener("change", onDom, true);
    },
  };
}
