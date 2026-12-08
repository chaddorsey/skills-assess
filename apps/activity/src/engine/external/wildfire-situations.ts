// Plan 019, unit F4 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "F4"; section 6a, OD6
// reversed: "wildfire moves onto the common situations framework"): the situations table on wildfire. Pure: no DOM, no
// clock, no timer of its own; every time is an entry's `at`. Nothing here writes words: a candidate carries ids, closed
// names and numbers only. Mounted only by features/engine.ts (mountSituations, behind situations=1 with engine=causal
// and claims=1).
//
// What is common, and what is wildfire's:
//  - the SCHEDULER is flood's, unchanged (flood-scheduler.ts createFloodScheduler: the budget, the priority order, the
//    quiet interval, no card while a run blocks it, held cards), given the curriculum's parameters (`defaults`, flood's
//    D3 to D10) and its rows (option `rows`);
//  - the TRIGGERS the scheduler reads are read here from wildfire's record, by wildfire's run lifecycle
//    (evidence/runs.ts createRunTracker, the one the engine and the facts member share): `page-left` and `page-entered`
//    at a `rung` entry; `run-started`, `run-ended` (a natural end) and `run-cut` (Restart, Reload, or an end that is not
//    "ByItself") at a student-event; `stance-given` at an answered `statement`. No `paused-past-peak` (a fire has no
//    peak; the parameters' D8 `pausedPastPeak` is false); no `returned` (no wildfire row reads it);
//  - the ROWS raise candidates over the simulation's facts member (`seenEnough.moments`, unit F2's wildfire facts, OD9
//    PROVISIONAL) and the curriculum's claims map and statements. One row is read: R-card (S7). At the entry of a
//    seen-enough moment (its `seq`), for the moment's claim, when the claim is an approved statement of the curriculum
//    whose `pages` names the moment's page, and no answer (agree, disagree, wonder or opinion) to that statement is in
//    the record before the moment's entry: one candidate, move the row's (`pose:card`), check the row's (D3 "moment":
//    the moment's claim). One per row and claim per page visit (a `rung` entry starts a visit). Moments on one entry
//    are raised in the claims map's order.
//  - a delivered candidate is carried out by the caller (`carry`: features/engine.ts hands the wildfire external's
//    `carryRule`, engine/external/propose.ts), as a pick of the row's move on the claim with the statement's posing
//    intent (`rival` for a misconception statement, `compare` for a knowledge one, as policy/causal.ts poses them) at
//    the ask rung (6), no words.
//
// Plan 019, unit F4c (docs/completion/019-F4c.md): the option `holdOnQuiet` (WildfireScaffoldOptions; default false
// here, set by features/engine.ts mountEngineSituations, so the live wildfire page has it): the common scheduler's
// option of that name (flood-scheduler.ts), with `holdRecheck` = this table's own conditions at that moment (the
// claim not answered in the record, the row R-card still in the rows, the statement still one of the candidate's
// page). A carried card the engine refuses on its quiet interval (carryRule's refusal with `until`, plan 018 SC1's
// `until` of engine.startStatement) is held and carried again when that interval ends.
import type { ClaimMap, EvidenceEntry, MenuPick } from "@hazbot/contracts";
import { createRunTracker } from "../../evidence/runs";
import type { WildfireSeenEnoughMoment } from "../../sims/wildfire-model/facts";
import { createFloodScheduler, type FloodCarry, type FloodCarryRefusal, type FloodDecision } from "./flood-scheduler";
import { isFloodStudentAct, type FloodCandidate, type FloodScaffoldDecisions, type FloodSituationRow } from "./flood-situations";
import type { FloodTriggerFired } from "./flood-triggers";

// The ask rung (engine/ladder/targets.ts IDEA_RUNG), where a statement is posed.
export const WILDFIRE_POSING_RUNG = 6;

export interface WildfireSituationsMember {
  readonly defaults: FloodScaffoldDecisions;
  readonly rows: readonly FloodSituationRow[];
}

