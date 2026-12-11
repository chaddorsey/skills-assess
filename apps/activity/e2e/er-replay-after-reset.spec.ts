// Plan 027, units AR1 and AR4: how often an episode that begins at a Reset replays exactly, all 24 Evolution Readiness
// incarnations, 20 after-Reset episodes each (the plan's D2 and D8: one measurement per model is not evidence).
//
// Per incarnation (apps/activity/src/sims/evolution-readiness/incarnations.json), with its script from
// er-replay-inputs.ts pressed for real (trusted events), for run k = 0 .. RUNS-1 (RUNS = 20):
//  1. A fresh load of `?model=<id>&seed=7`.
//  2. The script's `first` episode, cut where its step counter first reaches R = 60 + 7k: the steps are played in
//     order and the first `until <tick>` whose tick is >= R waits for R instead and ends the episode (the model is
//     running there: every script's `until` follows a Start). So k = 0..4 are cut before the script's inputs at tick
//     90 and its pause, k = 5..19 after them.
//  3. The Reset, pressed at a varied point: on an even k while the model runs; on an odd k after a Stop (and after the
//     step counter has stayed put). `resetTick` and `wasRunning` are READ just before the press (the step counter and
//     `env._isRunning`): a model that stopped itself before R is recorded as it was, not as intended.
//  4. The script's `second` episode, a Stop, the record (`hazbotRun.record()`, `start.via` "reset") and the digest of
//     `hazbotRun.modelState()`.
//  5. A fresh load of `?model=<id>&seed=7&replayMode=true`: `hazbotReplay.load(record)`, advance to `record.ticks`.
//     The run is exact iff the load returned null, the replay has no firstDifference and no reason, it reached
//     record.ticks, and its final digest equals the recording's (er-replay.spec.ts's rule for one replay). Otherwise
//     its `difference` is the load's reason, the first differing hash {tick, recorded, replayed}, or the reason it
//     stopped.
//
// The spec FAILS ONLY ON A HARNESS ERROR (a page that does not boot, a control the script presses that is missing, a
// record that is not an after-Reset record), never on a verdict: a model that is exact on 3 of 20 is a result.
//
// Output. Every run prints `[er-after-reset] <id> {run, resetTick, wasRunning, exact, difference, ticks, inputs}`.
// With HAZBOT_ER_AR_WRITE=1 the measured entries are written to fixtures/evolution-readiness/after-reset-matrix.json
// after every incarnation (merged by id, so a run of some ids keeps the others):
//   {about, format: "er-after-reset-matrix/1", seed, runs, build,
//    incarnations: {<id>: {exact: 0..runs, runs, failures: [{run, resetTick, wasRunning, difference}],
//                          resets: [[resetTick, wasRunning], ...] (one per run, in run order)}}}
// HAZBOT_ER_AR_OUT=<path> writes the same there instead (diagnostics). HAZBOT_ER_AR_IDS=<id,id,...> runs only those
// ids (to split the 24 over several queue runs); HAZBOT_ER_AR_RUNS=<n> runs fewer than 20 (a smoke run; never with
// WRITE). No vitest test writes the file; shell/after-reset-matrix.test.ts holds it to incarnations.json.
//
// HAZBOT_ER_AR_DIFF=<dir> (plan 027, unit AR2; with HAZBOT_ER_AR_ONLY=<k,k,...> to do only those runs): the
// diagnostic. Per run it also takes `ErReplay.describePage(window)` (shell/replay.js: the object graph the checkpoint
// walks, as data keyed by path, plus `#environment`'s children, the open message boxes, the generator states and the
// state hash) on the recording page right after the Reset press and after each of the next episode's first
// DIFF_TICKS steps, and on the replay page right after its load and after each of its first DIFF_TICKS steps; for a
// run that is not exact (or every run, with HAZBOT_ER_AR_DIFF_ALL=1) it writes <dir>/<id>-<k>-recorded.json and
// -replayed.json (`{"0": <description at tick 0>, "1": ..., ...}`) and <id>-<k>-record.json (the record).
// e2e/er-replay-after-reset-diff.mjs compares the two files tick by tick with `ErReplay.diffGraphs`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { ER_REPLAY_INPUTS, press, running, runSteps, tick, type Step } from "./er-replay-inputs";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const MATRIX = path.join(REPO, "fixtures", "evolution-readiness", "after-reset-matrix.json");
const MANIFEST = path.join(REPO, "apps", "activity", "src", "sims", "evolution-readiness", "incarnations.json");
const WRITE = process.env.HAZBOT_ER_AR_WRITE === "1";
const OUT = process.env.HAZBOT_ER_AR_OUT ? path.resolve(REPO, process.env.HAZBOT_ER_AR_OUT) : null;
const DIFF_DIR = process.env.HAZBOT_ER_AR_DIFF ? path.resolve(REPO, process.env.HAZBOT_ER_AR_DIFF) : null;
const RUNS = process.env.HAZBOT_ER_AR_RUNS ? Number(process.env.HAZBOT_ER_AR_RUNS) : 20;
const ONLY_RUNS = process.env.HAZBOT_ER_AR_ONLY ? process.env.HAZBOT_ER_AR_ONLY.split(",").map(Number) : null;
const SEED = 7;
const BOOT_MS = 120_000;
const FORMAT = "er-after-reset-matrix/1";
const ABOUT =
  "Plan 027, units AR1 and AR4: how often an Evolution Readiness episode that begins at a Reset replays exactly, written by apps/activity/e2e/er-replay-after-reset.spec.ts (HAZBOT_ER_AR_WRITE=1; its header gives the method). Per incarnation, `runs` after-Reset episodes recorded at seed 7 with real presses, the Reset of run k pressed once the first episode reached tick 60 + 7k, while running on an even k and after a Stop on an odd k; each replayed in a fresh load. exact: how many replayed exactly (no load reason, every 10th-tick hash, the final modelState digest). failures: for each run that did not, its run number, the step counter and env._isRunning read just before the Reset press, and the difference (the load's reason, the first differing hash {tick, recorded, replayed}, or why the replay stopped). resets: every run's [resetTick, wasRunning], in run order. incarnations.json's replayAfterReset is `exact` only at exact === runs === 20 (shell/after-reset-matrix.test.ts).";

