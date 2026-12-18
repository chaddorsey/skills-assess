// Plan 033, unit F1: the Activity Player partner contract as this host reads it, typed separately from every other
// interface (the local advisor's `guidance.v1` is a different contract). Shapes follow the pinned reference
// (concord-consortium/report-service@a766973b, functions/src/chat/fl/schemas: `ap.context_packet.v1`,
// `ap.response_packet.v1`) as reproduced in docs/design/guidance-v1/activity-player-wind-example.json. Types only.
export const AP_CONTEXT_SCHEMA = "ap.context_packet.v1";
export const AP_RESPONSE_SCHEMA = "ap.response_packet.v1";
// The operations the pinned service handles. `no_reply` is a disposition, not an operation.
export const AP_OPERATIONS = ["highlight", "focus", "tour"] as const;
export type ApOperation = (typeof AP_OPERATIONS)[number];
export const AP_TRIGGER_KINDS = ["learner_text", "learner_help", "system_event"] as const;

// The pinned limits (docs/design/guidance-v1/modes-and-context.md, "Concord reference behavior").
export const AP_LIMITS = { snapshotFields: 12, stringChars: 64, feedbackItems: 4, feedbackChars: 512, targets: 16, intervalEvents: 12, contextBytes: 24_576 } as const;

export type Scalar = string | number | boolean | null;

// What the assigned release and task are. Synthetic in every fixture; a live one comes from the provider's catalog.
export interface ApAssignment {
  readonly catalog_version: string;
  readonly policy_ref: string;
  readonly sequence_id: string;
  readonly activity_id: string;
  readonly page_id: string;
  readonly content_sha256: string;
  readonly task_id: string;
  // The AUTHORED task prompt (the curriculum's words, never a learner's) and the model's address, as the release's
  // catalog gives them.
  readonly task_prompt: string;
  readonly lesson_id: string;
  readonly model_url: string;
  readonly interactive_id: string;
}

export interface ApEvent {
  readonly event_id: string;
  readonly observation_cursor: string;
  readonly name: string;
  readonly actor: "student" | "system";
  readonly occurred_at: string;
  readonly run_id: string | null;
  readonly details: Readonly<Record<string, Scalar>>;
}

export interface ApContextPacket {
  readonly schema_version: typeof AP_CONTEXT_SCHEMA;
  readonly envelope: { readonly catalog_version: string; readonly policy_ref: string; readonly trace: { readonly client_request_id: string; readonly investigation_id: string; readonly turn: number } };
  readonly trigger: { readonly kind: "system_event"; readonly origin: "activity_player"; readonly opportunity_id: string; readonly reason: "run_completed" } | { readonly kind: "learner_help" | "learner_text"; readonly origin: "chat" | "interactive" };
  readonly activity_context: { readonly source: { readonly system: string; readonly lesson_id: string }; readonly sequence_id: string; readonly activity_id: string; readonly page_id: string; readonly page_visit_id: string; readonly content_sha256: string; readonly task_id: string; readonly task_prompt: string };
  readonly interactive_context: {
    readonly interactive_id: string;
    readonly model_url: string;
    readonly basis: { readonly state_epoch: string; readonly state_cursor: string };
    readonly snapshot: Readonly<Record<string, Scalar>>;
    readonly capabilities: { readonly target_ids: readonly string[]; readonly operations: readonly ApOperation[] };
  };
  readonly between_turn_activity: {
    readonly capture_epoch: string;
    readonly from_revision: string;
    readonly to_revision: string;
    readonly events: readonly ApEvent[];
    readonly provenance: { readonly producer: string; readonly capture: "synthetic" | "live"; readonly adapter_version: string };
    readonly completeness: { readonly collection_active: boolean; readonly coalesced: number; readonly dropped: number; readonly unknown_periods: boolean };
  };
  readonly feedback_context: readonly { readonly text: string }[];
}

export interface ApDirective {
  readonly directive_id: string;
  readonly op: ApOperation;
  readonly basis: { readonly state_epoch: string; readonly state_cursor: string };
  readonly target: { readonly interactive_id: string; readonly target_id: string } | null;
  // A tour's steps, each its own target; empty for highlight and focus.
  readonly steps: readonly { readonly step_id: string; readonly target: { readonly interactive_id: string; readonly target_id: string }; readonly caption: string | null }[];
  readonly label: string | null;
}
export interface ApResponse {
  readonly schema_version: typeof AP_RESPONSE_SCHEMA;
  readonly disposition: "reply" | "no_reply";
  readonly reason: string;
  // Generated words. Shown, if ever, in an identified tutor surface as the tutor's; never executed, never rewritten
  // as approved Hazbot wording, and never put in the journal.
  readonly learner_message: { readonly text: string; readonly format: string } | null;
  readonly directives: readonly ApDirective[];
  readonly in_reply_to: { readonly client_request_id: string; readonly investigation_id: string; readonly page_id: string; readonly opportunity_id: string | null; readonly accepted_activity: { readonly capture_epoch: string; readonly to_revision: string } | null };
  readonly delivery: { readonly surface: string; readonly interactive_id: string | null };
}
