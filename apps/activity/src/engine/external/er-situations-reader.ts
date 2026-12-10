// Plan 023, unit EC9 (decision D5; section 8 EC9): the reader of Evolution Readiness's situations rows (PROPOSED:
// curricula/evolution-readiness/situations.ts ER_SITUATION_ROWS, one row R-er-card) for the common source
// (engine/external/rows-situations.ts), registered in ./situation-readers.ts by the rows array. Pure: no DOM, no clock,
// no timer, no words. Flood's scheduler parameters (FLOOD_SCAFFOLD_DEFAULTS: at most one card per run, 20 s quiet after
// the student's last act) are the face's, unchanged.
//
//  - Triggers, by EC7's run fold (sims/evolution-readiness/facts/runs.ts `erRunSpans`, best guess EC7-2: a run paused
//    by the student is closed, a resume reopens the same run): run-started when a run opens or resumes; run-ended when
//    a running run is paused or completed; run-cut when a load or a new session abandons it; page-left and page-entered
//    at a `rung` entry; stance-given at an answer. No paused-past-peak (these models have no peak).
//  - Candidates: at the entry that closes a run on a page, ONE R-er-card candidate (`erCardClaimAt`): the first claim
//    of the page's statements, in the order of relevance to the question in force there (a chosen question: the
//    statements of its investigation's pages first; a written one: the claims whose `causes` meet its confirmed
//    `variables`, else the PROPOSED keyword table's, first; no question: the map's order), that is not answered, not
//    yet posed on this visit, and whose moment pick passes (claims/pick.ts checkMomentPick over the record so far,
//    with this face's map, paths and rule move, channel `rule`). None when a statement was already posed on the page
//    since the run opened: the scheduler's budget is per run-started, and a resume is a run-started, so this keeps it
//    to one card per run of the fold, not per stretch between pauses.
//  - A card is carried as an intent on the claim: rival for a misconception, compare for knowledge, the ask rung (6),
//    as the Lab's card (claims/lab-situations.ts `labProposalOf`).
//  - The pick is held to this face's claims part now (the moment check over the whole record).
//
// What the live card adds (not this reader's): features/flood-statement.ts refuses a statement while a run is open and
// before a run has COMPLETED by the adapter's run lifecycle (ER3: a pause does not complete a run), unless
// situations=1 lifts that at a pause past the peak, which these models never report. So a card this reader raises at a
// pause is refused by the card until a run completes (docs/completion/023-EC9.md, "Not verified").
import {
  EVO_CLAIM_MAP,
  EVO_CLAIM_PATHS,
  EVO_PROPOSED_STATEMENTS,
  EVO_QUESTION_PAGES,
  EVO_QUESTION_VARIABLES,
  type EvidenceEntry,
  type MenuPick,
} from "@hazbot/contracts";
import { checkMomentPick, type Carried, type PickCheck } from "../../claims/pick";
import { buildClaimsPart, buildMomentMenus } from "../../claims/snapshot-part";
import type { FloodCandidateRowId, FloodSituationRow } from "../../curricula/geo-flood-678/situations";
import { erInvestigationOfActivity } from "../../curricula/evolution-readiness/index";
import { ER_PICK_MOVES, type ErSituationRow } from "../../curricula/evolution-readiness/situations";
import { questionVariables } from "../../evidence/question-variables";
import { questionInForceAt } from "../../evidence/question";
import { erRunSpans, type ErRunSpan } from "../../sims/evolution-readiness/facts/runs";
import type { FloodCandidate } from "./flood-situations";
import type { FloodTriggerFired } from "./flood-triggers";
import type { RowsPlan, SituationsReader } from "./rows-situations";

// The card's posing rung (flood's FLOOD_POSING_RUNG and the Lab's LAB_POSING_RUNG: the ask rung).
export const ER_POSING_RUNG = 6;

// An ER row as the common scheduler reads it (the Lab reader's `schedulerRowOf`, for this face's row type).
export function erSchedulerRowOf(r: ErSituationRow): FloodSituationRow {
  return {
    id: r.id as unknown as FloodCandidateRowId,
    situation: r.situation as unknown as FloodSituationRow["situation"],
    folds: [],
    when: r.when as unknown as FloodSituationRow["when"],
    move: r.move,
    card: r.card,
    priority: r.priority,
    check: "moment",
    dropWhen: null,
    newMove: false,
  };
}

// The status of each run of the fold, by number, as a key ("<page>#<run>").
const keyOf = (r: ErRunSpan): string => `${r.page}#${r.run}`;

