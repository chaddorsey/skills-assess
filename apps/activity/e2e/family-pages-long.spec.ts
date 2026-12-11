// Plan 008 amendment 17: do plan 007's approved statements (full sentences,
// up to 118 characters) fit on the family's signs, legibly and without
// collisions, on every simulation page?
//
// 1. "the bank in the browser": on the wildfire page, every snapshotted
//    statement (src/features/sign-length.statements.json) is laid out for
//    each sibling by the page itself (`__hazbot.family.layoutText`, the real
//    canvas measurer and the page's stagger options) and compared with the
//    Node check (`signFits` over `sign-length.metrics.json`): identical cells,
//    text size, lines and overflow, or the Node check is not faithful. With
//    HAZBOT_WRITE_SIGN_METRICS=1 it first rewrites the metrics file from this
//    browser (per-character advances and pair kerning, 14..18 px by 0.5, and
//    the page's cell px and slot gap).
// 2. One test per page (A4's six: flood A1P7, A2P1, A4P5; Connected Bio A2P1,
//    A11P2; wildfire), at 1440 x 900, `?family=1`, dispatched as `script`:
//    familyEnter (all three); showSigns with the three longest statements
//    (chick ST-W-021, 118 chars; crocodile ST-W-011, 117; rabbit ST-W-002,
//    112) in the `stagger` layout; a student pick; Hazbot moveTo + pointAt the
//    control nearest the family, then goHome; familyLeave. Asserted, as A4
//    (e2e/family-pages.spec.ts) plus two:
//    - board text >= 14 px, and no overflow (every word shown);
//    - no two boards overlap;
//    - every board wholly inside the simulation's rectangle;
//    - each sibling's feet inside the simulation's rectangle;
//    - no control of the page's anchor table (top controls included: flood's
//      maps/graph/gauge tabs and zoom, Connected Bio's explore-options and
//      backpack) covered by a sibling's body box or board;
//    - Hazbot's box overlaps no sibling's body box after pointAt and goHome;
//    - amendment 18: nor any sign board, and neither spot is stand-aside's
//      least-overlap fallback (the hand's gap to the control is measured).
// Notes are printed as `SIGN-LENGTH-NOTES {json}` lines, attached as
// annotations and, with HAZBOT_A4_OUT set, written to
// `$HAZBOT_A4_OUT/long-<page>.json`; docs/completion/008-sign-length.md
// records them.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page, TestInfo } from "@playwright/test";
import { PNG } from "pngjs";
import { ANY_ANCHOR_IDS, CBIO_ANCHORS, FLOOD_ANCHORS, FLOOD_BAR_ANCHORS, FLOOD_SIGN_WORDINGS, INTRO_STATEMENTS, WILDFIRE_SIGN_WORDINGS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { signFits, tableMeasure, type SignMetrics } from "../src/features/sign-length";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 600_000;
const OUT = process.env.HAZBOT_A4_OUT;
const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
const BANK_FILE = fileURLToPath(new URL("../src/features/sign-length.statements.json", import.meta.url));
const METRICS_FILE = fileURLToPath(new URL("../src/features/sign-length.metrics.json", import.meta.url));
const bank = JSON.parse(readFileSync(BANK_FILE, "utf8")) as { provenance: { commit: string }; statements: { id: string; text: string }[] };
const textOf = (id: string): string => bank.statements.find((s) => s.id === id)!.text;
// The three longest statements; the longest on the smallest board (the chick's).
const SIGNS = [
  { sibling: "chick", idea: "ST-W-021", text: textOf("ST-W-021") },
  { sibling: "crocodile", idea: "ST-W-011", text: textOf("ST-W-011") },
  { sibling: "rabbit", idea: "ST-W-002", text: textOf("ST-W-002") },
];
const PICKED = 1; // the crocodile's board

// As e2e/family-pages.spec.ts (A4): every anchor in the page's contracts table
// except containers.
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
/** How far `a` sticks out of `r` on each side, px (all zero when wholly inside). */
const outside = (a: Rect, r: Rect) => ({
  left: r1(Math.max(0, r.x - a.x)),
  top: r1(Math.max(0, r.y - a.y)),
  right: r1(Math.max(0, a.x + a.width - (r.x + r.width))),
  bottom: r1(Math.max(0, a.y + a.height - (r.y + r.height))),
});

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

// Hazbot's on-screen box from its own pixels, as e2e/family-pages.spec.ts.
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
  // boardOverlaps: asserted since amendment 18 (boards are stand-aside obstacles)
  return { hazbot: hazbot && rr(hazbot), foot: { x: r1(foot.x), y: r1(foot.y) }, overlaps: against(bodies), boardOverlaps: against(boards) };
}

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
  console.log(`SIGN-LENGTH-NOTES ${json}`);
  info.annotations.push({ type: "SIGN-LENGTH-NOTES", description: json });
  if (OUT) {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(`${OUT}/long-${name}.json`, `${JSON.stringify(notes, null, 2)}\n`);
  }
}

