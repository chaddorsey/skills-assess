// Plan 018, unit DF1 ("Amendment 2026-12-06 (unit DF1: defaults on)"): the defaults profile ON (`defaults=on`, since
// the Playwright configuration builds with it OFF), with no other switch in the URL.
//
// Test 1, flood A2P1: every flood switch of the profile together (family, triads, resources, situations, the flood
// ladder, drafts and the rest), a combination no earlier spec booted. The family is present (loaded once), the
// resource tray and our column render, no page error, no feature refused, no `action-rejected` at boot.
// Test 2, wildfire A2P5: `engine=causal` and `claims=1` (DF2) with the family and triads, also never booted together by a spec before
// FT2's own URL. The family, the thinking box in our column, no tray (resources are flood's), no error, no refusal,
// no `action-rejected` at boot.
// Test 3, the URL names a family (wildfire, `family=chick,rabbit`): the URL's family wins, the profile's `family=1`
// is not added, and the family is mounted once.
//
// Pictures to docs/completion/018-DF1-shots/.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FLOOD_FRAME = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
// After the page is ready, how long boot-time moves are given to happen before the record is read.
const SETTLE_MS = 8_000;
const SHOTS = new URL("../../../docs/completion/018-DF1-shots/", import.meta.url);

// Plan 020, unit PA2 (named edit; was with "facts=1", "tiers=1" after "statements=1", and ending at "attach=1"): facts
// and tiers are implied by situations=1 (features/situations-implies.ts), so the profile no longer adds them; question=1
// is appended (the owner's fix 5, "And do 5's suggestions.").
const FLOOD_ADDED = [
  "claims=1", "statements=1", "situations=1", "ask=1", "revisit=1", "glosses=1", "resources=1",
  // Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was with "drafts=1" after "triads=1".
  "flood-ladder=1", "triads=1", "open=1", "family=1",
  // Plan 019, unit DF3 (proposed named edit; was: the list ending at "family=1").
  "starters=1", "open-statements=1", "nextpage=1",
  // Unit G5 (owner, 2026-12-08: "Re: the farther-above question collapse until a student opens it, then turn it on by default."; was: the list ending at "nextpage=1").
  "attach=1",
  "question=1",
  // Plan 020, unit CX2 (named edit; was: the list ending at "question=1"): the owner, 2026-12-09, "CX-on: `context=1` goes into flood's profile".
  "context=1",
  // Plan 021, unit OX5 (named edit; OX-D1 (a); was: the list ending at "context=1", after the merge with CX2): notebook,
  // prove and the Lab companion.
  // Plan 024, round 4, CM-Q2 (unit AP4, named edit; was "prove=1"): cmm=1 replaces it in place.
  "notebook=1", "cmm=1", "companion=lab:a2p5,lab:a3p2",
  // Plan 020, unit AP2 (named edit; was: the list ending at "companion=lab:a2p5,lab:a3p2"): the owner's round 2, 2026-12-09,
  // "put `fade=1` in flood's profile".
  "fade=1",
  // Plan 024, round 4, FR-tour (unit AP4, named edit; was: the list ending at "fade=1"): "Add tour=1 to flood's default settings".
  "tour=1",
  // Plan 025, round 5, SB-profile (unit SB-G, named edit; was: the list ending at "tour=1"): the storyboard.
  "storyboard=1",
  // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): the resource pictures. Was: the list ending at "storyboard=1".
  "pictures=1",
  // Plan 030 EA (named edit; the owner's round-5 R5-merge, "Merge and leave intro=1 on for testing"): intro=1 appended
  // last. Was: the list ending at "pictures=1".
  "intro=1",
];
// Plan 019, unit DF3 (proposed named edit; was ["engine=causal", "claims=1", "triads=1", "family=1"]).
// Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was ending "drafts=1".
// Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was ending "starters=1"): the owner, "go with B for wildfire and
// approve 1&2.": notebook=1 and storyboard=1 appended to wildfire's profile.
// Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): pictures=1 appended. Was ending "storyboard=1".
// Plan 020, unit WF5 (named edit; plan 020 "The owner approves building WF4's recommended package (2026-12-11, verbatim)": "Please do, yes."): cards=1 appended after pictures=1. Was ending "pictures=1".
// Plan 030 WA (named edit; the owner's round-10 WP-default = on): intro=1 appended last. Was ending "cards=1".
const WILDFIRE_ADDED = ["engine=causal", "claims=1", "triads=1", "family=1", "ask=1", "revisit=1", "glosses=1", "resources=1", "starters=1", "notebook=1", "storyboard=1", "pictures=1", "cards=1", "intro=1"];

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");

