// Plan 019, unit AM2 (the owner, 2026-12-11, verbatim, plan 019 "The owner's answers on AM1": "find a picture for the
// risk word"; docs/completion/019-AM2.md): the ONE-OFF capture of the picture for flood's `risk-word` card. NOT part of
// any run: the file name does not match `*.spec.ts`. It follows plan 020 CX1's capture (e2e/cx1-capture.skip.ts) and
// plan 019 AM1's (e2e/am1-capture.skip.ts), and runs on CX1's configuration. From apps/activity, with a dev server on
// HAZBOT_PORT:
//   CAP_MATCH=am2-capture.skip.ts HAZBOT_PORT=5491 npx playwright test --config=cx1-capture.config.ts
// The card's approved words (row W9-risk, choice A) are "Risk. Homes beside a river, with a storm coming.", and the
// picture the module named for it was "a still of the simulation's own Silver City street map" (never downloaded). So:
// the real Flood Explorer (public/sim/flooding-model, the build the app embeds), loaded on its own with $AM2_PAGE's
// parameters from src/sims/flooding-model/pages.json (default a4p5, "Levees": the present-day Silver City street map),
// in a 1280x800 window. As a student would: the simulation's own Amount of Rain set to Heavy, then Start; the map is
// cut from the window as a JPEG (quality 80) before Start and at several moments after it ($AM2_AT_S seconds, default
// 1,2,4,8) into $AM2_OUT (default the scratchpad of the session; the chosen cut is then made the committed file by
// the ffmpeg command in public/resource-media/SOURCES.md). Nothing of ours is on the page.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "../../../tools/e2e/fixtures";

const OUT = process.env.AM2_OUT ?? join(process.cwd(), "am2-capture-out");
const PAGES = JSON.parse(readFileSync(join(process.cwd(), "src/sims/flooding-model/pages.json"), "utf8")) as { id: string; params: Record<string, string> }[];
const query = (p: Record<string, string>): string => Object.entries(p).map(([k, v]) => `${k}=${v}`).join("&");
// The simulation's map canvas below its 22 px top bar (CX1's MAP region).
const MAP = { x: 0, y: 22, width: 640, height: 698 };

test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

test("present street map, heavy rain chosen, then Start (a4p5 by default)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const params = PAGES.find((p) => p.id === (process.env.AM2_PAGE ?? "a4p5"))!.params;
  await page.goto(`/sim/flooding-model/index.html?${query(params)}`);
  await page.waitForFunction(() => !!(window as unknown as { sim?: unknown }).sim, null, { timeout: 120_000 });
  await page.waitForTimeout(12_000);
  await page.getByText("Heavy", { exact: true }).click();
  await page.waitForTimeout(1_500);
  await page.mouse.move(1270, 790);
  await page.screenshot({ path: join(OUT, "am2-risk-before-start.jpg"), clip: MAP, type: "jpeg", quality: 80 });
  await page.getByRole("button", { name: /Start/ }).click();
  await page.mouse.move(1270, 790);
  let waited = 0;
  for (const at of (process.env.AM2_AT_S ?? "1,2,4,8").split(",").map(Number)) {
    await page.waitForTimeout((at - waited) * 1000);
    waited = at;
    await page.screenshot({ path: join(OUT, `am2-risk-${at}s.jpg`), clip: MAP, type: "jpeg", quality: 80, timeout: 30_000 });
  }
});
