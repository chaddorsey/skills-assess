// Plan 009, unit M2: the wordless tour (features/tour.ts) and the scripts it
// plays (src/scripts/tour-*.hazbot, first-run-reward.hazbot), with the REAL
// record, facts, state, policy, ladder and engine (engine/external/world.testkit),
// a fake dispatcher keeping the real one's contract, and a fake clock. Also
// plan 009 amendment 14: the registered `next-page` script.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ACTION_SPECS,
  DEFAULT_PERMISSIONS,
  WILDFIRE_ANCHORS,
  type Action,
  type EvidenceEntry,
  type StreamEvent,
  type Target,
} from "@hazbot/contracts";
import { MOUNTAIN_ZONE } from "../../../../fixtures/wildfire-model/engine/generate";
import { RUNGS } from "../rungs/rungs";
import { checkPermission } from "../actions/permissions";
import { validateAction } from "../actions/validate";
import { parseScript, type Script } from "../sources/script/language";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { WILDFIRE_PAGE_ORDER } from "./page-change";
import { REWARD_SCRIPT, createTour, isStudentAct, tourScriptName, wordlessOnly, type Tour } from "./tour";
import { mountTour } from "./tour-mount";
import { dropSilentStops } from "./tour-stops";
import { RESULTS, SPARK_A, SPARK_B, endPayload, guardNetwork, load, startPayload, type World } from "../engine/external/world.testkit";

guardNetwork();

const SCRIPTS = wildfireAdapter.scripts!;
// Plan 031, unit V (V3; docs/completion/031-V.md): wildfire no longer registers `first-run-reward` (the owner, 2026-12-16:
// "that celebration shouldn't happen"). The reward mechanism of features/tour.ts is still tested, on wildfire's scripts
// plus the script file itself (WITH_REWARD); that wildfire's own scripts arm nothing is tested below.
const REWARD_TEXT = readFileSync(new URL(`../scripts/${REWARD_SCRIPT}.hazbot`, import.meta.url), "utf8");
const WITH_REWARD: Record<string, string> = { ...SCRIPTS, [REWARD_SCRIPT]: REWARD_TEXT };
const parsed = (name: string): Script => {
  const r = parseScript(SCRIPTS[name]!, wildfireAdapter.vocabulary);
  if (!r.ok) throw new Error(`${name}: ${JSON.stringify(r.errors)}`);
  return r.script;
};
const actionsOf = (s: Script): Action[] =>
  s.steps.flatMap((st) => (st.kind === "on" ? st.steps : [st])).flatMap((st) => (st.kind === "action" ? [st.action] : []));
const TOURS = WILDFIRE_PAGE_ORDER.map((p) => tourScriptName(p));
const MOUNTAINS = { zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B] };

// Anchors that are in the page only once the student has opened something:
// the Setup panel and its steps, and the graph's panel (opened by its tab).
const OPENED_ONLY = new Set(["terrain-panel-container", "terrain-next", "terrain-wind", "right-panel"]);
// The anchors on screen when a page is entered: the vocabulary's, less those
// opened only, less the tools the page's parameters turn off.
function onEntry(page: string): Set<string> {
  const rung = RUNGS.find((r) => r.id === page)!;
  const params = rung.params as Record<string, string>;
  return new Set(
    Object.keys(WILDFIRE_ANCHORS).filter(
      (id) =>
        !OPENED_ONLY.has(id) &&
        !(id === "fireline-button" && params.fireLineAvailable === "false") &&
        !(id === "helitack-button" && params.helitackAvailable === "false"),
    ),
  );
}
const targetName = (t: Target): string =>
  t.kind === "anchor" ? `anchor:${t.id}` : t.kind === "region" ? `region:${t.region.name}:${t.region.index ?? 0}` : `${t.kind}:${JSON.stringify(t)}`;
function targetsOf(s: Script): string[] {
  const out: string[] = [];
  for (const a of actionsOf(s)) {
    if ("target" in a) out.push(targetName(a.target as Target));
    if (a.type === "pulse") out.push(`anchor:${a.anchor}`);
  }
  return [...new Set(out)];
}

