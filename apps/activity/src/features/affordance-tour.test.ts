// Plan 012, unit G14: the affordance tour chosen at page load
// (features/affordance-tour.ts, `?affordance=<id>`).
//  - off (no affordance=): nothing is created, nothing dispatched, no debug entry;
//  - refused, with a stated reason and nothing dispatched: an unknown id, an
//    affordance with no tour (no anchor), a page its targets are not on, a
//    simulation with no table, tour=1 on the same page;
//  - on: it waits until the page is ready (Hazbot, the bridge, its targets
//    settled in the frame), then plays its script to the end, every request
//    of source `script`, wordless, of the tour's own actions, once.
import { ACTION_SPECS, FLOOD_AFFORDANCES, WILDFIRE_AFFORDANCES, type Action, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { affordanceTourFor, mountAffordanceTour } from "./affordance-tour";

const rungEntry = (page: string): EvidenceEntry => ({ seq: 2, at: 2, rung: page, kind: "rung", enteredRung: page }) as unknown as EvidenceEntry;

function page(sim: typeof wildfireAdapter | typeof floodAdapter, pageId: string) {
  const requests: { source: string; action: Action }[] = [];
  const debug: Record<string, unknown> = {};
  const ctx = { sim, debug, host: { subscribe: () => () => {} } };
  const actions = {
    record: { entries: () => [rungEntry(pageId)], subscribe: () => () => {} },
    dispatcher: {
      dispatch: (r: { source: string; action: Action }) => {
        requests.push(r);
        const done = Promise.resolve({ ok: true as const, seq: 10 + requests.length });
        return { accepted: done, completed: done };
      },
      cancelOwner: () => 0,
    },
    hazbotReady: Promise.resolve(true),
    // Every target is found at the same point inside the frame (settled at once).
    locate: () => ({ x: 50, y: 50 }),
    frameBox: () => ({ x: 0, y: 0, width: 400, height: 300 }),
  };
  const mount = (search: string) => mountAffordanceTour(ctx as never, actions as never, { ready: () => true }, pageId, () => false, () => {}, search);
  return { requests, debug, mount };
}

describe("the switch", () => {
  it("off: no tour, no request, no debug entry", () => {
    for (const search of ["", "?engine=causal", "?tour=1", "?script=tour"]) {
      const p = page(wildfireAdapter, "a2p3");
      expect(p.mount(search), search).toBeNull();
      expect(p.debug.affordanceTour, search).toBeUndefined();
      expect(p.debug.affordanceTourRefused, search).toBeUndefined();
      expect(p.requests).toEqual([]);
    }
  });
  it("refused, with the reason, nothing dispatched", () => {
    const cases: [typeof wildfireAdapter | typeof floodAdapter, string, string, RegExp][] = [
      [wildfireAdapter, "a2p3", "?affordance=nonesuch", /no affordance of wildfire-model has that id/],
      [wildfireAdapter, "a3p4", "?affordance=burn-index", /it has no tour \(no anchor/],
      [floodAdapter, "a2p1", "?affordance=time-period", /it has no tour \(no anchor/],
      [wildfireAdapter, "a2p3", "?affordance=fireline-button", /its tour's targets are not on page a2p3 \(its pages: a4p4, a4p6, a5p5\)/],
      [floodAdapter, "a2p1", "?affordance=levees", /not on page a2p1/],
      [wildfireAdapter, "a2p3", "?affordance=graph&tour=1", /tour=1 is on \(one tour at a time\)/],
    ];
    for (const [sim, pageId, search, why] of cases) {
      const p = page(sim, pageId);
      expect(p.mount(search), search).toBeNull();
      expect(p.debug.affordanceTourRefused, search).toMatch(why);
      expect(p.debug.affordanceTour).toBeUndefined();
      expect(p.requests).toEqual([]);
    }
    expect(affordanceTourFor("connected-bio-spaces", "graph", "p1")).toEqual({ ok: false, reason: 'affordance=graph is refused: the simulation "connected-bio-spaces" has no affordance table' });
  });
});

// Plan 013 (amendment to D5 of 2026-12-05): the flood map has a tour now (the
// owner approved it on 2026-12-05); `?affordance=map` on a2p1 plays it, where
// it was refused "it has no tour (no anchor)". The flood "no tour" refusal stays
// covered above by time-period, which still has none.
describe("flood's map tour (plan 013)", () => {
  // Plan 031, unit S (S2; named edit; was "looks at and points at the river at gauge 1, then at gauge 2, clears and goes
  // home", the requests lookAt, pointAt, lookAt, pointAt, clearPulse, goHome and their two regions): a stop that neither
  // rings a control nor shows words is not played, in every tour (features/tour.ts applies features/tour-stops.ts
  // dropSilentStops to every script it plays); the map tour's two stops are both such, so only its goHome is left.
  it("floodAdapter a2p1 affordance=map: both stops ring nothing and show no words, so only goHome is played", async () => {
    expect(FLOOD_AFFORDANCES.find((a) => a.id === "time-period")!.tour).toBeNull();
    const p = page(floodAdapter, "a2p1");
    const tour = p.mount("?affordance=map");
    expect(tour, String(p.debug.affordanceTourRefused)).not.toBeNull();
    await expect.poll(() => tour!.status().visits[0]?.end ?? null, { timeout: 15_000, interval: 100 }).toBe("finished");
    expect(p.requests.map((r) => r.action.type)).toEqual(["goHome"]);
    for (const r of p.requests) {
      expect(r.source).toBe("script");
      expect(ACTION_SPECS[r.action.type].words).toBe(false);
    }
    expect(p.debug.affordanceTourRefused).toBeUndefined();
    tour!.dispose();
  }, 20_000);
});

describe("on: plays the affordance's tour once the page is ready, wordless, as source script", () => {
  for (const [sim, pageId, id, table] of [
    [wildfireAdapter, "a2p3", "graph", WILDFIRE_AFFORDANCES],
    [floodAdapter, "a2p1", "rain-amount", FLOOD_AFFORDANCES],
  ] as const) {
    it(`${sim.key} ${pageId} affordance=${id}`, async () => {
      const p = page(sim, pageId);
      const tour = p.mount(`?affordance=${id}`);
      expect(tour).not.toBeNull();
      // It waits for "settled" (two checks 250 ms apart), then plays; the script waits 3 s.
      await expect.poll(() => tour!.status().visits[0]?.end ?? null, { timeout: 15_000, interval: 100 }).toBe("finished");
      const types = p.requests.map((r) => r.action.type);
      expect(types).toEqual(["lookAt", "pointAt", "pulse", "clearPulse", "goHome"]);
      for (const r of p.requests) {
        expect(r.source).toBe("script");
        expect(ACTION_SPECS[r.action.type].words).toBe(false);
      }
      const entry = table.find((a) => a.id === id)!;
      expect(p.requests[0]!.action).toEqual({ type: "lookAt", target: { kind: "anchor", id: (entry.targets[0] as { id: string }).id } });
      const status = (p.debug.affordanceTour as { status(): { affordance: string; page: string; readiness: { verdict: string }[]; visits: { script: string }[] } }).status();
      expect(status).toMatchObject({ affordance: id, page: pageId, state: "idle", readiness: [{ verdict: "settled" }], visits: [{ page: pageId, script: `tour-${pageId}`, end: "finished" }] });
      expect(tour!.busy()).toBe(false);
      tour!.dispose();
    }, 20_000);
  }
});
