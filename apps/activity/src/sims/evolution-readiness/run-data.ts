// The Evolution Readiness run data (plan 022, unit ER3; K11; contracts `SimRunData`).
//
// Setup: what the `ModelStarted` that opened the run carries. The shell logs it with no data (K8: `ModelStarted` is
// `{}`), so the setup is empty: what a run did is state, read through the shell's hook (`window.hazbotRun.modelState()`,
// K10; sim-host's `readErState`), and the facts fold over it is the parallel session's (plan 022 section 6).
// Outcome: how the run ended, from its closing entry: `ModelStopped {by: "model"}` is "model" (the model stopped
// itself), `ModelReset` is "reset". Anything else (never seen: the lifecycle completes only on those two) is null.
//
// The inspector's generic Runs tab shows `format`'s lines (internal; not student-facing words).

import type { SimRunCore, SimRunData, SimRunLine } from "@hazbot/contracts";

export type ErSetup = Record<string, never>;

export interface ErOutcome {
  readonly endedBy: "model" | "reset" | null;
}

export interface ErRunRecord extends SimRunCore {
  readonly setup: ErSetup;
  readonly outcome: ErOutcome;
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

function readOutcome(endData: unknown): ErOutcome {
  const d = obj(endData);
  if (d.by === "model") return { endedBy: "model" };
  // ModelReset's data is {} (K8); a ModelStopped carries `by`.
  if (endData !== null && typeof endData === "object" && !("by" in d)) return { endedBy: "reset" };
  return { endedBy: null };
}

// Fixed key order, 2-space indent, trailing newline.
export function erRunsToJson(runs: readonly ErRunRecord[]): string {
  const ordered = runs.map((r) => ({
    run: r.run,
    rung: r.rung,
    startedSeq: r.startedSeq,
    endedSeq: r.endedSeq,
    setup: {},
    outcome: { endedBy: r.outcome.endedBy },
    supports: r.supports.map((s) => ({ seq: s.seq, source: s.source, type: s.type })),
  }));
  return JSON.stringify(ordered, null, 2) + "\n";
}

function format(r: ErRunRecord): readonly SimRunLine[] {
  return [
    { label: "endedBy", value: r.outcome.endedBy ?? "?" },
    { label: "span", value: `seq ${r.startedSeq} to ${r.endedSeq}` },
  ];
}

export const erRunData: SimRunData<ErSetup, ErOutcome, ErRunRecord> = {
  readSetup: () => ({}),
  readOutcome,
  record: (core, setup, outcome) => ({
    run: core.run,
    rung: core.rung,
    startedSeq: core.startedSeq,
    endedSeq: core.endedSeq,
    setup,
    outcome,
    supports: core.supports,
  }),
  serialise: erRunsToJson,
  format,
};
