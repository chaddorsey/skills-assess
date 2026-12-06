import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FLOOD_PAGE_IDS, type EvidenceEntry, type StreamEvent, type StudentEventEntry } from "@hazbot/contracts";
import { createFloodTriggerReader } from "../../../engine/external/flood-triggers";
import { parseExport } from "../../../evidence/export";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import type { EvidenceStore } from "../../../evidence/store";
import { deriveFloodFacts } from "../facts/fold";
import { createFloodRunTracker } from "../run-lifecycle";

// Plan 015, unit B0: verification of the log-to-record converter (tools/flood-data/b0-convert.mjs) over REAL
// student records. Method and results: docs/analysis/flood-data/B0-converter.md.
//
// Gated, as unit E9's replay (engine/replay/replay.test.ts): runs only when HAZBOT_FLOOD_DATA names the data root
//   HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run src/sims/flooding-model/data-replay/b0-records.test.ts
// Otherwise it reports itself skipped and reads and writes nothing.
//
// PRIVACY: the records are pseudonymous student data and are read in place. This test prints nothing per student
// and writes ONE file, of aggregates, on the data side (<root>/analysis/b0-out/b0-harness.json). The repository
// gets numbers only by a person copying them, with counts of 1 to 4 written "fewer than 5".
//
// It checks, for a seeded sample of 20 records and then for every record:
//  (a) the record loads through parseExport without refusal (refusals counted by reason);
//  (b) the record equals, byte for byte, the record the app's own createRecord writes for the same stream (each
//      session entry a page load over the entries so far, each rung entry a setRung, each student-event an
//      appendStreamEvent), so the converter writes what our page would;
//  (c) the run counts flood's lifecycle derives (deriveFloodFacts per page; the lifecycle's own `started`
//      transitions) equal the independent SQL counts (tools/flood-data/b0-runcounts.sql), per student and page.
// And it measures what the readers see and miss on real sessions (the natural-end finding).

const ROOT = process.env.HAZBOT_FLOOD_DATA;
const SEED = "015-B0-sample-v1";

type Row = Record<string, string>;
const csv = (text: string): Row[] => {
  const [head, ...lines] = text.trim().split("\n");
  const cols = head!.split(",");
  return lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [cols[i]!, v])));
};

const quart = (xs: readonly number[]): { n: number; q1: number | null; median: number | null; q3: number | null } => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number): number | null => {
    if (s.length === 0) return null;
    const i = (s.length - 1) * p;
    const lo = Math.floor(i);
    const hi = Math.ceil(i);
    return Math.round((s[lo]! + (s[hi]! - s[lo]!) * (i - lo)) * 1000) / 1000;
  };
  return { n: s.length, q1: q(0.25), median: q(0.5), q3: q(0.75) };
};

// The record our page would write for the stream the converted record holds.
function rebuild(entries: readonly EvidenceEntry[]): EvidenceEntry[] {
  let at = 0;
  const now = () => at;
  let rec: EvidenceRecord | null = null;
  let prior: EvidenceEntry[] = [];
  for (const e of entries) {
    at = e.at;
    if (e.kind === "session") {
      prior = rec ? [...rec.entries()] : prior;
      const loaded = prior;
      const store: EvidenceStore = { persisted: true, sim: "flooding-model", load: () => loaded, append: () => {} };
      rec = createRecord({ store, now, sessionId: e.sessionId, runLifecycle: { create: createFloodRunTracker } });
    } else if (e.kind === "rung") rec!.setRung(e.enteredRung);
    else if (e.kind === "student-event") {
      const se: StudentEventEntry = e;
      const ev = (Object.hasOwn(se, "data") ? { name: se.name, data: se.data, at: se.at } : { name: se.name, at: se.at }) as StreamEvent;
      rec!.appendStreamEvent(ev);
    }
    // `abandoned` entries are the record's own; the rebuild must produce them itself.
  }
  return rec ? [...rec.entries()] : [];
}

const outcomeOf = (e: StudentEventEntry | undefined): Record<string, unknown> | null => {
  const o = (e?.data as { outcome?: unknown } | undefined)?.outcome;
  return typeof o === "object" && o !== null ? (o as Record<string, unknown>) : null;
};
const numOf = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

