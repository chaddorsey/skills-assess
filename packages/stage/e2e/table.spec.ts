// End-to-end checks of the table set-up (plan 021, unit T1 and Amendment 1;
// docs/plans/2026-12-09-021-feat-change-my-mind-table-plan.md), on the table
// test page (test-page/table.html?character=<id>) at 1280 x 800, for the
// chick, the crocodile and the rabbit. Each test below is one item of the
// plan's "Done when" list (T1) or of the amendment's added T1 metrics; the
// thresholds are the plan's.
//
// Cheap by design (tools/e2e/README.md): ONE page load per character, shared
// by its tests. That is sound here because every test uses the same URL, none
// asserts anything about the load, and each begins by putting the stage in a
// known state itself (`fresh`: any set-up cancelled, the character off the
// stage, motion not reduced, the frame loop stopped). Nothing waits on the
// wall clock: the page's frame loop is stopped and the stage is stepped by
// hand at 60 Hz, so "seconds" below are seconds of stage time
// (`Stage.clock`), the same however loaded the machine is.
//
// Screenshots of each character's end state go to
// test-results/table-shots/<id>-end.png (not committed; the ones judged for
// T1 are in docs/completion/021-shots/).
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { installNetworkGuard, type NetworkGuard } from "../../../tools/e2e/network-guard";

const CHARACTERS = process.env.TABLE_CHARACTERS ? process.env.TABLE_CHARACTERS.split(",") : ["chick", "crocodile", "rabbit"];
const SHOTS = fileURLToPath(new URL("../test-results/table-shots/", import.meta.url));
const VIEW = { width: 1280, height: 800 };
const TEXT_20 = "Dry fuel burns fast.";
const TEXT_160 = "Homes built where towns meet wildland, with wooden roofs and dry brush close by, are far more likely to catch when embers fly on ahead of the fire's front edge.";

// The page's debug handle, loosely typed: it crosses the evaluate boundary.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handle = any;
type Rect = { x: number; y: number; w: number; h: number };

/** What a run of one set-up measured, in stage seconds from its start. */
interface Run {
  begins: Record<string, number>; // phase -> when it was first seen
  doneAt: number | null; // when `done` resolved
  doneValue: boolean | null;
  seconds: number;
  phases: { phase: string; t: number }[];
  spot: { x: number; y: number };
  foot0: { x: number; y: number }; // the foot point just before the set-up began
  footAtTable: { x: number; y: number } | null; // the foot point when the table phase began
  lowestAtTable: number | null; // the body's lowest drawn point then, viewport y
  footEnd: { x: number; y: number };
  rects: { table: Rect | null; cloth: Rect | null; sign: Rect | null };
  body: Rect;
  layout: { cols: number; rows: number; px: number; overflow: boolean; lines: string[] };
  phaseEnd: string;
  holdsSign: boolean;
}

/** Define the helpers the tests share, once per page. */
async function install(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const t = (window as Handle).__tableTest;
    const { character } = await t.ready;
    // a known state: no set-up, the character off the stage, motion not reduced, the loop stopped
    t.fresh = async () => {
      t.freeze(true);
      t.setup?.cancel();
      character.setReducedMotion(false);
      await character.leave({ instant: true });
    };
    // run one set-up from a fresh stage to its end, stepping 1/60 s, and measure it
    t.measureRun = async (text: string, entrance: "walkOn" | "inPlace", standX?: number) => {
      await t.fresh();
      if (entrance === "inPlace") {
        await t.stand(standX);
        t.tick(30);
      }
      const foot0 = character.offstage ? { x: NaN, y: NaN } : character.footPoint();
      const clock0 = t.stage.clock;
      const s = await t.start(text, entrance);
      let doneAt: number | null = null;
      let doneValue: boolean | null = null;
      void s.done.then((v: boolean) => {
        doneValue = v;
        doneAt = t.stage.clock - clock0;
      });
      const begins: Record<string, number> = { [s.phase]: 0 };
      let footAtTable: { x: number; y: number } | null = null;
      let lowestAtTable: number | null = null;
      const note = async () => {
        if (!(s.phase in begins)) begins[s.phase] = t.stage.clock - clock0;
        if (footAtTable === null && s.phase === "table") {
          footAtTable = character.footPoint();
          const b = await t.bodyRect();
          lowestAtTable = b.y + b.h;
        }
      };
      await note();
      for (let i = 0; i < 60 * 9 && doneAt === null; i++) {
        t.stage.tick(t.STEP);
        await note();
        await Promise.resolve();
        await Promise.resolve();
      }
      t.stage.render();
      return {
        begins, doneAt, doneValue, seconds: s.seconds, phases: s.phases, spot: s.spot, foot0, footAtTable, lowestAtTable,
        footEnd: character.footPoint(), rects: s.rects(), body: await t.bodyRect(),
        layout: { cols: s.layout.cols, rows: s.layout.rows, px: s.layout.px, overflow: s.layout.overflow, lines: s.layout.lines },
        phaseEnd: s.phase, holdsSign: character.sign !== null,
      };
    };
  });
}

