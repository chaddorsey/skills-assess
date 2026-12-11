// The Evolution Readiness run hook (plan 025, unit RP6; K9): the shell's `window.hazbotRun` (the episode record of
// `record()` and the model state of `modelState()`; apps/activity/src/sims/evolution-readiness/shell/run.js and
// shell/record.js) and, in a replay frame opened with `replayMode=true`, `window.hazbotReplay` (ready, load, advance,
// and the checkpoint pair where unit RP5 offers it; a load on a used replay page reloads the frame first, BG9), reached only through `ReachIn.global` (../../bridge/reach-in.ts),
// with everything copied into plain data in this realm and shape-checked. The hook is the shell's, not a patch (plan
// 022 K6, plan 025 K9). Modelled on the Lab's (../lab/run-hook.ts).
//
// What `read` returns, and when it is null (decided here; plan 025 K2, K3):
//  - The shell keeps a record from the load on (K2: the replay unit is the EPISODE, from a load or a reset to the next
//    reset), but a RUN exists only once the episode has a Start (K3; the adapter's lifecycle opens a run at the first
//    `ModelStarted` after a load or reset, and the shelf offers a save only inside a run's save window). So `read` is
//    `ok(null)` (no run now) when the shell has no record yet (`record()` is null: record.js not installed) or when the
//    episode has completed no step and is not running (`ticks === 0 && !running`): nothing has run in this episode.
//    This is the Lab's rule too (its `current()` is null before the first span). One consequence, accepted: a Start
//    pressed and paused before the first step completes reads null (a save then says "kept no record of this run";
//    there is nothing to replay but the setup).
//  - Otherwise the record (checked) with the model state now (`modelState()`, sim-host `toErModelState`).
//  - In a REPLAY frame (`replayMode=true`; unit RP3's `./shell/replay.js`), the shell records nothing (`record()` is
//    null) and `window.hazbotReplay.read()` is the instance's own record of what it replayed (`{format, model, seed,
//    build, ticks, hashEvery, hashes, startHash, inputs, firstDifference, reason}`). The bridge's replayer reads a replay
//    frame through this same `read` (bridge/index.ts `Replayer.read`), and the saved-runs member's `sameRecord` compares
//    it with the stored record; so where the frame has `hazbotReplay.read`, `read` returns that (an `ErReplayOwnRead`:
//    plain data with a `ticks` count, not shape-checked beyond it) with the model state now.
//  - `no-run-hook` when the global is missing, is of another format, has no `record` function (a shell before plan 025
//    RP1), or returns something that is not a record (the Lab's precedent: a malformed record is no hook). In
//    particular a hash the shell missed (`hashes[i] === null`) makes the record malformed: every hash is a uint32.
//
// Importable in node: nothing touches `window` when this file is loaded.
import type { ReplayProgress } from "@hazbot/contracts";
import type { Reach } from "../../bridge/reach-in";
import { replayCheckpoints, type SimRunHook } from "../../bridge/run";
import { ER_RUN_HOOK_FORMAT, toErModelState, type ErModelState } from "./read";

// The record format this reader knows (shell/record.js FORMAT).
export const ER_RECORD_FORMAT = "er-record/1";

// How the replayer reaches the episode's tick 0 (shell/record.js; plan 025 BG8).
export interface ErRunStart {
  readonly via: "load" | "reset";
  // The two generator states (`hazbotRandom.state()`) when the start was read; null when the shell had none.
  readonly rng: { readonly model: number; readonly input: number } | null;
  // The page controls' settings (`modelState().settings`) then.
  readonly settings: { readonly [testId: string]: string | boolean };
  // Plan 025, unit RP4 (optional; an episode that began at a Reset): what the Reset left behind that a fresh page
  // lacks (shell/record.js diffState: season, date, cells, the model's flags), plain data the replayer lays over its
  // own Reset. Passed through as it came.
  readonly leftover?: unknown;
  // Plan 027, unit AR3 (optional; an episode that began at a Reset): the library's cached second Gaussian draw when
  // the Reset was pressed (shell/record.js `start.gaussian`), which the replayer puts back before its own Reset.
  readonly gaussian?: number;
}

// One recorded student input (shell/record.js `inputs`).
export interface ErRunInput {
  // `hazbotRun.current().tick` when the event was captured.
  readonly tick: number;
  readonly type: string;
  // "field", or a document-level CSS selector.
  readonly target: string;
  readonly x?: number;
  readonly y?: number;
  // change/input: a boolean (radio, checkbox) or a string; keydown/keyup: {key, code}.
  readonly value?: boolean | string | { readonly key: string; readonly code: string };
  // `env._isRunning` before the event's handlers ran.
  readonly running: boolean;
}

