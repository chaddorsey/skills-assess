// Plan 031, unit H (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 4" and "Testing
// mode"; docs/completion/031-H.md): ONE short smoke spec, pictures for the owner. Not a regression spec: every wait is
// bounded, a step that cannot be reached is noted (console, notes.json) and the walk goes on; each test is held to under
// 5 minutes. Pictures to docs/completion/031-H-shots/.
//   1. Evolution Readiness a1p4: a run saved; ST-E-007 ("The plant with the biggest leaves grows best in every place.")
//      posed; Agree -> "Test this claim" and "Attach a run" (H1); the attach view with both pulldowns; Attach -> the
//      claim in the notebook with its run; the saved run's card opened, its graph as bars (H5).
//   2. wildfire a2p3: a moment saved; its card's icons above the picture (H4); a statement answered Disagree, a run
//      attached as going against it, Post My Claim: the posted card reads "I disagree" (H3).
//   3. flood a1p7: a run saved; the notebook wide with its filters on My Claims and on My Runs, a card opened (H6).
import { mkdirSync, writeFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 290_000;
const LOAD_MS = 60_000;
const STEP_MS = 15_000;
const SHOTS = new URL("../../../docs/completion/031-H-shots/", import.meta.url);
const notes: Record<string, unknown> = {};
const note = (label: string, v: unknown) => {
  notes[label] = v;
  console.log(`H031 ${label} ${JSON.stringify(v)}`);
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
const pose = (page: Page, id: string): Promise<unknown> => page.evaluate((x) => (window as any).__hazbot.statement?.pose?.(x) ?? null, id).catch(() => null);
async function closeDeck(page: Page): Promise<void> {
  const start = page.getByRole("button", { name: "Start Exploring" });
  if (await start.isVisible().catch(() => false)) await start.click();
}
// The presented card: answer, then "Attach a run", a run and a stance, "Attach".
async function answerAndAttach(page: Page, response: "agree" | "disagree", stance: "supports" | "against", shots: { answered?: string; attachUi?: string }): Promise<void> {
  const card = page.locator('[data-testid="statement-card"]').first();
  await card.waitFor({ state: "visible", timeout: STEP_MS });
  await card.getByTestId(`statement-${response}`).click();
  const skip = card.getByTestId("statement-why-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await card.getByTestId("statement-test").waitFor({ state: "visible", timeout: STEP_MS });
  note(`${response} answered: picker shown`, await card.getByTestId("statement-cite").isVisible());
  if (shots.answered) await shot(page, shots.answered);
  await card.getByTestId("statement-attach-run").click();
  const run = card.getByTestId("statement-attach-run-select");
  const value = await run.evaluate((s: HTMLSelectElement) => [...s.options].find((o) => o.value !== "")?.value ?? "");
  note(`${response} attach: run choices`, await run.evaluate((s: HTMLSelectElement) => [...s.options].map((o) => o.textContent)));
  await run.selectOption(value);
  await card.getByTestId("statement-attach-run-stance").selectOption(stance);
  if (shots.attachUi) await shot(page, shots.attachUi);
  await card.getByTestId("statement-attach-run-attach").click();
  await expect(page.locator('[data-testid="statement-card"]')).toHaveCount(0, { timeout: STEP_MS });
}

test.use({ actionTimeout: STEP_MS, viewport: { width: 1280, height: 800 } });
test.afterAll(() => {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(new URL("notes.json", SHOTS).pathname, JSON.stringify(notes, null, 2) + "\n");
});

// ---- Evolution Readiness ----------------------------------------------------------------------------------------------
const FRAME_PATH = "/sim/evolution-readiness/";
const BOX_Y = [0.158, 0.34, 0.52, 0.7, 0.866];
const erFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("evo frame not found");
  return f;
};
async function erDismiss(f: Frame): Promise<void> {
  for (let i = 0; i < 3; i++) {
    const ok = f.locator(".message-box .button").first();
    if ((await ok.count()) === 0 || !(await ok.isVisible().catch(() => false))) return;
    await ok.click({ timeout: STEP_MS }).catch(() => undefined);
  }
}
async function erPress(page: Page, testid: string): Promise<void> {
  await erDismiss(erFrame(page));
  await page.frameLocator(SIM).locator(`[data-testid="${testid}"]`).first().click({ timeout: STEP_MS });
}
async function erPlant(page: Page, boxes: number[], fx: number): Promise<void> {
  await erPress(page, "add-seeds");
  const f = erFrame(page);
  const frameBox = (await page.locator(SIM).boundingBox({ timeout: STEP_MS }))!;
  for (const b of boxes) {
    const p = await f.evaluate(([x, y]) => {
      const env = (window as any).model.env;
      const r = env.getView().view.getBoundingClientRect();
      const s = r.width / env.width;
      return { x: r.x + x * env.width * s, y: r.y + y * env.height * s };
    }, [fx, BOX_Y[b]!] as const);
    await page.mouse.click(frameBox.x + p.x, frameBox.y + p.y);
  }
}

test("h031 evo a1p4: Agree -> Test this claim + Attach a run; the two pulldowns; Attach; the run card's bars", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?sim=evolution-readiness&page=a1p4&defaults=on&opening=0&context=0&tour=0&intro=0", { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="play"]')).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  await closeDeck(page);
  const ran = await step("evo run-and-save", async () => {
    await erPlant(page, [0, 1, 2], 0.45);
    await erPlant(page, [0, 1, 2], 0.65);
    await erPress(page, "play");
    const f = erFrame(page);
    await expect.poll(() => f.evaluate(() => (window as any).hazbotRun?.current?.().tick ?? 0), { timeout: 90_000, intervals: [250] }).toBeGreaterThanOrEqual(120);
    await erDismiss(f);
    if (await f.evaluate(() => Boolean((window as any).model?.env?._isRunning))) await erPress(page, "pause");
    const save = page.getByTestId("saved-runs-save-run");
    await expect(save).toBeEnabled({ timeout: STEP_MS });
    await save.click();
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 30_000 }).toBe(1);
    await page.waitForTimeout(800);
  });
  note("evo saved", ran);
  await step("evo card flow", async () => {
    await page.getByTestId("notebook-tab-claims").click();
    expect(await pose(page, "ST-E-007")).not.toBeNull();
    await answerAndAttach(page, "agree", "against", { answered: "h01-evo-agree-test-this-claim.png", attachUi: "h02-evo-attach-two-pulldowns.png" });
    await page.waitForTimeout(800);
    note("evo pinned", await page.evaluate(() => (window as any).__hazbot.claims?.status?.().pinned ?? null));
    await shot(page, "h03-evo-claim-in-notebook.png");
  });
  await step("evo run card bars", async () => {
    await page.getByTestId("notebook-tab-runs").click();
    await page.locator('[data-testid="saved-card"] .saved-card-summary').first().click();
    await page.waitForTimeout(1_000);
    note("evo card figures", await page.locator('[data-testid="saved-card-figure"]').count());
    note("evo card bars", await page.locator('[data-testid="saved-card-figure"] [data-testid="story-er-graph-bar"]').count());
    await shot(page, "h06-evo-run-card-bars.png");
  });
});

