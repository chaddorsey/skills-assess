// Evolution Readiness's extractor (plan 023, unit EC10; docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md
// section 8, "EC10"): one record in, evidence items out, satisfying packages/reporting/src/interfaces.ts `Extractor`.
// Pure: no DOM, no clock, no randomness; the same record gives the same items in the same order. For reports only:
// nothing in the page, the engine, the record or the learner state imports it (sims/reporting-boundary.test.ts).
//
// It reads, as flood's and wildfire's extractors do (sims/flooding-model/reporting/extractor.ts), only what the record
// holds and only through the existing derivations:
//  - completed runs: evidence/runs.ts `deriveRunCores` with plan 022's lifecycle (../run-lifecycle.ts, K11: a run
//    completes on `ModelStopped {by: "model"}` or `ModelReset`), numbered as the record's run citations number them
//    (`core.run`; evidence/runs.ts: "every reader of the record (reporting, the claims, replay, H2) reads" that
//    number). A run the student only paused is NOT a completed run here (it is closed for the claims fold, best guess
//    EC7-2, but "ran-a-set-up" means a run to its end); an answer may still cite it as an unfinished run (`runPoint`),
//    which the shared statement helper reads;
//  - each run's set-up: the facts fold's settings (../facts/settings.ts `readSettings`, plan 023 EC7) over the page's
//    acts from the previous completed run's end, or the last load or reset before the run if later, up to the run's
//    end (the stretch the fold uses, ../facts/fold.ts), as one string per setting id (`ER_SETTING_IDS`; "none" for a
//    setting the stretch did not set);
//  - displays the student opened: the graph, by the student's own press on "Make graph" (`make-graph`, each press) or
//    "Show Graph" (`chart-visibility`, odd presses: the button toggles and the graph starts hidden; best guess
//    EC10-4), logged as `ControlChanged` (plan 022 K8; the same controls claims/state.ts reads for "er-fold");
//  - a pause: `ModelStopped {by: "student"}` while a run is open (the lifecycle's tracker over the whole record);
//  - statements, the thinking box, the opening, opinion answers and the notebook through the shared helpers
//    (packages/reporting statements.ts, opening.ts, opinion.ts, notebook.ts), and each "Why?" reply to a stance on
//    this page (flood's `gave-a-reason-for-a-stance`, its text never read).
// Which statements state a misconception is the row's `nodeKind` in contracts `EVO_PROPOSED_STATEMENTS` (every row
// PROPOSED, plan 023 D3). Which statements compete: none (best guess EC10-3): no generated Evolution Readiness idea-node
// table with `competesWith` exists (wildfire's and flood's are contracts `WILDFIRE_IDEA_NODES`, `FLOOD_IDEA_NODES`), and
// this extractor may not read a JSON store (the replay, and so apps/activity/e2e/ct-report.spec.ts, loads it).
//
// Every descriptor emitted is one of packages/reporting's DESCRIPTORS (or its recorded and draft lists): no descriptor
// is added (plan 023 section 7, "Not registered, by decision"). Plan 028, unit AP2 (the owner's DB-2): six of them now
// name this simulation in `sims` (ran-a-set-up, opened-the-graph, paused-a-run-midway, cited-runs-for-a-statement,
// cited-a-run-in-the-thinking-box, gave-a-reason-for-a-stance); the dashboard still builds no offer for it (was: "So no
// descriptor's `sims` names this simulation, and `possibleDescriptors` gives an Evolution Readiness offer none: the weighing
// (`rate`) refuses these items until a later decision registers the simulation there (docs/completion/023-EC10.md,
// "Measured").") Not left out: no stance-surface item that needs a claim record (`runsCanShowClaim` reads only the
// wildfire and flood claim maps), no linked pieces or revisits (no companion and no generated Evolution Readiness claim
// map exist in this worktree: plan 023 EC5 has not landed).

