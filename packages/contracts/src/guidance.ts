// Plan 033, unit G1 (docs/plans/2026-12-17-033-goal-G0-F2.md; docs/completion/033-G1.md): the guidance contracts.
// Types and constant tables only. The record of pedagogical interactions (the JOURNAL) is its own append-only record
// beside the native evidence record: it adds no evidence kind and no action type, and nothing here changes what the
// native record holds or exports. Journal order (`j`) and native sequence (`atSeq`) are different clocks.
//
// Never in a journal row: learner text, screenshots, keys, learner ids. Rows carry opaque local aliases, seqs,
// closed codes and versions only.

export const INTERACTION_SCHEMA = "interaction.v1";
// The bounded local advisor's wire contract has its own version (docs/design/guidance-v1/advisor.schema.json).
export const ADVISOR_WIRE_VERSION = "guidance.v1";

// ---- Who decides (the five operating modes), kept apart from transport and study condition ----------------------------
// `chooser` (plan 033, unit C1, docs/completion/033-C1.md): a stand-in chooser owns every boundary's decision. It is
// NOT the partner: its decision rows have source `advisor`, and the source `partner` is never used for it.
export const GUIDANCE_MODES = ["original", "local", "partner", "collaborative", "shadow", "chooser"] as const;
export type GuidanceMode = (typeof GUIDANCE_MODES)[number];
export const GUIDANCE_TRANSPORTS = ["none", "recorded", "live-synthetic"] as const;
export type GuidanceTransport = (typeof GUIDANCE_TRANSPORTS)[number];
// `g5-wait` and `g5-glance` are the first controlled pilot's two arms (one wordless glance per visit, or none). They
// are two values of the condition, not a limit of the machinery.
export const GUIDANCE_CONDITIONS = ["native", "observe", "g5-wait", "g5-glance", "reviewed-experiment"] as const;
export type GuidanceCondition = (typeof GUIDANCE_CONDITIONS)[number];
export const DECISION_OWNERS = ["native", "local", "partner", "none", "advisor"] as const;
export type DecisionOwner = (typeof DECISION_OWNERS)[number];

export interface GuidanceSession {
  readonly mode: GuidanceMode;
  readonly owner: DecisionOwner;
  readonly transport: GuidanceTransport;
  readonly condition: GuidanceCondition;
  // Whether anything this session decides may reach the learner. False in `original` (nothing of guidance exists),
  // in `shadow`, and for every unknown or unauthorized combination.
  readonly delivery: boolean;
  // The most proactive interventions one host visit may accept (the pilot's value is 1).
  readonly allowancePerVisit: number;
  readonly catalogDigest: string;
}

// ---- The closed decision codes (the governing document lists the same strings) --------------------------------------
export const WAIT_REASONS = [
  "already-inspected",
  "alternative-representation",
  "goal-uncertain",
  "goal-optimization",
  "no-claim",
  "drawer-only",
  "quiet",
  "busy",
  "budget",
  "unchanged-target",
  "missing-evidence",
  "no-opportunity",
  // Unit C1: the chooser was asked and chose silence (a teaching decision, kept apart from every host reason above).
  "advisor",
] as const;
export type WaitReason = (typeof WAIT_REASONS)[number];
export const CANCEL_REASONS = ["new-run", "claim-revised", "evidence-detached", "editing", "student-acted", "goal-revised", "target-removed", "superseded"] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];
export const PARTNER_OUTCOMES = ["reply", "no-reply", "suppressed", "failed", "invalid", "stale"] as const;
export type PartnerOutcome = (typeof PARTNER_OUTCOMES)[number];
// Unit C1: how a chooser's answer can fail to be a choice. `invalid`: it named an option not on the menu, more than
// one, free text, or nothing parseable. `failed`: no answer came (the route refused, the network, a time limit).
// Either way nothing is presented and nothing takes its place.
export const ADVISOR_OUTCOMES = ["invalid", "failed"] as const;
export type AdvisorOutcome = (typeof ADVISOR_OUTCOMES)[number];
export type DecisionCode =
  | `pick:${string}`
  | `wait:${WaitReason}`
  | "defer:until-boundary"
  | `cancel:${CancelReason}`
  | "route:partner"
  | `partner:${PartnerOutcome}`
  | "route:advisor"
  | `advisor:${AdvisorOutcome}`;

