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
import type { FloodThinkingFact, StarterWording } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { floodThinkingFact } from "../sims/flooding-model/facts/thinking";
import type { FeatureContext } from "../main";
import { floodFactsOn } from "./flood-facts";
import { floodRunChoices } from "./flood-statement";
import { curriculumFor, resolveSim } from "../curricula/index";
import { engineFreeFacts } from "../curricula/parts";
import { mountWordsBox, starterOffer, type WordsBox } from "./words-box";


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
}

export function mountFloodWords(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: EvidenceRecord,
  page: string,
  search: string,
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
  const box = mountWordsBox(ctx, record, page, {
    name: "flood-words",
    words: FLOOD_WORDS,
    runChoices: floodRunChoices,
    starter: starterOffer(vocabulary, starters ?? null, search),
    vocabulary,
  });

  const feature: FloodWords = {
    ...box,
    thinking: () => floodThinkingFact(record.entries(), page),
  };
  ctx.debug.floodWords = {
    values: () => feature.values(),
    starter: () => feature.starter(),
    thinking: () => JSON.parse(JSON.stringify(feature.thinking())) as FloodThinkingFact,
  };
  return feature;
}
