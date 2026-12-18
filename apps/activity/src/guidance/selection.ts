// Plan 033, unit G4: the hard checks every decision maker is under, and the LOCAL selector.
//
// HARD CHECKS (`hardChecks`) are the same whoever decides: the student's quiet setting, a busy page, an inactive tab,
// a run in progress, the visit's allowance, the quiet interval after recent support, and a target already decided on.
// They are about consent, attention and feasibility. They are NOT a teaching judgement, and they are the only local
// thing a partner-owned boundary must pass.
//
// THE LOCAL SELECTOR (`selectLocal`) is the local teaching judgement: it reads the detections, prefers the least
// assistance among the moves it can express, and returns `pick:<move>` or `wait:<reason>`. Silence is its normal
// answer. It never escalates on its own: an ignored cue, a timeout or stillness raise nothing.
import type { DecisionCode, GuidanceSession, WaitReason } from "@hazbot/contracts";
import { offerFor, type Offer } from "./capabilities";
import type { History } from "./history";
import type { Detection, Finding } from "./opportunities";
import type { Investigation } from "./read";

// The least time between two supports from participating sources (the native ENGINE_BUDGET.minQuietIntervalMs; a
// longer native hold still wins, because the native host checks its own).
export const QUIET_INTERVAL_MS = 20_000;

export interface HardCheck {
  readonly eligible: boolean;
  readonly exclusions: readonly string[];
  readonly wait: WaitReason | null;
  readonly budgetLeft: number;
}

export function hardChecks(inv: Investigation, history: History, session: Pick<GuidanceSession, "allowancePerVisit" | "mode">, nowElapsedMs: number, finding: Pick<Finding, "progressKey"> | null): HardCheck {
  const exclusions: string[] = [];
  let wait: WaitReason | null = null;
  const note = (code: string, reason: WaitReason) => {
    exclusions.push(code);
    wait ??= reason;
  };
  if (inv.ui.quiet) note("student-quiet", "quiet");
  if (!inv.ui.foreground) note("background-tab", "busy");
  for (const b of inv.ui.busy) note(`busy-${b}`, "busy");
  if (inv.ui.editing) note("editing", "busy");
  if (inv.runOpen) note("run-in-progress", "busy");
  // A shadow session spends nothing, so its hypothetical decisions are not limited by an allowance of zero.
  const allowance = session.mode === "shadow" ? Number.MAX_SAFE_INTEGER : session.allowancePerVisit;
  const budgetLeft = Math.max(0, allowance - history.accepted);
  if (budgetLeft === 0) note("allowance-spent", "budget");
  if (history.lastSupport !== null && nowElapsedMs - history.lastSupport.elapsedMs < QUIET_INTERVAL_MS) note("quiet-interval", "busy");
  if (finding !== null && history.decidedKeys.includes(finding.progressKey)) note("unchanged-target", "unchanged-target");
  return { eligible: exclusions.length === 0, exclusions, wait, budgetLeft: session.mode === "shadow" ? 0 : budgetLeft };
}

export interface LocalDecision {
  readonly code: DecisionCode;
  readonly finding: Finding | null;
  readonly realization: string | null;
  readonly nto: string | null;
  readonly offer: Offer;
  // Findings that lost to the chosen one (recorded, never queued to drain later).
  readonly losing: readonly string[];
}

// The order a focus is preferred in when two rules find something: a missing prerequisite before a later step
// (evidence selection before justification), then the less intrusive move.
const RULE_ORDER = ["cite", "inspect", "isolate", "synthesize"] as const;
// Which reason to give when nothing is found: the most informative one a rule reported.
const REASON_ORDER: readonly WaitReason[] = ["goal-uncertain", "goal-optimization", "missing-evidence", "drawer-only", "no-claim", "already-inspected", "alternative-representation", "no-opportunity"];

export function selectLocal(inv: Investigation, detections: readonly Detection[], check: (finding: Finding | null) => HardCheck): LocalDecision {
  const found = detections.filter((d): d is Finding => d.kind === "opportunity").sort((a, b) => RULE_ORDER.indexOf(a.rule) - RULE_ORDER.indexOf(b.rule));
  const finding = found[0] ?? null;
  const offer = offerFor(finding?.rule ?? null, inv.sim, "local");
  if (finding === null) {
    const reasons = detections.flatMap((d) => (d.kind === "none" ? [d.reason] : []));
    const reason = REASON_ORDER.find((r) => reasons.includes(r)) ?? "no-opportunity";
    // With nothing found the hard checks add nothing: the answer is already silence, and the reason is the teaching one.
    return { code: `wait:${reason}`, finding: null, realization: null, nto: null, offer: { legal: ["wait"], offered: offer.offered.filter((x) => x.move === "wait"), omitted: [] }, losing: [] };
  }
  const losing = found.slice(1).map((f) => f.rule);
  const hard = check(finding);
  if (!hard.eligible) return { code: `wait:${hard.wait!}`, finding, realization: null, nto: null, offer, losing };
  const choice = offer.offered.filter((x) => x.move !== "wait").sort((a, b) => a.assistance - b.assistance || a.move.localeCompare(b.move))[0];
  if (!choice) return { code: "wait:no-opportunity", finding, realization: null, nto: null, offer, losing };
  return { code: `pick:${choice.move}`, finding, realization: choice.realization, nto: choice.nto, offer, losing };
}
