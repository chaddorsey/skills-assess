// Plan 024, unit CM1 (docs/plans/2026-12-09-024-feat-change-my-mind-replaces-prove-plan.md; docs/completion/024-CM1.md):
// "Change my mind" replaces the "Prove me wrong" card's presentation of a counterclaim. The owner, 2026-12-09, verbatim:
// "This functionality should be swapped in for the Prove Me Wrong statements and machinery -- we would like to build out
// additional functions to accompany this, including chat features and run connection that may start as basic claim
// affordances but should be expected to be model-connected shortly."
//
// Behind `cmm=1` (features/cmm-switch.ts), flood only (CM-D11), in no defaults profile (CM2 swaps it in). With cmm=1 the
// PW1 card is not mounted (main.ts, `counterclaimFrame`); with prove=1 and no cmm=1 the page is exactly as before.
//
// WHAT TRIGGERS A SESSION (CM-D1): unchanged. The situations table's row R-prove (flood-situations.ts FLOOD_PROVE_ROW),
// its counterable set, its seen-enough trigger, its budget and timing; this module is the presenter the chooser carries
// a delivered counterclaim out through (`poseable`, `present`, as the PW1 card is). The debug handle
// `window.__hazbot.cmm.pose(id)` poses one directly.
//
// A SESSION:
//  1. The record's mark, PW1's, unchanged: the ask rung's `support` (decision key "R-prove:<seq>:<claim>"), then an
//     ordinary page posing naming it (presenter "activity", the statement's approved words).
//  2. A family sibling (CM-D3: the first of chick, crocodile, rabbit on the page that did not hold the last table) sets
//     up its table through the existing action `changeMyMind { presenter: "sibling", sibling, idea: <the claim>, text:
//     <its approved sign words, signWordsFor>, entrance: "walkOn" }`, dispatched as source rules (a model cannot
//     dispatch it). The table stands where the simulation's layout says (CM-D9, `familyTable`; flood: left of its graph
//     panel). Only one session at a time.
//  3. When the table is set, the "Change my mind" panel opens at the bottom right (where the PW1 card stood, CM-D4): the
//     claim as the sign shows it; the conversation, the sibling's turns as chat bubbles attributed to it and the
//     student's own; the student's turn: free text ("Your reason") and saved runs attached as evidence (PW1's
//     attachment: the shelf's completed runs, cited by run number), sent with "Send"; and "Close".
//  4. The sibling's turns come from the closed menu (CM-D5) through the port `CmmResponder` (CM-D6,
//     engine/external/cmm-responder.ts; today the rule responder, CM-D7). Each move is checked (`cmmMoveProblem`) and
//     recorded before its words show. Its words are the move's row W-CM-move-<move>.
//  5. Ending (CM-D10): Close ends it at any time (the sibling packs up and leaves: familyLeave packs the table first).
//     After `concede` the sibling reacts (siblingReact, react-positive), packs up and leaves. One session per
//     counterclaim per visit.
//
// RELOAD (plan 024, unit CM2; the owner's round-4 answer CM-reload: "Brings the table and chat back"): on load, the
// session the record shows still open on this page visit (`cmmRestorable`) is brought back: its sibling's table set up
// in place (the family's `restoreTable`: the routine's `inPlace` form, NOT through the gate) and the panel reopened with
// every earlier turn. Nothing is written to the record until the student acts (no opening move is asked for again).
//
// MODEL WORDS (CM2; round 4, CM-Q3): a responder's reply may carry its own words (`{ move, text }`); they are shown as
// the sibling's bubble as given and kept verbatim in the turn's `said`, with no check of their content. A move alone
// shows its approved row, as before. The table's sign still shows the claim's approved sign words.
//
// THE RECORD (CM-D8): every turn is a `cmm-turn` entry (contracts evidence.ts CmmTurnEntry; evidence/cmm.ts). When the
// session ends with a run cited in it, the stance is also written in PW1's answer shape: ONE statement answer, a
// `disagree` citing the cited runs (in order, at most two), prompted-content with the support; then ONE `rationale`
// ("Your reason") holding the student's words when there are any (each turn's, in order, a blank line between); then
// the support's `uptake` "taken". A session closed with no run cited writes no answer (as PW1's Close).
//
// WORDS: the panel's and the moves' rows W-CM-* are drafts (CM-Q1), shown only with drafts=1 and marked; while any may
// not be shown the session is refused (`window.__hazbot.cmmRefused`) and no counterclaim is presented. Reused approved
// words come from their own tables (prove.ts PROVE_REUSED_WORDS, W-PW-evidence-heading).
// (Since plan 024 AP4 every W-CM row is APPROVED, contracts scaffold-wording-change-my-mind.ts.)
//
// PLAN 031 UNIT M (M1; the owner, 2026-12-15, verbatim: "1) Yes -- build for wildfire and evo, but not for Lab";
// docs/completion/031-M.md): the session reads its FAMILY (`CmmFamily`, `cmmFamilyOf`) instead of flood's tables: the
// approved statement table and sign wordings, the counterable claims of a page and their counterparts, the posing rules,
// the run lifecycle, how a cited run is read, and the rule responder over those counterparts. Flood's family is flood's
// own functions, exactly as before (FLOOD_STATEMENTS, floodCounterable, proveProblem, cmmRunReadings, CMM_RULE_RESPONDER).
// Wildfire's and Evolution Readiness's family is engine/external/counterclaims.ts over the curriculum's members and the
// simulation's counterclaim port (sims/counterclaim-ports.ts: its arc reader). The Lab has no port and is refused. Every
// word shown is a row already approved: the counterclaim is an approved statement in its approved sign words, and the
// panel's and moves' words are the approved W-CM rows and PROVE_REUSED_WORDS. Was (plan 024 CM-D11): flood only.
import {
  CHANGE_MY_MIND_WORDS,
  CMM_TEXT_MAX_CHARS,
  FLOOD_SIGN_WORDINGS,
  FLOOD_STATEMENTS,
  SIBLINGS,
  type ActionRequest,
  type ClaimMap,
  type SimRunLifecycle,
  type TriadRow,
  type CmmMove,
  type CmmTurnEntry,
  type EvidenceDraft,
  type EvidenceEntry,
  type EvidenceRef,
  type ScaffoldWordRow,
  type SiblingId,
  type StatementPosedEntry,
} from "@hazbot/contracts";
import type { FeatureContext } from "../main";
import type { EvidenceRecord } from "../evidence/record";
import { shelf } from "../evidence/saved";
import { deriveRunCores } from "../evidence/runs";
import { PROVE_KEY_PREFIX, isProvePosing } from "../evidence/prove";
import { curriculumFor, resolveSim } from "../curricula/index";
import { counterclaimPortOf, type CounterclaimPort } from "../sims/counterclaim-ports";
import { itemTitle, type TitleContext } from "./attach-control";
import { cmmOn } from "./cmm-switch";
import {
  CMM_MAX_REPLY_MOVES,
  CMM_RULE_RESPONDER,
  cmmMoveProblem,
  cmmReplyParts,
  cmmRuleResponderFor,
  cmmRunReadings,
  cmmRunShows,
  counterclaimsOf,
  floodCounterable,
  floodCounterpart,
  floodPosingIntent,
  FLOOD_POSING_RUNG,
  type CmmResponder,
  type CmmRunReading,
  type CmmSnapshot,
  type FloodProvePresenter,
} from "./engine";
import { floodPoseProblem, floodStatementsOn } from "./flood-statement";
import { PROVE_REUSED_WORDS, proveProblem, provePickable, proveRefs, proveSaveDrafts, proveWording } from "./prove";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { shownAs } from "./scaffold-words";
import { MAX_CITED_RUNS, posingDraft, rationaleDraft } from "./statement";
import { signWordsFor } from "./statement-family";
import { statementCurriculum } from "./statement-mount";

