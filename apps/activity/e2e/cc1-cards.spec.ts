// Plan 020, unit CC1 (docs/completion/020-CC1.md): the claim card's place and its sparkles, on flood A2P1 with
// notebook=1, question=1 and drafts=1 (and prove=1, dispute=1 for the bottom-right corner).
//
// The stored record is SEEDED before the load with one completed synthetic run on A2P1 (a start and its natural end, as
// student-events), so that plan 007's amendment 11 lets the page pose a card without a 15-minute live run. Everything
// after the load is the student's, except the two posings, made through the debug handles (flood has no engine).
//
//  1. A "Prove me wrong" card is posed (bottom right), then the claim card. The claim card is right of the notebook,
//     under the band, at the top of the simulation, and overlaps neither the band, the notebook, the "Prove me wrong"
//     card nor the dispute button (boxes, and hit tests at each one's centre and the card's corners). Picture 01.
//  2. At arrival the burst's six animations run; after SPARKLE.arriveMs the burst is gone and the three pulse
//     animations run. Picture 02.
//  3. The student answers (Disagree, citing run 1): the sparkles are removed and nothing in the dock animates. Picture 03.
//  4. At 1280x800, a statement saved and made "I think" (pinned): the words box's Save is in view without scrolling (the
//     tab not scrolled, Save inside the tab and the window, and the point at its centre is Save). Picture 04.
//  5. Reduced motion (a second load): one static marker, no animation at all; removed when the card is taken up.
// Pictures into docs/completion/020-CC1-shots/.
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/020-CC1-shots/", import.meta.url);
const URL_A2P1 = "/?sim=flooding-model&page=a2p1&statements=1&facts=1&attach=1&drafts=1&notebook=1&question=1&prove=1&dispute=1";
const PREFIX = "hazbot.evidence.flooding-model.v1.";
const ST = "ST-F-005";
const PROVE_IDS = ["ST-F-006", "ST-F-009"];
const ARRIVE_MS = 2600; // features/claim-dock.ts SPARKLE.arriveMs