// What changed in the run fold at the entry `seq`: the runs that opened or resumed, closed, or were abandoned there.
export interface ErRunChange {
  readonly opened: readonly ErRunSpan[];
  readonly closed: readonly ErRunSpan[];
  readonly abandoned: readonly ErRunSpan[];
}

// A tracker over the record entry by entry: the fold is read again over what has been seen (records are short; the
// fold is the one EC7 tested), and each entry's change is the difference in the runs' statuses.
export function createErRunWatcher(): { observe(e: EvidenceEntry): ErRunChange; seen(): readonly EvidenceEntry[] } {
  const seen: EvidenceEntry[] = [];
  let before = new Map<string, ErRunSpan>();
  return {
    observe(e) {
      seen.push(e);
      if (!(e.kind === "student-event" || e.kind === "session")) return { opened: [], closed: [], abandoned: [] };
      const spans = erRunSpans(seen);
      const opened: ErRunSpan[] = [];
      const closed: ErRunSpan[] = [];
      const abandoned: ErRunSpan[] = [];
      for (const r of spans) {
        const was = before.get(keyOf(r))?.status;
        if (r.status === was) continue;
        if (r.status === "running") opened.push(r);
        else if (was === "running" && (r.status === "paused" || r.status === "completed")) closed.push(r);
        else if (was === "running" && r.status === "abandoned") abandoned.push(r);
      }
      before = new Map(spans.map((r) => [keyOf(r), r]));
      return { opened, closed, abandoned };
    },
    seen: () => seen,
  };
}

export function createErTriggerReader(): { readAll(e: EvidenceEntry): FloodTriggerFired[] } {
  const runs = createErRunWatcher();
  let page: string | null = null;
  const visits = new Map<string, number>();
  return {
    readAll(e) {
      const out: FloodTriggerFired[] = [];
      if (e.kind === "rung") {
        if (page !== null) out.push({ trigger: "page-left", seq: e.seq, page, visit: null, leftOpen: null });
        page = e.enteredRung;
        const n = (visits.get(page) ?? 0) + 1;
        visits.set(page, n);
        out.push({ trigger: "page-entered", seq: e.seq, page, visit: n });
      }
      // Only this simulation's own events (a companion frame's entries are another simulation's).
      const own = !(e.kind === "student-event" && (e as { frame?: string }).frame !== undefined);
      const change = own ? runs.observe(e) : { opened: [], closed: [], abandoned: [] };
      for (const r of change.abandoned) out.push({ trigger: "run-cut", seq: e.seq, startedSeq: r.startedSeq, conditionsMet: [] });
      for (const _ of change.closed) out.push({ trigger: "run-ended", seq: e.seq });
      for (const _ of change.opened) out.push({ trigger: "run-started", seq: e.seq });
      if (e.kind === "statement" && e.response !== null) {
        out.push({ trigger: "stance-given", seq: e.seq, source: "statement", statementId: e.statementId, posedSeq: e.posedSeq, response: e.response });
      }
      return out;
    },
  };
}

// ---- Which claim a run's close raises ---------------------------------------------------------------------------------

const STATEMENT_PAGES: ReadonlyMap<string, readonly string[]> = new Map(EVO_PROPOSED_STATEMENTS.map((s) => [s.id, s.pages as readonly string[]]));
const MAP_CLAIMS = EVO_CLAIM_MAP.claims;

// The claims of the map whose statement is on `page`, in the map's order.
export function erPageClaims(page: string): string[] {
  return MAP_CLAIMS.filter((c) => (STATEMENT_PAGES.get(c.id) ?? []).includes(page)).map((c) => c.id);
}

// The claims relevant to the question in force on `page` just before `seq` (plan 021 OX3's reading, for this face's
// tables): a chosen question (activity a101 … a104, BG39) -> the statements of its investigation's pages; a written
// one -> the claims whose `causes` meet its confirmed `variables` (an empty list is the student's "none"), else the
// keyword table's (EVO_QUESTION_VARIABLES). Null: no question, or nothing named (the map's order stands).
export function erRelevantClaims(entries: readonly EvidenceEntry[], page: string, seq: number): string[] | null {
  const q = questionInForceAt(entries, page, seq);
  if (q === null) return null;
  if (q.source === "chosen") {
    const inv = erInvestigationOfActivity(q.activity);
    if (inv === null) return null;
    const pages = Object.entries(EVO_QUESTION_PAGES).filter(([, i]) => i === inv).map(([p]) => p);
    return EVO_PROPOSED_STATEMENTS.filter((s) => (s.pages as readonly string[]).some((p) => pages.includes(p))).map((s) => s.id);
  }
  const confirmed = (q as { variables?: readonly string[] }).variables;
  const vars = confirmed ?? questionVariables(q.text ?? "", EVO_QUESTION_VARIABLES);
  if (vars.length === 0) return null;
  return MAP_CLAIMS.filter((c) => c.causes.some((v) => vars.includes(v))).map((c) => c.id);
}