import {
  ER_KEY,
  EVO_PROPOSED_STATEMENTS,
  type EvidenceEntry,
  type StatementAnsweredEntry,
  type StudentEventEntry,
} from "@hazbot/contracts";
import {
  bearsOnClaimKind,
  itemsFromDrafts,
  notebookDrafts,
  openingDrafts,
  opinionDrafts,
  runSetDrafts,
  statementDrafts,
  summarise,
  thinkingDrafts,
  valuesComparator,
  type CompletedRunRef,
  type EvidenceItem,
  type Extractor,
  type ItemDraft,
  type RecordRead,
  type RunView,
} from "@hazbot/reporting";
import { deriveRunCores } from "../../../evidence/runs";
import { attachmentsOf } from "../../../evidence/saved";
import { upgradeEntry } from "../../../evidence/upgrade";
import { deriveErFacts } from "../facts/fold";
import { countInterventions, type ErInterventionClass } from "../facts/interventions";
import { readSettings, type ErSettingValue } from "../facts/settings";
import { createErRunTracker, erRunLifecycle } from "../run-lifecycle";
import { ER_SETTING_IDS, erDimensionOf } from "./dimensions";

export const ER_SIM = ER_KEY;

// A run's set-up: one string per setting id.
export type ErCase = Readonly<Record<string, string>>;
export const ER_RUN_COMPARATOR = valuesComparator(ER_SETTING_IDS);

const NONE = "none";
const caseValue = (v: ErSettingValue): string => (v === null ? NONE : String(v));

const MISCONCEPTION_STATEMENTS = new Set<string>(EVO_PROPOSED_STATEMENTS.filter((s) => s.nodeKind === "misconception").map((s) => s.id));
export const erIsMisconception = (id: string): boolean => MISCONCEPTION_STATEMENTS.has(id);

// Best guess EC10-3: no two Evolution Readiness statements are known to compete (see the head of the file).
export const erStatementsCompete = (_a: string, _b: string): boolean => false;

// The controls that open the graph (plan 022 K8 ids; contracts ER_ANCHORS).
export const ER_GRAPH_CONTROLS = ["make-graph", "chart-visibility"] as const;

interface ErRun extends RunView<ErCase>, CompletedRunRef {}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});
const isStudentEvent = (e: EvidenceEntry): e is StudentEventEntry => e.kind === "student-event";
const isAnswer = (e: EvidenceEntry): e is StatementAnsweredEntry => e.kind === "statement" && e.response !== null;

