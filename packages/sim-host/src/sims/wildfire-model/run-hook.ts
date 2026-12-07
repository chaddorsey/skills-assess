// Wildfire's run hook (plan 005, unit V7; K9, K11, K12): patch 0005's
// `window.hazbotRun` (the live run's record and the model state) and
// `window.hazbotReplay` (a replay instance's loader and stepper), reached only
// through `ReachIn.global` (../../bridge/reach-in.ts), with everything copied
// into plain data in this realm and shape-checked. Also the packing of a
// record for storage: the step list as little-endian 64-bit floats and the
// burned counts as little-endian unsigned 32-bit integers, each in base64.
//
// Importable in node: nothing touches `window` when this file is loaded.
import type {
  PackedReplayRecord,
  ReplayProgress,
  RunInput,
  RunModelState,
  ReplayRead,
  ReplayRecord,
  ReplayRecordStart,
} from "@hazbot/contracts";
import type { Reach, ReachIn } from "../../bridge/reach-in";
import { replayCheckpoints, runView, type SimRunHook } from "../../bridge/run";

// The record format of patch 0005's hook that this reader knows.
export const RUN_HOOK_FORMAT = 1;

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
const isSeed = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 0xffffffff;
const nonNegInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
// Plain data in this realm, whatever realm `x` came from.
const plain = <T>(x: unknown): T => JSON.parse(JSON.stringify(x)) as T;
const numbers = (x: unknown, each: (v: unknown) => boolean): number[] | null => {
  if (!x || typeof (x as ArrayLike<unknown>).length !== "number") return null;
  const out = Array.from(x as ArrayLike<unknown>);
  return out.every(each) ? (out as number[]) : null;
};

// ---- Shapes -----------------------------------------------------------------------------

export function toModelState(x: unknown): RunModelState | null {
  if (!isObj(x)) return null;
  const fireState = numbers(x.fireState, nonNegInt);
  const survivors = numbers(x.survivors, nonNegInt);
  if (!finite(x.time) || !nonNegInt(x.gridWidth) || !nonNegInt(x.gridHeight) || !fireState || !survivors) return null;
  if (fireState.length !== x.gridWidth * x.gridHeight) return null;
  if (!isObj(x.burnedCellsInZone) || !Object.values(x.burnedCellsInZone).every(nonNegInt)) return null;
  if (!isObj(x.wind) || !finite(x.wind.speed) || !finite(x.wind.direction)) return null;
  const burnedCellsInZone: Record<string, number> = {};
  for (const [k, v] of Object.entries(x.burnedCellsInZone)) burnedCellsInZone[k] = v as number;
  // Only the fields of K11: anything else the hook returns is left behind.
  return {
    time: x.time,
    gridWidth: x.gridWidth,
    gridHeight: x.gridHeight,
    fireState,
    survivors,
    burnedCellsInZone,
    wind: { speed: x.wind.speed, direction: x.wind.direction },
  };
}

function toInput(x: unknown): RunInput | null {
  if (!isObj(x) || !nonNegInt(x.tick)) return null;
  if (x.kind === "fireLine" && [x.x0, x.y0, x.x1, x.y1].every(finite)) return { kind: "fireLine", tick: x.tick, x0: x.x0, y0: x.y0, x1: x.x1, y1: x.y1 };
  if (x.kind === "helitack" && finite(x.x) && finite(x.y)) return { kind: "helitack", tick: x.tick, x: x.x, y: x.y };
  if (x.kind === "pause" || x.kind === "resume") return { kind: x.kind, tick: x.tick };
  return null;
}

function toStart(x: Record<string, any>): ReplayRecordStart | null {
  if (!isSeed(x.islandSeed) || !isSeed(x.runSeed) || !isObj(x.config) || !Array.isArray(x.zones) || !isObj(x.wind)) return null;
  if (!finite(x.wind.speed) || !finite(x.wind.direction) || !Array.isArray(x.sparks) || !nonNegInt(x.builtIslands)) return null;
  const inactiveIslands = numbers(x.inactiveIslands, nonNegInt);
  if (!inactiveIslands) return null;
  const sparks = Array.from(x.sparks as unknown[], (s) => (Array.isArray(s) && s.length === 2 && s.every(finite) ? ([s[0], s[1]] as const) : null));
  if (sparks.some((s) => s === null)) return null;
  const zones = Array.from(x.zones as unknown[], (z) =>
    isObj(z) && [z.vegetation, z.terrainType, z.droughtLevel].every(finite) ? { vegetation: z.vegetation, terrainType: z.terrainType, droughtLevel: z.droughtLevel } : null,
  );
  if (zones.some((z) => z === null)) return null;
  return {
    islandSeed: x.islandSeed,
    runSeed: x.runSeed,
    config: plain(x.config),
    zones: zones as ReplayRecordStart["zones"],
    zoneIndex: plain(x.zoneIndex ?? null),
    wind: { speed: x.wind.speed, direction: x.wind.direction },
    sparks: sparks as ReplayRecordStart["sparks"],
    speedIndex: finite(x.speedIndex) ? x.speedIndex : 0,
    builtIslands: x.builtIslands,
    inactiveIslands,
  };
}

