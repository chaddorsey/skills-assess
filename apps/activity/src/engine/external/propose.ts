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
//
// A STATEMENT, CHOSEN BY ID (plan 009, unit M1). Only when the external is
// given the statement table (`statements`, as the live wildfire page does), an
// intent may name an IDEA target: an approved statement's id from
// IDEA_TARGET_IDS, with the intent the statement row poses it with (`rival`
// for a misconception statement, `compare` for a knowledge one; policy/causal.ts
// STATEMENT_INTENTS) at the ask rung (6), no series and NO words: the page
// shows the approved table's words, never a proposal's. A proposal carrying
// words for a statement is rejected whole (`statement-words`). An accepted one
// goes to `engine.startStatement`, which binds it by the statement row's own
// checks and starts it as the row does, as source `model`. Every refusal
// there is ONE `action-rejected` entry, code `statement-refused`. Without the
// table, an idea target is an `unknown-target`, as before M1.
//
// A PICK FROM THE CLAIMS MENU (plan 012, unit G11). Only when the external is
// given a claim table (`claims`), a proposal may carry `pick: { claim, move }`
// beside its intent or actions: the claim within reach and the move of that
// claim's menu it makes. The pick is held against the claims part of the
// snapshot taken at that moment (claims/pick.ts): the claim is within reach,
// the move is on its menu and usable now, and what is carried is that move.
// A pick that fails is ONE `action-rejected` entry (codes invalid-pick,
// pick-not-within-reach, pick-not-on-menu, pick-not-available, pick-mismatch)
// and nothing else happens. A pick that passes is dropped and the proposal
// goes on exactly as one without a pick: every existing check still applies.
// Without the table `pick` is an `unknown-key`, as before G11; with it, a
// proposal without a pick is handled as before.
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
  IDEA_TARGET_IDS,
  type IdeaTargetId,
  type ClaimsSnapshot,
  type MenuInterest,
  type MenuPick,
  MOVES,
} from "@hazbot/contracts";
import { checkMomentPick, checkPick, pointingTarget, type Carried, type PickCheck, type PickRejection } from "../../claims/pick";
import { buildClaimsPart, buildMomentMenus, type ClaimsInput } from "../../claims/snapshot-part";
import { checkPermission } from "../../actions/permissions";
import { validateAction } from "../../actions/validate";
import type { Engine } from "../index";
import { IDEA_RUNG } from "../ladder/targets";
import type { LadderDispatchHandle } from "../ladder/ports";
import { STATEMENT_INTENTS, type StatementIntent, type StatementPolicyTable } from "../policy/causal";
import { checkWords } from "./rules";
import { buildSnapshot } from "./snapshot";

export type ProposalResult =
  | { readonly ok: true; readonly form: "intent"; readonly episode: number; readonly rung: LadderRung; readonly pick?: MenuPick }
  | { readonly ok: true; readonly form: "actions"; readonly seqs: readonly number[]; readonly pick?: MenuPick }
  | {
      readonly ok: false;
      readonly form: ProposalForm | null;
      // proposal: the proposal's own checks; ladder: the ladder or the budget refused an intent;
      // dispatcher: the dispatcher rejected an action; statement: a proposed
      // statement was refused by the statement row's rules, the budget, the
      // quiet interval or the ladder (plan 009, M1).
      readonly stage: "proposal" | "ladder" | "dispatcher" | "statement";
      // A ProposalRejection, a LadderStartRefusal or a RejectionCode.
      readonly code: string;
      readonly reason: string;
      // For code `invalid-words`, the rule that was broken.
      readonly rule?: WordsRule;
    }
  // Plan 009, M1: a statement posed by id.
  | { readonly ok: true; readonly form: "intent"; readonly statementId: IdeaTargetId; readonly episode: number; readonly rung: LadderRung; readonly pick?: MenuPick };

