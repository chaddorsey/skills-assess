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
  // Plan 028, unit SQ (unit MEDIA's proposal, docs/completion/028-MEDIA.md section 4; plan 028 section 8e): where each
  // image comes from, one per image in `images` order, for a picture whose images differ in source (a model still
  // beside an open photo). Absent: every image is `source`, as for every picture before this field.
  readonly imageSources?: readonly ContextPictureSource[];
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
  // Plan 020, unit FR2: wording row ids shown after `sentences` only where the page has a model tab (the curriculum's
  // `companions` declares one for the page and `companion=` names only declared ones: W-FR-open-aff-3, "try the Lab
  // tab"). Absent: none.
  readonly companionSentences?: readonly string[];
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
  // curriculum's `questions` member (K16, plan 020 unit CQ1), so the five questions are stored once; null for the open
  // deck. Plan 020, unit FR2 (G-4 A, round 3): a page card may name its activity too, and then ends on the same card.
  readonly question: string | null;
  // The pages whose re-open control re-opens this deck (an activity's pages; the open page). Absent or empty: none.
  readonly reopenOn?: readonly string[];
}

// Plan 020, unit FR2 (docs/pedagogy/review/framing-flood-2026-12-09.md; plan 020, "Owner's decisions review, round 3"):
// the framing lines of the activity pages, by the page they show on. Every entry is a wording row id (W-FR-*), shown only
// as features/scaffold-words.ts allows.
export interface ContextTourCaption {
  // The anchor the tour step rings (`pulse <anchor>`): the caption is shown at the first step that rings it.
  readonly anchor: string;
  readonly row: string;
}
export interface ContextFraming {
  // G-1 A: page -> the lines under the central question on the question card of the deck shown on that page (its frame
  // line or lines, then any invitation line, G-3 A). Read by features/context.ts, only with context=1.
  readonly cards: { readonly [page: string]: readonly string[] };
  // G-2 B (the owner's change): page -> the caption rows on that page's tour (`tour-<page>`). Read by
  // features/tour-captions.ts, only with tour=1. A page with no tour has none.
  readonly tourCaptions: { readonly [page: string]: readonly ContextTourCaption[] };
}

export interface CurriculumContext {
  readonly decks: readonly ContextDeck[];
  // Plan 020, unit FR2: the framing lines (above). Absent: no frame line and no tour caption.
  readonly framing?: ContextFraming;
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
