// What differs between two flood runs (plan 011, unit F2; owner decisions D1
// to D3, approved 2026-12-02). Pure: plain data in, plain data out.
//
//  - D1: each of the five settings is compared for equality. Where the setting
//    is ordered (contracts FLOOD_SETTING_ORDER: rain light < medium < heavy <
//    extreme; water level low < medium < high; time period past < present <
//    future) or numeric (storm length, by days), a difference also carries a
//    direction, "more" or "less", from the first run to the second. Direction
//    is null when either value has no rank (an unknown word, a missing value)
//    and always null for levees.
//  - D2: rain amount and storm length are two settings.
//  - D3: levees differ when the sets of positions differ (floodRunSettings in
//    settings.ts builds the set); the difference reports each run's count and
//    positions. Any change is a difference; there is no order.
//
// A difference says what changed, never whether the change was a good one.

import { FLOOD_SETTING_ORDER } from "@hazbot/contracts";
import { FLOOD_SETTINGS, leveeKey, type FloodLeveePosition, type FloodRunSettings } from "./settings";

export type FloodDirection = "more" | "less" | null;

export type FloodOrderedSetting = "rain-amount" | "starting-water-level" | "time-period";

export interface FloodWordDifference {
  readonly setting: FloodOrderedSetting;
  readonly from: string | null;
  readonly to: string | null;
  readonly direction: FloodDirection;
}

export interface FloodStormLengthDifference {
  readonly setting: "storm-length";
  // Days.
  readonly from: number | null;
  readonly to: number | null;
  readonly direction: FloodDirection;
}

export interface FloodLeveeSet {
  readonly count: number;
  readonly positions: readonly FloodLeveePosition[];
}

export interface FloodLeveeDifference {
  readonly setting: "levees";
  readonly from: FloodLeveeSet;
  readonly to: FloodLeveeSet;
  readonly direction: null;
}

export type FloodDifference = FloodWordDifference | FloodStormLengthDifference | FloodLeveeDifference;

const sign = (d: number): FloodDirection => (d > 0 ? "more" : d < 0 ? "less" : null);

// The direction from `from` to `to` along an ordered list; null when either has no rank.
export function wordDirection(setting: FloodOrderedSetting, from: string | null, to: string | null): FloodDirection {
  const order: readonly string[] = FLOOD_SETTING_ORDER[setting];
  const a = from === null ? -1 : order.indexOf(from);
  const b = to === null ? -1 : order.indexOf(to);
  return a < 0 || b < 0 ? null : sign(b - a);
}

export function daysDirection(from: number | null, to: number | null): FloodDirection {
  return from === null || to === null ? null : sign(to - from);
}

const leveeSet = (ls: readonly FloodLeveePosition[]): FloodLeveeSet => ({ count: ls.length, positions: ls });

function sameLevees(a: readonly FloodLeveePosition[], b: readonly FloodLeveePosition[]): boolean {
  const ka = new Set(a.map(leveeKey));
  const kb = new Set(b.map(leveeKey));
  return ka.size === kb.size && [...ka].every((k) => kb.has(k));
}

// The settings on which run `b` differs from run `a`, in FLOOD_SETTINGS order.
// Empty when the two runs' settings are the same.
export function floodDifferences(a: FloodRunSettings, b: FloodRunSettings): FloodDifference[] {
  const out: FloodDifference[] = [];
  for (const s of FLOOD_SETTINGS) {
    if (s === "levees") {
      if (!sameLevees(a.levees, b.levees)) out.push({ setting: s, from: leveeSet(a.levees), to: leveeSet(b.levees), direction: null });
    } else if (s === "storm-length") {
      const from = a[s];
      const to = b[s];
      if (from !== to) out.push({ setting: s, from, to, direction: daysDirection(from, to) });
    } else {
      const from = a[s];
      const to = b[s];
      if (from !== to) out.push({ setting: s, from, to, direction: wordDirection(s, from, to) });
    }
  }
  return out;
}
