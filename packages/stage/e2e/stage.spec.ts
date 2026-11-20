// End-to-end checks of the stage on the bare test page (plan Unit 4).
import { NodeIO } from "@gltf-transform/core";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const PLACEHOLDER = fileURLToPath(new URL("../public/placeholder.glb", import.meta.url));

// The page's debug handle, loosely typed: it crosses the evaluate boundary.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handle = any;

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await page.waitForFunction(() => (window as Handle).__stageTest !== undefined);
  await page.evaluate(() => (window as Handle).__stageTest.ready);
  return errors;
}

test("moveTo leaves the foot point within 2 px of the target after a viewport resize", async ({ page }) => {
  const errors = await open(page);
  await page.setViewportSize({ width: 900, height: 640 });
  await page.waitForFunction(() => (window as Handle).__stageTest.stage.width === 900);

  const result = await page.evaluate(async () => {
    const t = (window as Handle).__stageTest;
    const { character } = await t.ready;
    const arrived = await character.moveTo(700, 500);
    const rect = t.stage.canvas.getBoundingClientRect();
    return {
      arrived,
      canvas: { w: rect.width, h: rect.height },
      // projected through the camera, independently of screenFromWorld
      foot: t.project(character.root),
      model: t.project(character.model),
      api: character.footPoint(),
      bobPx: 0.05 / 3.7 * character.pixelHeight,
    };
  });
  console.log("after resize to 900x640, moveTo(700,500):", JSON.stringify(result));
  expect(result.arrived).toBe(true);
  expect(result.canvas).toEqual({ w: 900, h: 640 });
  expect(Math.abs(result.foot.x - 700)).toBeLessThanOrEqual(2);
  expect(Math.abs(result.foot.y - 500)).toBeLessThanOrEqual(2);
  expect(Math.abs(result.api.x - 700)).toBeLessThanOrEqual(2);
  expect(Math.abs(result.api.y - 500)).toBeLessThanOrEqual(2);
  // the GLB origin itself is the foot point displaced only by Dot's ambient bob
  expect(Math.abs(result.model.x - 700)).toBeLessThanOrEqual(2);
  expect(Math.abs(result.model.y - 500)).toBeLessThanOrEqual(2 + result.bobPx);
  expect(errors).toEqual([]);
});

test("a click on the page under the canvas reaches the element beneath", async ({ page }) => {
  const errors = await open(page);
  // park the character over the button so its body covers it
  await page.evaluate(async () => {
    const { character } = await (window as Handle).__stageTest.ready;
    await character.moveTo(640, 440, { pixelsPerSecond: 2000 });
  });
  const probe = await page.evaluate(() => {
    const t = (window as Handle).__stageTest;
    const hit = document.elementFromPoint(640, 390);
    return { hitId: hit?.id ?? null, pointerEvents: getComputedStyle(t.stage.canvas).pointerEvents, position: getComputedStyle(t.stage.canvas).position };
  });
  expect(probe).toEqual({ hitId: "under", pointerEvents: "none", position: "fixed" });
  await page.mouse.click(640, 390);
  await expect(page.getByTestId("clicks")).toHaveText("1");
  expect(errors).toEqual([]);
});

test("forced WebGL context loss reports degraded, does not throw, and restoration recovers", async ({ page }) => {
  const errors = await open(page);
  const lost = await page.evaluate(async () => {
    const t = (window as Handle).__stageTest;
    const { character } = await t.ready;
    const ext = t.stage.renderer.getContext().getExtension("WEBGL_lose_context");
    (window as Handle).__ext = ext;
    ext.loseContext();
    await new Promise((r) => setTimeout(r, 300));
    // the stage keeps ticking while degraded: a move still completes
    const arrived = await character.moveTo(300, 300, { pixelsPerSecond: 2000 });
    return { degraded: t.stage.degraded, reason: t.stage.degradedReason, arrived, events: [...t.degradedEvents] };
  });
  expect(lost).toEqual({ degraded: true, reason: "context-lost", arrived: true, events: [{ degraded: true, reason: "context-lost" }] });

  await page.evaluate(() => (window as Handle).__ext.restoreContext());
  await page.waitForFunction(() => (window as Handle).__stageTest.stage.degraded === false);
  const events = await page.evaluate(() => (window as Handle).__stageTest.degradedEvents);
  expect(events).toEqual([
    { degraded: true, reason: "context-lost" },
    { degraded: false, reason: null },
  ]);

  // failure to create a context at all: degraded, no throw
  const noGl = await page.evaluate(() => {
    const t = (window as Handle).__stageTest;
    const canvas = document.createElement("canvas");
    canvas.getContext = (() => null) as Handle;
    const s = new t.Stage({ canvas });
    s.render();
    const out = { degraded: s.degraded, reason: s.degradedReason, renderer: s.renderer };
    s.dispose();
    return out;
  });
  expect(noGl).toEqual({ degraded: true, reason: "no-webgl", renderer: null });
  expect(errors).toEqual([]);
});

