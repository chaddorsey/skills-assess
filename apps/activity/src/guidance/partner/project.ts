// Plan 033, unit F1 (docs/completion/033-F1.md): the partner projection. From the neutral reading and the compact
// evidence it builds ONE `ap.context_packet.v1` for a completed-run opportunity, within the pinned limits, and says
// exactly what did not survive. It is built from the evidence prefix directly: never by serializing the whole
// investigation, and never from the local advisor's packet.
//
// What goes in: aliases, settings as the simulation logged them, counts, booleans, the capability declaration. What
// never goes in: learner writing (claim words, answers, drafts), the signed-in identity, the record's session id,
// item ids, pictures, a grade, an inferred intention, or a policy hint dressed as an observation. A fact that cannot
// be read is `null` (unknown), never a guess; a fact dropped to fit is counted in the loss report and the options
// that depended on it are removed.
//
// Nothing here sends anything. There is no transport in this module.
import { alias } from "../alias";
import { fitInterval, utf8Bytes, type Kept } from "../compact";
import type { Investigation } from "../read";
import { AP_CONTEXT_SCHEMA, AP_LIMITS, type ApAssignment, type ApContextPacket, type ApEvent, type ApOperation, type Scalar } from "./types";

export const ADAPTER_VERSION = "hazbot-033-f1";
// The pinned schema fixes `source.system` and `provenance.producer` to this one value. The packet therefore cannot say
// "Hazbot" there; what identifies this host is `adapter_version` and `capture`. Whether an experimental Hazbot host may
// present itself under this producer at all is the partner's to agree (docs/completion/033-F1.md, open question).
export const AP_PRODUCER = "concord.activity-player";

export interface ProjectionLoss {
  readonly snapshotFieldsDropped: readonly string[];
  readonly stringsTruncated: readonly string[];
  readonly targetsDropped: number;
  readonly eventsFolded: number;
  readonly unknownFacts: readonly string[];
  readonly bytes: number;
}
export type Projection =
  | { readonly ok: true; readonly packet: ApContextPacket; readonly loss: ProjectionLoss; readonly fingerprint: string }
  // Remote guidance is not possible for this boundary: nothing is sent, and the reason is recorded.
  | { readonly ok: false; readonly unsupported: "unknown-assignment" | "boundary-not-a-completed-run" | "cannot-fit" | "no-run" };

export interface ProjectInput {
  readonly inv: Investigation;
  // The compact events since the last acknowledged revision (the Hazbot profile or the AP-style one).
  readonly events: readonly Kept[];
  readonly assignment: ApAssignment | null;
  readonly visit: string;
  readonly epoch: string;
  readonly fromRevision: number;
  readonly turn: number;
  readonly opportunityId: string;
  // Where the entries' clock starts, for `occurred_at` (ISO).
  readonly t0: number;
  readonly targets: readonly string[];
  readonly operations: readonly ApOperation[];
  readonly flags: { readonly learnerRequestActive: boolean; readonly typing: boolean; readonly guidanceActive: boolean };
  readonly capture: "synthetic" | "live";
}

const clip = (v: Scalar, key: string, truncated: string[]): Scalar => {
  if (typeof v !== "string" || [...v].length <= AP_LIMITS.stringChars) return v;
  truncated.push(key);
  return [...v].slice(0, AP_LIMITS.stringChars).join("");
};

