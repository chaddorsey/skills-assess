// The inspector's pure part (docs/completion/inspector.md): everything the
// panels show, computed from a list of record entries — the live record or a
// loaded JSONL file alike. No DOM, no clock (time is passed in).
//
// Facts, learner state and the policy's explanation come from the engine's
// own pure folds (deriveFacts, deriveState, policySignals, explain), so what
// the inspector shows is what the engine reads, not a second opinion.
import {
  ENGINE_BUDGET,
  ENGINE_TIMING,
  IDEA_NODE_KINDS,
  LADDER_RUNGS,
  MODEL_SHOWN_EVENT,
  type AssistanceState,
  type AttachmentStance,
  type EvidenceEntry,
  type Facts,
  type LadderRung,
  type LearnerState,
  type RunFacts,
  type SavedItemKind,
  type SimAdapter,
  type SimRunCore,
  type SimRunLine,
  type StatementAnsweredEntry,
  type StatementPosedEntry,
  type StatementRow,
  type SupportEntry,
  type Target,
  type ThinkingFrame,
  type UptakeOutcome,
} from "@hazbot/contracts";
import type { ContentLine } from "../../evidence/content";
import { isContentLine, parseExport } from "../../evidence/export";
import { deriveRunCores, trackerOf } from "../../evidence/runs";
import { citedItems, citedRunNumbers } from "../../evidence/refs";
import { deriveFacts } from "../../engine/facts/index";
import { deriveSavedFacts, type AttachmentFacts } from "../../engine/facts/saved";
import { deriveState, mergeAcrossPages } from "../../engine/state/index";
import { candidates, explain, firedFromRecord, policySignals, type AcrossRunWords, type PolicyExplanation, type PolicySignals } from "../../engine/policy/causal";
import { inquiryOf } from "../../engine/state/pages";
import type { LadderState } from "../../engine/ladder/index";
import { presenterOf } from "../../engine/ladder/assist";
import { ideaState } from "../../engine/state/ideas";
import { curriculumFor } from "../../curricula/index";

// What the inspector reads from the live engine (engine/index.ts Engine,
// structurally: only features/engine.ts imports that module).
export interface InspectedEngine {
  ladder(): LadderState;
  status(): { readonly page: string | null; readonly active: boolean; readonly note: string; readonly openQuestion: string | null; readonly questionsAsked: number };
  fired(): readonly string[];
}

// ---- One record entry as a timeline row -------------------------------------------

export type RowActor = "student" | "hazbot" | "activity" | "sibling";

// How a row's actor reads in the table (the filter chips use the key).
export const ACTOR_LABEL: { readonly [A in RowActor]: string } = { student: "student", hazbot: "hazbot", activity: "activity", sibling: "a sibling" };

// The family's actions (plan 008, A1): done by the siblings, not Hazbot.
const FAMILY_ACTIONS = new Set([
  "familyEnter", "familyLeave", "familyDeliberate", "showSigns", "changeSign", "lowerSigns", "raiseSign", "siblingReact", "siblingLookAt", "siblingPointAt",
  // Plan 021, unit T2: the table set-up.
  "changeMyMind",
  // The owl (docs/completion/034-OWL.md): a family member's actions.
  "owlAsk", "owlLeave", "owlAskPicture",
]);

// Actions the activity (our page) performs in its own name; every other
// dispatched action is done on Hazbot's behalf. A `presenter` field, where an
// action has one, decides instead. Plan 009, M5: the page change (`nextPage`)
// is the page's own, not Hazbot's.
const ACTIVITY_ACTIONS = new Set(["setPrompt", "clearPrompt", "cover", "uncover", "hold", "nextPage"]);

const actionActor = (action: unknown): RowActor => {
  if (!action || typeof action !== "object") return "activity";
  const a = action as { type?: unknown; presenter?: unknown };
  if (a.presenter === "hazbot") return "hazbot";
  if (a.presenter === "activity") return "activity";
  if (a.presenter === "sibling" || (typeof a.type === "string" && FAMILY_ACTIONS.has(a.type))) return "sibling";
  return typeof a.type === "string" && ACTIVITY_ACTIONS.has(a.type) ? "activity" : "hazbot";
};

// Who the row is about. Students: their stream events, thinking-box saves and
// answers. Hazbot: Hazbot-caused stream events (echoes), actions dispatched on
// its behalf, and ladder rungs 1–5 (glance … focus: Hazbot acts). The
// activity: everything else — the page's own card (rungs 0, 6, 7 and the
// questions, plan amendment 46), prompts, holds, and the record's bookkeeping.
export function actorOf(e: EvidenceEntry): RowActor {
  switch (e.kind) {
    case "student-event":
      return e.actor;
    case "thinking":
      return "student";
    case "elicitation":
      return e.response === null ? "activity" : "student";
    case "support":
      return e.presenter ?? presenterOf(e.ladderRung);
    case "action-dispatched":
    case "action-expired":
    case "action-rejected":
      return actionActor(e.action);
    case "sign-pick":
      return "student";
    // Plan 010, C11: an answer to the opening is the student's; its showing
    // and dismissal are the activity's bookkeeping.
    case "opening":
      return e.phase === "answer" ? "student" : "activity";
    // Plan 011, F7: the page's own reading of the simulation's datasets.
    case "time-course":
      return "activity";
    // Plan 005, V1: saving, removing and attaching are the student's.
    case "saved":
    case "unsaved":
    case "attachment":
      return "student";
    // Plan 005, V8: opening, seeking and closing the replay viewer are the
    // student's; the check is the page's.
    case "replay":
      return e.op === "checked" ? "activity" : "student";
    // Plan 019, N1: a note on a saved item is the student's.
    case "note":
      return "student";
    // Plan 020, CQ1: a question the student wrote or chose is the student's; an activity's, the page's.
    case "question-set":
      return e.source === "activity" ? "activity" : "student";
    // Plan 020, CL1: attaching a statement to the question, detaching it, and writing a sub-question are the student's.
    case "claim-attached":
    case "claim-detached":
    case "sub-question":
      return "student";
    // Plan 024, CM1: a "Change my mind" turn is the student's or the sibling's at the table.
    case "cmm-turn":
      return e.who === "student" ? "student" : "sibling";
    // Plan 025, SB-R: a storyboard edit is the student's.
    case "storyboard":
      return "student";
    // The owl (docs/completion/034-OWL.md): a response to the owl's question is the student's.
    case "owl-response":
      return "student";
    default:
      return "activity";
  }
}

