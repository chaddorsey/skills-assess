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
//
// Plan 018, unit L2: the wordless flood ladder, ONLY when the option `ladder`
// is given (features/engine.ts gives it only with `flood-ladder=1`). Then:
//  - one ladder is created, createLadder({ targets: FLOOD_LADDER_TARGET_TABLE,
//    runLifecycle: floodRunLifecycle }) (engine/ladder/flood-targets.ts: rungs
//    1 look, 2 point with a ring, 3 walk to the standing spot and point with a
//    ring, or point with a ring after an encouraging gesture; D14), on the
//    record and the single gate, with the history so far; its `assist` is
//    handed to `ladder.bindAssist` (the record's assist hook), so a student's
//    use of the affordance during or just after an episode is stamped `cued`
//    with that episode's support;
//  - a pick of a `ladder:flood-<affordance>` move (contracts
//    FLOOD_LADDER_MOVES, carried in the moves table of the pick's check only
//    here) is held to the menu as any pick (checkPick, or checkMomentPick on
//    the rules' path), then must be an intent { name, target, rung } on that
//    move's own target, rung 1 to 3, no words (else `invalid-intent`), and is
//    started as ladder.start(intent, { fade: true, ceiling: 3, source,
//    decisionKey? }). A ladder refusal (budget, quiet-interval,
//    run-in-progress, episode-open, invalid-request) is ONE `action-rejected`,
//    the existing code `refused`, the reason `ladder <refusal>: <detail>` (no
//    new code; `intent-refused` keeps its engine target type). Each rung
//    writes its `support` and its `uptake` (the ladder's own);
//  - after an episode that reached rung 1 or above has ended, and no other is
//    open, Hazbot is sent home (goHome, the episode's source), as wildfire's
//    engine does (plan 004 amendment 40);
//  - every pointing move rings (the owner's answer e6): a pointing proposal
//    carried as actions (attend:hazbot, offer-first-run) whose pointAt names
//    an anchor and that carries no pulse on it gets one, appended after the
//    proposal's own actions and after its checks; such a ring is cleared
//    (clearPulse) at the student's next act, at a page change, or
//    LADDER_WAIT_MS[2] later, whichever comes first. A region cannot be
//    pulsed (pulse takes anchors), so a point at a region rings nothing.
// Without `ladder` nothing of this exists: no ladder, no assist hook, the
// moves table and every proposal exactly as before.
//
// Plan 018, unit FS1 (docs/completion/018-FS1.md): ONLY when the poser has
// `poseBySibling` (features/flood-statement.ts `bySibling`: signs=1 with a
// family on the page). Then every card posing but a revisit goes through a
// sibling on a sign: the page's rules are checked with no D8 pause allowance
// (`whyNot(id)`), the ONE `support` is written with `presenter: "sibling"`
// (plan 007 T6's convention), and the posing is appended once the sign is up;
// its `uptake` follows as before (`superseded` at once if nothing was posed).
// A recorded proposal's posing awaits the sibling; a rule's posing is set going
// (carryRule stays synchronous) and returns the form `sign` with the support's
// seq. On the rules' path the moves table has MOVES' pose:sibling-sign row
// replaced by contracts' FLOOD_SIGN_MOVE (`withFloodSignMove`), so D7's R-card
// pick of pose:sibling-sign is checked against a flood menu that offers it.
// Without `poseBySibling` nothing of this exists.
//
// Plan 018, unit FT2 (docs/completion/018-FT2.md): ONLY when the poser has `poseTriad` (features/engine.ts: triads=1
// with a family, the flood card's triad poser). A rule's pick of `pose:triad` (the situations' R-triad, its triad in
// `meta.triad`) is held to the menu as any rule pick (pose:triad is a row of MOVES, offered for a triad's target), then
// must be an intent { name, target: the triad's target, rung 6 } with no words (else `invalid-intent`), then the page's
// rule for the triad (`triadWhyNot`: the target on this page, every other sign without the page, the family's size,
// no open run; else `statement-refused`). Accepted: ONE `support` { intent (the target's), target: the triad's
// target, ladderRung 6, source "rules", presenter "sibling", decisionKey }, then the triad is put up naming it; the
// student's pick appends the posing of the picked statement with that support (statement-family.ts). Its `uptake`:
// `taken` at the first answer to that posing; `superseded` if the showing fails, if a `rung` entry or another posing
// comes first, or if a run starts with nothing picked (the signs come down then). Without `poseTriad` a pick of
// pose:triad is refused `statement-refused` (the page has no triad poser).
// Plan 018, unit SC1: with `rules.pausedPastPeak` (the situations' D8), the page's rule for the triad and its putting
// up are asked with that allowance: a triad may come up while the open run is paused past the peak, as a card may;
// such a triad's support is not superseded while that pause lasts, and is at the student's next Start (a resume).
import {
  FLOOD_CLAIM_MAP,
  ACTION_SPECS,
  FLOOD_CLAIM_PATHS,
  FLOOD_LADDER_MOVES,
  FLOOD_RULE_MOVES,
  FLOOD_SIGN_MOVE,
  INTENT_NAMES,
  LADDER_WAIT_MS,
  FLOOD_STATEMENTS,
  FLOOD_TRIADS,
  MOVES,
  POSE_TRIAD_MOVE,
  PROPOSAL_REJECTIONS,
  type Action,
  type ActionRequest,
  type AssistanceStamp,
  type ClaimsSnapshot,
  type EvidenceDraft,
  type EvidenceEntry,
  type FloodIdeaTargetId,
  type FloodLadderTargetId,
  type FloodSnapshot,
  type IntentName,
  type LadderRung,
  type MenuPick,
  type MoveEntry,
  type PageSwitch,
  type ProposalRejection,
  type RejectionCode,
  type SimVocabulary,
} from "@hazbot/contracts";
import { createValidator } from "../../actions/validate";
import { buildFloodSnapshot, buildMomentMenus, checkMomentPick, checkPick, pointingTarget, type Carried, type PickCheck } from "../../sims/flooding-model/facts/snapshot";
import { floodPausedPastPeak } from "../../sims/flooding-model/paused-past-peak";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { createLadder, type Ladder } from "../ladder/index";
import { FLOOD_LADDER_CEILING, FLOOD_LADDER_TARGET_TABLE, isFloodLadderTarget } from "../ladder/flood-targets";
import type { LadderDispatchHandle, LadderSubject } from "../ladder/ports";
import { isProvePosing } from "../../evidence/prove";
import { checkProposalPick, dispatchActions, recordable, settleRejected, validateActions, type ProposalHeld, type ProposalResult } from "./propose";

