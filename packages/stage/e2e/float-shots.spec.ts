// Unit E2: captures Hazbot mid-float and mid-walk on the stage test page, for
// a person to look at (docs/completion/E2-shots/). It asserts only that the
// character was where it should be when each frame was taken.
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "../../../tools/e2e/fixtures";

const ASSETS = fileURLToPath(new URL("../../../assets/hazbot/", import.meta.url));
const OUT = fileURLToPath(new URL("../../../docs/completion/E2-shots/", import.meta.url));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handle = any;

test("mid-float and mid-walk frames of Hazbot", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  await page.route("**/hazbot.glb*", (r) => r.fulfill({ body: readFileSync(`${ASSETS}hazbot.glb`), contentType: "model/gltf-binary" }));
  await page.route("**/hazbot-clips.json*", (r) => r.fulfill({ body: readFileSync(`${ASSETS}clips.json`), contentType: "application/json" }));
  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto("/");
  await page.waitForFunction(() => (window as Handle).__stageTest !== undefined);
  await page.evaluate(async () => {
    const t = (window as Handle).__stageTest;
    const old = (await t.ready).character;
    old.dispose();
    const c = await t.Character.load(t.stage, { url: "/hazbot.glb", clipsUrl: "/hazbot-clips.json", pixelHeight: 220, home: { x: 100, y: 600 } });
    (window as Handle).__hz = c;
  });

  // A frame `fraction` of the way from a to b. The page's own frame loop is
  // stopped and the stage stepped by hand at 60 Hz, so the frame is the same
  // however loaded the machine is.
  const shoot = async (name: string, from: [number, number], to: [number, number], gait: "float" | "walk", fraction: number) => {
    const sizes = await page.evaluate(([f, t, g, frac]) => {
      const h = (window as Handle).__stageTest;
      const c = (window as Handle).__hz;
      h.stage.stop();
      c.setPosition(f![0], f![1]);
      void c.moveTo(t![0], t![1], { gait: g, pixelsPerSecond: 260 });
      const want = Math.abs(t![0] - f![0]) * (frac as number);
      for (let i = 0; i < 2000 && Math.abs(c.footPoint().x - f![0]) < want; i++) h.stage.tick(1 / 60);
      h.stage.render();
      return { travel: c.actions.travel.isRunning(), lean: c.model.rotation.z, lift: c.model.position.y };
    }, [from, to, gait, fraction] as const);
    const foot = await page.evaluate(() => (window as Handle).__hz.footPoint());
    const clip = { x: Math.max(0, foot.x - 180), y: Math.max(0, foot.y - 300), width: 360, height: 340 };
    await page.screenshot({ path: `${OUT}${name}.png`, clip });
    console.log(name, JSON.stringify({ foot, ...sizes }));
    await page.evaluate(() => (window as Handle).__hz.stop());
    return sizes;
  };

  const a = await shoot("float-rightward", [200, 600], [900, 600], "float", 0.5);
  const b = await shoot("float-leftward", [900, 560], [200, 560], "float", 0.5);
  const c = await shoot("walk-rightward", [200, 600], [900, 600], "walk", 0.5);
  const d = await shoot("walk-leftward", [900, 560], [200, 560], "walk", 0.5);
  expect([a.travel, b.travel, c.travel, d.travel]).toEqual([false, false, true, true]);
});