describe("the tour scripts (plan 009, M2)", () => {
  // Plan 031, unit V (V3; named edit, was "... registered with the simulation, and the reward", looping over the reward
  // too): the reward is not registered.
  it("one per page in the order A2P3, A2P4, A2P5, registered with the simulation; the reward is not registered (plan 031 V3)", () => {
    expect([...WILDFIRE_PAGE_ORDER]).toEqual(["a2p3", "a2p4", "a2p5"]);
    expect(Object.hasOwn(SCRIPTS, REWARD_SCRIPT)).toBe(false);
    for (const name of TOURS) {
      expect(Object.hasOwn(SCRIPTS, name), name).toBe(true);
      expect(SCRIPTS[name]).toBe(readFileSync(new URL(`../scripts/${name}.hazbot`, import.meta.url), "utf8"));
    }
  });

  it("each holds only wordless actions, by the vocabulary's own `words` flag, all of tier indicate (no hold, cover or operate)", () => {
    // Plan 031, unit V (named edit, was [...TOURS, REWARD_SCRIPT]): the reward is read from its file (WITH_REWARD).
    for (const name of [...TOURS, REWARD_SCRIPT]) {
      const r0 = parseScript(WITH_REWARD[name]!, wildfireAdapter.vocabulary);
      if (!r0.ok) throw new Error(name);
      const s = r0.script;
      const actions = actionsOf(s);
      expect(actions.length, name).toBeGreaterThan(0);
      for (const a of actions) {
        expect(ACTION_SPECS[a.type].words, `${name}: ${a.type}`).toBe(false);
        expect(ACTION_SPECS[a.type].tier, `${name}: ${a.type}`).toBe("indicate");
      }
      expect(wordlessOnly(s), name).toBe(true);
    }
    // The check is not blind: a `say` (or a setPrompt) added to a tour fails it.
    for (const extra of ['say hazbot "Look here"', 'setPrompt activity "What do you think?"']) {
      const r = parseScript(`${SCRIPTS["tour-a2p3"]}\n${extra}\n`, wildfireAdapter.vocabulary);
      expect(r.ok, extra).toBe(true);
      if (r.ok) expect(wordlessOnly(r.script), extra).toBe(false);
    }
  });

  it("the tours use only the wordless set lookAt, pointAt, pulse, clearPulse, goHome; the reward waits for the first run's end and emotes", () => {
    for (const name of TOURS) {
      expect(new Set(actionsOf(parsed(name)).map((a) => a.type)), name).toEqual(new Set(["lookAt", "pointAt", "pulse", "clearPulse", "goHome"]));
      // Each tour tidies up at its end: the pulse cleared, Hazbot home.
      expect(actionsOf(parsed(name)).slice(-2).map((a) => a.type), name).toEqual(["clearPulse", "goHome"]);
    }
    const reward = parseScript(REWARD_TEXT, wildfireAdapter.vocabulary);
    if (!reward.ok) throw new Error("reward");
    expect(reward.script.steps.map((s) => (s.kind === "action" ? s.action : s.kind === "waitFor" ? `wait for ${s.predicate}` : s.kind))).toEqual([
      "wait for sim.runEnded",
      { type: "emote", name: "celebrate" },
    ]);
  });

  it("what each tour pulses is pinned: A2P3 pulses the Spark button, not Start (disabled until a spark is placed), and its last stop is a look at Start", () => {
    const pulsed = (name: string) => actionsOf(parsed(name)).filter((a) => a.type === "pulse").map((a) => (a as { anchor: string }).anchor);
    expect(pulsed("tour-a2p3")).toEqual(["spark-button"]);
    expect(pulsed("tour-a2p4")).toEqual(["right-panel-tab"]);
    expect(pulsed("tour-a2p5")).toEqual(["spark-button"]);
    expect(actionsOf(parsed("tour-a2p3")).slice(-3)).toEqual([{ type: "lookAt", target: { kind: "anchor", id: "start-button" } }, { type: "clearPulse" }, { type: "goHome" }]);
  });

  it("each target a tour names exists on that page when it is entered (and the per-page list is pinned)", () => {
    const expected: Record<string, string[]> = {
      a2p3: ["anchor:terrain-button", "region:zone:0", "region:zone:1", "anchor:spark-button", "anchor:start-button"],
      a2p4: ["anchor:terrain-button", "anchor:right-panel-tab"],
      a2p5: ["region:zone:0", "region:zone:1", "anchor:spark-button"],
    };
    for (const page of WILDFIRE_PAGE_ORDER) {
      const targets = targetsOf(parsed(tourScriptName(page)));
      expect(targets, page).toEqual(expected[page]);
      const rung = RUNGS.find((r) => r.id === page)!;
      for (const t of targets) {
        if (t.startsWith("anchor:")) {
          expect(onEntry(page).has(t.slice("anchor:".length)), `${page} ${t}`).toBe(true);
        } else {
          // Zones: the page's preset has two (plainsTwoZone, mountainTwoZoneFixedTerrain), indexed from 0.
          expect(t, `${page} ${t}`).toMatch(/^region:zone:[01]$/);
          expect((rung.params as Record<string, string>).preset, page).toMatch(/TwoZone/);
        }
      }
    }
  });
});

