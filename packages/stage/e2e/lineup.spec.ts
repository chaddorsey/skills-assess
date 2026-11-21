// End-to-end check of the family line-up (plan Unit F6) on test-page/lineup.html
// at 1280 x 800: Hazbot plus the chick, crocodile and rabbit on one stage.
//
// The page is opened with ?manual (no frame loop) and its fixed timeline (frames at 60 Hz:
// idles at 0, signs at 30/60/90, the chick's thrust at 420, bob-free settling at
// 720) is advanced by hand to frame 1320, the settled frame. Positions are
// projected through the camera. The thresholds are the plan's and are fixed.
//
// Feet: the lowest projected point (largest viewport y) of every skinned vertex
// whose heaviest bone weight is foot_L or foot_R, posed; the same measure for all
// four characters; the ground line is y = 660 (where the page places every foot
// point, and where its #ground rule is drawn).
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "../../../tools/e2e/fixtures";

const OUT = fileURLToPath(new URL("../../../docs/completion/F6-lineup.png", import.meta.url));
const SETTLED_FRAME = 1320;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handle = any;

test("line-up: four characters load, boards clear each other and every visor, feet on the ground, under 4.5 MB, localhost only", async ({ page }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  const requests: string[] = [];
  const glbBytes: Record<string, number> = {};
  const pending: Promise<void>[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => requests.push(r.url()));
  page.on("response", (r) => {
    if (new URL(r.url()).pathname.endsWith(".glb")) pending.push(r.body().then((b) => void (glbBytes[new URL(r.url()).pathname] = (glbBytes[new URL(r.url()).pathname] ?? 0) + b.length)));
  });

  await page.goto("/lineup.html?manual");
  await page.waitForFunction(() => (window as Handle).__lineup !== undefined);
  // all four characters load and pass their contracts (Character.load runs checkRig;
  // FamilyCharacter.load runs checkRig + checkFamilyRig and rejects on a problem)
  const loaded = await page.evaluate(async () => {
    const t = (window as Handle).__lineup;
    t.stopLoop();
    const cast = await t.ready;
    return Object.fromEntries(Object.entries(cast).map(([k, c]: [string, Handle]) => [k, { family: c.manifest !== undefined, scale: c.manifest?.scale ?? null, unitPixels: c.unitPixels ?? null }]));
  });
  console.log("[lineup] loaded:", JSON.stringify(loaded));
  expect(Object.keys(loaded).sort()).toEqual(["chick", "crocodile", "hazbot", "rabbit"]);
  await expect(page.getByTestId("status")).toHaveText("loaded");

  // the fixed timeline up to just before settling: feet with the ambient bob, for the record
  for (let f = 0; f < 700; f += 100) await page.evaluate((n) => (window as Handle).__lineup.advance(n), 100);
  const bobbing = await page.evaluate(async () => {
    const t = (window as Handle).__lineup;
    const cast = await t.ready;
    return Object.fromEntries(Object.entries(cast).map(([k, c]: [string, Handle]) => [k, t.feetBottom(c) - t.GROUND_Y]));
  });
  console.log("[lineup] frame 700 (ambient bob on), feet minus ground px:", JSON.stringify(bobbing));
  await page.evaluate((n) => (window as Handle).__lineup.advance(n), 20); // to frame 720
  for (let f = 720; f < SETTLED_FRAME; f += 100) await page.evaluate((n) => (window as Handle).__lineup.advance(n), Math.min(100, SETTLED_FRAME - f));

  const m = await page.evaluate(async () => {
    const t = (window as Handle).__lineup;
    const cast = await t.ready;
    t.stage.render();
    const visors: Record<string, Handle> = {};
    const feet: Record<string, number> = {};
    for (const [k, c] of Object.entries(cast) as [string, Handle][]) {
      visors[k] = t.visorRect(c);
      feet[k] = t.feetBottom(c) - t.GROUND_Y;
    }
    const boards: Record<string, Handle> = {};
    const signs: Record<string, Handle> = {};
    for (const id of t.ANIMALS) {
      const s = cast[id].sign;
      boards[id] = t.rectOfWorld(s.boardCorners());
      signs[id] = { state: s.state, hand: s.hand, clip: cast[id].signClip };
    }
    return { frame: t.frame, settled: t.settled, done: { ...t.done }, visors, feet, boards, signs };
  });
  console.log("[lineup] settled:", JSON.stringify(m));
  expect(m.frame).toBe(SETTLED_FRAME);
  expect(m.settled).toBe(true);
  expect(m.done).toEqual({ "chick-sign": true, "crocodile-sign": true, "rabbit-sign": true, "chick-thrust": true });
  for (const id of ["chick", "crocodile", "rabbit"]) expect(m.signs[id].state).toBe("hold");

  const hit = (a: Handle, b: Handle) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // no two boards' projected rectangles intersect
  const ids = Object.keys(m.boards);
  const boardPairs: string[] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (hit(m.boards[ids[i]!], m.boards[ids[j]!])) boardPairs.push(`${ids[i]}/${ids[j]}`);
  expect(boardPairs).toEqual([]);
  // no board intersects any character's visor (all four visors)
  const visorHits: string[] = [];
  for (const b of ids) for (const v of Object.keys(m.visors)) if (hit(m.boards[b], m.visors[v])) visorHits.push(`${b} board / ${v} visor`);
  expect(visorHits).toEqual([]);
  // feet within 2 px of the ground line
  for (const [k, d] of Object.entries(m.feet) as [string, number][]) expect(Math.abs(d), `${k} feet minus ground`).toBeLessThanOrEqual(2);

  // the picture, from the settled frame
  mkdirSync(fileURLToPath(new URL("../../../docs/completion/", import.meta.url)), { recursive: true });
  await page.screenshot({ path: OUT });

  // bytes of the four GLBs, as actually fetched
  await Promise.all(pending);
  const total = Object.values(glbBytes).reduce((a, b) => a + b, 0);
  console.log("[lineup] glb bytes:", JSON.stringify(glbBytes), "total", total);
  expect(Object.keys(glbBytes).length).toBe(4);
  expect(total).toBeLessThan(4_500_000);

  // nothing leaves localhost
  const hosts = [...new Set(requests.map((u) => new URL(u).hostname))];
  console.log("[lineup] request hosts:", JSON.stringify(hosts), requests.length, "requests");
  expect(hosts.every((h) => h === "localhost" || h === "127.0.0.1")).toBe(true);
  expect(errors).toEqual([]);
});
