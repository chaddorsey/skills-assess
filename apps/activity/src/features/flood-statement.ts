// Plan 010, unit C13: plan 007's statement card on flood pages, behind the
// page switch `statements=1` (off by default, in the style of `tour=1`,
// `inspect=1` and `certainty=1`). Without the switch nothing of this exists:
// no element, no debug entry, no CSS hook (main.ts calls `mountFloodStatement`,
// which returns at once). Full reasons in docs/completion/C13.md.
//
//  - The card is T3's card (features/statement.ts `createStatementCard`), its
//    reviewed strings unchanged, given flood's approved table
//    (FLOOD_STATEMENTS, packages/contracts/src/statements/flood.ts, unit C12)
//    and flood's completed runs for its picker.
//  - Where it sits: flood has no thinking box, so the page's thinking region
//    (the left column, `surface.thinking`, empty and hidden on flood until
//    now) holds the card alone. With the switch on, the left column widens as
//    it does under `engine=causal` and `opening=beside` (index.html,
//    `.surface[data-statements="flood"]`), from page load, so the simulation
//    is not resized when a card appears mid-session. The card is in our
//    page's column and never over the simulation frame.
//  - Completed runs: those flood's EXISTING run lifecycle recognises in the
//    record (sims/flooding-model/run-lifecycle.ts, plan 004 unit S5), through
//    the generic `deriveRunCores` (evidence/runs.ts), as the inspector's Runs
//    tab already lists them on flood pages. No new run derivation, no facts.
//    Numbered as the record numbers runs, so the reporting extractor
//    (sims/flooding-model/reporting/extractor.ts) reads the same run numbers.
//  - Who poses: nothing of ours decides when. Flood has no engine and no
//    policy row; a statement is posed only through the debug handle
//    (`window.__hazbot.statement.pose(id)`), as T3's spec posed on wildfire
//    before T5. WHEN a statement is posed on flood is undecided and is the
//    owner's. Plan 014, unit P1: or by the flood chooser (features/engine.ts
//    mountFloodChooser, behind `claims=1` with `model=recorded:<name>`), which
//    carries out a recorded file's `pose:flood-card` pick through `pose(id,
//    supportSeq)`, within the same rules; its file's triggers decide when.
//  - The page's own rules, which plan 007 put in the policy row but which are
//    about the page, not the engine, are checked at posing
//    (`floodPoseProblem`): the id is an approved flood statement; it is a
//    statement of THIS page (its `pages`); no run is in progress; and
//    (amendment 11) a run has been completed in the record, unless the
//    opening switch of amendment 19 (`opening=modal|beside`, unit C11) is on.
//  - The idea state: `ideaState` (engine/state/ideas.ts, unit T4) over this
//    page's entries with the flood table. Flood has no learner state (that
//    needs facts, which flood does not derive), so `ideas` is offered alone on
//    the debug handle; no `shown-by` items (they come from facts).
//  - Plan 018, unit I2 (docs/completion/018-I2.md): with `ask=1` as well, the card gets the evidence request's two
//    new choices and "Why?" after every answer (statement.ts `evidenceChoices`, `askWhy`), every new string through
//    `scaffoldWords` (drawn only when approved or with `drafts=1`); a statement no Flood Explorer run can bear on
//    (`floodBearsOnRuns`: no claim record, or its reveal cannot-show) gets no picker (M3, D6). D6's link to the
//    "about this model" note is not drawn: the note is unit P4's, and neither its wording row nor its target exists
//    yet. Without `ask=1` the flood card is exactly as before.
import { FLOOD_CLAIM_MAP, FLOOD_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { deriveRunCores } from "../evidence/runs";
import type { EvidenceRecord } from "../evidence/record";
import { upgradeEntry } from "../evidence/upgrade";
import { ideaState, type Ideas } from "../engine/state/ideas";
import { floodRunData } from "../sims/flooding-model/run-data";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import type { FeatureContext } from "../main";
import { openingForm } from "./opening";
import { certaintyOn, createStatementCard, type CardView, type RunChoice, type StatementCard } from "./statement";
import { runLabel } from "./thinking";

// ---- Pure ---------------------------------------------------------------------------------

export const FLOOD_STATEMENTS_PARAM = "statements";
export const floodStatementsOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_STATEMENTS_PARAM) === "1";

const FLOOD_KEY = "flooding-model";

// Plan 018, unit I2: the card's evidence request and "Why?" (TD4: one switch per feature, off by default).
export const FLOOD_ASK_PARAM = "ask";
export const floodAskOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_ASK_PARAM) === "1";

// Plan 018, unit I2 (M3, as amended 2026-12-05 (H1); D6): whether a Flood Explorer run can bear on the statement: it
// has a claim record whose reveal (its counterpart's, for a misconception that points at one) is not cannot-show.
export function floodBearsOnRuns(statementId: string): boolean {
  const byId = new Map(FLOOD_CLAIM_MAP.claims.map((c) => [c.id, c]));
  const rec = byId.get(statementId);
  if (!rec) return false;
  const reveal = rec.reveal.kind === "see-counterpart" ? byId.get(rec.reveal.counterpart)?.reveal : rec.reveal;
  return reveal !== undefined && reveal.kind !== "cannot-show";
}

