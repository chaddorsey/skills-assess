// The Evolution Readiness state reader (plan 022, unit ER3; K10, section 6 item 5): the shell's
// `window.hazbotRun` (apps/activity/src/sims/evolution-readiness/shell/run.js), reached only through
// `ReachIn.global` (../../bridge/reach-in.ts), with everything copied into plain data in this realm and shape-checked.
// The hook is the shell's, not a patch (K6, K10). Nothing is pressed, set or listened to inside the frame; the hook's
// three functions only read.
//
// Importable in node: nothing touches `window` when this file is loaded.
import type { Reach, ReachIn } from "../../bridge/reach-in";

// The hook's format that this reader knows (run.js FORMAT).
export const ER_RUN_HOOK_FORMAT = "er-run/1";
// The ticks the hook digests at (run.js DIGEST_TICKS).
export const ER_DIGEST_TICKS = [50, 100] as const;

export interface ErSpeciesCount {
  readonly total: number;
  // trait -> value (as a string) -> count
  readonly by: { readonly [trait: string]: { readonly [value: string]: number } };
}

// `hazbotRun.modelState()` (K10).
export interface ErModelState {
  readonly model: string;
  readonly date: number | null;
  readonly season: string | null;
  readonly running: boolean;
  readonly counts: { readonly [speciesName: string]: ErSpeciesCount };
  readonly settings: { readonly [testId: string]: string | boolean };
}

// `hazbotRun.current()`.
export interface ErRunCurrent {
  readonly model: string;
  readonly seed: number | null;
  readonly tick: number;
  readonly running: boolean;
}

// `hazbotRun.digests()`: sha-256 hex of the canonical model state right after ticks 50 and 100, null until reached.
export interface ErDigests {
  readonly "50": string | null;
  readonly "100": string | null;
}

export interface ErStateRead {
  readonly format: typeof ER_RUN_HOOK_FORMAT;
  readonly build: string | null;
  readonly current: ErRunCurrent;
  readonly state: ErModelState;
  readonly digests: ErDigests;
}

interface LiveRunHook {
  format: unknown;
  build: unknown;
  current(): unknown;
  modelState(): unknown;
  digests(): unknown;
}

const isObj = (x: unknown): x is Record<string, any> => typeof x === "object" && x !== null && !Array.isArray(x);
const nonNegInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const hex64 = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{64}$/.test(x);

function toCount(x: unknown): ErSpeciesCount | null {
  if (!isObj(x) || !nonNegInt(x.total) || !isObj(x.by)) return null;
  const by: Record<string, Record<string, number>> = {};
  for (const [trait, values] of Object.entries(x.by)) {
    if (!isObj(values)) return null;
    const v: Record<string, number> = {};
    for (const [value, n] of Object.entries(values)) {
      if (!nonNegInt(n)) return null;
      v[value] = n;
    }
    by[trait] = v;
  }
  return { total: x.total, by };
}

// The hook's model state, checked, in this realm; null when it is not one.
export function toErModelState(x: unknown): ErModelState | null {
  if (!isObj(x) || typeof x.model !== "string" || typeof x.running !== "boolean" || !isObj(x.counts) || !isObj(x.settings)) return null;
  if (!(x.date === null || (typeof x.date === "number" && Number.isFinite(x.date)))) return null;
  if (!(x.season === null || typeof x.season === "string")) return null;
  const counts: Record<string, ErSpeciesCount> = {};
  for (const [name, c] of Object.entries(x.counts)) {
    const count = toCount(c);
    if (!count) return null;
    counts[name] = count;
  }
  const settings: Record<string, string | boolean> = {};
  for (const [id, v] of Object.entries(x.settings)) {
    if (typeof v !== "string" && typeof v !== "boolean") return null;
    settings[id] = v;
  }
  return { model: x.model, date: x.date, season: x.season, running: x.running, counts, settings };
}

export function toErRunCurrent(x: unknown): ErRunCurrent | null {
  if (!isObj(x) || typeof x.model !== "string" || !nonNegInt(x.tick) || typeof x.running !== "boolean") return null;
  if (!(x.seed === null || (nonNegInt(x.seed) && x.seed <= 0xffffffff))) return null;
  return { model: x.model, seed: x.seed, tick: x.tick, running: x.running };
}

export function toErDigests(x: unknown): ErDigests | null {
  if (!isObj(x)) return null;
  const a = x["50"];
  const b = x["100"];
  if (!(a === null || hex64(a)) || !(b === null || hex64(b))) return null;
  return { "50": a, "100": b };
}

const fail = (): Reach<never> => ({ ok: false, reason: "no-run-hook" });

// One read of the shell's hook: `no-run-hook` when it is missing, of another format, or returns something else.
export function readErState(reach: Pick<ReachIn, "global">): Reach<ErStateRead> {
  const h = reach.global<LiveRunHook>("hazbotRun", "no-run-hook");
  if (!h.ok) return h;
  try {
    if (h.value.format !== ER_RUN_HOOK_FORMAT) return fail();
    const current = toErRunCurrent(h.value.current());
    const state = toErModelState(h.value.modelState());
    const digests = toErDigests(h.value.digests());
    if (!current || !state || !digests) return fail();
    const build = typeof h.value.build === "string" ? h.value.build : null;
    return { ok: true, value: { format: ER_RUN_HOOK_FORMAT, build, current, state, digests } };
  } catch {
    return fail();
  }
}
