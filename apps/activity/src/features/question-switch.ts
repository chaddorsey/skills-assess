// Plan 020, unit CQ1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, section A; the owner,
// verbatim: "The question should stay at the top center of the screen."): the `question=1` switch's parsing only. The
// central question itself (features/question.ts) is loaded on demand by main.ts through `loadQuestion`, so without the
// switch none of it exists and nothing on the page changes (no element, no style, no record entry).
//
// In flood's defaults profile since plan 020 unit PA2 (defaults.ts); was "In no defaults profile yet". Not in wildfire's or the Lab's.

export const QUESTION_PARAM = "question";
export const questionOn = (search: string): boolean => new URLSearchParams(search).get(QUESTION_PARAM) === "1";

// Loads the feature's module only with the switch on (main.ts passes `() => import("./features/question")`); null,
// and the loader never called, without it.
export function loadQuestion<T>(search: string, load: () => Promise<T>): Promise<T> | null {
  return questionOn(search) ? load() : null;
}

// ---- Where the page's question comes from (pure; read from the curriculum's K16 member) -------------------------

// The member as this module reads it (contracts CurriculumQuestions), kept structural so the switch needs no feature.
export interface QuestionsMemberLike {
  // Plan 031, unit W1: `status` (contracts CurriculumQuestionRow): a "proposed" row is shown only with drafts=1.
  readonly rows: readonly { readonly id: string; readonly activity: string; readonly text: string; readonly pages: readonly string[]; readonly status?: string }[];
  readonly pages: { readonly [page: string]: string };
  readonly open: readonly string[];
}

export type QuestionPlace =
  // An activity page: its activity's approved question, fixed (the student cannot edit it: the owner's Q-A2).
  // Plan 031, unit W1: `draft` true when the row is proposed (shown only with drafts=1, marked); absent: approved.
  | { readonly kind: "activity"; readonly activity: string; readonly id: string; readonly text: string; readonly draft?: true }
  // A page with no fixed question (the open page): the student writes one, or chooses one of `rows`.
  | { readonly kind: "open" }
  // Nothing is shown; `why` is the stated reason, phrased to follow "question=1 is refused: ".
  | { readonly kind: "none"; readonly why: string };

// Plan 031, unit W1 (docs/completion/031-W.md): `search`, the page's merged parameters: a PROPOSED row (wildfire's drafted
// question) is shown only with drafts=1 (the repo's draft switch, features/scaffold-words.ts `draftsOn`), as a draft;
// without it the page shows nothing and says why. Absent (every caller before W1 that does not pass it): "", so a
// proposed row is never shown. An approved row is shown as before, whatever the search.
export function questionPlace(member: QuestionsMemberLike | undefined, curriculumId: string | null, page: string, search = ""): QuestionPlace {
  if (member === undefined) return { kind: "none", why: curriculumId === null ? "the simulation names no curriculum" : `the curriculum "${curriculumId}" has no questions member` };
  if (member.open.includes(page)) return { kind: "open" };
  const activity = member.pages[page];
  if (activity === undefined) return { kind: "none", why: `page ${page} is in no activity of the curriculum "${curriculumId}"` };
  const row = member.rows.find((r) => r.activity === activity);
  if (!row) return { kind: "none", why: `activity ${activity} has no question` };
  if (row.status === "proposed") {
    if (new URLSearchParams(search).get("drafts") !== "1") return { kind: "none", why: `activity ${activity}'s question ${row.id} is proposed, not approved (shown only with drafts=1)` };
    return { kind: "activity", activity, id: row.id, text: row.text, draft: true };
  }
  return { kind: "activity", activity, id: row.id, text: row.text };
}

// ---- The band at the top of the page -------------------------------------------------------------------------------
//
// The question sits at the top centre of the screen in a band of its own: the surface's top padding grows by
// QUESTION_BAND_PX, so the simulation, our columns and Hazbot's home all start below it and the question covers none of
// them. Reserved at boot (main.ts, before the simulation's frame lays out) only when the switch is on and the page shows
// a question; the style is injected here (index.html is unchanged), so without the switch nothing exists.
export const QUESTION_BAND_PX = 58;
export const QUESTION_STYLE_ID = "central-question-style";
// Plan 020, unit PA2 (best guess, "use your best guesses to proceed"; docs/completion/020-PA2.md): with the band on, the
// flood/Lab left stack (index.html `.surface-left`: the thinking region above the saved-runs shelf) is 58 px shorter.
// The thinking region took 39 px of it, and the words box's Save ended 17 px below the region's fold at 1440x900. The
// shelf takes the loss instead: its floor (`--saved-min-height`, 230 px in index.html) is lowered by just enough for
// Save to sit inside the region at 1440x900. The words box is unchanged. Without the band, nothing changes.
// Plan 020, round 3, SHELF (the owner: "raise the limit a little"; docs/completion/020-SM1.md): 248, was 212. At 212
// an opened run card did not fit the shelf's list (e2e/flood-saved-runs.spec.ts, flood a2p1 with the profile and
// notebook= off: the first card's bottom 615.3 px against the list's 596 at 1440x900, 512.7 against 496 at 1280x800,
// so 18.3 and 15.7 px over). Each px the floor rises above the shelf's height moves the list's top (and the card) up one px. A first
// try at 236 moved the card at 1440x900 only 13.1 px (615.3 -> 602.2, still 5.2 over): there the shelf was 223 px,
// not at the old floor. So 248 (= 223 + 18.3 + about 7): about 6.8 px left at 1440x900 and about 20 px at 1280x800 (that
// shelf was at 212). The cost: in this layout the words box's Save is again below the region's fold at 1440x900 (the
// region scrolls), as it already was at 1280x800. The layout exists only with the
// question band and NO notebook: flood's profile has notebook=1 since plan 021 OX5, where the shelf is a notebook tab
// and this floor does not apply (features/notebook.ts `.notebook-page > .saved-runs`).
export const QUESTION_BAND_SHELF_MIN_PX = 248;

export function reserveQuestionBand(root: HTMLElement): void {
  if (!document.getElementById(QUESTION_STYLE_ID)) {
    const style = document.createElement("style");
    style.id = QUESTION_STYLE_ID;
    style.textContent =
      `.surface[data-question] { padding-top: calc(var(--pad-top) + ${QUESTION_BAND_PX}px); }\n` +
      `.surface[data-question] .surface-left { --saved-min-height: ${QUESTION_BAND_SHELF_MIN_PX}px; }`;
    document.head.append(style);
  }
  root.dataset.question = "on";
}
