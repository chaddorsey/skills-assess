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
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_STATEMENTS,
  PROPOSAL_REJECTIONS,
  type ActionRequest,
  type ClaimsSnapshot,
  type EvidenceDraft,
  type EvidenceEntry,
  type FloodIdeaTargetId,
  type FloodSnapshot,
  type MenuPick,
  type PageSwitch,
  type ProposalRejection,
  type SimVocabulary,
} from "@hazbot/contracts";
import { createValidator } from "../../actions/validate";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import type { LadderDispatchHandle } from "../ladder/ports";
import { checkProposalPick, dispatchActions, recordable, settleRejected, validateActions, type ProposalResult } from "./propose";

// The card, as the flood external needs it (features/flood-statement.ts).
export interface FloodPoser {
  // Why `id` may not be posed now (the page's rules, floodPoseProblem), or null.
  whyNot(id: string): string | null;
  // Poses `id` on the card with `supportSeq`; null when the card did not.
  pose(id: string, supportSeq: number): { readonly statementId: string; readonly posedSeq: number } | null;
}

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
}

export const FLOOD_POSING_MOVE = "pose:flood-card";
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
    dispose: unsubscribe,
  };
}
