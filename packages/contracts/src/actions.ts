// The closed action vocabulary (R13), its tiers (R16), sources (R14) and
// presenters (R25). Types and constant tables only — no behaviour lives here.
// The dispatcher (apps/activity/src/actions) is the only thing that realises
// an action; the script language and every other source are table-driven from
// ACTION_SPECS so the vocabulary is stated exactly once.

export const TIERS = ["indicate", "view", "annotate", "gate", "operate", "edit"] as const;
export type Tier = (typeof TIERS)[number];

export const SOURCES = ["script", "rules", "model"] as const;
export type Source = (typeof SOURCES)[number];

// `sibling` presents the family's signs (plan 008, amendment 5). Speech
// (`say`, `setPrompt`) keeps its own two-value list: sibling speech is
// designed and built later (plan 008, amendment 2, "2A").
export const PRESENTERS = ["hazbot", "activity", "sibling"] as const;
export type Presenter = (typeof PRESENTERS)[number];
export const SPEECH_PRESENTERS = ["hazbot", "activity"] as const satisfies readonly Presenter[];
export type SpeechPresenter = (typeof SPEECH_PRESENTERS)[number];

import { RAISE_STYLES, SIBLINGS, SIGN_LAYOUTS, TABLE_ENTRANCES } from "./family";
import type { IdeaId, RaiseStyle, SiblingId, Sign, SignLayout, TableEntrance } from "./family";

// Wildfire's closed lists live in `./sims/wildfire-model.ts` (plan 004, unit
// S7; K3) and are re-exported here under their old names and values, so
// every existing import of them compiles unchanged.
export * from "./sims/wildfire-model";
import { ANCHOR_IDS, ANY_ANCHOR_IDS, GRAPH_SERIES, PREDICATE_NAMES, REGION_NAMES, EXTRA_ANCHOR_IDS } from "./sims/wildfire-model";
import type { FLOOD_ANCHORS, FLOOD_GRAPH_SERIES, FLOOD_REGION_NAMES } from "./sims/flooding-model";
import type { CBIO_ANCHORS, CBIO_GRAPH_SERIES, CBIO_REGION_NAMES } from "./sims/connected-bio-spaces";
// Plan 016, unit L1: the Lab water model's anchors and regions join the unions (types only).
import type { LAB_ANCHORS, LAB_REGION_NAMES } from "./sims/lab";
// Plan 022, unit ER2: the Evolution Readiness anchors, regions and graph series join the unions (types only).
import type { ER_ANCHORS, ER_GRAPH_SERIES, ER_REGION_NAMES } from "./sims/evolution-readiness";

// A table's ids as a union of literals, or nothing while the table is typed
// with plain strings (flood's tables are, until S9 fills them `as const`), so
// that a not-yet-literal table never widens a shared type to `string`.
type LiteralKeys<T> = string extends keyof T ? never : Extract<keyof T, string>;
type LiteralItems<T extends readonly unknown[]> = string extends T[number] ? never : Extract<T[number], string>;

// The shared types are the union across simulations (K3). Which ids a given
// simulation accepts is decided at run time by its own vocabulary (the
// validator is made from it), never by these types. A new simulation adds its
// table to each union here.
//
// `AnchorId` is the gate list (`cover`, `uncover`, `hold`, `operate`):
// Concord's ten. No other simulation names gate anchors yet.
export type AnchorId = (typeof ANCHOR_IDS)[number];
export type ExtraAnchorId = (typeof EXTRA_ANCHOR_IDS)[number];
// Every anchor Hazbot may attend to, in any simulation.
//
// Which actions accept which list is decided here, once:
//  - a target of kind `anchor` (moveTo, stepTo, lookAt, pointAt) and `pulse`
//    accept ANY anchor of the simulation's vocabulary — they only draw
//    attention (indicate tier);
//  - `cover`, `uncover`, `hold` and `operate` accept the vocabulary's gate
//    anchors ONLY (wildfire: Concord's ten). The shield, the hold predicates
//    (PREDICATE_NEEDS) and the upstream-contract spec are built on those ten;
//    no predicate needs the graph tab; and the engine never gates or operates
//    the graph (it opens it with `openGraph`).
export type AnyAnchorId = (typeof ANY_ANCHOR_IDS)[number] | LiteralKeys<typeof FLOOD_ANCHORS> | LiteralKeys<typeof CBIO_ANCHORS> | LiteralKeys<typeof LAB_ANCHORS> | LiteralKeys<typeof ER_ANCHORS>;

