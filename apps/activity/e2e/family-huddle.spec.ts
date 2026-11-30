// FR-16, the huddle before the signs (plan
// docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md, "Family-ready
// pass"): the family enters with no signs, looks at the simulation (and the
// thinking box with engine=causal), huddles, argues silently for 3-5 s with
// gestures at the evidence, then goes back to its slots, faces forward and
// shows its signs. Shots to docs/completion/FR-shots/huddle/.
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SHOTS = new URL("../../../docs/completion/FR-shots/huddle/", import.meta.url);
const ANSWERS = [
  "The fire spreads faster uphill because the flames reach the trees above.",
  "Wind matters more than the slope.",
  "Dry grass burns fastest, so it depends on the ground.",
];

const fam = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => (window as any).__hazbot.family[f as string](...(a as unknown[])), [fn, args] as const) as Promise<T>;

type State = {
  phase: string;
  squabbleT: number | null;
  talking: number[];
  facing: number[];
  bases: (string | null)[];
  gestures: { who: number; target: string; t: number }[];
  huddle: { x: number; y: number }[];
};

for (const variant of ["plain", "causal"] as const) {
  test(`FR-16 huddle, squabble, signs (${variant})`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/?family=1${variant === "causal" ? "&engine=causal" : ""}`, { waitUntil: "commit" });
    await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
    await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });
    mkdirSync(SHOTS, { recursive: true });

    // start it without awaiting, and sample the state while it runs
    // the state is sampled IN the page every 100 ms (page round trips and
    // screenshots take seconds under load, 2026-11-30: 2 samples in a squabble)
    await page.evaluate((t) => {
      const w = window as any;
      const f = w.__hazbot.family;
      w.__samples = [];
      w.__sampler = setInterval(() => w.__samples.push({ ...f.deliberation(), signs: f.signStates(), feet: f.feet() }), 100);
      w.__huddle = f.deliberate(t, { seed: 16, seconds: 4 }).finally(() => clearInterval(w.__sampler));
    }, ANSWERS);
    const shotAt = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const s = await page.evaluate(() => {
        const f = (window as any).__hazbot.family;
        return f.deliberation();
      });
      const tag = s.phase === "squabble" ? `squabble-${Math.floor((s.squabbleT ?? 0) / 1.4)}` : s.phase;
      if (variant === "plain" && !shotAt.has(tag) && ["look", "squabble-0", "squabble-1", "squabble-2"].includes(tag)) {
        shotAt.add(tag);
        await page.screenshot({ path: new URL(`${variant}-${tag}.png`, SHOTS).pathname });
      }
      if (variant === "causal" && s.phase === "squabble" && s.gestures.some((g: { target: string }) => g.target === "thinking") && !shotAt.has("thinking")) {
        shotAt.add("thinking");
        await page.waitForTimeout(250);
        await page.screenshot({ path: new URL(`causal-gesture-thinking.png`, SHOTS).pathname });
      }
      if (s.phase === "done" || s.phase === "cancelled") break;
      await page.waitForTimeout(100);
    }
    const result = await page.evaluate(() => (window as any).__huddle);
    const samples: (State & { signs: (string | null)[]; feet: { x: number; y: number }[] })[] = await page.evaluate(() => (window as any).__samples);
    expect(result.completed).toBe(true);
    const at = (p: string) => result.phases.find((x: { phase: string }) => x.phase === p)?.t;
    console.log(`[FR-16 ${variant}]`, JSON.stringify({ phases: result.phases, plan: result.plan, layouts: result.layouts }));

    // phases in order; the squabble lasts its 4 s. Upper bound: page timers
    // run late when SwiftShader starves the main thread (2026-11-30, load
    // average ~150: 4.90 s measured in one run, 4.00 s in the other), hence +1.5 s.
    expect(result.phases.map((x: { phase: string }) => x.phase)).toEqual(["enter", "look", "huddle", "squabble", "emerge", "signs", "done"]);
    const squabble = at("emerge") - at("squabble");
    expect(squabble).toBeGreaterThanOrEqual(4 - 0.05);
    expect(squabble).toBeLessThanOrEqual(4 + 1.5);

    // no sign before the signs phase
    for (const s of samples.filter((x) => ["enter", "look", "huddle", "squabble", "emerge"].includes(x.phase)))
      for (const st of s.signs) expect(st === null || st === "stowed").toBe(true);

    // in the squabble: huddled (closer than the slots), turned toward each other,
    // at least two different talkers, at least one gesture at the evidence
    const slots = await fam<{ x: number; y: number }[]>(page, "slots");
    const sq = samples.filter((x) => x.phase === "squabble");
    expect(sq.length).toBeGreaterThan(10);
    const mid = sq[Math.floor(sq.length / 2)]!;
    const spanSlots = slots[2]!.x - slots[0]!.x;
    const spanHuddle = Math.max(...mid.feet.map((p) => p.x)) - Math.min(...mid.feet.map((p) => p.x));
    expect(spanHuddle).toBeLessThan(0.8 * spanSlots);
    const turned = sq.filter((x) => x.facing.every((y) => Math.abs(y) > 0.6)).length;
    expect(turned / sq.length).toBeGreaterThan(0.5);
    expect(new Set(sq.flatMap((x) => x.talking)).size).toBeGreaterThanOrEqual(2);
    const gestures = samples[samples.length - 1]!.gestures;
    expect(gestures.length).toBeGreaterThanOrEqual(1);
    if (variant === "causal") expect(gestures.map((g) => g.target)).toContain("thinking");
    // the siblings' own clips are what play (Fable, FR-16) when their GLBs have them
    console.log(`[FR-16 ${variant}] bases seen`, JSON.stringify([...new Set(sq.flatMap((x) => x.bases))]));

    // after: back on the slots, facing the viewer, every sign held, no overlaps
    await page.waitForTimeout(1200);
    const feet = await fam<{ x: number; y: number }[]>(page, "feet");
    feet.forEach((p, i) => {
      expect(Math.abs(p.x - slots[i]!.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(p.y - slots[i]!.y)).toBeLessThanOrEqual(2);
    });
    const end = await fam<State>(page, "deliberation");
    for (const y of end.facing) expect(Math.abs(y)).toBeLessThan(0.05);
    expect(await fam<string[]>(page, "signStates")).toEqual(["hold", "hold", "hold"]);
    expect(await fam(page, "overlaps")).toEqual([]);
    for (const l of result.layouts) expect(l.px).toBeGreaterThanOrEqual(14);
    await page.screenshot({ path: new URL(`${variant}-signs.png`, SHOTS).pathname });
    expect(errors).toEqual([]);
  });
}