// The shell's episode record (`hazbotRun.record()`), checked. Not to be confused with the run DATA record of
// apps/activity/src/sims/evolution-readiness/run-data.ts (also named ErRunRecord there: the inspector's run line).
export interface ErRunRecord {
  readonly format: typeof ER_RECORD_FORMAT;
  // The incarnation id (`?model=`).
  readonly model: string;
  // `hazbotRandom.seed` (uint32); null when the shell had none.
  readonly seed: number | null;
  // ErLog's build string; null when unknown.
  readonly build: string | null;
  // 0 for the load's episode, +1 at every reset.
  readonly episode: number;
  // Null until the load's start was read (the environment did not exist yet).
  readonly start: ErRunStart | null;
  readonly inputs: readonly ErRunInput[];
  // Steps completed in this episode.
  readonly ticks: number;
  readonly hashEvery: number;
  // hashes[i]: the state hash after tick (i + 1) * hashEvery.
  readonly hashes: readonly number[];
  // The hash at the episode's tick 0; null until taken.
  readonly startHash: number | null;
  readonly running: boolean;
  // The speed slider's value (plan 025 BG7: a viewing fact, not an input); null when absent.
  readonly speed: number | null;
}

export interface ErRunRead extends ErRunRecord {
  readonly state: ErModelState;
}

// A replay frame's read: `hazbotReplay.read()` (unit RP3), plain data, with the model state now.
export interface ErReplayOwnRead {
  readonly ticks: number;
  readonly state: ErModelState;
  readonly [field: string]: unknown;
}

// As stored: `hashes` packed (little-endian uint32s, base64), as the Lab's.
export interface PackedErRunRecord extends Omit<ErRunRecord, "hashes"> {
  readonly hashes: string;
}

interface LiveRunHook {
  format: unknown;
  build: unknown;
  record?: () => unknown;
  modelState(): unknown;
}
interface LiveReplayHook {
  // Plan 025, BG9: the instance's own id, whether it has been used, and the reload of its page.
  id?: unknown;
  used?: () => unknown;
  reloadPage?: () => unknown;
  ready(): unknown;
  load(record: unknown): Promise<unknown>;
  advance(to: number, budgetMs: number): unknown;
  ticks(): unknown;
  read?: () => unknown;
}

const ok = <T>(value: T): Reach<T> => ({ ok: true, value });
const isObj = (x: unknown): x is Record<string, any> => typeof x === "object" && x !== null && !Array.isArray(x);
const finite = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const nonNegInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const uint32 = (x: unknown): x is number => nonNegInt(x) && (x as number) <= 0xffffffff;
const plain = <T>(x: unknown): T => JSON.parse(JSON.stringify(x)) as T;

// ---- Shapes -----------------------------------------------------------------------------

function toSettings(x: unknown): Record<string, string | boolean> | null {
  if (!isObj(x)) return null;
  const out: Record<string, string | boolean> = {};
  for (const [k, v] of Object.entries(x)) {
    if (typeof v !== "string" && typeof v !== "boolean") return null;
    out[k] = v;
  }
  return out;
}

function toStart(x: unknown): ErRunStart | null | undefined {
  if (x === null) return null;
  if (!isObj(x) || (x.via !== "load" && x.via !== "reset")) return undefined;
  let rng: ErRunStart["rng"] = null;
  if (x.rng !== null) {
    if (!isObj(x.rng) || !Number.isInteger(x.rng.model) || !Number.isInteger(x.rng.input)) return undefined;
    rng = { model: x.rng.model, input: x.rng.input };
  }
  const settings = toSettings(x.settings);
  if (!settings) return undefined;
  if (x.gaussian !== undefined && (typeof x.gaussian !== "number" || !Number.isFinite(x.gaussian))) return undefined;
  const gaussian = typeof x.gaussian === "number" ? { gaussian: x.gaussian } : {};
  if (x.leftover === undefined) return { via: x.via, rng, settings, ...gaussian };
  if (!isObj(x.leftover)) return undefined;
  return { via: x.via, rng, settings, leftover: JSON.parse(JSON.stringify(x.leftover)), ...gaussian };
}

function toInput(x: unknown): ErRunInput | null {
  if (!isObj(x) || !nonNegInt(x.tick) || typeof x.type !== "string" || x.type === "" || typeof x.target !== "string" || x.target === "" || typeof x.running !== "boolean") return null;
  const out: { -readonly [K in keyof ErRunInput]: ErRunInput[K] } = { tick: x.tick, type: x.type, target: x.target, running: x.running };
  if (x.x !== undefined || x.y !== undefined) {
    if (!finite(x.x) || !finite(x.y)) return null;
    out.x = x.x;
    out.y = x.y;
  }
  if (x.value !== undefined) {
    const v = x.value as unknown;
    if (typeof v === "string" || typeof v === "boolean") out.value = v;
    else if (isObj(v) && typeof v.key === "string" && typeof v.code === "string") out.value = { key: v.key, code: v.code };
    else return null;
  }
  return out;
}

