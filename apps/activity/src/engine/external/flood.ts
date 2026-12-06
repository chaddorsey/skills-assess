// Plan 014, unit X1 (step 2 of the owner's direction of 2026-12-04): the flood
// external, a minimal host beside wildfire's (propose.ts; plan 014 D-A option
// 2). It carries out a recorded proposer's picks on a flood page, each held to
// the flood claims menu exactly as wildfire's are, and nothing else: no model,
// no policy, no ladder, no rule of ours that decides when (the file's triggers
// decide; features/engine.ts mountFloodChooser wires it).
//
// A FLOOD PROPOSAL is `{ pick: { claim, move }, actions }` or
// `{ pick: { claim, move }, intent: { name, target, rung } }`. A pick is
// REQUIRED (on flood every act is checked against the menu). `propose(input)`
// never throws. In order, each refusal being ONE `action-rejected` entry,
// source `model`, `action: { proposal: <bounded copy> }`, a PROPOSAL_REJECTIONS
// code, the reason beginning with the proposal code:
//  1. not a plain object: `not-an-object`; no `pick`: `invalid-pick`; a key
//     other than pick, intent, actions, words: `unknown-key`;
//  2. the pick against the claims part taken NOW (buildFloodSnapshot's part,
//     with `floodProposals` and the picked claim's menu), through wildfire's
//     own check (propose.ts checkProposalPick -> claims/pick.ts checkPick,
//     channel `proposal`): pick-not-within-reach, pick-not-on-menu,
//     pick-not-available, pick-mismatch, invalid-pick;
//  3. actions: wildfire's validation (propose.ts validateActions, with the
//     flood adapter's vocabulary; words with actions are
//     `words-without-intent`) and carrying out (propose.ts settleRejected,
//     dispatchActions): all or
//     nothing, each through the single gate `dispatch({ source: "model" })`,
//     which records `action-dispatched` or its own `action-rejected`; a `say`
//     is refused `hazbot-speech`; operate, gate and edit tiers are refused to
//     source `model` (DEFAULT_PERMISSIONS);
//  4. an intent, `pose:flood-card` only: keys only name, target, rung (else
//     `invalid-intent`); any `words`: `statement-words`; `name` the one the
//     row's node kind gives (`rival` for a misconception, `compare` for
//     knowledge; wildfire's STATEMENT_INTENTS mapping) and `rung` 6, else
//     `invalid-intent`; then the page's own rules (the card's
//     `floodPoseProblem`, through the poser's `whyNot`): a problem is
//     `statement-refused: <problem>`;
//  5. an accepted posing: ONE `support` { intent, target: <id>, ladderRung: 6,
//     source: "model", presenter: "activity" }, then the card poses it with
//     that support's seq (its answers then carry it: prompted-content). The
//     external watches the record and appends exactly ONE `uptake` for that
//     support: `taken` at the first answer to that posing; `superseded` if,
//     before one, a `rung` entry or another posing is appended, or at once if
//     the card did not pose it.
// A pointing pick writes no `support` (as wildfire's actions form): the
// student's next act stays `unaided`. Nothing here writes words: every string
// it appends is an id, a closed word, a code or the proposal's bounded copy.
// Pure: no DOM, no clock, no timer, no network (the engine/external rule,
// actions/import-graph.test.ts).
//
// Plan 018, unit S2: `carryRule(input, meta)`, the situations table's path
// (engine/external/flood-situations-source.ts; features/engine.ts
// mountFloodChooser with situations=1). The same holding as a model proposal,
// with these differences, and nothing else:
//  - synchronous (the scheduler counts a move only once it is carried out:
//    flood-scheduler.ts `deliver(at, carry)`);
//  - the source is `rules` everywhere: the `action-rejected` of a refusal,
//    the `support` of a posing, and every action through the single gate
//    `dispatch({ source: "rules" })`;
//  - the pick is checked on a claims part built with `floodRules` (the
//    situations' moves and the `rule` channel, D10), against
//    [...MOVES, ...FLOOD_RULE_MOVES], channel `rule`: by `checkMomentPick`
//    (TD6, with the moment menus of `buildMomentMenus`) when the candidate's
//    check is "moment", else by `checkPick`. A refusal is ONE
//    `action-rejected`, source `rules`, `action: { proposal, decisionKey }`,
//    with checkPick's code and reason (no new code);
//  - a card move (pose:flood-card, revisit-stance, suggest-comparison) is an
//    intent with no words, posed through the poser with D8's strict reading
//    (`rules.pausedPastPeak`); revisit-stance through the poser's `revisit`
//    (plan 018 I4; refused `statement-refused` when the page has none,
//    revisit=1 off). An accepted posing writes ONE `support` { intent, target,
//    ladderRung 6, source "rules", presenter "activity", decisionKey }, then
//    its ONE `uptake` exactly as a model posing;
//  - an action move (attend:hazbot, offer-first-run) is validated with the
//    flood vocabulary and every action dispatched with source `rules`; no
//    support (as a model proposal's actions form). An action whose tier is
//    not `indicate` is refused here before the gate (`pick-mismatch`), so
//    nothing of tier gate, operate or edit is ever dispatched by the rules.
import {
  FLOOD_CLAIM_MAP,
  ACTION_SPECS,
  FLOOD_CLAIM_PATHS,
  FLOOD_RULE_MOVES,
  FLOOD_STATEMENTS,
  MOVES,
  PROPOSAL_REJECTIONS,
  type Action,
  type ActionRequest,
  type ClaimsSnapshot,
  type EvidenceDraft,
  type EvidenceEntry,
  type FloodIdeaTargetId,
  type FloodSnapshot,
  type MenuPick,
  type PageSwitch,
  type ProposalRejection,
  type RejectionCode,
  type SimVocabulary,
} from "@hazbot/contracts";
import { createValidator } from "../../actions/validate";
import { buildFloodSnapshot, buildMomentMenus, checkMomentPick, checkPick, pointingTarget, type Carried, type PickCheck } from "../../sims/flooding-model/facts/snapshot";
import type { LadderDispatchHandle } from "../ladder/ports";
import { checkProposalPick, dispatchActions, recordable, settleRejected, validateActions, type ProposalResult } from "./propose";

