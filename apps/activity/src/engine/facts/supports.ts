import {
  ENGINE_TARGET_IDS,
  type ElicitationEntry,
  type ElicitationFact,
  type EngineTargetId,
  type SupportEntry,
  type SupportFact,
  type UptakeEntry,
} from "@hazbot/contracts";

// Whether a support's target is an engine target. Plan 007 (unit T5) also
// writes supports whose target is an IDEA (a statement posed at the ask rung,
// amendment 15). Those are not facts about the page's controls,
// representations or elements and are left out of `supports`, so no policy
// row, noticing ladder or snapshot reads them. No support with an idea target
// existed before T5, so no existing fact changes.
export const isEngineTargetId = (t: string): t is EngineTargetId => (ENGINE_TARGET_IDS as readonly string[]).includes(t);

// Supports given (`support` entries, one per ladder rung tried) and how each
// ended (`uptake` entries). A support with no uptake yet is open: outcome null.
export function supportFacts(supports: readonly SupportEntry[], uptakes: readonly UptakeEntry[]): SupportFact[] {
  return supports.flatMap((s) => {
    const target = s.target;
    if (!isEngineTargetId(target)) return [];
    const u = uptakes.find((x) => x.supportSeq === s.seq);
    return [
      {
        supportSeq: s.seq,
        intent: s.intent,
        target,
        ladderRung: s.ladderRung,
        source: s.source,
        outcome: u?.outcome ?? null,
        uptakeSeq: u?.seq ?? null,
      },
    ];
  });
}

// Questions put to the student: up to two entries per `questionId`, asked
// (response null) then answered (evidence.ts, ElicitationEntry).
export function elicitationFacts(entries: readonly ElicitationEntry[]): ElicitationFact[] {
  const out: ElicitationFact[] = [];
  for (const e of entries) {
    const i = out.findIndex((q) => q.questionId === e.questionId);
    if (e.response === null) {
      if (i < 0) out.push({ questionId: e.questionId, askedSeq: e.seq, answeredSeq: null, supportSeq: e.supportSeq });
    } else if (i >= 0) {
      if (out[i]!.answeredSeq === null) out[i] = { ...out[i]!, answeredSeq: e.seq };
    } else {
      // An answer whose asking entry is not in view (e.g. another page): the
      // answer stands for both.
      out.push({ questionId: e.questionId, askedSeq: e.seq, answeredSeq: e.seq, supportSeq: e.supportSeq });
    }
  }
  return out;
}
