// Plan 020, unit RN1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, section D and section B;
// docs/completion/020-RN1.md): the shape of a simulation's RICH run card, types only. A simulation's `runRecord`
// member may carry it as `card.face` (evidence/run-record.ts); flood's is sims/flooding-model/run-card-face.ts. The
// shelf (features/saved-runs.ts) draws it only behind notebook=1 and only when every word it needs may be shown
// (features/run-cards.ts); otherwise a card is exactly as before.
//
// Types only: nothing here imports a simulation, the registry or the DOM.
import type { EvidenceEntry, SavedEntry } from "@hazbot/contracts";

// One graph a card can show. Every card of one page draws the same graph with the same fixed axes (`yMax`,
// `xMaxHours`), never scaled to its own run, so cards compare at a glance.
export interface RunCardGraph {
  // "area", "gauge1", ...
  readonly id: string;
  // Its name (a shown word), for its accessible name and its dot.
  readonly label: string;
  // The y axis's unit (a shown word).
  readonly unit: string;
  // The fixed top of the y axis, in the series' unit; the bottom is 0.
  readonly yMax: number;
  // The y axis's tick values, 0 and yMax included.
  readonly yTicks: readonly number[];
  // The fixed right end of the x axis, in hours from the run's start.
  readonly xMaxHours: number;
  // One value per simulated hour (index = hour), or null when the record holds no series for the run (yet).
  readonly series: readonly (number | null)[] | null;
  // A level drawn across the graph (a gauge's flood stage), or null.
  readonly stage: { readonly value: number; readonly color: string } | null;
}

// What a face reads of one saved item.
export interface RunCardFaceFacts {
  // In flip order: the first is the card's main graph.
  readonly graphs: readonly RunCardGraph[];
  // The settings chips under the split, each already in words ("Rain: heavy").
  readonly chips: readonly { readonly id: string; readonly text: string }[];
  // Sort values by the face's sort ids (null: not known; sorted last).
  readonly sort: Readonly<Record<string, number | null>>;
  // Filter values by the face's filter ids (null: not known; kept only by "Any").
  readonly filter: Readonly<Record<string, string | null>>;
}

export interface RunCardFaceInput {
  readonly entries: readonly EvidenceEntry[];
  readonly saved: SavedEntry;
  // The seq of the entry that ended the item's run (a natural end or a cut), or null while it is open.
  readonly endSeq: number | null;
  // The saved item's page's simulation parameters (pages.json `params`), or null.
  readonly pageParams: Readonly<Record<string, string>> | null;
  // A shown word by row id (the caller has checked every id in `wordIds` may be shown).
  readonly word: (id: string) => string;
}

// A live reader of the running run's main series, for the picture at the peak: the values from index `from` on, or
// null when it cannot read. Reads only; nothing in the simulation is pressed, set or called.
export type RunCardLiveRead = (from: number) => { readonly values: readonly (number | null)[] } | null;

export interface RunCardFace {
  // Every wording row id the face shows (all must be shown, or the card stays as it was).
  readonly wordIds: readonly string[];
  facts(input: RunCardFaceInput): RunCardFaceFacts;
  // The face's own sorts, in the menu's order, after "When run": the row id of each one's label and its first
  // direction ("asc": lowest first).
  readonly sorts: readonly { readonly id: string; readonly wordId: string; readonly dir: "asc" | "desc" }[];
  // The face's own filters, in order: each label's row id and its choices (value and row id).
  readonly filters: readonly { readonly id: string; readonly wordId: string; readonly options: readonly { readonly value: string; readonly wordId: string }[] }[];
  // The live reader for the picture at the peak, for the frame given; absent: no picture at the peak is taken.
  liveRead?(frame: HTMLIFrameElement): RunCardLiveRead;
}