// The entry's `source` (script / rules / model), where it has one.
export function sourceOf(e: EvidenceEntry): string | null {
  switch (e.kind) {
    case "action-dispatched":
    case "action-expired":
    case "action-rejected":
    case "support":
      return e.source;
    // Plan 010, C11: the opening has no source (no script, rule or model put it up).
    case "opening":
      return null;
    // Plan 011, F7: read by the page at a run's end; no script, rule or model chose it.
    case "time-course":
      return null;
    // Plan 005, V1 (assessment A4): the student's own acts on our page; no
    // source chose them.
    case "saved":
    case "unsaved":
    case "attachment":
      return null;
    // Plan 005, V8: the replay viewer's entries; no source chose them.
    case "replay":
      return null;
    default:
      return null;
  }
}

// The assistance stamp; for a question being asked, null (its stamp describes the answer).
export function assistanceOf(e: EvidenceEntry): AssistanceState | null {
  if (e.kind === "student-event" || e.kind === "thinking") return e.assistance;
  if (e.kind === "saved" || e.kind === "unsaved" || e.kind === "attachment") return e.assistance;
  if (e.kind === "elicitation") return e.response === null ? null : e.assistance;
  if (e.kind === "opening") return e.phase === "answer" ? e.assistance : null;
  return null;
}

// Colour plus a text label (never colour alone). Warm = more help given.
export const ASSISTANCE_STYLE: { readonly [A in AssistanceState]: { readonly label: string; readonly colour: string } } = {
  unaided: { label: "unaided", colour: "#d9e7d4" },
  "unaided-after-support": { label: "unaided after support", colour: "#b9dcc7" },
  "prompted-neutral": { label: "prompted (neutral)", colour: "#d6e2f3" },
  cued: { label: "cued", colour: "#fbefc4" },
  revealed: { label: "revealed", colour: "#f9dca8" },
  "prompted-content": { label: "prompted (content)", colour: "#f6c9a4" },
  told: { label: "told", colour: "#efb2a8" },
};

const clip = (s: string, n = 60): string => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function targetText(t: unknown): string {
  if (!t || typeof t !== "object") return "";
  const x = t as Target;
  switch (x.kind) {
    case "anchor":
    case "surface":
      return x.id;
    case "region":
      return `region ${x.region.name}${x.region.index !== undefined ? ` ${x.region.index}` : ""}`;
    case "graph":
      return `graph ${x.series} (${x.stretch})`;
    default:
      return "";
  }
}

// A family action's siblings and sign words: "chick, rabbit" or `chick: "…"; rabbit: "…"`.
function familyText(a: Record<string, unknown>): string {
  const bits: string[] = [];
  if (typeof a.sibling === "string") bits.push(a.sibling);
  if (Array.isArray(a.siblings)) bits.push(a.siblings.join(", "));
  if (Array.isArray(a.signs)) {
    bits.push(a.signs.map((g: { sibling?: unknown; text?: unknown }) => `${String(g?.sibling)}: "${clip(String(g?.text ?? ""), 40)}"`).join("; "));
  }
  return bits.join(" ");
}

export function actionText(action: unknown): string {
  if (!action || typeof action !== "object") return String(action);
  const a = action as Record<string, unknown>;
  const type = typeof a.type === "string" ? a.type : "?";
  const bits: string[] = [];
  if (a.target) bits.push(targetText(a.target));
  if (typeof a.anchor === "string") bits.push(a.anchor);
  if (a.region && typeof a.region === "object") bits.push(targetText({ kind: "region", region: a.region }));
  if (typeof a.series === "string") bits.push(String(a.series));
  if (typeof a.name === "string") bits.push(a.name);
  if (typeof a.text === "string") bits.push(`"${clip(a.text, 50)}"`);
  if (typeof a.until === "string") bits.push(`until ${a.until}`);
  const fam = familyText(a);
  if (fam !== "") bits.push(fam);
  return [type, ...bits.filter((b) => b !== "")].join(" ");
}

const rungName = (r: number): string => LADDER_RUNGS[r]?.name ?? String(r);

// Plan 025, SB-R: one storyboard op in words for the inspector (ids as written; text clipped; shapes counted).
function storyboardSummary(e: Extract<EvidenceEntry, { kind: "storyboard" }>): string {
  switch (e.op) {
    case "create":
      return `created (${e.doc.pages.length} page${e.doc.pages.length === 1 ? "" : "s"})`;
    case "replace":
      return `replaced whole (${e.doc.pages.length} page${e.doc.pages.length === 1 ? "" : "s"})`;
    case "page-add":
      return `page ${e.page} added at ${e.index}${e.title !== "" ? `: "${clip(e.title, 40)}"` : ""}`;
    case "page-rename":
      return `page ${e.page} titled "${clip(e.title, 40)}"`;
    case "page-delete":
      return `page ${e.page} deleted`;
    case "page-select":
      return `page ${e.page} shown`;
    case "page-order":
      return `pages reordered (${e.pages.length})`;
    case "block-insert":
      return `${e.block.kind} ${e.block.id} added to ${e.page} at ${e.index}${e.via !== null ? ` (${e.via})` : ""}${e.block.kind === "text" && e.block.text !== "" ? `: "${clip(e.block.text, 40)}"` : ""}`;
    case "block-move":
      return `${e.block} moved to ${e.index}`;
    case "block-remove":
      return `${e.block} removed`;
    case "text":
      return `${e.block} text: "${clip(e.text, 50)}"`;
    case "drawing":
      return `${e.block} drawing on ${e.view} saved (${e.shapes.length} shape${e.shapes.length === 1 ? "" : "s"})`;
    case "artifact":
      return `${e.block} shows ${e.views.join(" + ")}${e.flipped ? ", flipped" : ""}${e.moment !== undefined && e.moment !== null ? `, at ${e.moment}` : ""}`;
    case "claim":
      return `${e.block} ${e.expanded ? "expanded" : "collapsed"}, ${e.runs.length} run${e.runs.length === 1 ? "" : "s"} checked`;
    case "block-update":
      return `${e.block.kind} ${e.block.id} changed`;
    case "drawer-add":
      return `${e.item.kind} ${e.item.ref} added to the drawer`;
    case "drawer-remove":
      return `${e.item.kind} ${e.item.ref} removed from the drawer`;
  }
}