// Plan 018, FT2: whether a flood run is open in the record (flood's lifecycle; features/flood-statement.ts floodRunOpen,
// the same reading: engine/external does not import the page's modules).
function runIsOpen(entries: readonly EvidenceEntry[]): boolean {
  const t = floodRunLifecycle.create();
  for (const e of entries) {
    if (e.kind === "student-event") t.observe(e.name, e.data, e.seq);
    else if (e.kind === "session") t.observeSession?.(e.seq);
  }
  return t.openSeq !== null;
}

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
  // Plan 018, FS1 (only with signs=1 and a family: features/flood-statement.ts `bySibling`): poses `id` through a
  // sibling on a sign with `supportSeq`; resolves with the posing, or null when nothing was posed. Present, EVERY card
  // posing of this external but a revisit goes through it.
  poseBySibling?(id: string, supportSeq: number): Promise<{ readonly statementId: string; readonly posedSeq: number } | null>;
  // Plan 018, FT2 (only with triads=1 and a family): why triad `triad` may not be put up now, or null; and putting it up
  // with the rule's support (resolves true once the signs are up, false when nothing was shown).
  // Plan 018, SC1: `rules` (the situations' D8) lets a triad come up at a pause past the peak, as a card may.
  triadWhyNot?(triad: string, rules?: FloodRulePoseRules): string | null;
  poseTriad?(triad: string, supportSeq: number, rules?: FloodRulePoseRules): Promise<boolean>;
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
  // Plan 018, FT2: the triad of a pose:triad pick (the situations' R-triad).
  readonly triad?: string;
}