// Places on our own surface a target may name.
// `thinking` is the thinking box's own region (Unit E4); empty unless the page URL carries engine=causal.
// `tray-card` (plan 018, unit RC1): the card Hazbot ushers in the resource tray, the tray on the side of the
// simulation opposite our column (flood, resources=1 only). It names one card: the tray's item marked as ushered (the
// card that last arrived, or the "about this model" note when it is relevant); it does not currently exist when the
// page has no tray or the tray marks no item.
export const SURFACE_IDS = ["home", "prompt", "sim", "thinking", "tray-card"] as const;
export type SurfaceId = (typeof SURFACE_IDS)[number];

// A named region of the simulation (wildfire: derived from cell state; see
// REGION_NAMES). The union across simulations (K3).
export type RegionName = (typeof REGION_NAMES)[number] | LiteralItems<typeof FLOOD_REGION_NAMES> | LiteralItems<typeof CBIO_REGION_NAMES> | LiteralItems<typeof LAB_REGION_NAMES> | LiteralItems<typeof ER_REGION_NAMES>;

export interface RegionRef {
  readonly name: RegionName;
  readonly index?: number;
}

// A line on the simulation's own graph (plan KE3): one series (wildfire: one
// zone's, GRAPH_SERIES), and either the whole line or its steepest stretch.
// The union across simulations (K3).
export type GraphSeries = (typeof GRAPH_SERIES)[number] | LiteralItems<typeof FLOOD_GRAPH_SERIES> | LiteralItems<typeof CBIO_GRAPH_SERIES> | LiteralItems<typeof ER_GRAPH_SERIES>;
export const GRAPH_STRETCHES = ["whole", "steepest"] as const;
export type GraphStretch = (typeof GRAPH_STRETCHES)[number];
// How much of the run the graph shows (Unit E11, plan amendment 58): every
// hour ("all") or the simulation's default, the most recent twenty points
// ("recent").
export const GRAPH_RANGES = ["all", "recent"] as const;
export type GraphRange = (typeof GRAPH_RANGES)[number];

export type Target =
  | { readonly kind: "anchor"; readonly id: AnyAnchorId }
  | { readonly kind: "surface"; readonly id: SurfaceId }
  | { readonly kind: "region"; readonly region: RegionRef }
  | { readonly kind: "graph"; readonly series: GraphSeries; readonly stretch: GraphStretch };

export const TARGET_KINDS = ["anchor", "surface", "region", "graph"] as const;
export type TargetKind = (typeof TARGET_KINDS)[number];

export const HIGHLIGHT_STYLES = ["tint", "outline", "blink"] as const;
export type HighlightStyle = (typeof HIGHLIGHT_STYLES)[number];

export const EMOTES = ["react-positive", "react-concern", "celebrate"] as const;
export type Emote = (typeof EMOTES)[number];

// Predicates over the event stream (PREDICATE_NAMES, wildfire's; K3 keeps
// this type wildfire's: no other simulation has predicates in plan 004).
export type PredicateName = (typeof PREDICATE_NAMES)[number];

