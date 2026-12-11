// Plan 030 round 3 (the owner's R2-Q3, 2026-12-11, "yes"; docs/completion/030-R3.md Q3): flood's port for WHERE the
// intro runs nudge points (evidence/intro-sequence.ts introRunsPoint, family-neutral). Flood supplies, from data only:
//  - "flooded nothing": the closing run's own series (its `time-course` entry, whose `endedSeq` is the run's end or cut)
//    is never above FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres (1 acre, the threshold every flood reader uses); no
//    series: unknown (the nudge points at Start, as before);
//  - "the setting the page prescribes": FLOOD_PAGE_TABLE's `prescribed` for the page (contracts sims/flood-page-table.ts),
//    the same field the authoring check's IT13 reads (scripts/pedagogy-intro-triads.mjs floodPageRun), never a list of
//    pages written here; a storm length is compared as its word through FLOOD_STORM_LENGTHS (a run records days);
//  - the setting's anchor: its G14 affordance's anchor target (FLOOD_AFFORDANCES, `targets` of kind "anchor":
//    rain-amount -> rain-intensity, storm-length -> rain-duration, starting-water-level -> starting-water-level),
//    existing anchors only.
// Pure.
import { FLOOD_AFFORDANCES, FLOOD_PAGE_TABLE, FLOOD_STORM_LENGTHS, FLOOD_TIME_COURSE_FORMAT, type EvidenceEntry } from "@hazbot/contracts";
import { introRunsPoint, type IntroPrescribedSetting } from "../../../evidence/intro-sequence";
import { floodRunData } from "../run-data";

const FLOODED = FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres;

// true: the run's series never flooded; false: it did; null: no series for that run's end in the record.
export function floodRunFloodedNothing(entries: readonly EvidenceEntry[], endSeq: number): boolean | null {
  const tc = entries.find((e) => e.kind === "time-course" && (e as { sim?: string }).sim !== "lab" && (e as { endedSeq?: number }).endedSeq === endSeq) as
    | { readonly area?: readonly (number | null)[] }
    | undefined;
  if (tc === undefined || !Array.isArray(tc.area)) return null;
  return !tc.area.some((a) => a !== null && a > FLOODED);
}

export function floodPrescribed(page: string): readonly IntroPrescribedSetting[] {
  const row = FLOOD_PAGE_TABLE.find((r) => r.id === page);
  return row === undefined ? [] : row.prescribed.map((p) => ({ setting: p.setting, values: [...p.values] }));
}

// The run's own values, spelled as the page table spells them.
export function floodRunUsed(entries: readonly EvidenceEntry[], startedSeq: number): Record<string, string | null> {
  const start = entries.find((e) => e.seq === startedSeq);
  const data = start !== undefined && start.kind === "student-event" ? (start as { data?: unknown }).data : undefined;
  const s = floodRunData.readSetup(data);
  const storm = s.stormDuration === null ? null : (FLOOD_STORM_LENGTHS.find((l) => l.days === s.stormDuration)?.word ?? null);
  return { "rain-amount": s.rainIntensity, "storm-length": storm, "starting-water-level": s.startingWaterLevel };
}

export function floodSettingAnchor(setting: string): string | null {
  const a = FLOOD_AFFORDANCES.find((x) => x.id === setting && x.kind === "setting");
  const t = a?.targets.find((x) => x.kind === "anchor");
  return t === undefined ? null : t.id;
}

// The anchor R-intro-runs points at after the run that started at `startedSeq` and closed at `endSeq` on `page`.
export function floodIntroRunsPoint(entries: readonly EvidenceEntry[], page: string, startedSeq: number, endSeq: number, start: string): string {
  return introRunsPoint({
    showedNothing: floodRunFloodedNothing(entries, endSeq),
    prescribed: floodPrescribed(page),
    used: floodRunUsed(entries, startedSeq),
    anchorOf: floodSettingAnchor,
    start,
  });
}
