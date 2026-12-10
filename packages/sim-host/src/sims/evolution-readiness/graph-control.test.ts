// @vitest-environment jsdom
// Plan 028, unit GR: the Evolution Readiness graph control (`graph-control.ts`) opening and closing, and the bridge
// taking a simulation's graph controller in place of wildfire's tab press and patch hook (bridge/index.ts
// `isGraphController`). The highlight over the real shell charts is tested in apps/activity
// (src/sims/evolution-readiness/shell/graph-highlight.test.ts).
import { beforeEach, describe, expect, it } from "vitest";
import type { GraphSnapshot } from "@hazbot/contracts";
import { isGraphController } from "../../bridge/index";
import type { ReachIn } from "../../bridge/reach-in";
import { ER_CHART_TOGGLE, ER_GRAPH_ALWAYS_SHOWN, erGraphControl, erGraphOpen } from "./index";

const reach = () =>
  ({
    global: () => ({ ok: false, reason: "no-graph" }),
    find: (l: { by: string; testId?: string }) => ({ ok: true, value: document.querySelector(`[data-testid="${l.testId}"]`) }),
  }) as unknown as ReachIn;

const snapshot = (open: boolean): GraphSnapshot => ({ open, allData: true, canvas: null, plot: null, hours: null, acres: null, series: [], highlight: null });

// mountain-sunlight-variation's markup and upstream's handler (models/mountain-sunlight-variation.coffee setupChart).
function mountain(): { presses: () => number } {
  document.body.innerHTML = `<button id="chart-visibility" data-testid="${ER_CHART_TOGGLE}">Show Graph</button><div id="chart" style="display: none"></div>`;
  const toggle = document.getElementById("chart-visibility")!;
  const chart = document.getElementById("chart")!;
  let presses = 0;
  toggle.onclick = () => {
    presses++;
    const show = toggle.innerHTML === "Show Graph";
    chart.style.display = show ? "block" : "none";
    toggle.innerHTML = show ? "Hide Graph" : "Show Graph";
  };
  return { presses: () => presses };
}
const shown = () => document.getElementById("chart")?.style.display === "block";

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("erGraphOpen (plan 028, unit GR)", () => {
  it("a chart always shown: open is 'already' and presses nothing; close is refused, saying why", () => {
    document.body.innerHTML = '<div id="chart"></div>';
    expect(erGraphOpen(reach(), () => snapshot(true), true)).toBe("already");
    expect(erGraphOpen(reach(), () => snapshot(true), false)).toEqual({ refused: ER_GRAPH_ALWAYS_SHOWN });
  });

  it("mountain-sunlight-variation: open presses Show Graph once; open again presses nothing; close presses it once", () => {
    const m = mountain();
    const read = () => snapshot(shown());
    expect(erGraphOpen(reach(), read, true)).toBe("pressed");
    expect([m.presses(), shown(), document.getElementById("chart-visibility")!.textContent]).toEqual([1, true, "Hide Graph"]);
    expect(erGraphOpen(reach(), read, true)).toBe("already");
    expect(m.presses()).toBe(1);
    expect(erGraphOpen(reach(), read, false)).toBe("pressed");
    expect([m.presses(), shown()]).toEqual([2, false]);
    expect(erGraphOpen(reach(), read, false)).toBe("already");
    expect(m.presses()).toBe(2);
  });

  it("nothing to read (not loaded, or no chart): null, nothing pressed", () => {
    const m = mountain();
    expect(erGraphOpen(reach(), () => null, true)).toBeNull();
    expect(erGraphOpen(reach(), () => null, false)).toBeNull();
    expect(m.presses()).toBe(0);
  });

  it("the press is the host's click(): untrusted, which the shell neither logs nor records (log.js, record.js)", () => {
    mountain();
    const seen: boolean[] = [];
    document.addEventListener("click", (e) => seen.push(e.isTrusted), true);
    erGraphOpen(reach(), () => snapshot(shown()), true);
    expect(seen).toEqual([false]);
  });
});

describe("the bridge takes a graph controller (plan 028, unit GR)", () => {
  it("Evolution Readiness's control is one, with no echoes; wildfire's patch descriptor is not (its port is unchanged)", () => {
    expect(isGraphController(erGraphControl)).toBe(true);
    expect(erGraphControl.echoes).toBeNull();
    expect(isGraphController({ patch: "patches/wildfire-model/0003-graph-hook.patch", hook: "hazbotGraph" })).toBe(false);
    expect(isGraphController(undefined)).toBe(false);
  });
});
