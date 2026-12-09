// Plan 020, unit RN1 (docs/completion/020-RN1.md): flood's rich run card face (evidence/run-card-face.ts), carried by
// flood's saved-runs member as `card.face` (./run-record.ts). Pure, except `liveRead`, which reads the live frame's
// datasets through the bridge's reach-in (the same read as plan 018 F2's live reads; nothing pressed, set or called).
//
// The graphs come from the record: the run's `time-course` entry (plan 011 F7 at a natural end; plan 018 F2 at a pause
// or a cut, with tiers=1), tied to the entry that ended the run (`endSeq`), or for a moment to its pause; for a run
// still open, its latest pause's entry. No new logging. No entry: the graph is drawn with its axes and no line.
//
// The FIXED axes (the owner: "Graph thumbnails should all be shown with their full y axis visible so they are
// comparable to each other across cards"): the simulation's OWN graphs' fixed y ranges, read from the built simulation
// (apps/activity/public/sim/flooding-model/assets/index.229dc2b7a9203e61ee7a.js; upstream flooding-model 083868b,
// upstream.lock.json; docs/sims/flooding-model/INVENTORY.md section 5, "Graph tab" and "Gauge tab"):
//  - flood area: `flood-area-graph.tsx` draws `maxY: 3400` acres, on every preset;
//  - gauges: `gauge-reading-graph.tsx` draws `maxY` 34, 34, 40 feet for gauges 1, 2, 3 (`d={0:34,1:34,2:40}`), with its
//    flood-stage line at 13.6, 15 and 28 feet in #FF9900, #AF27FF, #FF1B00 (`p`), on every preset.
//  - x: 0 to 14 days (the simulation's graphs start at 0..14 days), or the run's own length when longer.
// Rejected: the presets' cross-section `maxFloodDepth` 9 / 8.5 / 12.4 m and `maxRiverDepth` 4 / 4 / 8 m. They are depths
// in metres for the cross-section drawing (`(t.maxFloodDepth - t.maxRiverDepth)` scales its water states), not the
// river-stage graph's range; in feet 9 m is 29.5 ft, which would put the thumbnail on a different axis from the
// simulation's own gauge graph (34 ft) beside it. A value above the top is drawn at the top (counted as `data-clipped`).
import { FLOOD_SETTING_ORDER, FLOOD_STORM_LENGTHS, type EvidenceEntry, type TimeCourseEntry } from "@hazbot/contracts";
import type { ReachIn } from "@hazbot/sim-host";
import { readFloodTimeCourseSince } from "@hazbot/sim-host/sims/flooding-model";
import type { RunCardFace, RunCardFaceFacts, RunCardFaceInput, RunCardGraph } from "../../evidence/run-card-face";
import { floodRunData } from "./run-data";
import { timeCourseFacts } from "./facts/time-course";

export const FLOOD_AREA_Y_MAX = 3400;
export const FLOOD_GAUGE_Y_MAX = [34, 34, 40] as const;
export const FLOOD_GAUGE_STAGE = [
  { value: 13.6, color: "#FF9900" },
  { value: 15, color: "#AF27FF" },
  { value: 28, color: "#FF1B00" },
] as const;
export const FLOOD_X_MAX_HOURS = 14 * 24;
const ticksOf = (yMax: number): number[] => [0, yMax / 2, yMax];

// The gauges the page shows (its `tabs` parameter; the simulation's default shows all three).
export function floodPageGauges(params: Readonly<Record<string, string>> | null): number[] {
  const tabs = params?.tabs;
  if (tabs === undefined) return [0, 1, 2];
  return [0, 1, 2].filter((g) => new RegExp(`\\bgauge${g + 1}\\b`).test(tabs));
}

// Whether the page lets the student place levees (its `maxLevees`; the past map has none: INVENTORY "Presets").
export function floodPageLevees(params: Readonly<Record<string, string>> | null): boolean {
  const m = params?.maxLevees;
  if (m !== undefined) return Number(m) > 0;
  return params?.preset !== "past";
}

const isSeries = (e: EvidenceEntry): e is TimeCourseEntry & { readonly readAt?: string } => e.kind === "time-course" && (e as { sim?: string }).sim !== "lab";

// The item's series entry: tied to the run's end (or the moment's pause); for a run still open, or ended with no
// series tied to its end, its latest pause's.
export function floodSeriesEntry(entries: readonly EvidenceEntry[], input: Pick<RunCardFaceInput, "saved" | "endSeq">): TimeCourseEntry | null {
  const { saved, endSeq } = input;
  const tie = saved.itemKind === "moment" ? saved.pausedSeq : endSeq;
  if (tie !== null) {
    const tied = entries.find((e): e is TimeCourseEntry => isSeries(e) && e.endedSeq === tie) ?? null;
    // A moment has only its pause's; a run whose end has none (a cut with no kept series) falls back to its last pause's.
    if (tied || saved.itemKind === "moment") return tied;
  }
  const nextStart = entries.find((e) => e.kind === "student-event" && e.name === "SimulationStarted" && e.seq > saved.startedSeq)?.seq ?? Infinity;
  let last: TimeCourseEntry | null = null;
  for (const e of entries) if (isSeries(e) && e.readAt === "pause" && e.endedSeq > saved.startedSeq && e.endedSeq < nextStart) last = e;
  return last;
}

const orderOf = (list: readonly string[], v: string | null): number | null => (v === null ? null : list.indexOf(v) >= 0 ? list.indexOf(v) : null);
const vword = (v: string): string => `W-NB-rc-v-${v.replace(/ /g, "-")}`;
const stormWordOf = (days: number | null): string | null => FLOOD_STORM_LENGTHS.find((s) => s.days === days)?.word ?? null;