export type FloodRuleResult =
  | { readonly ok: true; readonly form: "intent"; readonly statementId: string; readonly supportSeq: number; readonly posedSeq: number; readonly pick: MenuPick }
  // Plan 018, L2: a ladder episode started (its first support's seq).
  | { readonly ok: true; readonly form: "ladder"; readonly target: FloodLadderTargetId; readonly episode: number; readonly rung: LadderRung; readonly supportSeq: number | null; readonly pick: MenuPick }
  | { readonly ok: true; readonly form: "actions"; readonly dispatched: number; readonly pick: MenuPick }
  // Plan 018, FS1: a card posing set going through a sibling (its posing is appended once the sign is up).
  | { readonly ok: true; readonly form: "sign"; readonly statementId: string; readonly supportSeq: number; readonly pick: MenuPick }
  // Plan 018, FT2: a triad set going (the posing is appended at the student's pick).
  | { readonly ok: true; readonly form: "triad"; readonly triad: string; readonly statementId: string; readonly supportSeq: number; readonly pick: MenuPick }
  | { readonly ok: false; readonly code: string; readonly reason: string };

// Plan 018, S2: the card moves of the situations table.
// Plan 018, FS1: and pose:sibling-sign (D7's R-card where a sign can be posed: signs=1 with a family).
export const FLOOD_RULE_CARD_MOVES: readonly string[] = [FLOOD_POSING_MOVE_ID, "revisit-stance", "suggest-comparison", FLOOD_SIGN_MOVE.id];

// Plan 018, FS1: a moves table with MOVES' `pose:sibling-sign` row replaced, in place, by contracts' FLOOD_SIGN_MOVE
// (its flood row; same index, so a menu's order is unchanged). Every other row is the same object.
export function withFloodSignMove(moves: readonly MoveEntry[]): MoveEntry[] {
  return moves.map((m) => (m.id === FLOOD_SIGN_MOVE.id ? FLOOD_SIGN_MOVE : m));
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
  // Plan 019, unit F5: the page now, when it changes with the record (the open page's view page of the map in view,
  // features/open-statements.ts). Absent: `page`, as before.
  readonly pageOf?: () => string;
  // The flood adapter's vocabulary: the anchors, regions and series an action may name.
  readonly vocabulary: SimVocabulary;
  // The page switches known (G10 MenuOptions.switches).
  readonly switches?: Partial<Readonly<Record<PageSwitch, boolean>>>;
  // The card; absent (no `statements=1`), every posing is refused.
  readonly poser?: FloodPoser;
  // Plan 018, S2: D8 for the situations' cards (default: not set, any open run holds a card).
  readonly rules?: FloodRulePoseRules;
  // Plan 018, L2: the wordless flood ladder (features/engine.ts: only with flood-ladder=1). Absent: no ladder.
  readonly ladder?: FloodLadderPorts;
}

// Plan 018, L2: what the flood ladder needs from the page (the record's clock, a timer, the record's assist hook).
export interface FloodLadderPorts {
  now(): number;
  schedule(fn: () => void, ms: number): () => void;
  // The record's assist hook (features/actions.ts bindAssist). Given the ladder's `assist` once, at creation.
  bindAssist?(hook: (subject: LadderSubject) => AssistanceStamp): void;
}

// Plan 018, L2: the ladder moves (contracts FLOOD_LADDER_MOVES), by id.
export const FLOOD_LADDER_MOVE_IDS: readonly string[] = FLOOD_LADDER_MOVES.map((m) => m.id);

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
    }
  // Plan 018, L2: a ladder episode started on a flood ladder target.
  | { readonly ok: true; readonly form: "ladder"; readonly target: FloodLadderTargetId; readonly episode: number; readonly rung: LadderRung; readonly supportSeq: number | null; readonly pick: MenuPick };

