// Plan 029, unit U6 (docs/plans/2026-12-10-029-intro-triads-investigation.md B3, B6): the INTRO SEQUENCE's shared pure
// predicates, family-neutral (flood is the first user, not a special case; the Lab, evo and wildfire plug in later
// through the same predicates and their own reader port, plan 029 U9 and U10a). Pure: no DOM, no clock, no timer, no
// simulation; every input is the record and plain tables.
//
// WHERE IT LIVES (a departure from B3.4/B6, which name features/intro-sequence.ts): the flood situations
// (engine/external/flood-situations.ts) raise the intro rows and may import nothing from features/
// (actions/import-graph.test.ts, "engine/external imports no ... feature"), and claims/unchanged.test.ts pins which
// modules outside src/claims import from it, so the predicates are here, beside the record readers (evidence/), and
// features/intro-sequence.ts (the page mount) re-exports them; flood's reader is sims/flooding-model/facts/intro-reader.ts.
//
// THE SEQUENCE (B3; the owner's addendum governs): on an activity's ANCHOR page (its first model page: the first page of
// the curriculum's page order, in the activity, on which an eligible intro row is offered in full), (1) R-intro-runs, a
// wordless point at Start at a run's close, toward N runs; (2) R-intro-save, a wordless point at the save control at a
// run's close inside the save window, when the run supports a TRUE sign of an eligible row; (3) after the student's
// `saved` entry for a run of the page, at the next quiet moment with no run open, the intro triad, chosen by the saved
// run; (4) the pick, the card, the student cites the saved run (existing).
//
// "Nothing reacts to a save" (plan 005 R6/R21) is LIFTED here, and only here, for exactly two uses (the owner's answer
// to plan 029 B9 Q11, 2026-12-10, "Yes to all five intro triad recommendations"; plan 029 "Owner's answers"): the save
// nudge is dropped by a save (and does not fire once the page has one), and the intro triad is selected and posed after
// a save, by the saved run. Nothing else reads a `saved` entry.
import type { EvidenceEntry, IntroTriadRow, SavedEntry, SimRunLifecycle } from "@hazbot/contracts";

// ---- The switch (in no defaults profile: plan 029 "Owner's answers"; a profile carrying it is a bail-out).
export const INTRO_PARAM = "intro";
export const introOn = (search: string): boolean => new URLSearchParams(search).get(INTRO_PARAM) === "1";

// ---- The open questions' values (plan 029 B9). Each is ONE constant a later answer changes.
// B9 Q2 (DECIDED by the owner, 2026-12-10): N = 3. The save nudge may fire from run N - 1 = 2; N is the cap before the
// fallback.
export const INTRO_RUNS_N = 3;
// B9 Q5 (DECIDED by the owner, 2026-12-10), fallback (i): no run by N shows an eligible statement -> one more run
// (R-intro-runs once more, at run N), then after run N + 1 a save nudge for the latest run anyway.
export const INTRO_SAVE_ANYWAY_AFTER_RUN = INTRO_RUNS_N + 1;
// B3.2 limits: at most twice per activity (once per run: it is raised only at a run's close).
export const INTRO_SAVE_NUDGES_MAX = 2;
// B9 Q5, second half (OPEN; the orchestrator's default): the save nudge counts only a TRUE sign a run supports;
// selection may use any sign the saved run settles (a true one preferred).
export type IntroSignCount = "true-signs" | "any-sign";
export const INTRO_SAVE_COUNTS: IntroSignCount = "true-signs";
export const INTRO_SELECT_COUNTS: IntroSignCount = "any-sign";
// B9 Q3 (DECIDED by the owner, 2026-12-10): once per activity, on its first model page; skipped once the student has
// twice, unprompted, cited a saved run in an Agree/Disagree.
export const INTRO_FADE_CITES = 2;
// B9 Q5b (OPEN; the orchestrator's default, as recommended): the intro triad takes the run's ONE card (ahead of R-card),
// and R-intro-runs / R-intro-save are moves that count against the run's moves and the visit's cap. Measured
// consequence (docs/completion/029-U1-U8.md, "Budget"): on a run whose close raises a card and a display point, the
// nudge is suppressed by "two moves already this run"; a triad raised after that run's card was delivered waits for the
// next run's budget. Read by engine/external/flood-scheduler.ts (options introNudgesUseMoves, introTriadTakesCard).
export const INTRO_NUDGES_USE_MOVES = true;
export const INTRO_TRIAD_TAKES_CARD = true;
// B9 Q4 (OPEN; default): no verdict. Nothing in the sequence says what a run showed; the card's "nothing judges the
// reply" stands. (A constant only so that the default is named in one place; nothing reads it as true.)
export const INTRO_VERDICT = false as const;
// B9 Q9/Q6 (OPEN; default): the card's evidence picker is neither pre-selected nor pointed at. Nothing is built for it.
export const INTRO_PICKER_POINT = false as const;

// ---- The rows a page may pose.

// The activity of a page: the curriculum's K16 `questions.pages` where it names the page, else the `a<n>` of the id.
export function introActivityOf(page: string, questionPages?: Readonly<Record<string, string>>): string | null {
  return questionPages?.[page] ?? /^(a\d+)p\d+$/.exec(page)?.[1] ?? null;
}

// The rows that may be posed at all: APPROVED, or PROPOSED with drafts=1 (a proposed row is shown only with drafts=1,
// as every proposed member; a curriculum listing "introTriads" in its `drafts` makes every row proposed).
export function introEligibleRows(rows: readonly IntroTriadRow[], o: { readonly drafts: boolean; readonly memberIsDraft?: boolean }): IntroTriadRow[] {
  return rows.filter((r) => o.drafts || (r.status === "APPROVED" && o.memberIsDraft !== true));
}

// B3: the anchor page of an activity: the first page of `pageOrder`, in the activity, on which a row is offered in full.
export function introAnchorPage(rows: readonly IntroTriadRow[], activity: string, pageOrder: readonly string[], questionPages?: Readonly<Record<string, string>>): string | null {
  const pages = new Set(rows.filter((r) => r.activity === activity).flatMap((r) => r.pages));
  return pageOrder.find((p) => introActivityOf(p, questionPages) === activity && pages.has(p)) ?? null;
}

// The rows posed on `page`: offered in full there (IT5), and `page` its activity's anchor.
export function introRowsOn(rows: readonly IntroTriadRow[], page: string, pageOrder: readonly string[], questionPages?: Readonly<Record<string, string>>): IntroTriadRow[] {
  const activity = introActivityOf(page, questionPages);
  if (activity === null || introAnchorPage(rows, activity, pageOrder, questionPages) !== page) return [];
  return rows.filter((r) => r.activity === activity && r.pages.includes(page));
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
export function introNudgeAtClose(s: IntroCloseState, n: number = INTRO_RUNS_N): IntroNudge | null {
  if (s.done || s.saved > 0) return null;
  if (s.closed >= n - 1 && s.saveNudges < INTRO_SAVE_NUDGES_MAX && (s.supports || s.closed >= n + 1)) return "R-intro-save";
  if (s.closed <= n) return "R-intro-runs";
  return null;
}

// Save nudges delivered on `page`: the `pointAt` actions at the save control's page anchor there.
export const INTRO_SAVE_ANCHOR = "page:save-run";
export function saveNudgesOn(entries: readonly EvidenceEntry[], page: string): number {
  return entries.filter((e) => e.kind === "action-dispatched" && e.rung === page && e.action.type === "pointAt" && (e.action as { target?: { id?: unknown } }).target?.id === INTRO_SAVE_ANCHOR).length;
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
