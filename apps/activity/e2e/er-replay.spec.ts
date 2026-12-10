// Plan 025, unit RP4: the determinism gate, all 24 Evolution Readiness incarnations, in the browser.
//
// Per incarnation (apps/activity/src/sims/evolution-readiness/incarnations.json), with its script from
// er-replay-inputs.ts, pressed for real (Playwright's mouse and keyboard: trusted events):
//  1. RECORD. `?model=<id>&seed=7`; the first episode's script; then, in one evaluation, `hazbotRun.record()` and the
//     digest of `hazbotRun.modelState()` (`ErRun.sha256(ErRun.canonical(...))`).
//  2. REPLAY A. A fresh load of `?model=<id>&seed=7&replayMode=true`: `hazbotReplay.load(record)`, then `advance` to
//     `record.ticks` in 25 ms slices with a yield between; its `firstDifference`, `read()` and final digest.
//     REWIND (plan 025, BG9: what the host does when the shared viewer goes back with no checkpoint): on the same
//     frame, `hazbotReplay.reloadPage()`, wait for the NEW instance (another `id`, `ready()`, not `used()`), then
//     `load(record)` there and advance to the end again. (RP4 measured the in-page rewind RP3 built, a second `load` on
//     the same instance; that rewind is removed, and a load on a used page is refused.)
//  3. REPLAY B. Step 2 in another fresh load.
//     `replay` is "exact" iff both loads returned null, neither replay has a firstDifference or a reason, both reached
//     record.ticks, the two `read()`s are equal, and both final digests equal the recording's. Otherwise "none", with
//     `firstDifference` the first differing tick ({tick, recorded, replayed}) or the reason string.
//     `rewind` is "exact" iff the load into the reloaded page returned null and gave A's read() and digest again.
//  4. AFTER A RESET (BG8). Back on the recording page (still open in its own tab): Reset, the script's second episode,
//     its record and digest; replayed in a fresh load. `afterReset` "exact" or "none" by the same rule (one replay).
//
// The measured matrix is compared with fixtures/evolution-readiness/replay-matrix.json: the spec passes when the
// first-episode verdict on disk (`replay`, per id) equals the measured one, so a "none" is a recorded result, not a
// failing test. `rewind` and `afterReset` are measured and written but not compared: whether an after-Reset episode is
// exact depends on what the recorded episode left behind that a Reset does not clear (the cells' `num agents`
// bookkeeping, which goes negative, their `food`, the season, a model's own flags, the info tool's popup), and that
// differs from run to run (measured: hawk-controllable's afterReset was "none" in one run and "exact" in the next).
// The replayer refuses such a start at load (its startHash check), so a save is never replayed wrong; the matrix
// records what one run measured. Each line `[er-replay] <id> {...}` of the log is one id's measurement.
// `ticks`, `inputs` and the first differing tick are measurements of the run that wrote the file too: real presses
// land on whatever tick the wall clock gives. With HAZBOT_ER_REPLAY_WRITE=1 the spec writes the measured entries into the file instead (merged by id
// and field: a run of some ids with --grep keeps the others, and the fields another spec writes, er-replay-checkpoints'
// `checkpoints`, stay). HAZBOT_ER_REPLAY_OUT=<path> also writes this run's measured matrix
// there (diagnostics). No vitest test writes the file.
//
// The frames are loaded in the minimal host page er-seeded.spec.ts uses (its header says why: iframe-phone needs a
// parent that answers `hello`).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { ER_REPLAY_INPUTS, MATRIX_ABOUT, press, reloadReplay, runSteps, tick } from "./er-replay-inputs";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const MATRIX = path.join(REPO, "fixtures", "evolution-readiness", "replay-matrix.json");
const MANIFEST = path.join(REPO, "apps", "activity", "src", "sims", "evolution-readiness", "incarnations.json");
const WRITE = process.env.HAZBOT_ER_REPLAY_WRITE === "1";
const OUT = process.env.HAZBOT_ER_REPLAY_OUT ? path.resolve(REPO, process.env.HAZBOT_ER_REPLAY_OUT) : null;
const SEED = 7;
const BOOT_MS = 120_000;
const MATRIX_FORMAT = "er-replay-matrix/1";

const IDS: string[] = JSON.parse(readFileSync(MANIFEST, "utf8")).incarnations.map((i: { id: string }) => i.id);

const HOST_PATH = "/__er-replay-host.html";
const HOST_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>er-replay host</title></head>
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

