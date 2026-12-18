// Plan 033, unit G4: who owns an opportunity. Decided from the session's mode and the kind of boundary BEFORE any
// decision maker is asked, so two eligible sources can never both act on one boundary. The other source may still be
// run as a passive comparator on the same frozen reading; a comparator never reserves, never spends budget and never
// shows anything.
//
//   original       the native host decides, as it always has. Guidance owns nothing.
//   shadow         nobody owns it: every policy is a passive comparator.
//   local          the local selector.
//   partner        the partner, for the boundaries its contract supports; a boundary it does not support has NO owner
//                  (recorded as unsupported coverage, never handed to the local selector as a fallback).
//   chooser        (unit C1) a stand-in chooser owns EVERY boundary's decision; the local selector runs passively
//                  beside it for comparison, exactly as it does beside the partner. It is not the partner.
//   collaborative  a fixed responsibility table: the partner interprets a completed comparison (run-end); the local
//                  selector keeps the boundaries the partner contract does not carry (claims, storyboard).
import type { DecisionOwner, GuidanceSession } from "@hazbot/contracts";
import type { BoundaryKind } from "./read";

// The boundaries Activity Player v1's automatic opportunities carry: a completed run only
// (docs/design/guidance-v1/activity-player-integration.md). Claims and storyboard review have no automatic mapping.
export const PARTNER_BOUNDARIES: readonly BoundaryKind[] = ["run-end"];

export interface Ownership {
  readonly owner: DecisionOwner;
  // Policies run passively on the same reading, for comparison only.
  readonly comparators: readonly ("local" | "partner")[];
  readonly reason: string;
}

export function ownerOf(session: Pick<GuidanceSession, "mode" | "transport">, boundary: BoundaryKind): Ownership {
  const partnerCan = PARTNER_BOUNDARIES.includes(boundary) && session.transport !== "none";
  switch (session.mode) {
    case "original":
      return { owner: "native", comparators: [], reason: "original" };
    case "shadow":
      return { owner: "none", comparators: partnerCan ? ["local", "partner"] : ["local"], reason: "shadow-observes" };
    case "local":
      return { owner: "local", comparators: [], reason: "local-mode" };
    case "partner":
      return partnerCan ? { owner: "partner", comparators: ["local"], reason: "partner-led" } : { owner: "none", comparators: ["local"], reason: session.transport === "none" ? "no-transport" : "boundary-unsupported-by-partner" };
    case "chooser":
      return { owner: "advisor", comparators: ["local"], reason: "chooser-owns-every-boundary" };
    case "collaborative":
      return partnerCan ? { owner: "partner", comparators: ["local"], reason: "collaborative-partner-interprets-run" } : { owner: "local", comparators: [], reason: "collaborative-local-keeps-boundary" };
  }
}
