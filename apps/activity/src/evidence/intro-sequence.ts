// Plan 030, unit U6 (docs/plans/2026-12-10-030-intro-triads-investigation.md B3, B6): the INTRO SEQUENCE's shared pure
// predicates, family-neutral (flood is the first user, not a special case; the Lab, evo and wildfire plug in later
// through the same predicates and their own reader port, plan 030 U9 and U10a). Pure: no DOM, no clock, no timer, no
// simulation; every input is the record and plain tables.
//
// WHERE IT LIVES (a departure from B3.4/B6, which name features/intro-sequence.ts): the flood situations
// (engine/external/flood-situations.ts) raise the intro rows and may import nothing from features/
// (actions/import-graph.test.ts, "engine/external imports no ... feature"), and claims/unchanged.test.ts pins which
// modules outside src/claims import from it, so the predicates are here, beside the record readers (evidence/), and
// features/intro-sequence.ts (the page mount) re-exports them; flood's reader is sims/flooding-model/facts/intro-reader.ts.
//
// THE SEQUENCE (B3; the owner's addendum governs; round 2's scope, INTRO_SCOPE_MODEL_PAGES below, bounds it): on an
// activity's ANCHOR page (the first page of the intro scope, in the activity, on which an eligible intro row is
// offered), (1) R-intro-runs, a
// wordless point at Start at a run's close, toward N runs; (2) R-intro-save, a wordless point at the save control at a
// run's close inside the save window, when the run supports a TRUE sign of an eligible row; (3) after the student's
// `saved` entry for a run of the page, at the next quiet moment with no run open, the intro triad, chosen by the saved
// run; (4) the pick, the card, the student cites the saved run (existing).
//
// "Nothing reacts to a save" (plan 005 R6/R21) is LIFTED here, and only here, for exactly two uses (the owner's answer
// to plan 030 B9 Q11, 2026-12-10, "Yes to all five intro triad recommendations"; plan 030 "Owner's answers"): the save
// nudge is dropped by a save (and does not fire once the page has one), and the intro triad is selected and posed after
// a save, by the saved run. Nothing else reads a `saved` entry.
import type { EvidenceEntry, IntroTriadRow, SavedEntry, SimRunLifecycle } from "@hazbot/contracts";

// ---- The switch. Plan 030 EA (the owner's round-5 R5-merge, "Merge and leave intro=1 on for testing"): ON by default in
// flood's and Evolution Readiness's defaults profiles (defaults.ts); `intro=0` in the URL turns it off. Was: in no defaults
// profile (plan 030 "Owner's answers"; a profile carrying it was a bail-out). Comments elsewhere that still say "in no
// defaults profile" describe the state before EA.
export const INTRO_PARAM = "intro";
export const introOn = (search: string): boolean => new URLSearchParams(search).get(INTRO_PARAM) === "1";

