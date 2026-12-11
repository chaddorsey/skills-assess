// Plan 019, unit G6: the researcher dashboard's pure part. One simulation's live record in, everything the page
// shows out (docs/completion/019-G6.md). No DOM, no storage, no clock: `now` is passed in.
//
// Reports only (a `reporting/` folder; sims/reporting-boundary.test.ts). Teachers and researchers only: nothing here
// is ever shown on the activity page, which imports none of it.
//
// What it reuses rather than copies:
//  - the reporting pipeline (./pipeline.ts: readRecord, the extractors, the offers, `rate`);
//  - the inspector's pure model (features/inspector/model.ts): `genericRuns` for the runs, `summaryOf` for an entry's
//    one line, `defaultEvaluation` / `explainAt` / `explainBefore` for the causal policy's evaluation (the Policy
//    view's own choice of "the latest evaluation, following the record");
//  - flood's snapshot builder (sims/flooding-model/facts/snapshot.ts `buildFloodSnapshot` with `tiers`) for the
//    claims' seen-enough moments;
//  - the report's name redaction (`redactNames`) on every line that can hold a student's words.

import { FLOOD_CLAIM_MAP, type EvidenceEntry, type SimRunLifecycle } from "@hazbot/contracts";
import {
  FRAMEWORKS,
  LINKED_PIECE_DESCRIPTOR,
  descriptorById,
  draftDescriptorById,
  indicatorKey,
  recordedDescriptorById,
  redactNames,
  readRecord,
  rubricCell,
  type CtRuleSet,
  type EvidenceItem,
  type ProfileEntry,
  type Rating,
} from "@hazbot/reporting";
import { upgradeEntry } from "../../evidence/upgrade";
import {
  actorOf,
  defaultEvaluation,
  explainAt,
  explainBefore,
  genericRuns,
  pageOf,
  summaryOf,
  type InspectedSim,
} from "../../features/inspector/model";
import { inquiryOf } from "../../engine/state/pages";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { wildfireRunLifecycle } from "../../sims/wildfire-model/run-lifecycle";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { ER_SIM, erRunInterventions } from "../../sims/evolution-readiness/reporting/extractor";
import { ER_INTERVENTION_CLASSES, type ErInterventionClass } from "../../sims/evolution-readiness/facts/interventions";
import { DASHBOARD_LEARNER, ER_NOT_WEIGHED, ER_UNWEIGHED_ITEM, erWeighable, isWeighed, runLive, type DashboardSim, type LiveResult } from "./pipeline";
import { curriculumOf } from "../../curricula/index";
import { inquiryView, type InquiryView } from "./inquiry";
import { storyboardView, type StoryboardView } from "./storyboard";

// ---- Words the page shows (researcher-facing labels, not student wording) ------------------------------------

export const NEEDS_MODEL = "needs a model (K4 not answered)";
// Plan 020, unit RP1: the draft list's note. Unit RS3: plan 020's drafts were approved (the owner's decisions review,
// round 2, 2026-12-09), so the list is empty until the next proposal; the note says so.
export const DRAFT_NOTE =
  "Proposed descriptors not yet approved by the owner: each item bears on no indicator and no rule weighs it; \"proposed for\" names what its review sheet proposes. Plan 020's (docs/pedagogy/review/reporting-020-evidence-2026-12-09.md) were approved on 2026-12-09 and are weighed by rule set 3.";
export const MEMORY_ONLY_NOTE =
  "The situations chooser's full decisions (suppressed and pending candidates, and why) are held only in the activity tab's memory (window.__hazbot.floodChooser.decisions()); this page cannot read them and the activity page writes nothing for it. Below is what the record holds: every move Hazbot made or had refused, with its decision key, and what came of it.";