const ALL_IDS: string[] = JSON.parse(readFileSync(MANIFEST, "utf8")).incarnations.map((i: { id: string }) => i.id);
const IDS = process.env.HAZBOT_ER_AR_IDS ? ALL_IDS.filter((id) => process.env.HAZBOT_ER_AR_IDS!.split(",").includes(id)) : ALL_IDS;

const HOST_PATH = "/__er-after-reset-host.html";
const HOST_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>er-after-reset host</title></head>
<body style="margin:0"><iframe id="sim" style="border:0;width:100vw;height:100vh;display:block"></iframe>
<script>
var frame = document.getElementById("sim");
window.addEventListener("message", function (e) {
  if (e.source !== frame.contentWindow) return;
  var d = e.data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (x) { return; } }
  if (d && d.type === "hello") frame.contentWindow.postMessage({ type: "hello" }, "*");
});
frame.src = new URLSearchParams(location.search).get("src");
</script></body></html>`;

type Difference = { tick: number; recorded: number; replayed: number } | string | null;
interface Failure {
  run: number;
  resetTick: number;
  wasRunning: boolean;
  difference: Difference;
}
interface Entry {
  exact: number;
  runs: number;
  failures: Failure[];
  resets: [number, boolean][];
}
interface Matrix {
  about?: string;
  format: string;
  seed: number;
  runs: number;
  build: string | null;
  incarnations: Record<string, Entry>;
}

async function open(page: Page, src: string, ready: string): Promise<Frame> {
  await page.route(`**${HOST_PATH}*`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: HOST_HTML }));
  // A different query each time: the same URL would not navigate.
  await page.goto("about:blank");
  await page.goto(`${HOST_PATH}?src=${encodeURIComponent(src)}`);
  await expect.poll(() => page.frames().some((f) => f.url().includes(src)), { timeout: BOOT_MS }).toBe(true);
  const frame = page.frames().find((f) => f.url().includes(src))!;
  await frame.waitForFunction(ready, null, { timeout: BOOT_MS });
  return frame;
}

const recordSrc = (id: string) => `/sim/evolution-readiness/index.html?model=${id}&seed=${SEED}`;
const replaySrc = (id: string) => `/sim/evolution-readiness/index.html?model=${id}&seed=${SEED}&replayMode=true`;
const RECORD_READY = `Boolean(window.model && window.model.env && window.hazbotRun && window.hazbotRun.record && document.querySelector('.toolbar [data-testid="play"]') && document.querySelector('.toolbar [data-testid="reset"]'))`;
const REPLAY_READY = `Boolean(window.hazbotReplay && window.hazbotReplay.ready())`;

// Waits until the step counter stays put between two reads (the library's run loop steps once more after a Stop).
async function settle(f: Frame): Promise<void> {
  let last = -1;
  await expect
    .poll(
      async () => {
        const t = await tick(f);
        const same = t === last;
        last = t;
        return same;
      },
      { timeout: 10_000, intervals: [300] },
    )
    .toBe(true);
}

// The script's first episode cut at tick `at`: its steps up to the first `until` at or past `at`, which waits for `at`.
export function cutAt(steps: readonly Step[], at: number): Step[] {
  const out: Step[] = [];
  for (const s of steps) {
    if (s.do === "until" && s.tick >= at) {
      out.push({ do: "until", tick: at });
      return out;
    }
    out.push(s);
  }
  return out;
}

interface Replayed {
  reason: string | null;
  ticks: number;
  firstDifference: { tick: number; recorded: number; replayed: number } | null;
  stopped: string | null;
  digest: string | null;
}

async function replayIn(f: Frame, record: unknown): Promise<Replayed> {
  return f.evaluate(async (rec: any) => {
    const w = window as any;
    const R = w.hazbotReplay;
    const reason = await R.load(rec);
    if (w.__erAfterLoad) w.__erAfterLoad();
    if (reason !== null) return { reason, ticks: R.ticks(), firstDifference: null, stopped: null, digest: null };
    let p = R.advance(rec.ticks, 25);
    for (let guard = 0; guard < 100_000; guard++) {
      if (p.ticks >= rec.ticks || p.firstDifference || p.reason) break;
      await new Promise((r) => setTimeout(r, 0));
      const before = p.ticks;
      p = R.advance(rec.ticks, 25);
      if (p.ticks === before && !p.firstDifference && !p.reason) break;
    }
    return { reason: null, ticks: p.ticks, firstDifference: p.firstDifference, stopped: p.reason, digest: w.ErRun.sha256(w.ErRun.canonical(w.hazbotRun.modelState())) };
  }, record);
}

function differenceOf(record: any, digest: string, r: Replayed): Difference {
  if (r.reason) return r.reason;
  if (r.firstDifference) return r.firstDifference;
  if (r.stopped) return r.stopped;
  if (r.ticks !== record.ticks) return `the replay stopped at tick ${r.ticks} of ${record.ticks}`;
  if (r.digest !== digest) return `every hash equal, but the final state differs (digest ${r.digest} vs the recording's ${digest})`;
  return null;
}