// Every `<feature>Refused` the debug handle carries (engine, flood chooser, facts, statements, signs, triads, glosses,
// opening, tour, affordance tour): none is expected with the profile.
const refusals = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.entries((window as any).__hazbot).filter(([k]) => /Refused$/.test(k))));
// mountFamily appends one `.family-pick` style per call: the number of family mounts.
const familyMounts = (page: Page) =>
  page.evaluate(() => [...document.head.querySelectorAll("style")].filter((s) => (s.textContent ?? "").includes(".family-pick {")).length);

function watch(page: Page) {
  const errors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  return { errors, consoleErrors };
}

async function column(page: Page) {
  const region = page.getByTestId("thinking-region");
  await expect(region).toBeVisible();
  const b = await region.boundingBox();
  expect(b, "our column").not.toBeNull();
  expect(b!.width).toBeGreaterThan(100);
  return { children: await region.evaluate((el) => el.childElementCount), width: Math.round(b!.width) };
}

async function bootWildfire(page: Page, url: string) {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: LOAD_MS });
}

// Plan 020, unit CX2: with context=1 in flood's profile, the page's context deck is up on entry for a fresh record.
// Checks it is the expected deck and dismisses it with Start Exploring (features/context.ts).
async function dismissContext(page: Page, deckId: string) {
  const deck = page.getByTestId("context");
  await expect(deck).toBeVisible({ timeout: LOAD_MS });
  await expect(deck).toHaveAttribute("data-deck", deckId);
  await page.getByTestId("context-start").click();
  await expect(deck).toHaveCount(0);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("flood A2P1 with the profile on: family, tray, column; no error, no refusal, nothing rejected at boot", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const seen = watch(page);
  await page.goto("/?sim=flooding-model&page=a2p1&defaults=on");
  const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => page.frames().find((f) => f.url().includes(FLOOD_FRAME))?.evaluate(() => !!(window as any).sim?.dataReady) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(
    () => ["family", "triads", "floodChooser", "resources", "flood", "statement"].every((k) => !!(window as any).__hazbot?.[k]),
    undefined,
    { timeout: LOAD_MS },
  );
  await page.waitForTimeout(SETTLE_MS);

  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(defaults).toMatchObject({ on: true, source: "url", added: FLOOD_ADDED });
  // Plan 020, unit CX2 (named addition): with context=1 in the profile, Activity 2's context slides open on entry;
  // they are dismissed with Start Exploring before the page is checked.
  await dismissContext(page, "flood-a2");
  expect(await h<string[]>(page, "family.ids")).toEqual(["chick", "crocodile", "rabbit"]);
  expect(await familyMounts(page)).toBe(1);
  await expect(page.getByTestId("resource-tray")).toBeVisible();
  await expect(page.getByTestId("surface")).toHaveAttribute("data-tray", "flood");
  const col = await column(page);
  expect(col.children, "our column holds the flood features").toBeGreaterThan(0);

  const rec = await record(page);
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected, JSON.stringify(rejected)).toEqual([]);
  // Plan 019, unit DF3 (proposed named edit, option (a); was toEqual({})): open-statements=1 (OD13 amended) mounts only
  // on the open page and says so on every other page.
  // Plan 020, unit PA2 (named edit; was { openStatementsRefused: "open-statements=1 is refused: page a2p1 is not an open page ..." }):
  // open-statements is read only on the open page (the owner: "agree -- only on open page"), silent elsewhere.
  expect(await refusals(page)).toEqual({});
  expect(seen.errors).toEqual([]);
  test.info().annotations.push({ type: "console-errors", description: JSON.stringify(seen.consoleErrors) });
  test.info().annotations.push({ type: "record-kinds", description: JSON.stringify(rec.map((e) => e.kind)) });
  await page.screenshot({ path: new URL("01-flood-a2p1-defaults-on.png", SHOTS).pathname });
});

