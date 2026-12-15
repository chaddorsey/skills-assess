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
// Plan 031, unit W1: the central question, as flood's mount reads it.
import { questionOn, questionPlace } from "./question-switch";
// Plan 030 WA: "Test this" on wildfire's statement card, only with intro on.
import { mountClaimTest, type ClaimTest } from "./claim-test";
import type { Notebook } from "./notebook";
import type { StatementCard } from "./statement";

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
    // Plan 031, unit W1 (the owner, 2026-12-14: "Add questions and slides to wildfire and use for pills."; was
    // `question: false`, CL1's no-question mode): with question=1 on a page that shows the curriculum's question (CQ-W-a2,
    // PROPOSED, so today only with drafts=1), the cards attach to it and "Post My Claim" posts the claim as a pill under
    // it, exactly as flood's (features/flood-words.ts); otherwise the no-question mode, as before.
    ...wildfireQuestionOptions(ctx.sim, page, search),
    ...(story.addToStoryboard ? { addToStoryboard: story.addToStoryboard } : {}),
  });
  return mounted;
}

// Plan 031, unit W1: the question options of the claim cards on wildfire, as flood's mount gives them
// (features/flood-words.ts): `question` (question=1 and the page shows the curriculum's question, a proposed one only
// with drafts=1), the words a question-set entry stands for, and the page's activity question for My Questions.
export function wildfireQuestionOptions(sim: Pick<FeatureContext["sim"], "key">, page: string, search: string) {
  const curriculum = curriculumFor(sim);
  const member = curriculum?.questions;
  const id = curriculum?.id ?? null;
  const on = questionOn(search) && questionPlace(member, id, page, search).kind !== "none";
  if (!on) return { question: false } as const;
  return {
    question: true,
    questionText: (q: { readonly source: string; readonly text: string | null; readonly activity: string | null }) => (q.source === "written" ? q.text : (member?.rows.find((r) => r.activity === q.activity)?.text ?? null)),
    activityQuestion: (p: string) => {
      const place = questionPlace(member, id, p, search);
      return place.kind === "activity" ? { key: `activity:${place.activity}`, text: place.text } : null;
    },
  } as const;
}

// Plan 030 WA (docs/completion/030-WA.md; the owner's round-10 answer R10-wf-arc = here, and C-adapt = test-this:
// "adapting means rewriting the statement in one's own words through 'Test this'"): "Test this" on wildfire's statement
// card (the engine's card, in the claim dock), the SAME control and words as flood's and the Lab's (features/claim-test.ts
// mountClaimTest, the W-CT rows, all approved and naming no simulation: "Test this", "Put this idea in your own words",
// "The card said:", "Save", "Cancel"); its press opens a new "I think" card in wildfire's claim cards (WF3) with
// `from: <statement id>` (wildfire's approved statements are in evidence/claims.ts TEST_FROM_IDS). It is the control the
// arc's adapt point on a2p4 rings (features/engine.ts mountEngineArc). ONLY with intro on (in wildfire's defaults profile
// since plan 030 WA, the owner's WP-default = on; intro=0 turns it off) and the claim cards mounted (notebook=1): without
// either, nothing is offered and the card is exactly as before this plan (row WA-test-this-switch asks the owner whether
// "Test this" should also show on wildfire with intro off, as it does on flood). Null when not mounted.
export function mountWildfireClaimTest(o: {
  readonly search: string;
  readonly card: StatementCard | null;
  readonly claims: WildfireClaims | null;
  readonly notebook: Pick<Notebook, "show"> | null;
  readonly debug?: Record<string, unknown>;
}): ClaimTest | null {
  // Plan 031 unit H (H1; the owner, 2026-12-15: "This behavior should be consistent across all simulations"): offered
  // whenever wildfire's claim cards are mounted, as on flood, the Lab and Evolution Readiness, so every presented card is
  // in the notebook's card flow (features/statement.ts inCardFlow). Was also gated on intro on (row WA-test-this-switch):
  // with intro=0 wildfire's card kept the old run picker. The arc's adapt point still follows intro (features/engine.ts).
  if (o.card === null || o.claims?.cards == null) return null;
  return mountClaimTest({ search: o.search, card: o.card, cards: o.claims.cards, notebook: o.notebook, ...(o.debug !== undefined ? { debug: o.debug } : {}) });
}