// AR2: starts keeping `ErReplay.describePage` of this page, as JSON text by tick: now (tick 0) and after each of the
// next DIFF_TICKS steps (run.js's step listeners; the count restarts at the first step seen).
const DIFF_TICKS = 12;
const DIFF_ALL = process.env.HAZBOT_ER_AR_DIFF_ALL === "1";
const KEEP_GRAPHS = `(function () {
  var w = window;
  if (!w.ErReplay || !w.ErReplay.describePage) return false;
  w.__erGraphs = { "0": JSON.stringify(w.ErReplay.describePage(w)) };
  var n = 0;
  if (!w.__erGraphsHooked && w.ErRun && w.ErRun.run && w.ErRun.run.onStep) {
    w.__erGraphsHooked = true;
    w.ErRun.run.onStep(function () {
      if (!w.__erGraphs || n >= ${DIFF_TICKS}) return;
      n += 1;
      w.__erGraphs[String(n)] = JSON.stringify(w.ErReplay.describePage(w));
    });
  }
  return true;
})()`;
const READ_GRAPHS = `(function () { var g = window.__erGraphs || {}; return "{" + Object.keys(g).map(function (k) { return JSON.stringify(k) + ":" + g[k]; }).join(",") + "}"; })()`;

function writeMatrix(file: string, measured: Record<string, Entry>, build: string | null): void {
  const disk = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Matrix) : null;
  const merged: Record<string, Entry> = { ...(disk?.incarnations ?? {}), ...measured };
  const ordered: Record<string, Entry> = {};
  for (const id of ALL_IDS) if (merged[id]) ordered[id] = merged[id]!;
  const out: Matrix = { about: ABOUT, format: FORMAT, seed: SEED, runs: RUNS, build: build ?? disk?.build ?? null, incarnations: ordered };
  writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
}