// ---- wildfire -----------------------------------------------------------------------------------------------------------
test("h031 wildfire a2p3: the run card's icon band; a posted Disagree reads I disagree", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?page=a2p3&defaults=on&opening=0&context=0&tour=0&intro=0", { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: 120_000 });
  await page.waitForTimeout(2_000);
  await closeDeck(page);
  await step("wildfire moment saved", async () => {
    await sim.locator('[data-testid="spark-button"]').click();
    const at = await page.evaluate((c) => (window as any).__hazbot.bridge.projectCell(c), { x: 60, y: 80 });
    await clickAsStudent(page, at.x, at.y);
    const start = sim.locator('[data-testid="start-button"]');
    await expect(start).toBeEnabled({ timeout: STEP_MS });
    await start.click();
    await page.mouse.move(640, 790);
    await expect(start).toContainText("Pause", { timeout: STEP_MS });
    await page.waitForTimeout(4_000);
    await start.click();
    await page.mouse.move(640, 790);
    await page.getByTestId("saved-runs-save-moment").click();
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 30_000 }).toBe(1);
    await page.waitForTimeout(1_500);
    await page.getByTestId("notebook-tab-runs").click();
    await page.waitForTimeout(500);
    await shot(page, "h05-wildfire-run-card-icon-band.png");
  });
  await step("wildfire posted disagree", async () => {
    await page.getByTestId("notebook-tab-claims").click();
    let posed: string | null = null;
    for (const id of WILDFIRE_STATEMENTS.filter((r) => (r.pages as readonly string[]).includes("a2p3")).map((r) => r.id)) {
      if (await pose(page, id)) {
        posed = id;
        break;
      }
    }
    note("wildfire posed", posed);
    if (!posed) return;
    await answerAndAttach(page, "disagree", "against", {});
    await page.waitForTimeout(800);
    await page.locator('[data-testid="claim-pinned"] [data-testid="claim-make"]:visible').first().click();
    await page.waitForTimeout(1_200);
    const posted = page.locator('[data-testid="claim-card"][data-form="claim"]').first();
    await posted.scrollIntoViewIfNeeded();
    note("wildfire posted form", await posted.getByTestId("claim-form").textContent());
    await shot(page, "h04-wildfire-posted-disagree.png");
  });
});

