// The evidence signal's worker (features/evidence-signal.ts starts it). Reports only: it is in a `reporting/` folder
// and is the ONE place a page module reaches the reporting layer, as a separate script behind a message boundary
// (sims/reporting-boundary.test.ts names the exception). The page posts its record; this posts back two counts and
// nothing else: no item, no descriptor, no indicator, no level ever reaches the page.
//
// Rejected: an invisible <iframe> reading localStorage itself (no record would cross the boundary at all, but 122
// places in the e2e specs enumerate the page's frames, and a second frame would break an unknown number of them);
// importing ./items.ts from the page (the boundary's whole point).
import type { EvidenceEntry } from "@hazbot/contracts";
import { createEvidenceTracker } from "./items";

export interface SignalRequest {
  readonly sim: string;
  readonly entries: readonly EvidenceEntry[];
}
export interface SignalReply {
  // Pieces of evidence that were not in the record the last time it was read.
  readonly fresh: number;
  readonly total: number;
}

const track = createEvidenceTracker();
const scope = self as unknown as { onmessage: ((e: MessageEvent<SignalRequest>) => void) | null; postMessage: (m: SignalReply) => void };
scope.onmessage = (e) => {
  try {
    scope.postMessage(track(e.data.entries, e.data.sim));
  } catch {
    scope.postMessage({ fresh: 0, total: 0 });
  }
};
