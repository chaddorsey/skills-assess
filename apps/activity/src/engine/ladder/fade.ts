// Fade (REQ §5 rule 5): the next episode on a target starts one rung below the
// highest rung reached in the last episode on it, floor 0 (wait and watch).
//
// "Highest reached in the last episode" is the rung of the target's latest
// `support` entry, because rungs only rise within an episode — the same
// reading as TargetLadder.lastRungReached in engine/state/noticing.ts, so the
// ladder and the learner state agree, and the memory survives a reload (it is
// folded from the record).
import type { EvidenceEntry, LadderRung } from "@hazbot/contracts";
import type { LadderTargetId } from "./targets";
import { isLadderTarget } from "./targets";

export interface TargetMemory {
  // The highest rung reached in the most recent episode; null if none.
  readonly lastRung: LadderRung | null;
  // The latest `support` entry on the target at rung 1 or above: the target
  // has needed support (rung 0 is no support). Null if it never has.
  readonly lastNeededSeq: number | null;
}

export const NO_MEMORY: TargetMemory = { lastRung: null, lastNeededSeq: null };

export function fadeStart(memory: TargetMemory): LadderRung | null {
  if (memory.lastRung === null) return null;
  return Math.max(0, memory.lastRung - 1) as LadderRung;
}

// Folds the record's `support` entries into per-target memory. Plan 018 unit L1: `isTarget` says which
// targets the ladder's table holds; wildfire's by default.
export function memoryFromHistory<Id extends string = LadderTargetId>(
  entries: readonly EvidenceEntry[],
  isTarget: (t: string) => t is Id = isLadderTarget as unknown as (t: string) => t is Id,
): Map<Id, TargetMemory> {
  const out = new Map<Id, TargetMemory>();
  for (const e of entries) {
    // A `holdBack` support is the engine recording that it chose to do nothing
    // (Unit E7); it is not a rung reached and must not lower the next start.
    if (e.kind !== "support" || !isTarget(e.target) || e.intent === "holdBack") continue;
    const prev = out.get(e.target) ?? NO_MEMORY;
    out.set(e.target, {
      lastRung: e.ladderRung,
      lastNeededSeq: e.ladderRung >= 1 ? e.seq : prev.lastNeededSeq,
    });
  }
  return out;
}
