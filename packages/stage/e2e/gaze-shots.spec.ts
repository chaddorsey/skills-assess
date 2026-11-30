// Gaze: Hazbot's eyes slide together across the face toward what it looks at,
// and the head turns a little after them. Captures close-ups of the face at
// rest, at each extreme, and mid-transition, for a person to look at
// (docs/completion/gaze-shots/), and checks on the real GLB that both eyes
// carry the same offset and that the face returns to rest.
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const ASSETS = fileURLToPath(new URL("../../../assets/hazbot/", import.meta.url));
const OUT = fileURLToPath(new URL("../../../docs/completion/gaze-shots/", import.meta.url));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handle = any;

const W = 1100;
const H = 760;
const FOOT = { x: 550, y: 700 };
const PX = 560; // display height: the face fills a close-up

async function setup(page: Page): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  await page.route("**/hazbot.glb*", (r) => r.fulfill({ body: readFileSync(`${ASSETS}hazbot.glb`), contentType: "model/gltf-binary" }));
  await page.route("**/hazbot-clips.json*", (r) => r.fulfill({ body: readFileSync(`${ASSETS}clips.json`), contentType: "application/json" }));
  await page.setViewportSize({ width: W, height: H });
  await page.goto("/");
  await page.waitForFunction(() => (window as Handle).__stageTest !== undefined);
  await page.evaluate(
    async ([foot, px]) => {
      const t = (window as Handle).__stageTest;
      (await t.ready).character.dispose();
      const c = await t.Character.load(t.stage, { url: "/hazbot.glb", clipsUrl: "/hazbot-clips.json", pixelHeight: px, home: foot });
      // the page's frame loop is stopped and the stage stepped by hand at
      // 60 Hz, so every frame is the same however loaded the machine is;
      // scheduled blinks are pushed out of the way (one is played on purpose)
      t.stage.stop();
      c.blinkAt = 1e9;
      (window as Handle).__hz = c;
    },
    [FOOT, PX] as const,
  );
}

// Step the stage `seconds` at 60 Hz and render.
async function step(page: Page, seconds: number): Promise<void> {
  await page.evaluate((s) => {
    const t = (window as Handle).__stageTest;
    for (let i = 0; i < Math.round(s * 60); i++) t.stage.tick(1 / 60);
    t.stage.render();
  }, seconds);
}

// Eye and head state, read from the bones.
async function probe(page: Page) {
  return page.evaluate(() => {
    const c = (window as Handle).__hz;
    const off = (n: string) => {
      const b = c.bones[n];
      return b.position.clone().sub(b.userData.restPosition).toArray();
    };
    const q = c.bones.head.quaternion;
    return { L: off("eye_L") as number[], R: off("eye_R") as number[], head: [q.x, q.y, q.z, q.w] as number[] };
  });
}

let face: { x: number; y: number; width: number; height: number } | null = null;

async function shoot(page: Page, name: string): Promise<void> {
  if (!face) {
    // centred between the eyes at rest; fixed for every shot so they compare
    const mid = await page.evaluate(() => {
      const c = (window as Handle).__hz;
      const t = (window as Handle).__stageTest;
      const a = t.project(c.bones.eye_L);
      const b = t.project(c.bones.eye_R);
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    });
    // the whole head and helmet, with room for the head to turn
    face = { x: Math.round(mid.x - 0.36 * PX), y: Math.round(mid.y - 0.34 * PX), width: Math.round(0.72 * PX), height: Math.round(0.6 * PX) };
  }
  await page.screenshot({ path: `${OUT}${name}.png`, clip: face });
}

test("Hazbot's eyes slide together toward a gaze target and the head follows", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await setup(page);
  await step(page, 1);
  const rest = await probe(page);
  await shoot(page, "00-rest");

  const look = (x: number, y: number) =>
    page.evaluate(([px, py]) => (window as Handle).__hz.lookAt(px, py), [x, y] as const);
  const head = await page.evaluate(() => (window as Handle).__hz.headPoint());
  const far = { left: { x: 40, y: head.y }, right: { x: W - 40, y: head.y }, upLeft: { x: 80, y: 20 }, downRight: { x: W - 80, y: H - 20 } };

  // far left, with the transition caught on the way
  await look(far.left.x, far.left.y);
  await step(page, 1 / 20);
  await shoot(page, "01-left-0.05s");
  await step(page, 1 / 20);
  await shoot(page, "02-left-0.10s");
  await step(page, 0.15);
  await shoot(page, "03-left-0.25s");
  await step(page, 0.75);
  await shoot(page, "04-left");
  const left = await probe(page);

  // straight across to the far right
  await look(far.right.x, far.right.y);
  await step(page, 0.1);
  await shoot(page, "05-right-0.10s");
  await step(page, 0.9);
  await shoot(page, "06-right");
  const right = await probe(page);

  // blink composes over the held gaze
  await page.evaluate(() => void (window as Handle).__hz.play("blink"));
  await step(page, 0.1);
  await shoot(page, "07-right-mid-blink");
  await step(page, 0.4);

  await look(far.upLeft.x, far.upLeft.y);
  await step(page, 1);
  await shoot(page, "08-up-left");
  const upLeft = await probe(page);

  await look(far.downRight.x, far.downRight.y);
  await step(page, 1);
  await shoot(page, "09-down-right");
  const downRight = await probe(page);

  // and back to rest
  await page.evaluate(() => (window as Handle).__hz.clearGaze());
  await step(page, 0.1);
  await shoot(page, "10-clear-0.10s");
  await step(page, 1.4);
  await shoot(page, "11-rest-again");
  const back = await probe(page);

  console.log(JSON.stringify({ rest, left, right, upLeft, downRight, back }));
  for (const s of [left, right, upLeft, downRight]) {
    // one offset, carried by both eyes
    s.L.forEach((v, i) => expect(v).toBeCloseTo(s.R[i]!, 9));
    expect(Math.hypot(...s.L)).toBeGreaterThan(0);
  }
  // left and right are opposite slides
  const dot = left.L.reduce((a, v, i) => a + v * right.L[i]!, 0);
  expect(dot).toBeLessThan(0);
  // back at rest: no offset left on the eyes
  expect(Math.hypot(...back.L)).toBeLessThan(1e-4);
  expect(errors).toEqual([]);
});
