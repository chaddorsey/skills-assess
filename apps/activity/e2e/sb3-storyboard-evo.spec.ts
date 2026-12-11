// Plan 028, unit SB (docs/completion/028-SB.md; the brief docs/handoff/025-storyboard-for-evolution-readiness.md): the
// storyboard on Evolution Readiness pages, live, at 1440x900. The spec plays the student (the simulation's buttons, the
// shelf's buttons, the pointer); it reads the record and the stored storyboard through __hazbot and never calls a
// handle to make anything happen. Each test has a hard timeout of 5 minutes and every wait is bounded.
//
//  A. a10p5 (super-model-no-foxes, one line chart) with drafts=1 (SB2: without): grass and rabbits, Start, about 15 s, Pause; the
//     ModelStopped entry carries the graph history; Save this moment; Add to storyboard; drag the tile out; Create
//     Card. The view picker lists the chart by its own title, "All graphs [draft]" and "Model"; the graph view drawn;
//     the moment slider at second 5 marks the line; "All graphs" and "Model" shown in turn.
//  B. a8p4 (dam-plants-rabbits, two bar charts) WITHOUT drafts=1: Start, about 12 s, Pause, Save this moment, add,
//     Create Card: the picker lists both charts by their titles and "Model", and no draft word ("All graphs" is left
//     out, never an id or an empty label); the second chart's bars drawn.
//  C. a10p5 again: a run, saved; Replay from the storyboard's run card; paused; "Create a card from this moment": the
//     moment card's view is `picture:moment:<n>` with n the model SECOND shown by the film's clock (not hour 0).
// Pictures to docs/completion/028-SB-shots/.
// Plan 028, unit SB2 (docs/completion/028-SB2.md; named edits marked "SB2"): the owner's round-3 answers approve
// W-SB-view-graphs ("All graphs") and W-SB-er-moment-unit ("Second") as drafted, and SB-all-graphs-one =
// "only-with-two-or-more-charts". So every test runs WITHOUT drafts=1: A (one chart) has no "All graphs"; B (two charts)
// has it; the slider reads "Second <n>"; and the a8p4 card's long chart title no longer pushes slot 2 past the card's
// edge (card-style.ts). Pictures to docs/completion/028-SB2-shots/ (the SB pictures are kept as they were).
import { mkdirSync } from "node:fs";
import type { Frame, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 120_000;
const STEP_MS = 30_000;
const HARD_MS = 300_000;
const A10P5 = "/?sim=evolution-readiness&page=a10p5&statements=1&storyboard=1";
const A8P4 = "/?sim=evolution-readiness&page=a8p4&statements=1&storyboard=1";
const SHOTS = new URL("../../../docs/completion/028-SB2-shots/", import.meta.url); // SB2 (was 028-SB-shots/)

const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const doc = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.storyboard.doc());
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH) && !x.url().includes("replayMode"));
  if (!f) throw new Error("the live Evolution Readiness frame was not found");
  return f;
};
const tickOf = (f: Frame): Promise<number> => f.evaluate(() => (window as any).hazbotRun.current().tick as number);