test("Character.load rejects a GLB missing a required clip, naming the clip", async ({ page }) => {
  // the placeholder with its `celebrate` animation removed
  const doc = await new NodeIO().readBinary(new Uint8Array(readFileSync(PLACEHOLDER)));
  const celebrate = doc.getRoot().listAnimations().find((a) => a.getName() === "celebrate");
  expect(celebrate).toBeDefined();
  celebrate!.dispose();
  const bytes = Buffer.from(await new NodeIO().writeBinary(doc));
  await page.route("**/missing-clip.glb*", (route) => route.fulfill({ body: bytes, contentType: "model/gltf-binary" }));

  const errors = await open(page);
  const result = await page.evaluate(async () => {
    const t = (window as Handle).__stageTest;
    const before = t.stage.scene.children.length;
    try {
      await t.Character.load(t.stage, { url: "/missing-clip.glb", clipsUrl: t.ASSETS.clipsUrl });
      return { rejected: false, message: "", name: "", added: t.stage.scene.children.length - before };
    } catch (e) {
      return { rejected: true, message: (e as Error).message, name: (e as Error).name, added: t.stage.scene.children.length - before };
    }
  });
  console.log("rejection:", result.message);
  expect(result.rejected).toBe(true);
  expect(result.name).toBe("RigContractError");
  expect(result.message).toContain('required clip "celebrate" is missing');
  expect(result.added).toBe(0);
  expect(errors).toEqual([]);
});

