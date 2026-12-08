// Plan 016, unit L6a (section 6b.3 L6a, done-when): the Lab water model's saved runs and replay.
//
//  1. Seeded determinism (a2p5, High, rain 0.5): the student picks High, starts and stops the model; the model is then
//     advanced by its own animator step (`APP.anim.step()`, L0's method) to tick 1,098. A replay instance (the shell
//     with replayMode=true, in a frame of the activity page) loads the span's record and steps it to tick 1,098: its
//     digest equals the live model's. On the way it keeps a checkpoint at tick 549; from tick 1,098 the replay is put
//     back to it, and the digest there equals the digest of the seek from tick 0 to 549.
//  2. A second replay instance, fresh, of the same record to tick 1,098: the same digest again (two seeded runs, one
//     digest).
//  3. The shelf (a3p2, facts=1, which puts our column on the page): the student starts, stops (the model advanced by its
//     own step while stopped), saves the span, presses Reset, runs another span, then replays the first to its last
//     tick: the "exact" check passes (the replay's digest equals the saved one).
//
// Digests are the Lab member's (`/src/sims/lab/run-record.ts` `labDigestOf`, served by vite) over each instance's own
// `hazbotRun.modelState()`. The model never ends by itself (016-L0.md): nothing waits for it to. Every wait is
// bounded; each test's timeout is 5 minutes.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 150_000;
const SEEK_MS = 150_000;
const END = 1098;
const MID = 549;
const T0 = Date.now();
const step = (name: string): void => console.log(`L6-STEP ${Math.round((Date.now() - T0) / 1000)}s ${name}`);

// Shared by tests 1 and 2 (one worker runs this file's tests in order).
let saved: { record: any; digest: string } | null = null;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html") && f.parentFrame()?.url().includes("replayMode") !== true).at(-1);

