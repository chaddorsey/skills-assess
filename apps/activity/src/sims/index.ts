// The simulation registry (plan 004, unit S1; K8). One adapter per key in
// `upstream.lock.json`. No key means wildfire; an unknown key is a stated
// error naming the key and the known keys, never a silent fallback.

import type { SimAdapter } from "@hazbot/contracts";
import { WILDFIRE_KEY, wildfireAdapter } from "./wildfire-model/adapter";
import { FLOOD_KEY, floodAdapter } from "./flooding-model/adapter";
import { CBIO_KEY, cbioAdapter } from "./connected-bio-spaces/adapter";
import { LAB_KEY, labAdapter } from "./lab/adapter";
import { ER_KEY, erAdapter } from "./evolution-readiness/adapter";

export const DEFAULT_SIM_KEY = WILDFIRE_KEY;

export const SIMS: { readonly [key: string]: SimAdapter } = {
  [WILDFIRE_KEY]: wildfireAdapter,
  [FLOOD_KEY]: floodAdapter,
  [CBIO_KEY]: cbioAdapter,
  // Plan 022, unit ER2: the Evolution Readiness simulations (`?sim=evolution-readiness&page=<incarnation id>`). Placed
  // before the Lab so that the Lab stays the last key (sims/lab/adapter.test.ts pins `SIM_KEYS.at(-1)` to "lab").
  [ER_KEY]: erAdapter,
  // Plan 016, unit L0: the Lab water model, stand-alone (`?sim=lab&page=a2p5|a3p2`).
  [LAB_KEY]: labAdapter,
};

export const SIM_KEYS: readonly string[] = Object.keys(SIMS);

export type SimLookup =
  | { readonly ok: true; readonly key: string; readonly adapter: SimAdapter }
  | { readonly ok: false; readonly key: string; readonly known: readonly string[]; readonly message: string };

// `key` is the URL's `sim` parameter as read: null or undefined when absent.
// An empty string is a key that was given, and is unknown.
export function simByKey(key?: string | null): SimLookup {
  const wanted = key ?? DEFAULT_SIM_KEY;
  const adapter = Object.hasOwn(SIMS, wanted) ? SIMS[wanted] : undefined;
  if (adapter) return { ok: true, key: wanted, adapter };
  return {
    ok: false,
    key: wanted,
    known: SIM_KEYS,
    message: `Unknown simulation "${wanted}". Known simulations: ${SIM_KEYS.join(", ")}.`,
  };
}
