// Plan 020, unit WF3 (docs/completion/020-WF3.md; plan 025 round 6, WF-claims: "Do it next"): the words box with the
// claim cards, common to every simulation that mounts them (the owner, plan 020: "6) Yes -- same component."). Lifted
// unchanged out of flood's mount (features/flood-words.ts, plan 020 unit CL1), so flood and wildfire call one function:
//  - `claimCardsState(search)`: with notebook=1 and every W-CL word shown, the words box (features/words-box.ts) is
//    mounted with its `cards` option (Save makes a statement and clears) and the cards (features/claim-cards.ts) are
//    mounted around it in the thinking region; otherwise the box is mounted without them, exactly as before, and a
//    refusal's reason is `__hazbot.claimCardsRefused`.
//  - Everything a simulation decides is an option: the box's name and words, its run choices and run slot, the starter,
//    the attach control, how pages group into activities, and the central question (flood's; wildfire has none, so no
//    attaching to a question and no sub-questions: CL1's no-question mode).
// Nothing here names a simulation. `titlesOf` (lifted from flood-words.ts) names a saved item by its page's
// `sourceActivity`/`sourcePage`, which every simulation's pages may carry.
import type { EvidenceEntry, StarterVocabulary } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import type { FeatureContext } from "../main";
import type { DrawerItem } from "../storyboard/types";
import type { TitleContext } from "./attach-control";
import { claimCardsState, mountClaimCards, pinWordText, pinWords, type ClaimCards, type ClaimWord } from "./claim-cards";
import { mountWordsBox, type StarterOffer, type WordsBox, type WordsBoxWords } from "./words-box";

export interface ClaimWordsOptions {
  // The words box's name (the prefix of its ids and test ids) and its words.
  readonly name: string;
  readonly words: WordsBoxWords;
  readonly runChoices: (entries: readonly EvidenceEntry[]) => readonly { readonly run: number; readonly label: string; readonly description: string }[];
  // False: no run slot in the box or in a card's edit (wildfire). Absent: the run slot, as on flood.
  readonly runSlot?: boolean;
  readonly starter: StarterOffer | null;
  readonly vocabulary: StarterVocabulary | null;
  readonly attach: { readonly titles: TitleContext } | null;
  // How pages group into activities (claim-cards' `activityOf`).
  readonly activityOf: (page: string) => string;
  // Whether the central question is on this page (attaching and sub-questions). False: CL1's no-question mode.
  readonly question: boolean;
  readonly questionText?: Parameters<typeof mountClaimCards>[0]["questionText"];
  readonly earlierWord?: ClaimWord | null;
  readonly bringWord?: ClaimWord | null;
  readonly addToStoryboard?: (item: DrawerItem) => void;
  // Plan 030, Part C, unit C-U2: the statements "Test this" may take up (claim-cards.ts `testFromIds`); absent:
  // TEST_FROM_IDS, as before. (Merge of main: main lifted the cards' mount here from flood-words.ts.)
  readonly testFromIds?: ReadonlySet<string>;
  // Plan 031 unit N (N2): a page's central question, for My Questions (claim-cards' `activityQuestion`); absent: none.
  readonly activityQuestion?: (page: string) => { readonly key: string; readonly text: string } | null;
}

export interface ClaimWordsMount {
  readonly box: WordsBox;
  // The cards, or null (notebook=1 off, or refused).
  readonly cards: ClaimCards | null;
}

export function mountClaimWords(
  ctx: Pick<FeatureContext, "surface" | "debug">,
  record: EvidenceRecord,
  page: string,
  search: string,
  o: ClaimWordsOptions,
): ClaimWordsMount {
  // Plan 020, unit CL1: with notebook=1 (and every card word shown), each saved statement becomes a card in the
  // notebook's "My claims" tab and the box clears (features/claim-cards.ts). The cards are mounted after the box, and
  // the box's Save reaches them through `cardsRef`. Otherwise (refused: `__hazbot.claimCardsRefused`) the box is as before.
  const cardState = claimCardsState(search);
  if ("refused" in cardState && cardState.refused !== null) ctx.debug.claimCardsRefused = cardState.refused;
  let cardsRef: ClaimCards | null = null;
  const box = mountWordsBox(ctx, record, page, {
    name: o.name,
    words: o.words,
    runChoices: o.runChoices,
    starter: o.starter,
    vocabulary: o.vocabulary,
    attach: o.attach,
    // Plan 031 unit N (N3, N5): in card mode, the claim-making section's words (the owner's: "Make a claim", "Add a run
    // that shows it", "Investigate my claim"); each falls back to the box's own word were its row not shown here.
    cards: "words" in cardState ? { save: (c) => cardsRef?.save(c) ?? false, words: claimMakingWords(search, o.words) } : null,
    // Plan 031 iteration 2 (I2-N5): in card mode no run slot (the box and a card's edit): "Attach saved runs" is the one
    // way to add a run. Without the cards, as before.
    ...(o.runSlot === false || "words" in cardState ? { runSlot: false } : {}),
  });
  if ("words" in cardState) {
    const boxEl = ctx.surface.thinking.querySelector<HTMLElement>(`:scope > [data-testid="${o.name}"]`);
    if (boxEl) {
      cardsRef = mountClaimCards({
        record,
        page,
        search,
        region: ctx.surface.thinking,
        box: boxEl,
        words: cardState.words,
        boxWords: o.words,
        runChoices: o.runChoices,
        activityOf: o.activityOf,
        question: o.question,
        attach: o.attach,
        ...(o.questionText ? { questionText: o.questionText } : {}),
        ...(o.earlierWord !== undefined ? { earlierWord: o.earlierWord } : {}),
        ...(o.bringWord !== undefined ? { bringWord: o.bringWord } : {}),
        debug: ctx.debug,
        ...(o.addToStoryboard ? { addToStoryboard: o.addToStoryboard } : {}),
        runSlot: false,
        ...(o.testFromIds !== undefined ? { testFromIds: o.testFromIds } : {}),
        ...(o.activityQuestion ? { activityQuestion: o.activityQuestion } : {}),
      });
    }
  }
  return { box, cards: cardsRef };
}

// Plan 031 unit N: the claim-making section's words on a page with this search.
export function claimMakingWords(search: string, box: WordsBoxWords): { readonly legend: string; readonly addRun: string; readonly investigate: string } {
  const P = pinWords(search);
  return {
    legend: P["W-NB-make-claim"] ? pinWordText(P["W-NB-make-claim"]) : box.legend,
    addRun: P["W-NB-add-run"] ? pinWordText(P["W-NB-add-run"]) : box.runSlot,
    investigate: P["W-NB-investigate"] ? pinWordText(P["W-NB-investigate"]) : box.save,
  };
}

// Plan 019, unit G3b (lifted from features/flood-words.ts by WF3, unchanged): how the attach control names an item: its
// page as the saved-runs panel labels it (features/saved-runs.ts `pageLabel`), and a clock time for a run with no
// completed ordinal.
export function titlesOf(sim: FeatureContext["sim"]): TitleContext {
  return {
    sim,
    pageLabel: (page) => {
      const p = sim.pages.list.find((x) => x.id === (sim.pages.retired?.[page ?? ""] ?? page)) as { sourceActivity?: unknown; sourcePage?: unknown } | undefined;
      if (p && typeof p.sourceActivity === "number" && typeof p.sourcePage === "number") return `Activity ${p.sourceActivity}, page ${p.sourcePage}`;
      return page ?? "";
    },
    timeOf: (at) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
  };
}