// What happened, in one line.
export function summaryOf(e: EvidenceEntry): string {
  switch (e.kind) {
    case "session":
      return `session ${e.sessionId.slice(0, 8)} (${e.persisted ? "kept in this browser" : "memory only"})`;
    // Plan 016, L3: a companion's event shows its frame first; the page's `ModelShown` shows which models.
    case "student-event":
      return `${framePrefix(e.frame)}${e.name}${e.name === MODEL_SHOWN_EVENT ? modelShownText(e.data) : ""}${e.causeSeq !== null ? ` (echo of #${e.causeSeq})` : ""}`;
    case "action-dispatched":
      return actionActor(e.action) === "sibling" ? `family: ${actionText(e.action)}` : actionText(e.action);
    case "action-rejected":
      return `${actionText(e.action)} rejected: ${e.code}`;
    case "action-expired":
      return `${actionText(e.action)} expired (#${e.dispatchedSeq})`;
    case "hold-released":
      return `hold #${e.holdSeq} on ${e.anchor} released (${e.until})`;
    case "hold-expired":
      return `hold #${e.holdSeq} on ${e.anchor} expired`;
    case "rung":
      return `page ${e.enteredRung}`;
    case "abandoned":
      return `run started at #${e.startedSeq} cut short`;
    case "thinking":
      // Plan 020, CL1: a version of a statement names it and its form.
      return `${e.claim !== undefined ? `${e.claim} (${e.form}) ` : ""}${e.box} v${e.version}${e.kept ? " kept" : ""}: "${clip(e.text, 50)}"`;
    case "elicitation":
      if (e.response === null) return `asked: "${clip(e.question, 50)}"`;
      return `answered: ${e.response.choice ?? (e.response.text ? "free text" : "dismissed")}`;
    case "support":
      return `${e.intent} → ${e.target} @ rung ${e.ladderRung} ${rungName(e.ladderRung)}${e.words ? `: "${clip(e.words, 40)}"` : ""}`;
    case "uptake":
      return `${e.outcome} (support #${e.supportSeq})`;
    case "intent-refused":
      return `${e.intent} → ${e.target} refused: ${e.reason}`;
    // Plan 008, units A3 and A6: the student picked a sibling's sign.
    case "sign-pick":
      return `picked ${e.sibling}'s sign: "${clip(e.text, 50)}"${e.idea !== null ? ` (${e.idea})` : ""}`;
    // Plan 007, T2: a plain label only (the id, never the words); the
    // inspector's statement view is unit T7's.
    case "statement":
      return e.response === null ? `statement ${e.statementId} posed` : `statement ${e.statementId} answered (#${e.posedSeq})`;
    // Plan 010, C11: the opening, its answers (as written) and its dismissal.
    case "opening":
      if (e.phase === "shown") return `opening ${e.openingId} shown (${e.form})`;
      if (e.phase === "dismissed") return `opening ${e.openingId} dismissed (#${e.shownSeq})`;
      return `opening ${e.questionId} v${e.version}: "${clip(e.text, 50)}"`;
    // Plan 011, F7: the run's hourly series, read at its natural end.
    case "time-course":
      // Plan 016, unit L4: the Lab's read of its model's state (one read, not a series).
      if (e.sim === "lab") return `lab read (${e.readAt}) at #${e.endedSeq}: ${e.ticks} ticks`;
      return `time course of the run ended at #${e.endedSeq}: ${e.points} points, ${e.gauges.length} gauges${e.holes + e.nonFinite > 0 ? `, ${e.holes + e.nonFinite} null` : ""}`;
    // Plan 005, V1: a plain label; the saved items' view is V4's.
    case "saved":
      return `${framePrefix(e.frame)}saved the ${e.itemKind} started at #${e.startedSeq}${e.pausedSeq !== null ? `, paused at #${e.pausedSeq}` : ""} (page ${e.page ?? "none"})`;
    case "unsaved":
      return `removed ${e.item} from the saved items`;
    case "attachment":
      return `${e.op} ${e.item} as ${e.stance} (idea #${e.thinkingSeq})`;
    // Plan 005, V8: the replay viewer (K13).
    case "replay":
      if (e.op === "checked") return `replay of ${e.item} checked at tick ${e.tick}: ${e.result} (${e.engine.family} ${e.engine.major})`;
      return `replay of ${e.item} ${e.op}${e.tick !== null ? ` at tick ${e.tick}` : ""}`;
    // Plan 020, CQ1: the central question set: the activity named, or the student's words.
    case "question-set":
      return e.source === "written" ? `question (written): "${clip(e.text ?? "", 50)}"` : `question (${e.source}): ${e.activity}`;
    // Plan 020, CL1: a statement attached to or detached from the question or a sub-question, with its evidence then.
    case "claim-attached":
    case "claim-detached":
      return `${e.claim} ${e.kind === "claim-attached" ? "attached to" : "detached from"} ${e.target} (#${e.thinkingSeq}; ${e.runs.length} runs, ${e.items.length} items)`;
    case "sub-question":
      return `${e.subQuestion}: "${clip(e.text, 50)}"`;
    // Plan 024, CM1: a "Change my mind" turn: the sibling's move, or the student's text and runs. CM2 (round 4, CM-Q3):
    // a sibling turn whose responder wrote its own words shows them too, clipped as the student's are.
    case "cmm-turn":
      return e.who === "student"
        ? `change my mind ${e.statementId} (#${e.posedSeq}) student${e.move !== null ? ` ${e.move}` : ""}${e.text !== null ? `: "${clip(e.text, 50)}"` : ""}${e.cited.length > 0 ? ` (${e.cited.length} cited)` : ""}`
        : `change my mind ${e.statementId} (#${e.posedSeq}) ${e.who}: ${e.move}${e.said !== undefined ? ` (own words): "${clip(e.said, 50)}"` : ""}`;
    // The owl (docs/completion/034-OWL.md): the student's response to the question the owl held, as written.
    case "owl-response":
      return `answered the owl (#${e.askedSeq}) "${clip(e.question, 40)}": "${clip(e.text, 50)}"`;
    // Plan 025, SB-R: a storyboard edit op, one line: the op and what it names (never a whole document or drawing).
    case "storyboard":
      return `storyboard ${e.curriculum}: ${storyboardSummary(e)}`;
    // Plan 031, Q: words a page tour showed beside a control (the activity's: actorOf's default).
    case "tour-words":
      return `tour words at ${e.anchor} (${e.from}): ${e.rows.join(", ")}`;
    // Plan 019, N1: a note on a saved item, as written (as a reply to "Why?" is shown), or its removal.
    case "note":
      return e.text === null ? `note on ${e.item} removed` : `note on ${e.item}: "${clip(e.text, 50)}"`;
    // Plan 020, CX1: the context slides' showing and dismissal (how far the student went).
    case "context":
      return e.phase === "shown" ? `context ${e.deckId} shown (${e.form}, ${e.trigger})` : `context ${e.deckId} dismissed at slide ${e.reached} of ${e.of} (#${e.shownSeq})`;
    // Plan 018, I1: a reply to "Why?", as written (as the opening's answers are shown).
    case "rationale":
      return `why (#${e.stanceSeq}) v${e.version}: "${clip(e.text, 50)}"`;
  }
}

// Plan 016, unit L3 (evidence/frames.ts): "[lab] " for an entry of a companion's frame; nothing for the page's own.
const framePrefix = (frame: string | undefined): string => (frame !== undefined ? `[${frame}] ` : "");
// ": flooding-model → lab:a2p5" from a `ModelShown`'s `{from, to}`; nothing when the data is not that.
function modelShownText(data: unknown): string {
  const d = data as { from?: unknown; to?: unknown } | null;
  return d !== null && typeof d === "object" && typeof d.from === "string" && typeof d.to === "string" ? `: ${d.from} → ${d.to}` : "";
}

// "m:ss.s" since the first entry; negative never.
export function elapsed(ms: number): string {
  const t = Math.max(0, ms) / 1000;
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

export interface RecordRow {
  readonly seq: number;
  readonly t: string;
  readonly kind: EvidenceEntry["kind"];
  readonly what: string;
  readonly actor: RowActor;
  readonly assistance: AssistanceState | null;
  readonly source: string | null;
}

export function recordRow(e: EvidenceEntry, startAt: number): RecordRow {
  return { seq: e.seq, t: elapsed(e.at - startAt), kind: e.kind, what: summaryOf(e), actor: actorOf(e), assistance: assistanceOf(e), source: sourceOf(e) };
}

// ---- Runs ------------------------------------------------------------------------------

export interface RunRow {
  readonly run: number;
  readonly seqs: string;
  readonly zones: readonly string[];
  readonly sparks: string;
  readonly wind: string;
  readonly differBetweenZones: string;
  readonly differFromPrevious: string;
  readonly test: string;
  readonly testKind: "fair" | "confounded" | "starting-state" | "other";
  readonly burned: readonly string[];
  readonly code: string;
  readonly graphAfter: string;
}

const list = (xs: readonly string[] | null, none: string): string => (xs === null ? none : xs.length === 0 ? "nothing" : xs.join(", "));

export function runRow(r: RunFacts): RunRow {
  const ft = r.fairTest;
  const confounded = ft.targetVaried === true && ft.alsoVaried.length > 0;
  const testKind = ft.fair === true ? "fair" : confounded ? "confounded" : r.atStartingState === true ? "starting-state" : "other";
  const test =
    testKind === "fair"
      ? `fair test of ${ft.target}`
      : testKind === "confounded"
        ? `confounded: ${ft.target} varied with ${ft.alsoVaried.join(", ")}`
        : testKind === "starting-state"
          ? "at the page's starting state (not a test)"
          : ft.fair === null
            ? `fairness undetermined${ft.undetermined ? ` (${ft.undetermined})` : ""}`
            : ft.targetVaried === true
              ? `not fair: ${ft.target} varied, but not one spark per zone`
              : `not fair: ${ft.target ?? "the page's variable"} not varied`;
  return {
    run: r.run,
    seqs: `#${r.startedSeq}–#${r.endedSeq}`,
    zones: r.setup.zones.map((z) => `zone ${z.zoneIndex + 1}: ${[z.terrain, z.vegetation, z.drought].map((x) => x ?? "?").join(" · ")} (${z.code}, ${z.sparks} spark${z.sparks === 1 ? "" : "s"})`),
    sparks: r.setup.oneSparkPerZone ? "one spark per zone" : `${r.setup.sparks.length} spark(s), not one per zone`,
    wind: r.setup.wind.mph === null ? `wind ${r.setup.wind.speed} (model units)` : `wind ${r.setup.wind.mph} mph from ${r.setup.wind.direction}°`,
    differBetweenZones: list(r.zonesDifferOn, ""),
    differFromPrevious: r.differsFromPreviousOn === null ? "first run" : list(r.differsFromPreviousOn, ""),
    test,
    testKind,
    burned: r.outcome.zones.map((z) => `zone ${z.zoneIndex + 1}: ${Math.round(z.burnedAcres).toLocaleString("en-US")} ac`),
    code: `${r.level2.symbol}${r.level2.marker ? ` (letter ${r.level2.letter})` : ""}`,
    graphAfter: r.graphAfter.seen ? `seen, first by ${r.graphAfter.firstBy} (#${r.graphAfter.firstSeq})` : "not seen",
  };
}

// ---- Runs without the engine: the generic view (plan 004, K5, K9) -----------------------

// What the inspector needs of the page's simulation. Absent (null): an
// unknown key, which has no engine, no lifecycle and no run data.
// Plan 019, unit F8: and, when given, the pages and curriculum the Ideas tab's statement table is read from
// (`ideasTable`); a sim given without them is looked up in the registry by its key (curricula/index.ts `resolveSim`).
export type InspectedSim = (Pick<SimAdapter, "key" | "runLifecycle" | "runData" | "engine"> & Partial<Pick<SimAdapter, "pages" | "curriculum" | "vocabulary">>) | null;

// The engine's views (Learner, Policy, Ladder, and the facts-based Runs
// content) exist only when the adapter has an engine, for the live record and
// for a loaded file alike (K9).
export const hasEngine = (sim: InspectedSim): boolean => sim !== null && sim.engine !== undefined;

export type InspectorTab = "record" | "runs" | "learner" | "policy" | "ladder" | "ideas";
export const INSPECTOR_TABS: readonly { readonly id: InspectorTab; readonly label: string; readonly needsEngine: boolean }[] = [
  { id: "record", label: "Record", needsEngine: false },
  { id: "runs", label: "Runs", needsEngine: false },
  { id: "learner", label: "Learner", needsEngine: true },
  { id: "policy", label: "Policy", needsEngine: true },
  { id: "ladder", label: "Ladder", needsEngine: true },
  // Plan 007, unit T7: read-only; idea nodes with their evidence, and the statements posed and answered.
  { id: "ideas", label: "Ideas", needsEngine: true },
];

// Whether a tab is offered. An engine tab needs the adapter's engine and,
// live, the engine actually constructed (`engine=causal`); a loaded file is
// recomputed from the file, so it needs only the adapter's engine.
// Plan 019, unit F8: the Ideas tab reads the curriculum's statements member (K2), not wildfire's table. On a
// simulation with an engine it keeps the engine tabs' rule above (wildfire unchanged); on one without an engine it is
// offered, live or loaded, exactly when the simulation's curriculum declares statements that reach its pages (flood:
// yes; the Lab model, whose statements are proposed, and Connected Bio: no, so the tab stays absent as before).
export function tabAvailable(tab: InspectorTab, sim: InspectedSim, live: boolean, liveEngine: boolean): boolean {
  if (!INSPECTOR_TABS.find((t) => t.id === tab)!.needsEngine) return true;
  if (tab === "ideas" && !hasEngine(sim)) return ideasTable(sim) !== null;
  return hasEngine(sim) && (!live || liveEngine);
}

// Plan 019, unit F8: the statement table the Ideas tab files answers under, read from the simulation's curriculum
// (`curriculum.statements.table`, curricula/index.ts `curriculumFor`). Null when no curriculum with statements reaches
// the simulation's pages, and null when the curriculum lists its statements as PROPOSED (`curriculum.drafts`: the Lab
// face, plan 016 L5): what the inspector should show for proposed statements is not decided (docs/completion/019-F8.md,
// bail-out), so such a simulation keeps what it had before F8, no Ideas tab. The member's rows need only id, words and pages (contracts CurriculumStatement); the idea
// nodes need each row's node too, so a table whose rows do not all carry `nodeId` and `nodeKind` gives [] (the tab
// then lists the statements posed and answered, and says no table is available: IDEAS_NO_TABLE).
export function ideasTable(sim: InspectedSim): readonly StatementRow[] | null {
  if (sim === null) return null;
  const curriculum = curriculumFor(sim);
  const table = curriculum?.statements?.table;
  if (table === undefined || curriculum!.drafts?.includes("statements")) return null;
  const rows = table as readonly Partial<StatementRow>[];
  return rows.every((r) => typeof r.nodeId === "string" && (IDEA_NODE_KINDS as readonly unknown[]).includes(r.nodeKind)) ? (table as readonly StatementRow[]) : [];
}

export interface GenericRun {
  readonly core: SimRunCore;
  // The adapter's formatter's lines; empty when the adapter has no run data.
  readonly lines: readonly SimRunLine[];
}

export interface GenericRuns {
  // False when the adapter has no run lifecycle: no run is ever derived.
  readonly lifecycle: boolean;
  readonly runs: readonly GenericRun[];
  // The seq that opened the run still open at the end of the entries.
  readonly inProgress: number | null;
  // `abandoned` entries in the record (start seq, and the entry's own seq).
  readonly abandoned: readonly { readonly seq: number; readonly startedSeq: number }[];
}

export const RUNS_EMPTY_NO_LIFECYCLE = "This simulation has no run lifecycle, so no runs are derived.";
export const RUNS_EMPTY_NONE_YET = "No completed run yet.";

// Pure: the runs of any simulation, from its own lifecycle and run data.
export function genericRuns(entries: readonly EvidenceEntry[], sim: InspectedSim): GenericRuns {
  const lifecycle = sim?.runLifecycle ?? null;
  const runData = sim?.runData;
  const runs = deriveRunCores(entries, lifecycle).map(({ core, start, end }) => ({
    core,
    lines: runData ? runData.format(runData.record(core, runData.readSetup(start.data), runData.readOutcome(end.data))) : [],
  }));
  const tracker = trackerOf(lifecycle);
  for (const e of entries) {
    if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
    else if (e.kind === "session") tracker.observeSession?.(e.seq); // plan 018, X1 Defect 1
  }
  const abandoned: { seq: number; startedSeq: number }[] = [];
  for (const e of entries) if (e.kind === "abandoned") abandoned.push({ seq: e.seq, startedSeq: e.startedSeq });
  return { lifecycle: lifecycle !== null, runs, inProgress: tracker.openSeq, abandoned };
}

// ---- Ladder episodes, from the record ---------------------------------------------------

export interface RecordEpisode {
  readonly intent: string;
  readonly target: string;
  readonly source: string;
  readonly decisionKey: string | null;
  readonly page: string | null;
  readonly supportSeqs: readonly number[];
  readonly rungs: readonly LadderRung[];
  readonly startedAt: number;
  // The last support's uptake; null while the episode is open.
  readonly outcome: UptakeOutcome | null;
  readonly endedAt: number | null;
  // An engine hold-back: recorded, nothing shown, no episode on the ladder.
  readonly holdBack: boolean;
}

// Groups `support` entries into episodes: supports of one intent, target,
// source and decision key with rising ladder rungs, each climb following the
// previous support's `uptake`. A `holdBack` support (the engine's, rung 0, no
// uptake) is its own one-entry item.
export function episodesFromRecord(entries: readonly EvidenceEntry[]): RecordEpisode[] {
  type Mutable = { -readonly [K in keyof RecordEpisode]: RecordEpisode[K] } & { lastSupportUptake: UptakeOutcome | null };
  const out: Mutable[] = [];
  const bySupport = new Map<number, Mutable>();
  let open: Mutable | null = null;
  for (const e of entries) {
    if (e.kind === "rung") open = null;
    if (e.kind === "support") {
      const s: SupportEntry = e;
      if (s.intent === "holdBack") {
        out.push({ intent: s.intent, target: s.target, source: s.source, decisionKey: s.decisionKey ?? null, page: s.rung, supportSeqs: [s.seq], rungs: [s.ladderRung], startedAt: s.at, outcome: null, endedAt: s.at, holdBack: true, lastSupportUptake: null });
        continue;
      }
      const climb: boolean =
        open !== null &&
        open.lastSupportUptake !== null &&
        open.lastSupportUptake !== "taken" &&
        open.intent === s.intent &&
        open.target === s.target &&
        open.source === s.source &&
        open.decisionKey === (s.decisionKey ?? null) &&
        s.ladderRung > open.rungs.at(-1)!;
      if (climb && open) {
        open.supportSeqs = [...open.supportSeqs, s.seq];
        open.rungs = [...open.rungs, s.ladderRung];
        open.outcome = null;
        open.endedAt = null;
        open.lastSupportUptake = null;
      } else {
        open = { intent: s.intent, target: s.target, source: s.source, decisionKey: s.decisionKey ?? null, page: s.rung, supportSeqs: [s.seq], rungs: [s.ladderRung], startedAt: s.at, outcome: null, endedAt: null, holdBack: false, lastSupportUptake: null };
        out.push(open);
      }
      bySupport.set(s.seq, open);
    } else if (e.kind === "uptake") {
      const ep = bySupport.get(e.supportSeq);
      if (ep && ep.supportSeqs.at(-1) === e.supportSeq) {
        ep.lastSupportUptake = e.outcome;
        ep.outcome = e.outcome;
        ep.endedAt = e.at;
      }
    }
  }
  return out.map(({ lastSupportUptake: _, ...rest }) => rest);
}

// ---- Policy evaluation points ------------------------------------------------------------

// A moment the engine acted, and so a moment it evaluated: the entry it wrote
// (the first support of an episode, a hold-back, a question asked, a refusal).
// The evaluation is recomputed over the record BEFORE that entry, at its time.
export interface EvaluationPoint {
  readonly seq: number;
  readonly at: number;
  readonly label: string;
}

export function evaluationPoints(entries: readonly EvidenceEntry[]): EvaluationPoint[] {
  const firstSupports = new Set(episodesFromRecord(entries).map((ep) => ep.supportSeqs[0]!));
  const out: EvaluationPoint[] = [];
  for (const e of entries) {
    if (e.kind === "support" && e.source === "rules" && firstSupports.has(e.seq)) out.push({ seq: e.seq, at: e.at, label: `#${e.seq} ${e.intent} → ${e.target}${e.decisionKey ? ` [${e.decisionKey}]` : ""}` });
    else if (e.kind === "elicitation" && e.response === null) out.push({ seq: e.seq, at: e.at, label: `#${e.seq} asked ${e.questionId}` });
    else if (e.kind === "intent-refused") out.push({ seq: e.seq, at: e.at, label: `#${e.seq} refused ${e.intent} (${e.reason})` });
  }
  return out;
}

// The engine's own re-evaluation triggers (engine/index.ts RELEVANT_EVENTS and the subscribe switch).
const RELEVANT_EVENTS = new Set(["SimulationStarted", "SimulationEnded", "SimulationRestarted", "SimulationReloaded", "SparkPlaced", "ChartTabShown"]);
export function isTrigger(e: EvidenceEntry): boolean {
  return (
    e.kind === "rung" ||
    e.kind === "thinking" ||
    e.kind === "uptake" ||
    (e.kind === "elicitation" && e.response !== null) ||
    (e.kind === "student-event" && RELEVANT_EVENTS.has(e.name))
  );
}

// The evaluation the Policy view opens on: the latest engine action if no
// trigger has come after it (that action IS the latest evaluation's result),
// else "now".
export function defaultEvaluation(entries: readonly EvidenceEntry[]): number | "now" {
  const points = evaluationPoints(entries);
  const last = points.at(-1);
  if (!last) return "now";
  const triggerAfter = entries.some((e) => e.seq > last.seq && isTrigger(e));
  return triggerAfter ? "now" : last.seq;
}

// ---- Everything derived, at once ---------------------------------------------------------

export function pageOf(entries: readonly EvidenceEntry[]): string | null {
  let page: string | null = null;
  for (const e of entries) if (e.kind === "rung") page = e.enteredRung;
  return page;
}

export interface Derived {
  readonly page: string | null;
  readonly causal: boolean;
  readonly facts: Facts;
  readonly state: LearnerState;
  readonly signals: PolicySignals;
}

// Facts and state only when the adapter has an engine (K9); without one,
// nothing of the engine is run over the entries, live or loaded.
export function deriveFor(entries: readonly EvidenceEntry[], sim: InspectedSim): Derived | null {
  return hasEngine(sim) ? derive(entries) : null;
}

// Plan 020, unit WF5: `claimReading` "cards", the reading the live engine has with cards=1 (features/cards-switch.ts);
// absent, exactly as before.
export function derive(entries: readonly EvidenceEntry[], claimReading?: "cards"): Derived {
  const page = pageOf(entries);
  const facts = deriveFacts(entries, page);
  const state = claimReading ? deriveState(entries, facts, page, undefined, undefined, { claimReading }) : deriveState(entries, facts, page);
  return { page, causal: inquiryOf(page) === "causal", facts, state, signals: policySignals(entries, page) };
}

export interface Explained {
  readonly explanation: PolicyExplanation;
  readonly fired: readonly string[];
  // "live": the engine's own fired set; "record": rebuilt from the record as after a reload.
  readonly firedFrom: "live" | "record";
  readonly at: number;
}

// The explanation at `now` over `entries`; `fired` the engine's live set when
// known, else rebuilt from the record (firedFromRecord, as after a reload).
// Plan 020, unit AP2: `acrossRunWords`, the words the live engine was given for a page compared across runs
// (features/engine-words.ts); absent, the explanation is exactly as before.
export function explainAt(entries: readonly EvidenceEntry[], now: number, liveFired: readonly string[] | null, acrossRunWords?: AcrossRunWords, claimReading?: "cards"): Explained {
  const d = derive(entries, claimReading);
  const base = { now, signals: d.signals, elicitTimeoutMs: ENGINE_TIMING.elicitTimeoutMs, ...(acrossRunWords ? { acrossRunWords } : {}) };
  const fired = liveFired ?? (d.causal ? firedFromRecord(entries, d.page, candidates(d.facts, d.state, base)) : []);
  return { explanation: explain(d.facts, d.state, { ...base, fired: new Set(fired) }), fired: [...fired], firedFrom: liveFired ? "live" : "record", at: now };
}

// The evaluation the engine made just before it wrote entry `seq`.
export function explainBefore(entries: readonly EvidenceEntry[], seq: number, acrossRunWords?: AcrossRunWords, claimReading?: "cards"): Explained | null {
  const i = entries.findIndex((e) => e.seq === seq);
  if (i <= 0) return null;
  return explainAt(entries.slice(0, i), entries[i]!.at, null, acrossRunWords, claimReading);
}

// ---- The ladder, from the record (a loaded file has no live ladder) --------------------------

export interface RecordBudget {
  readonly page: string | null;
  // Episodes on this page visit that showed something (reached rung 1 or above).
  readonly episodesShown: number;
  readonly questionsAsked: number;
  readonly max: number;
  readonly lastEndedAt: number | null;
  readonly runInProgress: boolean;
}

export function budgetFromRecord(entries: readonly EvidenceEntry[], facts: Facts): RecordBudget {
  let from = 0;
  entries.forEach((e, i) => {
    if (e.kind === "rung") from = i;
  });
  const visit = entries.slice(from);
  const eps = episodesFromRecord(visit).filter((ep) => !ep.holdBack);
  return {
    page: pageOf(entries),
    episodesShown: eps.filter((ep) => ep.rungs.some((r) => r >= 1)).length,
    questionsAsked: visit.filter((e) => e.kind === "elicitation" && e.response === null).length,
    max: ENGINE_BUDGET.maxInterventionsPerPageVisit,
    lastEndedAt: eps.filter((ep) => ep.rungs.some((r) => r >= 1) && ep.endedAt !== null).reduce<number | null>((m, ep) => Math.max(m ?? 0, ep.endedAt!), null),
    runInProgress: facts.inProgress !== null,
  };
}

// When a question on this page last closed (answered, or lapsed unanswered): a
// new exchange waits the quiet interval after it (engine/index.ts quietUntil).
export function questionClosedAt(signals: PolicySignals, entries: readonly EvidenceEntry[], now: number): number | null {
  let last: number | null = null;
  for (const q of signals.questions) {
    let closed: number | null = null;
    if (q.answeredSeq !== null) closed = entries.find((e) => e.seq === q.answeredSeq)?.at ?? null;
    else if (now - q.askedAt >= ENGINE_TIMING.elicitTimeoutMs) closed = q.askedAt + ENGINE_TIMING.elicitTimeoutMs;
    if (closed !== null && (last === null || closed > last)) last = closed;
  }
  return last;
}

export function seconds(ms: number): string {
  return `${Math.max(0, Math.ceil(ms / 1000))} s`;
}

// A JSONL file as record entries, or the first line that is not one. Plan
// 005, K14: content lines (each beginning with a `content` key) are accepted
// and returned apart, held in memory by the caller; nothing is written.
export function parseFile(text: string): { ok: true; entries: EvidenceEntry[]; content: ContentLine[] } | { ok: false; error: string } {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.trim() === "") continue;
    let v: unknown;
    try {
      v = JSON.parse(line);
    } catch {
      return { ok: false, error: `line ${i + 1} is not JSON` };
    }
    if (isContentLine(v)) continue;
    const o = v as { seq?: unknown; kind?: unknown; at?: unknown };
    if (!o || typeof o !== "object" || typeof o.seq !== "number" || typeof o.kind !== "string" || typeof o.at !== "number")
      return { ok: false, error: `line ${i + 1} is not a record entry (needs seq, at and kind)` };
  }
  const { entries, content } = parseExport(text);
  if (entries.length === 0) return { ok: false, error: "the file has no entries" };
  return { ok: true, entries, content };
}

