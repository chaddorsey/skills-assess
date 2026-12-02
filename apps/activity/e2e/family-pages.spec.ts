// Plan 008, unit A4: the family on every page. On flood (A1P7, A2P1, A4P5),
// Connected Bio (A2P1, A11P2) and wildfire (for comparison), at 1440 x 900
// (plan 004, amendment 71), with `?family=1`, through the page's dispatcher as
// the `script` source:
//   familyEnter (all three), showSigns (three signs, layout plain), a pick by
//   the student (a click on a pick button), familyLeave;
// each family action is recorded `action-dispatched` and the pick a
// `sign-pick`. Measured while the signs are up, as the wildfire pages were
// (docs/completion/FR-D4.md, FR-C.md):
//   - board text px >= 14 (asserted);
//   - no two boards overlap (asserted);
//   - each sibling's feet inside the simulation's rectangle (asserted);
//   - no control of the simulation (its contracts anchor table, as
//     flood-actions.spec.ts and cbio-actions.spec.ts enumerate them) covered
//     by a sibling's body box or board (asserted since plan 008 amendment 16;
//     before it, measured only, and Connected Bio A2P1's Reset was covered);
//   - Hazbot vs the siblings (amendment 13): Hazbot moves to and points at the
//     control nearest the family, then goes home, while the siblings are on
//     the stage; after each, Hazbot's box (its own pixels: the siblings are
//     not drawn for the two screenshots) overlaps no sibling's body box
//     (asserted);
//   - amendment 18: Hazbot's box overlaps no sign board either, after pointAt
//     and after goHome, and neither spot is stand-aside's least-overlap
//     fallback (asserted). The spot amendment 13's rule alone would give, the
//     board overlap it would have had, and the hand's gap to the control are
//     measured.
// Hazbot presses nothing; the test acts as the student only to pick a sign.
// Notes are printed as `A4-NOTES {json}` lines, attached as annotations and,
// with HAZBOT_A4_OUT set, written to `$HAZBOT_A4_OUT/<page>.json`;
// docs/completion/008-A4.md records them.
import { mkdirSync, writeFileSync } from "node:fs";
import type { Page, TestInfo } from "@playwright/test";
import { PNG } from "pngjs";
import { ANY_ANCHOR_IDS, CBIO_ANCHORS, FLOOD_ANCHORS, FLOOD_BAR_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 600_000;
const OUT = process.env.HAZBOT_A4_OUT;
const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
// Short answers, as a sign holds (a long answer is the stagger layout's job:
// plain boards of 27-33 characters overlapped on wildfire, crocodile over
// rabbit 43.5 x 11.1 px, as FR-D4.md recorded for plain; docs/completion/008-A4.md).
const SIGNS = [
  { sibling: "chick", idea: "idea-1", text: "More makes more." },
  { sibling: "crocodile", idea: "idea-2", text: "It depends." },
  { sibling: "rabbit", idea: "idea-3", text: "The first one." },
];
const PICKED = 1; // the crocodile's board

// Each page, the selector that says it has loaded, and the controls measured:
// every anchor in its simulation's contracts table except containers (flood's
// side panel; wildfire's graph panel and terrain panel). `bar` marks the
// layout's bar controls.
const PAGES: { name: string; url: string; ready: string; controls: readonly string[]; bar: readonly string[] }[] = [
  ...["a1p7", "a2p1", "a4p5"].map((id) => ({
    name: `flood-${id}`,
    url: `/?sim=flooding-model&page=${id}&family=1`,
    ready: '[data-testid="start-stop-button"]',
    controls: Object.keys(FLOOD_ANCHORS).filter((a) => a !== "side-panel"),
    bar: Object.keys(FLOOD_BAR_ANCHORS),
  })),
  ...[
    { id: "a2p1", ready: '[data-test="run-button"]' },
    { id: "a11p2", ready: '[data-test="breed-button"]' },
  ].map(({ id, ready }) => ({
    name: `cbio-${id}`,
    url: `/?sim=connected-bio-spaces&page=${id}&family=1`,
    ready,
    controls: Object.keys(CBIO_ANCHORS),
    bar: [] as string[],
  })),
  {
    name: "wildfire",
    url: "/?family=1",
    ready: '[data-testid="start-button"]',
    controls: ANY_ANCHOR_IDS.filter((a) => a !== "right-panel" && a !== "terrain-panel-container"),
    bar: ["restart-button", "clear-all-button", "terrain-button", "spark-button", "start-button", "fireline-button", "helitack-button"],
  },
];

test.use({ viewport: { width: 1440, height: 900 } });

type Outcome = { ok: boolean; seq: number; code?: string; reason?: string };
const dispatch = (page: Page, action: unknown): Promise<{ accepted: Outcome; completed: Outcome }> =>
  page.evaluate((a) => (window as any).__hazbot.dispatch({ source: "script", action: a }), action);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const fam = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => (window as any).__hazbot.family[f as string](...(a as unknown[])), [fn, args] as const) as Promise<T>;
