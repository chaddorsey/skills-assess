// Plan 028, unit PIC: the ONE-OFF capture of the Evolution Readiness context slides' pictures
// (docs/completion/028-PIC.md; sources in public/context/SOURCES.md, "Evolution Readiness"). NOT part of any run: the
// file name does not match `*.spec.ts`. Run from apps/activity, with a dev server on 5517 (config:
// er-context-capture.config.ts):
//   npx playwright test --config=er-context-capture.config.ts
// Modelled on cx1-capture.skip.ts (the flood pictures): a 1280x800 window, a region cut per file, JPEG quality 80, into
// $ER_CX_OUT (default public/context/evolution-readiness). $ER_CX_DATA names another steps file (for trying a step).
//
// What each picture is, and how it is reached, is data: e2e/er-context-capture.json, one entry per slide, each a list
// of steps a student could take (press a button, click the field, move the mouse, wait, press a message's Ok) and one
// or two `shot` steps. Model pictures load the simulation on its own (/sim/evolution-readiness/index.html?model=<the
// page's incarnation>&seed=<seed>) inside a minimal host page (as er-seeded.spec.ts does: it answers the shell's
// iframe-phone hello and nothing else), so nothing of ours is on the page. The one app picture (`app`) loads the
// activity itself at the entry's address.
//
// Repeatability: `seed` fixes the model's own random draws (plan 022 K9). The steps wait on the model's state (its tick,
// its season), but a run is real time, so a later capture may differ by a tick or two; the slide's subject is the same.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Frame, Page } from "@playwright/test";
import { ER_PAGE_TABLE } from "@hazbot/contracts";
import { test } from "../../../tools/e2e/fixtures";

type Step = readonly [string, ...(string | number)[]];
interface Entry {
  readonly slide: string;
  readonly page: string;
  readonly app?: string; // an app address (the activity, not the model on its own)
  readonly scale?: number;
  readonly what: string;
  readonly steps: readonly Step[];
}
const DATA = JSON.parse(readFileSync(process.env.ER_CX_DATA ?? join(process.cwd(), "e2e/er-context-capture.json"), "utf8")) as { seed: number; slides: Entry[] };
const OUT = process.env.ER_CX_OUT ?? join(process.cwd(), "public/context/evolution-readiness");

