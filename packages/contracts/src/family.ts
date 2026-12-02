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

// The idea a sign holds (G1): plan 007's statement id when a statement is
// shown (`ST-W-001`), else a free id (`idea-<n>`). The validator checks the
// form only, not membership of any table.
export type IdeaId = string;
export const IDEA_ID_PATTERN = /^(ST-[A-Z]+-\d{3}|idea-\d+)$/;

// A sign: which sibling holds it, the idea it holds, and its words.
export interface Sign {
  readonly sibling: SiblingId;
  readonly idea: IdeaId;
  readonly text: string;
}
