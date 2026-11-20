// Unit 10 end-to-end: `view` moves the simulation's camera to frame a region,
// is refused (and recorded) while a pointer is down on the simulation, and a
// "back to my view" button on our surface restores the student's pose and goes
// away. One page load; no run is needed (zones exist from the start).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

type Vec3 = [number, number, number];
interface Pose { position: Vec3; target: Vec3 }

const pose = (page: Page): Promise<Pose> =>
  page.evaluate(() => {
    const c = (window as any).__hazbot.bridge.camera.readCamera();
    return { position: c.position, target: c.target };
  });
const maxDiff = (a: Pose, b: Pose): number =>
  Math.max(...[0, 1, 2].flatMap((i) => [Math.abs(a.position[i]! - b.position[i]!), Math.abs(a.target[i]! - b.target[i]!)]));
const dispatch = (page: Page, action: unknown) =>
  page.evaluate((a) => (window as any).__hazbot.dispatch({ source: "script", action: a }), action);

test("view: refused while a pointer is down; frames a region; back to my view restores the pose and goes away", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await expect(page.frameLocator('[data-testid="sim-frame"]').locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 120_000 });

  const zones = await page.evaluate(() => {
    const b = (window as any).__hazbot.bridge;
    return [b.region({ name: "zone", index: 0 }), b.region({ name: "zone", index: 1 })].map((r: any) => r && { cellCount: r.cellCount, bounds: r.bounds });
  });
  expect(zones[0]).not.toBeNull();
  const button = page.getByRole("button", { name: "Back to my view" });
  await expect(button).toHaveCount(0);

  // 1. A pointer down on the terrain: `view` is refused and recorded.
  const at = await page.evaluate(() => (window as any).__hazbot.bridge.projectCell({ x: 60, y: 40 }));
  expect(at.visible).toBe(true);
  const before = await pose(page);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  const isDownDuring = await page.evaluate(() => (window as any).__hazbot.bridge.pointer.isDown());
  const refused = await dispatch(page, { type: "view", region: { name: "zone", index: 0 } });
  await page.mouse.up();
  const isDownAfter = await page.evaluate(() => (window as any).__hazbot.bridge.pointer.isDown());
  expect(isDownDuring).toBe(true);
  expect(isDownAfter).toBe(false);
  expect(refused.accepted).toMatchObject({ ok: false, code: "refused" });
  const rejectedEntry = await page.evaluate((seq) => (window as any).__hazbot.record().find((e: any) => e.seq === seq), refused.accepted.seq);
  expect(rejectedEntry).toMatchObject({ kind: "action-rejected", code: "refused", action: { type: "view" } });
  expect(maxDiff(await pose(page), before)).toBeLessThanOrEqual(1e-9);
  await expect(button).toHaveCount(0);

  // 2. `view` (twice: the second must keep the ORIGINAL pose), then the button.
  const original = await pose(page);
  const first = await dispatch(page, { type: "view", region: { name: "zone", index: 0 } });
  expect(first.accepted.ok).toBe(true);
  expect(first.completed.ok).toBe(true);
  const framed = await pose(page);
  const moved = maxDiff(framed, original);
  expect(moved).toBeGreaterThan(1e-2);
  await expect(button).toHaveCount(1);
  await expect(button).toBeVisible();
  // Outside the terrain: the button does not overlap the simulation's frame.
  const box = (await button.boundingBox())!;
  const sim = await page.evaluate(() => (window as any).__hazbot.rectOf("sim"));
  const overlaps = box.x < sim.x + sim.width && box.x + box.width > sim.x && box.y < sim.y + sim.height && box.y + box.height > sim.y;
  expect(overlaps).toBe(false);

  let secondMoved = 0;
  if (zones[1]) {
    const second = await dispatch(page, { type: "view", region: { name: "zone", index: 1 } });
    expect(second.accepted.ok).toBe(true);
    secondMoved = maxDiff(await pose(page), framed);
    await expect(button).toHaveCount(1);
  }
  const assistive = await page.getByTestId("assistive-text").textContent();

  // Keyboard-reachable: focus it and press Enter.
  await button.focus();
  expect(await button.evaluate((el) => el === document.activeElement)).toBe(true);
  await page.keyboard.press("Enter");
  await expect(button).toHaveCount(0);
  const restored = await pose(page);
  const restoreError = maxDiff(restored, original);
  expect(restoreError).toBeLessThanOrEqual(1e-3);

  // 3. `restoreView` with nothing to restore is refused and recorded.
  const nothing = await dispatch(page, { type: "restoreView" });
  expect(nothing.accepted).toMatchObject({ ok: false, code: "refused" });
  // And as an action after a view, it restores too.
  await dispatch(page, { type: "view", region: { name: "zone", index: 0 } });
  await expect(button).toHaveCount(1);
  const back = await dispatch(page, { type: "restoreView" });
  expect(back.accepted.ok).toBe(true);
  await expect(button).toHaveCount(0);
  const actionRestoreError = maxDiff(await pose(page), original);
  expect(actionRestoreError).toBeLessThanOrEqual(1e-3);

  expect(errors).toEqual([]);
  console.log(
    "evidence",
    JSON.stringify({
      pointerCell: { x: 60, y: 40 },
      pointerPixel: at,
      isDownDuring,
      isDownAfter,
      refused: refused.accepted,
      rejectedEntry,
      zones,
      original,
      framed,
      moved,
      secondMoved,
      restored,
      restoreError,
      actionRestoreError,
      buttonBox: box,
      assistive,
    }),
  );
});
