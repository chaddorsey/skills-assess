// Plan 033, unit G3 (docs/completion/033-G3.md): local detection. Pure functions from a frozen reading
// (guidance/read.ts Investigation) to what each ENABLED practice rule of the catalog makes of it: an opportunity (a
// supported reading that the practice could advance the student's own goal), or the reason there is none. Four rules
// detect: `inspect` and `isolate` (Wildfire), `cite` and `synthesize` (Flood). The other six are specifications in the
// catalog (enabled false) and detect nothing.
//
// This is the LOCAL teaching judgement. It is not a gate on the partner route: a boundary the local rules find
// nothing in is still offered to a partner that owns the decision (guidance/selection.ts).
//
// Nothing here reads a clock, the journal or a learner's words, and nothing is written.
import type { WaitReason } from "@hazbot/contracts";
import { alias } from "./alias";
import { GUIDANCE_CATALOG } from "./catalog";
import type { ClaimRead, Investigation, RunRead } from "./read";

export type RuleId = "inspect" | "isolate" | "cite" | "synthesize";

export interface Finding {
  readonly kind: "opportunity";
  readonly rule: RuleId;
  readonly binding: string;
  readonly shape: string;
  // What it is about, as a code: "run:<endedSeq>", "runs:<a>+<b>", "claim:<id>@<versionSeq>", "story:<claim>@<versionSeq>".
  readonly focus: string;
  // The native seqs it rests on, all within the reading's prefix.
  readonly basis: readonly number[];
  readonly confidence: "confirmed" | "plausible";
  // Another reading of the same facts that would make silence right, by code.
  readonly competing: string | null;
  // The relevant state only: unrelated activity does not change it, so the same state is one opportunity.
  readonly progressKey: string;
  readonly missing: readonly string[];
}
export interface NoFinding {
  readonly kind: "none";
  readonly rule: RuleId;
  readonly reason: WaitReason;
}
export type Detection = Finding | NoFinding;

const none = (rule: RuleId, reason: WaitReason): NoFinding => ({ kind: "none", rule, reason });
const bindingOf = (rule: RuleId, sim: string): { id: string; shape: string } | null => {
  const b = GUIDANCE_CATALOG.bindings.bindings.find((x) => x.rule === rule && x.sim === sim);
  return b ? { id: b.id, shape: b.shape } : null;
};
export const enabledRules = (sim: string): RuleId[] =>
  GUIDANCE_CATALOG.bindings.rules.filter((r) => r.enabled && GUIDANCE_CATALOG.bindings.bindings.some((b) => b.rule === r.id && b.sim === sim)).map((r) => r.id as RuleId);

const lastComplete = (inv: Investigation): RunRead | null => inv.runs.filter((r) => r.complete).at(-1) ?? null;

// inspect · run review: a completed interpretable contrast, a graph available, no student inspection of it.
function inspect(inv: Investigation, b: { id: string; shape: string }): Detection {
  const run = lastComplete(inv);
  if (run === null || inv.boundary.kind !== "run-end") return none("inspect", "no-opportunity");
  if (inv.goal.status !== "confirmed" || inv.goal.focal === null) return none("inspect", "goal-uncertain");
  if (!inv.capabilities.graph || !inv.capabilities.graphTelemetry) return none("inspect", "missing-evidence");
  const contrast = run.zones;
  if (contrast === null || contrast.unknown.includes(inv.goal.focal)) return none("inspect", "missing-evidence");
  // Aligned: the run's own contrast is in the factor under study.
  if (!contrast.changed.includes(inv.goal.focal)) return none("inspect", "no-opportunity");
  if (inv.graph.studentInspected) return none("inspect", "already-inspected");
  if (inv.replayOpenedSeq !== null || inv.ui.alternativeView !== null) return none("inspect", "alternative-representation");
  return {
    kind: "opportunity",
    rule: "inspect",
    binding: b.id,
    shape: b.shape,
    focus: `run:${run.endedSeq}`,
    basis: [run.startedSeq, run.endedSeq!],
    confidence: contrast.changed.length === 1 ? "confirmed" : "plausible",
    competing: inv.graph.systemRevealed ? "graph-revealed-by-support" : "result-may-have-been-read-on-the-map",
    progressKey: `inspect/run:${run.endedSeq}/${inv.goal.focal}`,
    missing: [],
  };
}

