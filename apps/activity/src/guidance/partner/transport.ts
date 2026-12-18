// Plan 033, unit F2 (docs/completion/033-F2.md): the SIMULATED transport and the exchange with a recorded partner.
// There is no network here and no way to reach one: a "send" hands the request to a recording, and the recording's
// events come back on a virtual clock. It exists to prove what the host does with every outcome BEFORE any live turn
// is authorized, and to record each one so a non-display can be explained afterwards.
//
// One exchange, for one partner-owned opportunity the coordinator has routed:
//
//   open      the context packet is frozen (its fingerprint is the exchange's idempotent identity); a `projection` row
//             and a pending `exchange` row are journaled. Nothing is reserved while the answer is awaited.
//   receive   each recorded event, in arrival order, judged against the page as it is THEN:
//               suppressed (the provider declined before generating)  -> partner:suppressed, nothing shown
//               a response that does not parse or does not match     -> partner:invalid,   no native action
//               no_reply (intentional silence)                       -> partner:no-reply,  no reservation
//               a reply, but the learner has moved on                -> partner:stale,     decision kept, no exposure
//               a reply, still current                               -> partner:reply: ONE reservation, then the
//                                                                       message and each directive with receipts
//               an error (timeout, disconnect, malformed stream, 409, 429, policy)  -> partner:failed
//               a safety event                                       -> required safety handling first, then failed
//             a second result for a settled exchange is counted as a duplicate and changes nothing.
//   never     a local cue in place of silence, failure or a late answer; a retry of an uncertain turn under a new
//             identity; a second presentation from another tab; text from the partner executed or journaled.
//
// Request-to-display and request-to-terminal are measured separately: a reply can be saved and never displayed.
import type { DecisionCode, JournalDraft, JournalSink, PartnerOutcome } from "@hazbot/contracts";
import { advanceAck } from "../compact";
import type { Coordinator, StepInput } from "../coordinator";
import { asCode } from "../observe";
import { matchProblem, type LiveState } from "./check";
import { planDirective, type DirectiveRun, type Presenter } from "./directives";
import { parseResponse } from "./parse";
import type { Projection } from "./project";
import type { ReceiptLedger } from "./receipts";
import type { ApResponse } from "./types";

// What a recording does, `afterMs` after the request was sent.
export type RecordedEvent =
  | { readonly afterMs: number; readonly kind: "suppressed"; readonly reason: string; readonly accepted?: { readonly epoch: string; readonly to: number } }
  | { readonly afterMs: number; readonly kind: "response"; readonly raw: unknown }
  | { readonly afterMs: number; readonly kind: "error"; readonly status: "timeout" | "disconnect" | "malformed-stream" | "409" | "429" | "policy" | "safety" };

export const RETRYABLE: readonly string[] = ["429"];
// Statuses after which the provider may or may not have committed the turn: never resent, only looked up.
export const UNCERTAIN: readonly string[] = ["timeout", "disconnect", "malformed-stream"];

// The surface a partner's reply is shown on. `message` is the identified tutor's surface: generated words are shown
// as the tutor's, never as Hazbot's approved wording. `safety` is the release's required handling.
export interface PartnerSurface extends Presenter {
  message(text: string): "rendered" | "unknown";
  safety(): "rendered" | "unknown";
}

export interface ExchangeResult {
  readonly exchangeId: string;
  readonly outcome: PartnerOutcome | "pending";
  readonly reason: string | null;
  readonly code: DecisionCode;
  readonly reserved: boolean;
  readonly attempts: number;
  readonly duplicates: number;
  readonly requestToDisplayMs: number | null;
  readonly requestToTerminalMs: number | null;
  // The acknowledged activity cursor after this exchange (it moves only on a matched acceptance).
  readonly acknowledged: number;
  readonly safetyHandled: boolean;
  // What may be done next, by the provider's rules as this host reads them.
  readonly recovery: "none" | "retry-same-request" | "lookup-only";
}

export interface Exchange {
  readonly exchangeId: string;
  // An event arrives. `step` and `live` are the page NOW.
  receive(event: RecordedEvent, atMs: number, step: StepInput, live: LiveState): void;
  // The learner pressed Next on a tour, or dismissed what is showing.
  next(atMs: number, live: LiveState): void;
  dismiss(atMs: number): void;
  // A permitted retry: the SAME request (same fingerprint), attempt + 1. False when the last status does not permit one.
  retry(atMs: number): boolean;
  // A failed exchange that will not be retried: the pending decision ends. Nothing else is started.
  abandon(step: StepInput): void;
  result(): ExchangeResult;
  runs(): readonly DirectiveRun[];
}

