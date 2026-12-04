// Plan 012, unit G14: an affordance tour played end to end on each simulation.
// A tour is the menu's `tour:affordance` move; here the chooser is the page URL
// (`affordance=<id>`, chosen at page load, as flood's demonstration script is
// in G12). Nothing of ours decides to play it.
//
// Wildfire A2P3, `affordance=graph`: Hazbot looks at the Graph tab, points at
// it and rings it, then clears the ring and goes home.
// Flood A2P1, `affordance=rain-amount`: the same for the Amount of Rain control.
//
// Per page, from the page's entry (its `rung` entry) to the tour's end:
//  - the record gains no `statement` entry and no `say` or `setPrompt` (dispatched
//    or rejected), and no action is rejected (every target was found on screen);
//  - every action dispatched while the tour played is source `script`, wordless
//    by ACTION_SPECS, and the five are exactly the tour's (lookAt, pointAt, pulse,
//    clearPulse, goHome) on the affordance's own anchor;
//  - the prompt area holds no text (a MutationObserver watches it for the whole
//    test, each observation stamped with the record's last seq);
//  - the tour ends `finished` and nothing of tier gate or operate is dispatched.
// The test presses nothing.
//
// Visibility (G14 visibility follow-up, docs/completion/012-G14.md): between the
// `pulse` and `clearPulse` entries
//  - the DOM holds exactly one `.pulse-ring`, on the affordance's control
//    (its centre within 8 px of the control's, as the bridge locates it);
//  - one of Hazbot's hands moves at least 20 px from where it was before the
//    tour, toward the control (the pointing pose: __hazbot.hazbot() hand points);
//  - the browser's own composited frames (a CDP screencast, each frame stamped
//    with its own time) inside that window show the ring's colour (#ff8f00) on
//    the control: at least 30 such pixels in the band around it.
// The picture in docs/completion/012-G14-shots/ is the in-window frame with the
// most ring pixels. (A plain page.screenshot is not used: under this machine's
// headless WebGL a screenshot took 6 to 14 s to complete and landed after the
// tour had ended.)
import { mkdirSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";
import { loadavg } from "node:os";
import type { Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_AFFORDANCES, WILDFIRE_AFFORDANCES, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = new URL("../../../docs/completion/012-G14-shots/", import.meta.url);
const LOAD_MS = 900_000;
const notes: Record<string, unknown> = {};
const WORDS = (t: string): boolean => ACTION_SPECS[t as ActionType]?.words !== false;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
interface Visit { page: string; script: string; rungSeq: number; startSeq: number | null; endSeq: number | null; end: string | null }
const status = (page: Page): Promise<{ affordance: string; page: string; state: string; visits: Visit[]; readiness: unknown[] }> => h(page, "affordanceTour.status");

test.afterAll(() => {
  console.log(`G14-NOTES ${JSON.stringify(notes)}`);
});

async function boot(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.affordanceTour && !!(window as any).__hazbot?.record, undefined, { timeout: LOAD_MS });
  // The prompt area, watched from now on (as wordless-tour.spec.ts does).
  await page.evaluate(() => {
    const w = window as any;
    const area = document.querySelector('[data-testid="prompt-area"]')!;
    w.__promptTexts = [] as { seq: number; text: string }[];
    const look = () => {
      const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
      const texts: string[] = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n.textContent ?? "").trim() !== "") texts.push(n.textContent!.trim());
      if (texts.length > 0) w.__promptTexts.push({ seq: w.__hazbot.record().at(-1)?.seq ?? 0, text: texts.join(" | ") });
    };
    look();
    new MutationObserver(look).observe(area, { childList: true, subtree: true, characterData: true });
  });
}

