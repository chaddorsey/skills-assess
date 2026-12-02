// The two interfaces the later units implement. No implementation lives here:
// extractors are unit C4, the recorded scorer C6, the hosted one C7.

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

// For the indicators that need a student's words read: a packet and the
// rubric's text for its indicator in; a level and a justification out. Only a
// framework with levels is scored.
export interface ScorerRequest<F extends LevelledFrameworkId = LevelledFrameworkId> {
  readonly framework: F;
  readonly indicator: IndicatorIdOf<F>;
  readonly packet: Packet;
  readonly rubric: readonly RubricCellText<F>[];
}

export interface ScorerResult<F extends LevelledFrameworkId = LevelledFrameworkId> {
  readonly level: LevelOf<F>;
  // Required: a result without one is refused (scorerResultProblem).
  readonly justification: string;
}

export interface Scorer {
  readonly id: string;
  score<F extends LevelledFrameworkId>(request: ScorerRequest<F>): Promise<ScorerResult<F>>;
}

// Null when a scorer's result names a level of the framework and gives a
// justification that is not blank.
export function scorerResultProblem(framework: LevelledFrameworkId, result: { readonly level?: unknown; readonly justification?: unknown }): string | null {
  const f = frameworkById(framework);
  if (f === undefined || !f.hasLevels) return `framework "${framework}" has no levels to score`;
  if (typeof result.level !== "string" || !(f.levels as readonly string[]).includes(result.level)) return `"${String(result.level)}" is not a level of "${framework}"`;
  if (typeof result.justification !== "string" || result.justification.trim() === "") return "a scorer result needs a justification";
  return null;
}
