// Plan 022, added 2026-12-10 by the owner's decision (plan section 13): a model's start-up draws from the model's
// generator (shell/random.js, the preloader's callback), measured in the browser for the seven incarnations ER3 had
// to mark `reproducible: false` (docs/completion/022-ER3.md): their models place the starting organisms at load.
//
// For each: two loads of our own page with seed=7 and no press but Play give
//   - the same starting organisms (species, x, y of every agent, in the environment's order) before Play, and
//   - equal `hazbotRun.digests()` (ticks 50 and 100; null where the model stopped itself before that tick);
// and a load with seed=8 gives different starting organisms.
//
// The frame is loaded inside the same minimal host page er-seeded.spec.ts uses (the reason is in that file's header).
// Nothing is pressed while the model runs and the pointer is not moved (two of the seven follow the pointer or the
// keyboard). Waits are on the hook's own state, never on a time alone.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const BOOT_MS = 60_000;
const RUN_MS = 180_000;

const MODELS = [
  "rabbit-controllable",
  "rabbit-controllable-multi",
  "hawk-controllable",
  "grass-rabbits-variation",
  "dam-plants-rabbits-reverse",
  "hawk-rabbit-snow",
  "hawk-rabbit-brown",
];

const HOST_PATH = "/__er-seeded-start-host.html";
const HOST_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>er-seeded-start host</title></head>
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
  else if (d.type === "log" && d.content && typeof d.content.action === "string") window.__erLog.push({ name: d.content.action, data: d.content.data });
});
frame.src = new URLSearchParams(location.search).get("src");
</script></body></html>`;

type Start = (string | number)[][];
type Digests = { readonly "50": string | null; readonly "100": string | null };

async function open(page: Page, model: string, seed: number): Promise<Frame> {
  await page.route(`**${HOST_PATH}*`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: HOST_HTML }));
  const src = `/sim/evolution-readiness/index.html?model=${model}&seed=${seed}`;
  await page.goto(`${HOST_PATH}?src=${encodeURIComponent(src)}`);
  await expect.poll(() => page.frames().some((f) => f.url().includes(src)), { timeout: BOOT_MS }).toBe(true);
  const frame = page.frames().find((f) => f.url().includes(src))!;
  // The play button is made by the model's start-up (its Interactive), after which its organisms are placed.
  await frame.waitForFunction(() => Boolean((window as any).model?.env && (window as any).hazbotRun && document.querySelector('[data-testid="play"]')), null, { timeout: BOOT_MS });
  await expect
    .poll(() => page.evaluate(() => ((window as any).__erLog as { name: string }[]).some((e) => e.name === "ModelLoaded")), { timeout: BOOT_MS, message: "ModelLoaded" })
    .toBe(true);
  return frame;
}

const startOf = (frame: Frame): Promise<Start> =>
  frame.evaluate(() =>
    ((window as any).model.env.agents as any[]).map((a) => {
      const at = a.getLocation();
      return [String(a.species?.speciesName ?? ""), Number(at.x), Number(at.y)];
    }),
  );

async function load(page: Page, model: string, seed: number): Promise<{ frame: Frame; start: Start; seedLogged: unknown }> {
  const frame = await open(page, model, seed);
  expect(await frame.evaluate(() => (window as any).hazbotRun.current().tick), "no tick before Play").toBe(0);
  const start = await startOf(frame);
  const seedLogged = await page.evaluate(() => ((window as any).__erLog as { name: string; data: any }[]).find((e) => e.name === "ModelLoaded")!.data.seed);
  return { frame, start, seedLogged };
}

// What a student must do before Play, where the model needs it (as er-shell.spec.ts's BEFORE_PLAY): a press, so its
// draws are the input generator's.
const BEFORE_PLAY: Record<string, (frame: Frame) => Promise<void>> = {
  "dam-plants-rabbits-reverse": (frame) => frame.locator('[data-testid="remove-button"]').click(),
};

// Play, then wait until tick 100 or until the model has stopped itself (some of these end their own run: the
// hunted-out field, the starved rabbit, hawk-controllable's 20 seconds). Returns the digests and the tick reached.
async function run(frame: Frame, model: string): Promise<{ digests: Digests; tick: number; stopped: boolean }> {
  await BEFORE_PLAY[model]?.(frame);
  await frame.locator('[data-testid="play"]').click();
  const state = () => frame.evaluate(() => (window as any).hazbotRun.current() as { tick: number; running: boolean });
  await expect.poll(async () => (await state()).tick, { timeout: RUN_MS, intervals: [100, 250], message: "the first tick" }).toBeGreaterThan(0);
  await expect
    .poll(async () => { const s = await state(); return s.tick >= 100 || !s.running; }, { timeout: RUN_MS, intervals: [250, 500], message: "tick 100, or the model stopped" })
    .toBe(true);
  const s = await state();
  return { digests: (await frame.evaluate(() => (window as any).hazbotRun.digests())) as Digests, tick: s.tick, stopped: s.tick < 100 };
}

test.describe("a model's start-up is seeded (plan 022 section 13, the owner's decision of 2026-12-10)", () => {
  for (const model of MODELS) {
    test(`${model}: two seed=7 loads start with the same organisms and give equal digests; seed=8 starts differently`, async ({ context, networkGuard }) => {
      test.setTimeout(900_000);
      const starts: Start[] = [];
      const runs: { digests: Digests; tick: number; stopped: boolean }[] = [];
      for (let k = 0; k < 2; k++) {
        const page = await context.newPage();
        const r = await load(page, model, 7);
        expect(r.seedLogged, "ModelLoaded.seed").toBe(7);
        starts.push(r.start);
        runs.push(await run(r.frame, model));
        await page.close();
      }
      const page = await context.newPage();
      const r8 = await load(page, model, 8);
      expect(r8.seedLogged, "ModelLoaded.seed").toBe(8);
      await page.close();

      console.log("ER-START", model, JSON.stringify({ agents: starts[0]!.length, first: starts[0]![0], runs, agents8: r8.start.length, first8: r8.start[0] }));
      expect(starts[0]!.length, "the model places organisms at load").toBeGreaterThan(0);
      expect(starts[1], "seed 7: the same starting organisms on both loads").toEqual(starts[0]);
      expect(r8.start, "seed 8: different starting organisms").not.toEqual(starts[0]);
      // A run that stopped itself before tick 50 or 100 has null there, on both loads alike.
      expect.soft(runs[1]!.digests, "seed 7: equal digests at ticks 50 and 100").toEqual(runs[0]!.digests);
      expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
    });
  }
});
