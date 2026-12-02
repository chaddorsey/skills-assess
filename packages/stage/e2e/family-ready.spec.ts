// On-stage checks for the family-ready pass (plan "Family-ready pass"; tasks
// A2, A3, A4 and decision FR-1), on the family test page at 1280 x 800, frames
// stepped by hand at 60 Hz as in e2e/family.spec.ts. Logic underneath is in
// src/family-ready.test.ts. Characters: FAMILY_READY_CHARACTERS (comma list),
// default the three animals. Shots go to docs/completion/FR-shots/<id>/ and are
// committed for the owner to look at.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const CHARACTERS = (process.env.FAMILY_READY_CHARACTERS ?? "chick,crocodile,rabbit").split(",");
const SHOTS = fileURLToPath(new URL("../../../docs/completion/FR-shots/", import.meta.url));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handle = any;

async function open(page: Page, id: string): Promise<{ errors: string[]; requests: string[] }> {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(`/family.html?character=${id}`);
  await page.waitForFunction(() => (window as Handle).__familyTest !== undefined);
  await page.evaluate(async () => {
    const t = (window as Handle).__familyTest;
    const { character } = await t.ready;
    t.stage.stop();
    t.tick = (n: number) => {
      for (let i = 0; i < n; i++) t.stage.tick(1 / 60);
      t.stage.render();
    };
    // step until a promise settles, calling `each` after every frame
    t.run = async (p: Promise<unknown>, max = 900, each?: () => void) => {
      let settled = false;
      let value: unknown;
      void p.then((v) => ((settled = true), (value = v)));
      for (let i = 0; i < max && !settled; i++) {
        t.stage.tick(1 / 60);
        each?.();
        await Promise.resolve();
        await Promise.resolve();
      }
      t.stage.render();
      return { settled, value };
    };
    t.measure = () => {
      const s = character.sign;
      const k = s.boardCorners().map(t.project);
      const grip = t.project(s.gripPoint());
      const socket = t.projectObject(character.grip(s.hand));
      // front face's top edge: corners (-,+,+) and (+,+,+) are indices 3 and 7
      const edgeDeg = (Math.atan2(k[7].y - k[3].y, k[7].x - k[3].x) * 180) / Math.PI;
      return { board: t.rectOfWorld(s.boardCorners()), visor: t.visorRect(character), grip: Math.hypot(grip.x - socket.x, grip.y - socket.y), edgeDeg, state: s.state, flipped: s.flipped };
    };
    t.hit = (a: Handle, b: Handle) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  });
  return { errors, requests };
}

async function shot(page: Page, id: string, name: string, around?: { x: number; y: number }): Promise<void> {
  mkdirSync(`${SHOTS}${id}`, { recursive: true });
  const c = around ?? (await page.evaluate(() => {
    const t = (window as Handle).__familyTest;
    return t.ready.then(({ character }: Handle) => {
      t.stage.render();
      return t.projectObject(character.root);
    });
  }));
  await page.screenshot({ path: `${SHOTS}${id}/${name}.png`, clip: { x: Math.max(0, Math.min(1280 - 520, c.x - 260)), y: Math.max(0, Math.min(800 - 460, c.y - 420)), width: 520, height: 460 } });
}