export interface FloodExternal {
  // The flood snapshot with the claims part (menus for the named claims), plain JSON.
  snapshot(menusFor?: readonly string[]): FloodSnapshot;
  // Never throws. Settles when the proposal's fate is in the record.
  propose(input: unknown): Promise<FloodProposalResult>;
  // Plan 018, unit SC1 (G1-13): as `propose`, except that a proposal stopped only by the quiet interval (a ladder start
  // refused `quiet-interval`, with flood-ladder=1; nothing else on flood has a quiet interval) is held: nothing is
  // recorded, and the proposer hands it again at `until` (propose.ts ProposalHeld).
  proposeOrHold(input: unknown): Promise<FloodProposalResult | ProposalHeld>;
  // Plan 018, S2: a rule's proposal from the situations table. Never throws; synchronous.
  carryRule(input: { readonly pick: MenuPick; readonly intent?: unknown; readonly actions?: readonly unknown[] }, meta: FloodRuleMeta): FloodRuleResult;
  // Plan 018, L2: the flood ladder's state (plain JSON), or null without the option `ladder`.
  ladder(): ReturnType<Ladder<FloodLadderTargetId>["state"]> | null;
  // Stops watching the record for answers (and disposes of the ladder).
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
  const { record } = opts;
  // Plan 019, unit F5: the page now (the open view's page of the map in view, with `pageOf`); else the page, as before.
  const pageNow = (): string => opts.pageOf?.() ?? opts.page;
  const validator = createValidator(opts.vocabulary);
  const claimsInput = (menusFor: readonly string[]) => ({
    map: FLOOD_CLAIM_MAP,
    paths: FLOOD_CLAIM_PATHS,
    floodProposals: true,
    menusFor,
    ...(opts.switches ? { switches: opts.switches } : {}),
  });
  const snapshot = (menusFor: readonly string[] = []): FloodSnapshot => buildFloodSnapshot(record.entries(), pageNow(), claimsInput(menusFor));
  // The claims part a pick is held to: taken now, with the picked claim's menu.
  const partForPick = (pick: unknown): ClaimsSnapshot => {
    const claim = isPlain(pick) && typeof pick.claim === "string" && FLOOD_CLAIM_MAP.claims.some((c) => c.id === pick.claim) ? [pick.claim] : [];
    return buildFloodSnapshot(record.entries(), pageNow(), claimsInput(claim)).claims!;
  };

  const refuse = (input: unknown, code: ProposalRejection, reason: string, form: "intent" | "actions" | null, stage: "proposal" | "statement" = "proposal"): FloodProposalResult => {
    const full = reason.startsWith(`${code}: `) ? reason : `${code}: ${reason}`;
    record.append({ kind: "action-rejected", source: "model", action: { proposal: recordable(input) }, code: PROPOSAL_REJECTIONS[code], reason: full });
    return { ok: false, form, stage, code, reason: full };
  };

  // Supports awaiting their uptake: support seq -> the posing's seq.
  const open = new Map<number, number>();
  // Plan 018, FT2: a triad's support awaiting the student's pick (its posing), by support seq. SC1: the value says
  // whether it was put up at a pause past the peak (D8); then the pause does not supersede it, a resume does.
  const triadOpen = new Map<number, boolean>();
  const uptake = (supportSeq: number, outcome: "taken" | "superseded") => {
    open.delete(supportSeq);
    triadOpen.delete(supportSeq);
    record.append({ kind: "uptake", supportSeq, outcome });
  };
  const unsubscribeTriads = record.subscribe((e) => {
    if (triadOpen.size === 0) return;
    if (e.kind === "rung") {
      for (const s of [...triadOpen.keys()]) uptake(s, "superseded");
      return;
    }
    if (e.kind === "statement" && e.response === null) {
      // Plan 020, unit PW1: a counterclaim's posing in the "Prove me wrong" card supersedes no triad.
      if (isProvePosing(record.entries(), e)) return;
      for (const s of [...triadOpen.keys()]) {
        if (e.supportSeq === s) {
          triadOpen.delete(s);
          open.set(s, e.seq);
        } else uptake(s, "superseded");
      }
      return;
    }
    // The signs come down at the next Start when nothing was picked (statement-family.ts).
    // Plan 018, SC1: one put up at a pause past the peak is not superseded while that pause lasts (statement-family.ts).
    if (e.kind === "student-event" && runIsOpen(record.entries())) {
      const paused = [...triadOpen.values()].some((v) => v) && floodPausedPastPeak(record.entries());
      for (const [s, atPause] of [...triadOpen]) if (!(atPause && paused)) uptake(s, "superseded");
    }
  });
  const unsubscribe = record.subscribe((e) => {
    if (open.size === 0) return;
    if (e.kind === "rung") {
      for (const s of [...open.keys()]) uptake(s, "superseded");
      return;
    }
    if (e.kind !== "statement") return;
    // Plan 020, unit PW1: a counterclaim put in the "Prove me wrong" card sits beside the card; it supersedes nothing.
    if (e.response === null && isProvePosing(record.entries(), e)) return;
    for (const [s, posedSeq] of [...open]) {
      if (e.response !== null && e.posedSeq === posedSeq) uptake(s, "taken");
      else if (e.response === null && e.seq !== posedSeq) uptake(s, "superseded");
    }
  });

