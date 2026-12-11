// Plan 025, unit RP4: one scripted sequence per Evolution Readiness incarnation, for er-replay.spec.ts.
//
// Each script is what a student does, pressed for real by Playwright (trusted events): `first` is the load's episode
// (its setup presses, Start, inputs while the model runs that between them use every control the incarnation has, a
// Stop, a resume, on to about tick 200, a Stop); `second` is a short episode after a Reset (BG8: setup presses, Start,
// one input while running, a Stop near tick 60). The spec presses Reset between the two.
//
// The controls of each page are those of shell/markup.js: the toolbar (TOOLBARS: play, pause, add-<name> and
// remove-<name>, info, carry, reset) and the page's own controls (PAGES[*].body: the arrows, the mountain and
// highlight radios, build-button, remove-button, make-graph, chart-visibility, the rain dialog). Left out:
// `fullscreen-button` (dam-plants; the browser's full screen, no model state) and the speed slider (BG7: not an input).
//
// Steps (the spec's `runSteps` performs them):
//   press <testid>     a click on `[data-testid="<testid>"]` (a toolbar button or a page control)
//   start | stop       a click on Play when the model is not running / on Pause when it is (a model that stopped
//                      itself is not stopped again)
//   field fx fy        a click on the field at (fx, fy) fractions of the environment's width and height
//   organism [species] a click on an organism (the first whose species name contains `species`, else the nth agent):
//                      the info tool's target, the hawk's strike
//   move fx fy         a pointer move over the field (the hawk follows it)
//   drag [species]     the carry tool: press on an organism, move by (dfx, dfy) of the field in 5 moves, release
//   type <testid> key  focus the control (no event of the model's), then a real key press (a <select>'s type-ahead)
//   until <tick>       wait (the model running) until the step counter reaches `tick` or the model stops by itself

import type { Frame, Page } from "@playwright/test";
import { expect } from "../../../tools/e2e/fixtures";

export type Step =
  | { readonly do: "press"; readonly testid: string }
  | { readonly do: "start" }
  | { readonly do: "stop" }
  | { readonly do: "field"; readonly fx: number; readonly fy: number }
  | { readonly do: "organism"; readonly species?: string; readonly nth?: number }
  | { readonly do: "move"; readonly fx: number; readonly fy: number }
  | { readonly do: "drag"; readonly species?: string; readonly nth?: number; readonly dfx: number; readonly dfy: number }
  | { readonly do: "type"; readonly testid: string; readonly key: string }
  | { readonly do: "until"; readonly tick: number };

export interface Script {
  readonly first: readonly Step[];
  readonly second: readonly Step[];
}

const tap = (testid: string): Step => ({ do: "press", testid });
const start: Step = { do: "start" };
const stop: Step = { do: "stop" };
const field = (fx: number, fy: number): Step => ({ do: "field", fx, fy });
const organism = (species?: string, nth?: number): Step => ({ do: "organism", species, nth });
const move = (fx: number, fy: number): Step => ({ do: "move", fx, fy });
const drag = (species: string | undefined, dfx: number, dfy: number): Step => ({ do: "drag", species, dfx, dfy });
const type = (testid: string, key: string): Step => ({ do: "type", testid, key });
const until = (tick: number): Step => ({ do: "until", tick });

// The common shape: setup; Start; until 40, inputs A; until 90, inputs B; Stop; paused inputs; resume; until 200; Stop.
const episode = (setup: Step[], a: Step[], b: Step[], paused: Step[] = []): Step[] => [
  ...setup,
  start,
  until(40),
  ...a,
  until(90),
  ...b,
  stop,
  ...paused,
  start,
  until(200),
  stop,
];
// After Reset: setup; Start; until 20, one input; until 60; Stop.
const short = (setup: Step[], input: Step[]): Step[] => [...setup, start, until(20), ...input, until(60), stop];

// Seed packets on the field (an add button whose library mode is "click the field to plant").
const plant = (testid: string, ...points: [number, number][]): Step[] => [tap(testid), ...points.map(([x, y]) => field(x, y))];