export { CMM_PARAM, cmmOn, counterclaimFrame } from "./cmm-switch";

// ---- Plan 031 unit M (M1): the family a session reads ----------------------------------------------------------------

type FactsPage = (runPage: string) => { readonly entries: readonly EvidenceEntry[]; readonly page: string };

export interface CmmFamily {
  // "flood" (flood's own tables and seen-enough moments) or "port" (a counterclaim port: wildfire, Evolution Readiness).
  readonly kind: "flood" | "port";
  readonly table: readonly { readonly id: string; readonly words: string; readonly pages: readonly string[] }[];
  readonly signWordings: Readonly<Record<string, string>>;
  counterable(page: string): string[];
  counterparts(id: string): readonly string[];
  // Why counterclaim `id` may not be posed on `page` now (not a counterclaim of the page; the page's posing rules: a run
  // in progress, no run completed yet), or null.
  poseProblem(entries: readonly EvidenceEntry[], id: unknown, page: string): string | null;
  posingIntent(id: string): "rival" | "compare" | null;
  readonly lifecycle: SimRunLifecycle;
  // Each cited run read (the responder's snapshot): its run, page, set-up and the statements it bears on (`moments`).
  readings(entries: readonly EvidenceEntry[], refs: readonly EvidenceRef[], factsPage?: FactsPage): CmmRunReading[];
  readonly responder: CmmResponder;
  // Whether the page needs statements=1 (the posing rules are the statement card's): flood's and Evolution Readiness's
  // card; not wildfire's, whose card is the engine's.
  readonly needsStatementsSwitch: boolean;
}

const floodCounterparts = (id: string): readonly string[] => {
  const cp = floodCounterpart(id);
  return cp === null ? [] : [cp];
};

// Flood's family: flood's own functions, exactly as the session read them before plan 031 M.
export const FLOOD_CMM_FAMILY: CmmFamily = {
  kind: "flood",
  table: FLOOD_STATEMENTS,
  signWordings: FLOOD_SIGN_WORDINGS,
  counterable: (page) => floodCounterable(page),
  counterparts: floodCounterparts,
  poseProblem: (entries, id, page) => proveProblem(entries, id, page),
  posingIntent: (id) => floodPosingIntent(id),
  lifecycle: floodRunLifecycle,
  readings: (entries, refs, factsPage) => cmmRunReadings(entries, refs, factsPage),
  responder: CMM_RULE_RESPONDER,
  needsStatementsSwitch: true,
};

// A family read through a counterclaim port (wildfire, Evolution Readiness): the curriculum's members, the port's reader.
export function portCmmFamily(
  m: {
    readonly table: readonly { readonly id: string; readonly words: string; readonly pages: readonly string[] }[];
    readonly signWordings?: Readonly<Record<string, string>>;
    readonly map: Pick<ClaimMap, "claims">;
    readonly triads?: readonly TriadRow[];
  },
  port: CounterclaimPort,
  lifecycle: SimRunLifecycle,
  needsStatementsSwitch: boolean,
): CmmFamily {
  const cc = counterclaimsOf({ table: m.table, map: m.map, ...(m.triads !== undefined ? { triads: m.triads } : {}), reads: (id, page) => port.reads(id, page) });
  const runOpen = (entries: readonly EvidenceEntry[]): boolean => {
    const t = lifecycle.create();
    for (const e of entries) {
      if (e.kind === "session") t.observeSession?.(e.seq);
      else if (e.kind === "student-event" && (e as { frame?: unknown }).frame === undefined) t.observe(e.name, e.data, e.seq);
    }
    return t.openSeq !== null;
  };
  return {
    kind: "port",
    table: m.table,
    signWordings: m.signWordings ?? {},
    counterable: (page) => cc.counterable(page),
    counterparts: (id) => cc.counterparts(id),
    poseProblem: (entries, id, page) => {
      if (typeof id !== "string" || !cc.counterable(page).includes(id)) return `${String(id)} is not a counterclaim of this page (${page})`;
      return floodPoseProblem(entries, id, page, { beforeFirstRun: false }, { table: m.table, runOpen, runLifecycle: lifecycle });
    },
    // Every counterclaim is false in the model (engine/external/counterclaims.ts), so it is posed as a rival.
    posingIntent: (id) => (m.table.some((s) => s.id === id) ? "rival" : null),
    lifecycle,
    readings: (entries, refs) => {
      const runs = deriveRunCores(entries, lifecycle);
      return refs.map((ref): CmmRunReading => {
        const found = ref.kind === "run" ? runs.find((r) => r.core.run === ref.run) : undefined;
        if (found === undefined) return { ref, run: null, startedSeq: null, page: null, setup: null, moments: [] };
        const page = found.core.rung;
        const moments = page === null ? [] : [...port.reader(entries, page, found.core.startedSeq).shown].sort();
        return { ref, run: found.core.run, startedSeq: found.core.startedSeq, page, setup: found.start.kind === "student-event" ? found.start.data : null, moments };
      });
    },
    responder: cmmRuleResponderFor((id) => cc.counterparts(id)),
    needsStatementsSwitch,
  };
}

