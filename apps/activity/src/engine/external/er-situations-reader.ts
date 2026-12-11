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
//    statements of its real activity's pages first (plan 028 SQ; was its investigation's); a written one: the claims whose `causes` meet its confirmed
//    `variables`, else the PROPOSED keyword table's, first; no question: the map's order), that is not answered, not
//    yet posed on this visit, and whose moment pick passes (claims/pick.ts checkMomentPick over the record so far,
//    with this face's map, paths and rule move, channel `rule`). None when a statement was already posed on the page
//    since the run opened: the scheduler's budget is per run-started, and a resume is a run-started, so this keeps it
//    to one card per run of the fold, not per stretch between pauses.
//  - A card is carried as an intent on the claim: rival for a misconception, compare for knowledge, the ask rung (6),
//    as the Lab's card (claims/lab-situations.ts `labProposalOf`).
//  - The pick is held to this face's claims part now (the moment check over the whole record).
//
// Plan 028, unit SI (the owner's D-situations = yes; docs/completion/028-SI.md): the nudges (ER_SITUATION_ROWS' rows
// beyond R-er-card), each raised at most once per page visit (per claim for the two that name one), each carried as
// wordless indicate-tier actions plus, when the page may show them (drafts=1), the row's draft words in Hazbot's bubble
// (`say`, marked "[draft]"; the words come from the curriculum's wording table through the option `words`, so this
// module writes none):
//  - R-er-first-run (P0, flood's R-first-run): the student's first act on a page visit (an ER_STUDENT_ACTS event other
//    than a start or a reset) with no run ever started on the page -> point at Play. Dropped when a run starts.
//  - R-er-question (OQ, flood's R-question): a run starts on an open page (ER_QUESTION_NUDGE_PAGES) with no question in
//    force there, and the page shows the question band (option `questionBand`: question=1) -> the words only (the
//    band's anchor `page:question` is in the actions' vocabulary only with tour=1). Dropped when a question is set.
//  - At a run's close (the fold's rule, as R-er-card), from the facts fold over the record so far
//    (sims/evolution-readiness/facts/fold.ts) and unit CR's readers of what the run SHOWED (facts/shown.ts):
//    - R-er-revisit (S9b, flood's R-revisit): the run showed one of the 14 claims CR reads, the student answered its
//      statement earlier, ran the model after that answer, and the reading that shows it is after the answer -> the
//      words "... What do you think now about this idea?" (W17-revisit), then the statement's own words in a second
//      bubble. A card of the budget, priority 1.
//    - R-er-suggest (S2, flood's R-suggest): the student's last answer on the page is to one of the 14 claims read on
//      the page, the model ran after it, and this run did not show it after the answer (a resumed run's readings from
//      before the answer do not count) -> point at Play and suggest a run that changes
//      one thing (W17-suggest). A card of the budget, priority 3.
//    - R-er-display (S4, flood's R-display): the page opens its graph by a press (ER_GRAPH_BUTTONS), the student never
//      pressed it on the page, and the run's readings changed (a count differs between its first and closing
//      readings) -> point at the graph button (W17-display). Stale if the student presses it first.
//    - R-er-control (S1, flood's R-slider): the page has a control its question turns on (ER_CONTROL_NUDGES) and the
//      student never changed it on the page -> point at it (the page's W17-control-* row). Stale if changed first.
//
// What the live card adds (not this reader's): features/flood-statement.ts refuses a statement while a run is open and
// before a run has COMPLETED by the adapter's run lifecycle (ER3: a pause does not complete a run), unless
// situations=1 lifts that at a pause past the peak, which these models never report. So a card this reader raises at a
// pause is refused by the card until a run completes (docs/completion/023-EC9.md, "Not verified").
import {
  ER_CURRICULUM_PAGE_IDS,
  ER_STUDENT_ACTS,
  EVO_CLAIM_MAP,
  EVO_CLAIM_PATHS,
  EVO_PROPOSED_STATEMENTS,
  EVO_QUESTION_PAGES,
  EVO_QUESTION_VARIABLES,
  type Action,
  type EvidenceEntry,
  type MenuPick,
  type StudentEventEntry,
} from "@hazbot/contracts";
import { checkMomentPick, type Carried, type PickCheck } from "../../claims/pick";
import { buildClaimsPart, buildMomentMenus } from "../../claims/snapshot-part";
import type { FloodCandidateRowId, FloodSituationRow } from "../../curricula/geo-flood-678/situations";
import { ER_CONTROL_NUDGES, ER_GRAPH_BUTTONS, ER_PICK_MOVES, ER_QUESTION_NUDGE_PAGES, type ErSituationRow, type ErSituationRowId } from "../../curricula/evolution-readiness/situations";
import { questionVariables } from "../../evidence/question-variables";
import { questionInForceAt } from "../../evidence/question";
import { erRunSpans, type ErRunSpan } from "../../sims/evolution-readiness/facts/runs";
import { deriveErFacts, type ErRunFacts } from "../../sims/evolution-readiness/facts/fold";
import { ER_SHOWN_CLAIMS, erShownOnPage, shownPagesOf } from "../../sims/evolution-readiness/facts/shown";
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
    // Plan 028 SI (was `check: "moment"`, every row then being R-er-card): the nudges' "row" check is the reader's own
    // (checkErNudge); the scheduler does not read `check`.
    check: r.check === "moment" ? "moment" : "reach",
    // Plan 028 SI (was `dropWhen: null`): R-er-first-run and R-er-question are dropped as flood's R-first-run and
    // R-question are.
    dropWhen: r.dropWhen,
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
// tables): a chosen question (activity a1 … a10, the real activity; plan 028 SQ, was i1 … i4 by plan 028 QK and a101 …
// a104 by BG39) -> the statements of its activity's pages (null for any other activity); a written one -> the claims whose `causes`
// meet its confirmed `variables` (an empty list is the student's "none"), else the keyword table's
// (EVO_QUESTION_VARIABLES). Null: no question, or nothing named (the map's order stands).
export function erRelevantClaims(entries: readonly EvidenceEntry[], page: string, seq: number): string[] | null {
  const q = questionInForceAt(entries, page, seq);
  if (q === null) return null;
  if (q.source === "chosen") {
    const pages = Object.entries(EVO_QUESTION_PAGES).filter(([, i]) => i === q.activity).map(([p]) => p);
    if (pages.length === 0) return null;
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

// ---- Plan 028 SI: the nudges -----------------------------------------------------------------------------------------

export interface ErReaderOptions {
  // A wording row's words as the page may show them (features/engine.ts: features/scaffold-words.ts scaffoldWording on
  // the curriculum's table with the page's search, a draft marked " [draft]"), or null (not shown here). Absent: every
  // nudge is wordless, and the two whose only act is words (R-er-revisit, R-er-question) are not raised.
  readonly words?: (row: string) => string | null;
  // The page shows the central question's band (question=1). Absent or false: R-er-question is not raised.
  readonly questionBand?: boolean;
}

// How long Hazbot stays at a nudge before going home (as the question point's QUESTION_POINT_HOLD_MS).
export const ER_NUDGE_HOLD_MS = 10_000;
// R-er-revisit's second bubble (the statement) follows its first by this much.
export const ER_REVISIT_STATEMENT_MS = 6_000;

const FIRST_ACTS: ReadonlySet<string> = new Set(ER_STUDENT_ACTS.filter((n) => n !== "ModelStarted" && n !== "ModelReset"));
const studentOn = (entries: readonly EvidenceEntry[], page: string): StudentEventEntry[] =>
  entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page && e.actor === "student" && (e as { frame?: string }).frame === undefined);
const idOf = (e: StudentEventEntry): unknown => (e.data as { id?: unknown } | null)?.id;
const STATEMENT_WORDS: ReadonlyMap<string, string> = new Map(EVO_PROPOSED_STATEMENTS.map((s) => [s.id, s.words]));

// Whether the student changed the page's nudge control (ER_CONTROL_NUDGES) at or after `from`.
export function erControlChanged(entries: readonly EvidenceEntry[], page: string, from = 0): boolean {
  const n = ER_CONTROL_NUDGES.find((x) => x.page === page);
  if (n === undefined) return true;
  return studentOn(entries, page).some((e) => e.seq >= from && (n.ids.length === 0 ? e.name === "OrganismsRemoved" : e.name === "ControlChanged" && n.ids.includes(idOf(e) as string)));
}
// Whether the student pressed the page's graph button (ER_GRAPH_BUTTONS) at or after `from`.
export function erGraphPressed(entries: readonly EvidenceEntry[], page: string, from = 0): boolean {
  const b = ER_GRAPH_BUTTONS[page];
  if (b === undefined) return true;
  return studentOn(entries, page).some((e) => e.seq >= from && e.name === "ControlChanged" && idOf(e) === b);
}
// Whether a run's state readings changed: some kind's total, or some count of a trait value, differs between its first
// and closing readings (unit CR's readings, facts/fold.ts `states`, `atEnd`).
export function erRunChanged(run: ErRunFacts): boolean {
  const rs = [...run.states].sort((a, b) => a.seq - b.seq);
  if (!run.closed || run.atEnd === null || rs.length < 2) return false;
  const flat = (s: (typeof rs)[number]["state"]): string =>
    JSON.stringify(
      Object.keys(s.counts)
        .sort()
        .map((sp) => [sp, s.counts[sp]!.total, Object.keys(s.counts[sp]!.by).sort().map((t) => [t, Object.entries(s.counts[sp]!.by[t]!).sort()])]),
    );
  return flat(rs[0]!.state) !== flat(run.atEnd);
}

interface Answer {
  readonly claim: string;
  readonly seq: number;
  readonly page: string | null;
}
const answersOf = (entries: readonly EvidenceEntry[]): Answer[] =>
  entries.flatMap((e) => (e.kind === "statement" && e.response !== null ? [{ claim: e.statementId, seq: e.seq, page: e.rung }] : []));
// A run of the model started on the page between two seqs (exclusive).
const ranBetween = (entries: readonly EvidenceEntry[], page: string, from: number, to: number): boolean =>
  studentOn(entries, page).some((e) => e.name === "ModelStarted" && e.seq > from && e.seq < to);

// The nudge candidates a run's close raises (R-er-revisit, R-er-suggest, R-er-display, R-er-control), before the
// once-per-visit narrowing: row id and claim (null for a row that names none). Pure; `seen` ends at the closing entry.
export function erCloseNudges(seen: readonly EvidenceEntry[], run: ErRunSpan, closeSeq: number): { readonly row: ErSituationRowId; readonly claim: string | null }[] {
  const out: { row: ErSituationRowId; claim: string | null }[] = [];
  const facts = deriveErFacts(seen, run.page);
  const mine = facts.runs.find((r) => r.run === run.run);
  const shown = erShownOnPage(facts).filter((p) => p.run === run.run);
  const answers = answersOf(seen).filter((a) => a.seq < closeSeq);
  const lastAnswer = (claim: string) => answers.filter((a) => a.claim === claim).at(-1) ?? null;
  // R-er-revisit: the first claim (map order) the run showed after an answer to it, with a run since that answer.
  const revisited = new Set<string>();
  for (const claim of ER_SHOWN_CLAIMS) {
    const a = lastAnswer(claim);
    const p = shown.find((x) => x.claim === claim);
    if (a === null || p === undefined || Math.max(...p.seqs) <= a.seq || !ranBetween(seen, run.page, a.seq, closeSeq)) continue;
    revisited.add(claim);
    out.push({ row: "R-er-revisit", claim });
    break;
  }
  // R-er-suggest: the student's last answer on this page, to a claim read here, with a run since, and this run did not show it.
  const last = answers.filter((a) => a.page === run.page).at(-1);
  if (last !== undefined && ER_SHOWN_CLAIMS.includes(last.claim) && shownPagesOf(last.claim).includes(run.page) && !revisited.has(last.claim)) {
    // Plan 028 SI, measured in the browser (docs/completion/028-SI.md): a Pause then Play RESUMES the same run, so a
    // run can hold readings from before the answer; only a reading after the answer counts as showing it since.
    if (!shown.some((p) => p.claim === last.claim && Math.max(...p.seqs) > last.seq) && ranBetween(seen, run.page, last.seq, closeSeq)) out.push({ row: "R-er-suggest", claim: last.claim });
  }
  if (ER_GRAPH_BUTTONS[run.page] !== undefined && !erGraphPressed(seen, run.page) && mine !== undefined && erRunChanged(mine)) out.push({ row: "R-er-display", claim: null });
  if (ER_CONTROL_NUDGES.some((n) => n.page === run.page) && !erControlChanged(seen, run.page)) out.push({ row: "R-er-control", claim: null });
  return out;
}

// The anchor a nudge points at on its page, or null (it says words only).
export function erNudgeAnchor(row: string, page: string): string | null {
  switch (row) {
    case "R-er-first-run":
    case "R-er-suggest":
      return "play";
    case "R-er-display":
      return ER_GRAPH_BUTTONS[page] ?? null;
    case "R-er-control":
      return ER_CONTROL_NUDGES.find((n) => n.page === page)?.anchor ?? null;
    default:
      return null;
  }
}

// The wording row a nudge says on its page (R-er-control's is the page's), or null.
export function erNudgeWordsRow(rows: readonly ErSituationRow[], row: string, page: string): string | null {
  if (row === "R-er-control") return ER_CONTROL_NUDGES.find((n) => n.page === page)?.words ?? null;
  return rows.find((r) => r.id === row)?.words ?? null;
}

// Plan 028 SI: a nudge's pick held to its row (its move is not on a claims menu: situations.ts ER_NUDGE_MOVE). The page
// is a curriculum page; the anchor its row points at is one of the page's (the row tables, held to the layout by
// er-nudges.test.ts); a claim it names is a claim of the map, and for R-er-revisit and R-er-suggest one the student
// has answered.
export function checkErNudge(entries: readonly EvidenceEntry[], c: Pick<FloodCandidate, "row" | "page" | "claim" | "move">): { readonly ok: true } | { readonly ok: false; readonly code: "pick-not-within-reach" | "pick-not-available" | "pick-mismatch"; readonly reason: string } {
  const row = c.row as unknown as string;
  if (c.move !== "nudge:er") return { ok: false, code: "pick-mismatch", reason: `pick-mismatch: ${row} is carried by nudge:er, not ${c.move}` };
  if (!(ER_CURRICULUM_PAGE_IDS as readonly string[]).includes(c.page)) return { ok: false, code: "pick-not-within-reach", reason: `pick-not-within-reach: ${c.page} is not a curriculum page` };
  if ((row === "R-er-display" || row === "R-er-control") && erNudgeAnchor(row, c.page) === null) return { ok: false, code: "pick-not-within-reach", reason: `pick-not-within-reach: ${row} has no control on ${c.page}` };
  if (row === "R-er-revisit" || row === "R-er-suggest") {
    if (c.claim === null || !MAP_CLAIMS.some((x) => x.id === c.claim)) return { ok: false, code: "pick-not-within-reach", reason: `pick-not-within-reach: ${String(c.claim)} is not a claim of the map` };
    if (!answersOf(entries).some((a) => a.claim === c.claim)) return { ok: false, code: "pick-not-available", reason: `pick-not-available: ${c.claim} has no answer` };
  }
  return { ok: true };
}

export function createErSituationsReader(rows: readonly ErSituationRow[], opts: ErReaderOptions = {}): SituationsReader {
  const row = rows.find((r) => r.id === "R-er-card");
  const rowOf = (id: ErSituationRowId) => rows.find((r) => r.id === id);
  const wordsOf = (id: string, page: string): string | null => {
    const w = erNudgeWordsRow(rows, id, page);
    return w === null || opts.words === undefined ? null : opts.words(w);
  };
  const nudge = (r: ErSituationRow, claim: string | null, page: string, e: EvidenceEntry): FloodCandidate => {
    const anchor = erNudgeAnchor(r.id, page);
    return {
      row: r.id as unknown as FloodCandidate["row"],
      situation: r.situation as unknown as FloodCandidate["situation"],
      folded: null,
      move: r.move,
      claim,
      page,
      triggerSeq: e.seq,
      at: e.at,
      card: r.card,
      check: "reach",
      moment: null,
      points: anchor === null ? [] : [anchor],
      signPair: null,
    };
  };
  return {
    name: "evolution-readiness",
    rows: rows.map(erSchedulerRowOf),
    triggers: createErTriggerReader,
    // Plan 030 EP (the owner's round-4 BR4-E-mechanism = port): the run closes the intro rows read (rows-situations.ts
    // option `intro`, only with intro=1): EC7's fold's closes, a pause or a completion, as R-er-card's (this simulation's
    // own events only). Each run is named "<page>#<run>", so a run paused and resumed counts once.
    introCloses() {
      const runs = createErRunWatcher();
      return {
        observe(e) {
          if (e.kind === "student-event" && (e as { frame?: string }).frame !== undefined) return [];
          return runs.observe(e).closed.map((r) => ({ page: r.page, startedSeq: r.startedSeq, run: keyOf(r) }));
        },
      };
    },
    candidates() {
      const runs = createErRunWatcher();
      let page: string | null = null;
      let visit = 0;
      const once = new Set<string>();
      const first = (key: string): boolean => (once.has(`${visit}|${key}`) ? false : (once.add(`${visit}|${key}`), true));
      return {
        observe(e) {
          if (e.kind === "rung") {
            page = e.enteredRung;
            visit++;
          }
          if (e.kind === "student-event" && (e as { frame?: string }).frame !== undefined) return [];
          const change = runs.observe(e);
          const seen = runs.seen();
          const out: FloodCandidate[] = [];
          // R-er-first-run.
          const fr = rowOf("R-er-first-run");
          const p = e.rung ?? page;
          if (fr !== undefined && p !== null && e.kind === "student-event" && e.actor === "student" && FIRST_ACTS.has(e.name) && (ER_CURRICULUM_PAGE_IDS as readonly string[]).includes(p)) {
            if (!studentOn(seen, p).some((x) => x.name === "ModelStarted") && first(`R-er-first-run|${p}`)) out.push(nudge(fr, null, p, e));
          }
          // R-er-question.
          const qr = rowOf("R-er-question");
          for (const r of change.opened) {
            if (qr === undefined || opts.questionBand !== true || !ER_QUESTION_NUDGE_PAGES.includes(r.page) || wordsOf(qr.id, r.page) === null) continue;
            if (questionInForceAt(seen, r.page, e.seq + 1) === null && first(`R-er-question|${r.page}`)) out.push(nudge(qr, null, r.page, e));
          }
          for (const r of change.closed) {
            if (row !== undefined) {
              const claim = erCardClaimAt(seen, r);
              if (claim !== null) {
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
            }
            // Plan 028 SI: the nudges of a run's close.
            for (const n of erCloseNudges(seen, r, e.seq)) {
              const nr = rowOf(n.row);
              if (nr === undefined) continue;
              // Words only: not raised when the page may not show its words.
              if (n.row === "R-er-revisit" && wordsOf(n.row, r.page) === null) continue;
              if (!first(`${n.row}|${r.page}|${n.claim ?? ""}`)) continue;
              out.push(nudge(nr, n.claim, r.page, e));
            }
          }
          return out;
        },
      };
    },
    plan(c): RowsPlan {
      if ((c.row as unknown as string) === "R-er-card") {
        const p = erProposalOf(c.claim ?? "");
        return { kind: "card", pick: p.pick, intent: p.intent };
      }
      const id = c.row as unknown as string;
      const anchor = c.points[0] ?? null;
      const target = anchor === null ? null : ({ kind: "anchor", id: anchor } as const);
      const text = wordsOf(id, c.page);
      // Plan 028 FIN: a ring (`pulse`) on the pointed-at control after the point, so the cue is visible while Hazbot
      // points from his home corner (as flood's `ringed()` does, there only under its ladder; evo has no ladder, so
      // always). Cleared (clearPulse) with the goHome at the end of the hold.
      const now: Action[] = [
        ...(target === null ? [] : ([{ type: "lookAt", target }, { type: "pointAt", target }, { type: "pulse", anchor: target.id }] as Action[])),
        ...(text === null ? [] : ([{ type: "say", presenter: "hazbot", text }] as Action[])),
      ];
      if (now.length === 0) return { kind: "actions", pick: { claim: c.claim ?? "", move: c.move }, steps: [] };
      // R-er-revisit: a second bubble ER_REVISIT_STATEMENT_MS later, the statement's own words in quotation marks (kept
      // out of the wording row so each bubble keeps to the reading bar; marked "[draft]" as the row is).
      const statement =
        id === "R-er-revisit" && text !== null && c.claim !== null
          ? [{ waitMs: ER_REVISIT_STATEMENT_MS, actions: [{ type: "say", presenter: "hazbot", text: `\u201c${STATEMENT_WORDS.get(c.claim) ?? c.claim}\u201d${text.endsWith(" [draft]") ? " [draft]" : ""}` } as Action] }]
          : [];
      return { kind: "actions", pick: { claim: c.claim ?? "", move: c.move }, steps: [{ waitMs: 0, actions: now }, ...statement, { waitMs: ER_NUDGE_HOLD_MS, actions: [...(target === null ? [] : [{ type: "clearPulse" } as Action]), { type: "goHome" } as Action] }] };
    },
    check(entries, c) {
      if ((c.row as unknown as string) !== "R-er-card") return checkErNudge(entries, c);
      const r = checkErCard(entries, c.page, c.claim ?? "");
      return r.ok ? { ok: true } : { ok: false, code: r.code, reason: r.reason };
    },
    stale(entries, c) {
      const id = c.row as unknown as string;
      const after = c.triggerSeq + 1;
      if (id === "R-er-control" && erControlChanged(entries, c.page, after)) return "did it unaided first (changed the control)";
      if (id === "R-er-display" && erGraphPressed(entries, c.page, after)) return "did it unaided first (looked)";
      if (id === "R-er-first-run" && studentOn(entries, c.page).some((x) => x.name === "ModelStarted" && x.seq > c.triggerSeq)) return "did it unaided first (a run started)";
      if ((id === "R-er-revisit" || id === "R-er-suggest") && answersOf(entries).some((a) => a.claim === c.claim && a.seq > c.triggerSeq)) return "answered unaided first";
      return null;
    },
  };
}