// "reviewed rules, not approved by the owner", read from the rule set's own status. Plan 020, unit RS3: a set that
// records rules the owner approved within it (rule set 3's `approved`) says how many and when:
// "reviewed rules (12 approved by the owner on 2026-12-09, the others not)".
export function ruleSetWords(status: CtRuleSet["status"], approved?: CtRuleSet["approved"]): string {
  if (status === "approved") return "approved rules";
  if (approved !== undefined) return `${status} rules (${approved.rules.length} approved by the owner on ${approved.on}, the others not)`;
  return `${status} rules, not approved by the owner`;
}

const clip = (s: string, n: number): string => (s.length <= n ? s : `${s.slice(0, n - 1)}…`);
// Any line that can carry a student's words passes through the report's redaction.
export const redacted = (s: string): string => redactNames(s).text;

// ---- The view model -------------------------------------------------------------------------------------------

export interface SeqRef {
  readonly seq: number;
  readonly at: number | null;
  readonly page: string | null;
  readonly summary: string;
}

export interface ItemView {
  readonly id: string;
  readonly descriptor: string;
  readonly description: string;
  readonly page: string;
  readonly assistance: string;
  readonly at: number;
  readonly seqs: readonly SeqRef[];
  readonly facets: readonly string[];
  readonly statement: string | null;
  // An opening answer's words, redacted and clipped; null for every other item.
  readonly text: string | null;
}

export type IndicatorStatus = "seen" | "not-yet-seen" | "no-opportunity" | "opportunity-unknown";
export const STATUS_WORDS: { readonly [S in IndicatorStatus]: string } = {
  seen: "seen",
  "not-yet-seen": "not yet seen",
  "no-opportunity": "no chance yet",
  "opportunity-unknown": "chance not known",
};

export interface PageState {
  readonly page: string;
  // A rating state ("level", "not-enough-evidence", "no-opportunity"), "opportunity"/"no-opportunity" for the
  // profile, or "no-offer" when the page has no offer written.
  readonly state: string;
  readonly level: string | null;
}

export interface IndicatorView {
  readonly key: string;
  readonly framework: string;
  readonly id: string;
  readonly name: string;
  readonly status: IndicatorStatus;
  readonly items: readonly ItemView[];
  readonly pages: readonly PageState[];
  // The simulation-wide provisional level, when the rules give one. `cells` (plan 019 unit G8, additive): the rubric
  // cells the rule that gave the level cites, each with the rubric's descriptor text exactly as stored.
  readonly level: {
    readonly level: string;
    readonly rule: string;
    readonly reason: string;
    readonly basis: readonly string[];
    readonly cells: readonly { readonly part: string; readonly level: string; readonly text: string }[];
  } | null;
  // The simulation-wide rating's state (null with no rated page).
  readonly ratingState: string | null;
  readonly ratingRule: string | null;
  // Levels the rule set does not give, and why; `needsModel` when the reason is that the learner's words must be read.
  readonly notRuled: readonly { readonly levels: readonly string[]; readonly reason: string; readonly needsModel: boolean }[];
}

export interface FrameworkView {
  readonly id: string;
  readonly name: string;
  readonly hasLevels: boolean;
  readonly indicators: readonly IndicatorView[];
}

export interface MoveView {
  readonly seq: number;
  readonly at: number;
  readonly page: string | null;
  readonly kind: string;
  readonly what: string;
  readonly source: string | null;
  readonly decisionKey: string | null;
  readonly row: string | null;
  readonly triggerSeq: number | null;
  readonly outcome: string | null;
}

export interface PolicyRowView {
  readonly row: string;
  readonly name: string;
  readonly status: string;
  readonly reason: string;
}

export interface PolicyView {
  readonly page: string | null;
  readonly causal: boolean;
  // "now" (re-evaluated over the whole record) or the seq of the engine action whose evaluation is shown.
  readonly evaluation: number | "now";
  readonly gate: string | null;
  readonly latestRun: number | null;
  readonly runInProgress: boolean;
  readonly rows: readonly PolicyRowView[];
  readonly fired: readonly string[];
  readonly problem: string | null;
}

