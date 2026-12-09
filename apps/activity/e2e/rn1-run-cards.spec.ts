// Plan 020, unit RN1 (docs/completion/020-RN1.md): the rich run cards and the wide Runs tab's sort and filter
// (features/run-cards.ts; flood's face sims/flooding-model/run-card-face.ts), in a browser, behind notebook=1 with
// drafts=1 (the words are drafts). The spec plays the student: the simulation's own sliders, Start and Restart, the
// footer's "Save this run", the notebook's tabs and expand control, the tools' selects, the card's summary, the pointer
// and the arrow keys. It reads the record and the debug handle; it never calls one to make anything happen.
//
//  1. Flood A2P1 at 1440x900: a light run and a heavy run, each paused after RUN_TICKS ticks and saved. Both cards show
//     the graph (flood area over time, from the run's pause time-course entry) beside the map; both graphs have the same
//     fixed y axis (0, 1700, 3400 acres); the heavy run's map is the picture at the peak (taken during the run). Wide:
//     sorted by peak flood area the heavy card comes first, reversed the light; a filter on rain keeps one. A card
//     selected shows Replay. A2P1 has no gauges, so its cards have one graph (no dots). Then 1280x800, wide and side.
//  2. Flood A2P6 (gauges 1-3) at 1440x900: the capture's cost, measured: the same heavy run with no rich cards
//     (notebook=1, no drafts=1: no capture) and with them (drafts=1: the capture at each new maximum), the simulation's
//     frames per second and ticks per second over the same tick window. Then the card saved, selected, and flipped by
//     the pointer and the arrow keys through flood area, gauge 1, 2, 3, each on its own fixed axis (3400; 34, 34, 40).
//
// Pictures to docs/completion/020-RN1-shots/ (synthetic runs only).
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const RUN_TICKS = 260;
const SHOTS = new URL("../../../docs/completion/020-RN1-shots/", import.meta.url);
// The column (no switch that poses anything by itself), the facts with the live reads (tiers=1: a pause writes the
// run's series), the notebook.
const COLUMN = "statements=1&facts=1&tiers=1&starters=1&attach=1";
const A2P1 = `/?sim=flooding-model&page=a2p1&${COLUMN}&drafts=1&notebook=1`;
const A2P6 = `/?sim=flooding-model&page=a2p6&${COLUMN}&drafts=1&notebook=1`;
const A2P6_OFF = `/?sim=flooding-model&page=a2p6&${COLUMN}&notebook=1`;

const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const runCards = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.savedRuns.runCards());

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
const ticksNow = async (page: Page): Promise<number> => (await liveFrame(page)).evaluate(() => (window as any).hazbotRun?.current()?.ticks ?? 0);
async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}
const pressStart = (page: Page, sim: FrameLocator) => press(page, sim, "SimulationStarted", "start-stop-button");
const pressPause = (page: Page, sim: FrameLocator) => press(page, sim, "SimulationStopped", "start-stop-button");
const pressRestart = (page: Page, sim: FrameLocator) => press(page, sim, "SimulationRestarted", "restart-button");
async function untilTicks(page: Page, ticks: number): Promise<void> {
  await expect.poll(() => ticksNow(page), { timeout: 900_000, intervals: [250] }).toBeGreaterThanOrEqual(ticks);
}
// As the student: the slider's mark label's x, on the slider's rail (flood-saved-runs.spec.ts).
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel", { hasText: label }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}

async function bootFlood(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && (window as any).__hazbot.bridge.ready() && !!(window as any).__hazbot.notebook, undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(1_500);
  return sim;
}

// A run with this rain, paused after `ticks` and saved from the footer; its pause's series entry in the record.
async function runAndSave(page: Page, sim: FrameLocator, rain: string, ticks: number): Promise<{ item: string; start: any }> {
  await slideTo(page, sim, "rain-intensity", rain);
  await page.waitForTimeout(500);
  const start = await pressStart(page, sim);
  expect(start.data.rainIntensity).toBe(rain.toLowerCase());
  await untilTicks(page, ticks);
  const stop = await pressPause(page, sim);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "time-course" && e.endedSeq === stop.seq && e.readAt === "pause"), { timeout: 60_000 }).toBe(true);
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < start.seq).at(-1).sessionId as string;
  const item = `run:${sessionId}:${start.seq}`;
  const save = page.locator('[data-testid="notebook-footer"] [data-testid="saved-runs-save-run"]');
  await expect(save).toBeVisible({ timeout: 60_000 });
  await save.click();
  await expect(card(page, item)).toBeVisible({ timeout: 60_000 });
  // The save opens the card's note field with its prompt: skipped (Escape).
  const input = card(page, item).getByTestId("saved-card-note-input");
  if (await input.isVisible().catch(() => false)) await input.press("Escape");
  return { item, start };
}
const card = (page: Page, item: string): Locator => page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
const graphOf = (c: Locator) => c.getByTestId("run-card-svg");
async function graphRead(c: Locator): Promise<{ graph: string | null; yMax: string | null; ticks: string[]; points: number; lines: number }> {
  const svg = graphOf(c);
  return {
    graph: await svg.getAttribute("data-graph"),
    yMax: await svg.getAttribute("data-y-max"),
    ticks: await svg.getByTestId("run-card-tick").allTextContents(),
    points: Number(await svg.getAttribute("data-points")),
    lines: await svg.getByTestId("run-card-line").count(),
  };
}
const order = (page: Page): Promise<(string | null)[]> => page.locator('[data-testid="saved-card"]').evaluateAll((xs) => xs.filter((x) => (x as HTMLElement).offsetParent !== null).map((x) => x.getAttribute("data-item")));
async function select(page: Page, id: string, value: string): Promise<void> {
  await page.getByTestId(`run-cards-${id}`).selectOption(value);
  await page.waitForTimeout(200);
}

