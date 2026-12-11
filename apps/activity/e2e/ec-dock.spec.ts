// Plan 028, unit FX, fix 4 (the owner's D-dock-overlap = yes, 2026-12-10; docs/completion/028-FX.md): the claim dock on
// Evolution Readiness pages keeps off the simulation's content. Before the fix (docs/completion/028-BR.md, "Claim dock")
// the docked card sat at the top of the simulation's slot, right of the notebook, and covered the start of the page-title
// strip and the top box's sun marker: evo's shell centres its frame (`.er-frame`) in the slot with margins.
//
// For each of a1p1, a4p1, a6p1 and a10p1, at 1440x900 and at 1280x800, the student (a fresh record) opens the page with
// the EC9 review switches plus notebook=1, presses Play, waits until the model's date has moved on by 2 and presses Pause
// (and, if no card has come 45 s later, makes one more such run). The
// situations row R-er-card poses a statement of the page and the card goes into the claim dock. The spec then reads the
// dock's box, the shell frame's box and its title strip's box (in the page's coordinates) and requires: the dock never
// meets the title strip; at 1440x900 it does not meet the frame at all; where it meets the frame (only at 1280x800, where
// the window leaves no room beside or below the frame on some pages) its top is below the frame's middle; and it is
// wholly inside the window. Each test logs its geometry ("ec-dock <page> <size> clear|over-lower-half {...}"). Pictures to docs/completion/028-FX-shots/ (ec-dock-<page>-<width>.png).
// Waits are on conditions; the spec reads the record and the page's boxes and calls no handle.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-FX-shots/", import.meta.url);
const SWITCHES = "&drafts=1&question=1&starters=1&glosses=1&claims=1&statements=1&facts=1&tiers=1&situations=1&notebook=1&attach=1";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const erFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("Evolution Readiness frame not found");
  return f;
};

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  for (const p of ["a1p1", "a4p1", "a6p1", "a10p1"]) {
    test(`${p} at ${vp.width}x${vp.height}: the docked card keeps off the simulation's frame`, async ({ page, networkGuard }) => {
      test.setTimeout(LOAD_MS + 180_000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.setViewportSize(vp);
      await page.goto(`/?sim=evolution-readiness&page=${p}${SWITCHES}`);
      const sim = page.frameLocator(SIM);
      await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
      const frame = erFrame(page);
      await frame.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: LOAD_MS });
      await expect(page.getByTestId("notebook")).toBeVisible({ timeout: 30_000 });

      // A run: Play, then Pause once the model's date has moved on.
      const count = async (name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
      const playPause = async () => {
        const started = await count("ModelStarted");
        const stopped = await count("ModelStopped");
        await sim.locator('[data-testid="play"]').click();
        await expect.poll(() => count("ModelStarted"), { timeout: 30_000 }).toBe(started + 1);
        const from = await frame.evaluate(() => (window as any).model.env.date as number);
        await expect.poll(() => frame.evaluate(() => (window as any).model.env.date as number), { timeout: 60_000 }).toBeGreaterThan(from + 2);
        await sim.locator('[data-testid="pause"]').click();
        await expect.poll(() => count("ModelStopped"), { timeout: 30_000 }).toBe(stopped + 1);
      };
      await playPause();
      const docked = page.locator('[data-testid="claim-dock"] > [data-testid="statement-card"]');
      // A run sometimes raises no card (seen in two of eight tests on one run, 2026-12-10, cause not found; see
      // docs/completion/028-FX.md): the student then makes a second run, which this spec allows; it is about placement.
      if (!(await docked.isVisible())) {
        const posed = await expect(docked).toBeVisible({ timeout: 45_000 }).then(() => true, () => false);
        if (!posed) {
          console.log(`ec-dock ${p} ${vp.width}x${vp.height} no card after run 1; last entries ${JSON.stringify((await record(page)).slice(-12).map((x) => ({ seq: x.seq, kind: x.kind, name: x.name, decision: x.decision, reason: x.reason, statementId: x.statementId })))}`);
          await playPause();
        }
      }
      // R-er-card waits for 20 s of quiet after the student's last act (flood's scheduler parameters), then poses.
      await expect(docked)
        .toBeVisible({ timeout: 90_000 })
        .catch(async (e) => {
          const tail = (await record(page)).slice(-12).map((x) => ({ seq: x.seq, kind: x.kind, name: x.name, decision: x.decision, reason: x.reason, statementId: x.statementId }));
          throw new Error(`${String(e)}\nlast entries: ${JSON.stringify(tail)}\nerrors: ${JSON.stringify(errors)}`);
        });
      // The sparkles' burst is over and the placement has settled.
      await page.waitForTimeout(3_000);
      await page.mouse.move(2, 2);
      await page.screenshot({ path: new URL(`ec-dock-${p}-${vp.width}.png`, SHOTS).pathname });

      const g = await page.evaluate(() => {
        const iframe = document.querySelector('[data-testid="sim-frame"]') as HTMLIFrameElement;
        const f = iframe.getBoundingClientRect();
        const c = iframe.contentDocument!.querySelector(".er-frame")!.getBoundingClientRect();
        const h = iframe.contentDocument!.querySelector(".er-header")!.getBoundingClientRect();
        const d = document.querySelector('[data-testid="claim-dock"]')!.getBoundingClientRect();
        return {
          content: { left: f.left + c.left, top: f.top + c.top, right: f.left + c.right, bottom: f.top + c.bottom },
          header: { left: f.left + h.left, top: f.top + h.top, right: f.left + h.right, bottom: f.top + h.bottom },
          dock: { left: d.left, top: d.top, right: d.right, bottom: d.bottom },
          viewport: { width: innerWidth, height: innerHeight },
        };
      });
      type Box = { left: number; top: number; right: number; bottom: number };
      const meets = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      // Where the window leaves room beside or below the frame, the card is off the frame; where it does not (measured at
      // 1280x800 on a1p1, a4p1, a10p1), it is over the frame's lower half. Never over the title strip.
      const onFrame = meets(g.dock, g.content);
      console.log(`ec-dock ${p} ${vp.width}x${vp.height} ${onFrame ? "over-lower-half" : "clear"} ${JSON.stringify(g)}`);
      expect(meets(g.dock, g.header), JSON.stringify(g)).toBe(false);
      if (onFrame) expect(g.dock.top, JSON.stringify(g)).toBeGreaterThan((g.content.top + g.content.bottom) / 2);
      if (vp.width === 1440) expect(onFrame, JSON.stringify(g)).toBe(false);
      expect(g.dock.left).toBeGreaterThanOrEqual(0);
      expect(g.dock.right).toBeLessThanOrEqual(g.viewport.width);
      expect(g.dock.bottom).toBeLessThanOrEqual(g.viewport.height);
      expect(errors).toEqual([]);
      expect(networkGuard.violations).toEqual([]);
    });
  }
}
