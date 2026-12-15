// Plan 031 unit M (M1; the owner, 2026-12-15, verbatim: "1) Yes -- build for wildfire and evo, but not for Lab";
// docs/completion/031-M.md): "Change my mind" on a page whose causal engine chooses the moves (wildfire), family-neutral.
// Counterclaims are raised by the SAME family-neutral raiser as the rows path (./counterclaims.ts createCounterclaimRaiser,
// at the close of a run, from the family's arc reader) and handed, when due, to the page's "Change my mind" session
// (features/change-my-mind.ts `present`). Pure: no DOM, no clock, no timer of its own; time is `now()` and `schedule()`,
// the record is read through its port, the engine's state through `engineIdle`.
//
// Wildfire's profile has no situations scheduler (situations=1 is not in it), so the counterclaim's limits are applied
// here, each one of flood's (flood-scheduler.ts, Plan 020 PW1's list) restated over the record:
//  - at most `maxProves` (1) delivered per page visit: the rest "budget: one counterclaim already this visit";
//  - never while a run is open (it waits for the run's close; it is raised at a close, so never before the page's first);
//  - due no earlier than `quietMs` after the student's last act (flood-situations.ts isFloodStudentAct), and no earlier
//    than `quietMs` after the visit's last statement card (a posing in the record on the visit): "the R-card goes first,
//    and Prove me wrong waits for the next quiet gap";
//  - suppressed "a card for the same claim this visit" when the visit's record shows the counterclaim itself posed on a
//    card or put on a sign (a `showSigns` naming it), and "answered unaided first" when the student answers it first;
//  - at a page change it is suppressed ("no quiet moment before the student left"), never held to the next entry.
// As the arc's points on this page (./engine-arc.ts), it never acts while the engine is in the middle of something
// (`engineIdle`: an episode open, its question card, the page busy, or just after an episode ended) nor while another
// point of the page is held (`otherHolding`: the intro sequence's, the arc's). Like flood's, it is no move of the engine's
// budget.
import type { EvidenceEntry, SimRunLifecycle, SimRunTracker } from "@hazbot/contracts";
import { isProvePosing } from "../../evidence/prove";
import type { CounterclaimRaiser } from "./counterclaims";
import { isFloodStudentAct, type FloodCandidate } from "./flood-situations";
import type { IntroClose } from "./intro-situations";

export interface EngineCounterclaimDecision {
  readonly decisionKey: string;
  readonly claim: string;
  readonly page: string;
  readonly outcome: "delivered" | "refused" | "suppressed";
  readonly why?: string;
}

export interface EngineCounterclaimOptions {
  readonly raiser: CounterclaimRaiser;
  readonly record: { entries(): readonly EvidenceEntry[]; subscribe(listener: (entry: EvidenceEntry) => void): () => void };
  readonly lifecycle: SimRunLifecycle;
  readonly engineIdle: () => { readonly why: string; readonly until?: number } | null;
  readonly otherHolding?: () => boolean;
  readonly runOpen: (entries: readonly EvidenceEntry[]) => boolean;
  // The session (features/change-my-mind.ts `present`): true when it posed the counterclaim.
  readonly present: (claim: string, decisionKey: string) => boolean;
  // The quiet interval (the curriculum's situations defaults, d4.quietMs; flood's 20 s).
  readonly quietMs: number;
  readonly maxProves?: number;
  readonly now: () => number;
  readonly schedule: (fn: () => void, ms: number) => () => void;
  readonly pollMs?: number;
}

export interface EngineCounterclaimSource {
  decisions(): readonly EngineCounterclaimDecision[];
  pending(): readonly { readonly decisionKey: string; readonly claim: string }[];
  dispose(): void;
}

const isRun = (e: EvidenceEntry): boolean => e.kind === "student-event" && (e as { frame?: unknown }).frame === undefined;