// In-page samples every 100 ms: the record's last seq, every ring (anchor and
// centre), the control's centre as the bridge locates it, and Hazbot's hands.
async function startSampler(page: Page, anchor: string): Promise<void> {
  await page.evaluate((a) => {
    const w = window as any;
    w.__vis = [];
    w.__visTimer = setInterval(() => {
      const rings = [...document.querySelectorAll(".pulse-ring")].map((r) => {
        const b = (r as HTMLElement).getBoundingClientRect();
        return { anchor: (r as HTMLElement).dataset.anchor ?? null, cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
      });
      const found = w.__hazbot.bridge.anchorRect(a);
      const control = found?.found ? { cx: found.rect.x + found.rect.width / 2, cy: found.rect.y + found.rect.height / 2, x: found.rect.x, y: found.rect.y, w: found.rect.width, h: found.rect.height } : null;
      const hb = w.__hazbot.hazbot();
      w.__vis.push({ t: Date.now(), seq: w.__hazbot.record().at(-1)?.seq ?? 0, rings, control, handL: hb.handL ?? null, handR: hb.handR ?? null });
    }, 100);
  }, anchor);
}

interface Frame { t: number; png: Buffer; scale: number }
async function startScreencast(page: Page): Promise<{ stop(): Promise<Frame[]> }> {
  const cdp = await page.context().newCDPSession(page);
  const frames: Frame[] = [];
  const viewport = page.viewportSize()!;
  cdp.on("Page.screencastFrame", (f: any) => {
    const png = Buffer.from(f.data, "base64");
    const img = PNG.sync.read(png);
    frames.push({ t: Math.round(f.metadata.timestamp * 1000), png, scale: img.width / viewport.width });
    void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  return {
    async stop() {
      await cdp.send("Page.stopScreencast").catch(() => {});
      await cdp.detach().catch(() => {});
      return frames;
    },
  };
}

// Pixels of the ring's colour (#ff8f00, within a tolerance) in a band 12 px wide around the control.
function ringPixels(frame: Frame, c: { x: number; y: number; w: number; h: number }): number {
  const img = PNG.sync.read(frame.png);
  const s = frame.scale;
  const x0 = Math.max(0, Math.floor((c.x - 12) * s)), y0 = Math.max(0, Math.floor((c.y - 12) * s));
  const x1 = Math.min(img.width - 1, Math.ceil((c.x + c.w + 12) * s)), y1 = Math.min(img.height - 1, Math.ceil((c.y + c.h + 12) * s));
  let n = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = (y * img.width + x) * 4;
      const r = img.data[i]!, g = img.data[i + 1]!, b = img.data[i + 2]!;
      if (r >= 235 && g >= 120 && g <= 165 && b <= 60) n++;
    }
  }
  return n;
}

async function playAndCheck(page: Page, label: string, pageId: string, affordance: string, anchor: string): Promise<void> {
  const t0 = Date.now();
  await startSampler(page, anchor);
  const cast = await startScreencast(page);
  // The tour waits from the page's rung entry until its target is settled on screen, then plays.
  expect((await status(page)).visits.map((v) => v.page)).toEqual([pageId]);
  await expect.poll(async () => (await status(page)).visits[0]?.startSeq ?? null, { timeout: LOAD_MS, intervals: [500] }).not.toBeNull();
  notes[`${label}.playingAtS`] = Math.round((Date.now() - t0) / 1000);
  await expect.poll(async () => (await status(page)).visits[0]?.end ?? null, { timeout: 120_000, intervals: [250] }).toBe("finished");
  await page.waitForTimeout(1000);
  const frames = await cast.stop();
  const vis = await page.evaluate(() => {
    const w = window as any;
    clearInterval(w.__visTimer);
    return w.__vis as { t: number; seq: number; rings: { anchor: string | null; cx: number; cy: number }[]; control: { cx: number; cy: number; x: number; y: number; w: number; h: number } | null; handL: { x: number; y: number } | null; handR: { x: number; y: number } | null }[];
  });
  const st = await status(page);
  const v = st.visits[0]!;
  expect(st).toMatchObject({ affordance, page: pageId, state: "idle" });
  notes[`${label}.readiness`] = st.readiness;
  expect(v.startSeq).not.toBeNull();
  expect(v.endSeq).not.toBeNull();
  // The tour's goHome is dispatched at its end and may be written just after endSeq (Hazbot's lane).
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome"), { timeout: 30_000 })
    .toBe(true);
  const rec = await record(page);
  const lastTour = rec.filter((e) => e.kind === "action-dispatched" && e.source === "script").at(-1)!.seq;
  const end = Math.max(v.endSeq!, lastTour);
  const fromEntry = rec.filter((e) => e.seq >= v.rungSeq && e.seq <= end);
  notes[`${label}.window`] = fromEntry.map((e) => `${e.seq} ${e.kind}${e.name ? `:${e.name}:${e.actor}` : ""}${e.action ? `:${e.action.type}:${e.source}` : ""}`);
  // No words: no statement, no say or setPrompt, from the page's entry to the tour's end.
  expect(fromEntry.filter((e) => e.kind === "statement"), `${label}: no statement`).toEqual([]);
  expect(fromEntry.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && ["say", "setPrompt"].includes(e.action?.type)), `${label}: no say or setPrompt`).toEqual([]);
  expect(fromEntry.filter((e) => e.kind === "action-rejected"), `${label}: every target found`).toEqual([]);
  // What it dispatched: exactly the tour, wordless, source script, on the affordance's anchor.
  const dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.seq > v.startSeq! && e.seq <= end);
  for (const e of dispatched) {
    expect(e.source, `${label}: seq ${e.seq}`).toBe("script");
    expect(WORDS(e.action.type), `${label}: seq ${e.seq} ${e.action.type}`).toBe(false);
    expect(["gate", "operate"]).not.toContain(ACTION_SPECS[e.action.type as ActionType].tier);
  }
  expect(dispatched.map((e) => e.action)).toEqual([
    { type: "lookAt", target: { kind: "anchor", id: anchor } },
    { type: "pointAt", target: { kind: "anchor", id: anchor } },
    { type: "pulse", anchor },
    { type: "clearPulse" },
    { type: "goHome" },
  ]);
  // Visibility, between the pulse and the clearPulse entries.
  const pulse = dispatched.find((e) => e.action.type === "pulse")!;
  const clear = dispatched.find((e) => e.action.type === "clearPulse")!;
  const lookAt = dispatched.find((e) => e.action.type === "lookAt")!;
  const during = vis.filter((x) => x.seq >= pulse.seq && x.seq < clear.seq);
  const before = vis.filter((x) => x.seq < lookAt.seq && x.handL && x.handR);
  notes[`${label}.visibility`] = { samplesBefore: before.length, samplesDuring: during.length, pulseAt: pulse.at, clearAt: clear.at, frames: frames.length };
  expect(during.length, `${label}: samples while pulsed`).toBeGreaterThan(0);
  for (const x of during) {
    expect(x.rings.map((r) => r.anchor), `${label}: one ring, on ${anchor}, at ${x.t}`).toEqual([anchor]);
    expect(x.control, `${label}: the control is located`).not.toBeNull();
    expect(Math.hypot(x.rings[0]!.cx - x.control!.cx, x.rings[0]!.cy - x.control!.cy), `${label}: the ring is on the control`).toBeLessThanOrEqual(8);
  }
  // The pointing pose: a hand moves at least 20 px from its place before the tour, toward the control.
  expect(before.length, `${label}: samples before the tour`).toBeGreaterThan(0);
  const rest = before.at(-1)!;
  const control = during[0]!.control!;
  const moved = during.map((x) =>
    Math.max(
      ...(["handL", "handR"] as const).map((k) => {
        const d = Math.hypot(x[k]!.x - rest[k]!.x, x[k]!.y - rest[k]!.y);
        const toward = Math.hypot(control.cx - x[k]!.x, control.cy - x[k]!.y) < Math.hypot(control.cx - rest[k]!.x, control.cy - rest[k]!.y);
        return toward ? d : 0;
      }),
    ),
  );
  notes[`${label}.handMovedPx`] = Math.round(Math.max(...moved));
  expect(Math.max(...moved), `${label}: a hand moved toward the control`).toBeGreaterThanOrEqual(20);
  // The composited frames inside the window show the ring's colour on the control.
  const inWindow = frames.filter((f) => f.t > pulse.at && f.t < clear.at).map((f) => ({ f, n: ringPixels(f, control) }));
  const outside = frames.filter((f) => f.t < lookAt.at || f.t > clear.at + 1500).map((f) => ringPixels(f, control));
  notes[`${label}.frames`] = { inWindow: inWindow.map((x) => [x.f.t - pulse.at, x.n]), outsideMax: outside.length ? Math.max(...outside) : null };
  expect(inWindow.length, `${label}: composited frames while pulsed`).toBeGreaterThan(0);
  const best = inWindow.reduce((a, b) => (b.n > a.n ? b : a));
  expect(best.n, `${label}: ring pixels in the best frame`).toBeGreaterThanOrEqual(30);
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(new URL(`${label}.png`, SHOTS).pathname, best.f.png);
  notes[`${label}.picture`] = { msAfterPulse: best.f.t - pulse.at, ringPixels: best.n };
  // The prompt area: no text at any time in the test.
  const texts = await page.evaluate(() => (window as any).__promptTexts as { seq: number; text: string }[]);
  notes[`${label}.promptTexts`] = texts;
  expect(texts, `${label}: prompt area empty`).toEqual([]);
  // Nothing pressed for the student: no student-event caused by us in the window.
  expect(fromEntry.filter((e) => e.kind === "student-event" && e.actor !== "student" && !/^Simulation(MouseEnter|MouseLeave)$/.test(e.name))).toEqual([]);
}

