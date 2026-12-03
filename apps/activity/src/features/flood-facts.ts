// Plan 011, unit F4 (decision D9): flood's facts and snapshot on the page's
// debug handle, behind a NEW page switch `facts=1` (off by default, in the
// style of `statements=1`, `tour=1` and `inspect=1`). Without the switch
// nothing of this exists: main.ts calls `mountFloodFacts`, which returns at
// once.
//
// With it, on a flood page, `window.__hazbot.flood` gets two readers:
//  - `facts()`: deriveFloodFacts(record entries, page) (unit F3);
//  - `snapshot()`: buildFloodSnapshot(record entries, page) (this unit).
// Each is computed on demand from the record and returned as plain JSON.
//
// What this does not do: it adds no `engine` member to the flood adapter
// (`engine=causal` stays refused on flood), calls no policy, dispatches
// nothing, appends nothing to the record, creates no element and sends
// nothing anywhere. Nothing reads the snapshot to act: there is no proposer.
// On another simulation the switch is refused with a stated reason
// (`window.__hazbot.factsRefused`), as `statements=1` is.
import type { FloodFacts, FloodSnapshot } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import type { FeatureContext } from "../main";

export const FLOOD_FACTS_PARAM = "facts";
export const floodFactsOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_FACTS_PARAM) === "1";

const FLOOD_KEY = "flooding-model";

export interface FloodFactsHandle {
  facts(): FloodFacts;
  snapshot(): FloodSnapshot;
}

// Called from main.ts on every page. Returns null, and creates nothing, unless
// the URL carries `facts=1` on a flood page.
export function mountFloodFacts(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  record: Pick<EvidenceRecord, "entries">,
  page: string,
  search: string,
): FloodFactsHandle | null {
  if (!floodFactsOn(search)) return null;
  if (ctx.sim.key !== FLOOD_KEY) {
    const reason = `facts=1 is refused: it is flood's switch, and the simulation is "${ctx.sim.key}"`;
    ctx.debug.factsRefused = reason;
    console.warn(reason);
    return null;
  }
  const handle: FloodFactsHandle = {
    facts: () => JSON.parse(JSON.stringify(deriveFloodFacts(record.entries(), page))) as FloodFacts,
    snapshot: () => buildFloodSnapshot(record.entries(), page),
  };
  ctx.debug.flood = handle;
  return handle;
}