// ---- Saved items and attachments (plan 005, unit V4) --------------------------
// Read-only, from the saved facts (engine/facts/saved.ts), a fold of its own
// over the whole record that nothing in the engine reads (amendment 73). Shown
// in the Runs view, for the live record and a loaded file alike. No count is
// shown as quality: an attachment is the student's statement of how an item
// bears on their idea, and "bears on" says only whether the item's run varied
// the idea's variable between its zones.
export interface SavedItemRow {
  readonly item: string;
  readonly kind: SavedItemKind;
  readonly page: string;
  readonly savedSeq: number;
  readonly onShelf: boolean;
  // "reproducible", or "not reproducible: <reason>".
  readonly reproducible: string;
  readonly attached: boolean;
}
export interface AttachmentRow {
  readonly item: string;
  readonly kind: SavedItemKind | null;
  readonly stance: AttachmentStance;
  readonly seq: number;
  // The item's page, with "(another page)" when it is not the wording's.
  readonly page: string;
  readonly fromAnotherPage: boolean;
  readonly onShelf: boolean;
  // "run 1 on a2p3 (#12–#13)", or "none".
  readonly run: string;
  readonly bears: boolean | null;
  readonly bearing: string;
}
export interface WordingRow {
  readonly seq: number;
  readonly version: number;
  readonly page: string;
  readonly frame: string;
  readonly current: boolean;
  readonly attachments: readonly AttachmentRow[];
}
export interface SavedView {
  readonly items: readonly SavedItemRow[];
  readonly wordings: readonly WordingRow[];
  // One line about the current idea, or null when the think box has no version.
  readonly current: string | null;
  readonly neverAttached: readonly string[];
}