// The card, as the flood external needs it (features/flood-statement.ts).
const FLOOD_POSING_MOVE_ID = "pose:flood-card";

export interface FloodPoser {
  // Why `id` may not be posed now (the page's rules, floodPoseProblem), or null.
  // Plan 018, S2: `rules` only on the situations' path (D8, strict reading).
  whyNot(id: string, rules?: FloodRulePoseRules): string | null;
  // Poses `id` on the card with `supportSeq`; null when the card did not.
  pose(id: string, supportSeq: number, rules?: FloodRulePoseRules): { readonly statementId: string; readonly posedSeq: number } | null;
  // Plan 018, S2 (unit I4's revisit, only with revisit=1): why `id` may not be brought back now, or null;
  // and bringing it back beside the run that last met its seen-enough moment.
  revisitWhyNot?(id: string): string | null;
  revisit?(id: string, supportSeq: number): { readonly statementId: string; readonly posedSeq: number } | null;
}

// Plan 018, S2: D8 (strict reading) for the situations' cards.
export interface FloodRulePoseRules {
  readonly pausedPastPeak: boolean;
}

// Plan 018, S2: what the situations table hands with a rule's proposal.
export interface FloodRuleMeta {
  // "<row>:<triggerSeq>" (flood-scheduler.ts).
  readonly decisionKey: string;
  // How the pick is checked (flood-situations.ts FloodCandidate.check).
  readonly check: "moment" | "reach";
  // The moment's claim, for the moment check.
  readonly moment: { readonly claim: string } | null;
}

