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
import type { EvidenceEntry, FloodThinkingFact } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { floodThinkingFact } from "../sims/flooding-model/facts/thinking";
import type { FeatureContext } from "../main";
import { floodFactsOn } from "./flood-facts";
import { floodRunChoices } from "./flood-statement";
import { latestVersions, planSave, runLabel } from "./thinking";
import { resolveSim } from "../curricula/index";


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

export interface FloodWords {
  // What is on screen now: the text and the chosen run (null for none).
  values(): { text: string; run: number | null };
  thinking(): FloodThinkingFact;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<Record<string, string>> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

export function mountFloodWords(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: EvidenceRecord,
  page: string,
  search: string,
): FloodWords | null {
  if (!floodFactsOn(search)) return null;
  // Plan 019, unit A7: decided by the facts member, not by the key (`factsRefused` is already set by mountFloodFacts).
  if (resolveSim(ctx.sim)?.facts === undefined) return null;
  ctx.surface.root.dataset.words = "flood";
  const W = FLOOD_WORDS;
  const pageEntries = (): EvidenceEntry[] => record.entries().filter((e) => e.rung === page);

  const set = el("fieldset", { class: "thinking-box", "data-testid": "flood-words" });
  set.append(el("legend", {}, W.legend));
  const area = el("textarea", { id: "flood-words-text", rows: "3", "data-testid": "flood-words-text" });
  const runSel = el("select", { id: "flood-words-run", "data-testid": "flood-words-run" });
  const save = el("button", { type: "button", class: "thinking-save", "data-testid": "flood-words-save" }, W.save);
  const status = el("span", { class: "thinking-status", role: "status", "aria-live": "polite", "data-testid": "flood-words-status" });
  set.append(
    el("label", { for: "flood-words-text" }, W.label),
    area,
    el("label", { for: "flood-words-run" }, W.runSlot),
    runSel,
    save,
    status,
  );
  ctx.surface.thinking.append(set);

  const refreshRuns = (): void => {
    const chosen = runSel.value;
    const options = [el("option", { value: "" }, W.noRun)];
    for (const c of floodRunChoices(record.entries())) options.push(el("option", { value: String(c.run) }, `${c.label}: ${c.description}`));
    if (chosen && !options.some((o) => o.value === chosen)) options.push(el("option", { value: chosen }, runLabel(Number(chosen))));
    runSel.replaceChildren(...options);
    runSel.value = chosen;
  };
  const chosenRun = (): number | null => {
    const n = Number(runSel.value);
    return runSel.value !== "" && Number.isInteger(n) ? n : null;
  };

  const doSave = (explicit: boolean): void => {
    const run = chosenRun();
    const draft = planSave(pageEntries(), "think", {
      text: area.value,
      because: "",
      frame: null,
      evidence: run === null ? [] : [{ kind: "run", run }],
    });
    if (draft) {
      record.append(draft);
      status.textContent = W.saved;
    } else if (explicit) {
      status.textContent = area.value.trim() ? W.alreadySaved : W.nothingYet;
    }
  };
  save.addEventListener("click", () => doSave(true));
  set.addEventListener("input", () => (status.textContent = ""));
  set.addEventListener("change", () => (status.textContent = ""));
  // Saves when focus leaves the whole box (moving between its parts does not count).
  set.addEventListener("focusout", (ev) => {
    const next = (ev as FocusEvent).relatedTarget as Node | null;
    if (!next || !set.contains(next)) doSave(false);
  });
  // A run finishing adds a choice to the run slot.
  record.subscribe((e) => {
    if (e.kind === "student-event" && e.name === "SimulationEnded") refreshRuns();
  });

  // Restore this page's latest version from the record.
  refreshRuns();
  const latest = latestVersions(pageEntries()).think;
  if (latest) {
    area.value = latest.text;
    const ref = latest.evidence.find((x) => x.kind === "run");
    if (ref && ref.kind === "run") {
      if (!Array.from(runSel.options).some((o) => o.value === String(ref.run))) runSel.append(el("option", { value: String(ref.run) }, runLabel(ref.run)));
      runSel.value = String(ref.run);
    }
  }

  const feature: FloodWords = {
    values: () => ({ text: area.value, run: chosenRun() }),
    thinking: () => floodThinkingFact(record.entries(), page),
  };
  ctx.debug.floodWords = {
    values: () => feature.values(),
    thinking: () => JSON.parse(JSON.stringify(feature.thinking())) as FloodThinkingFact,
  };
  return feature;
}
