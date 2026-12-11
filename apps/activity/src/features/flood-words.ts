// Plan 011, unit F8: a place for words on flood pages. A free-text box with NO
// sentence frame, behind the same page switch as unit F4 (`facts=1`, off by
// default). Without the switch, or on another simulation, `mountFloodWords`
// returns at once: no element, no debug entry, no subscription, no record
// entry. (The wildfire framed box, features/thinking.ts, and
// FRAME_VARIABLES are not touched; this file only reuses its pure
// `planSave`, `latestVersions` and `runLabel`.)
//
// What it writes: a `thinking` entry (box "think", frame null, because "",
// ideaSource "student", kept false) for each saved version of the words
// whose content changed, with version counted per page and `previousSeq` the
// page's previous version. The one optional slot is the run the student says
// shows it (an `evidence` ref of kind "run", from the completed runs in the
// record), which is what the reporting extractor's
// "cited-a-run-in-the-thinking-box" reads. Free text is stored, never
// interpreted: nothing here reads the words, scores them, or poses anything.
// Saves happen on the Save button and when focus leaves the box.
//
// Where it sits: the page's thinking region (left column), below the C13
// statement card when that is on too. Our column, never over the simulation.
//
// Plan 019, unit F1: the box itself is now the common words box
// (features/words-box.ts); this file is its flood mount. Without `starters=1`
// the box's DOM and behaviour are exactly as before. With `starters=1` the box
// offers flood's optional sentence starter (the adapter's starterVocabulary,
// the curriculum's starters member: draft rows W-ST-*, shown only with
// drafts=1 and marked), and a version built with it carries `starter`.
//
// Plan 019, unit G3b (the owner, 2026-12-08, hand-over item 6 = A): with `attach=1` (in flood's defaults profile since unit G5, collapsed until opened) the
// box gains the common attach control (features/attach-control.ts, the words box's `attach` option): saved items on the
// shelf (flood runs and moments, and a companion's, such as the Lab's on the open page) attached to the idea, as
// wildfire's thinking box does, in the same `attachment` entries. Without `attach=1` the box is exactly as before.
import type { FloodThinkingFact, StarterWording } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { floodThinkingFact } from "../sims/flooding-model/facts/thinking";
import type { FeatureContext } from "../main";
import { floodFactsOn } from "./flood-facts";
import { floodRunChoices } from "./flood-statement";
import { curriculumFor, resolveSim } from "../curricula/index";
import { engineFreeFacts } from "../curricula/parts";
import { mountWordsBox, starterOffer, type WordsBox } from "./words-box";
import { attachOn, type TitleContext } from "./attach-control";
import { claimCardsState, mountClaimCards, type ClaimCards } from "./claim-cards";
import type { DrawerItem } from "../storyboard/types";
import { questionOn, questionPlace } from "./question-switch";
import { scaffoldWording } from "./scaffold-words";


// Student-facing wording of the box. Approved as written by the owner,
// 2026-12-03: "Also accept the wording to review and leave the reporting on
// flood for now." Kept minimal and in one place. Nothing here is a score,
// level or verdict.
export const FLOOD_WORDS = {
  legend: "What I think",
  label: "Write what you think.",
  runSlot: "The run that shows it",
  noRun: "No run chosen yet",
  save: "Save",
  saved: "Saved.",
  alreadySaved: "Already saved.",
  nothingYet: "Write something first.",
} as const;

export interface FloodWords extends WordsBox {
  thinking(): FloodThinkingFact;
  // Plan 020, unit CL1: the claim cards, with notebook=1 (features/claim-cards.ts); null otherwise.
  readonly cards: ClaimCards | null;
}