// The controls a student must be able to reach for a predicate to come true.
// The dispatcher rejects a hold whose predicate needs a control that is
// currently covered or held by something other than the hold itself.
export const PREDICATE_NEEDS: { readonly [P in PredicateName]: readonly AnchorId[] } = {
  "sim.runStarted": ["start-button"],
  "sim.runEnded": ["start-button"],
  "sim.restarted": ["restart-button"],
  "sim.sparkPlaced": ["spark-button"],
  "sim.setupChanged": ["terrain-button"],
  "sim.setupChangedThenRun": ["terrain-button", "start-button"],
};

// The page's predicates (plan 008, amendment 8; finding 5): things the page
// itself observes, not a simulation. Separate from every simulation's
// PREDICATE_NAMES and with no PREDICATE_NEEDS row (no control is needed for
// one to come true). A script's `wait for` and `on` accept them on every
// simulation; a hold's `until` does not (a hold waits on the simulation).
//  - `family.signPicked`: the student picked a sign of the family (each pick
//    through the family's pick layer; the page needs `?family=`).
// Plan 007's later page predicates join this table.
//  - `owl.answered`: the student sent a response to the question the owl holds (the page needs `owl=1`).
export const PAGE_PREDICATE_NAMES = ["family.signPicked", "owl.answered"] as const;
export type PagePredicateName = (typeof PAGE_PREDICATE_NAMES)[number];

// ---- The actions -----------------------------------------------------------

// indicate — move, look, point, speak, cue. Changes nothing but attention.
// `moveTo` and `goHome` float; `stepTo` is the same journey on foot (the
// walking clip), reserved for select moves (plan KE3, owner decision 17).
export interface MoveToAction { readonly type: "moveTo"; readonly target: Target }
export interface StepToAction { readonly type: "stepTo"; readonly target: Target }
export interface LookAtAction { readonly type: "lookAt"; readonly target: Target }
export interface PointAtAction { readonly type: "pointAt"; readonly target: Target }
export interface EmoteAction { readonly type: "emote"; readonly name: Emote }
export interface GoHomeAction { readonly type: "goHome" }
// A nonverbal cue on a control (R24). Any anchor, extras included.
export interface PulseAction { readonly type: "pulse"; readonly anchor: AnyAnchorId }
// End every pulse ring (owner, 2026-11-23: a pulse stays on, pulsing, until
// cleared — the ladder clears it when its episode ends).
export interface ClearPulseAction { readonly type: "clearPulse" }
// Words. `presenter` says whether Hazbot (a bubble at its head) or the
// activity (the prompt area) is speaking.
export interface SayAction {
  readonly type: "say";
  readonly presenter: SpeechPresenter;
  readonly text: string;
}

// view — direct the simulation's camera without changing the experiment (R29).
export interface ViewAction { readonly type: "view"; readonly region: RegionRef }
export interface RestoreViewAction { readonly type: "restoreView" }
// Open or close the simulation's graph panel (plan KE3, owner decision 11).
// The record attributes the resulting ChartTabShown / ChartTabHidden to Hazbot.
export interface OpenGraphAction { readonly type: "openGraph" }
export interface CloseGraphAction { readonly type: "closeGraph" }
// Show all the run's hours on the graph, or only the recent ones, by pressing
// the graph's own "Show All Data" / "Show Recent Data" control (Unit E11, plan
// amendment 58: a view action — it changes what is shown, not the experiment).
// The record attributes the resulting GraphDataRangeToggled to Hazbot.
export interface SetGraphRangeAction { readonly type: "setGraphRange"; readonly range: GraphRange }

// annotate — highlight a region inside the simulation's own rendering (K12).
export interface HighlightAction {
  readonly type: "highlight";
  readonly region: RegionRef;
  readonly style: HighlightStyle;
}
export interface ClearHighlightAction { readonly type: "clearHighlight" }
// Mark a line in the graph's own drawing (patch 0003, owner decision 12).
export interface HighlightGraphAction {
  readonly type: "highlightGraph";
  readonly series: GraphSeries;
  readonly stretch: GraphStretch;
}
export interface ClearGraphHighlightAction { readonly type: "clearGraphHighlight" }