// The page's family, or why there is none. Flood: its statements table is flood's. Otherwise the simulation's counterclaim
// port (sims/counterclaim-ports.ts) with the curriculum's statements and claims map and the simulation's run lifecycle.
export function cmmFamilyOf(sim: FeatureContext["sim"]): CmmFamily | { readonly refused: string } {
  if (statementCurriculum(sim)?.statements?.table === FLOOD_STATEMENTS) return FLOOD_CMM_FAMILY;
  const adapter = resolveSim(sim);
  const port = counterclaimPortOf(adapter);
  if (port === null) return { refused: `cmm=1 is refused: the simulation "${adapter?.key ?? "(none)"}" has no counterclaim port (sims/counterclaim-ports.ts: flood reads its own; wildfire and Evolution Readiness have one; the Lab has none, by the owner's word)` };
  const c = curriculumFor(sim);
  const statements = c?.statements;
  const map = c?.claims?.map as Pick<ClaimMap, "claims"> | undefined;
  if (statements === undefined || map === undefined) return { refused: "cmm=1 is refused: the curriculum has no statements or claims map" };
  if (adapter?.runLifecycle === undefined) return { refused: "cmm=1 is refused: this simulation has no run lifecycle" };
  // The engine's card (wildfire: the curriculum names the engine that poses its statements) needs no statements=1.
  const engineCard = c?.claims?.engine !== undefined;
  return portCmmFamily({ table: statements.table as CmmFamily["table"], ...(statements.signWordings !== undefined ? { signWordings: statements.signWordings } : {}), map, ...(c?.triads !== undefined ? { triads: c.triads as readonly TriadRow[] } : {}) }, port, adapter.runLifecycle, !engineCard);
}

// ---- Pure ---------------------------------------------------------------------------------------------------------------

export const CMM_WORD_IDS = [
  "W-CM-heading",
  "W-CM-move-ask-for-run",
  "W-CM-move-ask-which",
  "W-CM-move-not-yet",
  "W-CM-move-reconsider",
  "W-CM-move-concede",
  "W-CM-you",
  "W-CM-name-chick",
  "W-CM-name-crocodile",
  "W-CM-name-rabbit",
  "W-CM-send",
] as const;
export type CmmWordId = (typeof CMM_WORD_IDS)[number];
export interface CmmWord {
  readonly text: string;
  readonly draft: boolean;
}
export type CmmWords = Readonly<Record<CmmWordId, CmmWord>>;

// The words on a page with this search, or the stated reason the session is refused (a row not shown here). All or
// nothing, as "Test this" (features/claim-test.ts).
export function cmmWords(search: string, rows: readonly ScaffoldWordRow[] = CHANGE_MY_MIND_WORDS): { words: CmmWords } | { refused: string } {
  const out: Partial<Record<CmmWordId, CmmWord>> = {};
  const hidden: string[] = [];
  for (const id of CMM_WORD_IDS) {
    const r = rows.find((x) => x.id === id);
    if (!r) throw new Error(`change-my-mind: no wording row ${id}`);
    const as = shownAs(r, search);
    if (as === null || r.text === null) hidden.push(id);
    else out[id] = { text: r.text, draft: as === "draft" };
  }
  if (hidden.length > 0) return { refused: `cmm=1 is refused: the Change my mind words (${hidden.join(", ")}) are proposed, not approved (shown only with drafts=1)` };
  return { words: out as CmmWords };
}

// The word row of a move (null for "close", which says nothing: the sibling packs up).
export const cmmMoveWordId = (move: CmmMove): CmmWordId | null => (move === "close" ? null : (`W-CM-move-${move}` as CmmWordId));
export const cmmNameWordId = (sibling: SiblingId): CmmWordId => `W-CM-name-${sibling}` as CmmWordId;

// CM-D3: the sibling that poses, among the page's family: the first in the fixed order chick, crocodile, rabbit that
// did not hold the most recent table (the record's last `changeMyMind` action), or the only one there is. Null with no
// family.
export function cmmSiblingFor(entries: readonly EvidenceEntry[], family: readonly SiblingId[]): SiblingId | null {
  const order = SIBLINGS.filter((s) => family.includes(s));
  if (order.length === 0) return null;
  let last: SiblingId | null = null;
  for (const e of entries) if (e.kind === "action-dispatched" && e.action.type === "changeMyMind") last = e.action.sibling;
  return order.find((s) => s !== last) ?? order[0]!;
}

// The sign's words for a counterclaim: its approved sign words (the family's sign wordings, else the statement's words).
// Plan 031 M1: `family` (default flood's, as before).
export function cmmSignWords(claim: string, family: Pick<CmmFamily, "table" | "signWordings"> = FLOOD_CMM_FAMILY): string | null {
  const row = family.table.find((s) => s.id === claim);
  return row ? signWordsFor(row, family.signWordings) : null;
}

// Whether a session for `claim` was already posed on the current visit (since the last `rung` entry).
export function cmmHeldThisVisit(entries: readonly EvidenceEntry[], claim: string): boolean {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "rung") return false;
    if (e.kind === "statement" && e.response === null && e.statementId === claim && isProvePosing(entries, e)) return true;
  }
  return false;
}

