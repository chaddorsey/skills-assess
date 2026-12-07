// Flood's facts fold (plan 011, unit F3): `deriveFloodFacts(entries, page)`.
// Pure: the same entries give the same facts; no page, no clock, no
// randomness. Only entries stamped with `page` as their rung are read, as
// wildfire's fold reads only its rung's entries (engine/facts/index.ts).
//
// From the record alone it gives what the student ran (completed, abandoned and
// open runs, each with its settings), what varied between runs, coverage of the
// page's settings against its row of FLOOD_PAGE_TABLE, the displays the student
// consulted, and each run's outcome AS RECORDED (the state at the end; and,
// plan 011 unit F7, the run's time course where the record holds a
// `time-course` entry for it: see ./time-course.ts). It holds no rule about
// what the student should have done: see
// packages/contracts/src/sims/flood-facts.ts for the rules every field keeps.

import {
  FLOOD_FACTS_NOT_OBSERVABLE,
  FLOOD_PAGE_IDS,
  FLOOD_PAGE_TABLE,
  FLOOD_SETTING_ORDER,
  FLOOD_STORM_LENGTHS,
  FLOOD_TIME_COURSE_NOT_IN_RECORD,
  type EvidenceEntry,
  type FloodAbandonedRunFacts,
  type FloodAtPrescribed,
  type FloodComparisonFacts,
  type FloodCoverageFacts,
  type FloodFacts,
  type FloodOpenRunFacts,
  type FloodPageId,
  type FloodPageRow,
  type FloodPrescribed,
  type FloodPrescribedRunFacts,
  type FloodPrescribedSettingFacts,
  type FloodRunFacts,
  type FloodRunOutcomeFacts,
  type FloodSettingCoverage,
  type StudentEventEntry,
  type TimeCourseEntry,
} from "@hazbot/contracts";
import { deriveRunCores } from "../../../evidence/runs";
import { upgradeEntry } from "../../../evidence/upgrade";
import { floodRunLifecycle } from "../run-lifecycle";
import { floodRunData, type FloodOutcome } from "../run-data";
import { floodConsulted } from "./consulted";
import { floodDifferences } from "./difference";
import { FLOOD_SETTINGS, floodRunSettings, leveeKey } from "./settings";
import { floodThinkingFact } from "./thinking";
import { compareTimeCourses, timeCourseFacts } from "./time-course";

const TABLE: readonly FloodPageRow[] = FLOOD_PAGE_TABLE;

const isPageId = (p: string): p is FloodPageId => (FLOOD_PAGE_IDS as readonly string[]).includes(p);

const PICTURE_REASON =
  "The page compares a run with a picture the page shows; that picture is outside the record and none of its numbers is typed in (plan 011, decision D7).";

function outcomeFacts(o: FloodOutcome, timeCourse: FloodRunOutcomeFacts["timeCourse"]): FloodRunOutcomeFacts {
  return {
    endedAtDay: o.timeInDays,
    floodAreaAcresAtEnd: o.floodAreaAcresAtEnd,
    gauges: o.baselineGaugeReadings.map((g) => ({
      gaugeIndex: g.gaugeIndex,
      riverDepthAtStart: g.riverDepth,
      riverDepthAtEnd: o.finalGaugeReadings.find((f) => f.gaugeIndex === g.gaugeIndex)?.riverDepth ?? null,
    })),
    timeCourse,
  };
}