export const FLOOD_FACE_WORD_IDS = [
  "W-NB-rc-graph-area",
  "W-NB-rc-graph-gauge",
  "W-NB-rc-unit-acres",
  "W-NB-rc-unit-feet",
  "W-NB-rc-rain",
  "W-NB-rc-storm",
  "W-NB-rc-water",
  "W-NB-rc-map",
  "W-NB-rc-levees",
  "W-NB-rc-sort-peak",
  "W-NB-rc-sort-days",
  ...["light", "medium", "heavy", "extreme", "short", "long", "very long", "low", "high", "past", "present", "future"].map(vword),
] as const;

export function floodFaceFacts(input: RunCardFaceInput): RunCardFaceFacts {
  const { entries, saved, pageParams, word } = input;
  const start = entries.find((e) => e.seq === saved.startedSeq);
  const setup = floodRunData.readSetup(start?.kind === "student-event" ? start.data : null);
  const course = floodSeriesEntry(entries, input);
  const points = course?.points ?? 0;
  const xMaxHours = Math.max(FLOOD_X_MAX_HOURS, (setup.simulationLength ?? 0) * 24, points - 1);
  const graphs: RunCardGraph[] = [
    { id: "area", label: word("W-NB-rc-graph-area"), unit: word("W-NB-rc-unit-acres"), yMax: FLOOD_AREA_Y_MAX, yTicks: ticksOf(FLOOD_AREA_Y_MAX), xMaxHours, series: course ? course.area : null, stage: null },
    ...floodPageGauges(pageParams).map((g) => ({
      id: `gauge${g + 1}`,
      label: `${word("W-NB-rc-graph-gauge")} ${g + 1}`,
      unit: word("W-NB-rc-unit-feet"),
      yMax: FLOOD_GAUGE_Y_MAX[g]!,
      yTicks: ticksOf(FLOOD_GAUGE_Y_MAX[g]!),
      xMaxHours,
      series: course ? (course.gauges[g] ?? null) : null,
      stage: FLOOD_GAUGE_STAGE[g]!,
    })),
  ];
  const storm = stormWordOf(setup.stormDuration);
  const chips: { id: string; text: string }[] = [];
  const chip = (id: string, label: string, value: string | null): void => {
    if (value !== null) chips.push({ id, text: `${word(label)}: ${value}` });
  };
  const known = (list: readonly string[], v: string | null): string | null => (v !== null && list.includes(v) ? word(vword(v)) : null);
  chip("rain", "W-NB-rc-rain", known(FLOOD_SETTING_ORDER["rain-amount"], setup.rainIntensity));
  chip("storm", "W-NB-rc-storm", storm ? word(vword(storm)) : null);
  chip("water", "W-NB-rc-water", known(FLOOD_SETTING_ORDER["starting-water-level"], setup.startingWaterLevel));
  chip("map", "W-NB-rc-map", known(FLOOD_SETTING_ORDER["time-period"], setup.activeTimePeriod));
  if (floodPageLevees(pageParams)) chip("levees", "W-NB-rc-levees", String(setup.levees.length));
  const tc = course ? timeCourseFacts(course) : null;
  return {
    graphs,
    chips,
    sort: {
      rain: orderOf(FLOOD_SETTING_ORDER["rain-amount"], setup.rainIntensity),
      storm: setup.stormDuration,
      water: orderOf(FLOOD_SETTING_ORDER["starting-water-level"], setup.startingWaterLevel),
      peak: tc?.peakAcres ?? null,
      days: tc ? tc.daysFlooded : null,
    },
    filter: {
      rain: setup.rainIntensity,
      storm,
      water: setup.startingWaterLevel,
      map: setup.activeTimePeriod,
    },
  };
}

const options = (values: readonly string[]) => values.map((v) => ({ value: v, wordId: vword(v) }));

export const floodRunCardFace: RunCardFace = {
  wordIds: FLOOD_FACE_WORD_IDS,
  facts: floodFaceFacts,
  sorts: [
    { id: "rain", wordId: "W-NB-rc-rain", dir: "asc" },
    { id: "storm", wordId: "W-NB-rc-storm", dir: "asc" },
    { id: "water", wordId: "W-NB-rc-water", dir: "asc" },
    { id: "peak", wordId: "W-NB-rc-sort-peak", dir: "desc" },
    { id: "days", wordId: "W-NB-rc-sort-days", dir: "desc" },
  ],
  filters: [
    { id: "rain", wordId: "W-NB-rc-rain", options: options(FLOOD_SETTING_ORDER["rain-amount"]) },
    { id: "storm", wordId: "W-NB-rc-storm", options: options(FLOOD_SETTING_ORDER["storm-length"]) },
    { id: "water", wordId: "W-NB-rc-water", options: options(FLOOD_SETTING_ORDER["starting-water-level"]) },
    { id: "map", wordId: "W-NB-rc-map", options: options(FLOOD_SETTING_ORDER["time-period"]) },
  ],
  // The flood area (acres) since `from`, read from the simulation's own dataset (plan 018 F2's incremental read).
  // The bridge's reach-in is imported on the first read, not with this module: the member is imported by modules that
  // run in node (the replay tests), and the bridge's index loads iframe-phone, which needs a window. Until it is there
  // a read returns null (no read; the next second's read reads from the same point).
  liveRead(frame) {
    let reach: ReachIn | null = null;
    let loading = false;
    return (from) => {
      if (reach === null) {
        if (!loading) {
          loading = true;
          void import("@hazbot/sim-host").then(
            (m) => {
              reach = m.createReachIn(frame);
            },
            () => undefined,
          );
        }
        return null;
      }
      const r = readFloodTimeCourseSince(reach, from);
      return r.ok ? { values: r.area } : null;
    };
  },
};
