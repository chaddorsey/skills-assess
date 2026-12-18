// Plan 033, unit G4 (docs/completion/033-G4.md): the ONE coordinator of an investigation. Every source of a guidance
// decision goes through it, and it alone may reserve the learner's attention.
//
//   decide(step)   freeze the reading at a cutoff; record the boundary, what was detected, the hard checks and who
//                  owns the opportunity; ask the owner (and, passively, any comparator); keep at most ONE pending
//                  decision. A decision is a revocable token, never a reservation: nothing is reserved while a
//                  decision (or a partner's answer) is awaited.
//   recheck(step)  immediately before a visible effect: read again. If the learner has moved on (a new run, a
//                  rewritten claim, detached evidence, typing, quiet) the pending decision is WITHDRAWN and nothing
//                  else takes its place. Otherwise one reservation is made, once.
//
// What it never does: dispatch an action, open a graph, write to the native record, set a timer, call a network, or
// hand an opportunity to a second decision maker after the first was silent, failed or late. In this goal no session
// may deliver (`session.delivery` is false), so a reservation is as far as anything goes: the effect is "planned".
//
// One relevant state is one opportunity: deciding again on an unchanged state writes nothing and returns the same code.
import type { DecisionCode, DecisionOwner, EvidenceEntry, GuidanceSession, JournalDraft, JournalSink, PartnerOutcome } from "@hazbot/contracts";
import { alias } from "./alias";
import { offerFor } from "./capabilities";
import { foldHistory } from "./history";
import { detect, invalidation, opportunityKey, type Finding } from "./opportunities";
import { ownerOf } from "./ownership";
import { readInvestigation, type Capabilities, type Investigation, type SimAdapterReading, type StatedGoal, type UiState } from "./read";
import { SHOW_PREFIX } from "./family-moves";
import { ASK_OWL_PREFIX } from "./questions";
import { hardChecks, selectLocal, type LocalDecision } from "./selection";

export interface StepInput {
  readonly prefix: readonly EvidenceEntry[];
  readonly ui: UiState;
  readonly goal: StatedGoal | null;
  readonly elapsedMs: number;
}
export interface StepResult {
  // The owner's decision at this step (in shadow, where nobody owns it, the local comparator's).
  readonly code: DecisionCode;
  readonly owner: DecisionOwner;
  // The local selector's code on the same reading, whoever owns the decision.
  readonly local: DecisionCode;
  readonly opportunityId: string | null;
  readonly reading: Investigation;
  readonly decision: LocalDecision;
  readonly rows: number;
}
export interface Pending {
  readonly opportunityId: string;
  readonly decisionId: string;
  readonly owner: "local" | "partner";
  readonly code: DecisionCode;
  readonly finding: Finding | null;
  readonly boundarySeq: number;
  readonly throughSeq: number;
  readonly claimVersions: string;
}
export interface Coordinator {
  decide(step: StepInput): StepResult;
  // `partner`: the partner's outcome for a pending partner-owned decision, once there is one.
  recheck(step: StepInput, partner?: { readonly outcome: PartnerOutcome }): { readonly code: DecisionCode; readonly reserved: boolean } | null;
  // The learner (or a mode change) ends pending work now: quiet, navigation, an explicit request.
  withdraw(step: StepInput, code: `cancel:${"superseded" | "student-acted" | "target-removed"}`): boolean;
  pending(): Pending | null;
  reservations(): number;
}