// Plan 018, unit SC1, G1-13 (the owner: "yes" to docs/completion/018-G1.md item 13: "hold the proposal until the
// interval ends, as the scheduler does"): what `proposeOrHold` returns instead of a refusal when the ONLY thing that
// stopped the proposal now is the quiet interval (a ladder start or a statement refused `quiet-interval`). NOTHING is
// recorded: the proposal is not refused. The proposer (recorded.ts) hands the same proposal to `proposeOrHold` again
// at `until`, where every check runs again (the budget, the run rules, an open episode); a refusal then is recorded
// as before. `propose` itself is unchanged: it records a quiet-interval refusal as it always has.
export interface ProposalHeld {
  readonly ok: false;
  readonly held: true;
  // When the quiet interval ends (the record's clock).
  readonly until: number;
  readonly form: "intent";
  readonly stage: "ladder" | "statement";
  readonly code: "quiet-interval";
  readonly reason: string;
}
export const isProposalHeld = (r: unknown): r is ProposalHeld => typeof r === "object" && r !== null && (r as { held?: unknown }).held === true;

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
  // Plan 009, M1: an approved statement, by id; no words.
  | { readonly ok: true; readonly form: "intent"; readonly statement: { readonly id: IdeaTargetId; readonly intent: StatementIntent } }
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
// `ideas` (plan 009, M1): whether an idea target may be named (the external
// was given the statement table). Absent, it may not, as before M1.
// `claims` (plan 012, G11): the claims part of the snapshot taken now, given
// when the external has a claim table; a `pick` is then allowed and held
// against it. Absent, `pick` is an unknown key, as before G11.
export interface ValidateOptions {
  readonly steering: boolean;
  readonly ideas?: boolean;
  readonly claims?: ClaimsSnapshot;
}
export function validateProposal(input: unknown, opts: ValidateOptions): Validated {
  try {
    return validateUnsafe(input, opts);
  } catch {
    return rejected("not-an-object", "the proposal could not be read");
  }
}

const isIdeaTargetId = (t: unknown): t is IdeaTargetId => typeof t === "string" && (IDEA_TARGET_IDS as readonly string[]).includes(t);

function validateUnsafe(input: unknown, opts: ValidateOptions): Validated {
  if (!isPlain(input)) return rejected("not-an-object", `a proposal must be an object, got ${shown(input)}`);
  const extra = Object.keys(input).filter((k) => k !== "intent" && k !== "words" && k !== "actions" && !(k === "pick" && opts.claims !== undefined));
  if (extra.length > 0) return rejected("unknown-key", `unknown key(s): ${extra.map((k) => shown(k)).join(", ")}`);
  if (opts.claims !== undefined && input.pick !== undefined) {
    const p = checkProposalPick(opts.claims, input);
    if (!p.ok) return p;
    const { pick: _pick, ...rest } = input;
    return validateUnsafe(rest, { ...opts, claims: undefined });
  }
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
    if (opts.ideas === true && isIdeaTargetId(i.target)) return validateStatement(input, i);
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
  return validateActions(input);
}

// Plan 012, G11 (moved here unchanged by plan 014, unit X1, and exported so
// the flood external, flood.ts, holds a flood pick to the same check): the
// proposal's `pick` against the claims part taken now (claims/pick.ts,
// channel `proposal`), with what the proposal carries read raw.
export type PickChecked = { readonly ok: true } | { readonly ok: false; readonly form: ProposalForm | null; readonly code: PickRejection; readonly reason: string };
export function checkProposalPick(claims: ClaimsSnapshot, input: Record<string, unknown>): PickChecked {
  const carried: Carried =
    input.intent !== undefined && input.actions === undefined
      ? { form: "intent", target: isPlain(input.intent) ? input.intent.target : undefined }
      : input.actions !== undefined && input.intent === undefined
        ? {
            form: "actions",
            types: Array.isArray(input.actions) ? input.actions.map((a) => (isPlain(a) ? a.type : undefined)) : [],
            // Plan 012, G14: each action's pointing target, checked against the exact affordance table.
            targets: Array.isArray(input.actions) ? input.actions.map(pointingTarget) : [],
          }
        : { form: "none" };
  const p = checkPick(claims, input.pick, carried);
  if (!p.ok) return { ok: false, form: carried.form === "none" ? null : carried.form, code: p.code, reason: p.reason };
  return { ok: true };
}

