// End-to-end checks of a family character on the stage (plan Unit F2), on the
// family test page (test-page/family.html?character=<id>) at 1280 x 800.
//
// Every check takes the character id: the list below is the mannequin (the
// plan's F2 metrics); F2 also ran the chick with FAMILY_CHARACTERS=mannequin,chick
// (results and the chick's one failure in docs/completion/F2.md);
// F3-F5 run the same checks on the chick, crocodile and rabbit by adding their
// ids here, or for one run with FAMILY_CHARACTERS=chick,rabbit npx playwright
// test e2e/family.spec.ts. The thresholds are the plan's and are fixed.
//
// Measuring: the page's own frame loop is stopped and the stage stepped by
// hand at 60 Hz, so every frame is the same however loaded the machine is.
// Positions are projected through the camera (`project` on the page), not
// through Stage.screenFromWorld. Screenshots go to
// test-results/family-shots/<id>/ (not committed; see docs/completion/F2.md).
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const FAMILY_E2E_CHARACTERS = ["mannequin"];
const CHARACTERS = process.env.FAMILY_CHARACTERS ? process.env.FAMILY_CHARACTERS.split(",") : FAMILY_E2E_CHARACTERS;
const SHOTS = fileURLToPath(new URL("../test-results/family-shots/", import.meta.url));

// The page's debug handle, loosely typed: it crosses the evaluate boundary.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handle = any;

/** Open the family page for `id`, wait for both characters, stop the frame loop. Collects page errors and every request URL. */
async function openFamily(page: Page, id: string): Promise<{ errors: string[]; requests: string[] }> {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(`/family.html?character=${id}`);
  await page.waitForFunction(() => (window as Handle).__familyTest !== undefined);
  await page.evaluate(async () => {
    const t = (window as Handle).__familyTest;
    await t.ready;
    t.stage.stop();
    // helpers used by every check, defined once on the page
    t.tick = (n: number) => {
      for (let i = 0; i < n; i++) t.stage.tick(1 / 60);
      t.stage.render();
    };
    // step until a promise settles (at most `max` frames); returns its value
    t.run = async (p: Promise<unknown>, max = 600) => {
      let settled = false;
      let value: unknown;
      void p.then((v) => {
        settled = true;
        value = v;
      });
      for (let i = 0; i < max && !settled; i++) {
        t.stage.tick(1 / 60);
        await Promise.resolve();
        await Promise.resolve();
      }
      t.stage.render();
      return { settled, value };
    };
    const { character } = await t.ready;
    // board and visor rectangles, grip error, and the board's top edge without the ambient bob
    t.measure = () => {
      const s = character.sign;
      const board = t.rectOfWorld(s.boardCorners());
      const visor = t.visorRect(character);
      const grip = t.project(s.gripPoint());
      const socket = t.projectObject(character.grip(s.hand));
      const origin = t.projectObject(character.model); // the GLB origin: the foot point plus the ambient bob
      const foot = t.projectObject(character.root);
      return {
        board,
        visor,
        gripError: Math.hypot(grip.x - socket.x, grip.y - socket.y),
        top: board.y,
        topFromOrigin: board.y - origin.y,
        bob: foot.y - origin.y,
        hand: s.hand,
        socketName: s.holder.parent?.name ?? null,
        state: s.state,
        clip: character.signClip,
      };
    };
    t.intersects = (a: Handle, b: Handle) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  });
  return { errors, requests };
}

/** Produce a sign (options as SignOptions) and step until the hold begins. */
async function produce(page: Page, opts: Record<string, unknown> = {}): Promise<void> {
  const r = await page.evaluate(async (o) => {
    const t = (window as Handle).__familyTest;
    const { character } = await t.ready;
    const { done } = character.produceSign({ front: t.bars, back: "?", ...o });
    return (await t.run(done)) as { settled: boolean; value: boolean };
  }, opts);
  expect(r).toEqual({ settled: true, value: true });
}

async function shot(page: Page, id: string, name: string): Promise<void> {
  mkdirSync(`${SHOTS}${id}`, { recursive: true });
  const foot = await page.evaluate(() => {
    const t = (window as Handle).__familyTest;
    return t.ready.then(({ character }: Handle) => {
      t.stage.render(); // the loop is stopped: draw the frame being looked at
      return t.projectObject(character.root);
    });
  });
  await page.screenshot({ path: `${SHOTS}${id}/${name}.png`, clip: { x: Math.max(0, foot.x - 260), y: Math.max(0, foot.y - 420), width: 520, height: 460 } });
}