async function waitModel(page: Page, template: string, load: number): Promise<void> {
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", String(load), { timeout: LOAD_MS });
  await expect
    .poll(async () => (await modelFrame(page)?.evaluate((t) => {
      const m = (window as any).APP;
      return Boolean(m && m.template === t && m.templateData && m.templateData[t]);
    }, template)) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
}

async function press(page: Page, name: "StartedModel" | "StoppedModel" | "ReloadedModel", selector: string): Promise<any> {
  const before = (await named(page, name)).length;
  await page.frameLocator(SIM).locator(selector).click({ timeout: 30_000 });
  await expect.poll(async () => (await named(page, name)).length, { timeout: 30_000, intervals: [250] }).toBe(before + 1);
  return (await named(page, name)).at(-1);
}

// Steps the live model with its own animator step until it has done `to` ticks.
async function stepTo(page: Page, to: number): Promise<number> {
  for (;;) {
    const t = await modelFrame(page)!.evaluate((target) => {
      const m = (window as any).APP;
      const stop = performance.now() + 2000;
      while (m.anim.ticks < target && performance.now() < stop) m.anim.step();
      return m.anim.ticks as number;
    }, to);
    if (t >= to) return t;
  }
}

// The Lab member's digest of a frame's `hazbotRun.modelState()` (the shell frame named by its selector).
const digestOf = (page: Page, selector: string): Promise<string> =>
  page.evaluate(async (sel) => {
    const path = "/src/sims/lab/run-record.ts";
    const m = await import(/* @vite-ignore */ path);
    const w = (document.querySelector(sel) as HTMLIFrameElement).contentWindow as any;
    return m.labDigestOf(w.hazbotRun.modelState());
  }, selector);

// A replay instance: the shell with replayMode=true in a frame of the activity page.
async function replayFrame(page: Page, id: string, interactive: string): Promise<string> {
  await page.evaluate(([i, name]) => {
    const f = document.createElement("iframe");
    f.id = i;
    f.style.cssText = "position:fixed;left:0;top:0;width:900px;height:600px;z-index:9999";
    f.src = `/sim/lab/index.html?interactive=${name}&replayMode=true`;
    document.body.append(f);
  }, [id, interactive] as const);
  const sel = `#${id}`;
  await expect.poll(() => page.evaluate((s) => Boolean(((document.querySelector(s) as HTMLIFrameElement).contentWindow as any)?.hazbotReplay), sel), { timeout: LOAD_MS }).toBe(true);
  return sel;
}

const replayLoad = (page: Page, sel: string, rec: unknown): Promise<string | null> =>
  page.evaluate(([s, r]) => ((document.querySelector(s as string) as HTMLIFrameElement).contentWindow as any).hazbotReplay.load(r), [sel, rec] as const);

// Advances the replay to `to` (in calls of up to 2 s each); returns its progress.
async function replayTo(page: Page, sel: string, to: number): Promise<{ ticks: number; firstDifference: unknown }> {
  const limit = Date.now() + SEEK_MS;
  for (;;) {
    const p = await page.evaluate(([s, t]) => ((document.querySelector(s as string) as HTMLIFrameElement).contentWindow as any).hazbotReplay.advance(t, 2000), [sel, to] as const);
    if (p.ticks >= to || p.firstDifference) return p;
    if (Date.now() > limit) throw new Error(`the replay did not reach tick ${to}`);
  }
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a2p5, High, rain 0.5: the replay of a seeded span reaches the live model's digest at tick 1,098, and a seek back to 549 gives the digest of a seek from 0", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=lab&page=a2p5", { timeout: LOAD_MS });
  await waitModel(page, "state/low-res/water-table-low.json", 1);
  // The student picks High: the model reloads with it (ReloadedModel, then PulldownChanged).
  await page.frameLocator(SIM).locator("#templatePulldown select").selectOption("2");
  await waitModel(page, "state/low-res/water-table-high.json", 2);
  const started = await press(page, "StartedModel", "#playback .play-pause");
  await press(page, "StoppedModel", "#playback .play-pause");
  expect(started.data).toMatchObject({ rainProbability: 0.5, template: "state/low-res/water-table-high.json" });
  expect(Number.isInteger(started.data.seed)).toBe(true);
  step("live: stepping to 1098");
  expect(await stepTo(page, END)).toBe(END);
  const live = await page.evaluate((s) => ((document.querySelector(s) as HTMLIFrameElement).contentWindow as any).hazbotRun.current(), SIM);
  const { state: _state, ...rec } = live;
  const liveDigest = await digestOf(page, SIM);
  console.log("L6-LIVE", JSON.stringify({ seed: rec.seed, ticks: rec.ticks, inputs: rec.inputs, readyAtStart: rec.readyAtStart, consistent: rec.consistent, digest: liveDigest }));
  expect([rec.ticks, rec.seed, rec.readyAtStart, rec.consistent]).toEqual([END, started.data.seed, true, true]);

  step("replay A: load");
  const a = await replayFrame(page, "replay-a", "water-table");
  expect(await replayLoad(page, a, rec)).toBeNull();
  const p549 = await replayTo(page, a, MID);
  expect(p549).toEqual({ ticks: MID, firstDifference: null });
  const forward549 = await digestOf(page, a);
  const cp = await page.evaluate((s) => {
    const r = ((document.querySelector(s) as HTMLIFrameElement).contentWindow as any).hazbotReplay;
    (window as any).__l6cp = r.checkpoint();
    return { ticks: (window as any).__l6cp.ticks, bytes: (window as any).__l6cp.bytes };
  }, a);
  console.log("L6-CHECKPOINT", JSON.stringify(cp));
  step("replay A: on to 1098");
  const pEnd = await replayTo(page, a, END);
  console.log("L6-REPLAY-A", JSON.stringify(pEnd));
  expect(pEnd).toEqual({ ticks: END, firstDifference: null });
  const replayDigest = await digestOf(page, a);
  expect(replayDigest).toBe(liveDigest);
  step("replay A: back to 549");
  const back = await page.evaluate((s) => ((document.querySelector(s) as HTMLIFrameElement).contentWindow as any).hazbotReplay.restore((window as any).__l6cp), a);
  expect(back).toBeNull();
  const backward549 = await digestOf(page, a);
  console.log("L6-DIGESTS", JSON.stringify({ live1098: liveDigest, replay1098: replayDigest, forward549, backward549 }));
  expect(backward549).toBe(forward549);
  // And on again from the checkpoint to the end: the same digest.
  expect(await replayTo(page, a, END)).toEqual({ ticks: END, firstDifference: null });
  expect(await digestOf(page, a)).toBe(liveDigest);
  saved = { record: rec, digest: liveDigest };
  expect(errors).toEqual([]);
});

