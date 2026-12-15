// Plan 031, unit Q (Q4; docs/completion/031-Q.md): MEASURES, does not assert. For each family's first page tour (flood
// a1p7, wildfire a2p3, Evolution Readiness a1p3, the Lab a2p5) at 1440x900 and 1152x620, as the defaults profile loads
// it: where the simulation's anchors are (`__hazbot.tour.anchorBoxes()`), each rung control's words
// (`__hazbot.tour.stopLines()`), and the size each set of words takes in a box styled as the tour caption box
// (features/tour-captions.ts). Written to Q031_OUT (default /tmp/hazbot-e2e/q031-anchors.json); the committed copy is
// docs/completion/031-Q-anchors.json, which features/tour-words-placement.test.ts places with the real placement
// function. Run only through tools/e2e/run-queue.sh.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { test } from "../../../tools/e2e/fixtures";

const OUT = process.env.Q031_OUT ?? "/tmp/hazbot-e2e/q031-anchors.json";
const VIEWPORTS: readonly [number, number][] = [
  [1440, 900],
  [1152, 620],
];
const PAGES: readonly [string, string][] = [
  ["flooding-model", "a1p7"],
  ["wildfire-model", "a2p3"],
  ["evolution-readiness", "a1p3"],
  ["lab", "a2p5"],
];
const LOAD_MS = 120_000;
const out: Record<string, unknown> = {};

for (const [w, h] of VIEWPORTS) {
  for (const [sim, pg] of PAGES) {
    test(`q031 anchors ${sim} ${pg} ${w}x${h}`, async ({ browser }) => {
      test.setTimeout(200_000);
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page: Page = await ctx.newPage();
      await page.goto(`/?sim=${sim}&page=${pg}&defaults=on&tour=1`, { waitUntil: "commit" });
      await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.() && !!(window as any).__hazbot?.tour?.anchorBoxes, undefined, { timeout: LOAD_MS, polling: 500 });
      // Wait (up to 60 s) until every control the page's tour rings is found (Evolution Readiness's frame loads late), let
      // the page settle (the notebook column, the bar), then measure twice, 1 s apart, and keep the second.
      await page
        .waitForFunction(
          (p) => {
            const t = (window as any).__hazbot.tour;
            const list = (t.stopLines() as Record<string, { anchor: string }[]>)[p] ?? [];
            const a = t.anchorBoxes().anchors as Record<string, unknown>;
            return list.every((s) => a[s.anchor] !== null && a[s.anchor] !== undefined);
          },
          pg,
          { timeout: 60_000, polling: 500 },
        )
        .catch(() => console.log(`Q031 ${sim} ${pg} ${w}x${h} not every rung control was found within 60 s`));
      await page.waitForTimeout(4000);
      const measure = () =>
        page.evaluate(() => {
          const t = (window as any).__hazbot.tour;
          const boxes = t.anchorBoxes();
          const stops = t.stopLines();
          // Each set of words in a box styled as the caption box (tour-captions.ts), off screen, measured, removed.
          const sized: Record<string, unknown[]> = {};
          for (const [p, list] of Object.entries(stops as Record<string, { anchor: string; from: string; lines: { row: string; text: string | null; draft: boolean }[] }[]>)) {
            sized[p] = list.map((s) => {
              if (s.lines.length === 0) return { ...s, size: null };
              const el = document.createElement("div");
              Object.assign(el.style, { position: "fixed", left: "-2000px", top: "0px", maxWidth: "260px", boxSizing: "border-box", padding: "6px 8px", border: "1px solid #c9a227", font: "13px/1.35 system-ui, sans-serif", visibility: "hidden" });
              s.lines.forEach((l, i) => {
                const q = document.createElement("p");
                q.style.margin = i === 0 ? "0" : "4px 0 0 0";
                q.textContent = l.draft ? `${l.text} [draft]` : (l.text ?? "");
                el.appendChild(q);
              });
              document.body.appendChild(el);
              const r = el.getBoundingClientRect();
              el.remove();
              return { ...s, size: { width: r.width, height: r.height } };
            });
          }
          return { boxes, stops: sized, status: t.status() };
        });
      await measure();
      await page.waitForTimeout(1000);
      const m = await measure();
      out[`${sim} ${pg} ${w}x${h}`] = { sim, page: pg, viewport: `${w}x${h}`, url: page.url(), ...m };
      console.log(`Q031 ${sim} ${pg} ${w}x${h} anchors=${Object.values((m.boxes as any).anchors).filter(Boolean).length}`);
      mkdirSync(path.dirname(OUT), { recursive: true });
      writeFileSync(OUT, JSON.stringify(out, null, 1));
      await ctx.close();
    });
  }
}
