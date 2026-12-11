// Plan 029, unit U6 (docs/plans/2026-12-10-029-intro-triads-investigation.md A5.3, B3.4): flood's reader port for the
// intro sequence (evidence/intro-sequence.ts IntroReader). The statement ids one run of `page` has shown enough of: the
// seen-enough moments of the flood snapshot's `seenEnough` part (claims/seen-enough-moments.ts deriveSeenEnough,
// unchanged, reached through ./snapshot.ts as every reader outside src/claims reaches it) whose run is that run. An
// intro sign is a one-run claim (IT4), so only the moment's own run is read (`with` is not). For a saved MOMENT
// (`pausedSeq`), only reads at or before the pause count. Pure.
import type { EvidenceEntry } from "@hazbot/contracts";
import type { IntroReader } from "../../../evidence/intro-sequence";
import { buildFloodSnapshot } from "./snapshot";

export const floodIntroReader: IntroReader = (entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null) => {
  const moments = buildFloodSnapshot(entries, page, undefined, { tiers: true }).seenEnough!.moments.filter((m) => m.startedSeq === startedSeq && (pausedSeq === null || m.seq <= pausedSeq));
  return [...new Set(moments.map((m) => m.claim))];
};