const STREAM = readFileSync(new URL("../../../fixtures/flooding-model/runs-start-end.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as { name: string; data: unknown });
const RUN = ["SimulationStarted", "SimulationEnded"].map((n) => STREAM.find((e) => e.name === n)!);

async function boot(page: Page): Promise<void> {
  await page.addInitScript(
    ([prefix, run]) => {
      if (window !== window.top) return;
      for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(prefix)) return;
      const at = Date.now() - 60_000;
      const put = (e: Record<string, unknown>) => localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
      put({ seq: 1, at, rung: null, kind: "session", sessionId: "cc1-seed", persisted: true, sim: "flooding-model" });
      put({ seq: 2, at, rung: "a2p1", kind: "rung", enteredRung: "a2p1" });
      run.forEach((e, i) =>
        put({ seq: 3 + i, at: at + 1000 * (i + 1), rung: "a2p1", kind: "student-event", name: e.name, data: e.data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }),
      );
    },
    [PREFIX, RUN] as const,
  );
  await page.goto(URL_A2P1, { waitUntil: "commit" });
  const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => {
    const h = (window as any).__hazbot;
    return !!h?.claimDock && !!h?.statement && !!h?.question && !!h?.claims && !!document.querySelector('[data-testid="central-question"]');
  }, undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(1_500);
}

const dockAnimations = (page: Page) =>
  page.evaluate(() => {
    const dock = document.querySelector('[data-testid="claim-dock"]')!;
    return document
      .getAnimations()
      .filter((a) => dock.contains((a.effect as KeyframeEffect | null)?.target as Node))
      .map((a) => ({ name: (a as CSSAnimation).animationName, state: a.playState }));
  });

const geometry = (page: Page) =>
  page.evaluate(() => {
    const r = (sel: string) => {
      const n = document.querySelector(sel);
      if (!n) return null;
      const b = n.getBoundingClientRect();
      return { left: Math.round(b.left), top: Math.round(b.top), right: Math.round(b.right), bottom: Math.round(b.bottom) };
    };
    const card = document.querySelector('[data-testid="claim-dock"] > [data-testid="statement-card"]') as HTMLElement;
    const c = card.getBoundingClientRect();
    const within = (x: number, y: number, sel: string) => {
      const hit = document.elementFromPoint(x, y);
      const n = document.querySelector(sel);
      return hit !== null && n !== null && (hit === n || n.contains(hit));
    };
    const centre = (sel: string) => {
      const b = document.querySelector(sel)!.getBoundingClientRect();
      return within(b.left + b.width / 2, b.top + b.height / 2, sel);
    };
    const CARD = '[data-testid="claim-dock"] > [data-testid="statement-card"]';
    return {
      card: r(CARD),
      notebook: r('[data-testid="notebook"]'),
      band: r('[data-testid="central-question"]'),
      sim: r('[data-testid="sim-slot"]'),
      prove: r('[data-testid="prove-card"]:not([hidden])') ?? r('[data-testid="prove-tab"]:not([hidden])'),
      dispute: r('[data-testid="dispute-button"]'),
      hits: {
        cardCorners: [
          within(c.left + 3, c.top + 3, CARD),
          within(c.right - 3, c.top + 3, CARD),
          within(c.left + 3, c.bottom - 3, CARD),
          within(c.right - 3, c.bottom - 3, CARD),
        ],
        band: centre('[data-testid="cq-text"]'),
        notebook: centre('[data-testid="notebook-tabs"]'),
        prove: document.querySelector('[data-testid="prove-card"]:not([hidden])') ? centre('[data-testid="prove-card"]') : centre('[data-testid="prove-tab"]'),
        dispute: centre('[data-testid="dispute-button"]'),
      },
    };
  });
type Box = { left: number; top: number; right: number; bottom: number };
const apart = (a: Box, b: Box) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;

test.use({ viewport: { width: 1440, height: 900 } });

test("CC1: the claim card sits right of the notebook under the band, sparkles at arrival, pulses, stops when answered; at 1280x800 Save stays in view with a pinned I think", async ({ page }) => {
  test.setTimeout(LOAD_MS + 600_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page);
  await expect(page.getByTestId("notebook")).toBeVisible();
  expect(await page.evaluate(() => (window as any).__hazbot.statement.runs().length)).toBe(1);

  // The "Prove me wrong" card first, so the corner is occupied when the claim card arrives.
  let proved: unknown = null;
  for (const id of PROVE_IDS) {
    const why = await page.evaluate((i) => (window as any).__hazbot.prove.whyNot(i), id);
    console.log(`CC1-PROVE ${id} whyNot ${JSON.stringify(why)}`);
    if (why === null) {
      proved = await page.evaluate((i) => (window as any).__hazbot.prove.pose(i), id);
      break;
    }
  }
  console.log(`CC1-PROVE posed ${JSON.stringify(proved)}`);
  await page.waitForTimeout(1_000);

  // 1. The claim card arrives in the dock.
  expect(await page.evaluate((id) => (window as any).__hazbot.statement.whyNot(id), ST)).toBeNull();
  const posed = await page.evaluate((id) => (window as any).__hazbot.statement.pose(id), ST);
  expect(posed).toMatchObject({ statementId: ST });
  const card = page.locator('[data-testid="claim-dock"] > [data-testid="statement-card"]');
  await expect(card).toBeVisible();
  await expect(card.getByTestId("statement-card-text")).toHaveText(FLOOD_STATEMENTS.find((r) => r.id === ST)!.words);
  expect(await page.getByTestId("thinking-region").locator('[data-testid="statement-card"]').count()).toBe(0);

  // 2. Arrival: the burst runs.
  const arriving = await dockAnimations(page);
  console.log(`CC1-ARRIVING ${JSON.stringify(arriving)}`);
  expect(await page.getByTestId("claim-sparkles").getAttribute("data-phase")).toBe("arriving");
  expect(arriving.filter((a) => a.name === "cc-burst" && a.state === "running")).toHaveLength(6);
  expect(arriving.filter((a) => a.name === "cc-pulse")).toHaveLength(0);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: new URL("01-arriving.png", SHOTS).pathname });

  const g = await geometry(page);
  console.log(`CC1-GEOMETRY-1440 ${JSON.stringify(g)}`);
  expect(g.card!.left).toBeGreaterThanOrEqual(g.notebook!.right);
  expect(g.card!.left - g.notebook!.right).toBeLessThanOrEqual(20);
  expect(g.card!.top).toBeGreaterThanOrEqual(g.band!.bottom);
  expect(g.card!.top).toBeGreaterThanOrEqual(g.sim!.top);
  expect(g.card!.top - g.sim!.top).toBeLessThanOrEqual(20);
  expect(apart(g.card!, g.band!)).toBe(true);
  expect(apart(g.card!, g.notebook!)).toBe(true);
  expect(apart(g.card!, g.dispute!)).toBe(true);
  if (g.prove) expect(apart(g.card!, g.prove)).toBe(true);
  expect(g.hits.cardCorners).toEqual([true, true, true, true]);
  expect(g.hits.band).toBe(true);
  expect(g.hits.notebook).toBe(true);
  expect(g.hits.dispute).toBe(true);
  if (g.prove) expect(g.hits.prove).toBe(true);

  // 3. The pulse.
  await page.waitForTimeout(ARRIVE_MS + 400);
  expect(await page.getByTestId("claim-sparkles").getAttribute("data-phase")).toBe("pulsing");
  const pulsing = await dockAnimations(page);
  console.log(`CC1-PULSING ${JSON.stringify(pulsing)}`);
  expect(pulsing.filter((a) => a.name === "cc-pulse" && a.state === "running")).toHaveLength(3);
  expect(pulsing.filter((a) => a.name === "cc-burst")).toHaveLength(0);
  await page.screenshot({ path: new URL("02-pulsing.png", SHOTS).pathname });

  // 4. Answered: Disagree, citing run 1.
  await card.getByTestId("statement-disagree").click();
  expect(await page.getByTestId("claim-sparkles").count()).toBe(0);
  await card.getByTestId("statement-run").selectOption("1");
  await card.getByTestId("statement-use-run").click();
  await expect(card).toHaveClass(/statement-card-quiet/);
  const answer = (await page.evaluate(() => (window as any).__hazbot.record())).find((e: any) => e.kind === "statement" && e.posedSeq === posed.posedSeq);
  expect(answer).toMatchObject({ response: "disagree", evidence: [{ kind: "run", run: 1 }] });
  expect(await dockAnimations(page)).toEqual([]);
  expect(await page.evaluate(() => (window as any).__hazbot.claimDock.status().phase)).toBe("stopped");
  await page.mouse.move(0, 0);
  await page.screenshot({ path: new URL("03-answered.png", SHOTS).pathname });

  // 5. 1280x800: a pinned I think, and Save in view.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(800);
  const g1280 = await geometry(page);
  console.log(`CC1-GEOMETRY-1280 ${JSON.stringify(g1280)}`);
  expect(apart(g1280.card!, g1280.band!)).toBe(true);
  expect(apart(g1280.card!, g1280.notebook!)).toBe(true);
  expect(apart(g1280.card!, g1280.dispute!)).toBe(true);
  if (g1280.prove) expect(apart(g1280.card!, g1280.prove)).toBe(true);
  await page.getByTestId("flood-words-text").fill("Heavier rain makes a bigger flood.");
  await page.getByTestId("flood-words-save").click();
  const claim = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
  await claim.getByTestId("claim-still").click();
  await expect(page.locator('[data-testid="claim-pinned"] > [data-testid="claim-card"][data-claim="claim-1"]')).toBeVisible();
  await page.waitForTimeout(500);
  const save = await page.evaluate(() => {
    const save = document.querySelector('[data-testid="flood-words-save"]') as HTMLElement;
    const region = document.querySelector(".surface-thinking") as HTMLElement;
    const pinned = document.querySelector('[data-testid="claim-pinned"]') as HTMLElement;
    const s = save.getBoundingClientRect();
    const r = region.getBoundingClientRect();
    const hit = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
    return {
      regionScrolled: region.scrollTop,
      windowScrolled: window.scrollY,
      insideRegion: s.top >= r.top && s.bottom <= r.bottom,
      insideWindow: s.top >= 0 && s.bottom <= window.innerHeight,
      hit: hit !== null && (hit === save || save.contains(hit)),
      save: { top: Math.round(s.top), bottom: Math.round(s.bottom) },
      region: { top: Math.round(r.top), bottom: Math.round(r.bottom), clientHeight: region.clientHeight, scrollHeight: region.scrollHeight },
      pinned: { height: Math.round(pinned.getBoundingClientRect().height), maxHeight: pinned.style.maxHeight, scrollHeight: pinned.scrollHeight },
    };
  });
  console.log(`CC1-SAVE-1280 ${JSON.stringify(save)}`);
  expect(save).toMatchObject({ regionScrolled: 0, windowScrolled: 0, insideRegion: true, insideWindow: true, hit: true });
  await page.mouse.move(0, 0);
  await page.screenshot({ path: new URL("04-1280-pinned-save.png", SHOTS).pathname });
  expect(errors).toEqual([]);
});

test("CC1: reduced motion: a static marker, no animation, removed when the card is taken up", async ({ page }) => {
  test.setTimeout(LOAD_MS + 300_000);
  page.setDefaultTimeout(STEP_MS);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await boot(page);
  await page.evaluate((id) => (window as any).__hazbot.statement.pose(id), ST);
  const card = page.locator('[data-testid="claim-dock"] > [data-testid="statement-card"]');
  await expect(card).toBeVisible();
  const layer = page.getByTestId("claim-sparkles");
  await expect(layer).toHaveAttribute("data-motion", "reduced");
  expect(await layer.locator(".cc-sparkle").count()).toBe(1);
  expect(await layer.locator(".cc-sparkle--static").isVisible()).toBe(true);
  expect(await dockAnimations(page)).toEqual([]);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: new URL("05-reduced-motion.png", SHOTS).pathname });
  await card.getByTestId("statement-wonder").click();
  expect(await layer.count()).toBe(0);
});
