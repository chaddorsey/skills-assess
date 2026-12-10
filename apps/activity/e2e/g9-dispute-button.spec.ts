// Plan 019, unit G9 (docs/completion/019-G9.md; the owner, 2026-12-08, verbatim: "Can you give me a switch to display a
// subtle button at lower left to trigger a family dispute at any given time?", then "actually lower right"): the
// `dispute=1` testing button, in a browser. The spec plays the tester: it clicks the button (and the student's own
// simulation controls); it calls no debug handle to make anything happen, and reads the record.
//
//  1. Flood A2P1 (`statements=1&triads=1&dispute=1`; no family= in the URL, so dispute=1 implies family=1): the student
//     starts a run and cuts it with Restart (the run ends); a press of the button puts three siblings up with three
//     signs: the record has the triad's showSigns (source `rules`, presenter sibling, stagger, the triad's three
//     statements in order); nothing dispatched is of tier `operate`. Picture 01.
//  2. Flood A2P1, the same switches: a press during a run (after Start) is refused; the note beside the button says
//     so, nothing of the family is dispatched; the note fades. Picture 02.
//  3. Wildfire A2P5 (`engine=causal&triads=1&dispute=1`): one press poses a wildfire triad (three signs). Picture 03.
//  4. Without the switch: no button, no note, no style, no `dispute` handle (flood and wildfire).
//  5. Placement, at 1440x900 and 1280x800, on flood A2P1, wildfire A2P5 and the Lab A2P5: the button is inside the
//     viewport at the lower right, it is the element on top at its centre, and no control of the simulation (inside
//     its frame) or of our page lies under it. Pictures 04-09 (the lower-right corner, hovered: full contrast).
//  6. The Lab A2P5 with the Lab's profile (`defaults=on`, which carries drafts=1) and `triads=1&dispute=1`: a press
//     before any completed run is refused by the page's rule ("no run has been completed yet", plan 007 amendment 11),
//     shown in the note (picture 10); after the student's Start, Pause, Reset a press poses TR-F-L1 (picture 11).
//
// Pictures to docs/completion/019-G9-shots/ (synthetic runs only).
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/019-G9-shots/", import.meta.url);
const FLOOD = "/?sim=flooding-model&page=a2p1&statements=1&triads=1&opening=beside&dispute=1";
const WILDFIRE = "/?page=a2p5&engine=causal&triads=1&dispute=1";
const LAB = "/?sim=lab&page=a2p5&defaults=on&triads=1&dispute=1";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const count = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
const button = (page: Page) => page.getByTestId("dispute-button");
const note = (page: Page) => page.getByTestId("dispute-note");

