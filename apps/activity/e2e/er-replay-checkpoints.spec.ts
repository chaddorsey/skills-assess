// Plan 025, unit RP5: the replay checkpoints of every Evolution Readiness incarnation, and the cost of going back
// without them, in the browser.
//
// Per incarnation whose `replay` is "exact" in fixtures/evolution-readiness/replay-matrix.json (all 24 since RP4):
//  1. RECORD, as er-replay.spec.ts does (`?model=<id>&seed=7`, its first episode's script from er-replay-inputs.ts,
//     real presses), then the model runs on to tick 600 (Play again if it stopped itself, at most three times; a
//     model that will not go on is recorded at the tick it reached). `hazbotRun.record()`.
//  2. CHECKPOINTS, in a fresh `replayMode=true` load, through `ErReplay.replay.probe` (the pair shell/replay.js has on
//     every replay page; `hazbotReplay` carries it only where proven): `load`, advance to tick 60, `checkpoint()`,
//     advance to tick 120 (the straight advance: its `read()` and final digest), `restore(cp)`, advance to tick 120
//     again. `checkpoints` is true iff the checkpoint was given, restore returned null, both advances reached tick 120
//     with no first difference and no reason, and the second advance's hashes, its whole `read()` and its digest at
//     120 equal the straight advance's, whose hashes equal the record's. Otherwise false, with
//     `checkpointsDifference` (the first differing hash {tick, recorded, replayed}, or the reason).
//  3. TIMING, in another fresh replay load with no checkpoint: the milliseconds of one `advance(min(600, ticks))` call
//     with no budget (the compute only; the shared viewer slices it in 8 ms steps with a yield between). One log line
//     `[er-timing] <id> ticks=<n> ms=<n>` (ticks: where the advance stopped). On three models, the milliseconds of a
//     BG9 reload (`hazbotReplay.reloadPage()` until a new instance is ready and unused):
//     `[er-timing-reload] <id> ms=<n>`.
//
// The spec passes when each id's measured `checkpoints` equals the file's. With HAZBOT_ER_CHECKPOINTS_WRITE=1 it
// writes its fields into the file instead (merged by id and field: er-replay.spec.ts's fields stay). Each line
// `[er-checkpoints] <id> {...}` of the log is one id's measurement.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { ER_REPLAY_INPUTS, MATRIX_ABOUT, reloadReplay, runSteps, tick, type Step } from "./er-replay-inputs";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const MATRIX = path.join(REPO, "fixtures", "evolution-readiness", "replay-matrix.json");
const MANIFEST = path.join(REPO, "apps", "activity", "src", "sims", "evolution-readiness", "incarnations.json");
const WRITE = process.env.HAZBOT_ER_CHECKPOINTS_WRITE === "1";
const SEED = 7;
const BOOT_MS = 120_000;
const AT = 60;
const TO = 120;
const LONG = 600;
// The three models whose BG9 reload is timed: a small plant model, an animal model, the largest open model.
const RELOAD_IDS = ["five-sunlight-one-plant", "hawk-rabbit-evolution", "super-model-foxes-open"];

const IDS: string[] = JSON.parse(readFileSync(MANIFEST, "utf8")).incarnations.map((i: { id: string }) => i.id);

const HOST_PATH = "/__er-replay-host.html";
// The minimal host page er-replay.spec.ts uses (iframe-phone needs a parent that answers `hello`).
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

type Difference = { tick: number; recorded: number; replayed: number } | string | null;
interface Entry {
  checkpoints: boolean;
  checkpointsDifference: Difference;
  checkpointBytes: number | null;
  checkpointObjects: number | null;
  longTicks: number;
  advanceTicks: number;
  advanceMs: number;
}

const measured: Record<string, Entry> = {};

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
const REPLAY_READY = `Boolean(window.hazbotReplay && window.hazbotReplay.ready() && window.ErReplay && window.ErReplay.replay && window.ErReplay.replay.probe)`;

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

