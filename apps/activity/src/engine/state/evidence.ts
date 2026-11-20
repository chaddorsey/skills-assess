import {
  CONVERGING_SOURCES,
  NOTICING_TARGET_IDS,
  PROCESS_PHASES,
  REASONING_DIMENSIONS,
  WARRANT_KINDS,
  type EvidenceEntry,
  type EvidenceIndexRow,
  type EvidenceItem,
  type LearnerState,
} from "@hazbot/contracts";
import { sortedSeqs } from "./seqs";

// The index from each element of a learner state to the evidence entries
// behind it. This pass computes NO durable-skill or practice view (REQ §4.3;
// 6-durable-skills.md §5.3, 11-science-practices.md §2–§4): a later unit
// builds narrow claims from these rows, reading each seq's help from
// `state.evidence`. Rows appear only for elements that have evidence; the
// order is fixed (process, reasoning, claim, noticing, help).
export function evidenceIndex(state: Omit<LearnerState, "evidence">): EvidenceIndexRow[] {
  const rows: EvidenceIndexRow[] = [];
  const add = (element: EvidenceIndexRow["element"], seqs: readonly (number | null)[]) => {
    const s = sortedSeqs(seqs.filter((x): x is number => x !== null));
    if (s.length > 0) rows.push({ element, seqs: s });
  };

  for (const p of PROCESS_PHASES) for (const o of state.process.phases[p]) add(`process.${p}.${o.fact}`, o.seqs);
  for (const g of state.process.investigation?.gaps ?? []) add(`process.gap.${g.gap}`, g.seqs);

  for (const d of REASONING_DIMENSIONS) {
    for (const b of state.reasoning.dimensions[d].by) add(`reasoning.dimension.${d}.${b.source}`, b.seqs);
  }
  for (const l of state.reasoning.links) add(`reasoning.link.${l.seq}`, [l.seq]);
  for (const w of WARRANT_KINDS) {
    const warrant = state.reasoning.warrants[w];
    if (warrant.status === "available") add(`reasoning.warrant.${w}`, warrant.seqs);
  }
  const converging = state.reasoning.warrants["converging-evidence"];
  for (const s of CONVERGING_SOURCES) {
    const found = converging.sources.find((x) => x.source === s);
    if (found) add(`reasoning.warrant.converging-evidence.${s}`, found.seqs);
  }

  for (const v of state.claim?.history ?? []) add(`claim.version.${v.seq}`, [v.seq, v.supportSeq]);
  const relevant = state.claim?.latestRelevantRun;
  if (relevant) add("claim.latestRelevantRun", [relevant.endedSeq]);

  for (const t of NOTICING_TARGET_IDS) {
    const n = state.noticing[t];
    if (n.status !== "done") continue;
    add(`noticing.${t}.first`, [n.first.seq, n.first.supportSeq]);
    if (n.firstByStudent) add(`noticing.${t}.firstByStudent`, [n.firstByStudent.seq, n.firstByStudent.supportSeq]);
    add(`noticing.${t}.latest`, [n.latest.seq, n.latest.supportSeq]);
  }

  for (const s of state.help.supports) add(`help.support.${s.supportSeq}`, [s.supportSeq, s.uptakeSeq]);
  for (const q of state.help.elicitations) add(`help.elicitation.${q.questionId}`, [q.askedSeq, q.answeredSeq, q.supportSeq]);
  return rows;
}

// One item per entry: who caused it and the help it had, as the record says.
export function evidenceItem(e: EvidenceEntry): EvidenceItem {
  switch (e.kind) {
    case "student-event":
      return { seq: e.seq, kind: e.kind, name: e.name, actor: e.actor, assistance: e.assistance, supportSeq: e.supportSeq };
    case "thinking":
      return { seq: e.seq, kind: e.kind, name: null, actor: "student", assistance: e.assistance, supportSeq: e.supportSeq };
    // The asking entry is the engine's; only the answer is the student's.
    // (Its stamp describes the answer, evidence.ts ElicitationEntry.)
    case "elicitation":
      return e.response === null
        ? { seq: e.seq, kind: e.kind, name: null, actor: null, assistance: null, supportSeq: e.supportSeq }
        : { seq: e.seq, kind: e.kind, name: null, actor: "student", assistance: e.assistance, supportSeq: e.supportSeq };
    default:
      return { seq: e.seq, kind: e.kind, name: null, actor: null, assistance: null, supportSeq: null };
  }
}

// The items for every seq the index names, sorted. A seq not in `entries`
// (it cannot happen for a state folded from the same entries) is skipped.
export function evidenceItems(rows: readonly EvidenceIndexRow[], entries: readonly EvidenceEntry[]): EvidenceItem[] {
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  return sortedSeqs(rows.flatMap((r) => r.seqs)).flatMap((s) => {
    const e = bySeq.get(s);
    return e ? [evidenceItem(e)] : [];
  });
}