export interface ClaimView {
  readonly claim: string;
  readonly condition: string;
  readonly seen: boolean;
  readonly moments: readonly { readonly page: string; readonly run: number | null; readonly startedSeq: number; readonly seq: number; readonly hour: number; readonly how: string }[];
}

export interface DashboardView {
  readonly sim: DashboardSim;
  readonly empty: boolean;
  readonly header: {
    readonly entries: number;
    readonly sessions: readonly string[];
    readonly pages: readonly string[];
    readonly firstAt: number | null;
    readonly lastAt: number | null;
    readonly completedRuns: number;
    readonly runOpen: number | null;
    readonly runsCutShort: number;
    readonly ruleSet: { readonly id: string; readonly version: number; readonly status: string; readonly words: string };
    readonly learner: string;
  };
  readonly pages: readonly { readonly page: string; readonly offered: boolean; readonly note: string | null; readonly items: number }[];
  readonly frameworks: readonly FrameworkView[];
  readonly needsModel: readonly { readonly indicator: string; readonly name: string; readonly levels: readonly string[]; readonly reason: string }[];
  readonly policy: PolicyView | null;
  readonly moves: readonly MoveView[];
  readonly movesNote: string;
  readonly linked: readonly ItemView[];
  // Items of a recorded descriptor: they bear on no indicator, are weighed by no rule, and are shown as recorded.
  readonly recorded: readonly ItemView[];
  // Plan 020, unit RP1: items of a DRAFT descriptor (proposed on docs/pedagogy/review/reporting-020-evidence-2026-12-09.md,
  // not approved): they bear on no indicator and are weighed by no rule; `proposed` names the indicators the review sheet
  // proposes ("1.1", "3.2"), empty when it proposes none.
  readonly draft: readonly { readonly item: ItemView; readonly proposed: readonly string[] }[];
  readonly claims: readonly ClaimView[] | null;
  // Plan 021, unit OX7 (OX-D15 (a)): the Inquiry section, display only (./inquiry.ts). No level, no rating.
  readonly inquiry: InquiryView;
  // Plan 028, unit DB: Evolution Readiness's first version (null for wildfire and flood, whose dashboards are
  // unchanged). What the extractor produces is shown; what is not measured for it says so and why.
  readonly evo: EvoView | null;
  // Plan 025, unit RD1 (round 6, SBR-dash): the Storyboard section, display only (./storyboard.ts). Recorded, not rated.
  readonly storyboard: StoryboardView;
  readonly problems: readonly string[];
}

// ---- Plan 028, unit DB: Evolution Readiness (docs/completion/028-DB.md) -----------------------------------------

// Plan 028, unit AP2 (was: "Evolution Readiness is a draft curriculum: its statements, claims, questions, wording and
// situations are PROPOSED and reach a student only with drafts=1."): the owner approved its content in two rounds.
export const EVO_DRAFT_NOTE =
  "First version (plan 028, unit DB). Evolution Readiness's content is approved by the owner and reaches a student without drafts=1 (plan 028 unit AP2). This page shows what its reporting extractor makes of the record. Nothing is weighed: no level, no rating and no profile is given, and none is guessed.";
// Plan 028, unit SB (docs/completion/028-SB.md): the note of the weighed page (the first version's, EVO_DRAFT_NOTE, is
// kept for the unweighed body, which no simulation takes now). Researcher-facing, as every label of this page.
// Plan 028, unit SB2 (was "..., with the six shared descriptors the owner applied to it as they are (round 2, DB-2).
// Items of any other descriptor are shown below and not weighed: the owner asked for a per-descriptor list first
// (DB-1)."): the owner applied the 27 listed descriptors in round 3 (DB1-* rows, all "apply as it is").
export const EVO_WEIGHED_NOTE =
  "Evolution Readiness is weighed by the rules through its activity offer (sims/evolution-readiness/reporting/offers.ts, with the question and notebook switches guessed from the record as for flood), with the shared descriptors the owner applied to it as they are: six in round 2 (DB-2) and the 27 of the per-descriptor list in round 3 (DB1-*). Items of any other descriptor are shown below and not weighed.";
