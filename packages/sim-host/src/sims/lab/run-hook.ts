// The Lab water model's run hook (plan 016, unit L6a; section 6b.3 L6a): the shell's `window.hazbotRun` (the span's
// record and the model state) and, in a replay instance, `window.hazbotReplay` (load, advance, ticks, checkpoint,
// restore), reached only through `ReachIn.global` (../../bridge/reach-in.ts), with everything copied into plain data
// in this realm and shape-checked. The hook is ours (apps/activity/src/sims/lab/shell/run.js, which says what a span
// depends on), not a patch; patch 0002 only seeds the model's draws. Modelled on flood's (../flooding-model/run-hook.ts).
//
// Importable in node: nothing touches `window` when this file is loaded.
import type { ReplayProgress } from "@hazbot/contracts";
import type { Reach } from "../../bridge/reach-in";
import { replayCheckpoints, type SimRunHook } from "../../bridge/run";

// The record format of the shell's hook that this reader knows.
export const LAB_RUN_HOOK_FORMAT = 1;
// The water model's agent breeds, in the order the state and the digest take them.
export const LAB_RUN_BREEDS = ["rain", "evap", "wellWater", "spray"] as const;
export type LabRunBreed = (typeof LAB_RUN_BREEDS)[number];

// The model state the digest is taken over: the tick count and every agent's position (x0, y0, x1, y1, ...), breed by
// breed in each breed's own order.
export interface LabModelState {
  readonly format: number;
  readonly ticks: number;
  readonly breeds: { readonly [B in LabRunBreed]: Float64Array };
}

export interface LabRunInput {
  readonly kind: "rain";
  // The ticks completed when the change took effect.
  readonly tick: number;
  readonly value: number;
}

export interface LabRunRecord {
  readonly format: number;
  // The interactive (`water-table`, a2p5; `water-permeability`, a3p2).
  readonly interactive: string;
  readonly seed: number;
  readonly template: string;
  // The settings at the first tick.
  readonly rainProbability: number;
  readonly evapProbability: number;
  // The span's first `StartedModel` data (with its `seed`).
  readonly started: { readonly [key: string]: unknown };
  // The model's template had loaded and the model had been started once when it first stepped.
  readonly readyAtStart: boolean;
  // A 32-bit hash of the state at tick 0, and after each tick.
  readonly startHash: number;
  readonly ticks: number;
  readonly hashes: readonly number[];
  readonly inputs: readonly LabRunInput[];
  // False when a step was seen that the animator did not count.
  readonly consistent: boolean;
}

export interface LabRunRead extends LabRunRecord {
  readonly state: LabModelState;
}

// As stored: `hashes` packed (little-endian uint32s, base64).
export interface PackedLabRunRecord extends Omit<LabRunRecord, "hashes"> {
  readonly hashes: string;
}

interface LiveRunHook {
  format: unknown;
  build: unknown;
  current(): unknown;
  modelState(): unknown;
}
interface LiveReplayHook {
  ready(): unknown;
  load(record: unknown): Promise<unknown>;
  advance(to: number, budgetMs: number): unknown;
  ticks(): unknown;
}

const ok = <T>(value: T): Reach<T> => ({ ok: true, value });
const isObj = (x: unknown): x is Record<string, any> => typeof x === "object" && x !== null && !Array.isArray(x);
const finite = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const nonNegInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const uint32 = (x: unknown): x is number => nonNegInt(x) && (x as number) <= 0xffffffff;
const plain = <T>(x: unknown): T => JSON.parse(JSON.stringify(x)) as T;

// ---- Shapes -----------------------------------------------------------------------------

export function toLabModelState(x: unknown): LabModelState | null {
  if (!isObj(x) || x.format !== LAB_RUN_HOOK_FORMAT || !nonNegInt(x.ticks) || !isObj(x.breeds)) return null;
  const breeds = {} as Record<LabRunBreed, Float64Array>;
  for (const b of LAB_RUN_BREEDS) {
    const raw = x.breeds[b] as unknown;
    if (!raw || typeof (raw as ArrayLike<unknown>).length !== "number") return null;
    // A Float64Array of the frame's realm is copied into one of this realm.
    let xy: Float64Array;
    try {
      xy = new Float64Array(raw as ArrayLike<number>);
    } catch {
      return null;
    }
    if (xy.length % 2 !== 0 || !xy.every(Number.isFinite)) return null;
    breeds[b] = xy;
  }
  return { format: x.format, ticks: x.ticks, breeds };
}

