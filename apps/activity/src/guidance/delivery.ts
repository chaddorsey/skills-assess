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
import type { Coordinator, StepInput, StepResult } from "./coordinator";
import { questionOfMove } from "./questions";

export const SETTLE_MS = 1500;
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
  readonly delivers?: { readonly native: boolean; readonly questions: boolean };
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
    const checked = o.coordinator.recheck(step);
    if (checked === null || !checked.reserved) {
      // Withdrawn: the learner moved on. What they moved on TO may itself be a boundary that was deferred while this
      // decision was pending (unit Q1: the student opened the graph during the settle time), so the page looks again.
      o.reconsider?.();
      return;
    }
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
    if (!delivers.native) return release("gesture-not-delivered-here");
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
      if (disposed || asking.size === 0) return;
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
    waiting: () => cancelTimer !== null,
    delivered: () => delivered,
    refused: () => refused,
    dispose() {
      disposed = true;
      cancelTimer?.();
      cancelTimer = null;
      for (const k of keys) o.ports.cancelBounded(k, "guidance switched off");
    },
  };
}
