// Plan 019, unit AM1 (the plan's amendment "(the owner, 2026-12-11): the "About this model" modals"; the owner,
// verbatim: "Also, the About this model modals can be smaller but they need images."; docs/completion/019-AM1.md):
// the ONE-OFF capture of the wildfire model's own picture for wildfire's "About this model" note. NOT part of any run:
// the file name does not match `*.spec.ts`. It follows plan 020 CX1's capture (e2e/cx1-capture.skip.ts) and runs on
// CX1's configuration. From apps/activity, with a dev server on HAZBOT_PORT:
//   CAP_MATCH=am1-capture.skip.ts HAZBOT_PORT=5461 npx playwright test --config=cx1-capture.config.ts
// The real Wildfire Explorer (public/sim/wildfire-model, the build the app embeds), loaded on its own with one page's
// parameters from src/rungs/rungs.json ($AM1_PAGE, default a2p5, "The lay of the land": the mountain preset), in a
// 1280x800 window. As a student would: the simulation's own Spark button, one press on the land ($AM1_SPARK, default
// 640,560: low on the mountain, above the river), Start; then the land is cut from the window as a JPEG (quality 80)
// at several moments ($AM1_AT_S seconds after Start, default 4,8,14,22,32) into $AM1_OUT (default
// public/resource-media/wildfire). Nothing of ours is on the page. Run once on 2026-12-11 with the defaults; the 14 s
// cut (the burned ground black, its red edge spreading up the slope) became wildfire/model-fire-spreading.jpg by
// `ffmpeg -i am1-wildfire-14s.jpg -vf "crop=980:490:0:40,scale=800:-2" -q:v 3` (public/resource-media/SOURCES.md);
// the other cuts were not kept. (A first try on a2p4, shrub on plains with no wind, burned out as a small black spot
// within 20 s: too little to show a fire spreading.)
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "../../../tools/e2e/fixtures";

const OUT = process.env.AM1_OUT ?? join(process.cwd(), "public/resource-media/wildfire");
const RUNGS = JSON.parse(readFileSync(join(process.cwd(), "src/rungs/rungs.json"), "utf8")) as { id: string; params: Record<string, string> }[];
// The land in a 1280x800 window (measured on a2p4's loaded page: the terrain's corners at about x160 to x1120 and y165
// to y680; the same region holds a2p5's mountain).
const MAP = { x: 150, y: 160, width: 980, height: 530 };
const query = (p: Record<string, string>): string => Object.entries(p).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");

test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

test("wildfire model from above, a fire spreading (a2p5 by default: one spark, Start)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const params = RUNGS.find((r) => r.id === (process.env.AM1_PAGE ?? "a2p5"))!.params;
  await page.goto(`/sim/wildfire-model/index.html?${query(params)}`);
  await page.waitForFunction(() => !!(window as unknown as { sim?: unknown }).sim, null, { timeout: 120_000 });
  await page.waitForTimeout(8_000);
  await page.locator('[data-testid="spark-button"]').click({ timeout: 20_000 });
  await page.waitForTimeout(500);
  const [sx, sy] = (process.env.AM1_SPARK ?? "640,560").split(",").map(Number);
  await page.mouse.move(sx!, sy!, { steps: 5 });
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(1_000);
  await page.locator('[data-testid="start-button"]').click({ timeout: 20_000 });
  await page.mouse.move(640, 790);
  // Several moments of the spreading fire (seconds after Start, $AM1_AT_S); SOURCES.md names the one committed, which
  // was renamed to wildfire/model-fire-spreading.jpg by hand.
  let waited = 0;
  for (const at of (process.env.AM1_AT_S ?? "4,8,14,22,32").split(",").map(Number)) {
    await page.waitForTimeout((at - waited) * 1000);
    waited = at;
    await page.screenshot({ path: join(OUT, `am1-wildfire-${at}s.jpg`), clip: MAP, type: "jpeg", quality: 80, timeout: 30_000 });
  }
});