// gate — covers and holds. A hold is presented by the activity only (OD2).
export interface CoverAction { readonly type: "cover"; readonly anchor: AnchorId }
export interface UncoverAction { readonly type: "uncover"; readonly anchor: AnchorId }
export interface HoldAction {
  readonly type: "hold";
  readonly presenter: "activity";
  readonly anchor: AnchorId;
  readonly reason: string;
  readonly until: PredicateName;
  readonly maxMs: number;
}

// operate — act on the simulation itself. In the vocabulary, off by default (D7).
export interface OperateAction { readonly type: "operate"; readonly anchor: AnchorId }

// edit — change what the surface says around the simulation.
export interface SetPromptAction {
  readonly type: "setPrompt";
  readonly presenter: SpeechPresenter;
  readonly text: string;
}
export interface ClearPromptAction { readonly type: "clearPrompt" }
// Plan 009, unit M5 (the owner's ruling 13): move the page to the NEXT page in
// the page order (wildfire: A2P3, then A2P4, then A2P5; plan 009 amendment
// 10). No parameter: it can never name a page. Tier `edit` (R16: "edit the
// page — change questions and content"); it presses no control of the
// simulation, so it is not `operate`. The realiser refuses it while a run is
// open, while a statement card waits for an answer, and on the last page.
export interface NextPageAction { readonly type: "nextPage" }
// Plan 020, unit FR2 (the owner's G-2 B, round 3: "As captions on tour steps (reverses the wordless-tour rulings; only 4
// pages)"; docs/pedagogy/review/framing-flood-2026-12-09.md section 11 item 5): an approved wording row's words in a small
// box beside an anchor, during a page tour. Never free text: `row` is a wording row id, and the words are the row's
// (features/tour-captions.ts reads them; a page tour admits only rows of its page's caption table that are approved,
// features/tour.ts `wordlessOnly`). The activity presents it (not Hazbot speaking). Tier `edit` ("change what the
// surface says around the simulation"), so a model (edit off, DEFAULT_PERMISSIONS) may never propose words. It is not
// realised through the dispatcher: the tour draws it itself and dispatches nothing, so no record entry is written; the
// dispatcher refuses one (realisers/index.ts).
export interface CaptionAction {
  readonly type: "caption";
  readonly presenter: "activity";
  readonly anchor: AnyAnchorId;
  readonly row: string;
}

// ---- The family (plan 008, unit A1; amendment 3) -----------------------------
// The family never blocks, operates or changes the simulation: no family
// action is of tier gate or operate. A sign-word action (one that puts words
// on a sign) is tier edit, so a model, with edit off by default, cannot
// dispatch one (finding 6b, "1A"). The rest are indicate.

// indicate — enter, leave, lower, raise, react, look, point.
export interface FamilyEnterAction { readonly type: "familyEnter"; readonly siblings: readonly SiblingId[] }
export interface FamilyLeaveAction { readonly type: "familyLeave"; readonly siblings: readonly SiblingId[] }
export interface LowerSignsAction { readonly type: "lowerSigns"; readonly siblings: readonly SiblingId[] }
export interface RaiseSignAction { readonly type: "raiseSign"; readonly sibling: SiblingId; readonly style: RaiseStyle }
export interface SiblingReactAction { readonly type: "siblingReact"; readonly sibling: SiblingId; readonly emote: Emote }
export interface SiblingLookAtAction { readonly type: "siblingLookAt"; readonly sibling: SiblingId; readonly target: Target }
export interface SiblingPointAtAction { readonly type: "siblingPointAt"; readonly sibling: SiblingId; readonly target: Target }