// ---- The open questions' values (plan 030 B9). Each is ONE constant a later answer changes.
// B9 Q2 (DECIDED by the owner, 2026-12-10): N = 3. The save nudge may fire from run N - 1 = 2; N is the cap before the
// fallback.
export const INTRO_RUNS_N = 3;
// B9 Q5 (DECIDED by the owner, 2026-12-10), fallback (i): no run by N shows an eligible statement -> one more run
// (R-intro-runs once more, at run N), then after run N + 1 a save nudge for the latest run anyway.
export const INTRO_SAVE_ANYWAY_AFTER_RUN = INTRO_RUNS_N + 1;
// B3.2 limits: at most twice per activity (once per run: it is raised only at a run's close).
export const INTRO_SAVE_NUDGES_MAX = 2;
// THE OWNER'S ROUND-2 ANSWERS (2026-12-10, the review page docs/pedagogy/review/evo-round-2-2026-12-10 in the main
// checkout, section "intro triads", answers in docs/pedagogy/review/answers-2026-12-10-evo-round-2/responses.json;
// recorded in plan 030 "Owner's second direction"). Each value below is the owner's, no longer the orchestrator's default.
//
// B9 Q5, second half: row IT-discount, "Does 'a saved run supports a statement' include a run that shows a false
// statement to be false?", context "Default: the save nudge looks only for true statements the run shows; choosing the
// triad may use either." The owner chose "yes" = "That default". So, as before and now DECIDED: the save nudge counts
// only a TRUE sign a run supports; selection may use any sign the saved run settles (a true one preferred). Nothing
// more than that option says is implemented (docs/completion/030-R2.md, Part 1).
export type IntroSignCount = "true-signs" | "any-sign";
export const INTRO_SAVE_COUNTS: IntroSignCount = "true-signs";
export const INTRO_SELECT_COUNTS: IntroSignCount = "any-sign";
// B9 Q3 (DECIDED by the owner, 2026-12-10, round 1) gave "once per activity, on its first model page", faded after two
// unprompted cites. The owner's second direction (plan 030, 2026-12-10 about 23:55 EST: "the intro triad concept is
// something we want to fade after a few pages -- it should return to our prior paradigm after the first couple pages")
// REPLACES the page part: see INTRO_SCOPE_MODEL_PAGES below. The cite fade is kept as an additional early exit.
export const INTRO_FADE_CITES = 2;
// B9 Q5b: row IT-budget, "Should the intro triad take the run's one card, ahead of the ordinary statement card, with the
// two nudges counted as moves?": the owner chose "yes" (DECIDED). R-intro-runs / R-intro-save are moves that count
// against the run's moves and the visit's cap; the intro triad takes the run's one card (ranked ahead of R-card). Read
// by engine/external/flood-scheduler.ts (options introNudgesUseMoves, introTriadTakesCard).
export const INTRO_NUDGES_USE_MOVES = true;
export const INTRO_TRIAD_TAKES_CARD = true;
// Row IF-budget, "If the student waits after run 2 before saving, the run's card and the two nudges can use up the
// visit's four moves, and the intro triad then waits for the next visit": the owner chose "exempt" = "Let the intro
// triad through anyway" (DECIDED). So the intro triad is never SUPPRESSED by the budget: neither by the visit's cap of
// moves, nor (since in the owner's measured case run 2's card and save point have also filled that run's moves and its
// one card, and either would hold it just the same) by the run's moves or the run's card. It still USES them when it is
// delivered (IT-budget: it is the run's card, so a later R-card of the run is suppressed). It still waits for the quiet
// moment and never comes while a run plays (D8). Read by flood-scheduler.ts (option introTriadOverBudget).
export const INTRO_TRIAD_OVER_BUDGET = true;
// Row BR3-budget (plan 030 BR4; the owner's round-3 page, docs/pedagogy/review/answers-2026-12-11-evo-round-3/
// responses.json, rows as seen in docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json), "After the intro
// triad is answered, should an ordinary statement card be able to follow in the same visit?": the owner chose "follow" =
// "Yes: intro moves do not count against the limit" (DECIDED). The limit is the page visit's cap of moves (D4
// maxVisitMoves, 4 on flood). So the runs nudge, the save nudge and the intro triad are outside that cap: they are not
// counted in it, and it does not hold them back (as a counterclaim is outside it, plan 020 PA1). Nothing else changes:
// the nudges are still moves of the run's budget and the intro triad still takes the run's one card (IT-budget), and
// the intro triad is still never suppressed by the budget (IF-budget). Read by flood-scheduler.ts (option
// introUsesVisitCap).
export const INTRO_MOVES_USE_VISIT_CAP = false;
// B9 Q4: row IT-verdict, "After the run, should anything tell the student what the run showed?": the owner chose "no"
// = "No verdict, as today" (DECIDED). Nothing in the sequence says what a run showed; the card's "nothing judges the
// reply" stands. (A constant only so that the answer is named in one place; nothing reads it as true.)
export const INTRO_VERDICT = false as const;
// B9 Q9/Q6: row IT-picker, "When the student opens the card, should the evidence picker point at or pre-select the run
// they saved?": the owner chose "none" = "Neither" (DECIDED). The picker is as it is today; nothing is built for it.
export const INTRO_PICKER_POINT = false as const;
// B9 Q10: row IT-unknown, "May the two Lab statements whose truth is recorded as unknown (ST-F-034, ST-F-035) be used
// in an intro triad?": the owner chose "no" (DECIDED). Enforced by the authoring check, rule IT3 (scripts/
// pedagogy-intro-triads.mjs: every sign's G1 truth exactly true or false), pinned by scripts/pedagogy-intro-triads.test.mjs
// ("IT-unknown ..."); nothing at run time reads truth beyond the generated `truths`.