function toInput(x: unknown): LabRunInput | null {
  return isObj(x) && x.kind === "rain" && nonNegInt(x.tick) && finite(x.value) ? { kind: "rain", tick: x.tick, value: x.value } : null;
}

// The hook's record, checked, in this realm; null when it is not one.
export function toLabRunRecord(x: unknown): LabRunRecord | null {
  if (!isObj(x) || x.format !== LAB_RUN_HOOK_FORMAT || !nonNegInt(x.ticks)) return null;
  if (typeof x.interactive !== "string" || !uint32(x.seed) || typeof x.template !== "string" || x.template === "") return null;
  if (!finite(x.rainProbability) || !finite(x.evapProbability) || !isObj(x.started) || typeof x.readyAtStart !== "boolean" || !uint32(x.startHash)) return null;
  if (!Array.isArray(x.hashes) || x.hashes.length !== x.ticks || !x.hashes.every(uint32) || !Array.isArray(x.inputs)) return null;
  const inputs = Array.from(x.inputs as unknown[], toInput);
  if (inputs.some((i) => i === null)) return null;
  return {
    format: x.format,
    interactive: x.interactive,
    seed: x.seed,
    template: x.template,
    rainProbability: x.rainProbability,
    evapProbability: x.evapProbability,
    started: plain(x.started),
    readyAtStart: x.readyAtStart,
    startHash: x.startHash,
    ticks: x.ticks,
    hashes: [...(x.hashes as number[])],
    inputs: inputs as LabRunInput[],
    consistent: x.consistent === true,
  };
}

export function toLabRunRead(x: unknown): LabRunRead | null {
  const record = toLabRunRecord(x);
  const state = isObj(x) ? toLabModelState(x.state) : null;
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

export function packLabRun(r: LabRunRecord): PackedLabRunRecord {
  const { hashes, ...rest } = r;
  const view = new DataView(new ArrayBuffer(hashes.length * 4));
  hashes.forEach((h, i) => view.setUint32(i * 4, h, true));
  return { ...plain<Omit<LabRunRecord, "hashes">>(rest), hashes: toBase64(new Uint8Array(view.buffer)) };
}

// A stored record unpacked for the replay hook; null when it does not unpack to a record with one hash per tick.
export function unpackLabRun(p: PackedLabRunRecord): LabRunRecord | null {
  const bytes = typeof p?.hashes === "string" ? fromBase64(p.hashes) : null;
  if (!bytes || bytes.length % 4 !== 0 || bytes.length / 4 !== p.ticks) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const hashes = Array.from({ length: bytes.length / 4 }, (_, i) => view.getUint32(i * 4, true));
  return toLabRunRecord({ ...p, hashes });
}

// ---- The hook ----------------------------------------------------------------------------

export const labRunHook: SimRunHook = {
  read(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      if (h.value.format !== LAB_RUN_HOOK_FORMAT) return { ok: false, reason: "no-run-hook" };
      const raw = h.value.current();
      if (raw === null || raw === undefined) return ok(null);
      const run = toLabRunRead(raw);
      return run ? ok(run) : { ok: false, reason: "no-run-hook" };
    } catch {
      return { ok: false, reason: "no-run-hook" };
    }
  },
  modelState(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      const state = toLabModelState(h.value.modelState());
      return state ? ok(state) : { ok: false, reason: "no-run-hook" };
    } catch {
      return { ok: false, reason: "no-run-hook" };
    }
  },
  // The shell names its build (run.js LAB_BUILD): the Lab is a static copy with no hashed script name.
  build(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      return ok(typeof h.value.build === "string" && h.value.build.length > 0 ? h.value.build : null);
    } catch {
      return { ok: false, reason: "unreachable" };
    }
  },
  replay: {
    ready(reach) {
      const h = reach.global<LiveReplayHook>("hazbotReplay", "no-replay-hook");
      if (!h.ok) return h;
      try {
        return ok(h.value.ready() === true);
      } catch {
        return { ok: false, reason: "no-replay-hook" };
      }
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
    // Plan 019, unit N2's members, through the shell's replay global.
    ...replayCheckpoints("hazbotReplay"),
  },
};
