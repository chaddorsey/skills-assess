// Plan 033, units F1 and F1a: checking a parsed response against the request it answers and against the page as it
// is NOW. The provider judges the teaching; the host judges identity, scope, the current state and whether each
// directive can be carried out here.
//
//  - `matchProblem`: the response answers THIS request (request id, investigation, page, opportunity) and accepted
//    activity from this capture epoch, not beyond what was sent. A mismatch means no native action.
//  - `checkDirective`: the operation and every target were DECLARED in the request's capabilities, the interactive
//    is the request's, and the directive's basis is the state the request described. A tour is all or nothing: one
//    undeclared step rejects the whole tour before its first step.
//  - `stepStillValid`: asked again immediately before each step (and before a single highlight or focus): the target
//    still exists and the state has not moved on. A tour stops there; earlier steps stand.
//
// A caption or label is text. Nothing here interprets it: no command, selector or script can ride in one.
import type { ApContextPacket, ApDirective, ApResponse } from "./types";

export type MatchProblem = "wrong-request" | "wrong-investigation" | "wrong-page" | "wrong-opportunity" | "wrong-epoch" | "accepts-beyond-sent" | "missing-acceptance";

export function matchProblem(request: ApContextPacket, response: ApResponse): MatchProblem | null {
  const r = response.in_reply_to;
  if (r.client_request_id !== request.envelope.trace.client_request_id) return "wrong-request";
  if (r.investigation_id !== request.envelope.trace.investigation_id) return "wrong-investigation";
  if (r.page_id !== request.activity_context.page_id) return "wrong-page";
  if (request.trigger.kind === "system_event" && r.opportunity_id !== request.trigger.opportunity_id) return "wrong-opportunity";
  if (r.accepted_activity === null) return "missing-acceptance";
  if (r.accepted_activity.capture_epoch !== request.between_turn_activity.capture_epoch) return "wrong-epoch";
  if (Number(r.accepted_activity.to_revision) > Number(request.between_turn_activity.to_revision)) return "accepts-beyond-sent";
  return null;
}

export type DirectiveProblem = "operation-not-declared" | "target-not-declared" | "wrong-interactive" | "stale-basis" | "family-action-not-in-ap-v1";
export interface DirectiveVerdict {
  readonly directive_id: string;
  readonly op: string;
  readonly ok: boolean;
  readonly problem: DirectiveProblem | null;
  // For a tour: the step that failed the check, when one did.
  readonly failedStep: string | null;
}

// The family's actions are NOT Activity Player v1 operations. A target id that names one is refused by name, so a
// family move can never arrive disguised as a highlight (it is exercised only in a fixture marked proposed-extension).
export const FAMILY_ACTION_TARGET = /^(family|sibling|owl|sign|action):/;

export function checkDirective(request: ApContextPacket, d: ApDirective): DirectiveVerdict {
  const caps = request.interactive_context.capabilities;
  const verdict = (problem: DirectiveProblem | null, failedStep: string | null = null): DirectiveVerdict => ({ directive_id: d.directive_id, op: d.op, ok: problem === null, problem, failedStep });
  if (!caps.operations.includes(d.op)) return verdict("operation-not-declared");
  if (d.basis.state_epoch !== request.interactive_context.basis.state_epoch || d.basis.state_cursor !== request.interactive_context.basis.state_cursor) return verdict("stale-basis");
  const targets = d.op === "tour" ? d.steps.map((s) => ({ id: s.step_id, target: s.target })) : [{ id: d.directive_id, target: d.target! }];
  for (const t of targets) {
    const step = d.op === "tour" ? t.id : null;
    if (FAMILY_ACTION_TARGET.test(t.target.target_id)) return verdict("family-action-not-in-ap-v1", step);
    if (t.target.interactive_id !== request.interactive_context.interactive_id) return verdict("wrong-interactive", step);
    if (!caps.target_ids.includes(t.target.target_id)) return verdict("target-not-declared", step);
  }
  return verdict(null);
}

// The page as it is at the moment before a step.
export interface LiveState {
  readonly stateEpoch: string;
  readonly stateCursor: string;
  // Targets that exist and can be shown now.
  readonly targets: readonly string[];
}
export function stepStillValid(request: ApContextPacket, targetId: string, live: LiveState): "ok" | "stale" | "unavailable" {
  if (live.stateEpoch !== request.interactive_context.basis.state_epoch || live.stateCursor !== request.interactive_context.basis.state_cursor) return "stale";
  return live.targets.includes(targetId) ? "ok" : "unavailable";
}