// The shell's record, checked, in this realm; null when it is not one. Every hash must be a uint32 (a hash the shell
// missed, null, is not a record); how many there are is the saved-runs member's check (reproducibility).
export function toErRunRecord(x: unknown): ErRunRecord | null {
  if (!isObj(x) || x.format !== ER_RECORD_FORMAT || typeof x.model !== "string" || x.model === "") return null;
  if (!(x.seed === null || uint32(x.seed)) || !(x.build === null || typeof x.build === "string")) return null;
  if (!nonNegInt(x.episode) || !nonNegInt(x.ticks) || !Number.isInteger(x.hashEvery) || x.hashEvery < 1) return null;
  if (!Array.isArray(x.hashes) || !x.hashes.every(uint32) || !(x.startHash === null || uint32(x.startHash))) return null;
  if (typeof x.running !== "boolean" || !(x.speed === null || x.speed === undefined || finite(x.speed))) return null;
  const start = toStart(x.start);
  if (start === undefined || !Array.isArray(x.inputs)) return null;
  const inputs = Array.from(x.inputs as unknown[], toInput);
  if (inputs.some((i) => i === null)) return null;
  return {
    format: ER_RECORD_FORMAT,
    model: x.model,
    seed: x.seed,
    build: x.build,
    episode: x.episode,
    start,
    inputs: inputs as ErRunInput[],
    ticks: x.ticks,
    hashEvery: x.hashEvery,
    hashes: [...(x.hashes as number[])],
    startHash: x.startHash,
    running: x.running,
    speed: finite(x.speed) ? x.speed : null,
  };
}

export function toErRunRead(x: unknown): ErRunRead | null {
  const record = toErRunRecord(x);
  const state = isObj(x) ? toErModelState(x.state) : null;
  return record && state ? { ...record, state } : null;
}

// The number of hashes a record of `ticks` ticks holds: one after every `hashEvery` ticks.
export const erHashCount = (r: { readonly ticks: number; readonly hashEvery: number }): number => Math.floor(r.ticks / r.hashEvery);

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

export function packErRun(r: ErRunRecord): PackedErRunRecord {
  const { hashes, ...rest } = r;
  const view = new DataView(new ArrayBuffer(hashes.length * 4));
  hashes.forEach((h, i) => view.setUint32(i * 4, h, true));
  return { ...plain<Omit<ErRunRecord, "hashes">>(rest), hashes: toBase64(new Uint8Array(view.buffer)) };
}

