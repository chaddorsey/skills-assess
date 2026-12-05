import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FLOOD_PAGE_IDS, type EvidenceEntry, type FloodRunSettings, type StudentEventEntry } from "@hazbot/contracts";
import { parseExport } from "../../../evidence/export";
import { floodDifferences } from "../facts/difference";
import { deriveFloodFacts } from "../facts/fold";
import { floodRunSettings } from "../facts/settings";
import { floodRunData } from "../run-data";
import { createFloodRunTracker } from "../run-lifecycle";

// Plan 015, unit B2: interaction features per student and Flood Explorer placement, from the converted records (unit
// B0) and our flood facts (the fold, its settings and differences). Definitions, distributions and the interaction
// types: docs/analysis/flood-data/B2-interactions.md; the types and the clustering check: tools/flood-data/b2-types.py.
//
// Gated like B0's and B1's harnesses: runs only when HAZBOT_FLOOD_DATA names the data root
//   HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/b2-features.test.ts
// Otherwise it reports itself skipped and reads and writes nothing. It needs unit B1's outputs (b1-out/students.jsonl
// for each abandoned run's cut, b1-out/curves.json for the flooded-area curves), so B1's harness runs first.
//
// PRIVACY: writes ONE student-level file on the data side only, <root>/analysis/b2-out/features.csv (B0's opaque id,
// page, features). Nothing is printed per student.

const ROOT = process.env.HAZBOT_FLOOD_DATA;
const PAGES: readonly string[] = FLOOD_PAGE_IDS;
type Obj = Record<string, unknown>;
const numOf = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const outcomeOf = (e: StudentEventEntry | undefined): Obj | null => {
  const o = (e?.data as { outcome?: unknown } | undefined)?.outcome;
  return typeof o === "object" && o !== null ? (o as Obj) : null;
};
const SETTING_EVENTS = new Set(["RainIntensityUpdated", "StormDurationUpdated", "StartingWaterLevelUpdated"]);

interface Curve { key: string; peakHour: number; peakArea: number; bracketed: boolean; firstFloodHour: number | null }
interface CutRow { page: string; startedSeq: number; source: string; hours: number | null; phase: string; area: number | null; seen: Record<string, boolean>; pastFirstFlood: boolean | null }

// Did the runs started on the page follow the page's instruction? (A1 section 4; the page table's `prescribed`.)
// `runs` are the lifecycle's runs with their Start settings (levees: those in the Start payload).
type RunS = { s: FloodRunSettings; leveesAtStart: number };
const at = (r: RunS, rain: string, days: number, water: string) => r.s["rain-amount"] === rain && r.s["storm-length"] === days && r.s["starting-water-level"] === water;
function followed(page: string, runs: readonly RunS[]): boolean {
  switch (page) {
    case "a1p7":
      return runs.some((r) => at(r, "heavy", 3, "medium"));
    case "a2p1": {
      const med = runs.filter((r) => r.s["starting-water-level"] === "medium" && r.s["rain-amount"] !== null && r.s["storm-length"] !== null);
      const combos = new Set(med.map((r) => `${r.s["rain-amount"]}|${r.s["storm-length"]}`));
      return combos.size >= 2 && new Set(med.map((r) => r.s["rain-amount"])).size >= 2 && new Set(med.map((r) => r.s["storm-length"])).size >= 2;
    }
    case "a2p6":
      return ["low", "medium", "high"].every((w) => runs.some((r) => at(r, "heavy", 2, w)));
    case "a3p4":
    case "a5p4":
      return runs.some((r) => at(r, "heavy", 3, "high"));
    case "a4p5":
      return runs.some((r) => at(r, "heavy", 3, "high") && r.leveesAtStart > 0);
    case "a4p7":
      return runs.filter((r) => at(r, "heavy", 3, "medium") && r.leveesAtStart > 0).length >= 2;
    case "a5p2":
      return runs.some((r) => at(r, "heavy", 3, "high")) && runs.some((r) => at(r, "extreme", 4, "high"));
    case "a5p5":
      return runs.some((r) => at(r, "extreme", 3, "medium") && r.leveesAtStart === 10);
    default:
      return false;
  }
}

