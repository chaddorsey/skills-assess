// Plan 019, unit F5: flood's map in view on a page that switches maps (the open page, plan 018 P2), read from the
// record alone, and the record as the posing machinery reads it there (the facts member's `openView`).
//
// What the record already carries (measured at P2, docs/completion/018-P2.md, "What our record gains at a switch"):
//  - every load writes a `rung` entry for the page (features/actions.ts `setRung`), and a load shows the page's own
//    preset's map (M0: a reload returns to the URL's period);
//  - every switch is exactly one `student-event` `TimePeriodChanged` with `data.value` the map switched to, and a
//    switch is refused from Start until Restart or Reload, so no run spans a switch;
//  - each run's `SimulationStarted.activeTimePeriod` is the map it ran on (presetName stays the URL's preset).
// So the map in view at any entry is: the preset's map after the page's latest `rung` entry, then the value of each
// `TimePeriodChanged` after it. No new entry is written for it.
//
// The view (`floodOpenViewEntries`): each entry stamped with the host page as its rung is restamped with the view page
// of the map in view at it (`viewPage(map)`, e.g. `open:past`); the page's `rung` entries enter the preset map's view
// page; and a `TimePeriodChanged` that changes the map is read as entering the new map's view page (a `rung` entry with
// the same seq and time). Every other entry is unchanged. So every reader that keys on a page (the facts fold, the live
// reads and seen-enough moments, the trigger reader's visits and run lifecycles, the situations' budgets) reads each
// map as a page of its own, as each curriculum page fixes its map (claims/reveal.ts: "Every flood page fixes its time
// period"). The record itself is never changed: the view is a copy, for the readers given it.
//
// Pure: no clock, no page global (./facts/boundary.test.ts walks this folder's facts module, which names this file).
import type { EvidenceEntry, RungEntry } from "@hazbot/contracts";

export const FLOOD_MAP_SWITCH_EVENT = "TimePeriodChanged";

// The map a flood preset shows at load: flood's three presets are named by their period (pages.json `preset`: past,
// present, future; open-page.json `preset=present`, measured at P2 as `timePeriod: "present"` at load).
export const floodPresetMap = (preset: string): string => preset;

const switchedTo = (e: EvidenceEntry): string | null => {
  if (e.kind !== "student-event" || e.name !== FLOOD_MAP_SWITCH_EVENT) return null;
  const v = (e.data as { value?: unknown } | null | undefined)?.value;
  return typeof v === "string" && v !== "" ? v : null;
};

// The map in view on host page `host` after `entries` (the preset's map at the latest entry to the page, then each
// switch), or null when the record's latest page is not `host`.
export function floodMapInView(entries: readonly EvidenceEntry[], host: string, preset: string): string | null {
  let map: string | null = null;
  for (const e of entries) {
    if (e.kind === "rung") map = e.enteredRung === host ? floodPresetMap(preset) : null;
    else if (e.rung === host) map = switchedTo(e) ?? map ?? floodPresetMap(preset);
  }
  return map;
}

// The entries as the posing machinery reads them on host page `host` (see above).
export function floodOpenViewEntries(entries: readonly EvidenceEntry[], host: string, preset: string, viewPage: (map: string) => string): EvidenceEntry[] {
  let map: string | null = null;
  const out: EvidenceEntry[] = [];
  for (const e of entries) {
    if (e.kind === "rung") {
      if (e.enteredRung !== host) {
        map = null;
        out.push(e);
        continue;
      }
      map = floodPresetMap(preset);
      const page = viewPage(map);
      out.push({ ...e, rung: page, enteredRung: page });
      continue;
    }
    if (e.rung !== host) {
      out.push(e);
      continue;
    }
    const to = switchedTo(e);
    if (to !== null && to !== map) {
      map = to;
      const page = viewPage(map);
      const entered: RungEntry = { seq: e.seq, at: e.at, rung: page, kind: "rung", enteredRung: page };
      out.push(entered);
      continue;
    }
    map = map ?? floodPresetMap(preset);
    out.push({ ...e, rung: viewPage(map) } as EvidenceEntry);
  }
  return out;
}
