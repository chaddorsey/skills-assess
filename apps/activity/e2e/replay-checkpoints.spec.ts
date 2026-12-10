// Plan 019, unit N2: replay checkpoints (features/replay.ts; wildfire patch 0006, flood patch 0003).
//
// On each simulation, a live run made and saved as a student makes and saves it, then opened in the
// replay viewer. Three points of the run are reached forward from tick 0 (no checkpoint is restored:
// the replay advances from the first tick), and the replay instance's model-state digest (K11, the
// simulation's own `runRecord.digest`) is read at each. The scrubber goes to the last tick (exact),
// then back to each point, from the end: each backward seek starts from a kept checkpoint (never
// loads the record again), and the digest at each point equals the one reached from tick 0. Back at
// the end the check is exact again. The time of a backward seek from the end to the middle is
// measured (from the scrubber's settled `change` to the viewer showing the tick, in the page).
//
// The scrubber is set as a drag leaves it (its value, `input`, then the settled `change`), since a
// point in the middle of a run cannot be reached with a key press. The digest is read through the
// page's own modules (vite serves `/src/features/run-record.ts`) and the bridge's read of the replay
// frame (read only).
//
// N2_BEFORE=1 runs the same steps on a viewer without checkpoints (the measurement before N2): the
// assertions that a seek started from a checkpoint are skipped; everything else is asserted.
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const BEFORE = process.env.N2_BEFORE === "1";
const LOAD_MS = 900_000;
const notes: Record<string, unknown> = { before: BEFORE };

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const viewer = (page: Page): Promise<any> => h<any>(page, "savedRuns.viewer");

async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await page.mouse.move(640, 880);
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

// The scrubber left at `to` as a drag leaves it; resolves with the milliseconds until the viewer
// shows that tick, ready (measured in the page).
const seekTo = (page: Page, to: number): Promise<number> =>
  page.evaluate(async (t) => {
    const dialog = document.querySelector('[data-testid="replay-viewer"]') as HTMLElement;
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    const began = performance.now();
    scrub.value = String(t);
    scrub.dispatchEvent(new Event("input", { bubbles: true }));
    scrub.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise<void>((resolve, reject) => {
      const limit = began + 900_000;
      const poll = (): void => {
        if (dialog.dataset.phase === "ready" && dialog.dataset.tick === String(t)) return resolve();
        if (dialog.dataset.phase === "failed") return reject(new Error("the replay failed"));
        if (performance.now() > limit) return reject(new Error("the seek did not settle"));
        setTimeout(poll, 2);
      };
      poll();
    });
    return Math.round(performance.now() - began);
  }, to);

// K11 of the replay instance's model state now, by the simulation's own member.
const digestNow = (page: Page, key: string): Promise<string> =>
  page.evaluate(async (k) => {
    const path = "/src/features/run-record.ts";
    const m = await import(/* @vite-ignore */ path);
    const member = m.runRecordOf({ key: k });
    const frame = document.querySelector('[data-testid="replay-frame"]') as HTMLIFrameElement;
    const replayer = (window as any).__hazbot.bridge.run.replayer(frame);
    return member.digest(replayer.modelState());
  }, key);

// From the card's Replay to the viewer ready at tick 0; then the three points, the end, the middle
// and back.
async function checkpointsOn(page: Page, key: string, item: string): Promise<Record<string, unknown>> {
  const c = page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
  await expect(c).toBeVisible({ timeout: 60_000 });
  if (!(await c.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await c.locator("summary").click();
  await expect(c.locator("details")).toHaveJSProperty("open", true);
  await expect(c.getByTestId("saved-card-replay")).toBeEnabled({ timeout: 60_000 });
  const before = (await record(page)).length;
  await c.getByTestId("saved-card-replay").click();
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await viewer(page)).phase, { timeout: LOAD_MS, intervals: [500] }).toBe("ready");
  const opened = (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "opened");
  const last: number = (await viewer(page)).lastTick;
  expect(last, "a run long enough for three points").toBeGreaterThan(60);
  const points = [Math.round(last * 0.25) + 3, Math.round(last * 0.5) + 7, Math.round(last * 0.8) + 1];
  const middle = Math.floor(last / 2);
  const out: Record<string, any> = { item, lastTick: last, points, middle };

  // Forward from tick 0, the record loaded once: the reference digests.
  const forward: string[] = [];
  out.forwardMs = [];
  for (const p of points) {
    out.forwardMs.push(await seekTo(page, p));
    forward.push(await digestNow(page, key));
  }
  const afterForward = await viewer(page);
  if (!BEFORE) {
    expect(afterForward.seeks.slice(-3).map((s: any) => s.via), "forward seeks advance on").toEqual(["advance", "advance", "advance"]);
    expect(afterForward.checkpoints.ticks[0]).toBe(0);
  }
  // To the end: exact.
  out.toEndMs = await seekTo(page, last);
  expect((await viewer(page)).result, "exact at the last tick").toBe("exact");
  const endDigest = await digestNow(page, key);
  // End to middle, twice (each from the end): the measurement.
  out.endToMiddleMs = [];
  const middleDigests: string[] = [];
  for (let i = 0; i < 2; i++) {
    out.endToMiddleMs.push(await seekTo(page, middle));
    middleDigests.push(await digestNow(page, key));
    out[`toEndAgainMs${i}`] = await seekTo(page, last);
    expect((await viewer(page)).result).toBe("exact");
  }
  expect(middleDigests[1]).toBe(middleDigests[0]);
  // From the end back to each point, latest first: the same digest as from tick 0.
  out.backwardMs = [];
  const backward: string[] = [];
  for (const p of [...points].reverse()) {
    out.backwardMs.push(await seekTo(page, p));
    backward.push(await digestNow(page, key));
  }
  backward.reverse();
  out.digests = { forward, backward, end: endDigest, middle: middleDigests[0] };
  expect(backward, "each point's digest from a checkpoint equals its digest from tick 0").toEqual(forward);
  // Back at the end: exact again, and every recorded check exact.
  await seekTo(page, last);
  expect((await viewer(page)).result).toBe("exact");
  expect(await digestNow(page, key)).toBe(endDigest);
  const status = await viewer(page);
  out.seeks = status.seeks;
  out.checkpoints = status.checkpoints;
  out.checkpointFailures = status.checkpointFailures;
  out.loadMs = status.loadMs;
  expect(status.failures).toEqual([]);
  if (!BEFORE) {
    const backSeeks = status.seeks.filter((s: any) => s.from !== null && s.to < s.from);
    expect(backSeeks.length).toBe(2 + 3);
    expect(backSeeks.map((s: any) => s.via), "every backward seek starts from a checkpoint").toEqual(backSeeks.map(() => "checkpoint"));
    expect(status.seeks.filter((s: any) => s.via === "load"), "the record is loaded once").toHaveLength(1);
    expect(status.checkpointFailures).toEqual([]);
  }
  const entries = (await record(page)).filter((e) => e.seq > opened.seq);
  const checks = entries.filter((e) => e.kind === "replay" && e.op === "checked");
  expect(checks.length).toBe(4);
  expect(checks.every((e) => e.result === "exact" && e.tick === last)).toBe(true);
  expect(entries.filter((e) => e.kind === "student-event"), "no simulation event from the replay").toEqual([]);
  await page.getByTestId("replay-close").click();
  await expect(page.getByTestId("replay-viewer")).toBeHidden();
  return out;
}