const COLUMNS = [
  "opaque", "page",
  "visits", "returns", "return_with_new_runs",
  "runs_started", "runs_completed", "runs_abandoned", "run_open_at_end", "open_run_paused_past_peak",
  "cut_no_outcome", "cut_before_first_flood", "cut_flooding_before_peak", "cut_past_peak", "cut_after_rain", "cut_flooded_at_cut",
  "pairs_consecutive", "pairs_repeat", "pairs_one", "pairs_several", "pairs_unknown",
  "varied_rain", "varied_storm", "varied_water", "varied_levees",
  "onefactor_pairs_all", "onefactor_pairs_L1", "onefactor_pairs_L2", "onefactor_pairs_L3",
  "runs_before_first_change", "setting_events", "distinct_setups",
  "graph_tab", "gauge_tab", "maps_tab", "map_layer", "slider",
  "display_before_run", "display_during_run", "display_after_run", "slider_during_run", "slider_after_run",
  "pauses", "pauses_with_outcome", "pauses_past_peak", "pauses_flooded", "resumes",
  "levees_added", "levees_removed", "levees_replaced", "runs_with_levee_at_start", "completed_with_levee",
  "wall_s", "to_first_run_s", "last_run_to_leave_s",
  "followed_started", "followed_completed",
] as const;