type Verdict = "exact" | "none";
type Difference = { tick: number; recorded: number; replayed: number } | string | null;
interface Entry {
  replay: Verdict;
  firstDifference: Difference;
  rewind: Verdict;
  rewindDifference: Difference;
  afterReset: Verdict;
  afterResetDifference: Difference;
  ticks: number;
  inputs: number;
  afterResetTicks: number;
  afterResetInputs: number;
}
interface Matrix {
  about?: string;
  format: string;
  seed: number;
  build: string | null;
  incarnations: Record<string, Entry>;
}

const measured: Record<string, Entry> = {};
let measuredBuild: string | null = null;

async function open(page: Page, src: string, ready: string): Promise<Frame> {
  await page.route(`**${HOST_PATH}*`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: HOST_HTML }));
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

interface Recorded {
  record: any;
  digest: string;
  build: string | null;
}

async function readRecord(f: Frame): Promise<Recorded> {
  return f.evaluate(() => {
    const w = window as any;
    return { record: w.hazbotRun.record(), digest: w.ErRun.sha256(w.ErRun.canonical(w.hazbotRun.modelState())), build: w.ErLog ? w.ErLog.BUILD : null };
  });
}

interface Replayed {
  reason: string | null;
  ticks: number;
  firstDifference: { tick: number; recorded: number; replayed: number } | null;
  stopped: string | null;
  read: any;
  digest: string | null;
}

// Loads `record` into the frame's replay instance and advances to its end in 25 ms slices (a yield between).
async function replayIn(f: Frame, record: unknown): Promise<Replayed> {
  return f.evaluate(async (rec: any) => {
    const w = window as any;
    const R = w.hazbotReplay;
    const reason = await R.load(rec);
    if (reason !== null) return { reason, ticks: R.ticks(), firstDifference: null, stopped: null, read: R.read(), digest: null };
    let p = R.advance(rec.ticks, 25);
    for (let guard = 0; guard < 100_000; guard++) {
      if (p.ticks >= rec.ticks || p.firstDifference || p.reason) break;
      await new Promise((r) => setTimeout(r, 0));
      const before = p.ticks;
      p = R.advance(rec.ticks, 25);
      if (p.ticks === before && !p.firstDifference && !p.reason) break;
    }
    return {
      reason: null,
      ticks: p.ticks,
      firstDifference: p.firstDifference,
      stopped: p.reason,
      read: R.read(),
      digest: w.ErRun.sha256(w.ErRun.canonical(w.hazbotRun.modelState())),
    };
  }, record);
}

function verdictOf(rec: Recorded, runs: Replayed[]): { verdict: Verdict; difference: Difference } {
  for (const r of runs) {
    if (r.reason) return { verdict: "none", difference: r.reason };
    if (r.firstDifference) return { verdict: "none", difference: r.firstDifference };
    if (r.stopped) return { verdict: "none", difference: r.stopped };
    if (r.ticks !== rec.record.ticks) return { verdict: "none", difference: `the replay stopped at tick ${r.ticks} of ${rec.record.ticks}` };
  }
  for (const r of runs) {
    if (r.digest !== rec.digest) return { verdict: "none", difference: `every hash equal, but the final state differs (digest ${r.digest} vs the recording's ${rec.digest})` };
  }
  for (let i = 1; i < runs.length; i++) {
    if (JSON.stringify(runs[i]!.read) !== JSON.stringify(runs[0]!.read)) return { verdict: "none", difference: "the two replays' reads differ" };
  }
  return { verdict: "exact", difference: null };
}

function readMatrix(): Matrix | null {
  return existsSync(MATRIX) ? (JSON.parse(readFileSync(MATRIX, "utf8")) as Matrix) : null;
}