describe("the registered next-page script (plan 009, amendment 14)", () => {
  it("is the file on disk and, after its wait, uses only the nextPage action", () => {
    expect(SCRIPTS["next-page"]).toBe(readFileSync(new URL("../scripts/next-page.hazbot", import.meta.url), "utf8"));
    const s = parsed("next-page");
    expect(s.steps[0]).toMatchObject({ kind: "waitFor", predicate: "sim.runEnded" });
    const after = s.steps.slice(1);
    expect(after.length).toBeGreaterThan(0);
    for (const st of after) expect(st).toMatchObject({ kind: "action", action: { type: "nextPage" } });
  });
});

describe("the switch", () => {
  const ctx = () => ({ sim: wildfireAdapter, debug: {} as Record<string, unknown>, host: { subscribe: () => () => {} } });
  const actions = { record: { entries: () => [], subscribe: () => () => {} }, dispatcher: { dispatch: () => { throw new Error("nothing may be dispatched"); }, cancelOwner: () => 0 }, hazbotReady: Promise.resolve(true) };
  it("off (no tour=1): no tour is created, nothing is dispatched, no debug entry", () => {
    for (const search of ["", "?engine=causal", "?engine=causal&tour=0", "?tour=true", "?page=a2p5&engine=causal&nextbutton=0"]) {
      const c = ctx();
      const t = mountTour(c as never, actions as never, { ready: () => true }, () => false, () => {}, search);
      expect(t, search).toBeNull();
      expect(c.debug.tour, search).toBeUndefined();
    }
  });
  it("on a simulation with no tour scripts, tour=1 is refused with a stated reason", () => {
    const c = { ...ctx(), sim: { ...wildfireAdapter, key: "flooding-model", scripts: {} } };
    expect(mountTour(c as never, actions as never, { ready: () => true }, () => false, () => {}, "?tour=1")).toBeNull();
    expect(c.debug.tourRefused).toBe('tour=1 is refused: the simulation "flooding-model" has no tour scripts');
  });
});

describe("student acts", () => {
  it("presses, runs, sparks and setup changes stop a tour; the pointer and a run ending by itself do not", () => {
    for (const n of ["SimulationStarted", "SparkButtonClicked", "SparkPlaced", "TerrainPanelButtonClicked", "ZoneUpdated", "WindUpdated", "ChartTabShown", "SimulationRestarted", "SimulationStopped"]) {
      expect(isStudentAct(n), n).toBe(true);
    }
    for (const n of ["SimulationMouseEnter", "SimulationMouseLeave", "SimulationEnded", "AnalysisEngineActivated", "HazbotFeedbackShown"]) {
      expect(isStudentAct(n), n).toBe(false);
    }
  });
});

// ---- The tour on the record, with the engine ---------------------------------

interface TourWorld extends World {
  tour: Tour;
  emit(name: string, data?: unknown): void;
  window(i: number): EvidenceEntry[];
  scriptActions(from?: number, to?: number): Action[];
  posings(): EvidenceEntry[];
  idle: number;
  openReady(): void;
}