  // ---- Plan 018, L2: the wordless flood ladder (only with `ladder`; see the header).
  const lp = opts.ladder;
  const ladder: Ladder<FloodLadderTargetId> | null = lp
    ? createLadder<FloodLadderTargetId>({
        dispatch: (request) => opts.dispatch(request),
        append: (d) => record.append(d),
        subscribe: (l) => record.subscribe(l),
        now: () => lp.now(),
        schedule: (fn, ms) => lp.schedule(fn, ms),
        history: record.entries(),
        targets: FLOOD_LADDER_TARGET_TABLE,
        runLifecycle: floodRunLifecycle,
      })
    : null;
  if (ladder !== null && lp?.bindAssist) lp.bindAssist((subject) => ladder.assist(subject));
  // The moves a pick is checked against when the ladder is on (the ladder's rows appended; without it, unchanged).
  const LADDER_PROPOSAL_MOVES = [...MOVES, ...FLOOD_LADDER_MOVES];
  const isLadderPick = (pick: unknown): boolean => ladder !== null && isPlain(pick) && typeof pick.move === "string" && FLOOD_LADDER_MOVE_IDS.includes(pick.move);

  // After an episode that showed something has ended, and none is open, Hazbot goes home (plan 004 amendment 40).
  // Read at the episode's own last entry (its phase is "ended" while its uptake is appended) or at any later one.
  let homedFor: number | null = null;
  const goHomeIfDue = () => {
    if (ladder === null) return;
    const st = ladder.state();
    const ended = st.open !== null ? (st.open.phase === "ended" ? st.open : null) : st.last;
    if (ended === null || ended.id === homedFor) return;
    homedFor = ended.id;
    if (ended.highestRealised !== null && ended.highestRealised >= 1) opts.dispatch({ source: ended.source, action: { type: "goHome" } });
  };
  // A ring a pointing proposal was given (e6), cleared at the student's next act, a page change, or LADDER_WAIT_MS[2].
  let ring: { readonly source: "model" | "rules"; readonly cancel: () => void } | null = null;
  const clearRing = () => {
    if (ring === null) return;
    const r = ring;
    ring = null;
    r.cancel();
    opts.dispatch({ source: r.source, action: { type: "clearPulse" } });
  };
  const studentActed = (e: EvidenceEntry): boolean =>
    e.kind === "rung" || e.kind === "thinking" || (e.kind === "student-event" && e.actor === "student") || (e.kind === "statement" && e.response !== null);
  const unsubscribeLadder =
    ladder === null
      ? () => {}
      : record.subscribe((e) => {
          if (ring !== null && studentActed(e)) clearRing();
          goHomeIfDue();
        });
  // The proposal's actions with a pulse after every pointAt at an anchor that carries none (only with the ladder on).
  const ringed = (actions: readonly Action[]): readonly Action[] => {
    if (ladder === null) return actions;
    const out = [...actions];
    for (const a of actions) {
      if (a.type !== "pointAt" || a.target.kind !== "anchor") continue;
      const id = a.target.id;
      if (!out.some((x) => x.type === "pulse" && x.anchor === id)) out.push({ type: "pulse", anchor: id });
    }
    return out;
  };
  const armRing = (before: readonly Action[], after: readonly Action[], source: "model" | "rules") => {
    if (ladder === null || lp === undefined || after.length === before.length) return;
    ring?.cancel();
    ring = { source, cancel: lp.schedule(() => clearRing(), LADDER_WAIT_MS[2]) };
  };