// Plan 009, M1: an intent on an idea target. The id names an approved
// statement; the page shows that statement's approved words, so a proposal
// may carry none (any `words`, whatever they say, rejects it whole).
function validateStatement(input: Record<string, unknown>, i: Record<string, unknown>): Validated {
  const id = i.target as IdeaTargetId;
  if (input.words !== undefined) {
    return rejected("statement-words", `${shown(id)} is an approved statement: the page shows its approved words, and a proposal may not carry words for it`, "intent");
  }
  if (!(STATEMENT_INTENTS as readonly string[]).includes(i.name as string)) {
    return rejected("invalid-intent", `a statement is posed with intent ${STATEMENT_INTENTS.join(" or ")}, not ${shown(i.name)}`, "intent");
  }
  if (i.rung !== IDEA_RUNG) return rejected("invalid-intent", `a statement is posed at the ask rung (${IDEA_RUNG}) only, got ${shown(i.rung)}`, "intent");
  if (i.series !== undefined) return rejected("invalid-intent", "a statement takes no series", "intent");
  return { ok: true, form: "intent", statement: { id, intent: i.name as StatementIntent } };
}

// Plan 014, unit X1: exported, with the action validator a parameter
// (default: wildfire's, as before), so the flood external validates a flood
// proposal's actions with flood's vocabulary (actions/validate.ts
// createValidator) and otherwise exactly as here.
export function validateActions(input: Record<string, unknown>, validate: (raw: unknown) => ReturnType<typeof validateAction> = validateAction): Validated {
  const list = input.actions;
  if (!Array.isArray(list)) return rejected("no-actions", `actions must be a list, got ${shown(list)}`, "actions");
  if (list.length === 0) return rejected("no-actions", "actions is empty", "actions");
  if (list.length > PROPOSAL_MAX_ACTIONS) {
    return rejected("too-many-actions", `${list.length} actions; the limit is ${PROPOSAL_MAX_ACTIONS}`, "actions");
  }
  const valid: Action[] = [];
  const failing: ActionsRejected["failing"][number][] = [];
  list.forEach((raw, index) => {
    const v = validate(raw);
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
  readonly engine: Pick<Engine, "status" | "facts" | "state" | "ladder" | "startIntent" | "startStatement">;
  // Plan 009, unit M1 (plan 007 amendment 13's pattern): the statement table
  // the engine was given. Given, the snapshot carries the state's `ideas` and
  // a proposal may name an approved statement by id. Absent (every caller
  // before M1), the snapshot and the proposals are exactly what they were.
  readonly statements?: StatementPolicyTable;
  // Plan 012, unit G11: the claim table (the map and the paths; optionally the
  // page switches known, and a reader of what the student has stated interest
  // in, which is an input and never derived). Given, the snapshot carries
  // `claims` and a proposal may carry a `pick` from its menu. Absent (every
  // caller before G11), the snapshot and the proposals are what they were.
  readonly claims?: Omit<ClaimsInput, "interest"> & { readonly interest?: () => MenuInterest | undefined };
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
  // Plan 018 SC1 (G1-13): as `propose`, except that a proposal stopped only by the quiet interval is held (nothing
  // recorded; see ProposalHeld). Optional, so a stand-in external need not have it (the proposer then uses `propose`).
  proposeOrHold?(input: unknown): Promise<ProposalResult | ProposalHeld>;
  // Plan 019, unit F4: a rule's card (the situations table's, engine/external/wildfire-situations.ts, behind
  // situations=1 only; see `carryRule` in createExternal). Synchronous. Nothing calls it without situations=1.
  carryRule?(input: WildfireRuleInput, meta: WildfireRuleMeta): WildfireRuleResult;
}

// ---- Plan 019, unit F4: the situations table's path on wildfire (`carryRule`) ------------------------------------
//
// Flood's `carryRule` (flood.ts, plan 018 S2) for wildfire's one rule move, the engine card's posing (`pose:card`),
// with these differences only:
//  - the posing is started by the ENGINE (`engine.startStatement`, source `rules`): wildfire's statement rules
//    (policy/causal.ts decideStatementFor: the page, the test, not posed before, a knowledge statement only beside a
//    rival already posed, after a completed run, no run open, one posing a visit), its budget, its quiet interval and its
//    ladder decide, exactly as for a model proposal naming the statement (plan 009 M1); the engine's ladder writes the
//    `support` (ask rung, source `rules`, no decision key: the public start takes none) and the page poses the approved
//    words through the card;
//  - the pick is checked on the claims part the external already builds (claims=1), against contracts' MOVES, channel
//    `rule`: by `checkMomentPick` (with `buildMomentMenus`) when the candidate's check is "moment", else `checkPick`.
// A refusal is ONE `action-rejected`, source `rules`, `action: { proposal, decisionKey }`, with checkPick's code and
// reason, `invalid-intent`, or `statement-refused: <the engine's reason>: <detail>` (no new code). Synchronous, so the
// scheduler counts a card only once it is posed (flood-scheduler.ts `deliver(at, carry)`).
export interface WildfireRuleInput {
  readonly pick: MenuPick;
  readonly intent: { readonly name: string; readonly target: string; readonly rung: number };
}
export interface WildfireRuleMeta {
  readonly decisionKey: string;
  readonly check: "moment" | "reach";
  readonly moment: { readonly claim: string } | null;
}
export type WildfireRuleResult =
  | { readonly ok: true; readonly form: "intent"; readonly statementId: string; readonly episode: number; readonly supportSeq: number | null; readonly pick: MenuPick }
  // Plan 019, unit F4c: `until`, only on a refusal of the engine's start for its quiet interval (`statement-refused`
  // with engine.startStatement's `until`, plan 018 SC1): when that interval ends. The recorded action-rejected is
  // unchanged (no new code, no new field in the record). Unit F4d: also on a refusal for an open episode
  // (`episode-open`, engine.startStatement's `until`: the episode's latest end plus the quiet interval).
  | { readonly ok: false; readonly code: string; readonly reason: string; readonly until?: number };

const RECORDED_LIMIT = 2_000;
// The proposal as received, reduced to something the record can hold.
export function recordable(x: unknown): unknown {
  try {
    const json = JSON.stringify(x);
    if (json === undefined) return `<${typeof x}>`;
    if (json.length > RECORDED_LIMIT) return { truncated: json.slice(0, RECORDED_LIMIT) };
    return JSON.parse(json);
  } catch {
    return "<unserialisable>";
  }
}

// Plan 014, unit X1: this module's handling of a rejected proposal and of an
// actions proposal, exported unchanged as two named functions so the flood
// external (flood.ts) records and carries out exactly as here.
export interface ProposalPorts {
  readonly record: { append(draft: EvidenceDraft): EvidenceEntry };
  dispatch(request: ActionRequest): LadderDispatchHandle;
}

// A proposal that failed validation: ONE `action-rejected` entry of this
// module's, or, for a list of actions of which some failed, the failing ones
// handed to the dispatcher (which records its own rejection) or recorded here.
export async function settleRejected(v: Extract<Validated, { ok: false }>, input: unknown, ports: ProposalPorts): Promise<ProposalResult> {
  const { record } = ports;
  if ("failing" in v) {
    // None of the proposal's other actions runs. A failing action the
    // dispatcher would reject is handed to it, so its own record has the
    // rejection (code and reason); one this module refuses is recorded here.
    let code = v.code;
    for (const f of v.failing) {
      if (f.own) {
        record.append({ kind: "action-rejected", source: "model", action: recordable(f.action), code: PROPOSAL_REJECTIONS[f.own], reason: f.reason });
      } else {
        const out = await ports.dispatch({ source: "model", action: f.action as Action }).accepted;
        if (f === v.failing[0] && !out.ok) code = out.code;
      }
    }
    return { ok: false, form: "actions", stage: v.failing[0]!.own ? "proposal" : "dispatcher", code, reason: v.reason };
  }
  record.append({
    kind: "action-rejected",
    source: "model",
    action: { proposal: recordable(input) },
    code: PROPOSAL_REJECTIONS[v.code],
    reason: v.reason,
  });
  return { ok: false, form: v.form, stage: "proposal", code: v.code, reason: v.reason, ...(v.rule ? { rule: v.rule } : {}) };
}

// Every action, as source `model`, in order. The dispatcher validates and
// checks permissions again (it trusts nobody) and records each.
export async function dispatchActions(actions: readonly Action[], ports: Pick<ProposalPorts, "dispatch">, picked: { readonly pick?: MenuPick }): Promise<ProposalResult> {
  const handles = actions.map((action) => ports.dispatch({ source: "model", action }));
  const outcomes = await Promise.all(handles.map((h) => h.accepted));
  const failed = outcomes.find((o) => !o.ok);
  if (failed && !failed.ok) return { ok: false, form: "actions", stage: "dispatcher", code: failed.code, reason: failed.reason };
  return { ok: true, form: "actions", seqs: outcomes.map((o) => o.seq), ...picked };
}

export function createExternal(opts: ExternalOptions): External {
  const { record, engine } = opts;

  const claimsInput = (): ClaimsInput | undefined => {
    if (!opts.claims) return undefined;
    const { interest, ...rest } = opts.claims;
    const supplied = interest?.();
    return supplied ? { ...rest, interest: supplied } : rest;
  };

  const snapshot = (): EngineSnapshot => {
    const status = engine.status();
    const claims = claimsInput();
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
      ...(opts.statements ? { ideas: true } : {}),
      ...(claims ? { claims } : {}),
    });
  };

  // Plan 012, unit G12: the claims part a pick is checked against. It is the
  // snapshot's part taken now, with the menu of the picked claim computed
  // even when the caller did not name it in `menusFor` (the snapshot carries
  // menus only for named claims; a pick is still held to its own claim's
  // menu). A pick naming no claim of the map adds nothing, and checkPick
  // refuses it as before.
  const partForPick = (rawPick: unknown): ClaimsSnapshot | undefined => {
    const input = claimsInput();
    if (!input) return undefined;
    const claim = isPlain(rawPick) && typeof rawPick.claim === "string" && input.map.claims.some((c) => c.id === rawPick.claim) ? [rawPick.claim] : [];
    const menusFor = [...new Set([...(input.menusFor ?? []), ...claim])];
    return buildClaimsPart(record.entries(), engine.status().page, { ...input, menusFor });
  };

  // The ban on steering words applies until the student has set up two
  // different zones in a completed run.
  const steering = (): boolean => {
    const facts = engine.facts();
    return facts === null ? true : !facts.runs.some((r) => r.zonesDifferOn.length > 0);
  };

  async function proposeUnsafe(input: unknown, hold = false): Promise<ProposalResult | ProposalHeld> {
    const rawPick = isPlain(input) ? input.pick : undefined;
    const claimsPart = opts.claims !== undefined && rawPick !== undefined ? partForPick(rawPick) : undefined;
    const v = validateProposal(input, { steering: steering(), ideas: opts.statements !== undefined, ...(claimsPart ? { claims: claimsPart } : {}) });
    // A pick that passed: what was picked, returned with the result (not recorded).
    const picked: { pick?: MenuPick } = claimsPart && v.ok && isPlain(rawPick) ? { pick: { claim: String(rawPick.claim), move: String(rawPick.move) } } : {};

    if (!v.ok) return settleRejected(v, input, opts);

    if (v.form === "intent" && "statement" in v) {
      const { id, intent } = v.statement;
      const started = engine.startStatement(id, intent, { source: "model" });
      // Plan 018 SC1 (G1-13): held, not refused, when only the quiet interval stopped it.
      if (!started.ok && hold && started.reason === "quiet-interval" && "until" in started && started.until !== undefined) {
        return { ok: false, held: true, until: started.until, form: "intent", stage: "statement", code: "quiet-interval", reason: `held: ${started.detail}` };
      }
      if (!started.ok) {
        const reason = `statement-refused: ${started.reason}: ${started.detail}`;
        record.append({ kind: "action-rejected", source: "model", action: { proposal: recordable(input) }, code: PROPOSAL_REJECTIONS["statement-refused"], reason });
        return { ok: false, form: "intent", stage: "statement", code: started.reason, reason };
      }
      return { ok: true, form: "intent", statementId: id, episode: started.episode, rung: started.rung, ...picked };
    }

    if (v.form === "intent") {
      const words = v.words === null ? {} : v.intent.rung === LADDER_TOP_RUNG ? { tell: { presenter: "activity" as const, text: v.words } } : { ask: { presenter: "activity" as const, text: v.words } };
      const started = engine.startIntent(v.intent, { source: "model", ...words });
      // Plan 018 SC1 (G1-13): held, not refused, when only the quiet interval stopped it.
      if (!started.ok && hold && started.reason === "quiet-interval" && started.until !== undefined) {
        return { ok: false, held: true, until: started.until, form: "intent", stage: "ladder", code: "quiet-interval", reason: `held: ${started.detail}` };
      }
      if (!started.ok) {
        record.append({ kind: "intent-refused", intent: v.intent.name, target: v.intent.target, reason: started.reason });
        return { ok: false, form: "intent", stage: "ladder", code: started.reason, reason: started.detail };
      }
      return { ok: true, form: "intent", episode: started.episode, rung: started.rung, ...picked };
    }

    return dispatchActions(v.actions, opts, picked);
  }

  // Plan 019, unit F4: see `WildfireRuleInput` above.
  function carryRuleUnsafe(input: WildfireRuleInput, meta: WildfireRuleMeta): WildfireRuleResult {
    const refuse = (code: ProposalRejection, reason: string): WildfireRuleResult => {
      const full = reason.startsWith(`${code}: `) ? reason : `${code}: ${reason}`;
      record.append({ kind: "action-rejected", source: "rules", action: { proposal: recordable(input), decisionKey: meta.decisionKey }, code: PROPOSAL_REJECTIONS[code], reason: full });
      return { ok: false, code, reason: full };
    };
    const claims = claimsInput();
    if (!claims) return refuse("invalid-pick", "the page has no claim table (claims=1 is off)");
    const pick = input.pick;
    const entries = record.entries();
    const page = engine.status().page;
    const named = isPlain(pick) && typeof pick.claim === "string" && claims.map.claims.some((c) => c.id === pick.claim) ? [pick.claim] : [];
    const part = buildClaimsPart(entries, page, { ...claims, menusFor: named });
    const carried: Carried = { form: "intent", target: isPlain(input.intent) ? input.intent.target : undefined };
    const checked: PickCheck =
      meta.check === "moment" && meta.moment !== null
        ? checkMomentPick(part, pick, carried, meta.moment, buildMomentMenus(entries, page, named, claims), MOVES, "rule")
        : checkPick(part, pick, carried, MOVES, "rule");
    if (!checked.ok) return refuse(checked.code, checked.reason);
    const i = input.intent;
    const id = pick.claim;
    if (!(IDEA_TARGET_IDS as readonly string[]).includes(id)) return refuse("invalid-intent", `${shown(id)} is not an approved statement (an idea target)`);
    if (!isPlain(i) || i.target !== id || i.rung !== IDEA_RUNG || !(STATEMENT_INTENTS as readonly string[]).includes(String(i.name))) {
      return refuse("invalid-intent", `${id} is posed with intent {name: rival or compare, target: ${id}, rung: ${IDEA_RUNG}}`);
    }
    const started = engine.startStatement(id, i.name as StatementIntent, { source: "rules" });
    if (!started.ok) {
      const refused = refuse("statement-refused", `statement-refused: ${started.reason}: ${started.detail}`);
      // Plan 019, unit F4c: a quiet-interval refusal returns its `until` to the caller (the scheduler may hold the card).
      // Unit F4d: so does an episode-open refusal (the open episode's latest end plus the quiet interval). Returned only,
      // never recorded: the action-rejected above is as before.
      if (refused.ok || (started.reason !== "quiet-interval" && started.reason !== "episode-open") || !("until" in started) || typeof started.until !== "number") return refused;
      return { ...refused, until: started.until };
    }
    const support = [...record.entries()].reverse().find((e) => e.kind === "support" && e.target === id && e.source === "rules");
    return { ok: true, form: "intent", statementId: id, episode: started.episode, supportSeq: support?.seq ?? null, pick: { claim: id, move: pick.move } };
  }

  return {
    snapshot,
    // Plan 019, unit F4.
    carryRule(input, meta) {
      try {
        return carryRuleUnsafe(input, meta);
      } catch (e) {
        return { ok: false, code: "not-an-object", reason: `not-an-object: the rule's proposal could not be handled (${e instanceof Error ? e.message.slice(0, 100) : "error"})` };
      }
    },
    async propose(input) {
      try {
        return (await proposeUnsafe(input)) as ProposalResult;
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
    // Plan 018 SC1 (G1-13).
    async proposeOrHold(input) {
      try {
        return await proposeUnsafe(input, true);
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
