// Plan 016, unit L7 (docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md, section 6b.3 L7,
// done-when): every Lab tour played end to end, and no `student-event` with `actor: "hazbot"`.
//
// The tours (all PROPOSED until plan 019 unit M2; APPROVED by the owner's G2 mark 4=A, 2026-12-07; the owner's sheet is
// docs/pedagogy/review/affordance-tours-lab.md):
//  - the two page tours, `tour-a2p5` and `tour-a3p2` (contracts LAB_PAGE_TOURS), each played when its page is entered
//    with `tour=1` (features/tour.ts);
//  - the three affordance tours (contracts LAB_AFFORDANCES), each chosen at page load with `affordance=<id>` and
//    `drafts=1` (the Lab's claims member is PROPOSED, unit L5): starting-water-level on a2p5, rain on a3p2, model-view
//    on a2p5; and the refusal of one without drafts=1 (unit M2: no refusal any more; starting-water-level now plays
//    without drafts=1);
//  - the model-tab tour (`tour:model-tab`, features/companion.ts) on the open flood page with the Lab as companion,
//    chosen with `tour=model-tab` (drafts=1: the tab labels are drafts).
//
// Per tour, from the page's entry (its `rung` entry) to the tour's end: it ends `finished`; every action it dispatched
// is source `script`, wordless by ACTION_SPECS, of tier indicate, and exactly the tour script's actions in order; no
// action is rejected (every target was found); no `say`, `setPrompt` or `statement`; the prompt area holds no text; and
// the whole record has no `student-event` with `actor: "hazbot"`, and on a Lab page no student event at all (nothing
// was pressed; the Flood Explorer logs events of its own at load, so on the open page its events are printed instead).
// "Follow water droplet" is disabled until the model runs (016-L0.md): the a3p2 tour points at it while it is disabled
// (asserted), never pulses it, and nothing waits for it to enable. On the open page the tour presses no tab: the Town
// model stays shown and no Lab frame is created.
//
// One picture per tour, at its first ring (or first point when it rings nothing), to docs/completion/016-L7-shots/,
// for the owner's review; a picture that cannot be taken within its bound is reported in the log, not failed.
//
// The models are never started and nothing waits for a model to end. Every wait has an explicit timeout; each test's
// timeout is at most 5 minutes.
import { mkdirSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { ACTION_SPECS, LAB_AFFORDANCES, LAB_PAGE_TOURS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 200_000;
const PLAY_MS = 120_000;
const SHOT_MS = 15_000;
const SHOTS = new URL("../../../docs/completion/016-L7-shots/", import.meta.url);
const FLOOD_PATH = "/sim/flooding-model/index.html";

type Debug = "tour" | "affordanceTour" | "modelTabTour";
interface Visit { page: string; script: string; rungSeq: number; startSeq: number | null; endSeq: number | null; end: string | null }

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const status = (page: Page, which: Debug): Promise<{ state: string; visits: Visit[] }> => page.evaluate((w) => (window as any).__hazbot[w].status(), which);
const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);

// The actions a tour script dispatches, in order, as the record writes them (waits dispatch nothing).
function expectedActions(script: string): unknown[] {
  return script
    .trim()
    .split("\n")
    .filter((l) => !l.startsWith("wait "))
    .map((l) => {
      const [verb, arg] = l.split(" ") as [string, string | undefined];
      if (verb === "pulse") return { type: "pulse", anchor: arg };
      if (verb === "lookAt" || verb === "pointAt") {
        if (arg!.startsWith("anchor:")) return { type: verb, target: { kind: "anchor", id: arg!.slice("anchor:".length) } };
        const [, name, index] = arg!.split(":");
        return { type: verb, target: { kind: "region", region: { name, index: Number(index) } } };
      }
      return { type: verb };
    });
}

// Watches the prompt area from now on (as affordance-tour.spec.ts does).
async function watchPrompt(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as any;
    const area = document.querySelector('[data-testid="prompt-area"]');
    w.__promptTexts = [] as string[];
    if (!area) return;
    const look = () => {
      const t = (area.textContent ?? "").trim();
      if (t !== "") w.__promptTexts.push(t);
    };
    look();
    new MutationObserver(look).observe(area, { childList: true, subtree: true, characterData: true });
  });
}

async function bootLab(page: Page, query: string, which: Debug): Promise<void> {
  await page.goto(`/?sim=lab&${query}`, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(
      async () =>
        (await modelFrame(page)?.evaluate(() => {
          const m = (window as any).APP;
          return Boolean(m && m.template && m.world && m.patches && m.patches.some((p: any) => p.type !== "sky"));
        })) ?? false,
      { timeout: LOAD_MS, intervals: [500] },
    )
    .toBe(true);
  await page.waitForFunction((w) => !!(window as any).__hazbot?.[w] && !!(window as any).__hazbot?.record, which, { timeout: LOAD_MS });
  await watchPrompt(page);
}

async function shot(page: Page, name: string): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  try {
    await page.screenshot({ path: new URL(name, SHOTS).pathname, timeout: SHOT_MS });
  } catch (e) {
    console.log(`L7-SHOT ${name} not taken: ${String(e).split("\n")[0]}`);
  }
}

