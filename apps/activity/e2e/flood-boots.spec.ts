// Plan 004, unit S3: flood loads by key and page, completes the LARA
// handshake with the existing host, and its log events reach the evidence
// record as student events. The test presses flood's Start button as the
// student would; Hazbot presses nothing in flood (plan 004, Boundaries).
// The network guard (tools/e2e/fixtures) fails the test on any request
// beyond localhost and Google Fonts.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";

interface Entry {
  readonly seq: number;
  readonly kind: string;
  readonly name?: string;
  readonly actor?: string;
  readonly sim?: string;
}

const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};

const record = (page: Page): Promise<Entry[]> => page.evaluate(() => (window as any).__hazbot.record());

// Loads a flood page, waits for the simulation's data, presses Start as the
// student, and returns the record once it holds SimulationStarted.
async function bootAndStart(page: Page, pageId: string): Promise<Entry[]> {
  await page.goto(`/?sim=flooding-model&page=${pageId}`);
  const iframe = page.locator(SIM);
  await expect(iframe).toHaveCount(1);
  expect(await iframe.getAttribute("src")).toMatch(new RegExp(`^${FRAME_PATH.replace(/\//g, "\\/").replace(/\./g, "\\.")}\\?`));
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: 600_000 });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: 600_000, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 120_000 });
  await start.click();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationStarted"), {
      timeout: 300_000,
      intervals: [1000],
    })
    .toBe(true);
  // Stop the run again, as the student, so the page does not keep computing.
  await start.click();
  return record(page);
}

test("A2P1 loads by key and page, the handshake completes, and Start is recorded as the student's", async ({ page }) => {
  test.setTimeout(1_500_000);
  const entries = await bootAndStart(page, "a2p1");

  // The page's own parameters reach the simulation.
  const config = await floodFrame(page).evaluate(() => {
    const c = (window as any).sim.config;
    return { preset: c.preset, tabs: c.tabs, activeTab: c.activeTab, view3d: c.view3d, maxLevees: c.maxLevees };
  });
  expect(config).toEqual({ preset: "past", tabs: ["maps", "graph"], activeTab: "graph", view3d: true, maxLevees: 0 });

  // The existing LARA host completes flood's handshake: every hello answered
  // with initInteractive, and log messages arrive.
  const messages = await page.evaluate(() => (window as any).__hazbot.messages()) as { direction: string; type: string; content: any }[];
  const hellos = messages.filter((m) => m.direction === "in" && m.type === "hello");
  const inits = messages.filter((m) => m.direction === "out" && m.type === "initInteractive");
  expect(hellos.length).toBeGreaterThanOrEqual(1);
  expect(inits.length).toBe(hellos.length);
  expect(messages.some((m) => m.direction === "in" && m.type === "log")).toBe(true);

  // The record: flood's own session, and Start as a student event.
  const session = entries.find((e) => e.kind === "session");
  expect(session?.sim).toBe("flooding-model");
  const started = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted");
  expect(started.length).toBeGreaterThanOrEqual(1);
  for (const e of started) expect(e.actor).toBe("student");
  // Flood's evidence is stored under its own prefix, not wildfire's.
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.some((k) => k.startsWith("hazbot.evidence.flooding-model.v1."))).toBe(true);
  expect(keys.some((k) => k.startsWith("hazbot.evidence.v1."))).toBe(false);
  console.log("evidence", JSON.stringify({ hellos: hellos.length, inits: inits.length, entries: entries.length, started: started.length }));
});

test("A1P7, a page with no gauge tabs, loads and records", async ({ page }) => {
  test.setTimeout(1_500_000);
  const entries = await bootAndStart(page, "a1p7");
  const tabs = await page.frameLocator(SIM).getByRole("tab").allInnerTexts();
  expect(tabs.map((t) => t.trim())).toEqual(["Maps", "Graph"]);
  const started = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted");
  expect(started.length).toBeGreaterThanOrEqual(1);
  for (const e of started) expect(e.actor).toBe("student");
});