// ---- Scope (plan 030 "Owner's second direction", Part 3 of round 2; docs/completion/030-R2.md): the intro sequence
// (R-intro-runs, R-intro-save, the intro triad) is eligible ONLY on the first INTRO_SCOPE_MODEL_PAGES model pages of a
// curriculum, counted in the curriculum's page order (K12 `pageOrder`; a curriculum without one: its K1 page list).
// Every page there is a model page (each family's page order lists only the pages that embed its simulation: flood
// FLOOD_PAGE_ORDER, wildfire WILDFIRE_PAGE_ORDER, evo ER_PAGE_ORDER on er-028; the Lab face has no order and lists its
// two pages). Defined on the list, never on page ids. On every later page nothing of the sequence fires, and posing is
// exactly the prior paradigm (the ordinary statement card and triads by their existing rules). Within the scope, one
// intro triad per activity, as before (the anchor: the first in-scope page of the activity offering a row).
export const INTRO_SCOPE_MODEL_PAGES = 2;
export function introScopePages(pageOrder: readonly string[], n: number = INTRO_SCOPE_MODEL_PAGES): readonly string[] {
  return pageOrder.slice(0, Math.max(0, n));
}

// ---- The rows a page may pose.

// The activity of a page: the curriculum's K16 `questions.pages` where it names the page, else the `a<n>` of the id.
export function introActivityOf(page: string, questionPages?: Readonly<Record<string, string>>): string | null {
  return questionPages?.[page] ?? /^(a\d+)p\d+$/.exec(page)?.[1] ?? null;
}

// The rows that may be posed at all: APPROVED, or PROPOSED with drafts=1 (a proposed row is shown only with drafts=1,
// as every proposed member; a curriculum listing "introTriads" in its `drafts` makes every row proposed).
// Plan 030 EP (the owner's round-4 BR4-E-IE-a1p3, -a1p4-A, -a1p4-B = candidate, "keep as a candidate until its reader
// exists"): a CANDIDATE row (every sign's reader now computable, checked by IT6) is posable with intro=1 alone, like an
// approved row; it is NOT approved (the owner's approval is asked in docs/completion/030-EP-rows.json).
export function introEligibleRows(rows: readonly IntroTriadRow[], o: { readonly drafts: boolean; readonly memberIsDraft?: boolean }): IntroTriadRow[] {
  return rows.filter((r) => o.drafts || ((r.status === "APPROVED" || r.status === "CANDIDATE") && o.memberIsDraft !== true));
}

// B3, as scoped by round 2: the anchor page of an activity: the first page of the intro SCOPE (introScopePages), in the
// activity, on which a row is offered (its generated `pages`: offered in full and achievable). Null when none is in scope.
export function introAnchorPage(rows: readonly IntroTriadRow[], activity: string, pageOrder: readonly string[], questionPages?: Readonly<Record<string, string>>, scope: number = INTRO_SCOPE_MODEL_PAGES): string | null {
  const pages = new Set(rows.filter((r) => r.activity === activity).flatMap((r) => r.pages));
  return introScopePages(pageOrder, scope).find((p) => introActivityOf(p, questionPages) === activity && pages.has(p)) ?? null;
}