// Plays the tour the page chose and checks it (see the header). `during` runs once, at the tour's first ring or point.
// `pressFree`: the page writes no student event by itself (the Lab's shell logs only presses), so none may appear.
async function playAndCheck(page: Page, which: Debug, label: string, script: string, during?: () => Promise<void>, pressFree = true): Promise<void> {
  const t0 = Date.now();
  await expect.poll(async () => (await status(page, which)).visits.length, { timeout: LOAD_MS, intervals: [250] }).toBe(1);
  // For the record: the bridge's readiness (features/tour-mount.ts waits for `bridge.ready()` before a tour can start).
  console.log(`L7-READY ${label} ${JSON.stringify(await page.evaluate((w) => ({ bridge: (window as any).__hazbot.bridge.status(), tour: (window as any).__hazbot[w].status() }), which))}`);
  await expect.poll(async () => (await status(page, which)).visits[0]!.startSeq, { timeout: LOAD_MS, intervals: [250] }).not.toBeNull();
  const firstMark = script.includes("\npulse ") || script.startsWith("pulse ") ? "pulse" : "pointAt";
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === firstMark), { timeout: PLAY_MS, intervals: [100] })
    .toBe(true);
  if (during) await during();
  await shot(page, `${label}.png`);
  await expect.poll(async () => (await status(page, which)).visits[0]!.end, { timeout: PLAY_MS, intervals: [250] }).toBe("finished");
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome"), { timeout: 30_000, intervals: [250] })
    .toBe(true);
  const st = await status(page, which);
  const v = st.visits[0]!;
  expect(st.state).toBe("idle");
  const rec = await record(page);
  const lastTour = rec.filter((e) => e.kind === "action-dispatched" && e.source === "script").at(-1)!.seq;
  const end = Math.max(v.endSeq!, lastTour);
  const fromEntry = rec.filter((e) => e.seq >= v.rungSeq && e.seq <= end);
  console.log(`L7-TOUR ${label} played ${Math.round((Date.now() - t0) / 1000)}s window ${JSON.stringify(fromEntry.map((e) => `${e.seq} ${e.kind}${e.name ? `:${e.name}:${e.actor}` : ""}${e.action ? `:${e.action.type}:${e.source}` : ""}`))}`);
  expect(fromEntry.filter((e) => e.kind === "statement"), `${label}: no statement`).toEqual([]);
  expect(fromEntry.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && ["say", "setPrompt"].includes(e.action?.type)), `${label}: no words`).toEqual([]);
  expect(fromEntry.filter((e) => e.kind === "action-rejected"), `${label}: every target found`).toEqual([]);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.seq > v.startSeq! && e.seq <= end);
  for (const e of dispatched) {
    expect(e.source, `${label}: seq ${e.seq}`).toBe("script");
    expect(ACTION_SPECS[e.action.type as ActionType].words, `${label}: seq ${e.seq} ${e.action.type}`).toBe(false);
    expect(ACTION_SPECS[e.action.type as ActionType].tier, `${label}: seq ${e.seq} ${e.action.type}`).toBe("indicate");
  }
  expect(dispatched.map((e) => e.action), `${label}: exactly the tour`).toEqual(expectedActions(script));
  // Nothing was pressed: no student event at all, and none ever actor hazbot.
  expect(rec.filter((e) => e.kind === "student-event" && e.actor === "hazbot"), `${label}: no student-event by hazbot`).toEqual([]);
  if (pressFree) expect(rec.filter((e) => e.kind === "student-event"), `${label}: no student event`).toEqual([]);
  else console.log(`L7-EVENTS ${label} ${JSON.stringify(rec.filter((e) => e.kind === "student-event").map((e) => `${e.name}:${e.actor}`))}`);
  expect(await page.evaluate(() => (window as any).__promptTexts), `${label}: the prompt area stayed empty`).toEqual([]);
}

const affordanceTour = (id: string): string => LAB_AFFORDANCES.find((a) => a.id === id)!.tour!;

