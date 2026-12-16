// Plan 030 EP (the owner's round-4 answer BR4-E-mechanism = port, "port: give evo's rows path the three intro rows and
// the presenter, family-neutral"; docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json, rows as seen in
// docs/pedagogy/review/evo-round-4-2026-12-11/extra-sections.json): the intro sequence's three rows for the COMMON rows
// source (engine/external/rows-situations.ts), family-neutral. Flood raises the same rows inside its own situations
// (flood-situations.ts FLOOD_INTRO_*_ROW and introAtClose, unchanged); this module raises them by the same shared rules
// (evidence/intro-sequence.ts) for any curriculum on the rows path, given the family's run closes and its reader port.
// Pure: no DOM, no clock; it reads only the record so far.
//
//  - R-intro-runs / R-intro-save at a run's CLOSE on the page (the family's close: on Evolution Readiness the facts
//    fold's, a pause or a completion, as R-er-card's trigger): introNudgeAtClose over the page's closed runs (each run
//    counted once, however often it is paused and resumed), its saves, its save nudges, and whether the closing run
//    supports a TRUE sign of a row of the page (the reader port, INTRO_SAVE_COUNTS). R-intro-runs points at the
//    family's Start (`startAnchor`), R-intro-save at the page anchor `page:save-run`.
//  - R-intro-triad at a `saved` entry for a run of the page, at a page entry, and at a later close, while the page's
//    triad is owed and a save of the page exists; the presenter chooses the row at delivery (selectIntroTriad).
//  - Once per raising entry, as flood's.
// The rows are flood's row records (FLOOD_INTRO_*_ROW): the common scheduler reads their priority, card and dropWhen
// from flood-situations.ts `rowOf`, and applies the owner's budget rulings to them exactly as on flood (IT-budget,
// IF-budget, BR3-budget).
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import {
  INTRO_SAVE_ANCHOR,
  INTRO_SAVE_COUNTS,
  introHasClaim,
  introLiveFor,
  introNudgeAtClose,
  introRowsOnFor,
  introShown,
  savedFrom,
  saveNudgesOn,
  settledSigns,
  type IntroReader,
} from "../../evidence/intro-sequence";
import { FLOOD_INTRO_RUNS_ROW, FLOOD_INTRO_SAVE_ROW, FLOOD_INTRO_TRIAD_ROW, type FloodCandidate, type FloodSituationRow } from "./flood-situations";

export interface IntroRowsOptions {
  // The curriculum's intro rows that may be posed (introEligibleRows), its page list and page -> activity.
  readonly rows: readonly IntroTriadRow[];
  readonly pageOrder: readonly string[];
  readonly questionPages?: Readonly<Record<string, string>>;
  readonly reader: IntroReader;
  readonly faded?: (entries: readonly EvidenceEntry[]) => boolean;
  // The family's Start anchor (Evolution Readiness: "play", the anchor R-er-first-run points at).
  readonly startAnchor: string;
  // Plan 031, unit V (V5, with the owner's amendment of 2026-12-16, verbatim: "The second run should aim to trigger the run
  // saving loop and triad regardless."; docs/completion/031-V.md): the ordinal of the first closed run of the page that may
  // raise the save nudge; no intro triad is raised on the page before that many of its runs have closed either. Wildfire: 2
  // (its first run brings the Setup cue instead, sims/wildfire-model/scripts.ts cue-a2p3-setup). Absent: 1, as before
  // (Evolution Readiness on the rows path, unchanged).
  readonly saveFromRun?: number;
  // Plan 031, unit W (W3; the owner, 2026-12-16, verbatim: "prompt for run saving after the first run following the Setup tour
  // regardless of whether Setup was used."; docs/completion/031-W.md): the anchor of a tour stop whose words, once shown (a
  // `tour-words` entry naming it), let the next close raise the save nudge and the triad: a run of a page that closes after
  // that entry counts as if it were the page's `saveFromRun`-th. `saveFromRun` still holds as the fall-back (the stop never
  // shown: the student left the page, or the words were never placed). Wildfire: "terrain-button" (the Setup stop,
  // sims/wildfire-model/scripts.ts cue-a2p3-setup). Absent: only `saveFromRun`, as in unit V.
  readonly saveAfterWordsAt?: string;
}

// A run closing at an entry: its page, its start, and a key naming the run (to count each run once).
export interface IntroClose {
  readonly page: string;
  readonly startedSeq: number;
  readonly run: string;
}

export interface IntroRaiser {
  // The intro candidates entry `e` raises, given the runs it closes and whether it enters a page.
  observe(e: EvidenceEntry, o: { readonly closes: readonly IntroClose[]; readonly pageEntered: boolean; readonly page: string | null }): FloodCandidate[];
  // Plan 030 BR2 (the owner: ordinary statement cards wait until the intro triad is answered), on the rows path: whether
  // the intro sequence is live on page `p` (rows offered, not faded, no intro triad answered there).
  live(p: string): boolean;
}

