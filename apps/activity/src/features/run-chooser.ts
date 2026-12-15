// Plan 031 unit H (H1, H2; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 4";
// docs/completion/031-H.md). The owner, 2026-12-15, verbatim: "make the run chooser a pulldown-add function instead of
// laying out all the runs vertically. (The user should choose a run from the pulldown, then be presented with a second
// pulldown for designating supporting or going against before the Attach button is enabled.)"
//
// ONE chooser, used wherever a run is attached to a claim: the presented statement card's "Attach a run" view
// (features/statement.ts) and a pinned or notebook card's "Attach saved runs" picker (features/attach-control.ts).
//  - a run pulldown: first option "Choose a run" (the statement card's approved W.pickRunNone), then the runs offered;
//  - once a run is chosen, a second pulldown: "choose…" (the frame's approved first option), "supports it", "goes
//    against it" (thinking.ts STANCE_WORDS, approved 2026-12-02);
//  - `value()` is the pair once both are chosen, else null; the caller's Attach button is enabled only then.
// No new student-facing string. The Attach button and Cancel are the caller's (their words and acts differ).
//
// The first-time flow's anchors (features/page-anchors.ts FLOW_PAGE_ANCHORS; unit F's rings) are put here when asked:
// `claim:runs-box` on the run pulldown, `claim:run-choose` on the stance pulldown ONLY while a run is chosen (as it
// was on a checked run's "choose…"), so features/first-flow.ts `firstAttachStep` reads the same steps unchanged.
import type { AttachmentStance } from "@hazbot/contracts";
import { ATTACHMENT_STANCES } from "@hazbot/contracts";
import { STATEMENT_CARD_WORDS as W } from "./statement-words";
import { STANCE_WORDS, stanceLabel } from "./thinking";

// The "choose…" first option of a stance select (features/thinking.ts, the frame's and the stance select's).
export const CHOOSE_STANCE = "choose…";
// The run pulldown's first option: the statement card's approved "Choose a run".
export const CHOOSE_RUN = W.pickRunNone;

export interface RunChoiceOption {
  readonly value: string;
  readonly label: string;
}

export interface RunChooserOptions {
  readonly doc?: Document;
  // The prefix of the test ids: `<prefix>-run`, `<prefix>-stance`.
  readonly testPrefix: string;
  // The run pulldown's accessible name (the caller's approved words for the act).
  readonly runLabel: string;
  // Mark the pulldowns with the first-time flow's anchors.
  readonly anchors?: boolean;
  // Called after either pulldown changes.
  readonly onChange?: () => void;
}

export interface RunChooser {
  readonly root: HTMLElement;
  readonly run: HTMLSelectElement;
  readonly stance: HTMLSelectElement;
  // The runs offered, in order; a run already chosen stays chosen while it is still offered.
  setChoices(choices: readonly RunChoiceOption[]): void;
  // The chosen run and stance, or null until both are chosen.
  value(): { readonly item: string; readonly stance: AttachmentStance } | null;
  // Back to nothing chosen.
  reset(): void;
  setDisabled(disabled: boolean): void;
  // How many runs are offered.
  count(): number;
}

export function createRunChooser(o: RunChooserOptions): RunChooser {
  const doc = o.doc ?? document;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
    const n = doc.createElement(tag);
    for (const [k, v] of Object.entries(props)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  if (!doc.getElementById(RUN_CHOOSER_STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = RUN_CHOOSER_STYLE_ID;
    style.textContent = RUN_CHOOSER_CSS;
    doc.head.append(style);
  }
  const root = el("div", { class: "run-chooser", "data-testid": `${o.testPrefix}-chooser` });
  const run = el("select", { class: "run-chooser-run", "data-testid": `${o.testPrefix}-run`, "aria-label": o.runLabel });
  const stance = el("select", { class: "run-chooser-stance", "data-testid": `${o.testPrefix}-stance`, "aria-label": stanceLabel("") });
  stance.append(el("option", { value: "" }, CHOOSE_STANCE), ...ATTACHMENT_STANCES.map((st) => el("option", { value: st }, STANCE_WORDS[st])));
  if (o.anchors) run.dataset.anchor = "claim:runs-box";
  root.append(run, stance);
  let offered: readonly RunChoiceOption[] = [];

  const sync = (): void => {
    const chosen = run.value !== "";
    stance.hidden = !chosen;
    if (!chosen) stance.value = "";
    else stance.setAttribute("aria-label", stanceLabel(run.selectedOptions[0]?.textContent ?? ""));
    if (o.anchors) {
      if (chosen) stance.dataset.anchor = "claim:run-choose";
      else delete stance.dataset.anchor;
    }
  };
  run.addEventListener("change", () => {
    sync();
    o.onChange?.();
  });
  stance.addEventListener("change", () => o.onChange?.());

  const chooser: RunChooser = {
    root,
    run,
    stance,
    setChoices(choices) {
      const keep = run.value;
      const same = choices.length === offered.length && choices.every((c, i) => c.value === offered[i]!.value && c.label === offered[i]!.label);
      offered = [...choices];
      if (!same) {
        run.replaceChildren(el("option", { value: "" }, CHOOSE_RUN), ...choices.map((c) => el("option", { value: c.value }, c.label)));
        run.value = choices.some((c) => c.value === keep) ? keep : "";
      }
      sync();
    },
    value() {
      if (run.value === "" || stance.value === "") return null;
      return { item: run.value, stance: stance.value as AttachmentStance };
    },
    reset() {
      run.value = "";
      stance.value = "";
      sync();
    },
    setDisabled(disabled) {
      run.disabled = disabled;
      stance.disabled = disabled;
    },
    count: () => offered.length,
  };
  chooser.setChoices([]);
  return chooser;
}

export const RUN_CHOOSER_STYLE_ID = "run-chooser-style";
// The chooser's look, injected once per document by the first chooser made.
export const RUN_CHOOSER_CSS = `
.run-chooser { display: grid; gap: 6px; min-width: 0; }
.run-chooser select { box-sizing: border-box; width: 100%; max-width: 100%; min-width: 0; }
.run-chooser [hidden] { display: none; }
`;