// isolate · run review: the focal factor and a second relevant factor changed between the last two completed runs.
function isolate(inv: Investigation, b: { id: string; shape: string }): Detection {
  const done = inv.runs.filter((r) => r.complete);
  const [a, z] = [done.at(-2), done.at(-1)];
  if (!a || !z || inv.boundary.kind !== "run-end") return none("isolate", "no-opportunity");
  if (inv.goal.status !== "confirmed") return none("isolate", "goal-uncertain");
  if (inv.goal.kind === "optimization") return none("isolate", "goal-optimization");
  if (inv.goal.kind !== "causal" || inv.goal.focal === null) return none("isolate", "goal-uncertain");
  if (a.settings === null || z.settings === null) return none("isolate", "missing-evidence");
  const keys = [...new Set([...Object.keys(a.settings), ...Object.keys(z.settings)])].sort();
  // A setting one run has and the other lacks is unknown, not "unchanged".
  if (keys.some((k) => !(k in a.settings!) || !(k in z.settings!))) return none("isolate", "missing-evidence");
  const changed = keys.filter((k) => a.settings![k] !== z.settings![k]);
  const factors = [...new Set(changed.map((k) => factorKey(k)))];
  if (!factors.includes(inv.goal.focal) || factors.length < 2) return none("isolate", "no-opportunity");
  return {
    kind: "opportunity",
    rule: "isolate",
    binding: b.id,
    shape: b.shape,
    focus: `runs:${a.endedSeq}+${z.endedSeq}`,
    basis: [a.startedSeq, a.endedSeq!, z.startedSeq, z.endedSeq!],
    confidence: "plausible",
    competing: "interaction-tested-on-purpose",
    progressKey: `isolate/runs:${a.endedSeq}+${z.endedSeq}/${inv.goal.focal}/${factors.join("+")}`,
    missing: [],
  };
}
// "zone2.drought" -> "drought", "wind.speed" -> "wind" (as adapters/wildfire.ts factorOf; flat keys otherwise).
const factorKey = (k: string): string => (k.startsWith("wind.") ? "wind" : k.includes(".") ? k.split(".")[1]! : k);

const committed = (inv: Investigation): ClaimRead | null => inv.claims.filter((c) => c.committed).at(-1) ?? null;
const cites = (c: ClaimRead): boolean => c.citedRuns.length + c.citedItems.length > 0;

// The story's claim frames, and what else is on the paper (not the drawer).
const storyOf = (inv: Investigation) => {
  const frames = inv.story?.frames ?? [];
  return { claimFrames: frames.filter((f) => f.kind === "claim"), runItems: [...new Set(frames.filter((f) => f.kind === "run" || f.kind === "artifact").flatMap((f) => f.items))] };
};

// cite · committed claim review: an asserted claim, a relevant saved result, no current citation.
function cite(inv: Investigation, b: { id: string; shape: string }): Detection {
  if (inv.boundary.kind !== "claim-commit" && inv.boundary.kind !== "story-review") return none("cite", "no-opportunity");
  const claim = committed(inv);
  if (claim === null) return none("cite", "no-claim");
  const story = storyOf(inv);
  const frame = story.claimFrames.find((f) => f.claim === claim.id) ?? null;
  // At a story review, a claim that sits only in the drawer shows nothing about citing: the student has chosen no frame.
  if (inv.boundary.kind === "story-review" && frame === null) return none("cite", inv.story && inv.story.drawer.some((d) => d.kind === "claim" && d.ref === claim.id) ? "drawer-only" : "no-opportunity");
  if (cites(claim) || (frame !== null && frame.items.length > 0)) return none("cite", "no-opportunity");
  if (!inv.capabilities.savedRuns) return none("cite", "missing-evidence");
  if (inv.shelf.length === 0) return none("cite", "missing-evidence");
  return {
    kind: "opportunity",
    rule: "cite",
    binding: b.id,
    shape: b.shape,
    focus: `claim:${claim.id}@${claim.versionSeq}`,
    basis: [claim.versionSeq, ...inv.shelf.map((s) => s.startedSeq)].sort((x, y) => x - y),
    confidence: "plausible",
    competing: "evidence-is-being-gathered",
    progressKey: `cite/claim:${claim.id}@${claim.versionSeq}/shelf:${inv.shelf.length}`,
    missing: [],
  };
}

