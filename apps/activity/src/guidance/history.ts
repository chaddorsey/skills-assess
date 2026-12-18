// Plan 033, unit G1 (docs/completion/033-G1.md): `foldHistory(journal, evidence, cutoff)`, a pure reducer. It rebuilds
// what was known about guidance at a cutoff from the two prefixes that were visible then: journal rows through
// `cutoff.throughJournalIndex` whose `atSeq` is at or before `cutoff.throughSeq`, and native entries through
// `cutoff.throughSeq`. Nothing later can change its result: a row or an entry beyond the cutoff is never read, so a
// reviewer's later label, a later run or a late provider answer cannot alter a historical decision.
//
// The same inputs always give deeply equal output (plain data, fixed key and list order). It writes nothing.
import type { ClosureCause, Cutoff, DecisionCode, EvidenceEntry, JournalRow, PartnerOutcome, RenderState } from "@hazbot/contracts";

export interface DecisionSeen {
  readonly decisionId: string;
  readonly j: number;
  readonly source: "local" | "partner" | "advisor";
  readonly code: DecisionCode;
  readonly passive: boolean;
}
export interface DeliverySeen {
  readonly episodeId: string;
  readonly j: number;
  readonly atSeq: number;
  readonly realization: string;
  readonly render: RenderState;
  readonly closure: ClosureCause | null;
}
export interface ExchangeSeen {
  readonly exchangeId: string;
  readonly attempts: number;
  readonly outcome: PartnerOutcome | "pending";
}
export interface OpportunitySeen {
  readonly id: string;
  readonly rule: string | null;
  readonly binding: string | null;
  readonly focus: string | null;
  readonly progressKey: string | null;
  readonly firstJ: number;
  readonly eligible: boolean | null;
  readonly exclusions: readonly string[];
  readonly decisions: readonly DecisionSeen[];
  readonly exchanges: readonly ExchangeSeen[];
  readonly reserved: boolean;
  readonly deliveries: readonly DeliverySeen[];
  readonly withdrawn: string | null;
  // What the learner did afterwards, by relation to the target (seqs at or before the cutoff only).
  readonly learner: readonly { readonly seq: number; readonly relation: string; readonly what: string }[];
}
export interface History {
  readonly cutoff: Cutoff;
  // The native prefix that was visible: how many entries, and its last seq (0 when empty).
  readonly evidence: { readonly entries: number; readonly lastSeq: number };
  readonly rows: number;
  readonly opportunities: readonly OpportunitySeen[];
  // Reservations that were held: each one spent a slot of the visit's allowance, whatever happened next.
  readonly accepted: number;
  // The latest delivery with a confirmed or unknown render (an unknown render may have been seen: it counts as recent
  // support). Null when there is none.
  readonly lastSupport: { readonly j: number; readonly atSeq: number; readonly elapsedMs: number; readonly opportunityId: string } | null;
  // Progress keys already decided on (a pick, or a wait that is about the target itself), so an unchanged target is
  // never offered again.
  readonly decidedKeys: readonly string[];
}

// The rows a decision maker at `cutoff` could see.
export function visibleRows(journal: readonly JournalRow[], cutoff: Cutoff): JournalRow[] {
  return journal.filter((r) => r.j <= cutoff.throughJournalIndex && r.atSeq <= cutoff.throughSeq);
}
export function visibleEvidence(evidence: readonly EvidenceEntry[], cutoff: Cutoff): EvidenceEntry[] {
  return evidence.filter((e) => e.seq <= cutoff.throughSeq);
}

interface Draft {
  id: string;
  rule: string | null;
  binding: string | null;
  focus: string | null;
  progressKey: string | null;
  firstJ: number;
  eligible: boolean | null;
  exclusions: readonly string[];
  decisions: DecisionSeen[];
  exchanges: Map<string, { attempts: number; outcome: PartnerOutcome | "pending" }>;
  reserved: boolean;
  deliveries: { episodeId: string; j: number; atSeq: number; realization: string; render: RenderState; closure: ClosureCause | null }[];
  withdrawn: string | null;
  learner: { seq: number; relation: string; what: string }[];
}

