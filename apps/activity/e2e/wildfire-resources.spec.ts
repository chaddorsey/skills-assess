// Plan 019, unit R2: wildfire's resource cards and "About this model" note in the tray, on the common resource
// mechanism (features/resources.ts; the wildfire curriculum's table, curricula/wildfire-830/resources.ts, and its
// wording rows W5-W-* and W6-W-*, the owner's R1 marks, docs/completion/019-R1.md). Plan:
// docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "R2". Note: docs/completion/019-R2.md.
//
// The spec plays the student only: it clicks a tray item and closes the view. ST-W-046 is posed through the page's
// debug handle (`statement.pose`, as statement.spec.ts does), which is the cards' trigger ("Offered on a Wonder on
// ST-W-046, or when ST-W-046 is posed"); nothing of ours presses anything in the simulation.
//
//  1. A2P3, engine=causal, resources=1, WITHOUT drafts=1 and without pictures=1: the tray is wildfire's and holds the
//     note from the start ("About this model", unmarked). Posing ST-W-046 brings exactly the two approved cards it
//     triggers ("How wildfires start", "Fire is part of nature"), unmarked; no "[draft]" anywhere. The student opens
//     "Fire is part of nature" by a click and finds its approved words; no picture is drawn. Closing returns to the
//     tray. The note opens with its six approved lines. Screenshots (no module picture) to docs/completion/019-R2-shots/.
//  2. The same with pictures=1 (internal testing only): "Fire is part of nature" has a thumbnail, and its view shows the
//     module's fire-scar picture after the words, marked not-established and internal-test-only. When the picture file
//     is present (scripts/copy-resource-media.mjs) it loads; when it is absent the view holds the words only. The
//     screenshot shows a module picture, so it goes to R2_SCRATCH (never committed), not to docs/.
//  3. Flood A2P6, resources=1&pictures=1&statements=1&opening=beside: posing ST-F-013 brings the three risk words and
//     the impacts gallery (built by R2, offered only with pictures=1); "What floods can do" opens with its approved
//     words and its pictures. Screenshot to R2_SCRATCH.
//
//  4. (Added 2026-12-07: the owner, plan 019 section 6e, W5-W-risk-words as three approved cards, W5-W-hazard,
//     W5-W-impact, W5-W-risk.) A2P3, resources=1, WITHOUT drafts=1: one spark through the simulation's own controls
//     and Start (so a run exists to cite), then ST-W-033 posed through the debug handle and answered Agree citing that
//     run, as a student would. The stance is the cards' trigger ("or on a stance on ST-W-033"): the three risk words
//     arrive, unmarked; each opens by a click and its view's title is its approved words (flood's W9 form: one string,
//     no further lines), with no picture. Screenshot (no module picture) to docs/completion/019-R2-shots/.
//     Unit M1 (the owner's G2 answer 10a=A, 2026-12-07): the three tray items are labelled "Hazard", "Impact" and
//     "Risk" (rows W5-W-<word>-label); each view's title is still the card's own approved words.
//
// Every test is at most 5 minutes; every wait has its own timeout.
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const STEP_MS = 30_000;
// Unit G3c (owner, 2026-12-08, hand-over item 10): the wait for test 4's run to end by itself (docs/completion/019-G3c.md).
const RUN_MS = 150_000;
const TEST_MS = 5 * 60_000;
const SHOTS = new URL("../../../docs/completion/019-R2-shots/", import.meta.url).pathname;
// Screenshots that show a module picture (licence not established): outside the repository.
const SCRATCH = process.env.R2_SCRATCH ?? "/private/tmp/claude-502/s/672915827898/scratchpad/r2-shots/";
const WILDFIRE = "/?sim=wildfire-model&page=a2p3&engine=causal&resources=1";

const NATURAL = "Wildfires have happened naturally for thousands of years. Tree rings show when a tree lived through a fire.";
const NOTE_LINES = [
  "This model shows how a fire spreads across the land. Some things are left out:",
  "Smoke is a wildfire hazard too, but this model does not show it.",
  "It shows where the fire burns, not the damage.",
  "It shows the land from above. It does not show what happens on the forest floor.",
  "The wind here stays the same for the whole run. Real winds can change.",
];

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