// A page as main.ts wires it: the engine's `busy` is the tour's, the tour's
// `onIdle` evaluates the engine. `scripts` replaces the simulation's (a test
// tour); `gated` holds every tour in "waiting" until openReady().
function tourWorld(o: { page: string; scripts?: Record<string, string>; gated?: boolean }): TourWorld {
  let tour: Tour | null = null;
  const w = load({ page: o.page, statements: true, extra: { busy: () => tour?.busy() ?? false } }) as TourWorld;
  const listeners = new Set<(e: StreamEvent) => void>();
  // The host's order: the record hears the stream first, then everyone else.
  w.emit = (name, data = null) => {
    w.ev(name, data);
    const e = { name, data, at: w.clock.now() };
    for (const l of [...listeners]) l(e);
  };
  let gates: (() => void)[] = [];
  w.openReady = () => {
    for (const g of gates.splice(0)) g();
  };
  w.idle = 0;
  tour = createTour({
    record: w.record,
    stream: { subscribe: (l) => (listeners.add(l), () => listeners.delete(l)) },
    scripts: o.scripts ?? SCRIPTS,
    vocabulary: wildfireAdapter.vocabulary,
    dispatch: worldDispatch(w),
    cancelOwner: () => 0,
    ready: () => (o.gated ? new Promise<void>((r) => gates.push(r)) : Promise.resolve()),
    onIdle: () => {
      w.idle++;
      w.engine.evaluate();
    },
    timers: { set: (fn, ms) => w.clock.schedule(fn, ms), clear: (h) => (h as () => void)() },
  });
  w.tour = tour;
  w.window = (i) => {
    const v = tour!.status().visits[i]!;
    return w.record.entries().filter((e) => v.startSeq !== null && v.endSeq !== null && e.seq > v.startSeq && e.seq <= v.endSeq);
  };
  w.scriptActions = (from = 0, to = Infinity) =>
    w.record.entries().flatMap((e) => (e.kind === "action-dispatched" && e.source === "script" && e.seq > from && e.seq <= to ? [e.action] : []));
  w.posings = () => w.record.entries().filter((e) => e.kind === "statement" && e.response === null);
  return w;
}
// The fake dispatcher's contract (as engine/external/world.testkit's): the
// request validated and permission-checked, one record entry per request.
const worldDispatch = (w: World) => (r: { source: "script"; action: Action }) => {
  const v = validateAction(r.action);
  const p = v.ok ? checkPermission(r.source, v.value, DEFAULT_PERMISSIONS) : v;
  const e = v.ok && p.ok
    ? w.record.append({ kind: "action-dispatched", source: r.source, action: v.value })
    : w.record.append({ kind: "action-rejected", source: r.source, action: r.action, code: (p as unknown as { code: never }).code, reason: (p as unknown as { reason: string }).reason });
  const out = Promise.resolve(e.kind === "action-dispatched" ? { ok: true as const, seq: e.seq } : { ok: false as const, seq: e.seq });
  return { accepted: out, completed: out };
};