test.afterAll(() => {
  console.log(`N2-NOTES ${JSON.stringify(notes)}`);
});

test("flood A2P1, defaults on: three points of one run, from a checkpoint and from tick 0, give the same digest", async ({ page }) => {
  test.setTimeout(3_000_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Plan 024 unit AP4's sweep (named edit; not caused by AP4; was "...&defaults=on"): `notebook=` (off) is named, as
  // flood-saved-runs.spec.ts names it since plan 021 OX5 put notebook=1 in flood's profile: with the notebook the shelf
  // is in its "My runs" tab and `.saved-runs` is hidden on entry.
  await page.goto("/?sim=flooding-model&page=a2p1&defaults=on&notebook=", { waitUntil: "commit" });
  // Plan 024 unit AP4's sweep (named edit; not caused by AP4): context=1 (plan 020 CX2) puts a2p1's deck up on entry
  // for a fresh record; dismissed with Start Exploring, as pa2-pages.spec.ts does. Was: no dismissal.
  {
    const deck = page.getByTestId("context");
    if (await deck.waitFor({ state: "visible", timeout: 600_000 }).then(() => true, () => false)) {
      await page.getByTestId("context-start").click();
      await expect(deck).toHaveCount(0);
    }
  }
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await expect(page.locator(".saved-runs")).toBeVisible();
  await page.waitForTimeout(2_000);
  const live = async (): Promise<Frame> => (await (await page.locator(SIM).elementHandle())!.contentFrame())!;
  const started = await press(page, sim, "SimulationStarted", "start-stop-button");
  await expect.poll(async () => (await live()).evaluate(() => (window as any).hazbotRun?.current()?.ticks ?? 0), { timeout: 900_000, intervals: [500] }).toBeGreaterThanOrEqual(300);
  await press(page, sim, "SimulationStopped", "start-stop-button");
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < started.seq).at(-1).sessionId as string;
  const item = `run:${sessionId}:${started.seq}`;
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.item === item) ?? null, { timeout: 60_000 }).not.toBeNull();
  // A note prompt may have opened on the new card; leave it as a student would (Escape skips it).
  await page.keyboard.press("Escape");
  notes.flood = await checkpointsOn(page, "flooding-model", item);
  expect(errors).toEqual([]);
});

test("wildfire A2P3: three points of one run, from a checkpoint and from tick 0, give the same digest", async ({ page }) => {
  test.setTimeout(3_000_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?page=a2p3&engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await h(page, "hazbotReady");
  await page.waitForTimeout(2_000);
  const live = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html") && !x.url().includes("runSeed="))!;
  await live.evaluate(() => {
    (window as any).test.placeSparkInZone(0);
    (window as any).test.placeSparkInZone(1);
  });
  const started = await press(page, sim, "SimulationStarted", "start-button");
  await expect
    .poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > started.seq), { timeout: 1_800_000, intervals: [2000] })
    .toBe(true);
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < started.seq).at(-1).sessionId as string;
  const item = `run:${sessionId}:${started.seq}`;
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.item === item) ?? null, { timeout: 60_000 }).not.toBeNull();
  await page.keyboard.press("Escape");
  notes.wildfire = await checkpointsOn(page, "wildfire-model", item);
  expect(errors).toEqual([]);
});