const right = (r: Rect) => r.x + r.w;
const bottom = (r: Rect) => r.y + r.h;
function expectInside(r: Rect, what: string): void {
  expect(r.x, `${what}: left edge`).toBeGreaterThanOrEqual(0);
  expect(r.y, `${what}: top edge`).toBeGreaterThanOrEqual(0);
  expect(right(r), `${what}: right edge`).toBeLessThanOrEqual(VIEW.width);
  expect(bottom(r), `${what}: bottom edge`).toBeLessThanOrEqual(VIEW.height);
}
/** The board wholly right of the body (no overlap), both inside the viewport. */
function expectBoardRightOfBody(run: Run): void {
  expect(run.rects.sign, "the sign's board is shown").not.toBeNull();
  const board = run.rects.sign!;
  expect(board.x, "the board's left edge is right of the body's right edge").toBeGreaterThan(right(run.body));
  expectInside(board, "board");
  expectInside(run.body, "body");
}

for (const id of CHARACTERS) {
  test.describe(`table set-up: ${id}`, () => {
    let context: BrowserContext;
    let guard: NetworkGuard;
    let page: Page;
    const errors: string[] = [];
    let walkOn: Run; // measured once (in beforeAll), asserted by several tests

    test.beforeAll(async ({ browser }, info) => {
      info.setTimeout(120_000);
      context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: VIEW });
      guard = await installNetworkGuard(context);
      page = await context.newPage();
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`/table.html?character=${id}`);
      await page.waitForFunction(() => (window as Handle).__tableTest !== undefined);
      await page.evaluate(() => (window as Handle).__tableTest.ready.then(() => true));
      await install(page);
      walkOn = await page.evaluate((text) => (window as Handle).__tableTest.measureRun(text, "walkOn"), TEXT_20);
      mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: `${SHOTS}${id}-end.png` });
    });

    test.afterAll(async () => {
      expect(errors, "page errors").toEqual([]);
      expect(guard.violations, "requests outside localhost and Google Fonts").toEqual([]);
      await context.close();
    });

    test("the phases begin at 0, 3.0 and 5.5 s and the set-up is done at 7.0 s of stage time, within 0.05 s", () => {
      expect(walkOn.seconds).toBe(7);
      expect(walkOn.begins.walk).toBe(0);
      expect(Math.abs(walkOn.begins.table! - 3.0)).toBeLessThanOrEqual(0.05);
      expect(Math.abs(walkOn.begins.sign! - 5.5)).toBeLessThanOrEqual(0.05);
      expect(walkOn.doneValue).toBe(true);
      expect(Math.abs(walkOn.doneAt! - 7.0)).toBeLessThanOrEqual(0.05);
      expect(walkOn.phaseEnd).toBe("done");
      expect(Math.abs(walkOn.begins.done! - 7.0)).toBeLessThanOrEqual(0.05);
    });

    test("at the end the board lies wholly right of the body, and both lie inside the viewport", async () => {
      expectBoardRightOfBody(walkOn);
      expect(walkOn.holdsSign, "the table sign is not a held sign").toBe(false);
      // and it stays so while the character idles on its perch: sampled every 0.1 s for 5 s
      const gaps: number[] = await page.evaluate(async () => {
        const t = (window as Handle).__tableTest;
        await t.at(7.0, undefined, "walkOn");
        const out: number[] = [];
        for (let i = 0; i < 50; i++) {
          t.tick(6);
          const b = await t.bodyRect();
          out.push(t.setup.rects().sign.x - (b.x + b.w));
        }
        return out;
      });
      expect(Math.min(...gaps), "the smallest gap between body and board over 5 s on the perch, px").toBeGreaterThan(0);
    });

    test("the cloth's front is on screen, at least 40 px tall, and its texture holds red-dominant pixels on a near-white ground", async () => {
      const cloth = walkOn.rects.cloth;
      expect(cloth, "the cloth is shown").not.toBeNull();
      expectInside(cloth!, "cloth");
      expect(cloth!.h).toBeGreaterThanOrEqual(40);
      const px = await page.evaluate(async () => {
        const t = (window as Handle).__tableTest;
        await t.at(7.0, undefined, "walkOn");
        return t.clothPixels();
      });
      expect(px, "the cloth's painted texture").not.toBeNull();
      const n = px.w * px.h;
      expect(px.red / n, "red-dominant share of the cloth (the words)").toBeGreaterThan(0.05);
      expect(px.white / n, "near-white share of the cloth (the ground)").toBeGreaterThan(0.6);
      expect(px.white).toBeGreaterThan(px.red);
    });

    test("the sign's text is laid out at >= 14 px with overflow false for a 20-character and a 160-character text", async () => {
      expect(TEXT_20).toHaveLength(20);
      expect(TEXT_160).toHaveLength(160);
      // the 20-character sign is the one the walk-on run above set up
      expect(walkOn.layout.overflow).toBe(false);
      expect(walkOn.layout.px).toBeGreaterThanOrEqual(14);
      expect(walkOn.layout.lines.join(" ")).toBe(TEXT_20);
      // the 160-character sign: set the table up with it, and check the whole set-up still fits the page
      const long: Run = await page.evaluate((text) => (window as Handle).__tableTest.measureRun(text, "walkOn"), TEXT_160);
      expect(long.layout.overflow).toBe(false);
      expect(long.layout.px).toBeGreaterThanOrEqual(14);
      expect(long.layout.lines.join(" ").replace(/- /g, "")).toBe(TEXT_160);
      expectBoardRightOfBody(long);
      expectInside(long.rects.cloth!, "cloth with the long sign");
      expectInside(long.rects.table!, "table with the long sign");
    });

    test("feet: at t = 3.0 s within 2 px of the spot's ground line", () => {
      expect(walkOn.footAtTable, "the foot point when the table phase began").not.toBeNull();
      expect(Math.abs(walkOn.footAtTable!.y - walkOn.spot.y)).toBeLessThanOrEqual(2);
      // more than the plan asks: it has also arrived at the spot, and the body's lowest drawn point is on the
      // ground line too (the meshes reach 0.017 GLB units below the foot point at rest, and the ambient bob adds to it)
      expect(Math.abs(walkOn.footAtTable!.x - walkOn.spot.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(walkOn.lowestAtTable! - walkOn.spot.y)).toBeLessThanOrEqual(4);
    });

    test("pack() resolves true and leaves no object of the set-up in the scene; cancel() likewise at once", async () => {
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__tableTest;
        const { character } = await t.ready;
        await t.fresh();
        const before = t.sceneCount();
        // pack: from the finished set-up
        await t.at(7.0, undefined, "walkOn");
        const during = t.sceneCount();
        const group = t.setup.group;
        const packed = await t.run(t.setup.pack(), 120);
        const afterPack = t.sceneCount();
        const packPhase = t.setup.phase;
        const packRects = t.setup.rects();
        const footAfterPack = character.footPoint();
        const spot = t.setup.spot;
        const routineAfterPack = character.activeRoutine === null;
        // cancel: in the middle of the table phase, with no frame stepped after it
        await t.at(4.2, undefined, "walkOn");
        const mid = t.sceneCount();
        const s = t.setup;
        let doneValue: boolean | null = null;
        void s.done.then((v: boolean) => (doneValue = v));
        s.cancel();
        const afterCancel = t.sceneCount();
        const cancelPhase = s.phase;
        const packAfterCancel = await s.pack();
        await Promise.resolve();
        return {
          before, during, afterPack, mid, afterCancel, packed, packPhase, packRects, footAfterPack, spot, routineAfterPack,
          groupParent: group.parent === null, cancelPhase, doneValue, packAfterCancel, routineAfterCancel: character.activeRoutine === null,
        };
      });
      expect(r.during.hasSetup).toBe(true);
      expect(r.during.objects).toBeGreaterThan(r.before.objects);
      expect(r.packed.settled).toBe(true);
      expect(r.packed.value).toBe(true);
      expect(r.packed.frames / 60, "pack-up, seconds of stage time").toBeLessThanOrEqual(0.6 + 0.05);
      expect(r.packPhase).toBe("packed");
      expect(r.afterPack.hasSetup).toBe(false);
      expect(r.groupParent).toBe(true);
      expect(r.afterPack.objects, "scene objects after pack = before the set-up").toBe(r.before.objects);
      expect(r.packRects).toEqual({ table: null, cloth: null, sign: null });
      expect(r.routineAfterPack).toBe(true);
      // back on its feet at the spot
      expect(Math.abs(r.footAfterPack.y - r.spot.y)).toBeLessThanOrEqual(2);
      expect(Math.abs(r.footAfterPack.x - r.spot.x)).toBeLessThanOrEqual(2);
      // cancel
      expect(r.mid.hasSetup).toBe(true);
      expect(r.afterCancel.hasSetup).toBe(false);
      expect(r.afterCancel.objects, "scene objects after cancel = before the set-up").toBe(r.before.objects);
      expect(r.cancelPhase).toBe("cancelled");
      expect(r.doneValue, "done resolves false when cancelled").toBe(false);
      expect(r.packAfterCancel, "pack() after cancel has nothing to pack").toBe(false);
      expect(r.routineAfterCancel).toBe(true);
    });

    test("under reduced motion the end state is reached on the first frame", async () => {
      const r = await page.evaluate(async (text) => {
        const t = (window as Handle).__tableTest;
        const { character } = await t.ready;
        const out: Record<string, unknown> = {};
        for (const entrance of ["walkOn", "inPlace"] as const) {
          await t.fresh();
          if (entrance === "inPlace") await t.stand();
          character.setReducedMotion(true);
          const clock0 = t.stage.clock;
          const s = await t.start(text, entrance);
          let done: boolean | null = null;
          void s.done.then((v: boolean) => (done = v));
          t.tick(1); // the first frame
          await Promise.resolve();
          out[entrance] = { phase: s.phase, t: s.t, seconds: s.seconds, done, clock: t.stage.clock - clock0, rects: s.rects(), body: await t.bodyRect(), foot: character.footPoint(), spot: s.spot };
          character.setReducedMotion(false);
        }
        // the same set-up reached the long way
        const full = await t.measureRun(text, "walkOn");
        return { ...out, full: { rects: full.rects, body: full.body } };
      }, TEXT_20);
      for (const entrance of ["walkOn", "inPlace"] as const) {
        const e = (r as Handle)[entrance];
        expect(e.phase, `${entrance}: phase after one frame`).toBe("done");
        expect(e.done).toBe(true);
        expect(e.t).toBe(e.seconds);
        expect(e.clock).toBeLessThanOrEqual(1 / 60 + 1e-9);
        expect(e.rects.sign.x).toBeGreaterThan(e.body.x + e.body.w);
        expect(e.rects.cloth.h).toBeGreaterThanOrEqual(40);
        expect(Math.abs(e.foot.x - e.spot.x)).toBeLessThanOrEqual(2);
      }
      // the props are where the animated set-up leaves them, to the pixel
      const { walkOn: w, full } = r as Handle;
      for (const k of ["table", "cloth", "sign"] as const) {
        for (const d of ["x", "y", "w", "h"] as const) expect(Math.abs(w.rects[k][d] - full.rects[k][d]), `${k}.${d}`).toBeLessThanOrEqual(1);
      }
    });

    test("inPlace: the phases begin at 0 and 2.5 s, done at 4.0 s within 0.05 s; the foot point ends where it began; the board is right of the body, inside the viewport", async () => {
      const run: Run = await page.evaluate((text) => (window as Handle).__tableTest.measureRun(text, "inPlace"), TEXT_20);
      expect(run.seconds).toBe(4);
      expect(run.phases.map((p) => p.phase)).not.toContain("walk");
      expect(run.begins.walk).toBeUndefined();
      expect(run.begins.table).toBe(0);
      expect(Math.abs(run.begins.sign! - 2.5)).toBeLessThanOrEqual(0.05);
      expect(run.doneValue).toBe(true);
      expect(Math.abs(run.doneAt! - 4.0)).toBeLessThanOrEqual(0.05);
      expect(run.phaseEnd).toBe("done");
      // the set-up fits from where the test page stands the character (x 520), so it does not move:
      // its foot point at the end (perched: the hop lifts the hips, the foot point stays on the ground) is where it began
      expect(run.foot0.x).toBe(520);
      expect(Math.abs(run.footEnd.x - run.foot0.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(run.footEnd.y - run.foot0.y)).toBeLessThanOrEqual(2);
      expect(Math.abs(run.spot.x - run.foot0.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(run.spot.y - run.foot0.y)).toBeLessThanOrEqual(2);
      expectBoardRightOfBody(run);
      expect(run.rects.cloth!.h).toBeGreaterThanOrEqual(40);
      // packed up, it stands exactly where it began
      const back = await page.evaluate(async () => {
        const t = (window as Handle).__tableTest;
        const { character } = await t.ready;
        await t.run(t.setup.pack(), 120);
        return character.footPoint();
      });
      expect(Math.abs(back.x - run.foot0.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(back.y - run.foot0.y)).toBeLessThanOrEqual(2);
    });

    test("inPlace too near the right edge: the spot moves the least that fits, the character sidesteps there within 0.5 s, and the set-up is inside the viewport", async () => {
      const r = await page.evaluate(async (text) => {
        const t = (window as Handle).__tableTest;
        const { character } = await t.ready;
        const run = await t.measureRun(text, "inPlace", 1200);
        // the same again, to see where it is 0.5 s in
        await t.at(0.5, text, "inPlace", 1200);
        return { run, footAtHalf: character.footPoint() };
      }, TEXT_20);
      const run: Run = r.run;
      expect(run.foot0.x).toBe(1200);
      expect(run.spot.x).toBeLessThan(1200);
      expect(Math.abs(run.doneAt! - 4.0)).toBeLessThanOrEqual(0.05);
      expectBoardRightOfBody(run);
      expectInside(run.rects.table!, "table");
      expectInside(run.rects.cloth!, "cloth");
      // the least distance: the table's right end is at the stage's 8 px margin
      expect(Math.abs(right(run.rects.table!) - (VIEW.width - 8))).toBeLessThanOrEqual(2);
      expect(Math.abs(r.footAtHalf.x - run.spot.x), "at the spot 0.5 s in").toBeLessThanOrEqual(2);
      expect(Math.abs(run.footEnd.x - run.spot.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(run.footEnd.y - run.spot.y)).toBeLessThanOrEqual(2);
    });

    // ---- unit T1b (polish): docs/completion/021-T1b.md. Added tests; nothing above is changed.
    test("T1b gaze: it looks at the table as it opens, at the sign as it places it, and at the viewer at the end; under reduced motion at the viewer", async () => {
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__tableTest;
        const { character } = await t.ready;
        await t.fresh();
        const at = async (x: number, entrance: "walkOn" | "inPlace") => {
          const s = await t.at(x, undefined, entrance);
          return { look: s.lookingAt as { x: number; y: number } | null, rects: s.rects() };
        };
        const out = { walk: await at(1.5, "walkOn"), table: await at(3.7, "walkOn"), sign: await at(6.0, "walkOn"), end: await at(7.0, "walkOn"), inPlaceSign: await at(3.0, "inPlace"), inPlaceEnd: await at(4.0, "inPlace") };
        await t.fresh();
        character.setReducedMotion(true);
        const s = await t.start(undefined, "walkOn");
        t.tick(1);
        const reduced = s.lookingAt;
        character.setReducedMotion(false);
        return { ...out, reduced };
      });
      const inside = (p: { x: number; y: number } | null, rect: Rect | null, what: string) => {
        expect(p, `${what}: it looks somewhere`).not.toBeNull();
        expect(rect, `${what}: shown`).not.toBeNull();
        expect(p!.x, `${what}: x`).toBeGreaterThanOrEqual(rect!.x);
        expect(p!.x, `${what}: x`).toBeLessThanOrEqual(right(rect!));
        expect(p!.y, `${what}: y`).toBeGreaterThanOrEqual(rect!.y);
        expect(p!.y, `${what}: y`).toBeLessThanOrEqual(bottom(rect!));
      };
      expect(r.walk.look, "walking on: the routine does not hold the gaze").toBeNull();
      inside(r.table.look, r.table.rects.table, "at 3.7 s, the table");
      inside(r.sign.look, r.sign.rects.sign, "at 6.0 s, the sign");
      expect(r.end.look, "at 7.0 s: at the viewer").toBeNull();
      inside(r.inPlaceSign.look, r.inPlaceSign.rects.sign, "in place at 3.0 s, the sign");
      expect(r.inPlaceEnd.look, "in place at 4.0 s: at the viewer").toBeNull();
      expect(r.reduced, "reduced motion: at the viewer").toBeNull();
    });

    test("T1b depth: from the table's appearing to the sign phase, the whole table is in front of the character's foremost point", async () => {
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__tableTest;
        const { character } = await t.ready;
        await t.fresh();
        let clear = Infinity;
        let when = 0;
        let seen = 0;
        for (let x = 3.3; x <= 5.5; x += 0.05) {
          const s = await t.at(x, undefined, "walkOn");
          const body = s.group.getObjectByName("table_body");
          if (!body.visible) continue;
          seen++;
          s.group.updateMatrixWorld(true);
          character.model.updateMatrixWorld(true);
          const box = new t.THREE.Box3().setFromObject(body);
          // world +X is toward the viewer
          const front = Math.max(...t.posedVertices(character.model, t.bodyMaterials(character)).map((v: { x: number }) => v.x));
          const d = (box.min.x - front) / s.group.scale.x; // GLB units
          if (d < clear) {
            clear = d;
            when = x;
          }
        }
        return { clear, when, seen };
      });
      expect(r.seen).toBeGreaterThanOrEqual(40);
      expect(r.clear, `the least distance between table and character, GLB units (at ${r.when.toFixed(2)} s)`).toBeGreaterThan(0);
    });

    test("T1b cloth and sign in the air: the thrown cloth is a billowing shape, not a bar; the carried sign's near edge is beyond the character's widest point", async () => {
      const r = await page.evaluate(async () => {
        const t = (window as Handle).__tableTest;
        const { character } = await t.ready;
        await t.fresh();
        // the cloth, mid-flight: its outline's height on screen at each of 9 places across its width
        const s1 = await t.at(4.86, undefined, "walkOn");
        const flying = s1.group.getObjectByName("table_cloth_flying");
        const pos = flying.children[0].geometry.attributes.position;
        const cols = new Map<number, { lo: number; hi: number }>();
        s1.group.updateMatrixWorld(true);
        const v = new t.THREE.Vector3();
        let x0 = Infinity;
        let x1 = -Infinity;
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i < pos.count; i++) {
          const p = t.stage.screenFromWorld(v.fromBufferAttribute(pos, i).applyMatrix4(flying.matrixWorld));
          pts.push(p);
          x0 = Math.min(x0, p.x);
          x1 = Math.max(x1, p.x);
        }
        for (const p of pts) {
          const k = Math.min(8, Math.floor(((p.x - x0) / (x1 - x0)) * 9));
          const c = cols.get(k) ?? { lo: Infinity, hi: -Infinity };
          c.lo = Math.min(c.lo, p.y);
          c.hi = Math.max(c.hi, p.y);
          cols.set(k, c);
        }
        const tops = [...cols.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c.lo);
        const heights = [...cols.values()].map((c) => c.hi - c.lo);
        const flight = { visible: flying.visible, clothRect: s1.rects().cloth, width: x1 - x0, tops, tallest: Math.max(...heights) };
        const s2 = await t.at(5.3, undefined, "walkOn");
        const landed = { visible: s2.group.getObjectByName("table_cloth_flying").visible, clothRect: s2.rects().cloth };
        // the carried sign
        const b = character.manifest.bounds;
        const half = Math.max(Math.abs(b.min[2]), Math.abs(b.max[2])) * character.screenUnitPixels;
        let carry = Infinity;
        for (let x = 5.56; x <= 6.0; x += 0.04) {
          const s = await t.at(x, undefined, "walkOn");
          carry = Math.min(carry, s.rects().sign.x - (s.spot.x + half));
        }
        return { flight, landed, carry };
      });
      expect(r.flight.visible, "at 4.86 s the cloth is in the air").toBe(true);
      expect(r.flight.clothRect, "and not yet on the table").toBeNull();
      expect(r.flight.width).toBeGreaterThan(100);
      expect(r.flight.tallest, "its tallest part, px").toBeGreaterThanOrEqual(12);
      expect(Math.max(...r.flight.tops) - Math.min(...r.flight.tops), "its top edge is not level: highest to lowest of 9 places across, px").toBeGreaterThanOrEqual(6);
      expect(r.landed.visible, "at 5.3 s it has landed").toBe(false);
      expect(r.landed.clothRect).not.toBeNull();
      expect(r.carry, "the carried board's left edge past the character's widest point, px (5.56 - 6.0 s)").toBeGreaterThanOrEqual(0);
    });

    test("T1b long sign: the folded table appears no wider than 1.8 GLB units and ends at its full length", async () => {
      const r = await page.evaluate(async (text) => {
        const t = (window as Handle).__tableTest;
        const { character } = await t.ready;
        await t.fresh();
        const s1 = await t.at(3.45, text, "walkOn");
        const folded = s1.rects().table.w;
        const s2 = await t.at(7.0, text, "walkOn");
        return { folded, end: s2.rects().table.w, width: s2.width, yaw: s2.viewYaw as number, px: character.screenUnitPixels, bodyW: (await t.bodyRect()).w };
      }, TEXT_160);
      expect(r.width, "the long sign's table, GLB units").toBeGreaterThan(3.6);
      expect(r.folded, "the folded table at 3.45 s, px").toBeLessThanOrEqual(1.8 * r.px * 1.15); // its pop overshoots by about 10%
      expect(r.folded).toBeGreaterThan(40);
      // Unit T4 (the owner's three-quarter view; docs/completion/021-T4.md, "Edited assertions"): the table is turned
      // by `viewYaw`, so its full length L (and its 0.7 depth) are drawn L cos(yaw) + 0.7 sin(yaw) wide.
      // Was: `Math.abs(r.end - r.width * r.px) <= 1` (the dead-on table's rectangle was exactly its length).
      expect(Math.abs(r.end - (r.width * Math.cos(r.yaw) + 0.7 * Math.sin(r.yaw)) * r.px), "the table at the end is its full length (as drawn, turned), px").toBeLessThanOrEqual(1);
    });

    // ---- unit T4 (the owner, 2026-12-09: "more obviously a table ... rotated 15 degrees or so clockwise, with the
    // tablecloth appearing more draped, and with the table legs apparent at the bottom"): docs/completion/021-T4.md.
    test("T4 three-quarter view: the table is turned, its top shows as a plane, the cloth's front drop holds the words above bare legs", async () => {
      const r = await page.evaluate(async (longText) => {
        const t = (window as Handle).__tableTest;
        await t.fresh();
        const measure = async (text: string | undefined, entrance: "walkOn" | "inPlace") => {
          const s = await t.at(entrance === "inPlace" ? 4.0 : 7.0, text, entrance);
          s.group.updateMatrixWorld(true);
          const v = new t.THREE.Vector3();
          const screen = (o: Handle): { x: number; y: number }[] => {
            const pos = o.geometry.attributes.position;
            const out: { x: number; y: number }[] = [];
            for (let i = 0; i < pos.count; i++) out.push(t.stage.screenFromWorld(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)));
            return out;
          };
          // the cloth lying on the top: its upper face's four corners; front to back at each end, and how far the long edge runs down
          // (the box's own axes: +x toward the viewer, +z the viewer's left)
          const top = s.group.getObjectByName("table_cloth_top");
          top.geometry.computeBoundingBox();
          const bb = top.geometry.boundingBox;
          const corner = (x: number, z: number): { x: number; y: number } => t.stage.screenFromWorld(new t.THREE.Vector3(x, bb.max.y, z).applyMatrix4(top.matrixWorld));
          const backLeft = corner(bb.min.x, bb.max.z);
          const topDepth = corner(bb.max.x, bb.max.z).y - backLeft.y; // > 0: the front edge is drawn below the back edge
          const runDown = corner(bb.min.x, bb.min.z).y - backLeft.y; // > 0: the right-hand end is drawn lower (it is nearer)
          // the front drop: its length in a narrow column at each leg frame, and how far the frame's feet show below its hem
          const front = screen(s.group.getObjectByName("table_cloth_front"));
          const legs: { below: number; drop: number; frame: number }[] = [];
          s.group.traverse((o: Handle) => {
            if (o.name !== "table_leg_frame") return;
            const box = new t.THREE.Box3().setFromObject(o);
            const corners: { x: number; y: number }[] = [];
            for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(t.stage.screenFromWorld(new t.THREE.Vector3(x, y, z)));
            const x0 = Math.min(...corners.map((p) => p.x));
            const x1 = Math.max(...corners.map((p) => p.x));
            const foot = Math.max(...corners.map((p) => p.y));
            const column = front.filter((p) => p.x >= x0 - 3 && p.x <= x1 + 3).map((p) => p.y);
            legs.push({ below: foot - Math.max(...column), drop: Math.max(...column) - Math.min(...column), frame: x1 - x0 });
          });
          const end = s.group.getObjectByName("table_cloth_end");
          const endPts = screen(end);
          return {
            yaw: (s.viewYaw * 180) / Math.PI, topDepth, runDown, legs,
            endShown: end.visible, endWidth: Math.max(...endPts.map((p) => p.x)) - Math.min(...endPts.map((p) => p.x)),
            px: t.clothPixels(),
          };
        };
        return { short: await measure(undefined, "walkOn"), inPlace: await measure(undefined, "inPlace"), long: await measure(longText, "walkOn") };
      }, TEXT_160);
      for (const [what, m] of Object.entries(r)) {
        // the turn: 15 degrees clockwise seen from above (the right-hand end nearer); a long table turns less
        expect(m.yaw, `${what}: the turn, degrees`).toBeGreaterThanOrEqual(5);
        expect(m.yaw, `${what}: the turn, degrees`).toBeLessThanOrEqual(15 + 1e-6);
        expect(m.runDown, `${what}: the long edge runs down to the viewer's right, px`).toBeGreaterThanOrEqual(8);
        expect(m.topDepth, `${what}: the top as drawn, its back edge to its front edge, px`).toBeGreaterThanOrEqual(12);
        expect(m.endShown, `${what}: the cloth over the right-hand end is shown`).toBe(true);
        expect(m.endWidth, `${what}: and is at least 3 px wide`).toBeGreaterThanOrEqual(3);
        expect(m.legs, `${what}: two leg frames`).toHaveLength(2);
        for (const leg of m.legs) {
          expect(leg.below, `${what}: a leg frame's feet below the cloth's hem, px`).toBeGreaterThanOrEqual(12);
          expect(leg.drop, `${what}: the cloth's front drop at a leg frame, table edge to hem, px`).toBeGreaterThanOrEqual(24);
        }
        const n = m.px.w * m.px.h;
        expect(m.px.red / n, `${what}: red-dominant share of the front drop (the words)`).toBeGreaterThan(0.05);
        expect(m.px.white / n, `${what}: near-white share of the front drop`).toBeGreaterThan(0.6);
      }
      expect(Math.abs(r.short.yaw - 15), "the 20-character sign's table is turned the full 15 degrees").toBeLessThanOrEqual(1e-6);
      expect(Math.abs(r.inPlace.yaw - 15)).toBeLessThanOrEqual(1e-6);
    });

    test("T4 brushed words: the cloth's painting is the same every time, and its strokes' lower ends are frayed (paint below the letters' feet, cloth showing above them)", async () => {
      const r = await page.evaluate(() => {
        const t = (window as Handle).__tableTest;
        const paint = (): { url: string; rows: number[] } => {
          const c = document.createElement("canvas");
          c.width = 1100;
          c.height = 150;
          const ctx = c.getContext("2d", { willReadFrequently: true })!;
          t.paintCloth(ctx, c.width, c.height);
          // red-dominant pixels in each row (the test page's own rule, clothPixels)
          const d = ctx.getImageData(0, 0, c.width, c.height).data;
          const rows: number[] = [];
          for (let y = 0; y < c.height; y++) {
            let n = 0;
            for (let x = 0; x < c.width; x++) {
              const i = (y * c.width + x) * 4;
              if (d[i]! > 110 && d[i]! > d[i + 1]! * 1.6 && d[i]! > d[i + 2]! * 1.6) n++;
            }
            rows.push(n);
          }
          return { url: c.toDataURL("image/png"), rows };
        };
        const a = paint();
        const b = paint();
        return { same: a.url === b.url, rows: a.rows };
      });
      expect(r.same, "painted twice, the same picture").toBe(true);
      // the letters' body: the rows with the most paint; their feet: the last row with at least half as much
      const most = Math.max(...r.rows);
      expect(most).toBeGreaterThan(200);
      const feet = r.rows.map((n, y) => (n >= most * 0.5 ? y : -1)).reduce((a, b) => Math.max(a, b), -1);
      // frayed: just above the feet the paint is broken (less than at the letters' middle); below them a little paint trails on
      const above = r.rows.slice(feet - 6, feet).reduce((a, b) => a + b, 0) / 6;
      const below = r.rows.slice(feet + 4, feet + 14).reduce((a, b) => a + b, 0) / 10;
      expect(above, "paint in the 6 rows above the feet, against the fullest row").toBeLessThan(most * 0.97);
      expect(below, "paint trailing below the feet, px a row").toBeGreaterThan(3);
      expect(below, "but only a little: the words still end at their feet").toBeLessThan(most * 0.25);
    });
  });
}
