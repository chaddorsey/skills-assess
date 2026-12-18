// Plan 033, unit F1: reading a partner's response. A response is UNTRUSTED. `parseResponse` accepts only the shape
// of `ap.response_packet.v1` this host understands and returns a typed copy, or a closed reason it is invalid. It
// never evaluates anything in it: a caption or a message is a string that is carried, not a command.
import { AP_OPERATIONS, AP_RESPONSE_SCHEMA, type ApDirective, type ApOperation, type ApResponse } from "./types";

export type ParseProblem = "not-an-object" | "wrong-schema" | "bad-disposition" | "bad-message" | "bad-directive" | "unknown-operation" | "bad-in-reply-to" | "no-reply-with-content" | "bad-delivery";
export type Parsed = { readonly ok: true; readonly response: ApResponse } | { readonly ok: false; readonly problem: ParseProblem };

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const str = (x: unknown): x is string => typeof x === "string" && x.length > 0;
const targetOf = (x: unknown): { interactive_id: string; target_id: string } | null => (isRecord(x) && str(x.interactive_id) && str(x.target_id) ? { interactive_id: x.interactive_id, target_id: x.target_id } : null);

export function parseResponse(raw: unknown): Parsed {
  const no = (problem: ParseProblem): Parsed => ({ ok: false, problem });
  if (!isRecord(raw)) return no("not-an-object");
  if (raw.schema_version !== AP_RESPONSE_SCHEMA) return no("wrong-schema");
  if (raw.disposition !== "reply" && raw.disposition !== "no_reply") return no("bad-disposition");
  let message: ApResponse["learner_message"] = null;
  if (raw.learner_message !== null && raw.learner_message !== undefined) {
    if (!isRecord(raw.learner_message) || typeof raw.learner_message.text !== "string") return no("bad-message");
    message = { text: raw.learner_message.text, format: typeof raw.learner_message.format === "string" ? raw.learner_message.format : "text" };
  }
  if (!Array.isArray(raw.directives)) return no("bad-directive");
  const directives: ApDirective[] = [];
  for (const d of raw.directives) {
    if (!isRecord(d) || !str(d.directive_id) || !isRecord(d.basis) || !str(d.basis.state_epoch) || !str(d.basis.state_cursor)) return no("bad-directive");
    if (!(AP_OPERATIONS as readonly unknown[]).includes(d.op)) return no("unknown-operation");
    const steps: ApDirective["steps"][number][] = [];
    if (d.op === "tour") {
      if (!Array.isArray(d.steps) || d.steps.length === 0) return no("bad-directive");
      for (const s of d.steps) {
        const target = isRecord(s) ? targetOf(s.target) : null;
        if (!isRecord(s) || !str(s.step_id) || target === null) return no("bad-directive");
        // The learner advances a tour. A step that advances on a timer (or any other way) is refused.
        if (s.advance !== "learner_next") return no("bad-directive");
        steps.push({ step_id: s.step_id, target, caption: typeof s.caption === "string" ? s.caption : null });
      }
    }
    const target = targetOf(d.target);
    if (d.op !== "tour" && target === null) return no("bad-directive");
    directives.push({ directive_id: d.directive_id, op: d.op as ApOperation, basis: { state_epoch: d.basis.state_epoch, state_cursor: d.basis.state_cursor }, target, steps, label: typeof d.label === "string" ? d.label : null });
  }
  // Intentional silence carries nothing to show.
  if (raw.disposition === "no_reply" && (message !== null || directives.length > 0)) return no("no-reply-with-content");
  const r = raw.in_reply_to;
  if (!isRecord(r) || !str(r.client_request_id) || !str(r.investigation_id) || !str(r.page_id)) return no("bad-in-reply-to");
  const trigger = isRecord(r.trigger) ? r.trigger : null;
  const accepted = isRecord(r.accepted_activity) && str(r.accepted_activity.capture_epoch) && str(r.accepted_activity.to_revision) ? { capture_epoch: r.accepted_activity.capture_epoch, to_revision: r.accepted_activity.to_revision } : null;
  if (!isRecord(raw.delivery) || !str(raw.delivery.surface)) return no("bad-delivery");
  return {
    ok: true,
    response: {
      schema_version: AP_RESPONSE_SCHEMA,
      disposition: raw.disposition,
      reason: typeof raw.reason === "string" ? raw.reason : "",
      learner_message: message,
      directives,
      in_reply_to: { client_request_id: r.client_request_id, investigation_id: r.investigation_id, page_id: r.page_id, opportunity_id: trigger && str(trigger.opportunity_id) ? trigger.opportunity_id : null, accepted_activity: accepted },
      delivery: { surface: raw.delivery.surface, interactive_id: typeof raw.delivery.interactive_id === "string" ? raw.delivery.interactive_id : null },
    },
  };
}
