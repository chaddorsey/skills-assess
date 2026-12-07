// Flood's run hook (plan 018, unit RR1): patch 0002's `window.hazbotRun` (the
// live run's record and the model state) and `window.hazbotReplay` (a replay
// instance's loader and stepper), reached only through `ReachIn.global`
// (../../bridge/reach-in.ts), with everything copied into plain data in this
// realm and shape-checked. Also the packing of a record for storage: the
// per-tick model times and water sums as little-endian 64-bit floats, each in
// base64. Modelled on wildfire's (`../wildfire-model/run-hook.ts`, patch 0005).
//
// What a flood run depends on (patch 0002, `src/models/run-record.ts`): the
// resolved configuration, the time period, the settings at Start, the levees,
// the cells' state it started from (a hash), the tick count and the inputs
// (levee, restore, pause, resume, a setting changed while open). The model has
// no random draws and a fixed step per tick, so no seed and no step list.
//
// Importable in node: nothing touches `window` when this file is loaded.
import type { ReplayProgress } from "@hazbot/contracts";
import type { Reach, ReachIn } from "../../bridge/reach-in";
import { replayCheckpoints, runView, type SimRunHook } from "../../bridge/run";

// The record format of patch 0002's hook that this reader knows.
export const FLOOD_RUN_HOOK_FORMAT = 1;
// Values per cell in a model state's `cells` (patch 0002, CELL_VALUES):
// waterDepth, waterSaturation, fluxL, fluxR, fluxT, fluxB, leveeHeight.
export const FLOOD_CELL_VALUES = 7;

export type FloodRunInput =
  | { readonly kind: "levee"; readonly tick: number; readonly segment: number }
  | { readonly kind: "restore"; readonly tick: number; readonly day: number }
  | { readonly kind: "rainIntensity" | "rainDuration" | "startingWaterLevel"; readonly tick: number; readonly value: number }
  | { readonly kind: "pause" | "resume"; readonly tick: number };

// The model state the digest is taken over (apps/activity, flood's member).
export interface FloodModelState {
  readonly format: number;
  readonly time: number;
  readonly gridWidth: number;
  readonly gridHeight: number;
  // FLOOD_CELL_VALUES per cell, in the simulation's cell order.
  readonly cells: Float64Array;
  readonly waterSaturationIncrement: number;
  readonly rainIntensity: number;
  readonly rainDurationInDays: number;
  readonly initialRiverStage: number;
}

export interface FloodRunStart {
  readonly config: { readonly [key: string]: unknown };
  readonly timePeriod: string | null;
  readonly rainIntensity: number;
  readonly rainDurationInDays: number;
  readonly initialRiverStage: number;
  // River bank segments with a levee at the start, ascending.
  readonly levees: readonly number[];
  // What the run's SimulationStarted logged.
  readonly started: { readonly [key: string]: unknown };
  readonly startTime: number;
  readonly startHash: string;
}

export interface FloodRunRecord extends FloodRunStart {
  readonly format: number;
  readonly ticks: number;
  // The model time after each tick (model units; hours = time x config.modelTimeToHours).
  readonly times: readonly number[];
  // The engine's water sum after each tick.
  readonly water: readonly number[];
  readonly inputs: readonly FloodRunInput[];
  readonly endedByRestart: boolean;
}

export interface FloodRunRead extends FloodRunRecord {
  readonly state: FloodModelState;
}

// As stored: `times` and `water` packed.
export interface PackedFloodRunRecord extends FloodRunStart {
  readonly format: number;
  readonly ticks: number;
  readonly times: string;
  readonly water: string;
  readonly inputs: readonly FloodRunInput[];
  readonly endedByRestart: boolean;
}

interface LiveRunHook {
  format: unknown;
  current(): unknown;
  modelState(): unknown;
}
interface LiveReplayHook {
  load(record: unknown): Promise<unknown>;
  advance(to: number, budgetMs: number): unknown;
  ticks(): unknown;
}

const ok = <T>(value: T): Reach<T> => ({ ok: true, value });
const isObj = (x: unknown): x is Record<string, any> => typeof x === "object" && x !== null && !Array.isArray(x);
const finite = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const nonNegInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const plain = <T>(x: unknown): T => JSON.parse(JSON.stringify(x)) as T;
const numbers = (x: unknown, each: (v: unknown) => boolean): number[] | null => {
  if (!x || typeof (x as ArrayLike<unknown>).length !== "number") return null;
  const out = Array.from(x as ArrayLike<unknown>);
  return out.every(each) ? (out as number[]) : null;
};

