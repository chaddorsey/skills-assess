// Plan 028, unit OG (plan 028 section 10; docs/completion/028-OG.md): the opening by default, and Evolution Readiness's
// glosses shown in the page's own text. Every page here is opened with NO switch but `defaults=on` (the Playwright build
// has the profile off; `defaults=on` stands in for the student's build, as e2e/ec-defaults.spec.ts and defaults-on do).
// Each test is a fresh browser context, so a fresh record.
//
//  1-3. wildfire a2p3, flood a1p7, evo a1p3 (each family's first activity page): the opening is up at load, in the
//       modal, by default; the clip; "Go to the questions" (flood's and evo's: Next through the context deck's slides,
//       as with opening=modal&context=1 since plan 020 CX1), an answer typed, the deck's question card where there is
//       one, Start Exploring; then the page's normal first state (the notebook; the question band on flood and evo).
//       A reload of the same address: no opening and no deck (the record holds their dismissals).
//  4.   the explicit off value `opening=0` on each of the three: no opening; flood's and evo's deck goes up alone, as
//       before this unit.
//  5.   evo a6p2: a deck slide ("What is an ecosystem?") and the question band each show a gloss button on a glossed
//       term, and its box's text is the approved gloss; Escape closes the box and leaves the deck up.
//  6.   evo a4p3: after a run that ends (Play, then Reset), the "elephants-manatees" resource card, opened, shows the
//       gloss button on "common ancestor", with the approved words.
// Pictures to docs/completion/028-OG-shots/.
import type { Frame, Page } from "@playwright/test";
import { EVO_OPENING, FLOOD_OPENING, WILDFIRE_OPENING, type OpeningContent } from "@hazbot/contracts";
import { ER_VOCABULARY } from "../src/curricula/evolution-readiness/vocabulary";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/028-OG-shots/", import.meta.url);
const GLOSS = (id: string): string => ER_VOCABULARY.find((g) => g.id === id)!.text;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const kinds = async (page: Page): Promise<string[]> =>
  (await record(page)).filter((e) => e.kind === "opening" || e.kind === "context").map((e) => `${e.kind}:${e.phase}`);
const shot = async (page: Page, name: string) => {
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
async function boot(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record && !!(window as any).__hazbot?.bridge, null, { timeout: LOAD_MS });
}
// The page has settled: the bridge reports ready (the simulation answered), then three quiet seconds.
async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.() === true, null, { timeout: LOAD_MS, polling: 1000 });
  await page.waitForTimeout(3_000);
}

const FAMILIES: readonly (readonly [string, string, OpeningContent, boolean])[] = [
  ["wildfire", "/?sim=wildfire-model&page=a2p3&defaults=on", WILDFIRE_OPENING, false],
  ["flood", "/?sim=flooding-model&page=a1p7&defaults=on", FLOOD_OPENING, true],
  ["evo", "/?sim=evolution-readiness&page=a1p3&defaults=on", EVO_OPENING, true],
];

test.use({ viewport: { width: 1440, height: 900 } });

for (const [name, url, content, deck] of FAMILIES) {
  test(`${name} ${content.page}, no switch: the opening at first load, then the page; a second load shows nothing`, async ({ page, networkGuard }) => {
    test.setTimeout(2 * LOAD_MS);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await boot(page, url);
    const opening = page.getByTestId("opening");
    await expect(opening).toBeVisible({ timeout: LOAD_MS });
    expect(await opening.evaluate((d) => d.tagName === "DIALOG" && (d as HTMLDialogElement).open)).toBe(true);
    await expect(page.getByTestId("opening-video")).toHaveAttribute("src", content.clip.src);
    expect(await page.evaluate(() => (window as any).__hazbot.opening.status())).toMatchObject({ form: "modal", openingId: content.id, page: content.page, byDefault: true });
    await expect(page.getByTestId("opening-clip")).toBeVisible();
    await shot(page, `0${FAMILIES.findIndex(([n]) => n === name) + 1}-${name}-opening-clip`);

    // The clip, then (with a deck) the slides, then the questions; an answer; (with a deck) the question card.
    await page.getByTestId("opening-to-questions").click();
    const know = page.getByTestId("opening-answer-know");
    for (let i = 0; i < 8 && !(await know.isVisible()); i++) await page.getByTestId("context-next").click();
    await expect(know).toBeVisible();
    await know.fill("Something I know.");
    await know.blur();
    if (deck) {
      for (let i = 0; i < 4 && !(await page.getByTestId("context-question").isVisible()); i++) await page.getByTestId("context-next").click();
      await expect(page.getByTestId("context-question")).toBeVisible();
    }
    await page.getByTestId("opening-start").click();
    await expect(opening).toHaveCount(0);
    expect(await kinds(page)).toEqual(
      deck ? ["opening:shown", "context:shown", "opening:answer", "opening:dismissed", "context:dismissed"] : ["opening:shown", "opening:answer", "opening:dismissed"],
    );
    // The page's normal first state.
    await expect(page.getByTestId("notebook")).toBeVisible({ timeout: 60_000 });
    if (deck) await expect(page.getByTestId("central-question")).toBeVisible({ timeout: 60_000 });
    expect(await page.locator("dialog[open]").count()).toBe(0);

    // A second load of the same address: nothing of the opening, and no deck.
    await boot(page, url);
    await settled(page);
    expect(await page.getByTestId("opening").count()).toBe(0);
    expect(await page.getByTestId("context").count()).toBe(0);
    expect(await page.evaluate(() => (window as any).__hazbot.opening ?? null)).toBeNull();
    expect((await record(page)).filter((e) => e.kind === "opening" && e.phase === "shown")).toHaveLength(1);
    expect(errors).toEqual([]);
    expect(networkGuard.violations).toEqual([]);
  });
}

