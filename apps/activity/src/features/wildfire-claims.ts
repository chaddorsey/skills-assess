// Plan 020, unit WF3 (docs/completion/020-WF3.md; plan 025 round 6, WF-claims: "Do it next"; 020-WF2.md follow-up F2):
// the claim cards on wildfire, the same component as flood's (the owner, plan 020: "6) Yes -- same component.").
//
// With engine=causal and notebook=1 (and every notebook and W-CL word shown here: `claimCardsState`), wildfire's thinking
// region holds the common words box in card mode and the claim cards (features/claim-words.ts `mountClaimWords`, which
// flood's mount calls too), INSTEAD of wildfire's own thinking box (features/thinking.ts). This is the shape CL1 gave
// flood: the words box saves each statement as a card and clears; "Still investigating", "Make this a Claim", edit in
// place, the pinned strip, evidence by attaching saved runs. Wildfire has no central question, so the cards run in CL1's
// no-question mode (no attaching to a question, no sub-questions). The box has no run slot (wildfire's box has had none
// since plan 005 amendment 72: saved runs are attached instead), so a card's evidence is the saved runs attached to it.
//
// Otherwise (no notebook=1, or the cards refused) this returns false and main.ts mounts wildfire's own thinking box,
// exactly as before.
//
// Old records: thinking entries without a claim id (wildfire's box, any frame, `because`, `maybe`) stay in the record and
// are read by every reader as before (the engine, the reporting, the inspector). In card mode they are not shown as cards
// and not put back into the box: CL1's best guess 7 on flood (an idea written before the cards), still open for the
// owner. Without notebook=1 the old box shows them exactly as before.
//
// The words: the common words box's (FLOOD_WORDS, approved by the owner 2026-12-03 for the words box; the Lab's box shows
// them too) and the W-CL rows (CLAIM_CARD_WORDS, all approved; a table of their own that names no simulation, read the
// same way on every page). Their place on wildfire is listed for the owner's confirmation in 020-WF3.md.
import type { StarterWording } from "@hazbot/contracts";
import { curriculumFor, resolveSim } from "../curricula/index";
import type { EvidenceRecord } from "../evidence/record";
import type { FeatureContext } from "../main";
import type { DrawerItem } from "../storyboard/types";
import { claimCardsState, type ClaimCards } from "./claim-cards";
import { mountClaimWords, titlesOf } from "./claim-words";
import { FLOOD_WORDS } from "./flood-words";
import { runChoices } from "./thinking";
import { starterOffer, type WordsBox } from "./words-box";

// The words box's name on wildfire (its ids and test ids: wildfire-words-text, wildfire-words-save, ...).
export const WILDFIRE_WORDS_NAME = "wildfire-words";

// Whether wildfire's thinking region holds the claim cards on a page with this search (notebook=1 and every word shown).
export const wildfireClaimCardsOn = (search: string): boolean => "words" in claimCardsState(search);

// A wildfire page's activity: its `sourceActivity` (a2p3, a2p4 and a2p5 are Activity 2), else the page itself. Best
// guess (020-WF3.md): claims group by activity, as flood's do by the curriculum's question pages.
export function wildfireActivityOf(sim: Pick<FeatureContext["sim"], "pages">): (page: string) => string {
  return (page) => {
    const p = sim.pages.list.find((x) => x.id === page) as { sourceActivity?: unknown } | undefined;
    return p && typeof p.sourceActivity === "number" ? `activity-${p.sourceActivity}` : page;
  };
}

export interface WildfireClaims {
  readonly box: WordsBox;
  readonly cards: ClaimCards | null;
}

// Mounts the words box and the cards in wildfire's thinking region, or returns null (the caller then mounts wildfire's
// own thinking box). The region gets the same marks as wildfire's box gives it (`data-engine`, its role and name).
export function mountWildfireClaims(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: EvidenceRecord,
  page: string,
  search: string,
  // Plan 029, round 7, VIEW-saved (unit DU4): `savedWord` (only while a demo user is only viewed) replaces "Saved."
  // under a claim; absent: as before.
  story: { readonly addToStoryboard?: (item: DrawerItem) => void; readonly savedWord?: string } = {},
): WildfireClaims | null {
  if (!wildfireClaimCardsOn(search)) {
    // The reason, as flood's mount gives it, only when notebook=1 is on and the cards' words may not be shown.
    const state = claimCardsState(search);
    if ("refused" in state && state.refused !== null) ctx.debug.claimCardsRefused = state.refused;
    return null;
  }
  const region = ctx.surface.thinking;
  ctx.surface.root.dataset.engine = "causal";
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", "What I think so far");
  // Plan 020, unit WF7: the starter's ids (the adapter's starterVocabulary: the frame's lists less wind direction and
  // intensity, sims/wildfire-model/starter-vocabulary.ts) and words (the curriculum's `starters`, rows W-ST-W-*).
  const adapter = resolveSim(ctx.sim);
  const vocabulary = adapter?.starterVocabulary ?? null;
  const starters = (curriculumFor(ctx.sim)?.starters as StarterWording | undefined) ?? null;
  const mounted = mountClaimWords(ctx, record, page, search, {
    name: WILDFIRE_WORDS_NAME,
    words: story.savedWord ? { ...FLOOD_WORDS, saved: story.savedWord } : FLOOD_WORDS,
    runChoices,
    runSlot: false,
    // Plan 020, unit WF7 (docs/completion/020-WF7.md; the starter words sheet's D-1, D-4 and D-6, approved by the
    // owner's "build it"; was `starter: null, vocabulary: null`): the optional sentence starter, under the box, the same
    // lists on a2p3, a2p4 and a2p5. Null without starters=1 (the box is then exactly the free-text box, as before).
    starter: starterOffer(vocabulary, starters, search),
    vocabulary,
    attach: { titles: titlesOf(ctx.sim) },
    activityOf: wildfireActivityOf(ctx.sim),
    question: false,
    ...(story.addToStoryboard ? { addToStoryboard: story.addToStoryboard } : {}),
  });
  return mounted;
}