test("wildfire A2P5 with the profile on: engine, family, triads; column, no tray; no error, no refusal, nothing rejected at boot", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const seen = watch(page);
  await bootWildfire(page, "/?page=a2p5&defaults=on");
  await page.waitForTimeout(SETTLE_MS);

  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(defaults).toMatchObject({ on: true, source: "url", added: WILDFIRE_ADDED });
  expect(await h<string[]>(page, "family.ids")).toEqual(["chick", "crocodile", "rabbit"]);
  expect(await familyMounts(page)).toBe(1);
  // Plan 019, unit DF3 (proposed named edit; was toHaveCount(0), "no tray (resources are flood's)"): resources=1 is in
  // wildfire's profile (OD13), and wildfire has its own cards since R2.
  await expect(page.getByTestId("resource-tray")).toBeVisible();
  const col = await column(page);
  expect(col.children, "the thinking box in our column").toBeGreaterThan(0);

  const rec = await record(page);
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected, JSON.stringify(rejected)).toEqual([]);
  expect(await refusals(page)).toEqual({});
  expect(seen.errors).toEqual([]);
  test.info().annotations.push({ type: "console-errors", description: JSON.stringify(seen.consoleErrors) });
  test.info().annotations.push({ type: "record-kinds", description: JSON.stringify(rec.map((e) => e.kind)) });
  await page.screenshot({ path: new URL("02-wildfire-a2p5-defaults-on.png", SHOTS).pathname });
});

test("the URL's family wins over the profile's, and the family is mounted once", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const seen = watch(page);
  await bootWildfire(page, "/?page=a2p5&defaults=on&family=chick,rabbit");
  await page.waitForTimeout(SETTLE_MS);
  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(defaults).toMatchObject({ on: true, source: "url", added: ["engine=causal", "claims=1", "triads=1", "ask=1", "revisit=1", "glosses=1", "resources=1", "starters=1", "notebook=1", "storyboard=1", "pictures=1", "cards=1", "intro=1"] }); // WA named edit (plan 030, the owner's round-10 WP-default = on): was ending "cards=1". PA2 named edit: was ending "drafts=1". SB-I named edit (plan 025, "Owner's answers after round 6"): was ending "starters=1". AM1 named edit (plan 019's amendment of 2026-12-11): was ending "storyboard=1". WF5 named edit (plan 020, "The owner approves building WF4's recommended package"): was ending "pictures=1"
  expect(new URLSearchParams(defaults.search).getAll("family")).toEqual(["chick,rabbit"]);
  expect(await h<string[]>(page, "family.ids")).toEqual(["chick", "rabbit"]);
  expect(await familyMounts(page)).toBe(1);
  expect(seen.errors).toEqual([]);
});