async function openPage(page: Page, p: { name: string; url: string; ready: string }): Promise<void> {
  await page.goto(p.url, { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator(p.ready).first()).toBeVisible({ timeout: LOAD_MS });
  if (p.name.startsWith("flood")) {
    await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  }
  expect(await page.evaluate(() => (window as any).__hazbot.hazbotReady())).toBe(true);
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });
}

test("the bank in the browser: the page lays every statement out as the Node check does", async ({ page }, info) => {
  test.setTimeout(900_000);
  await openPage(page, PAGES.find((p) => p.name === "wildfire")!);
  const texts = bank.statements.map((s) => s.text);
  const cellPx = await fam<number[]>(page, "cellPx");
  const slots = await fam<Point[]>(page, "slots");
  const gap = slots[1]!.x - slots[0]!.x;

  if (process.env.HAZBOT_WRITE_SIGN_METRICS === "1") {
    // The page's canvas measurer, reproduced: `${600} ${px}px system-ui, sans-serif`
    // (packages/stage/src/sign-text.ts canvasMeasure). Characters: every one in the
    // bank, plus the space, the hyphen and the ellipsis the layout adds. Pairs: every
    // adjacent pair in the bank, and every character before a hyphen or an ellipsis.
    // Plan 012 G13c: the bank here also takes the approved sign wordings (contracts'
    // sign-wordings.ts), so their characters and pairs are captured too and the Node
    // check can measure them (src/features/sign-wording-length.test.ts). Capture only:
    // the browser comparison below still covers the statement snapshot alone.
    const sizes = await page.evaluate((all: string[]) => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      const m = (t: string, px: number) => {
        ctx.font = `600 ${px}px system-ui, sans-serif`;
        return ctx.measureText(t).width;
      };
      const chars = [...new Set(all.join("") + " -…")].sort();
      const pairs = new Set<string>();
      for (const t of all) for (let i = 0; i + 1 < t.length; i++) pairs.add(t.slice(i, i + 2));
      for (const c of chars) for (const e of ["-", "…"]) pairs.add(c + e);
      const out: Record<string, { adv: Record<string, number>; kern: Record<string, number> }> = {};
      for (let px = 14; px <= 18; px += 0.5) {
        const adv = Object.fromEntries(chars.map((c) => [c, m(c, px)]));
        const kern: Record<string, number> = {};
        for (const q of [...pairs].sort()) {
          const k = m(q, px) - adv[q[0]!]! - adv[q[1]!]!;
          if (Math.abs(k) > 1e-9) kern[q] = k;
        }
        out[String(px)] = { adv, kern };
      }
      return out;
      // Plan 030 BR (docs/completion/030-BR.md; 030-R4.md "A browser capture run is owed"): + the intro-only statements
      // (contracts INTRO_STATEMENTS, ST-FI-001..005), so their characters (ST-FI-001's capital "E") and pairs are captured.
    }, [...texts, ...Object.values(WILDFIRE_SIGN_WORDINGS), ...Object.values(FLOOD_SIGN_WORDINGS), ...INTRO_STATEMENTS.map((s) => s.words)]);
    const browser = await page.evaluate(() => navigator.userAgent);
    const written: SignMetrics = {
      provenance: {
        written: new Date().toISOString(),
        by: "apps/activity/e2e/family-pages-long.spec.ts with HAZBOT_WRITE_SIGN_METRICS=1",
        browser,
        platform: process.platform,
        font: "600 <px>px system-ui, sans-serif (canvasMeasure)",
        page: "/?family=1 (wildfire), viewport 1440 x 900",
        statements: bank.provenance.commit,
        // Plan 012 G13c: the sign wordings captured with the bank (their pairs are captured).
        signWordings: [...Object.values(WILDFIRE_SIGN_WORDINGS), ...Object.values(FLOOD_SIGN_WORDINGS)],
        // Plan 030 BR: the intro-only statements captured with them (src/features/intro-statement-length.test.ts reads it).
        introStatements: INTRO_STATEMENTS.map((s) => s.words),
      },
      cellPx: Object.fromEntries(SIBLINGS.map((s, i) => [s, cellPx[i]!])),
      gap,
      sizes,
    };
    writeFileSync(METRICS_FILE, `${JSON.stringify(written, null, 1)}\n`);
    info.annotations.push({ type: "metrics", description: "rewritten; re-run without HAZBOT_WRITE_SIGN_METRICS to compare" });
    return;
  }

  const m = JSON.parse(readFileSync(METRICS_FILE, "utf8")) as SignMetrics;
  expect(cellPx).toEqual(SIBLINGS.map((s) => m.cellPx[s]));
  expect(gap).toBe(m.gap);
  const measure = tableMeasure(m);
  const mismatches: unknown[] = [];
  const pxDiffs: unknown[] = [];
  let compared = 0;
  for (const s of bank.statements) {
    for (let i = 0; i < SIBLINGS.length; i++) {
      for (const layout of ["stagger", "plain"] as const) {
        const node = signFits(s.text, m.cellPx[SIBLINGS[i]!]!, measure, layout, m.gap);
        const px = layout === "stagger" ? await fam<number>(page, "sharedPx", SIBLINGS.map((_, k) => (k === i ? s.text : null))) : undefined;
        const real = await fam<{ cols: number; rows: number; px: number; lines: string[]; overflow: boolean }>(page, "layoutText", i, s.text, layout, px);
        compared++;
        // Cells, lines and overflow must be identical. Text px: stagger's is a half-pixel
        // step and must be identical; plain's is a bisection between 18 and 14 that
        // stops within 0.1 px (sign-text.ts), and the table interpolates between
        // half pixels, so plain's px may differ by less than 0.1.
        const dpx = Math.abs(real.px - node.px);
        const same = real.cols === node.cols && real.rows === node.rows && real.lines.length === node.lines && real.overflow === node.overflow && (layout === "stagger" ? dpx < 1e-9 : dpx < 0.1);
        if (dpx > 1e-9) pxDiffs.push({ id: s.id, sibling: SIBLINGS[i], layout, node: node.px, real: real.px });
        if (!same) mismatches.push({ id: s.id, sibling: SIBLINGS[i], layout, node, real: { ...real, lines: real.lines.length } });
      }
    }
  }
  const notes = { compared, mismatches, pxDiffs, cellPx, gap };
  console.log(`SIGN-LENGTH-NOTES ${JSON.stringify(notes)}`);
  info.annotations.push({ type: "SIGN-LENGTH-NOTES", description: JSON.stringify(notes) });
  expect(mismatches).toEqual([]);
});