// The rows posed on `page`: `page` in the intro scope, and the row of its activity and offered there. Empty on every
// page past the scope (round 2: the prior paradigm there).
// Plan 030 EP (the owner's round-4 BR4-E-scope = confirm, "Evolution Readiness's intro pages would be a1p3 ... and
// a1p4 ..., its first two model pages", with candidate rows for each): EACH intro-scope page that offers a row poses its
// own intro triad, even when two scope pages share an activity (evo's a1p3 and a1p4 are both activity a1). Was: only
// the activity's anchor page (introAnchorPage, the first such page) posed, so a1p4 would have posed nothing. On flood the
// two scope pages are different activities (a1p7, a2p1) and every row is offered on one of them only, so flood's rows of
// each page are unchanged.
export function introRowsOn(rows: readonly IntroTriadRow[], page: string, pageOrder: readonly string[], questionPages?: Readonly<Record<string, string>>, scope: number = INTRO_SCOPE_MODEL_PAGES): IntroTriadRow[] {
  if (!introScopePages(pageOrder, scope).includes(page)) return [];
  const activity = introActivityOf(page, questionPages);
  if (activity === null) return [];
  return rows.filter((r) => r.activity === activity && r.pages.includes(page));
}

// Plan 030 EA (the owner's round-5 EP-scope-per-page = once, label "once: one per activity (a1p4 would then pose nothing
// after a1p3)"; docs/pedagogy/review/answers-2026-12-11-intro-round-5/responses.json): ONE intro triad per activity.
// The rows posed on `page` given the record so far: introRowsOn's, or none once the record shows an intro row of the
// same activity put up on ANOTHER page of the intro scope. So on Evolution Readiness (a1p3 and a1p4 both activity a1)
// a1p4 poses nothing after a1p3 has posed IE-1, and a1p3 nothing after a1p4 has posed IE-2 or IE-3; a page whose
// activity's triad was never put up elsewhere still poses its own. Was (EP, BR4-E-scope): each scope page posed its own
// whatever the other had done. Flood is unchanged: its two scope pages are different activities.
export function introRowsOnFor(entries: readonly EvidenceEntry[], rows: readonly IntroTriadRow[], page: string, pageOrder: readonly string[], questionPages?: Readonly<Record<string, string>>, scope: number = INTRO_SCOPE_MODEL_PAGES): IntroTriadRow[] {
  const here = introRowsOn(rows, page, pageOrder, questionPages, scope);
  if (here.length === 0) return here;
  const activity = here[0]!.activity;
  const elsewhere = introScopePages(pageOrder, scope)
    .filter((p) => p !== page)
    .flatMap((p) => introRowsOn(rows, p, pageOrder, questionPages, scope))
    .filter((r) => r.activity === activity && !here.includes(r));
  return elsewhere.length > 0 && introShown(entries, elsewhere).size > 0 ? [] : here;
}

// The intro rows the record shows were put up: an `action-dispatched` showSigns whose ideas are exactly a row's signs,
// in order (features/statement-family.ts `triadsShown`, the same reading over intro rows).
export function introShown(entries: readonly EvidenceEntry[], rows: readonly { readonly id: string; readonly signs: readonly string[] }[]): Set<string> {
  const out = new Set<string>();
  for (const e of entries) {
    if (e.kind !== "action-dispatched" || e.action.type !== "showSigns") continue;
    const ideas = e.action.signs.map((s) => s.idea);
    for (const r of rows) if (r.signs.length === ideas.length && r.signs.every((s, i) => s === ideas[i])) out.add(r.id);
  }
  return out;
}