export const ER_REPLAY_INPUTS: { readonly [id: string]: Script } = {
  "five-sunlight-one-plant": {
    first: episode(plant("add-seeds", [0.1, 0.6], [0.3, 0.6]), plant("add-seeds", [0.5, 0.6]), [field(0.7, 0.6), field(0.9, 0.6)]),
    second: short(plant("add-seeds", [0.5, 0.6]), [field(0.3, 0.6)]),
  },
  "five-sunlight-three-plants": {
    first: episode(plant("add-seeds-1", [0.1, 0.6], [0.3, 0.6]), plant("add-seeds-2", [0.5, 0.6]), plant("add-seeds-3", [0.7, 0.6])),
    second: short(plant("add-seeds-2", [0.3, 0.6]), plant("add-seeds-1", [0.9, 0.6])),
  },
  "five-sunlight-three-plants-graph": {
    first: episode(plant("add-seeds-1", [0.1, 0.6]), [...plant("add-seeds-2", [0.5, 0.6]), tap("make-graph")], plant("add-seeds-3", [0.7, 0.6])),
    second: short(plant("add-seeds-3", [0.3, 0.6]), [tap("make-graph")]),
  },
  "five-water-three-plants": {
    first: episode(
      [...plant("add-seeds-x", [0.1, 0.6], [0.3, 0.6]), ...plant("add-seeds-y", [0.5, 0.6])],
      [...plant("add-seeds-z", [0.7, 0.6]), tap("info"), organism()],
      [tap("carry"), drag(undefined, 0.2, 0)],
      [drag(undefined, 0.4, 0)],
    ),
    second: short(plant("add-seeds-y", [0.3, 0.6]), [tap("carry"), drag(undefined, 0.4, 0)]),
  },
  "field-three-plants-breed-true": {
    first: episode(plant("add-seeds-1", [0.2, 0.5], [0.3, 0.6]), [...plant("add-seeds-2", [0.5, 0.5]), tap("info"), organism()], plant("add-seeds-3", [0.7, 0.4])),
    second: short(plant("add-seeds-3", [0.4, 0.4]), [tap("info"), organism()]),
  },
  "three-sunlight": {
    first: episode(plant("add-seeds", [0.2, 0.6], [0.5, 0.6]), [field(0.8, 0.6), tap("info"), organism()], [tap("carry"), drag(undefined, 0.3, 0)], [drag(undefined, -0.2, 0)]),
    second: short(plant("add-seeds", [0.2, 0.6]), [tap("carry"), drag(undefined, 0.5, 0)]),
  },
  "field-one-plant-one-sunlight": {
    first: episode(plant("add-seeds", [0.2, 0.5], [0.4, 0.5]), [field(0.6, 0.5), tap("info"), organism()], [field(0.8, 0.4)]),
    second: short(plant("add-seeds", [0.3, 0.5]), [tap("info"), organism()]),
  },
  "field-one-plant-variation": {
    first: episode(plant("add-seeds", [0.2, 0.5], [0.4, 0.5]), [field(0.6, 0.5), tap("info"), organism()], [tap("add-seeds"), field(0.8, 0.4)]),
    second: short(plant("add-seeds", [0.3, 0.5]), [tap("info"), organism()]),
  },
  "field-water-one-plant-variation": {
    first: episode(plant("add-seeds", [0.2, 0.5], [0.4, 0.5]), [field(0.6, 0.5), tap("info"), organism()], [tap("add-seeds"), field(0.8, 0.4)]),
    second: short(plant("add-seeds", [0.3, 0.5]), [field(0.6, 0.5)]),
  },
  "rabbit-controllable": {
    first: episode([tap("right")], [tap("up"), tap("up"), tap("left")], [tap("down"), tap("right"), tap("right")], [tap("left")]),
    second: short([tap("down")], [tap("left"), tap("up")]),
  },
  "rabbit-controllable-multi": {
    first: episode([tap("right")], [tap("up"), tap("up"), tap("left")], [tap("down"), tap("right"), tap("right")], [tap("left")]),
    second: short([tap("down")], [tap("left"), tap("up")]),
  },
  "hawk-controllable": {
    first: episode([move(0.5, 0.5)], [move(0.3, 0.3), organism("rabbit"), move(0.6, 0.4)], [organism("rabbit", 3), move(0.2, 0.7)], [move(0.8, 0.2)]),
    second: short([move(0.4, 0.6)], [organism("rabbit"), move(0.5, 0.5)]),
  },
  "hawk-rabbit-evolution": {
    first: episode([tap("add-grass"), tap("add-rabbits")], [tap("add-hawks"), tap("info"), organism("rabbit")], [tap("add-grass"), tap("add-rabbits")]),
    second: short([tap("add-grass"), tap("add-rabbits")], [tap("add-hawks")]),
  },
  "mountain-sunlight-variation": {
    first: episode([tap("add-seeds"), tap("add-seeds")], [tap("mountains3"), tap("chart-visibility")], [tap("mountains5"), tap("info"), organism(), tap("add-seeds")], [tap("chart-visibility")]),
    second: short([tap("mountains2"), tap("add-seeds")], [tap("mountains4")]),
  },
  "mountain-sunlight-variation-chart": {
    first: episode([tap("add-seeds"), tap("add-seeds")], [tap("mountains3"), tap("info"), organism()], [tap("mountains5"), tap("add-seeds")]),
    second: short([tap("mountains2"), tap("add-seeds")], [tap("mountains4")]),
  },
  "grass-variation": {
    first: episode([type("water-level-select", "m"), tap("rain-ok"), tap("add-grass")], [tap("add-grass"), field(0.5, 0.5)], [field(0.3, 0.3)]),
    second: short([type("water-level-select", "l"), tap("rain-ok"), tap("add-grass")], [field(0.6, 0.6)]),
  },
  "grass-rabbits-variation": {
    first: episode([tap("add-grass-a")], [tap("add-grass-b")], [tap("add-grass-c")]),
    second: short([tap("add-grass-b")], [tap("add-grass-c")]),
  },
  "dam-plants-rabbits": {
    first: episode([tap("add-grass"), tap("add-rabbits")], [tap("build-button"), tap("highlight-big")], [tap("info"), organism("rabbit"), tap("highlight-small"), tap("add-rabbits")], [tap("highlight-none")]),
    second: short([tap("add-grass"), tap("add-rabbits")], [tap("build-button"), tap("highlight-medium")]),
  },
  "dam-plants-rabbits-reverse": {
    first: episode([tap("highlight-medium")], [tap("remove-button"), tap("info"), organism("rabbit")], [tap("highlight-big")], [tap("highlight-none")]),
    second: short([tap("highlight-small")], [tap("remove-button")]),
  },
  "super-model-foxes-open": {
    first: episode([tap("add-grass"), tap("add-rabbits")], [tap("add-hawks"), tap("add-foxes"), tap("remove-grass")], [tap("remove-rabbits"), tap("remove-hawks"), tap("remove-foxes"), tap("info"), organism("rabbit")]),
    second: short([tap("add-grass"), tap("add-rabbits")], [tap("add-foxes")]),
  },
  "super-model-no-foxes": {
    first: episode([tap("add-grass"), tap("add-rabbits")], [tap("add-hawks"), tap("remove-grass")], [tap("remove-rabbits"), tap("remove-hawks"), tap("info"), organism("rabbit")]),
    second: short([tap("add-grass"), tap("add-rabbits")], [tap("add-hawks")]),
  },
  "dam-plants": {
    first: episode([tap("add-grass")], [tap("build-button"), tap("highlight-big")], [tap("info"), organism(), tap("highlight-small")], [tap("highlight-none")]),
    second: short([tap("add-grass")], [tap("build-button")]),
  },
  "hawk-rabbit-snow": {
    first: episode([tap("add-white")], [tap("add-brown"), tap("info"), organism("rabbit")], [tap("add-white")]),
    second: short([tap("add-brown")], [tap("add-white")]),
  },
  "hawk-rabbit-brown": {
    first: episode([tap("mountains5"), tap("add-rabbits")], [tap("mountains4"), tap("add-rabbits")], [tap("info"), organism("rabbit"), tap("mountains1"), tap("add-rabbits")]),
    second: short([tap("mountains4"), tap("add-rabbits")], [tap("add-rabbits")]),
  },
};

