// Plan 020, unit PA3 (the page combines; the owner, 2026-12-08: "Also agree on the combines and keep separates"; note
// docs/completion/020-PA3.md): a4p7 is retired into a4p5 and a5p4 into a5p5 (contracts FLOOD_RETIRED_PAGES).
//
// Each test boots the RETIRED id, so it also checks the alias: `page=a4p7` loads a4p5, `page=a5p4` loads a5p5, and the
// record is written under the surviving id. Then, on the combined page:
//  - the statements of both old pages are statements of the page (the card's whyNot never says "not a statement of
//    this page" for them), and a statement of neither still is refused so;
//  - the page tour (`tour=1`) plays to its end, wordless, nothing rejected, pointing at the levee button only (what is
//    new against the page before in the seven-page order: a3p4 before a4p5, a5p2 before a5p5);
//  - "Next page" (`nextpage=1`) goes on in the seven-page order: a4p5 -> a5p2; a5p5 is the last page.
// On a5p5, after the tour: the URL keeps a5p4's timePeriodButtons=true beside a5p5's maxLevees=10, the page opens on the
// future map, and the Present button switches the map with the page's rainStrength and permeability in force.
//
// The spec plays the student only (tools/e2e/pointer.ts clickAsStudent). Pictures go to docs/completion/020-PA3-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const SHOTS = new URL("../../../docs/completion/020-PA3-shots/", import.meta.url);
const WORDS = (t: string): boolean => ACTION_SPECS[t as ActionType]?.words !== false;
const NOT_OURS = /is not a statement of this page/;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target?.[p];
    const fnv = target?.[path.at(-1)!];
    return typeof fnv === "function" ? fnv(...(a as unknown[])) : null;
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const count = async (page: Page, name: string) => (await events(page, name)).length;
const note = (type: string, value: unknown) => test.info().annotations.push({ type, description: JSON.stringify(value) });
const targetName = (t: any): string => (t?.kind === "anchor" ? `anchor:${t.id}` : t?.kind === "region" ? `region:${t.region?.name ?? t.name}` : String(t?.kind));

const floodFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("flood frame not found");
  return f;
};
const config = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const sim = (window as any).stores.simulation;
    const c = sim.config;
    return {
      timePeriod: c.timePeriod ?? null,
      timePeriodButtons: c.timePeriodButtons ?? null,
      permeabilityValues: [...c.permeabilityValues] as number[],
      rainStrength: [...c.rainStrength] as number[],
      maxLevees: c.maxLevees as number,
      permeability: c.permeability as string,
      dataReady: !!sim.dataReady,
    };
  });

async function boot(page: Page, pageId: string): Promise<FrameLocator> {
  await page.goto(`/?sim=flooding-model&page=${pageId}&statements=1&tour=1&nextpage=1`, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record && !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.tour && !!(window as any).__hazbot?.pageChange, undefined, { timeout: LOAD_MS, polling: 1000 });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  return sim;
}

async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}

// The record is on the survivor: one rung entry, the survivor; no entry names the retired id.
async function onSurvivor(page: Page, retired: string, survivor: string): Promise<void> {
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "rung").map((e) => e.enteredRung)).toEqual([survivor]);
  expect(rec.filter((e) => e.rung === retired || e.enteredRung === retired)).toEqual([]);
}

// Both old pages' statements are the page's; a statement of neither is refused as not the page's.
async function statementsOfPage(page: Page, survivor: string, ours: readonly string[], notOurs: string): Promise<void> {
  const why: Record<string, string | null> = {};
  for (const id of ours) why[id] = await h<string | null>(page, "statement.whyNot", id);
  note("whyNot of the combined page's statements", why);
  for (const id of ours) expect(why[id] ?? "", id).not.toMatch(NOT_OURS);
  expect(await h<string | null>(page, "statement.whyNot", notOurs)).toBe(`${notOurs} is not a statement of this page (${survivor})`);
}

