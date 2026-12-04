// Plan 011, unit F8: the thinking fact of one flood page. Pure. Seqs only,
// never the student's words. See FloodThinkingFact (packages/contracts/src/
// sims/flood-facts.ts) for why this is not a field of FloodFacts.
import type { EvidenceEntry, FloodThinkingFact, ThinkingEntry } from "@hazbot/contracts";

export function floodThinkingFact(entries: readonly EvidenceEntry[], page: string): FloodThinkingFact {
  const mine = entries.filter((e): e is ThinkingEntry => e.kind === "thinking" && e.rung === page && e.box === "think");
  const latest = mine.reduce<ThinkingEntry | null>((best, e) => (best === null || e.seq > best.seq ? e : best), null);
  return {
    versionSeqs: mine.map((e) => e.seq).sort((a, b) => a - b),
    latestSeq: latest?.seq ?? null,
    latestVersion: latest?.version ?? null,
  };
}