async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
const floodFrame = async (page: Page): Promise<Frame> => {
  const frame = await (await page.locator(SIM).elementHandle())?.contentFrame();
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
async function bootFlood(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  return sim;
}
async function floodStart(page: Page, sim: FrameLocator): Promise<void> {
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeEnabled({ timeout: 60_000 });
  const started = await count(page, "SimulationStarted");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationStarted"), { timeout: 60_000, intervals: [200] }).toBe(started + 1);
}
async function floodRestart(page: Page, sim: FrameLocator): Promise<void> {
  const restarted = await count(page, "SimulationRestarted");
  await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await expect.poll(() => count(page, "SimulationRestarted"), { timeout: 30_000, intervals: [100] }).toBe(restarted + 1);
}
const threeSignsUp = (page: Page) =>
  page.waitForFunction(() => {
    const a = (window as any).__hazbot.family?.hitAreas();
    return !!a && !!a[0] && !!a[1] && !!a[2];
  }, undefined, { timeout: 120_000 });
const noOperate = (rec: any[]) => {
  const types = rec.filter((e) => e.kind === "action-dispatched").map((e) => e.action.type as ActionType);
  expect(types.map((t) => ACTION_SPECS[t].tier)).not.toContain("operate");
  return types;
};
const shows = (rec: any[]) => rec.filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns");
async function pressButton(page: Page): Promise<void> {
  const b = (await button(page).boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
}
const lastOutcome = (page: Page) => page.evaluate(() => (window as any).__hazbot.dispute.status().last);

test.use({ viewport: { width: 1440, height: 900 } });

test("1. flood A2P1, after a run ends: one press, three signs up; the record has the triad's showSigns; nothing operates", async ({ page }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await bootFlood(page, FLOOD);
  await expect(button(page)).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: 600_000 });
  // dispute=1 implied the family (no family= in the URL).
  expect(await page.evaluate(() => (window as any).__hazbot.family.offstage())).toEqual([true, true, true]);
  await floodStart(page, sim);
  await (await floodFrame(page)).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 10, undefined, { polling: 100, timeout: 600_000 });
  await floodRestart(page, sim);
  const before = shows(await record(page)).length;
  await pressButton(page);
  await expect.poll(() => lastOutcome(page), { timeout: 120_000 }).toMatchObject({ ok: true });
  const outcome = await lastOutcome(page);
  await threeSignsUp(page);
  await page.waitForTimeout(800);
  await page.mouse.move(1430, 890);
  await page.screenshot({ path: new URL("01-flood-after-run-three-signs.png", SHOTS).pathname });
  const rec = await record(page);
  const triadShows = shows(rec).slice(before);
  expect(triadShows).toHaveLength(1);
  expect(triadShows[0]).toMatchObject({ source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger" } });
  expect(triadShows[0].action.signs).toHaveLength(3);
  const status = await page.evaluate(() => (window as any).__hazbot.triads.showing());
  expect(status).toMatchObject({ triad: outcome.triad, shownSeq: triadShows[0].seq });
  expect(triadShows[0].action.signs.map((s: any) => s.idea)).toEqual(status.signs.map((s: any) => s.statementId));
  const types = noOperate(rec);
  console.log(`G9-NOTES flood triad ${outcome.triad} signs ${JSON.stringify(status.signs.map((s: any) => s.statementId))} dispatched ${JSON.stringify(types)}`);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(errors).toEqual([]);
});

test("2. flood A2P1, during a run: the press is refused; the note says so; nothing of the family is dispatched", async ({ page }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await bootFlood(page, FLOOD);
  await expect(button(page)).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: 600_000 });
  await floodStart(page, sim);
  const dispatchedBefore = (await record(page)).filter((e) => e.kind === "action-dispatched").length;
  await pressButton(page);
  await expect(note(page)).toHaveAttribute("data-shown", "true");
  await expect(note(page)).toHaveText("A run is in progress: no dispute until it ends.");
  await expect(note(page)).toHaveAttribute("data-code", "run-open");
  await page.screenshot({ path: new URL("02-flood-during-run-refused.png", SHOTS).pathname });
  expect(await lastOutcome(page)).toEqual({ ok: false, code: "run-open", reason: "A run is in progress: no dispute until it ends." });
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-dispatched").length).toBe(dispatchedBefore);
  expect(await page.evaluate(() => (window as any).__hazbot.family.offstage())).toEqual([true, true, true]);
  // The note fades (NOTE_MS, 4 s).
  await expect(note(page)).toHaveAttribute("data-shown", "false", { timeout: 10_000 });
  noOperate(rec);
  expect(errors).toEqual([]);
});

test("3. wildfire A2P5 (engine=causal): one press poses a wildfire triad", async ({ page }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(WILDFIRE, { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await expect(button(page)).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: 600_000 });
  await pressButton(page);
  await expect.poll(() => lastOutcome(page), { timeout: 120_000 }).toMatchObject({ ok: true });
  const outcome = await lastOutcome(page);
  expect(outcome.triad).toMatch(/^TR-W-/);
  await threeSignsUp(page);
  await page.waitForTimeout(800);
  await page.mouse.move(1430, 890);
  await page.screenshot({ path: new URL("03-wildfire-three-signs.png", SHOTS).pathname });
  const rec = await record(page);
  const show = shows(rec).at(-1);
  expect(show.action.signs).toHaveLength(3);
  expect(show.action.signs.every((s: any) => /^ST-W-/.test(s.idea))).toBe(true);
  console.log(`G9-NOTES wildfire triad ${outcome.triad} signs ${JSON.stringify(show.action.signs.map((s: any) => s.idea))}`);
  noOperate(rec);
  expect(errors).toEqual([]);
});