function extract(record: RecordRead): EvidenceItem[] {
  const page = record.activity.page;
  const entries: EvidenceEntry[] = record.entries.map(upgradeEntry);
  const onPage = entries.filter((e) => e.rung === page);
  const pageEvents = onPage.filter(isStudentEvent);
  // The seqs on the page at which the model's field starts afresh (a load or a reset), as the facts fold reads them.
  const fresh = pageEvents.filter((e) => e.name === "ModelLoaded" || e.name === "ModelReset").map((e) => e.seq);
  const cores = deriveRunCores(entries, erRunLifecycle).map(({ core }) => core);
  const pageEnds = cores.filter((c) => c.rung === page).map((c) => c.endedSeq);

  // The set-up of the stretch of a run that started at `startedSeq` and ended (or was cited) at `endSeq`.
  const caseOf = (startedSeq: number, endSeq: number): ErCase => {
    const from = Math.max(-Infinity, ...pageEnds.filter((s) => s < startedSeq), ...fresh.filter((s) => s < startedSeq));
    const values = readSettings(onPage.filter((e) => e.seq > from && e.seq <= endSeq)).values;
    return Object.fromEntries(ER_SETTING_IDS.map((s) => [s, caseValue(values[s])]));
  };

  const runs: ErRun[] = cores.map((c) => ({
    run: c.run,
    startedSeq: c.startedSeq,
    endedSeq: c.endedSeq,
    page: c.rung,
    setup: caseOf(c.startedSeq, c.endedSeq),
  }));
  const pageRuns = runs.filter((r) => r.page === page);
  const drafts: ItemDraft[] = [];

  // Runs and sets of runs (E1, E13), and S1 from what each pair varied.
  drafts.push(...runSetDrafts(pageRuns, ER_RUN_COMPARATOR, { dimensionOf: erDimensionOf }));

  // The graph opened and runs paused, by the student. The tracker sees the whole record, so a pause is known to fall
  // inside a run.
  const tracker = createErRunTracker();
  const graphOpened: number[] = [];
  let visibilityPresses = 0;
  for (const e of entries) {
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (e.kind !== "student-event") continue;
    const openSeq = tracker.openSeq;
    tracker.observe(e.name, e.data, e.seq);
    if (e.rung !== page || e.actor !== "student") continue;
    const d = obj(e.data);
    if (e.name === "ControlChanged" && d.id === "make-graph") graphOpened.push(e.seq);
    else if (e.name === "ControlChanged" && d.id === "chart-visibility") {
      visibilityPresses++;
      if (visibilityPresses % 2 === 1) graphOpened.push(e.seq);
    } else if (e.name === "ModelStopped" && d.by === "student" && openSeq !== null) {
      drafts.push({ descriptor: "paused-a-run-midway", seqs: [openSeq, e.seq], act: e.seq });
    }
  }
  for (const s of graphOpened) drafts.push({ descriptor: "opened-the-graph", seqs: [s], act: s, facets: { dimension: ["time"] } });

  // Statements and the thinking box (shared helpers). A cited unfinished run's set-up is read from its start to the
  // cited point.
  const setupOf = new Map(runs.map((r) => [r.startedSeq, r.setup]));
  const setupFor = (r: CompletedRunRef): ErCase => setupOf.get(r.startedSeq) ?? caseOf(r.startedSeq, r.endedSeq);
  const ctx = {
    page,
    runs,
    competes: erStatementsCompete,
    isMisconception: erIsMisconception,
    bears: (kind: Parameters<typeof bearsOnClaimKind>[0], rs: readonly CompletedRunRef[], untilSeq: number) => {
      const seenOverTime = rs.some((r) => graphOpened.some((s) => s > r.startedSeq && s < untilSeq));
      return bearsOnClaimKind(kind, [summarise(rs.map(setupFor), ER_RUN_COMPARATOR)], seenOverTime);
    },
  };
  drafts.push(...statementDrafts(entries, ctx), ...thinkingDrafts(entries, ctx));

  // The opening's answers and opinion answers (shared helpers), bearing on no indicator.
  drafts.push(...openingDrafts(entries, { page, runs }), ...opinionDrafts(entries, { page }));

  // Each "Why?" reply to a stance on this page (flood's E5, recorded only; its text is never read).
  const bySeq = new Map<number, EvidenceEntry>(entries.map((e) => [e.seq, e]));
  for (const e of entries) {
    if (e.kind !== "rationale") continue;
    const stance = bySeq.get(e.stanceSeq);
    if (stance === undefined || !isAnswer(stance) || stance.rung !== page) continue;
    drafts.push({ descriptor: "gave-a-reason-for-a-stance", seqs: [stance.seq, e.seq], act: e.seq, facets: { statement: [stance.statementId] } });
  }

  // The notebook's DRAFT descriptors (shared helper; proposed, bearing on no indicator).
  drafts.push(...notebookDrafts(entries, { page, runs, attachmentsAt: attachmentsOf }));

  return itemsFromDrafts(record, drafts);
}

// Plan 025 RP9 (K10): per run of the page, how many student inputs fell in it, in total and by class (the facts fold's
// `interventions`, ../facts/interventions.ts). Additive: the shared `Extractor` returns evidence items only
// (packages/reporting interfaces.ts), which have no field for it, so it is a second reader of the same record; the
// items `extract` returns are unchanged. Runs are the fold's (every run started, paused or completed), numbered as the
// fold numbers them.
export interface ErRunInterventions {
  readonly run: number;
  readonly interventions: number;
  readonly byClass: Readonly<Record<ErInterventionClass, number>>;
}

export function erRunInterventions(record: RecordRead): ErRunInterventions[] {
  const page = record.activity.page;
  const facts = deriveErFacts(record.entries.map(upgradeEntry), page);
  return facts.runs.map((r) => {
    const c = countInterventions(facts.interventions.filter((i) => i.run === r.run));
    return { run: r.run, interventions: c.total, byClass: c.byClass };
  });
}

export const erExtractor: Extractor = { sim: ER_SIM, extract };
