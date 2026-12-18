// Plan 033, unit C1 (docs/plans/2026-12-18-033-goal-S1-R1.md; docs/completion/033-C1.md): the CHOOSER SLOT's wire
// shapes and the scripted stand-in. Shared by the page, the server route (guidance/server/choose.ts) and the replay
// comparison; it imports nothing of the server and names no secret.
//
// One request, one answer. The request is `{ state, menu }` (guidance/state.ts, guidance/menu.ts). The answer is
// `{ choice, reason }`: `choice` is ONE option id of that menu or `wait`; `reason` is one of a closed list of codes.
// Anything else (an id not on the menu, two options, prose, nothing parseable) is INVALID: no presentation, and never
// "pick the nearest".
//
// The chooser is a STAND-IN. It is never the partner and is never labelled as one: a journal row names it by its
// chooser code (`scripted`, or `openai-<pinned model id>`), with source `advisor`.
import type { Menu, MenuOption } from "./menu";
import type { InvestigationState } from "./state";

export const CHOOSE_VERSION = "choose.v1";
// Why the chooser chose what it chose, as a category. For research; never shown to a learner, never an instruction.
export const CHOOSER_REASONS = [
  "leave-the-learner-to-it",
  "help-was-just-given",
  "direct-attention-to-evidence",
  "elicit-an-observation",
  "elicit-an-explanation",
  "offer-a-rival-idea",
  "prompt-a-comparison",
  "nothing-suitable-on-the-menu",
  "other",
] as const;
export type ChooserReason = (typeof CHOOSER_REASONS)[number];

export interface ChooseRequest {
  readonly state: InvestigationState;
  readonly menu: Menu;
}
export interface ChooseAnswer {
  readonly choice: string;
  readonly reason: ChooserReason;
}
export type Checked = { readonly ok: true; readonly answer: ChooseAnswer } | { readonly ok: false; readonly why: string };

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);

// The answer, checked against THIS menu. `raw` is whatever came back: an object, or text that should be one JSON
// object. Exactly the two keys, a choice that is `wait` or one option id of this menu, a reason from the closed list.
export function checkAnswer(raw: unknown, menu: Pick<Menu, "options">): Checked {
  let x = raw;
  if (typeof x === "string") {
    try {
      x = JSON.parse(x) as unknown;
    } catch {
      return { ok: false, why: "not-json" };
    }
  }
  if (!isRecord(x)) return { ok: false, why: "not-an-object" };
  const keys = Object.keys(x).sort();
  if (keys.length !== 2 || keys[0] !== "choice" || keys[1] !== "reason") return { ok: false, why: "not-exactly-choice-and-reason" };
  if (typeof x.choice !== "string") return { ok: false, why: "choice-is-not-one-option" };
  if (!menu.options.some((o) => o.id === x.choice)) return { ok: false, why: "option-not-on-the-menu" };
  if (typeof x.reason !== "string" || !(CHOOSER_REASONS as readonly string[]).includes(x.reason)) return { ok: false, why: "reason-not-in-the-closed-list" };
  return { ok: true, answer: { choice: x.choice, reason: x.reason as ChooserReason } };
}

