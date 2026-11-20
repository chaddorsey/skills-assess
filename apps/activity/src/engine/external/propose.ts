// A proposal from an external source (REQ §4.4–4.6, plan Unit E8, KE2, KE10).
// An outside model that has read the snapshot answers with EITHER
//
//   { intent: { name, target, rung, series? }, words? }   an intent from the closed menu
//   { actions: Action[] }                                   specific actions
//
// never both. The input is untrusted: `validateProposal` never throws and
// returns a rejection naming the rule or the name that failed. Nothing here
// calls a model, a network or a clock (time is injected).
//
// WHAT HAPPENS TO A PROPOSAL
//  - Rejected by the proposal's own checks (shape, unknown intent or target,
//    words that break a rule, a `say`): ONE `action-rejected` entry, source
//    `model`, `action` = the proposal as received (bounded), `code` from
//    PROPOSAL_REJECTIONS' table, `reason` beginning with the proposal code
//    ("unknown-intent: no such intent \"frobnicate\""). Nothing is started or
//    dispatched.
//  - An intent goes to the SAME ladder and page budget as the policy's
//    (`engine.startIntent`, source `model`). Accepted: the ladder's own
//    `support` entries, source `model`. Refused (budget, quiet-interval,
//    run-in-progress, episode-open, invalid-request): one `intent-refused`.
//  - Actions: if ANY action fails validation or the `model` source's
//    permissions (DEFAULT_PERMISSIONS: `operate`, gate- and edit-tier actions
//    are `not-permitted`), none of the proposal's valid actions runs; each
//    failing action is handed to the dispatcher, which records its own
//    `action-rejected` (source `model`) — the proposal is all or nothing. A
//    `say` is refused by this module (the dispatcher would accept it): Hazbot
//    does not speak (amendment 46), and the page's prompt area is not used.
//    Otherwise every action is dispatched as source `model` and the
//    dispatcher records each as `action-dispatched`.
//  - Words with an intent are shown BY THE PAGE, in its card (amendment 46),
//    at the ladder's rung 6 (ask) or, for a start at rung 7, rung 7 (tell).
//    They are checked first against rules.ts.
import {
  DEFAULT_PERMISSIONS,
  ENGINE_TARGET_IDS,
  GRAPH_SERIES,
  INTENT_NAMES,
  LADDER_TOP_RUNG,
  PROPOSAL_MAX_ACTIONS,
  PROPOSAL_REJECTIONS,
  type Action,
  type ActionRequest,
  type EngineSnapshot,
  type EvidenceDraft,
  type EvidenceEntry,
  type Intent,
  type LadderRung,
  type ProposalForm,
  type ProposalRejection,
  type WordsRule,
} from "@hazbot/contracts";
import { checkPermission } from "../../actions/permissions";
import { validateAction } from "../../actions/validate";
import type { Engine } from "../index";
import type { LadderDispatchHandle } from "../ladder/ports";
import { checkWords } from "./rules";
import { buildSnapshot } from "./snapshot";

export type ProposalResult =
  | { readonly ok: true; readonly form: "intent"; readonly episode: number; readonly rung: LadderRung }
  | { readonly ok: true; readonly form: "actions"; readonly seqs: readonly number[] }
  | {
      readonly ok: false;
      readonly form: ProposalForm | null;
      // proposal: the proposal's own checks; ladder: the ladder or the budget refused an intent;
      // dispatcher: the dispatcher rejected an action.
      readonly stage: "proposal" | "ladder" | "dispatcher";
      // A ProposalRejection, a LadderStartRefusal or a RejectionCode.
      readonly code: string;
      readonly reason: string;
      // For code `invalid-words`, the rule that was broken.
      readonly rule?: WordsRule;
    };

// ---- Pure validation -------------------------------------------------------------------

interface Rejected {
  readonly ok: false;
  readonly form: ProposalForm | null;
  readonly code: ProposalRejection;
  readonly reason: string;
  readonly rule?: WordsRule;
}
// A list of actions of which some failed. `failing` are the raw actions that
// did; one with `own` is refused by this module (and recorded by it), the rest
// are handed to the dispatcher, which records what it rejects.
interface ActionsRejected {
  readonly ok: false;
  readonly form: "actions";
  // The first failing action's code: this module's, or the dispatcher's.
  readonly code: string;
  readonly reason: string;
  readonly failing: readonly { readonly action: unknown; readonly code: string; readonly reason: string; readonly own?: ProposalRejection }[];
}
export type Validated =
  | { readonly ok: true; readonly form: "intent"; readonly intent: Intent; readonly words: string | null }
  | { readonly ok: true; readonly form: "actions"; readonly actions: readonly Action[] }
  | Rejected
  | ActionsRejected;