export const SAVED_NONE = "No item saved in this record.";
export const SAVED_NO_ATTACHMENTS = "No item has been attached to any wording of the idea.";
export const SAVED_NOTE =
  "From the saved facts (a fold over the whole record; not part of the engine's facts, and nothing in the engine reads it). The idea is the think box. An item bears on a wording when its run's zones differ on the wording's variable (the within-run comparison only); a moment bears as its run does.";

const frameText = (f: ThinkingFrame | null): string => (f === null ? "free text (no frame)" : `${f.variable} → ${f.outcome} will ${f.direction}`);

function bearingText(a: AttachmentFacts): string {
  if (a.bearing === null) return `no bearing: ${a.noBearing ?? "unknown"}`;
  const b = a.bearing;
  if (!b.bears) return `does not bear on ${b.variable}: its zones do not differ in it`;
  const w = b.within!;
  return `bears on ${b.variable}: observed ${w.observed ?? "undetermined"}${w.undetermined ? ` (${w.undetermined})` : ""}${w.alsoVaried.length ? `; also varied ${w.alsoVaried.join(", ")}` : ""}`;
}

export function savedView(entries: readonly EvidenceEntry[]): SavedView {
  const f = deriveSavedFacts(entries);
  const items = f.items.map(
    (i): SavedItemRow => ({
      item: i.item,
      kind: i.itemKind,
      page: i.page ?? "none",
      savedSeq: i.savedSeq,
      onShelf: i.onShelf,
      reproducible: i.reproducible ? "reproducible" : `not reproducible: ${i.reason ?? "no reason given"}`,
      attached: i.everAttached,
    }),
  );
  const wordings = f.wordings.map(
    (w): WordingRow => ({
      seq: w.seq,
      version: w.version,
      page: w.page ?? "none",
      frame: frameText(w.frame),
      current: w.current,
      attachments: w.attachments.map(
        (a): AttachmentRow => ({
          item: a.item,
          kind: a.itemKind,
          stance: a.stance,
          seq: a.seq,
          page: `${a.page ?? "none"}${a.fromAnotherPage ? " (another page)" : ""}`,
          fromAnotherPage: a.fromAnotherPage,
          onShelf: a.onShelf,
          run: a.run === null ? "none" : `run ${a.run.runOnPage} on ${a.page ?? "none"} (#${a.run.startedSeq}–#${a.run.endedSeq})`,
          bears: a.bearing === null ? null : a.bearing.bears,
          bearing: bearingText(a),
        }),
      ),
    }),
  );
  const yes = (b: boolean) => (b ? "yes" : "no");
  const current =
    f.current === null
      ? null
      : `The current idea (#${f.current.thinkingSeq}, wording of #${f.current.wording}): an item attached as supporting it: ${yes(f.current.hasEvidenceFor)}; an item attached as against it: ${yes(f.current.hasEvidenceAgainst)}.`;
  return { items, wordings, current, neverAttached: f.neverAttached };
}

