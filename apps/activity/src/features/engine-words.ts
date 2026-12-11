// Plan 020, unit AP2 (WF2's follow-up F1; docs/completion/020-AP2.md): the causal engine's words on a page whose target
// is compared between RUNS (the wind page, a2p4), from the wildfire table's W-EN-W rows (contracts
// WILDFIRE_ENGINE_DRAFT_WORDS, generated from docs/pedagogy/store/authored/scaffold-wording-wildfire.json `engineDrafts`
// by scripts/pedagogy-scaffold-wording.mjs; approved by the owner's decisions review, round 2, 2026-12-09, plan 020's
// last section: D1 and D3 as drafted, D2 in the owner's words).
//
// A row's words are given only when its status is APPROVED (scaffold-words.ts shownAs gives "approved"). The engine's
// card cannot mark a draft ("[draft]"), so a draft row is left out even with drafts=1, and the row then stays as WF1
// left it (rows 2 and 3 silent, row 4 wordless at rung 5). Read by features/engine.ts mountEngine (the live engine) and
// the inspector's policy view (features/inspector/mount.ts), so both explain the same table.
import { WILDFIRE_ENGINE_DRAFT_WORDS, type ScaffoldWordRow } from "@hazbot/contracts";
import type { AcrossRunWords } from "../engine/policy/causal";
import { shownAs } from "./scaffold-words";

export const ACROSS_RUN_WORD_ROWS = {
  row2Tell: "W-EN-W-row2-tell-a2p4",
  // Plan 020 unit SM1 (the owner's round 3, WF-a2p4; docs/completion/020-SM1.md): row 2's ask in words about runs, a
  // DRAFT for the owner: left out (rule above) until it is approved, so row 2 asks the approved zone sentence till then.
  row2Ask: "W-EN-W-row2-ask-a2p4",
  row3Ask: "W-EN-W-row3-ask-runs",
  row4Ask: "W-EN-W-row4-ask-runs",
  // Plan 020 unit WF5 (docs/completion/020-WF5.md; plan 020, "The owner approves building WF4's recommended package"):
  // row 5's ask in words about runs, a DRAFT for the owner: left out (rule above) until it is approved, so row 5 asks
  // the approved zone sentence till then. Plan 020 unit WF6 (plan 020, "The owner approves row 5's runs wording on a2p4
  // (2026-12-11, verbatim)": "A is good, yes."): approved, so the page now gives it and row 5 asks it on a2p4.
  row5Ask: "W-EN-W-row5-ask-a2p4",
} as const satisfies Readonly<Record<keyof AcrossRunWords, string>>;

export function acrossRunWordsFor(search: string, rows: readonly ScaffoldWordRow[] = WILDFIRE_ENGINE_DRAFT_WORDS): AcrossRunWords {
  const out: { -readonly [K in keyof AcrossRunWords]: string } = {};
  for (const [key, id] of Object.entries(ACROSS_RUN_WORD_ROWS) as [keyof AcrossRunWords, string][]) {
    const r = rows.find((x) => x.id === id);
    if (!r) throw new Error(`engine words: no wording row ${id}`);
    if (shownAs(r, search) === "approved" && typeof r.text === "string") out[key] = r.text;
  }
  return out;
}