  // A pick of a ladder move, already held to the menu: the intent, then the ladder's start.
  function startLadder(
    input: { readonly intent?: unknown; readonly actions?: unknown; readonly words?: unknown },
    pick: MenuPick,
    source: "model" | "rules",
    decisionKey: string | null,
    // Plan 018 SC1 (G1-13): a quiet-interval refusal is held (nothing recorded) instead of refused.
    hold = false,
  ): { ok: true; target: FloodLadderTargetId; episode: number; rung: LadderRung; supportSeq: number | null } | { ok: false; code: string; reason: string; stage: "proposal" | "ladder" } | ProposalHeld {
    const reject = (code: string, reason: string, stage: "proposal" | "ladder") => {
      record.append({
        kind: "action-rejected",
        source,
        action: { proposal: recordable(input), ...(decisionKey !== null ? { decisionKey } : {}) },
        code: stage === "ladder" ? "refused" : PROPOSAL_REJECTIONS["invalid-intent"],
        reason,
      });
      return { ok: false as const, code, reason, stage };
    };
    const target = pick.move.slice("ladder:".length);
    const i = input.intent;
    if (input.actions !== undefined || !isPlain(i)) return reject("invalid-intent", `invalid-intent: ${pick.move} is an intent {name, target, rung} on ${target}`, "proposal");
    const bad = Object.keys(i).filter((k) => !INTENT_KEYS.has(k));
    if (bad.length > 0) return reject("invalid-intent", `invalid-intent: intent has unknown key(s): ${bad.map(shown).join(", ")}`, "proposal");
    if (input.words !== undefined) return reject("invalid-intent", "invalid-intent: the flood ladder is wordless; a proposal may not carry words for it", "proposal");
    if (!isFloodLadderTarget(target) || i.target !== target) return reject("invalid-intent", `invalid-intent: ${pick.move} is an intent on ${target}, not on ${shown(i.target)}`, "proposal");
    if (typeof i.name !== "string" || !(INTENT_NAMES as readonly string[]).includes(i.name)) return reject("invalid-intent", `invalid-intent: no such intent ${shown(i.name)}`, "proposal");
    if (i.rung !== 1 && i.rung !== 2 && i.rung !== 3) return reject("invalid-intent", `invalid-intent: the flood ladder starts at rung 1, 2 or 3 (wordless), not ${shown(i.rung)}`, "proposal");
    const started = ladder!.start(
      { name: i.name as IntentName, target, rung: i.rung },
      { fade: true, ceiling: FLOOD_LADDER_CEILING, source, ...(decisionKey !== null ? { decisionKey } : {}) },
    );
    if (!started.ok && hold && started.reason === "quiet-interval" && started.until !== undefined) {
      return { ok: false, held: true, until: started.until, form: "intent", stage: "ladder", code: "quiet-interval", reason: `held: ladder ${started.reason}: ${started.detail}` };
    }
    if (!started.ok) return reject(started.reason, `ladder ${started.reason}: ${started.detail}`, "ladder");
    const st = ladder!.state();
    const ep = st.open !== null && st.open.id === started.episode ? st.open : st.last !== null && st.last.id === started.episode ? st.last : null;
    return { ok: true, target, episode: started.episode, rung: started.rung, supportSeq: ep?.supportSeqs[0] ?? null };
  }

  function ladderProposal(input: Record<string, unknown>, hold = false): FloodProposalResult | ProposalHeld {
    const entries = record.entries();
    const raw = input.pick as Record<string, unknown>;
    const claim = typeof raw.claim === "string" && FLOOD_CLAIM_MAP.claims.some((c) => c.id === raw.claim) ? [raw.claim] : [];
    const part = buildFloodSnapshot(entries, pageNow(), { ...claimsInput(claim), moves: LADDER_PROPOSAL_MOVES }).claims!;
    const checked = checkPick(part, input.pick, carriedOf(input as { intent?: unknown; actions?: readonly unknown[] }), LADDER_PROPOSAL_MOVES, "proposal");
    if (!checked.ok) return refuse(input, checked.code, checked.reason, input.intent !== undefined ? "intent" : input.actions !== undefined ? "actions" : null);
    const r = startLadder(input, checked.pick, "model", null, hold);
    if (!r.ok) return "held" in r ? r : { ok: false, form: "intent", stage: r.stage, code: r.code, reason: r.reason };
    return { ok: true, form: "ladder", target: r.target, episode: r.episode, rung: r.rung, supportSeq: r.supportSeq, pick: checked.pick };
  }