// Plan 030 BR2 (the owner on the first browser run, 2026-12-11: BR-cmm-clash yes, and "ordinary statement cards wait
// until the intro triad is answered"): whether an intro triad of `rows` has been ANSWERED: a statement answer (any
// response) whose support is an intro row's (`decisionKey` "intro:<row id>:..."), i.e. the student answered the card the
// intro triad's pick opened.
export function introTriadAnswered(entries: readonly EvidenceEntry[], rows: readonly { readonly id: string }[]): boolean {
  const keys = new Map<number, string>();
  for (const e of entries) if (e.kind === "support" && typeof e.decisionKey === "string" && e.decisionKey.startsWith("intro:")) keys.set(e.seq, e.decisionKey);
  if (keys.size === 0) return false;
  return entries.some((e) => {
    if (e.kind !== "statement" || e.response === null || typeof e.supportSeq !== "number") return false;
    const k = keys.get(e.supportSeq);
    return k !== undefined && rows.some((r) => k.startsWith(`intro:${r.id}:`));
  });
}

// Plan 030 EP (the owner's round-4 answer R4-card-over-signs = wait, "Yes: the ordinary card waits until the signs are
// cleared"; docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json, rows as seen in
// docs/pedagogy/review/evo-round-4-2026-12-11/extra-sections.json): whether an intro triad's signs are on the screen
// now, read from the record: the latest `showSigns` whose ideas are exactly a row of `rows` (the page's intro
// rows; introShown's reading), made on the current visit (after the latest `rung` entry and the latest `session`: a page
// change or a load rebuilds the stage, so no sign survives it), and NOT followed by a `familyLeave` naming every one
// of its siblings (the family's own leave, features/intro-sequence.ts: the intro presenter sends the intro triad's
// siblings away at the first Start after the triad is answered or passed by). A lowered sign (`lowerSigns`) is still on
// the screen: it rests, it does not leave (features/family.ts `lowerSigns`).
export function introSignsUp(entries: readonly EvidenceEntry[], rows: readonly { readonly id: string; readonly signs: readonly string[] }[]): boolean {
  if (rows.length === 0) return false;
  let shown: Set<string> | null = null;
  for (const e of entries) {
    if (e.kind === "rung" || e.kind === "session") {
      shown = null;
      continue;
    }
    if (e.kind !== "action-dispatched") continue;
    if (e.action.type === "showSigns") {
      const ideas = e.action.signs.map((x) => x.idea);
      const isIntro = rows.some((r) => r.signs.length === ideas.length && r.signs.every((x, i) => x === ideas[i]));
      // Any other showing on the page replaces the signs (features/family.ts showSigns stows a sign it does not name).
      shown = isIntro ? new Set(e.action.signs.map((x) => x.sibling as string)) : null;
    } else if (e.action.type === "familyLeave" && shown !== null) {
      for (const sb of e.action.siblings) shown.delete(sb as string);
      if (shown.size === 0) shown = null;
    }
  }
  return shown !== null;
}

// ---- Runs and saves.

export interface IntroClosedRun {
  readonly startedSeq: number;
  // The entry that ended or cut it.
  readonly closedSeq: number;
  readonly page: string | null;
}

// The runs closed (completed, or cut by the student) on `page`, in order, by the simulation's run lifecycle. A run
// abandoned by a load of the page (`observeSession`) is not a close the student made and is not counted.
export function closedRunsOn(entries: readonly EvidenceEntry[], page: string, lifecycle: SimRunLifecycle): IntroClosedRun[] {
  const tracker = lifecycle.create();
  const starts = new Map<number, string | null>();
  const out: IntroClosedRun[] = [];
  for (const e of entries) {
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (e.kind !== "student-event") continue;
    // A companion frame's events are not this simulation's runs.
    if ((e as { frame?: unknown }).frame !== undefined) continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started") starts.set(t.startedSeq, e.rung);
    else if (t.kind === "completed" || t.kind === "abandoned") {
      const p = starts.get(t.startedSeq) ?? null;
      if (p === page) out.push({ startedSeq: t.startedSeq, closedSeq: e.seq, page: p });
    }
  }
  return out;
}

