// Flood's named places on the map (plan 013, unit N1): the river at each
// gauge's site and the points of interest drawn on the period maps, as
// regions, so that `lookAt`/`pointAt`/`moveTo` reach them through the page's
// existing region path (the bridge projects a region's centroid with the
// simulation's live camera, read afresh at every resolve; nothing here moves
// the camera).
//
// Every coordinate comes from the simulation's own data or image, never typed
// in by eye:
//
//  - `river-at-gauge-N`: the preset's `crossSections[N-1].riverGauge`, the
//    point upstream itself uses for gauge N (upstream `src/presets.ts`,
//    `getSilverCityPreset`), written in the bridge's fractional cell exactly as
//    `gauges.ts` writes a marker's centre but without the marker's sprite
//    offset. On every page, whether or not the page has that gauge's tab: the
//    preset holds the three points on every period (owner's answer m2,
//    2026-12-05; N0 item 7 measured each rounded cell as `isRiver` in every
//    period).
//  - `poi-<label>`: the dot centre of each teal pin on the period's
//    `<period>_map_03_point_of_interest_labels.png` (2048 x 2048), measured by
//    `scripts/flood-places-measure.mjs` and recorded with the image's sha1 in
//    `docs/completion/013-N0-data/places.json`. Image pixel -> plane by flipY
//    (`u = px / width`, `v = 1 - py / height`; N0 item 2 measured that flipY
//    holds) -> fractional cell `(u * (gridWidth-1), v * (gridHeight-1))`. A
//    place is a region only on a page whose drawn POI image (the simulation's
//    own `config.pointsOfInterestImg`) is that period's: on a past page there is
//    no hospital (owner's answer m4), and the General Store is its own place.
//    The ids are the owner-approved ones (answer m1); an id never changes.
//
// The height is the bridge's own (`cell.elevation`), as for the gauge markers:
// plan 004 amendment 94(e)'s accepted error, measured for these places in N0
// item 3 (at most 17.9 px).
//
// A place under one of the simulation's own controls drawn over the map (its
// time display, its bottom bar) is refused like one off the view (owner's
// answer m3): `coverable` names the regions that rule applies to (these
// places; not the gauge markers, whose behaviour plan 013 leaves unchanged).
// The bridge's `regionCovered` applies it.
//
// Reaches the frame only through `ReachIn.model()`. Plain data out. Importable
// in node.

import type { Region, RegionName } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import type { SimRegionLocator } from "../../bridge/regions";
import { floodGaugeLocator } from "./gauges";

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));
const finite = (v: number): boolean => Number.isFinite(v);

export const FLOOD_RIVER_NAMES = ["river-at-gauge-1", "river-at-gauge-2", "river-at-gauge-3"] as const;

export type FloodPeriod = "past" | "present" | "future";

// One period's points-of-interest image, as N0 measured it.
export interface PlaceImage {
  readonly period: FloodPeriod;
  // The file in the upstream clone (`places.json` `periods.<period>.poiImage.file`).
  readonly file: string;
  // The same file as the simulation's config names it (`config.pointsOfInterestImg`).
  readonly drawnAs: string;
  readonly sha1: string;
  readonly width: number;
  readonly height: number;
}

// One pin: its id (from its label), the label as drawn, its dot centre in image px.
export interface PlacePin {
  readonly id: RegionName;
  readonly label: string;
  readonly dot: { readonly x: number; readonly y: number };
}

