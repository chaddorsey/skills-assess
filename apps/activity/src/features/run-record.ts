// Plan 018, unit RR1: saved runs, the shelf and the replay viewer on one common
// architecture. Everything simulation-specific that `saved-runs.ts` and
// `replay.ts` need is one member of the simulation's adapter, `runRecord`
// (contracts `SimAdapter.runRecord`; its shape is checked by sim-host
// `bridgeParts`), declared beside the run hook the bridge reads (`runCapture`)
// and the run phase (`runPhase`):
//   - K12: whether a run read now is reproducible, and the stored `replay`
//     piece for it (the record, packed; the common fields are ours);
//   - the piece's unpacking for the replay instance, the replay frame's query,
//     and whether a later read of the same run continues a piece;
//   - K11: the digest of the simulation's model state;
//   - the viewer's model time per tick ("Hour h of H");
//   - the headless check's comparison of the instance's own record;
//   - the shelf card's simulation lines (its setup and, if it has one, its
//     outcome line and graph).
// Wildfire's member wraps plan 005's functions unchanged
// (`sims/wildfire-model/run-record.ts`); flood's reads patch 0002's record
// (`sims/flooding-model/run-record.ts`). A simulation without the member has no
// shelf. Plan 016's Lab model can declare one later (its rain needs seeding
// first: docs/sims/lab/INVENTORY.md section 5).
//
// When a caller gives no simulation (plan 005's unit tests, which predate the
// member), the member and run lifecycle are the default simulation's
// (sims/index.ts, DEFAULT_SIM_KEY), read from its adapter like any other.
import type { SimRunLifecycle } from "@hazbot/contracts";
import { DEFAULT_SIM_KEY, simByKey } from "../sims/index";

// The member's shape (evidence/run-record.ts, types only).
export type { CardStatus, Graph, ReplayControl, RunDisplayState, RunFacts, RunPiece, RunPieceCommon, SimReplayView, SimRunCard, SimRunRecord } from "../evidence/run-record";
import type { SimRunRecord } from "../evidence/run-record";

// What the shelf and viewer need of a simulation (an adapter is one).
export interface RunsSim {
  readonly key?: string;
  readonly runRecord?: unknown;
  readonly runLifecycle?: SimRunLifecycle;
}

const defaultSim = (): RunsSim => {
  const found = simByKey(DEFAULT_SIM_KEY);
  return found.ok ? found.adapter : {};
};

// The simulation's member: its own, else the adapter's of its key, else the default simulation's.
export function runRecordOf(sim?: RunsSim | null): SimRunRecord | null {
  if (sim?.runRecord) return sim.runRecord as SimRunRecord;
  const byKey = sim?.key ? simByKey(sim.key) : null;
  if (byKey?.ok) return (byKey.adapter.runRecord as SimRunRecord | undefined) ?? null;
  return (defaultSim().runRecord as SimRunRecord | undefined) ?? null;
}

// The simulation's run lifecycle, by the same rule.
export function runLifecycleOf(sim?: RunsSim | null): SimRunLifecycle | null {
  if (sim?.runLifecycle) return sim.runLifecycle;
  const byKey = sim?.key ? simByKey(sim.key) : null;
  if (byKey?.ok) return byKey.adapter.runLifecycle ?? null;
  return defaultSim().runLifecycle ?? null;
}