// The page's claims in the order the card tries them: the relevant ones first (D5 (a) of plan 021: an unrelated claim
// only when no relevant one is due), each group in the map's order.
export function erCardOrder(entries: readonly EvidenceEntry[], page: string, seq: number): string[] {
  const own = erPageClaims(page);
  const relevant = erRelevantClaims(entries, page, seq);
  if (relevant === null) return own;
  return [...own.filter((c) => relevant.includes(c)), ...own.filter((c) => !relevant.includes(c))];
}

const misconception = (claim: string): boolean => MAP_CLAIMS.find((c) => c.id === claim)?.nodeKind === "misconception";
export function erProposalOf(claim: string): { readonly pick: MenuPick; readonly intent: { readonly name: "rival" | "compare"; readonly target: string; readonly rung: number } } {
  return { pick: { claim, move: "pose:flood-card" }, intent: { name: misconception(claim) ? "rival" : "compare", target: claim, rung: ER_POSING_RUNG } };
}

// The moment check of a card for `claim` on `page` over `entries` (the Lab's checkLabCandidate, for this face).
export function checkErCard(entries: readonly EvidenceEntry[], page: string, claim: string): PickCheck {
  const input = { map: EVO_CLAIM_MAP, paths: EVO_CLAIM_PATHS, moves: ER_PICK_MOVES, floodRules: true };
  const part = buildClaimsPart(entries, page, { ...input, menusFor: [] });
  const menus = buildMomentMenus(entries, page, [claim], input);
  const carried: Carried = { form: "intent", target: claim };
  return checkMomentPick(part, erProposalOf(claim).pick, carried, { claim }, menus, ER_PICK_MOVES, "rule");
}

// The entry where the student last entered `page` (its visit), or -1.
function visitStart(entries: readonly EvidenceEntry[], page: string): number {
  let at = -1;
  for (const e of entries) if (e.kind === "rung" && e.enteredRung === page) at = e.seq;
  return at;
}

// The claim a card raises when `run` closes at the last entry of `entries`, or null (see the header).
export function erCardClaimAt(entries: readonly EvidenceEntry[], run: ErRunSpan): string | null {
  const page = run.page;
  const seq = entries.at(-1)?.seq ?? 0;
  const posed = entries.filter((e): e is EvidenceEntry & { kind: "statement" } => e.kind === "statement");
  if (posed.some((e) => e.response === null && e.rung === page && e.seq > run.startedSeq)) return null;
  const answered = new Set(posed.filter((e) => e.response !== null).map((e) => e.statementId));
  const since = visitStart(entries, page);
  const posedHere = new Set(posed.filter((e) => e.response === null && e.rung === page && e.seq > since).map((e) => e.statementId));
  for (const claim of erCardOrder(entries, page, seq)) {
    if (answered.has(claim) || posedHere.has(claim)) continue;
    if (checkErCard(entries, page, claim).ok) return claim;
  }
  return null;
}

export function createErSituationsReader(rows: readonly ErSituationRow[]): SituationsReader {
  const row = rows.find((r) => r.id === "R-er-card");
  return {
    name: "evolution-readiness",
    rows: rows.map(erSchedulerRowOf),
    triggers: createErTriggerReader,
    candidates() {
      const runs = createErRunWatcher();
      return {
        observe(e) {
          if (row === undefined) return [];
          if (e.kind === "student-event" && (e as { frame?: string }).frame !== undefined) return [];
          const change = runs.observe(e);
          const out: FloodCandidate[] = [];
          for (const r of change.closed) {
            const claim = erCardClaimAt(runs.seen(), r);
            if (claim === null) continue;
            out.push({
              row: row.id as unknown as FloodCandidate["row"],
              situation: row.situation as unknown as FloodCandidate["situation"],
              folded: null,
              move: row.move,
              claim,
              page: r.page,
              triggerSeq: e.seq,
              at: e.at,
              card: true,
              check: "moment",
              moment: { claim },
              points: [],
              signPair: null,
            });
          }
          return out;
        },
      };
    },
    plan(c): RowsPlan {
      const p = erProposalOf(c.claim ?? "");
      return { kind: "card", pick: p.pick, intent: p.intent };
    },
    check(entries, c) {
      const r = checkErCard(entries, c.page, c.claim ?? "");
      return r.ok ? { ok: true } : { ok: false, code: r.code, reason: r.reason };
    },
  };
}