// ---- Plan 019, unit DF3 (added cases; the three above are DF1's, unedited) ----------------------------------------
// OD13's best guess and its amendment (plan 019 sections 6 and 6a) and plan 016 OL10. The new switches are appended to
// each profile after the old ones. Pictures to docs/completion/019-DF3-shots/.
const DF3_SHOTS = new URL("../../../docs/completion/019-DF3-shots/", import.meta.url);
// Unit G2d (owner's best-guess instruction 2026-12-07; was ["claims=1", "statements=1", "facts=1", "tiers=1", "flood-ladder=1", "drafts=1", "family=1"]).
// Plan 020, unit PA2 (named edit; was with "facts=1", "tiers=1" after "statements=1"): implied by situations=1.
// Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was with "drafts=1" after "flood-ladder=1".
// Plan 030 BR (named edit; was ending at "situations=1"): the owner, 2026-12-11, "Yes, add the notebook to the Lab's profile".
// Plan 030 LB2 (named edit; was ending at "notebook=1"): the owner's round-8 LB-default = after-bring-back: intro=1 last.
const LAB_ADDED = ["claims=1", "statements=1", "flood-ladder=1", "family=1", "ask=1", "revisit=1", "starters=1", "situations=1", "notebook=1", "intro=1"];
// Plan 030 LB2 (named edit of the Lab case below; was {}): with intro in the Lab's profile, the page states that nothing
// of the intro sequence is mounted there (the Lab has no intro triads, K18) while the arc's points are; this key only.
const LAB_INTRO_REFUSALS = {
  introRefused: "intro=1 is refused: the curriculum \"geo-flood-678\" has no intro triads (K18); nothing of the intro sequence is mounted (the arc's points are: this simulation has an arc reader)",
};

// Save in the words box is visible at 1440x900 without scrolling: neither the thinking region nor the window is
// scrolled, Save lies inside the region's box and the window, and the point at Save's centre is Save.
const saveInView = (page: Page) =>
  page.evaluate(() => {
    const save = document.querySelector('[data-testid="flood-words-save"]') as HTMLElement;
    const region = document.querySelector(".surface-thinking") as HTMLElement;
    const s = save.getBoundingClientRect();
    const r = region.getBoundingClientRect();
    const hit = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
    return {
      regionScrolled: region.scrollTop,
      windowScrolled: window.scrollY,
      insideRegion: s.top >= r.top && s.bottom <= r.bottom - region.clientTop,
      insideWindow: s.top >= 0 && s.bottom <= window.innerHeight,
      hit: hit !== null && (hit === save || save.contains(hit)),
      save: { top: Math.round(s.top), bottom: Math.round(s.bottom) },
      region: { top: Math.round(r.top), bottom: Math.round(r.bottom), scrollHeight: region.scrollHeight, clientHeight: region.clientHeight },
    };
  });
const IN_VIEW = { regionScrolled: 0, windowScrolled: 0, insideRegion: true, insideWindow: true, hit: true };

