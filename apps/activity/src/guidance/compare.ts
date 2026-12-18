// Plan 033, unit F1 (docs/completion/033-F1.md): the same frozen prefix, seen three ways. LOCAL FULL is the local
// selector on the complete native history. LOCAL COMPACT is the SAME selector on only what a compact projection
// kept, so a difference between those two is information loss, not a difference in teaching. PARTNER COMPACT is the
// recorded partner's outcome on the compact evidence. Read together they separate the effect of compression from the
// effect of who reasons (Plan 033 "Equivalent moves and information", step 4).
//
// A route that cannot represent a boundary is reported as unsupported, never as a decision to stay quiet.
import type { EvidenceEntry } from "@hazbot/contracts";
import { floodReading } from "./adapters/flood";
import { wildfireReading } from "./adapters/wildfire";
import { apWindow, lossOf, normalize, scopedWindow, utf8Bytes, type Kept, type LossReport } from "./compact";
import { createCoordinator } from "./coordinator";
import { createMemorySink } from "./journal";
import { projectContext, type ProjectionLoss } from "./partner/project";
import type { ApAssignment } from "./partner/types";
import { readInvestigation } from "./read";
import { replayFixture, sessionFor, type RecordedOutcomes, type ReplayFixture } from "./replay";
import { INTERACTION_SCHEMA } from "@hazbot/contracts";

// An invented assignment for replay. It names no real catalog, lesson or release.
export const SYNTHETIC_ASSIGNMENT: ApAssignment = {
  catalog_version: "synthetic-catalog-1",
  policy_ref: "synthetic-policy-1",
  sequence_id: "synthetic-sequence",
  activity_id: "synthetic-activity",
  page_id: "synthetic-page",
  content_sha256: "0000000000000000000000000000000000000000000000000000000000000000",
  task_id: "synthetic-task",
  task_prompt: "SYNTHETIC TASK PROMPT (authored words would go here).",
  lesson_id: "synthetic-lesson",
  model_url: "https://example.invalid/synthetic-model",
  interactive_id: "synthetic-interactive",
};

export interface Comparison {
  readonly fixture: string;
  readonly step: string;
  readonly sourceEvents: number;
  readonly sourceBytes: number;
  readonly localFull: string;
  readonly localCompactAp: string;
  readonly localCompactScoped: string;
  readonly partnerCompact: string;
  readonly loss: { readonly ap: LossReport; readonly scoped: LossReport; readonly projection: ProjectionLoss | null };
}

// The prefix as a compact projection leaves it: a simulation event survives only if the projection kept it.
function reduced(prefix: readonly EvidenceEntry[], page: string, kept: readonly Kept[]): EvidenceEntry[] {
  const survive = new Set(kept.map((k) => k.seq));
  return prefix.filter((e) => e.kind !== "student-event" || e.rung !== page || survive.has(e.seq));
}

export function compareFixture(f: ReplayFixture, recorded: RecordedOutcomes | null): Comparison {
  const step = f.steps.find((s) => s.phase === "decide")!;
  const prefix = f.entries.filter((e) => e.seq <= step.throughSeq);
  const adapter = f.sim === "wildfire-model" ? wildfireReading : floodReading;
  const obs = normalize(prefix, f.page);
  const ap = apWindow(obs);
  const scoped = scopedWindow(obs);
  const localOn = (entries: readonly EvidenceEntry[]): string => {
    const session = sessionFor("local");
    const sink = createMemorySink({ schema: INTERACTION_SCHEMA, generation: "gen-compare", visit: "visit-1", build: "compare", sim: f.sim, task: f.page, session, clock: "fake", observation: { renderCallbacks: "none" } });
    return createCoordinator({ sink, session, adapter, page: f.page, capabilities: f.capabilities }).decide({ prefix: entries, ui: step.ui, goal: step.goal, elapsedMs: 0 }).code;
  };
  const inv = readInvestigation(prefix, { page: f.page, adapter, ui: step.ui, capabilities: f.capabilities, ...(step.goal ? { goal: step.goal } : {}) });
  const projection = projectContext({ inv, events: scoped, assignment: SYNTHETIC_ASSIGNMENT, visit: "visit-1", epoch: "epoch-1", fromRevision: 0, turn: 1, opportunityId: `opportunity-${step.throughSeq}`, t0: prefix[0]?.at ?? 0, targets: ["graph-tab", "setup-button"], operations: ["highlight", "focus", "tour"], flags: { learnerRequestActive: false, typing: step.ui.editing, guidanceActive: false }, capture: "synthetic" });
  const outcome = recorded?.outcomes[step.label];
  return {
    fixture: f.id,
    step: step.label,
    sourceEvents: obs.length,
    sourceBytes: utf8Bytes(obs),
    localFull: replayFixture({ ...f, mode: "local", partner: null, steps: [step] }).steps[0]!.code,
    localCompactAp: localOn(reduced(prefix, f.page, ap)),
    localCompactScoped: localOn(reduced(prefix, f.page, scoped)),
    partnerCompact: !projection.ok ? `unsupported:${projection.unsupported}` : outcome ? `partner:${outcome === "no-reply" ? "no-reply" : outcome}` : "no-recorded-partner",
    loss: { ap: lossOf("ap-window", obs, ap), scoped: lossOf("hazbot-scoped", obs, scoped), projection: projection.ok ? projection.loss : null },
  };
}

export function renderComparison(c: Comparison): string {
  const row = (name: string, l: LossReport) => `  ${name.padEnd(22)} ${String(l.kept).padStart(4)} of ${String(l.source).padStart(3)} events   replaced ${String(l.replaced).padStart(3)}   run completions ${l.runCompletionsKept} of ${l.runCompletionsSource}`;
  const p = c.loss.projection;
  return (
    [
      `FIXTURE  ${c.fixture}   (step ${c.step})`,
      "",
      "DECISIONS on the same frozen prefix",
      `  local, full history            ${c.localFull}`,
      `  local, AP-style 3 s window     ${c.localCompactAp}`,
      `  local, Hazbot scoped profile   ${c.localCompactScoped}`,
      `  partner, compact (recorded)    ${c.partnerCompact}`,
      "",
      `LOSS  (source: ${c.sourceEvents} simulation events, ${c.sourceBytes} UTF-8 bytes)`,
      row("AP-style 3 s window", c.loss.ap),
      row("Hazbot scoped profile", c.loss.scoped),
      p
        ? `  partner packet         ${p.bytes} UTF-8 bytes; events folded to fit ${p.eventsFolded}; snapshot fields dropped ${p.snapshotFieldsDropped.length}${p.snapshotFieldsDropped.length ? ` (${p.snapshotFieldsDropped.join(", ")})` : ""}; unknown facts ${p.unknownFacts.length}${p.unknownFacts.length ? ` (${p.unknownFacts.join(", ")})` : ""}`
        : "  partner packet         not built (the boundary is not one the partner contract carries)",
      "",
      c.localFull === c.localCompactAp ? "A window of this kind loses nothing the local decision needs here." : "The AP-style window changes the LOCAL decision: that difference is information loss, not a difference in teaching.",
    ].join("\n") + "\n"
  );
}