// The snapshot's candidate fields, most useful first (the pinned service keeps twelve scalars).
function snapshotOf(inv: Investigation): { fields: [string, Scalar][]; unknown: string[] } {
  const done = inv.runs.filter((r) => r.complete);
  const [a, b] = [done.at(-2) ?? null, done.at(-1) ?? null];
  const unknown: string[] = [];
  const changed = (factor: string): Scalar => {
    if (!a || !b || a.settings === null || b.settings === null) return null;
    const keys = Object.keys({ ...a.settings, ...b.settings }).filter((k) => (k.startsWith("wind.") ? "wind" : (k.split(".")[1] ?? k)) === factor);
    if (keys.length === 0 || keys.some((k) => !(k in a.settings!) || !(k in b.settings!))) return null;
    return keys.some((k) => a.settings![k] !== b.settings![k]);
  };
  const factors = b?.settings ? [...new Set(Object.keys(b.settings).map((k) => (k.startsWith("wind.") ? "wind" : (k.split(".")[1] ?? k))))] : [];
  const differing = factors.filter((f) => changed(f) === true);
  const claim = inv.claims.filter((c) => c.committed).at(-1) ?? null;
  const known = (key: string, v: Scalar): [string, Scalar] => {
    if (v === null) unknown.push(key);
    return [key, v];
  };
  return {
    fields: [
      known("runA", a ? "A" : null),
      known("runB", b ? (a ? "B" : "A") : null),
      known("completedRuns", done.length),
      known("windChanged", changed("wind")),
      known("slopeChanged", changed("terrain")),
      known("otherSettingsMatched", a && b && a.settings && b.settings ? differing.filter((f) => f !== "wind" && f !== "terrain").length === 0 : null),
      known("comparisonAvailable", inv.capabilities.graph ? done.length > 0 : null),
      known("comparisonInspected", inv.capabilities.graphTelemetry ? inv.graph.studentInspected : null),
      known("claimRevision", inv.capabilities.claims ? (claim ? claim.versions : 0) : null),
      known("claimLinkedRunCount", inv.capabilities.claims ? (claim ? claim.citedRuns.length + claim.citedItems.length : 0) : null),
      known("storyboardEditActive", inv.ui.editing),
      known("runActive", inv.runOpen),
      known("goalKind", inv.goal.status === "confirmed" ? inv.goal.kind : null),
      known("goalFocal", inv.goal.status === "confirmed" ? inv.goal.focal : null),
    ],
    unknown,
  };
}