function readMatrix(): { incarnations: Record<string, Record<string, unknown>> } & Record<string, unknown> {
  return JSON.parse(readFileSync(MATRIX, "utf8"));
}

interface Measure {
  reason: string | null;
  cpBytes: number | null;
  cpObjects: number | null;
  straight: { ticks: number; firstDifference: Difference; reason: string | null; read: any; digest: string } | null;
  again: { ticks: number; firstDifference: Difference; reason: string | null; read: any; digest: string } | null;
}

test.describe("er-replay-checkpoints: restore at 60, advance to 120 (plan 025, RP5)", () => {
  for (const id of IDS) {
    test(`${id}: checkpoint at ${AT}, restore, advance to ${TO}; advance 0 to ${LONG} timed`, async ({ page, context }) => {
      test.setTimeout(900_000);
      const disk = readMatrix();
      test.skip(disk.incarnations[id]?.replay !== "exact", `${id}'s first episode is not "exact" in the matrix`);
      const script = ER_REPLAY_INPUTS[id];
      expect(script, `a script for ${id} in er-replay-inputs.ts`).toBeTruthy();
      const t0 = Date.now();
      const trace = (m: string) => console.log(`[er-checkpoints:trace] ${id} +${Math.round((Date.now() - t0) / 1000)}s ${m}`);

      // 1. Record, then on to tick 600.
      const f = await open(page, recordSrc(id), RECORD_READY);
      await runSteps(page, f, script!.first);
      const on: Step[] = [{ do: "start" }, { do: "until", tick: LONG }];
      for (let i = 0; i < 3 && (await tick(f)) < LONG; i++) await runSteps(page, f, on);
      await runSteps(page, f, [{ do: "stop" }]);
      await settle(f);
      const rec = await f.evaluate(() => (window as any).hazbotRun.record());
      trace(`recorded to tick ${rec.ticks}, ${rec.inputs.length} inputs`);
      expect(rec.start.via).toBe("load");

      const replayPage = await context.newPage();
      // 2. Checkpoints.
      const f1 = await open(replayPage, replaySrc(id), REPLAY_READY);
      const m: Measure = await f1.evaluate(
        async ([r, at, to]) => {
          const w = window as any;
          const R = w.hazbotReplay;
          const P = w.ErReplay.replay.probe;
          const digest = () => w.ErRun.sha256(w.ErRun.canonical(w.hazbotRun.modelState()));
          const out: any = { reason: null, cpBytes: null, cpObjects: null, straight: null, again: null };
          const why = await R.load(r);
          if (why !== null) return { ...out, reason: `load: ${why}` };
          if (r.ticks < to) return { ...out, reason: `the record ends at tick ${r.ticks}, before ${to}` };
          const p0 = R.advance(at, Infinity);
          if (p0.ticks !== at || p0.firstDifference || p0.reason) return { ...out, reason: `the advance to ${at} stopped at ${p0.ticks}: ${JSON.stringify(p0.firstDifference ?? p0.reason)}` };
          const cp = P.checkpoint();
          if (!cp) return { ...out, reason: `no checkpoint: ${P.whyNot()}` };
          out.cpBytes = cp.bytes;
          out.cpObjects = cp.objects;
          const p1 = R.advance(to, Infinity);
          out.straight = { ticks: p1.ticks, firstDifference: p1.firstDifference, reason: p1.reason, read: R.read(), digest: digest() };
          const refused = P.restore(cp);
          if (refused !== null) return { ...out, reason: `restore refused: ${refused}` };
          const p2 = R.advance(to, Infinity);
          out.again = { ticks: p2.ticks, firstDifference: p2.firstDifference, reason: p2.reason, read: R.read(), digest: digest() };
          return out;
        },
        [rec, AT, TO] as const,
      );
      trace(`checkpoint measured: ${m.reason ?? "restored"}`);

      let ok = false;
      let difference: Difference = m.reason;
      if (!m.reason && m.straight && m.again) {
        const s = m.straight;
        const a = m.again;
        const want = rec.hashes.slice(0, TO / rec.hashEvery);
        if (s.firstDifference || s.reason || s.ticks !== TO) difference = s.firstDifference ?? s.reason ?? `the straight advance stopped at ${s.ticks}`;
        else if (JSON.stringify(s.read.hashes) !== JSON.stringify(want)) difference = "the straight advance's hashes are not the record's";
        else if (a.firstDifference) difference = a.firstDifference;
        else if (a.reason || a.ticks !== TO) difference = a.reason ?? `the advance after the restore stopped at ${a.ticks}`;
        else if (JSON.stringify(a.read.hashes) !== JSON.stringify(s.read.hashes)) difference = "the hashes after the restore are not the straight advance's";
        else if (a.digest !== s.digest) difference = `every hash equal, but the state at ${TO} differs (digest ${a.digest} vs ${s.digest})`;
        else if (JSON.stringify(a.read) !== JSON.stringify(s.read)) difference = "the reads after the restore are not the straight advance's";
        else ok = true;
      }

      // 3. Timing: a fresh page, no checkpoint, one call.
      const f2 = await open(replayPage, replaySrc(id), REPLAY_READY);
      const t = await f2.evaluate(
        async ([r, long]) => {
          const w = window as any;
          const R = w.hazbotReplay;
          const why = await R.load(r);
          if (why !== null) return { ticks: 0, ms: 0, stopped: `load: ${why}` };
          const to = Math.min(long, r.ticks);
          const s = performance.now();
          const p = R.advance(to, Infinity);
          const ms = performance.now() - s;
          return { ticks: p.ticks, ms: Math.round(ms), stopped: p.firstDifference ? JSON.stringify(p.firstDifference) : p.reason };
        },
        [rec, LONG] as const,
      );
      console.log(`[er-timing] ${id} ticks=${t.ticks} ms=${t.ms}${t.stopped ? ` stopped=${t.stopped}` : ""}`);
      if (RELOAD_IDS.includes(id)) {
        const ms = await reloadReplay(f2, BOOT_MS);
        console.log(`[er-timing-reload] ${id} ms=${ms}`);
      }
      await replayPage.close();

      const entry: Entry = {
        checkpoints: ok,
        checkpointsDifference: ok ? null : difference,
        checkpointBytes: m.cpBytes,
        checkpointObjects: m.cpObjects,
        longTicks: rec.ticks,
        advanceTicks: t.ticks,
        advanceMs: t.ms,
      };
      measured[id] = entry;
      console.log(`[er-checkpoints] ${id} ${JSON.stringify(entry)}`);

      if (!WRITE) {
        const want = disk.incarnations[id]?.checkpoints;
        expect(typeof want, `${id}: \`checkpoints\` in ${MATRIX} (write it with HAZBOT_ER_CHECKPOINTS_WRITE=1)`).toBe("boolean");
        expect(entry.checkpoints, `${id}: the checkpoints verdict on disk`).toBe(want);
      }
    });
  }

  test.afterAll(() => {
    if (!WRITE || Object.keys(measured).length === 0 || !existsSync(MATRIX)) return;
    const disk = readMatrix();
    const incarnations: Record<string, Record<string, unknown>> = {};
    for (const id of IDS) {
      const was = disk.incarnations[id];
      if (!was) continue;
      const e = measured[id];
      incarnations[id] = e
        ? { ...was, checkpoints: e.checkpoints, checkpointsDifference: e.checkpointsDifference, checkpointBytes: e.checkpointBytes, checkpointObjects: e.checkpointObjects, longTicks: e.longTicks, advanceTicks: e.advanceTicks, advanceMs: e.advanceMs }
        : was;
    }
    writeFileSync(MATRIX, JSON.stringify({ ...disk, about: MATRIX_ABOUT, incarnations }, null, 2) + "\n");
  });
});