// edit — words on signs, presented by a sibling.
export interface FamilyDeliberateAction {
  readonly type: "familyDeliberate";
  readonly presenter: "sibling";
  readonly signs: readonly Sign[];
}
export interface ShowSignsAction {
  readonly type: "showSigns";
  readonly presenter: "sibling";
  readonly signs: readonly Sign[];
  readonly layout: SignLayout;
}
export interface ChangeSignAction {
  readonly type: "changeSign";
  readonly presenter: "sibling";
  readonly sibling: SiblingId;
  readonly idea: IdeaId;
  readonly text: string;
}
// Plan 021, unit T2: "Change my mind". The sibling walks on (from off stage, or
// from where it stands), sets up a folding table draped CHANGE MY MIND, puts a
// sign with these words on it and perches behind it (packages/stage
// table-routine.ts). It puts words on a sign, so it is a sign-word action,
// tier edit (plan 008 amendment 3, finding 6b): a model cannot dispatch it.
// changeSign's parameters, and `entrance`. A statement id (`ST-…`, `PROP-…`) must carry
// that statement's approved sign words (apps/activity actions/sign-words.ts); the
// realiser refuses any other text. A free id (`idea-<n>`) carries any text.
// Plan 021 amendment 1 (the owner, 2026-12-09): `entrance` (required; the
// vocabulary has no optional parameters) says how the sibling comes to the
// table: `walkOn` (from off stage, or from where it stands) or `inPlace` (no
// walk: an on-stage sibling sets up where it stands; refused off stage).
export interface ChangeMyMindAction {
  readonly type: "changeMyMind";
  readonly presenter: "sibling";
  readonly sibling: SiblingId;
  readonly idea: IdeaId;
  readonly text: string;
  readonly entrance: TableEntrance;
}

// ---- The owl (docs/completion/034-OWL.md) --------------------------------------
// The family member that asks (contracts family.ts OWL). `owlAsk`: the owl flies down to its perch (or, already
// perched, stays) and holds this question, with an open response field under it; any question it held is replaced. It
// puts words in front of the student, so it is a word action, tier edit, presented by a sibling: a model (edit off by
// default) cannot dispatch it. The words are the caller's, as `say`'s are; at most OWL_QUESTION_MAX_CHARS characters.
// The student's response is an `owl-response` entry naming this action's `action-dispatched` seq (evidence.ts); after
// it the owl nods and flies off by itself. `owlLeave`: the owl drops any question it holds and flies off (tier
// indicate; it shows no words). Both are refused on a page without `owl=1` ("this page has no owl").
export interface OwlAskAction {
  readonly type: "owlAsk";
  readonly presenter: "sibling";
  readonly text: string;
}
export interface OwlLeaveAction { readonly type: "owlLeave" }
// Plan 033, unit O2 (docs/completion/033-O2.md): `owlAsk` with a picture shown on the card above the question. The
// vocabulary has no optional parameters, so a pictured question is its own action; in every other respect it is
// `owlAsk` (same tier, same queue, the same `owl-response`, which names this action's seq). `picture` is an ID of the
// page's picture allowlist (apps/activity/src/pictures/allowlist.ts); an ID it does not hold is refused by the
// realiser with the reason, so no card ever shows a broken picture.
export interface OwlAskPictureAction {
  readonly type: "owlAskPicture";
  readonly presenter: "sibling";
  readonly text: string;
  readonly picture: string;
}

export type Action =
  | MoveToAction
  | StepToAction
  | LookAtAction
  | PointAtAction
  | EmoteAction
  | GoHomeAction
  | PulseAction
  | ClearPulseAction
  | SayAction
  | ViewAction
  | RestoreViewAction
  | OpenGraphAction
  | CloseGraphAction
  | SetGraphRangeAction
  | HighlightAction
  | ClearHighlightAction
  | HighlightGraphAction
  | ClearGraphHighlightAction
  | CoverAction
  | UncoverAction
  | HoldAction
  | OperateAction
  | SetPromptAction
  | ClearPromptAction
  | NextPageAction
  | CaptionAction
  | FamilyEnterAction
  | FamilyLeaveAction
  | FamilyDeliberateAction
  | ShowSignsAction
  | ChangeSignAction
  | LowerSignsAction
  | RaiseSignAction
  | SiblingReactAction
  | SiblingLookAtAction
  | SiblingPointAtAction
  | ChangeMyMindAction
  | OwlAskAction
  | OwlLeaveAction
  | OwlAskPictureAction;