test("DF3: flood A2P1 with the whole profile: the starter is shown and Save is in view at 1440x900, before and after a save", async ({ page }) => {
  test.setTimeout(300_000);
  const seen = watch(page);
  await page.goto("/?sim=flooding-model&page=a2p1&defaults=on", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.floodWords && !!(window as any).__hazbot?.savedRuns, undefined, { timeout: 240_000 });
  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  // Unit G5 (owner, 2026-12-08: "Re: the farther-above question collapse until a student opens it, then turn it on by default."; was slice(-3) ["starters=1", "open-statements=1", "nextpage=1"]).
  // Plan 020, unit PA2 (named edit; was slice(-4) ending "attach=1"): question=1 appended to flood's profile.
  // Plan 020, unit CX2 (named edit; was slice(-5) ending "question=1"): context=1 appended to flood's profile.
  // Plan 021, unit OX5 (named edit; was slice(-6) ending "context=1", after the merge with CX2): notebook, prove and
  // companion appended.
  // Plan 020, unit AP2 (named edit; was slice(-9) ending "companion=lab:a2p5,lab:a3p2"): fade=1 appended (the owner's round 2).
  // Plan 024, round 4, CM-Q2 and FR-tour (unit AP4, named edit; was slice(-10) with "prove=1" and ending "fade=1").
  // Plan 025, round 5, SB-profile (unit SB-G, named edit; was slice(-11) ending "tour=1"): storyboard=1 appended.
  // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): pictures=1 appended. Was slice(-12) ending "storyboard=1".
  // Plan 030 EA (named edit; was slice(-13) ending "pictures=1"): intro=1 appended last.
  expect(defaults.added.slice(-14)).toEqual(["starters=1", "open-statements=1", "nextpage=1", "attach=1", "question=1", "context=1", "notebook=1", "cmm=1", "companion=lab:a2p5,lab:a3p2", "fade=1", "tour=1", "storyboard=1", "pictures=1", "intro=1"]);
  // Plan 020, unit CX2 (named addition): Activity 2's context slides open on entry; dismissed before Save is measured.
  await dismissContext(page, "flood-a2");
  const starter = page.getByTestId("flood-words-starter");
  await expect(starter).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(SETTLE_MS);
  const before = await saveInView(page);
  test.info().annotations.push({ type: "save-before", description: JSON.stringify(before) });
  expect(before).toMatchObject(IN_VIEW);
  await page.screenshot({ path: new URL("02-after-flood-a2p1-save-in-view.png", DF3_SHOTS).pathname });

  await page.getByTestId("flood-words-starter-variable").selectOption("rain-amount", { timeout: 15_000 });
  await page.getByTestId("flood-words-starter-outcome").selectOption("flooded-area", { timeout: 15_000 });
  await page.getByTestId("flood-words-starter-direction").selectOption("increase", { timeout: 15_000 });
  const chosen = await saveInView(page);
  expect(chosen).toMatchObject(IN_VIEW);
  const b = (await page.getByTestId("flood-words-save").boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByTestId("flood-words-status")).toHaveText("Saved.", { timeout: 15_000 });
  const after = await saveInView(page);
  test.info().annotations.push({ type: "save-after", description: JSON.stringify(after) });
  expect(after).toMatchObject(IN_VIEW);
  await page.screenshot({ path: new URL("03-after-flood-a2p1-saved.png", DF3_SHOTS).pathname });
  expect(seen.errors).toEqual([]);
});

test("DF3: the Lab A2P5 with the profile on (OL10): its entry is added; the family; no error, no refusal, nothing rejected at boot", async ({ page }) => {
  test.setTimeout(300_000);
  const seen = watch(page);
  await page.goto("/?sim=lab&page=a2p5&defaults=on", { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: 240_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.labFacts && !!(window as any).__hazbot?.statement, undefined, { timeout: 120_000 });
  await page.waitForTimeout(SETTLE_MS);
  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(defaults).toMatchObject({ on: true, source: "url", added: LAB_ADDED });
  expect(await h<string[]>(page, "family.ids")).toEqual(["chick", "crocodile", "rabbit"]);
  expect(await familyMounts(page)).toBe(1);
  const rec = await record(page);
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected, JSON.stringify(rejected)).toEqual([]);
  expect(await refusals(page)).toEqual(LAB_INTRO_REFUSALS);
  // Plan 030 LB2 (added): the arc is mounted on the Lab page by default (its stages handle), and nothing refuses it.
  expect(await page.evaluate(() => (window as any).__hazbot.arc?.stages ?? null)).toEqual({ introPages: 2, adaptUntilPage: 4, places: { a2p5: "a2p6", a3p2: "a3p4" } });
  expect(seen.errors).toEqual([]);
  test.info().annotations.push({ type: "console-errors", description: JSON.stringify(seen.consoleErrors) });
  await page.screenshot({ path: new URL("04-lab-a2p5-defaults-on.png", DF3_SHOTS).pathname });
});

