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
// The test presses nothing. Screenshots while the ring is on:
// docs/completion/012-G14-shots/.
import { mkdirSync } from "node:fs";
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

async function playAndCheck(page: Page, label: string, pageId: string, affordance: string, anchor: string): Promise<void> {
  const t0 = Date.now();
  // The tour waits from the page's rung entry until its target is settled on screen, then plays.
  expect((await status(page)).visits.map((v) => v.page)).toEqual([pageId]);
  await expect.poll(async () => (await status(page)).visits[0]?.startSeq ?? null, { timeout: LOAD_MS, intervals: [500] }).not.toBeNull();
  notes[`${label}.playingAtS`] = Math.round((Date.now() - t0) / 1000);
  // The ring is on once the pulse is in the record: the picture is taken then (the tour holds it 3 s).
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "pulse"), { timeout: 60_000, intervals: [100] })
    .toBe(true);
  mkdirSync(SHOTS, { recursive: true });
  // For the picture only (no assertion): give the ring and the pointing arm a moment to be drawn.
  await page.locator(".pulse-ring").first().waitFor({ state: "visible", timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.screenshot({ path: new URL(`${label}.png`, SHOTS).pathname });
  await expect.poll(async () => (await status(page)).visits[0]?.end ?? null, { timeout: 120_000, intervals: [250] }).toBe("finished");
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