export type ActionType = Action["type"];
export type ActionOf<T extends ActionType> = Extract<Action, { type: T }>;

export const ACTION_TYPES = [
  "moveTo",
  "stepTo",
  "lookAt",
  "pointAt",
  "emote",
  "goHome",
  "pulse",
  "clearPulse",
  "say",
  "view",
  "restoreView",
  "openGraph",
  "closeGraph",
  "setGraphRange",
  "highlight",
  "clearHighlight",
  "highlightGraph",
  "clearGraphHighlight",
  "cover",
  "uncover",
  "hold",
  "operate",
  "setPrompt",
  "clearPrompt",
  "nextPage",
  "caption",
  "familyEnter",
  "familyLeave",
  "familyDeliberate",
  "showSigns",
  "changeSign",
  "lowerSigns",
  "raiseSign",
  "siblingReact",
  "siblingLookAt",
  "siblingPointAt",
  "changeMyMind",
  "owlAsk",
  "owlLeave",
  "owlAskPicture",
] as const satisfies readonly ActionType[];

// What an action's parameter may hold; enough for a validator and a script
// parser to be driven from the table.
export type ParamSpec =
  | { readonly kind: "target" }
  | { readonly kind: "region" }
  // One of the vocabulary's gate anchors (wildfire: Concord's ten, ANCHOR_IDS).
  | { readonly kind: "anchor" }
  // Any anchor of the vocabulary, extras included (wildfire: ANY_ANCHOR_IDS).
  | { readonly kind: "anyAnchor" }
  // One of the vocabulary's graph series (wildfire: GRAPH_SERIES). Plan 004,
  // S7 (K3): was an inline enum of wildfire's table; the schema still emits
  // the vocabulary's list as the same inline enum.
  | { readonly kind: "graphSeries" }
  // One of the vocabulary's predicate names (wildfire: PREDICATE_NAMES). S7,
  // as for graphSeries.
  | { readonly kind: "predicate" }
  | { readonly kind: "text" }
  | { readonly kind: "durationMs" }
  | { readonly kind: "enum"; readonly values: readonly string[] }
  // An idea id (G1): text of the form IDEA_ID_PATTERN; no table is consulted.
  | { readonly kind: "idea" }
  // Plan 020, unit FR2: a wording row id, text of the form WORDING_ROW_ID_PATTERN (W1-why-prompt, W-FR-a1p7-aff-2); the
  // form only, no table is consulted here (the page tour checks the row against its caption table).
  | { readonly kind: "wordingRow" }
  // A list of `min` to `max` items, each an `of` (plan 008, amendment 4).
  // `unique`, when present, says no two items may be the same: `true`
  // compares whole items (a list of siblings); a field name compares that
  // field of each record (a list of signs, each sibling at most once).
  | {
      readonly kind: "list";
      readonly of: ParamSpec;
      readonly min: number;
      readonly max: number;
      readonly unique?: true | string;
    }
  // A record with exactly these fields, every one required (amendment 4).
  | { readonly kind: "record"; readonly fields: { readonly [name: string]: ParamSpec } };

export interface ActionSpec<T extends ActionType = ActionType> {
  readonly tier: Tier;
  // True when the action shows words to the student; such an action's type
  // requires `presenter`.
  readonly words: boolean;
  // Every parameter is required; the vocabulary has no optional parameters.
  readonly params: { readonly [P in Exclude<keyof ActionOf<T>, "type">]: ParamSpec };
}