// ---- The Ideas tab (plan 007, unit T7) --------------------------------------
// Read-only: per idea node the statement table references, "not observed" or
// its evidence items in seq order; and the statements posed and answered in
// the record. Items come from the engine's own fold (deriveState with the
// table), one derivation per page in the record, merged as the engine carries
// state between pages, so what is shown is what the engine reads. No score, no
// verdict: an item is a student's response (or a set-up that showed a pattern)
// and is shown as exactly that.
export interface IdeaItemView {
  readonly seq: number;
  readonly page: string | null;
  readonly kind: "response" | "shown-by";
  // Plan 012, G15: `opinion` too (shown as written; no verdict).
  readonly polarity: "supports" | "refutes" | "prediction" | "opinion" | "neither";
  // The statement answered, for a response; null for a shown-by item.
  readonly statementId: string | null;
  readonly assistance: AssistanceState;
}
export interface IdeaNodeView {
  readonly nodeId: string;
  readonly nodeKind: "knowledge" | "misconception";
  // Empty for "not observed".
  readonly items: readonly IdeaItemView[];
}
export interface AnswerView {
  readonly seq: number;
  // Plan 012, G15: `opinion` too ("Can't test -- this statement is an
  // opinion."): no runs, no prediction; shown as written, no verdict.
  readonly response: "agree" | "disagree" | "wonder" | "opinion";
  readonly runs: readonly number[];
  // Plan 016, unit L6c (b): the saved items the answer cites (`{kind: "item"}`), present only when it cites one.
  readonly items?: readonly string[];
  readonly predicted: boolean;
  readonly assistance: AssistanceState;
}
export interface PosingView {
  readonly seq: number;
  readonly statementId: string;
  readonly presenter: StatementPosedEntry["presenter"];
  // The words as the record holds them.
  readonly words: string;
  readonly supportSeq: number | null;
  readonly answers: readonly AnswerView[];
}
export interface IdeasView {
  readonly nodes: readonly IdeaNodeView[];
  // One plain line about the per-node list, or null when nothing needs saying.
  readonly nodesNote: string | null;
  readonly posings: readonly PosingView[];
}