test("opening=0 on each family's first page: no opening; flood's and evo's deck alone, as before", async ({ page, networkGuard }) => {
  test.setTimeout(3 * LOAD_MS);
  for (const [name, url, , deck] of FAMILIES) {
    await page.context().clearCookies();
    await page.goto(`${url}&opening=0`, { waitUntil: "commit" });
    await page.evaluate(() => localStorage.clear());
    await boot(page, `${url}&opening=0`);
    if (deck) {
      await expect(page.getByTestId("context"), name).toBeVisible({ timeout: LOAD_MS });
      expect(await page.evaluate(() => (window as any).__hazbot.context.status().withClip), name).toBe(false);
    } else await settled(page);
    expect(await page.getByTestId("opening").count(), name).toBe(0);
    expect((await record(page)).filter((e) => e.kind === "opening"), name).toEqual([]);
    expect(await page.evaluate(() => (window as any).__hazbot.openingRefused ?? null), name).toBeNull();
  }
  expect(networkGuard.violations).toEqual([]);
});

test("evo a6p2, no switch: a deck slide and the question band show a gloss on a glossed term, with the approved words", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "/?sim=evolution-readiness&page=a6p2&defaults=on");
  await expect(page.getByTestId("context")).toBeVisible({ timeout: LOAD_MS });
  const slide = page.locator('[data-slide="a6-1"]');
  await expect(slide).toBeVisible();
  const term = slide.getByTestId("gloss-term").first();
  await expect(term).toHaveAttribute("data-gloss", "GL-E-ecosystem");
  await expect(term).toHaveAttribute("aria-expanded", "false");
  await term.click();
  const box = page.getByTestId("vocabulary-gloss");
  await expect(box).toBeVisible();
  await expect(box).toHaveText(GLOSS("GL-E-ecosystem"));
  await expect(box).toHaveAttribute("role", "note");
  await expect(term).toHaveAttribute("aria-expanded", "true");
  // The box is beside the word, not over it.
  const tb = (await term.boundingBox())!;
  const bb = (await box.boundingBox())!;
  expect(tb.x < bb.x + bb.width && bb.x < tb.x + tb.width && tb.y < bb.y + bb.height && bb.y < tb.y + tb.height).toBe(false);
  await shot(page, "04-evo-a6p2-deck-gloss-open");
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(page.getByTestId("context")).toBeVisible();
  await page.getByTestId("context-start").click();
  await expect(page.getByTestId("context")).toHaveCount(0);

  const band = page.getByTestId("cq-text");
  await expect(band).toBeVisible({ timeout: 60_000 });
  const bandTerms = band.getByTestId("gloss-term");
  await expect(bandTerms).toHaveCount(2);
  expect(await bandTerms.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.gloss))).toEqual(["GL-E-ecosystem", "GL-E-competition"]);
  await bandTerms.nth(1).click();
  await expect(box).toHaveText(GLOSS("GL-E-competition"));
  await shot(page, "05-evo-a6p2-band-gloss-open");
  await page.mouse.click(5, 450);
  await expect(box).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("evo a4p3, no switch: after a run, the elephants-manatees card shows a gloss on 'common ancestor', with the approved words", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "/?sim=evolution-readiness&page=a4p3&defaults=on");
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const frame: Frame = page.frames().find((x) => x.url().includes("/sim/evolution-readiness/index.html") && !x.url().includes("replayMode"))!;
  await frame.waitForFunction(() => Boolean((window as any).model?.env && (window as any).hazbotRun), null, { timeout: LOAD_MS });
  const events = async (n: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === n).length;
  await sim.locator('[data-testid="play"]').first().click();
  await expect.poll(() => events("ModelStarted"), { timeout: 30_000 }).toBe(1);
  await expect.poll(() => frame.evaluate(() => (window as any).hazbotRun.current().tick as number), { timeout: 120_000 }).toBeGreaterThan(3);
  await sim.locator('[data-testid="reset"]').first().click();
  await expect.poll(() => events("ModelReset"), { timeout: 30_000 }).toBeGreaterThan(0);
  const item = page.locator('[data-testid="resource-card"][data-card="elephants-manatees"]');
  await expect(item).toBeVisible({ timeout: 120_000 });
  await item.click();
  const view = page.getByTestId("resource-view");
  await expect(view).toBeVisible();
  const term = view.getByTestId("gloss-term");
  await expect(term).toHaveCount(1);
  await expect(term).toHaveAttribute("data-gloss", "GL-E-common-ancestor");
  await term.click();
  const box = page.getByTestId("vocabulary-gloss");
  await expect(box).toBeVisible();
  await expect(box).toHaveText(GLOSS("GL-E-common-ancestor"));
  await shot(page, "06-evo-a4p3-card-gloss-open");
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
