// Flood's saved-runs member (plan 018, unit RR1; features/run-record.ts): patch
// 0002's run record (sim-host `floodRunHook`, `packFloodRun`, `unpackFloodRun`),
// whether a flood run read at a save is reproducible (K12, with plan 005's
// reasons), the digest of flood's model state (K11), the viewer's model time
// per tick, and the card's lines.
//
// What a flood run record holds (patch 0002, `src/models/run-record.ts`): the
// resolved configuration and time period, the settings at Start (rain
// intensity, storm length, starting water level), the levees at Start, what its
// SimulationStarted logged, the model time and a hash of every cell's state it
// started from, the model time and the engine's water sum after each tick, and
// every input with the ticks completed when it took effect (a levee, a Time
// slider restore, a pause, a resume, a setting changed while open). The model
// has no random draws and a fixed step per tick (upstream `simulation.ts`
// `tick()`), so it has no seed and no step list. The stored piece is that
// record packed, with plan 005's common fields; the model state is not stored,
// only its digest.
//
// The card: flood's shelf cards have no setup or outcome lines. Every string on
// a card is plan 005's (SAVED_RUNS_WORDS, REPLAY_WORDS, the page label); lines
// such as "Heavy rain, long storm" would be new student-facing wording, which
// plan 018 allows only through the wording table (Bail-outs). The card's
// picture shows the simulation's own controls as they were.
import type { FloodModelState, FloodRunRead, FloodRunRecord, PackedFloodRunRecord } from "@hazbot/sim-host/sims/flooding-model";
import { FLOOD_CELL_VALUES, FLOOD_RUN_HOOK_FORMAT, packFloodRun, unpackFloodRun } from "@hazbot/sim-host/sims/flooding-model";
import { NOT_REPRODUCIBLE, REPLAY_PIECE_FORMAT, type Reproducibility } from "../../evidence/saved";
import type { RunPieceCommon, SimRunRecord } from "../../evidence/run-record";
import { floodReplayView } from "./replay-view";
import { floodRunCardFace } from "./run-card-face";

// A flood `replay` piece: the packed record and the common fields.
export interface FloodReplayPiece extends PackedFloodRunRecord, RunPieceCommon {}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === "string" && x.length > 0;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const no = (reason: string): Reproducibility => ({ reproducible: false, reason });

// K12 for flood, with plan 005's reasons (the first that applies): a run
// record (the hook's) whose SimulationStarted is the saved run's own, a time
// and water sum for every tick, every input within the run, the page's
// simulation parameters, the build, and the model state's digest.
export function floodReproducibility(f: {
  readonly run: FloodRunRead | null | "no-hook";
  readonly started: unknown;
  readonly params: string | null;
  readonly build: string | null;
  readonly digest: string | null;
}): Reproducibility {
  if (f.run === "no-hook") return no(NOT_REPRODUCIBLE.noHook);
  const run = f.run;
  if (run === null) return no(NOT_REPRODUCIBLE.noRecord);
  // The record's own SimulationStarted data (patch 0002 keeps what Start logs) must be the run's.
  const started = isObj(f.started) ? f.started : {};
  if (!isObj(run.started) || !Object.keys(run.started).every((k) => same(run.started[k], started[k]))) return no(NOT_REPRODUCIBLE.otherRun);
  const counted = (xs: readonly number[]): boolean => xs.length === run.ticks && xs.every((x) => Number.isFinite(x));
  if (!Number.isInteger(run.ticks) || !counted(run.times) || !counted(run.water)) return no(NOT_REPRODUCIBLE.steps);
  if (!run.inputs.every((i) => Number.isInteger(i.tick) && i.tick >= 0 && i.tick <= run.ticks)) return no(NOT_REPRODUCIBLE.inputs);
  if (!isText(f.params)) return no(NOT_REPRODUCIBLE.params);
  if (!isText(f.build)) return no(NOT_REPRODUCIBLE.build);
  if (typeof f.digest !== "string" || !/^[0-9a-f]{64}$/.test(f.digest)) return no(NOT_REPRODUCIBLE.state);
  return { reproducible: true, reason: null };
}

