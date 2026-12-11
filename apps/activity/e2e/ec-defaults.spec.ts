// Plan 028, unit AP2 (docs/completion/028-AP2.md): Evolution Readiness with NO switch in the address, only the defaults
// profile turned on (`defaults=on`: the Playwright build has the profile off, as e2e/defaults-on.spec.ts does for flood
// and wildfire). The profile is apps/activity/src/defaults.ts DEFAULTS_PROFILE["evolution-readiness"]; every member it
// mounts is out of drafts (the owner's round 2), and no "[draft]" may appear anywhere on the page.
//
//  1. a1p3: the activity deck er-a1 goes up at load, its first slide the greenhouse photo; the student steps to the
//     deck's question card and presses Start Exploring; the question band shows activity 1's question; the student plants
//     a seed, presses Play, then Pause after the model's date passes 10; a statement card of a1p3 is posed in the claim
//     dock beside the notebook. No "[draft]" at any step; no feature refused.
//  2. a3p2: the er-a3 deck's first slide shows the new photo (slide a3-1, the owner-approved USDA ARS collard leaves),
//     with its alt text; no "[draft]".
//     Plan 028, unit AP2-approve (named edit; was `with alt "" (its alt row is the one draft left)`): the owner approved
//     the alt text ("I approve the alt text and page tours.", 2026-12-11), so the alt is the approved words.
// Plan 028, unit OG (named edit; was "The opening clip is in no defaults profile (defaults.ts, as for flood and
// wildfire), so it is not expected here."): since OG the opening shows by default on a1p3 (plan 028 section 10); test 1
// passes the explicit off value `opening=0` so it still checks the deck as before. The opening by default is
// e2e/og-defaults-opening.spec.ts's.
// Pictures to docs/completion/028-AP2-shots/.
import type { Frame, Page } from "@playwright/test";
import { EVO_PROPOSED_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-AP2-shots/", import.meta.url);
const A1P3 = EVO_PROPOSED_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes("a1p3"));

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const erFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("Evolution Readiness frame not found");
  return f;
};
const eventSeq = async (page: Page, name: string): Promise<number | null> =>
  (await record(page)).find((e) => e.kind === "student-event" && e.name === name)?.seq ?? null;