export function mountFloodWords(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: EvidenceRecord,
  page: string,
  search: string,
  // Plan 025, unit SB-D: passed to the claim cards (their "Add to storyboard" button); absent: no button.
  story: { readonly addToStoryboard?: (item: DrawerItem) => void } = {},
): FloodWords | null {
  if (!floodFactsOn(search)) return null;
  // Plan 019, unit A7: decided by the facts member, not by the key (`factsRefused` is already set by mountFloodFacts).
  // Unit F2b: and by the curriculum's engine (curricula/parts.ts `engineFreeFacts`): a simulation whose statements an
  // engine poses (wildfire's) has the engine's thinking box, and gets no words box though it has a facts member.
  const adapter = resolveSim(ctx.sim);
  if (adapter === null || engineFreeFacts(adapter).facts === null) return null;
  ctx.surface.root.dataset.words = "flood";
  // Plan 019, unit F1: the starter, from the members (null without starters=1, or when a row is not shown here).
  const vocabulary = adapter.starterVocabulary ?? null;
  const starters = curriculumFor(ctx.sim)?.starters as StarterWording | undefined;
  // Plan 020, unit CL1: with notebook=1 (and every card word shown here), each saved statement becomes a card in the
  // notebook's "My claims" tab and the box clears (features/claim-cards.ts). The cards are mounted after the box, and
  // the box's Save reaches them through `cardsRef`. Otherwise (refused: `__hazbot.claimCardsRefused`) the box is as before.
  const cardState = claimCardsState(search);
  if ("refused" in cardState && cardState.refused !== null) ctx.debug.claimCardsRefused = cardState.refused;
  let cardsRef: ClaimCards | null = null;
  const box = mountWordsBox(ctx, record, page, {
    name: "flood-words",
    words: FLOOD_WORDS,
    runChoices: floodRunChoices,
    starter: starterOffer(vocabulary, starters ?? null, search),
    vocabulary,
    attach: attachOn(search) ? { titles: titlesOf(ctx.sim) } : null,
    cards: "words" in cardState ? { save: (c) => cardsRef?.save(c) ?? false } : null,
  });
  if ("words" in cardState) {
    const curriculum = curriculumFor(ctx.sim);
    const member = curriculum?.questions;
    const boxEl = ctx.surface.thinking.querySelector<HTMLElement>(':scope > [data-testid="flood-words"]');
    if (boxEl) {
      cardsRef = mountClaimCards({
        record,
        page,
        search,
        region: ctx.surface.thinking,
        box: boxEl,
        words: cardState.words,
        boxWords: FLOOD_WORDS,
        runChoices: floodRunChoices,
        activityOf: (p) => member?.pages[p] ?? p,
        question: questionOn(search) && questionPlace(member, curriculum?.id ?? null, page).kind !== "none",
        attach: attachOn(search) ? { titles: titlesOf(ctx.sim) } : null,
        // Plan 021, unit OX2: a question-set entry's words (the student's own, or the curriculum's approved question;
        // as features/question.ts `questionWords`, not imported so the question module stays loaded on demand), and
        // the "Earlier questions" words (row W-CQ-earlier, approved: plan 020 unit AP2).
        questionText: (q) => (q.source === "written" ? q.text : (member?.rows.find((r) => r.activity === q.activity)?.text ?? null)),
        earlierWord: member ? scaffoldWording("W-CQ-earlier", search, member.wording.rows) : null,
        // Plan 021, unit OX6 (OX-D8 (b)): "Bring here" on a past card, on the open page only (row W-CQ-bring-here, a
        // draft: null without drafts=1, and then past cards are as before).
        // Plan 028, unit FX (the owner's D-fix-open-page = both, 2026-12-10): a curriculum whose question words have no
        // such row gets null (the control hidden) instead of a throw that stopped every mount after this one (was:
        // `scaffoldWording(...)` unguarded; Evolution Readiness's a10p1 with notebook=1, docs/completion/028-BR.md).
        bringWord:
          member && member.open.includes(page) && member.wording.rows.some((r) => r.id === "W-CQ-bring-here")
            ? scaffoldWording("W-CQ-bring-here", search, member.wording.rows)
            : null,
        debug: ctx.debug,
        ...(story.addToStoryboard ? { addToStoryboard: story.addToStoryboard } : {}),
      });
    }
  }

  const feature: FloodWords = {
    ...box,
    thinking: () => floodThinkingFact(record.entries(), page),
    cards: cardsRef,
  };
  ctx.debug.floodWords = {
    values: () => feature.values(),
    starter: () => feature.starter(),
    thinking: () => JSON.parse(JSON.stringify(feature.thinking())) as FloodThinkingFact,
    attachments: () => feature.attachments(),
  };
  return feature;
}

// Plan 019, unit G3b: how the attach control names an item: its page as the saved-runs panel labels it
// (features/saved-runs.ts `pageLabel`), and a clock time for a run with no completed ordinal.
function titlesOf(sim: FeatureContext["sim"]): TitleContext {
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
