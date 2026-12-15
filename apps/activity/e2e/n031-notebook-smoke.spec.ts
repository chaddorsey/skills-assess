// Plan 031, unit N (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Testing mode"; docs/completion/
// 031-N.md): ONE short smoke spec that boots one page of each family with its defaults profile (`defaults=on`) and
// takes pictures of the new notebook at 1280x800, for the owner to iterate from. Not a regression spec: it asserts only
// what it needs to reach each picture, and a picture it cannot reach is noted (console) and skipped, never failed.
//   - the three tabs and My Claims with no claim ("Make a claim"); My Questions;
//   - after "Investigate my claim" (pinned; the claim-making section collapsed to "Make another claim");
//   - "Make another claim" open (the pins collapsed to "View my claims");
//   - a posted claim under "My Posted Claims" (flood: a completed run is seeded so "Add a run that shows it" offers it);
//   - an "I wonder" card (a statement posed through the debug handle, answered Wonder);
//   - a triad with the floating note, then after a pick (posed through the debug handle where the page has triads).
// Each test is held to 3 minutes; every wait is bounded. Pictures to docs/completion/031-N-shots/.
import { mkdirSync, readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { EVO_PROPOSED_STATEMENTS, FLOOD_STATEMENTS, WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const TEST_MS = 180_000;
const LOAD_MS = 60_000;
const STEP_MS = 15_000;
const SHOTS = new URL("../../../docs/completion/031-N-shots/", import.meta.url);
const SIM = '[data-testid="sim-frame"]';
const FLOOD_PREFIX = "hazbot.evidence.flooding-model.v1.";
const STREAM = readFileSync(new URL("../../../fixtures/flooding-model/runs-start-end.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as { name: string; data: unknown });
const RUN = ["SimulationStarted", "SimulationEnded"].map((n) => STREAM.find((e) => e.name === n)!);

const note = (label: string, v: unknown) => console.log(`N031 ${label} ${JSON.stringify(v)}`);
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
const visible = async (page: Page, sel: string): Promise<boolean> => (await page.locator(sel).count()) > 0 && (await page.locator(sel).first().isVisible());

interface Family {
  readonly key: string;
  readonly url: string;
  readonly page: string;
  readonly box: string;
  readonly statements: readonly string[];
  readonly seedRun?: boolean;
}
const onPage = (rows: readonly { id: string; pages: readonly string[] }[], page: string): string[] => rows.filter((r) => r.pages.includes(page)).map((r) => r.id);
const FAMILIES: readonly Family[] = [
  { key: "flood", page: "a1p7", url: "/?sim=flooding-model&page=a1p7&defaults=on&opening=0&context=0&tour=0&intro=0", box: "flood-words", statements: onPage(FLOOD_STATEMENTS as never, "a1p7"), seedRun: true },
  { key: "evo", page: "a1p3", url: "/?sim=evolution-readiness&page=a1p3&defaults=on&opening=0&context=0&tour=0&intro=0", box: "flood-words", statements: onPage(EVO_PROPOSED_STATEMENTS as never, "a1p3") },
  { key: "lab", page: "a2p5", url: "/?sim=lab&page=a2p5&defaults=on&opening=0&intro=0", box: "flood-words", statements: onPage(FLOOD_STATEMENTS as never, "a2p5") },
  { key: "wildfire", page: "a2p3", url: "/?page=a2p3&defaults=on&opening=0&intro=0", box: "wildfire-words", statements: onPage(WILDFIRE_STATEMENTS as never, "a2p3") },
];

async function boot(page: Page, f: Family): Promise<void> {
  if (f.seedRun) {
    await page.addInitScript(
      ([prefix, run, pg]) => {
        if (window !== window.top) return;
        for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(prefix)) return;
        const at = Date.now() - 60_000;
        const put = (e: Record<string, unknown>) => localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
        put({ seq: 1, at, rung: null, kind: "session", sessionId: "n031-seed", persisted: true, sim: "flooding-model" });
        put({ seq: 2, at, rung: pg, kind: "rung", enteredRung: pg });
        (run as { name: string; data: unknown }[]).forEach((e, i) =>
          put({ seq: 3 + i, at: at + 1000 * (i + 1), rung: pg, kind: "student-event", name: e.name, data: e.data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }),
        );
        // Iteration 2: a pinned claim that already cites run 1 (an older record's shape: the run link is gone, and the
        // spec saves no run), so "Post My Claim" can be pictured.
        const n = 3 + (run as unknown[]).length;
        put({ seq: n, at: at + 10_000, rung: pg, kind: "thinking", box: "think", version: 1, previousSeq: null, text: "Rain makes a bigger flood.", because: "", frame: null, evidence: [{ kind: "run", run: 1 }], ideaSource: "student", kept: false, assistance: "unaided", supportSeq: null, claim: "claim-1", form: "think" });
      },
      [FLOOD_PREFIX, RUN, f.page] as const,
    );
  }
  await page.goto(f.url, { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("notebook-tabs")).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId(`${f.box}-text`)).toBeAttached({ timeout: LOAD_MS });
  await page.waitForTimeout(1_500);
  // After the second (last allowed) run: flood's and Evolution Readiness's context deck (context=1 in their profiles)
  // still opened as a modal with opening=0 and blocked every click (pictures flood-01 and evo-01). context=0 is now in
  // their URLs, and a deck still up is closed with its own "Start Exploring". NOT yet run with these two changes.
  const startExploring = page.getByRole("button", { name: "Start Exploring" });
  if (await startExploring.isVisible().catch(() => false)) await startExploring.click();
}

// One step of the walk: its failure is noted (console) and the walk goes on, so every picture that can be reached is.
async function step(label: string, fn: () => Promise<void>): Promise<boolean> {
  try {
    await fn();
    return true;
  } catch (e) {
    note(`${label} FAILED`, String(e).split("\n")[0]);
    return false;
  }
}

// A blocked control fails its step in 15 s instead of holding the whole test to its 3 minutes (the second run's flood
// test spent its whole budget on one click under the context deck).
test.use({ actionTimeout: 15_000 });

for (const f of FAMILIES) {
  test(`${f.key}: the notebook's three tabs, the claim section, an I wonder card, a triad`, async ({ page }) => {
    test.setTimeout(TEST_MS);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1280, height: 800 });
    await boot(page, f);
    // The one hard check: the three tabs in the owner's words and order.
    const tabs = await page.locator('[data-testid="notebook-tabs"] [role="tab"]').allTextContents();
    expect(tabs).toEqual(["My Questions", "My Claims", "My Runs"]);
    note(`${f.key} tabs`, tabs);

    // 1. My Claims with no claim: "Make a claim". My Questions.
    await step(`${f.key} make-a-claim`, async () => {
      note(`${f.key} legend`, await page.locator(`[data-testid="${f.box}"] > legend`).textContent());
      await shot(page, `${f.key}-01-tabs-make-a-claim.png`);
      await page.getByTestId("notebook-tab-questions").click();
      await shot(page, `${f.key}-02-my-questions.png`);
      await page.getByTestId("notebook-tab-claims").click();
    });

    // 2. Investigate my claim: pinned, the section collapsed. (Flood: the seeded pinned claim is already there; the
    // claim-making section is then reached through "Make another claim".)
    await step(`${f.key} investigate`, async () => {
      if (await visible(page, '[data-testid="claim-make-another"]')) await page.getByTestId("claim-make-another").click();
      await page.getByTestId(`${f.box}-text`).fill("More rain makes a bigger flood.");
      await page.getByTestId(`${f.box}-save`).click();
      await page.getByTestId("claim-make-another").waitFor({ state: "visible", timeout: STEP_MS });
      await shot(page, `${f.key}-03-investigating-pinned.png`);
    });

    // 3. Make another claim open.
    await step(`${f.key} make-another`, async () => {
      await page.getByTestId("claim-make-another").click();
      await page.getByTestId("claim-view-claims").waitFor({ state: "visible", timeout: STEP_MS });
      await shot(page, `${f.key}-04-make-another-open.png`);
      await page.getByTestId("claim-view-claims").click();
    });

    // 4. Post My Claim (needs a run on the card).
    await step(`${f.key} post`, async () => {
      const post = page.locator('[data-testid="claim-pinned"] [data-testid="claim-make"]:visible').first();
      if ((await post.count()) === 0) {
        note(`${f.key} no Post My Claim (no run on the card)`, null);
        return;
      }
      await post.click();
      await page.getByTestId("claim-posted-toggle").waitFor({ state: "visible", timeout: STEP_MS });
      await shot(page, `${f.key}-05-posted.png`);
    });

    // Iteration 3 (flood only): a run made and saved; its title edited (pencil); its storyboard check; the run-sorting
    // screen's opener; the answered card's two paths ("Test this claim"; "Attach a run" -> Attach).
    if (f.key === "flood") {
      await step(`${f.key} run-and-save`, async () => {
        const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
        await start.click({ timeout: STEP_MS });
        await page.waitForFunction(() => ((window as any).__hazbot.events() as any[]).filter((e) => e.name === "SimulationEnded").length >= 1, undefined, { timeout: 120_000 });
        await page.getByTestId("saved-runs-save-run").click({ timeout: STEP_MS });
        await page.waitForTimeout(1_500);
        const noteInput = page.getByTestId("saved-card-note-input").first();
        if (await noteInput.isVisible().catch(() => false)) await noteInput.press("Escape");
        await page.getByTestId("notebook-tab-runs").click();
        await shot(page, `${f.key}-13-my-runs-pencil.png`);
      });
      await step(`${f.key} run-title`, async () => {
        await page.getByTestId("saved-card-title-edit").first().click();
        const input = page.getByTestId("saved-card-title-input").first();
        await input.fill("My heavy rain run");
        await input.press("Enter");
        await page.waitForTimeout(800);
        await shot(page, `${f.key}-14-run-title-edited.png`);
      });
      await step(`${f.key} storyboard-check`, async () => {
        const add = page.locator('[data-testid="saved-card"] [data-testid="story-add"]').first();
        await add.click();
        await page.waitForTimeout(1_800);
        note(`${f.key} in storyboard`, await add.getAttribute("data-in-storyboard"));
        await shot(page, `${f.key}-15-storyboard-check.png`);
      });
      await step(`${f.key} sorting-opener`, async () => {
        await page.getByTestId("notebook-open-wide").click();
        await page.waitForTimeout(800);
        await shot(page, `${f.key}-16-run-sorting-wide.png`);
        await page.getByTestId("notebook-open-wide").click();
        await page.getByTestId("notebook-tab-claims").click();
      });
      const agreeCite = async (id: string): Promise<boolean> => {
        const r = await page.evaluate((x) => (window as any).__hazbot.statement?.pose?.(x) ?? null, id).catch(() => null);
        if (!r) return false;
        const card = page.locator('[data-testid="statement-card"]').first();
        await card.waitFor({ state: "visible", timeout: STEP_MS });
        await card.getByTestId("statement-agree").click();
        const sel = card.getByTestId("statement-run");
        const value = await sel.evaluate((s: HTMLSelectElement) => [...s.options].find((o) => o.value !== "")?.value ?? "");
        if (value !== "") {
          await sel.selectOption(value);
          await card.getByTestId("statement-use-run").click();
        } else await card.getByTestId("statement-not-seen").click();
        const skip = card.getByTestId("statement-why-skip");
        if (await skip.isVisible().catch(() => false)) await skip.click();
        await card.getByTestId("statement-test").waitFor({ state: "visible", timeout: STEP_MS });
        return true;
      };
      const ids = f.statements.slice(1);
      await step(`${f.key} card-test-this-claim`, async () => {
        let done = false;
        for (const id of ids.splice(0)) if (!done && (await agreeCite(id))) {
          done = true;
          ids.length = 0;
          ids.push(...f.statements.slice(1).filter((x) => x !== id));
        }
        if (!done) return note(`${f.key} no statement posed for the card paths`, null);
        await shot(page, `${f.key}-17-card-answered.png`);
        await page.getByTestId("statement-test").click();
        await page.waitForTimeout(800);
        await shot(page, `${f.key}-18-after-test-this-claim.png`);
      });
      // Answered with Wonder here (run n031e: the second Agree's run pulldown never became choosable within 15 s).
      const wonderAnswer = async (id: string): Promise<boolean> => {
        const r = await page.evaluate((x) => (window as any).__hazbot.statement?.pose?.(x) ?? null, id).catch(() => null);
        if (!r) return false;
        const card = page.locator('[data-testid="statement-card"]').first();
        await card.waitFor({ state: "visible", timeout: STEP_MS });
        await card.getByTestId("statement-wonder").click();
        for (const k of ["if", "then", "will", "because"]) await card.getByTestId(`statement-frame-${k}`).fill("more rain");
        await card.getByTestId("statement-save-prediction").click();
        await card.getByTestId("statement-attach-run").waitFor({ state: "visible", timeout: STEP_MS });
        return true;
      };
      await step(`${f.key} card-attach-a-run`, async () => {
        let done = false;
        for (const id of ids) if (!done && (await wonderAnswer(id))) done = true;
        if (!done) return note(`${f.key} no second statement posed`, null);
        await page.getByTestId("statement-attach-run").click();
        await shot(page, `${f.key}-19-attach-a-run-view.png`);
        await page.getByTestId("statement-attach-run-attach").click();
        await page.waitForTimeout(800);
        await shot(page, `${f.key}-20-after-attach.png`);
      });
    }

    // 5. An "I wonder" card: a statement of the page posed through the debug handle, answered Wonder.
    await step(`${f.key} wonder`, async () => {
      let posed: string | null = null;
      for (const id of f.statements) {
        const r = await page.evaluate((x) => (window as any).__hazbot.statement?.pose?.(x) ?? null, id).catch(() => null);
        if (r) {
          posed = id;
          break;
        }
      }
      note(`${f.key} posed`, posed);
      if (!posed) return;
      const card = page.locator('[data-testid="statement-card"]').first();
      await card.waitFor({ state: "visible", timeout: STEP_MS });
      await card.getByTestId("statement-wonder").click();
      for (const k of ["if", "then", "will", "because"]) await card.getByTestId(`statement-frame-${k}`).fill("more rain");
      await card.getByTestId("statement-save-prediction").click();
      const skip = card.getByTestId("statement-why-skip");
      if (await skip.isVisible().catch(() => false)) await skip.click();
      await page.locator('[data-testid="claim-card"][data-wonder="true"]').first().waitFor({ state: "visible", timeout: STEP_MS });
      await shot(page, `${f.key}-06-i-wonder.png`);
      // Iteration 2: the answered card waits for "Test this claim" or "Dismiss" (the dock holds one card at a time).
      const settle = card.getByTestId("statement-test");
      if (await settle.isVisible().catch(() => false)) await settle.click();
    });

    // 6. A triad: the floating note, then a pick.
    await step(`${f.key} triad`, async () => {
      const triad = await page.evaluate(() => {
        const t = (window as any).__hazbot.triads;
        if (!t) return null;
        for (const id of t.list() as string[]) if (t.fits(id) === null && t.whyNot(id) === null) return id;
        return null;
      });
      note(`${f.key} triad`, triad);
      if (!triad) return;
      await page.evaluate((id) => (window as any).__hazbot.triads.pose(id), triad);
      const noteEl = page.getByTestId("family-pick-note");
      const shown = await noteEl.waitFor({ state: "visible", timeout: 45_000 }).then(() => true, () => false);
      note(`${f.key} note shown`, shown);
      await page.waitForTimeout(1_000);
      await shot(page, `${f.key}-07-triad-note.png`);
      const pick = page.locator('[data-testid="family-pick"] button:not([hidden])').first();
      if (!shown || (await pick.count()) === 0) return;
      // The signs bob, so Playwright never finds the hit area "stable": the press is forced (run n031c timed out here).
      await pick.click({ force: true });
      await page.waitForTimeout(2_500);
      await shot(page, `${f.key}-08-triad-picked.png`);
      note(`${f.key} pinned after pick`, await page.evaluate(() => (window as any).__hazbot.claims?.status?.().pinned ?? null));
      // Iteration 2 (I2-N1): answer the picked card (Wonder), skip "Why?" if asked; only "Test this claim" and "Dismiss".
      const card = page.locator('[data-testid="statement-card"]').first();
      await card.waitFor({ state: "visible", timeout: STEP_MS });
      await card.getByTestId("statement-wonder").click();
      for (const k of ["if", "then", "will", "because"]) await card.getByTestId(`statement-frame-${k}`).fill("more rain");
      await card.getByTestId("statement-save-prediction").click();
      const skip = card.getByTestId("statement-why-skip");
      if (await skip.isVisible().catch(() => false)) await skip.click();
      await card.getByTestId("statement-test").waitFor({ state: "visible", timeout: STEP_MS });
      await shot(page, `${f.key}-09-test-this-claim.png`);
      await card.getByTestId("statement-test").click();
      await page.waitForTimeout(800);
      note(`${f.key} card gone`, (await page.locator('[data-testid="statement-card"]').count()) === 0);
      await shot(page, `${f.key}-10-after-test-this-claim.png`);
    });

    // 7. Discard a pinned claim (the garbage can) and open My Posted Claims to see "Discarded".
    await step(`${f.key} discard`, async () => {
      const bin = page.locator('[data-testid="claim-pinned"] [data-testid="claim-discard"]:visible').first();
      if ((await bin.count()) === 0) {
        note(`${f.key} nothing to discard`, null);
        return;
      }
      await bin.click();
      const toggle = page.getByTestId("claim-posted-toggle");
      await toggle.waitFor({ state: "visible", timeout: STEP_MS });
      if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
      await shot(page, `${f.key}-11-discarded.png`);
      // The Edit editor of a pinned claim (one editor: own words and Attach saved runs).
      const edit = page.locator('[data-testid="claim-pinned"] [data-testid="claim-edit"]:visible').first();
      if ((await edit.count()) > 0) {
        await edit.click();
        await shot(page, `${f.key}-12-edit-one-editor.png`);
      }
    });
    note(`${f.key} page errors`, errors);
  });
}
