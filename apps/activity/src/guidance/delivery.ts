// Plan 033, unit G5 (docs/completion/033-G5.md): the first delivery. One reviewed, wordless gesture (the glance at
// the graph tab) put in front of the learner through the EXISTING support ladder, with a hard ceiling.
//
// What this module does, and only in a session whose `delivery` is true:
//   1. when the coordinator's owner picks a move, it waits SETTLE_MS (the learner may be starting another run, or
//      reaching for the graph by themselves);
//   2. then asks the coordinator to recheck. A learner who moved on: the decision is withdrawn and nothing is shown.
//      Otherwise the coordinator reserves (one per visit under the pilot's allowance);
//   3. the reservation is realised by ONE bounded start of the native ladder (engine `startBounded`): the realization's
//      own native target and ceiling, from the reviewed catalog. Under a ceiling of 1 the ladder glances once and can
//      never indicate, emphasise, open the graph, ask or tell, however long the learner does nothing;
//   4. a native refusal (the page's own budget, its quiet interval, a busy page) RELEASES the reservation: a
//      `reservation` row with `held: false` and the native reason. Nothing is retried for that unchanged opportunity
//      (the coordinator has decided on it), and nothing else is tried in its place.
// The delivery row, its closure and the learner's later act are written by the observer from the native record
// (observe.ts `owned`), so what the journal says was shown is what the ladder recorded as shown.
//
// It reads no clock of its own (the page gives `schedule`), writes nothing to the native record itself, and its off
// switch (`dispose`) cancels its timer and ends only an episode it started.
import type { DecisionCode, EvidenceEntry, JournalSink, LadderRung } from "@hazbot/contracts";
import type { Intent } from "@hazbot/contracts";
import { GUIDANCE_CATALOG } from "./catalog";
import type { AdvisorAnswer, Coordinator, Pending, StepInput, StepResult } from "./coordinator";
import { familyMoveOfMove, signsFor, type FamilySign } from "./family-moves";
import { questionOfMove } from "./questions";
import { GUIDANCE_PAGE_ANCHORS, REALIZATION_TARGETS } from "./targets";

export const SETTLE_MS = 1500;
// Unit C1: how long a chooser's answer is waited for, from the request. A later answer is not acted on.
export const CHOOSER_DEADLINE_MS = 12_000;
// Unit M1: how long Hazbot stays at a place he attends to outside the ladder before he lets go and goes home (about
// what the ladder's rung-2 gesture lasts on Wildfire: docs/completion/033-G5.md, "about 19 s later he goes home").
export const ATTEND_MS = 19_000;
export const GUIDANCE_KEY_PREFIX = "guidance:";

export type BoundedStart = { readonly ok: true; readonly episode: number; readonly rung: number } | { readonly ok: false; readonly reason: string; readonly detail: string };
export interface DeliveryPorts {
  startBounded(intent: Intent, o: { source: "rules"; ceiling: LadderRung; decisionKey: string }): BoundedStart;
  cancelBounded(decisionKey: string, reason: string): boolean;
  // Calls `fn` after `ms`; the returned function cancels it.
  schedule(fn: () => void, ms: number): () => void;
  // Unit Q1: puts a question to the student through the owl (the page's single gate, source `rules`). Resolves with
  // the `action-dispatched` seq, or the refusal. Absent on a page without the owl: a question is then never delivered.
  askOwl?(question: { readonly text: string; readonly picture: string | null }): Promise<{ readonly ok: true; readonly seq: number } | { readonly ok: false; readonly reason: string }>;
  // Unit M1: puts a sign or a triad up through the page's single gate with the existing family actions (`familyEnter`
  // for those siblings, then ONE `showSigns`, source `rules`). Resolves with the showSigns' `action-dispatched` seq, or
  // the refusal. Absent on a page without a family: a sign or a triad is then never shown.
  showSigns?(signs: readonly FamilySign[]): Promise<{ readonly ok: true; readonly seq: number } | { readonly ok: false; readonly reason: string }>;
  // Sends those siblings off (`familyLeave`), when the showing is over.
  dismissSigns?(siblings: readonly string[]): void;
  // Unit M1: Hazbot attends to a place of our own page outside any ladder episode (the native move `attend:hazbot`:
  // `moveTo`, `pulse`, `pointAt` at a guidance page anchor, through the gate, source `rules`). Resolves with the first
  // action's seq, or the refusal. Absent on a page that cannot do it.
  attend?(anchor: string): Promise<{ readonly ok: true; readonly seq: number } | { readonly ok: false; readonly reason: string }>;
  // Hazbot lets go and goes home (`clearPulse`, `goHome`).
  release?(): void;
}