export interface WildfireScaffoldOptions {
  // The curriculum's situations member (curricula/wildfire-830/situations.ts WILDFIRE_SITUATIONS).
  readonly situations: WildfireSituationsMember;
  // The curriculum's claims map (wildfire's WILDFIRE_CLAIM_MAP).
  readonly map: Pick<ClaimMap, "claims">;
  // The curriculum's statements: id and pages (wildfire's WILDFIRE_STATEMENTS).
  readonly statements: readonly { readonly id: string; readonly pages: readonly string[] }[];
  // The simulation's facts member's moments (sims/wildfire-model/facts wildfireFacts.seenEnough.moments).
  readonly moments: (entries: readonly EvidenceEntry[], map: Pick<ClaimMap, "claims">) => readonly WildfireSeenEnoughMoment[];
  // Plan 019, unit F4c: hold a card refused on the engine's quiet interval until it ends (see the header). Default false.
  readonly holdOnQuiet?: boolean;
}

export interface WildfireScaffoldStep {
  readonly fired: readonly FloodTriggerFired[];
  readonly candidates: readonly FloodCandidate[];
  readonly decisions: readonly FloodDecision[];
}

export interface WildfireScaffold {
  observe(e: EvidenceEntry): WildfireScaffoldStep;
  nextDue(): number | null;
  deliver(at: number, carry?: FloodCarry): readonly FloodDecision[];
  pending(): readonly FloodCandidate[];
}

// The triggers the scheduler reads, from wildfire's record (see the header).
export function createWildfireTriggerReader(): { readAll(e: EvidenceEntry): FloodTriggerFired[] } {
  const tracker = createRunTracker();
  let page: string | null = null;
  const visits = new Map<string, number>();
  return {
    readAll(e) {
      if (e.kind === "rung") {
        const out: FloodTriggerFired[] = [];
        if (page !== null) out.push({ trigger: "page-left", seq: e.seq, page, visit: null, leftOpen: null });
        page = e.enteredRung;
        const n = (visits.get(page) ?? 0) + 1;
        visits.set(page, n);
        out.push({ trigger: "page-entered", seq: e.seq, page, visit: n });
        return out;
      }
      if (e.kind === "student-event") {
        const t = tracker.observe(e.name, e.data, e.seq);
        if (t.kind === "started") return [{ trigger: "run-started", seq: e.seq }];
        if (t.kind === "completed") return [{ trigger: "run-ended", seq: e.seq }];
        if (t.kind === "abandoned") return [{ trigger: "run-cut", seq: e.seq, startedSeq: t.startedSeq, conditionsMet: [] }];
        return [];
      }
      if (e.kind === "statement" && e.response !== null) {
        return [{ trigger: "stance-given", seq: e.seq, source: "statement", statementId: e.statementId, posedSeq: e.posedSeq, response: e.response }];
      }
      return [];
    },
  };
}

// The rows' candidates, entry by entry (see the header).
export function createWildfireSituations(opts: Omit<WildfireScaffoldOptions, "situations"> & { readonly rows: readonly FloodSituationRow[] }): { observe(e: EvidenceEntry): FloodCandidate[]; eligible(c: FloodCandidate): boolean } {
  const card = opts.rows.find((r) => r.id === "R-card" && r.when.includes("seen-enough")) ?? null;
  const pagesOf = new Map(opts.statements.map((s) => [s.id, s.pages]));
  const seen: EvidenceEntry[] = [];
  const answered = new Set<string>();
  let once = new Set<string>();
  return {
    observe(e) {
      seen.push(e);
      if (e.kind === "rung") once = new Set();
      const out: FloodCandidate[] = [];
      // A moment is read only at a student-event (OD9: a natural end, or a pause), so the facts are folded only there.
      if (card !== null && e.kind === "student-event" && (e.name === "SimulationEnded" || e.name === "SimulationStopped")) {
        const at = opts.moments(seen, opts.map).filter((m) => m.seq === e.seq);
        for (const m of at) {
          if (answered.has(m.claim) || !(pagesOf.get(m.claim) ?? []).includes(m.page)) continue;
          const key = `${card.id}|${m.claim}`;
          if (once.has(key)) continue;
          once.add(key);
          out.push({
            row: card.id,
            situation: card.situation,
            folded: null,
            move: card.move,
            claim: m.claim,
            page: m.page,
            triggerSeq: e.seq,
            at: e.at,
            card: card.card,
            check: card.check,
            moment: card.check === "moment" ? { claim: m.claim } : null,
            points: [],
            signPair: null,
          });
        }
      }
      // After the moment's own candidates: an answer counts for the moments of later entries.
      if (e.kind === "statement" && e.response !== null) answered.add(e.statementId);
      return out;
    },
    // Plan 019, unit F4c: a held candidate is still one this table would raise (its row, its claim unanswered and a
    // statement of its page).
    eligible(c) {
      return card !== null && c.row === card.id && c.claim !== null && !answered.has(c.claim) && (pagesOf.get(c.claim) ?? []).includes(c.page);
    },
  };
}

