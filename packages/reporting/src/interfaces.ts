// The two interfaces the later units implement. No implementation lives here:
// extractors are unit C4, the recorded scorer C6 (scorer.ts), the hosted one C7.

import { frameworkById, type IndicatorIdOf, type LevelOf, type LevelledFrameworkId } from "./frameworks";
import type { EvidenceItem, Packet } from "./items";
import type { RecordRead } from "./record";
import type { SimKey } from "./refs";

// One record in, evidence items out. One extractor per simulation: everything
// after extraction is the same for every simulation. Deterministic: the same
// record gives the same items, in the same order, with the same ids.
export interface Extractor {
  readonly sim: SimKey;
  extract(record: RecordRead): readonly EvidenceItem[];
}

// One descriptor cell of the rubric, verbatim (K2): its part, level and words.
export interface RubricCellText<F extends LevelledFrameworkId = LevelledFrameworkId> {
  readonly part: string;
  readonly level: LevelOf<F>;
  readonly text: string;
}

// What a scorer is asked to return when the words give it too little to go on.
export const NOT_ENOUGH_EVIDENCE = "not-enough-evidence" as const;

// One piece of the learner's own words a scorer may read, cut out of the
// record (unit C6). Nothing else of the record reaches a scorer.
export interface ScorerExcerpt {
  // 1-based, in order of first appearance among the packet's items: which of
  // the learner's records the entry is in (sequence numbers repeat across records).
  readonly record: number;
  readonly seq: number;
  // "thinking": a thinking-box entry's text. "statement-prediction": the
  // prediction text of a statement answered with "wonder".
  readonly entryKind: "thinking" | "statement-prediction";
  // The thinking box the text was written in; absent for a prediction.
  readonly box?: string;
  // The words, cut at `ScorerRequest.excerptLimit.maxChars` when `cut` is true
  // (the text then ends with the cut marker), or the withheld marker when
  // `withheld` is true.
  readonly text: string;
  readonly cut: boolean;
  readonly withheld: boolean;
  // How many spans of the words were replaced by the name marker (unit C14); 0
  // when the excerpt is withheld whole.
  readonly nameSpans: number;
}

// For the indicators that need a student's words read: what a scorer is sent
// (built by `buildScorerRequest`, scorer.ts). Only a framework with levels is
// scored. It holds no session id, no entry of the record beyond `excerpts`,
// no simulation log data, no other learner's data and no name field.
export interface ScorerRequest<F extends LevelledFrameworkId = LevelledFrameworkId> {
  readonly schema: "hazbot-scorer-request/2";
  readonly framework: F;
  readonly indicator: IndicatorIdOf<F>;
  // The anonymised learner id (K5).
  readonly learner: string;
  // `scopeKey` of the packet's scope, for example "activity:wildfire-model/rung-1".
  readonly scope: string;
  // The rubric's own words for every level of every part of the indicator,
  // verbatim (K2). Never our rule cues.
  readonly rubric: readonly RubricCellText<F>[];
  readonly excerpts: readonly ScorerExcerpt[];
  readonly excerptLimit: { readonly maxChars: number; readonly cutMarker: string };
  readonly redaction: {
    readonly note: string;
    readonly withheldMarker: string;
    readonly withheldCount: number;
    // Unit C14: the marker that replaces a detected name, and how many were replaced in all.
    readonly nameMarker: string;
    readonly nameSpanCount: number;
  };
  readonly ask: {
    readonly levels: readonly LevelOf<F>[];
    readonly orElse: typeof NOT_ENOUGH_EVIDENCE;
    readonly justification: string;
  };
}

export interface ScorerResult<F extends LevelledFrameworkId = LevelledFrameworkId> {
  // One level of the framework, or `not-enough-evidence`.
  readonly level: LevelOf<F> | typeof NOT_ENOUGH_EVIDENCE;
  // Required: a result without one is refused (scorerResultProblem).
  readonly justification: string;
}

export interface Scorer {
  readonly id: string;
  score<F extends LevelledFrameworkId>(request: ScorerRequest<F>): Promise<ScorerResult<F>>;
}

// Null when a scorer's result names a level of the framework (or
// `not-enough-evidence`) and gives a
// justification that is not blank.
export function scorerResultProblem(framework: LevelledFrameworkId, result: { readonly level?: unknown; readonly justification?: unknown }): string | null {
  const f = frameworkById(framework);
  if (f === undefined || !f.hasLevels) return `framework "${framework}" has no levels to score`;
  if (typeof result.level !== "string" || (result.level !== NOT_ENOUGH_EVIDENCE && !(f.levels as readonly string[]).includes(result.level))) return `"${String(result.level)}" is not a level of "${framework}"`;
  if (typeof result.justification !== "string" || result.justification.trim() === "") return "a scorer result needs a justification";
  return null;
}