// The family's shared parameter shapes (plan 008, amendment 3).
const SIBLING: ParamSpec = { kind: "enum", values: SIBLINGS };
const SIBLING_PRESENTER: ParamSpec = { kind: "enum", values: ["sibling"] };
// One to three siblings, none named twice.
const SIBLING_LIST: ParamSpec = { kind: "list", of: SIBLING, min: 1, max: 3, unique: true };
// A sign: { sibling, idea, text }.
const SIGN: ParamSpec = { kind: "record", fields: { sibling: SIBLING, idea: { kind: "idea" }, text: { kind: "text" } } };
// One to three signs, each sibling holding at most one.
const SIGN_LIST: ParamSpec = { kind: "list", of: SIGN, min: 1, max: 3, unique: "sibling" };

export const ACTION_SPECS: { readonly [T in ActionType]: ActionSpec<T> } = {
  moveTo: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  stepTo: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  lookAt: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  pointAt: { tier: "indicate", words: false, params: { target: { kind: "target" } } },
  emote: { tier: "indicate", words: false, params: { name: { kind: "enum", values: EMOTES } } },
  goHome: { tier: "indicate", words: false, params: {} },
  pulse: { tier: "indicate", words: false, params: { anchor: { kind: "anyAnchor" } } },
  clearPulse: { tier: "indicate", words: false, params: {} },
  say: {
    tier: "indicate",
    words: true,
    params: { presenter: { kind: "enum", values: SPEECH_PRESENTERS }, text: { kind: "text" } },
  },
  view: { tier: "view", words: false, params: { region: { kind: "region" } } },
  restoreView: { tier: "view", words: false, params: {} },
  openGraph: { tier: "view", words: false, params: {} },
  closeGraph: { tier: "view", words: false, params: {} },
  setGraphRange: { tier: "view", words: false, params: { range: { kind: "enum", values: GRAPH_RANGES } } },
  highlight: {
    tier: "annotate",
    words: false,
    params: { region: { kind: "region" }, style: { kind: "enum", values: HIGHLIGHT_STYLES } },
  },
  clearHighlight: { tier: "annotate", words: false, params: {} },
  highlightGraph: {
    tier: "annotate",
    words: false,
    params: { series: { kind: "graphSeries" }, stretch: { kind: "enum", values: GRAPH_STRETCHES } },
  },
  clearGraphHighlight: { tier: "annotate", words: false, params: {} },
  cover: { tier: "gate", words: false, params: { anchor: { kind: "anchor" } } },
  uncover: { tier: "gate", words: false, params: { anchor: { kind: "anchor" } } },
  hold: {
    tier: "gate",
    words: true,
    params: {
      presenter: { kind: "enum", values: ["activity"] },
      anchor: { kind: "anchor" },
      reason: { kind: "text" },
      until: { kind: "predicate" },
      maxMs: { kind: "durationMs" },
    },
  },
  operate: { tier: "operate", words: false, params: { anchor: { kind: "anchor" } } },
  setPrompt: {
    tier: "edit",
    words: true,
    params: { presenter: { kind: "enum", values: SPEECH_PRESENTERS }, text: { kind: "text" } },
  },
  clearPrompt: { tier: "edit", words: false, params: {} },
  // Plan 009, unit M5: the page change (edit the page, R16).
  nextPage: { tier: "edit", words: false, params: {} },
  // Plan 020, unit FR2: a tour step's caption, an approved row's words (never free text).
  // On one line, so scripts/pedagogy-surface.mjs reads its tier (it reads `<type>: { tier: "..."` only).
  caption: { tier: "edit", words: true, params: { presenter: { kind: "enum", values: ["activity"] }, anchor: { kind: "anyAnchor" }, row: { kind: "wordingRow" } } },

  // The family (plan 008, amendment 3).
  familyEnter: { tier: "indicate", words: false, params: { siblings: SIBLING_LIST } },
  familyLeave: { tier: "indicate", words: false, params: { siblings: SIBLING_LIST } },
  familyDeliberate: { tier: "edit", words: true, params: { presenter: SIBLING_PRESENTER, signs: SIGN_LIST } },
  showSigns: {
    tier: "edit",
    words: true,
    params: { presenter: SIBLING_PRESENTER, signs: SIGN_LIST, layout: { kind: "enum", values: SIGN_LAYOUTS } },
  },
  changeSign: {
    tier: "edit",
    words: true,
    params: { presenter: SIBLING_PRESENTER, sibling: SIBLING, idea: { kind: "idea" }, text: { kind: "text" } },
  },
  lowerSigns: { tier: "indicate", words: false, params: { siblings: SIBLING_LIST } },
  raiseSign: { tier: "indicate", words: false, params: { sibling: SIBLING, style: { kind: "enum", values: RAISE_STYLES } } },
  siblingReact: { tier: "indicate", words: false, params: { sibling: SIBLING, emote: { kind: "enum", values: EMOTES } } },
  siblingLookAt: { tier: "indicate", words: false, params: { sibling: SIBLING, target: { kind: "target" } } },
  siblingPointAt: { tier: "indicate", words: false, params: { sibling: SIBLING, target: { kind: "target" } } },
  // Plan 021, unit T2: the table set-up (a sign-word action, so tier edit);
  // amendment 1: and how the sibling comes to it.
  changeMyMind: {
    tier: "edit",
    words: true,
    params: {
      presenter: SIBLING_PRESENTER,
      sibling: SIBLING,
      idea: { kind: "idea" },
      text: { kind: "text" },
      entrance: { kind: "enum", values: TABLE_ENTRANCES },
    },
  },
  // The owl (docs/completion/034-OWL.md): a question held up (words, so tier edit), and the owl sent off.
  owlAsk: { tier: "edit", words: true, params: { presenter: SIBLING_PRESENTER, text: { kind: "text" } } },
  owlLeave: { tier: "indicate", words: false, params: {} },
  // Plan 033, unit O2: a question with a picture (the picture is an allowlist ID, checked by the realiser).
  owlAskPicture: { tier: "edit", words: true, params: { presenter: SIBLING_PRESENTER, text: { kind: "text" }, picture: { kind: "text" } } },
};