// The place table, copied from `docs/completion/013-N0-data/places.json`
// (sha1 `15f06fdee3c455bfbc0c677dc68a2030ff8bb537`); `places.test.ts` checks
// every value against that file.
export const FLOOD_PLACE_TABLE: readonly { readonly image: PlaceImage; readonly pins: readonly PlacePin[] }[] = [
  {
    image: {
      period: "past",
      file: "src/public/data/past-maps/past_map_03_point_of_interest_labels.png",
      drawnAs: "data/past-maps/past_map_03_point_of_interest_labels.png",
      sha1: "7741ba9a8f5512c484769da48685ba248810df09",
      width: 2048,
      height: 2048,
    },
    pins: [{ id: "poi-general-store", label: "General Store", dot: { x: 1342.5, y: 1395.757 } }],
  },
  {
    image: {
      period: "present",
      file: "src/public/data/present-maps/present_map_03_point_of_interest_labels.png",
      drawnAs: "data/present-maps/present_map_03_point_of_interest_labels.png",
      sha1: "e014edf46de04c18522fa38f145675842e6e39ae",
      width: 2048,
      height: 2048,
    },
    pins: [
      { id: "poi-brookside-university", label: "Brookside University", dot: { x: 431.447, y: 263.972 } },
      { id: "poi-retirement-village", label: "Retirement Village", dot: { x: 1296.296, y: 338.438 } },
      { id: "poi-bend-elementary", label: "Bend Elementary", dot: { x: 1305.26, y: 936.367 } },
      { id: "poi-grocery-store", label: "Grocery Store", dot: { x: 709.813, y: 1055.634 } },
      { id: "poi-hospital", label: "Hospital", dot: { x: 1332.26, y: 1380.367 } },
      { id: "poi-airport", label: "Airport", dot: { x: 1058.832, y: 1880.794 } },
    ],
  },
  {
    image: {
      period: "future",
      file: "src/public/data/future-maps/future_map_03_point_of_interest_labels.png",
      drawnAs: "data/future-maps/future_map_03_point_of_interest_labels.png",
      sha1: "c1d395386c960f1293fd6c561b2ad73352cd3e6e",
      width: 2048,
      height: 2048,
    },
    pins: [
      { id: "poi-brookside-university", label: "Brookside University", dot: { x: 431.447, y: 263.972 } },
      { id: "poi-retirement-village", label: "Retirement Village", dot: { x: 1296.296, y: 338.438 } },
      { id: "poi-3d-movie-theater", label: "3D Movie Theater", dot: { x: 760.367, y: 444.26 } },
      { id: "poi-bend-elementary", label: "Bend Elementary", dot: { x: 1305.309, y: 928.658 } },
      { id: "poi-grocery-store", label: "Grocery Store", dot: { x: 709.813, y: 1055.634 } },
      { id: "poi-silver-high-school", label: "Silver High School", dot: { x: 1496.853, y: 1139.654 } },
      { id: "poi-hospital", label: "Hospital", dot: { x: 1332.299, y: 1377.797 } },
      { id: "poi-riverdale-mall", label: "Riverdale Mall", dot: { x: 1143.584, y: 1669.128 } },
      { id: "poi-amusement-park", label: "Amusement Park", dot: { x: 1839.383, y: 1777.238 } },
      { id: "poi-airport", label: "Airport", dot: { x: 1058.832, y: 1880.794 } },
    ],
  },
];

// The order regions are returned in, after the gauge markers: the river
// points, then the points of interest in `FLOOD_REGION_NAMES` order.
const POI_ORDER: readonly RegionName[] = [
  "poi-general-store",
  "poi-brookside-university", "poi-retirement-village", "poi-bend-elementary", "poi-grocery-store", "poi-hospital", "poi-airport",
  "poi-3d-movie-theater", "poi-silver-high-school", "poi-riverdale-mall", "poi-amusement-park",
];