export function deriveFloodFacts(entries: readonly EvidenceEntry[], page: string): FloodFacts {
  // Plan 018, X1 Defect 1: every `session` entry too, whatever its rung: a load of the page starts every page's
  // simulation frame afresh, and flood's lifecycle reads it (run-lifecycle.ts, `observeSession`).
  const mine = entries.map(upgradeEntry).filter((e) => e.rung === page || e.kind === "session");
  const events = mine.filter((e): e is StudentEventEntry => e.kind === "student-event");
  const lifecycleEntries = mine.filter((e) => e.kind === "student-event" || e.kind === "session");
  // Plan 011, F7: each run's time-course entry, by the seq of its natural end
  // (the first one, should a record ever hold two). Plan 018, F2: a series
  // read at a pause or kept until a cut (`readAt`) is not a finished run's and
  // is read only by ./seen-enough.ts.
  const courses = new Map<number, TimeCourseEntry>();
  for (const e of mine) if (e.kind === "time-course" && e.sim !== "lab" && e.readAt === undefined && !courses.has(e.endedSeq)) courses.set(e.endedSeq, e);

  // ---- Completed runs (the generic derivation with flood's lifecycle).
  const runs: FloodRunFacts[] = [];
  for (const { core, start, end } of deriveRunCores(mine, floodRunLifecycle)) {
    const setup = floodRunData.readSetup(start.data);
    const outcome = floodRunData.readOutcome(end.data);
    const settings = floodRunSettings(setup, outcome);
    const atStart = new Set(setup.levees.map(leveeKey));
    const prev = runs[runs.length - 1];
    const differs = prev ? floodDifferences(prev.settings, settings) : null;
    const repeat = differs !== null && differs.length === 0;
    const course = courses.get(core.endedSeq);
    let timeCourse: FloodRunOutcomeFacts["timeCourse"] = FLOOD_TIME_COURSE_NOT_IN_RECORD;
    if (course !== undefined) {
      const own = timeCourseFacts(course);
      const before = prev?.outcome.timeCourse;
      timeCourse = { ...own, comparedWithPrevious: prev && before?.inRecord === true ? compareTimeCourses(prev.run, before, own) : null };
    }
    runs.push({
      run: runs.length + 1,
      startedSeq: core.startedSeq,
      endedSeq: core.endedSeq,
      settings,
      leveesAddedDuringRun: settings.levees.filter((l) => !atStart.has(leveeKey(l))),
      leveeEventSeqsDuringRun: events
        .filter((e) => (e.name === "LeveeAdded" || e.name === "LeveeRemoved") && e.actor === "student" && e.seq > core.startedSeq && e.seq < core.endedSeq)
        .map((e) => e.seq),
      differsFromPrevious: differs,
      repeatOfPrevious: repeat,
      identicalInARow: repeat && prev ? prev.identicalInARow + 1 : 1,
      outcome: outcomeFacts(outcome, timeCourse),
    });
  }

  // ---- Abandoned and open runs (flood's lifecycle, replayed over the page's events).
  const tracker = floodRunLifecycle.create();
  const starts = new Map<number, StudentEventEntry>();
  const abandoned: FloodAbandonedRunFacts[] = [];
  for (const e of lifecycleEntries) {
    if (e.kind === "session") {
      // Plan 018, GF1: a run left open at a load is abandoned there (run-lifecycle.ts); `endedBy` names the entry.
      const t = tracker.observeSession?.(e.seq);
      if (t?.kind === "abandoned") {
        abandoned.push({
          startedSeq: t.startedSeq,
          endedSeq: e.seq,
          endedBy: "session",
          settings: floodRunSettings(floodRunData.readSetup(starts.get(t.startedSeq)?.data), null),
        });
      }
      continue;
    }
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started") starts.set(t.startedSeq, e);
    else if (t.kind === "abandoned") {
      const reason = (e.data as { reason?: unknown } | null | undefined)?.reason;
      abandoned.push({
        startedSeq: t.startedSeq,
        endedSeq: e.seq,
        endedBy: e.name === "SimulationEnded" && typeof reason === "string" ? reason : e.name,
        settings: floodRunSettings(floodRunData.readSetup(starts.get(t.startedSeq)?.data), null),
      });
    }
  }
  const openSeq = tracker.openSeq;
  const inProgress: FloodOpenRunFacts | null =
    openSeq === null ? null : { startedSeq: openSeq, settings: floodRunSettings(floodRunData.readSetup(starts.get(openSeq)?.data), null) };

  const pageId = isPageId(page) ? page : null;
  const row = pageId === null ? null : (TABLE.find((r) => r.id === pageId) ?? null);

  return {
    sim: "flooding-model",
    page,
    pageId,
    runs,
    abandoned,
    inProgress,
    coverage: coverage(runs, row),
    consulted: floodConsulted(
      lifecycleEntries,
      runs.map((r) => [r.run, r.endedSeq] as const),
    ),
    thinking: floodThinkingFact(mine, page),
    notObservable: FLOOD_FACTS_NOT_OBSERVABLE,
  };
}

// ---- Coverage.

