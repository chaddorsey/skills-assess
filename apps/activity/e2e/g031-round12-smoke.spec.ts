// Plan 031, unit G (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Round 12" and "Testing
// mode"; docs/completion/031-G.md): ONE short smoke spec, pictures for the owner. Not a regression spec: each step's
// wait is bounded, a step that cannot be reached is noted (console, notes.json) and the walk goes on; each test is held
// to 4 minutes. Pictures to docs/completion/031-G-shots/.
//   1. wildfire a2p3 by default (no drafts=1): the Activity 2 deck's three set-B slides and the question card.
//   2. flood a1p7's page tour by default: the new tour-only glosses at the Maps tab, the time slider and Start, and
//      Hazbot's point at the Maps tab (above him: the upward look, plan 031 G4).
//   3. Evolution Readiness a1p3's page tour: the Seeds gloss.
//   4. flood a1p7 as a new student (unit F's first flow): a run that floods, the floodplain gloss and its end after the
//      display period, then Disagree with ST-F-009 citing a saved run, the guided attach, Post My Claim: the pill reads
//      "I disagree: ...".
import { mkdirSync, writeFileSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 240_000;
const LOAD_MS = 60_000;
const RUN_MS = 90_000;
const STEP_MS = 30_000;
const SHOTS = new URL("../../../docs/completion/031-G-shots/", import.meta.url);
const notes: Record<string, unknown> = {};
const note = (label: string, v: unknown) => {
  notes[label] = v;
  console.log(`G031 ${label} ${JSON.stringify(v)}`);
};
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
async function step(label: string, fn: () => Promise<void>): Promise<boolean> {
  try {
    await fn();
    return true;
  } catch (e) {
    note(`${label} FAILED`, String(e).split("\n")[0]);
    return false;
  }
}
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const pulses = async (page: Page): Promise<string[]> => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "pulse").map((e) => String(e.action.anchor));
async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: STEP_MS });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await clickAsStudent(page, mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(page: Page, sim: FrameLocator, word: string): Promise<void> {
  await clickCentre(page, sim.locator('[data-testid="rain-duration-select"]'));
  await clickCentre(page, sim.getByRole("option", { name: word, exact: true }));
  await expect(sim.getByRole("option")).toHaveCount(0);
}
async function waitPulse(page: Page, anchor: string): Promise<void> {
  await expect.poll(async () => (await pulses(page)).at(-1), { timeout: STEP_MS, intervals: [500] }).toBe(anchor);
  await page.waitForTimeout(1_200);
}
// The tour gloss showing now (features/tour-glosses.ts, __hazbot.tour.glossShowing()).
const tourGloss = (page: Page): Promise<{ anchor: string; rows: string[] } | null> => page.evaluate(() => (window as any).__hazbot.tour?.glossShowing?.() ?? null);
async function shootTourGloss(page: Page, anchor: string, name: string): Promise<void> {
  await step(`gloss ${anchor}`, async () => {
    await expect.poll(async () => (await tourGloss(page))?.anchor ?? null, { timeout: 90_000, intervals: [250] }).toBe(anchor);
    await page.waitForTimeout(700);
    note(`gloss ${anchor}`, { showing: await tourGloss(page), text: await page.getByTestId("tour-gloss").first().innerText().catch(() => null) });
    await shot(page, name);
  });
}

test.use({ actionTimeout: STEP_MS });
test.afterAll(() => {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(new URL("notes.json", SHOTS).pathname, JSON.stringify(notes, null, 2) + "\n");
});

test("g031 wildfire a2p3 by default: the set-B deck and the question card, no drafts=1", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?page=a2p3&defaults=on&intro=0&tour=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
  await step("wf-deck", async () => {
    for (let i = 0; i < 6 && !(await page.getByTestId("context-slide").first().isVisible().catch(() => false)); i++) {
      if (await page.getByTestId("context-next").isVisible().catch(() => false)) await page.getByTestId("context-next").click();
      else await page.waitForTimeout(1_500);
    }
    for (let n = 1; n <= 3; n++) {
      const slide = page.locator('[data-testid="context-slide"]:visible').first();
      await expect(slide).toBeVisible({ timeout: STEP_MS });
      await page.waitForTimeout(600);
      note(`wf slide ${n}`, { text: await slide.innerText(), alt: await slide.locator("img").first().getAttribute("alt").catch(() => null) });
      await shot(page, `g01-wf-slide${n}.png`);
      await page.getByTestId("context-next").click();
    }
    await expect(page.getByTestId("context-question")).toBeVisible({ timeout: STEP_MS });
    note("wf question card", await page.getByTestId("context-question").innerText());
    await shot(page, "g02-wf-question-card.png");
  });
});

