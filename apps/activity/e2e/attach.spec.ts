// Plan 005, unit V3: attach saved items to the idea (amendments 72, 73, 76; K4), on A2P3
// with `engine=causal`, against the real record, the real shelf (V2) and the real engine.
// One student session, in order:
//
//  1. The idea is written and saved in the think box (think version 1).
//  2. A run is started and paused; the student saves the moment, then the run (both are
//     offered while paused). Two items on the shelf.
//  3. "Attach saved runs": the picker lists both; the run is picked with no stance and
//     the picker cannot be confirmed; stances are given (moment supports, run goes
//     against); Attach. Two `attach` entries, no new thinking version. Screenshot of the
//     box with two attachments (V3_SHOTS=<dir>, else the test's output directory).
//  4. The run's stance is changed to supports: a `detach` and an `attach`.
//  5. The moment is detached: one `detach`.
//  6. The idea is reworded and "That's what I think" pressed: the box asks and the
//     wording is not saved until answered; "Keep them with it": think version 2 and one
//     `keep` entry for the run, tied to version 2.
// Then: the `attachment` entries in order with their `thinkingSeq`s; two think versions in
// all (attaching made none); no `support` or `action-dispatched` entry between the first
// attachment and the reworded version (nothing reacts to an attachment; the engine's record
// subscriber ignores the kind); no free-text field in the think box beyond its two.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface CellState {
  grid: { gridWidth: number; gridHeight: number };
  zoneIndex: number[];
  elevation: number[];
  sparks: Point[];
}
const SIM = '[data-testid="sim-frame"]';
const BANDS = [3, 8, 15];
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const lastEvent = async (page: Page, name: string): Promise<any> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).at(-1);
const thinkVersions = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "thinking" && e.box === "think");
const attachments = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "attachment");

// ---- driving the simulation as a student (saved-runs.spec.ts's helpers, copied) --------
function candidates(s: CellState, zone: number): Point[] {
  const { gridWidth: Wd, gridHeight: Ht } = s.grid;
  const at = (x: number, y: number) => s.elevation[y * Wd + x]!;
  const R = Math.max(...BANDS);
  const out: (Point & { standing: number })[] = [];
  for (let y = R + 1; y < Ht - R - 1; y += 2) {
    for (let x = R + 1; x < Wd - R - 1; x += 2) {
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * Wd + x + dx] === zone;
      if (!inside) continue;
      const e = at(x, y);
      const tpi = BANDS.map((b) => {
        let sum = 0;
        let n = 0;
        for (let dy = -b; dy <= b; dy++) for (let dx = -b; dx <= b; dx++) if (dx * dx + dy * dy <= b * b) { sum += at(x + dx, y + dy); n++; }
        return e - sum / n;
      });
      out.push({ x, y, standing: tpi.reduce((a, b) => a + b, 0) / tpi.length });
    }
  }
  return out.sort((a, b) => b.standing - a.standing);
}
interface Projected { x: number; y: number; visible: boolean }
const project = (page: Page, cell: Point): Promise<Projected | null> => h<Projected | null>(page, "bridge.projectCell", { x: cell.x, y: cell.y });
const simFrame = (page: Page) => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
const simModel = (page: Page): Promise<{ started: boolean; running: boolean; sparks: number; remaining: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, running: !!s.simulationRunning, sparks: s.sparks.length, remaining: s.remainingSparks };
  });
async function under(page: Page, p: Point): Promise<{ page: string; sim: string }> {
  const onPage = await page.evaluate(([x, y]) => {
    const e = document.elementFromPoint(x!, y!) as HTMLElement | null;
    return e ? `${e.tagName}${e.dataset?.testid ? `[${e.dataset.testid}]` : ""}` : "none";
  }, [p.x, p.y]);
  const box = (await page.locator(SIM).boundingBox())!;
  const inSim = await simFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
  return { page: onPage, sim: inSim };
}
async function steadyPoint(page: Page, cell: Point): Promise<Projected | null> {
  let prev = await project(page, cell);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(300);
    const cur = await project(page, cell);
    if (prev && cur && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) return cur;
    prev = cur;
  }
  throw new Error(`the camera did not settle over cell ${cell.x},${cell.y}`);
}
async function placeSpark(page: Page, sim: FrameLocator, zone: number, label: string): Promise<void> {
  const button = sim.locator('[data-testid="spark-button"]');
  const cells = candidates(await cellState(page), zone);
  for (const target of cells.slice(0, 40)) {
    for (let tries = 1; tries <= 4; tries++) {
      const before = await simModel(page);
      expect(before.started, "no run is open while sparks are placed").toBe(false);
      if (!(await button.isDisabled())) {
        await button.click();
        await expect(button).toBeDisabled();
      } else {
        await expect.poll(async () => (await button.isDisabled()) && !(await simModel(page)).started).toBe(true);
      }
      const at = await steadyPoint(page, target);
      if (!at?.visible) break;
      const what = await under(page, at);
      if (what.sim !== "CANVAS" || !what.page.startsWith("IFRAME")) break;
      await page.mouse.click(at.x, at.y);
      try {
        await expect.poll(async () => (await simModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
        notes[`${label}.tries`] = tries;
        return;
      } catch {
        notes[`${label}.misses`] = ((notes[`${label}.misses`] as number) ?? 0) + 1;
      }
    }
  }
  throw new Error(`${label}: no spark could be placed in zone ${zone}`);
}
async function ready(page: Page): Promise<FrameLocator> {
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.thinking && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: 120_000 }).toBe(true);
  await h(page, "hazbotReady");
  await page.waitForTimeout(3000);
  return sim;
}

