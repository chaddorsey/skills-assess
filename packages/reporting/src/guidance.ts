// Plan 033, unit F2 (docs/completion/033-F2.md): the research join. Pure functions from an interaction journal
// (contracts guidance.ts JournalRow) and the native record it sits beside, to separate tables: opportunities,
// decisions, exchanges, exposures, learner actions, and a BRIDGE from each later piece of the learner's work to every
// exposure that came before it. Everything is joined by explicit ids and seqs; nothing is matched by time or by text.
//
// What this is not: a score. No table here rates a learner, a decision or an explanation, and nothing in it feeds the
// report's ratings. An opportunity with no exposure is a row like any other: the denominator is opportunities, never
// the assistant's messages.
import { NTO_RUBRIC, type EvidenceEntry, type JournalRow } from "@hazbot/contracts";

export interface OpportunityRow {
  readonly opportunityId: string;
  readonly generation: string;
  readonly visit: string;
  readonly boundary: string | null;
  readonly boundarySeq: number | null;
  readonly rule: string | null;
  readonly focus: string | null;
  readonly owner: string | null;
  readonly mode: string | null;
  readonly eligible: boolean | null;
  readonly exclusions: readonly string[];
  // How far it got: detected only, decided, routed to a partner, reserved, exposed (a render confirmed or unknown).
  readonly reached: "boundary" | "decided" | "routed" | "reserved" | "exposed";
  readonly withdrawn: string | null;
  readonly exposures: number;
  // Plan 033, unit Q1: the question this opportunity was about (the catalog's question id, from the owner's decision
  // `pick:ask-owl-<id>`), or null when it was about no question.
  readonly question: string | null;
  // For a question: "none" (not put to the learner), "asked" (put, no response yet or page left), "answered" (a
  // response arrived; its words are in the native record, never here) or "declined" ("Not now"). Null with no question.
  readonly response: "none" | "asked" | "answered" | "declined" | null;
}
export interface DecisionRow {
  readonly opportunityId: string;
  readonly decisionId: string;
  readonly j: number;
  readonly source: string;
  readonly code: string;
  readonly passive: boolean;
  readonly throughSeq: number;
}
export interface ExchangeRow {
  readonly opportunityId: string;
  readonly exchangeId: string;
  readonly attempts: number;
  readonly outcome: string;
  readonly reason: string | null;
  readonly requestToDisplayMs: number | null;
  readonly requestToTerminalMs: number | null;
}
export interface ExposureRow {
  readonly opportunityId: string;
  readonly episodeId: string;
  readonly j: number;
  readonly atSeq: number;
  readonly realization: string;
  readonly presenter: string;
  readonly step: string | null;
  // "confirmed", "unknown" (the surface did not say) or "absent" (known not shown; not an exposure).
  readonly render: string;
  readonly closure: string | null;
}
export interface LearnerRow {
  readonly opportunityId: string;
  readonly seq: number;
  readonly relation: string;
  readonly what: string;
}
// One later piece of the learner's work (a committed claim version, a storyboard edit), with every exposure before it.
export interface ArtifactRow {
  readonly seq: number;
  readonly kind: string;
  readonly ref: string;
  readonly interveningExposures: readonly string[];
}
// Plan 033, NTO as measurement: the tutoring acts of one opportunity, in three separate columns. OFFERED: the intended
// act of each move on the menu. CHOSEN: the move the owner picked, its intended act, and who picked it. OBSERVED: what
// each independent coder found in the words actually delivered (never filled in from the intention). `enacted` says
// whether the chosen move's intended act is among the observed ones: null while there is nothing to compare (no
// intended act, or no reading yet, or the readers have not resolved it).
export interface ActsRow {
  readonly opportunityId: string;
  readonly offered: readonly { readonly move: string; readonly nto: string | null }[];
  readonly chosen: { readonly move: string; readonly nto: string | null; readonly by: string } | null;
  readonly observed: readonly { readonly episodeId: string; readonly source: string; readonly status: string; readonly codes: readonly string[] }[];
  readonly enacted: boolean | null;
}
export interface GuidanceTables {
  readonly opportunities: readonly OpportunityRow[];
  readonly decisions: readonly DecisionRow[];
  readonly exchanges: readonly ExchangeRow[];
  readonly exposures: readonly ExposureRow[];
  readonly learner: readonly LearnerRow[];
  // One row per opportunity that offered, chose or was read for a tutoring act (others have nothing to say here).
  readonly acts: readonly ActsRow[];
  readonly artifacts: readonly ArtifactRow[];
  // candidates -> eligible -> decided -> routed -> reserved -> exposed, with opportunities as the denominator.
  readonly funnel: { readonly opportunities: number; readonly eligible: number; readonly decidedToAct: number; readonly routed: number; readonly reserved: number; readonly exposed: number; readonly unknownRender: number };
}

