// Plan 033, unit F2 (docs/completion/033-F2.md): replaying a recorded partner exchange. A guidance fixture (the native
// entries and steps) plus an exchange recording (fixtures/guidance/partner/<name>.exchange.json: what the "wire" did
// and what the learner did meanwhile, each at a stated millisecond) are run on a VIRTUAL clock through the real
// coordinator, projection, parser, checks, directive stepper and receipt ledger. No timer, no network, no page.
//
// The recording's response bodies carry placeholders (`{{client_request_id}}`, `{{opportunity_id}}`, ...) filled from
// the request actually built, so a recording answers the request the host really made (and a deliberately wrong id in
// a recording stays wrong).
import { INTERACTION_SCHEMA, type DecisionCode, type JournalRow } from "@hazbot/contracts";
import { wildfireReading } from "../adapters/wildfire";
import { floodReading } from "../adapters/flood";
import { GUIDANCE_CATALOG_DIGEST } from "../catalog";
import { normalize, scopedWindow } from "../compact";
import { SYNTHETIC_ASSIGNMENT } from "../compare";
import { createCoordinator, type StepInput } from "../coordinator";
import { createMemorySink } from "../journal";
import { sessionFor, type ReplayFixture } from "../replay";
import type { LiveState } from "./check";
import { projectContext } from "./project";
import { createReceiptLedger, type Receipt } from "./receipts";
import { openExchange, type ExchangeResult, type PartnerSurface, type RecordedEvent } from "./transport";
import type { ApOperation } from "./types";

// What the learner (or the page) does while the exchange is open.
export type LiveEvent =
  // The native record moves on to a later step of the fixture (a new run, a rewritten claim).
  | { readonly atMs: number; readonly do: "step"; readonly label: string }
  | { readonly atMs: number; readonly do: "remove-target"; readonly target: string }
  | { readonly atMs: number; readonly do: "next" }
  | { readonly atMs: number; readonly do: "dismiss" }
  | { readonly atMs: number; readonly do: "quiet" }
  // Another tab (or the page before a reload) has already been permitted to present this exchange.
  | { readonly atMs: number; readonly do: "other-tab-permitted" }
  | { readonly atMs: number; readonly do: "retry" }
  | { readonly atMs: number; readonly do: "abandon" };

export interface RecordedExchange {
  readonly synthetic: true;
  readonly about: string;
  readonly fixture: string;
  readonly mode?: "partner" | "collaborative";
  readonly targets: readonly string[];
  readonly operations: readonly ApOperation[];
  readonly wire: readonly RecordedEvent[];
  readonly live: readonly LiveEvent[];
  // What the surface reports when asked to render: "unknown" models a surface with no callback.
  readonly surface?: "rendered" | "unknown";
}

export interface ExchangeTrace {
  readonly recording: string;
  readonly fixture: string;
  readonly routed: DecisionCode;
  readonly local: DecisionCode;
  readonly unsupported: string | null;
  readonly result: ExchangeResult | null;
  readonly shown: readonly { readonly what: string; readonly target: string | null; readonly atMs: number }[];
  readonly receipts: readonly Receipt[];
  readonly reservations: number;
  // Non-passive local picks journaled for this opportunity: must be 0 (the local selector is only a comparator here).
  readonly localPicks: number;
  readonly journal: readonly JournalRow[];
  readonly timeline: readonly string[];
}

const fill = (x: unknown, vars: Record<string, string>): unknown => {
  if (typeof x === "string") return x.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? "");
  if (Array.isArray(x)) return x.map((v) => fill(v, vars));
  if (x !== null && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fill(v, vars)]));
  return x;
};

