// Plan 022, unit ER3 (K9, K10): seeded draws and the state hook, measured in the browser.
//
// For field-one-plant-variation, hawk-rabbit-evolution and dam-plants-rabbits (plan 022 ER3 "Done when"): two loads
// of our own page with seed=7 and the same presses give equal `hazbotRun.digests()` at ticks 50 and 100, and a load
// with seed=8 gives a different digest at tick 100; the shell's `ModelLoaded` reports seed 7.
//
// The activity does not pass a seed to the frame, so the frame (/sim/evolution-readiness/index.html?model=<id>&seed=<n>)
// is loaded inside a minimal host page the test serves (HOST_HTML): it answers iframe-phone's hello and keeps every
// `log` the shell posts. (Not the frame page alone: with no parent, iframe-phone shakes hands with its own window and
// the library's play/stop/reset echoes come back to it as host commands, starting a second run loop and resetting
// twice.)
//
// The presses are a student's, all made before Play (so no press falls between two ticks): the add buttons (the
// toolbar's buttons that hold a picture), Build Dam, a seed pack and ten clicks on the field. Nothing is pressed
// while the model runs. Waits are on the hook's own state, never on a time alone.
//
// With HAZBOT_ER_FIXTURE_DIR=<dir> (absolute, or relative to the repository root) it writes <dir>/seeded-digests.json
// and the two run streams the run-lifecycle tests replay: runs-start-reset.jsonl (hawk-rabbit-evolution, the first
// seed-7 load: added, Play, Reset after tick 100) and runs-start-model-stop.jsonl (hawk-controllable, seed 7: Play,
// and the model stops itself after 20 s of model time).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const FIXTURE_DIR = process.env.HAZBOT_ER_FIXTURE_DIR ? path.resolve(REPO, process.env.HAZBOT_ER_FIXTURE_DIR) : null;
const BOOT_MS = 60_000;
const RUN_MS = 120_000;

interface Logged {
  readonly name: string;
  readonly data: any;
  readonly at: number;
}
type Digests = { readonly "50": string | null; readonly "100": string | null };