// ---- performing the steps (shared by er-replay.spec.ts) -----------------------------------------------------------

export const tick = (f: Frame): Promise<number> => f.evaluate(() => (window as any).hazbotRun.current().tick);
export const running = (f: Frame): Promise<boolean> => f.evaluate(() => Boolean((window as any).model.env._isRunning));

// The frame's offset in the page (the host's iframe), to turn frame coordinates into page coordinates.
async function frameOffset(page: Page): Promise<{ x: number; y: number }> {
  const box = await page.locator("#sim").boundingBox();
  return { x: box?.x ?? 0, y: box?.y ?? 0 };
}

// The page point of an environment point (the library's view rectangle and scale).
async function fieldPoint(page: Page, f: Frame, ex: number, ey: number): Promise<{ x: number; y: number }> {
  const p = await f.evaluate(([x, y]) => {
    const env = (window as any).model.env;
    const r = env.getView().view.getBoundingClientRect();
    const s = r.width / env.width;
    return { x: r.x + x * s, y: r.y + y * s };
  }, [ex, ey] as const);
  const o = await frameOffset(page);
  return { x: o.x + p.x, y: o.y + p.y };
}

async function envSize(f: Frame): Promise<{ w: number; h: number }> {
  return f.evaluate(() => ({ w: (window as any).model.env.width, h: (window as any).model.env.height }));
}