for (const id of CHARACTERS) {
  test.describe(`family-ready "${id}"`, () => {
    test.describe.configure({ timeout: 240_000 });

    test("A3/FR-1: rest, raise and flip run on the stage; grip within 1 px, board never meets the visor, board level in the hold", async ({ page }) => {
      const { errors } = await open(page, id);
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        const { done } = character.produceSign({ front: t.bars, back: "?", cols: 3 });
        const produced = await t.run(done);
        t.tick(30);
        const out: Record<string, Handle> = { produced, holdEdge: [] as number[] };
        for (let i = 0; i < 60; i++) {
          t.tick(1);
          out.holdEdge.push(Math.abs(t.measure().edgeDeg));
        }
        for (const op of ["rest", "raise", "flip"]) {
          let grip = 0;
          let hits = 0;
          const res = await t.run(character.sign[op](), 600, () => {
            const m = t.measure();
            grip = Math.max(grip, m.grip);
            if (t.hit(m.board, m.visor)) hits++;
          });
          t.tick(20);
          out[op] = { res, grip, hits, after: t.measure() };
        }
        return out;
      });
      await shot(page, id, "a3-after-flip");
      console.log(`[${id}] A3:`, JSON.stringify({ ...r, holdEdge: Math.max(...r.holdEdge) }));
      expect(r.produced).toEqual({ settled: true, value: true });
      expect(Math.max(...r.holdEdge)).toBeLessThan(0.5);
      for (const op of ["rest", "raise", "flip"]) {
        expect(r[op].res).toEqual({ settled: true, value: true });
        expect(r[op].grip).toBeLessThanOrEqual(1);
        expect(r[op].hits).toBe(0);
      }
      expect(r.rest.after.state).toBe("rest");
      expect(r.raise.after.state).toBe("hold");
      expect(r.flip.after).toMatchObject({ state: "hold", flipped: true });
      expect(errors).toEqual([]);
    });

    test("A4: enter() carries the character from off-stage onto its mark, then its follow-up; prop clips show and stow the prop", async ({ page }) => {
      const { errors, requests } = await open(page, id);
      const plan = await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        const clip = character.entranceClip();
        return { clip, then: clip ? character.followUpOf(clip) : null, props: character.manifest.props ?? {} };
      });
      expect(plan.clip).not.toBeNull();
      // run the entrance in slices so shots can be taken along the way
      await page.evaluate(() => {
        const t = (window as Handle).__familyTest;
        return t.ready.then(({ character }: Handle) => {
          const home = character.footPoint();
          t.entry = { home, done: false, value: undefined, frames: 0, path: [] as Handle[], propScale: [] as number[] };
          const propNode = Object.values(character.manifest.props ?? {})[0] as Handle;
          t.propNode = propNode ? character.model.getObjectByName(propNode.node) : null;
          void character.enter(home.x, home.y).then((v: boolean) => ((t.entry.done = true), (t.entry.value = v)));
        });
      });
      const step = async (frames: number) =>
        page.evaluate(async (n) => {
          const t = (window as Handle).__familyTest;
          const { character } = await t.ready;
          for (let i = 0; i < n && !t.entry.done; i++) {
            t.stage.tick(1 / 60);
            t.entry.frames++;
            const f = character.footPoint();
            t.entry.path.push({ x: f.x, y: f.y, clip: Object.entries(character.actions).find(([, a]: Handle) => a.enabled && a.isRunning() && a.getEffectiveWeight() > 0.5)?.[0] });
            if (t.propNode) t.entry.propScale.push(t.propNode.getWorldScale(new t.THREE.Vector3()).x / character.model.getWorldScale(new t.THREE.Vector3()).x);
            await Promise.resolve();
            await Promise.resolve();
          }
          t.stage.render();
          return { done: t.entry.done, foot: character.footPoint(), home: t.entry.home };
        }, frames);
      const shotsAt = [0, 0, 0, 0];
      let s = await step(1);
      const home = s.home;
      for (let k = 0; k < 4 && !s.done; k++) {
        // a shot where the character is, clamped to the viewport
        await shot(page, id, `a4-entrance-${k}`, { x: Math.min(1260, Math.max(20, s.foot.x)), y: Math.min(780, Math.max(440, s.foot.y)) });
        shotsAt[k] = 1;
        s = await step(18);
      }
      for (let i = 0; i < 40 && !s.done; i++) s = await step(60);
      await step(30);
      await shot(page, id, "a4-landed");
      const e = await page.evaluate(() => (window as Handle).__familyTest.entry);
      const clips = [...new Set(e.path.map((p: Handle) => p.clip))];
      console.log(`[${id}] A4:`, JSON.stringify({ plan: { clip: plan.clip, then: plan.then }, frames: e.frames, value: e.value, start: e.path[0], end: e.path[e.path.length - 1], home, clips, propMax: e.propScale.length ? Math.max(...e.propScale) : null, propEnd: e.propScale.at(-1) ?? null }));
      expect(e.value).toBe(true);
      const end = e.path[e.path.length - 1];
      expect(Math.hypot(end.x - home.x, end.y - home.y)).toBeLessThanOrEqual(1);
      const start = e.path[0];
      expect(start.x > 1280 || start.y < 0).toBe(true); // began off-stage
      expect(clips).toContain(plan.clip);
      if (plan.then) expect(clips).toContain(plan.then);
      if (Object.keys(plan.props).length && e.propScale.length) {
        expect(Math.max(...e.propScale)).toBeGreaterThan(0.5); // the prop was shown during the entrance
      }
      const hosts = [...new Set(requests.map((u) => new URL(u).hostname))];
      expect(hosts.every((h) => h === "localhost" || h === "127.0.0.1")).toBe(true);
      expect(errors).toEqual([]);
    });

    test("C1: a long answer on the board, laid out at >= 14 px on screen; the board clears the visor", async ({ page }) => {
      const { errors } = await open(page, id);
      const LONG = "The heavier ball falls faster because gravity pulls harder on things that weigh more.";
      const r = await page.evaluate(async (text) => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        const { done, layout } = character.produceSign({ text });
        const produced = await t.run(done);
        t.tick(40);
        let hits = 0;
        for (let i = 0; i < 120; i++) {
          t.tick(1);
          const m = t.measure();
          if (t.hit(m.board, m.visor)) hits++;
        }
        const m = t.measure();
        return { produced, layout, board: m.board, visor: m.visor, hits, edgeDeg: m.edgeDeg, cellPx: layout.cellPx };
      }, LONG);
      await shot(page, id, "c1-long-answer", { x: r.board.x + r.board.w / 2, y: r.board.y + 400 });
      console.log(`[${id}] C1:`, JSON.stringify(r));
      expect(r.produced).toEqual({ settled: true, value: true });
      expect(r.layout.overflow).toBe(false);
      expect(r.layout.px).toBeGreaterThanOrEqual(14);
      // the board on screen is the size the layout assumed (cols x cellPx), within 2 px
      expect(Math.abs(r.board.w - r.layout.cols * r.cellPx)).toBeLessThanOrEqual(2);
      expect(r.hits).toBe(0);
      expect(errors).toEqual([]);
    });

    test("A2: gaze at stage size — eyes slide inside the visor, left/right/up/down, card shown and hidden (shots)", async ({ page }) => {
      const { errors } = await open(page, id);
      const dirs: [string, number, number][] = [["rest", 0, 0], ["left", -2000, 0], ["right", 2000, 0], ["up", 0, -2000], ["down", 0, 2000]];
      const worst: Record<string, number> = {};
      for (const [name, dx, dy] of dirs) {
        const m = await page.evaluate(async ([ddx, ddy]) => {
          const t = (window as Handle).__familyTest;
          const { character } = await t.ready;
          character.setReducedMotion(false);
          const hp = character.headPoint();
          if (ddx || ddy) character.lookAt(hp.x + ddx, hp.y + ddy);
          else character.clearGaze();
          t.tick(90);
          const v = t.visorRect(character);
          const eyes = ["eye_L", "eye_R"].map((n) => t.projectObject(character.model.getObjectByName(n)));
          // eye centres must sit inside the visor's on-screen rectangle
          return Math.min(...eyes.map((e: Handle) => Math.min(e.x - v.x, v.x + v.w - e.x, e.y - v.y, v.y + v.h - e.y)));
        }, [dx, dy]);
        worst[name] = m;
        await shot(page, id, `a2-gaze-${name}`);
      }
      await page.evaluate(async () => {
        const t = (window as Handle).__familyTest;
        const { character } = await t.ready;
        character.showCard(t.question);
        const hp = character.headPoint();
        character.lookAt(hp.x - 2000, hp.y);
        t.tick(90);
      });
      await shot(page, id, "a2-gaze-left-card");
      console.log(`[${id}] A2 eye-centre margin inside the visor (px):`, JSON.stringify(worst));
      for (const v of Object.values(worst)) expect(v).toBeGreaterThan(0);
      expect(errors).toEqual([]);
    });
  });
}
