// Plan 019, unit A4: one statement-card mount for every simulation (plan 019 section 4 item 3). Both of today's mounts
// call it: wildfire's (features/statement.ts `mountStatement`, under the causal engine, which poses through this card)
// and the one on a simulation without an engine (features/flood-statement.ts `mountFloodStatement`, `statements=1`).
// The card itself is plan 007's (`createStatementCard`), unchanged; this file chooses its table from the page's
// curriculum (`statements`, K2) and hands the card its options.
//
// Which mount a page gets is decided by members, never by the simulation's key:
//  - a simulation with an engine (`adapter.engine`) poses through the engine's card (wildfire's `engine=causal`);
//  - a simulation with a facts member (S8; plan 019 A6) gets the `statements=1` card when its curriculum declares
//    statements that reach its pages (curricula/index.ts `curriculumFor`) and names no engine that poses them. The card
//    reads the record through that member (whether a run is open, D8). Plan 019, unit F2b: a simulation with an engine
//    may have a facts member too (wildfire's, read by the engine's card); its curriculum's `claims.engine` keeps it on
//    the engine's card (curricula/parts.ts `engineFreeFacts`).
import type { ClaimMap, Curriculum, CurriculumStatements, EvidenceEntry, SimRunLifecycle } from "@hazbot/contracts";
import { shownCitedNumbers } from "../evidence/runs";
import type { EvidenceRecord } from "../evidence/record";
// The revisit rule (claims/stances.ts), through the pass-through features may import (claims/unchanged.test.ts).
import { deriveRevisitsFrom, revisitBasisFrom, type RevisitLink, type RevisitMoment } from "../sims/flooding-model/facts/snapshot";
import { curriculumFor, resolveSim, type SimLike } from "../curricula/index";
import { engineFreeFacts } from "../curricula/parts";
import { createStatementCard, type RevisitView, type RunChoice, type StatementCard, type StatementCardOptions, type StatementTableLike } from "./statement";

// The page's curriculum's statements member, or null (no curriculum reaches the page, or it declares none).
export function statementsFor(sim: SimLike): CurriculumStatements | null {
  return curriculumFor(sim)?.statements ?? null;
}

// The page's curriculum, when its statements reach the page and the simulation has a facts member to read them with
// and no engine poses them: the statement card of `statements=1`. Null otherwise. (Unit A4 read "no engine" here until
// the facts member existed; unit F2b reads the facts member and the curriculum's engine together, engineFreeFacts.)
export function statementCurriculum(sim: SimLike): Curriculum | null {
  if (engineFreeFacts(resolveSim(sim)).facts === null) return null;
  const c = curriculumFor(sim);
  return c !== null && c.statements !== undefined ? c : null;
}

// The card, in the page's thinking region, over `table` (the curriculum's statements, or a table a mount widens with
// approved proposals: flood's FLOOD_TRIAD_STATEMENTS under triads=1).
export function mountStatementCard(region: HTMLElement, record: EvidenceRecord, table: StatementTableLike, options: StatementCardOptions = {}): StatementCard {
  return createStatementCard(region, record, table, options);
}

// ---- Plan 019, unit F2: the evidence request, "Why?" and bringing a claim back, on any simulation's card ----------
//
// The switches are flood's own (plan 018 I2's `ask=1`, I4's `revisit=1`; features/flood-statement.ts reads the same
// names): one switch per feature, off by default (TD4). Wildfire's engine card (features/statement.ts
// `mountStatement`) reads them here. The words are the common rows (W1, W2, W3: scaffold-wording-common.json), shown
// as their status allows (OD8: reused, statuses unchanged; a draft only with drafts=1, marked).
export const ASK_PARAM = "ask";
export const askOn = (search: string): boolean => new URLSearchParams(search).get(ASK_PARAM) === "1";
export const REVISIT_PARAM = "revisit";
export const revisitOn = (search: string): boolean => new URLSearchParams(search).get(REVISIT_PARAM) === "1";

// Whether a run of the simulation can bear on the statement (plan 018 M3, as amended (H1); D6): it has a claim record in
// the curriculum's claims map whose reveal (its counterpart's, for a misconception that points at one) is not
// cannot-show. flood-statement.ts `floodBearsOnRuns` is this rule over flood's map.
export function bearsOnRunsIn(map: Pick<ClaimMap, "claims">): (statementId: string) => boolean {
  const byId = new Map(map.claims.map((c) => [c.id, c]));
  return (statementId) => {
    const rec = byId.get(statementId);
    if (!rec) return false;
    const reveal = rec.reveal.kind === "see-counterpart" ? byId.get(rec.reveal.counterpart)?.reveal : rec.reveal;
    return reveal !== undefined && reveal.kind !== "cannot-show";
  };
}