// An organism's environment point: the nth whose species name contains `species` (else any), preferring those the
// library's hit test (env.getAgentAt, read only) finds at their own location.
async function organismAt(f: Frame, species: string | undefined, nth: number): Promise<{ x: number; y: number } | null> {
  return f.evaluate(([sp, n]) => {
    const agents = ((window as any).model.env.agents as any[]).filter((a) => {
      const name = a && a.species && typeof a.species.speciesName === "string" ? a.species.speciesName.toLowerCase() : "";
      return sp ? name.includes(sp) : true;
    });
    if (agents.length === 0) return null;
    // Prefer organisms the library's own hit test finds at their location (what the info and carry tools use).
    const env = (window as any).model.env;
    const hit = agents.filter((a) => {
      try {
        const l = a.getLocation();
        return env.getAgentAt(l.x, l.y) === a;
      } catch {
        return false;
      }
    });
    const list = hit.length > 0 ? hit : agents;
    const a = list[Math.min(n, list.length - 1)];
    const loc = a.getLocation();
    return { x: loc.x, y: loc.y };
  }, [species ?? "", nth] as const);
}

// A message box the model showed: the student closes it with its Ok button (a real press, recorded like any other).
async function dismissMessages(page: Page, f: Frame): Promise<void> {
  for (let i = 0; i < 3; i++) {
    const ok = f.locator(".message-box .button").first();
    if ((await ok.count()) === 0 || !(await ok.isVisible())) return;
    await pressAt(page, f, ok);
  }
}