test("a second character shares the stage and moves independently (R12)", async ({ page }) => {
  const errors = await open(page);
  const r = await page.evaluate(async () => {
    const t = (window as Handle).__stageTest;
    const { character: a } = await t.ready;
    await a.moveTo(300, 600, { pixelsPerSecond: 2000 });
    const b = await t.Character.load(t.stage, { ...t.ASSETS, pixelHeight: 100, home: { x: 1000, y: 300 } });
    await b.moveTo(900, 650, { pixelsPerSecond: 2000 });
    const out = { a: t.project(a.root), b: t.project(b.root), distinct: a.root !== b.root };
    b.dispose();
    return out;
  });
  expect(r.distinct).toBe(true);
  expect(Math.hypot(r.a.x - 300, r.a.y - 600)).toBeLessThanOrEqual(2);
  expect(Math.hypot(r.b.x - 900, r.b.y - 650)).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test("a float plays no travel-clip track and leans and bobs; a walk plays the travel clip; both land within 2 px (Unit E2)", async ({ page }) => {
  const errors = await open(page);
  await page.setViewportSize({ width: 900, height: 640 });
  await page.waitForFunction(() => (window as Handle).__stageTest.stage.width === 900);
  const r = await page.evaluate(async () => {
    const t = (window as Handle).__stageTest;
    const { character } = await t.ready;
    const sample = async (move: Promise<boolean>) => {
      let done = false;
      void move.then(() => (done = true));
      const out = { travel: false, lean: 0, lift: 0 };
      while (!done) {
        await new Promise((res) => requestAnimationFrame(res));
        out.travel ||= character.actions.travel.isRunning();
        out.lean = Math.max(out.lean, Math.abs(character.model.rotation.z));
        out.lift = Math.max(out.lift, character.model.position.y);
      }
      return out;
    };
    const floated = await sample(character.moveTo(700, 500));
    const floatFoot = character.footPoint();
    const walked = await sample(character.moveTo(200, 300, { gait: "walk", pixelsPerSecond: 900 }));
    const walkFoot = character.footPoint();
    // the walk's own limb cycle takes its fade-out after arrival; a float begun
    // from rest has none of it playing
    while (character.actions.travel.isRunning()) await new Promise((res) => requestAnimationFrame(res));
    const homed = await sample(character.goHome());
    return { floated, floatFoot, walked, walkFoot, homed, homeFoot: character.footPoint(), home: character.home };
  });
  console.log("float/walk:", JSON.stringify(r));
  expect(r.floated.travel).toBe(false);
  expect(r.floated.lean).toBeGreaterThan(0.05);
  expect(r.floated.lift).toBeGreaterThan(0);
  expect(Math.hypot(r.floatFoot.x - 700, r.floatFoot.y - 500)).toBeLessThanOrEqual(2);
  expect(r.walked.travel).toBe(true);
  expect(r.walked.lean).toBeLessThan(0.01);
  expect(Math.hypot(r.walkFoot.x - 200, r.walkFoot.y - 300)).toBeLessThanOrEqual(2);
  expect(r.homed.travel).toBe(false);
  expect(Math.hypot(r.homeFoot.x - r.home.x, r.homeFoot.y - r.home.y)).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test("a new moveTo supersedes the one in flight", async ({ page }) => {
  const errors = await open(page);
  const r = await page.evaluate(async () => {
    const { character } = await (window as Handle).__stageTest.ready;
    const first = character.moveTo(1100, 100);
    await new Promise((res) => setTimeout(res, 200));
    const second = character.moveTo(400, 500, { pixelsPerSecond: 2000 });
    return { first: await first, second: await second, foot: character.footPoint() };
  });
  expect(r.first).toBe(false);
  expect(r.second).toBe(true);
  expect(Math.hypot(r.foot.x - 400, r.foot.y - 500)).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test("under reduced motion, roaming fades instead of flying", async ({ page }) => {
  const errors = await open(page);
  const r = await page.evaluate(async () => {
    const t = (window as Handle).__stageTest;
    const { character } = await t.ready;
    character.setReducedMotion(true);
    const start = character.footPoint();
    const samples: { x: number; y: number; visible: boolean }[] = [];
    let sampling = true;
    const sample = () => {
      if (!sampling) return;
      const p = character.footPoint();
      samples.push({ x: p.x, y: p.y, visible: character.root.visible });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    const arrived = await character.moveTo(800, 300);
    sampling = false;
    return { start, arrived, samples, end: character.footPoint() };
  });
  expect(r.arrived).toBe(true);
  const near = (p: { x: number; y: number }, q: { x: number; y: number }) => Math.hypot(p.x - q.x, p.y - q.y) <= 2;
  // every sampled position is either the start or the destination: no flight
  for (const s of r.samples) expect(near(s, r.start) || near(s, { x: 800, y: 300 })).toBe(true);
  expect(r.samples.some((s) => !s.visible)).toBe(true);
  expect(near(r.end, { x: 800, y: 300 })).toBe(true);
  expect(errors).toEqual([]);
});

test("speech renders only hazbot lines, writes a polite live region, keeps the last three", async ({ page }) => {
  const errors = await open(page);
  const r = await page.evaluate(async () => {
    const { speech } = await (window as Handle).__stageTest.ready;
    const shownActivity = speech.say({ presenter: "activity", text: "Activity prompt text" });
    const visibleAfterActivity = speech.visible;
    const shown = ["one", "two", "three", "four"].map((text) => speech.say({ presenter: "hazbot", text }));
    speech.showRecent();
    return { shownActivity, visibleAfterActivity, shown, recent: speech.recent() };
  });
  expect(r).toEqual({ shownActivity: false, visibleAfterActivity: false, shown: [true, true, true, true], recent: ["two", "three", "four"] });
  const bubble = page.getByTestId("hazbot-speech");
  await expect(bubble).toBeVisible();
  await expect(bubble).not.toContainText("Activity prompt text");
  await expect(bubble).toContainText("two");
  const live = page.getByTestId("hazbot-live");
  await expect(live).toHaveAttribute("aria-live", "polite");
  await expect(live).not.toContainText("Activity prompt text");
  await expect(live).toContainText("four");
  expect(errors).toEqual([]);
});
