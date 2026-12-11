// Plan 025, unit SB-E: the storyboard's one word table (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-Q1).
// Every W-SB-* default of the units (shell, cards, annotator, sources with the moment words, the add button), merged,
// plus the approved claim-card words the cards reuse in their own sense (W-CL-think, W-CL-claim, read from the wording
// table). The W-SB-* rows are NOT in the wording store yet: the storyboard is behind `storyboard=1`, which is in no
// profile; that switch is the gate until the owner approves these words (listed in docs/completion/025-SBE.md).
import { CLAIM_CARD_WORDS } from "@hazbot/contracts";
import { scaffoldWords } from "../features/scaffold-words";
import { ANNOTATE_WORDS } from "./annotate";
import { ADD_WORDS } from "./add-button";
import { CARD_WORDS } from "./cards";
import { MOMENT_WORDS } from "./moments";
import { SHELL_WORDS } from "./shell";
import { SOURCE_WORDS } from "./sources";
import { JOURNAL_WORDS } from "./journal";
import type { StoryWords } from "./types";

// Plan 025, round 5, SB-record (unit SB-R): + JOURNAL_WORDS (W-SB-too-large, a DRAFT default).
export const STORY_WORDS: StoryWords = { ...SHELL_WORDS, ...CARD_WORDS, ...ANNOTATE_WORDS, ...SOURCE_WORDS, ...MOMENT_WORDS, ...ADD_WORDS, ...JOURNAL_WORDS };
// Approved rows reused in their own sense, with their approved text as the fallback.
export const REUSED_WORDS: StoryWords = { "W-CL-think": "I think", "W-CL-claim": "I claim" };

// One `word(id)` for every part of the storyboard: a W-SB-* default, or a reused approved word from the table.
export function storyWord(search: string): (id: string) => string {
  return (id) => {
    if (id in REUSED_WORDS) return scaffoldWords(id, search, CLAIM_CARD_WORDS) ?? REUSED_WORDS[id]!;
    return STORY_WORDS[id] ?? id;
  };
}
