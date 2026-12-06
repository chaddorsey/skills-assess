// Plan 018, unit F4: the stance history per flood claim (design section 9,
// "stance history" and "rationale"; docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md, F4).
// `deriveStances(entries, map)` lists, for each claim of the map, every answer
// to the claim's own statement (a claim's id is its statement's id) in record
// order: agree, disagree, wonder, or the opinion answer, each with its seq, its
// page, its posing, the form it came through, the runs it cited or its
// "no evidence" reason (unit I1), and its assistance stamp.
//  - revision: a later stance on the same claim names the one before it in
//    `revises` (design 9: "a later stance on the same claim is a revision").
//    What prompted it (the run of a `revisit-stance`) is unit I4's link; until
//    then nothing else is linked.
//  - rationale: every `rationale` entry (unit I1, TD3) whose `stanceSeq` is the
//    stance, as `{ seq, version }` in record order. The reply's words are never
//    copied (the snapshot carries no student-typed text). A skipped "Why?"
//    writes no entry, so it is simply an empty list (ruling S4: never negative).
// A stance on a rival statement is listed exactly like any other: no field
// marks a stance right, wrong or a misconception (design 9, "rival ideas
// shown ... recorded as the stance it is, with no label of error").
// Pure: no clock, no page.
import type { ClaimMap, EvidenceEntry, FloodStance, StatementAnsweredEntry } from "@hazbot/contracts";
import { upgradeEntry } from "../evidence/upgrade";

const isAnswer = (e: EvidenceEntry): e is StatementAnsweredEntry => e.kind === "statement" && e.response !== null;

export interface ClaimStances {
  readonly id: string;
  readonly stances: readonly FloodStance[];
}

export function deriveStances(entries0: readonly EvidenceEntry[], map: Pick<ClaimMap, "claims">): ClaimStances[] {
  const entries = entries0.map(upgradeEntry);
  const rationales = new Map<number, { seq: number; version: number }[]>();
  for (const e of entries) {
    if (e.kind !== "rationale") continue;
    const list = rationales.get(e.stanceSeq) ?? [];
    list.push({ seq: e.seq, version: e.version });
    rationales.set(e.stanceSeq, list);
  }
  return map.claims.map((claim) => {
    const stances: FloodStance[] = [];
    let previous: number | null = null;
    for (const e of entries) {
      if (!isAnswer(e) || e.statementId !== claim.id) continue;
      const evidence = "evidence" in e ? e.evidence : [];
      stances.push({
        seq: e.seq,
        page: e.rung ?? "",
        posedSeq: e.posedSeq,
        response: e.response,
        form: "statement-card",
        citedRuns: evidence.flatMap((ref) => (ref.kind === "run" ? [ref.run] : [])),
        noEvidence: "noEvidence" in e ? e.noEvidence : null,
        assistance: e.assistance,
        supportSeq: e.supportSeq,
        revises: previous,
        rationales: [...(rationales.get(e.seq) ?? [])],
      });
      previous = e.seq;
    }
    return { id: claim.id, stances };
  });
}