export { ER_UNWEIGHED_ITEM };
export const EVO_MOVES_NOTE =
  "Evolution Readiness has no causal policy (only wildfire's pages have one), so there is no evaluation to show. Below: every move Hazbot made or had refused, as the record holds it, with its decision key and what came of it.";
export const EVO_UNWEIGHED_WORDS = "not weighed";

export type EvoSection = "levels" | "systems" | "needs-model" | "claims" | "linked" | "rules";
export interface EvoNotMeasured {
  readonly section: EvoSection;
  readonly title: string;
  readonly reason: string;
}

// Why each section is not measured for Evolution Readiness yet. Each reason names the file or decision that proves it.
export const EVO_NOT_MEASURED: readonly EvoNotMeasured[] = [
  { section: "rules", title: "Rule set", reason: `Not applied. ${ER_NOT_WEIGHED}.` },
  {
    section: "levels",
    title: "Critical thinking levels",
    reason: `Not measured for Evolution Readiness yet: no provisional level is given. ${ER_NOT_WEIGHED}. The owner applied six shared descriptors to it as they are (round 2, DB-2) and 27 more (round 3, DB1-*); this text is no longer shown (Evolution Readiness is weighed through its offer), kept for the first version's record (docs/completion/028-AP2.md).`,
  },
  {
    section: "systems",
    title: "Systems reasoning profile",
    reason: `Not measured for Evolution Readiness yet: no chance is computed for any indicator. ${ER_NOT_WEIGHED}.`,
  },
  {
    section: "needs-model",
    title: "Indicators that need the learner's words",
    reason: "Not measured for Evolution Readiness yet: this list comes from the rule set's levels it does not give, and the rule set is not applied to Evolution Readiness.",
  },
  {
    section: "claims",
    title: "Claims: seen enough or not",
    reason: "Not measured for Evolution Readiness yet: its claim map (contracts claims/claim-map-evo.ts, 44 claims, PROPOSED) gives no claim a seen-enough condition, and no reader computes one (flood's is sims/flooding-model/facts/snapshot.ts).",
  },
  {
    section: "linked",
    title: "Linked pieces and revisits",
    reason: "Not measured for Evolution Readiness yet: its extractor makes no linked piece, no revisit and no \"not seen yet\" stance item (sims/evolution-readiness/reporting/extractor.ts: no companion is written for it, and packages/reporting opportunity.ts `runsCanShowClaim` reads only wildfire's and flood's claim maps).",
  },
];

export interface EvoIndicatorCount {
  readonly framework: string;
  readonly frameworkName: string;
  readonly id: string;
  readonly name: string;
  // How many of the extractor's items carry this indicator (the shared descriptor's `bearsOn`, approved for wildfire and
  // flood only). Shown as a count, never as a status, a level or a chance.
  readonly items: number;
}

export interface EvoRunInputs {
  readonly page: string;
  readonly run: number;
  readonly interventions: number;
  readonly byClass: Readonly<Record<ErInterventionClass, number>>;
}

export interface EvoView {
  // Plan 028, unit SB: true when the rules weigh Evolution Readiness (pipeline.ts WEIGHED_SIMS); the page then takes
  // wildfire's and flood's body, with this view's run inputs, unweighed items and two unmeasured sections added.
  readonly weighed: boolean;
  // Plan 028, unit SB: the extractor's items the rules do not weigh (pipeline.ts `erWeighable`), by item id.
  readonly unweighed: readonly string[];
  readonly note: string;
  readonly notWeighed: string;
  readonly indicators: readonly EvoIndicatorCount[];
  readonly runInputs: readonly EvoRunInputs[];
  readonly inputClasses: readonly ErInterventionClass[];
  readonly notMeasured: readonly EvoNotMeasured[];
}