const isExposure = (render: string): boolean => render !== "absent";
// The decision code of a question put through the owl (apps/activity/src/guidance/questions.ts).
const ASK_OWL = "pick:ask-owl-";

export function joinGuidance(journal: readonly JournalRow[], evidence: readonly EvidenceEntry[]): GuidanceTables {
  const ids: string[] = [];
  const by = new Map<string, JournalRow[]>();
  for (const r of journal) {
    if (!by.has(r.opportunityId)) {
      by.set(r.opportunityId, []);
      ids.push(r.opportunityId);
    }
    by.get(r.opportunityId)!.push(r);
  }
  const decisions: DecisionRow[] = [];
  const exchanges: ExchangeRow[] = [];
  const exposures: ExposureRow[] = [];
  const learner: LearnerRow[] = [];
  const acts: ActsRow[] = [];
  const opportunities: OpportunityRow[] = ids.map((id) => {
    const rows = by.get(id)!;
    let boundary: string | null = null;
    let boundarySeq: number | null = null;
    let rule: string | null = null;
    let focus: string | null = null;
    let owner: string | null = null;
    let mode: string | null = null;
    let eligible: boolean | null = null;
    let exclusions: readonly string[] = [];
    let withdrawn: string | null = null;
    let reserved = false;
    let routed = false;
    let decided = false;
    let question: string | null = null;
    let answered = false;
    let offeredActs: { move: string; nto: string | null }[] = [];
    let chosenAct: ActsRow["chosen"] = null;
    const observedActs: { episodeId: string; source: string; status: string; codes: readonly string[] }[] = [];
    const mine: ExposureRow[] = [];
    const ex = new Map<string, ExchangeRow>();
    for (const r of rows) {
      const p = r.payload;
      if (p.type === "boundary") {
        boundary = p.trigger;
        boundarySeq = p.cutoff.throughSeq;
      } else if (p.type === "detected") {
        rule = p.rule;
        focus = p.focus;
      } else if (p.type === "eligibility") {
        eligible = p.eligible;
        exclusions = p.exclusions;
      } else if (p.type === "ownership") {
        owner = p.owner;
        mode = p.mode;
      } else if (p.type === "decision") {
        decisions.push({ opportunityId: id, decisionId: r.decisionId ?? "", j: r.j, source: p.source, code: p.code, passive: p.passive, throughSeq: p.cutoff.throughSeq });
        if (!p.passive && p.code.startsWith(ASK_OWL)) question = p.code.slice(ASK_OWL.length);
        // The owner's decision carries the menu's intended acts and, for a pick, the chosen move's.
        if (!p.passive) {
          offeredActs = p.offered.map((move, i) => ({ move, nto: p.offeredNto?.[i] ?? null }));
          chosenAct = p.code.startsWith("pick:") ? { move: p.code.slice(5), nto: p.nto, by: p.source } : null;
        }
        if (!p.passive) {
          decided = decided || p.code.startsWith("pick:") || p.code === "route:partner";
          routed = routed || p.code === "route:partner";
        }
      } else if (p.type === "exchange") {
        const had = ex.get(r.exchangeId ?? "");
        ex.set(r.exchangeId ?? "", { opportunityId: id, exchangeId: r.exchangeId ?? "", attempts: Math.max(had?.attempts ?? 0, p.attempt), outcome: p.outcome, reason: p.reason, requestToDisplayMs: p.requestToDisplayMs ?? had?.requestToDisplayMs ?? null, requestToTerminalMs: p.requestToTerminalMs ?? had?.requestToTerminalMs ?? null });
      } else if (p.type === "reservation") reserved = reserved || p.held;
      else if (p.type === "delivery") mine.push({ opportunityId: id, episodeId: r.episodeId ?? "", j: r.j, atSeq: r.atSeq, realization: p.realization, presenter: p.presenter, step: p.step, render: p.render, closure: null });
      else if (p.type === "closure") {
        for (let i = 0; i < mine.length; i++) if (mine[i]!.episodeId === r.episodeId) mine[i] = { ...mine[i]!, closure: p.cause };
      } else if (p.type === "withdrawal") withdrawn = p.code;
      else if (p.type === "interpretation" && p.rubric === NTO_RUBRIC && p.codes) observedActs.push({ episodeId: r.episodeId ?? "", source: p.source, status: p.status, codes: p.codes });
      else if (p.type === "learner") {
        learner.push({ opportunityId: id, seq: p.seq, relation: p.relation, what: p.what });
        if (p.what === "owl-response") answered = true;
      }
    }
    if (offeredActs.some((x) => x.nto !== null) || (chosenAct !== null && chosenAct.nto !== null) || observedActs.length > 0) {
      const intended = (chosenAct as ActsRow["chosen"])?.nto ?? null;
      // Compared only against readings that are not in dispute.
      const settled = observedActs.filter((x) => x.status !== "unresolved");
      acts.push({ opportunityId: id, offered: offeredActs, chosen: chosenAct, observed: observedActs, enacted: intended === null || settled.length === 0 ? null : settled.some((x) => x.codes.includes(intended)) });
    }
    exchanges.push(...ex.values());
    exposures.push(...mine);
    const shown = mine.filter((m) => isExposure(m.render)).length;
    return { opportunityId: id, generation: rows[0]!.generation, visit: rows[0]!.visit, boundary, boundarySeq, rule, focus, owner, mode, eligible, exclusions, reached: shown > 0 ? "exposed" : reserved ? "reserved" : routed ? "routed" : decided ? "decided" : "boundary", withdrawn, exposures: shown, question, response: question === null ? null : answered ? "answered" : mine.some((m) => m.closure === "declined") ? "declined" : shown > 0 ? "asked" : "none" };
  });
  // The learner's later artifacts, from the native record: each is linked to EVERY exposure written before it.
  const shown = exposures.filter((x) => isExposure(x.render));
  const artifacts: ArtifactRow[] = [];
  for (const e of evidence) {
    const ref = e.kind === "thinking" && e.claim !== undefined ? `${e.claim}@${e.seq}` : e.kind === "storyboard" ? `story@${e.seq}` : null;
    if (ref === null) continue;
    artifacts.push({ seq: e.seq, kind: e.kind === "thinking" ? "claim-version" : "storyboard-op", ref, interveningExposures: shown.filter((x) => x.atSeq < e.seq).map((x) => `${x.episodeId}/${x.realization}`) });
  }
  return {
    opportunities,
    decisions,
    exchanges,
    exposures,
    acts, learner,
    artifacts,
    funnel: {
      opportunities: opportunities.length,
      eligible: opportunities.filter((o) => o.eligible === true).length,
      decidedToAct: opportunities.filter((o) => o.reached !== "boundary").length,
      routed: opportunities.filter((o) => decisions.some((d) => d.opportunityId === o.opportunityId && !d.passive && d.code === "route:partner")).length,
      reserved: opportunities.filter((o) => o.reached === "reserved" || o.reached === "exposed").length,
      exposed: opportunities.filter((o) => o.reached === "exposed").length,
      unknownRender: shown.filter((x) => x.render === "unknown").length,
    },
  };
}