// The items saved from runs of `page` and still on the shelf (a `saved` minus a later `unsaved` of its item), oldest
// first; a companion's items (`frame`) are not the page's simulation's.
export function savedFrom(entries: readonly EvidenceEntry[], page: string): SavedEntry[] {
  const removed = new Map<string, number>();
  for (const e of entries) if (e.kind === "unsaved") removed.set(e.item, e.seq);
  return entries.filter((e): e is SavedEntry => e.kind === "saved" && e.page === page && e.frame === undefined && !((removed.get(e.item) ?? -1) > e.seq));
}

// ---- The reader port (B3.4 `supportsOf`): the statement ids a run of `page` has SHOWN ENOUGH of, by a computable reader
// (flood: claims/intro-flood-reader.ts over deriveSeenEnough). `pausedSeq` (a saved moment): only reads at or before it.
// "Shown" is not a verdict: for a true statement it is support, for a false one it is discounting (A5.3).
export type IntroReader = (entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null) => readonly string[];

// The signs of `rows` a run's shown ids settle, by `count` ("true-signs": only true signs; "any-sign": any).
export function settledSigns(rows: readonly IntroTriadRow[], shown: readonly string[], count: IntroSignCount): string[] {
  const out = new Set<string>();
  for (const r of rows) r.signs.forEach((s, i) => (shown.includes(s) && (count === "any-sign" || r.truths[i] === true) ? out.add(s) : null));
  return [...out];
}

// ---- Step 1 and 2: which nudge a run's close raises (B3.1, B3.2, with B9 Q2 and Q5 as above).

export type IntroNudge = "R-intro-runs" | "R-intro-save";
export interface IntroCloseState {
  // Closed runs on the page, counting this one.
  readonly closed: number;
  // Items saved from the page's runs (still on the shelf).
  readonly saved: number;
  // An intro triad of the activity was put up, or the sequence faded.
  readonly done: boolean;
  // Save nudges already delivered for the page.
  readonly saveNudges: number;
  // The closing run supports a sign that counts (INTRO_SAVE_COUNTS) of a row of the page.
  readonly supports: boolean;
}
// Plan 031 iteration 3, I3-F2 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "iteration 3";
// the owner, 2026-12-14: "prompt the user to save a run (flash it and have the robot point -- pointing upward if perched
// at home), then bring out the triad right after the run is saved"): the save nudge comes after the student's FIRST
// closed run of the page, whatever that run shows, while nothing is saved from the page; at most INTRO_SAVE_NUDGES_MAX
// per page (once per run: it is raised only at a run's close). R-intro-runs (the runs point at Start) is never raised
// any more (the owner's flow puts the save first; plan 031's I3-T1 "after the tour Hazbot points at Start" is unit T's).
// Was (plan 030 B3.1/B3.2 with B9 Q2 and Q5): R-intro-runs after runs 1..N, R-intro-save from run N-1 only when the
// closing run supported a TRUE sign of a row, or after run N+1 anyway (the run-4 fallback); a page whose intro triad
// was put up got neither. Rejected: keeping the true-sign wait (the owner's order is save first, then the triad, chosen
// by whatever run was saved; selectIntroTriad's own fallback (i) still poses a row when the saved run settles none).
// `supports`, `done` and `n` are no longer read; kept in the shape so callers still type.
export function introNudgeAtClose(s: IntroCloseState, _n: number = INTRO_RUNS_N): IntroNudge | null {
  if (s.saved > 0) return null;
  if (s.closed >= 1 && s.saveNudges < INTRO_SAVE_NUDGES_MAX) return "R-intro-save";
  return null;
}

