// Unit 3 end-to-end: the real simulation boots on the surface, takes most of
// the viewport, the prompt area starts empty, and starting a run puts a
// `SimulationStarted` event on the LARA host's stream. One page load only: a
// load takes about a minute in headless Chrome (docs/spikes/2026-walking-skeleton.md).
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';

const hazbot = <T>(page: Page, fn: "events" | "messages" | "state"): Promise<T> =>
  page.evaluate((f) => (window as any).__hazbot[f](), fn) as Promise<T>;

const simFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes("/sim/wildfire-model/index.html"));
  if (!frame) throw new Error("simulation frame not found");
  return frame;
};

test("the real simulation boots on the surface and a run reaches the host's stream", async ({ page }) => {
  await page.goto("/");
  const sim = page.frameLocator(SIM);

  // Before anything loads: the prompt area exists, empty, and nothing on the
  // surface itself shows words.
  const prompt = page.getByTestId("prompt-area");
  await expect(prompt).toHaveCount(1);
  expect(await prompt.evaluate((el) => el.childElementCount)).toBe(0);
  expect(await prompt.evaluate((el) => el.textContent)).toBe("");
  expect(await page.evaluate(() => document.getElementById("app")!.innerText.trim())).toBe("");

  // The iframe: same origin, titled, no allowfullscreen.
  const iframe = page.locator(SIM);
  expect(await iframe.getAttribute("allowfullscreen")).toBeNull();
  expect(await iframe.getAttribute("allow")).toBe("fullscreen 'none'");
  expect(await iframe.getAttribute("title")).toBeTruthy();
  expect(await iframe.getAttribute("src")).toMatch(/^\/sim\/wildfire-model\/index\.html\?preset=plainsTwoZone&/);
  expect(await iframe.getAttribute("src")).not.toContain("hazbotRules");

  // The real simulation boots.
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
  await expect.poll(() => simFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: 60_000 }).toBe(true);

  await page.screenshot({ path: test.info().outputPath("surface-booted.png") });

  // Fullscreen is unavailable inside the frame, so Concord's toggle does not render (plan K1).
  expect(await simFrame(page).evaluate(() => document.fullscreenEnabled)).toBe(false);
  await expect(sim.locator('[title="Toggle Fullscreen"]')).toHaveCount(0);

  // The handshake: every hello answered with initInteractive, mode "runtime".
  const messages = await hazbot<{ direction: string; type: string; content: any }[]>(page, "messages");
  const hellos = messages.filter((m) => m.direction === "in" && m.type === "hello");
  const inits = messages.filter((m) => m.direction === "out" && m.type === "initInteractive");
  expect(hellos.length).toBeGreaterThanOrEqual(1);
  expect(inits.length).toBe(hellos.length);
  for (const m of inits) expect(m.content.mode).toBe("runtime");

  // Size at 1280×800: at least 70% of viewport height, most of the width.
  expect(page.viewportSize()).toEqual({ width: 1280, height: 800 });
  const box = (await iframe.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(0.7 * 800);
  expect(box.width).toBeGreaterThanOrEqual(0.7 * 1280);
  const rects = await page.evaluate(() => ({
    sim: (window as any).__hazbot.rectOf("sim"),
    home: (window as any).__hazbot.rectOf("home"),
    prompt: (window as any).__hazbot.rectOf("prompt"),
  }));
  // Home rests lower-left of the simulation, off it.
  expect(rects.home.x + rects.home.width).toBeLessThanOrEqual(rects.sim.x);
  expect(rects.home.y + rects.home.height).toBeGreaterThan(rects.sim.y + rects.sim.height / 2);
  // Prompt area below the simulation.
  expect(rects.prompt.y).toBeGreaterThanOrEqual(rects.sim.y + rects.sim.height);

  // Start a run: press Spark, click the terrain, press Start.
  await sim.locator('[data-testid="spark-button"]').click();
  const canvas = (await sim.locator("canvas").first().boundingBox())!;
  // The pointer rests on the terrain before the click, as a student's does
  // (tools/e2e/pointer.ts): with Chrome running natively a click straight after
  // spark mode placed no spark (measured in 3d5c92d; this spec failed so on
  // 2026-12-05, run gfc1; docs/completion/E2E-GATE-2026-12-05.md).
  await clickAsStudent(page, canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
  await expect.poll(() => simFrame(page).evaluate(() => (window as any).sim.sparks.length as number), { timeout: 10_000 }).toBeGreaterThan(0);
  await sim.locator('[data-testid="start-button"]').click();

  await expect
    .poll(async () => (await hazbot<{ name: string }[]>(page, "events")).map((e) => e.name), { timeout: 30_000 })
    .toContain("SimulationStarted");
  const events = await hazbot<{ name: string; data: unknown; at: number }[]>(page, "events");
  for (const e of events) {
    expect(Object.keys(e).sort()).toEqual(["at", "data", "name"]);
    expect(typeof e.at).toBe("number");
  }
  // In order: Spark pressed before the run started, arrival times non-decreasing.
  const names = events.map((e) => e.name);
  expect(names.indexOf("SparkButtonClicked")).toBeGreaterThanOrEqual(0);
  expect(names.indexOf("SparkButtonClicked")).toBeLessThan(names.indexOf("SimulationStarted"));
  for (let i = 1; i < events.length; i++) expect(events[i]!.at).toBeGreaterThanOrEqual(events[i - 1]!.at);

  // Still nothing in the prompt area.
  expect(await prompt.evaluate((el) => el.childElementCount)).toBe(0);

  // Evidence for the completion note; the screenshot lands in test-results/ (git-ignored).
  await page.screenshot({ path: test.info().outputPath("surface-after-start.png") });
  console.log("evidence", JSON.stringify({ iframe: box, rects, hellos: hellos.length, inits: inits.length, events: names }));
});