test("a2p5: a second, fresh replay of the same seeded record gives the same digest at tick 1,098", async ({ page }) => {
  test.setTimeout(TEST_MS);
  expect(saved, "test 1 kept the record").not.toBeNull();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=lab&page=a2p5", { timeout: LOAD_MS });
  await waitModel(page, "state/low-res/water-table-low.json", 1);
  const b = await replayFrame(page, "replay-b", "water-table");
  expect(await replayLoad(page, b, saved!.record)).toBeNull();
  const p = await replayTo(page, b, END);
  const digest = await digestOf(page, b);
  console.log("L6-REPLAY-B", JSON.stringify({ ...p, digest }));
  expect(p).toEqual({ ticks: END, firstDifference: null });
  expect(digest).toBe(saved!.digest);
  expect(errors).toEqual([]);
});

test("a3p2 shelf: save a span, Reset, run another, Replay the first to its last tick: exact", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=lab&page=a3p2&facts=1", { timeout: LOAD_MS });
  await waitModel(page, "state/low-res/permeability.json", 1);
  await expect(page.locator(".saved-runs")).toBeVisible({ timeout: LOAD_MS });
  const first = await press(page, "StartedModel", "#playback .play-pause");
  await press(page, "StoppedModel", "#playback .play-pause");
  const ticks = await stepTo(page, 200);
  step(`span 1 at tick ${ticks}`);
  console.log("L6-SPAN1", JSON.stringify(await page.evaluate((s) => {
    const r = ((document.querySelector(s) as HTMLIFrameElement).contentWindow as any).hazbotRun.current();
    return r && { ticks: r.ticks, hashes: r.hashes.length, readyAtStart: r.readyAtStart, consistent: r.consistent, started: r.started, seed: r.seed, inputs: r.inputs };
  }, SIM)));
  await page.getByTestId("saved-runs-save-run").click({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === first.seq) ?? null, { timeout: 60_000 }).not.toBeNull();
  await page.keyboard.press("Escape");
  const savedEntry = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === first.seq);
  console.log("L6-SAVED", JSON.stringify(savedEntry));
  expect(savedEntry.reproducible).toBe(true);
  // Reset (a new model; the span ends), then a second span.
  await press(page, "ReloadedModel", "#playback .reset");
  await waitModel(page, "state/low-res/permeability.json", 2);
  await press(page, "StartedModel", "#playback .play-pause");
  await press(page, "StoppedModel", "#playback .play-pause");
  await stepTo(page, 60);
  // Replay the first span.
  const card = page.locator(`[data-testid="saved-card"][data-item="${savedEntry.item}"]`);
  await expect(card).toBeVisible({ timeout: 60_000 });
  if (!(await card.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await card.locator("summary").click({ timeout: 30_000 });
  await expect(card.getByTestId("saved-card-replay")).toBeEnabled({ timeout: 60_000 });
  await card.getByTestId("saved-card-replay").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await page.evaluate(() => (window as any).__hazbot.savedRuns.viewer())).phase, { timeout: LOAD_MS, intervals: [500] }).toBe("ready");
  const last = (await page.evaluate(() => (window as any).__hazbot.savedRuns.viewer())).lastTick as number;
  step(`replay: seek to ${last}`);
  expect(last).toBe(ticks);
  await page.evaluate(async ([t, ms]) => {
    const dialog = document.querySelector('[data-testid="replay-viewer"]') as HTMLElement;
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    scrub.value = String(t);
    scrub.dispatchEvent(new Event("input", { bubbles: true }));
    scrub.dispatchEvent(new Event("change", { bubbles: true }));
    const limit = performance.now() + ms;
    await new Promise<void>((resolve, reject) => {
      const poll = (): void => {
        if (dialog.dataset.phase === "ready" && dialog.dataset.tick === String(t)) return resolve();
        if (dialog.dataset.phase === "failed") return reject(new Error("the replay failed"));
        if (performance.now() > limit) return reject(new Error("the seek did not settle"));
        setTimeout(poll, 20);
      };
      poll();
    });
  }, [last, SEEK_MS] as const);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.item === savedEntry.item).length, { timeout: 30_000 }).toBeGreaterThanOrEqual(1);
  const checks = (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.item === savedEntry.item);
  console.log("L6-CHECKS", JSON.stringify(checks));
  expect(checks.every((e) => e.result === "exact" && e.tick === last)).toBe(true);
  await page.getByTestId("replay-close").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);
  expect(errors).toEqual([]);
});