test.describe("er-replay-after-reset: 20 after-Reset episodes per incarnation (plan 027, AR1)", () => {
  for (const id of IDS) {
    test(`${id}: ${RUNS} episodes that begin at a Reset, each replayed in a fresh load`, async ({ page, context }) => {
      test.setTimeout(2_400_000);
      expect(!WRITE || (RUNS === 20 && !ONLY_RUNS), "the fixture is written only from 20 runs").toBe(true);
      const script = ER_REPLAY_INPUTS[id];
      expect(script, `a script for ${id} in er-replay-inputs.ts`).toBeTruthy();
      const entry: Entry = { exact: 0, runs: 0, failures: [], resets: [] };
      let build: string | null = null;
      const replayPage = await context.newPage();
      if (DIFF_DIR) mkdirSync(DIFF_DIR, { recursive: true });

      for (let k = 0; k < RUNS; k++) {
        if (ONLY_RUNS && !ONLY_RUNS.includes(k)) continue;
        const f = await open(page, recordSrc(id), RECORD_READY);
        if (k === 0 || ONLY_RUNS) {
          const missing = await f.evaluate((ids: string[]) => ids.filter((t) => !document.querySelector(`[data-testid="${t}"]`)), [
            ...new Set([...script!.first, ...script!.second].flatMap((s) => (s.do === "press" || s.do === "type" ? [s.testid] : []))),
          ]);
          expect(missing, `${id}: every control the script presses is on the page`).toEqual([]);
        }
        const at = 60 + 7 * k;
        await runSteps(page, f, cutAt(script!.first, at));
        if (k % 2 === 1) {
          await runSteps(page, f, [{ do: "stop" }]);
          await settle(f);
        }
        const before = await f.evaluate(() => ({ tick: (window as any).hazbotRun.current().tick as number, running: Boolean((window as any).model.env._isRunning) }));
        await press(page, f, "reset");
        if (DIFF_DIR) expect(await f.evaluate(KEEP_GRAPHS), "the shell has ErReplay.describePage").toBe(true);
        await runSteps(page, f, script!.second);
        await settle(f);
        const rec = await f.evaluate(() => {
          const w = window as any;
          return { record: w.hazbotRun.record(), digest: w.ErRun.sha256(w.ErRun.canonical(w.hazbotRun.modelState())) as string, build: (w.ErLog ? w.ErLog.BUILD : null) as string | null };
        });
        build = rec.build;
        expect(rec.record.format).toBe("er-record/1");
        expect(rec.record.start.via, `${id} run ${k}: the record begins at a Reset`).toBe("reset");

        const fr = await open(replayPage, replaySrc(id), REPLAY_READY);
        if (DIFF_DIR) await fr.evaluate(`window.__erAfterLoad = function () { ${KEEP_GRAPHS}; }`);
        const r = await replayIn(fr, rec.record);
        const difference = differenceOf(rec.record, rec.digest, r);
        entry.runs += 1;
        entry.resets.push([before.tick, before.running]);
        if (difference === null) entry.exact += 1;
        else entry.failures.push({ run: k, resetTick: before.tick, wasRunning: before.running, difference });
        if (DIFF_DIR && (difference !== null || DIFF_ALL)) {
          writeFileSync(path.join(DIFF_DIR, `${id}-${k}-recorded.json`), (await f.evaluate(READ_GRAPHS)) as string);
          writeFileSync(path.join(DIFF_DIR, `${id}-${k}-replayed.json`), (await fr.evaluate(READ_GRAPHS)) as string);
          writeFileSync(path.join(DIFF_DIR, `${id}-${k}-record.json`), JSON.stringify({ resetTick: before.tick, wasRunning: before.running, difference, record: rec.record }));
        }
        console.log(
          `[er-after-reset] ${id} ${JSON.stringify({ run: k, resetTick: before.tick, wasRunning: before.running, exact: difference === null, difference, ticks: rec.record.ticks, inputs: rec.record.inputs.length, leftover: rec.record.start.leftover ? Object.keys(rec.record.start.leftover) : [] })}`,
        );
      }
      await replayPage.close();
      console.log(`[er-after-reset:total] ${id} ${entry.exact}/${entry.runs}`);
      if (OUT) writeMatrix(OUT, { [id]: entry }, build);
      else if (WRITE) writeMatrix(MATRIX, { [id]: entry }, build);
    });
  }
});