// Plan 030 EA (named edit; was {}): with intro in flood's profile, the open page states why intro does nothing there (it
// is in no curriculum's page order); these two keys and no other.
const OPEN_INTRO_REFUSALS = {
  arcRefused: "the arc (intro=1) is refused: the open page is in no curriculum's page order",
  introRefused: "intro=1 is refused: the open page is in no curriculum's page order, so never in the intro scope",
};
test("DF3: the open flood page with the profile on: open-statements mounts; no error, no refusal, nothing rejected", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const seen = watch(page);
  await page.goto("/?sim=flooding-model&page=open&defaults=on", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.openStatements && !!(window as any).__hazbot?.statement, undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(SETTLE_MS);
  expect(await page.evaluate(() => (window as any).__hazbot.openStatements.page())).toMatch(/^open:/);
  // Plan 020, unit CX2 (named addition): the open page's orientation slides open for a fresh record; dismissed.
  await dismissContext(page, "flood-open");
  expect(await refusals(page)).toEqual(OPEN_INTRO_REFUSALS);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(seen.errors).toEqual([]);
  test.info().annotations.push({ type: "console-errors", description: JSON.stringify(seen.consoleErrors) });
  await page.screenshot({ path: new URL("05-flood-open-defaults-on.png", DF3_SHOTS).pathname });
});

// ---- Plan 021, unit OX5 (added case; docs/completion/021-OX5.md): OX-D1 (a) and OX-D10 (a). The open flood page with the
// dev server's profile shows the notebook, the question field and the Lab tab row (both setups), with no `*Refused` key;
// no Lab frame before a press (the frame is created on the first press). Pictures to docs/completion/021-OX5-shots/.
const OX5_SHOTS = new URL("../../../docs/completion/021-OX5-shots/", import.meta.url);
test("OX5: the open flood page with the profile on: notebook, question field, Lab tab row; no refusal, nothing rejected", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const seen = watch(page);
  await page.goto("/?sim=flooding-model&page=open&defaults=on", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.openStatements && !!(window as any).__hazbot?.notebook && !!(window as any).__hazbot?.companion && !!(window as any).__hazbot?.question, undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(SETTLE_MS);
  // After the merge with CX2 (context=1 in flood's profile): the open page's orientation slides are up on entry for a
  // fresh record; dismissed first, as CX2's DF3 open-page case does.
  await dismissContext(page, "flood-open");
  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(defaults).toMatchObject({ on: true, source: "url", added: FLOOD_ADDED });
  await expect(page.getByTestId("notebook")).toBeVisible();
  await expect(page.getByTestId("central-question")).toBeVisible();
  await expect(page.getByTestId("cq-input")).toBeVisible();
  await expect(page.getByTestId("companion-tab")).toHaveText(["Town model", "Water close-up: water table", "Water close-up: farm and pavement"]);
  await expect(page.locator('[data-testid="companion-tab"][data-wording]')).toHaveCount(0);
  const companion = await page.evaluate(() => (window as any).__hazbot.companion());
  expect(companion).toMatchObject({ shown: "host", blocked: false });
  expect(companion.frames.map((f: any) => [f.tab, f.created])).toEqual([["host", true], ["lab:a2p5", false], ["lab:a3p2", false]]);
  // Geometry at 1440x900: the notebook, the question band and the tab row each inside the window; the notebook clear of
  // the simulation's slot.
  const vp = page.viewportSize()!;
  const boxes: Record<string, { x: number; y: number; width: number; height: number }> = {};
  for (const id of ["notebook", "central-question", "companion-tabs", "sim-slot"]) boxes[id] = (await page.getByTestId(id).boundingBox())!;
  for (const id of ["notebook", "central-question", "companion-tabs"]) {
    const b = boxes[id]!;
    expect([id, b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width && b.y + b.height <= vp.height], id).toEqual([id, true]);
  }
  const n = boxes.notebook!;
  const sl = boxes["sim-slot"]!;
  expect(n.x + n.width <= sl.x || sl.x + sl.width <= n.x, "the notebook beside the simulation").toBe(true);
  test.info().annotations.push({ type: "boxes", description: JSON.stringify(boxes) });
  expect(await refusals(page)).toEqual(OPEN_INTRO_REFUSALS);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(seen.errors).toEqual([]);
  test.info().annotations.push({ type: "console-errors", description: JSON.stringify(seen.consoleErrors) });
  await page.screenshot({ path: new URL("01-flood-open-profile.png", OX5_SHOTS).pathname });
});