// The hook's record, checked, in this realm; null when it is not one.
export function toRunRecord(x: unknown): ReplayRecord | null {
  if (!isObj(x) || x.format !== RUN_HOOK_FORMAT || !nonNegInt(x.ticks)) return null;
  const start = toStart(x);
  const steps = numbers(x.steps, finite);
  const burned = numbers(x.burned, nonNegInt);
  if (!start || !steps || !burned || !Array.isArray(x.inputs)) return null;
  const inputs = Array.from(x.inputs as unknown[], toInput);
  if (inputs.some((i) => i === null)) return null;
  return { format: x.format, ...start, ticks: x.ticks, steps, burned, inputs: inputs as RunInput[], endedByRestart: x.endedByRestart === true };
}

export function toRunRead(x: unknown): ReplayRead | null {
  const record = toRunRecord(x);
  const state = isObj(x) ? toModelState(x.state) : null;
  return record && state ? { ...record, state } : null;
}

// ---- Packing (stored as content; plan 005, V7) ------------------------------------------

const toBase64 = (bytes: Uint8Array): string => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromBase64 = (b64: string): Uint8Array => {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
};

export function packFloat64(xs: readonly number[]): string {
  const view = new DataView(new ArrayBuffer(xs.length * 8));
  xs.forEach((x, i) => view.setFloat64(i * 8, x, true));
  return toBase64(new Uint8Array(view.buffer));
}
export function unpackFloat64(b64: string): number[] | null {
  let bytes: Uint8Array;
  try {
    bytes = fromBase64(b64);
  } catch {
    return null;
  }
  if (bytes.length % 8 !== 0) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({ length: bytes.length / 8 }, (_, i) => view.getFloat64(i * 8, true));
}
export function packUint32(xs: readonly number[]): string {
  const view = new DataView(new ArrayBuffer(xs.length * 4));
  xs.forEach((x, i) => view.setUint32(i * 4, x, true));
  return toBase64(new Uint8Array(view.buffer));
}
export function unpackUint32(b64: string): number[] | null {
  let bytes: Uint8Array;
  try {
    bytes = fromBase64(b64);
  } catch {
    return null;
  }
  if (bytes.length % 4 !== 0) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({ length: bytes.length / 4 }, (_, i) => view.getUint32(i * 4, true));
}

export function packRun(r: ReplayRecord): PackedReplayRecord {
  const { steps, burned, ...rest } = r;
  return { ...plain<Omit<ReplayRecord, "steps" | "burned">>(rest), steps: packFloat64(steps), burned: packUint32(burned) };
}

// A stored record unpacked for the replay hook; null when it does not unpack
// to a record whose step and count lists are as long as its tick count.
export function unpackRun(p: PackedReplayRecord): ReplayRecord | null {
  const steps = typeof p?.steps === "string" ? unpackFloat64(p.steps) : null;
  const burned = typeof p?.burned === "string" ? unpackUint32(p.burned) : null;
  if (!steps || !burned || steps.length !== p.ticks || burned.length !== p.ticks) return null;
  return toRunRecord({ ...p, steps, burned });
}

// The query string of a replay instance: the page's simulation parameters as
// saved, with the record's two seeds (K9: a seed in the URL is used as given).
// Built by hand, not through URLSearchParams, so every other parameter keeps
// exactly the form it had (`showZoneLines` with no value stays so).
export function replayQuery(params: string, seeds: { readonly islandSeed: number; readonly runSeed: number }): string {
  const kept = params.split("&").filter((p) => p !== "" && !/^(islandSeed|runSeed)(=|$)/.test(p));
  return [...kept, `islandSeed=${seeds.islandSeed}`, `runSeed=${seeds.runSeed}`].join("&");
}

// ---- The hook ----------------------------------------------------------------------------

const BUILD_SCRIPT = /(?:^|\/)assets\/(index\.[0-9a-f]{8,}\.js)$/;

export const wildfireRunHook: SimRunHook = {
  read(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      if (h.value.format !== RUN_HOOK_FORMAT) return { ok: false, reason: "no-run-hook" };
      const raw = h.value.current();
      if (raw === null || raw === undefined) return ok(null);
      const run = toRunRead(raw);
      return run ? ok(run) : { ok: false, reason: "no-run-hook" };
    } catch {
      return { ok: false, reason: "no-run-hook" };
    }
  },
  modelState(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      const state = toModelState(h.value.modelState());
      return state ? ok(state) : { ok: false, reason: "no-run-hook" };
    } catch {
      return { ok: false, reason: "no-run-hook" };
    }
  },
  // Plan 019, unit N3 (wildfire patch 0007): what the live page shows now, for the saved item's display state.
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
    // Plan 019, unit N2: the replay instance's checkpoints (patch 0006).
    ...replayCheckpoints("hazbotReplay"),
  },
};