// The set-up of a run as the picker describes it: the inspector's own lines
// for flood (run-data.ts `format`), the set-up part only.
const SETUP_LINES = new Set(["rain", "storm", "starting water level", "time period", "levees at start"]);

// The completed flood runs in the record, as the card's picker offers them.
export function floodRunChoices(entries: readonly EvidenceEntry[]): RunChoice[] {
  return deriveRunCores(entries, floodRunLifecycle).map(({ core, start, end }) => {
    const run = floodRunData.record(core, floodRunData.readSetup(start.data), floodRunData.readOutcome(end.data));
    const description = floodRunData
      .format(run)
      .filter((l) => SETUP_LINES.has(l.label))
      .map((l) => `${l.label} ${l.value}`)
      .join(", ");
    return { run: core.run, label: runLabel(core.run), description };
  });
}

// Whether a flood run is open now (started, not yet ended or reset), by flood's
// own lifecycle over the record's student events.
export function floodRunOpen(entries: readonly EvidenceEntry[]): boolean {
  const t = floodRunLifecycle.create();
  for (const e of entries) if (e.kind === "student-event") t.observe(e.name, e.data, e.seq);
  return t.openSeq !== null;
}

export interface FloodPoseRules {
  // Amendment 19: with the opening switch on, amendment 11 does not apply.
  readonly beforeFirstRun: boolean;
}

// Why statement `id` may not be posed on flood page `page` now, or null when
// it may.
export function floodPoseProblem(entries: readonly EvidenceEntry[], id: unknown, page: string, rules: FloodPoseRules): string | null {
  const row = typeof id === "string" ? FLOOD_STATEMENTS.find((s) => s.id === id) : undefined;
  if (row === undefined) return `${String(id)} is not an approved flood statement`;
  if (!(row.pages as readonly string[]).includes(page)) return `${row.id} is not a statement of this page (${page})`;
  if (floodRunOpen(entries)) return "a run is in progress";
  if (!rules.beforeFirstRun && deriveRunCores(entries, floodRunLifecycle).length === 0) {
    return "no run has been completed yet (plan 007 amendment 11)";
  }
  return null;
}

// The idea state of flood page `page`: plan 007's `ideas`, with the flood table.
export function floodIdeas(entries: readonly EvidenceEntry[], page: string): Ideas {
  return ideaState(
    entries.map(upgradeEntry).filter((e) => e.rung === page),
    FLOOD_STATEMENTS,
  );
}

// ---- Mount --------------------------------------------------------------------------------

export interface FloodStatement {
  readonly card: StatementCard;
  // Poses `id` when the page's rules allow it; else records nothing and returns null.
  // Plan 014, unit P1: `supportSeq` is the flood chooser's `support` for the
  // posing (its answers then carry it); absent (the debug handle), none.
  pose(id: unknown, supportSeq?: number | null): { readonly statementId: string; readonly posedSeq: number } | null;
  // Plan 014, unit P1: why `id` may not be posed now (floodPoseProblem), or null.
  whyNot(id: unknown): string | null;
}

// Called from main.ts on every page. Returns null, and creates nothing, unless
// the URL carries `statements=1`; on a simulation other than flood the switch
// is refused with a stated reason (`window.__hazbot.statementsRefused`).
export function mountFloodStatement(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: EvidenceRecord,
  page: string,
  search: string,
): FloodStatement | null {
  if (!floodStatementsOn(search)) return null;
  if (ctx.sim.key !== FLOOD_KEY) {
    const reason = `statements=1 is refused: it is flood's switch, and the simulation is "${ctx.sim.key}"`;
    ctx.debug.statementsRefused = reason;
    console.warn(reason);
    return null;
  }
  ctx.surface.root.dataset.statements = "flood";
  const ask = floodAskOn(search);
  const card = createStatementCard(ctx.surface.thinking, record, FLOOD_STATEMENTS, {
    certainty: certaintyOn(search),
    runChoices: floodRunChoices,
    // Plan 018, I2: only with ask=1.
    ...(ask ? { evidenceChoices: { search, bearsOnRuns: floodBearsOnRuns }, askWhy: { search } } : {}),
  });
  const form = openingForm(search);
  const rules: FloodPoseRules = { beforeFirstRun: form === "modal" || form === "beside" };
  const whyNot = (id: unknown): string | null => floodPoseProblem(record.entries(), id, page, rules);
  const pose = (id: unknown, supportSeq: number | null = null) => (whyNot(id) === null ? card.pose(id as string, supportSeq) : null);
  ctx.debug.statement = {
    // One argument, as before plan 014: the debug handle poses with no support.
    pose: (id: unknown) => pose(id),
    whyNot,
    card: () => JSON.parse(JSON.stringify(card.shown())) as CardView | null,
    ideas: () => JSON.parse(JSON.stringify(floodIdeas(record.entries(), page))) as Ideas,
    runs: () => floodRunChoices(record.entries()),
  };
  return { card, pose, whyNot };
}
