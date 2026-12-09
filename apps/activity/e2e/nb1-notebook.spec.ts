// Plan 020, unit NB1 (docs/completion/020-NB1.md): the notebook shell (`notebook=1`; features/notebook.ts), in a browser.
// The spec plays the student: it clicks the notebook's tabs and its expand control, presses Esc, and uses the
// simulation's own Start and the shelf's own save control; it reads the record and the debug handle, never calls one to
// make anything happen.
//
//  1. Flood A2P1 at 1440x900 (`statements=1&facts=1&starters=1&attach=1&drafts=1&notebook=1`: the whole left column,
//     with no switch that poses anything by itself): the notebook with Claims open; the Runs tab by a click and back by
//     the keyboard; a run started, paused, and saved from the footer while Claims is open: the notebook turns to Runs
//     and the saved run is a Post-it card (yellow, turned, a drop shadow); the run is resumed and, while it runs, the
//     drawer is opened across the screen and put back (by the control, then Esc): the simulation's frame is the same
//     document throughout and the run's ticks keep rising. Pictures 01-06.
//  2. Flood A2P1 at 1280x800: the same, shorter (a run saved; Claims, Runs, wide). Pictures 07-10.
//  3. The Lab A2P5 (`statements=1&facts=1&notebook=1`, no drafts=1): the notebook mounts on the Lab (the same
//     component). Picture 11.
//  4. Without the switch: no notebook, no style, the font never requested, the column's children as before; and
//     notebook=1 with no drafts=1 mounts it (the owner approved its words, 2026-12-08: "go with my claims and runs and
//     the draft for the other two and merge now"; was: refused without drafts=1), its tab names unmarked.
// drafts=1 stays in the flood URLs only for flood's sentence starter (draft rows W-ST-*), so the pictures show it.
//
// Pictures to docs/completion/020-NB1-shots/ (synthetic runs only).
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/020-NB1-shots/", import.meta.url);
const COLUMN = "statements=1&facts=1&starters=1&attach=1&drafts=1";
const FLOOD = `/?sim=flooding-model&page=a2p1&${COLUMN}&notebook=1`;
const FLOOD_OFF = `/?sim=flooding-model&page=a2p1&${COLUMN}`;
// was "/?sim=lab&page=a2p5&statements=1&facts=1&drafts=1&notebook=1" (the words were drafts).
const LAB = "/?sim=lab&page=a2p5&statements=1&facts=1&notebook=1";
const FONT = "/fonts/patrick-hand/PatrickHand-Regular.ttf";

const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(2, 2);
  await page.waitForTimeout(300);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const status = (page: Page): Promise<{ tab: string; wide: boolean }> => page.evaluate(() => (window as any).__hazbot.notebook.status());

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
const liveRun = async (page: Page): Promise<{ ticks: number; running: boolean; mark: unknown }> =>
  (await liveFrame(page)).evaluate(() => {
    const w = window as any;
    return { ticks: w.hazbotRun?.current()?.ticks ?? 0, running: !!w.sim?.simulationRunning, mark: w.__nb1Mark ?? null };
  });
async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}
const pressStartStop = (page: Page, sim: FrameLocator, name: "SimulationStarted" | "SimulationStopped") => press(page, sim, name, "start-stop-button");
async function untilTicks(page: Page, ticks: number): Promise<void> {
  await expect.poll(async () => (await liveRun(page)).ticks, { timeout: 600_000, intervals: [500] }).toBeGreaterThanOrEqual(ticks);
}

async function bootFlood(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(1_500);
  return sim;
}

type Box = { x: number; y: number; width: number; height: number };
const boxOf = async (l: Locator): Promise<Box> => (await l.boundingBox())!;
const inside = (a: Box, b: Box): boolean => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.width <= b.x + b.width + 1 && a.y + a.height <= b.y + b.height + 1;
const apart = (a: Box, b: Box): boolean => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