interface PageAgg {
  rawStarts: number;
  rawNatural: number;
  lifecycleStarts: number;
  completed: number;
  abandoned: number;
  openAtEndOfRecord: number;
  studentsAnyEvent: number;
  studentsStarted: number;
  studentsCompleted: number;
  studentsStartedNoneCompleted: number;
  visits: number;
  triggerRunStarted: number;
  triggerRunEnded: number;
  startsSwallowedAcrossVisitOpen: number;
  startsSwallowedAcrossVisitFinished: number;
  completedWithStartInEarlierVisit: number;
  abandonedEndedBy: Record<string, number>;
  abandonedWallSeconds: number[];
  abandonedModelDays: number[];
  abandonedModelDaysSource: Record<string, number>;
  abandonedFloodedAtCut: number;
  abandonedWithOutcome: number;
  leftOpenAtVisitEnd: number;
  leftOpenWallSeconds: number[];
  leftOpenLastStopModelDays: number[];
  startsWithoutData: number;
  eventsBefore20260501: number;
}
const emptyAgg = (): PageAgg => ({
  rawStarts: 0, rawNatural: 0, lifecycleStarts: 0, completed: 0, abandoned: 0, openAtEndOfRecord: 0,
  studentsAnyEvent: 0, studentsStarted: 0, studentsCompleted: 0, studentsStartedNoneCompleted: 0, visits: 0,
  triggerRunStarted: 0, triggerRunEnded: 0, startsSwallowedAcrossVisitOpen: 0, startsSwallowedAcrossVisitFinished: 0,
  completedWithStartInEarlierVisit: 0, abandonedEndedBy: {}, abandonedWallSeconds: [], abandonedModelDays: [],
  abandonedModelDaysSource: {}, abandonedFloodedAtCut: 0, abandonedWithOutcome: 0, leftOpenAtVisitEnd: 0,
  leftOpenWallSeconds: [], leftOpenLastStopModelDays: [], startsWithoutData: 0, eventsBefore20260501: 0,
});
const bump = (o: Record<string, number>, k: string) => (o[k] = (o[k] ?? 0) + 1);
const CUT = Date.UTC(2026, 4, 1);