test.describe("er-replay: the determinism gate (plan 025, RP4)", () => {
  for (const id of IDS) {
    test(`${id}: record at seed ${SEED}, replay twice in fresh loads and once after going back, and an episode after Reset`, async ({ page, context }) => {
      test.setTimeout(600_000);
      const script = ER_REPLAY_INPUTS[id];
      expect(script, `a script for ${id} in er-replay-inputs.ts`).toBeTruthy();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));

      const t0 = Date.now();
      const trace = (m: string) => console.log(`[er-replay:trace] ${id} +${Math.round((Date.now() - t0) / 1000)}s ${m}`);
      // 1. Record.
      const f = await open(page, recordSrc(id), RECORD_READY);
      const missing = await f.evaluate((ids: string[]) => ids.filter((t) => !document.querySelector(`[data-testid="${t}"]`)), [
        ...new Set([...script!.first, ...script!.second].flatMap((s) => (s.do === "press" || s.do === "type" ? [s.testid] : []))),
      ]);
      expect(missing, `${id}: every control the script presses is on the page`).toEqual([]);
      await runSteps(page, f, script!.first);
      trace(`first episode pressed, tick ${await tick(f)}`);
      await settle(f);
      const first = await readRecord(f);
      measuredBuild = first.build;
      expect(first.record.format).toBe("er-record/1");
      expect(first.record.start.via).toBe("load");

      // 4 (made now, on the same page). The episode after a Reset.
      await press(page, f, "reset");
      trace("reset pressed");
      await runSteps(page, f, script!.second);
      trace(`second episode pressed, tick ${await tick(f)}`);
      await settle(f);
      const second = await readRecord(f);
      expect(second.record.start.via).toBe("reset");
      expect(second.record.episode).toBe(first.record.episode + 1);

      // 2 and 3. Two replays in fresh loads; the rewind on the first.
      const replayPage = await context.newPage();
      replayPage.on("pageerror", (e) => errors.push(`replay: ${String(e)}`));
      const fa = await open(replayPage, replaySrc(id), REPLAY_READY);
      trace("replay page A ready");
      const a = await replayIn(fa, first.record);
      trace(`replay A at ${a.ticks}`);
      // BG9: going back is a fresh page (the frame reloaded, as the host's hook does).
      const reloadMs = await reloadReplay(fa, BOOT_MS);
      const rewound = await replayIn(fa, first.record);
      trace(`rewind (reloaded in ${reloadMs} ms) at ${rewound.ticks}`);
      const fb = await open(replayPage, replaySrc(id), REPLAY_READY);
      const b = await replayIn(fb, first.record);
      trace(`replay B at ${b.ticks}`);
      const fr = await open(replayPage, replaySrc(id), REPLAY_READY);
      const r = await replayIn(fr, second.record);
      await replayPage.close();

      const v = verdictOf(first, [a, b]);
      const vRewind = a.reason || a.firstDifference || a.stopped ? { verdict: "none" as Verdict, difference: "the first replay was not exact" as Difference } : verdictOf(first, [a, rewound]);
      const vReset = verdictOf(second, [r]);
      const entry: Entry = {
        replay: v.verdict,
        firstDifference: v.difference,
        rewind: vRewind.verdict,
        rewindDifference: vRewind.difference,
        afterReset: vReset.verdict,
        afterResetDifference: vReset.difference,
        ticks: first.record.ticks,
        inputs: first.record.inputs.length,
        afterResetTicks: second.record.ticks,
        afterResetInputs: second.record.inputs.length,
      };
      measured[id] = entry;
      // The diagnostics of this incarnation, in the list output.
      console.log(
        `[er-replay] ${id} ${JSON.stringify(entry)} inputTypes=${JSON.stringify(
          first.record.inputs.reduce((m: Record<string, number>, i: any) => ((m[`${i.type}@${i.target === "field" ? "field" : "control"}`] = (m[`${i.type}@${i.target === "field" ? "field" : "control"}`] ?? 0) + 1), m), {}),
        )} errors=${JSON.stringify(errors.slice(0, 5))}`,
      );

      if (!WRITE) {
        const disk = readMatrix();
        expect(disk, `${MATRIX} exists (write it with HAZBOT_ER_REPLAY_WRITE=1)`).not.toBeNull();
        const want = disk!.incarnations[id];
        expect(want, `${id} is in ${MATRIX}`).toBeTruthy();
        expect(entry.replay, `${id}: the first episode's verdict on disk`).toBe(want!.replay);
      }
    });
  }

  test.afterAll(() => {
    const now: Matrix = { format: MATRIX_FORMAT, seed: SEED, build: measuredBuild, incarnations: measured };
    if (OUT) {
      // Merged by id with what an earlier worker of this run wrote (Playwright starts a new worker after a failure).
      const before = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, "utf8")) as Matrix) : null;
      writeFileSync(OUT, JSON.stringify({ ...now, incarnations: { ...(before?.incarnations ?? {}), ...measured } }, null, 2) + "\n");
    }
    if (!WRITE || Object.keys(measured).length === 0) return;
    const disk = readMatrix();
    const merged: Record<string, Entry> = { ...(disk?.incarnations ?? {}) };
    for (const [id, e] of Object.entries(measured)) merged[id] = { ...(merged[id] ?? {}), ...e };
    const ordered: Record<string, Entry> = {};
    for (const id of IDS) if (merged[id]) ordered[id] = merged[id]!;
    const out: Matrix = {
      about: MATRIX_ABOUT,
      format: MATRIX_FORMAT,
      seed: SEED,
      build: measuredBuild ?? disk?.build ?? null,
      incarnations: ordered,
    };
    writeFileSync(MATRIX, JSON.stringify(out, null, 2) + "\n");
  });
});