export const IDEAS_NO_TABLE = "No statement table is available, so no idea nodes are listed. The statements posed and answered are below.";
export const IDEAS_NO_STATEMENTS = "No statement has been posed in this record.";

// `shownBy` (plan 019, unit F8): whether the nodes carry the engine's `shown-by` items (state/shown-by.ts), which
// are realised by the engine's facts. True for a simulation with an engine (the derivation is the engine's own,
// unchanged); false for one without (flood): its answers are filed under the table's nodes by the same fold
// (state/ideas.ts `ideaState`, page by page), with no `shown-by` item, since no engine facts exist to realise one.
export function ideasView(entries: readonly EvidenceEntry[], table: readonly StatementRow[], opts: { readonly shownBy?: boolean } = {}): IdeasView {
  const statements = entries.filter((e): e is StatementPosedEntry | StatementAnsweredEntry => e.kind === "statement");
  const answers = new Map<number, AnswerView[]>();
  for (const e of statements) {
    if (e.response === null) continue;
    const list = answers.get(e.posedSeq) ?? [];
    list.push({
      seq: e.seq,
      response: e.response,
      runs: "evidence" in e ? citedRunNumbers(e.evidence) : [],
      // Plan 016, unit L6c (b): the saved items it cites (a companion's runs), only when it cites one.
      ...("evidence" in e && citedItems(e.evidence).length > 0 ? { items: citedItems(e.evidence) } : {}),
      predicted: "prediction" in e && e.prediction !== null,
      assistance: e.assistance,
    });
    answers.set(e.posedSeq, list);
  }
  const posings: PosingView[] = statements
    .filter((e): e is StatementPosedEntry => e.response === null)
    .map((e) => ({ seq: e.seq, statementId: e.statementId, presenter: e.presenter, words: e.words, supportSeq: e.supportSeq, answers: (answers.get(e.seq) ?? []).sort((a, b) => a.seq - b.seq) }));

  if (table.length === 0) return { nodes: [], nodesNote: IDEAS_NO_TABLE, posings };

  const rungs = [...new Set(entries.flatMap((e) => (e.rung === null ? [] : [e.rung])))];
  const pages = rungs.length === 0 ? [null] : rungs;
  const carried =
    opts.shownBy === false
      ? { ideas: ideaState(entries.filter((e) => rungs.length === 0 || e.rung !== null), table) }
      : mergeAcrossPages(pages.map((r) => deriveState(entries, deriveFacts(entries, r), r, table)));
  const known = new Set(table.map((r) => r.id));
  const unknown = [...new Set(statements.map((e) => e.statementId).filter((id) => !known.has(id)))];
  const kindOf = new Map<string, "knowledge" | "misconception">();
  for (const r of table) if (!kindOf.has(r.nodeId)) kindOf.set(r.nodeId, r.nodeKind);
  const nodes: IdeaNodeView[] = Object.entries(carried.ideas ?? {}).map(([nodeId, st]) => ({
    nodeId,
    nodeKind: kindOf.get(nodeId)!,
    items:
      st.status === "not-observed"
        ? []
        : st.items.map((i) => ({ seq: i.seq, page: i.page, kind: i.kind, polarity: i.polarity, statementId: i.kind === "response" ? i.statementId : null, assistance: i.assistance })),
  }));
  const nodesNote =
    unknown.length === 0
      ? null
      : `Only nodes this page's statement table knows are listed; ${unknown.length === 1 ? "this statement is" : "these statements are"} not in it, so no answer to ${unknown.length === 1 ? "it is" : "them is"} filed under a node: ${unknown.join(", ")}.`;
  return { nodes, nodesNote, posings };
}

// Plan 014, unit P1 (design D-G): what the header adds when the flood chooser
// is mounted (features/engine.ts mountFloodChooser): its file and how many of
// its items have fired on this page visit. Empty without it, so the header
// reads exactly as before.
// Plan 018, unit S2: with situations=1 the chooser's source is the situations
// table; the header then names it, with how many of its moves were delivered,
// refused by their check or the page's rules, suppressed, and pending.
export type FloodChooserStatus =
  | {
      readonly name: string;
      readonly fired: number;
      readonly total: number;
    }
  | { readonly source: "situations"; readonly delivered: number; readonly refused: number; readonly suppressed: number; readonly pending: number };
export const floodChooserNote = (status: FloodChooserStatus | null | undefined): string =>
  !status
    ? ""
    : "source" in status
      ? ` · flood chooser: situations table (delivered ${status.delivered}, refused ${status.refused}, suppressed ${status.suppressed}, pending ${status.pending})`
      : ` · flood chooser: replaying recorded proposals ${status.name} (fired ${status.fired} of ${status.total})`;