function evoView(entries: readonly EvidenceEntry[], live: LiveResult, problems: string[]): EvoView {
  const runInputs: EvoRunInputs[] = [];
  const map: Record<string, string> = {};
  for (const e of entries) if (e.kind === "session") map[e.sessionId] = DASHBOARD_LEARNER;
  if (live.sessionId !== null) {
    for (const p of live.pages) {
      try {
        const read = readRecord(entries, live.sessionId, { sim: ER_SIM, page: p.page }, map);
        for (const r of erRunInterventions(read)) runInputs.push({ page: p.page, ...r });
      } catch (err) {
        problems.push(`the student inputs per run on page ${p.page} could not be counted: ${(err as Error).message}`);
      }
    }
  }
  const weighed = isWeighed(ER_SIM);
  return {
    weighed,
    unweighed: live.items.filter((i) => !erWeighable(i)).map((i) => i.id),
    note: weighed ? EVO_WEIGHED_NOTE : EVO_DRAFT_NOTE,
    notWeighed: ER_NOT_WEIGHED,
    indicators: FRAMEWORKS.flatMap((f) =>
      f.indicators.map((ind) => {
        const key = indicatorKey({ framework: f.id, indicator: ind.id });
        return { framework: f.id, frameworkName: f.name, id: ind.id, name: ind.name, items: live.items.filter((i) => i.bearsOn.some((b) => indicatorKey(b) === key)).length };
      }),
    ),
    runInputs,
    inputClasses: ER_INTERVENTION_CLASSES,
    notMeasured: EVO_NOT_MEASURED,
  };
}

// Plan 028, unit DB: Evolution Readiness's lifecycle (plan 022 K11) added (was wildfire's and flood's only).
const LIFECYCLES: { readonly [S in DashboardSim]: SimRunLifecycle } = { "wildfire-model": wildfireRunLifecycle, "flooding-model": floodRunLifecycle, "evolution-readiness": erRunLifecycle };

function itemView(item: EvidenceItem, bySeq: ReadonlyMap<number, EvidenceEntry>): ItemView {
  const d = descriptorById(item.descriptor) ?? recordedDescriptorById(item.descriptor) ?? draftDescriptorById(item.descriptor);
  const facets = Object.entries(item.facets ?? {}).map(([k, v]) => `${k}: ${v.join(", ")}`);
  return {
    id: item.id,
    descriptor: item.descriptor,
    description: d?.description ?? "",
    page: item.activity.page,
    assistance: item.assistance,
    at: item.at,
    seqs: item.seqs.map((seq) => {
      const e = bySeq.get(seq);
      return { seq, at: e?.at ?? null, page: e?.rung ?? null, summary: e ? redacted(summaryOf(e)) : "(not in the record)" };
    }),
    facets: facets.map(redacted),
    statement: item.claim?.statementId ?? null,
    text: typeof item.text === "string" ? clip(redacted(item.text), 200) : null,
  };
}

