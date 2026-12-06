// Test helper (plan 018, unit R1): synthetic flood records with the stance
// surface's entries (statement posings and answers, uncited answers, "Why?"
// replies; units I1 and I2), written through the app's own evidence record so
// that every statement and rationale is checked as the page's would be. Runs
// are flood stream events replayed through flood's lifecycle, as
// fixtures.testkit.ts does. The clock is a counter: the same bytes every time.
// Synthetic only: every reply's text is invented here.
import { readFileSync } from "node:fs";
import type { EvidenceEntry, NoEvidenceReason, StreamEvent } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { floodRunLifecycle } from "../run-lifecycle";

export interface RunSetup {
  readonly rain?: string;
  readonly storm?: number;
  readonly water?: string;
  readonly period?: string;
}

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = (s: RunSetup): StreamEvent =>
  ev("SimulationStarted", {
    rainIntensity: s.rain ?? "medium",
    stormDuration: s.storm ?? 3,
    startingWaterLevel: s.water ?? "medium",
    simulationLength: 14,
    presetName: s.period ?? "present",
    activeTimePeriod: s.period ?? "present",
    levees: [],
  });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

export interface StanceRecordBuilder {
  readonly record: EvidenceRecord;
  // A run to its natural end, then Restart. Returns [Start seq, End seq].
  run(s?: RunSetup): readonly [number, number];
  // A run restarted before its end (no completed run). Returns its Start seq.
  cutRun(s?: RunSetup): number;
  pose(statementId: string): number;
  // An answer to the posing at `posedSeq`. Agree or disagree cites `runs`, or
  // carries `noEvidence` (unit I1's uncited answer) when it is given.
  answer(posedSeq: number, response: "agree" | "disagree" | "wonder", o?: { runs?: readonly number[]; noEvidence?: NoEvidenceReason }): number;
  // A "Why?" reply (unit I1's rationale entry) to the stance at `stanceSeq`.
  why(stanceSeq: number, text: string, previousSeq?: number): number;
  entries(): EvidenceEntry[];
}

export function stanceRecord(page: string, sessionId = "synthetic-flood-r1"): StanceRecordBuilder {
  let t = 1796200000000;
  const record = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId, runLifecycle: floodRunLifecycle });
  record.setRung(page);
  const statementOf = new Map<number, string>();
  const versionOf = new Map<number, number>();
  const last = () => record.entries()[record.entries().length - 1]!.seq;
  return {
    record,
    run(s = {}) {
      const start = record.appendStreamEvent(started(s))!.seq;
      const end = record.appendStreamEvent(ended)!.seq;
      record.appendStreamEvent(ev("SimulationRestarted"));
      return [start, end] as const;
    },
    cutRun(s = {}) {
      const start = record.appendStreamEvent(started(s))!.seq;
      record.appendStreamEvent(ev("SimulationEnded", { reason: "SimulationRestarted", outcome: {} }));
      record.appendStreamEvent(ev("SimulationRestarted"));
      return start;
    },
    pose(statementId) {
      record.append({ kind: "statement", statementId, presenter: "activity", words: "w", response: null, supportSeq: null } as never);
      statementOf.set(last(), statementId);
      return last();
    },
    answer(posedSeq, response, o = {}) {
      const statementId = statementOf.get(posedSeq)!;
      const base = { kind: "statement", statementId, posedSeq, response, prediction: null, assistance: "prompted-content", supportSeq: null };
      const draft =
        response === "wonder"
          ? { ...base, evidence: [], prediction: { text: "invented", frame: null } }
          : o.noEvidence !== undefined
            ? { ...base, evidence: [], noEvidence: o.noEvidence }
            : { ...base, evidence: (o.runs ?? []).map((run) => ({ kind: "run", run })) };
      record.append(draft as never);
      return last();
    },
    why(stanceSeq, text, previousSeq) {
      const version = previousSeq === undefined ? 1 : versionOf.get(previousSeq)! + 1;
      record.append({
        kind: "rationale",
        stanceSeq,
        question: "Why?",
        text,
        version,
        previousSeq: previousSeq ?? null,
        assistance: "prompted-neutral",
        supportSeq: null,
      } as never);
      versionOf.set(last(), version);
      return last();
    },
    entries: () => [...record.entries()],
  };
}

const FIXTURES = new URL("../../../../../../fixtures/claims-map/", import.meta.url);

// fixtures/claims-map/tiers-a2p1.entries.json (unit F3) and
// stance-uncited-synthetic.jsonl (unit I1), as entries.
export function tiersA2p1Entries(): EvidenceEntry[] {
  return JSON.parse(readFileSync(new URL("tiers-a2p1.entries.json", FIXTURES), "utf8")) as EvidenceEntry[];
}
export function stanceUncitedEntries(): EvidenceEntry[] {
  return readFileSync(new URL("stance-uncited-synthetic.jsonl", FIXTURES), "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as EvidenceEntry);
}