// Plan 024, unit CM2 (CM-reload): the session a reload brings back, or null. It is the LATEST counterclaim posing
// (`isProvePosing`) of the current page visit, held by a sibling (the first `changeMyMind` action dispatched after it
// for its claim names the sibling and the table's seq), with no concession, no Close and no leave recorded:
//  - the visit: walking back from the end, a `rung` entering another page ends it (a reload's own `rung` re-enters the
//    same page and does not), and a posing on another page is skipped; the same convention as the PW1 card's
//    `restorableProve` and the main card's `restorablePosing` (prove.ts, statement.ts);
//  - open: no `cmm-turn` of the session with move `concede` (the sibling's) or `close` (the student's), no answer to
//    the posing, and no `familyLeave` naming the sibling dispatched after it.
// A posing with no `changeMyMind` dispatched after it (the PW1 card's, or a table refused) is not a session to bring
// back. Only the latest posing is looked at: one session at a time.
export function cmmRestorable(entries: readonly EvidenceEntry[], page: string): { readonly posing: StatementPosedEntry; readonly sibling: SiblingId; readonly tableSeq: number } | null {
  let posing: StatementPosedEntry | null = null;
  for (let i = entries.length - 1; i >= 0 && posing === null; i--) {
    const e = entries[i]!;
    if (e.kind === "rung" && e.enteredRung !== page) return null;
    if (e.kind === "statement" && e.response === null && isProvePosing(entries, e)) {
      if (e.rung !== page) continue;
      posing = e as StatementPosedEntry;
    }
  }
  if (posing === null) return null;
  const p = posing;
  const after = entries.filter((e) => e.seq > p.seq);
  const table = after.find((e) => e.kind === "action-dispatched" && e.action.type === "changeMyMind" && e.action.idea === p.statementId);
  if (table === undefined || table.kind !== "action-dispatched" || table.action.type !== "changeMyMind") return null;
  const sibling = table.action.sibling;
  for (const e of after) {
    if (e.kind === "cmm-turn" && e.posedSeq === p.seq && (e.move === "concede" || e.move === "close")) return null;
    if (e.kind === "statement" && e.response !== null && e.posedSeq === p.seq) return null;
    if (e.kind === "action-dispatched" && e.action.type === "familyLeave" && e.action.siblings.includes(sibling)) return null;
  }
  return { posing: p, sibling, tableSeq: table.seq };
}

// The session's turns in the record, in order.
export function cmmTurnsOf(entries: readonly EvidenceEntry[], posedSeq: number): CmmTurnEntry[] {
  return entries.filter((e): e is CmmTurnEntry => e.kind === "cmm-turn" && e.posedSeq === posedSeq);
}

// The responder's snapshot of a session, from the record.
// Plan 031 M1: `family` (default flood's, as before) reads the cited runs.
export function cmmSnapshot(entries: readonly EvidenceEntry[], posing: Pick<StatementPosedEntry, "seq" | "statementId">, page: string, factsPage?: Parameters<typeof cmmRunReadings>[2], family: Pick<CmmFamily, "readings"> = FLOOD_CMM_FAMILY): CmmSnapshot {
  return {
    claim: posing.statementId,
    page,
    turns: cmmTurnsOf(entries, posing.seq).map((t) => ({
      who: t.who === "student" ? ("student" as const) : ("sibling" as const),
      move: t.move,
      // CM2: a sibling turn's own words (`said`), when its responder wrote them.
      text: t.who === "student" ? t.text : (t.said ?? null),
      runs: t.who === "student" ? family.readings(entries, t.cited, factsPage) : [],
    })),
  };
}

// A student turn's draft: the words trimmed (null when blank; cut to CMM_TEXT_MAX_CHARS), the cited runs (at most
// MAX_CITED_RUNS); null when it says nothing.
export function cmmStudentTurnDraft(posing: Pick<StatementPosedEntry, "seq" | "statementId">, text: string, cited: readonly EvidenceRef[], move: "close" | null = null): Extract<EvidenceDraft, { kind: "cmm-turn" }> | null {
  const t = text.trim().slice(0, CMM_TEXT_MAX_CHARS).trim();
  const refs = cited.slice(0, MAX_CITED_RUNS);
  if (t === "" && refs.length === 0 && move === null) return null;
  return { kind: "cmm-turn", posedSeq: posing.seq, statementId: posing.statementId, who: "student", move, text: t === "" ? null : t, cited: refs };
}

// What the session's end writes in PW1's answer shape (CM-D8): the disagree citing the session's cited runs (distinct,
// in order, at most two) and the reason (the student's words, each turn's, a blank line between); null when no run was
// cited.
export function cmmStanceDrafts(posing: Pick<StatementPosedEntry, "seq" | "statementId" | "supportSeq">, turns: readonly CmmTurnEntry[]): ReturnType<typeof proveSaveDrafts> {
  const refs: EvidenceRef[] = [];
  const seen = new Set<string>();
  for (const t of turns) {
    if (t.who !== "student") continue;
    for (const r of t.cited) {
      const k = JSON.stringify(r);
      if (!seen.has(k)) refs.push(r);
      seen.add(k);
    }
  }
  const reason = turns.filter((t) => t.who === "student" && t.text !== null).map((t) => t.text!).join("\n\n");
  return proveSaveDrafts(posing, refs, reason);
}

// ---- DOM ----------------------------------------------------------------------------------------------------------------

const STYLE_ID = "hazbot-cmm-style";
export const CMM_CSS = `
.cmm-panel{position:fixed;right:10px;bottom:46px;z-index:2147482990;width:320px;max-width:calc(100vw - 20px);max-height:min(calc(100vh - 120px),470px);
  display:flex;flex-direction:column;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:2px solid rgba(150,40,30,.35);
  background:#fffdf8;color:#2a241c;font:14px/1.4 system-ui,sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.2)}
.cmm-panel [data-wording="draft"]::after{content:" [draft]";font-weight:400;font-size:12px;color:#8a5a00}
.cmm-heading{margin:0 0 2px;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#8c2f24}
.cmm-claim{margin:0 0 8px;padding:6px 8px;border-radius:6px;background:#f6efe2;font-weight:600}
.cmm-log{list-style:none;margin:0 0 6px;padding:0;overflow:auto;flex:1 1 auto;min-height:40px;display:flex;flex-direction:column;gap:6px}
.cmm-turn{max-width:86%;padding:5px 9px;border-radius:12px;background:#eef3ea}
.cmm-turn[data-who="student"]{align-self:flex-end;background:#e3ecf8;border-bottom-right-radius:3px}
.cmm-turn:not([data-who="student"]){align-self:flex-start;border-bottom-left-radius:3px}
.cmm-turn[data-who="chick"]{background:#fbf1cc}.cmm-turn[data-who="crocodile"]{background:#e1f0dc}.cmm-turn[data-who="rabbit"]{background:#efe7e0}
.cmm-who{display:block;font-size:11px;font-weight:700;color:#5a5044}
.cmm-words{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.cmm-cited{margin:2px 0 0;padding:0;list-style:none;font-size:12px;color:#3d4b5e}
.cmm-compose{border-top:1px solid rgba(52,44,34,.15);padding-top:6px}
.cmm-label{display:block;font-weight:600;margin:0 0 2px}
.cmm-reason{width:100%;box-sizing:border-box;min-height:44px;resize:vertical;font:inherit}
.cmm-evidence-heading{margin:4px 0 2px;font-weight:600}
.cmm-attached{list-style:none;margin:0 0 4px;padding:0}
.cmm-attached li{display:flex;gap:6px;align-items:baseline;justify-content:space-between}
.cmm-picker{border:1px solid rgba(52,44,34,.2);border-radius:6px;padding:6px;margin:4px 0}
.cmm-picker ul{list-style:none;margin:0 0 4px;padding:0}
.cmm-hint{margin:4px 0;color:#5a5044;font-size:13px}
.cmm-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}
.cmm-panel[hidden]{display:none}
.cmm-panel :focus-visible{outline:2px solid rgba(40,90,160,.9);outline-offset:1px}
@media (prefers-color-scheme: dark){.cmm-panel{background:#2a2620;color:#f0ece4;border-color:rgba(240,180,170,.4)}
  .cmm-claim{background:#3a342b}.cmm-turn{background:#353b30;color:#f0ece4}.cmm-turn[data-who="student"]{background:#2f3a4a}
  .cmm-turn[data-who="chick"]{background:#4a4226}.cmm-turn[data-who="crocodile"]{background:#2f4229}.cmm-turn[data-who="rabbit"]{background:#433a33}
  .cmm-who,.cmm-hint{color:#c8beb0}.cmm-heading{color:#f0a89c}}
`;