const anchorRect = (page: Page, id: string): Promise<{ found: boolean; rect?: Rect }> =>
  page.evaluate((a) => (window as any).__hazbot.bridge.anchorRect(a), id);

const r1 = (n: number): number => Math.round(n * 10) / 10;
const rr = (r: Rect): Rect => ({ x: r1(r.x), y: r1(r.y), width: r1(r.width), height: r1(r.height) });
const fromWH = (r: { x: number; y: number; w: number; h: number }): Rect => ({ x: r.x, y: r.y, width: r.w, height: r.h });
const overlap = (a: Rect, b: Rect): { w: number; h: number } | null => {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? { w: r1(w), h: r1(h) } : null;
};
const inside = (p: Point, r: Rect): boolean => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

// Plan 008 amendment 18: how far Hazbot's nearer hand ends from a point and
// from a control's box (0 inside it), px; HAND_GAP (12) is the reach's aim.
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const toBox = (p: Point, r: Rect): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - (r.x + r.width)), Math.max(r.y - p.y, 0, p.y - (r.y + r.height)));
async function handGaps(page: Page, point: Point, control: Rect): Promise<{ toPoint: number; toControl: number }> {
  const hz = (await page.evaluate(() => (window as any).__hazbot.hazbot())) as { handL: Point; handR: Point };
  return {
    toPoint: r1(Math.min(dist(hz.handL, point), dist(hz.handR, point))),
    toControl: r1(Math.min(toBox(hz.handL, control), toBox(hz.handR, control))),
  };
}
// The board overlap Hazbot's box (its extent about the feet) would have at a stand.
const boxOverlaps = (foot: Point, e: { left: number; right: number; up: number; down: number }, rects: (Rect | null)[]) =>
  rects.flatMap((b, i) => {
    const o = b ? overlap({ x: foot.x - e.left, y: foot.y - e.up, width: e.left + e.right, height: e.up + e.down }, b) : null;
    return o ? [{ sibling: SIBLINGS[i]!, ...o }] : [];
  });

const frames = (page: Page): Promise<void> =>
  page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

// Hazbot's on-screen box from its own pixels (as flood-actions.spec.ts): the
// stage canvas is hidden for a second screenshot and the two are compared.
// The stage also draws the family, so the siblings (and their signs) are not
// drawn for both screenshots (`family.setDrawn`, debug only). The pick layer's
// buttons follow the bobbing boards frame by frame, and the picked one has an
// outline, so the layer is hidden too (else its outline moves between the two
// screenshots and is counted as Hazbot).
const pickLayerVisibility = (page: Page, v: string): Promise<void> =>
  page.evaluate((x) => {
    const el = document.querySelector('[data-testid="family-pick"]') as HTMLElement | null;
    if (el) el.style.visibility = x;
  }, v);
async function hazbotBox(page: Page): Promise<Rect | null> {
  await fam(page, "setDrawn", false);
  await pickLayerVisibility(page, "hidden");
  await frames(page);
  const stage = page.locator('[data-testid="hazbot-stage"]');
  try {
    const withHazbot = PNG.sync.read(await page.screenshot());
    await stage.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
    const without = PNG.sync.read(await page.screenshot());
    await stage.evaluate((el) => ((el as HTMLElement).style.visibility = ""));
    const scale = withHazbot.width / page.viewportSize()!.width;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let y = 0; y < withHazbot.height; y++) {
      for (let x = 0; x < withHazbot.width; x++) {
        const i = (y * withHazbot.width + x) * 4;
        const d = Math.max(
          Math.abs(withHazbot.data[i]! - without.data[i]!),
          Math.abs(withHazbot.data[i + 1]! - without.data[i + 1]!),
          Math.abs(withHazbot.data[i + 2]! - without.data[i + 2]!),
        );
        if (d < 40) continue;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
    }
    if (x0 === Infinity) return null;
    return { x: x0 / scale, y: y0 / scale, width: (x1 + 1 - x0) / scale, height: (y1 + 1 - y0) / scale };
  } finally {
    await pickLayerVisibility(page, "");
    await fam(page, "setDrawn", true);
    await frames(page);
  }
}