export function createCoordinator(o: { readonly sink: JournalSink; readonly session: GuidanceSession; readonly adapter: SimAdapterReading; readonly page: string; readonly capabilities: Capabilities; readonly drafts?: boolean; readonly family?: boolean }): Coordinator {
  const { sink, session } = o;
  let pending: Pending | null = null;
  let reservations = 0;
  const reading = (s: StepInput): Investigation => readInvestigation(s.prefix, { page: o.page, adapter: o.adapter, ui: s.ui, capabilities: o.capabilities, ...(s.goal ? { goal: s.goal } : {}) });
  const cutoffOf = (inv: Investigation) => ({ throughSeq: inv.throughSeq, throughJournalIndex: sink.rows().length - 1, uiRevision: inv.ui.revision });
  const historyAt = (s: StepInput, inv: Investigation) => foldHistory(sink.rows(), s.prefix, { throughSeq: inv.throughSeq, throughJournalIndex: Number.MAX_SAFE_INTEGER, uiRevision: inv.ui.revision });
  const put = (d: JournalDraft): void => void sink.append(d);
  const claimVersions = (inv: Investigation): string => inv.claims.map((c) => `${c.id}@${c.versionSeq}`).join(",");

  return {
    pending: () => pending,
    reservations: () => reservations,

    decide(step) {
      const inv = reading(step);
      const history = historyAt(step, inv);
      const detections = detect(inv);
      // Unit Q1: the questions this visit has already decided on and not withdrawn (asked, answered or declined).
      const asked = history.opportunities.flatMap((x) => (x.withdrawn === null ? x.decisions.flatMap((d) => (d.code.startsWith(`pick:${ASK_OWL_PREFIX}`) ? [d.code.slice(5 + ASK_OWL_PREFIX.length)] : [])) : []));
      // Unit M1: the family moves this visit has already decided on and not withdrawn.
      const shown = history.opportunities.flatMap((x) => (x.withdrawn === null ? x.decisions.flatMap((d) => (d.code.startsWith(`pick:${SHOW_PREFIX}`) ? [d.code.slice(5 + SHOW_PREFIX.length)] : [])) : []));
      const local = selectLocal(inv, detections, (f) => hardChecks(inv, history, session, step.elapsedMs, f), o.drafts === true ? { asked, drafts: true } : undefined, o.family === true ? { shown } : undefined);
      const own = ownerOf(session, inv.boundary.kind);
      const finding = local.finding;
      // A question is its own opportunity: one question at one boundary (unit Q1).
      const opp = finding
        ? alias("opp", opportunityKey(sink.header.generation, sink.header.visit, inv.goal.revision, finding))
        : local.question
          ? alias("opp", [sink.header.generation, sink.header.visit, "ask", local.question.id, inv.boundary.seq].join("|"))
          : local.family
            ? alias("opp", [sink.header.generation, sink.header.visit, "show", local.family.id, inv.boundary.seq].join("|"))
            : `bnd-${inv.boundary.seq}-${inv.goal.revision}`;
      const before = sink.rows().length;
      const result = (code: DecisionCode): StepResult => ({ code, owner: own.owner, local: local.code, opportunityId: opp, reading: inv, decision: local, rows: sink.rows().length - before });
      // One relevant state is one opportunity: already decided on, nothing is written again.
      const seen = history.opportunities.find((x) => x.id === opp);
      if (seen && seen.decisions.length > 0) {
        const mine = seen.decisions.filter((d) => !d.passive).at(-1) ?? seen.decisions.at(-1)!;
        return result(seen.withdrawn !== null ? (seen.withdrawn as DecisionCode) : mine.code);
      }
      // One pending automatic decision at a time: a second boundary does not queue behind it.
      if (pending !== null) return result("defer:until-boundary");
      const base = { atSeq: inv.throughSeq, elapsedMs: step.elapsedMs, opportunityId: opp };
      const cutoff = cutoffOf(inv);
      put({ ...base, eventId: `${opp}.b`, payload: { type: "boundary", trigger: inv.boundary.kind, actor: "student", cutoff } });
      if (finding) {
        put({ ...base, eventId: `${opp}.d`, payload: { type: "detected", rule: finding.rule, binding: finding.binding, shape: finding.shape, focus: finding.focus, basis: finding.basis, confidence: finding.confidence, competing: finding.competing, progressKey: finding.progressKey, missing: finding.missing } });
      }
      // The hard checks as the OWNER is under them: a partner-owned boundary is checked without any local finding.
      const hard = hardChecks(inv, history, session, step.elapsedMs, own.owner === "partner" ? null : finding);
      put({ ...base, eventId: `${opp}.e`, payload: { type: "eligibility", eligible: hard.eligible, exclusions: hard.exclusions, budgetLeft: hard.budgetLeft } });
      put({ ...base, eventId: `${opp}.o`, payload: { type: "ownership", mode: session.mode, owner: own.owner, displayOwner: own.owner === "partner" || own.owner === "local" ? own.owner : "none", transport: session.transport } });
      const decisionRow = (source: "local" | "partner", code: DecisionCode, passive: boolean, offer: { legal: readonly string[]; offered: readonly { move: string; nto?: string | null }[]; omitted: readonly { id: string; reason: string }[] }, nto: string | null) => {
        // The intended act of every offered move, only when one has a code (so older journals and fixtures are unchanged).
        const offeredNto = offer.offered.map((x) => x.nto ?? null);
        put({ ...base, eventId: `${opp}.c-${source}`, decisionId: `${opp}.${source}`, payload: { type: "decision", source, code, passive, legal: offer.legal, offered: offer.offered.map((x) => x.move), omitted: offer.omitted, nto, ...(offeredNto.some((x) => x !== null) ? { offeredNto } : {}), cutoff: cutoffOf(inv) } });
      };
      const token = (owner: "local" | "partner", code: DecisionCode): void => {
        pending = { opportunityId: opp, decisionId: `${opp}.${owner}`, owner, code, finding: owner === "local" ? finding : null, boundarySeq: inv.boundary.seq, throughSeq: inv.throughSeq, claimVersions: claimVersions(inv) };
      };
      const partnerOffer = offerFor(null, inv.sim, "partner-ap-v1");
      if (own.owner === "local") {
        decisionRow("local", local.code, false, local.offer, local.nto);
        if (local.code.startsWith("pick:")) token("local", local.code);
        return result(local.code);
      }
      if (own.owner === "partner") {
        // No positive local rule is required: the boundary is offered if it passes the hard checks. The local selector
        // runs passively on the same reading, for comparison only.
        const code: DecisionCode = hard.eligible ? "route:partner" : `wait:${hard.wait!}`;
        decisionRow("partner", code, false, partnerOffer, null);
        decisionRow("local", local.code, true, local.offer, local.nto);
        if (hard.eligible) token("partner", code);
        return result(code);
      }
      // Nobody owns it (shadow, or a boundary the assigned partner does not carry): comparators only.
      if (own.comparators.includes("local")) decisionRow("local", local.code, true, local.offer, local.nto);
      if (own.comparators.includes("partner")) decisionRow("partner", "route:partner", true, partnerOffer, null);
      return result(local.code);
    },

    recheck(step, partner) {
      if (pending === null) return null;
      const p = pending;
      const inv = reading(step);
      const base = { atSeq: inv.throughSeq, elapsedMs: step.elapsedMs, opportunityId: p.opportunityId };
      const withdraw = (code: `cancel:${string}`): { code: DecisionCode; reserved: boolean } => {
        put({ ...base, eventId: `${p.opportunityId}.w`, parentId: p.decisionId, payload: { type: "withdrawal", code: code as never } });
        pending = null;
        return { code: code as DecisionCode, reserved: false };
      };
      // Has the learner moved on? A finding is re-read; a partner-owned boundary (no local finding) is checked on what
      // it rested on: the run it followed, the claims as they stood, and whether the student is composing.
      const gone = p.finding
        ? invalidation(p.finding, inv)
        : inv.ui.editing
          ? "cancel:editing"
          : inv.runOpen || inv.boundary.seq !== p.boundarySeq
            ? inv.boundary.kind === "run-end" || inv.runOpen
              ? "cancel:new-run"
              : "cancel:student-acted"
            : claimVersions(inv) !== p.claimVersions
              ? "cancel:claim-revised"
              : null;
      if (gone !== null) return withdraw(gone);
      const history = historyAt(step, inv);
      const hard = hardChecks(inv, history, session, step.elapsedMs, null);
      if (!hard.eligible) return withdraw("cancel:superseded");
      const reserve = (): void => {
        put({ ...base, eventId: `${p.opportunityId}.r`, parentId: p.decisionId, payload: { type: "reservation", held: true, reason: session.delivery ? null : "delivery-off-planned-only" } });
        reservations++;
        pending = null;
      };
      if (p.owner === "local") {
        reserve();
        return { code: p.code, reserved: true };
      }
      // Partner-owned: nothing is reserved while its answer is awaited, and nothing replaces a silent or failed answer.
      if (partner === undefined) return { code: p.code, reserved: false };
      if (partner.outcome === "reply") {
        reserve();
        return { code: "partner:reply", reserved: true };
      }
      pending = null;
      return { code: `partner:${partner.outcome}`, reserved: false };
    },

    withdraw(step, code) {
      if (pending === null) return false;
      const p = pending;
      const inv = reading(step);
      put({ atSeq: inv.throughSeq, elapsedMs: step.elapsedMs, opportunityId: p.opportunityId, eventId: `${p.opportunityId}.w`, parentId: p.decisionId, payload: { type: "withdrawal", code } });
      pending = null;
      return true;
    },
  };
}