function frameworkViews(live: LiveResult, rs: CtRuleSet, items: readonly ItemView[]): FrameworkView[] {
  const itemsById = new Map(items.map((i) => [i.id, i]));
  const ratedPages = live.pages.filter((p) => p.offer !== null && p.extractProblem === null).map((p) => p.page);
  const unrated = live.pages.filter((p) => !ratedPages.includes(p.page)).map((p) => p.page);
  const act = (page: string) => (r: { scope: { kind: string; activity?: { page: string } } }) => r.scope.kind === "activity" && r.scope.activity?.page === page;
  const simScope = (r: { scope: { kind: string } }) => r.scope.kind === "simulation";
  return FRAMEWORKS.map((f) => ({
    id: f.id,
    name: f.name,
    hasLevels: f.hasLevels,
    indicators: f.indicators.map((ind): IndicatorView => {
      const ref = { framework: f.id, indicator: ind.id };
      const key = indicatorKey(ref);
      const mine = live.items.filter((i) => i.bearsOn.some((b) => indicatorKey(b) === key)).map((i) => itemsById.get(i.id)!);
      const same = (r: Rating | ProfileEntry) => r.framework === f.id && r.indicator === ind.id;
      const pages: PageState[] = live.pages.map((p) => {
        if (!ratedPages.includes(p.page)) return { page: p.page, state: "no-offer", level: null };
        if (f.hasLevels) {
          const r = live.ratings.find((x) => same(x) && act(p.page)(x as never));
          return { page: p.page, state: r?.state ?? "no-offer", level: r && r.state === "level" ? r.level : null };
        }
        const e = live.profile.find((x) => same(x) && act(p.page)(x as never));
        return { page: p.page, state: e ? (e.opportunity ? "opportunity" : "no-opportunity") : "no-offer", level: null };
      });
      const offered = pages.some((p) => p.state !== "no-offer" && p.state !== "no-opportunity");
      const status: IndicatorStatus = mine.length > 0 ? "seen" : offered ? "not-yet-seen" : unrated.length > 0 ? "opportunity-unknown" : "no-opportunity";
      const simRating = f.hasLevels ? live.ratings.find((x) => same(x) && simScope(x)) : undefined;
      const rule = simRating && simRating.state === "level" ? rs.rules.find((r) => r.id === simRating.rule) : undefined;
      const notRuled = f.hasLevels
        ? rs.notRuled.filter((n) => n.indicator === ind.id).map((n) => ({ levels: n.levels, reason: n.reason, needsModel: /\bwords\b/i.test(n.reason) }))
        : [];
      return {
        key,
        framework: f.id,
        id: ind.id,
        name: ind.name,
        status,
        items: mine,
        pages,
        level:
          simRating && simRating.state === "level"
            ? {
                level: simRating.level,
                rule: simRating.rule,
                reason: rule?.reason ?? "",
                basis: simRating.basis,
                cells: (rule?.cells ?? []).map((c) => ({ part: c.part, level: c.level, text: rubricCell(c)?.text ?? "" })),
              }
            : null,
        ratingState: simRating?.state ?? null,
        ratingRule: simRating?.rule ?? null,
        notRuled,
      };
    }),
  }));
}

// Hazbot's moves as the record holds them: supports (with their uptake), refusals and questions asked.
function movesOf(entries: readonly EvidenceEntry[]): MoveView[] {
  const uptake = new Map<number, string>();
  for (const e of entries) if (e.kind === "uptake") uptake.set(e.supportSeq, e.outcome);
  const out: MoveView[] = [];
  const split = (key: string | null): { row: string | null; triggerSeq: number | null } => {
    if (key === null) return { row: null, triggerSeq: null };
    const i = key.lastIndexOf(":");
    const n = Number(key.slice(i + 1));
    return i < 0 ? { row: key, triggerSeq: null } : { row: key.slice(0, i), triggerSeq: Number.isInteger(n) ? n : null };
  };
  for (const e of entries) {
    let decisionKey: string | null = null;
    let source: string | null = null;
    let outcome: string | null = null;
    if (e.kind === "support") {
      decisionKey = e.decisionKey ?? null;
      source = e.source;
      outcome = uptake.get(e.seq) ?? (e.ladderRung === 0 ? null : "no uptake recorded");
    } else if (e.kind === "action-rejected") {
      const a = e.action as { decisionKey?: unknown } | null;
      decisionKey = a !== null && typeof a === "object" && typeof a.decisionKey === "string" ? a.decisionKey : null;
      source = e.source ?? null;
      outcome = `refused: ${e.code}`;
    } else if (e.kind === "intent-refused") {
      outcome = `refused: ${e.reason}`;
    } else if (e.kind === "elicitation" && e.response === null) {
      outcome = entries.some((x) => x.kind === "elicitation" && x.response !== null && x.seq > e.seq && x.questionId === e.questionId) ? "answered" : "not answered";
    } else if (e.kind === "action-dispatched" && actorOf(e) === "hazbot") {
      source = (e as { source?: string }).source ?? null;
    } else continue;
    out.push({ seq: e.seq, at: e.at, page: e.rung, kind: e.kind, what: redacted(summaryOf(e)), source, decisionKey, ...split(decisionKey), outcome });
  }
  return out;
}