// synthesize · storyboard review: a linked claim and two selected frames whose runs differ.
function synthesize(inv: Investigation, b: { id: string; shape: string }): Detection {
  if (inv.boundary.kind !== "story-review") return none("synthesize", "no-opportunity");
  if (!inv.capabilities.storyboard || inv.story === null) return none("synthesize", "missing-evidence");
  const claim = committed(inv);
  if (claim === null) return none("synthesize", "no-claim");
  const story = storyOf(inv);
  const frame = story.claimFrames.find((f) => f.claim === claim.id) ?? null;
  if (frame === null) return none("synthesize", inv.story.drawer.length > 0 ? "drawer-only" : "no-opportunity");
  // Linked: the claim frame has selected at least one run. Without a link there is nothing to reconcile yet (cite first).
  if (frame.items.length === 0) return none("synthesize", "no-opportunity");
  const items = [...new Set([...frame.items, ...story.runItems])];
  if (items.length < 2) return none("synthesize", "no-opportunity");
  // Each frame's run must be readable in the prefix to say the frames contrast.
  const runs = items.map((item) => inv.runs.find((r) => r.startedSeq === inv.shelf.find((s) => s.item === item)?.startedSeq) ?? null);
  if (runs.some((r) => r === null || r.settings === null)) return none("synthesize", "missing-evidence");
  const distinct = new Set(runs.map((r) => JSON.stringify(Object.entries(r!.settings!).sort())));
  return {
    kind: "opportunity",
    rule: "synthesize",
    binding: b.id,
    shape: b.shape,
    focus: `story:${claim.id}@${claim.versionSeq}`,
    basis: [claim.versionSeq, ...runs.map((r) => r!.startedSeq), inv.story.lastOpSeq].sort((x, y) => x - y),
    // Runs with the same settings may still differ in outcome; that is not read here.
    confidence: distinct.size > 1 ? "confirmed" : "plausible",
    competing: "frames-are-a-record-not-yet-an-argument",
    progressKey: `synthesize/claim:${claim.id}@${claim.versionSeq}/frames:${alias("f", [...items].sort().join("+"))}`,
    missing: [],
  };
}

const DETECTORS: Record<RuleId, (inv: Investigation, b: { id: string; shape: string }) => Detection> = { inspect, isolate, cite, synthesize };

// What each enabled rule bound to this simulation makes of the reading, in catalog order.
export function detect(inv: Investigation): Detection[] {
  return enabledRules(inv.sim).map((rule) => {
    const b = bindingOf(rule, inv.sim);
    return b ? DETECTORS[rule](inv, b) : none(rule, "no-opportunity");
  });
}
export const findings = (inv: Investigation): Finding[] => detect(inv).filter((d): d is Finding => d.kind === "opportunity");

// The identity of an opportunity: one relevant state is one opportunity, however often the page rerenders or saves.
export const opportunityKey = (generation: string, visit: string, goalRevision: string, f: Pick<Finding, "rule" | "focus" | "progressKey">): string =>
  [generation, visit, goalRevision, f.rule, f.focus, f.progressKey].join("|");

// Why an opportunity found earlier no longer stands on a later reading, or null while it does. A cancel code: pending
// advice is withdrawn, never re-aimed.
export function invalidation(earlier: Finding, now: Investigation): `cancel:${"new-run" | "claim-revised" | "evidence-detached" | "editing" | "student-acted" | "goal-revised" | "target-removed"}` | null {
  if (now.ui.editing) return "cancel:editing";
  if (earlier.rule === "inspect" || earlier.rule === "isolate") {
    // The run the finding was about is the last number of its focus ("run:<endedSeq>", "runs:<a>+<b>").
    const about = Number(/(\d+)$/.exec(earlier.focus)?.[1]);
    const latest = now.runs.filter((r) => r.complete).at(-1)?.endedSeq ?? null;
    if (now.runOpen || latest !== about) return "cancel:new-run";
  }
  const still = findings(now).find((f) => f.rule === earlier.rule);
  if (still && still.progressKey === earlier.progressKey) return null;
  // inspect: the student looked for themselves (the graph, or the result another way), or the purpose changed.
  if (earlier.rule === "inspect") return now.graph.studentInspected || now.replayOpenedSeq !== null || now.ui.alternativeView !== null ? "cancel:student-acted" : "cancel:goal-revised";
  if (earlier.rule === "isolate") return "cancel:goal-revised";
  // cite, synthesize: what changed under the claim.
  const m = /claim:([^@|]+)@(\d+)/.exec(earlier.progressKey);
  const claim = m ? now.claims.find((c) => c.id === m[1]) : undefined;
  if (!claim || claim.removed) return "cancel:target-removed";
  if (String(claim.versionSeq) !== m![2]) return "cancel:claim-revised";
  if (earlier.rule === "cite") return "cancel:student-acted";
  return "cancel:evidence-detached";
}