// ---- flood: the wide notebook ---------------------------------------------------------------------------------------
test("h031 flood a1p7: the wide notebook, its filters on any tab, an opened card's width", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&context=0&tour=0&intro=0", { waitUntil: "commit" });
  await expect(page.getByTestId("notebook-tabs")).toBeVisible({ timeout: LOAD_MS });
  await page.waitForTimeout(1_500);
  await closeDeck(page);
  note("flood open-wide button", await page.getByTestId("notebook-open-wide").count());
  await step("flood run-and-save", async () => {
    for (let i = 0; i < 2; i++) {
      await page.frameLocator(SIM).locator('[data-testid="start-stop-button"]').click({ timeout: STEP_MS });
      await page.waitForFunction((n) => ((window as any).__hazbot.events() as any[]).filter((e) => e.name === "SimulationEnded").length >= n, i + 1, { timeout: 100_000 });
      await page.getByTestId("saved-runs-save-run").click({ timeout: STEP_MS });
      await page.waitForTimeout(1_200);
      const noteInput = page.getByTestId("saved-card-note-input").first();
      if (await noteInput.isVisible().catch(() => false)) await noteInput.press("Escape");
      const restart = page.frameLocator(SIM).locator('[data-testid="restart-button"], [data-testid="reload-button"]').first();
      if (i === 0 && (await restart.isVisible().catch(() => false))) await restart.click().catch(() => undefined);
      await page.waitForTimeout(800);
    }
  });
  await step("flood wide", async () => {
    await page.getByTestId("notebook-tab-claims").click();
    await page.getByTestId("notebook-expand").click();
    await page.waitForTimeout(800);
    note("flood tools visible on My Claims", await page.getByTestId("run-cards-tools").isVisible().catch(() => false));
    await shot(page, "h07a-flood-wide-claims-filters.png");
    await page.getByTestId("notebook-tab-runs").click();
    await page.locator('[data-testid="saved-card"] .saved-card-summary').first().click();
    await page.waitForTimeout(1_000);
    const card = await page.locator('[data-testid="saved-card"]').first().boundingBox();
    const shelf = await page.locator(".saved-runs-shelf").first().boundingBox();
    note("flood opened card width / shelf width", [card?.width ?? null, shelf?.width ?? null]);
    await shot(page, "h07-flood-wide-filters-expanded-card.png");
  });
});