function coverage(runs: readonly FloodRunFacts[], row: FloodPageRow | null): FloodCoverageFacts {
  const targets = row?.targets ?? [];
  const settings: FloodSettingCoverage[] = FLOOD_SETTINGS.map((s): FloodSettingCoverage => {
    const isTarget = targets.includes(s);
    if (s === "levees") {
      return {
        setting: s,
        isTarget,
        countsUsed: [...new Set(runs.map((r) => r.settings.levees.length))].sort((a, b) => a - b),
        available: row?.leveesAvailable ?? null,
        max: row?.leveesMax ?? null,
      };
    }
    if (s === "storm-length") {
      const days = runs.map((r) => r.settings[s]).filter((d): d is number => d !== null);
      return {
        setting: s,
        isTarget,
        usedDays: [...new Set(days)].sort((a, b) => a - b),
        offered: row === null ? null : row.offered[s].map((word) => ({ word, days: FLOOD_STORM_LENGTHS.find((l) => l.word === word)?.days ?? null })),
      };
    }
    const order: readonly string[] = FLOOD_SETTING_ORDER[s];
    const used = new Set(runs.map((r) => r.settings[s]).filter((v): v is string => v !== null));
    return {
      setting: s,
      isTarget,
      used: [...order.filter((v) => used.has(v)), ...[...used].filter((v) => !order.includes(v)).sort()],
      offered: row === null ? null : [...row.offered[s]],
    };
  });

  const oneSettingChanged = runs.flatMap((r) => (r.differsFromPrevious?.length === 1 ? [{ run: r.run, change: r.differsFromPrevious[0]! }] : []));
  const severalSettingsChanged = runs.flatMap((r) =>
    r.differsFromPrevious !== null && r.differsFromPrevious.length >= 2 ? [{ run: r.run, settings: r.differsFromPrevious.map((d) => d.setting) }] : [],
  );

  let prescribed: FloodCoverageFacts["prescribed"] = null;
  if (row !== null) {
    const pr = row.prescribed;
    const perRun: FloodPrescribedRunFacts[] = runs.map((r) => {
      const bySetting = pr.map((p) => prescribedSetting(p, r));
      const ats = bySetting.map((b) => b.at);
      const at: FloodAtPrescribed = ats.includes(false) ? false : ats.includes("unknown") ? "unknown" : true;
      return { run: r.run, at, bySetting };
    });
    prescribed = {
      settings: pr.map((p) => p.setting),
      runs: perRun,
      runsAt: perRun.filter((p) => p.at === true).map((p) => p.run),
      runsUnknown: perRun.filter((p) => p.at === "unknown").map((p) => p.run),
    };
  }

  const comparison: FloodComparisonFacts | null =
    row === null ? null : row.comparesWith === "runs" ? { with: "runs" } : { with: "a-given-picture", inRecord: false, reason: PICTURE_REASON };

  return { pageInTable: row !== null, targets: [...targets], settings, oneSettingChanged, severalSettingsChanged, prescribed, comparison };
}

// D5: whether one run had one prescribed setting's value, as a fact.
//  - word settings: the run's word is one of the page's words (each value the
//    page names is checked on its own; a page naming two experiments, a5p2, is
//    not checked for which pair of values went together);
//  - storm length: the run's days equal the days of a named word; when they do
//    not, and a named word's days are not established (null), "unknown";
//  - levees with a count (a5p5): the number of levees in D3's set equals it.
function prescribedSetting(p: FloodPrescribed, r: FloodRunFacts): FloodPrescribedSettingFacts {
  const base = { setting: p.setting, prescribedValues: [...p.values] };
  if (p.setting === "levees") {
    const ran = r.settings.levees.length;
    const at: FloodAtPrescribed = p.leveeCount === undefined ? "unknown" : ran === p.leveeCount;
    return { ...base, ...(p.leveeCount === undefined ? {} : { prescribedLeveeCount: p.leveeCount }), ran, at };
  }
  if (p.setting === "storm-length") {
    const days = p.days ?? p.values.map(() => null);
    const ran = r.settings[p.setting];
    let at: FloodAtPrescribed;
    if (ran !== null && days.includes(ran)) at = true;
    else if (ran === null || days.includes(null)) at = "unknown";
    else at = false;
    return { ...base, prescribedDays: [...days], ran, at };
  }
  const ran = r.settings[p.setting];
  return { ...base, ran, at: ran === null ? "unknown" : p.values.includes(ran) };
}