export function createWildfireScaffold(opts: WildfireScaffoldOptions): WildfireScaffold {
  const reader = createWildfireTriggerReader();
  const situations = createWildfireSituations({ map: opts.map, statements: opts.statements, moments: opts.moments, rows: opts.situations.rows });
  const scheduler = createFloodScheduler(opts.situations.defaults, {
    rows: opts.situations.rows,
    ...(opts.holdOnQuiet === true ? { holdOnQuiet: true, holdRecheck: (c: FloodCandidate) => situations.eligible(c) } : {}),
  });
  return {
    observe(e) {
      const fired = reader.readAll(e);
      const candidates = situations.observe(e);
      const { decisions, reoffer } = scheduler.observe(e, fired, [], candidates);
      // Held cards (D8 heldToNextEntry) come back at the page's next entry, raised again at that entry.
      const again = reoffer.map((c) => ({ ...c, triggerSeq: e.seq, at: e.at }));
      scheduler.add(again);
      return { fired, candidates: [...candidates, ...again], decisions };
    },
    nextDue: () => scheduler.nextDue(),
    deliver: (at, carry) => scheduler.deliver(at, carry),
    pending: () => scheduler.pending(),
  };
}

// An offline replay of a whole record, as flood's replayFloodScaffold: before each entry, every candidate due before
// it (at or before it, for an entry that is not a student act) is delivered; then the entry is observed.
export function replayWildfireScaffold(entries: readonly EvidenceEntry[], opts: WildfireScaffoldOptions): { readonly decisions: readonly FloodDecision[]; readonly candidates: readonly FloodCandidate[]; readonly pending: readonly FloodCandidate[] } {
  const s = createWildfireScaffold(opts);
  const decisions: FloodDecision[] = [];
  const candidates: FloodCandidate[] = [];
  for (const e of entries) {
    const act = isFloodStudentAct(e);
    for (let t = s.nextDue(); t !== null && (t < e.at || (!act && t <= e.at)); t = s.nextDue()) decisions.push(...s.deliver(t));
    const step = s.observe(e);
    decisions.push(...step.decisions);
    candidates.push(...step.candidates);
  }
  return { decisions, candidates, pending: s.pending() };
}

// ---- The source: the scaffold on the live record (as flood-situations-source.ts drives flood's) ----

// A candidate as the carrier takes it: a pick of the row's move on the claim, with the statement's posing intent.
export interface WildfireRuleProposal {
  readonly pick: MenuPick;
  readonly intent: { readonly name: "rival" | "compare"; readonly target: string; readonly rung: number };
}

export function wildfirePosingIntent(map: Pick<ClaimMap, "claims">, claim: string): "rival" | "compare" {
  return map.claims.find((c) => c.id === claim)?.nodeKind === "misconception" ? "rival" : "compare";
}

export function wildfireProposalOf(map: Pick<ClaimMap, "claims">, c: FloodCandidate): WildfireRuleProposal {
  const claim = c.claim ?? "";
  return { pick: { claim, move: c.move }, intent: { name: wildfirePosingIntent(map, claim), target: claim, rung: WILDFIRE_POSING_RUNG } };
}

// Plan 019, unit F4c: a refusal may carry `until`, when the engine's quiet interval ends (carryRule's refusal of a
// quiet-interval start; unit F4d: or of an episode-open start, until the episode's latest end plus the quiet interval);
// with holdOnQuiet the card is held until then.
export type WildfireCarryResult = { readonly ok: true; readonly supportSeq: number | null } | { readonly ok: false; readonly reason: string; readonly until?: number };

export interface WildfireSituationsSourceOptions extends WildfireScaffoldOptions {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  };
  // Carries a delivered candidate out (features/engine.ts: the wildfire external's carryRule).
  carry(proposal: WildfireRuleProposal, meta: { readonly decisionKey: string; readonly check: "moment" | "reach"; readonly moment: { readonly claim: string } | null }): WildfireCarryResult;
  // Sets a timer; returns its cancel. (features/engine.ts: window.setTimeout.)
  schedule(fn: () => void, ms: number): () => void;
  // The record's clock (features/engine.ts: Date.now).
  now(): number;
}

