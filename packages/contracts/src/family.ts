// The family's closed lists (plan 008, unit A1; amendment 3). Moved here from
// apps/activity/src/features/family.ts, which re-exports them, so the action
// vocabulary (./actions.ts) can name them. Types and constant tables only.

// The siblings that are built (FR-11).
export const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
export type SiblingId = (typeof SIBLINGS)[number];

// The sign layouts (C2 prototypes, task C2).
export const SIGN_LAYOUTS = ["plain", "stagger", "focus"] as const;
export type SignLayout = (typeof SIGN_LAYOUTS)[number];

// How a sibling raises its sign (FR-D2's optional `thrust`, as an enum).
export const RAISE_STYLES = ["raise", "thrust"] as const;
export type RaiseStyle = (typeof RAISE_STYLES)[number];

// Plan 021 amendment 1 (the owner, 2026-12-09): how a sibling comes to the "change my mind" table:
// `walkOn` walks to the spot (on from the right if off stage) and sets up; `inPlace` sets up where an
// on-stage sibling stands, with no walk.
export const TABLE_ENTRANCES = ["walkOn", "inPlace"] as const;
export type TableEntrance = (typeof TABLE_ENTRANCES)[number];

// The idea a sign holds (G1): plan 007's statement id when a statement is
// shown (`ST-W-001`), else a free id (`idea-<n>`). The validator checks the
// form only, not membership of any table.
// Plan 018, unit FT2: or an approved proposal of the triad bank posed through a triad (`PROP-F-O1`; the owner's
// answer 4 of 2026-12-06), whose id the sign's pick and the posing carry as the statement id.
export type IdeaId = string;
export const IDEA_ID_PATTERN = /^(ST-[A-Z]+-\d{3}|PROP-[A-Z]+-[A-Z]\d+|idea-\d+)$/;

// ---- The owl (docs/completion/034-OWL.md) ------------------------------------
// The family member that asks. It is NOT one of SIBLINGS: it holds no sign, takes no slot in the line-up, is not part
// of `family=` and never carries a rival idea. It flies down, perches, and a question card with an open response field
// hangs from its talons (apps/activity/src/features/owl.ts; only with the page switch `owl=1`).
export const OWL = "owl";
// The longest question the owl may hold, and the longest response it keeps (characters).
export const OWL_QUESTION_MAX_CHARS = 280;
export const OWL_RESPONSE_MAX_CHARS = 1000;

// A sign: which sibling holds it, the idea it holds, and its words.
export interface Sign {
  readonly sibling: SiblingId;
  readonly idea: IdeaId;
  readonly text: string;
}