const isPlain = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const shown = (x: unknown): string => {
  try {
    const s = typeof x === "string" ? JSON.stringify(x) : String(x);
    return s.length > 60 ? `${s.slice(0, 57)}...` : s;
  } catch {
    return "<unprintable>";
  }
};
const rejected = (code: ProposalRejection, reason: string, form: ProposalForm | null = null, rule?: WordsRule): Rejected => ({
  ok: false,
  form,
  code,
  reason: `${code}: ${reason}`,
  ...(rule ? { rule } : {}),
});

// `steering`: whether the before-comparison ban on words applies (rules.ts).
export function validateProposal(input: unknown, opts: { readonly steering: boolean }): Validated {
  try {
    return validateUnsafe(input, opts);
  } catch {
    return rejected("not-an-object", "the proposal could not be read");
  }
}

function validateUnsafe(input: unknown, opts: { readonly steering: boolean }): Validated {
  if (!isPlain(input)) return rejected("not-an-object", `a proposal must be an object, got ${shown(input)}`);
  const extra = Object.keys(input).filter((k) => k !== "intent" && k !== "words" && k !== "actions");
  if (extra.length > 0) return rejected("unknown-key", `unknown key(s): ${extra.map((k) => shown(k)).join(", ")}`);
  const hasIntent = input.intent !== undefined;
  const hasActions = input.actions !== undefined;
  if (hasIntent && hasActions) return rejected("both-forms", "give an intent or actions, not both");
  if (!hasIntent && !hasActions) return rejected("neither-form", "give an intent or actions");

  if (hasIntent) {
    const i = input.intent;
    if (!isPlain(i)) return rejected("invalid-intent", `intent must be an object {name, target, rung}, got ${shown(i)}`, "intent");
    const bad = Object.keys(i).filter((k) => !["name", "target", "rung", "series"].includes(k));
    if (bad.length > 0) return rejected("invalid-intent", `intent has unknown key(s): ${bad.map((k) => shown(k)).join(", ")}`, "intent");
    if (typeof i.name !== "string" || !(INTENT_NAMES as readonly string[]).includes(i.name)) {
      return rejected("unknown-intent", `no such intent ${shown(i.name)} (known: ${INTENT_NAMES.join(", ")})`, "intent");
    }
    if (typeof i.target !== "string" || !(ENGINE_TARGET_IDS as readonly string[]).includes(i.target)) {
      return rejected("unknown-target", `no such target ${shown(i.target)} (known: ${ENGINE_TARGET_IDS.join(", ")})`, "intent");
    }
    if (typeof i.rung !== "number" || !Number.isInteger(i.rung) || i.rung < 0 || i.rung > LADDER_TOP_RUNG) {
      return rejected("invalid-intent", `rung must be a whole number from 0 to ${LADDER_TOP_RUNG}, got ${shown(i.rung)}`, "intent");
    }
    if (i.series !== undefined && !(GRAPH_SERIES as readonly string[]).includes(i.series as string)) {
      return rejected("invalid-intent", `series must be one of ${GRAPH_SERIES.join(", ")}, got ${shown(i.series)}`, "intent");
    }
    let words: string | null = null;
    if (input.words !== undefined) {
      const w = checkWords(input.words, opts);
      if (!w.ok) return rejected("invalid-words", `rule "${w.rule}": ${w.detail}`, "intent", w.rule);
      words = input.words as string;
    }
    const intent: Intent = {
      name: i.name as Intent["name"],
      target: i.target as Intent["target"],
      rung: i.rung as LadderRung,
      ...(i.series !== undefined ? { series: i.series as NonNullable<Intent["series"]> } : {}),
    };
    return { ok: true, form: "intent", intent, words };
  }

  if (input.words !== undefined) return rejected("words-without-intent", "words go with an intent, not with actions", "actions");
  const list = input.actions;
  if (!Array.isArray(list)) return rejected("no-actions", `actions must be a list, got ${shown(list)}`, "actions");
  if (list.length === 0) return rejected("no-actions", "actions is empty", "actions");
  if (list.length > PROPOSAL_MAX_ACTIONS) {
    return rejected("too-many-actions", `${list.length} actions; the limit is ${PROPOSAL_MAX_ACTIONS}`, "actions");
  }
  const valid: Action[] = [];
  const failing: ActionsRejected["failing"][number][] = [];
  list.forEach((raw, index) => {
    const v = validateAction(raw);
    if (!v.ok) {
      failing.push({ action: raw, code: v.code, reason: `action ${index}: ${v.reason}` });
      return;
    }
    if (v.value.type === "say") {
      const reason = `hazbot-speech: action ${index}: say is not available to a proposal; the page, not Hazbot, shows words (an intent's words)`;
      failing.push({ action: raw, code: "hazbot-speech", reason, own: "hazbot-speech" });
      return;
    }
    const p = checkPermission("model", v.value, DEFAULT_PERMISSIONS);
    if (!p.ok) {
      failing.push({ action: raw, code: p.code, reason: `action ${index}: ${p.reason}` });
      return;
    }
    valid.push(v.value);
  });
  if (failing.length > 0) return { ok: false, form: "actions", code: failing[0]!.code, reason: failing[0]!.reason, failing };
  return { ok: true, form: "actions", actions: valid };
}