test.afterAll(() => {
  console.log(`V3-NOTES ${JSON.stringify(notes)}`);
});

test("attach two saved items with stances, change one, detach one, reword and keep: entries, versions, no reaction", async ({ page }) => {
  test.setTimeout(1_800_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?page=a2p3&engine=causal", { waitUntil: "commit" });
  const sim = await ready(page);
  const region = page.getByTestId("thinking-region");

  // ---- 1. the idea
  await expect(region.getByRole("button", { name: "Attach saved runs", exact: true })).toBeDisabled();
  await page.getByTestId("thinking-text").fill("More drought makes the fire spread faster.");
  await page.getByTestId("thinking-save-think").click();
  await expect(page.getByTestId("thinking-think-status")).toHaveText("Saved.");
  const v1 = (await thinkVersions(page))[0];
  expect(v1).toMatchObject({ version: 1, text: "More drought makes the fire spread faster.", evidence: [] });

  // ---- 2. two saved items: a moment and its run, while paused
  await placeSpark(page, sim, 0, "zone0");
  await placeSpark(page, sim, 1, "zone1");
  const startButton = sim.locator('[data-testid="start-button"]');
  await startButton.click();
  await page.mouse.move(640, 790);
  await expect.poll(async () => (await lastEvent(page, "SimulationStarted"))?.seq ?? 0, { timeout: 60_000 }).toBeGreaterThan(v1.seq);
  const run = await lastEvent(page, "SimulationStarted");
  await expect(startButton).toContainText("Pause");
  await page.waitForTimeout(2000);
  await startButton.click();
  await page.mouse.move(640, 790);
  await expect.poll(async () => (await lastEvent(page, "SimulationStopped"))?.seq ?? 0, { timeout: 60_000 }).toBeGreaterThan(run.seq);
  const stop = await lastEvent(page, "SimulationStopped");
  await page.getByTestId("saved-runs-save-moment").click();
  await expect(page.getByTestId("saved-runs-status")).toHaveText("Saved.", { timeout: 30_000 });
  await page.getByTestId("saved-runs-save-run").click();
  await expect(page.getByTestId("saved-runs-status")).toHaveText("Saved.", { timeout: 30_000 });
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 30_000 }).toBe(2);
  const saved = (await record(page)).filter((e) => e.kind === "saved");
  const sessionId = saved[0].sessionId as string;
  const moment = `moment:${sessionId}:${run.seq}:${stop.seq}`;
  const runItem = `run:${sessionId}:${run.seq}`;
  expect(saved.map((e) => e.item)).toEqual([moment, runItem]);

  // ---- 3. the picker: both listed; a pick without a stance cannot be confirmed; attach both
  const versionsBefore = (await thinkVersions(page)).length;
  await page.getByTestId("thinking-attach-open").click();
  const picker = page.getByTestId("thinking-picker");
  await expect(picker).toBeVisible();
  await expect(picker.getByTestId("thinking-picker-item")).toHaveCount(2);
  expect(await picker.getByTestId("thinking-picker-item").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.item))).toEqual([runItem, moment]);
  const pick = (item: string) => picker.locator(`[data-testid="thinking-picker-item"][data-item="${item}"]`);
  await pick(runItem).getByRole("checkbox").check();
  await pick(moment).getByRole("checkbox").check();
  await pick(moment).getByRole("combobox").selectOption("supports");
  await expect(page.getByTestId("thinking-picker-attach")).toBeDisabled();
  await pick(runItem).getByRole("combobox").selectOption("against");
  await expect(page.getByTestId("thinking-picker-attach")).toBeEnabled();
  await page.getByTestId("thinking-picker-attach").click();
  await expect(picker).toBeHidden();
  const rows = page.getByTestId("thinking-attached-item");
  await expect(rows).toHaveCount(2);
  expect(await rows.evaluateAll((els) => els.map((e) => [(e as HTMLElement).dataset.item, (e as HTMLElement).dataset.stance]))).toEqual([
    [runItem, "against"],
    [moment, "supports"],
  ]);
  notes.rowTexts = await rows.evaluateAll((els) => els.map((e) => e.querySelector(".thinking-attached-title")!.textContent));
  expect((await thinkVersions(page)).length).toBe(versionsBefore);
  const attachedGroup = page.getByTestId("thinking-attached");
  await attachedGroup.scrollIntoViewIfNeeded();
  const dir = process.env.V3_SHOTS ?? test.info().outputDir;
  mkdirSync(dir, { recursive: true });
  await page.mouse.move(640, 790);
  await region.screenshot({ path: join(dir, "two-attachments.jpg"), type: "jpeg", quality: 70, timeout: 180_000 });

  // ---- 4. change the run's stance
  await page.locator(`[data-testid="thinking-attached-stance"][data-item="${runItem}"]`).selectOption("supports");
  await expect(page.locator(`[data-testid="thinking-attached-item"][data-item="${runItem}"]`)).toHaveAttribute("data-stance", "supports");

  // ---- 5. detach the moment
  await page.locator(`[data-testid="thinking-attached-detach"][data-item="${moment}"]`).click();
  await expect(rows).toHaveCount(1);
  expect((await thinkVersions(page)).length).toBe(versionsBefore);

  // ---- 6. reword: the box asks; keep
  await page.getByTestId("thinking-text").fill("More drought makes the fire spread faster and farther.");
  await page.getByTestId("thinking-save-think").click();
  await expect(page.getByTestId("thinking-ask")).toBeVisible();
  await expect(page.getByTestId("thinking-ask")).toContainText("You changed your idea. Do the attached runs still go with it?");
  expect((await thinkVersions(page)).length).toBe(1);
  await page.getByTestId("thinking-ask-keep").click();
  await expect(page.getByTestId("thinking-ask")).toBeHidden();
  await expect.poll(async () => (await thinkVersions(page)).length).toBe(2);
  const v2 = (await thinkVersions(page))[1];
  expect(v2).toMatchObject({ version: 2, previousSeq: v1.seq, text: "More drought makes the fire spread faster and farther.", evidence: [], kept: false });
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute("data-item", runItem);

  // ---- the record
  const att = await attachments(page);
  notes.attachments = att.map((e) => [e.seq, e.op, e.item, e.stance, e.thinkingSeq]);
  expect(att.map((e) => [e.op, e.item, e.stance, e.thinkingSeq, e.assistance, e.supportSeq])).toEqual([
    ["attach", runItem, "against", v1.seq, "unaided", null],
    ["attach", moment, "supports", v1.seq, "unaided", null],
    ["detach", runItem, "against", v1.seq, "unaided", null],
    ["attach", runItem, "supports", v1.seq, "unaided", null],
    ["detach", moment, "supports", v1.seq, "unaided", null],
    ["keep", runItem, "supports", v2.seq, "unaided", null],
  ]);
  // In record order, with the keep after the version it is tied to.
  expect(att.map((e) => e.seq)).toEqual([...att.map((e) => e.seq)].sort((a, b) => a - b));
  expect(att.at(-1).seq).toBeGreaterThan(v2.seq);
  expect(att.slice(0, 5).every((e) => e.seq < v2.seq)).toBe(true);
  // Attaching made no version: two in all, the second the rewording.
  expect((await thinkVersions(page)).map((e) => e.version)).toEqual([1, 2]);
  // Nothing reacted to an attachment.
  const all = await record(page);
  const reacted = all.filter((e) => (e.kind === "support" || e.kind === "action-dispatched") && e.seq > att[0].seq && e.seq < v2.seq);
  notes.betweenAttachAndReword = all.filter((e) => e.seq > att[0].seq && e.seq < v2.seq).map((e) => e.kind);
  expect(reacted).toEqual([]);
  expect(await h<any[]>(page, "thinking.attachments")).toEqual([{ item: runItem, stance: "supports", seq: att.at(-1).seq }]);
  // No new free-text field: the think box still has exactly its two.
  expect(await page.locator('fieldset[data-box="think"]').evaluate((b) => [...b.querySelectorAll('textarea, input:not([type]), input[type="text"], [contenteditable]')].map((e) => (e as HTMLElement).dataset.testid))).toEqual([
    "thinking-text",
    "thinking-because",
  ]);
  expect(errors).toEqual([]);
});
