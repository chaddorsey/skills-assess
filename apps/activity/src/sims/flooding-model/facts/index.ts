// Plan 019, unit A6 (section 3.2, S8): flood's facts member, the one object the features and the claims machinery read
// flood's facts through (`adapter.facts`; in claims/, the "flood-fold" reading set's `facts`, claims/curriculum.ts).
// Every function is flood's own, unchanged; this file only names them:
//  - `fold(entries, page)`: the page's facts (./fold.ts `deriveFloodFacts`);
//  - `runOpen(entries)`: whether a run is open now (../run-open.ts `floodRunOpen`);
//  - `pausedPastPeak(entries)`: D8, strict (../paused-past-peak.ts `floodPausedPastPeak`);
//  - `seenEnough.liveReads(entries, page)`: the live reads the seen-enough moments are read from (./seen-enough.ts);
//  - `consulted(events)`: the consulted fold's events (./consulted.ts `floodConsultedEvents`);
//  - plan 019, unit F5: `openView`, the map in view on a page that switches maps and the record as the posing
//    machinery reads it there (../open-view.ts): page `open` folded with the map in view is
//    `fold(openView.entries(entries, "open", preset, viewPage), viewPage(openView.mapInView(entries, "open", preset)))`.
// No series reader: flood's in-frame read is the bridge's (@hazbot/sim-host), which this folder may not import
// (./boundary.test.ts); features/flood-facts.ts keeps reading it there.
import type { SimFacts } from "@hazbot/contracts";
import { floodPausedPastPeak } from "../paused-past-peak";
import { floodRunOpen } from "../run-open";
import { floodConsultedEvents } from "./consulted";
import { deriveFloodFacts } from "./fold";
import { deriveLiveReads } from "./seen-enough";
import { floodMapInView, floodOpenViewEntries } from "../open-view";

export interface FloodFactsMember extends SimFacts<ReturnType<typeof deriveFloodFacts>> {
  readonly pausedPastPeak: typeof floodPausedPastPeak;
  readonly seenEnough: { readonly liveReads: typeof deriveLiveReads };
  readonly consulted: typeof floodConsultedEvents;
  readonly openView: { readonly entries: typeof floodOpenViewEntries; readonly mapInView: typeof floodMapInView };
}

export const floodFacts: FloodFactsMember = {
  fold: deriveFloodFacts,
  runOpen: floodRunOpen,
  pausedPastPeak: floodPausedPastPeak,
  seenEnough: { liveReads: deriveLiveReads },
  consulted: floodConsultedEvents,
  openView: { entries: floodOpenViewEntries, mapInView: floodMapInView },
};
