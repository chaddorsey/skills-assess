// The shield (K3, K8): the one mechanism behind covers and holds. Visual and
// pointer blocking by an element on the surface; keyboard and
// assistive-technology blocking by `inert` inside the iframe. Neither ever
// swallows a click silently.

import type { AnchorId, PredicateName } from "./actions";

export const SHIELD_KINDS = ["cover", "hold"] as const;
export type ShieldKind = (typeof SHIELD_KINDS)[number];

export interface CoverSpec {
  readonly kind: "cover";
  readonly anchor: AnchorId;
}

export interface HoldSpec {
  readonly kind: "hold";
  readonly anchor: AnchorId;
  // Shown to the student, with the way out.
  readonly reason: string;
  readonly until: PredicateName;
  readonly maxMs: number;
}

export type ShieldSpec = CoverSpec | HoldSpec;

export const SHIELD_END_REASONS = ["uncovered", "released", "expired", "cancelled"] as const;
export type ShieldEndReason = (typeof SHIELD_END_REASONS)[number];

export interface ShieldState {
  // How many shields are on each anchor; an anchor is blocked while its count
  // is above zero. Two holds on one anchor count two until both end.
  readonly counts: { readonly [A in AnchorId]?: number };
}

// The surface the dispatcher drives. Declared here so the dispatcher (Unit 9)
// and the presentation (Unit 13) are written against one shape.
export interface Shield {
  // Returns an id for the shield that was put up.
  put(spec: ShieldSpec): number;
  end(id: number, why: ShieldEndReason): void;
  isBlocked(anchor: AnchorId): boolean;
  state(): ShieldState;
}