export function openExchange(o: {
  readonly coordinator: Coordinator;
  readonly sink: JournalSink;
  readonly ledger: ReceiptLedger;
  readonly surface: PartnerSurface;
  readonly projection: Extract<Projection, { ok: true }>;
  readonly opportunityId: string;
  readonly sentAtMs: number;
  readonly atSeq: number;
  readonly acknowledged: number;
  // The other tab's (or the pre-reload page's) view of whether this exchange was already permitted to present.
  readonly sharedPermit?: (exchangeId: string) => boolean;
}): Exchange {
  const { projection, sink } = o;
  const exchangeId = `x-${projection.fingerprint}`;
  let attempt = 1;
  let outcome: PartnerOutcome | "pending" = "pending";
  let reason: string | null = null;
  let code: DecisionCode = "route:partner";
  let reserved = false;
  let duplicates = 0;
  let displayMs: number | null = null;
  let terminalMs: number | null = null;
  let acknowledged = o.acknowledged;
  let safetyHandled = false;
  let lastError: string | null = null;
  let runs: DirectiveRun[] = [];
  let rows = 0;
  const put = (atSeq: number, elapsedMs: number, d: Omit<JournalDraft, "atSeq" | "elapsedMs" | "opportunityId" | "eventId">): void => void sink.append({ ...d, atSeq, elapsedMs, opportunityId: o.opportunityId, eventId: `${exchangeId}.${rows++}` });
  const p = projection.packet;
  put(o.atSeq, o.sentAtMs, { exchangeId, payload: { type: "projection", profile: "hazbot-scoped/ap-v1", digest: projection.fingerprint, bytes: projection.loss.bytes, events: p.between_turn_activity.events.length, folded: projection.loss.eventsFolded, dropped: projection.loss.snapshotFieldsDropped.length, unknowns: projection.loss.unknownFacts.map(asCode) } });
  const exchangeRow = (atSeq: number, atMs: number): void =>
    put(atSeq, atMs, {
      exchangeId,
      payload: { type: "exchange", attempt, outcome, reason: reason === null ? null : asCode(reason), fingerprint: projection.fingerprint, sentAtMs: o.sentAtMs, receivedAtMs: outcome === "pending" ? null : atMs, requestToDisplayMs: displayMs === null ? null : displayMs - o.sentAtMs, requestToTerminalMs: terminalMs === null ? null : terminalMs - o.sentAtMs },
    });
  exchangeRow(o.atSeq, o.sentAtMs);

  const settle = (next: PartnerOutcome, why: string | null, atMs: number, step: StepInput): void => {
    outcome = next;
    reason = why;
    terminalMs = atMs;
    const seq = step.prefix.at(-1)?.seq ?? o.atSeq;
    exchangeRow(seq, atMs);
    // The outcome is the owner's final decision on this opportunity. It is journaled as one, so nothing decides again.
    put(seq, atMs, { decisionId: `${o.opportunityId}.partner-outcome`, payload: { type: "decision", source: "partner", code, passive: false, legal: [], offered: [], omitted: [], nto: null, cutoff: { throughSeq: seq, throughJournalIndex: sink.rows().length - 1, uiRevision: asCode(step.ui.revision) } } });
  };
  const accept = (r: { epoch: string; to: number; outcome: string } | null): void => {
    acknowledged = advanceAck(p.between_turn_activity.capture_epoch, acknowledged, Number(p.between_turn_activity.to_revision), r);
  };
  // Returns false when another tab (or the page before a reload) already holds the permission: nothing is shown here.
  const present = (response: ApResponse, atMs: number, live: LiveState, seq: number): boolean => {
    // One permission winner across tabs and reloads: the ledger's `permitted` receipt is recorded once.
    const permitted = o.sharedPermit?.(exchangeId) !== true && o.ledger.record({ exchangeId, component: "exchange", step: "", phase: "permitted", status: "ok", atMs }) === "recorded";
    if (!permitted) return false;
    const delivered = (realization: string, target: string | null, render: "rendered" | "unknown" | "stale" | "unavailable", step: string | null): void => {
      if (render === "rendered" || render === "unknown") displayMs ??= atMs;
      put(seq, atMs, { exchangeId, episodeId: `ep-${exchangeId}`, payload: { type: "delivery", realization, presenter: "tutor", target: target === null ? null : asCode(target), render: render === "rendered" ? "confirmed" : render === "unknown" ? "unknown" : "absent", step, nativeSeq: null } });
    };
    // The message first (order is preserved): reserved, shown on the tutor's surface, then its final receipt.
    if (response.learner_message !== null) {
      o.ledger.record({ exchangeId, component: "message", step: "", phase: "reserved", status: "ok", atMs });
      const shown = o.surface.message(response.learner_message.text);
      o.ledger.record({ exchangeId, component: "message", step: "", phase: "final", status: shown, atMs });
      delivered("partner:message", null, shown, null);
    }
    runs = response.directives.map((d) => planDirective(p, d, { exchangeId, ledger: o.ledger, presenter: o.surface }));
    for (const r of runs) {
      if (!r.verdict.ok) continue;
      const status = r.start(live, atMs);
      delivered(`partner:${r.verdict.op}`, null, status === "rendered" || status === "unknown" ? status : status === "stale" ? "stale" : "unavailable", r.verdict.op === "tour" ? "step-1" : null);
    }
    return true;
  };

  return {
    exchangeId,
    runs: () => runs,
    receive(event, atMs, step, live) {
      const seq = step.prefix.at(-1)?.seq ?? o.atSeq;
      // A result for an exchange that is already settled is a duplicate: counted, never acted on.
      if (outcome !== "pending") {
        duplicates++;
        return;
      }
      if (event.kind === "suppressed") {
        code = "partner:suppressed";
        o.coordinator.recheck(step, { outcome: "suppressed" });
        accept(event.accepted ? { ...event.accepted, outcome: "suppressed" } : null);
        return settle("suppressed", event.reason, atMs, step);
      }
      if (event.kind === "error") {
        lastError = event.status;
        // Required safety handling comes first, whatever has happened to the pedagogical target.
        if (event.status === "safety") {
          o.ledger.record({ exchangeId, component: "safety", step: "", phase: "final", status: o.surface.safety(), atMs });
          safetyHandled = true;
        }
        code = "partner:failed";
        // A status that permits resending the same request keeps the decision pending for that retry; any other
        // failure ends it. Either way nothing local takes its place.
        if (!RETRYABLE.includes(event.status)) o.coordinator.recheck(step, { outcome: "failed" });
        return settle("failed", event.status, atMs, step);
      }
      const parsed = parseResponse(event.raw);
      const mismatch = parsed.ok ? matchProblem(p, parsed.response) : null;
      if (!parsed.ok || mismatch !== null) {
        code = "partner:invalid";
        o.coordinator.recheck(step, { outcome: "invalid" });
        return settle("invalid", parsed.ok ? mismatch : parsed.problem, atMs, step);
      }
      const response = parsed.response;
      const accepted = response.in_reply_to.accepted_activity;
      accept(accepted ? { epoch: accepted.capture_epoch, to: Number(accepted.to_revision), outcome: response.disposition } : null);
      if (response.disposition === "no_reply") {
        code = "partner:no-reply";
        o.coordinator.recheck(step, { outcome: "no-reply" });
        return settle("no-reply", response.reason, atMs, step);
      }
      // A reply. Is it still about the page as it is? The coordinator re-reads; if the learner has moved on the
      // decision is kept in the record and nothing is shown.
      const checked = o.coordinator.recheck(step, { outcome: "reply" });
      if (checked === null || !checked.reserved) {
        code = "partner:stale";
        for (const d of response.directives) o.ledger.record({ exchangeId, component: d.directive_id, step: "", phase: "final", status: "stale", atMs });
        if (response.learner_message !== null) o.ledger.record({ exchangeId, component: "message", step: "", phase: "final", status: "stale", atMs });
        return settle("stale", checked?.code ?? "no-pending-decision", atMs, step);
      }
      reserved = true;
      code = "partner:reply";
      const here = present(response, atMs, live, seq);
      // A tour still showing is not terminal until the learner ends it; everything else is terminal now.
      if (!runs.some((r) => r.state() === "showing")) settle("reply", here ? response.reason : "presentation-permitted-elsewhere", atMs, step);
      else {
        outcome = "reply";
        reason = response.reason;
        exchangeRow(seq, atMs);
      }
    },
    next(atMs, live) {
      for (const r of runs) {
        if (r.state() !== "showing") continue;
        r.next(live, atMs);
        if (r.state() !== "showing") terminalMs ??= atMs;
      }
    },
    dismiss(atMs) {
      for (const r of runs) {
        if (r.state() !== "showing") continue;
        r.dismiss(atMs);
        terminalMs ??= atMs;
      }
    },
    retry(atMs) {
      if (outcome !== "failed" || lastError === null || !RETRYABLE.includes(lastError)) return false;
      attempt++;
      outcome = "pending";
      reason = null;
      terminalMs = null;
      code = "route:partner";
      // The same frozen request under the same identity: the fingerprint does not change.
      exchangeRow(o.atSeq, atMs);
      return true;
    },
    abandon(step) {
      if (outcome === "failed") o.coordinator.recheck(step, { outcome: "failed" });
    },
    result: () => ({
      exchangeId,
      outcome,
      reason,
      code,
      reserved,
      attempts: attempt,
      duplicates,
      requestToDisplayMs: displayMs === null ? null : displayMs - o.sentAtMs,
      requestToTerminalMs: terminalMs === null ? null : terminalMs - o.sentAtMs,
      acknowledged,
      safetyHandled,
      recovery: outcome !== "failed" || lastError === null ? "none" : RETRYABLE.includes(lastError) ? "retry-same-request" : UNCERTAIN.includes(lastError) ? "lookup-only" : "none",
    }),
  };
}