const HOST_PATH = "/__er-context-host.html";
const HOST_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>er-context host</title></head>
<body style="margin:0"><iframe id="sim" style="border:0;width:100vw;height:100vh;display:block"></iframe>
<script>
var frame = document.getElementById("sim");
window.addEventListener("message", function (e) {
  if (e.source !== frame.contentWindow) return;
  var d = e.data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (x) { return; } }
  if (d && typeof d === "object" && d.type === "hello") frame.contentWindow.postMessage({ type: "hello" }, "*");
});
frame.src = new URLSearchParams(location.search).get("src");
</script></body></html>`;

type Clip = { x: number; y: number; width: number; height: number };
const box = async (f: Frame | Page, sel: string): Promise<Clip> => {
  const b = await f.locator(sel).first().boundingBox();
  if (!b) throw new Error(`no box for ${sel}`);
  return b;
};
const union = (a: Clip, b: Clip): Clip => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
};
const pad = (c: Clip, p: number): Clip => ({ x: c.x - p, y: c.y - p, width: c.width + 2 * p, height: c.height + 2 * p });

// The regions a `shot` may name (the host's frame fills the window, so frame boxes are window boxes):
//  field: the model's field (its canvas, with the light column it draws); env: the field with its toolbar;
//  stage: the whole model under its title strip (field, toolbar and side panel); side: the side panel; graph: the
//  model's graph (#graph or #chart); hunger: the arrow buttons and the hunger bar;
//  hunger-panel: the whole panel (time, arrows, hunger bar and its two labels); question: the
//  app's question band and its chips; field@x0,y0,x1,y1 (or env@,
//  stage@): part of that region, in fractions; anything else: a CSS selector.
async function region(f: Frame | Page, name: string): Promise<Clip> {
  switch (name) {
    case "field": return box(f, "#environment canvas");
    case "env": return box(f, "#environment");
    case "stage": return box(f, ".er-stage");
    case "side": return box(f, ".er-side");
    case "graph": return pad(await box(f, "#graph, #chart"), 4);
    case "hunger-panel": return pad(union(await box(f, "#side"), await box(f, "#side .hunger .pp-slider-min")), 6);
    case "hunger": return pad(union(await box(f, "#side .controls"), await box(f, "#side .hunger")), 8);
    // The activity's question band with its chips panel (drawn below the band, outside the band's own box).
    case "question": return pad(union(await box(f, '[data-testid="central-question"]'), await box(f, '[data-testid="cq-vars"]')), 1);
    default: {
      // <field|env|stage>@x0,y0,x1,y1: a part of that region, in fractions of its width and height (a close look).
      const m = /^(field|env|stage)@([\d.]+),([\d.]+),([\d.]+),([\d.]+)$/.exec(name);
      if (!m) return box(f, name);
      const c = await region(f, m[1]!);
      const [x0, y0, x1, y1] = m.slice(2).map(Number) as [number, number, number, number];
      return { x: c.x + c.width * x0, y: c.y + c.height * y0, width: c.width * (x1 - x0), height: c.height * (y1 - y0) };
    }
  }
}

async function run(page: Page, f: Frame | Page, steps: readonly Step[]): Promise<void> {
  const canvas = () => f.locator("#environment canvas").first();
  for (const [op, ...a] of steps) {
    if (op === "tap") await f.locator(`[data-testid="${a[0]}"]`).first().click();
    else if (op === "field") {
      const b = (await canvas().boundingBox())!;
      for (let i = 0; i < a.length; i += 2) await page.mouse.click(b.x + b.width * Number(a[i]), b.y + b.height * Number(a[i + 1]));
    } else if (op === "hover") {
      const b = (await canvas().boundingBox())!;
      await page.mouse.move(b.x + b.width * Number(a[0]), b.y + b.height * Number(a[1]), { steps: 10 });
    } else if (op === "walk") {
      // walk <until expression> <ms>: press the arrow buttons in a small loop (left 5, down, right 5, down, left 5, down,
      // right 5, up 3: back where it began), one press every <ms>, until the expression holds in the model's window
      // (keeps a rabbit you control fed while the model runs on).
      const loop = "left left left left left down right right right right right down left left left left left down right right right right right up up up".split(" ");
      for (let i = 0; !(await f.evaluate(String(a[0]))); i++) {
        await f.locator(`[data-testid="${loop[i % loop.length]}"]`).first().click();
        await page.waitForTimeout(Number(a[1] ?? 150));
      }
    } else if (op === "until") await f.waitForFunction(String(a[0]), null, { timeout: Number(a[1] ?? 120_000), polling: "raf" });
    else if (op === "wait") await page.waitForTimeout(Number(a[0]));
    else if (op === "ok") {
      const ok = f.locator(".message-box > .button");
      await ok.first().waitFor({ timeout: Number(a[0] ?? 60_000) });
      await ok.first().click();
    } else if (op === "fill") await f.locator(`[data-testid="${a[0]}"]`).first().fill(String(a[1]));
    else if (op === "shot") {
      const clip = await region(f, String(a[1]));
      await page.screenshot({ path: join(OUT, String(a[0])), clip, type: "jpeg", quality: 80 });
      const state = f !== page ? await (f as Frame).evaluate(() => {
        const w = window as unknown as { hazbotRun?: { current(): { tick: number } }; model?: { env?: { agents: unknown[]; get(c: number, r: number, k: string): unknown } } };
        let season: unknown = null;
        try { season = w.model?.env?.get(0, 0, "season") ?? null; } catch { /* no seasons */ }
        return { tick: w.hazbotRun?.current().tick ?? null, agents: w.model?.env?.agents.length ?? null, season, message: !!document.querySelector(".message-box") };
      }).catch(() => null) : null;
      console.log(`ER-CX ${a[0]}: ${JSON.stringify({ clip: { x: Math.round(clip.x), y: Math.round(clip.y), width: Math.round(clip.width), height: Math.round(clip.height) }, state })}`);
    } else throw new Error(`unknown step ${op}`);
  }
}

async function openModel(page: Page, pageId: string, seed: number): Promise<Frame> {
  const incarnation = ER_PAGE_TABLE.find((r) => r.id === pageId)!.incarnation;
  await page.route(`**${HOST_PATH}*`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: HOST_HTML }));
  const src = `/sim/evolution-readiness/index.html?model=${incarnation}&seed=${seed}`;
  await page.goto(`${HOST_PATH}?src=${encodeURIComponent(src)}`);
  await page.waitForFunction((s) => !!document.querySelector("#sim") && (document.querySelector("#sim") as HTMLIFrameElement).src.includes(s), src);
  const frame = await (await page.$("#sim"))!.contentFrame();
  await frame!.waitForFunction(() => Boolean((window as any).model?.env && (window as any).hazbotRun && document.querySelector('[data-testid="play"]')), null, { timeout: 120_000 });
  // The field's pictures and the charts draw after the model exists.
  await page.waitForTimeout(1_500);
  return frame!;
}

test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

for (const scale of [1, 2]) {
  test.describe(`device scale ${scale}`, () => {
    test.use({ deviceScaleFactor: scale });
    for (const e of DATA.slides.filter((x) => (x.scale ?? 1) === scale)) {
      test(`${e.slide}: ${e.what}`, async ({ page }) => {
        if (e.app) {
          await page.goto(e.app);
          await page.waitForSelector('[data-testid="sim-frame"]', { timeout: 120_000 });
          await page.waitForTimeout(3_000);
          await run(page, page, e.steps);
        } else {
          const frame = await openModel(page, e.page, DATA.seed);
          await run(page, frame, e.steps);
        }
      });
    }
  });
}
