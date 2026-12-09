// Plan 022, unit ER1 (K5, K7): every Evolution Readiness incarnation boots in our shell, at
// /sim/evolution-readiness/index.html?model=<id>&seed=7, and runs when Play is pressed.
//
// For each of the 24 ids (apps/activity/src/sims/evolution-readiness/incarnations.json):
// `window.model.env` is defined; one canvas inside #environment has width > 0; no
// `.message-box` says "There was an error in the model"; after one press of
// `[data-testid="play"]`, `model.env.date` is above 0 (and above its value before the press)
// within 10 s; no response under /sim/evolution-readiness/ has status >= 400; the network
// guard's violations are empty.
//
// Four models hold `env.date` at 0 on every step until the student has done one thing, by
// upstream's design (plan 022 K13: retained). The spec does that one thing first, as a student
// would, and then measures Play the same way (date above its value before the press):
//   three-sunlight              plant one seed: the add button, then a click inside the top
//                               flowerbox (models/three-sunlight.coffee: "don't start counting
//                               days until a seed is planted")
//   dam-plants, dam-plants-rabbits    press "Build Dam" ("time doesn't pass until the dam is built")
//   dam-plants-rabbits-reverse  press "Remove the Dam" (the same gate, `damRemoved`)
// docs/completion/022-ER1.md records the source lines.
//
// Screenshots: with HAZBOT_ER_SHOTS=<dir> (absolute, or relative to the repository root), one
// page screenshot per incarnation, <dir>/<id>.png, taken when the model has run SHOT_STEPS steps
// past the press of Play (or has stopped itself). ER1 wrote docs/completion/022-ER1-shots/; later
// units run this file UNEDITED with their own directory (plan 022 section 7.5). Nothing here
// depends on upstream's stylesheet or images: selectors are our data-testid, the page's own ids
// and the library's own toolbar classes.
//
// The student presses only; Hazbot is not on this page. Every wait is on a condition.
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Page, Response } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const MANIFEST = fileURLToPath(new URL("../src/sims/evolution-readiness/incarnations.json", import.meta.url));
const IDS: string[] = JSON.parse(readFileSync(MANIFEST, "utf8")).incarnations.map((i: { id: string }) => i.id);
const SHOTS = process.env.HAZBOT_ER_SHOTS ? path.resolve(REPO, process.env.HAZBOT_ER_SHOTS) : null;
const SEED = 7;
const SHOT_STEPS = 50;
const BOOT_MS = 60_000;

// What a student must do before time passes in the four models that wait for it.
const BEFORE_PLAY: Record<string, (page: Page) => Promise<void>> = {
  "three-sunlight": async (page) => {
    // The library's add button is the toolbar button holding the seed-packet picture.
    await page.locator("#environment .toolbar .button").filter({ has: page.locator(":scope > img") }).first().click();
    // Inside the top flowerbox (sunlight-3-flowerboxes: barriers leave x 95..545, y 65..130 open).
    await page.locator("#environment canvas").first().click({ position: { x: 320, y: 97 } });
    await expect.poll(() => page.evaluate(() => (window as any).model.env.agents.length), { message: "the seed was planted" }).toBe(1);
  },
  "dam-plants": (page) => page.locator('[data-testid="build-button"]').click(),
  "dam-plants-rabbits": (page) => page.locator('[data-testid="build-button"]').click(),
  "dam-plants-rabbits-reverse": (page) => page.locator('[data-testid="remove-button"]').click(),
};

const date = (page: Page): Promise<number> => page.evaluate(() => (window as any).model.env.date);

const errorBoxes = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll(".message-box")].map((m) => m.textContent ?? "").filter((t) => t.includes("There was an error in the model")),
  );

test.describe("every Evolution Readiness incarnation boots in our shell and runs on Play", () => {
  test("the manifest has 24 incarnations", () => {
    expect(IDS).toHaveLength(24);
  });

  for (const id of IDS) {
    test(`${id} boots and runs`, async ({ page, networkGuard }) => {
      const bad: string[] = [];
      page.on("response", (r: Response) => {
        if (new URL(r.url()).pathname.startsWith("/sim/evolution-readiness/") && r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
      });

      await page.goto(`/sim/evolution-readiness/index.html?model=${id}&seed=${SEED}`);
      await page.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: BOOT_MS });
      expect(await page.evaluate(() => typeof (window as any).model.env), "window.model.env is defined").toBe("object");

      const canvases = page.locator("#environment canvas");
      await expect(canvases, "one canvas inside #environment").toHaveCount(1, { timeout: BOOT_MS });
      expect(await canvases.evaluate((c) => (c as HTMLCanvasElement).width), "canvas width").toBeGreaterThan(0);

      const play = page.locator('[data-testid="play"]');
      await expect(play, "the play button").toBeVisible({ timeout: BOOT_MS });
      expect(await errorBoxes(page), "no error message before Play").toEqual([]);

      const before = BEFORE_PLAY[id];
      if (before) await before(page);
      const d0 = await date(page);
      await play.click();
      await expect
        .poll(() => date(page), { timeout: 10_000, intervals: [100, 250], message: `model.env.date above ${d0} and 0 after Play` })
        .toBeGreaterThan(Math.max(0, d0));

      if (SHOTS) {
        await expect
          .poll(
            () => page.evaluate((n) => { const e = (window as any).model.env; return e.date >= n || !e._isRunning; }, d0 + SHOT_STEPS),
            { timeout: 60_000, intervals: [100, 250], message: `${SHOT_STEPS} steps after Play, or the model stopped itself` },
          )
          .toBe(true);
        mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: path.join(SHOTS, `${id}.png`) });
      }

      expect(await errorBoxes(page), "no error message after Play").toEqual([]);
      expect(bad, "responses under /sim/evolution-readiness/ with status >= 400").toEqual([]);
      expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
    });
  }
});
