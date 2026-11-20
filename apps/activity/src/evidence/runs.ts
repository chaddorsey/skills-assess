import type { EvidenceEntry, RunRecord } from "@hazbot/contracts";

// Run bookkeeping shared by the record (to emit `abandoned`) and by deriveRuns.
// Grounded in LOGGED-EVENTS.md:
//  - SimulationStarted opens a run (a repeat while open is a resume after a
//    pause, not a new run).
//  - SimulationEnded{reason:"ByItself"} completes it.
//  - SimulationEnded with any other reason, SimulationRestarted and
//    SimulationReloaded end an OPEN run by abandoning it. After a natural
//    burn-out the run is already closed, so the SimulationEnded{reason:
//    "SimulationRestarted"} logged by a later Restart, and the Restart itself,
//    change nothing.
export type RunTransition =
  | { readonly kind: "none" }
  | { readonly kind: "started"; readonly startedSeq: number }
  | { readonly kind: "completed"; readonly startedSeq: number }
  | { readonly kind: "abandoned"; readonly startedSeq: number };

export interface RunTracker {
  // `seq` is the seq of the entry that carries the event.
  observe(name: string, data: unknown, seq: number): RunTransition;
  readonly openSeq: number | null;
}

export function createRunTracker(): RunTracker {
  let open: number | null = null;
  const abandon = (): RunTransition => {
    if (open === null) return { kind: "none" };
    const startedSeq = open;
    open = null;
    return { kind: "abandoned", startedSeq };
  };
  return {
    get openSeq() {
      return open;
    },
    observe(name, data, seq) {
      switch (name) {
        case "SimulationStarted":
          if (open !== null) return { kind: "none" };
          open = seq;
          return { kind: "started", startedSeq: seq };
        case "SimulationEnded": {
          const reason = (data as { reason?: unknown } | null | undefined)?.reason;
          if (reason === "ByItself") {
            if (open === null) return { kind: "none" };
            const startedSeq = open;
            open = null;
            return { kind: "completed", startedSeq };
          }
          return abandon();
        }
        case "SimulationRestarted":
        case "SimulationReloaded":
          return abandon();
        default:
          return { kind: "none" };
      }
    },
  };
}

type StudentEntry = Extract<EvidenceEntry, { kind: "student-event" }>;

const num = (v: unknown): number => (typeof v === "number" ? v : 0);
const obj = (v: unknown): Record<string, unknown> =>
  typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function buildRun(
  run: number,
  startEntry: StudentEntry,
  endEntry: StudentEntry,
  entries: readonly EvidenceEntry[],
): RunRecord {
  const sd = obj(startEntry.data);
  const outcome = obj(obj(endEntry.data).outcome);
  const wind = obj(sd.wind);
  const supports: RunRecord["supports"][number][] = [];
  for (const e of entries) {
    if (e.kind === "action-dispatched" && e.seq > startEntry.seq && e.seq < endEntry.seq) {
      supports.push({ seq: e.seq, source: e.source, type: e.action.type });
    }
  }
  return {
    run,
    rung: startEntry.rung,
    startedSeq: startEntry.seq,
    endedSeq: endEntry.seq,
    setup: {
      zones: arr(sd.zones).map((z) => {
        const zo = obj(z);
        return {
          vegetation: zo.vegetation ?? null,
          terrainType: zo.terrainType ?? null,
          droughtLevel: zo.droughtLevel ?? null,
        };
      }),
      wind: {
        speed: num(wind.speed ?? sd.windSpeed),
        direction: num(wind.direction ?? sd.windDirection),
      },
      sparks: arr(sd.sparks).map((s) => ({ x: num(obj(s).x), y: num(obj(s).y) })),
    },
    durationMinutes: num(outcome.durationMinutes),
    burned: arr(outcome.zones).map((z) => {
      const zo = obj(z);
      return {
        zoneIndex: num(zo.zoneIndex),
        burnPercentage: num(zo.burnPercentage),
        burnedAcres: num(zo.burnedAcres),
      };
    }),
    supports,
  };
}

// Pure: one record per COMPLETED run, in order of completion.
export function deriveRuns(entries: readonly EvidenceEntry[]): RunRecord[] {
  const tracker = createRunTracker();
  const starts = new Map<number, StudentEntry>();
  const runs: RunRecord[] = [];
  for (const e of entries) {
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started") starts.set(t.startedSeq, e);
    else if (t.kind === "completed") {
      const start = starts.get(t.startedSeq);
      if (start) runs.push(buildRun(runs.length + 1, start, e, entries));
    }
  }
  return runs;
}

// Fixed, deterministic format: 2-space indent, trailing newline, key order
// stated explicitly here so it cannot drift with construction order.
export function runsToJson(runs: readonly RunRecord[]): string {
  const ordered = runs.map((r) => ({
    run: r.run,
    rung: r.rung,
    startedSeq: r.startedSeq,
    endedSeq: r.endedSeq,
    setup: {
      zones: r.setup.zones.map((z) => ({
        vegetation: z.vegetation,
        terrainType: z.terrainType,
        droughtLevel: z.droughtLevel,
      })),
      wind: { speed: r.setup.wind.speed, direction: r.setup.wind.direction },
      sparks: r.setup.sparks.map((s) => ({ x: s.x, y: s.y })),
    },
    durationMinutes: r.durationMinutes,
    burned: r.burned.map((b) => ({
      zoneIndex: b.zoneIndex,
      burnPercentage: b.burnPercentage,
      burnedAcres: b.burnedAcres,
    })),
    supports: r.supports.map((s) => ({ seq: s.seq, source: s.source, type: s.type })),
  }));
  return JSON.stringify(ordered, null, 2) + "\n";
}
