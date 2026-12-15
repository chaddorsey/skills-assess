// Plan 031 iteration 3, unit F (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Testing mode";
// docs/completion/031-F.md): ONE short smoke spec. Flood a1p7 as a new student, with flood's defaults profile
// (`defaults=on`; opening, context deck and tour off so the walk starts at the model): run 1 -> the save point (Save this
// run rung, Hazbot pointing) -> save -> the intro triad -> a pick -> Disagree citing the saved run -> the five rings of
// the guided first attach-and-post, each after the student's own act -> Post My Claim -> the posted pill pulses and
// Hazbot celebrates. A picture at each step (docs/completion/031-F-shots/). Not a regression spec: each step's wait is
// bounded and the test is held to 4 minutes; a step that cannot be reached is noted (console) and fails the test.
//
// The pick is the sign of ST-F-009 (a flood statement), NOT the selection's target ST-FI-001: a pick of an intro-only
// statement pins nothing today (evidence/claims.ts planPinStatement takes only STATEMENT_FROM_IDS; recorded in
// docs/completion/031-F.md, row F-intro-only-pin), so no first claim would exist to guide.
import { mkdirSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 240_000; // the brief: at most 4 minutes
const LOAD_MS = 60_000;
const RUN_MS = 90_000;
const STEP_MS = 30_000;
const SHOTS = new URL("../../../docs/completion/031-F-shots/", import.meta.url);
const PICK = "ST-F-009";
const note = (label: string, v: unknown) => console.log(`F031 ${label} ${JSON.stringify(v)}`);
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const pulses = async (page: Page): Promise<string[]> => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "pulse").map((e) => String(e.action.anchor));
const acts = async (page: Page, since: number): Promise<string[]> =>
  (await record(page)).filter((e) => e.seq > since && e.kind === "action-dispatched").map((e) => `${e.action.type}${e.action.anchor ? ` ${e.action.anchor}` : ""}${e.action.target?.id ? ` ${e.action.target.id}` : ""}${e.action.name ? ` ${e.action.name}` : ""}`);
const lastSeq = async (page: Page): Promise<number> => (await record(page)).at(-1)?.seq ?? 0;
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

test.use({ viewport: { width: 1440, height: 900 }, actionTimeout: STEP_MS });

test("f031 flood a1p7, a new student: save point, triad, the five rings, post, celebration", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&context=0&tour=0");
  const sim: FrameLocator = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByRole("button", { name: "Start Exploring" });
  if (await deck.isVisible().catch(() => false)) await deck.click();
  expect(await page.evaluate(() => (window as any).__hazbot.intro?.flow?.status?.() ?? null)).toMatchObject({ need: "done" });
  await shot(page, "f00-first-load.png");

  // Run 1 at the page's start (a Long storm: the student's first run), to its natural end.
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded"), { timeout: RUN_MS, intervals: [2000] }).toBe(true);
  const run1 = (await record(page)).find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!;
  // F2: Save this run rung, Hazbot pointing.
  await waitPulse(page, "runs:save");
  note("after run 1", await acts(page, run1.seq));
  await shot(page, "f01-save-point.png");
  await clickCentre(page, page.getByTestId("saved-runs-save-run"));
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved"), { timeout: STEP_MS }).toBe(true);

  // F3: the intro triad (no claim yet).
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "showSigns"), { timeout: 90_000, intervals: [1000] }).toBe(true);
  const signs: string[] = (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.action.signs.map((s: any) => s.idea);
  note("signs", signs);
  await page.waitForTimeout(2_500);
  await shot(page, "f02-triad.png");
  const at = signs.indexOf(PICK);
  expect(at, `the triad holds ${PICK}`).toBeGreaterThanOrEqual(0);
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
  // "Why?": skipped if asked; then "Test this claim" if offered (the card goes; the claim stays pinned).
  const skip = card.getByRole("button", { name: /skip/i });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  const testClaim = card.getByTestId("statement-test");
  if (await testClaim.isVisible().catch(() => false)) await testClaim.click();
  note("flow after the answer", await page.evaluate(() => (window as any).__hazbot.intro.flow.status()));
  await shot(page, "f03-claim-pinned.png");

  // Run 1 (the page's load values on this branch: Medium rain) flooded nothing, so it does not discount ST-F-009 and the
  // guide waits for a qualifying run (smoke run f031a, measured: need "await-run"). Run 2: Heavy rain, a Long storm.
  // When it ends unsaved and qualifies, the guide rings Save this run once; the student saves it.
  const flow1 = await page.evaluate(() => (window as any).__hazbot.intro.flow.status());
  if (flow1.need === "await-run") {
    await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
    await slideTo(page, sim, "rain-intensity", "Heavy");
    await pickStorm(page, sim, "Long");
    const n = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").length;
    await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").length, { timeout: RUN_MS, intervals: [2000] }).toBe(n + 1);
    await waitPulse(page, "runs:save");
    await shot(page, "f03b-guide-save-prompt.png");
    await clickCentre(page, page.getByTestId("saved-runs-save-run"));
  }
  note("flow before the rings", await page.evaluate(() => (window as any).__hazbot.intro.flow.status()));
  // Saving shows My Runs (smoke run f031b, measured): the guide first rings the notebook's tabs; the student opens My Claims.
  if (await page.getByTestId("notebook-claims").isHidden().catch(() => false)) {
    await waitPulse(page, "page:notebook");
    await shot(page, "f03c-ring-tabs.png");
    await page.getByTestId("notebook-tab-claims").click();
  }

  // F4: the five rings, each after the student's own act.
  const claimCard = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
  const anchor = (a: string) => claimCard.locator(`[data-anchor="${a}"]`).first();
  await waitPulse(page, "claim:attach-open");
  await shot(page, "f04-ring-attach-open.png");
  await anchor("claim:attach-open").click();
  await waitPulse(page, "claim:runs-box");
  await shot(page, "f05-ring-runs-box.png");
  // The newest saved run (run 2, the qualifying one) is the last in the picker.
  await claimCard.locator('[data-testid="claim-1-picker-check"]').last().check();
  await waitPulse(page, "claim:run-choose");
  await shot(page, "f06-ring-run-choose.png");
  await anchor("claim:run-choose").selectOption("against");
  await waitPulse(page, "claim:attach");
  await shot(page, "f07-ring-attach.png");
  await anchor("claim:attach").click();
  await waitPulse(page, "claim:post");
  await shot(page, "f08-ring-post.png");
  const before = await lastSeq(page);
  await anchor("claim:post").click();
  // F5: the pill pulses and Hazbot celebrates.
  await expect.poll(async () => (await acts(page, before)).filter((a) => a.startsWith("emote")).length, { timeout: STEP_MS, intervals: [300] }).toBeGreaterThan(0);
  await page.waitForTimeout(700);
  await shot(page, "f09-posted-celebrate.png");
  await expect.poll(async () => (await acts(page, before)).filter((a) => a.startsWith("emote")).length, { timeout: STEP_MS, intervals: [500] }).toBe(3);
  note("after the post", await acts(page, before));
  await shot(page, "f10-after-celebration.png");
  expect(await pulses(page)).toContain("claim:posted-pill");
  expect(errors).toEqual([]);
});