test("4. without the switch: no button", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  for (const url of [FLOOD.replace("&dispute=1", ""), WILDFIRE.replace("&dispute=1", "")]) {
    await page.goto(url, { waitUntil: "commit" });
    await expect(page.locator(SIM)).toHaveCount(1, { timeout: LOAD_MS });
    await page.waitForFunction(() => !!(window as any).__hazbot?.triads || !!(window as any).__hazbot?.triadsRefused, undefined, { timeout: 600_000 });
    await page.waitForTimeout(2_000);
    await expect(button(page)).toHaveCount(0);
    await expect(note(page)).toHaveCount(0);
    expect(await page.evaluate(() => ({ style: !!document.getElementById("hazbot-dispute-style"), handle: "dispute" in (window as any).__hazbot }))).toEqual({ style: false, handle: false });
  }
});

// What lies under the button: our page's elements below it, and (where the frame is under it) the simulation's.
async function under(page: Page): Promise<{ ours: string[]; sim: string[]; top: string }> {
  const b = (await button(page).boundingBox())!;
  const points = [
    [b.x + b.width / 2, b.y + b.height / 2],
    [b.x + 2, b.y + 2],
    [b.x + b.width - 2, b.y + 2],
    [b.x + 2, b.y + b.height - 2],
    [b.x + b.width - 2, b.y + b.height - 2],
  ];
  const INTERACTIVE = "button,input,select,textarea,a,[role=slider],[role=button],[role=tab],[role=combobox],[tabindex]";
  const ours = await page.evaluate(
    ([pts, sel]) => {
      const out = new Set<string>();
      for (const [x, y] of pts as number[][]) {
        for (const e of document.elementsFromPoint(x!, y!)) {
          if ((e as HTMLElement).dataset?.testid === "dispute-button" || e.closest('[data-testid="dispute-button"]')) continue;
          const hit = e.closest(sel as string);
          if (hit && !hit.closest("iframe")) out.add(`${hit.tagName}${(hit as HTMLElement).dataset?.testid ? `[${(hit as HTMLElement).dataset.testid}]` : ""}`);
          if (e.tagName === "IFRAME") out.add("IFRAME");
        }
      }
      return [...out];
    },
    [points, INTERACTIVE] as const,
  );
  const top = await page.evaluate(([x, y]) => (document.elementFromPoint(x!, y!) as HTMLElement | null)?.closest("[data-testid]")?.getAttribute("data-testid") ?? "none", points[0]!);
  const sim: string[] = [];
  const frameEl = page.locator(SIM);
  const fb = await frameEl.boundingBox();
  if (fb && ours.includes("IFRAME")) {
    const frame = (await (await frameEl.elementHandle())!.contentFrame())!;
    const found = await frame.evaluate(
      ([pts, sel]) => {
        const out = new Set<string>();
        for (const [x, y] of pts as number[][]) {
          const e = document.elementFromPoint(x!, y!);
          if (!e) continue;
          const hit = e.closest(sel as string);
          out.add(hit ? `CONTROL:${hit.tagName}${(hit as HTMLElement).dataset?.testid ? `[${(hit as HTMLElement).dataset.testid}]` : ""}` : e.tagName);
        }
        return [...out];
      },
      [points.map(([x, y]) => [x! - fb.x, y! - fb.y]), INTERACTIVE] as const,
    );
    sim.push(...found);
  }
  return { ours: ours.filter((o) => o !== "IFRAME"), sim, top };
}

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`5. placement at ${vp.width}x${vp.height}: lower right, on top, clear of the simulation's controls (flood, wildfire, the Lab)`, async ({ page }) => {
    test.setTimeout(3 * LOAD_MS);
    await page.setViewportSize(vp);
    const placements: Record<string, unknown> = {};
    for (const [name, url, ready] of [
      ["flood", FLOOD, '[data-testid="start-stop-button"]'],
      ["wildfire", WILDFIRE, '[data-testid="start-button"]'],
      ["lab", LAB, "#interactive[data-connected='1']"],
    ] as const) {
      await page.goto(url, { waitUntil: "commit" });
      await expect(page.frameLocator(SIM).locator(ready)).toBeVisible({ timeout: LOAD_MS });
      await expect(button(page)).toBeVisible({ timeout: 60_000 });
      await page.waitForTimeout(name === "lab" ? 8_000 : 3_000);
      const b = (await button(page).boundingBox())!;
      expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
      expect(b.y + b.height).toBeLessThanOrEqual(vp.height);
      expect(b.x).toBeGreaterThan(vp.width - 60);
      expect(b.y).toBeGreaterThan(vp.height - 60);
      const u = await under(page);
      placements[name] = { box: b, ...u };
      expect(u.top).toBe("dispute-button");
      expect(u.ours).toEqual([]);
      expect(u.sim.filter((s) => s.startsWith("CONTROL:"))).toEqual([]);
      // At rest: low contrast; on hover: full.
      expect(Number(await button(page).evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.5);
      await button(page).hover();
      await expect.poll(() => button(page).evaluate((e) => Number(getComputedStyle(e).opacity)), { timeout: 5_000 }).toBe(1);
      const n = (vp.width === 1440 ? 4 : 7) + ["flood", "wildfire", "lab"].indexOf(name);
      await page.screenshot({ path: new URL(`0${n}-${name}-${vp.width}x${vp.height}-corner.png`, SHOTS).pathname, clip: { x: vp.width - 420, y: vp.height - 260, width: 420, height: 260 } });
      await page.mouse.move(vp.width / 2, vp.height / 2);
    }
    console.log(`G9-NOTES placement ${vp.width}x${vp.height} ${JSON.stringify(placements)}`);
  });
}