export type FloodRuleResult =
  | { readonly ok: true; readonly form: "intent"; readonly statementId: string; readonly supportSeq: number; readonly posedSeq: number; readonly pick: MenuPick }
  | { readonly ok: true; readonly form: "actions"; readonly dispatched: number; readonly pick: MenuPick }
  | { readonly ok: false; readonly code: string; readonly reason: string };

// Plan 018, S2: the card moves of the situations table.
export const FLOOD_RULE_CARD_MOVES: readonly string[] = [FLOOD_POSING_MOVE_ID, "revisit-stance", "suggest-comparison"];

export interface FloodExternalOptions {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    append(draft: EvidenceDraft): EvidenceEntry;
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  };
  // The single gate (dispatcher.dispatch), as source `model`.
  dispatch(request: ActionRequest): LadderDispatchHandle;
  // The page (a flood page id).
  readonly page: string;
  // The flood adapter's vocabulary: the anchors, regions and series an action may name.
  readonly vocabulary: SimVocabulary;
  // The page switches known (G10 MenuOptions.switches).
  readonly switches?: Partial<Readonly<Record<PageSwitch, boolean>>>;
  // The card; absent (no `statements=1`), every posing is refused.
  readonly poser?: FloodPoser;
  // Plan 018, S2: D8 for the situations' cards (default: not set, any open run holds a card).
  readonly rules?: FloodRulePoseRules;
}

export const FLOOD_POSING_MOVE = FLOOD_POSING_MOVE_ID;
export const FLOOD_POSING_RUNG = 6;

export type FloodProposalResult =
  | Extract<ProposalResult, { readonly ok: false }>
  | Extract<ProposalResult, { readonly ok: true; readonly form: "actions" }>
  | {
      readonly ok: true;
      readonly form: "intent";
      readonly statementId: FloodIdeaTargetId;
      readonly supportSeq: number;
      readonly posedSeq: number;
      readonly rung: typeof FLOOD_POSING_RUNG;
      readonly pick: MenuPick;
    };

export interface FloodExternal {
  // The flood snapshot with the claims part (menus for the named claims), plain JSON.
  snapshot(menusFor?: readonly string[]): FloodSnapshot;
  // Never throws. Settles when the proposal's fate is in the record.
  propose(input: unknown): Promise<FloodProposalResult>;
  // Plan 018, S2: a rule's proposal from the situations table. Never throws; synchronous.
  carryRule(input: { readonly pick: MenuPick; readonly intent?: unknown; readonly actions?: readonly unknown[] }, meta: FloodRuleMeta): FloodRuleResult;
  // Stops watching the record for answers.
  dispose(): void;
}

const isPlain = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const KEYS = new Set(["pick", "intent", "actions", "words"]);
const INTENT_KEYS = new Set(["name", "target", "rung"]);
const shown = (x: unknown): string => {
  try {
    const s = typeof x === "string" ? JSON.stringify(x) : String(x);
    return s.length > 60 ? `${s.slice(0, 57)}...` : s;
  } catch {
    return "<unprintable>";
  }
};

// The intent a flood statement is posed with (wildfire's STATEMENT_INTENTS mapping).
export const floodPosingIntent = (id: string): "rival" | "compare" | null => {
  const row = FLOOD_STATEMENTS.find((s) => s.id === id);
  return row === undefined ? null : row.nodeKind === "misconception" ? "rival" : "compare";
};