function policyOf(entries: readonly EvidenceEntry[], now: number): PolicyView {
  const page = pageOf(entries);
  const causal = inquiryOf(page) === "causal";
  const base = { page, causal, gate: null, latestRun: null, runInProgress: false, rows: [], fired: [] };
  try {
    const evaluation = defaultEvaluation(entries);
    const ex = evaluation === "now" ? explainAt(entries, now, null) : explainBefore(entries, evaluation);
    if (ex === null) return { ...base, evaluation, problem: "nothing to evaluate" };
    const e = ex.explanation;
    return {
      page,
      causal,
      evaluation,
      gate: e.gate,
      latestRun: e.latestRun,
      runInProgress: e.runInProgress,
      rows: e.rows.map((r) => ({ row: String(r.row), name: r.name, status: r.status, reason: r.reason })),
      fired: ex.fired,
      problem: null,
    };
  } catch (err) {
    return { ...base, evaluation: "now", problem: `the policy could not be evaluated: ${(err as Error).message}` };
  }
}

function claimsOf(entries: readonly EvidenceEntry[], pages: readonly string[], problems: string[]): ClaimView[] {
  const moments: ClaimView["moments"][number][] = [];
  const momentsByClaim = new Map<string, ClaimView["moments"][number][]>();
  for (const page of pages) {
    try {
      const se = buildFloodSnapshot(entries, page, undefined, { tiers: true }).seenEnough;
      for (const m of se?.moments ?? []) {
        const v = { page, run: m.run, startedSeq: m.startedSeq, seq: m.seq, hour: m.hour, how: m.how };
        moments.push(v);
        momentsByClaim.set(m.claim, [...(momentsByClaim.get(m.claim) ?? []), v]);
      }
    } catch (err) {
      problems.push(`seen-enough moments on page ${page} could not be derived: ${(err as Error).message}`);
    }
  }
  return FLOOD_CLAIM_MAP.claims
    .filter((c) => c.seenEnough !== undefined)
    .map((c) => {
      const ms = momentsByClaim.get(c.id) ?? [];
      return { claim: c.id, condition: c.seenEnough!, seen: ms.length > 0, moments: ms };
    });
}

// Plan 021, unit OX7: the Inquiry section for any simulation, with its curriculum's page -> activity map and approved
// question words when it has them (contracts curriculum.ts `CurriculumQuestions`); without them each page is its own
// group and an activity's question is shown by its id.
function inquiryOfRecord(entries: readonly EvidenceEntry[], sim: DashboardSim, runs: readonly { run: number; page: string | null; endedSeq: number }[]): InquiryView {
  const q = curriculumOf(sim)?.questions;
  return inquiryView(entries, {
    activityOf: (p) => q?.pages[p] ?? p,
    questionWords: (a) => q?.rows.find((r) => r.activity === a)?.text ?? null,
    runs,
  });
}

// Plan 025, unit RD1: the claims the Inquiry section lists (under a question, a sub-question, or attached to nothing).
function inquiryClaimIds(iq: InquiryView): Set<string> {
  return new Set([
    ...iq.questions.flatMap((q) => [...q.claims, ...q.subQuestions.flatMap((s) => s.claims)]),
    ...iq.unattached,
  ].map((c) => c.claim));
}

