// Plan 019, unit W1m: flood's display marks (contracts `DisplayMark`; the adapter member `marks`), the four behaviour
// marks the owner chose on the W4 rows (docs/completion/018-W1-marks.md) and approved for building on 2026-12-07
// ("all recommendations", item 4: docs/completion/019-G2-review.md "Owner's later answers"). Read by
// apps/activity/src/features/marks.ts behind glosses=1. Data only.
//
// Source paths below are in the read-only clone `upstream/flooding-model` (docs/sims/flooding-model/INVENTORY.md).
import type { DisplayMark } from "@hazbot/contracts";

export const FLOOD_MARKS: readonly DisplayMark[] = [
  // W4-graph-peak (choice a, "No words"): the wordless point at the peak of the Graph tab's one line, "flood-area"
  // (contracts FLOOD_GRAPH_SERIES). No caption: a caption would state ST-F-003, which the card asks the student about.
  { id: "W4-graph-peak", kind: "point-graph-peak", series: "flood-area" },
  // W4-relief (choice a, "No new words"): one wordless point at the Maps tab, the first time the map is shown. The
  // relief key itself ("Flat terrain", "Hilly terrain", "Note: darker shaded areas are steeper") is the simulation's,
  // inside the Maps tab (src/components/maps-tab.tsx:50-59).
  { id: "W4-relief", kind: "point-first-shown", anchor: "maps-tab" },
  // W4-permeability-key (choice a, "No new key words"): the simulation's own permeability key, verbatim
  // (src/components/maps-tab.tsx:39-48: "Key", "High (rural)", "Medium (suburban)", "Low (urban)"; the swatch colours
  // src/components/maps-tab.scss:84-92), kept on screen whenever the permeability layer is on. The simulation draws it
  // only inside the active map button of the Maps tab, so on the Graph tab (every page opens there, pages.json
  // `activeTab: graph`) and on a5p4 (`mapType=perm`, which no map button matches) it is not drawn at all.
  // The layer: `mapType` at load (default "street", src/config.ts:183), then each MapLayerChanged's value
  // (src/components/maps-tab.tsx:67-72, the only place the layer changes). The map draws the permeability texture for
  // every value but "street" and "topo" (src/components/view-3d/view-3d.tsx:73-80), so "perm" (a5p4) counts.
  {
    id: "W4-permeability-key",
    kind: "own-key",
    title: "Key",
    items: [
      { color: "#4bdf53", text: "High (rural)" },
      { color: "#f5e633", text: "Medium (suburban)" },
      { color: "#ffa333", text: "Low (urban)" },
    ],
    shownWhile: { param: "mapType", fallback: "street", event: "MapLayerChanged", values: ["permeability", "perm"] },
  },
  // W4-read-graph (choice b): "A key under the graph", the approved row's words ("Up: Flood Area (acres). Across: Time
  // (days)."), under the side panel that holds the graph, whenever the Graph tab is open.
  { id: "W4-read-graph", kind: "graph-key", row: "W4-read-graph", under: "side-panel" },
];
