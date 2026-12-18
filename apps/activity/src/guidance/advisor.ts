// Plan 033, unit G4 (docs/completion/033-G4.md): the BOUNDED local advisor comparison. A closed choice among at most
// three already-legal local options, or wait, in the wire shape `guidance.v1`
// (docs/design/guidance-v1/advisor.schema.json). It is a comparison instrument, disconnected from every service:
// nothing here sends anything. Partner traffic is a different interface (guidance/partner/).
//
// The request is an allowlisted projection: short-lived aliases (`o1`, `f1`, `r1`), closed codes and seqs. It carries
// no raw entry, no unreviewed text, no persistent identifier and nothing a learner wrote. The reply names one alias
// or `wait`; the host maps the alias back to a move it already found legal (`menu`), so a reply can never introduce a
// move, a target or words.
import { ADVISOR_WIRE_VERSION } from "@hazbot/contracts";
import { alias } from "./alias";
import { GUIDANCE_CATALOG, GUIDANCE_CATALOG_DIGEST } from "./catalog";
import type { History } from "./history";
import type { Investigation } from "./read";
import type { LocalDecision } from "./selection";

export const ADVISOR_DEADLINE_MS = 1500;
export const ADVISOR_MAX_OPTIONS = 3;

type FactKey = "fair-contrast" | "graph-inspected" | "run-linked" | "claim-asserted" | "comparable-run" | "multiple-changes" | "story-paired";
export interface AdvisorFact { readonly id: string; readonly key: FactKey; readonly value: "yes" | "no" | "unknown"; readonly origin: "event" | "fold"; readonly seqs: readonly number[] }
export interface AdvisorOption { readonly id: string; readonly practice: string; readonly channel: "gesture" | "card" | "sibling"; readonly ceiling: "cue" | "ask"; readonly dialogue: string | null; readonly ct: string; readonly onSuccess: string; readonly facts: readonly string[] }
export interface AdvisorRequest {
  readonly version: typeof ADVISOR_WIRE_VERSION;
  readonly request: string;
  readonly revision: string;
  readonly throughSeq: number;
  readonly expiresInMs: number;
  readonly policy: string;
  readonly catalog: string;
  readonly activity: "wildfire" | "flood";
  readonly moment: "run-review" | "claim-review" | "story-review" | "reflection";
  readonly agenda: { readonly goal: "explore" | "causal" | "design" | "unknown"; readonly origin: "student" | "unknown"; readonly confidence: "confirmed" | "unknown"; readonly alternatives: readonly string[] };
  readonly focus: { readonly question: string | null; readonly claim: string | null; readonly runs: readonly string[]; readonly story: string | null };
  readonly facts: readonly AdvisorFact[];
  readonly history: readonly { readonly practice: string; readonly delivery: "cue" | "ask"; readonly response: "observed" | "unobserved" | "unknown" | "declined"; readonly sameFocus: boolean }[];
  readonly remaining: number;
  readonly options: readonly AdvisorOption[];
  readonly canWait: true;
}
export interface AdvisorPacket {
  readonly request: AdvisorRequest;
  // The host's own map from an option alias to the move it stands for. Never sent.
  readonly menu: ReadonlyMap<string, { readonly move: string; readonly realization: string }>;
  // What the reply must still match when it comes back.
  readonly basis: { readonly throughSeq: number; readonly revision: string; readonly progressKey: string; readonly sentAtMs: number };
}

const ON_SUCCESS: Record<string, string> = { inspect: "graph-opened", isolate: "comparison-made", cite: "evidence-linked", synthesize: "story-revised" };
const MOMENT = { "run-end": "run-review", "claim-commit": "claim-review", "story-review": "story-review", none: "reflection" } as const;

