// Plan 021, unit OX6, "the student's past claims" (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, OX-D8 best
// guess (b), section 8 OX6; docs/completion/021-OX6.md): on the open flood page, "Bring here" on a card in "Past
// activities" makes a new "I think" card on the open page with the past card's words, `from` naming it, and no evidence;
// the past card is unchanged. The spec plays the student only (it types, presses Save, Start, the shelf's Save, the
// card's attach control and "Bring here"); it reads the record through __hazbot.record() and appends nothing. Synthetic
// runs only.
//
//  1. A2P1: a claim with a saved run attached (evidence on its own page).
//  2. The open page: "Past activities" opened; the a2 card with "Bring here" (unmarked: W-CQ-bring-here approved, plan
//     020 round 3). Picture 01.
//  3. Bring here: one new thinking entry on `open`, version 1 of claim-2, think form, from claim-1, no evidence; claim-1's
//     entries unchanged; claim-2 pinned with no chip; the past card no longer offers it. Picture 02.
//  4. A reload: the same.
// Each picture at 1440x900 and again at 1280x800 (the -1280 files), into docs/completion/021-OX6-shots/.
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/021-OX6-shots/", import.meta.url);
const SWITCHES = "&statements=1&facts=1&attach=1&drafts=1&notebook=1&question=1";
const A2 = `/?sim=flooding-model&page=a2p1${SWITCHES}`;
const OPEN = `/?sim=flooding-model&page=open&open=1${SWITCHES}`;
const TEXT = "Heavier rain makes a bigger flood.";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const claims = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.claims.status());

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
async function press(page: Page, sim: FrameLocator, name: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator('[data-testid="start-stop-button"]').click();
  await page.mouse.move(0, 0);
  await expect.poll(async () => (await events(page, name)).length, { timeout: STEP_MS }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}
async function bootFlood(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.claims, undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(1_500);
  return sim;
}
async function shoot(page: Page, name: string): Promise<void> {
  await page.mouse.move(0, 0);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL(`${name}-1280.png`, SHOTS).pathname });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(800);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("OX6: Bring here copies a past claim onto the open page as a new I think, with from and no evidence; the past claim is unchanged", async ({ page }) => {
  test.setTimeout(LOAD_MS * 3 + 600_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  // 1. A2P1: a claim with a saved run attached.
  const sim = await bootFlood(page, A2);
  await page.getByTestId("notebook-tab-claims").click();
  await page.getByTestId("flood-words-text").fill(TEXT);
  await page.getByTestId("flood-words-save").click();
  const card = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
  await expect(card).toBeVisible();
  const started = await press(page, sim, "SimulationStarted");
  await page.waitForTimeout(2_000);
  await press(page, sim, "SimulationStopped");
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === started.seq) ?? null, { timeout: STEP_MS }).not.toBeNull();
  await page.keyboard.press("Escape");
  const saved = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === started.seq);
  await page.getByTestId("notebook-tab-claims").click();
  await card.getByTestId("claim-1-attach-open").click();
  await card.locator(`[data-testid="claim-1-picker-check"][data-item="${saved.item}"]`).check();
  await card.locator(`[data-testid="claim-1-picker-stance"][data-item="${saved.item}"]`).selectOption("supports");
  await card.getByTestId("claim-1-picker-attach").click();
  await expect(card.locator(`[data-testid="claim-chip"][data-item="${saved.item}"]`)).toBeVisible();
  // No Bring here on an activity page.
  await expect(page.getByTestId("claim-bring-here")).toHaveCount(0);
  const claim1 = JSON.stringify((await record(page)).filter((e) => (e.kind === "thinking" && e.claim === "claim-1") || e.kind === "attachment"));

  // 2. The open page: the a2 card in Past activities, with Bring here.
  await bootFlood(page, OPEN);
  await page.getByTestId("notebook-tab-claims").click();
  const past = page.getByTestId("claim-past");
  await expect(past).toBeVisible();
  await page.getByTestId("claim-past-summary").click();
  const pastCard = page.locator('[data-testid="claim-past-card"][data-claim="claim-1"]');
  await expect(pastCard).toBeVisible();
  const bring = pastCard.getByTestId("claim-bring-here");
  // Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item W-CQ-bring-here: approved as
  // drafted): unmarked (was "Bring here [draft]" with data-wording="draft").
  await expect(bring).toHaveText("Bring here");
  await expect(bring).not.toHaveAttribute("data-wording", "draft");
  await shoot(page, "01-open-past-card");

  // 3. Bring here.
  const n = (await record(page)).length;
  await bring.click();
  const pinned = page.locator('[data-testid="claim-pinned"] > [data-testid="claim-card"][data-claim="claim-2"]');
  await expect(pinned).toBeVisible();
  const added = (await record(page)).slice(n);
  expect(added).toEqual([expect.objectContaining({ kind: "thinking", rung: "open", box: "think", version: 1, previousSeq: null, claim: "claim-2", form: "think", from: "claim-1", text: TEXT, evidence: [] })]);
  expect(JSON.stringify((await record(page)).filter((e) => (e.kind === "thinking" && e.claim === "claim-1") || e.kind === "attachment"))).toBe(claim1);
  await expect(pinned.getByTestId("claim-form")).toHaveText("I think");
  await expect(pinned.getByTestId("claim-text")).toHaveText(TEXT);
  await expect(pinned.getByTestId("claim-chip")).toHaveCount(0);
  await expect(pastCard.locator(`[data-testid="claim-chip"][data-item="${saved.item}"]`)).toBeVisible();
  await expect(page.getByTestId("claim-bring-here")).toHaveCount(0);
  const st = await claims(page);
  expect(st).toMatchObject({ pinned: ["claim-2"], claims: [], past: ["claim-1"] });
  expect(st.cards.find((c: any) => c.claim === "claim-2")).toEqual({ claim: "claim-2", form: "think", text: TEXT, runs: [], items: [], targets: [], from: "claim-1" });
  await shoot(page, "02-open-brought-here");

  // 4. A reload: the same.
  await bootFlood(page, OPEN);
  await page.getByTestId("notebook-tab-claims").click();
  await expect(page.locator('[data-testid="claim-pinned"] > [data-testid="claim-card"][data-claim="claim-2"]')).toBeVisible();
  await expect(page.getByTestId("claim-bring-here")).toHaveCount(0);
  expect(await claims(page)).toMatchObject({ pinned: ["claim-2"], past: ["claim-1"] });

  expect(errors).toEqual([]);
});