describe.skipIf(!ROOT)("B0: converted flood records (HAZBOT_FLOOD_DATA)", () => {
  it("parse, equal the app's own record, and give the SQL run counts; writes aggregates only", () => {
    const recDir = path.join(ROOT!, "analysis", "records");
    const keys = csv(readFileSync(path.join(recDir, "key.csv"), "utf8"));
    const sidOf = new Map(keys.map((k) => [k.opaque!, k.student_id!]));
    const sql = new Map<string, Row>();
    for (const r of csv(readFileSync(path.join(ROOT!, "analysis", "b0-out", "sql-runcounts.csv"), "utf8"))) sql.set(`${r.student_id} ${r.page_id}`, r);

    const texts = new Map(keys.map((k) => [k.opaque!, readFileSync(path.join(recDir, k.opaque!, "record.jsonl"), "utf8")]));
    const nonEmpty = keys.map((k) => k.opaque!).filter((o) => texts.get(o)!.trim() !== "");
    const hash = (o: string) => createHash("sha256").update(`${SEED}:${o}`).digest("hex");
    const sample = [...nonEmpty].sort((a, b) => (hash(a) < hash(b) ? -1 : 1)).slice(0, 20);

    const check = (opaques: readonly string[]) => {
      const refusals: Record<string, number> = {};
      let parsed = 0;
      let sameBytes = 0;
      const diffs: Record<string, number> = {};
      const diffStudentPages: Record<string, number> = {};
      let studentPagesCompared = 0;
      let sqlRowsMatched = 0;
      const entriesOf = new Map<string, EvidenceEntry[]>();
      for (const o of opaques) {
        let entries: EvidenceEntry[];
        try {
          entries = parseExport(texts.get(o)!).entries;
          parsed++;
        } catch (err) {
          bump(refusals, String((err as Error).message).replace(/^line \d+: /, ""));
          continue;
        }
        entriesOf.set(o, entries);
        const again = rebuild(entries);
        if (JSON.stringify(again) === JSON.stringify(entries)) sameBytes++;
        // (c) run counts per page against SQL.
        const sid = sidOf.get(o)!;
        for (const page of FLOOD_PAGE_IDS) {
          const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
          const s = sql.get(`${sid} ${page}`);
          if (events.length === 0 && !s) continue;
          studentPagesCompared++;
          const f = deriveFloodFacts(entries, page);
          const tr = createFloodRunTracker();
          let lifecycleStarts = 0;
          for (const e of events) if (tr.observe(e.name, e.data, e.seq).kind === "started") lifecycleStarts++;
          const mine = {
            raw_starts: events.filter((e) => e.name === "SimulationStarted").length,
            raw_natural_ends: events.filter((e) => e.name === "SimulationEnded" && (e.data as { reason?: unknown })?.reason === "ByItself").length,
            new_runs: lifecycleStarts,
            completed: f.runs.length,
            abandoned: f.abandoned.length,
          };
          let ok = true;
          for (const [k, v] of Object.entries(mine)) {
            const want = s ? Number(s[k]) : 0;
            if (v !== want) {
              ok = false;
              bump(diffs, k);
            }
          }
          if (ok) sqlRowsMatched++;
          else bump(diffStudentPages, page);
        }
      }
      return { records: opaques.length, parsed, refusals, sameBytesAsCreateRecord: sameBytes, studentPagesCompared, sqlRowsMatched, diffsByCount: diffs, diffStudentPages, entriesOf };
    };

    const sampleResult = check(sample);
    const all = check(nonEmpty);

    // ---- What the readers see and miss, per page (whole cohort).
    const pages: Record<string, PageAgg> = Object.fromEntries(FLOOD_PAGE_IDS.map((p) => [p, emptyAgg()]));
    for (const entries of all.entriesOf.values()) {
      const bySeq = new Map(entries.map((e) => [e.seq, e]));
      // Visit of each entry: the index of the latest rung entry.
      const visitOf = new Map<number, number>();
      let v = 0;
      for (const e of entries) {
        if (e.kind === "rung") v++;
        visitOf.set(e.seq, v);
      }
      // Triggers over the whole record, as a page visit sees them.
      const reader = createFloodTriggerReader();
      for (const e of entries) {
        const t = reader.read(e);
        if (e.rung && pages[e.rung]) {
          if (t === "run-started") pages[e.rung]!.triggerRunStarted++;
          if (t === "run-ended") pages[e.rung]!.triggerRunEnded++;
        }
      }
      for (const page of FLOOD_PAGE_IDS) {
        const a = pages[page]!;
        const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
        if (events.length === 0) continue;
        a.studentsAnyEvent++;
        a.visits += entries.filter((e) => e.kind === "rung" && e.enteredRung === page).length;
        a.eventsBefore20260501 += events.filter((e) => e.at < CUT).length;
        const starts = events.filter((e) => e.name === "SimulationStarted");
        a.rawStarts += starts.length;
        a.startsWithoutData += starts.filter((e) => !("data" in e)).length;
        a.rawNatural += events.filter((e) => e.name === "SimulationEnded" && (e.data as { reason?: unknown })?.reason === "ByItself").length;
        const f = deriveFloodFacts(entries, page);
        // Whole-page lifecycle (the fold's) against one tracker per visit (the triggers').
        const whole = createFloodRunTracker();
        let visitTr = createFloodRunTracker();
        let curVisit = -1;
        let finishedWhole = false;
        let lifecycleStarts = 0;
        const runStartSeqs: number[] = [];
        for (const e of events) {
          const vis = visitOf.get(e.seq)!;
          if (vis !== curVisit) {
            // A visit ends: a run still open in it is left behind (the frame reloads; no event says so).
            const open = visitTr.openSeq;
            if (curVisit !== -1 && open !== null) {
              a.leftOpenAtVisitEnd++;
              const prevEvents = events.filter((x) => visitOf.get(x.seq) === curVisit && x.seq >= open);
              const last = prevEvents[prevEvents.length - 1]!;
              a.leftOpenWallSeconds.push((last.at - bySeq.get(open)!.at) / 1000);
              const stop = [...prevEvents].reverse().find((x) => x.name === "SimulationStopped");
              const d = numOf(outcomeOf(stop)?.timeInDays);
              if (d !== null) a.leftOpenLastStopModelDays.push(d);
            }
            visitTr = createFloodRunTracker();
            curVisit = vis;
          }
          const wholeOpen = whole.openSeq;
          const tw = whole.observe(e.name, e.data, e.seq);
          const tv = visitTr.observe(e.name, e.data, e.seq);
          if (tw.kind === "started") {
            lifecycleStarts++;
            runStartSeqs.push(e.seq);
          }
          if (tv.kind === "started" && tw.kind !== "started") {
            if (wholeOpen !== null) a.startsSwallowedAcrossVisitOpen++;
            else if (finishedWhole) a.startsSwallowedAcrossVisitFinished++;
          }
          if (tw.kind === "completed" && visitOf.get(tw.startedSeq) !== vis) a.completedWithStartInEarlierVisit++;
          if (e.name === "SimulationEnded") finishedWhole = (e.data as { reason?: unknown })?.reason === "ByItself";
          else if (e.name === "SimulationRestarted" || e.name === "SimulationReloaded" || e.name === "TopBarReloadButtonClicked") finishedWhole = false;
        }
        if (visitTr.openSeq !== null) {
          a.leftOpenAtVisitEnd++;
          const open = visitTr.openSeq;
          const prevEvents = events.filter((x) => visitOf.get(x.seq) === curVisit && x.seq >= open);
          a.leftOpenWallSeconds.push((prevEvents[prevEvents.length - 1]!.at - bySeq.get(open)!.at) / 1000);
          const stop = [...prevEvents].reverse().find((x) => x.name === "SimulationStopped");
          const d = numOf(outcomeOf(stop)?.timeInDays);
          if (d !== null) a.leftOpenLastStopModelDays.push(d);
        }
        a.lifecycleStarts += lifecycleStarts;
        a.completed += f.runs.length;
        a.abandoned += f.abandoned.length;
        if (f.inProgress) a.openAtEndOfRecord++;
        if (lifecycleStarts > 0) a.studentsStarted++;
        if (f.runs.length > 0) a.studentsCompleted++;
        if (lifecycleStarts > 0 && f.runs.length === 0) a.studentsStartedNoneCompleted++;
        for (const ab of f.abandoned) {
          bump(a.abandonedEndedBy, ab.endedBy);
          const end = bySeq.get(ab.endedSeq) as StudentEventEntry;
          const start = bySeq.get(ab.startedSeq)!;
          a.abandonedWallSeconds.push((end.at - start.at) / 1000);
          let o = end.name === "SimulationEnded" ? outcomeOf(end) : null;
          let src = o ? "ended-outcome" : "none";
          if (!o) {
            const stop = [...events].reverse().find((x) => x.seq > ab.startedSeq && x.seq < ab.endedSeq && x.name === "SimulationStopped");
            o = outcomeOf(stop);
            if (o) src = "last-stopped-outcome";
          }
          bump(a.abandonedModelDaysSource, src);
          const d = numOf(o?.timeInDays);
          if (o) a.abandonedWithOutcome++;
          if (d !== null) a.abandonedModelDays.push(d);
          if ((numOf(o?.floodAreaAcres) ?? 0) > 0) a.abandonedFloodedAtCut++;
        }
      }
    }

    const summary = Object.fromEntries(
      Object.entries(pages).map(([p, a]) => [
        p,
        {
          ...a,
          abandonedWallSeconds: quart(a.abandonedWallSeconds),
          abandonedModelDays: quart(a.abandonedModelDays),
          leftOpenWallSeconds: quart(a.leftOpenWallSeconds),
          leftOpenLastStopModelDays: quart(a.leftOpenLastStopModelDays),
        },
      ]),
    );
    const pooled = {
      abandonedWallSeconds: quart(Object.values(pages).flatMap((a) => a.abandonedWallSeconds)),
      abandonedModelDays: quart(Object.values(pages).flatMap((a) => a.abandonedModelDays)),
      leftOpenWallSeconds: quart(Object.values(pages).flatMap((a) => a.leftOpenWallSeconds)),
    };
    // Rain strength check, mid-run: every SimulationStopped or non-natural SimulationEnded with an outcome, while a
    // run is open whose Start had settings and no levees, on a page where no levee was placed during it: key = page,
    // period, rain, storm days, water level, simulated hour; value = gauge 3's river depth then (metres, 4 places).
    const midDepths: Record<string, Record<string, number>> = {};
    for (const entries of all.entriesOf.values()) {
      for (const page of FLOOD_PAGE_IDS) {
        const tr = createFloodRunTracker();
        let start: StudentEventEntry | null = null;
        let leveeSince = false;
        for (const e of entries) {
          if (e.kind !== "student-event" || e.rung !== page) continue;
          const t = tr.observe(e.name, e.data, e.seq);
          if (t.kind === "started") {
            start = e;
            leveeSince = false;
          }
          if (e.name === "LeveeAdded") leveeSince = true;
          const open = tr.openSeq !== null || t.kind === "abandoned";
          if (!open || start === null || !("data" in start)) continue;
          if (e.name !== "SimulationStopped" && !(e.name === "SimulationEnded" && t.kind === "abandoned")) continue;
          const d = start.data as { rainIntensity?: unknown; stormDuration?: unknown; startingWaterLevel?: unknown; activeTimePeriod?: unknown; levees?: unknown[] };
          if ((d.levees?.length ?? 0) > 0 || leveeSince) continue;
          const o = outcomeOf(e);
          const h = numOf(o?.timeInHours);
          const g = (o?.finalGaugeReadings as { gaugeIndex?: number; riverDepth?: number }[] | undefined)?.find((x) => x.gaugeIndex === 2)?.riverDepth;
          if (h === null || typeof g !== "number" || h === 0) continue;
          const k = `${String(d.activeTimePeriod)} ${String(d.rainIntensity)} ${String(d.stormDuration)} ${String(d.startingWaterLevel)} h${h} ${page}`;
          midDepths[k] ??= {};
          bump(midDepths[k]!, g.toFixed(4));
        }
      }
    }
    // Rain strength check (orchestrator's addition after A1): each completed, levee-free run's settings and its
    // three gauges' river depths at the end (metres, 4 places), counted per page. Same map and settings with
    // different depths means a different rain strength (or model) was in force.
    const endDepths: Record<string, Record<string, number>> = {};
    for (const entries of all.entriesOf.values()) {
      for (const page of FLOOD_PAGE_IDS) {
        for (const r of deriveFloodFacts(entries, page).runs) {
          if (r.settings.levees.length > 0) continue;
          const k = `${page} ${r.settings["time-period"]} ${r.settings["rain-amount"]} ${r.settings["storm-length"]} ${r.settings["starting-water-level"]}`;
          const v = r.outcome.gauges.map((g) => (g.riverDepthAtEnd === null ? "?" : g.riverDepthAtEnd.toFixed(4))).join("/");
          endDepths[k] ??= {};
          bump(endDepths[k]!, v);
        }
      }
    }
    // Students (whole record) with a lifecycle run started somewhere and none completed anywhere.
    let anyStartedNoneCompleted = 0;
    let anyStarted = 0;
    for (const entries of all.entriesOf.values()) {
      let st = 0;
      let co = 0;
      for (const page of FLOOD_PAGE_IDS) {
        const f = deriveFloodFacts(entries, page);
        co += f.runs.length;
        st += f.runs.length + f.abandoned.length + (f.inProgress ? 1 : 0);
      }
      if (st > 0) anyStarted++;
      if (st > 0 && co === 0) anyStartedNoneCompleted++;
    }

    const strip = ({ entriesOf: _e, ...r }: ReturnType<typeof check>) => r;
    const out = { unit: "015-B0", seed: SEED, sample: strip(sampleResult), all: strip(all), pages: summary, pooled, students: { anyStarted, anyStartedNoneCompleted }, endDepths, midDepths };
    const text = JSON.stringify(out, null, 2) + "\n";
    expect(text).not.toMatch(/"opaque"|\b\d{7}\b/);
    writeFileSync(path.join(ROOT!, "analysis", "b0-out", "b0-harness.json"), text);

    expect(sampleResult.records).toBe(20);
    expect(sampleResult.parsed).toBe(20);
    console.log(`[b0] sample parsed ${sampleResult.parsed}/20; all parsed ${all.parsed}/${all.records}; same bytes as createRecord ${all.sameBytesAsCreateRecord}; SQL rows matched ${all.sqlRowsMatched}/${all.studentPagesCompared}`);
  }, 600_000);
});

describe.skipIf(!!ROOT)("B0: converted flood records", () => {
  it("is skipped: HAZBOT_FLOOD_DATA is not set", () => {
    console.log("[b0] skipped: set HAZBOT_FLOOD_DATA to the flood data root to run it");
  });
});