// ---- Shapes -----------------------------------------------------------------------------

export function toFloodModelState(x: unknown): FloodModelState | null {
  if (!isObj(x) || x.format !== FLOOD_RUN_HOOK_FORMAT) return null;
  if (![x.time, x.waterSaturationIncrement, x.rainIntensity, x.rainDurationInDays, x.initialRiverStage].every(finite)) return null;
  if (!nonNegInt(x.gridWidth) || !nonNegInt(x.gridHeight)) return null;
  const raw = x.cells as unknown;
  if (!raw || typeof (raw as ArrayLike<unknown>).length !== "number") return null;
  // A Float64Array of the simulation's window is copied into one of this realm.
  let cells: Float64Array;
  try {
    cells = new Float64Array(raw as ArrayLike<number>);
  } catch {
    return null;
  }
  if (cells.length !== x.gridWidth * x.gridHeight * FLOOD_CELL_VALUES) return null;
  return {
    format: x.format,
    time: x.time,
    gridWidth: x.gridWidth,
    gridHeight: x.gridHeight,
    cells,
    waterSaturationIncrement: x.waterSaturationIncrement,
    rainIntensity: x.rainIntensity,
    rainDurationInDays: x.rainDurationInDays,
    initialRiverStage: x.initialRiverStage,
  };
}

function toInput(x: unknown): FloodRunInput | null {
  if (!isObj(x) || !nonNegInt(x.tick)) return null;
  if (x.kind === "levee" && nonNegInt(x.segment)) return { kind: "levee", tick: x.tick, segment: x.segment };
  if (x.kind === "restore" && finite(x.day)) return { kind: "restore", tick: x.tick, day: x.day };
  if ((x.kind === "rainIntensity" || x.kind === "rainDuration" || x.kind === "startingWaterLevel") && finite(x.value)) return { kind: x.kind, tick: x.tick, value: x.value };
  if (x.kind === "pause" || x.kind === "resume") return { kind: x.kind, tick: x.tick };
  return null;
}

function toStart(x: Record<string, any>): FloodRunStart | null {
  if (!isObj(x.config) || !isObj(x.started)) return null;
  if (!(x.timePeriod === null || typeof x.timePeriod === "string")) return null;
  if (![x.rainIntensity, x.rainDurationInDays, x.initialRiverStage, x.startTime].every(finite)) return null;
  if (typeof x.startHash !== "string" || !/^[0-9a-f]{16}$/.test(x.startHash)) return null;
  const levees = numbers(x.levees, nonNegInt);
  if (!levees) return null;
  return {
    config: plain(x.config),
    timePeriod: x.timePeriod,
    rainIntensity: x.rainIntensity,
    rainDurationInDays: x.rainDurationInDays,
    initialRiverStage: x.initialRiverStage,
    levees,
    started: plain(x.started),
    startTime: x.startTime,
    startHash: x.startHash,
  };
}

// The hook's record, checked, in this realm; null when it is not one.
export function toFloodRunRecord(x: unknown): FloodRunRecord | null {
  if (!isObj(x) || x.format !== FLOOD_RUN_HOOK_FORMAT || !nonNegInt(x.ticks)) return null;
  const start = toStart(x);
  const times = numbers(x.times, finite);
  const water = numbers(x.water, finite);
  if (!start || !times || !water || !Array.isArray(x.inputs)) return null;
  const inputs = Array.from(x.inputs as unknown[], toInput);
  if (inputs.some((i) => i === null)) return null;
  return { format: x.format, ...start, ticks: x.ticks, times, water, inputs: inputs as FloodRunInput[], endedByRestart: x.endedByRestart === true };
}

export function toFloodRunRead(x: unknown): FloodRunRead | null {
  const record = toFloodRunRecord(x);
  const state = isObj(x) ? toFloodModelState(x.state) : null;
  return record && state ? { ...record, state } : null;
}

// ---- Packing (stored as content) ---------------------------------------------------------