export function buildDashboard(rawEntries: readonly EvidenceEntry[], sim: DashboardSim, rs: CtRuleSet, now: number): DashboardView {
  const entries = rawEntries.map(upgradeEntry);
  const live = runLive(entries, sim, rs);
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const items = live.items.map((i) => itemView(i, bySeq));
  const runs = genericRuns(entries, { key: sim, runLifecycle: LIFECYCLES[sim] } as unknown as InspectedSim);
  const problems: string[] = [];
  if (live.problem !== null) problems.push(live.problem);
  for (const p of live.pages) if (p.extractProblem !== null) problems.push(`the extractor failed on page ${p.page}: ${p.extractProblem}`);
  const sessions = entries.flatMap((e) => (e.kind === "session" ? [e.sessionId] : []));
  // Plan 028, unit SB: an Evolution Readiness item the rules do not weigh (pipeline.ts `erWeighable`) is not listed under
  // an indicator (it bears on none for this simulation yet); the page lists it in its own section (view.ts).
  const frameworks = frameworkViews(sim === ER_SIM ? { ...live, items: live.items.filter(erWeighable) } : live, rs, items);
  const ct = FRAMEWORKS.find((f) => f.hasLevels)!;
  const runCores = runs.runs.map((r) => r.core);
  const inquiry = inquiryOfRecord(entries, sim, runCores.map((c) => ({ run: c.run, page: c.rung, endedSeq: c.endedSeq })));
  const needsModel = rs.notRuled
    .filter((n) => /\bwords\b/i.test(n.reason))
    .map((n) => ({ indicator: n.indicator, name: (ct.indicators as readonly { id: string; name: string }[]).find((i) => i.id === n.indicator)?.name ?? "", levels: n.levels, reason: n.reason }));
  return {
    sim,
    empty: entries.length === 0,
    header: {
      entries: entries.length,
      sessions,
      pages: live.pages.map((p) => p.page),
      firstAt: entries[0]?.at ?? null,
      lastAt: entries.at(-1)?.at ?? null,
      completedRuns: runs.runs.length,
      runOpen: runs.inProgress,
      runsCutShort: runs.abandoned.length,
      ruleSet: { id: rs.id, version: rs.version, status: rs.status, words: ruleSetWords(rs.status, rs.approved) },
      learner: DASHBOARD_LEARNER,
    },
    pages: live.pages.map((p) => ({
      page: p.page,
      offered: p.offer !== null,
      note: p.offerProblem !== null ? `${p.offerProblem}: items are shown, but this page is not rated and its chances are not known` : null,
      items: p.items.length,
    })),
    frameworks,
    needsModel,
    policy: sim === "wildfire-model" && entries.length > 0 ? policyOf(entries, now) : null,
    moves: movesOf(entries),
    movesNote:
      sim === "flooding-model"
        ? MEMORY_ONLY_NOTE
        : sim === ER_SIM
          ? EVO_MOVES_NOTE
          : "The causal policy's evaluation above is recomputed from the record by the inspector's own functions (fired keys rebuilt from the record, as after a reload). Below: every move Hazbot made or had refused, as the record holds it.",
    linked: items.filter((i) => i.descriptor === LINKED_PIECE_DESCRIPTOR),
    recorded: items.filter((i) => recordedDescriptorById(i.descriptor) !== undefined),
    draft: items.flatMap((i) => {
      const d = draftDescriptorById(i.descriptor);
      return d === undefined ? [] : [{ item: i, proposed: d.proposed.map((b) => b.indicator) }];
    }),
    claims: sim === "flooding-model" ? claimsOf(entries, live.pages.map((p) => p.page), problems) : null,
    inquiry,
    // Plan 028, unit SB (was `isWeighed(sim) ? null : evoView(...)`): Evolution Readiness keeps its own view, now weighed.
    evo: sim === ER_SIM ? evoView(entries, live, problems) : null,
    storyboard: storyboardView(entries, {
      runs: runCores,
      items: items.map((i) => ({ id: i.id, seqs: i.seqs.map((s) => s.seq), statement: i.statement })),
      inquiryClaims: inquiryClaimIds(inquiry),
    }),
    problems,
  };
}