export function replayExchange(name: string, f: ReplayFixture, rec: RecordedExchange): ExchangeTrace {
  const session = { ...sessionFor(rec.mode ?? "partner"), catalogDigest: GUIDANCE_CATALOG_DIGEST };
  const sink = createMemorySink({ schema: INTERACTION_SCHEMA, generation: "gen-replay", visit: "visit-1", build: "replay", sim: f.sim, task: f.page, session, clock: "fake", observation: { renderCallbacks: rec.surface === "unknown" ? "none" : "all" } });
  const adapter = f.sim === "wildfire-model" ? wildfireReading : floodReading;
  const coordinator = createCoordinator({ sink, session, adapter, page: f.page, capabilities: f.capabilities });
  const ledger = createReceiptLedger();
  const first = f.steps[0]!;
  const t0 = f.entries[0]?.at ?? 0;
  const inputAt = (label: string, over: Partial<StepInput["ui"]> = {}): StepInput => {
    const s = f.steps.find((x) => x.label === label) ?? first;
    const prefix = f.entries.filter((e) => e.seq <= s.throughSeq);
    return { prefix, ui: { ...s.ui, ...over }, goal: s.goal, elapsedMs: (prefix.at(-1)?.at ?? t0) - t0 };
  };
  let now = inputAt(first.label);
  const decided = coordinator.decide(now);
  const timeline: string[] = [`0 ms  boundary ${decided.reading.boundary.kind}; owner ${decided.owner}; decision ${decided.code}; local selector, passively: ${decided.local}`];
  const shown: { what: string; target: string | null; atMs: number }[] = [];
  const base = (extra: Partial<ExchangeTrace>): ExchangeTrace => ({
    recording: name,
    fixture: f.id,
    routed: decided.code,
    local: decided.local,
    unsupported: null,
    result: null,
    shown,
    receipts: ledger.all(),
    reservations: coordinator.reservations(),
    localPicks: sink.rows().filter((r) => r.payload.type === "decision" && r.payload.source === "local" && !r.payload.passive && r.payload.code.startsWith("pick:")).length,
    journal: sink.rows(),
    timeline,
    ...extra,
  });
  if (decided.code !== "route:partner") return base({});
  const projection = projectContext({ inv: decided.reading, events: scopedWindow(normalize(now.prefix, f.page)), assignment: SYNTHETIC_ASSIGNMENT, visit: "visit-1", epoch: "epoch-1", fromRevision: 0, turn: 1, opportunityId: `opportunity-${first.throughSeq}`, t0, targets: rec.targets, operations: rec.operations, flags: { learnerRequestActive: false, typing: now.ui.editing, guidanceActive: false }, capture: "synthetic" });
  if (!projection.ok) {
    timeline.push(`0 ms  not sent: ${projection.unsupported}`);
    return base({ unsupported: projection.unsupported });
  }
  const p = projection.packet;
  let clock = 0;
  const targets = new Set(rec.targets);
  let otherTab = false;
  const live = (): LiveState => ({ stateEpoch: p.interactive_context.basis.state_epoch, stateCursor: String(now.prefix.at(-1)?.seq ?? 0), targets: [...targets] });
  const rendered = rec.surface ?? "rendered";
  const surface: PartnerSurface = {
    present: (op, targetId) => (shown.push({ what: op, target: targetId, atMs: clock }), rendered),
    clear: () => {},
    message: () => (shown.push({ what: "message", target: null, atMs: clock }), rendered),
    safety: () => (shown.push({ what: "safety-handling", target: null, atMs: clock }), rendered),
  };
  const exchange = openExchange({ coordinator, sink, ledger, surface, projection, opportunityId: decided.opportunityId!, sentAtMs: 0, atSeq: decided.reading.throughSeq, acknowledged: 0, sharedPermit: () => otherTab });
  timeline.push(`0 ms  sent (simulated): ${projection.loss.bytes} UTF-8 bytes, ${p.between_turn_activity.events.length} events, ${projection.loss.eventsFolded} folded, ${projection.loss.unknownFacts.length} unknown facts; nothing reserved`);
  const vars = { client_request_id: p.envelope.trace.client_request_id, investigation_id: p.envelope.trace.investigation_id, page_id: p.activity_context.page_id, opportunity_id: `opportunity-${first.throughSeq}`, epoch: p.between_turn_activity.capture_epoch, to_revision: p.between_turn_activity.to_revision, state_epoch: p.interactive_context.basis.state_epoch, state_cursor: p.interactive_context.basis.state_cursor, interactive_id: p.interactive_context.interactive_id };
  // One timeline: at the same millisecond the learner's own action comes first (the student wins a tie).
  const events = [...rec.live.map((e) => ({ atMs: e.atMs, order: 0, live: e, wire: null as RecordedEvent | null })), ...rec.wire.map((e) => ({ atMs: e.afterMs, order: 1, live: null as LiveEvent | null, wire: e }))].sort((a, b) => a.atMs - b.atMs || a.order - b.order);
  for (const e of events) {
    clock = e.atMs;
    if (e.live) {
      const l = e.live;
      if (l.do === "step") now = inputAt(l.label);
      else if (l.do === "remove-target") targets.delete(l.target);
      else if (l.do === "next") exchange.next(clock, live());
      else if (l.do === "dismiss") exchange.dismiss(clock);
      else if (l.do === "quiet") now = { ...now, ui: { ...now.ui, quiet: true, revision: `${now.ui.revision}-quiet` } };
      else if (l.do === "other-tab-permitted") otherTab = true;
      else if (l.do === "retry") timeline.push(`${clock} ms  retry permitted: ${exchange.retry(clock) ? "yes, the same request is resent under the same identity" : "no"}`);
      else if (l.do === "abandon") exchange.abandon(now);
      if (l.do !== "retry") timeline.push(`${clock} ms  learner/page: ${l.do}${"label" in l ? ` ${l.label}` : ""}${"target" in l ? ` ${l.target}` : ""}`);
      continue;
    }
    const before = exchange.result();
    const w = e.wire!;
    exchange.receive(w.kind === "response" ? { ...w, raw: fill(w.raw, vars) } : w, clock, now, live());
    const after = exchange.result();
    timeline.push(`${clock} ms  wire: ${w.kind}${w.kind === "error" ? ` ${w.status}` : ""} -> ${after.duplicates > before.duplicates ? "duplicate, ignored" : `${after.code}${after.reason ? ` (${after.reason})` : ""}${after.reserved && !before.reserved ? "; one reservation" : ""}`}`);
  }
  return base({ result: exchange.result() });
}