// ---- The external interface ----------------------------------------------------------------

export interface ExternalOptions {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    append(draft: EvidenceDraft): EvidenceEntry;
  };
  readonly engine: Pick<Engine, "status" | "facts" | "state" | "ladder" | "startIntent">;
  // The single gate (dispatcher.dispatch). Every action a proposal carries goes here, as source `model`.
  dispatch(request: ActionRequest): LadderDispatchHandle;
  // The record's clock.
  now(): number;
}

export interface External {
  // The engine's reading of the page, as plain JSON for an outside model.
  snapshot(): EngineSnapshot;
  // Never throws, whatever it is handed. Settles when the proposal's fate is in the record.
  propose(input: unknown): Promise<ProposalResult>;
}

const RECORDED_LIMIT = 2_000;
// The proposal as received, reduced to something the record can hold.
function recordable(x: unknown): unknown {
  try {
    const json = JSON.stringify(x);
    if (json === undefined) return `<${typeof x}>`;
    if (json.length > RECORDED_LIMIT) return { truncated: json.slice(0, RECORDED_LIMIT) };
    return JSON.parse(json);
  } catch {
    return "<unserialisable>";
  }
}

export function createExternal(opts: ExternalOptions): External {
  const { record, engine } = opts;

  const snapshot = (): EngineSnapshot => {
    const status = engine.status();
    return buildSnapshot({
      now: opts.now(),
      page: status.page,
      supported: status.active,
      facts: engine.facts(),
      state: engine.state(),
      ladder: engine.ladder(),
      questionsAsked: status.questionsAsked,
      openQuestion: status.openQuestion,
      entries: record.entries(),
    });
  };

  // The ban on steering words applies until the student has set up two
  // different zones in a completed run.
  const steering = (): boolean => {
    const facts = engine.facts();
    return facts === null ? true : !facts.runs.some((r) => r.zonesDifferOn.length > 0);
  };

  const recordRejection = (r: Rejected, input: unknown) => {
    record.append({
      kind: "action-rejected",
      source: "model",
      action: { proposal: recordable(input) },
      code: PROPOSAL_REJECTIONS[r.code],
      reason: r.reason,
    });
  };

  async function proposeUnsafe(input: unknown): Promise<ProposalResult> {
    const v = validateProposal(input, { steering: steering() });

    if (!v.ok) {
      if ("failing" in v) {
        // None of the proposal's other actions runs. A failing action the
        // dispatcher would reject is handed to it, so its own record has the
        // rejection (code and reason); one this module refuses is recorded here.
        let code = v.code;
        for (const f of v.failing) {
          if (f.own) {
            record.append({ kind: "action-rejected", source: "model", action: recordable(f.action), code: PROPOSAL_REJECTIONS[f.own], reason: f.reason });
          } else {
            const out = await opts.dispatch({ source: "model", action: f.action as Action }).accepted;
            if (f === v.failing[0] && !out.ok) code = out.code;
          }
        }
        return { ok: false, form: "actions", stage: v.failing[0]!.own ? "proposal" : "dispatcher", code, reason: v.reason };
      }
      recordRejection(v, input);
      return { ok: false, form: v.form, stage: "proposal", code: v.code, reason: v.reason, ...(v.rule ? { rule: v.rule } : {}) };
    }

    if (v.form === "intent") {
      const words = v.words === null ? {} : v.intent.rung === LADDER_TOP_RUNG ? { tell: { presenter: "activity" as const, text: v.words } } : { ask: { presenter: "activity" as const, text: v.words } };
      const started = engine.startIntent(v.intent, { source: "model", ...words });
      if (!started.ok) {
        record.append({ kind: "intent-refused", intent: v.intent.name, target: v.intent.target, reason: started.reason });
        return { ok: false, form: "intent", stage: "ladder", code: started.reason, reason: started.detail };
      }
      return { ok: true, form: "intent", episode: started.episode, rung: started.rung };
    }

    // Every action, as source `model`, in order. The dispatcher validates and
    // checks permissions again (it trusts nobody) and records each.
    const handles = v.actions.map((action) => opts.dispatch({ source: "model", action }));
    const outcomes = await Promise.all(handles.map((h) => h.accepted));
    const failed = outcomes.find((o) => !o.ok);
    if (failed && !failed.ok) return { ok: false, form: "actions", stage: "dispatcher", code: failed.code, reason: failed.reason };
    return { ok: true, form: "actions", seqs: outcomes.map((o) => o.seq) };
  }

  return {
    snapshot,
    async propose(input) {
      try {
        return await proposeUnsafe(input);
      } catch (e) {
        return {
          ok: false,
          form: null,
          stage: "proposal",
          code: "not-an-object",
          reason: `not-an-object: the proposal could not be handled (${e instanceof Error ? e.message.slice(0, 100) : "error"})`,
        };
      }
    },
  };
}
