import type { FrameVariable } from "@hazbot/contracts";

// What facts need to know about a page (a simulation rung), for the pages
// the causal policy reads: the two of the first pass (plan "Scope") and the
// wind page a2p4 (plan 020, unit WF1). Keyed by rung id (apps/activity/src/rungs/rungs.json).
//
// Sources:
//  - target variable: docs/research/pedagogy/12-presets.md §5.1 (from
//    7-simulation-progression.md) and Concord's rule-sets 23 and 25
//    (docs/research/pedagogy/1-upstream-hazbot-code.md §2).
//  - starting state: 12-presets.md §3.2 (rung 1 `plainsTwoZone`: two zones
//    Plains/Shrub/Mild; rung 3 `mountainTwoZoneFixedTerrain`: two zones
//    Mountains/Shrub/Mild; both 0 MPH from north, no preset sparks).
//  - drought values offered: 12-presets.md §3.3 ("Drought in Setup 0–2";
//    severe drought is off on both pages).
export interface PageStart {
  readonly zones: readonly { readonly terrain: string; readonly vegetation: string; readonly drought: string }[];
  // Model units and degrees, as SimulationStarted.wind logs them.
  readonly wind: { readonly speed: number; readonly direction: number };
}

export interface PageInfo {
  readonly id: string;
  // "rung 1", "rung 3": the plan's numbering (1-based position in rungs.json).
  readonly name: string;
  readonly target: FrameVariable;
  readonly start: PageStart;
  // The values the page offers for the target, in order.
  readonly targetValues: readonly string[];
}

const DROUGHT_0_2 = ["No Drought", "Mild Drought", "Medium Drought"] as const;

export const PAGES: { readonly [id: string]: PageInfo } = {
  a2p3: {
    id: "a2p3",
    name: "rung 1",
    target: "drought",
    start: {
      zones: [
        { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" },
        { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" },
      ],
      wind: { speed: 0, direction: 0 },
    },
    targetValues: DROUGHT_0_2,
  },
  // Plan 020, unit WF1 (docs/completion/020-WF1.md): the wind page, rung 2. Same preset as rung 1
  // (12-presets.md §3.2 line 284: `plainsTwoZone`, P/S/Mild twice, 0 MPH from N, no preset sparks). Wind is
  // one value for the whole map, so the page compares runs (compare.ts fairTestAcrossRuns). The two values
  // the page names: the snapshot's 0 mph and the 20 mph it asks for (PAGES.md a2p4), in MPH as shown.
  a2p4: {
    id: "a2p4",
    name: "rung 2",
    target: "wind-speed",
    start: {
      zones: [
        { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" },
        { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" },
      ],
      wind: { speed: 0, direction: 0 },
    },
    targetValues: ["0", "20"],
  },
  a2p5: {
    id: "a2p5",
    name: "rung 3",
    // Concord's rule-set 25: one spark at the top and one at the bottom of the
    // mountains, the zones otherwise alike (SparksAtTopAndBottom,
    // UniformZoneSettings, OneSparkPerZone).
    target: "spark-position",
    start: {
      zones: [
        { terrain: "Mountains", vegetation: "Shrub", drought: "Mild Drought" },
        { terrain: "Mountains", vegetation: "Shrub", drought: "Mild Drought" },
      ],
      wind: { speed: 0, direction: 0 },
    },
    targetValues: ["bottom", "top"],
  },
};

export const pageInfo = (rung: string | null): PageInfo | null => (rung !== null && PAGES[rung]) || null;