test.describe("1440x900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("1. flood A2P1: a light and a heavy run saved; graph beside map on one fixed axis; the wide tab sorts by peak flood area", async ({ page }) => {
    test.setTimeout(LOAD_MS + 2_400_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const sim = await bootFlood(page, A2P1);
    await page.getByTestId("notebook-tab-runs").click();

    const light = await runAndSave(page, sim, "Light", RUN_TICKS);
    await pressRestart(page, sim);
    const heavy = await runAndSave(page, sim, "Heavy", RUN_TICKS);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(1_000);

    const reads: Record<string, unknown> = {};
    for (const [name, r] of [["light", light], ["heavy", heavy]] as const) {
      const c = card(page, r.item);
      await expect(c).toHaveAttribute("data-face", "rich");
      const g = await graphRead(c);
      reads[name] = { ...g, picture: await c.getByTestId("saved-card-picture").getAttribute("data-picture"), caption: await c.getByTestId("run-card-map-caption").textContent(), chips: await c.locator(".run-card-chip").allTextContents() };
      // The graph: flood area, on the fixed axis 0..3400 acres with its tick labels, drawn from the run's series.
      expect(g).toMatchObject({ graph: "area", yMax: "3400", ticks: ["0", "1700", "3400"] });
      expect(g.points, `${name}: the series' points`).toBeGreaterThan(100);
      expect(g.lines).toBeGreaterThan(0);
      await expect(c.getByTestId("saved-card-picture")).toBeVisible();
      // A2P1 has no gauges: one graph, no dots.
      await expect(c.getByTestId("run-card-dots")).toHaveCount(0);
    }
    console.log(`RN1-NOTES cards ${JSON.stringify(reads)}`);
    // The heavy run flooded: its map is the picture at the peak, taken during the run.
    expect((reads.heavy as { picture: string }).picture).toBe("peak");
    expect((reads.heavy as { caption: string }).caption).toBe("At the peak");
    const status = await runCards(page);
    console.log(`RN1-NOTES captures ${JSON.stringify(status.captures)}`);
    const peaks = Object.fromEntries(status.faces.map((f: any) => [f.item, f.facts.sort.peak]));
    expect(peaks[heavy.item]).toBeGreaterThan(peaks[light.item] ?? -1);
    await shot(page, "01-1440x900-side-two-cards");

    // Selected: the card opens (highlighted) and shows Replay.
    await card(page, heavy.item).locator("summary").click();
    await expect(card(page, heavy.item).locator("details")).toHaveJSProperty("open", true);
    await expect(card(page, heavy.item).getByTestId("saved-card-replay")).toBeVisible();
    await shot(page, "02-1440x900-side-selected");
    await card(page, heavy.item).locator("summary").click();

    // Wide: the tools; sort by peak flood area (largest first), reversed, a filter.
    await page.getByTestId("notebook-expand").click();
    await expect(page.getByTestId("run-cards-tools")).toBeVisible();
    await select(page, "sort", "peak");
    expect(await order(page)).toEqual([heavy.item, light.item]);
    await shot(page, "03-1440x900-wide-sorted-by-peak");
    await page.getByTestId("run-cards-reverse").click();
    await page.waitForTimeout(200);
    expect(await order(page)).toEqual([light.item, heavy.item]);
    await page.getByTestId("run-cards-reverse").click();
    await select(page, "filter-rain", "light");
    expect(await order(page)).toEqual([light.item]);
    await shot(page, "04-1440x900-wide-filter-light");
    await select(page, "filter-rain", "");
    await select(page, "filter-claim", "yes");
    expect(await order(page)).toEqual([]);
    await expect(page.getByTestId("saved-runs-none")).toBeVisible();
    await select(page, "filter-claim", "");
    expect(await order(page)).toEqual([heavy.item, light.item]);

    // 1280x800: wide, then at the side (the shelf's own order, newest first).
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(800);
    await shot(page, "05-1280x800-wide-sorted-by-peak");
    await page.getByTestId("notebook-expand").click();
    expect(await order(page)).toEqual([heavy.item, light.item]);
    await card(page, light.item).locator("summary").click();
    await page.mouse.move(2, 2);
    await shot(page, "06-1280x800-side-selected");
    // Nothing of the sort, filter or selection is recorded.
    const kinds = new Set((await record(page)).filter((e) => e.seq > heavy.start.seq).map((e) => e.kind));
    expect([...kinds].filter((k) => !["student-event", "time-course", "saved", "note"].includes(k))).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("2. flood A2P6: the capture's cost measured; a card flipped through flood area and gauges 1-3", async ({ page }) => {
    test.setTimeout(LOAD_MS * 2 + 2_400_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const FROM = 40;
    const TO = 200;
    // Frames per second of the simulation's own window (a counter on its requestAnimationFrame) and ticks per second,
    // from tick FROM to tick TO of a heavy run.
    async function measure(sim: FrameLocator): Promise<{ fps: number; ticksPerSecond: number; seconds: number; frames: number }> {
      await (await liveFrame(page)).evaluate(() => {
        const w = window as any;
        w.__rn1Frames = 0;
        const f = (): void => {
          w.__rn1Frames++;
          w.requestAnimationFrame(f);
        };
        w.requestAnimationFrame(f);
      });
      await slideTo(page, sim, "rain-intensity", "Heavy");
      await page.waitForTimeout(500);
      await pressStart(page, sim);
      await untilTicks(page, FROM);
      const a = await (await liveFrame(page)).evaluate(() => ({ frames: (window as any).__rn1Frames, ticks: (window as any).hazbotRun.current().ticks, t: performance.now() }));
      await untilTicks(page, TO);
      const b = await (await liveFrame(page)).evaluate(() => ({ frames: (window as any).__rn1Frames, ticks: (window as any).hazbotRun.current().ticks, t: performance.now() }));
      await pressPause(page, sim);
      const seconds = (b.t - a.t) / 1000;
      return { fps: (b.frames - a.frames) / seconds, ticksPerSecond: (b.ticks - a.ticks) / seconds, seconds, frames: b.frames - a.frames };
    }

    // Without the rich cards (no drafts=1): no capture.
    let sim = await bootFlood(page, A2P6_OFF);
    expect(await runCards(page)).toBeNull();
    const off = await measure(sim);
    // With them: the capture at each new maximum.
    sim = await bootFlood(page, A2P6);
    await page.getByTestId("notebook-tab-runs").click();
    const on = await measure(sim);
    const status = await runCards(page);
    console.log(`RN1-NOTES capture-cost off ${JSON.stringify(off)} on ${JSON.stringify(on)} captures ${status.captures.length} ${JSON.stringify(status.captures)}`);
    test.info().annotations.push({ type: "capture-cost", description: JSON.stringify({ off, on, captures: status.captures }) });
    expect(status.captures.length).toBeGreaterThan(0);

    // The paused run saved; its card selected and flipped.
    const stop = (await events(page, "SimulationStopped")).at(-1);
    await expect.poll(async () => (await record(page)).some((e) => e.kind === "time-course" && e.endedSeq === stop.seq), { timeout: 60_000 }).toBe(true);
    const start = (await events(page, "SimulationStarted")).at(-1);
    const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < start.seq).at(-1).sessionId as string;
    const item = `run:${sessionId}:${start.seq}`;
    await page.locator('[data-testid="notebook-footer"] [data-testid="saved-runs-save-run"]').click();
    const c = card(page, item);
    await expect(c).toBeVisible({ timeout: 60_000 });
    const input = c.getByTestId("saved-card-note-input");
    if (await input.isVisible().catch(() => false)) await input.press("Escape");
    await expect(c.getByTestId("saved-card-picture")).toHaveAttribute("data-picture", "peak");
    await c.locator("summary").click();
    await expect(c.locator("details")).toHaveJSProperty("open", true);
    await expect(c.getByTestId("saved-card-replay")).toBeVisible();
    await expect(c.getByTestId("run-card-dots")).toBeVisible();
    const box = (await c.locator("details").boundingBox())!;
    const seen: unknown[] = [];
    for (const f of [0.1, 0.35, 0.6, 0.9]) {
      await page.mouse.move(box.x + box.width * f, box.y + box.height / 2);
      await page.waitForTimeout(150);
      const g = await graphRead(c);
      seen.push([g.graph, g.yMax, g.ticks, g.points > 0]);
      if (f === 0.35) await shot(page, "07-1440x900-a2p6-flipped-gauge1");
    }
    expect(seen).toEqual([
      ["area", "3400", ["0", "1700", "3400"], true],
      ["gauge1", "34", ["0", "17", "34"], true],
      ["gauge2", "34", ["0", "17", "34"], true],
      ["gauge3", "40", ["0", "20", "40"], true],
    ]);
    await expect(c.locator(".run-card-dot-on")).toHaveAttribute("data-graph", "gauge3");
    // The arrow keys, from the card's summary.
    await c.locator("summary").focus();
    await page.keyboard.press("ArrowLeft");
    expect((await graphRead(c)).graph).toBe("gauge2");
    await page.keyboard.press("Home");
    expect((await graphRead(c)).graph).toBe("area");
    await page.keyboard.press("ArrowRight");
    expect((await graphRead(c)).graph).toBe("gauge1");
    await shot(page, "08-1440x900-a2p6-keys-gauge1");
    expect(errors).toEqual([]);
  });
});