// Plan 020, unit FR2: the form of a wording row id (the `wordingRow` parameter): W, then a section and a name, lower
// case words and digits joined by hyphens (W1-why-prompt, W4-W-wind, W-FR-a1p7-aff-2, W-CX-open-2-body).
export const WORDING_ROW_ID_PATTERN = /^W[0-9]*(-[A-Za-z0-9]+)+$/;

// The longest a hold may last, whatever its own maximum says (OD2).
export const HOLD_MAX_MS_LIMIT = 300_000;
// The longest text any word-bearing action may carry.
export const TEXT_MAX_LENGTH = 400;

// ---- Permissions -----------------------------------------------------------

export type Permissions = { readonly [S in Source]: { readonly [T in Tier]: boolean } };

// `operate` is off for every source (D7). The model may not gate (OD2) and
// does not edit the surface by default.
export const DEFAULT_PERMISSIONS: Permissions = {
  script: { indicate: true, view: true, annotate: true, gate: true, operate: false, edit: true },
  rules: { indicate: true, view: true, annotate: true, gate: true, operate: false, edit: true },
  model: { indicate: true, view: true, annotate: true, gate: false, operate: false, edit: false },
};

// ---- The envelope a source hands to the dispatcher ---------------------------

export interface ActionRequest {
  readonly source: Source;
  readonly action: Action;
}

export const REJECTION_CODES = [
  "unknown-type",
  "missing-parameter",
  "invalid-parameter",
  "unknown-target",
  "not-permitted",
  "hold-unreachable",
  "refused",
] as const;
export type RejectionCode = (typeof REJECTION_CODES)[number];

export type DispatchResult =
  | { readonly ok: true; readonly seq: number }
  | { readonly ok: false; readonly code: RejectionCode; readonly reason: string; readonly seq: number };
