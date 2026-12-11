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
import { mkdirSync } from "node:fs";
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