// A stored record unpacked for the replay hook; null when it does not unpack to a record with one hash per
// `hashEvery` ticks.
export function unpackErRun(p: PackedErRunRecord): ErRunRecord | null {
  const bytes = typeof p?.hashes === "string" ? fromBase64(p.hashes) : null;
  if (!bytes || bytes.length % 4 !== 0 || !nonNegInt(p.ticks) || !Number.isInteger(p.hashEvery) || p.hashEvery < 1) return null;
  if (bytes.length / 4 !== erHashCount(p)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const hashes = Array.from({ length: bytes.length / 4 }, (_, i) => view.getUint32(i * 4, true));
  return toErRunRecord({ ...p, hashes });
}

// ---- Going back is a fresh page (plan 025, BG9) ------------------------------------------

// How long a load waits for the reloaded replay page, at most. Below the shared viewer's own bound on a load
// (apps/activity/src/features/replay.ts `RECORD_LOAD_LIMIT_MS`, 120 000 ms, which this package cannot import), so that
// this hook answers with its own reason before the viewer gives up with its generic one.
export const ER_RELOAD_LIMIT_MS = 60_000;
// How often it looks for the new instance.
export const ER_RELOAD_POLL_MS = 50;

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

// The load of `erRunHook.replay` (BG9). A replay page takes one record: the shell's replayer refuses a load on a page
// that has been used (shell/replay.js `used()`; the in-page rewind RP3 built was not exact on every model, RP4). So
// when the instance is used (the shared viewer's backward seek with no usable checkpoint loads the record again on
// the same frame, features/replay.ts `driveTo`), the replay frame's own document is reloaded through its own global
// (`hazbotReplay.reloadPage()`: only reach-in.ts touches the frame's window, and `reach.global` resolves it afresh on
// every call), and the record is loaded into the NEW instance once there is one: a `hazbotReplay` that is not the old
// object, has another `id`, is `ready()` and not `used()`. The wait is bounded by `limitMs`; past it, a reason. While
// the page reloads the hook's `ready` reads false (the old instance says so from the reload on; then there is no
// global until the new page's replay.js runs).
export function erReplayLoad(o: { readonly limitMs?: number; readonly pollMs?: number } = {}): SimRunHook["replay"]["load"] {
  const limitMs = o.limitMs ?? ER_RELOAD_LIMIT_MS;
  const pollMs = o.pollMs ?? ER_RELOAD_POLL_MS;
  const freshInstance = async (reach: Parameters<SimRunHook["replay"]["load"]>[0], old: LiveReplayHook): Promise<LiveReplayHook | string> => {
    if (typeof old.reloadPage !== "function") return "the replay page has been used and cannot be reloaded";
    const oldId = old.id;
    old.reloadPage();
    const t0 = Date.now();
    while (Date.now() - t0 < limitMs) {
      await sleep(pollMs);
      const g = reach.global<LiveReplayHook>("hazbotReplay", "no-replay-hook");
      if (!g.ok) continue;
      const v = g.value;
      try {
        if (v !== old && v.id !== oldId && typeof v.used === "function" && v.ready() === true && v.used() === false) return v;
      } catch {
        // The page is changing under us: look again.
      }
    }
    return `the replay page did not come back ready within ${limitMs} ms of its reload`;
  };
  return async (reach, record) => {
    const h = reach.global<LiveReplayHook>("hazbotReplay", "no-replay-hook");
    if (!h.ok) return `the replay instance cannot be reached: ${h.reason}`;
    try {
      let target = h.value;
      if (typeof target.used === "function" && target.used() === true) {
        const fresh = await freshInstance(reach, target);
        if (typeof fresh === "string") return fresh;
        target = fresh;
      }
      const answer = await target.load(plain(record));
      return answer === null || answer === undefined ? null : String(answer);
    } catch (error) {
      return `the replay instance failed to load the record: ${String((error as Error)?.message ?? error)}`;
    }
  };
}

// ---- The hook ----------------------------------------------------------------------------

const fail = (): Reach<never> => ({ ok: false, reason: "no-run-hook" });

export const erRunHook: SimRunHook = {
  read(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      if (h.value.format !== ER_RUN_HOOK_FORMAT) return fail();
      // A replay frame: the instance's own record (see the header).
      const replay = reach.global<LiveReplayHook>("hazbotReplay", "no-replay-hook");
      if (replay.ok && typeof replay.value.read === "function") {
        const own = plain<unknown>(replay.value.read() ?? null);
        const state = toErModelState(h.value.modelState());
        return isObj(own) && nonNegInt(own.ticks) && state ? ok({ ...own, ticks: own.ticks, state } as ErReplayOwnRead) : fail();
      }
      if (typeof h.value.record !== "function") return fail();
      const raw = h.value.record();
      if (raw === null || raw === undefined) return ok(null);
      const record = toErRunRecord(raw);
      if (!record) return fail();
      // No run in this episode yet (see the header).
      if (record.ticks === 0 && !record.running) return ok(null);
      const state = toErModelState(h.value.modelState());
      return state ? ok({ ...record, state }) : fail();
    } catch {
      return fail();
    }
  },
  modelState(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      if (h.value.format !== ER_RUN_HOOK_FORMAT) return fail();
      const state = toErModelState(h.value.modelState());
      return state ? ok(state) : fail();
    } catch {
      return fail();
    }
  },
  // The shell names its build (log.js BUILD, "er/<pin sha, 7>+<patch count>+<shell version>"; run.js reads it when
  // asked): Evolution Readiness is a static copy with no hashed script name, as the Lab is.
  build(reach) {
    const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
    if (!h.ok) return h;
    try {
      const b = h.value.build;
      return ok(typeof b === "string" && b.length > 0 ? b : null);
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
    // BG9: on a used page, through a reload of the replay frame (erReplayLoad above).
    load: erReplayLoad(),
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
    // Plan 019, unit N2's pair through the shell's replay global. Plan 025, unit RP5: the page offers `checkpoint()`
    // and `restore(cp)` on `hazbotReplay` only for a model whose checkpoints are proven (the shell's
    // replay-checkpoints.js, held to incarnations.json's `replayCheckpoints`); elsewhere `checkpoint` reads null, the
    // viewer keeps none, and a backward seek loads the record again (into a reloaded page, BG9) and advances from
    // tick 0 (plan 025 K12).
    ...replayCheckpoints("hazbotReplay"),
  },
};