async function bootWildfire(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.resources, undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await h(page, "hazbotReady");
}

const trayTitles = (page: Page): Promise<string[]> => page.getByTestId("resource-card").evaluateAll((els) => els.map((e) => e.textContent ?? ""));

async function poseNatural(page: Page): Promise<void> {
  const posed = await h<{ statementId: string } | null>(page, "statement.pose", "ST-W-046");
  expect(posed?.statementId).toBe("ST-W-046");
  await expect.poll(() => trayTitles(page), { timeout: STEP_MS }).toEqual(["How wildfires start", "Fire is part of nature"]);
}

test("wildfire A2P3, resources=1 without drafts=1: the note, and exactly the approved cards ST-W-046 brings; a click opens one with its approved words", async ({ page }) => {
  test.setTimeout(TEST_MS);
  mkdirSync(SHOTS, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootWildfire(page, WILDFIRE);
  expect(await page.evaluate(() => (window as any).__hazbot.resourcesRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => document.querySelector(".surface")?.getAttribute("data-tray"))).toBe("wildfire");
  await expect(page.getByTestId("resource-note")).toHaveText("About this model", { timeout: STEP_MS });
  await expect(page.getByTestId("resource-card")).toHaveCount(0);

  await poseNatural(page);
  await expect(page.locator("[data-wording]")).toHaveCount(0);
  await expect(page.getByText("[draft]")).toHaveCount(0);
  await expect(page.locator(".surface-tray img, .surface-tray video")).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}1-wildfire-tray-two-cards.png` });

  await page.locator('[data-testid="resource-card"][data-card="fire-natural"]').click({ timeout: STEP_MS });
  const view = page.getByTestId("resource-view");
  await expect(view).toBeVisible({ timeout: STEP_MS });
  await expect(page.getByTestId("resource-view-title")).toHaveText("Fire is part of nature", { timeout: STEP_MS });
  await expect(view.locator("p")).toHaveText([NATURAL], { timeout: STEP_MS });
  await expect(view.locator("img, video")).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}2-wildfire-card-open.png` });
  await page.getByTestId("resource-view-title").click({ timeout: STEP_MS });
  await expect(view).toHaveCount(0, { timeout: STEP_MS });

  await page.getByTestId("resource-note").click({ timeout: STEP_MS });
  await expect(page.getByTestId("resource-view-title")).toHaveText("About this model", { timeout: STEP_MS });
  await expect(page.getByTestId("resource-view").locator("p")).toHaveText(NOTE_LINES, { timeout: STEP_MS });
  await page.screenshot({ path: `${SHOTS}3-wildfire-note-open.png` });
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("resource-view")).toHaveCount(0, { timeout: STEP_MS });

  const log = await h<any[]>(page, "resources.log");
  expect(log.filter((l) => l.shown).map((l) => l.offer).sort()).toEqual(["fire-natural", "how-fires-start"]);
  expect(errors).toEqual([]);
});

