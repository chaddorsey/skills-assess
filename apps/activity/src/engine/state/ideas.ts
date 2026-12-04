import type {
  AssistanceState,
  EvidenceEntry,
  IdeaItem,
  IdeaNodeState,
  IdeaResponseItem,
  StatementAnsweredEntry,
  StatementResponse,
  StatementRow,
} from "@hazbot/contracts";

// Idea-level state (plan 007, unit T4): per node of the statement table, the
// items a student's answers to its statements make, or "not observed". Pure,
// like the rest of the fold. No score, level or verdict: an item is a
// student's response (or, from unit T5, something their set-up showed), and an
// agreeing answer to a misconception statement is evidence of the response,
// not a finding about the student.

export type StatementTable = readonly StatementRow[];
export type Ideas = { readonly [nodeId: string]: IdeaNodeState };

const POLARITY: { readonly [R in StatementResponse]: IdeaResponseItem["polarity"] } = {
  agree: "supports",
  disagree: "refutes",
  wonder: "prediction",
  // Plan 012, unit G15: its own polarity, never supports or refutes.
  opinion: "opinion",
};

const bySeq = (a: IdeaItem, b: IdeaItem) => a.seq - b.seq;

// `observed` for a non-empty list (sorted by seq), `not-observed` for none.
export function ideaNodeState(items: readonly IdeaItem[]): IdeaNodeState {
  if (items.length === 0) return { status: "not-observed" };
  const [first, ...rest] = [...items].sort(bySeq);
  return { status: "observed", items: [first!, ...rest] };
}

const isAnswer = (e: EvidenceEntry): e is StatementAnsweredEntry => e.kind === "statement" && e.response !== null;

// `entries` are the page's entries (already filtered by rung and upgraded).
// Every node the table references gets an entry; the nodes appear in the
// order the table first names them. An answer whose statementId is not in the
// table is ignored; a posing with no answer adds no item.
// `shown` (plan 007, unit T5): `shown-by` items from engine facts
// (state/shown-by.ts), filed under their node when the table references it.
export function ideaState(entries: readonly EvidenceEntry[], table: StatementTable, shown: readonly { readonly nodeId: string; readonly item: IdeaItem }[] = []): Ideas {
  const nodeOf = new Map<string, string>();
  for (const row of table) if (!nodeOf.has(row.id)) nodeOf.set(row.id, row.nodeId);
  const items = new Map<string, IdeaItem[]>();
  for (const row of table) if (!items.has(row.nodeId)) items.set(row.nodeId, []);
  for (const e of entries) {
    if (!isAnswer(e)) continue;
    const node = nodeOf.get(e.statementId);
    if (node === undefined) continue;
    const assistance: AssistanceState = e.assistance;
    items.get(node)!.push({
      seq: e.seq,
      page: e.rung,
      assistance,
      kind: "response",
      polarity: POLARITY[e.response],
      statementId: e.statementId,
    });
  }
  for (const h of shown) items.get(h.nodeId)?.push(h.item);
  const out: { [nodeId: string]: IdeaNodeState } = {};
  for (const [node, list] of items) out[node] = ideaNodeState(list);
  return out;
}
