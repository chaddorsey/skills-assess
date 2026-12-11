// Plan 028, unit MEDIA: the Evolution Readiness opening clip in the running app (docs/completion/028-MEDIA.md). NOT part
// of any run (the name does not match `*.spec.ts`). From apps/activity, with a dev server on HAZBOT_PORT (default 5517)
// and public/sim/evolution-readiness present:
//   CAP_MATCH=er-media-shots.skip.ts npx playwright test --config=er-context-capture.config.ts
// Writes whole-window screenshots (1280x800, real Chrome, which plays H.264) into docs/completion/028-MEDIA-shots/ and
// prints MEDIA lines: the video's own state (error, duration, size) and the credits panel's text.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const OUT = join(process.cwd(), "../../docs/completion/028-MEDIA-shots");
const LOAD_MS = 120_000;

test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

const videoState = (page: Page) =>
  page.getByTestId("opening-video").evaluate((v: HTMLVideoElement) => ({
    error: v.error?.code ?? null, duration: v.duration, w: v.videoWidth, h: v.videoHeight, t: v.currentTime, paused: v.paused, ended: v.ended,
  }));

// The clip plays past `t` seconds (it autoplays muted); null if it never does.
async function playedPast(page: Page, t: number) {
  await expect.poll(async () => (await videoState(page)).t, { timeout: LOAD_MS }).toBeGreaterThan(t);
  return videoState(page);
}

test("evo a1p3, opening=modal: the clip plays with its captions, then the questions, then the credits", async ({ page }) => {
  await page.goto("/?sim=evolution-readiness&page=a1p3&opening=modal");
  await expect(page.getByTestId("opening")).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("opening-video")).toHaveAttribute("src", "/opening/evo-opening.mp4");
  for (const [t, name] of [[2.4, "clip-caption-1"], [7.4, "clip-caption-2"], [12.4, "clip-caption-3"]] as const) {
    const s = await playedPast(page, t);
    console.log(`MEDIA ${name}: ${JSON.stringify(s)}`);
    expect(s.error).toBeNull();
    await page.screenshot({ path: join(OUT, `a1p3-modal-${name}.png`) });
  }
  // The clip ends on its own and the questions come up.
  await expect(page.getByTestId("opening-questions")).toBeVisible({ timeout: 30_000 });
  console.log(`MEDIA ended: ${JSON.stringify(await videoState(page))}`);
  await page.screenshot({ path: join(OUT, "a1p3-modal-questions.png") });
  const credits = page.getByTestId("opening-credits");
  await credits.locator("summary").click();
  await expect(credits.locator("li")).toHaveCount(4);
  // Plan 028 SQ: evo's clip holds no DoD footage (contracts EVO_OPENING.dodFootage false), so no DoD line.
  await expect(credits).not.toContainText("Department of Defense");
  console.log(`MEDIA credits text: ${JSON.stringify(await credits.innerText())}`);
  console.log(`MEDIA credits links: ${JSON.stringify(await credits.locator("a").evaluateAll((as) => as.map((a) => [a.textContent, a.getAttribute("href")])))}`);
  await credits.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(OUT, "a1p3-modal-credits.png") });
});

test("evo a1p3, opening=modal with context=1&drafts=1: the clip, then deck er-a1 inside the opening (plan 028 SQ: was er-i1)", async ({ page }) => {
  await page.goto("/?sim=evolution-readiness&page=a1p3&opening=modal&context=1&drafts=1");
  await expect(page.getByTestId("opening")).toBeVisible({ timeout: LOAD_MS });
  const s = await playedPast(page, 2.4);
  console.log(`MEDIA deck-case clip: ${JSON.stringify(s)}`);
  expect(s.error).toBeNull();
  await page.screenshot({ path: join(OUT, "a1p3-modal-context-clip.png") });
  await expect(page.locator('[data-testid="context-slide"]').first()).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: join(OUT, "a1p3-modal-context-after-clip.png") });
});