export function projectContext(o: ProjectInput): Projection {
  if (o.assignment === null) return { ok: false, unsupported: "unknown-assignment" };
  if (o.inv.boundary.kind !== "run-end") return { ok: false, unsupported: "boundary-not-a-completed-run" };
  const last = o.inv.runs.filter((r) => r.complete).at(-1);
  if (!last) return { ok: false, unsupported: "no-run" };
  const truncated: string[] = [];
  const snap = snapshotOf(o.inv);
  const kept = snap.fields.slice(0, AP_LIMITS.snapshotFields);
  const dropped = snap.fields.slice(AP_LIMITS.snapshotFields).map(([k]) => k);
  const snapshot = Object.fromEntries(kept.map(([k, v]) => [k, clip(v, `snapshot.${k}`, truncated)]));
  const targets = o.targets.slice(0, AP_LIMITS.targets);
  const when = (ms: number): string => new Date(o.t0 + ms).toISOString();
  // The contract has no "unknown" actor. An event whose actor is not known is left out and counted, never relabelled.
  const attributable = o.events.filter((e) => e.actor !== "unknown");
  const unattributed = o.events.length - attributable.length;
  const activity: ApEvent[] = attributable.map((e, i) => ({
    event_id: `obs-${e.seq}`,
    observation_cursor: String(o.fromRevision + i + 1),
    name: e.name,
    actor: e.actor === "student" ? "student" : "system",
    occurred_at: when(e.ms),
    run_id: e.run,
    // A detail whose value could not be read is left out (the contract's strings have at least one character).
    details: e.field === null || e.value === null || e.value === "" ? {} : { ...(e.zone !== null ? { zone: clip(e.zone, `event.${e.seq}.zone`, truncated) } : {}), [e.field]: clip(e.value, `event.${e.seq}.${e.field}`, truncated) },
  }));
  const opportunity: ApEvent = {
    event_id: o.opportunityId,
    observation_cursor: "",
    name: "APOpportunityObserved",
    actor: "system",
    occurred_at: when(o.events.at(-1)?.ms ?? 0),
    run_id: o.events.filter((e) => e.name === "SimulationEnded").at(-1)?.run ?? null,
    details: { current: true, completed_run: true, run_active: o.inv.runOpen, learner_request_active: o.flags.learnerRequestActive, typing: o.flags.typing, guidance_active: o.flags.guidanceActive },
  };
  const build = (events: readonly ApEvent[], folded: number): ApContextPacket => {
    const numbered = events.map((e, i) => ({ ...e, observation_cursor: String(o.fromRevision + i + 1) }));
    return {
      schema_version: AP_CONTEXT_SCHEMA,
      envelope: { catalog_version: o.assignment!.catalog_version, policy_ref: o.assignment!.policy_ref, trace: { client_request_id: alias("req", `${o.opportunityId}/${o.turn}/${o.epoch}`), investigation_id: alias("inv", `${o.epoch}/${o.visit}`), turn: o.turn } },
      trigger: { kind: "system_event", origin: "activity_player", opportunity_id: o.opportunityId, reason: "run_completed" },
      activity_context: { source: { system: AP_PRODUCER, lesson_id: o.assignment!.lesson_id }, sequence_id: o.assignment!.sequence_id, activity_id: o.assignment!.activity_id, page_id: o.assignment!.page_id, page_visit_id: o.visit, content_sha256: o.assignment!.content_sha256, task_id: o.assignment!.task_id, task_prompt: o.assignment!.task_prompt },
      interactive_context: { interactive_id: o.assignment!.interactive_id, model_url: o.assignment!.model_url, basis: { state_epoch: o.epoch, state_cursor: String(o.inv.throughSeq) }, snapshot, capabilities: { target_ids: targets, operations: [...o.operations] } },
      between_turn_activity: {
        capture_epoch: o.epoch,
        from_revision: String(o.fromRevision),
        to_revision: String(o.fromRevision + numbered.length),
        events: numbered,
        provenance: { producer: AP_PRODUCER, capture: o.capture, adapter_version: ADAPTER_VERSION },
        completeness: { collection_active: true, coalesced: o.events.reduce((n, e) => n + (e.source.length - 1), 0), dropped: folded + unattributed, unknown_periods: unattributed > 0 },
      },
      feedback_context: [],
    };
  };
  // Fit the interval: fold by the service's priority, the opportunity always last; then the whole packet's bytes.
  const everything = [...activity, opportunity];
  const overhead = utf8Bytes(build([], 0));
  const fit = fitInterval(everything, AP_LIMITS.contextBytes - overhead, AP_LIMITS.intervalEvents);
  if (fit === null) return { ok: false, unsupported: "cannot-fit" };
  const packet = build(fit.keep, fit.folded.length);
  const bytes = utf8Bytes(packet);
  if (bytes > AP_LIMITS.contextBytes) return { ok: false, unsupported: "cannot-fit" };
  return {
    ok: true,
    packet,
    loss: { snapshotFieldsDropped: dropped, stringsTruncated: truncated, targetsDropped: o.targets.length - targets.length, eventsFolded: fit.folded.length, unknownFacts: [...snap.unknown.filter((k) => !dropped.includes(k)), ...(unattributed > 0 ? [`events-with-unknown-actor:${unattributed}`] : [])], bytes },
    fingerprint: alias("fp", JSON.stringify(packet)),
  };
}

// Feedback items, when a later unit sends any: at most four, each at most 512 characters. (This prototype sends none:
// unsaved work stays out.)
export function clipFeedback(items: readonly string[]): { readonly kept: { readonly text: string }[]; readonly dropped: number; readonly truncated: number } {
  const kept = items.slice(0, AP_LIMITS.feedbackItems);
  return { kept: kept.map((t) => ({ text: [...t].slice(0, AP_LIMITS.feedbackChars).join("") })), dropped: items.length - kept.length, truncated: kept.filter((t) => [...t].length > AP_LIMITS.feedbackChars).length };
}