// ---- Plan 030 round 3 (the owner's R2-Q3, 2026-12-11, "yes": "Should the intro nudge after a run that flooded nothing
// point (wordless) at the Amount of Rain or Storm Duration control the page tells them to set, instead of at Start?";
// docs/completion/030-R3.md Q3): WHERE R-intro-runs points. Family-neutral: the family's port says whether the closing
// run showed nothing (flood: its series never above 1 acre), what the page prescribes (flood: the page table's
// `prescribed`, the source the authoring check's IT13 reads), the values the run used, and the anchor of a setting
// (flood: its G14 affordance's anchor target). The point goes to the first prescribed setting, in the page's order,
// whose value the run did not use and that has an anchor; otherwise (the run showed something, or that is unknown, or
// the run used every prescribed value, or the page prescribes nothing) to Start, as before.
export interface IntroPrescribedSetting {
  readonly setting: string;
  readonly values: readonly string[];
}
export function introRunsPoint(o: {
  // true: the run showed nothing; false or null (no series): not known to have shown nothing.
  readonly showedNothing: boolean | null;
  readonly prescribed: readonly IntroPrescribedSetting[];
  // The run's own value of each setting (null: not recorded).
  readonly used: Readonly<Record<string, string | null>>;
  readonly anchorOf: (setting: string) => string | null;
  readonly start: string;
}): string {
  if (o.showedNothing !== true) return o.start;
  for (const p of o.prescribed) {
    const v = o.used[p.setting] ?? null;
    if (v !== null && p.values.includes(v)) continue;
    const a = o.anchorOf(p.setting);
    if (a !== null) return a;
  }
  return o.start;
}

// Save nudges delivered on `page`: the `pointAt` actions at the save control's page anchor there.
// Plan 031 iteration 3 (I3-F2, I3-N9): the save control is the stable anchor `runs:save` (features/page-anchors.ts
// FLOW_PAGE_ANCHORS, unit N). Was "page:save-run" (still counted below, so an older record's nudges still count).
export const INTRO_SAVE_ANCHOR = "runs:save";
export const INTRO_SAVE_ANCHOR_OLD = "page:save-run";
export function saveNudgesOn(entries: readonly EvidenceEntry[], page: string): number {
  return entries.filter((e) => {
    if (e.kind !== "action-dispatched" || e.rung !== page || e.action.type !== "pointAt") return false;
    const id = (e.action as { target?: { id?: unknown } }).target?.id;
    return id === INTRO_SAVE_ANCHOR || id === INTRO_SAVE_ANCHOR_OLD;
  }).length;
}

// ---- Plan 031 iteration 3, I3-F3: the intro triad only for a student with no claim yet. The owner: "bring out the
// triad right after the run is saved if the user has not yet made a claim". A claim: any claim card in the record
// (evidence/claims.ts claimsOf: a pinned statement, an "I think" or a posted "I claim", on any page) that has not been
// discarded or removed (`removed: true`). Read from the record only, so it holds across a reload.
// (Folded here, not through evidence/claims.ts, so the situations under engine/external keep their import rule:
// actions/import-graph.test.ts reads evidence/saved.ts, which evidence/claims.ts imports, as touching the DOM.)
export function introHasClaim(entries: readonly EvidenceEntry[]): boolean {
  const latest = new Map<string, boolean>();
  for (const e of entries) if (e.kind === "thinking" && typeof e.claim === "string") latest.set(e.claim, e.removed === true);
  return [...latest.values()].some((removed) => !removed);
}

// Plan 030 BR2's "live" (ordinary statement cards wait while it is), with I3-F3: the page offers rows, the sequence has
// not faded, no intro triad of the rows was answered, and the triad is still owed: put up already, or the student has no
// claim (a student with a claim gets no triad, so nothing waits for it). Shared by every raiser.
export function introLiveFor(entries: readonly EvidenceEntry[], rows: readonly IntroTriadRow[], faded: boolean): boolean {
  if (rows.length === 0 || faded || introTriadAnswered(entries, rows)) return false;
  return introShown(entries, rows).size > 0 || !introHasClaim(entries);
}


// ---- Step 3: the row, chosen by the saved run (B3.3), pure.