// The page tour plays to its end: wordless, nothing rejected, pointing at `stops` only.
async function tourPlays(page: Page, survivor: string, stops: readonly string[]): Promise<void> {
  const tour = (): Promise<any> => h<any>(page, "tour.status");
  await expect.poll(async () => (await tour()).visits[0]?.end ?? null, { timeout: 300_000, intervals: [500] }).toBe("finished");
  const st = await tour();
  expect(st.visits.map((x: any) => [x.page, x.script])).toEqual([[survivor, `tour-${survivor}`]]);
  const v = st.visits[0];
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome" && e.seq > v.startSeq), { timeout: 30_000 })
    .toBe(true);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  const end = Math.max(v.endSeq, rec.filter((e) => e.kind === "action-dispatched" && e.source === "script").at(-1)!.seq);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.seq > v.startSeq && e.seq <= end);
  for (const e of dispatched) {
    expect(e.source, `seq ${e.seq}`).toBe("script");
    expect(WORDS(e.action.type), `seq ${e.seq} ${e.action.type}`).toBe(false);
  }
  expect(dispatched.filter((e) => e.action.type === "pointAt").map((e) => targetName(e.action.target))).toEqual([...stops]);
  expect(dispatched.filter((e) => e.action.type === "goHome")).toHaveLength(1);
  note(`tour-${survivor}`, { actions: dispatched.length, readiness: st.readiness });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("pa3 a4p5 (a4p7 combined in): page=a4p7 loads a4p5; both pages' statements; tour-a4p5; Next page a4p5 -> a5p2", async ({ page }) => {
  test.setTimeout(LOAD_MS + 600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  mkdirSync(SHOTS, { recursive: true });
  await boot(page, "a4p7");
  await onSurvivor(page, "a4p7", "a4p5");
  const src = (await page.locator(SIM).getAttribute("src"))!;
  note("frame src", src);
  expect(src).toContain("maxLevees=10");
  expect(src).not.toContain("timePeriodButtons");
  expect(await config(page)).toMatchObject({ timePeriod: "present", maxLevees: 10 });
  // a4p5's own (ST-F-019, 021, 022, 036), a4p7's own (ST-F-018, 023, 024, 025) and the one both had (ST-F-020).
  await statementsOfPage(page, "a4p5", ["ST-F-018", "ST-F-019", "ST-F-020", "ST-F-021", "ST-F-022", "ST-F-023", "ST-F-024", "ST-F-025", "ST-F-036"], "ST-F-005");
  await tourPlays(page, "a4p5", ["anchor:levees-button"]);
  expect(await h<any>(page, "pageChange.status")).toMatchObject({ page: "a4p5", next: "a5p2" });
  await page.screenshot({ path: new URL("01-a4p5-combined.png", SHOTS).pathname });
  note("page errors", errors);
});

test("pa3 a5p5 (a5p4 combined in): page=a5p4 loads a5p5 with the Time Period buttons and 10 levees; both pages' statements; tour-a5p5; the last page", async ({ page }) => {
  test.setTimeout(LOAD_MS + 600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  mkdirSync(SHOTS, { recursive: true });
  const sim = await boot(page, "a5p4");
  await onSurvivor(page, "a5p4", "a5p5");
  const src = (await page.locator(SIM).getAttribute("src"))!;
  note("frame src", src);
  expect(src).toContain("maxLevees=10");
  expect(src).toContain("timePeriodButtons=true");
  expect(src).toContain("mapType=street");
  const atLoad = await config(page);
  note("config at load", atLoad);
  expect(atLoad).toMatchObject({ timePeriod: "future", timePeriodButtons: true, maxLevees: 10, rainStrength: [0.0025, 0.005, 0.0125, 0.01], permeabilityValues: [0.009, 0.0009, 0.0001] });
  // a5p4's own (ST-F-015, 016, 027), a5p5's own (ST-F-029, 030, 031) and the one both had (ST-F-028).
  await statementsOfPage(page, "a5p5", ["ST-F-015", "ST-F-016", "ST-F-027", "ST-F-028", "ST-F-029", "ST-F-030", "ST-F-031"], "ST-F-005");
  await tourPlays(page, "a5p5", ["anchor:levees-button"]);
  expect(await h<any>(page, "pageChange.status")).toMatchObject({ page: "a5p5", next: null });

  // After the tour (a press would stop it): the Maps tab shows the three Time Period buttons; Present switches the map
  // and the page's rainStrength, permeability and maxLevees stay in force.
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  await clickCentre(page, sim.getByRole("tab").nth(tabs.indexOf("maps")));
  await expect(sim.getByText(/^(Past|Present|Future)$/)).toHaveCount(3);
  await page.screenshot({ path: new URL("02-a5p5-maps-tab.png", SHOTS).pathname });
  const before = await count(page, "TimePeriodChanged");
  await clickCentre(page, sim.getByText("Present", { exact: true }));
  await expect.poll(async () => (await config(page)).timePeriod, { timeout: 120_000, intervals: [250] }).toBe("present");
  await expect.poll(async () => (await config(page)).dataReady, { timeout: 120_000, intervals: [250] }).toBe(true);
  await expect.poll(() => count(page, "TimePeriodChanged"), { timeout: 30_000 }).toBe(before + 1);
  const onPresent = await config(page);
  note("config on the present map", onPresent);
  expect(onPresent).toMatchObject({ timePeriod: "present", maxLevees: 10, rainStrength: [0.0025, 0.005, 0.0125, 0.01], permeabilityValues: [0.009, 0.0009, 0.0001] });
  expect(onPresent.permeability).toContain("present");
  await page.screenshot({ path: new URL("03-a5p5-present.png", SHOTS).pathname });
  note("page errors", errors);
});