test("g031 flood a1p7's tour: the new glosses, and Hazbot's point at the Maps tab", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&context=0&intro=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
  await shootTourGloss(page, "maps-tab", "g03-flood-tour-maps-gloss-hazbot-up.png");
  await shootTourGloss(page, "time-slider", "g04-flood-tour-time-slider-gloss.png");
  await shootTourGloss(page, "start-stop-button", "g05-flood-tour-start-gloss.png");
  note("flood tour glosses log", await page.evaluate(() => (window as any).__hazbot.tour?.glosses?.() ?? null));
});

test("g031 Evolution Readiness a1p3's tour: the Seeds gloss", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?sim=evolution-readiness&page=a1p3&defaults=on&opening=0&context=0&intro=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: 120_000 });
  await shootTourGloss(page, "add-seeds", "g06-evo-tour-seeds-gloss.png");
  await shootTourGloss(page, "play", "g07-evo-tour-play-gloss.png");
  note("evo tour glosses log", await page.evaluate(() => (window as any).__hazbot.tour?.glosses?.() ?? null));
});

test("g031 flood a1p7 first flow: the floodplain gloss goes by itself; a posted Disagree pill reads I disagree", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&context=0&tour=0");
  const sim: FrameLocator = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByRole("button", { name: "Start Exploring" });
  if (await deck.isVisible().catch(() => false)) await deck.click();
  // A run that floods (Heavy rain, a Long storm), so the floodplain gloss can fall due.
  await step("run 1 (Heavy, Long)", async () => {
    await slideTo(page, sim, "rain-intensity", "Heavy");
    await pickStorm(page, sim, "Long");
    await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  });
  const floodplain = () => page.evaluate(() => ((window as any).__hazbot.glosses?.showing?.()?.glosses ?? []).includes("floodplain"));
  let seenAt = 0;
  await step("floodplain shown", async () => {
    await expect.poll(floodplain, { timeout: RUN_MS, intervals: [250] }).toBe(true);
    seenAt = Date.now();
    await shot(page, "g08-floodplain-shown.png");
  });
  await step("floodplain gone after the period", async () => {
    await expect.poll(floodplain, { timeout: 20_000, intervals: [250] }).toBe(false);
    note("floodplain shown for (ms, approx.)", Date.now() - seenAt);
    note("glosses log tail", (await page.evaluate(() => (window as any).__hazbot.glosses?.log?.() ?? [])).slice(-3));
    await shot(page, "g09-floodplain-gone.png");
  });
  await step("run 1 ends", async () => {
    await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded"), { timeout: RUN_MS, intervals: [2000] }).toBe(true);
  });
  await step("save run 1", async () => {
    await waitPulse(page, "runs:save");
    await clickCentre(page, page.getByTestId("saved-runs-save-run"));
    await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved"), { timeout: STEP_MS }).toBe(true);
  });
  const ok = await step("triad pick and Disagree", async () => {
    await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "showSigns"), { timeout: 90_000, intervals: [1000] }).toBe(true);
    const signs: string[] = (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.action.signs.map((s: any) => s.idea);
    note("signs", signs);
    const at = signs.findIndex((s) => s.startsWith("ST-F-"));
    expect(at).toBeGreaterThanOrEqual(0);
    await page.waitForFunction((i) => !!(window as any).__hazbot.family.hitAreas()?.[i], at, { timeout: STEP_MS });
    const c = await page.evaluate((i) => {
      const r = (window as any).__hazbot.family.hitAreas()[i];
      return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    }, at);
    await page.mouse.click(c.x, c.y);
    const card = page.getByTestId("statement-card");
    await expect(card).toBeVisible({ timeout: STEP_MS });
    await card.getByTestId("statement-disagree").click();
    const picker = card.getByTestId("statement-run");
    await expect(picker).toBeVisible({ timeout: STEP_MS });
    const opts = await picker.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v !== ""));
    await picker.selectOption(opts.at(-1)!);
    await card.getByTestId("statement-use-run").click();
    const skip = card.getByRole("button", { name: /skip/i });
    if (await skip.isVisible().catch(() => false)) await skip.click();
    const testClaim = card.getByTestId("statement-test");
    if (await testClaim.isVisible().catch(() => false)) await testClaim.click();
  });
  if (ok)
    await step("attach and post", async () => {
      if (await page.getByTestId("notebook-claims").isHidden().catch(() => false)) await page.getByTestId("notebook-tab-claims").click();
      const claimCard = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
      await claimCard.locator('[data-anchor="claim:attach-open"]').first().click();
      await claimCard.locator('[data-testid="claim-1-picker-check"]').last().check();
      await claimCard.locator('[data-anchor="claim:run-choose"]').first().selectOption("against");
      await claimCard.locator('[data-anchor="claim:attach"]').first().click();
      await claimCard.locator('[data-anchor="claim:post"]').first().click();
      const pill = page.locator('[data-testid="cq-claim"]').first();
      await expect(pill).toBeVisible({ timeout: STEP_MS });
      note("pill", { text: await pill.innerText(), stance: await pill.getAttribute("data-stance") });
      await page.waitForTimeout(1_500);
      await shot(page, "g10-disagree-pill.png");
    });
});
