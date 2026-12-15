// Plan 031, unit Q (Q4; docs/completion/031-Q.md, "Q4 placement"): which words each family's FIRST page tour can place
// beside its rung controls at 1440x900 and 1152x620, by the real placement function (features/glosses.ts `placeGloss`,
// with the obstacles the caption box uses: features/tour-captions.ts `obstacles(true)`, every found anchor of the
// simulation and its bands, inside the simulation's frame) and the REAL anchor boxes and word-box sizes measured in a
// browser (apps/activity/e2e/q031-anchors.spec.ts, run once through tools/e2e/run-queue.sh as ux031q2; the committed
// measurement is docs/completion/031-Q-anchors.json). Placement is not redesigned (Q4). Not modelled here: Hazbot's
// box at the stop (`placeAvoid`, he moves to each stop, unit T) and the tour's gloss box (empty since unit K), so a
// stop placed here can still fail in the page when Hazbot stands in the only free place; a stop NOT placed here is
// not placed in the page either (more obstacles never make room).
import { readFileSync } from "node:fs";
import type { Rect } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { placeGloss, simBands } from "./glosses";

interface Measured {
  readonly sim: string;
  readonly page: string;
  readonly viewport: string;
  readonly boxes: { readonly frame: Rect; readonly barControls: readonly string[]; readonly panelAnchor: string | null; readonly anchors: { readonly [id: string]: Rect | null } };
  readonly stops: { readonly [page: string]: readonly { readonly anchor: string; readonly from: string; readonly size: { readonly width: number; readonly height: number } | null }[] };
}
const measured = JSON.parse(readFileSync(new URL("../../../../docs/completion/031-Q-anchors.json", import.meta.url), "utf8")) as Record<string, Measured>;

function placement(m: Measured): string[] {
  const found = Object.entries(m.boxes.anchors).flatMap(([id, r]) => (r !== null && r.width > 0 && r.height > 0 ? [{ id, rect: r }] : []));
  const bars = new Set(m.boxes.barControls);
  const bands = simBands(m.boxes.frame, found.filter((f) => bars.has(f.id)).map((f) => f.rect), found.find((f) => f.id === m.boxes.panelAnchor)?.rect ?? null);
  const obstacles = [...found.map((f) => f.rect), ...bands];
  return m.stops[m.page]!.map((s) => {
    const a = m.boxes.anchors[s.anchor];
    if (s.size === null) return `${s.anchor} (${s.from}) no words`;
    if (a === null || a === undefined) return `${s.anchor} (${s.from}) anchor not found`;
    return `${s.anchor} (${s.from}) ${placeGloss(a, s.size, obstacles, m.boxes.frame) === null ? "NOT PLACED" : "placed"}`;
  });
}

describe("plan 031 Q4: first-tour words placed at two window sizes (real anchor boxes)", () => {
  it("the measurement covers every family's first tour at both sizes, every rung control found", () => {
    expect(Object.keys(measured).sort()).toEqual(
      ["evolution-readiness a1p3", "flooding-model a1p7", "lab a2p5", "wildfire-model a2p3"].flatMap((k) => [`${k} 1152x620`, `${k} 1440x900`]).sort(),
    );
    for (const m of Object.values(measured)) for (const s of m.stops[m.page]!) expect(m.boxes.anchors[s.anchor], `${m.sim} ${m.viewport} ${s.anchor}`).not.toBeNull();
  });

  it("1440x900", () => {
    const at = (k: string) => placement(measured[`${k} 1440x900`]!);
    expect(at("flooding-model a1p7")).toEqual([
      "rain-intensity (gloss) placed",
      "rain-duration (gloss) placed",
      "starting-water-level (gloss) placed",
      "graph-tab (gloss) placed",
      "maps-tab (caption) placed",
      "time-slider (caption) placed",
      "start-stop-button (caption) placed",
    ]);
    expect(at("wildfire-model a2p3")).toEqual(["spark-button (caption) placed"]);
    expect(at("evolution-readiness a1p3")).toEqual(["add-seeds (caption) placed", "play (caption) placed"]);
    expect(at("lab a2p5")).toEqual(["template-pulldown (gloss) placed", "rain-slider (gloss) placed", "start-pause (gloss) placed"]);
  });

  // Unit P measured the same at 1152x620 in the browser (docs/completion/032-P.md: "1152x620, the time slider's caption
  // not shown"): the regression check holds against that value.
  it("1152x620", () => {
    const at = (k: string) => placement(measured[`${k} 1152x620`]!);
    expect(at("flooding-model a1p7")).toEqual([
      "rain-intensity (gloss) placed",
      "rain-duration (gloss) placed",
      "starting-water-level (gloss) placed",
      "graph-tab (gloss) placed",
      "maps-tab (caption) placed",
      "time-slider (caption) NOT PLACED",
      "start-stop-button (caption) placed",
    ]);
    expect(at("wildfire-model a2p3")).toEqual(["spark-button (caption) placed"]);
    expect(at("evolution-readiness a1p3")).toEqual(["add-seeds (caption) placed", "play (caption) placed"]);
    expect(at("lab a2p5")).toEqual(["template-pulldown (gloss) placed", "rain-slider (gloss) placed", "start-pause (gloss) placed"]);
  });
});