  async function posing(input: Record<string, unknown>, pick: MenuPick): Promise<FloodProposalResult> {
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
    // Plan 018, FS1: through a sibling (signs=1 with a family); the support's presenter is the sibling (plan 007 T6).
    const bySibling = opts.poser!.poseBySibling;
    const support = record.append({ kind: "support", intent: name, target: id, ladderRung: FLOOD_POSING_RUNG, source: "model", presenter: bySibling ? "sibling" : "activity" });
    const posed = bySibling ? await bySibling(id, support.seq) : opts.poser!.pose(id, support.seq);
    if (posed === null) {
      uptake(support.seq, "superseded");
      return { ok: false, form: "intent", stage: "statement", code: "statement-refused", reason: "statement-refused: the card did not pose it" };
    }
    open.set(support.seq, posed.posedSeq);
    return { ok: true, form: "intent", statementId: id, supportSeq: support.seq, posedSeq: posed.posedSeq, rung: FLOOD_POSING_RUNG, pick };
  }

  async function proposeUnsafe(input: unknown, hold = false): Promise<FloodProposalResult | ProposalHeld> {
    if (!isPlain(input)) return refuse(input, "not-an-object", `a proposal must be an object, got ${shown(input)}`, null);
    if (input.pick === undefined) return refuse(input, "invalid-pick", "a flood proposal must carry pick {claim, move}", null);
    const extra = Object.keys(input).filter((k) => !KEYS.has(k));
    if (extra.length > 0) return refuse(input, "unknown-key", `unknown key(s): ${extra.map(shown).join(", ")}`, null);
    // Plan 018, L2: a ladder move, only with the ladder on (without it, the move is in no moves table: refused below).
    if (isLadderPick(input.pick)) return ladderProposal(input, hold);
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
    // Plan 018, L2: with the ladder on, every pointing move rings (e6).
    const acts = ringed(v.actions);
    armRing(v.actions, acts, "model");
    return (await dispatchActions(acts, opts, { pick: picked })) as FloodProposalResult;
  }

