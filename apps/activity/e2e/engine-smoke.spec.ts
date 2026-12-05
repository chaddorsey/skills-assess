// Unit E7 smoke: the pedagogical engine is on the surface only with
// `engine=causal` (plan KE1); with it, the causal policy is active on the
// drought page and placing one spark with the thinking box empty brings a
// `support` entry for the thinking-box target (policy row 1). The full
// milestone walk is e2e/m2.spec.ts (Unit E10), not this.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }
const SIM = '[data-testid="sim-frame"]';
const SPARK: Point = { x: 60, y: 80 };

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

test("no engine without the switch; with it, row 1 answers a spark", async ({ page }) => {
  test.setTimeout(1_500_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  // ---- without the switch: nothing of the engine exists
  await page.goto("/", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot, undefined, { timeout: 600_000 });
  expect(await page.evaluate(() => (window as any).__hazbot.engine)).toBeUndefined();
  expect(await page.getByTestId("engine-card").count()).toBe(0);

  // ---- with it: the policy is active on the drought page
  await page.goto("/?engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p3", active: true, openQuestion: null });
  expect(await h<any[]>(page, "engine.decisions")).toEqual([]);
  expect(await h<string[]>(page, "engine.fired")).toEqual([]);
  expect((await h<any>(page, "engine.state")).inquiry).toBe("causal");
  expect((await h<any>(page, "engine.ladder")).budget).toMatchObject({ started: 0 });
  // Nothing is asked at start: the card is not there, the prompt area is empty.
  expect(await page.getByTestId("engine-card").count()).toBe(0);
  expect(await page.locator('[data-testid="prompt-area"] > *').count()).toBe(0);

  // Hazbot would stand BELOW the thinking box, not on it (plan amendment 42).
  const box = await h<Rect>(page, "rectOf", "thinking");
  const where = await h<{ point: Point; stand: Point }>(page, "resolveTarget", { kind: "surface", id: "thinking" });
  expect(where.stand.y).toBeGreaterThan(box.y + box.height);
  expect(where.stand.x).toBeLessThan((await h<Rect>(page, "rectOf", "sim")).x);

  // ---- one spark, through the simulation's own controls
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  await sim.locator('[data-testid="spark-button"]').click();
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
  const at = await h<Point>(page, "bridge.projectCell", SPARK);
  await clickAsStudent(page, at.x, at.y);

  // Row 1: a support for the thinking box, intent predict, from the rules source.
  await expect
    .poll(async () => (await h<any[]>(page, "record")).filter((e) => e.kind === "support"), { timeout: 60_000 })
    .toMatchObject([{ intent: "predict", target: "thinking-box", ladderRung: 1, source: "rules" }]);
  const record = await h<any[]>(page, "record");
  const spark = record.find((e) => e.kind === "student-event" && e.name === "SparkPlaced");
  const support = record.find((e) => e.kind === "support");
  expect(spark.seq).toBeLessThan(support.seq);
  expect(await h<string[]>(page, "engine.fired")).toEqual([`1:${spark.seq}`]);
  // The glance went through the dispatcher, toward our own box; Hazbot said nothing.
  await expect
    .poll(async () => (await h<any[]>(page, "record")).filter((e) => e.kind === "action-dispatched" && e.seq > support.seq).map((e) => e.action), { timeout: 60_000 })
    .toContainEqual({ type: "lookAt", target: { kind: "surface", id: "thinking" } });
  expect((await h<any[]>(page, "record")).some((e) => e.kind === "action-dispatched" && e.action.type === "say")).toBe(false);
  expect(errors).toEqual([]);
});