// ---- The scripted stand-in ------------------------------------------------------------------------------------------
// A fixed table from situation to choice; no network, no clock, no randomness. It reads only what a chooser is given
// (the state packet and the menu's forms, presenters and targets): no NTO code, no move id's meaning, no rule of ours.
// It is deliberately NOT our local selector: it prefers to wait after recent help, a question once the learner has
// looked, and a family move when there is a claim to weigh. Each row: a moment, a condition on the packet, and the
// forms to try in order; the first form the menu has is chosen, else `wait`.
type Want = { readonly form: MenuOption["form"]; readonly target?: string };
interface Row {
  readonly name: string;
  readonly when: (s: InvestigationState) => boolean;
  readonly want: readonly Want[];
  readonly reason: ChooserReason;
}
const looked = (s: InvestigationState): boolean => s.graph.lookedAtSinceLatestRun === "student" || s.graph.lookedAtSinceLatestRun === "student-and-system";
const committed = (s: InvestigationState) => s.claims.filter((c) => c.committed);
const cites = (s: InvestigationState): boolean => committed(s).some((c) => c.citesRuns.length + c.citesSaved.length > 0) || (s.storyboard?.frames ?? []).some((f) => f.kind === "claim" && f.saved.length > 0);
export const SCRIPTED_TABLE: readonly Row[] = [
  // Help that is still open, or that the learner just put away: say nothing more.
  { name: "help-open-or-declined", when: (s) => s.priorHelp.some((h) => h.ended === "still-open") || s.priorHelp.at(-1)?.ended === "declined", want: [], reason: "help-was-just-given" },
  // A run has ended and nobody has looked at its graph: point toward it, without words.
  { name: "run-end/not-looked", when: (s) => s.moment === "run-end" && s.graph.available && !looked(s), want: [{ form: "gesture", target: "graph-tab" }], reason: "direct-attention-to-evidence" },
  // A run has ended, the learner has looked, and there is a claim: a rival idea to weigh, else a question.
  { name: "run-end/looked/claim", when: (s) => s.moment === "run-end" && looked(s) && committed(s).length > 0, want: [{ form: "sign" }, { form: "question" }], reason: "offer-a-rival-idea" },
  // A run has ended and the learner has looked: ask what they see.
  { name: "run-end/looked", when: (s) => s.moment === "run-end" && looked(s), want: [{ form: "question" }, { form: "sign" }], reason: "elicit-an-observation" },
  // A run has ended on a page with no graph signal and no claim yet: three ideas to choose among.
  { name: "run-end/no-graph/no-claim", when: (s) => s.moment === "run-end" && !s.graph.available && committed(s).length === 0, want: [{ form: "triad" }], reason: "offer-a-rival-idea" },
  // A claim was just committed and cites nothing: toward the saved runs, without words.
  { name: "claim-commit/uncited", when: (s) => s.moment === "claim-commit" && committed(s).length > 0 && !cites(s), want: [{ form: "gesture", target: "saved-runs-shelf" }, { form: "question" }], reason: "direct-attention-to-evidence" },
  // A claim was just committed and cites a run: ask for the reasoning, else a rival idea.
  { name: "claim-commit/cited", when: (s) => s.moment === "claim-commit" && cites(s), want: [{ form: "question" }, { form: "sign" }], reason: "elicit-an-explanation" },
  // The story was just edited and holds two or more frames: toward the frames; else a question.
  { name: "story-review/frames", when: (s) => s.moment === "story-review" && (s.storyboard?.frames.length ?? 0) >= 2, want: [{ form: "gesture", target: "story-frames" }, { form: "question" }], reason: "prompt-a-comparison" },
  // The story was just edited and holds a claim that cites nothing: toward the saved runs.
  { name: "story-review/uncited", when: (s) => s.moment === "story-review" && committed(s).length > 0 && !cites(s), want: [{ form: "gesture", target: "saved-runs-shelf" }], reason: "direct-attention-to-evidence" },
];

export interface ScriptedChoice extends ChooseAnswer {
  // The table row that applied (`no-row` when none did).
  readonly row: string;
}
export function scriptedChoice(request: ChooseRequest): ScriptedChoice {
  const { state, menu } = request;
  const row = SCRIPTED_TABLE.find((r) => r.when(state));
  if (!row) return { choice: "wait", reason: "leave-the-learner-to-it", row: "no-row" };
  for (const w of row.want) {
    const option = menu.options.find((o) => o.form === w.form && (w.target === undefined || o.target === w.target));
    if (option) return { choice: option.id, reason: row.reason, row: row.name };
  }
  return { choice: "wait", reason: row.want.length === 0 ? row.reason : "nothing-suitable-on-the-menu", row: row.name };
}
export const SCRIPTED_CHOOSER = "scripted";