type Dispatch = (request: ActionRequest) => { readonly accepted: Promise<unknown>; readonly completed: Promise<unknown> };

export interface CmmOptions {
  // The page's family (main.ts `family`): its sibling ids, and the promise of the loaded family. Absent: refused.
  readonly family?: { readonly ids: readonly SiblingId[]; readonly loading: Promise<unknown> };
  // (CM2: when the loaded family offers `restoreTable` (features/family.ts), a reload brings an open session's table
  // back through it.)
  // The page's single gate (main.ts passes `actions.dispatcher.dispatch`).
  readonly dispatch: Dispatch;
  // Plan 021, unit OX4's open view (as the PW1 card reads it): the rules' entries and page on the open page.
  readonly view?: { entries(raw: readonly EvidenceEntry[]): readonly EvidenceEntry[]; page(raw: readonly EvidenceEntry[]): string } | null;
  // The responder (default the family's rule responder). Tests pass a recorded stand-in.
  readonly responder?: CmmResponder;
  // Plan 031 M1: the family (default: the page's, cmmFamilyOf). Tests may pass one.
  readonly cmmFamily?: CmmFamily;
  readonly root?: HTMLElement;
  readonly rows?: readonly ScaffoldWordRow[];
}

export type CmmPhase = "setting-up" | "open" | "ending";
export interface CmmStatus {
  readonly statementId: string;
  readonly posedSeq: number;
  readonly sibling: SiblingId;
  readonly phase: CmmPhase;
  readonly attached: readonly string[];
  // CM2: true for a session brought back by a reload.
  readonly restored: boolean;
}

export interface ChangeMyMind extends FloodProvePresenter {
  whyNot(id: unknown): string | null;
  pose(id: unknown): number | null;
  status(): CmmStatus | null;
  // The session's turns in the record (the current or the last session).
  turns(): CmmTurnEntry[];
  responder: CmmResponder;
  // Resolves when the session's current step (set-up, a reply, the ending) is done (tests).
  settled(): Promise<void>;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<Record<string, string>> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};
const worded = <E extends HTMLElement>(node: E, w: CmmWord): E => {
  node.textContent = w.text;
  if (w.draft) node.dataset.wording = "draft";
  return node;
};

// How a saved item is named (as the PW1 card and flood's words box name it).
function titlesOf(sim: FeatureContext["sim"]): TitleContext {
  return {
    sim,
    pageLabel: (page) => {
      const p = sim.pages.list.find((x) => x.id === (sim.pages.retired?.[page ?? ""] ?? page)) as { sourceActivity?: unknown; sourcePage?: unknown } | undefined;
      if (p && typeof p.sourceActivity === "number" && typeof p.sourcePage === "number") return `Activity ${p.sourceActivity}, page ${p.sourcePage}`;
      return page ?? "";
    },
    timeOf: (at) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
  };
}

