// Integration (orchestrator): Hazbot is on the surface at its resting place,
// takes no pointer events, and moves when the dispatcher is asked — beside its
// target, not on it.
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = process.env.HAZBOT_SHOTS;

test("Hazbot rests at home, lets clicks through, and crosses to a control when dispatched", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await expect(page.frameLocator('[data-testid="sim-frame"]').locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 120_000 });
  expect(await page.evaluate(() => (window as any).__hazbot.hazbotReady())).toBe(true);

  const start = await page.evaluate(() => {
    const h = (window as any).__hazbot;
    return { hazbot: h.hazbot(), home: h.rectOf("home"), sim: h.rectOf("sim") };
  });
  expect(start.hazbot.ready).toBe(true);
  expect(start.hazbot.degraded).toBe(false);
  // Resting place: inside the home gutter, left of the simulation frame.
  expect(start.hazbot.foot.x).toBeGreaterThan(start.home.x);
  expect(start.hazbot.foot.x).toBeLessThan(start.sim.x);
  expect(start.hazbot.foot.y).toBeGreaterThan(start.home.y);
  expect(start.hazbot.foot.y).toBeLessThanOrEqual(start.home.y + start.home.height);
  // The stage never takes the pointer, and the prompt area is still empty.
  const stage = await page.evaluate(() => {
    const canvases = [...document.querySelectorAll("body > canvas")] as HTMLCanvasElement[];
    return canvases.map((c) => getComputedStyle(c).pointerEvents);
  });
  expect(stage).toEqual(["none"]);
  expect(await page.locator('[data-testid="prompt-area"] > *').count()).toBe(0);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/surface-home.png` });

  // Through the single gate: cross to the Start button.
  const moved = await page.evaluate(() =>
    (window as any).__hazbot.dispatch({ source: "script", action: { type: "moveTo", target: { kind: "anchor", id: "start-button" } } }),
  );
  expect(moved.accepted.ok).toBe(true);
  expect(moved.completed.ok).toBe(true);
  const after = await page.evaluate(() => {
    const h = (window as any).__hazbot;
    return { hazbot: h.hazbot(), anchor: h.bridge.anchorRect("start-button"), record: h.record() };
  });
  // Beside the control, never on it.
  expect(after.anchor.found).toBe(true);
  expect(after.hazbot.foot.x).toBeLessThan(after.anchor.rect.x);
  expect(after.hazbot.foot.x).toBeGreaterThan(start.sim.x);
  // Above the simulation's bar, so no control is covered.
  expect(after.hazbot.foot.y).toBeLessThanOrEqual(after.anchor.rect.y);
  expect(after.record.some((e: any) => e.kind === "action-dispatched" && e.action.type === "moveTo")).toBe(true);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/surface-at-start.png` });

  // An action outside the vocabulary is refused and recorded; `operate` is off.
  const bad = await page.evaluate(() => (window as any).__hazbot.dispatch({ source: "script", action: { type: "teleport" } }));
  expect(bad.accepted.ok).toBe(false);
  const op = await page.evaluate(() =>
    (window as any).__hazbot.dispatch({ source: "script", action: { type: "operate", anchor: "start-button" } }),
  );
  expect(op.accepted).toMatchObject({ ok: false, code: "not-permitted" });
  expect(errors).toEqual([]);
});