// What a realization is on the native ladder: `ladder:<target>` and its ceiling, from the reviewed catalog. Null for a
// realization with no native form, an unreviewed one, or a simulation it is not for: such a move is never delivered.
export function nativeOf(realization: string, sim: string): { readonly target: string; readonly ceiling: LadderRung } | null {
  for (const m of GUIDANCE_CATALOG.moves.moves) {
    for (const z of m.realizations as readonly { id: string; native: string | null; nativeCeiling: number | null; status: string; sims: readonly string[]; wording: string | null }[]) {
      if (z.id !== realization) continue;
      if (z.status !== "reviewed" || !z.sims.includes(sim) || z.wording !== null) return null;
      const target = /^ladder:([a-z-]+)$/.exec(z.native ?? "")?.[1];
      if (!target || z.nativeCeiling === null || !Number.isInteger(z.nativeCeiling) || z.nativeCeiling < 1 || z.nativeCeiling > 5) return null;
      return { target, ceiling: z.nativeCeiling as LadderRung };
    }
  }
  return null;
}

// Unit M1: the guidance page anchor a reviewed, wordless realization whose native move is `attend:hazbot` goes to, or
// null (unreviewed, worded, not for this simulation, or a place with no page anchor).
export function attendOf(realization: string, sim: string): { readonly target: string; readonly anchor: string } | null {
  for (const m of GUIDANCE_CATALOG.moves.moves) {
    for (const z of m.realizations as readonly { id: string; native: string | null; status: string; sims: readonly string[]; wording: string | null }[]) {
      if (z.id !== realization) continue;
      if (z.status !== "reviewed" || !z.sims.includes(sim) || z.wording !== null || z.native !== "attend:hazbot") return null;
      const target = REALIZATION_TARGETS[realization];
      const anchor = target === "saved-runs-shelf" ? "page:saved-runs" : target === "story-frames" ? "page:story-paper" : null;
      return target !== undefined && anchor !== null && Object.hasOwn(GUIDANCE_PAGE_ANCHORS, anchor) ? { target, anchor } : null;
    }
  }
  return null;
}

export interface Deliverer {
  // After every `coordinator.decide`: arms the settle timer when the owner picked a move.
  decided(result: StepResult): void;
  // The realization a guidance-owned native support belongs to (for the observer), or null.
  owned(decisionKey: string | undefined): { readonly opportunityId: string; readonly realization: string } | null;
  // Whether a settle timer is running.
  waiting(): boolean;
  delivered(): number;
  refused(): readonly string[];
  // Unit Q1: every new native entry (the feature passes them on), so a question's response, its replacement and the
  // page being left close the question's episode in the journal.
  entry(e: EvidenceEntry, elapsedMs: number): void;
  // The student put the question away without answering ("Not now"): `askedSeq` is the question's dispatch seq.
  dismissed(askedSeq: number, atSeq: number, elapsedMs: number): void;
  // Questions asked and still open (their dispatch seqs).
  openQuestions(): number[];
  // Unit L1: the catalog ID of the question a dispatch seq put up (also after it closed), or null.
  questionAsked(askedSeq: number): string | null;
  // Unit M1: sign showings guidance put up and that are still up (their showSigns seqs), and whether Hazbot is
  // attending to a place for guidance now.
  openShowings(): number[];
  attending(): boolean;
  dispose(): void;
}