export function renderExchange(t: ExchangeTrace): string {
  const r = t.result;
  const out = [`RECORDING  ${t.recording}   (fixture ${t.fixture})`, "", ...t.timeline.map((l) => `  ${l}`), ""];
  if (r) {
    out.push(`OUTCOME    ${r.code}${r.reason ? `  reason ${r.reason}` : ""}`);
    out.push(`           attempts ${r.attempts}; duplicates ignored ${r.duplicates}; reserved ${r.reserved ? "yes" : "no"}; request-to-display ${r.requestToDisplayMs === null ? "never displayed" : `${r.requestToDisplayMs} ms`}; request-to-terminal ${r.requestToTerminalMs === null ? "not terminal" : `${r.requestToTerminalMs} ms`}`);
    out.push(`           acknowledged activity cursor ${r.acknowledged}; recovery ${r.recovery}${r.safetyHandled ? "; required safety handling shown" : ""}`);
  } else out.push(`OUTCOME    not routed to the partner${t.unsupported ? ` (${t.unsupported})` : ""}: ${t.routed}`);
  out.push(`SHOWN      ${t.shown.length > 0 ? t.shown.map((s) => `${s.what}${s.target ? `:${s.target}` : ""}@${s.atMs}ms`).join(", ") : "nothing"}`);
  out.push(`RECEIPTS   ${t.receipts.length > 0 ? t.receipts.map((x) => `${x.component}${x.step ? `/${x.step}` : ""} ${x.phase}=${x.status}`).join("; ") : "none"}`);
  out.push(`RESERVATIONS ${t.reservations}    LOCAL PICKS IN ITS PLACE ${t.localPicks}`);
  return out.join("\n") + "\n";
}