// Named edit (plan 019, the owner's answer on AM2, 2026-12-11: no thumbnail in the tray; a tray item is its words only).
// Was: "the card's thumbnail and its picture after the words".
test("wildfire A2P3 with pictures=1: the card's tray item is its words only, and its picture is after the words in the opened view, marked; words unchanged", async ({ page }) => {
  test.setTimeout(TEST_MS);
  mkdirSync(SCRATCH, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootWildfire(page, `${WILDFIRE}&pictures=1`);
  await poseNatural(page);
  await expect(page.locator('[data-testid="resource-tray"] .tray-item img, [data-testid="resource-tray"] .tray-item video')).toHaveCount(0);
  await page.locator('[data-testid="resource-card"][data-card="fire-natural"]').click({ timeout: STEP_MS });
  const view = page.getByTestId("resource-view");
  await expect(view.locator("p")).toHaveText([NATURAL], { timeout: STEP_MS });
  // Present or absent, the picture never adds words; present, it is the module's own, marked.
  const present = await page.evaluate(async () => (await fetch("/resource-media/wildfire/Fire_scars_in_Pinus_ponderosa_crosscut.jpg", { method: "HEAD" })).ok);
  const pic = view.getByTestId("resource-view-picture");
  if (present) {
    await expect(pic).toHaveCount(1, { timeout: STEP_MS });
    await expect.poll(() => pic.evaluate((i) => (i as HTMLImageElement).naturalWidth), { timeout: STEP_MS }).toBeGreaterThan(0);
    await expect(pic).toHaveAttribute("data-loaded", "", { timeout: STEP_MS });
    // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner
    // cleared the module's pictures, 2026-12-08): "cleared", with no internal-test-only mark. Was "not-established"
    // and data-internal-test-only "".
    expect(await pic.getAttribute("data-licence")).toBe("cleared");
    expect(await pic.getAttribute("data-internal-test-only")).toBeNull();
    expect(await pic.getAttribute("alt")).toBe("");
  } else {
    await expect(pic).toHaveCount(0, { timeout: STEP_MS });
  }
  await page.screenshot({ path: `${SCRATCH}wildfire-fire-natural-picture.png` });
  await page.keyboard.press("Escape");
  await page.screenshot({ path: `${SCRATCH}wildfire-tray-thumbnails.png` });
  expect(errors).toEqual([]);
});

test("flood A2P6 with pictures=1 (internal testing): a risk card brings the three risk words and the impacts gallery", async ({ page }) => {
  test.setTimeout(TEST_MS);
  mkdirSync(SCRATCH, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=flooding-model&page=a2p6&resources=1&pictures=1&statements=1&opening=beside", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.resources, undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  const posed = await h<{ statementId: string } | null>(page, "statement.pose", "ST-F-013");
  expect(posed?.statementId).toBe("ST-F-013");
  await expect
    .poll(() => trayTitles(page), { timeout: STEP_MS })
    .toEqual(["What floods can do", "Risk. Homes beside a river, with a storm coming.", "Impact: the harm a flood does, like a flooded home.", "Hazard: something that can harm people, their homes or the things they need."]);
  await page.screenshot({ path: `${SCRATCH}flood-tray-risk-words.png` });
  await page.locator('[data-testid="resource-card"][data-card="impacts"]').click({ timeout: STEP_MS });
  await expect(page.getByTestId("resource-view-title")).toHaveText("What floods can do", { timeout: STEP_MS });
  await expect(page.getByTestId("resource-view").locator("p")).toHaveText(["Floods can damage homes, ruin farms and close roads. People may have to leave their homes."], { timeout: STEP_MS });
  // The gallery's three pictures, each shown once its file has loaded (when the files are present).
  const present = await page.evaluate(async () => (await fetch("/resource-media/flood/Inundation.png", { method: "HEAD" })).ok);
  await expect(page.locator('[data-testid="resource-view-picture"][data-loaded]')).toHaveCount(present ? 3 : 0, { timeout: STEP_MS });
  await page.screenshot({ path: `${SCRATCH}flood-impacts-gallery.png` });
  expect(errors).toEqual([]);
});

// Added 2026-12-07 (owner, plan 019 section 6e): W5-W-risk-words as three approved cards, without drafts=1.
const RISK_WORDS: readonly (readonly [string, string])[] = [
  ["hazard-word", "Hazard: anything that can harm people or the environment; for wildfires, fire and smoke."],
  ["impact-word", "Impact: what a hazard does, such as homes burning."],
  ["risk-word", "Risk: how likely a hazard is to cause an impact."],
];
// Unit M1 (the owner's G2 answer 10a=A, 2026-12-07): the tray items' short labels.
const TRAY_LABELS: Readonly<Record<string, string>> = { "hazard-word": "Hazard", "impact-word": "Impact", "risk-word": "Risk" };

test("wildfire A2P3, resources=1 without drafts=1: a stance on ST-W-033 brings the three risk-word cards; each opens with its approved words", async ({ page }) => {
  test.setTimeout(TEST_MS);
  mkdirSync(SHOTS, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootWildfire(page, WILDFIRE);
  const sim = page.frameLocator(SIM);

  // A run to cite: one spark and Start, through the simulation's own controls.
  await sim.locator('[data-testid="spark-button"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled({ timeout: STEP_MS });
  const at = await h<{ x: number; y: number }>(page, "bridge.projectCell", { x: 60, y: 80 });
  await clickAsStudent(page, at.x, at.y);
  await expect.poll(async () => (await h<any[]>(page, "record")).some((e) => e.kind === "student-event" && e.name === "SparkPlaced"), { timeout: STEP_MS }).toBe(true);
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await h<any[]>(page, "record")).some((e) => e.kind === "student-event" && e.name === "SimulationStarted"), { timeout: STEP_MS }).toBe(true);

  // The stance on ST-W-033, citing that run.
  const posed = await h<{ statementId: string } | null>(page, "statement.pose", "ST-W-033");
  expect(posed?.statementId).toBe("ST-W-033");
  // Unit G3c (owner, 2026-12-08, hand-over item 10; was `await expect(page.getByTestId("statement-agree")).toBeEnabled({ timeout: STEP_MS });`
  // alone, straight after the pose): Agree is on only once a run has FINISHED (features/statement.ts, `none`: no
  // completed run; the card says "No run has finished yet" and offers Wonder), and the run started above ends by itself
  // 14-30 s after the pose on an idle machine, longer under load, so a 30 s wait for Agree raced the run's end. The spec
  // now waits for the product's real condition, the run's own end (SimulationEnded), then for Agree as before.
  await expect.poll(async () => (await h<any[]>(page, "record")).some((e) => e.kind === "student-event" && e.name === "SimulationEnded"), { timeout: RUN_MS, intervals: [1000] }).toBe(true);
  await expect(page.getByTestId("statement-agree")).toBeEnabled({ timeout: STEP_MS });
  await page.getByTestId("statement-agree").click({ timeout: STEP_MS });
  const runSelect = page.getByTestId("statement-run");
  await expect(runSelect).toBeVisible({ timeout: STEP_MS });
  const firstRun = await runSelect.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).find((v) => v !== "") ?? "");
  expect(firstRun).not.toBe("");
  await runSelect.selectOption(firstRun, { timeout: STEP_MS });
  await page.getByTestId("statement-use-run").click({ timeout: STEP_MS });
  await expect.poll(async () => (await h<any[]>(page, "record")).some((e) => e.kind === "statement" && e.statementId === "ST-W-033" && e.response === "agree"), { timeout: STEP_MS }).toBe(true);

  // The three cards arrive, unmarked, with no picture.
  // Unit M1 (the owner's G2 answer 10a=A, 2026-12-07; was: each tray item's text was the card's whole string, `words`):
  // each tray item shows its short label.
  for (const [id] of RISK_WORDS) await expect(page.locator(`[data-testid="resource-card"][data-card="${id}"]`)).toHaveText(TRAY_LABELS[id]!, { timeout: STEP_MS });
  await expect(page.getByText("[draft]")).toHaveCount(0);
  await expect(page.locator(".surface-tray img, .surface-tray video")).toHaveCount(0);

  // Each opens by a click; its words are the view's title, with no further lines and no picture.
  const view = page.getByTestId("resource-view");
  for (const [id, words] of RISK_WORDS) {
    await page.locator(`[data-testid="resource-card"][data-card="${id}"]`).click({ timeout: STEP_MS });
    await expect(view).toBeVisible({ timeout: STEP_MS });
    await expect(page.getByTestId("resource-view-title")).toHaveText(words, { timeout: STEP_MS });
    await expect(view.locator("p")).toHaveCount(0, { timeout: STEP_MS });
    await expect(view.locator("img, video")).toHaveCount(0);
    if (id === "hazard-word") await page.screenshot({ path: `${SHOTS}4-wildfire-hazard-card-open.png` });
    await page.keyboard.press("Escape");
    await expect(view).toHaveCount(0, { timeout: STEP_MS });
  }

  const log = await h<any[]>(page, "resources.log");
  expect(log.filter((l) => l.shown && ["hazard-word", "impact-word", "risk-word"].includes(l.offer)).map((l) => l.offer).sort()).toEqual(["hazard-word", "impact-word", "risk-word"]);
  expect(errors).toEqual([]);
});