export function foldHistory(journal: readonly JournalRow[], evidence: readonly EvidenceEntry[], cutoff: Cutoff): History {
  const rows = visibleRows(journal, cutoff);
  const seen = visibleEvidence(evidence, cutoff);
  const byId = new Map<string, Draft>();
  let accepted = 0;
  let lastSupport: History["lastSupport"] = null;
  for (const r of rows) {
    let o = byId.get(r.opportunityId);
    if (!o) {
      o = { id: r.opportunityId, rule: null, binding: null, focus: null, progressKey: null, firstJ: r.j, eligible: null, exclusions: [], decisions: [], exchanges: new Map(), reserved: false, deliveries: [], withdrawn: null, learner: [] };
      byId.set(r.opportunityId, o);
    }
    const p = r.payload;
    switch (p.type) {
      case "detected":
        o.rule = p.rule;
        o.binding = p.binding;
        o.focus = p.focus;
        o.progressKey = p.progressKey;
        break;
      case "eligibility":
        o.eligible = p.eligible;
        o.exclusions = [...p.exclusions];
        break;
      case "decision":
        o.decisions.push({ decisionId: r.decisionId!, j: r.j, source: p.source, code: p.code, passive: p.passive });
        break;
      case "exchange": {
        const x = o.exchanges.get(r.exchangeId!) ?? { attempts: 0, outcome: "pending" as const };
        o.exchanges.set(r.exchangeId!, { attempts: Math.max(x.attempts, p.attempt), outcome: p.outcome });
        break;
      }
      case "reservation":
        if (p.held && !o.reserved) accepted++;
        // Unit G5: a reservation the native host refused is RELEASED (`held: false` after a held one): the visit's
        // allowance is given back. The opportunity stays decided, so nothing is retried for it.
        if (!p.held && o.reserved) accepted--;
        o.reserved = p.held;
        break;
      case "delivery":
        o.deliveries.push({ episodeId: r.episodeId!, j: r.j, atSeq: r.atSeq, realization: p.realization, render: p.render, closure: null });
        if (p.render !== "absent") lastSupport = { j: r.j, atSeq: r.atSeq, elapsedMs: r.elapsedMs, opportunityId: o.id };
        break;
      case "closure":
        for (const d of o.deliveries) if (d.episodeId === r.episodeId) d.closure = p.cause;
        break;
      case "withdrawal":
        o.withdrawn = p.code;
        break;
      case "learner":
        if (p.seq <= cutoff.throughSeq) o.learner.push({ seq: p.seq, relation: p.relation, what: p.what });
        break;
      default:
        break;
    }
  }
  const opportunities: OpportunitySeen[] = [...byId.values()]
    .sort((a, b) => a.firstJ - b.firstJ)
    .map((o) => ({
      id: o.id,
      rule: o.rule,
      binding: o.binding,
      focus: o.focus,
      progressKey: o.progressKey,
      firstJ: o.firstJ,
      eligible: o.eligible,
      exclusions: o.exclusions,
      decisions: o.decisions,
      exchanges: [...o.exchanges.entries()].map(([exchangeId, x]) => ({ exchangeId, attempts: x.attempts, outcome: x.outcome })),
      reserved: o.reserved,
      deliveries: o.deliveries,
      withdrawn: o.withdrawn,
      learner: o.learner,
    }));
  const decidedKeys = [
    ...new Set(
      opportunities
        .filter((o) => o.progressKey !== null && o.decisions.some((d) => !d.passive && (d.code.startsWith("pick:") || d.code.startsWith("partner:") || d.code === "route:partner")))
        .map((o) => o.progressKey!),
    ),
  ].sort();
  return {
    cutoff,
    evidence: { entries: seen.length, lastSeq: seen.length > 0 ? Math.max(...seen.map((e) => e.seq)) : 0 },
    rows: rows.length,
    opportunities,
    accepted,
    lastSupport,
    decidedKeys,
  };
}

// Every delivery whose render is not known to be absent, written before native seq `seq`, oldest first: the
// exposures that came between and a later piece of the learner's work. A later explanation is linked to ALL of them;
// no single one is credited.
export function interveningExposures(history: History, seq: number): { readonly opportunityId: string; readonly episodeId: string; readonly realization: string; readonly render: RenderState; readonly j: number }[] {
  return history.opportunities
    .flatMap((o) => o.deliveries.filter((d) => d.render !== "absent").map((d) => ({ opportunityId: o.id, episodeId: d.episodeId, realization: d.realization, render: d.render, j: d.j, atSeq: d.atSeq })))
    .filter((d) => d.atSeq < seq)
    .sort((a, b) => a.j - b.j)
    .map(({ atSeq: _atSeq, ...d }) => d);
}
