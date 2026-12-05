// The inspector (docs/completion/inspector.md) on the real surface.
//  1. Without `inspect=1` nothing of it exists.
//  2. With `?engine=causal&inspect=1` at 1440×900: it is docked beside the
//     simulation, never over it (open or collapsed); placing a spark makes a
//     `support` row appear in the Record view and the Policy view shows row 1
//     as fired; exporting yields JSONL with one line per record entry; loading
//     that file shows the same number of record rows under a "loaded file"
//     banner.
//  3. (Only with INSPECTOR_SHOTS=1.) A session with one completed run and a
//     question answered, and a screenshot of each view, written to
//     docs/completion/inspector-shots/.
import { mkdirSync, readFileSync } from "node:fs";
import type { FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

interface Point { x: number; y: number }
interface Box { x: number; y: number; width: number; height: number }
const SIM = '[data-testid="sim-frame"]';
const SPARKS: Point[] = [{ x: 60, y: 80 }, { x: 180, y: 80 }];
const SHOTS = new URL("../../../docs/completion/inspector-shots/", import.meta.url);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

async function boot(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  return sim;
}

async function placeSpark(page: Page, sim: FrameLocator, spark: Point): Promise<void> {
  await sim.locator('[data-testid="spark-button"]').click();
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
  const at = await h<Point>(page, "bridge.projectCell", spark);
  await clickAsStudent(page, at.x, at.y);
}

const right = (b: Box) => b.x + b.width;

test.use({ viewport: { width: 1440, height: 900 } });

test("without the switch no inspector element exists", async ({ page }) => {
  await page.goto("/?engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  // Give a dynamic import every chance to have happened.
  await page.waitForTimeout(2000);
  expect(await page.getByTestId("inspector").count()).toBe(0);
  expect(await page.locator("#hazbot-inspector, style[data-inspector], .hi").count()).toBe(0);
  expect(await page.evaluate(() => (window as any).__hazbot.inspector)).toBeUndefined();
  expect(await page.evaluate(() => document.body.classList.contains("hi-docked"))).toBe(false);
});

test("with the switch: live record, policy row 1 fired, export and load", async ({ page }) => {
  test.setTimeout(1_500_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "/?engine=causal&inspect=1");
  const inspector = page.getByTestId("inspector");
  await expect(inspector).toBeVisible();
  await expect(page.getByTestId("inspector-source")).toContainText("Live session");
  await expect(page.getByTestId("inspector-loaded-banner")).toBeHidden();

  // Docked beside the simulation: the frame ends where the drawer begins, open and collapsed.
  const frameBox = async () => (await page.locator(SIM).boundingBox())!;
  const openFrame = await frameBox();
  const openDrawer = (await inspector.boundingBox())!;
  expect(right(openFrame)).toBeLessThanOrEqual(openDrawer.x);
  await page.getByTestId("inspector-collapse").click();
  await expect(page.getByTestId("inspector-expand")).toBeVisible();
  const stripBox = (await inspector.boundingBox())!;
  expect(stripBox.width).toBeLessThanOrEqual(28);
  await expect.poll(async () => (await frameBox()).width).toBeGreaterThan(openFrame.width);
  expect(right(await frameBox())).toBeLessThanOrEqual(stripBox.x);
  await page.getByTestId("inspector-expand").click();
  await expect(page.getByTestId("inspector-tab-record")).toBeVisible();
  await expect.poll(async () => right(await frameBox())).toBeLessThanOrEqual((await inspector.boundingBox())!.x);

  // ---- a spark: a `support` row appears in the Record view
  await placeSpark(page, sim, SPARKS[0]!);
  const supportRow = page.locator('[data-testid="inspector-record-row"][data-kind="support"]').first();
  await expect(supportRow).toBeVisible({ timeout: 60_000 });
  await expect(supportRow).toContainText("predict → thinking-box @ rung 1");
  const supportSeq = Number(await supportRow.getAttribute("data-seq"));
  // Its JSON on click.
  await supportRow.click();
  await expect(page.getByTestId("inspector-json")).toContainText('"kind": "support"');
  await expect(page.getByTestId("inspector-json")).toContainText('"presenter": "hazbot"');
  // Mouse enter/leave rows are hidden by default (owner, 2026-11-23).
  expect(await page.locator('[data-testid="inspector-record-row"]', { hasText: /SimulationMouse(Enter|Leave)/ }).count()).toBe(0);

  // ---- the Policy view: the evaluation that produced that support shows row 1 fired
  await page.getByTestId("inspector-tab-policy").click();
  await page.getByTestId("inspector-eval").selectOption(String(supportSeq));
  const row1 = page.locator('[data-testid="inspector-policy-row"][data-row="1"]');
  await expect(row1).toHaveAttribute("data-status", "fired");
  await expect(row1).toContainText("FIRED");
  await expect(row1).toContainText("predict → thinking-box, from ladder rung 1 up to 6");
  // The other seven rows are each explained.
  await expect(page.locator('[data-testid="inspector-policy-row"]')).toHaveCount(8);
  await expect(page.getByTestId("inspector-fired-keys")).toContainText(/1:\d+|none/);
  // Now, the engine's own fired set holds row 1's key.
  await page.getByTestId("inspector-eval").selectOption("now");
  await expect(page.getByTestId("inspector-fired-keys")).toContainText(String(await h<string[]>(page, "engine.fired").then((f) => f[0])));

  // ---- export: one line per record entry
  let lines = -1;
  for (let attempt = 0; attempt < 5 && lines < 0; attempt++) {
    const before = (await h<unknown[]>(page, "record")).length;
    const download = page.waitForEvent("download");
    await page.getByTestId("inspector-export").click();
    const file = await (await download).path();
    const after = (await h<unknown[]>(page, "record")).length;
    const text = readFileSync(file, "utf8");
    if (before !== after) continue; // the record moved under the click: try again
    const n = text.split("\n").filter((l) => l !== "").length;
    expect(text.endsWith("\n")).toBe(true);
    expect(n).toBe(before);
    expect((await h<any>(page, "inspector")).exported).toBe(before);
    lines = n;
    // ---- load the same file: the same number of record rows, under a banner
    await page.getByTestId("inspector-load-input").setInputFiles(file);
  }
  expect(lines).toBeGreaterThan(0);
  const banner = page.getByTestId("inspector-loaded-banner");
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("LOADED FILE");
  await expect(banner).toContainText(`${lines} entries`);
  await expect(page.getByTestId("inspector-source")).toContainText("Loaded file");
  await page.getByTestId("inspector-tab-record").click();
  // Show the mouse enter/leave rows (hidden by default) so every line has a row.
  const mouseChip = page.getByTestId("inspector-filter-mouse");
  if ((await mouseChip.getAttribute("aria-pressed")) === "false") await mouseChip.click();
  await expect(page.locator('[data-testid="inspector-record-row"]')).toHaveCount(lines);
  expect(await h<any>(page, "inspector")).toMatchObject({ mode: "loaded", entries: lines, rows: lines });
  // The live record goes on underneath; the loaded view does not move with it.
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-testid="inspector-record-row"]')).toHaveCount(lines);
  // Back to live.
  await page.getByTestId("inspector-back-live").click();
  await expect(banner).toBeHidden();
  await expect(page.getByTestId("inspector-source")).toContainText("Live session");
  expect(errors).toEqual([]);
});

test("screenshots of each view mid-session (INSPECTOR_SHOTS=1)", async ({ page }) => {
  test.skip(process.env.INSPECTOR_SHOTS !== "1", "set INSPECTOR_SHOTS=1 to write docs/completion/inspector-shots/");
  test.setTimeout(60 * 60_000);
  mkdirSync(SHOTS, { recursive: true });
  const shot = (name: string) => page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
  const sim = await boot(page, "/?engine=causal&inspect=1");
  for (const s of SPARKS) await placeSpark(page, sim, s);
  await expect(page.locator('[data-testid="inspector-record-row"][data-kind="support"]').first()).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(1500);
  await page.getByTestId("inspector-tab-ladder").click();
  await page.waitForTimeout(1200);
  await shot("1-ladder-episode-open");
  // A run with the default (identical) zones, to burn-out.
  const ended = async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(700, 880);
  await expect.poll(ended, { timeout: 40 * 60_000, intervals: [2000] }).toBeGreaterThan(0);
  // The page asks what the student was trying to find out; answer it.
  const card = page.getByTestId("engine-card");
  await expect(card).toBeVisible({ timeout: 120_000 });
  await page.getByTestId("inspector-tab-policy").click();
  await page.waitForTimeout(800);
  await shot("2-policy-question-asked");
  await page.getByTestId("engine-card-option-find-out").click();
  await expect
    .poll(async () => (await h<any[]>(page, "record")).filter((e) => e.kind === "support" && e.intent === "nameGap").length, { timeout: 60_000 })
    .toBeGreaterThan(0);
  await page.waitForTimeout(3000);
  await page.getByTestId("inspector-tab-record").click();
  await page.waitForTimeout(800);
  await shot("3-record");
  await page.locator('[data-testid="inspector-record-row"][data-kind="elicitation"]').last().click();
  await page.waitForTimeout(400);
  await shot("4-record-json");
  await page.getByTestId("inspector-tab-runs").click();
  await page.waitForTimeout(600);
  await shot("5-runs");
  await page.getByTestId("inspector-tab-learner").click();
  await page.waitForTimeout(600);
  await shot("6-learner");
  await page.getByTestId("inspector-tab-policy").click();
  await page.waitForTimeout(600);
  await shot("7-policy-now");
  await page.getByTestId("inspector-tab-ladder").click();
  await page.waitForTimeout(600);
  await shot("8-ladder");
  // A past session, loaded: the fair-test fixture.
  await page.getByTestId("inspector-load-input").setInputFiles(new URL("../../../fixtures/wildfire-model/engine/fair-test-drought.jsonl", import.meta.url).pathname);
  await page.getByTestId("inspector-tab-learner").click();
  await page.waitForTimeout(600);
  await shot("9-loaded-learner");
  await page.getByTestId("inspector-tab-runs").click();
  await page.waitForTimeout(600);
  await shot("10-loaded-runs");
  await page.getByTestId("inspector-collapse").click();
  await page.waitForTimeout(800);
  await shot("11-collapsed");
});

test("Start over erases only the record's keys, after a second click, and reloads", async ({ page }) => {
  await boot(page, "/?engine=causal&inspect=1");
  await page.evaluate(() => {
    localStorage.setItem("hazbot.evidence.v1.999999", "{}");
    localStorage.setItem("not-ours.keep", "1");
  });
  const btn = page.getByTestId("inspector-start-over");
  await btn.click();
  await expect(btn).toHaveText("Click again to erase");
  expect(await page.evaluate(() => localStorage.getItem("hazbot.evidence.v1.999999"))).toBe("{}");
  await Promise.all([page.waitForEvent("framenavigated", { predicate: (f) => f === page.mainFrame() }), btn.click()]);
  await page.waitForLoadState("domcontentloaded");
  expect(await page.evaluate(() => localStorage.getItem("hazbot.evidence.v1.999999"))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("not-ours.keep"))).toBe("1");
});

test("with model= in the URL the Policy view warns that the built-in policy is off", async ({ page }) => {
  await boot(page, "/?engine=causal&inspect=1&model=recorded:none-such");
  await page.getByTestId("inspector-tab-policy").click();
  await expect(page.getByTestId("inspector-policy-off")).toContainText("model=recorded:none-such");
});