const toBase64 = (bytes: Uint8Array): string => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromBase64 = (b64: string): Uint8Array | null => {
  try {
    const s = atob(b64);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
};
const packF64 = (xs: readonly number[]): string => {
  const view = new DataView(new ArrayBuffer(xs.length * 8));
  xs.forEach((x, i) => view.setFloat64(i * 8, x, true));
  return toBase64(new Uint8Array(view.buffer));
};
const unpackF64 = (b64: string): number[] | null => {
  const bytes = fromBase64(b64);
  if (!bytes || bytes.length % 8 !== 0) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({ length: bytes.length / 8 }, (_, i) => view.getFloat64(i * 8, true));
};

export function packFloodRun(r: FloodRunRecord): PackedFloodRunRecord {
  const { times, water, ...rest } = r;
  return { ...plain<Omit<FloodRunRecord, "times" | "water">>(rest), times: packF64(times), water: packF64(water) };
}

// A stored record unpacked for the replay hook; null when it does not unpack to
// a record whose lists are as long as its tick count.
export function unpackFloodRun(p: PackedFloodRunRecord): FloodRunRecord | null {
  const times = typeof p?.times === "string" ? unpackF64(p.times) : null;
  const water = typeof p?.water === "string" ? unpackF64(p.water) : null;
  if (!times || !water || times.length !== p.ticks || water.length !== p.ticks) return null;
  return toFloodRunRecord({ ...p, times, water });
}

// ---- The hook ----------------------------------------------------------------------------

const BUILD_SCRIPT = /(?:^|\/)assets\/(index\.[0-9a-f]{8,}\.js)$/;

export const floodRunHook: SimRunHook = {
  read(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      if (h.value.format !== FLOOD_RUN_HOOK_FORMAT) return { ok: false, reason: "no-run-hook" };
      const raw = h.value.current();
      if (raw === null || raw === undefined) return ok(null);
      const run = toFloodRunRead(raw);
      return run ? ok(run) : { ok: false, reason: "no-run-hook" };
    } catch {
      return { ok: false, reason: "no-run-hook" };
    }
  },
  modelState(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      const state = toFloodModelState(h.value.modelState());
      return state ? ok(state) : { ok: false, reason: "no-run-hook" };
    } catch {
      return { ok: false, reason: "no-run-hook" };
    }
  },
  // Plan 019, unit N3 (flood patch 0004): what the live page shows now, for the saved item's display state.
  ...runView("hazbotRun"),
  build(reach) {
    const d = reach.global<Document>("document", "not-loaded");
    if (!d.ok) return d;
    try {
      const names = Array.from(d.value.querySelectorAll("script[src]"), (s) => BUILD_SCRIPT.exec(s.getAttribute("src") ?? "")?.[1] ?? null).filter(
        (n): n is string => n !== null,
      );
      return ok(names.length === 1 ? names[0]! : null);
    } catch {
      return { ok: false, reason: "unreachable" };
    }
  },
  replay: {
    ready(reach) {
      const h = reach.global<LiveReplayHook>("hazbotReplay", "no-replay-hook");
      if (!h.ok) return h;
      const s = reach.status();
      return s.ok ? ok(s.value.dataReady) : s;
    },
    async load(reach, record) {
      const h = reach.global<LiveReplayHook>("hazbotReplay", "no-replay-hook");
      if (!h.ok) return `the replay instance cannot be reached: ${h.reason}`;
      try {
        const answer = await h.value.load(plain(record));
        return answer === null ? null : String(answer);
      } catch (error) {
        return `the replay instance failed to load the record: ${String((error as Error)?.message ?? error)}`;
      }
    },
    advance(reach, to, budgetMs) {
      const h = reach.global<LiveReplayHook>("hazbotReplay", "no-replay-hook");
      if (!h.ok) return h;
      try {
        const p = h.value.advance(to, budgetMs) as any;
        if (!isObj(p) || !nonNegInt(p.ticks)) return { ok: false, reason: "no-replay-hook" };
        const d = p.firstDifference;
        const firstDifference: ReplayProgress["firstDifference"] =
          isObj(d) && nonNegInt(d.tick) ? { tick: d.tick, recorded: Number(d.recorded), replayed: Number(d.replayed) } : null;
        return ok({ ticks: p.ticks, firstDifference });
      } catch {
        return { ok: false, reason: "no-replay-hook" };
      }
    },
    // Plan 019, unit N2: the replay instance's checkpoints (patch 0003).
    ...replayCheckpoints("hazbotReplay"),
  },
};