for (const id of CHARACTERS) {
  test.describe(`family character "${id}"`, () => {
    // loading two characters under SwiftShader takes ~15 s and each check steps
    // hundreds of frames; the repository's 60 s default is too short
    test.describe.configure({ timeout: 180_000 });
    test("loads past both contracts; skeleton height = manifest scale x Hazbot's within 2 px", async ({ page }) => {
      const { errors, requests } = await openFamily(page, id);
      await shot(page, id, "rest");
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { hazbot, character } = await t.ready;
        t.restPose(hazbot);
        t.restPose(character);
        return {
          scale: character.scale,
          hazbot: t.skeletonHeight(hazbot),
          family: t.skeletonHeight(character),
          unitPixels: character.unitPixels,
          hazbotPixelHeight: hazbot.pixelHeight,
          hazbotModelHeight: hazbot.modelHeight,
        };
      });
      console.log(`[${id}] skeleton height:`, JSON.stringify(r), "expected", r.scale * r.hazbot, "diff", Math.abs(r.family - r.scale * r.hazbot));
      expect(Math.abs(r.family - r.scale * r.hazbot)).toBeLessThanOrEqual(2);
      const hosts = [...new Set(requests.map((u) => new URL(u).hostname))];
      console.log(`[${id}] request hosts:`, JSON.stringify(hosts), requests.length, "requests");
      expect(hosts.every((h) => h === "localhost" || h === "127.0.0.1")).toBe(true);
      expect(errors).toEqual([]);
    });

    test("produce: grip point within 1 px of the socket over 60 frames of sign-hold; board never meets the visor, either hand", async ({ page }) => {
      const { errors } = await openFamily(page, id);
      await produce(page);
      const right = await page.evaluate(() => {
        const t = (window as Handle).__familyTest;
        const out = { maxGrip: 0, hits: 0, frames: 0, minGap: Infinity, clips: new Set<string>(), sample: null as Handle };
        // 60 frames for the grip; the board/visor check runs over a full 3 s loop of sign-hold
        for (let i = 0; i < 180; i++) {
          t.tick(1);
          const m = t.measure();
          if (i < 60) out.maxGrip = Math.max(out.maxGrip, m.gripError);
          if (t.intersects(m.board, m.visor)) out.hits++;
          out.minGap = Math.min(out.minGap, m.visor.y - (m.board.y + m.board.h));
          out.clips.add(`${m.state}/${m.clip}/${m.hand}`);
          out.frames++;
          if (i === 0) out.sample = m;
        }
        return { ...out, clips: [...out.clips] };
      });
      console.log(`[${id}] sign-hold R:`, JSON.stringify(right));
      await shot(page, id, "sign-hold-R");
      expect(right.clips).toEqual(["hold/sign-hold/R"]);
      expect(right.maxGrip).toBeLessThanOrEqual(1);
      expect(right.hits).toBe(0);

      const swap = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        return t.run(character.sign.swapHands());
      });
      expect(swap).toEqual({ settled: true, value: true });
      const left = await page.evaluate(() => {
        const t = (window as Handle).__familyTest;
        const out = { maxGrip: 0, hits: 0, minGap: Infinity, clips: new Set<string>() };
        for (let i = 0; i < 180; i++) {
          t.tick(1);
          const m = t.measure();
          if (i < 60) out.maxGrip = Math.max(out.maxGrip, m.gripError);
          if (t.intersects(m.board, m.visor)) out.hits++;
          out.minGap = Math.min(out.minGap, m.visor.y - (m.board.y + m.board.h));
          out.clips.add(`${m.state}/${m.clip}/${m.hand}`);
        }
        return { ...out, clips: [...out.clips] };
      });
      console.log(`[${id}] sign-hold L:`, JSON.stringify(left));
      await shot(page, id, "sign-hold-L");
      expect(left.clips).toEqual(["hold/sign-hold/L"]);
      expect(left.maxGrip).toBeLessThanOrEqual(1);
      expect(left.hits).toBe(0);
      expect(errors).toEqual([]);
    });

    test("thrust raises the board's top edge at least 40 px over sign-hold and returns within 2 px", async ({ page }) => {
      const { errors } = await openFamily(page, id);
      await produce(page);
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        // three seconds of sign-hold first: one full period of the character's
        // ambient bob (2 pi / 2.1 s = 2.99 s), so the hold position is known at
        // every bob height
        const hold: { top: number; bob: number }[] = [];
        for (let i = 0; i < 180; i++) {
          t.tick(1);
          const m = t.measure();
          hold.push({ top: m.top, bob: m.bob });
        }
        const before = t.measure();
        const sign = character.sign;
        let settled = false;
        let value: unknown;
        void sign.thrust().then((v: unknown) => {
          settled = true;
          value = v;
        });
        let peak = before;
        let peakFrame = 0;
        let maxSlide = 0;
        let frames = 0;
        while (!settled && frames < 600) {
          t.stage.tick(1 / 60);
          await Promise.resolve();
          await Promise.resolve();
          frames++;
          const m = t.measure();
          maxSlide = Math.max(maxSlide, sign.slider.position.y);
          if (m.top < peak.top) {
            peak = m;
            peakFrame = frames;
          }
        }
        const after = t.measure();
        // the hold frame whose bob is nearest the after-frame's: the sign-hold
        // position at the same bob height, in raw screen pixels
        const match = hold.reduce((a, b) => (Math.abs(b.bob - after.bob) < Math.abs(a.bob - after.bob) ? b : a));
        return {
          value, frames, before, peak, peakFrame, after, maxSlide, match,
          rise: before.top - peak.top,
          backRaw: after.top - before.top,
          backSameBob: after.top - match.top,
          backFromOrigin: after.topFromOrigin - before.topFromOrigin,
          holdBand: Math.max(...hold.map((h) => h.top)) - Math.min(...hold.map((h) => h.top)),
        };
      });
      console.log(`[${id}] thrust:`, JSON.stringify({ value: r.value, frames: r.frames, peakFrame: r.peakFrame, rise: r.rise, backRaw: r.backRaw, backSameBob: r.backSameBob, backFromOrigin: r.backFromOrigin, holdBand: r.holdBand, maxSlide: r.maxSlide, beforeTop: r.before.top, peakTop: r.peak.top, afterTop: r.after.top, bobBefore: r.before.bob, bobAfter: r.after.bob, bobMatched: r.match.bob, afterClip: r.after.clip }));
      expect(r.value).toBe(true);
      expect(r.rise).toBeGreaterThanOrEqual(40);
      // "returns within 2 px": against the sign-hold position at the same bob
      // height, and in the character's own frame (both measured; see F2.md)
      expect(Math.abs(r.backSameBob)).toBeLessThanOrEqual(2);
      expect(Math.abs(r.backFromOrigin)).toBeLessThanOrEqual(2);
      expect(r.after.clip).toBe("sign-hold");
      // the peak frame, for the screenshot
      await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        void character.sign.thrust();
        t.tick(Math.round(0.5 * 60));
      });
      await shot(page, id, "thrust-peak");
      expect(errors).toEqual([]);
    });

    test("swapHands ends with the pole at the other socket, both ways", async ({ page }) => {
      const { errors } = await openFamily(page, id);
      await produce(page);
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        const sign = character.sign;
        const start = { hand: sign.hand, socket: sign.holder.parent.name };
        const first = await t.run(sign.swapHands());
        const m1 = t.measure();
        const second = await t.run(sign.swapHands());
        const m2 = t.measure();
        return { start, first, m1: { hand: m1.hand, socket: m1.socketName, grip: m1.gripError, state: m1.state }, second, m2: { hand: m2.hand, socket: m2.socketName, grip: m2.gripError, state: m2.state } };
      });
      console.log(`[${id}] swap:`, JSON.stringify(r));
      expect(r.start).toEqual({ hand: "R", socket: "grip_R" });
      expect(r.first).toEqual({ settled: true, value: true });
      expect(r.m1).toMatchObject({ hand: "L", socket: "grip_L", state: "hold" });
      expect(r.m1.grip).toBeLessThanOrEqual(1);
      expect(r.second).toEqual({ settled: true, value: true });
      expect(r.m2).toMatchObject({ hand: "R", socket: "grip_R", state: "hold" });
      expect(r.m2.grip).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
    });

    test("a 3x1-cell board is 3 times the width of a 1x1 board within 2 px", async ({ page }) => {
      const { errors } = await openFamily(page, id);
      await produce(page, { cols: 1, rows: 1 });
      await page.evaluate(() => (window as Handle).__familyTest.tick(20));
      const one = await page.evaluate(() => (window as Handle).__familyTest.measure());
      await produce(page, { cols: 3, rows: 1 });
      await page.evaluate(() => (window as Handle).__familyTest.tick(20));
      const three = await page.evaluate(() => (window as Handle).__familyTest.measure());
      await shot(page, id, "board-3x1");
      const hits3 = await page.evaluate(() => {
        const t = (window as Handle).__familyTest;
        let hits = 0;
        for (let i = 0; i < 180; i++) {
          t.tick(1);
          const m = t.measure();
          if (t.intersects(m.board, m.visor)) hits++;
        }
        return hits;
      });
      console.log(`[${id}] board widths:`, JSON.stringify({ one: one.board, three: three.board, ratioError: three.board.w - 3 * one.board.w, hits3 }));
      expect(Math.abs(three.board.w - 3 * one.board.w)).toBeLessThanOrEqual(2);
      expect(hits3).toBe(0);
      expect(errors).toEqual([]);
    });

    test("showCard zeroes the eye, brow and mouth nodes and shows the card; hideCard restores them (not a hidden screen mouth, FR-13); no blink while shown", async ({ page }) => {
      const { errors } = await openFamily(page, id);
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        const names = [...character.manifest.face.hide_nodes, character.manifest.face.card.node];
        const scales = () => Object.fromEntries(names.map((n: string) => [n, character.model.getObjectByName(n).scale.toArray()]));
        const before = scales();
        // start a blink, then show the card mid-blink
        void character.play("blink");
        t.tick(3);
        character.showCard(t.question);
        let blinkRan = false;
        let worst = 0;
        // six seconds: the blink scheduler fires every 1.8-5.3 s
        for (let i = 0; i < 360; i++) {
          t.tick(1);
          blinkRan ||= character.actions.blink.isRunning();
          for (const n of character.manifest.face.hide_nodes) worst = Math.max(worst, ...character.model.getObjectByName(n).scale.toArray().map(Math.abs));
        }
        const shown = scales();
        return { names, before, shown, blinkRan, worstHiddenScale: worst };
      });
      console.log(`[${id}] card shown:`, JSON.stringify(r));
      await shot(page, id, "card-shown");
      const hidden = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        character.hideCard();
        t.tick(1);
        const names = [...character.manifest.face.hide_nodes, character.manifest.face.card.node];
        return {
          scales: Object.fromEntries(names.map((n: string) => [n, character.model.getObjectByName(n).scale.toArray()])),
          screenMouth: character.manifest.face.screen_mouth !== false,
        };
      });
      console.log(`[${id}] card hidden:`, JSON.stringify(hidden));
      const card = r.names[r.names.length - 1]!;
      for (const n of r.names) {
        const want = n === card ? 1 : 0;
        for (const v of r.shown[n]) expect(Math.abs(v - want)).toBeLessThan(1e-9);
      }
      expect(r.worstHiddenScale).toBe(0);
      expect(r.blinkRan).toBe(false);
      // FR-13: a sibling with face.screen_mouth false keeps its mouth at 0 with the card hidden too
      for (const n of r.names) {
        const want = n === card || (n === "mouth" && !hidden.screenMouth) ? 0 : 1;
        for (const v of hidden.scales[n]) expect(Math.abs(v - want)).toBeLessThan(1e-6);
      }
      expect(r.before[card]).toEqual([0, 0, 0]);
      expect(errors).toEqual([]);
    });

    test("with reduced motion, thrust is skipped and the sign stays in sign-hold", async ({ page }) => {
      const { errors } = await openFamily(page, id);
      await produce(page);
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        character.setReducedMotion(true);
        t.tick(120); // let the ambient bob die away
        const before = t.measure();
        const result = await t.run(character.sign.thrust(), 5);
        let maxRise = 0;
        let maxSlide = 0;
        const states = new Set<string>();
        for (let i = 0; i < 90; i++) {
          t.tick(1);
          const m = t.measure();
          maxRise = Math.max(maxRise, before.top - m.top);
          maxSlide = Math.max(maxSlide, character.sign.slider.position.y, character.telescopeExtension(character.sign.hand));
          states.add(`${m.state}/${m.clip}`);
        }
        return { result, before: before.top, maxRise, maxSlide, states: [...states] };
      });
      console.log(`[${id}] reduced-motion thrust:`, JSON.stringify(r));
      expect(r.result).toEqual({ settled: true, value: false });
      expect(r.states).toEqual(["hold/sign-hold"]);
      expect(r.maxSlide).toBe(0);
      expect(r.maxRise).toBeLessThan(40);
      expect(errors).toEqual([]);
    });
  });
}