// Hazbot's box against each on-stage sibling's body box and (amendment 18)
// each sign board on the stage.
async function hazbotVsSiblings(page: Page): Promise<{ hazbot: Rect | null; foot: Point; overlaps: { sibling: string; w: number; h: number }[]; boardOverlaps: { sibling: string; w: number; h: number }[] }> {
  const hazbot = await hazbotBox(page);
  const bodies = await fam<(Rect | null)[]>(page, "bodies");
  const boards = (await fam<({ x: number; y: number; w: number; h: number } | null)[]>(page, "boards")).map((b) => (b ? fromWH(b) : null));
  const foot = (await page.evaluate(() => (window as any).__hazbot.hazbot())).foot as Point;
  const against = (rects: (Rect | null)[]) =>
    hazbot
      ? rects.flatMap((b, i) => {
          const o = b ? overlap(hazbot, b) : null;
          return o ? [{ sibling: SIBLINGS[i]!, ...o }] : [];
        })
      : [];
  return { hazbot: hazbot && rr(hazbot), foot: { x: r1(foot.x), y: r1(foot.y) }, overlaps: against(bodies), boardOverlaps: against(boards) };
}

// The pose is a clip; wait until Hazbot's hands have not moved for three looks.
async function settled(page: Page): Promise<void> {
  let last = "";
  let still = 0;
  for (let waited = 0; waited < 15_000 && still < 3; waited += 250) {
    await page.waitForTimeout(250);
    const hz = await page.evaluate(() => (window as any).__hazbot.hazbot());
    const key = [hz.handL, hz.handR, hz.foot].map((p: Point) => `${Math.round(p.x * 2)},${Math.round(p.y * 2)}`).join(";");
    still = key === last ? still + 1 : 0;
    last = key;
  }
}

function report(info: TestInfo, name: string, notes: unknown): void {
  const json = JSON.stringify(notes);
  console.log(`A4-NOTES ${json}`);
  info.annotations.push({ type: "A4-NOTES", description: json });
  if (OUT) {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(`${OUT}/${name}.json`, `${JSON.stringify(notes, null, 2)}\n`);
  }
}