// (`isDecisionCode`, the runtime check, is apps/activity/src/guidance/codes.ts: this package exports no function.)

// ---- Cutoffs ---------------------------------------------------------------------------------------------------------
// What a decision maker could know: the native record through `throughSeq`, the journal through
// `throughJournalIndex`, and the interface as it stood at `uiRevision`.
export interface Cutoff {
  readonly throughSeq: number;
  readonly throughJournalIndex: number;
  readonly uiRevision: string;
}

// ---- The journal -------------------------------------------------------------------------------------------------------
export interface JournalHeader {
  readonly schema: typeof INTERACTION_SCHEMA;
  readonly generation: string;
  readonly visit: string;
  readonly build: string;
  readonly sim: string;
  readonly task: string;
  readonly session: GuidanceSession;
  readonly clock: "native" | "fake";
  // What the observer could and could not see (a surface with no render callback is "unknown", never "absent").
  readonly observation: { readonly renderCallbacks: "all" | "some" | "none" };
}

export const INTERACTION_ACTORS = ["student", "hazbot", "activity", "sibling", "tutor", "tool", "unknown"] as const;
export type InteractionActor = (typeof INTERACTION_ACTORS)[number];
export const INTERACTION_CONFIDENCES = ["confirmed", "plausible", "unknown"] as const;
export const RENDER_STATES = ["confirmed", "unknown", "absent"] as const;
export type RenderState = (typeof RENDER_STATES)[number];
// How a delivered support ended. `declined` only for a deliberate decline; a Next that removed the anchor is
// `target-removed`; a surface that went away with no cause seen is `ambiguous`.
export const CLOSURE_CAUSES = ["student-acted", "declined", "target-removed", "ambiguous", "withdrawn", "expired", "unknown"] as const;
export type ClosureCause = (typeof CLOSURE_CAUSES)[number];
export const LEARNER_RELATIONS = ["on-target", "alternative", "unrelated"] as const;