test.describe("the Lab's tours, 1440 x 900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("page tour a2p5 (tour=1): the menu, the slider and Start ringed, then the bank and the river", async ({ page }) => {
    test.setTimeout(TEST_MS);
    await bootLab(page, "page=a2p5&tour=1", "tour");
    await playAndCheck(page, "tour", "01-tour-a2p5", LAB_PAGE_TOURS["tour-a2p5"]!);
  });

  test("page tour a3p2 (tour=1): Follow water droplet is pointed at while it is disabled, never ringed", async ({ page }) => {
    test.setTimeout(TEST_MS);
    await bootLab(page, "page=a3p2&tour=1", "tour");
    const follow = page.frameLocator(SIM).locator("#followRainButton button");
    await expect(follow).toBeDisabled({ timeout: LOAD_MS });
    await playAndCheck(page, "tour", "02-tour-a3p2", LAB_PAGE_TOURS["tour-a3p2"]!);
    // Still disabled after the tour: nothing started the model.
    await expect(follow).toBeDisabled({ timeout: 10_000 });
    const rec = await record(page);
    expect(rec.some((e) => e.kind === "action-dispatched" && e.action.type === "pointAt" && e.action.target?.id === "follow-droplet")).toBe(true);
    expect(rec.some((e) => e.kind === "action-dispatched" && e.action.type === "pulse" && e.action.anchor === "follow-droplet")).toBe(false);
  });

  // Unit M2 (owner's G2 marks, 2026-12-07, 4=A: the Lab tours approved, `claims.affordances` and
  // `claims.claimAffordances` out of labFace.drafts; was: "... refused without drafts=1", the page
  // `page=a2p5&affordance=starting-water-level` polled to affordanceTourRefused /^affordance=starting-water-level is
  // refused: .*drafts=1/ and no affordanceTour handle, then both tours played with drafts=1): starting-water-level plays
  // WITHOUT drafts=1 (no refusal); model-view still plays with drafts=1 as before.
  test("affordance tours on a2p5: starting-water-level without drafts=1 (approved, unit M2), model-view with drafts=1", async ({ page }) => {
    test.setTimeout(TEST_MS);
    for (const [id, label, drafts] of [
      ["starting-water-level", "03-affordance-starting-water-level-a2p5", ""],
      ["model-view", "04-affordance-model-view-a2p5", "drafts=1&"],
    ] as const) {
      await bootLab(page, `page=a2p5&${drafts}affordance=${id}`, "affordanceTour");
      expect(await page.evaluate(() => (window as any).__hazbot.affordanceTourRefused ?? null), id).toBeNull();
      await playAndCheck(page, "affordanceTour", label, affordanceTour(id));
    }
  });

  test("affordance tour rain on a3p2 (drafts=1)", async ({ page }) => {
    test.setTimeout(TEST_MS);
    await bootLab(page, "page=a3p2&drafts=1&affordance=rain", "affordanceTour");
    await playAndCheck(page, "affordanceTour", "05-affordance-rain-a3p2", affordanceTour("rain"));
  });

  test("the model-tab tour on the open flood page (companion=lab:a2p5, tour=model-tab): the Lab tab ringed, no tab pressed", async ({ page }) => {
    test.setTimeout(TEST_MS);
    await page.goto("/?sim=flooding-model&page=open&open=1&drafts=1&companion=lab:a2p5&tour=model-tab", { timeout: LOAD_MS });
    await expect(page.frameLocator(SIM).locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
    await expect
      .poll(() => page.frames().find((f) => f.url().includes(FLOOD_PATH))?.evaluate(() => !!(window as any).sim?.dataReady) ?? false, { timeout: LOAD_MS, intervals: [1000] })
      .toBe(true);
    await page.waitForFunction(() => !!(window as any).__hazbot?.modelTabTour && !!(window as any).__hazbot?.record, undefined, { timeout: LOAD_MS });
    await watchPrompt(page);
    const script = await page.evaluate(() => JSON.stringify((window as any).__hazbot.modelTabTour.status().tabs));
    expect(JSON.parse(script)).toEqual(["lab:a2p5"]);
    const ringOnTab = async () => {
      const read = () => page.evaluate(() => {
        const ring = document.querySelector(".pulse-ring") as HTMLElement | null;
        const tab = document.querySelector('[data-testid="companion-tab"][data-tab="lab:a2p5"]') as HTMLElement | null;
        if (!ring || !tab) return null;
        const a = ring.getBoundingClientRect();
        const b = tab.getBoundingClientRect();
        return { anchor: ring.dataset.anchor ?? null, dx: a.x + a.width / 2 - (b.x + b.width / 2), dy: a.y + a.height / 2 - (b.y + b.height / 2) };
      });
      // The ring is placed once the pulse is accepted and stays until clearPulse (3 s later): poll briefly for it.
      await expect.poll(read, { timeout: 5000, intervals: [100] }).not.toBeNull();
      const r = await read();
      console.log(`L7-RING ${JSON.stringify(r)}`);
      expect(r).not.toBeNull();
      expect(Math.hypot(r!.dx, r!.dy)).toBeLessThanOrEqual(8);
    };
    await playAndCheck(
      page,
      "modelTabTour",
      "06-model-tab-open",
      "lookAt anchor:model-tab:lab:a2p5\npointAt anchor:model-tab:lab:a2p5\npulse model-tab:lab:a2p5\nwait 3s\nclearPulse\ngoHome\n",
      ringOnTab,
      // The Flood Explorer logs events of its own at load; the record is checked for actor hazbot and ModelShown only.
      false,
    );
    // No tab was pressed: the Town model is still shown, no Lab frame exists, no ModelShown entry.
    const c = await page.evaluate(() => (window as any).__hazbot.companion());
    expect(c.shown).toBe("host");
    expect(await page.evaluate(() => [...document.querySelectorAll("iframe")].filter((f) => f.src.includes("/sim/lab/")).length)).toBe(0);
    expect((await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelShown")).toEqual([]);
  });
});
