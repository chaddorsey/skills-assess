// Test helper (plan 010, C4): small wildfire records written entry by entry,
// with seqs from 1 and a fixed clock, for the descriptor tests.
import type { Actor, AssistanceState, EvidenceEntry, ThinkingFrame } from "@hazbot/contracts";
import { readRecord, type RecordRead } from "@hazbot/reporting";

export interface Zone {
  readonly terrain?: string;
  readonly vegetation?: string;
  readonly drought?: string;
}
export interface RunSpec {
  readonly zones?: readonly Zone[];
  readonly wind?: { readonly speed: number; readonly direction: number };
  // The stamp on the run's Start (default unaided), as the record's assist hook would set it.
  readonly assistance?: AssistanceState;
}

const BASE_ZONE = { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" };

export class WildfireRecordBuilder {
  readonly entries: EvidenceEntry[] = [];
  private at = 1795000000000;
  private runs = 0;

  constructor(
    readonly page = "a2p3",
    readonly sessionId = "synthetic-wildfire",
  ) {
    this.push({ rung: null, kind: "session", sessionId, persisted: false });
    this.push({ kind: "rung", enteredRung: page });
  }

  private push(body: Record<string, unknown>): number {
    const seq = this.entries.length + 1;
    this.at += 1000;
    this.entries.push({ seq, at: this.at, rung: this.page, ...body } as unknown as EvidenceEntry);
    return seq;
  }

  event(name: string, data: unknown = null, actor: Actor = "student", assistance: AssistanceState = "unaided"): number {
    return this.push({ kind: "student-event", name, data, actor, causeSeq: null, assistance, supportSeq: null });
  }

  // A completed run; returns its run number and its two seqs.
  run(spec: RunSpec = {}): { run: number; start: number; end: number } {
    const zones = (spec.zones ?? [{}, {}]).map((z) => ({ ...BASE_ZONE, ...z }));
    const start = this.event("SimulationStarted", {
      zones: zones.map((z) => ({ terrainType: z.terrain, vegetation: z.vegetation, droughtLevel: z.drought })),
      wind: spec.wind ?? { speed: 0, direction: 0 },
      sparks: zones.map((_, i) => ({ x: (i + 0.5) / zones.length, y: 0.5, zoneIdx: i })),
    }, "student", spec.assistance ?? "unaided");
    const end = this.event("SimulationEnded", { reason: "ByItself", outcome: { durationMinutes: 60, zones: [] } });
    return { run: ++this.runs, start, end };
  }

  pose(statementId: string): number {
    return this.push({ kind: "statement", statementId, presenter: "activity", words: "Words shown.", response: null, supportSeq: null });
  }

  wonder(posedSeq: number, statementId: string, frame: ThinkingFrame | null = null, text = "If I change it, then it will change"): number {
    return this.push({
      kind: "statement",
      statementId,
      posedSeq,
      response: "wonder",
      evidence: [],
      prediction: { text, frame },
      assistance: "prompted-content",
      supportSeq: null,
    });
  }

  answer(posedSeq: number, statementId: string, response: "agree" | "disagree", runs: readonly number[]): number {
    return this.push({
      kind: "statement",
      statementId,
      posedSeq,
      response,
      evidence: runs.map((run) => ({ kind: "run", run })),
      prediction: null,
      assistance: "unaided",
      supportSeq: null,
    });
  }

  thinking(frame: ThinkingFrame | null, runs: readonly number[] = [], text = "My idea", because = "a reason"): number {
    return this.push({
      kind: "thinking",
      box: "think",
      version: 1,
      previousSeq: null,
      text,
      because,
      frame,
      evidence: runs.map((run) => ({ kind: "run", run })),
      ideaSource: "student",
      kept: false,
      assistance: "unaided",
      supportSeq: null,
    });
  }

  record(): RecordRead {
    return readRecord(this.entries, this.sessionId, { sim: "wildfire-model", page: this.page }, { [this.sessionId]: "learner-1" });
  }
}