export type InteractionEvent =
  // A stable point at which reconsidering is allowed (run end recorded, committed claim, settled story review).
  | { readonly type: "boundary"; readonly trigger: string; readonly actor: InteractionActor; readonly cutoff: Cutoff }
  // A supported reading that a practice could advance the current goal.
  | {
      readonly type: "detected";
      readonly rule: string;
      readonly binding: string;
      readonly shape: string;
      readonly focus: string;
      readonly basis: readonly number[];
      readonly confidence: (typeof INTERACTION_CONFIDENCES)[number];
      readonly competing: string | null;
      readonly progressKey: string;
      readonly missing: readonly string[];
    }
  // The hard checks, the same for every decision maker.
  | { readonly type: "eligibility"; readonly eligible: boolean; readonly exclusions: readonly string[]; readonly budgetLeft: number }
  // Who owns this opportunity, decided before any decision maker is asked.
  | { readonly type: "ownership"; readonly mode: GuidanceMode; readonly owner: DecisionOwner; readonly displayOwner: DecisionOwner; readonly transport: GuidanceTransport }
  // What was legal, what the route could express, what was offered, and what was chosen.
  | {
      readonly type: "decision";
      readonly source: "local" | "partner" | "advisor";
      readonly code: DecisionCode;
      readonly passive: boolean;
      readonly legal: readonly string[];
      readonly offered: readonly string[];
      readonly omitted: readonly { readonly id: string; readonly reason: string }[];
      // The tutoring act (an NTO code) the CHOSEN realization is intended to enact; null for a wordless move, a wait,
      // or a partner's choice we cannot know the intent of.
      readonly nto: string | null;
      // The intended act of each OFFERED move, in `offered`'s order (null: wordless, or no code). Present only when at
      // least one offered move has a code, so every journal written before it existed reads as before.
      readonly offeredNto?: readonly (string | null)[];
      // Unit C1, on a chooser's ANSWER row only: which stand-in answered (`scripted`, `openai-<pinned model id>`), and
      // the closed reason code it gave. Absent on every other decision row, so earlier journals read as before.
      readonly chooser?: string;
      readonly reason?: string;
      readonly cutoff: Cutoff;
    }
  // What a compact projection kept and lost (sizes and counts only; never the payload).
  | { readonly type: "projection"; readonly profile: string; readonly digest: string; readonly bytes: number; readonly events: number; readonly folded: number; readonly dropped: number; readonly unknowns: readonly string[] }
  // One provider exchange (possibly several transport attempts).
  | {
      readonly type: "exchange";
      readonly attempt: number;
      readonly outcome: PartnerOutcome | "pending";
      readonly reason: string | null;
      readonly fingerprint: string;
      readonly sentAtMs: number;
      readonly receivedAtMs: number | null;
      // Kept apart: when (if ever) something was displayed, and when the exchange reached its terminal state.
      readonly requestToDisplayMs: number | null;
      readonly requestToTerminalMs: number | null;
    }
  // The coordinator's single reservation for a visible effect.
  | { readonly type: "reservation"; readonly held: boolean; readonly reason: string | null }
  // One component actually put in front of the learner (or attempted).
  | { readonly type: "delivery"; readonly realization: string; readonly presenter: InteractionActor; readonly target: string | null; readonly render: RenderState; readonly step: string | null; readonly nativeSeq: number | null }
  // The end of a delivery episode. Terminal for the episode.
  | { readonly type: "closure"; readonly cause: ClosureCause }
  // Pending work invalidated before any effect. Terminal for the opportunity's pending decision.
  | { readonly type: "withdrawal"; readonly code: `cancel:${CancelReason}` }
  // What the learner did afterwards, in relation to the target.
  | { readonly type: "learner"; readonly actor: InteractionActor; readonly relation: (typeof LEARNER_RELATIONS)[number]; readonly seq: number; readonly what: string }
  // A reading added later (provider report, researcher, model coding). Never used by an earlier decision.
  | { readonly type: "interpretation"; readonly source: string; readonly rubric: string; readonly status: "supported" | "provisional" | "unresolved"; readonly effectiveCutoff: Cutoff; readonly supersedes: string | null;
      // For rubric `nto.v1`: the acts a coder OBSERVED in what was actually said in the episode the row names
      // (`episodeId`), one code per clause in order. Kept apart from the intended act: an observation never rewrites
      // an intention. Absent for other rubrics.
      readonly codes?: readonly string[] };

// The rubric of an observed-act interpretation (apps/activity/src/guidance/acts.ts).
export const NTO_RUBRIC = "nto.v1";

export type InteractionEventType = InteractionEvent["type"];
export const INTERACTION_EVENT_TYPES = [
  "boundary",
  "detected",
  "eligibility",
  "ownership",
  "decision",
  "projection",
  "exchange",
  "reservation",
  "delivery",
  "closure",
  "withdrawal",
  "learner",
  "interpretation",
] as const satisfies readonly InteractionEventType[];

export interface JournalRow {
  readonly schema: typeof INTERACTION_SCHEMA;
  readonly generation: string;
  readonly visit: string;
  // The journal index, gap-free from 0.
  readonly j: number;
  // The native record's last seq when the row was written. Evidence the row names is at or before it.
  readonly atSeq: number;
  readonly elapsedMs: number;
  readonly eventId: string;
  readonly opportunityId: string;
  readonly decisionId?: string;
  readonly episodeId?: string;
  readonly exchangeId?: string;
  readonly parentId?: string;
  readonly payload: InteractionEvent;
}

// A row before the journal stamps `schema`, `generation`, `visit` and `j`.
export type JournalDraft = Omit<JournalRow, "schema" | "generation" | "visit" | "j">;

// Where rows go. The no-op sink keeps nothing; the memory sink keeps everything; both accept the same calls.
export interface JournalSink {
  // Appends a row. An identical resend (same eventId, same content) is a no-op and returns the stored row; a
  // different row with a used eventId throws.
  append(draft: JournalDraft): JournalRow | null;
  rows(): readonly JournalRow[];
  readonly header: JournalHeader;
  readonly keeps: boolean;
}
