// 2026-12-10 (patch 0004-rabbit-arrow-move.patch, at the owner's word): in the two steered rabbit models an arrow press
// during a run moves the rabbit and raises no error box. Before the patch the handler called the library's move() with
// no speed, the library threw "invalid speed", and its error box covered the controls (seen on a6p1).
//
// The frame is loaded in the minimal host page er-seeded.spec.ts uses (the reason is in that file's header).
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const HOST_PATH = "/__er-rabbit-arrows-host.html";
const HOST_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>er-rabbit-arrows host</title></head>
<body style="margin:0"><iframe id="sim" style="border:0;width:100vw;height:100vh;display:block"></iframe>
<script>
var frame = document.getElementById("sim");
window.addEventListener("message", function (e) {
  if (e.source !== frame.contentWindow) return;
  var d = e.data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (x) { return; } }
  if (d && d.type === "hello") frame.contentWindow.postMessage({ type: "hello" }, "*");
});
frame.src = new URLSearchParams(location.search).get("src");
</script></body></html>`;
const BOOT_MS = 120_000;

async function open(page: Page, model: string): Promise<Frame> {
  await page.route(`**${HOST_PATH}*`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: HOST_HTML }));
  const src = `/sim/evolution-readiness/index.html?model=${model}&seed=7`;
  await page.goto(`${HOST_PATH}?src=${encodeURIComponent(src)}`);
  await expect.poll(() => page.frames().some((f) => f.url().includes(src)), { timeout: BOOT_MS }).toBe(true);
  const frame = page.frames().find((f) => f.url().includes(src))!;
  await frame.waitForFunction(() => Boolean((window as any).model?.env && (window as any).model?.rabbit && (window as any).hazbotRun && document.querySelector('[data-testid="play"]')), null, { timeout: BOOT_MS });
  return frame;
}
const rabbitAt = (f: Frame): Promise<{ x: number; y: number }> => f.evaluate(() => (window as any).model.rabbit.getLocation());
const tick = (f: Frame): Promise<number> => f.evaluate(() => (window as any).hazbotRun.current().tick);

for (const model of ["rabbit-controllable", "rabbit-controllable-multi"]) {
  test(`${model}: each arrow press during a run moves the rabbit 20 its way; no error box`, async ({ page }) => {
    test.setTimeout(BOOT_MS + 120_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const f = await open(page, model);
    await f.locator('[data-testid="play"]').click();
    await expect.poll(() => tick(f), { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
    for (const [id, dx, dy] of [["right", 20, 0], ["down", 0, 20], ["left", -20, 0], ["up", 0, -20]] as const) {
      // Hold the model between two ticks for the press, so the rabbit's own step does not move it meanwhile.
      const before = await f.evaluate(() => { const w = window as any; w.model.env.stop(); return w.model.rabbit.getLocation(); });
      await f.evaluate(() => (window as any).model.env.start());
      await f.locator(`[data-testid="${id}"]`).click();
      const after = await rabbitAt(f);
      expect(await f.locator(".message-box").count(), `${id}: no message box`).toBe(0);
      expect(Math.hypot(after.x - before.x, after.y - before.y), `${id}: the rabbit moved`).toBeGreaterThan(5);
      expect(Math.sign(Math.round(after.x - before.x)) === Math.sign(dx) || dx === 0, `${id}: x direction`).toBe(true);
      expect(Math.sign(Math.round(after.y - before.y)) === Math.sign(dy) || dy === 0, `${id}: y direction`).toBe(true);
    }
    expect(errors.filter((e) => /invalid speed/.test(e))).toEqual([]);
    expect(await f.locator(".message-box").count()).toBe(0);
  });
}