export function createFloodExternal(opts: FloodExternalOptions): FloodExternal {
  const { record, page } = opts;
  const validator = createValidator(opts.vocabulary);
  const claimsInput = (menusFor: readonly string[]) => ({
    map: FLOOD_CLAIM_MAP,
    paths: FLOOD_CLAIM_PATHS,
    floodProposals: true,
    menusFor,
    ...(opts.switches ? { switches: opts.switches } : {}),
  });
  const snapshot = (menusFor: readonly string[] = []): FloodSnapshot => buildFloodSnapshot(record.entries(), page, claimsInput(menusFor));
  // The claims part a pick is held to: taken now, with the picked claim's menu.
  const partForPick = (pick: unknown): ClaimsSnapshot => {
    const claim = isPlain(pick) && typeof pick.claim === "string" && FLOOD_CLAIM_MAP.claims.some((c) => c.id === pick.claim) ? [pick.claim] : [];
    return buildFloodSnapshot(record.entries(), page, claimsInput(claim)).claims!;
  };

  const refuse = (input: unknown, code: ProposalRejection, reason: string, form: "intent" | "actions" | null, stage: "proposal" | "statement" = "proposal"): FloodProposalResult => {
    const full = reason.startsWith(`${code}: `) ? reason : `${code}: ${reason}`;
    record.append({ kind: "action-rejected", source: "model", action: { proposal: recordable(input) }, code: PROPOSAL_REJECTIONS[code], reason: full });
    return { ok: false, form, stage, code, reason: full };
  };

  // Supports awaiting their uptake: support seq -> the posing's seq.
  const open = new Map<number, number>();
  const uptake = (supportSeq: number, outcome: "taken" | "superseded") => {
    open.delete(supportSeq);
    record.append({ kind: "uptake", supportSeq, outcome });
  };
  const unsubscribe = record.subscribe((e) => {
    if (open.size === 0) return;
    if (e.kind === "rung") {
      for (const s of [...open.keys()]) uptake(s, "superseded");
      return;
    }
    if (e.kind !== "statement") return;
    for (const [s, posedSeq] of [...open]) {
      if (e.response !== null && e.posedSeq === posedSeq) uptake(s, "taken");
      else if (e.response === null && e.seq !== posedSeq) uptake(s, "superseded");
    }
  });

  function posing(input: Record<string, unknown>, pick: MenuPick): FloodProposalResult {
    if (pick.move !== FLOOD_POSING_MOVE) return refuse(input, "invalid-intent", `on flood only ${FLOOD_POSING_MOVE} is carried as an intent, not ${shown(pick.move)}`, "intent");
    const i = input.intent;
    if (!isPlain(i)) return refuse(input, "invalid-intent", `intent must be an object {name, target, rung}, got ${shown(i)}`, "intent");
    const bad = Object.keys(i).filter((k) => !INTENT_KEYS.has(k));
    if (bad.length > 0) return refuse(input, "invalid-intent", `intent has unknown key(s): ${bad.map(shown).join(", ")}`, "intent");
    // The pick check has held the target to the claim's own statement.
    const id = pick.claim as FloodIdeaTargetId;
    if (input.words !== undefined) {
      return refuse(input, "statement-words", `${shown(id)} is an approved statement: the page shows its approved words, and a proposal may not carry words for it`, "intent");
    }
    const name = floodPosingIntent(id);
    if (name === null) return refuse(input, "invalid-intent", `${shown(id)} is not an approved flood statement`, "intent");
    if (i.name !== name) return refuse(input, "invalid-intent", `${id} is posed with intent ${name}, not ${shown(i.name)}`, "intent");
    if (i.rung !== FLOOD_POSING_RUNG) return refuse(input, "invalid-intent", `a statement is posed at the ask rung (${FLOOD_POSING_RUNG}) only, got ${shown(i.rung)}`, "intent");
    const problem = opts.poser ? opts.poser.whyNot(id) : "the page has no statement card (statements=1 is off)";
    if (problem !== null) return refuse(input, "statement-refused", `statement-refused: ${problem}`, "intent", "statement");
    const support = record.append({ kind: "support", intent: name, target: id, ladderRung: FLOOD_POSING_RUNG, source: "model", presenter: "activity" });
    const posed = opts.poser!.pose(id, support.seq);
    if (posed === null) {
      uptake(support.seq, "superseded");
      return { ok: false, form: "intent", stage: "statement", code: "statement-refused", reason: "statement-refused: the card did not pose it" };
    }
    open.set(support.seq, posed.posedSeq);
    return { ok: true, form: "intent", statementId: id, supportSeq: support.seq, posedSeq: posed.posedSeq, rung: FLOOD_POSING_RUNG, pick };
  }

  async function proposeUnsafe(input: unknown): Promise<FloodProposalResult> {
    if (!isPlain(input)) return refuse(input, "not-an-object", `a proposal must be an object, got ${shown(input)}`, null);
    if (input.pick === undefined) return refuse(input, "invalid-pick", "a flood proposal must carry pick {claim, move}", null);
    const extra = Object.keys(input).filter((k) => !KEYS.has(k));
    if (extra.length > 0) return refuse(input, "unknown-key", `unknown key(s): ${extra.map(shown).join(", ")}`, null);
    const checked = checkProposalPick(partForPick(input.pick), input);
    if (!checked.ok) return refuse(input, checked.code, checked.reason, checked.form === null ? null : checked.form);
    const pick = input.pick as Record<string, unknown>;
    const picked: MenuPick = { claim: String(pick.claim), move: String(pick.move) };
    if (input.intent !== undefined && input.actions === undefined) return posing(input, picked);
    // Actions (the pick check has held the form to actions alone): wildfire's
    // own validation, with flood's vocabulary, and its carrying out.
    if (input.words !== undefined) return refuse(input, "words-without-intent", "words go with an intent, not with actions", "actions");
    const v = validateActions(input, validator.validateAction);
    if (!v.ok) return (await settleRejected(v, input, opts)) as FloodProposalResult;
    if (v.form !== "actions") return refuse(input, "invalid-pick", `${picked.move} is not carried as ${v.form}`, "intent");
    return (await dispatchActions(v.actions, opts, { pick: picked })) as FloodProposalResult;
  }

  // ---- Plan 018, S2: the situations table's path.
  const RULE_MOVES = [...MOVES, ...FLOOD_RULE_MOVES];
  const ruleInput = (menusFor: readonly string[]) => ({ ...claimsInput(menusFor), floodRules: true });
  const refuseRule = (input: unknown, meta: FloodRuleMeta, code: ProposalRejection, reason: string): FloodRuleResult => {
    const full = reason.startsWith(`${code}: `) ? reason : `${code}: ${reason}`;
    record.append({ kind: "action-rejected", source: "rules", action: { proposal: recordable(input), decisionKey: meta.decisionKey }, code: PROPOSAL_REJECTIONS[code], reason: full });
    return { ok: false, code, reason: full };
  };
  const carriedOf = (input: { readonly intent?: unknown; readonly actions?: readonly unknown[] }): Carried =>
    input.intent !== undefined && input.actions === undefined
      ? { form: "intent", target: isPlain(input.intent) ? input.intent.target : undefined }
      : input.actions !== undefined && input.intent === undefined
        ? { form: "actions", types: input.actions.map((a) => (isPlain(a) ? a.type : undefined)), targets: input.actions.map(pointingTarget) }
        : { form: "none" };

  function carryRuleUnsafe(input: { readonly pick: MenuPick; readonly intent?: unknown; readonly actions?: readonly unknown[] }, meta: FloodRuleMeta): FloodRuleResult {
    const pick = input.pick;
    const entries = record.entries();
    const claim = FLOOD_CLAIM_MAP.claims.some((c) => c.id === pick.claim) ? [pick.claim] : [];
    const part = buildFloodSnapshot(entries, page, ruleInput(claim)).claims!;
    const carried = carriedOf(input);
    const checked: PickCheck =
      meta.check === "moment" && meta.moment !== null
        ? checkMomentPick(part, pick, carried, meta.moment, buildMomentMenus(entries, page, claim, ruleInput(claim)), RULE_MOVES, "rule")
        : checkPick(part, pick, carried, RULE_MOVES, "rule");
    if (!checked.ok) return refuseRule(input, meta, checked.code, checked.reason);
    if (FLOOD_RULE_CARD_MOVES.includes(pick.move)) {
      const id = pick.claim as FloodIdeaTargetId;
      const name = floodPosingIntent(id);
      const i = input.intent;
      if (name === null) return refuseRule(input, meta, "invalid-intent", `${shown(id)} is not an approved flood statement`);
      if (!isPlain(i) || i.name !== name || i.rung !== FLOOD_POSING_RUNG || i.target !== id) return refuseRule(input, meta, "invalid-intent", `${id} is posed with intent {name: ${name}, target: ${id}, rung: ${FLOOD_POSING_RUNG}}`);
      const revisit = pick.move === "revisit-stance";
      const rules = opts.rules ?? { pausedPastPeak: false };
      const problem = !opts.poser
        ? "the page has no statement card (statements=1 is off)"
        : revisit
          ? opts.poser.revisitWhyNot && opts.poser.revisit
            ? opts.poser.revisitWhyNot(id)
            : "the page cannot bring a claim back (revisit=1 is off)"
          : opts.poser.whyNot(id, rules);
      if (problem !== null) return refuseRule(input, meta, "statement-refused", `statement-refused: ${problem}`);
      const support = record.append({ kind: "support", intent: name, target: id, ladderRung: FLOOD_POSING_RUNG, source: "rules", presenter: "activity", decisionKey: meta.decisionKey });
      const posed = revisit ? opts.poser!.revisit!(id, support.seq) : opts.poser!.pose(id, support.seq, rules);
      if (posed === null) {
        uptake(support.seq, "superseded");
        return { ok: false, code: "statement-refused", reason: "statement-refused: the card did not pose it" };
      }
      open.set(support.seq, posed.posedSeq);
      return { ok: true, form: "intent", statementId: id, supportSeq: support.seq, posedSeq: posed.posedSeq, pick };
    }
    // An action move: the flood vocabulary's validation; indicate tier only; each through the single gate as `rules`.
    if (input.intent !== undefined || input.actions === undefined) return refuseRule(input, meta, "invalid-pick", `${pick.move} is carried as actions`);
    const v = validateActions(input as Record<string, unknown>, validator.validateAction);
    if (!v.ok) {
      if (!("failing" in v)) return refuseRule(input, meta, v.code, v.reason);
      // An action the flood vocabulary refuses (a target not on this page): one entry, the validator's own code.
      const own = v.failing[0]?.own;
      record.append({ kind: "action-rejected", source: "rules", action: { proposal: recordable(input), decisionKey: meta.decisionKey }, code: own ? PROPOSAL_REJECTIONS[own] : (v.code as RejectionCode), reason: v.reason });
      return { ok: false, code: v.code, reason: v.reason };
    }
    if (v.form !== "actions") return refuseRule(input, meta, "invalid-pick", `${pick.move} is not carried as ${v.form}`);
    const above = v.actions.find((a: Action) => ACTION_SPECS[a.type].tier !== "indicate");
    if (above !== undefined) return refuseRule(input, meta, "pick-mismatch", `${above.type} is of tier ${ACTION_SPECS[above.type].tier}; the situations table only indicates`);
    for (const action of v.actions) opts.dispatch({ source: "rules", action });
    return { ok: true, form: "actions", dispatched: v.actions.length, pick };
  }

  return {
    snapshot,
    carryRule(input, meta) {
      try {
        return carryRuleUnsafe(input, meta);
      } catch (e) {
        return { ok: false, code: "not-an-object", reason: `not-an-object: the rule's proposal could not be handled (${e instanceof Error ? e.message.slice(0, 100) : "error"})` };
      }
    },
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
    dispose: unsubscribe,
  };
}