// A minimal host, as the activity's LARA host is to the frame: it answers the library's iframe-phone `hello` and
// keeps each `log` the shell posts, as `{name, data, at}` (the record's StreamEvent form). Served by the test itself
// (page.route), on the dev server's origin, so the frame is same-origin as in the activity.
const HOST_PATH = "/__er-seeded-host.html";
const HOST_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>er-seeded host</title></head>
<body style="margin:0"><iframe id="sim" style="border:0;width:100vw;height:100vh;display:block"></iframe>
<script>
window.__erLog = [];
var frame = document.getElementById("sim");
window.addEventListener("message", function (e) {
  if (e.source !== frame.contentWindow) return;
  var d = e.data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (x) { return; } }
  if (!d || typeof d !== "object") return;
  if (d.type === "hello") frame.contentWindow.postMessage({ type: "hello" }, "*");
  else if (d.type === "log" && d.content && typeof d.content.action === "string") window.__erLog.push({ name: d.content.action, data: d.content.data, at: Date.now() });
});
frame.src = new URLSearchParams(location.search).get("src");
</script></body></html>`;

const addButtons = (frame: Frame) => frame.locator("#environment .toolbar > .button").filter({ has: frame.locator(":scope > img") });

const PRESSES: Record<string, (frame: Frame) => Promise<void>> = {
  // Grass (scatter 45), rabbits (scatter 30), hawks (scatter 2).
  "hawk-rabbit-evolution": async (frame) => {
    for (let i = 0; i < 3; i++) await addButtons(frame).nth(i).click();
  },
  // Grass (scatter 140), rabbits (scatter 40), then Build Dam (time runs only once the dam is built).
  "dam-plants-rabbits": async (frame) => {
    for (let i = 0; i < 2; i++) await addButtons(frame).nth(i).click();
    await frame.locator('[data-testid="build-button"]').click();
  },
  // The seed pack (add mode), then ten seeds in a row at y = 390 in the model's coordinates (sunlight 6 there:
  // sunlight-field sets ceil(row / 7), and leaf size 5 grows best at 11 - 5 = 6), x = 45, 100, ... 540.
  "field-one-plant-variation": async (frame) => {
    await addButtons(frame).first().click();
    const canvas = frame.locator("#environment canvas").first();
    const box = (await canvas.boundingBox())!;
    const width = await frame.evaluate(() => (window as any).model.env.width as number);
    const s = box.width / width;
    for (let i = 0; i < 10; i++) await canvas.click({ position: { x: (45 + 55 * i) * s, y: 390 * s } });
  },
};
const MODELS = Object.keys(PRESSES);

async function open(page: Page, model: string, seed: number): Promise<Frame> {
  await page.route(`**${HOST_PATH}*`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: HOST_HTML }));
  const src = `/sim/evolution-readiness/index.html?model=${model}&seed=${seed}`;
  await page.goto(`${HOST_PATH}?src=${encodeURIComponent(src)}`);
  await expect.poll(() => page.frames().some((f) => f.url().includes(src)), { timeout: BOOT_MS }).toBe(true);
  const frame = page.frames().find((f) => f.url().includes(src))!;
  await frame.waitForFunction(() => Boolean((window as any).model?.env && (window as any).hazbotRun && document.querySelector('[data-testid="play"]')), null, { timeout: BOOT_MS });
  return frame;
}

const logged = (page: Page): Promise<Logged[]> => page.evaluate(() => (window as any).__erLog);

async function waitFor(page: Page, name: string, data: Record<string, unknown> = {}): Promise<Logged> {
  const match = (e: Logged) => e.name === name && Object.entries(data).every(([k, v]) => e.data?.[k] === v);
  await expect.poll(async () => (await logged(page)).some(match), { timeout: RUN_MS, intervals: [250, 500], message: `${name} ${JSON.stringify(data)}` }).toBe(true);
  return (await logged(page)).find(match)!;
}

// One seeded load: the presses, Play, and the digests once tick 100 is reached.
async function seededRun(page: Page, model: string, seed: number): Promise<{ frame: Frame; digests: Digests; loaded: Logged; current: any }> {
  const frame = await open(page, model, seed);
  const loaded = await waitFor(page, "ModelLoaded");
  await PRESSES[model]!(frame);
  expect(await frame.evaluate(() => (window as any).hazbotRun.current().tick), "no tick before Play").toBe(0);
  await frame.locator('[data-testid="play"]').click();
  await expect
    .poll(() => frame.evaluate(() => (window as any).hazbotRun.current().tick as number), { timeout: RUN_MS, intervals: [250, 500], message: "tick 100" })
    .toBeGreaterThanOrEqual(100);
  const digests = (await frame.evaluate(() => (window as any).hazbotRun.digests())) as Digests;
  const current = await frame.evaluate(() => (window as any).hazbotRun.current());
  return { frame, digests, loaded, current };
}

const results: Record<string, { seed7: Digests[]; seed8: Digests; build: string; current7: unknown }> = {};

function saveStream(file: string, events: readonly Logged[]): void {
  if (!FIXTURE_DIR) return;
  mkdirSync(FIXTURE_DIR, { recursive: true });
  writeFileSync(path.join(FIXTURE_DIR, file), events.map((e) => JSON.stringify(e)).join("\n") + "\n");
}

// Each incarnation's entry is written as soon as its test has its digests (a failed test's worker is discarded, so
// nothing is kept for an afterAll); the file's other entries are kept.
function saveDigests(model: string, r: { seed7: Digests[]; seed8: Digests; build: string }): void {
  if (!FIXTURE_DIR) return;
  const file = path.join(FIXTURE_DIR, "seeded-digests.json");
  const out = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  out.about =
    "Plan 022, unit ER3: hazbotRun.digests() (sha-256 of the canonical modelState() right after ticks 50 and 100) for two loads with seed=7 and one with seed=8, the same presses before Play (apps/activity/e2e/er-seeded.spec.ts). Written by er-seeded with HAZBOT_ER_FIXTURE_DIR.";
  const incarnations = { ...(out.incarnations ?? {}) };
  const seed7Equal = r.seed7[0]!["50"] === r.seed7[1]!["50"] && r.seed7[0]!["100"] === r.seed7[1]!["100"];
  incarnations[model] = { build: r.build, seed7: r.seed7, seed8: r.seed8, seed7Equal, seed8Differs: r.seed8["100"] !== r.seed7[0]!["100"] };
  out.incarnations = Object.fromEntries(MODELS.filter((m) => incarnations[m]).map((m) => [m, incarnations[m]]));
  mkdirSync(FIXTURE_DIR, { recursive: true });
  writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
}

test.describe("seeded runs give equal digests (plan 022 ER3, K9, K10)", () => {
  for (const model of MODELS) {
    test(`${model}: two seed=7 loads with the same presses give equal digests at ticks 50 and 100; seed=8 differs at 100`, async ({ context, networkGuard }) => {
      test.setTimeout(600_000);
      const seed7: Digests[] = [];
      let build = "";
      let current7: unknown = null;
      for (let k = 0; k < 2; k++) {
        // A fresh page for each load, in the test's context (the network guard covers the context).
        const page = await context.newPage();
        const r = await seededRun(page, model, 7);
        expect(r.loaded.data, "ModelLoaded").toMatchObject({ model, seed: 7 });
        build = r.loaded.data.build;
        current7 = r.current;
        seed7.push(r.digests);
        if (k === 0 && model === "hawk-rabbit-evolution") {
          // The start-reset stream: Reset, as the student, after tick 100.
          await r.frame.locator('[data-testid="reset"]').click();
          await waitFor(page, "ModelReset");
          saveStream("runs-start-reset.jsonl", await logged(page));
        }
        await page.close();
      }
      const page = await context.newPage();
      const r8 = await seededRun(page, model, 8);
      expect(r8.loaded.data).toMatchObject({ model, seed: 8 });
      await page.close();
      results[model] = { seed7, seed8: r8.digests, build, current7 };
      console.log("ER3-DIGESTS", model, JSON.stringify(results[model]));
      saveDigests(model, results[model]!);

      for (const d of [...seed7, r8.digests]) {
        expect(d["50"], "a digest at tick 50").toMatch(/^[0-9a-f]{64}$/);
        expect(d["100"], "a digest at tick 100").toMatch(/^[0-9a-f]{64}$/);
      }
      expect.soft(seed7[1]!["50"], "seed 7: equal digests at tick 50").toBe(seed7[0]!["50"]);
      expect.soft(seed7[1]!["100"], "seed 7: equal digests at tick 100").toBe(seed7[0]!["100"]);
      expect.soft(r8.digests["100"], "seed 8: a different digest at tick 100").not.toBe(seed7[0]!["100"]);
      expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
    });
  }

  test("hawk-controllable: Play, and the model stops itself (the start-model-stop stream)", async ({ page, networkGuard }) => {
    test.setTimeout(300_000);
    const frame = await open(page, "hawk-controllable", 7);
    await waitFor(page, "ModelLoaded", { seed: 7 });
    await frame.locator('[data-testid="play"]').click();
    await waitFor(page, "ModelStarted");
    await waitFor(page, "ModelStopped", { by: "model" });
    saveStream("runs-start-model-stop.jsonl", await logged(page));
    expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
  });

});