// Null when there is nothing to ask about: no finding, or nothing but wait on offer.
export function buildAdvisorPacket(inv: Investigation, local: LocalDecision, history: History, sentAtMs: number, remaining: number): AdvisorPacket | null {
  const f = local.finding;
  if (f === null) return null;
  const choices = local.offer.offered.filter((x) => x.move !== "wait").slice(0, ADVISOR_MAX_OPTIONS);
  if (choices.length === 0) return null;
  const rule = GUIDANCE_CATALOG.bindings.rules.find((r) => r.id === f.rule)!;
  const facts: AdvisorFact[] = [];
  const fact = (key: FactKey, value: AdvisorFact["value"], seqs: readonly number[], origin: AdvisorFact["origin"] = "fold") => facts.push({ id: `f${facts.length + 1}`, key, value, origin, seqs: seqs.slice(0, 12) });
  if (f.rule === "inspect") {
    fact("fair-contrast", f.confidence === "confirmed" ? "yes" : "unknown", f.basis);
    fact("graph-inspected", inv.capabilities.graphTelemetry ? (inv.graph.studentInspected ? "yes" : "no") : "unknown", inv.graph.seqs, "event");
  } else if (f.rule === "isolate") {
    fact("comparable-run", "yes", f.basis);
    fact("multiple-changes", "yes", f.basis);
  } else if (f.rule === "cite") {
    fact("claim-asserted", "yes", f.basis.slice(0, 1), "event");
    fact("run-linked", "no", f.basis);
  } else {
    fact("claim-asserted", "yes", f.basis.slice(0, 1), "event");
    fact("story-paired", "yes", f.basis);
  }
  const menu = new Map<string, { move: string; realization: string }>();
  const options: AdvisorOption[] = choices.map((c, i) => {
    const id = `o${i + 1}`;
    menu.set(id, { move: c.move, realization: c.realization });
    return { id, practice: f.rule, channel: "gesture", ceiling: "cue", dialogue: c.nto, ct: rule.ct, onSuccess: ON_SUCCESS[f.rule]!, facts: facts.map((x) => x.id) };
  });
  const claim = inv.claims.filter((c) => c.committed).at(-1) ?? null;
  const prior = history.opportunities.filter((o) => o.rule !== null && o.deliveries.length > 0).slice(-5);
  return {
    request: {
      version: ADVISOR_WIRE_VERSION,
      request: alias("req", `${f.progressKey}@${inv.throughSeq}@${sentAtMs}`).replace(/[^A-Za-z0-9_-]/g, "_"),
      revision: inv.ui.revision.replace(/[^A-Za-z0-9_-]/g, "_"),
      throughSeq: inv.throughSeq,
      expiresInMs: ADVISOR_DEADLINE_MS,
      policy: "local_1",
      catalog: `moves_${GUIDANCE_CATALOG_DIGEST}`,
      activity: inv.sim === "wildfire-model" ? "wildfire" : "flood",
      moment: MOMENT[inv.boundary.kind],
      agenda: {
        goal: inv.goal.status !== "confirmed" ? "unknown" : inv.goal.kind === "causal" ? "causal" : inv.goal.kind === "optimization" ? "design" : "explore",
        origin: inv.goal.status === "confirmed" ? "student" : "unknown",
        confidence: inv.goal.status === "confirmed" ? "confirmed" : "unknown",
        alternatives: f.competing ? ["explore"] : [],
      },
      focus: { question: null, claim: claim ? "c1" : null, runs: inv.runs.slice(-6).map((_, i) => `r${i + 1}`), story: inv.story && inv.story.frames.length > 0 ? "b1" : null },
      facts,
      history: prior.map((o) => ({ practice: o.rule!, delivery: "cue", response: o.learner.some((l) => l.relation === "on-target") ? "observed" : o.deliveries.some((d) => d.closure === "declined") ? "declined" : "unknown", sameFocus: o.focus === f.focus })),
      remaining,
      options,
      canWait: true,
    },
    menu,
    basis: { throughSeq: inv.throughSeq, revision: inv.ui.revision, progressKey: f.progressKey, sentAtMs },
  };
}