const flush = () => new Promise<void>((r) => setImmediate(r));
async function run(w: TourWorld, ms = 60_000) {
  w.emit("SimulationStarted", startPayload(MOUNTAINS));
  await w.clock.advance(ms);
  w.emit("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.FLAT_2]));
}
function sparks(w: TourWorld) {
  for (const s of [SPARK_A, SPARK_B]) {
    w.emit("SparkButtonClicked");
    w.emit("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
}
const WORDS = (a: Action) => ACTION_SPECS[a.type].words;

describe("a tour on page entry", () => {
  it("waits from the rung entry until the page is ready, then plays its script to the end with wordless script actions only", async () => {
    const w = tourWorld({ page: "a2p4", gated: true });
    await flush();
    const rungSeq = w.record.entries().find((e) => e.kind === "rung")!.seq;
    expect(w.tour.status()).toMatchObject({ state: "waiting", visits: [{ page: "a2p4", script: "tour-a2p4", rungSeq, startSeq: null, end: null }] });
    expect(w.tour.busy()).toBe(true);
    expect(w.scriptActions()).toEqual([]);
    w.openReady();
    await flush();
    expect(w.tour.status().state).toBe("playing");
    await w.clock.advance(30_000);
    const v = w.tour.status().visits[0]!;
    expect(v).toMatchObject({ end: "finished", stoppedBy: null });
    expect(w.tour.busy()).toBe(false);
    // Plan 031, unit S (S2; named edit; was `actionsOf(parsed("tour-a2p4"))`): the tour plays the script without its stops
    // that neither ring nor show words (features/tour-stops.ts dropSilentStops): a2p4's look and point at Setup go.
    const played = parseScript(dropSilentStops(SCRIPTS["tour-a2p4"]!).text, wildfireAdapter.vocabulary);
    expect(played.ok && actionsOf(played.script).some((a) => "target" in a && targetName(a.target as Target) === "anchor:terrain-button")).toBe(false);
    expect(w.scriptActions(v.startSeq!, v.endSeq!)).toEqual(played.ok ? actionsOf(played.script) : null);
    expect(w.window(0).every((e) => e.kind === "action-dispatched" && e.source === "script" && !WORDS(e.action))).toBe(true);
    expect(w.idle).toBe(1);
  });

  it("the student's first act stops it at once: the pulse is cleared, Hazbot goes home, and the act itself is recorded (nothing blocked it)", async () => {
    const w = tourWorld({ page: "a2p3" });
    await flush();
    await w.clock.advance(1_000);
    expect(w.tour.status().state).toBe("playing");
    w.emit("SimulationStarted", startPayload(MOUNTAINS));
    await flush();
    const v = w.tour.status().visits[0]!;
    expect(v).toMatchObject({ end: "stopped", stoppedBy: "SimulationStarted" });
    expect(w.tour.busy()).toBe(false);
    const started = w.record.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!;
    expect(started.seq).toBeGreaterThan(v.startSeq!);
    expect(started.seq).toBeLessThanOrEqual(v.endSeq!);
    // The tidy-up, then nothing more from the tour.
    expect(w.scriptActions(started.seq).map((a) => a.type)).toEqual(["clearPulse", "goHome"]);
    await w.clock.advance(60_000);
    expect(w.scriptActions(started.seq).map((a) => a.type)).toEqual(["clearPulse", "goHome"]);
    expect(w.scriptActions().every((a) => !WORDS(a))).toBe(true);
  });

  it("the pointer entering the model does not stop it", async () => {
    const w = tourWorld({ page: "a2p5" });
    await flush();
    w.emit("SimulationMouseEnter");
    await w.clock.advance(30_000);
    expect(w.tour.status().visits[0]).toMatchObject({ end: "finished" });
  });

  it("a page change ends the tour (`left`) and the next page's tour starts at its rung entry", async () => {
    const w = tourWorld({ page: "a2p3" });
    await flush();
    await w.clock.advance(500);
    const rung = w.record.setRung("a2p4");
    await flush();
    expect(w.tour.status().visits.map((v) => [v.page, v.end])).toEqual([["a2p3", "left"], ["a2p4", null]]);
    expect(w.tour.status().visits[1]!.rungSeq).toBe(rung.seq);
    expect(w.tour.busy()).toBe(true);
    // Not idle between the two tours: the engine was not told to act in between.
    expect(w.idle).toBe(0);
    await w.clock.advance(30_000);
    expect(w.tour.status().visits[1]).toMatchObject({ end: "finished" });
    // A page with no tour script: none starts.
    w.record.setRung("a3p2");
    await flush();
    expect(w.tour.status().visits).toHaveLength(2);
    expect(w.tour.busy()).toBe(false);
  });
});

describe("statements and tours (amendment 12)", () => {
  // A long test tour, so that the statement row would pose while it plays.
  // Plan 031, unit S (S2; named edit; was "lookAt anchor:spark-button\nwait 300s\nwait 300s\ngoHome\n"): it rings the
  // Spark first, since a stop that neither rings nor shows words is no longer played (features/tour-stops.ts).
  const LONG = "pulse spark-button\nlookAt anchor:spark-button\nwait 300s\nwait 300s\ngoHome\n";

  it("no statement is posed while a tour plays, though the row would pose; one is posed after it, once a run has completed", async () => {
    const w = tourWorld({ page: "a2p5", scripts: { ...SCRIPTS, "tour-a2p5": LONG } });
    await flush();
    expect(w.tour.status().state).toBe("playing");
    // The student acts: the first tour stops. A run completes; the row poses (the first visit).
    sparks(w);
    await flush();
    expect(w.tour.status().visits[0]).toMatchObject({ end: "stopped", stoppedBy: "SparkButtonClicked" });
    await run(w);
    for (let t = 0; t < 600 && w.posings().length === 0; t++) await w.clock.advance(1_000);
    const first = w.posings();
    expect(first).toHaveLength(1);
    const firstEnd = w.record.entries().find((e) => e.kind === "student-event" && e.name === "SimulationEnded")!;
    expect(first[0]!.seq).toBeGreaterThan(firstEnd.seq);

    // A new visit to the page: its tour plays for ten minutes. The row would pose
    // on this visit (one posing per visit), and does not while the tour plays.
    w.record.setRung("a2p5");
    await flush();
    expect(w.tour.status().visits[1]!.end).toBeNull();
    expect(w.tour.status().state).toBe("playing");
    await w.clock.advance(9 * 60_000);
    expect(w.posings()).toHaveLength(1);
    // The proposal path is refused while it plays.
    expect(w.engine.startStatement("ST-W-011", "compare", { source: "model" })).toMatchObject({ ok: false, reason: "episode-open", detail: "a wordless tour is playing" });
    expect(w.engine.startIntent({ name: "indicate", target: "spark-button", rung: 1 } as never, { source: "model" })).toMatchObject({ ok: false, reason: "episode-open" });
    await w.clock.advance(2 * 60_000);
    const v = w.tour.status().visits[1]!;
    expect(v.end).toBe("finished");
    // The tour's window: script actions only, every one wordless; no statement, say or setPrompt.
    const inWindow = w.window(1);
    expect(inWindow.length).toBeGreaterThan(0);
    expect(inWindow.filter((e) => e.kind === "statement")).toEqual([]);
    expect(inWindow.every((e) => e.kind === "action-dispatched" && e.source === "script" && !WORDS(e.action))).toBe(true);
    // After it, by the existing rule, the row poses on this visit. Plan 020, WF2: once a run has completed on this visit
    // (the row no longer poses at a page's entry; the student's run would have stopped a playing tour).
    expect(w.posings()).toHaveLength(1);
    sparks(w);
    await run(w);
    for (let t = 0; t < 600 && w.posings().length === 1; t++) await w.clock.advance(1_000);
    expect(w.posings()).toHaveLength(2);
    expect(w.posings()[1]!.seq).toBeGreaterThan(v.endSeq!);
  });

  it("the same record without a tour poses on that visit inside the same ten minutes (the check above is not blind)", async () => {
    const w = tourWorld({ page: "a2p5", scripts: {} });
    await flush();
    sparks(w);
    await run(w);
    for (let t = 0; t < 600 && w.posings().length === 0; t++) await w.clock.advance(1_000);
    expect(w.posings()).toHaveLength(1);
    w.record.setRung("a2p5");
    await flush();
    // Plan 020, WF2: a run on this visit first.
    sparks(w);
    await run(w);
    for (let t = 0; t < 540 && w.posings().length === 1; t++) await w.clock.advance(1_000);
    expect(w.posings()).toHaveLength(2);
  });

  it("before the session's first completed run nothing is posed, tour or not (amendment 11 unchanged)", async () => {
    const w = tourWorld({ page: "a2p5" });
    await flush();
    await w.clock.advance(30_000);
    expect(w.tour.status().visits[0]).toMatchObject({ end: "finished" });
    await w.clock.advance(10 * 60_000);
    expect(w.posings()).toEqual([]);
  });
});

describe("the reward (R24)", () => {
  // Plan 031, unit V (V3): the fix's test. Fails with "first-run-reward" registered in sims/wildfire-model/scripts.ts.
  it("plan 031 V3: on wildfire's own scripts nothing is armed, and the first completed run brings no emote", async () => {
    const w = tourWorld({ page: "a2p3" });
    await flush();
    expect(w.tour.status().reward).toEqual({ armed: false, fired: false });
    sparks(w);
    await run(w);
    await flush();
    expect(w.record.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "emote")).toEqual([]);
  });

  // Plan 031, unit V (named edit: scripts WITH_REWARD; was wildfire's own, which registered the reward).
  it("at the sitting's first completed run, Hazbot emotes celebrate (script source), after the run's end", async () => {
    const w = tourWorld({ page: "a2p3", scripts: WITH_REWARD });
    await flush();
    expect(w.tour.status().reward).toEqual({ armed: true, fired: false });
    sparks(w);
    await run(w);
    await flush();
    const end = w.record.entries().find((e) => e.kind === "student-event" && e.name === "SimulationEnded")!;
    const emotes = w.record.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "emote");
    expect(emotes).toMatchObject([{ source: "script", action: { type: "emote", name: "celebrate" } }]);
    expect(emotes[0]!.seq).toBeGreaterThan(end.seq);
    expect(w.tour.status().reward).toEqual({ armed: false, fired: true });
    // Once only.
    await run(w);
    await flush();
    expect(w.record.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "emote")).toHaveLength(1);
  });

  it("is not armed when the record already holds a completed run (a reload later in the sitting)", async () => {
    const w = tourWorld({ page: "a2p3", scripts: {} });
    sparks(w);
    await run(w);
    const again = createTour({
      record: w.record,
      stream: { subscribe: () => () => {} },
      // Plan 031, unit V (named edit, was SCRIPTS).
      scripts: WITH_REWARD,
      vocabulary: wildfireAdapter.vocabulary,
      dispatch: worldDispatch(w),
      cancelOwner: () => 0,
      ready: () => new Promise<void>(() => {}),
    });
    expect(again.status().reward).toEqual({ armed: false, fired: false });
    again.dispose();
  });
});