// A real click at the centre of `locator` (through page.mouse: whatever is on top there receives it).
async function pressAt(page: Page, f: Frame, locator: ReturnType<Frame["locator"]>): Promise<void> {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox({ timeout: 5_000 });
  if (!box) throw new Error(`no box for ${locator}`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

export async function press(page: Page, f: Frame, testid: string): Promise<void> {
  await dismissMessages(page, f);
  const el = f.locator(`[data-testid="${testid}"]`).first();
  try {
    await el.click({ timeout: 5_000 });
  } catch {
    await pressAt(page, f, el);
  }
}

export async function runSteps(page: Page, f: Frame, steps: readonly Step[]): Promise<void> {
  const size = await envSize(f);
  for (const s of steps) {
    switch (s.do) {
      case "press":
        await press(page, f, s.testid);
        break;
      case "start":
        if (!(await running(f))) await press(page, f, "play");
        break;
      case "stop":
        // A model that restarts itself from its own code (field-three-plants-breed-true's winter message: its Ok calls
        // env.start()) leaves the toolbar showing Play while it runs; a student presses Play (the toolbar then shows
        // Pause) and then Pause.
        for (let i = 0; i < 3 && (await running(f)); i++) {
          await dismissMessages(page, f);
          if (!(await f.locator('[data-testid="pause"]').first().isVisible())) await press(page, f, "play");
          await press(page, f, "pause");
          await expect.poll(() => running(f), { timeout: 3_000 }).toBe(false).catch(() => {});
        }
        break;
      case "field": {
        await dismissMessages(page, f);
        const p = await fieldPoint(page, f, s.fx * size.w, s.fy * size.h);
        await page.mouse.click(p.x, p.y);
        break;
      }
      case "organism": {
        await dismissMessages(page, f);
        const at = (await organismAt(f, s.species, s.nth ?? 0)) ?? { x: size.w / 2, y: size.h / 2 };
        const p = await fieldPoint(page, f, at.x, at.y);
        await page.mouse.click(p.x, p.y);
        break;
      }
      case "move": {
        const p = await fieldPoint(page, f, s.fx * size.w, s.fy * size.h);
        await page.mouse.move(p.x, p.y);
        break;
      }
      case "drag": {
        await dismissMessages(page, f);
        const at = (await organismAt(f, s.species, s.nth ?? 0)) ?? { x: size.w / 2, y: size.h / 2 };
        const p = await fieldPoint(page, f, at.x, at.y);
        const q = await fieldPoint(page, f, Math.min(size.w - 5, Math.max(5, at.x + s.dfx * size.w)), Math.min(size.h - 5, Math.max(5, at.y + s.dfy * size.h)));
        await page.mouse.move(p.x, p.y);
        await page.mouse.down();
        await page.mouse.move(q.x, q.y, { steps: 5 });
        await page.mouse.up();
        break;
      }
      case "type":
        await dismissMessages(page, f);
        await f.locator(`[data-testid="${s.testid}"]`).focus();
        await page.keyboard.press(s.key);
        break;
      case "until":
        await expect
          .poll(async () => (await tick(f)) >= s.tick || !(await running(f)), { timeout: 120_000, intervals: [250] })
          .toBe(true);
        break;
    }
  }
}


// ---- shared by er-replay.spec.ts and er-replay-checkpoints.spec.ts ------------------------------------------------

// fixtures/evolution-readiness/replay-matrix.json's `about` (both specs write the file, each its own fields).
export const MATRIX_ABOUT =
  "Plan 025, units RP4 and RP5: the determinism gate and the checkpoints, written by apps/activity/e2e/er-replay.spec.ts (HAZBOT_ER_REPLAY_WRITE=1) and apps/activity/e2e/er-replay-checkpoints.spec.ts (HAZBOT_ER_CHECKPOINTS_WRITE=1), each merging its own fields by id (the specs' headers give the methods). Per incarnation: replay (two replays of a seed-7 recording with real presses, each in a fresh load: every 10th-tick hash, the final modelState digest and the two replays' reads equal), rewind (BG9: the replay frame reloaded through hazbotReplay.reloadPage(), the record loaded into the new instance and replayed again: equal), afterReset (BG8: the episode after a Reset, replayed in a fresh load), checkpoints (RP5: in a fresh replay page, advance to 60, checkpoint, advance to 120, restore, advance to 120 again: restore accepted and the hashes and the digest at 120 equal the straight advance's and the record's). firstDifference / rewindDifference / afterResetDifference / checkpointsDifference: null, the first differing hash {tick, recorded, replayed}, or the reason. ticks, inputs, afterResetTicks, afterResetInputs, checkpointTicks, checkpointBytes are measurements of the writing run (real presses land within a tick of the intended one); er-replay compares only `replay`, er-replay-checkpoints only `checkpoints`.";

// BG9, as the host's hook does it (packages/sim-host/src/sims/evolution-readiness/run-hook.ts, erReplayLoad): the
// frame's own reload, then a NEW instance, ready and unused. Returns the milliseconds from the reload call to then.
export async function reloadReplay(f: Frame, timeoutMs: number): Promise<number> {
  const t0 = Date.now();
  const old = await f.evaluate(() => {
    const R = (window as any).hazbotReplay;
    const id = R.id;
    R.reloadPage();
    return id as string;
  });
  for (let i = 0; i < 5; i++) {
    try {
      await f.waitForFunction(
        (oldId: string) => {
          const R = (window as any).hazbotReplay;
          return Boolean(R && R.id !== oldId && R.ready() === true && R.used() === false);
        },
        old,
        { timeout: timeoutMs, polling: 25 },
      );
      return Date.now() - t0;
    } catch (e) {
      if (i === 4 || !/context|navigat|destroyed/i.test(String(e))) throw e;
    }
  }
  return Date.now() - t0;
}
