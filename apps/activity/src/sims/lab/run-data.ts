// The Lab water model's run data (plan 016, unit L1; section 6b.3, S5 `runData`; contracts `SimRunData`, K5).
//
// Setup is the payload of the `StartedModel` that opened the span (INVENTORY.md section 4): `rainProbability` (0 to 1,
// the rain slider) on both pages, and `template` (the Starting Water Level's file) on a2p5 only; a3p2's is null. A
// value missing from the payload is null, never a made-up default.
//
// Outcome: none at L1. The span's closing entry (`ReloadedModel`) carries the values the NEXT model will get, not what
// this one showed; what a span showed is read from the model's state by the facts member (plan 016 L4), not here.
//
// The inspector's generic Runs tab shows `format`'s lines (internal; not student-facing words).

import type { SimRunCore, SimRunData, SimRunLine } from "@hazbot/contracts";

export interface LabSetup {
  readonly rainProbability: number | null;
  readonly template: string | null;
}

export type LabOutcome = null;

export interface LabRunRecord extends SimRunCore {
  readonly setup: LabSetup;
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

function readSetup(startData: unknown): LabSetup {
  const d = obj(startData);
  return {
    rainProbability: typeof d.rainProbability === "number" && Number.isFinite(d.rainProbability) ? d.rainProbability : null,
    template: typeof d.template === "string" ? d.template : null,
  };
}

// Fixed key order, 2-space indent, trailing newline.
export function labRunsToJson(runs: readonly LabRunRecord[]): string {
  const ordered = runs.map((r) => ({
    run: r.run,
    rung: r.rung,
    startedSeq: r.startedSeq,
    endedSeq: r.endedSeq,
    setup: { rainProbability: r.setup.rainProbability, template: r.setup.template },
    supports: r.supports.map((s) => ({ seq: s.seq, source: s.source, type: s.type })),
  }));
  return JSON.stringify(ordered, null, 2) + "\n";
}

function format(r: LabRunRecord): readonly SimRunLine[] {
  return [
    { label: "rainProbability", value: r.setup.rainProbability === null ? "?" : String(r.setup.rainProbability) },
    { label: "template", value: r.setup.template ?? "none" },
    { label: "span", value: `seq ${r.startedSeq} to ${r.endedSeq}` },
  ];
}

export const labRunData: SimRunData<LabSetup, LabOutcome, LabRunRecord> = {
  readSetup,
  readOutcome: () => null,
  record: (core, setup) => ({
    run: core.run,
    rung: core.rung,
    startedSeq: core.startedSeq,
    endedSeq: core.endedSeq,
    setup,
    supports: core.supports,
  }),
  serialise: labRunsToJson,
  format,
};