// Plan 025, after RP8's open finding (docs/completion/025-RP8.md, "An unexplained finding"): a run recorded through the
// activity page did not replay. The cause, measured: the recording frame and the replay frame were scaled differently
// (the shell scales its frame to the window), and the replayer could not always find a page point that the library's
// arithmetic at the replay frame's scale maps to the recorded environment point, so a field press landed an ulp away
// (shell/replay.js header, "Applying an input"). The gate above records and replays at one frame size and seed 7, so it
// could not see it. This test records the way the activity page does: no `seed=` (the shell picks one) in a SMALL frame
// (the shell's scale < 1), with the script's short episode (`second`, played here from a fresh load); then replays in a
// fresh load at the default size with `seed=<record.seed>`, and requires the same verdict as the gate's: every hash,
// the final digest. Default ids: SCALED_IDS (field presses, the carry tool's drag, the hawk's moves, the info tool);
// HAZBOT_ER_REPLAY_SCALED_ALL=1 runs all 24. Nothing is written.
const SCALED_IDS = process.env.HAZBOT_ER_REPLAY_SCALED_ALL === "1" ? IDS : ["field-three-plants-breed-true", "five-water-three-plants", "three-sunlight", "hawk-controllable"];
const SMALL = { width: 760, height: 520 };

test.describe("er-replay: recorded in a scaled frame with no seed, replayed at another size (RP8's finding)", () => {
  for (const id of SCALED_IDS) {
    test(`${id}: a run recorded at another frame scale replays exactly`, async ({ page, context }) => {
      test.setTimeout(300_000);
      const script = ER_REPLAY_INPUTS[id];
      expect(script, `a script for ${id} in er-replay-inputs.ts`).toBeTruthy();
      await page.setViewportSize(SMALL);
      const f = await open(page, `/sim/evolution-readiness/index.html?model=${id}`, RECORD_READY);
      // The shell fits its frame on an animation frame after layout: wait for the scale it settles on.
      const scaleOf = (fr: Frame) => fr.evaluate(() => Number(document.querySelector(".er-frame")?.getAttribute("data-er-scale") ?? "NaN"));
      await expect.poll(() => scaleOf(f), { timeout: 30_000, intervals: [100] }).toBeLessThan(1);
      const scale = await scaleOf(f);
      await runSteps(page, f, script!.second);
      await settle(f);
      const rec = await readRecord(f);
      const replayPage = await context.newPage();
      const fr = await open(replayPage, `/sim/evolution-readiness/index.html?model=${id}&seed=${rec.record.seed}&replayMode=true`, REPLAY_READY);
      const replayScale = await scaleOf(fr);
      const r = await replayIn(fr, rec.record);
      await replayPage.close();
      const v = verdictOf(rec, [r]);
      const fieldInputs = rec.record.inputs.filter((i: any) => i.target === "field").length;
      console.log(`[er-replay:scaled] ${id} ${JSON.stringify({ verdict: v.verdict, difference: v.difference, seed: rec.record.seed, scale, replayScale, ticks: rec.record.ticks, inputs: rec.record.inputs.length, fieldInputs })}`);
      const disk = readMatrix();
      expect(v.verdict, `${id}: recorded at scale ${scale}, replayed at ${replayScale}: ${JSON.stringify(v.difference)}`).toBe(disk!.incarnations[id]!.replay);
    });
  }
});

test("er-replay: the matrix on disk lists exactly the 24 incarnations", () => {
  test.skip(WRITE, "the matrix is being written");
  const disk = readMatrix();
  expect(disk).not.toBeNull();
  expect(disk!.format).toBe(MATRIX_FORMAT);
  expect(disk!.seed).toBe(SEED);
  expect(Object.keys(disk!.incarnations)).toEqual(IDS);
});