for (const p of PAGES) {
  test(`${p.name}: enter, three plain signs, a pick, leave; boards, feet, covered controls, Hazbot clear of the siblings`, async ({ page }, info) => {
    test.setTimeout(1_500_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const notes: Record<string, unknown> = { page: p.name, url: p.url, viewport: page.viewportSize() };
    try {

      await page.goto(p.url, { waitUntil: "commit" });
      await expect(page.frameLocator(SIM).locator(p.ready).first()).toBeVisible({ timeout: LOAD_MS });
      // Flood's bridge is ready only once its patched camera is (flood-actions.spec.ts);
      // Connected Bio's and wildfire's pages are ready with their selector (cbio-actions.spec.ts).
      if (p.name.startsWith("flood")) {
        await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
      }
      expect(await page.evaluate(() => (window as any).__hazbot.hazbotReady())).toBe(true);
      await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });
      const sim = (await page.locator(SIM).boundingBox())!;
      notes.sim = rr(sim);
      notes.slots = (await fam<Point[]>(page, "slots")).map((s) => ({ x: r1(s.x), y: r1(s.y) }));

      // Hazbot at home before anyone enters.
      notes.homeBefore = await hazbotVsSiblings(page);

      // ---- enter ----
      const enter = await dispatch(page, { type: "familyEnter", siblings: [...SIBLINGS] });
      expect(enter.accepted).toMatchObject({ ok: true });
      expect(enter.completed).toMatchObject({ ok: true });
      expect(await fam<boolean[]>(page, "offstage")).toEqual([false, false, false]);
      // Hazbot has not moved: does home overlap a sibling who entered onto a slot?
      notes.homeAfterEnter = await hazbotVsSiblings(page);

      // ---- three signs, plain ----
      const show = await dispatch(page, { type: "showSigns", presenter: "sibling", signs: SIGNS, layout: "plain" });
      expect(show.accepted).toMatchObject({ ok: true });
      expect(show.completed).toMatchObject({ ok: true });
      await page.waitForTimeout(800);

      // Board text px >= 14.
      const layouts = await fam<({ px: number; cols: number; rows: number; overflow: boolean } | null)[]>(page, "signLayouts");
      notes.layouts = layouts;
      expect(layouts.every((l) => l !== null)).toBe(true);
      for (const l of layouts) expect.soft(l!.px).toBeGreaterThanOrEqual(14);

      // No overlap between boards.
      const boards = (await fam<({ x: number; y: number; w: number; h: number } | null)[]>(page, "boards")).map((b) => (b ? fromWH(b) : null));
      notes.boards = boards.map((b) => (b ? rr(b) : null));
      expect(boards.every((b) => b !== null)).toBe(true);
      const boardOverlaps: { a: string; b: string; w: number; h: number }[] = [];
      for (let i = 0; i < 3; i++)
        for (let j = i + 1; j < 3; j++) {
          const o = overlap(boards[i]!, boards[j]!);
          if (o) boardOverlaps.push({ a: SIBLINGS[i]!, b: SIBLINGS[j]!, ...o });
        }
      notes.boardOverlaps = boardOverlaps;
      expect.soft(boardOverlaps).toEqual([]);

      // Feet on the stage: inside the simulation's rectangle.
      const feet = await fam<Point[]>(page, "feet");
      notes.feet = feet.map((f) => ({ x: r1(f.x), y: r1(f.y) }));
      for (const f of feet) expect.soft(inside(f, sim), `feet ${JSON.stringify(f)} inside ${JSON.stringify(sim)}`).toBe(true);

      // Which controls a sibling's body box or board covers (measured).
      const bodies = (await fam<(Rect | null)[]>(page, "bodies")).map((b) => b!);
      notes.bodies = bodies.map(rr);
      const controls: Record<string, Rect> = {};
      const absent: string[] = [];
      for (const id of p.controls) {
        const a = await anchorRect(page, id);
        if (a.found && a.rect && a.rect.width > 0 && a.rect.height > 0) controls[id] = a.rect;
        else absent.push(id);
      }
      notes.controls = Object.fromEntries(Object.entries(controls).map(([k, v]) => [k, rr(v)]));
      notes.controlsAbsent = absent;
      const covered: { control: string; bar: boolean; by: string; what: "body" | "board"; w: number; h: number }[] = [];
      for (const [id, r] of Object.entries(controls)) {
        SIBLINGS.forEach((s, i) => {
          const ob = overlap(bodies[i]!, r);
          if (ob) covered.push({ control: id, bar: p.bar.includes(id), by: s, what: "body", ...ob });
          const og = overlap(boards[i]!, r);
          if (og) covered.push({ control: id, bar: p.bar.includes(id), by: s, what: "board", ...og });
        });
      }
      notes.covered = covered;
      // Amendment 16 (owner, 2026-12-01: "Raise the family on CBio"): no control is covered on any page.
      expect.soft(covered).toEqual([]);

      // ---- the student picks a sign (a click on its pick button) ----
      await page.waitForFunction(() => ((window as any).__hazbot.family.hitAreas() ?? []).filter(Boolean).length === 3, undefined, { timeout: 30_000 });
      const target = await page.evaluate((k) => {
        const r = (window as any).__hazbot.family.hitAreas()[k];
        const x = r.x + r.w / 2;
        const y = r.y + r.h / 2;
        return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
      }, PICKED);
      notes.pickClick = { x: r1(target.x), y: r1(target.y), slotUnderPointer: target.slot };
      expect(target.slot).toBe(String(PICKED));
      await page.mouse.click(target.x, target.y);
      await page.waitForFunction((k) => (window as any).__hazbot.family.picked() === k, PICKED, { timeout: 30_000 });
      await page.mouse.move(2, 2);

      // ---- Hazbot vs the siblings (amendment 13) ----
      // The control nearest the middle sibling's feet.
      const mid = feet[1]!;
      const near = Object.entries(controls).sort(
        ([, a], [, b]) => Math.hypot(a.x + a.width / 2 - mid.x, a.y + a.height / 2 - mid.y) - Math.hypot(b.x + b.width / 2 - mid.x, b.y + b.height / 2 - mid.y),
      )[0]![0];
      const resolved = await page.evaluate((a) => (window as any).__hazbot.resolveTarget({ kind: "anchor", id: a }), near);
      // Amendment 18: the boards are obstacles now; amendment 13's rule alone
      // (bodies only) is reported beside it, with the board overlap its box would have had.
      const boardsNow = (await fam<({ x: number; y: number; w: number; h: number } | null)[]>(page, "boards")).map((b) => (b ? fromWH(b) : null));
      const placement = {
        spot: resolved.spot,
        aside: resolved.aside,
        bodiesOnly: { ...resolved.bodiesOnly, boardOverlaps: boxOverlaps(resolved.bodiesOnly.stand, resolved.extent, boardsNow) },
        extent: resolved.extent,
      };
      const before = (await record(page)).at(-1)?.seq ?? 0;
      const moved = await dispatch(page, { type: "moveTo", target: { kind: "anchor", id: near } });
      // Where the feet went, and what the rule says at that moment (the boards bob,
      // so the spot moveTo chose can differ from the one resolved before it).
      const afterMove = {
        foot: (await page.evaluate(() => (window as any).__hazbot.hazbot())).foot as Point,
        resolved: await page.evaluate((a) => (window as any).__hazbot.resolveTarget({ kind: "anchor", id: a }), near),
        boards: await fam(page, "boards"),
        bodies: await fam(page, "bodies"),
      };
      const pointed = await dispatch(page, { type: "pointAt", target: { kind: "anchor", id: near } });
      expect(moved.completed).toMatchObject({ ok: true });
      expect(pointed.completed).toMatchObject({ ok: true });
      await settled(page);
      const atControl = await hazbotVsSiblings(page);
      const hand = await handGaps(page, resolved.point, controls[near]!);
      notes.pointAt = { control: near, stand: resolved.stand, ...placement, afterMove, hand, ...atControl };
      expect(atControl.hazbot).not.toBeNull();
      expect.soft(atControl.overlaps).toEqual([]);
      // Amendment 18: clear of the boards too, and placed by a clear candidate
      // (the least-overlap fallback is a bail-out, not a pass).
      expect.soft(atControl.boardOverlaps).toEqual([]);
      expect.soft(resolved.aside).not.toBe("fallback");

      const homeSpot = await page.evaluate(() => (window as any).__hazbot.homeSpot());
      const home = await dispatch(page, { type: "goHome" });
      expect(home.completed).toMatchObject({ ok: true });
      await settled(page);
      const atHome = await hazbotVsSiblings(page);
      notes.goHome = { homePoint: notes.homeBefore && (notes.homeBefore as { foot: Point }).foot, homeSpot, ...atHome };
      expect(atHome.hazbot).not.toBeNull();
      expect.soft(atHome.overlaps).toEqual([]);
      expect.soft(atHome.boardOverlaps).toEqual([]);
      expect.soft(homeSpot.aside).not.toBe("fallback");
      // Hazbot pressed nothing.
      expect((await record(page)).filter((e) => e.seq > before && e.kind === "student-event")).toEqual([]);

      // ---- leave ----
      const leave = await dispatch(page, { type: "familyLeave", siblings: [...SIBLINGS] });
      expect(leave.accepted).toMatchObject({ ok: true });
      expect(leave.completed).toMatchObject({ ok: true });
      expect(await fam<boolean[]>(page, "offstage")).toEqual([true, true, true]);

      // ---- the record ----
      const entries = await record(page);
      for (const [name, out, type] of [["enter", enter, "familyEnter"], ["show", show, "showSigns"], ["leave", leave, "familyLeave"]] as const) {
        const e = entries.find((x) => x.seq === out.accepted.seq);
        expect(e, name).toMatchObject({ kind: "action-dispatched", source: "script", action: { type } });
      }
      const picks = entries.filter((e) => e.kind === "sign-pick");
      expect(picks).toHaveLength(1);
      expect(picks[0]).toMatchObject({ actor: "student", sibling: SIGNS[PICKED]!.sibling, slot: PICKED, idea: SIGNS[PICKED]!.idea, text: SIGNS[PICKED]!.text, shownSeq: show.accepted.seq });
      expect(entries.filter((e) => e.kind === "action-rejected")).toEqual([]);
      expect(errors).toEqual([]);
    } finally {
      notes.pageErrors = errors;
      report(info, p.name, notes);
    }
  });
}