test("6. the Lab A2P5 (its profile, triads=1): refused before a completed run; after Start, Pause, Reset a press poses TR-F-L1", async ({ page }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Named edit (plan 024, AP4's finding 3): the Lab's profile no longer carries drafts=1 (since PA2), and the Lab's
  // triads are proposed, shown only with drafts=1; this test is about the dispute button, so it asks for drafts itself.
  await page.goto(`${LAB}&drafts=1`, { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect(button(page)).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.triads || !!(window as any).__hazbot?.triadsRefused, undefined, { timeout: 600_000 });
  const bank = await page.evaluate(() => {
    const t = (window as any).__hazbot.triads;
    return t ? t.list().map((id: string) => ({ id, fits: t.fits(id), whyNot: t.whyNot(id) })) : (window as any).__hazbot.triadsRefused;
  });
  console.log(`G9-NOTES lab bank ${JSON.stringify(bank)}`);
  await pressButton(page);
  await expect.poll(() => lastOutcome(page), { timeout: 120_000 }).not.toBeNull();
  const first = await lastOutcome(page);
  console.log(`G9-NOTES lab outcome before a run ${JSON.stringify(first)}`);
  expect(first).toMatchObject({ ok: false, code: "statement-refused" });
  await expect(note(page)).toHaveAttribute("data-shown", "true");
  await page.screenshot({ path: new URL("10-lab-before-run-refused.png", SHOTS).pathname });
  // The student's run on the Lab's own controls (lab-switches.spec.ts): Start, Pause, Reset.
  const named = async (n: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === n).length;
  for (const [sel, n] of [["#playback .play-pause", "StartedModel"], ["#playback .play-pause", "StoppedModel"], ["#playback .reset", "ReloadedModel"]] as const) {
    const before = await named(n);
    if (n === "StoppedModel") await page.waitForTimeout(3_000);
    await page.frameLocator(SIM).locator(sel).click({ timeout: 30_000 });
    await expect.poll(() => named(n), { timeout: 30_000, intervals: [250] }).toBe(before + 1);
  }
  await page.waitForTimeout(1_000);
  console.log(`G9-NOTES lab after run whyNot ${JSON.stringify(await page.evaluate(() => (window as any).__hazbot.triads?.whyNot("TR-F-L1")))}`);
  await pressButton(page);
  await expect.poll(async () => (await lastOutcome(page))?.ok === true || (await lastOutcome(page))?.reason !== first.reason, { timeout: 120_000 }).toBe(true);
  const second = await lastOutcome(page);
  console.log(`G9-NOTES lab outcome after a run ${JSON.stringify(second)}`);
  expect(second).toEqual({ ok: true, triad: "TR-F-L1" });
  await threeSignsUp(page);
  await page.waitForTimeout(800);
  await page.mouse.move(1430, 890);
  await page.screenshot({ path: new URL("11-lab-after-run-three-signs.png", SHOTS).pathname });
  noOperate(await record(page));
  expect(errors).toEqual([]);
});
