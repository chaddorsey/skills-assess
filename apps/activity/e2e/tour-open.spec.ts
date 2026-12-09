// Plan 021, unit OX5 (OX-D14 (a), the owner's best guess: "A wordless open-page tour (`tour-open`): the question field,
// the time-period buttons, the notebook, the Lab tab ... behind `tour=1`"; docs/completion/021-OX5.md).
//
// The open flood page with the dev server's profile (`defaults=on`: question=1, notebook=1, the Lab companion) and
// `tour=1`, at 1440x900. The spec plays nothing and presses nothing: it reads the debug handle and the record while the
// page's own tour plays. `tour-open` (sims/flooding-model/scripts.ts) plays to its end, wordless, nothing rejected, and
// points at, in order: the question field (`page:question`), the Maps tab (where the time-period buttons are), the
// notebook (`page:notebook`), then each Lab tab (`model-tab:lab:a2p5`, `model-tab:lab:a3p2`). Its wait ended "settled"
// (every target found and still). A picture at the first ring and while the notebook is rung.
//
// Pictures to docs/completion/021-OX5-shots/.
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const URL_OPEN = "/?sim=flooding-model&page=open&defaults=on&tour=1";
const LOAD_MS = 600_000;
const SHOTS = new URL("../../../docs/completion/021-OX5-shots/", import.meta.url);
const STOPS = ["anchor:page:question", "anchor:maps-tab", "anchor:page:notebook", "anchor:model-tab:lab:a2p5", "anchor:model-tab:lab:a3p2"];
const RINGS = ["page:question", "maps-tab", "page:notebook", "model-tab:lab:a2p5", "model-tab:lab:a3p2"];

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const tour = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.tour.status());
const targetName = (t: any): string => (t?.kind === "anchor" ? `anchor:${t.id}` : String(t?.kind));
const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};

test.use({ viewport: { width: 1440, height: 900 } });

test("OX5: tour-open plays on the open page with the profile and tour=1: wordless, nothing rejected, the five stops in order", async ({ page }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const t0 = Date.now();
  await page.goto(URL_OPEN, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.tour && !!(window as any).__hazbot?.record && !!(window as any).__hazbot?.companion, undefined, { timeout: LOAD_MS });
  expect(await page.evaluate(() => (window as any).__hazbot.tourRefused ?? null)).toBeNull();
  // After the merge with CX2 (context=1 in flood's profile): the open page's orientation slides come up on entry in the
  // opening's modal, and a page tour waits for the opening's dismissal (main.ts, mountTour's `after`). The student
  // dismisses them with Start Exploring (as defaults-on.spec.ts's dismissContext); only then does the tour's wait begin.
  const deck = page.getByTestId("context");
  await expect(deck).toBeVisible({ timeout: LOAD_MS });
  await expect(deck).toHaveAttribute("data-deck", "flood-open");
  await page.getByTestId("context-start").click();
  await expect(deck).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__hazbot.pageAnchorsRefused ?? null)).toBeNull();
  await expect.poll(async () => (await tour(page)).visits[0]?.startSeq ?? null, { timeout: LOAD_MS, intervals: [500] }).not.toBeNull();
  const playingAtS = Math.round((Date.now() - t0) / 1000);
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action?.type === "pulse"), { timeout: 60_000, intervals: [200] })
    .toBe(true);
  await shot(page, "02-tour-open-first-ring");
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action?.type === "pulse" && e.action.anchor === "page:notebook"), { timeout: 60_000, intervals: [200] })
    .toBe(true);
  await page.waitForTimeout(500);
  await shot(page, "03-tour-open-notebook-ring");
  await expect.poll(async () => (await tour(page)).visits[0]?.end ?? null, { timeout: 120_000, intervals: [250] }).toBe("finished");
  const st = await tour(page);
  const v = st.visits[0];
  expect(st.visits.map((x: any) => [x.page, x.script])).toEqual([["open", "tour-open"]]);
  expect(st.readiness.map((r: any) => [r.script, r.verdict])).toEqual([["tour-open", "settled"]]);
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome" && e.seq > v.startSeq), { timeout: 30_000 })
    .toBe(true);
  const rec = await record(page);
  const end = Math.max(v.endSeq, rec.filter((e) => e.kind === "action-dispatched" && e.source === "script").at(-1)!.seq);
  const win = rec.filter((e) => e.seq >= v.rungSeq && e.seq <= end);
  expect(win.filter((e) => e.kind === "action-rejected"), JSON.stringify(win.filter((e) => e.kind === "action-rejected"))).toEqual([]);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.source === "script" && e.seq > v.startSeq && e.seq <= end);
  for (const e of dispatched) {
    expect(ACTION_SPECS[e.action.type as ActionType].words, `seq ${e.seq} ${e.action.type}`).toBe(false);
    expect(ACTION_SPECS[e.action.type as ActionType].tier, `seq ${e.seq} ${e.action.type}`).toBe("indicate");
  }
  expect(dispatched.filter((e) => e.action.type === "pointAt").map((e) => targetName(e.action.target))).toEqual(STOPS);
  expect(dispatched.filter((e) => e.action.type === "pulse").map((e) => e.action.anchor)).toEqual(RINGS);
  expect(dispatched.map((e) => e.action.type).slice(-2)).toEqual(["clearPulse", "goHome"]);
  // Hazbot pressed no tab: the Flood Explorer is still shown and no Lab frame was created.
  const companion = await page.evaluate(() => (window as any).__hazbot.companion());
  expect(companion.shown).toBe("host");
  expect(companion.frames.filter((f: any) => f.created).map((f: any) => f.tab)).toEqual(["host"]);
  expect(errors).toEqual([]);
  test.info().annotations.push({
    type: "notes",
    description: JSON.stringify({ playingAtS, readiness: st.readiness, actions: dispatched.length, tourS: Math.round((dispatched.at(-1)!.at - dispatched[0]!.at) / 1000) }),
  });
});