for (const p of PAGES) {
  test(`${p.name}: the three longest statements in stagger; text, overflow, overlaps, boards and feet inside the simulation, covered controls, Hazbot clear`, async ({ page }, info) => {
    test.setTimeout(1_500_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const notes: Record<string, unknown> = { page: p.name, url: p.url, viewport: page.viewportSize(), signs: SIGNS.map((s) => ({ sibling: s.sibling, idea: s.idea, chars: s.text.length })) };
    try {
      await openPage(page, p);
      const sim = (await page.locator(SIM).boundingBox())!;
      notes.sim = rr(sim);
      notes.slots = (await fam<Point[]>(page, "slots")).map((s) => ({ x: r1(s.x), y: r1(s.y) }));

      // ---- enter ----
      const enter = await dispatch(page, { type: "familyEnter", siblings: [...SIBLINGS] });
      expect(enter.accepted).toMatchObject({ ok: true });
      expect(enter.completed).toMatchObject({ ok: true });
      expect(await fam<boolean[]>(page, "offstage")).toEqual([false, false, false]);

      // ---- the three longest statements, stagger ----
      const show = await dispatch(page, { type: "showSigns", presenter: "sibling", signs: SIGNS, layout: "stagger" });
      expect(show.accepted).toMatchObject({ ok: true });
      expect(show.completed).toMatchObject({ ok: true });
      await page.waitForTimeout(800);

      // Text >= 14 px; no overflow.
      const layouts = await fam<({ px: number; cols: number; rows: number; overflow: boolean } | null)[]>(page, "signLayouts");
      notes.layouts = layouts;
      expect(layouts.every((l) => l !== null)).toBe(true);
      for (const l of layouts) {
        expect.soft(l!.px).toBeGreaterThanOrEqual(14);
        expect.soft(l!.overflow).toBe(false);
      }

      // Boards: no overlap; wholly inside the simulation's rectangle.
      const boards = (await fam<({ x: number; y: number; w: number; h: number } | null)[]>(page, "boards")).map((b) => (b ? fromWH(b) : null));
      notes.boards = boards.map((b) => (b ? rr(b) : null));
      expect(boards.every((b) => b !== null)).toBe(true);
      notes.upperRowTop = r1(Math.min(...boards.map((b) => b!.y)));
      const boardOverlaps: { a: string; b: string; w: number; h: number }[] = [];
      for (let i = 0; i < 3; i++)
        for (let j = i + 1; j < 3; j++) {
          const o = overlap(boards[i]!, boards[j]!);
          if (o) boardOverlaps.push({ a: SIBLINGS[i]!, b: SIBLINGS[j]!, ...o });
        }
      notes.boardOverlaps = boardOverlaps;
      expect.soft(boardOverlaps).toEqual([]);
      const boardsOut = boards.flatMap((b, i) => {
        const o = outside(b!, sim);
        return o.left || o.top || o.right || o.bottom ? [{ sibling: SIBLINGS[i]!, ...o }] : [];
      });
      notes.boardsOutsideSim = boardsOut;
      expect.soft(boardsOut).toEqual([]);

      // Feet inside the simulation's rectangle.
      const feet = await fam<Point[]>(page, "feet");
      notes.feet = feet.map((f) => ({ x: r1(f.x), y: r1(f.y) }));
      for (const f of feet) expect.soft(inside(f, sim), `feet ${JSON.stringify(f)} inside ${JSON.stringify(sim)}`).toBe(true);

      // No control covered by a body box or a board.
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
      expect.soft(covered).toEqual([]);

      // ---- the student picks a sign ----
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
      notes.goHome = { homeSpot, ...atHome };
      expect(atHome.hazbot).not.toBeNull();
      expect.soft(atHome.overlaps).toEqual([]);
      expect.soft(atHome.boardOverlaps).toEqual([]);
      expect.soft(homeSpot.aside).not.toBe("fallback");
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
