// @vitest-environment jsdom
// Plan 031 unit M (M1; docs/completion/031-M.md): "Change my mind" on wildfire through the REAL mounts, as main.ts mounts
// them on a wildfire page with wildfire's profile (cmm=1, family=1, no situations=1): the claim cards, the engine card and
// the family's posers (features/statement.ts mountStatement), the causal engine (features/engine.ts mountEngine), the
// session (features/change-my-mind.ts mountChangeMyMind) and the counterclaims' schedule on the engine's page
// (mountEngineCounterclaims: engine/external/engine-counterclaims.ts over the family-neutral raiser and wildfire's arc
// reader). Driven LIVE on a record that grows after the mount (the harness of features/engine-arc-wildfire.test.ts).
import type { ActionRequest } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { isProvePosing } from "../evidence/prove";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { mountChangeMyMind } from "./change-my-mind";
import { mountEngine, mountEngineCounterclaims } from "./engine";
import { mountStatement, type StatementFamily } from "./statement";
import { mountWildfireClaims } from "./wildfire-claims";

type Zone = readonly [string, string, string];
const MOUNTAINS: Zone = ["Mountains", "Shrub", "Mild Drought"];
const BOTTOM = { x: 0.25, y: 0.9, zoneIdx: 0, tpi: [-900, -700, -500] };
const TOP = { x: 0.75, y: 0.1, zoneIdx: 1, tpi: [900, 700, 500] };
const startPayload = (zones: readonly Zone[], sparks: readonly unknown[]) => ({
  zones: zones.map(([terrainType, vegetation, droughtLevel]) => ({ terrainType, vegetation, droughtLevel })),
  zonesCount: zones.length,
  sparks,
  heightmapMaxElevation: 20000,
  tpiMarginFraction: 0.02,
  windSpeed: 0,
  windDirection: 0,
  wind: { speed: 0, direction: 0, scaleFactor: 0.2 },
});
const zoneOut = (zoneIndex: number, burnRates: number[], burnPercentage: number) => ({ zoneIndex, burnPercentage, burnedAcres: burnPercentage * 1100, burnRates, maxBurnRate: Math.max(...burnRates), timeOfMaxBurnRate: 2 });
// The bottom zone faster (ST-W-011 supported; its four spark-place misconceptions discounted), or the two alike.
const SLOPE = [zoneOut(0, [0.0114, 0.3, 0.6, 0.2, 0], 12), zoneOut(1, [0.0116, 0.07, 0.12, 0.05, 0], 3.0)];
const ALIKE = [zoneOut(0, [0.0114, 0.07, 0.12, 0.05, 0], 3.0), zoneOut(1, [0.0114, 0.07, 0.12, 0.05, 0], 3.0)];
const endPayload = (zones: ReturnType<typeof zoneOut>[]) => ({ reason: "ByItself", outcome: { durationMinutes: 3000, durationHours: 50, zones, towns: [] } });
const BASE = "?sim=wildfire-model&engine=causal&claims=1&triads=1&family=1&ask=1&notebook=1&starters=1&cards=1&cmm=1";
const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(1_795_154_100_000);
});
afterEach(() => vi.useRealTimers());

function page(pageId: string, search: string) {
  window.history.replaceState(null, "", `/${search}&page=${pageId}`);
  const record: EvidenceRecord = createRecord({ store: createMemoryStore(), now: () => Date.now(), sessionId: "wf-cmm" });
  record.setRung(pageId);
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const full = `${search}&page=${pageId}`;
  const ctx = { sim: wildfireAdapter as never, surface: createSurface(app), debug: {} as Record<string, any> as never } as unknown as Parameters<typeof mountEngine>[0];
  const actions = { record, dispatcher: { dispatch }, bindAssist: () => {} } as unknown as Actions;
  mountWildfireClaims(ctx, record, pageId, full);
  const statements = mountStatement(ctx, record, { siblings: ["chick", "crocodile", "rabbit"], dispatch } as unknown as StatementFamily, full);
  mountEngine(ctx, actions, statements);
  const family = { ids: ["chick", "crocodile", "rabbit"] as const, loading: Promise.resolve({}) };
  const cmm = mountChangeMyMind(ctx, record, pageId, full, { family, dispatch, root: app });
  const source = mountEngineCounterclaims(ctx, actions, cmm);
  const debug = ctx.debug as Record<string, any>;
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: Date.now() });
  const quiet = async (ms: number) => {
    for (let k = 0; k < ms / 500; k++) {
      vi.advanceTimersByTime(500);
      await flush();
    }
  };
  let runs = 0;
  const run = async (out: ReturnType<typeof zoneOut>[]) => {
    if (runs++ > 0) ev("SimulationRestarted");
    ev("SimulationStarted", startPayload([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP]));
    await quiet(40_000);
    ev("SimulationEnded", endPayload(out));
    await flush();
  };
  for (const s of [BOTTOM, TOP]) {
    ev("SparkButtonClicked");
    ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
  const decisions = (): string[] => (debug.counterclaims?.decisions?.() ?? []).map((d: { claim: string; outcome: string; why?: string }) => `${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  return { record, requests, debug, cmm, source, run, quiet, decisions };
}

describe("plan 031 M1: Change my mind on wildfire's engine page (a2p5)", () => {
  it("mounted by wildfire's profile switches (no statements=1, no situations=1): the session and its schedule", () => {
    const p = page("a2p5", BASE);
    expect(p.debug.cmmRefused).toBeUndefined();
    expect(p.cmm).not.toBeNull();
    expect(p.source).not.toBeNull();
  });

  it("a run whose bottom zone burns faster (ST-W-011 shown) -> after the quiet gap, ONE counterclaim posed at a sibling's table (a spark-place misconception), the rest suppressed for the visit", async () => {
    const p = page("a2p5", BASE);
    await p.run(SLOPE);
    await p.quiet(90_000);
    const d = p.decisions();
    expect(d.filter((x) => x.endsWith("delivered"))).toHaveLength(1);
    const claim = d.find((x) => x.endsWith("delivered"))!.split(" ")[0]!;
    expect(["ST-W-012", "ST-W-013", "ST-W-014", "ST-W-015"]).toContain(claim);
    expect(d.filter((x) => x.includes("suppressed")).every((x) => /budget: one counterclaim already this visit|a card for the same claim this visit/.test(x))).toBe(true);
    // PW1's mark, then the table.
    const posing = p.record.entries().find((e) => e.kind === "statement" && e.response === null && e.statementId === claim && isProvePosing(p.record.entries(), e));
    expect(posing).toBeDefined();
    expect(p.requests.some((q) => q.action.type === "changeMyMind" && (q.action as { idea: string }).idea === claim)).toBe(true);
  });

  it("a run whose zones burn alike: nothing raised", async () => {
    const p = page("a2p5", BASE);
    await p.run(ALIKE);
    await p.quiet(90_000);
    expect(p.decisions()).toEqual([]);
    expect(p.requests.some((q) => q.action.type === "changeMyMind")).toBe(false);
  });

  it("cmm=0: no session, no schedule, no counterclaim", async () => {
    const p = page("a2p5", BASE.replace("&cmm=1", "&cmm=0"));
    expect(p.cmm).toBeNull();
    expect(p.source).toBeNull();
    await p.run(SLOPE);
    await p.quiet(60_000);
    expect(p.requests.some((q) => q.action.type === "changeMyMind")).toBe(false);
  });
});
