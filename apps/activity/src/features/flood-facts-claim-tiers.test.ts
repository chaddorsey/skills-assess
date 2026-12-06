// @vitest-environment jsdom
// Plan 018, X1 (docs/completion/018-X1.md, finding 2 and "Defects fixed"): the debug handle's
// `flood.snapshot({ claimTiers: true })` carries F4's `claimTiers` part, read-only, as
// buildFloodSnapshot's own `claimTiers` part builds it. Without the option the call is as before.
import type { StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { buildClaimTiersPart } from "../claims/snapshot-part";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { mountFloodFacts } from "./flood-facts";

const PAGE = "a2p1";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, timeInHours: 336, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

let t = 7_000;
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "x1-claim-tiers", runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};

describe("flood.snapshot({ claimTiers: true })", () => {
  let app: HTMLElement;
  beforeEach(() => {
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
  });

  it("adds the claimTiers part as the snapshot builds it, alone or with tiers; without it the snapshot is as before; it writes nothing", () => {
    const ctx = { sim: { key: "flooding-model" } as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never };
    const r = newRecord();
    mountFloodFacts(ctx, r, PAGE, "?sim=flooding-model&page=a2p1&facts=1");
    const debug = (ctx.debug as Record<string, any>).flood;
    for (const e of [started, ended]) r.appendStreamEvent(e);
    const n = r.entries().length;

    const part = debug.snapshot({ claimTiers: true });
    expect(part.claimTiers).toEqual(JSON.parse(JSON.stringify(buildClaimTiersPart(r.entries(), PAGE))));
    expect(part).toEqual(buildFloodSnapshot(r.entries(), PAGE, undefined, { claimTiers: true }));
    expect(part.seenEnough).toBeUndefined();
    const both = debug.snapshot({ tiers: true, claimTiers: true });
    expect(both).toEqual(buildFloodSnapshot(r.entries(), PAGE, undefined, { tiers: true, claimTiers: true }));
    expect(both.seenEnough).toBeDefined();
    expect(both.claimTiers).toEqual(part.claimTiers);
    // Without the option: exactly as before (no claimTiers key).
    expect(debug.snapshot()).toEqual(buildFloodSnapshot(r.entries(), PAGE));
    expect("claimTiers" in debug.snapshot({ tiers: true })).toBe(false);
    expect(r.entries()).toHaveLength(n);
  });
});
