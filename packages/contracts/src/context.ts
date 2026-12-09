// Plan 020, unit CX1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, "Owner's request: context
// before each activity"; the review sheet docs/pedagogy/review/activity-context-flood-2026-12-08.md and its "Owner's
// answers (2026-12-08, verbatim)"): the curriculum member `context`, a common member read by
// apps/activity/src/features/context.ts. Any curriculum (flood today; wildfire and the Lab later) adds slide sets by
// data alone: decks keyed by a page, each slide naming wording rows by id and a picture by path.
//
// Const types only (contracts exports no function, K4). Every word is a wording row id (a ScaffoldWordRow of the
// member's own `wording`, or of the curriculum's K5 table, or of the common table), so a slide's words show only as
// apps/activity/src/features/scaffold-words.ts allows: approved rows always, draft rows only with drafts=1, marked.
import type { ScaffoldWordRow } from "./statements/scaffold-wording-flood";

// Where a slide's picture comes from (recorded per picture in apps/activity/public/context/SOURCES.md):
//  - module: one of the module's own pictures (the owner, 2026-12-08: "The module's pictures are cleared for use in
//    this context"), committed under apps/activity/public/context/;
//  - model: a still of the simulation itself, captured once at the page's preset and committed;
//  - clip: a frame already committed with the opening clip (apps/activity/public/opening/), with its credits;
//  - open: an openly licensed or public-domain picture from elsewhere (the owner, 2026-12-08, for the slides the module
//    could not supply), committed with its source, licence and any required attribution (`credit`).
export const CONTEXT_PICTURE_SOURCES = ["module", "model", "clip", "open"] as const;
export type ContextPictureSource = (typeof CONTEXT_PICTURE_SOURCES)[number];

export interface ContextPicture {
  readonly source: ContextPictureSource;
  // Served paths (the page's public folder), shown side by side in this order (a pair: before and after).
  readonly images: readonly string[];
  // The attribution line a licence requires (CC BY, CC BY-SA), shown small under the picture as fixed source text (not
  // a wording row: it is the source's own credit, apps/activity/public/context/SOURCES.md). Absent: none required.
  readonly credit?: string;
}

export interface ContextSlide {
  // Unique within its deck; the record names no slide by id (only how far the student went, by number).
  readonly id: string;
  // Wording row ids. A slide whose title may not be shown here is left out of the deck.
  readonly title: string;
  readonly sentences: readonly string[];
  // null: no picture. `needsPicture` then says what the review sheet names that is not held (shown nowhere).
  readonly picture: ContextPicture | null;
  readonly needsPicture?: string;
  // The picture's alt text, a wording row id (W-CX-<slide>-alt); empty alt while its words may not be shown.
  readonly alt?: string;
  // Shown only when the opening's clip is not in the same modal (the sheet's best guess for Activity 1, slide 1).
  readonly withoutClip?: boolean;
}

// `activity`: an activity's deck, on its first app page, ending on the central question card.
// `page-card`: one slide, on a later page where something new appears (the sheet's Q-M6).
// `open`: the open page's orientation slides, only for a student whose record holds no dismissed activity deck.
export const CONTEXT_DECK_KINDS = ["activity", "page-card", "open"] as const;
export type ContextDeckKind = (typeof CONTEXT_DECK_KINDS)[number];

export interface ContextDeck {
  // The record's key for the deck (once per deck per record). Unique across the member.
  readonly id: string;
  readonly kind: ContextDeckKind;
  // The page it shows on (an activity's first app page, a page card's page, or the open page).
  readonly page: string;
  readonly slides: readonly ContextSlide[];
  // An activity deck's last card: the activity id (a<n>) whose approved central question it shows, read from the
  // curriculum's `questions` member (K16, plan 020 unit CQ1), so the five questions are stored once; null for a page
  // card or the open deck.
  readonly question: string | null;
  // The pages whose re-open control re-opens this deck (an activity's pages; the open page). Absent or empty: none.
  readonly reopenOn?: readonly string[];
}

export interface CurriculumContext {
  readonly decks: readonly ContextDeck[];
  // The member's own wording rows (W-CX-*), read before the curriculum's K5 table and the common table.
  readonly wording: readonly ScaffoldWordRow[];
  // The deck's controls, as wording row ids.
  readonly controls: {
    readonly back: string;
    readonly next: string;
    readonly dot: string;
    readonly reopen: string;
    readonly questionTitle: string;
  };
}

// The `context` record entry's phases (evidence.ts, ContextEntry), and what put a deck up.
export const CONTEXT_PHASES = ["shown", "dismissed"] as const;
export type ContextPhase = (typeof CONTEXT_PHASES)[number];
export const CONTEXT_TRIGGERS = ["entry", "reopen"] as const;
export type ContextTrigger = (typeof CONTEXT_TRIGGERS)[number];
