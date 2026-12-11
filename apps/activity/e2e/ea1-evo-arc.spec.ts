// Plan 030 EA (docs/completion/030-EA.md; the owner's round-4 answers BR4-E-adapt = after-intro and BR4-E-author =
// after-intro, docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json): the arc's two wordless points on
// Evolution Readiness, in a browser.
//  - a2p7 (stage 2), intro on: run 1 grows the scripted young (one size-5 seed in the middle box, light 6: young 5, 5, 5,
//    5, 4, 6; the model stops at its "Two of the new plants are wilted" message, which completes the run); the card for
//    ST-E-014 is posed and answered Agree citing run 1; run 2 grows them again -> R-adapt delivered, a ring on "Test
//    this" of ST-E-014's card (pointAt page:test-this).
//  - a3p2 (stage 3), intro on: nothing held, nothing written; a run's close -> R-author delivered, a ring on the words
//    box (pointAt page:words).
//  - a3p2 with intro=0: no arc decision, no point at the words box.
// Every test is held to 5 minutes; every wait is bounded. Pictures to docs/completion/030-EA-shots/.
// Plan 030 ER2 (the owner's round-6 EA-E-places-three = fund, EA-E-inspect = fund): two more a2p7 tests (intro on). The
// walk: one seed in the middle box; at the model's "Two of the new plants are wilted" message (run 1 completes; the Ok
// restarts the model: run 2) Pause; the information tool on the size-4 young (or, when its neighbours' pictures cover
// it, the size-6 young); the carry tool takes it to the box where it grows well (size 4: the bright top box, light 7;
// size 6: the dark bottom box, light 5) and one size-5 young to the same box; the information tool on that size-5
// young; Play a little, Pause; the information tool on the same two plants again; Play a little, Pause; the size-5
// young once more; Play a little, Pause (run 2's close:
// the moved young flowers where size 5 wilts; one plant inspected before and after its carry to another box; one
// wilted plant inspected early and late).
//  - ER2-a: then the card for ST-E-019 answered Agree citing a run; Play on to the model's next message ("Try moving your
//    wilted plants", which completes run 2); its Ok starts run 3; Pause -> R-adapt delivered, a ring on "Test this" of
//    ST-E-019's card. With HAZBOT_EA1_WRITE=1 (and only then) the record after the walk is written to
//    fixtures/evolution-readiness/er2-a2p7.json (a real recorded run for
//    sims/evolution-readiness/facts/er2-recorded.test.ts).
//  - ER2-b: the same walk; the card for ST-E-017 answered; run 3 as above, the moved young inspected once more while it
//    runs; Pause -> R-adapt delivered on ST-E-017's card.
// Pictures of ER2 to docs/completion/030-ER2-shots/.
import { mkdirSync, writeFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/";
const TEST_MS = 300_000;
const LOAD_MS = 90_000;
const STEP_MS = 10_000;
const SHOTS = new URL("../../../docs/completion/030-EA-shots/", import.meta.url);
// three-sunlight's boxes (docs/completion/022-ER4.md: sunlight-3-flowerboxes 580 x 490, y 65-130, 200-260, 330-400):
// the middle box's centre.
const MIDDLE_Y = 230 / 490;

const note = (label: string, v: unknown) => console.log(`EVO-EA ${label} ${JSON.stringify(v)}`);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const decisions = async (page: Page): Promise<string[]> =>
  ((await page.evaluate(() => (window as any).__hazbot.floodChooser?.decisions?.() ?? [])) as any[]).map((d) => `${d.row} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const points = async (page: Page, after = 0): Promise<string[]> =>
  (await record(page)).filter((e) => e.seq > after && e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => e.action.target.id);
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
const frame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("evo frame not found");
  return f;
};
const tick = (f: Frame): Promise<number> => f.evaluate(() => (window as any).hazbotRun?.current?.().tick ?? 0);
const running = (f: Frame): Promise<boolean> => f.evaluate(() => Boolean((window as any).model?.env?._isRunning));

// The model's message box, if one shows: its text; pressing its button dismisses it (the model restarts on Ok).
async function message(f: Frame): Promise<string | null> {
  const box = f.locator(".message-box").first();
  if ((await box.count()) === 0 || !(await box.isVisible().catch(() => false))) return null;
  return (await box.textContent().catch(() => null)) ?? "";
}
async function dismiss(f: Frame): Promise<void> {
  for (let i = 0; i < 3; i++) {
    const ok = f.locator(".message-box .button").first();
    if ((await ok.count()) === 0 || !(await ok.isVisible().catch(() => false))) return;
    await ok.click({ timeout: STEP_MS }).catch(() => undefined);
  }
}
async function press(page: Page, testid: string): Promise<void> {
  await dismiss(frame(page));
  await page.frameLocator(SIM).locator(`[data-testid="${testid}"]`).first().click({ timeout: STEP_MS });
}
async function plant(page: Page, fy: number, fx = 0.5): Promise<void> {
  await press(page, "add-seeds");
  const f = frame(page);
  const box = (await page.locator(SIM).boundingBox({ timeout: STEP_MS }))!;
  const p = await f.evaluate(([x, y]) => {
    const env = (window as any).model.env;
    const r = env.getView().view.getBoundingClientRect();
    const s = r.width / env.width;
    return { x: r.x + x * env.width * s, y: r.y + y * env.height * s };
  }, [fx, fy] as const);
  await page.mouse.click(box.x + p.x, box.y + p.y);
}
const started = async (page: Page): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").length;
async function ready(page: Page, p: string, intro: "1" | "0"): Promise<void> {
  await page.goto(`/?sim=evolution-readiness&page=${p}&defaults=on&opening=0&intro=${intro}`, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="play"]')).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click({ timeout: STEP_MS });
    await expect(deck).toHaveCount(0, { timeout: STEP_MS });
  }
}
// a2p7: Play until the model's "Two of the new plants are wilted" message (the young are made; the model stops: the run
// completes), bounded; then Ok, Pause if running, and Reset.
async function growYoung(page: Page): Promise<number> {
  const f = frame(page);
  const before = await started(page);
  await press(page, "play");
  await expect.poll(() => started(page), { timeout: STEP_MS }).toBe(before + 1);
  const startSeq = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").at(-1)!.seq as number;
  const seen: string[] = [];
  await expect
    .poll(
      async () => {
        const m = await message(f);
        if (m !== null) {
          seen.push(m.slice(0, 60));
          if (/new plants are wilted/.test(m)) return true;
          await dismiss(f);
        }
        return false;
      },
      { timeout: 150_000, intervals: [500] },
    )
    .toBe(true);
  note("messages", seen);
  note("tick at the young", await tick(f));
  await dismiss(f);
  // After Ok the model restarts by itself; Pause when its button shows (measured: it may not, then Reset alone).
  const pause = page.frameLocator(SIM).locator('[data-testid="pause"]').first();
  if ((await running(f)) && (await pause.isVisible().catch(() => false))) await pause.click({ timeout: STEP_MS });
  await press(page, "reset");
  return startSeq;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("EA a2p7 (intro on): a later run shows again the answered ST-E-014 -> R-adapt, a ring on 'Test this' of its card", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await ready(page, "a2p7", "1");
  note("arc", await page.evaluate(() => ({ arc: (window as any).__hazbot.arc?.stages ?? null, refused: (window as any).__hazbot.arcRefused ?? null, claimTest: Boolean((window as any).__hazbot.claimTest), claimTestRefused: (window as any).__hazbot.claimTestRefused ?? null })));
  await plant(page, MIDDLE_Y);
  await growYoung(page);
  // Run 1's own card (R-er-card, due after the quiet interval) is decided first, so it does not replace ST-E-014's card
  // later (measured in it030ea3: it did, posing ST-E-011 over it).
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-er-card /.test(d)), { timeout: 60_000, intervals: [1000] }).toBe(true);
  await page.waitForTimeout(1500);
  // The card for ST-E-014 (through a sibling's sign when the page has a family), answered Agree citing run 1.
  const why = await page.evaluate(() => (window as any).__hazbot.statement.whyNot("ST-E-014"));
  note("whyNot ST-E-014", why);
  expect(why).toBeNull();
  await page.evaluate(() => (window as any).__hazbot.statement.pose("ST-E-014"));
  const card = page.getByTestId("statement-card");
  const opened = await card.waitFor({ state: "visible", timeout: 15_000 }).then(() => true, () => false);
  if (!opened) {
    // Posed by a sibling: pick its sign.
    await page.waitForFunction(() => ((window as any).__hazbot.family?.hitAreas?.() ?? []).some((r: unknown) => r !== null), undefined, { timeout: 30_000 });
    const c = await page.evaluate(() => {
      const r = (window as any).__hazbot.family.hitAreas().find((x: unknown) => x !== null);
      return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    });
    await page.mouse.click(c.x, c.y);
  }
  await expect(card).toBeVisible({ timeout: 30_000 });
  await expect(card).toHaveAttribute("data-statement", "ST-E-014");
  await card.getByTestId("statement-agree").click({ timeout: STEP_MS });
  const picker = card.getByTestId("statement-run");
  if (await picker.isVisible().catch(() => false)) {
    const options = await picker.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
    await picker.selectOption(options.filter((v) => v !== "")[0]!);
    await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
  }
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "statement" && e.statementId === "ST-E-014" && e.response === "agree" && e.evidence.length > 0), { timeout: 30_000 }).toBe(true);
  const skip = card.getByTestId("statement-why-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: STEP_MS });
  await expect(card.getByTestId("statement-test")).toBeVisible({ timeout: STEP_MS });

  // Run 2: the same young again.
  const last = (await record(page)).at(-1)!.seq as number;
  await plant(page, MIDDLE_Y);
  await growYoung(page);
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-adapt (delivered|refused)/.test(d)), { timeout: 90_000, intervals: [1000] }).toBe(true);
  note("decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  note("carried", await page.evaluate(() => (window as any).__hazbot.arc?.carried?.() ?? null));
  expect(await decisions(page)).toContain("R-adapt delivered");
  await expect.poll(() => points(page, last), { timeout: 15_000 }).toContain("page:test-this");
  await expect(card).toHaveAttribute("data-statement", "ST-E-014");
  await page.waitForTimeout(800);
  await shot(page, "a01-a2p7-adapt-ring.png");
  expect(errors).toEqual([]);
});

test("EA a3p2 (intro on): nothing held, nothing written; a run's close -> R-author, a ring on the words box", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await ready(page, "a3p2", "1");
  await plant(page, MIDDLE_Y);
  const f = frame(page);
  await press(page, "play");
  await expect.poll(() => tick(f), { timeout: 60_000, intervals: [250] }).toBeGreaterThanOrEqual(15);
  await dismiss(f);
  if (await running(f)) await press(page, "pause");
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-author (delivered|refused)/.test(d)), { timeout: 90_000, intervals: [1000] }).toBe(true);
  note("decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  expect(await decisions(page)).toContain("R-author delivered");
  await expect.poll(() => points(page), { timeout: 15_000 }).toContain("page:words");
  await page.waitForTimeout(800);
  await shot(page, "a02-a3p2-author-ring.png");
});

test("EA a3p2 with intro=0: no arc decision, no point at the words box", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await ready(page, "a3p2", "0");
  expect(await page.evaluate(() => (window as any).__hazbot.arc ?? null)).toBeNull();
  await plant(page, MIDDLE_Y);
  const f = frame(page);
  await press(page, "play");
  await expect.poll(() => tick(f), { timeout: 60_000, intervals: [250] }).toBeGreaterThanOrEqual(15);
  await dismiss(f);
  if (await running(f)) await press(page, "pause");
  await page.waitForTimeout(30_000);
  const ds = await decisions(page);
  note("intro=0 decisions", ds.filter((d) => d.startsWith("R-")));
  expect(ds.filter((d) => d.startsWith("R-adapt") || d.startsWith("R-author"))).toEqual([]);
  expect(await points(page)).not.toContain("page:words");
  await shot(page, "a03-a3p2-intro-off.png");
});

// ---- plan 030 ER2 ----------------------------------------------------------------------------------------------------

const ER2_SHOTS = new URL("../../../docs/completion/030-ER2-shots/", import.meta.url);
const FIXTURES = new URL("../../../fixtures/evolution-readiness/", import.meta.url);
const EA1_WRITE = process.env.HAZBOT_EA1_WRITE === "1";
// The bright top box (light 7): y 65-130 of 490 (sunlight-3-flowerboxes' barriers).
const TOP_Y = 97;
// The dark bottom box (light 5): y 330-400.
const BOTTOM_Y = 365;
const er2Shot = async (page: Page, name: string) => {
  mkdirSync(ER2_SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, ER2_SHOTS).pathname });
};
type Plant = { size: number; gen: number; x: number; y: number; health: number; flowers: boolean; age: number };
const plants = (f: Frame): Promise<Plant[]> =>
  f.evaluate(() =>
    ((window as any).model.env.agents as any[]).map((a) => {
      const p = a.getAllProperties();
      const l = a.getLocation();
      return { size: p.size, gen: p.gen, x: l.x, y: l.y, health: p.health, flowers: Boolean(p["has flowers"]), age: p.age };
    }),
  );
// The page point of an environment point.
async function fieldAt(page: Page, ex: number, ey: number): Promise<{ x: number; y: number }> {
  const f = frame(page);
  const box = (await page.locator(SIM).boundingBox({ timeout: STEP_MS }))!;
  const p = await f.evaluate(([x, y]) => {
    const env = (window as any).model.env;
    const r = env.getView().view.getBoundingClientRect();
    const s = r.width / env.width;
    return { x: r.x + x * s, y: r.y + y * s };
  }, [ex, ey] as const);
  return { x: box.x + p.x, y: box.y + p.y };
}
// The information tool's bubbles, closed with their own close buttons (so a bubble never covers the next plant).
async function closeBubbles(page: Page): Promise<void> {
  const f = frame(page);
  const close = f.locator(".bubble .close");
  for (let i = 0; i < (await close.count()); i++) if (await close.nth(i).isVisible().catch(() => false)) await close.nth(i).click({ timeout: STEP_MS }).catch(() => undefined);
}
// A plant of `size` (gen 2, optionally away from y `notAtY`), with an environment point where the library's own hit
// test (env.getAgentAt, read only: what the info and carry tools use) finds THAT plant: its picture stands above its
// location (anchored at the bottom), so the location itself may miss it (measured: it030er2a, no AgentInspected).
type Where = { notAtY?: number; atY?: number };
async function tryFind(page: Page, size: number, where: Where = {}): Promise<(Plant & { hx: number; hy: number }) | null> {
  return frame(page).evaluate(
    ([sz, g, avoid, near]) => {
      const env = (window as any).model.env;
      for (const a of env.agents as any[]) {
        const p = a.getAllProperties();
        const l = a.getLocation();
        if (p.size !== sz || p.gen !== g || (avoid !== null && Math.abs(l.y - avoid) <= 30) || (near !== null && Math.abs(l.y - near) > 30)) continue;
        // Nearest offsets first; a neighbour's picture may cover part of this one (measured, it030er2b: the size-6 young).
        const offs: [number, number][] = [];
        for (let dy = -44; dy <= 4; dy += 4) for (let dx = -16; dx <= 16; dx += 4) offs.push([dx, dy]);
        offs.sort((p, q) => Math.hypot(p[0], p[1] + 12) - Math.hypot(q[0], q[1] + 12));
        for (const [dx, dy] of offs)
            if (env.getAgentAt(l.x + dx, l.y + dy) === a) return { size: p.size, gen: p.gen, x: l.x, y: l.y, health: p.health, flowers: Boolean(p["has flowers"]), age: p.age, hx: l.x + dx, hy: l.y + dy };
      }
      return null;
    },
    [size, 2, where.notAtY ?? null, where.atY ?? null] as const,
  );
}
async function find(page: Page, size: number, where: Where = {}): Promise<Plant & { hx: number; hy: number }> {
  const r = await tryFind(page, size, where);
  if (!r) throw new Error(`no plant of size ${size} (${JSON.stringify(where)}) that the hit test finds`);
  return r;
}
async function inspectPlant(page: Page, size: number, where: Where = {}): Promise<void> {
  await press(page, "info");
  await closeBubbles(page);
  const a = await find(page, size, where);
  const at = await fieldAt(page, a.hx, a.hy);
  const n = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "AgentInspected").length;
  await page.mouse.click(at.x, at.y);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "AgentInspected").length, { timeout: STEP_MS }).toBe(n + 1);
}
// Carries a plant so that its location ends at (ex, ey): pressed where the hit test finds it, moved by the difference.
async function carryPlant(page: Page, size: number, ex: number, ey: number, where: Where = {}): Promise<void> {
  await press(page, "carry");
  await closeBubbles(page);
  const a = await find(page, size, where);
  const from = await fieldAt(page, a.hx, a.hy);
  const to = await fieldAt(page, a.hx + (ex - a.x), a.hy + (ey - a.y));
  const n = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "AgentCarried").length;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / 6, from.y + ((to.y - from.y) * i) / 6);
  await page.mouse.up();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "AgentCarried").length, { timeout: STEP_MS }).toBe(n + 1);
}
// Pause, whatever the toolbar shows: a model that restarted itself after a message's Ok may show Play while it runs
// (er-replay-inputs.ts "stop"); then Play (which shows Pause) and Pause.
async function pauseNow(page: Page): Promise<void> {
  const f = frame(page);
  for (let i = 0; i < 3 && (await running(f)); i++) {
    await dismiss(f);
    const pause = page.frameLocator(SIM).locator('[data-testid="pause"]').first();
    if (!(await pause.isVisible().catch(() => false))) await page.frameLocator(SIM).locator('[data-testid="play"]').first().click({ timeout: STEP_MS });
    await pause.click({ timeout: STEP_MS }).catch(() => undefined);
    await expect.poll(() => running(f), { timeout: 3_000 }).toBe(false).catch(() => undefined);
  }
  expect(await running(f)).toBe(false);
}
async function playFor(page: Page, ticks: number): Promise<void> {
  const f = frame(page);
  const t0 = await tick(f);
  await press(page, "play");
  await expect.poll(() => tick(f), { timeout: 60_000, intervals: [200] }).toBeGreaterThanOrEqual(t0 + ticks);
  await pauseNow(page);
}
// Waits for the model's message matching `re` (others are dismissed), bounded; returns with it still showing.
async function waitMessage(page: Page, re: RegExp, ms: number): Promise<string[]> {
  const f = frame(page);
  const seen: string[] = [];
  await expect
    .poll(
      async () => {
        const m = await message(f);
        if (m === null) return false;
        if (re.test(m)) return true;
        seen.push(m.slice(0, 60));
        await dismiss(f);
        return false;
      },
      { timeout: ms, intervals: [400] },
    )
    .toBe(true);
  return seen;
}
// The walk of the header, to run 2's last close. Returns run 2's start seq.
async function walk(page: Page): Promise<{ size: number; y: number }> {
  const f = frame(page);
  await plant(page, MIDDLE_Y);
  await press(page, "play");
  note("messages before the young", await waitMessage(page, /new plants are wilted/, 150_000));
  note("tick at the young", await tick(f));
  await dismiss(f);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").length, { timeout: STEP_MS }).toBe(2);
  const run2 = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").at(-1)!.seq as number;
  await pauseNow(page);
  note("plants after the young", await plants(f));
  // The young of another size to move: size 4 to the bright top box (light 7, where it grows well), or, when no point of
  // the size-4 young is free of its neighbours' pictures (the model places the young at random, 20 px apart), size 6
  // to the dark bottom box (light 5). One size-5 young goes to the same box (it wilts there).
  const off = (await tryFind(page, 4, { atY: MIDDLE_Y * 490 })) ? { size: 4, y: TOP_Y } : { size: 6, y: BOTTOM_Y };
  note("moved", off);
  await inspectPlant(page, off.size);
  await carryPlant(page, off.size, 200, off.y);
  await carryPlant(page, 5, 420, off.y, { notAtY: off.y });
  await inspectPlant(page, 5, { atY: off.y });
  await closeBubbles(page);
  await playFor(page, 12);
  await inspectPlant(page, off.size, { atY: off.y });
  await inspectPlant(page, 5, { atY: off.y });
  await closeBubbles(page);
  await playFor(page, 4);
  // The size-5 young once more: wilted now at both of its last two looks (measured, it030er2d: right after the carry its
  // health was still 1, the light rule not yet run).
  await inspectPlant(page, 5, { atY: off.y });
  await closeBubbles(page);
  await playFor(page, 4);
  // The page's record takes the frame's events through a message: wait until run 2's last Pause is in it (measured,
  // it030er2b: written before it, the record ended at the resume).
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event").at(-1)?.name, { timeout: STEP_MS }).toBe("ModelStopped");
  const ps = await plants(f);
  note("plants at run 2's close", ps);
  const evs = (await record(page)).filter((e) => e.kind === "student-event" && e.seq >= run2);
  note("inspections", evs.filter((e) => e.name === "AgentInspected").map((e) => ({ seq: e.seq, at: e.data.at, size: e.data.properties.size, age: e.data.properties.age, health: e.data.properties.health })));
  note("carries", evs.filter((e) => e.name === "AgentCarried").map((e) => ({ seq: e.seq, from: e.data.from, to: e.data.to })));
  note("run 2 places at its last close", evs.filter((e) => e.name === "ModelStopped").at(-1)?.data?.state?.places ?? null);
  // What the walk set up, in the model itself: size 4 flowering in the top box, a size-5 young wilting there.
  expect(ps.some((p) => p.size === off.size && Math.abs(p.y - off.y) <= 30 && p.flowers)).toBe(true);
  expect(ps.some((p) => p.size === 5 && Math.abs(p.y - off.y) <= 30 && p.health < 0.99)).toBe(true);
  return off;
}
// The card for `id`, answered Agree citing a run, "Why?" skipped; "Test this" showing.
async function answer(page: Page, id: string) {
  const why = await page.evaluate((x) => (window as any).__hazbot.statement.whyNot(x), id);
  note(`whyNot ${id}`, why);
  expect(why).toBeNull();
  await page.evaluate((x) => (window as any).__hazbot.statement.pose(x), id);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible({ timeout: 30_000 });
  await expect(card).toHaveAttribute("data-statement", id);
  await card.getByTestId("statement-agree").click({ timeout: STEP_MS });
  const picker = card.getByTestId("statement-run");
  if (await picker.isVisible().catch(() => false)) {
    const options = await picker.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
    await picker.selectOption(options.filter((v) => v !== "").at(-1)!);
    await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
  }
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "statement" && e.statementId === id && e.response === "agree" && e.evidence.length > 0), { timeout: 30_000 }).toBe(true);
  const skip = card.getByTestId("statement-why-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: STEP_MS });
  await expect(card.getByTestId("statement-test")).toBeVisible({ timeout: STEP_MS });
  return card;
}
// Run 2's own ordinary card, if one comes, decided before the statement is posed (so it does not replace that card
// later: EA, it030ea3); bounded, and not required.
async function settle(page: Page): Promise<void> {
  const came = await expect.poll(async () => (await decisions(page)).some((d) => /^R-er-card /.test(d)), { timeout: 45_000, intervals: [1000] }).toBe(true).then(() => true, () => false);
  note("run 2's ordinary card decided", came);
  await page.waitForTimeout(1500);
}
// Play on to the model's "Try moving your wilted plants" (it completes run 2); its Ok restarts the model (run 3).
async function toRun3(page: Page): Promise<number> {
  const f = frame(page);
  const n = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").length;
  await press(page, "play");
  note("messages before run 3", await waitMessage(page, /Try moving your wilted plants/, 90_000));
  note("tick at run 2's end", await tick(f));
  await dismiss(f);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").length, { timeout: STEP_MS }).toBeGreaterThan(n + 1);
  return (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").at(-1)!.seq as number;
}

test("ER2-a a2p7 (intro on): the walk shows ST-E-019; answered, run 3 shows it again -> R-adapt, a ring on 'Test this' of its card", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await ready(page, "a2p7", "1");
  await walk(page);
  if (EA1_WRITE) {
    mkdirSync(FIXTURES, { recursive: true });
    writeFileSync(new URL("er2-a2p7.json", FIXTURES), JSON.stringify({ about: "Plan 030 ER2: the record of e2e/ea1-evo-arc.spec.ts's ER2-a walk on a2p7 (intro=1), a real recorded run: places on three-sunlight, the information tool's inspections with `at`, two carries; read by sims/evolution-readiness/facts/er2-recorded.test.ts. Written only with HAZBOT_EA1_WRITE=1.", page: "a2p7", entries: await record(page) }, null, 1) + "\n");
  }
  await er2Shot(page, "r01-a2p7-walk-run2-closed.png");
  await settle(page);
  const card = await answer(page, "ST-E-019");
  const last = (await record(page)).at(-1)!.seq as number;
  await toRun3(page);
  await pauseNow(page);
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-adapt (delivered|refused)/.test(d)), { timeout: 90_000, intervals: [1000] }).toBe(true);
  note("decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  note("carried", await page.evaluate(() => (window as any).__hazbot.arc?.carried?.() ?? null));
  expect(await decisions(page)).toContain("R-adapt delivered");
  await expect.poll(() => points(page, last), { timeout: 15_000 }).toContain("page:test-this");
  await expect(card).toHaveAttribute("data-statement", "ST-E-019");
  await page.waitForTimeout(800);
  await er2Shot(page, "r02-a2p7-adapt-ring-st-e-019.png");
  expect(errors).toEqual([]);
});

test("ER2-b a2p7 (intro on): ST-E-017 answered; run 3 inspects the same plant again -> R-adapt, a ring on 'Test this' of its card", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await ready(page, "a2p7", "1");
  const off = await walk(page);
  await settle(page);
  const card = await answer(page, "ST-E-017");
  const last = (await record(page)).at(-1)!.seq as number;
  await toRun3(page);
  // The size-4 plant, inspected once more while run 3 runs (older than at its last inspection).
  await inspectPlant(page, off.size, { atY: off.y });
  await page.waitForTimeout(1000);
  await closeBubbles(page);
  await pauseNow(page);
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-adapt (delivered|refused)/.test(d)), { timeout: 90_000, intervals: [1000] }).toBe(true);
  note("decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  note("carried", await page.evaluate(() => (window as any).__hazbot.arc?.carried?.() ?? null));
  expect(await decisions(page)).toContain("R-adapt delivered");
  await expect.poll(() => points(page, last), { timeout: 15_000 }).toContain("page:test-this");
  await expect(card).toHaveAttribute("data-statement", "ST-E-017");
  await page.waitForTimeout(800);
  await er2Shot(page, "r03-a2p7-adapt-ring-st-e-017.png");
  expect(errors).toEqual([]);
});