// What the revisit rule reads, for a simulation whose card is not flood's `statements=1` card.
export interface RevisitRules<C extends string, H extends string> {
  // The approved statements (id and pages).
  readonly table: readonly { readonly id: string; readonly pages: readonly string[] }[];
  readonly map: Pick<ClaimMap, "claims">;
  // The simulation's facts: whether a run is open, and its seen-enough moments (from the same record).
  readonly runOpen: (entries: readonly EvidenceEntry[]) => boolean;
  readonly moments: (entries: readonly EvidenceEntry[]) => readonly RevisitMoment<C, H>[];
}

// Why statement `id` may not be brought back beside the run that started at `runRef` on page `page` now, or null when it
// may: flood's rule (flood-statement.ts `floodRevisitProblem`, plan 018 I4) over the simulation's members. A run that is
// open holds the card unless the moment is a pause of that same run (the fire stopped, OD9) and the run is paused now.
export function revisitProblem<C extends string, H extends string>(entries: readonly EvidenceEntry[], id: unknown, runRef: unknown, page: string | null, rules: RevisitRules<C, H>): string | null {
  const row = typeof id === "string" ? rules.table.find((s) => s.id === id) : undefined;
  if (row === undefined) return `${String(id)} is not an approved statement of this page's curriculum`;
  if (page === null || !row.pages.includes(page)) return `${row.id} is not a statement of this page (${String(page)})`;
  const claim = row.id;
  if (!rules.map.claims.some((c) => c.id === claim)) return `${claim} has no claim record, so no run can bring it back`;
  if (!entries.some((e) => e.kind === "statement" && e.response !== null && e.statementId === claim)) return `there is no earlier stance on ${claim}`;
  const basis = revisitBasisFrom(entries, rules.moments(entries), claim, page);
  if (basis === null) return `no run on ${page} has met ${claim}'s seen-enough moment since the latest stance on it`;
  if (runRef !== basis.moment.startedSeq) return `the run that last met ${claim}'s seen-enough moment started at seq ${basis.moment.startedSeq}, not ${String(runRef)}`;
  if (rules.runOpen(entries) && !(basis.moment.how === "pause" && pausedNow(entries))) return "a run is in progress";
  return null;
}

// Whether the open run's latest start or stop is a stop (the run is paused now).
function pausedNow(entries: readonly EvidenceEntry[]): boolean {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind !== "student-event") continue;
    if (e.name === "SimulationStopped") return true;
    if (e.name === "SimulationStarted") return false;
  }
  return false;
}

// What the brought-back card shows (the basis must hold): the earlier answer and its cited runs, and the new run as the
// card's picker describes it.
// Plan 020, unit PA4: with `lifecycle`, the earlier answer's cited runs are given as the student sees them (their
// started numbers, evidence/runs.ts `shownCitedNumbers`); without it, the record's numbers, as before.
export function revisitViewOf<C extends string, H extends string>(entries: readonly EvidenceEntry[], id: string, page: string, rules: RevisitRules<C, H>, runChoices: (entries: readonly EvidenceEntry[]) => readonly RunChoice[], lifecycle?: SimRunLifecycle): RevisitView | null {
  const basis = revisitBasisFrom(entries, rules.moments(entries), id, page);
  if (basis === null) return null;
  const run = basis.moment.run;
  const newRun = run === null ? null : (runChoices(entries).find((c) => c.run === run && c.item === undefined) ?? null);
  const earlier = entries.find((e) => e.seq === basis.earlier.seq);
  const refs = earlier !== undefined && "evidence" in earlier ? earlier.evidence : [];
  const citedRuns = lifecycle === undefined ? basis.earlier.citedRuns : shownCitedNumbers(entries, refs, lifecycle);
  return { earlier: { response: basis.earlier.response, citedRuns }, newRun };
}

// Every linked pair (claims/stances.ts, plan 018 I4's `deriveRevisits`, over the simulation's moments).
export function revisitsOf<C extends string, H extends string>(entries: readonly EvidenceEntry[], rules: RevisitRules<C, H>): RevisitLink<C, H>[] {
  return deriveRevisitsFrom(entries, rules.map.claims.map((c) => c.id), rules.moments(entries));
}