export function createDeliverer(o: {
  readonly coordinator: Coordinator;
  readonly sink: JournalSink;
  readonly sim: string;
  readonly ports: DeliveryPorts;
  // The reading as it is NOW (called when the settle time is up).
  readonly step: () => StepInput;
  // False suppresses new delivery (the journal could not be kept, the page was switched off).
  readonly healthy?: () => boolean;
  readonly settleMs?: number;
  // Called after a pending decision was withdrawn at the settle time: the feature decides again on the reading as it
  // is now. Nothing is retried for the withdrawn opportunity itself.
  readonly reconsider?: () => void;
  // The page this session is on (a question's episode ends when the student leaves it).
  readonly page?: string;
  // Which kinds this session's condition delivers. The pilot's glance arm: the native gesture only. The reviewer
  // experiment: questions only. Default: the native gesture only (as unit G5).
  readonly delivers?: { readonly native: boolean; readonly questions: boolean; readonly family?: boolean };
  // Unit M1: the siblings of the page's family, in its order (absent or empty: no family).
  readonly family?: readonly string[];
  readonly attendMs?: number;
  // Unit C1: asks the chooser (the page's server route) for a decision that was routed to it. Never rejects: a
  // refusal or a failure is the answer `failed`. Absent: every routed decision fails, and nothing is shown.
  readonly ask?: (result: StepResult) => Promise<AdvisorAnswer>;
  readonly chooserDeadlineMs?: number;
}): Deliverer {
  const realizations = new Map<string, string>();
  let cancelTimer: (() => void) | null = null;
  let delivered = 0;
  const refused: string[] = [];
  const keys = new Set<string>();
  let disposed = false;
  const delivers = o.delivers ?? { native: true, questions: false };
  // Questions asked and not yet closed: dispatch seq -> the opportunity.
  const asking = new Map<number, { readonly opp: string }>();
  const askedIds = new Map<number, string>();
  const closeQuestion = (askedSeq: number, cause: "student-acted" | "declined" | "withdrawn" | "target-removed", atSeq: number, elapsedMs: number): void => {
    const q = asking.get(askedSeq);
    if (!q) return;
    asking.delete(askedSeq);
    o.sink.append({ atSeq, elapsedMs, opportunityId: q.opp, eventId: `${q.opp}.x`, episodeId: `${q.opp}.ep`, payload: { type: "closure", cause } });
  };
  // Unit M1: sign showings guidance put up and that are still up: the showSigns seq -> the opportunity and who holds.
  const showing = new Map<number, { readonly opp: string; readonly siblings: readonly string[] }>();
  // `leave`: whether guidance sends the siblings off (not when another action already replaced or removed the signs).
  const closeShowing = (shownSeq: number, cause: "student-acted" | "withdrawn" | "target-removed", atSeq: number, elapsedMs: number, leave: boolean): void => {
    const sh = showing.get(shownSeq);
    if (!sh) return;
    showing.delete(shownSeq);
    o.sink.append({ atSeq, elapsedMs, opportunityId: sh.opp, eventId: `${sh.opp}.x`, episodeId: `${sh.opp}.ep`, payload: { type: "closure", cause } });
    if (leave) o.ports.dismissSigns?.(sh.siblings);
  };
  // Unit M1: the one place Hazbot is attending to for guidance (outside the ladder), if any.
  let attend: { readonly opp: string; readonly seq: number; readonly cancel: () => void } | null = null;
  const closeAttend = (cause: "student-acted" | "withdrawn" | "target-removed" | "expired", atSeq: number, elapsedMs: number): void => {
    const a = attend;
    if (!a) return;
    attend = null;
    a.cancel();
    o.sink.append({ atSeq, elapsedMs, opportunityId: a.opp, eventId: `${a.opp}.x`, episodeId: `${a.opp}.ep`, payload: { type: "closure", cause } });
    o.ports.release?.();
  };

  const fire = (): void => {
    cancelTimer = null;
    if (disposed) return;
    const pending = o.coordinator.pending();
    if (pending === null) return;
    const step = o.step();
    if (o.healthy && !o.healthy()) {
      o.coordinator.withdraw(step, "cancel:superseded");
      return;
    }
    // Unit C1: a decision routed to the chooser is staged by `go` (below), when its answer is in.
    if (pending.owner === "advisor") return void go();
    const checked = o.coordinator.recheck(step);
    if (checked === null || !checked.reserved) {
      // Withdrawn: the learner moved on. What they moved on TO may itself be a boundary that was deferred while this
      // decision was pending (unit Q1: the student opened the graph during the settle time), so the page looks again.
      o.reconsider?.();
      return;
    }
    stage(pending, step);
  };

  // Unit C1: a routed decision waits for BOTH the settle time and the chooser's answer; then it is rechecked (a
  // learner who moved on: withdrawn, and the answer is dropped), reserved and staged like any other. One per request.
  let routed: { readonly opp: string; settled: boolean; answer: AdvisorAnswer | null; done: boolean } | null = null;
  const go = (): void => {
    const r = routed;
    if (disposed || r === null || r.done) return;
    if (r.answer === null) {
      r.settled = true;
      return;
    }
    r.settled = true;
    r.done = true;
    const pending = o.coordinator.pending();
    if (pending === null || pending.opportunityId !== r.opp) return;
    const step = o.step();
    if (o.healthy && !o.healthy()) {
      o.coordinator.withdraw(step, "cancel:superseded");
      return;
    }
    const checked = o.coordinator.recheck(step, undefined, r.answer);
    if (checked === null || !checked.reserved || checked.realization === undefined) {
      o.reconsider?.();
      return;
    }
    realizations.set(r.opp, checked.realization);
    stage(pending, step);
  };

  const stage = (pending: Pending, step: StepInput): void => {
    const opp = pending.opportunityId;
    const release = (reason: string): void => {
      refused.push(reason);
      o.sink.append({ atSeq: step.prefix.at(-1)?.seq ?? 0, elapsedMs: step.elapsedMs, opportunityId: opp, eventId: `${opp}.rr`, parentId: pending.decisionId, payload: { type: "reservation", held: false, reason } });
    };
    const realization = realizations.get(opp) ?? null;
    // Unit Q1: a question goes to the owl, not to the ladder.
    const question = realization === null ? null : questionOfMove(realization);
    if (question !== null) {
      const ask = o.ports.askOwl;
      if (!delivers.questions || !ask) return release("questions-not-delivered-here");
      void ask({ text: question.text, picture: question.picture }).then(
        (r) => {
          if (disposed) return;
          if (!r.ok) return release("owl-refused");
          delivered++;
          asking.set(r.seq, { opp });
          askedIds.set(r.seq, question.id);
          // The words are the catalog's, so the journal names the question by its id and never carries its text.
          o.sink.append({ atSeq: r.seq, elapsedMs: step.elapsedMs, opportunityId: opp, eventId: `${opp}.dl`, episodeId: `${opp}.ep`, payload: { type: "delivery", realization: realization!, presenter: "sibling", target: "owl-card", render: "unknown", step: null, nativeSeq: r.seq } });
        },
        () => release("owl-refused"),
      );
      return;
    }
    // Unit M1: a sign or a triad goes to the family, through the gate. One presenter: if the family cannot show it,
    // the reservation is released and nothing is shown in its place.
    const familyMove = realization === null ? null : familyMoveOfMove(realization);
    if (familyMove !== null) {
      const show = o.ports.showSigns;
      if (delivers.family !== true) return release("family-not-delivered-here");
      if (!show || (o.family ?? []).length === 0) return release("no-family-on-this-page");
      const signs = signsFor(familyMove, o.family ?? []);
      if (signs === null) return release("family-too-small");
      void show(signs).then(
        (r) => {
          if (disposed) return;
          if (!r.ok) return release("family-refused");
          delivered++;
          showing.set(r.seq, { opp, siblings: signs.map((x) => x.sibling) });
          // The words are the product's approved sign words, so the journal names the move by its id and never carries them.
          o.sink.append({ atSeq: r.seq, elapsedMs: step.elapsedMs, opportunityId: opp, eventId: `${opp}.dl`, episodeId: `${opp}.ep`, payload: { type: "delivery", realization: realization!, presenter: "sibling", target: "family-signs", render: "unknown", step: null, nativeSeq: r.seq } });
        },
        () => release("family-refused"),
      );
      return;
    }
    if (!delivers.native) return release("gesture-not-delivered-here");
    // Unit M1: a reviewed wordless realization whose native move is `attend:hazbot` (Flood's two gestures; Flood has no
    // ladder): Hazbot goes to the place, points, and lets go after ATTEND_MS.
    const place = realization === null ? null : attendOf(realization, o.sim);
    if (realization !== null && place !== null) {
      const go = o.ports.attend;
      if (!go) return release("no-native-realization");
      if (attend !== null) return release("hazbot-already-attending");
      void go(place.anchor).then(
        (r) => {
          if (disposed) return;
          if (!r.ok) return release(`attend-refused`);
          delivered++;
          const cancel = o.ports.schedule(() => {
            const now = o.step();
            closeAttend("expired", now.prefix.at(-1)?.seq ?? r.seq, now.elapsedMs);
          }, o.attendMs ?? ATTEND_MS);
          attend = { opp, seq: r.seq, cancel };
          o.sink.append({ atSeq: r.seq, elapsedMs: step.elapsedMs, opportunityId: opp, eventId: `${opp}.dl`, episodeId: `${opp}.ep`, payload: { type: "delivery", realization, presenter: "hazbot", target: place.target, render: "unknown", step: null, nativeSeq: r.seq } });
        },
        () => release("attend-refused"),
      );
      return;
    }
    const native = realization === null ? null : nativeOf(realization, o.sim);
    if (realization === null || native === null) return release("no-native-realization");
    const key = `${GUIDANCE_KEY_PREFIX}${opp}`;
    keys.add(key);
    // The gesture starts AT the realization's rung and can never climb above it (the owner, 2026-12-18: rung 2, where
    // Hazbot goes to the tab and points; at rung 1 his glance could not be seen in the browser).
    const started = o.ports.startBounded({ name: "notice", target: native.target as Intent["target"], rung: native.ceiling }, { source: "rules", ceiling: native.ceiling, decisionKey: key });
    if (!started.ok) return release(`native-refused-${started.reason}`);
    delivered++;
  };

  return {
    decided(result) {
      if (disposed) return;
      const code: DecisionCode = result.code;
      if (code === "route:advisor" && result.opportunityId !== null) {
        // Unit C1: ask the chooser now; settle meanwhile. A late answer is `failed`.
        const pending = o.coordinator.pending();
        if (pending === null || pending.opportunityId !== result.opportunityId || pending.owner !== "advisor") return;
        if (routed !== null && routed.opp === result.opportunityId) return;
        const mine: NonNullable<typeof routed> = { opp: result.opportunityId, settled: false, answer: null, done: false };
        routed = mine;
        const answered = (a: AdvisorAnswer): void => {
          if (mine.answer !== null) return;
          mine.answer = a;
          cancelLate();
          if (mine.settled) go();
        };
        const cancelLate = o.ports.schedule(() => answered({ outcome: "failed", chooser: null }), o.chooserDeadlineMs ?? CHOOSER_DEADLINE_MS);
        if (cancelTimer === null) cancelTimer = o.ports.schedule(fire, o.settleMs ?? SETTLE_MS);
        const asking = o.ask ? o.ask(result) : Promise.resolve<AdvisorAnswer>({ outcome: "failed", chooser: null });
        void asking.then(answered, () => answered({ outcome: "failed", chooser: null }));
        return;
      }
      if (!code.startsWith("pick:") || result.opportunityId === null || result.decision.realization === null) return;
      const pending = o.coordinator.pending();
      if (pending === null || pending.opportunityId !== result.opportunityId) return;
      realizations.set(result.opportunityId, result.decision.realization);
      if (cancelTimer === null) cancelTimer = o.ports.schedule(fire, o.settleMs ?? SETTLE_MS);
    },
    owned(decisionKey) {
      if (decisionKey === undefined || !decisionKey.startsWith(GUIDANCE_KEY_PREFIX)) return null;
      const opportunityId = decisionKey.slice(GUIDANCE_KEY_PREFIX.length);
      const realization = realizations.get(opportunityId);
      return realization === undefined ? null : { opportunityId, realization };
    },
    entry(e, elapsedMs) {
      if (disposed) return;
      // Unit M1: a showing guidance put up. The student picks one of its signs: on target, and the family leaves. A
      // new run: withdrawn, and the family leaves. Another sign action takes its place, or the page is left: closed.
      if (showing.size > 0) {
        if (e.kind === "sign-pick" && e.shownSeq !== null && showing.has(e.shownSeq)) {
          const sh = showing.get(e.shownSeq)!;
          o.sink.append({ atSeq: e.seq, elapsedMs, opportunityId: sh.opp, eventId: `${sh.opp}.l-${e.seq}`, payload: { type: "learner", actor: "student", relation: "on-target", seq: e.seq, what: "sign-pick" } });
          closeShowing(e.shownSeq, "student-acted", e.seq, elapsedMs, true);
        } else if (e.kind === "student-event" && e.name === "SimulationStarted") {
          for (const seq of [...showing.keys()]) closeShowing(seq, "withdrawn", e.seq, elapsedMs, true);
        } else if (e.kind === "action-dispatched" && (e.action.type === "showSigns" || e.action.type === "familyDeliberate" || e.action.type === "familyLeave" || e.action.type === "lowerSigns" || e.action.type === "changeMyMind")) {
          for (const seq of [...showing.keys()]) if (seq !== e.seq) closeShowing(seq, "withdrawn", e.seq, elapsedMs, false);
        } else if (e.kind === "rung" && o.page !== undefined && e.enteredRung !== o.page) {
          for (const seq of [...showing.keys()]) closeShowing(seq, "target-removed", e.seq, elapsedMs, true);
        }
      }
      // Unit M1: Hazbot attending for guidance. The student acts on the thing itself (attaches or detaches a run,
      // edits the story): on target. A new run: withdrawn. The page is left: the target is gone.
      if (attend !== null && e.seq > attend.seq) {
        if (e.kind === "claim-attached" || e.kind === "claim-detached" || e.kind === "attachment" || e.kind === "storyboard") {
          o.sink.append({ atSeq: e.seq, elapsedMs, opportunityId: attend.opp, eventId: `${attend.opp}.l-${e.seq}`, payload: { type: "learner", actor: "student", relation: "on-target", seq: e.seq, what: e.kind }});
          closeAttend("student-acted", e.seq, elapsedMs);
        } else if (e.kind === "student-event" && e.name === "SimulationStarted") closeAttend("withdrawn", e.seq, elapsedMs);
        else if (e.kind === "rung" && o.page !== undefined && e.enteredRung !== o.page) closeAttend("target-removed", e.seq, elapsedMs);
      }
      if (asking.size === 0) return;
      if (e.kind === "owl-response") {
        const q = asking.get(e.askedSeq);
        if (!q) return;
        // That a response arrived, and where it is in the native record. Never its words.
        o.sink.append({ atSeq: e.seq, elapsedMs, opportunityId: q.opp, eventId: `${q.opp}.l-${e.seq}`, payload: { type: "learner", actor: "student", relation: "on-target", seq: e.seq, what: "owl-response" } });
        closeQuestion(e.askedSeq, "student-acted", e.seq, elapsedMs);
      } else if (e.kind === "action-dispatched" && (e.action.type === "owlAsk" || e.action.type === "owlAskPicture" || e.action.type === "owlLeave")) {
        // Another question replaced it, or the owl was sent off: withdrawn (a "Not now" is reported by `dismissed`
        // BEFORE its own owlLeave is seen, so it has already closed as declined).
        for (const seq of [...asking.keys()]) if (seq !== e.seq) closeQuestion(seq, "withdrawn", e.seq, elapsedMs);
      } else if (e.kind === "rung" && o.page !== undefined && e.enteredRung !== o.page) {
        for (const seq of [...asking.keys()]) closeQuestion(seq, "target-removed", e.seq, elapsedMs);
      }
    },
    dismissed(askedSeq, atSeq, elapsedMs) {
      if (!disposed) closeQuestion(askedSeq, "declined", atSeq, elapsedMs);
    },
    openQuestions: () => [...asking.keys()],
    questionAsked: (askedSeq) => askedIds.get(askedSeq) ?? null,
    openShowings: () => [...showing.keys()],
    attending: () => attend !== null,
    waiting: () => cancelTimer !== null,
    delivered: () => delivered,
    refused: () => refused,
    dispose() {
      disposed = true;
      cancelTimer?.();
      cancelTimer = null;
      for (const k of keys) o.ports.cancelBounded(k, "guidance switched off");
      // Unit M1: only what guidance itself put up is taken down.
      for (const sh of showing.values()) o.ports.dismissSigns?.(sh.siblings);
      showing.clear();
      if (attend !== null) {
        attend.cancel();
        attend = null;
        o.ports.release?.();
      }
    },
  };
}
