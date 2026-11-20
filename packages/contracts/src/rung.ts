// A rung: one of Concord's eleven simulation configurations (R21), in
// Concord's order.

export interface Rung {
  // "a2p3" — activity and page in Concord's sequence.
  readonly id: string;
  // 0-based position in the ladder.
  readonly index: number;
  readonly sourceActivity: number;
  readonly sourcePage: number;
  readonly title: string;
  // Concord's URL parameters for the embed with `hazbotRules` removed (K5).
  readonly params: { readonly [key: string]: string };
  // The id of Concord's rule-set for this rung, kept for the host engine (K6).
  readonly ruleSet: string;
}

export const RUNG_COUNT = 11;