export function createIntroRaiser(o: IntroRowsOptions): IntroRaiser {
  const seen: EvidenceEntry[] = [];
  const closedRuns = new Map<string, Set<string>>();
  const once = new Set<string>();
  const from = o.saveFromRun ?? 1;
  // Plan 031, unit W (W3): the runs of each page closed after the words at `saveAfterWordsAt` were shown.
  const closedAfterWords = new Map<string, Set<string>>();
  const wordsSeq = (): number | null => {
    if (o.saveAfterWordsAt === undefined) return null;
    const w = seen.find((x) => x.kind === "tour-words" && x.anchor === o.saveAfterWordsAt);
    return w === undefined ? null : w.seq;
  };
  // Whether page `p`'s save nudge and triad are released: `saveFromRun` runs of it have closed, or (W3) one closed after the words.
  const released = (p: string, closed: number): boolean => closed >= from || (closedAfterWords.get(p)?.size ?? 0) > 0;
  // Plan 030 EA (the owner's round-5 EP-scope-per-page = once): one intro triad per activity (introRowsOnFor).
  const rowsOn = (p: string) => introRowsOnFor(seen, o.rows, p, o.pageOrder, o.questionPages);
  const faded = () => o.faded?.(seen) ?? false;
  const done = (rows: readonly IntroTriadRow[]) => introShown(seen, rows).size > 0 || faded();
  const make = (row: FloodSituationRow, e: EvidenceEntry, p: string, extra: Partial<FloodCandidate> = {}): FloodCandidate => ({
    row: row.id,
    situation: row.situation,
    folded: null,
    move: row.move,
    claim: null,
    page: p,
    triggerSeq: e.seq,
    at: e.at,
    card: row.card,
    check: "reach",
    moment: null,
    points: [],
    signPair: null,
    ...extra,
  });
  const add = (out: FloodCandidate[], c: FloodCandidate) => {
    const k = `${c.row}|${c.triggerSeq}`;
    if (once.has(k)) return;
    once.add(k);
    out.push(c);
  };
  const triad = (e: EvidenceEntry, p: string, out: FloodCandidate[]) => {
    const rows = rowsOn(p);
    // Plan 031 iteration 3, I3-F3: no intro triad for a student who already has a claim (evidence/intro-sequence.ts introHasClaim).
    if (rows.length === 0 || done(rows) || savedFrom(seen, p).length === 0 || introHasClaim(seen)) return;
    // Plan 031, unit V (V5): not before the page's `saveFromRun`-th run has closed.
    // Plan 031, unit W (W3): or a run of it has closed after the words at `saveAfterWordsAt`.
    if (!released(p, closedRuns.get(p)?.size ?? 0)) return;
    add(out, make(FLOOD_INTRO_TRIAD_ROW, e, p, { triad: rows[0]!.id }));
  };
  return {
    observe(e, x) {
      seen.push(e);
      const out: FloodCandidate[] = [];
      for (const c of x.closes) {
        const rows = rowsOn(c.page);
        if (rows.length === 0) continue;
        const runs = closedRuns.get(c.page) ?? closedRuns.set(c.page, new Set()).get(c.page)!;
        runs.add(c.run);
        // Plan 031, unit W (W3): a close after the words at `saveAfterWordsAt`.
        const w = wordsSeq();
        if (w !== null && e.seq > w) (closedAfterWords.get(c.page) ?? closedAfterWords.set(c.page, new Set()).get(c.page)!).add(c.run);
        const saved = savedFrom(seen, c.page).length;
        // Plan 031, unit V (V5): a close before the page's `saveFromRun`-th raises no nudge.
        // Plan 031, unit W (W3): or one closing after the words at `saveAfterWordsAt` may. Was: `runs.size < from ? null : ...`.
        const nudge = !released(c.page, runs.size) ? null : introNudgeAtClose({
          closed: runs.size,
          saved,
          done: done(rows),
          saveNudges: saveNudgesOn(seen, c.page),
          supports: settledSigns(rows, o.reader(seen, c.page, c.startedSeq, null), INTRO_SAVE_COUNTS).length > 0,
        });
        if (nudge === "R-intro-save") add(out, make(FLOOD_INTRO_SAVE_ROW, e, c.page, { points: [INTRO_SAVE_ANCHOR] }));
        else if (nudge === "R-intro-runs") add(out, make(FLOOD_INTRO_RUNS_ROW, e, c.page, { points: [o.startAnchor] }));
        if (!done(rows) && saved > 0) triad(e, c.page, out);
      }
      const p = x.page;
      if (p !== null && ((e.kind === "saved" && e.page === p && e.frame === undefined) || x.pageEntered)) triad(e, p, out);
      return out;
    },
    live(p) {
      // Plan 031 I3-F3: not live once the student has a claim and no triad was put up (introLiveFor).
      return introLiveFor(seen, rowsOn(p), faded());
    },
  };
}