const shot = async (page: Page, name: string) => {
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
// The page's whole visible text, the deck and the frame's own words included: "[draft]" must be in none of it.
const noDraft = async (page: Page) => {
  expect(await page.locator("body").innerText()).not.toContain("[draft]");
  expect(await page.frameLocator(SIM).locator("body").innerText()).not.toContain("[draft]");
  expect(await page.locator('[data-wording="draft"]:visible').count()).toBe(0);
};
const refusals = (page: Page) =>
  page.evaluate(() => Object.keys((window as any).__hazbot).filter((k) => /Refused$/.test(k) && k !== "factsRefused"));

test.use({ viewport: { width: 1440, height: 900 } });

test("a1p3 with no switches: deck with its photo, question band, a run, a statement card in the dock, the notebook; no [draft]", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Plan 028, unit OG (named edit; was "...&page=a1p3&defaults=on"): `opening=0`, the explicit off value.
  // Plan 030 EA (named edit; was "...&defaults=on&opening=0"): intro is in evo's profile now (the owner's round-5 R5-merge),
  // and with it on a1p3 (an intro page) the ordinary statement card waits for the intro sequence (plan 030 BR2), so the
  // card this test reads in the dock does not come; `intro=0`, the explicit off value, keeps the test what it was. The
  // intro sequence on a1p3 is e2e/ie1-evo-intro.spec.ts's.
  await page.goto("/?sim=evolution-readiness&page=a1p3&defaults=on&opening=0&intro=0");
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const frame = erFrame(page);
  await frame.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: LOAD_MS });

  // 1. The deck er-a1, slide 1 the greenhouse photo alone; then its question card.
  const deck = page.getByTestId("context");
  await expect(deck).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => (window as any).__hazbot.context.status())).toMatchObject({ deckId: "er-a1", kind: "activity", step: 0, steps: 4 });
  const fig = page.locator('[data-slide="a1-1"] figure.context-picture');
  await expect(fig).toHaveAttribute("data-source", "open");
  await expect(fig.locator("img")).toHaveAttribute("src", "/context/evolution-readiness/i1-1-photo.jpg");
  await expect(fig.locator("img")).toHaveAttribute("alt", "A photo of a large greenhouse full of yellow flowers.");
  await noDraft(page);
  await shot(page, "01-a1p3-deck-photo");
  for (let i = 1; i < 4; i++) await page.getByTestId("context-next").click();
  await expect(page.getByTestId("context-question")).toBeVisible();
  await expect(page.getByTestId("context-question")).toContainText("What do plants need to live?");
  await noDraft(page);
  await shot(page, "02-a1p3-deck-question");
  await page.getByTestId("context-start").click();
  await expect(deck).toHaveCount(0);

  // 2. The question band and the notebook.
  await expect(page.getByTestId("central-question")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("central-question")).toContainText("What do plants need to live?");
  await expect(page.getByTestId("notebook")).toBeVisible({ timeout: 30_000 });
  await noDraft(page);
  await shot(page, "03-a1p3-band-notebook");

  // 3. A run: a seed in the top box, Play, Pause after the date passes 10 (as ec-notebook.spec.ts).
  await sim.locator('[data-testid="add-seeds"]').click();
  const canvas = sim.locator("#environment canvas").first();
  const box = (await canvas.boundingBox())!;
  const width = await frame.evaluate(() => (window as any).model.env.width as number);
  const s = box.width / width;
  await canvas.click({ position: { x: 320 * s, y: 82 * s } });
  await expect.poll(() => eventSeq(page, "OrganismsAdded"), { timeout: 30_000 }).not.toBeNull();
  await sim.locator('[data-testid="play"]').click();
  await expect.poll(() => eventSeq(page, "ModelStarted"), { timeout: 30_000 }).not.toBeNull();
  await expect.poll(() => frame.evaluate(() => (window as any).model.env.date as number), { timeout: 60_000 }).toBeGreaterThan(10);
  await sim.locator('[data-testid="pause"]').click();
  await expect.poll(() => eventSeq(page, "ModelStopped"), { timeout: 30_000 }).not.toBeNull();

  // 4. A statement card of a1p3, posed, in the claim dock, in the owner's words.
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).length, { timeout: 90_000, intervals: [500] }).toBeGreaterThan(0);
  const posed = (await record(page)).find((e) => e.kind === "statement" && e.response === null)!;
  const words = A1P3.find((r) => r.id === posed.statementId)?.words;
  expect(words).toBeDefined();
  const docked = page.locator('[data-testid="claim-dock"] > [data-testid="statement-card"]');
  await expect(docked).toBeVisible();
  await expect(docked.getByTestId("statement-card-text")).toHaveText(words!);
  await noDraft(page);
  await shot(page, "04-a1p3-statement-card");

  expect(await refusals(page)).toEqual([]);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a3p2 with no switches: slide a3-1 shows the collard-leaves photo with its approved alt text; no [draft]", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=evolution-readiness&page=a3p2&defaults=on");
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  await expect(page.getByTestId("context")).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => (window as any).__hazbot.context.status())).toMatchObject({ deckId: "er-a3", step: 0, steps: 4 });
  const fig = page.locator('[data-slide="a3-1"] figure.context-picture');
  await expect(fig).toHaveAttribute("data-source", "open");
  await expect(fig.locator("img")).toHaveCount(1);
  await expect(fig.locator("img")).toHaveAttribute("src", "/context/evolution-readiness/a3-1-photo.jpg");
  await expect(fig.locator("img")).toHaveAttribute("alt", "A photo of many green leaves of one kind of plant on a black background. The leaves have different sizes and shapes.");
  await expect.poll(() => fig.locator("img").evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBe(900);
  await noDraft(page);
  await shot(page, "05-a3p2-deck-a3-1-photo");
  await page.getByTestId("context-next").click();
  await noDraft(page);
  await shot(page, "06-a3p2-deck-a3-2-still");
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