  // ---- Plan 018, S2: the situations table's path.
  // Plan 018, L2: with the ladder on, the ladder's rows too (and the parts are built with that moves table).
  // Plan 018, FS1: with a sibling poser, MOVES' pose:sibling-sign row is replaced by its flood row (and the parts are
  // built with that moves table); without one, unchanged.
  const signs = opts.poser?.poseBySibling !== undefined;
  const BASE_MOVES = signs ? withFloodSignMove(MOVES) : MOVES;
  const RULE_MOVES = ladder !== null ? [...BASE_MOVES, ...FLOOD_RULE_MOVES, ...FLOOD_LADDER_MOVES] : [...BASE_MOVES, ...FLOOD_RULE_MOVES];
  const ruleInput = (menusFor: readonly string[]) => ({ ...claimsInput(menusFor), floodRules: true, ...(ladder !== null || signs ? { moves: RULE_MOVES } : {}) });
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
    const page = pageNow();
    const part = buildFloodSnapshot(entries, page, ruleInput(claim)).claims!;
    const carried = carriedOf(input);
    const checked: PickCheck =
      meta.check === "moment" && meta.moment !== null
        ? checkMomentPick(part, pick, carried, meta.moment, buildMomentMenus(entries, page, claim, ruleInput(claim)), RULE_MOVES, "rule")
        : checkPick(part, pick, carried, RULE_MOVES, "rule");
    if (!checked.ok) return refuseRule(input, meta, checked.code, checked.reason);
    // Plan 018, L2: a ladder move (only reachable with the ladder on: the move is in RULE_MOVES only then).
    if (isLadderPick(pick)) {
      const r = startLadder(input, pick, "rules", meta.decisionKey);
      if (!r.ok) return { ok: false, code: r.code, reason: r.reason };
      return { ok: true, form: "ladder", target: r.target, episode: r.episode, rung: r.rung, supportSeq: r.supportSeq, pick };
    }
    // Plan 018, FT2: a family dispute (see the header).
    if (pick.move === POSE_TRIAD_MOVE.id) {
      const id = pick.claim as FloodIdeaTargetId;
      const name = floodPosingIntent(id);
      const i = input.intent;
      const triad = meta.triad;
      if (name === null) return refuseRule(input, meta, "invalid-intent", `${shown(id)} is not an approved flood statement`);
      if (!isPlain(i) || i.name !== name || i.rung !== FLOOD_POSING_RUNG || i.target !== id) return refuseRule(input, meta, "invalid-intent", `${id} is posed with intent {name: ${name}, target: ${id}, rung: ${FLOOD_POSING_RUNG}}`);
      if (triad === undefined || !FLOOD_TRIADS.some((t) => t.id === triad && t.target === id)) return refuseRule(input, meta, "invalid-intent", `pose:triad for ${id} names no triad whose target it is (${shown(triad)})`);
      const p = opts.poser;
      if (!p || !p.poseTriad || !p.triadWhyNot) return refuseRule(input, meta, "statement-refused", "statement-refused: the page has no triad poser (triads=1 with family= is off)");
      // Plan 018, SC1: the situations' D8 (a pause past the peak), as for a card.
      const triadRules = opts.rules?.pausedPastPeak === true ? { pausedPastPeak: true } : undefined;
      const problem = p.triadWhyNot(triad, triadRules);
      if (problem !== null) return refuseRule(input, meta, "statement-refused", `statement-refused: ${problem}`);
      const support = record.append({ kind: "support", intent: name, target: id, ladderRung: FLOOD_POSING_RUNG, source: "rules", presenter: "sibling", decisionKey: meta.decisionKey });
      triadOpen.set(support.seq, triadRules !== undefined);
      void p.poseTriad(triad, support.seq, triadRules).then(
        (ok) => {
          if (!ok && triadOpen.has(support.seq)) uptake(support.seq, "superseded");
        },
        () => {
          if (triadOpen.has(support.seq)) uptake(support.seq, "superseded");
        },
      );
      return { ok: true, form: "triad", triad, statementId: id, supportSeq: support.seq, pick };
    }
    if (FLOOD_RULE_CARD_MOVES.includes(pick.move)) {
      const id = pick.claim as FloodIdeaTargetId;
      const name = floodPosingIntent(id);
      const i = input.intent;
      if (name === null) return refuseRule(input, meta, "invalid-intent", `${shown(id)} is not an approved flood statement`);
      if (!isPlain(i) || i.name !== name || i.rung !== FLOOD_POSING_RUNG || i.target !== id) return refuseRule(input, meta, "invalid-intent", `${id} is posed with intent {name: ${name}, target: ${id}, rung: ${FLOOD_POSING_RUNG}}`);
      const revisit = pick.move === "revisit-stance";
      const rules = opts.rules ?? { pausedPastPeak: false };
      // Plan 018, FS1: every card move but a revisit goes through a sibling when the page has one (signs=1 with a
      // family); its rules have no D8 pause allowance (nothing is posed while a run is open, as wildfire's family).
      const bySibling = !revisit ? opts.poser?.poseBySibling : undefined;
      if (pick.move === FLOOD_SIGN_MOVE.id && bySibling === undefined) return refuseRule(input, meta, "statement-refused", "statement-refused: the page has no sibling poser (signs=1 with family= is off)");
      if (bySibling !== undefined) {
        const problem = opts.poser!.whyNot(id);
        if (problem !== null) return refuseRule(input, meta, "statement-refused", `statement-refused: ${problem}`);
        const support = record.append({ kind: "support", intent: name, target: id, ladderRung: FLOOD_POSING_RUNG, source: "rules", presenter: "sibling", decisionKey: meta.decisionKey });
        void bySibling(id, support.seq).then(
          (posed) => (posed === null ? uptake(support.seq, "superseded") : open.set(support.seq, posed.posedSeq)),
          () => uptake(support.seq, "superseded"),
        );
        return { ok: true, form: "sign", statementId: id, supportSeq: support.seq, pick };
      }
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
    // Plan 018, L2: with the ladder on, every pointing move rings (e6).
    const acts = ringed(v.actions);
    armRing(v.actions, acts, "rules");
    for (const action of acts) opts.dispatch({ source: "rules", action });
    return { ok: true, form: "actions", dispatched: acts.length, pick };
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
        return (await proposeUnsafe(input)) as FloodProposalResult;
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
    ladder: () => (ladder === null ? null : (JSON.parse(JSON.stringify(ladder.state())) as ReturnType<Ladder<FloodLadderTargetId>["state"]>)),
    dispose() {
      unsubscribe();
      unsubscribeTriads();
      unsubscribeLadder();
      ring?.cancel();
      ring = null;
      ladder?.dispose();
    },
  };
}