// Called from main.ts in place of mountProve when cmm=1 is on; null, and nothing created, without it. Refused with a
// stated reason (`window.__hazbot.cmmRefused`) on a page with no family to read (plan 031 M1: flood, wildfire and
// Evolution Readiness have one; the Lab has none; was: any page whose statements are not flood's), without statements=1
// where the family's posing rules are the statement card's, without a family of siblings, or while a W-CM row may not be
// shown (no drafts=1).
export function mountChangeMyMind(ctx: Pick<FeatureContext, "sim" | "debug">, record: EvidenceRecord, page: string, search: string, o: CmmOptions): ChangeMyMind | null {
  if (!cmmOn(search)) return null;
  const refuse = (reason: string): null => {
    ctx.debug.cmmRefused = reason;
    console.warn(reason);
    return null;
  };
  const fam = o.cmmFamily ?? cmmFamilyOf(ctx.sim);
  if ("refused" in fam) return refuse(fam.refused);
  if (fam.needsStatementsSwitch && !floodStatementsOn(search)) return refuse("cmm=1 is refused: it needs statements=1 as well (the session's posing rules are the statement card's)");
  if (!o.family || o.family.ids.length === 0) return refuse("cmm=1 is refused: it needs a family on the page (family=)");
  const got = cmmWords(search, o.rows);
  if ("refused" in got) return refuse(got.refused);
  const words = got.words;
  const family = o.family;
  const doc = (o.root ?? document.body).ownerDocument;
  const root = o.root ?? doc.body;
  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CMM_CSS;
    doc.head.append(style);
  }
  const W = PROVE_REUSED_WORDS;
  const evidenceHeading = proveWording("W-PW-evidence-heading", search);
  const titles = titlesOf(ctx.sim);
  let familyReady = false;
  void family.loading.then(
    () => (familyReady = true),
    () => undefined,
  );

  const view = o.view ?? null;
  const rulesEntries = (): readonly EvidenceEntry[] => (view === null ? record.entries() : view.entries(record.entries()));
  const rulesPage = (): string => (view === null ? page : view.page(record.entries()));
  // The seen-enough facts of a run: on the host page with the open view, the view's entries and page.
  const factsPage: FactsPage = (runPage: string): { entries: readonly EvidenceEntry[]; page: string } =>
    view !== null && runPage === page ? { entries: rulesEntries(), page: rulesPage() } : { entries: record.entries(), page: runPage };

  interface Session {
    readonly posing: StatementPosedEntry;
    readonly sibling: SiblingId;
    phase: CmmPhase;
    readonly restored: boolean;
  }
  let session: Session | null = null;
  let lastPosedSeq: number | null = null;
  let attached: string[] = [];
  let picks = new Set<string>();
  let panel: HTMLElement | null = null;
  let busy: Promise<void> = Promise.resolve();
  const step = (fn: () => Promise<void>): void => {
    busy = busy.then(fn, fn).catch((err: unknown) => console.warn("change-my-mind:", err));
  };
  let parts: {
    log: HTMLUListElement;
    reason: HTMLTextAreaElement;
    list: HTMLUListElement;
    open: HTMLButtonElement;
    picker: HTMLElement;
    pickerList: HTMLUListElement;
    pickerEmpty: HTMLParagraphElement;
    pickerAttach: HTMLButtonElement;
    send: HTMLButtonElement;
    close: HTMLButtonElement;
  } | null = null;

  const api: ChangeMyMind = {
    responder: o.responder ?? fam.responder,
    poseable: (p, claim) => p === rulesPage() && fam.counterable(p).includes(claim),
    present: (claim, decisionKey) => put(claim, decisionKey) !== null,
    whyNot: (id) => whyNot(id),
    pose: (id) => (typeof id === "string" ? (put(id, `${PROVE_KEY_PREFIX}debug:${id}`)?.seq ?? null) : null),
    status: () => (session === null ? null : { statementId: session.posing.statementId, posedSeq: session.posing.seq, sibling: session.sibling, phase: session.phase, attached: [...attached], restored: session.restored }),
    turns: () => (lastPosedSeq === null ? [] : cmmTurnsOf(record.entries(), lastPosedSeq)),
    settled: () => busy,
  };

  const whyNot = (id: unknown): string | null => {
    if (session !== null) return "a Change my mind session is already up on this page";
    if (!familyReady) return "the family is not on the page yet";
    const problem = fam.poseProblem(rulesEntries(), id, rulesPage());
    if (problem !== null) return problem;
    if (cmmHeldThisVisit(rulesEntries(), id as string)) return `a Change my mind session for ${String(id)} was already held on this visit`;
    if (cmmSiblingFor(record.entries(), family.ids) === null) return "no sibling to hold the table";
    if (cmmSignWords(id as string, fam) === null) return `${String(id)} has no approved sign words`;
    return null;
  };

  // ---- the panel ----

  const nameOf = (who: CmmTurnEntry["who"]): CmmWord => (who === "student" ? words["W-CM-you"] : words[cmmNameWordId(who)]);
  const bubble = (t: CmmTurnEntry): HTMLLIElement | null => {
    if (t.who !== "student" && cmmMoveWordId(t.move!) === null && t.said === undefined) return null;
    if (t.who === "student" && t.text === null && t.cited.length === 0) return null;
    const li = el("li", { class: "cmm-turn", "data-testid": "cmm-turn", "data-who": t.who, ...(t.move !== null ? { "data-move": t.move } : {}), "data-seq": String(t.seq) });
    li.append(worded(el("span", { class: "cmm-who", "data-testid": "cmm-who" }), nameOf(t.who)));
    // CM2 (round 4, CM-Q3): the responder's own words, as given (no table, no filter; the bubble wraps and the
    // conversation scrolls, so nothing is cut); else the move's row.
    if (t.who !== "student" && t.said !== undefined) li.append(el("p", { class: "cmm-words", "data-testid": "cmm-words", "data-said": "" }, t.said));
    else if (t.who !== "student") li.append(worded(el("p", { class: "cmm-words", "data-testid": "cmm-words" }), words[cmmMoveWordId(t.move!)!]));
    else {
      if (t.text !== null) li.append(el("p", { class: "cmm-words", "data-testid": "cmm-words" }, t.text));
      if (t.cited.length > 0) {
        const ul = el("ul", { class: "cmm-cited", "data-testid": "cmm-cited" });
        const entries = record.entries();
        // Each cited run named as the shelf names it (the saved item found back from its reference).
        const items = shelf(entries).map((x) => x.item);
        const byRef = new Map(proveRefs(entries, items, fam.lifecycle).map((r, i) => [JSON.stringify(r), items[i]!]));
        for (const r of t.cited) {
          const item = byRef.get(JSON.stringify(r));
          ul.append(el("li", {}, item !== undefined ? itemTitle(entries, item, titles) : r.kind === "run" ? String(r.run) : ""));
        }
        li.append(ul);
      }
    }
    return li;
  };
  const renderLog = (): void => {
    if (!parts || !session) return;
    const turns = cmmTurnsOf(record.entries(), session.posing.seq);
    parts.log.replaceChildren(...turns.map(bubble).filter((x): x is HTMLLIElement => x !== null));
    parts.log.scrollTop = parts.log.scrollHeight;
  };

  const refresh = (): void => {
    if (!parts || !session) return;
    const entries = record.entries();
    const pickable = provePickable(entries, fam.lifecycle);
    attached = attached.filter((x) => pickable.includes(x));
    for (const x of [...picks]) if (!pickable.includes(x) || attached.includes(x)) picks.delete(x);
    parts.list.replaceChildren(
      ...attached.map((item) => {
        const name = itemTitle(entries, item, titles);
        const li = el("li", { "data-testid": "cmm-attached-item", "data-item": item });
        const off = el("button", { type: "button", "data-testid": "cmm-detach", "data-item": item, "aria-label": `${W.detach} ${name}` }, W.detach);
        off.addEventListener("click", () => {
          attached = attached.filter((x) => x !== item);
          refresh();
          parts?.open.focus();
        });
        li.append(el("span", {}, name), off);
        return li;
      }),
    );
    const free = pickable.filter((x) => !attached.includes(x));
    const full = attached.length >= MAX_CITED_RUNS;
    const open = session.phase === "open";
    parts.open.disabled = full || !open;
    if (full && !parts.picker.hidden) closePicker();
    parts.pickerEmpty.hidden = free.length > 0;
    parts.pickerEmpty.textContent = shelf(entries).length === 0 ? W.empty : W.allAttached;
    parts.pickerList.replaceChildren(
      ...free.map((item, i) => {
        const li = el("li", { "data-testid": "cmm-picker-item", "data-item": item });
        const id = `cmm-pick-${i}`;
        const box = el("input", { type: "checkbox", id, "data-testid": "cmm-picker-check", "data-item": item });
        box.checked = picks.has(item);
        box.disabled = parts!.picker.hidden !== false;
        box.addEventListener("change", () => {
          if (box.checked) picks.add(item);
          else picks.delete(item);
          refreshConfirm();
        });
        li.append(box, el("label", { for: id }, itemTitle(entries, item, titles)));
        return li;
      }),
    );
    parts.reason.disabled = !open;
    parts.send.disabled = !open || (attached.length === 0 && parts.reason.value.trim() === "");
    parts.close.disabled = session.phase === "ending";
    refreshConfirm();
  };
  const refreshConfirm = (): void => {
    if (!parts) return;
    const room = MAX_CITED_RUNS - attached.length;
    parts.pickerAttach.disabled = parts.picker.hidden !== false || picks.size === 0 || picks.size > room;
  };
  const closePicker = (): void => {
    if (!parts) return;
    parts.picker.hidden = true;
    parts.open.setAttribute("aria-expanded", "false");
    picks = new Set();
  };

  const removePanel = (): void => {
    panel?.remove();
    panel = null;
    parts = null;
  };

  const build = (s: Session, signWords: string): void => {
    removePanel();
    attached = [];
    picks = new Set();
    panel = el("section", { class: "cmm-panel", role: "region", "aria-labelledby": "cmm-heading", "data-testid": "cmm-panel", "data-statement": s.posing.statementId, "data-sibling": s.sibling, id: "cmm-panel" });
    const h = worded(el("h2", { class: "cmm-heading", id: "cmm-heading", "data-testid": "cmm-heading" }), words["W-CM-heading"]);
    const claim = el("p", { class: "cmm-claim", "data-testid": "cmm-claim" }, signWords);
    const log = el("ul", { class: "cmm-log", "data-testid": "cmm-log", "aria-live": "polite" });
    const compose = el("div", { class: "cmm-compose" });
    const label = el("label", { class: "cmm-label", for: "cmm-reason" }, W.reasonLabel);
    const reason = el("textarea", { id: "cmm-reason", class: "cmm-reason", placeholder: W.reasonPlaceholder, "data-testid": "cmm-reason", rows: "2", maxlength: String(CMM_TEXT_MAX_CHARS) });
    const evidence = el("div", { class: "cmm-evidence", role: "group", "data-testid": "cmm-evidence" });
    if (evidenceHeading) {
      const eh = el("p", { class: "cmm-evidence-heading", id: "cmm-evidence-heading" }, evidenceHeading.text);
      if (evidenceHeading.draft) eh.dataset.wording = "draft";
      evidence.setAttribute("aria-labelledby", "cmm-evidence-heading");
      evidence.append(eh);
    } else evidence.setAttribute("aria-label", W.attachOpen);
    const list = el("ul", { class: "cmm-attached", "data-testid": "cmm-attached" });
    const open = el("button", { type: "button", "data-testid": "cmm-attach-open", "aria-expanded": "false", "aria-controls": "cmm-picker" }, W.attachOpen);
    const picker = el("div", { class: "cmm-picker", id: "cmm-picker", role: "group", "aria-label": W.picker, "data-testid": "cmm-picker" });
    picker.hidden = true;
    const pickerEmpty = el("p", { class: "cmm-hint", "data-testid": "cmm-picker-empty" });
    const pickerList = el("ul", { "data-testid": "cmm-picker-list" });
    const pickerAttach = el("button", { type: "button", "data-testid": "cmm-picker-attach" }, W.attach);
    const pickerCancel = el("button", { type: "button", "data-testid": "cmm-picker-cancel" }, W.cancel);
    const pickerRow = el("div", { class: "cmm-actions" });
    pickerRow.append(pickerAttach, pickerCancel);
    picker.append(pickerEmpty, pickerList, pickerRow);
    evidence.append(list, open, picker);
    const send = worded(el("button", { type: "button", "data-testid": "cmm-send" }), words["W-CM-send"]);
    const close = el("button", { type: "button", "data-testid": "cmm-close", "aria-controls": "cmm-panel" }, W.close);
    const actions = el("div", { class: "cmm-actions" });
    actions.append(send, close);
    compose.append(label, reason, evidence, actions);
    panel.append(h, claim, log, compose);
    parts = { log, reason, list, open, picker, pickerList, pickerEmpty, pickerAttach, send, close };

    open.addEventListener("click", () => {
      if (picker.hidden) {
        picker.hidden = false;
        open.setAttribute("aria-expanded", "true");
      } else closePicker();
      refresh();
      if (!picker.hidden) (pickerList.querySelector("input") as HTMLInputElement | null)?.focus();
    });
    pickerCancel.addEventListener("click", () => {
      closePicker();
      refresh();
      open.focus();
    });
    pickerAttach.addEventListener("click", () => {
      const room = MAX_CITED_RUNS - attached.length;
      const chosen = provePickable(record.entries(), fam.lifecycle).filter((x) => picks.has(x)).slice(0, room);
      attached = [...attached, ...chosen];
      closePicker();
      refresh();
      open.focus();
    });
    reason.addEventListener("input", () => refresh());
    send.addEventListener("click", () => sendTurn());
    close.addEventListener("click", () => closeSession());
    panel.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target === reason && !ev.shiftKey && !send.disabled) {
        ev.preventDefault();
        sendTurn();
      }
    });
    root.append(panel);
    renderLog();
    refresh();
  };

  // ---- the turns ----

  // Asks the responder until it waits (at most CMM_MAX_REPLY_MOVES moves); records each checked move. True when the
  // sibling conceded.
  const reply = (): boolean => {
    const s = session;
    if (!s) return false;
    for (let i = 0; i < CMM_MAX_REPLY_MOVES; i++) {
      const snap = cmmSnapshot(record.entries(), s.posing, rulesPage(), factsPage, fam);
      let reply: unknown;
      try {
        reply = api.responder.respond(snap);
      } catch (err) {
        console.warn("change-my-mind: the responder failed:", err);
        return false;
      }
      if (reply === null) return false;
      // CM2: the move is checked; the reply's own words (if any) only for their type, and passed on untouched.
      const parts = cmmReplyParts(reply);
      const problem = "problem" in parts ? parts.problem : cmmMoveProblem(snap, parts.move);
      if (problem !== null || "problem" in parts) {
        console.warn(`change-my-mind: ${api.responder.id}'s move refused: ${problem}`);
        ctx.debug.cmmMoveRefused = problem;
        return false;
      }
      const move = parts.move as CmmMove | null;
      if (move === null) return false;
      record.append({ kind: "cmm-turn", posedSeq: s.posing.seq, statementId: s.posing.statementId, who: s.sibling, move, text: null, cited: [], ...(parts.text !== null ? { said: parts.text } : {}) });
      renderLog();
      if (move === "concede") return true;
      if (move === "close") {
        end("close");
        return false;
      }
    }
    return false;
  };

  const sendTurn = (): void => {
    const s = session;
    if (!s || s.phase !== "open" || !parts) return;
    const d = cmmStudentTurnDraft(s.posing, parts.reason.value, proveRefs(record.entries(), attached, fam.lifecycle));
    if (d === null) return;
    record.append(d);
    parts.reason.value = "";
    attached = [];
    closePicker();
    renderLog();
    refresh();
    if (reply()) end("concede");
  };

  const closeSession = (): void => {
    const s = session;
    if (!s || s.phase === "ending") return;
    const d = cmmStudentTurnDraft(s.posing, "", [], "close")!;
    record.append(d);
    end("close");
  };

  // The ending (CM-D10): the stance in PW1's shape, then the sibling's reaction (after a concession), packing up and
  // leaving; the panel goes once the sibling has left (at once on Close).
  const end = (how: "concede" | "close"): void => {
    const s = session;
    if (!s || s.phase === "ending") return;
    s.phase = "ending";
    const d = cmmStanceDrafts(s.posing, cmmTurnsOf(record.entries(), s.posing.seq));
    if (d !== null) {
      const answer = record.append(d.answer);
      if (d.reason !== null) record.append(rationaleDraft(answer.seq, W.reasonLabel, d.reason));
      if (s.posing.supportSeq !== null) record.append({ kind: "uptake", supportSeq: s.posing.supportSeq, outcome: "taken" });
    }
    refresh();
    if (how === "close") removePanel();
    step(async () => {
      if (how === "concede") await o.dispatch({ source: "rules", action: { type: "siblingReact", sibling: s.sibling, emote: "react-positive" } }).completed;
      await o.dispatch({ source: "rules", action: { type: "familyLeave", siblings: [s.sibling] } }).completed;
      if (session === s) {
        removePanel();
        session = null;
      }
    });
  };

  // ---- posing ----

  const put = (claim: string, decisionKey: string): StatementPosedEntry | null => {
    if (whyNot(claim) !== null) return null;
    const row = fam.table.find((x) => x.id === claim)!;
    const sibling = cmmSiblingFor(record.entries(), family.ids)!;
    const signWords = cmmSignWords(claim, fam)!;
    const intent = fam.posingIntent(claim)!;
    const support = record.append({ kind: "support", intent, target: claim as never, ladderRung: FLOOD_POSING_RUNG, source: "rules", presenter: "activity", decisionKey });
    const p = record.append(posingDraft(row, support.seq)) as StatementPosedEntry;
    const s: Session = { posing: p, sibling, phase: "setting-up", restored: false };
    session = s;
    lastPosedSeq = p.seq;
    const h = o.dispatch({ source: "rules", action: { type: "changeMyMind", presenter: "sibling", sibling, idea: claim, text: signWords, entrance: "walkOn" } });
    step(async () => {
      await h.completed;
      if (session !== s || s.phase !== "setting-up") return;
      s.phase = "open";
      build(s, signWords);
      if (reply()) end("concede");
    });
    return p;
  };

  // CM2 (CM-reload): a session the record shows still open on this visit comes back: the table in place, then the panel
  // with every earlier turn. Nothing is appended: no dispatch (the family's restoreTable is not the gate), and the
  // responder is not asked until the student's next turn.
  const open = cmmRestorable(rulesEntries(), rulesPage());
  if (open !== null) {
    const signWords = cmmSignWords(open.posing.statementId, fam);
    if (signWords !== null) {
      const s: Session = { posing: open.posing, sibling: open.sibling, phase: "setting-up", restored: true };
      session = s;
      lastPosedSeq = open.posing.seq;
      step(async () => {
        try {
          const f = (await family.loading) as { restoreTable?: (sign: { sibling: SiblingId; idea: string; text: string }, origin: { seq: number | null }) => { done: Promise<boolean> } } | null;
          if (f && typeof f.restoreTable === "function") await f.restoreTable({ sibling: open.sibling, idea: open.posing.statementId, text: signWords }, { seq: open.tableSeq }).done;
        } catch (err) {
          console.warn("change-my-mind: the table could not be brought back:", err);
        }
        if (session !== s || s.phase !== "setting-up") return;
        s.phase = "open";
        build(s, signWords);
      });
    }
  }

  record.subscribe((e) => {
    if (e.kind === "saved" || e.kind === "unsaved" || (e.kind === "student-event" && e.name === "SimulationEnded")) refresh();
  });

  ctx.debug.cmm = {
    pose: (id: unknown) => api.pose(id),
    whyNot: (id: unknown) => api.whyNot(id),
    status: () => JSON.parse(JSON.stringify(api.status())) as CmmStatus | null,
    turns: () => JSON.parse(JSON.stringify(api.turns())) as CmmTurnEntry[],
    counterable: () => fam.counterable(rulesPage()),
    // Plan 031 M1: which family the session reads ("flood" or "port").
    family: fam.kind,
    // The readings of the saved runs the panel offers now, each with its item and, during a session, whether it shows
    // evidence against the session's claim (the rule responder's reading).
    readings: () => {
      const entries = record.entries();
      const items = provePickable(entries, fam.lifecycle);
      const claim = session?.posing.statementId ?? null;
      return JSON.parse(JSON.stringify(fam.readings(entries, proveRefs(entries, items, fam.lifecycle), factsPage).map((x, i) => ({ item: items[i], ...x, shows: claim === null ? null : cmmRunShows(claim, x, fam.counterparts) })))) as unknown;
    },
    get responder() {
      return api.responder;
    },
    set responder(r: CmmResponder) {
      api.responder = r;
    },
    settled: () => api.settled(),
  };
  return api;
}
