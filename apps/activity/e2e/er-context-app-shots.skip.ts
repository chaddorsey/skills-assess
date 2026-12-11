// Plan 028, unit PIC: the Evolution Readiness context decks in the running app, with their pictures
// (docs/completion/028-PIC.md, "Seen in the app"). NOT part of any run (the name does not match `*.spec.ts`). From
// apps/activity, with a dev server on 5517 and public/sim/evolution-readiness present:
//   CAP_MATCH=er-context-app-shots.skip.ts npx playwright test --config=er-context-capture.config.ts
// For each deck's page (plan 028 SQ: the ten decks er-a1 … er-a10; was a1p3, a2p2, a6p2, a4p3, a10p5) at
// `context=1&drafts=1&question=1`: the deck mounts; every slide is stepped to with Next and each of its pictures (a
// text-only slide has none) has loaded (naturalWidth > 0) with a "[draft]" alt text; one slide per deck (SHOT) is photographed, the whole 1280x800 window, into docs/completion/028-PIC-shots/<page>-<slide>.png.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { ER_CONTEXT_DECKS } from "../src/curricula/evolution-readiness/context";
import { expect, test } from "../../../tools/e2e/fixtures";

const OUT = join(process.cwd(), "../../docs/completion/028-PIC-shots");
// Plan 028 SQ: the first slide of each deck that holds a picture (was er-i1 … er-open's).
const SHOT: Record<string, string> = Object.fromEntries(ER_CONTEXT_DECKS.map((d) => [d.id, d.slides.find((s) => s.picture)?.id ?? ""]));

test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

for (const deck of ER_CONTEXT_DECKS) {
  test(`${deck.id} on ${deck.page}: the deck mounts and every slide's picture loads`, async ({ page }) => {
    await page.goto(`/?sim=evolution-readiness&page=${deck.page}&drafts=1&question=1&context=1`);
    const slides = page.locator('[data-testid="context-slide"]');
    await expect(slides).toHaveCount(deck.slides.length, { timeout: 120_000 });
    for (const [i, s] of deck.slides.entries()) {
      if (i > 0) await page.locator('[data-testid="context-next"]').click();
      const slide = page.locator(`[data-testid="context-slide"][data-slide="${s.id}"]`);
      await expect(slide).toBeVisible();
      const imgs = slide.locator(".context-picture img");
      await expect(imgs).toHaveCount(s.picture?.images.length ?? 0);
      if (!s.picture) continue;
      await expect.poll(() => imgs.evaluateAll((els) => els.every((e) => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0)), { timeout: 20_000 }).toBe(true);
      const info = await imgs.evaluateAll((els) => els.map((e) => ({ src: e.getAttribute("src"), w: (e as HTMLImageElement).naturalWidth, h: (e as HTMLImageElement).naturalHeight, alt: e.getAttribute("alt") })));
      expect(info[0]!.alt).toMatch(/\[draft\]$/);
      console.log(`PIC-APP ${deck.page} ${s.id}: ${JSON.stringify(info)}`);
      if (SHOT[deck.id] === s.id) await page.screenshot({ path: join(OUT, `${deck.page}-${s.id}.png`) });
    }
  });
}