test("wildfire A2P3, affordance=graph: the Graph tab's wordless tour plays to its end", async ({ page }) => {
  test.setTimeout(20 * 60_000);
  notes.wildfireLoadAtStart = loadavg()[0]!.toFixed(2);
  expect(WILDFIRE_AFFORDANCES.find((a) => a.id === "graph")!.tour).toBe("lookAt anchor:right-panel-tab\npointAt anchor:right-panel-tab\npulse right-panel-tab\nwait 3s\nclearPulse\ngoHome\n");
  await boot(page, "/?page=a2p3&affordance=graph");
  await playAndCheck(page, "wildfire-a2p3-graph", "a2p3", "graph", "right-panel-tab");
  notes.wildfireLoadAtEnd = loadavg()[0]!.toFixed(2);
});

test("flood A2P1, affordance=rain-amount: the Amount of Rain control's wordless tour plays to its end", async ({ page }) => {
  test.setTimeout(25 * 60_000);
  notes.floodLoadAtStart = loadavg()[0]!.toFixed(2);
  expect(FLOOD_AFFORDANCES.find((a) => a.id === "rain-amount")!.tour).toBe("lookAt anchor:rain-intensity\npointAt anchor:rain-intensity\npulse rain-intensity\nwait 3s\nclearPulse\ngoHome\n");
  await boot(page, "/?sim=flooding-model&page=a2p1&affordance=rain-amount");
  await playAndCheck(page, "flood-a2p1-rain-amount", "a2p1", "rain-amount", "rain-intensity");
  notes.floodLoadAtEnd = loadavg()[0]!.toFixed(2);
});
