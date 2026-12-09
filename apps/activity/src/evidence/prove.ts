// Plan 020, unit PW1 ("Prove me wrong"; docs/completion/020-PW1.md): how the record tells a counterclaim's posing from
// any other statement posing. The card (features/prove.ts) writes the ask rung's `support` first, with the decision key
// "R-prove:<triggerSeq>:<claim>" (the situations' row R-prove, engine/external/flood-situations.ts FLOOD_PROVE_ROW), and
// then an ordinary page posing (`presenter: "activity"`) naming that support in `supportSeq`. So no field of any entry
// is new: the posing and the answer have the shapes every reader already reads (a disagree citing evidence), and the
// support's key says where it came from. Pure: types from contracts only.
import type { EvidenceEntry } from "@hazbot/contracts";

export const PROVE_KEY_PREFIX = "R-prove:";

const isProveSupport = (e: EvidenceEntry | undefined): boolean => e !== undefined && e.kind === "support" && typeof e.decisionKey === "string" && e.decisionKey.startsWith(PROVE_KEY_PREFIX);

// The support seqs of every counterclaim posing in the record.
export function proveSupportSeqs(entries: readonly EvidenceEntry[]): Set<number> {
  const out = new Set<number>();
  for (const e of entries) if (isProveSupport(e)) out.add(e.seq);
  return out;
}

// Whether the posing `p` was put in the "Prove me wrong" card.
export function isProvePosing(entries: readonly EvidenceEntry[], p: EvidenceEntry): boolean {
  if (p.kind !== "statement" || p.response !== null || p.supportSeq === null) return false;
  const s = p.supportSeq;
  return isProveSupport(entries.find((x) => x.seq === s));
}

// The counterclaims the record shows were put in the card (any page, any visit).
export function floodProveShown(entries: readonly EvidenceEntry[]): Set<string> {
  const keys = proveSupportSeqs(entries);
  const out = new Set<string>();
  if (keys.size === 0) return out;
  for (const e of entries) if (e.kind === "statement" && e.response === null && e.supportSeq !== null && keys.has(e.supportSeq)) out.add(e.statementId);
  return out;
}