// The table row whose image the simulation draws now, or null (no POI layer
// configured, or an image this table does not hold).
function drawnImage(sim: any): (typeof FLOOD_PLACE_TABLE)[number] | null {
  const img: unknown = sim?.config?.pointsOfInterestImg;
  if (typeof img !== "string" || img === "") return null;
  const path = img.replace(/^\.?\//, "");
  return FLOOD_PLACE_TABLE.find((row) => path === row.image.drawnAs || path.endsWith(`/${row.image.drawnAs}`)) ?? null;
}

// The river points, in flood's world (plane width 1, up +z), by gauge number.
function riverPoints(sim: any): { gauge: 1 | 2 | 3; world: { x: number; y: number } }[] {
  const config = sim?.config;
  const sections: unknown = sim?.crossSections ?? config?.crossSections;
  if (!Array.isArray(sections)) return [];
  const modelWidth = num(config?.modelWidth);
  const modelHeight = num(config?.modelHeight);
  if (!(modelWidth > 0 && modelHeight > 0)) return [];
  const out: { gauge: 1 | 2 | 3; world: { x: number; y: number } }[] = [];
  sections.slice(0, 3).forEach((cs: any, i: number) => {
    const x = (num(cs?.riverGauge?.x) * modelWidth) / modelWidth;
    const y = (num(cs?.riverGauge?.y) * modelHeight) / modelWidth;
    if (finite(x) && finite(y)) out.push({ gauge: (i + 1) as 1 | 2 | 3, world: { x, y } });
  });
  return out;
}

// A one-cell region at a fractional cell (the cells are the rounded, clamped cell).
function pointRegion(name: RegionName, cx: number, cy: number, gridWidth: number, gridHeight: number): Region {
  const cell = {
    x: Math.min(gridWidth - 1, Math.max(0, Math.round(cx))),
    y: Math.min(gridHeight - 1, Math.max(0, Math.round(cy))),
  };
  return {
    name,
    index: 0,
    cellCount: 1,
    bounds: { minX: cell.x, maxX: cell.x, minY: cell.y, maxY: cell.y },
    centroid: { x: cx, y: cy },
    cells: [cell],
    boundary: [cell],
  };
}

// The places drawn now (river points, then points of interest); null while
// the model cannot be read.
function locatePlaces(reach: ReachIn): Region[] | null {
  const m = reach.model();
  if (!m.ok) return null;
  const { grid, sim } = m.value;
  const out: Region[] = [];
  for (const r of riverPoints(sim)) {
    const cx = (r.world.x / grid.planeWidth) * (grid.gridWidth - 1);
    const cy = (r.world.y / grid.planeHeight) * (grid.gridHeight - 1);
    out.push(pointRegion(FLOOD_RIVER_NAMES[r.gauge - 1]!, cx, cy, grid.gridWidth, grid.gridHeight));
  }
  const row = drawnImage(sim);
  if (row) {
    const pins = [...row.pins].sort((a, b) => POI_ORDER.indexOf(a.id) - POI_ORDER.indexOf(b.id));
    for (const pin of pins) {
      const u = pin.dot.x / row.image.width;
      const v = 1 - pin.dot.y / row.image.height;
      out.push(pointRegion(pin.id, u * (grid.gridWidth - 1), v * (grid.gridHeight - 1), grid.gridWidth, grid.gridHeight));
    }
  }
  return out;
}

const placesKey = (reach: ReachIn): string | null => {
  const m = reach.model();
  if (!m.ok) return null;
  return JSON.stringify([m.value.grid, riverPoints(m.value.sim), drawnImage(m.value.sim)?.image.period ?? null]);
};

// The places only (no gauge markers).
export const floodPlaceLocator: SimRegionLocator = {
  key: placesKey,
  locate: locatePlaces,
};

// True for the regions the owner's answer m3 applies to (the places here).
export const isFloodPlace = (name: string): boolean =>
  (FLOOD_RIVER_NAMES as readonly string[]).includes(name) || (POI_ORDER as readonly string[]).includes(name);

// Flood's map regions: the gauge markers (exactly `floodGaugeLocator`'s), then
// the places, in that stable order. The adapter's `regions` member.
export const floodMapLocator: SimRegionLocator & { coverable(name: string): boolean } = {
  key(reach) {
    const g = floodGaugeLocator.key(reach);
    const p = placesKey(reach);
    return g === null || p === null ? null : JSON.stringify([g, p]);
  },
  locate(reach) {
    const g = floodGaugeLocator.locate(reach);
    const p = locatePlaces(reach);
    return g === null || p === null ? null : [...g, ...p];
  },
  coverable: isFloodPlace,
};