async function boot(page: Page, url: string): Promise<{ sim: ReturnType<Page["frameLocator"]>; frame: Frame }> {
  await page.goto(url, { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const frame = liveFrame(page);
  await frame.waitForFunction(() => Boolean((window as any).model?.env && (window as any).hazbotRun), null, { timeout: LOAD_MS });
  await expect(page.locator(".saved-runs")).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.storyboard, undefined, { timeout: LOAD_MS });
  return { sim, frame };
}

async function press(page: Page, sim: ReturnType<Page["frameLocator"]>, testid: string, name: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${testid}"]`).first().click({ timeout: STEP_MS });
  await expect.poll(async () => (await events(page, name)).length, { timeout: STEP_MS, intervals: [250] }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

// Start, run to at least `ticks`, Pause; returns the ModelStopped entry.
async function runFor(page: Page, sim: ReturnType<Page["frameLocator"]>, frame: Frame, ticks: number): Promise<any> {
  await press(page, sim, "play", "ModelStarted");
  await expect.poll(() => tickOf(frame), { timeout: 90_000, intervals: [500] }).toBeGreaterThanOrEqual(ticks);
  return press(page, sim, "pause", "ModelStopped");
}

async function saveMoment(page: Page, pausedSeq: number): Promise<any> {
  await expect(page.getByTestId("saved-runs-save-moment")).toBeEnabled({ timeout: STEP_MS });
  await page.getByTestId("saved-runs-save-moment").click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.pausedSeq === pausedSeq) ?? null, { timeout: 60_000, intervals: [250] }).not.toBeNull();
  return (await record(page)).find((e) => e.kind === "saved" && e.pausedSeq === pausedSeq);
}

async function drag(page: Page, from: Locator, x: number, y: number): Promise<void> {
  const b = (await from.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width / 2 + ((x - b.x - b.width / 2) * i) / 8, b.y + b.height / 2 + ((y - b.y - b.height / 2) * i) / 8);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(300);
}

// Add the saved item to the storyboard, open it, drag the tile onto the paper; returns the blocks reader.
async function onTheBoard(page: Page, item: string): Promise<() => Promise<any[]>> {
  const add = page.locator(`[data-testid="story-add"][data-story-ref="${item}"]`);
  await expect(add).toBeVisible({ timeout: STEP_MS });
  await add.click();
  await expect.poll(async () => (await doc(page)).drawer, { timeout: STEP_MS }).toEqual([{ kind: "run", ref: item }]);
  await page.getByTestId("storyboard-toggle").click();
  const panel = page.getByTestId("storyboard-panel");
  await expect(panel).toBeVisible({ timeout: STEP_MS });
  await expect.poll(async () => (await panel.boundingBox())?.x ?? 9999, { timeout: 10_000 }).toBeLessThan(120);
  await page.waitForTimeout(500);
  const tile = page.getByTestId("storyboard-drawer-tile").first();
  const blocks = async (): Promise<any[]> => (await doc(page)).pages[0].blocks;
  for (let i = 0; i < 3 && (await blocks()).length === 0; i++) await drag(page, tile, 500, 260);
  await expect.poll(async () => (await blocks()).map((b) => b.kind), { timeout: STEP_MS }).toEqual(["run"]);
  return blocks;
}

test.use({ viewport: { width: 1440, height: 900 } });

// SB2 (named edit; was "with drafts=1 ... all graphs ...", the URL with &drafts=1, "All graphs [draft]" listed and shown,
// the label "Second [draft] 5"): no drafts=1; one chart, so no "All graphs"; the label "Second 5".
test("SB-A: a10p5 (one chart) without drafts=1: the line graph by its own title, the model, no all graphs, the moment slider in seconds", async ({ page }) => {
  test.setTimeout(HARD_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, A10P5);
  await press(page, sim, "add-grass", "OrganismsAdded");
  await press(page, sim, "add-rabbits", "OrganismsAdded");
  const stopped = await runFor(page, sim, frame, 280);
  // The stop carries the graph history: one sample per second, the chart described.
  expect(stopped.data.graph.format).toBe("er-graph-history/1");
  expect(stopped.data.graph.charts.map((c: any) => [c.id, c.kind])).toEqual([["graph", "line"]]);
  expect(stopped.data.graph.samples.length).toBeGreaterThanOrEqual(10);
  console.log("SB-GRAPH-BYTES", JSON.stringify({ tick: stopped.data.tick, samples: stopped.data.graph.samples.length, bytes: JSON.stringify(stopped.data.graph).length }));
  const saved = await saveMoment(page, stopped.seq);
  const blocks = await onTheBoard(page, saved.item);

  const runCard = page.getByTestId("sbc-run").first();
  await runCard.locator('[data-action="create-card"]').click();
  await expect.poll(async () => (await blocks()).map((b) => b.kind), { timeout: STEP_MS }).toEqual(["run", "artifact"]);
  const art = page.getByTestId("sbc-artifact").first();
  const pick = art.locator('[data-action="view"]').first();
  const title = stopped.data.graph.charts[0].title as string;
  await expect.poll(async () => (await pick.locator("option").allTextContents()).slice(0, 2), { timeout: STEP_MS }).toEqual([title, "Model"]);
  expect((await pick.locator("option").allTextContents()).some((o) => /All graphs|W-SB|\[draft\]/.test(o))).toBe(false);
  await pick.selectOption({ label: title });
  await expect.poll(async () => (await blocks())[1].views[0], { timeout: STEP_MS }).toBe("graph:graph");
  await expect(art.locator('[data-testid="story-er-graph"]').first()).toBeVisible();
  await expect(art.locator('[data-testid="story-er-graph-line"]').first()).toBeVisible();
  // The moment slider (in seconds) at 5: the line marked there.
  const range = art.locator('[data-action="moment"]');
  await expect(range).toBeVisible();
  await range.fill("5");
  await range.dispatchEvent("change");
  await expect.poll(async () => (await blocks())[1].moment, { timeout: STEP_MS }).toBe(5);
  await expect(art.locator('[data-testid="story-graph-moment"]').first()).toHaveAttribute("data-at", "5");
  await expect(art.getByTestId("sbc-moment-label")).toHaveText("Second 5");
  await expect(art).not.toContainText("[draft]");
  await shot(page, "a1-one-chart-second-5-no-all-graphs");
  expect(errors).toEqual([]);
});

// SB2 (named edit; was "both bar charts by their titles, no draft word", "All graphs" absent and the label the bare
// "3"): "All graphs" is listed (two charts) and shown; the label is "Second 3"; both slots lie inside the card.
test("SB-B: a8p4 (two charts) without drafts=1: both bar charts by their titles, all graphs, seconds, the slots inside the card", async ({ page }) => {
  test.setTimeout(HARD_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, A8P4);
  const stopped = await runFor(page, sim, frame, 220);
  expect(stopped.data.graph.charts.map((c: any) => [c.id, c.kind])).toEqual([
    ["chart1", "bars"],
    ["chart2", "bars"],
  ]);
  const titles = stopped.data.graph.charts.map((c: any) => c.title as string);
  const saved = await saveMoment(page, stopped.seq);
  const blocks = await onTheBoard(page, saved.item);
  await page.getByTestId("sbc-run").first().locator('[data-action="create-card"]').click();
  await expect.poll(async () => (await blocks()).map((b) => b.kind), { timeout: STEP_MS }).toEqual(["run", "artifact"]);
  const art = page.getByTestId("sbc-artifact").first();
  const pick = art.locator('[data-action="view"]').first();
  const options = await pick.locator("option").allTextContents();
  expect(options.slice(0, 4)).toEqual([...titles, "All graphs", "Model"]);
  expect(options.some((o) => /W-SB|\[draft\]|^\s*$/.test(o))).toBe(false);
  await pick.selectOption({ label: titles[1]! });
  await expect.poll(async () => (await blocks())[1].views[0], { timeout: STEP_MS }).toBe("graph:chart2");
  // The chart is drawn with one bar per row (a bar of value 0 has no height, so the rows are counted, not "visible").
  await expect(art.locator('[data-testid="story-er-graph"]').first()).toBeVisible();
  await expect.poll(() => art.locator('[data-testid="story-er-graph-bar"]').count(), { timeout: STEP_MS }).toBeGreaterThan(0);
  // SB2: the unit word is approved, so the slider's label is "Second 3" without drafts=1.
  const range = art.locator('[data-action="moment"]');
  await range.fill("3");
  await range.dispatchEvent("change");
  await expect(art.getByTestId("sbc-moment-label")).toHaveText("Second 3");
  // SB2, the a8p4 overflow: with the long title in slot 1's picker, each slot (its picker, pencil and view) lies inside
  // the card's face, and the two slots do not overlap.
  const inside = async (): Promise<void> => {
    const face = (await art.locator(".sbc-front").first().boundingBox())!;
    const slots = art.locator('.sbc-front [data-testid="sbc-slot"]');
    await expect(slots).toHaveCount(2);
    const boxes = [];
    for (let i = 0; i < 2; i++) {
      for (const sel of ['[data-action="view"]', '[data-action="draw"]', ".sbc-slot-view"]) {
        const b = (await slots.nth(i).locator(sel).first().boundingBox())!;
        expect(b.x, `slot ${i} ${sel} left`).toBeGreaterThanOrEqual(face.x - 0.5);
        expect(b.x + b.width, `slot ${i} ${sel} right`).toBeLessThanOrEqual(face.x + face.width + 0.5);
      }
      boxes.push((await slots.nth(i).boundingBox())!);
    }
    expect(boxes[0]!.x + boxes[0]!.width, "slot 1 ends before slot 2 begins").toBeLessThanOrEqual(boxes[1]!.x + 0.5);
  };
  await inside();
  await shot(page, "b1-a8p4-long-title-inside-card-second-3");
  await pick.selectOption({ label: "All graphs" });
  await expect.poll(async () => (await blocks())[1].views[0], { timeout: STEP_MS }).toBe("graph:all");
  await expect(art.locator('[data-testid="story-multiview-cell"]')).toHaveCount(2);
  await inside();
  await shot(page, "b2-a8p4-all-graphs");
  expect(errors).toEqual([]);
});

test("SB-C: a10p5: Replay from the storyboard, paused, a card from this moment at the model second", async ({ page }) => {
  test.setTimeout(HARD_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, A10P5); // SB2 (named edit; was `${A10P5}&drafts=1`)
  await press(page, sim, "add-grass", "OrganismsAdded");
  await press(page, sim, "add-rabbits", "OrganismsAdded");
  const stopped = await runFor(page, sim, frame, 200);
  const saved = await saveMoment(page, stopped.seq);
  const blocks = await onTheBoard(page, saved.item);
  await page.getByTestId("sbc-run").first().locator('[data-action="replay"]').click();
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: STEP_MS });
  const momentButton = page.getByTestId("replay-create-from-moment");
  await expect(momentButton).toBeVisible({ timeout: 150_000 });
  // Seek to the middle of the run (a student's drag ends: input, then change), then wait for it to be ready there.
  const mid = Math.floor(stopped.data.tick / 2);
  await page.evaluate((to) => {
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    scrub.value = String(to);
    scrub.dispatchEvent(new Event("input", { bubbles: true }));
    scrub.dispatchEvent(new Event("change", { bubbles: true }));
  }, mid);
  await expect(page.getByTestId("replay-viewer")).toHaveAttribute("data-tick", String(mid), { timeout: 90_000 });
  await expect(momentButton).toBeVisible({ timeout: 60_000 });
  await momentButton.click();
  await expect(page.getByTestId("replay-viewer")).toBeHidden({ timeout: STEP_MS });
  await expect.poll(async () => (await blocks()).length, { timeout: STEP_MS }).toBe(2);
  const moment = (await blocks())[1];
  // The model second of tick `mid` (floor(mid * 54.5 / 1000)), not hour 0.
  const second = Math.floor((mid * 545) / 10000);
  expect(second).toBeGreaterThan(0);
  expect(moment.views[0]).toBe(`picture:moment:${second}`);
  expect(moment.moment).toBe(second);
  await expect(page.getByTestId("sbc-artifact").first().locator('[data-testid="story-picture"]').first()).toBeVisible();
  // SB2: the moment picture is named with the approved unit, "Second <n>".
  await expect(page.getByTestId("sbc-artifact").first().locator('[data-action="view"]').first().locator("option:checked")).toHaveText(`Second ${second}`);
  await shot(page, "c2-moment-card-second");
  expect(errors).toEqual([]);
});