describe.skipIf(!ROOT)("B2: interaction features per student and placement (HAZBOT_FLOOD_DATA)", () => {
  it("writes features.csv on the data side only", () => {
    const recDir = path.join(ROOT!, "analysis", "records");
    const keyLines = readFileSync(path.join(recDir, "key.csv"), "utf8").trim().split("\n");
    const oi = keyLines[0]!.split(",").indexOf("opaque");
    const opaques = keyLines.slice(1).map((l) => l.split(",")[oi]!).sort();
    const b1 = new Map<string, { cuts: CutRow[] }>();
    for (const l of readFileSync(path.join(ROOT!, "analysis", "b1-out", "students.jsonl"), "utf8").trim().split("\n")) {
      const j = JSON.parse(l) as { opaque: string; cuts: CutRow[] };
      b1.set(j.opaque, { cuts: j.cuts });
    }
    const curves = new Map((JSON.parse(readFileSync(path.join(ROOT!, "analysis", "b1-out", "curves.json"), "utf8")) as Curve[]).map((c) => [c.key, c]));

    const rows: string[] = [COLUMNS.join(",")];
    for (const o of opaques) {
      const text = readFileSync(path.join(recDir, o, "record.jsonl"), "utf8");
      if (text.trim() === "") continue;
      const entries: EvidenceEntry[] = parseExport(text).entries;
      const cuts = b1.get(o)?.cuts ?? [];
      const visitOf = new Map<number, number>();
      let v = 0;
      for (const e of entries) {
        if (e.kind === "rung") v++;
        visitOf.set(e.seq, v);
      }
      for (const page of PAGES) {
        const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
        if (events.length === 0) continue;
        const f = deriveFloodFacts(entries, page);
        const F: Record<string, number | string> = { opaque: o, page };
        // Visits.
        const visits = [...new Set(events.map((e) => visitOf.get(e.seq)!))];
        F.visits = visits.length;
        F.returns = visits.length - 1;
        // Lifecycle walk.
        const tr = createFloodRunTracker();
        const runs: { startSeq: number; s: FloodRunSettings; leveesAtStart: number; visit: number; endSeq: number | null; how: string; completed: boolean; pausedPastPeak?: boolean }[] = [];
        let firstChangeSeq: number | null = null;
        let leveeRemovedPending = false;
        let replaced = 0;
        let pauses = 0, pausesOut = 0, pausesPeak = 0, pausesFlooded = 0, resumes = 0;
        let dispBefore = 0, dispDuring = 0, dispAfter = 0, sliderDuring = 0, sliderAfter = 0;
        let current: (typeof runs)[number] | null = null;
        for (const e of events) {
          const open = tr.openSeq !== null;
          const t = tr.observe(e.name, e.data, e.seq);
          if (t.kind === "started") {
            const setup = floodRunData.readSetup(e.data);
            current = { startSeq: e.seq, s: floodRunSettings(setup, null), leveesAtStart: setup.levees.length, visit: visitOf.get(e.seq)!, endSeq: null, how: "open", completed: false };
            runs.push(current);
            leveeRemovedPending = false;
          } else if (e.name === "SimulationStarted" && open) resumes++;
          if (t.kind === "completed" && current) [current.endSeq, current.how, current.completed] = [e.seq, "completed", true];
          if (t.kind === "abandoned" && current) [current.endSeq, current.how] = [e.seq, "abandoned"];
          if (SETTING_EVENTS.has(e.name) && firstChangeSeq === null) firstChangeSeq = e.seq;
          if (e.name === "LeveeRemoved") leveeRemovedPending = true;
          if (e.name === "LeveeAdded" && leveeRemovedPending) {
            replaced++;
            leveeRemovedPending = false;
          }
          if (e.name === "SimulationStopped" && open) {
            pauses++;
            const oc = outcomeOf(e);
            if (oc) {
              pausesOut++;
              const h = numOf(oc.timeInHours);
              const area = numOf(oc.floodAreaAcres) ?? 0;
              const st = current?.s;
              const c = st ? curves.get(`${page}|${st["rain-amount"]}|${st["storm-length"]}|${st["starting-water-level"]}`) : undefined;
              if (h !== null && c && c.peakArea > 1 && h >= c.peakHour) {
                pausesPeak++;
                if (current) current.pausedPastPeak = true;
              }
              if (area > 1) pausesFlooded++;
            }
          }
          const isDisplay = e.name === "SidePanelTabChanged" || e.name === "MapLayerChanged";
          const anyRunBefore = runs.length > 0;
          const runOpen = tr.openSeq !== null;
          if (isDisplay) {
            if (!anyRunBefore) dispBefore++;
            else if (runOpen) dispDuring++;
            else dispAfter++;
          }
          if (e.name === "TimeSliderChanged") {
            if (runOpen) sliderDuring++;
            else if (anyRunBefore) sliderAfter++;
          }
        }
        F.runs_started = runs.length;
        F.runs_completed = f.runs.length;
        F.runs_abandoned = f.abandoned.length;
        F.run_open_at_end = f.inProgress ? 1 : 0;
        F.open_run_paused_past_peak = f.inProgress && runs.length > 0 && runs[runs.length - 1]!.how === "open" && runs[runs.length - 1]!.pausedPastPeak ? 1 : 0;
        const myCuts = cuts.filter((c) => c.page === page);
        F.cut_no_outcome = myCuts.filter((c) => c.source === "none").length;
        F.cut_before_first_flood = myCuts.filter((c) => c.pastFirstFlood === false).length;
        F.cut_flooding_before_peak = myCuts.filter((c) => c.pastFirstFlood === true && !c.seen.A).length;
        F.cut_past_peak = myCuts.filter((c) => c.seen.A).length;
        F.cut_after_rain = myCuts.filter((c) => c.phase === "after-rain").length;
        F.cut_flooded_at_cut = myCuts.filter((c) => (c.area ?? 0) > 1).length;
        // Consecutive started runs: what changed (our facts' differences on the Start settings).
        let rep = 0, one = 0, sev = 0, unk = 0;
        const varied = new Set<string>();
        for (let i = 1; i < runs.length; i++) {
          const a = runs[i - 1]!.s;
          const b = runs[i]!.s;
          const known = (x: FloodRunSettings) => x["rain-amount"] !== null && x["storm-length"] !== null && x["starting-water-level"] !== null;
          if (!known(a) || !known(b)) {
            unk++;
            continue;
          }
          const d = floodDifferences(a, b);
          for (const x of d) varied.add(x.setting);
          if (d.length === 0) rep++;
          else if (d.length === 1) one++;
          else sev++;
        }
        F.pairs_consecutive = Math.max(0, runs.length - 1);
        F.pairs_repeat = rep;
        F.pairs_one = one;
        F.pairs_several = sev;
        F.pairs_unknown = unk;
        F.varied_rain = varied.has("rain-amount") ? 1 : 0;
        F.varied_storm = varied.has("storm-length") ? 1 : 0;
        F.varied_water = varied.has("starting-water-level") ? 1 : 0;
        F.varied_levees = varied.has("levees") ? 1 : 0;
        // One-factor pairs anywhere among a set of runs.
        const oneFactor = (set: readonly FloodRunSettings[]) => {
          let n = 0;
          for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) if (floodDifferences(set[i]!, set[j]!).length === 1) n++;
          return n;
        };
        const known = (x: FloodRunSettings) => x["rain-amount"] !== null && x["storm-length"] !== null && x["starting-water-level"] !== null;
        const cutBy = new Map(myCuts.map((c) => [c.startedSeq, c]));
        const completedSettings = f.runs.map((r) => r.settings);
        F.onefactor_pairs_all = oneFactor(runs.map((r) => r.s).filter(known));
        F.onefactor_pairs_L1 = oneFactor(completedSettings.filter(known));
        const withCuts = (pred: (c: CutRow) => boolean) => [
          ...completedSettings,
          ...runs.filter((r) => r.how === "abandoned" && cutBy.get(r.startSeq) && pred(cutBy.get(r.startSeq)!)).map((r) => r.s),
        ].filter(known);
        F.onefactor_pairs_L2 = oneFactor(withCuts((c) => c.source !== "none"));
        F.onefactor_pairs_L3 = oneFactor(withCuts((c) => c.seen.A === true));
        F.runs_before_first_change = firstChangeSeq === null ? runs.length : runs.filter((r) => r.startSeq < firstChangeSeq!).length;
        F.setting_events = events.filter((e) => SETTING_EVENTS.has(e.name)).length;
        F.distinct_setups = new Set(runs.filter((r) => known(r.s)).map((r) => JSON.stringify([r.s["rain-amount"], r.s["storm-length"], r.s["starting-water-level"], r.leveesAtStart > 0]))).size;
        const val = (e: StudentEventEntry) => (e.data as { value?: unknown } | undefined)?.value;
        F.graph_tab = events.filter((e) => e.name === "SidePanelTabChanged" && val(e) === "graph").length;
        F.gauge_tab = events.filter((e) => e.name === "SidePanelTabChanged" && typeof val(e) === "string" && /^gauge/.test(val(e) as string)).length;
        F.maps_tab = events.filter((e) => e.name === "SidePanelTabChanged" && val(e) === "maps").length;
        F.map_layer = events.filter((e) => e.name === "MapLayerChanged").length;
        F.slider = events.filter((e) => e.name === "TimeSliderChanged").length;
        F.display_before_run = dispBefore;
        F.display_during_run = dispDuring;
        F.display_after_run = dispAfter;
        F.slider_during_run = sliderDuring;
        F.slider_after_run = sliderAfter;
        F.pauses = pauses;
        F.pauses_with_outcome = pausesOut;
        F.pauses_past_peak = pausesPeak;
        F.pauses_flooded = pausesFlooded;
        F.resumes = resumes;
        F.levees_added = events.filter((e) => e.name === "LeveeAdded").length;
        F.levees_removed = events.filter((e) => e.name === "LeveeRemoved").length;
        F.levees_replaced = replaced;
        F.runs_with_levee_at_start = runs.filter((r) => r.leveesAtStart > 0).length;
        F.completed_with_levee = f.runs.filter((r) => r.settings.levees.length > 0).length;
        // Times (device clock, seconds).
        let wall = 0;
        for (const vv of visits) {
          const ev = events.filter((e) => visitOf.get(e.seq) === vv);
          wall += (ev[ev.length - 1]!.at - ev[0]!.at) / 1000;
        }
        F.wall_s = Math.round(wall);
        F.to_first_run_s = runs.length === 0 ? "" : Math.round((events.find((e) => e.seq === runs[0]!.startSeq)!.at - events.find((e) => visitOf.get(e.seq) === runs[0]!.visit)!.at) / 1000);
        if (runs.length === 0) F.last_run_to_leave_s = "";
        else {
          const last = runs[runs.length - 1]!;
          const endSeq = last.endSeq ?? last.startSeq;
          const endVisit = visitOf.get(endSeq)!;
          const ev = events.filter((e) => visitOf.get(e.seq) === endVisit);
          F.last_run_to_leave_s = Math.round((ev[ev.length - 1]!.at - events.find((e) => e.seq === endSeq)!.at) / 1000);
        }
        F.return_with_new_runs = visits.slice(1).some((vv) => runs.some((r) => r.visit === vv)) ? 1 : 0;
        F.followed_started = followed(page, runs) ? 1 : 0;
        const completedRunsS: RunS[] = f.runs.map((r) => ({ s: r.settings, leveesAtStart: runs.find((x) => x.startSeq === r.startedSeq)?.leveesAtStart ?? 0 }));
        F.followed_completed = followed(page, completedRunsS) ? 1 : 0;
        rows.push(COLUMNS.map((k) => String(F[k] ?? "")).join(","));
      }
    }
    const out = rows.join("\n") + "\n";
    mkdirSync(path.join(ROOT!, "analysis", "b2-out"), { recursive: true });
    writeFileSync(path.join(ROOT!, "analysis", "b2-out", "features.csv"), out);
    expect(rows.length - 1).toBe(2515);
    console.log(`[b2] student-pages ${rows.length - 1}; sha256 ${createHash("sha256").update(out).digest("hex").slice(0, 16)}`);
  }, 1_800_000);
});

describe.skipIf(!!ROOT)("B2: interaction features per student and placement", () => {
  it("is skipped: HAZBOT_FLOOD_DATA is not set", () => {
    console.log("[b2] skipped: set HAZBOT_FLOOD_DATA to the flood data root to run it");
  });
});