// One decision as the debug handle shows it: ids, closed words and numbers only (flood's FloodSourceDecision's fields).
export interface WildfireSourceDecision {
  readonly decisionKey: string;
  readonly row: string;
  readonly situation: string;
  readonly claim: string | null;
  readonly move: string;
  readonly outcome: FloodDecision["outcome"] | "replayed";
  readonly why: string | null;
  readonly at: number;
  readonly result: WildfireCarryResult | null;
  // Plan 019, unit F4c: present only on a refusal held until this time (option holdOnQuiet).
  readonly heldUntil?: number;
}

export interface WildfireSituationsSource {
  status(): { readonly delivered: number; readonly refused: number; readonly suppressed: number; readonly pending: number };
  decisions(): readonly WildfireSourceDecision[];
  dispose(): void;
}

// What it does, exactly as flood's source (flood-situations-source.ts), with wildfire's scaffold and carrier: every
// record entry goes to the scaffold in order; at mount the entries already in the record are replayed (nothing carried
// out again: a reload's decisions are "replayed"); after each entry one timer is set for the scaffold's `nextDue()`,
// and when it fires, what is due is delivered in the scheduler's order and carried out at once.
export function createWildfireSituationsSource(opts: WildfireSituationsSourceOptions): WildfireSituationsSource {
  const { record } = opts;
  const scaffold = createWildfireScaffold(opts);
  const log: WildfireSourceDecision[] = [];
  const results = new Map<string, WildfireCarryResult>();
  let cancel: (() => void) | null = null;
  let carrying = false;
  const queue: EvidenceEntry[] = [];

  const carry: FloodCarry = (c, decisionKey) => {
    const result = opts.carry(wildfireProposalOf(opts.map, c), { decisionKey, check: c.check, moment: c.moment });
    results.set(`${decisionKey}|${c.claim ?? ""}`, result);
    if (result.ok) return true;
    // Plan 019, unit F4c: the refusal's `until` goes to the scheduler (read only with holdOnQuiet).
    return result.until === undefined ? false : ({ ok: false, retryAt: result.until } satisfies FloodCarryRefusal);
  };
  const logged = (d: FloodDecision, replayed = false): WildfireSourceDecision => ({
    decisionKey: d.decisionKey,
    row: d.candidate.row,
    situation: d.candidate.situation,
    claim: d.candidate.claim,
    move: d.candidate.move,
    outcome: replayed ? "replayed" : d.outcome,
    why: d.why,
    at: d.at,
    result: results.get(`${d.decisionKey}|${d.candidate.claim ?? ""}`) ?? null,
    ...(d.heldUntil === undefined ? {} : { heldUntil: d.heldUntil }),
  });
  const observe = (e: EvidenceEntry) => {
    for (const d of scaffold.observe(e).decisions) log.push(logged(d));
  };
  const reschedule = () => {
    cancel?.();
    cancel = null;
    const t = scaffold.nextDue();
    if (t === null) return;
    cancel = opts.schedule(fire, Math.max(0, t - opts.now()));
  };
  function fire() {
    cancel = null;
    const t = scaffold.nextDue();
    if (t === null) return;
    if (t > opts.now()) return reschedule();
    carrying = true;
    try {
      for (const d of scaffold.deliver(t, carry)) log.push(logged(d));
    } finally {
      carrying = false;
    }
    while (queue.length > 0) observe(queue.shift()!);
    reschedule();
  }

  for (const e of record.entries()) {
    const act = isFloodStudentAct(e);
    for (let t = scaffold.nextDue(); t !== null && (t < e.at || (!act && t <= e.at)); t = scaffold.nextDue()) {
      for (const d of scaffold.deliver(t)) log.push(logged(d, d.outcome === "delivered"));
    }
    observe(e);
  }
  const unsubscribe = record.subscribe((e) => {
    if (carrying) {
      queue.push(e);
      return;
    }
    observe(e);
    reschedule();
  });
  reschedule();

  return {
    status: () => ({
      delivered: log.filter((d) => d.outcome === "delivered").length,
      refused: log.filter((d) => d.outcome === "refused").length,
      suppressed: log.filter((d) => d.outcome === "suppressed").length,
      pending: scaffold.pending().length,
    }),
    decisions: () => JSON.parse(JSON.stringify(log)) as WildfireSourceDecision[],
    dispose() {
      unsubscribe();
      cancel?.();
      cancel = null;
    },
  };
}
