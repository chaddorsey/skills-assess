// Plan 025 (docs/plans/2026-12-10-025-feat-storyboard-plan.md): the storyboard's shared contract. TYPES ONLY.
// Four units build against this file in parallel (SB-A shell and editor, SB-B cards, SB-C annotator, SB-D sources).
// Do not change a shape here without the orchestrator: every unit reads it.

// ---- The stored document (SB-A owns the store; one per curriculum, never in the evidence record) -------------------

// A view of one run that an artifact card can show in a slot: "graph:<graph id>" (a RunCardGraph id of the
// simulation's run-card face: flood's "area", "gauge1", ...) or "picture:peak" / "picture:end" (the map pictures).
export type ViewId = string;

export type ShapeTool = "pen" | "highlight" | "rect" | "ellipse" | "arrow" | "callout";

// One drawn shape on a view slot. Points are in the slot's own box, each coordinate 0..1 (so a card can be drawn at
// any size). pen/highlight: the stroke's points; rect/ellipse/arrow: two points (start, end); callout: two points
// (the tip, then the text box's top-left) and `text`.
export interface Shape {
  readonly id: string;
  readonly tool: ShapeTool;
  readonly points: readonly (readonly [number, number])[];
  readonly color: string;
  readonly text?: string;
}

export interface TextBlock { readonly id: string; readonly kind: "text"; readonly text: string }
// A claim pulled in: full readable text; expanded shows its runs with a checkbox each; `runs` are the checked items,
// drawn as run cards beside the claim.
export interface ClaimBlock { readonly id: string; readonly kind: "claim"; readonly claim: string; readonly expanded: boolean; readonly runs: readonly string[] }
// A run card (graph | map, chips, Replay, Create Card).
export interface RunBlock { readonly id: string; readonly kind: "run"; readonly item: string }
// An artifact view card: one or two views of ONE run; flipped shows the run's stats; `annotations[i]` is slot i's.
export interface ArtifactBlock {
  readonly id: string;
  readonly kind: "artifact";
  readonly item: string;
  readonly views: readonly [ViewId] | readonly [ViewId, ViewId];
  readonly flipped: boolean;
  readonly annotations: readonly (readonly Shape[])[];
  // Plan 025 amendment 2 (the owner): a drawing belongs to the VIEW it was drawn on, not to the slot. `drawings`
  // holds each view's shapes by view id; a slot shows `drawings[views[i]]` and nothing else. Switching a slot to
  // another view hides the drawing; switching back shows it again. When present it is the only source;
  // `annotations` (per slot) is read only for a card saved before amendment 2 (slot i's shapes belong to views[i]).
  readonly drawings?: Readonly<Record<ViewId, readonly Shape[]>>;
  // Plan 025 amendment 1: the moment of the run the card captures, in the run's own time steps (flood: hours from
  // the start), or absent/null for the whole run (graphs whole; pictures at the peak / the end).
  readonly moment?: number | null;
}
export type CardBlock = ClaimBlock | RunBlock | ArtifactBlock;
export type Block = TextBlock | CardBlock;

export interface StoryPage { readonly id: string; readonly title: string; readonly blocks: readonly Block[] }
// Plan 031 unit N (N2; docs/completion/031-N.md): a question too ("question": the central question of an activity or a
// sub-question, `ref` its key, `text` its words as My Questions shows them; dragged onto the paper it becomes a text
// block with those words). `text` only on a question. A run or claim item is exactly as before.
export interface DrawerItem { readonly kind: "run" | "claim" | "question"; readonly ref: string; readonly text?: string }
export interface Storyboard { readonly version: 1; readonly pages: readonly StoryPage[]; readonly active: string; readonly drawer: readonly DrawerItem[] }

// ---- Sources: what the student has collected (SB-D implements; SB-A and SB-B consume) ------------------------------

export interface ClaimSource {
  // Stable reference of the student's claim (SB-D decides its form and documents it; e.g. the claim card's id).
  readonly ref: string;
  readonly text: string;
  readonly state: "think" | "claim";
  // The saved items the claim cites as evidence, in order.
  readonly runs: readonly string[];
  // Where it was made, in shown words ("Activity 5, page 5"), or "".
  readonly where: string;
}
// `render` draws the view to fill `host`. Amendment 1: with `at` (a moment, in the run's time steps) a graph marks
// that moment (a vertical line and the value there); a view that cannot show a moment ignores it.
export interface RunView { readonly id: ViewId; readonly label: string; render(host: HTMLElement, at?: number | null): void }
export interface RunSource {
  readonly item: string;
  // "Run 5, Activity 5, page 5".
  readonly label: string;
  readonly chips: readonly { readonly id: string; readonly text: string }[];
  // The basic stats for the flipped side, in shown words.
  readonly stats: readonly { readonly label: string; readonly value: string }[];
  // Every primary visual of the run, main graph first. `render` draws it to fill `host` (any size, no fixed px).
  readonly views: readonly RunView[];
  readonly canReplay: boolean;
  // Amendment 1: the run's length in its time steps and the shown word for one ("hour"), for a moment's label and a
  // skimming control; absent when the run has no timeline to skim.
  readonly timeline?: { readonly steps: number; readonly unit: string };
}
export interface StorySources {
  claims(): readonly ClaimSource[];
  claim(ref: string): ClaimSource | null;
  runs(): readonly RunSource[];
  run(item: string): RunSource | null;
  // Plays the run's replay (the existing replay viewer); the storyboard slides out first if it must.
  replay(item: string): void;
  // Called when the record changes (a new run saved, a claim edited).
  subscribe(fn: () => void): () => void;
}

// ---- The annotator (SB-C implements; SB-B consumes) ---------------------------------------------------------------

export interface AnnotatorSession { destroy(): void }
// Opens the drawing tools on one view slot (`host` is position: relative and holds the view). The student draws;
// Undo steps back to the state the session opened with; Save hands back the shapes; Cancel discards.
export type OpenAnnotator = (host: HTMLElement, shapes: readonly Shape[], on: { save(shapes: readonly Shape[]): void; cancel(): void }) => AnnotatorSession;
// Draws saved shapes as a static SVG overlay filling `host` (pointer-events: none). Returns the svg.
export type DrawShapes = (host: HTMLElement, shapes: readonly Shape[]) => SVGSVGElement;

// ---- Cards (SB-B implements; SB-A consumes) -----------------------------------------------------------------------

export interface CardContext {
  readonly sources: StorySources;
  // A shown word by id (ids W-SB-*); returns the unit's default text until the rows are in the wording store.
  word(id: string): string;
  // Replace this block (same id) in its page.
  update(block: CardBlock): void;
  // Put new blocks right after `after` in its page (Create Card; a claim's checked run cards).
  insertAfter(after: string, blocks: readonly CardBlock[]): void;
  remove(id: string): void;
  readonly annotate: OpenAnnotator;
  readonly drawShapes: DrawShapes;
}
// Draws one card block as an element the editor places in its rows (the editor adds the drag handle and remove).
export type RenderCard = (block: CardBlock, ctx: CardContext) => HTMLElement;
// Draws a drawer item (a compact run or claim tile); the editor makes it draggable.
export type RenderDrawerItem = (item: DrawerItem, sources: StorySources, word: (id: string) => string) => HTMLElement;

// A unit's words until the integration unit enters them in the wording store: id -> default text.
export type StoryWords = Readonly<Record<string, string>>;
