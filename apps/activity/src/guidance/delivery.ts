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
import type { DecisionCode, JournalSink, LadderRung } from "@hazbot/contracts";
import type { Intent } from "@hazbot/contracts";
import { GUIDANCE_CATALOG } from "./catalog";
import type { Coordinator, StepInput, StepResult } from "./coordinator";

export const SETTLE_MS = 1500;
export const GUIDANCE_KEY_PREFIX = "guidance:";

export type BoundedStart = { readonly ok: true; readonly episode: number; readonly rung: number } | { readonly ok: false; readonly reason: string; readonly detail: string };
export interface DeliveryPorts {
  startBounded(intent: Intent, o: { source: "rules"; ceiling: LadderRung; decisionKey: string }): BoundedStart;
  cancelBounded(decisionKey: string, reason: string): boolean;
  // Calls `fn` after `ms`; the returned function cancels it.
  schedule(fn: () => void, ms: number): () => void;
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
}): Deliverer {
  const realizations = new Map<string, string>();
  let cancelTimer: (() => void) | null = null;
  let delivered = 0;
  const refused: string[] = [];
  const keys = new Set<string>();
  let disposed = false;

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
    if (checked === null || !checked.reserved) return;
    const opp = pending.opportunityId;
    const release = (reason: string): void => {
      refused.push(reason);
      o.sink.append({ atSeq: step.prefix.at(-1)?.seq ?? 0, elapsedMs: step.elapsedMs, opportunityId: opp, eventId: `${opp}.rr`, parentId: pending.decisionId, payload: { type: "reservation", held: false, reason } });
    };
    const realization = realizations.get(opp) ?? null;
    const native = realization === null ? null : nativeOf(realization, o.sim);
    if (realization === null || native === null) return release("no-native-realization");
    const key = `${GUIDANCE_KEY_PREFIX}${opp}`;
    keys.add(key);
    const started = o.ports.startBounded({ name: "notice", target: native.target as Intent["target"], rung: 1 }, { source: "rules", ceiling: native.ceiling, decisionKey: key });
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