export function isFloodReplayPiece(x: unknown): x is FloodReplayPiece {
  if (!isObj(x)) return false;
  return (
    x.pieceFormat === REPLAY_PIECE_FORMAT &&
    x.format === FLOOD_RUN_HOOK_FORMAT &&
    typeof x.times === "string" &&
    typeof x.water === "string" &&
    Number.isInteger(x.ticks) &&
    isObj(x.config) &&
    isObj(x.started) &&
    Array.isArray(x.levees) &&
    Array.isArray(x.inputs) &&
    typeof x.startHash === "string" &&
    isText(x.params) &&
    isText(x.build) &&
    typeof x.digest === "string" &&
    isObj(x.engine)
  );
}

// ---- K11: the digest of flood's model state ----------------------------------------------
// SHA-256 over one fixed byte encoding, little-endian throughout, nothing rounded:
//   "hazbot-flood-state/1" in ASCII
//   time                                   float64
//   gridWidth, gridHeight                  uint32, uint32
//   per cell, in the simulation's order:   waterDepth, waterSaturation, fluxL, fluxR, fluxT, fluxB,
//                                          leveeHeight (FLOOD_CELL_VALUES float64s)
//   waterSaturationIncrement               float64 (the engine's current rate of rise)
//   rainIntensity, rainDurationInDays, initialRiverStage   float64 x 3
// Nothing a viewer owns (the map layer, the camera, the graph) is in it.

const TAG = "hazbot-flood-state/1";

export function floodStateBytes(s: FloodModelState): Uint8Array<ArrayBuffer> {
  const cells = s.gridWidth * s.gridHeight;
  if (s.cells.length !== cells * FLOOD_CELL_VALUES) throw new Error(`the state has ${s.cells.length} cell values, the grid ${cells * FLOOD_CELL_VALUES}`);
  const size = TAG.length + 8 + 8 + s.cells.length * 8 + 8 + 24;
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  let at = 0;
  for (let i = 0; i < TAG.length; i++) bytes[at++] = TAG.charCodeAt(i);
  view.setFloat64(at, s.time, true);
  at += 8;
  view.setUint32(at, s.gridWidth, true);
  view.setUint32(at + 4, s.gridHeight, true);
  at += 8;
  for (let i = 0; i < s.cells.length; i++, at += 8) view.setFloat64(at, s.cells[i]!, true);
  for (const v of [s.waterSaturationIncrement, s.rainIntensity, s.rainDurationInDays, s.initialRiverStage]) {
    view.setFloat64(at, v, true);
    at += 8;
  }
  return bytes;
}

const hex = (buf: ArrayBuffer): string => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export async function floodDigestOf(s: FloodModelState, subtle: SubtleCrypto = globalThis.crypto.subtle): Promise<string> {
  return hex(await subtle.digest("SHA-256", floodStateBytes(s)));
}

// ---- The member --------------------------------------------------------------------------

const hoursPerTime = (record: FloodRunRecord): number => {
  const h = record.config.modelTimeToHours;
  return typeof h === "number" && Number.isFinite(h) ? h : 0;
};

export const floodRunRecord: SimRunRecord<FloodRunRead, FloodReplayPiece, FloodRunRecord> = {
  reproducibility: floodReproducibility,
  piece(run, common) {
    const { state: _state, ...record } = run;
    return {
      pieceFormat: common.pieceFormat,
      ...packFloodRun(record),
      params: common.params,
      build: common.build,
      digest: common.digest,
      engine: common.engine,
    };
  },
  isPiece: isFloodReplayPiece,
  unpack: (piece) => unpackFloodRun(piece),
  // A flood instance replays with the page's parameters exactly as saved: the record carries no seed.
  replayQuery: (params) => params,
  digest: (state) => floodDigestOf(state as FloodModelState),
  continues: (was, next) => next.startHash === was.startHash && same(next.started, was.started) && same(next.config, was.config),
  tickMinutes(record) {
    const h = hoursPerTime(record);
    return [record.startTime * h * 60, ...record.times.map((t) => t * h * 60)];
  },
  sameRecord(own, record) {
    const o = own as FloodRunRead | null;
    return !!o && same(o.times, record.times) && same(o.inputs, record.inputs) && same(o.water, record.water);
  },
  checkFacts(state) {
    const s = state as FloodModelState | null;
    return { time: s?.time ?? null };
  },
  card: {
    setup: () => [],
    // Plan 020, unit RN1: the rich card (graph | map at the peak, chips), drawn only behind notebook=1 with its words
    // (features/run-cards.ts); without it the card is as above.
    face: floodRunCardFace,
  },
  // Plan 019, unit N3: the replay as the simulation (replay-view.ts, patch 0004).
  replayView: floodReplayView,
};