export interface IntroChoice {
  readonly row: IntroTriadRow;
  // The sign the poser takes as its target (a sign the saved run settles when there is one, a true one first; else the
  // row's first sign the page may pose).
  readonly target: string;
  // The saved item that chose it (the latest save when none qualified: fallback (i)).
  readonly item: string;
  // Whether the saved run settles a sign of the row (false: fallback (i), B9 Q5).
  readonly supported: boolean;
  // The decision key its support carries: "intro:<row>:<saved item>" (B3.3).
  readonly decisionKey: string;
}

export function selectIntroTriad(o: {
  readonly entries: readonly EvidenceEntry[];
  readonly page: string;
  // The page's rows (introRowsOn over the eligible rows), in authored order.
  readonly rows: readonly IntroTriadRow[];
  readonly reader: IntroReader;
  // Whether the page's poser may take `sign` as its target (the statement is of the page). Default: any.
  readonly targetOk?: (sign: string) => boolean;
  readonly count?: IntroSignCount;
}): IntroChoice | null {
  const shownRows = introShown(o.entries, o.rows);
  if (shownRows.size > 0) return null; // once per activity: a row of the page was put up
  const rows = o.rows;
  const saves = savedFrom(o.entries, o.page);
  if (rows.length === 0 || saves.length === 0) return null;
  const ok = o.targetOk ?? (() => true);
  const count = o.count ?? INTRO_SELECT_COUNTS;
  const choose = (row: IntroTriadRow, settled: readonly string[], item: string, supported: boolean): IntroChoice | null => {
    const ordered = [...row.signs.filter((s, i) => settled.includes(s) && row.truths[i]), ...row.signs.filter((s, i) => settled.includes(s) && !row.truths[i]), ...row.signs];
    const target = ordered.find(ok);
    return target === undefined ? null : { row, target, item, supported, decisionKey: `intro:${row.id}:${item}` };
  };
  // Newest save first (B3.3 steps 2 and 3).
  for (const s of [...saves].reverse()) {
    const shown = o.reader(o.entries, o.page, s.startedSeq, s.pausedSeq);
    const settles = (r: IntroTriadRow) => r.signs.filter((x, i) => shown.includes(x) && (count === "any-sign" || r.truths[i]));
    const withTrue = rows.find((r) => settles(r).some((x) => r.truths[r.signs.indexOf(x)]));
    const any = withTrue ?? rows.find((r) => settles(r).length > 0);
    if (any !== undefined) {
      const c = choose(any, settles(any), s.item, true);
      if (c !== null) return c;
    }
  }
  // Fallback (i) (B9 Q5, decided): the first row anyway, by the latest save.
  for (const r of rows) {
    const c = choose(r, [], saves[saves.length - 1]!.item, false);
    if (c !== null) return c;
  }
  return null;
}

// ---- The fade (B9 Q3, decided): the student has twice, unprompted, cited a saved run in an Agree/Disagree. An answer
// is unprompted when it carries no support (`supportSeq` null: no rule or Hazbot posed the statement). A cited run is
// saved when a `saved` entry names its run: by item (`{kind: "item"}`), or by the ordinal of a completed run whose start
// a `saved` entry names (`runs`: the completed runs' ordinals and start seqs, evidence/runs.ts deriveRunCores).
export function introFaded(entries: readonly EvidenceEntry[], runs: readonly { readonly run: number; readonly startedSeq: number }[], cites: number = INTRO_FADE_CITES): boolean {
  const savedItems = new Set<string>();
  const savedStarts = new Set<number>();
  let n = 0;
  for (const e of entries) {
    if (e.kind === "saved") {
      savedItems.add(e.item);
      savedStarts.add(e.startedSeq);
      continue;
    }
    if (e.kind !== "statement" || (e.response !== "agree" && e.response !== "disagree") || e.supportSeq !== null) continue;
    const cited = e.evidence.some((x) => (x.kind === "item" && savedItems.has(x.item)) || (x.kind === "run" && savedStarts.has(runs.find((r) => r.run === x.run)?.startedSeq ?? -1)) || (x.kind === "runPoint" && savedStarts.has(x.startedSeq)));
    if (cited && ++n >= cites) return true;
  }
  return false;
}