export function createEngineCounterclaimSource(o: EngineCounterclaimOptions): EngineCounterclaimSource {
  const tracker: SimRunTracker = o.lifecycle.create();
  const starts = new Map<number, string | null>();
  const log: EngineCounterclaimDecision[] = [];
  const maxProves = o.maxProves ?? 1;
  const pollMs = o.pollMs ?? 1000;
  let pending: { readonly c: FloodCandidate; readonly key: string }[] = [];
  let proves = 0;
  let lastAct = -Infinity;
  let visitStart = 0;
  let timer: (() => void) | null = null;
  let disposed = false;

  const decide = (p: { c: FloodCandidate; key: string }, outcome: EngineCounterclaimDecision["outcome"], why?: string) =>
    log.push({ decisionKey: p.key, claim: p.c.claim!, page: p.c.page, outcome, ...(why !== undefined ? { why } : {}) });
  const suppress = (keep: (p: { c: FloodCandidate; key: string }) => boolean, why: string) => {
    for (const p of pending) if (!keep(p)) decide(p, "suppressed", why);
    pending = pending.filter(keep);
  };

  const observe = (e: EvidenceEntry): FloodCandidate[] => {
    const closes: IntroClose[] = [];
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (isRun(e)) {
      const t = tracker.observe((e as { name: string }).name, (e as { data: unknown }).data, e.seq);
      if (t.kind === "started") starts.set(t.startedSeq, e.rung);
      else if (t.kind === "completed" || t.kind === "abandoned") {
        const p = starts.get(t.startedSeq) ?? e.rung;
        if (p !== null) closes.push({ page: p, startedSeq: t.startedSeq, run: String(t.startedSeq) });
      }
    }
    if (isFloodStudentAct(e)) lastAct = e.at;
    if (e.kind === "rung") {
      visitStart = e.seq;
      proves = 0;
    }
    return o.raiser.observe(e, closes);
  };

  // The visit's record: entries after its `rung`.
  const visit = (entries: readonly EvidenceEntry[]) => entries.filter((e) => e.seq > visitStart);
  // The latest statement card on the visit (not a counterclaim's posing), or null.
  const lastCardAt = (entries: readonly EvidenceEntry[]): number | null => {
    let at: number | null = null;
    for (const e of visit(entries)) if (e.kind === "statement" && e.response === null && !isProvePosing(entries, e)) at = e.at;
    return at;
  };
  const namedThisVisit = (entries: readonly EvidenceEntry[], claim: string): boolean =>
    visit(entries).some(
      (e) =>
        (e.kind === "statement" && e.response === null && e.statementId === claim && !isProvePosing(entries, e)) ||
        (e.kind === "action-dispatched" && e.action.type === "showSigns" && e.action.signs.some((s) => s.idea === claim)),
    );

  const wake = (ms: number) => {
    if (disposed) return;
    timer?.();
    timer = o.schedule(() => {
      timer = null;
      tick();
    }, Math.max(0, ms));
  };

  function tick(): void {
    if (disposed || pending.length === 0) return;
    const entries = o.record.entries();
    suppress((p) => !namedThisVisit(entries, p.c.claim!), "a card for the same claim this visit");
    if (pending.length === 0) return;
    if (proves >= maxProves) return suppress(() => false, "budget: one counterclaim already this visit");
    if (o.runOpen(entries)) return wake(pollMs);
    const now = o.now();
    const card = lastCardAt(entries);
    const due = Math.max(pending[0]!.c.at, lastAct + o.quietMs, card === null ? -Infinity : card + o.quietMs);
    if (now < due) return wake(due - now);
    const busy = o.engineIdle();
    if (busy !== null) return wake(busy.until !== undefined && busy.until > now ? busy.until - now : pollMs);
    if (o.otherHolding?.() === true) return wake(pollMs);
    const p = pending.shift()!;
    const ok = o.present(p.c.claim!, p.key);
    decide(p, ok ? "delivered" : "refused");
    if (ok) proves++;
    if (pending.length > 0) wake(0);
  }

  // History (a load): the raiser's state is rebuilt from the record; nothing older is posed (as the arc's points).
  for (const e of o.record.entries()) observe(e);

  const unsubscribe = o.record.subscribe((e) => {
    const raised = observe(e);
    if (e.kind === "rung") suppress(() => false, "no quiet moment before the student left");
    if (e.kind === "statement" && e.response !== null) suppress((p) => p.c.claim !== e.statementId, "answered unaided first");
    for (const c of raised) pending.push({ c, key: `${c.row}:${c.triggerSeq}:${c.claim}` });
    if (pending.length > 0) wake(0);
  });

  return {
    decisions: () => log.map((d) => ({ ...d })),
    pending: () => pending.map((p) => ({ decisionKey: p.key, claim: p.c.claim! })),
    dispose() {
      disposed = true;
      timer?.();
      timer = null;
      unsubscribe();
    },
  };
}
