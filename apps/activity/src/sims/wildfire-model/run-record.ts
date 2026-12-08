// Wildfire's saved-runs member (plan 018, unit RR1; features/run-record.ts):
// plan 005's functions, unchanged, behind the common member. Patch 0005's
// record (sim-host `packRun`, `unpackRun`, `replayQuery`), K12
// (`evidence/saved.ts` `reproducibility`, `isReplayPiece`), K11
// (`evidence/digest.ts` `digestOf`), the viewer's tick times (`tickTimes`) and
// the card's words and graph (both moved from `features/replay.ts` and
// `features/saved-runs.ts` to `evidence/run-card.ts`, which those two re-export). Before
// RR1 `saved-runs.ts` and `replay.ts` called these directly; now they call them
// only through this member.
//
// This file imports nothing under features/: nothing under sims/ may
// (actions/import-graph.test.ts), and saved-runs.ts, replay.ts and
// run-record.ts there read the registry (sims/index.ts), which imports
// wildfire's adapter, which imports this file (an import cycle).
import type { ReplayRead, ReplayRecord, RunModelState } from "@hazbot/contracts";
import { packRun, replayQuery, unpackRun } from "@hazbot/sim-host/sims/wildfire-model";
import { digestOf } from "../../evidence/digest";
import { isReplayPiece, reproducibility, type ReplayPiece } from "../../evidence/saved";
import type { SimRunRecord } from "../../evidence/run-record";
import { burnedWords, graphFromOutcome, graphFromState, outcomeOf, tickTimes, windWords, zoneWords, type Outcome } from "../../evidence/run-card";
import { wildfireRunData } from "./run-data";
import { wildfireReplayView } from "./replay-view";

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

export const wildfireRunRecord: SimRunRecord<ReplayRead, ReplayPiece, ReplayRecord> = {
  reproducibility: (f) => reproducibility(f),
  piece(run, common) {
    const { state: _state, ...record } = run;
    return {
      pieceFormat: common.pieceFormat,
      ...packRun(record),
      params: common.params,
      build: common.build,
      digest: common.digest,
      engine: common.engine,
    };
  },
  isPiece: (x): x is ReplayPiece => isReplayPiece(x),
  unpack: (piece) => unpackRun(piece),
  replayQuery: (params, piece) => replayQuery(params, piece),
  digest: (state) => digestOf(state as RunModelState),
  continues: (was, next) => next.runSeed === was.runSeed,
  tickMinutes: (record) => tickTimes(record.steps),
  sameRecord(own, record) {
    const o = own as ReplayRead | null;
    return !!o && same(o.steps, record.steps) && same(o.inputs, record.inputs) && same(o.burned, record.burned);
  },
  checkFacts(state) {
    const s = state as RunModelState | null;
    return { burned: s ? s.fireState.filter((f) => f !== 0).length : null, time: s?.time ?? null };
  },
  card: {
    setup(startData) {
      const setupData = wildfireRunData.readSetup(startData);
      return [
        ...setupData.zones.map((z, i) => zoneWords(i, [z.terrainType, z.vegetation, z.droughtLevel].map((v) => (v === null || v === undefined ? "not set" : String(v))))),
        windWords(setupData.wind.speed),
      ];
    },
    outcome: {
      read: (data) => outcomeOf(data),
      words: (o, status) => burnedWords((o as Outcome).burnedAcres, status),
      graph: (o) => graphFromOutcome(o as Outcome | null),
      graphFromState: (state) => graphFromState(state),
    },
  },
  // Plan 019, unit N3: the replay as the simulation (replay-view.ts, patch 0007).
  replayView: wildfireReplayView,
};