// The notebook at the side: in the column, clear of the simulation and of Hazbot's home, inside the viewport.
async function checkSide(page: Page, label: string): Promise<Box> {
  const nb = await boxOf(page.getByTestId("notebook"));
  const slot = await boxOf(page.getByTestId("sim-slot"));
  const home = await boxOf(page.getByTestId("hazbot-home"));
  const vp = page.viewportSize()!;
  expect(apart(nb, slot), `${label}: clear of the simulation`).toBe(true);
  expect(apart(nb, home), `${label}: clear of Hazbot's home`).toBe(true);
  expect(nb.y + nb.height, `${label}: inside the viewport`).toBeLessThanOrEqual(vp.height);
  expect(inside(await boxOf(page.getByTestId("notebook-expand")), nb), `${label}: the expand control on the notebook`).toBe(true);
  return nb;
}

async function postItStyle(card: Locator): Promise<{ background: string; transform: string; shadow: string; corner: string }> {
  return card.evaluate((li) => {
    const s = getComputedStyle(li);
    const after = getComputedStyle(li, "::after");
    return { background: s.backgroundColor, transform: s.transform, shadow: s.boxShadow, corner: after.backgroundImage };
  });
}

test.describe("1440x900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("1. flood A2P1: tabs; a run saved from Claims lands as a Post-it in Runs; the drawer opens and closes during a run, which carries on", async ({ page }) => {
    test.setTimeout(LOAD_MS + 1_200_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const fontRequests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes(FONT)) fontRequests.push(r.url());
    });
    const sim = await bootFlood(page, FLOOD);
    await expect(page.getByTestId("notebook")).toBeVisible();
    // The column's contents, re-homed: the same test ids, in the notebook's tabs.
    await expect(page.locator('[data-testid="notebook-claims"] > [data-testid="thinking-region"]')).toBeVisible();
    await expect(page.locator('[data-testid="notebook-runs"] > [data-testid="saved-runs"]')).toBeHidden();
    await expect(page.getByTestId("flood-words-text")).toBeVisible();
    // Approved words (was "Claims [draft]" and "Runs [draft]").
    await expect(page.getByTestId("notebook-tab-claims")).toHaveText("My claims");
    await expect(page.getByTestId("notebook-tab-runs")).toHaveText("My runs");
    await expect(page.getByTestId("notebook-expand")).toHaveAttribute("aria-label", "Open the notebook wide");
    await expect(page.getByTestId("notebook-tab-claims")).toHaveAttribute("aria-selected", "true");
    expect(await status(page)).toEqual({ tab: "claims", wide: false });
    // The hand: the tab names and the student's own words; the run choice stays plain.
    await page.evaluate(() => document.fonts.ready);
    const fonts = await page.evaluate(() => ({
      tab: getComputedStyle(document.querySelector('[data-testid="notebook-tab-claims"]')!).fontFamily,
      words: getComputedStyle(document.querySelector('[data-testid="flood-words-text"]')!).fontFamily,
      run: getComputedStyle(document.querySelector('[data-testid="flood-words-run"]')!).fontFamily,
      loaded: document.fonts.check('16px "Notebook Hand"'),
    }));
    expect(fonts.tab).toContain("Notebook Hand");
    expect(fonts.words).toContain("Notebook Hand");
    expect(fonts.run).not.toContain("Notebook Hand");
    expect(fonts.loaded).toBe(true);
    expect(fontRequests.length).toBeGreaterThan(0);
    const side = await checkSide(page, "1440x900 Claims");
    await page.getByTestId("flood-words-text").fill("I think more rain makes a bigger flood.");
    await shot(page, "01-1440x900-claims");

    // Runs by a click; Claims back by the keyboard (ArrowLeft on the focused tab).
    await page.getByTestId("notebook-tab-runs").click();
    expect(await status(page)).toEqual({ tab: "runs", wide: false });
    await expect(page.getByTestId("saved-runs")).toBeVisible();
    await expect(page.getByTestId("thinking-region")).toBeHidden();
    await expect(page.getByTestId("saved-runs-empty")).toBeVisible();
    await shot(page, "02-1440x900-runs-empty");
    await page.getByTestId("notebook-tab-runs").press("ArrowLeft");
    expect(await status(page)).toEqual({ tab: "claims", wide: false });
    await expect(page.getByTestId("notebook-tab-claims")).toBeFocused();

    // A run, paused, saved from the footer while Claims is open: the notebook turns to Runs; the card is a Post-it.
    const started = await pressStartStop(page, sim, "SimulationStarted");
    await untilTicks(page, 120);
    await pressStartStop(page, sim, "SimulationStopped");
    const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < started.seq).at(-1).sessionId as string;
    const item = `run:${sessionId}:${started.seq}`;
    const save = page.locator('[data-testid="notebook-footer"] > [data-testid="saved-runs-save"] [data-testid="saved-runs-save-run"]');
    await expect(save).toBeVisible({ timeout: 60_000 });
    expect((await status(page)).tab).toBe("claims");
    await shot(page, "03-1440x900-claims-save-in-footer");
    await save.click();
    const card = page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
    await expect(card).toBeVisible({ timeout: 60_000 });
    expect((await status(page)).tab).toBe("runs");
    const style = await postItStyle(card);
    expect(style.background).toBe("rgb(255, 243, 166)");
    expect(style.transform).not.toBe("none");
    expect(style.shadow).not.toBe("none");
    expect(style.corner).toContain("linear-gradient");
    await page.waitForTimeout(800);
    await shot(page, "04-1440x900-runs-post-it");

    // The run resumed; while it runs, the drawer opens across the screen and goes back; the run carries on.
    await (await liveFrame(page)).evaluate(() => ((window as any).__nb1Mark = "same-document"));
    await pressStartStop(page, sim, "SimulationStarted");
    const t0 = (await liveRun(page)).ticks;
    await page.getByTestId("notebook-expand").click();
    expect(await status(page)).toEqual({ tab: "runs", wide: true });
    await expect(page.getByTestId("notebook-expand")).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId("notebook-runs-tools")).toBeAttached();
    const wide = await boxOf(page.getByTestId("notebook"));
    const slot = await boxOf(page.getByTestId("sim-slot"));
    expect(wide.x, "the drawer starts where the notebook does").toBeCloseTo(side.x, 0);
    expect(wide.x + wide.width, "the drawer reaches the simulation's right edge").toBeGreaterThanOrEqual(slot.x + slot.width - 2);
    const onTop = await page.evaluate(([x, y]) => !!document.elementFromPoint(x!, y!)?.closest('[data-testid="notebook"]'), [slot.x + slot.width / 2, wide.y + wide.height / 2]);
    expect(onTop, "the drawer is over the simulation").toBe(true);
    await untilTicks(page, t0 + 40);
    const during = await liveRun(page);
    expect(during.running).toBe(true);
    expect(during.mark).toBe("same-document");
    await shot(page, "05-1440x900-wide-runs-during-run");
    await page.getByTestId("notebook-tab-claims").click();
    await shot(page, "06-1440x900-wide-claims-during-run");
    // Back by the control, then open again and back by Esc (focus returns to the control).
    await page.getByTestId("notebook-expand").click();
    expect(await status(page)).toEqual({ tab: "claims", wide: false });
    await page.getByTestId("notebook-expand").click();
    expect((await status(page)).wide).toBe(true);
    await page.keyboard.press("Escape");
    expect((await status(page)).wide).toBe(false);
    await expect(page.getByTestId("notebook-expand")).toBeFocused();
    expect(await boxOf(page.getByTestId("notebook"))).toEqual(side);
    await untilTicks(page, during.ticks + 40);
    const after = await liveRun(page);
    expect(after.running).toBe(true);
    expect(after.mark).toBe("same-document");
    await pressStartStop(page, sim, "SimulationStopped");
    console.log(`NB1-NOTES 1440 side ${JSON.stringify(side)} wide ${JSON.stringify(wide)} ticks ${t0}->${during.ticks}->${after.ticks} postit ${JSON.stringify(style)}`);
    expect((await record(page)).filter((e) => e.kind === "action-rejected")).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("3. the Lab A2P5: the same notebook mounts", async ({ page }) => {
    test.setTimeout(LOAD_MS);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(LAB, { timeout: LOAD_MS });
    await expect(page.getByTestId("notebook")).toBeVisible({ timeout: LOAD_MS });
    await page.waitForFunction(() => !!(window as any).__hazbot?.notebook, undefined, { timeout: LOAD_MS });
    await expect(page.locator('[data-testid="notebook-claims"] > [data-testid="thinking-region"]')).toBeVisible();
    await expect(page.locator('[data-testid="notebook-runs"] > [data-testid="saved-runs"]')).toBeAttached();
    expect(await page.evaluate(() => (window as any).__hazbot.notebookRefused ?? null)).toBeNull();
    await checkSide(page, "Lab 1440x900");
    await page.waitForTimeout(5_000);
    await shot(page, "11-1440x900-lab-claims");
    expect(errors).toEqual([]);
  });

  test("4. without notebook=1 nothing of it exists; notebook=1 without drafts=1 mounts it, its words unmarked", async ({ page }) => {
    test.setTimeout(LOAD_MS * 2);
    const fontRequests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes(FONT)) fontRequests.push(r.url());
    });
    await page.goto(FLOOD_OFF, { waitUntil: "commit" });
    await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns, undefined, { timeout: LOAD_MS });
    await page.waitForTimeout(1_000);
    const seen = await page.evaluate(() => ({
      notebook: document.querySelectorAll('[data-testid="notebook"], .notebook').length,
      style: document.getElementById("notebook-style") !== null,
      column: [...document.querySelector('[data-testid="left-column"]')!.children].map((c) => c.getAttribute("data-testid")),
      handle: "notebook" in (window as any).__hazbot,
      refused: (window as any).__hazbot.notebookRefused ?? null,
      dataNotebook: document.querySelector('[data-testid="left-column"]')!.hasAttribute("data-notebook"),
    }));
    expect(seen).toEqual({ notebook: 0, style: false, column: ["thinking-region", "saved-runs"], handle: false, refused: null, dataNotebook: false });
    expect(fontRequests).toEqual([]);
    // was: refused without drafts=1 ("notebook=1 is refused: its words (W-NB-tab-claims, ...)"), the column as before.
    await page.goto(FLOOD.replace("&drafts=1", ""), { waitUntil: "commit" });
    await page.waitForFunction(() => !!(window as any).__hazbot?.notebook, undefined, { timeout: LOAD_MS });
    expect(await page.evaluate(() => (window as any).__hazbot.notebookRefused ?? null)).toBeNull();
    await expect(page.getByTestId("notebook-tab-claims")).toHaveText("My claims");
    await expect(page.getByTestId("notebook-tab-runs")).toHaveText("My runs");
    await expect(page.locator('[data-testid="notebook"] [data-wording="draft"]')).toHaveCount(0);
  });
});

