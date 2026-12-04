// @vitest-environment jsdom
// Plan 012, unit G11: flood's claims part behind the existing `facts=1` mount.
// `__hazbot.flood.snapshot()` with no argument is what it was (plan 011, F4);
// `snapshot({ claims: true })` supplies flood's claim table and adds `claims`,
// validated by the flood schema. Nothing is written to the record, no element
// is created, and nothing acts on it: flood has no proposer.
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, type StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { checkSchema } from "../engine/external/schema-check";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import schema from "../sims/flooding-model/facts/snapshot.schema.json";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { mountFloodFacts } from "./flood-facts";

const PAGE = "a2p1";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });

describe("facts=1: the claims part on flood's debug handle", () => {
  it("snapshot() is unchanged; snapshot({ claims: true }) adds `claims` and validates; snapshot({ claims: true, interest }) echoes it; nothing is written", () => {
    document.body.replaceChildren();
    const app = document.createElement("div");
    document.body.append(app);
    const ctx = { sim: { key: "flooding-model" } as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never };
    let t = 1_000;
    const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "g11-test", runLifecycle: floodRunLifecycle });
    r.setRung(PAGE);
    mountFloodFacts(ctx, r, PAGE, "?sim=flooding-model&page=a2p1&facts=1");
    const debug = (ctx.debug as Record<string, any>).flood;
    r.appendStreamEvent(ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] }));
    r.appendStreamEvent(ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } }));
    const n = r.entries().length;
    const before = app.outerHTML;

    expect(JSON.stringify(debug.snapshot())).toBe(JSON.stringify(buildFloodSnapshot(r.entries(), PAGE)));
    expect("claims" in debug.snapshot()).toBe(false);

    const s = debug.snapshot({ claims: true });
    expect(s).toEqual(buildFloodSnapshot(r.entries(), PAGE, { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS }));
    expect(checkSchema(schema, s)).toEqual([]);
    expect(s.claims.sim).toBe("flooding-model");
    expect(s.claims.page).toBe(PAGE);
    expect(s.claims.interest).toBeNull();
    // Plan 012, G12: no menu unless one is named; reach still lists what is within reach.
    expect(s.claims.menusFor).toEqual([]);
    expect(s.claims.menus).toEqual([]);
    expect(s.claims.reach.withinReach.length).toBeGreaterThan(0);
    const named = debug.snapshot({ claims: true, menusFor: s.claims.reach.withinReach });
    expect(named).toEqual(buildFloodSnapshot(r.entries(), PAGE, { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS, menusFor: s.claims.reach.withinReach }));
    expect(checkSchema(schema, named)).toEqual([]);
    expect(named.claims.menus.map((m: { claim: string }) => m.claim)).toEqual(s.claims.reach.withinReach);
    // Flood's menus offer nothing a proposal can set going (no engine, no proposer).
    for (const m of named.claims.menus) for (const i of m.items) expect(i.channels, `${m.claim} ${i.move}`).not.toContain("proposal");

    const withInterest = debug.snapshot({ claims: true, interest: { settings: ["storm-length"] } });
    expect(withInterest.claims.interest).toEqual({ settings: ["storm-length"], statements: [] });
    expect(checkSchema(schema, withInterest)).toEqual([]);

    expect(r.entries()).toHaveLength(n);
    expect(app.outerHTML).toBe(before);
  });
});