test.describe("1280x800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("2. flood A2P1: Claims, Runs with a saved run, and wide", async ({ page }) => {
    test.setTimeout(LOAD_MS + 900_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const sim = await bootFlood(page, FLOOD);
    await page.evaluate(() => document.fonts.ready);
    await checkSide(page, "1280x800 Claims");
    await shot(page, "07-1280x800-claims");
    await pressStartStop(page, sim, "SimulationStarted");
    await untilTicks(page, 80);
    await pressStartStop(page, sim, "SimulationStopped");
    await page.locator('[data-testid="notebook-footer"] [data-testid="saved-runs-save-run"]').click({ timeout: 60_000 });
    await expect(page.getByTestId("saved-card")).toHaveCount(1, { timeout: 60_000 });
    expect((await status(page)).tab).toBe("runs");
    await page.waitForTimeout(800);
    await checkSide(page, "1280x800 Runs");
    await shot(page, "08-1280x800-runs-post-it");
    await page.getByTestId("notebook-expand").click();
    expect((await status(page)).wide).toBe(true);
    await shot(page, "09-1280x800-wide-runs");
    await page.getByTestId("notebook-tab-claims").click();
    await shot(page, "10-1280x800-wide-claims");
    await page.keyboard.press("Escape");
    expect((await status(page)).wide).toBe(false);
    await expect(page.getByTestId("notebook-expand")).toBeFocused();
    expect(errors).toEqual([]);
  });
});
