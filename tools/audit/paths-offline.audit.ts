// Plan 020, unit PA0, task 2 (the offline half): every page's INTENDED PATH (the runs the page's own text asks for,
// PAGES.md, plus a natural variation or two) played through the REAL situations table and scheduler
// (engine/external/flood-scheduler.ts createFloodScaffold, flood's defaults D3-D10: maxMoves 2, maxCards 1, quietMs
// 20 s), on SYNTHETIC records built with the app's own record and flood lifecycle (sims/flooding-model/seen-enough.testkit.ts
// LiveRecord), as the unit tests and the H2/E2 harnesses do. It is a report: it asserts nothing about the product.
//
// What is real: the trigger reader, the seen-enough moments (the claims' reveal conditions, unchanged), the rows, M4,
// the triad rule, the budget, the quiet interval, the D8 hold. What is modelled (stated in the report):
//  - each run's flooded-area curve: a straight rise from the first flooded hour to the peak at the rain's stop, then a
//    fall, with the peak hour, peak acres and first flooded hour taken from the cohort's measured curves
//    (docs/analysis/flood-data/B1-replay.md, the table of keys with 20+ outcomes) where the key was measured, else a
//    rule (light never floods; medium floods only with a long/very long storm or a high water table; heavy/extreme flood
//    from a 2-day storm, or a 1-day storm with a high water table). The fall lasts 1.4 x the rise (a1p7's measured
//    "about 4 days" of flooding for heavy/long/medium). Every run is watched to its natural end (hour 336).
//  - the page's carry: a card, revisit or suggestion for a statement that is not one of the page's statements is
//    REFUSED (the card's whyNot), which does not use the budget (unit S2's rule); points are always carried.
//  - triadPoseable: the family has three siblings (family=1) and the triad's target is a statement of the page.
//  - the student: answers every card or revisit about 8 s after it arrives, with the stance the model bears out
//    (knowledge agree, misconception disagree), citing its latest run; for a triad, picks the target's sign and answers
//    it the same way. After each run's end the student is idle 25 s (the scheduler's quiet interval can pass).
//  - Not modelled: resource offers (R-resource), glosses, tours, the opening, the ladder's rungs after its first point.
//    The browser half (apps/activity/e2e/pa0-path-audit.spec.ts) records those.
// Writes tools/audit/out/paths-offline.json and prints a compact log.
//
// Plan 020, unit PA3 (the page combines; docs/completion/020-PA3.md, "Hazbot's budget"): a4p7 and a5p4 are retired into
// a4p5 and a5p5 (contracts FLOOD_RETIRED_PAGES). PATHS is the seven pages served; a combined page's intended path is the
// UNION of the two pages' (a4p5's runs then a4p7's; a5p4's then a5p5's), its extras likewise. The section `pa3:` also
// plays each OLD separate path, alone, on the page that now serves it (PA3_SEPARATE), so a combined page's cards can be
// compared with the two old pages' (the "before" counts are this file's output at flood-engine 880956d, before PA3). A
// run's curve is looked up under its page, else under a page retired into it (curveOf), so a4p7's and a5p4's measured
// curves still apply to their runs on the combined page. Was: the nine pages.
import { mkdirSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { FLOOD_CLAIM_MAP, FLOOD_LEVEE_BANKS, FLOOD_RETIRED_PAGES, FLOOD_STATEMENTS, FLOOD_TRIADS, type EvidenceEntry } from "@hazbot/contracts";
import { createFloodScaffold, type FloodDecision } from "../../apps/activity/src/engine/external/flood-scheduler";
import { LiveRecord, curveSeries } from "../../apps/activity/src/sims/flooding-model/seen-enough.testkit";
import { onPage } from "../../apps/activity/src/curricula/open-pages";

type Rain = "light" | "medium" | "heavy" | "extreme";
type Water = "low" | "medium" | "high";
type Levees = "none" | "bank0" | "bank1" | "both" | "bank0-other";
interface Run {
  readonly rain: Rain;
  readonly storm: 1 | 2 | 3 | 4;
  readonly water: Water;
  readonly levees?: Levees;
  readonly note: string;
}
interface PagePath {
  readonly page: string;
  readonly period: "past" | "present" | "future";
  readonly intended: readonly Run[];
  readonly extra: readonly Run[];
}

// The intended runs, from each page's own text (docs/pedagogy/flooding-model/PAGES.md; line numbers in the report).
export const PATHS: readonly PagePath[] = [
  { page: "a1p7", period: "past", intended: [{ rain: "heavy", storm: 3, water: "medium", note: "PAGES.md 383: heavy, long, medium" }], extra: [{ rain: "medium", storm: 2, water: "medium", note: "a default-ish second run" }] },
  {
    page: "a2p1",
    period: "past",
    intended: [
      { rain: "heavy", storm: 3, water: "medium", note: "PAGES.md 589: heavy, long" },
      { rain: "heavy", storm: 1, water: "medium", note: "PAGES.md 605-611: heavy, try storm durations: short" },
      { rain: "heavy", storm: 2, water: "medium", note: "PAGES.md 605-611: heavy, medium storm" },
      { rain: "light", storm: 3, water: "medium", note: "PAGES.md 625 hint: light rain, very long storm (very long is hidden: veryLongStorm=false; long instead)" },
      { rain: "medium", storm: 3, water: "medium", note: "PAGES.md 625 hint: medium rain, long storm" },
    ],
    extra: [{ rain: "medium", storm: 2, water: "medium", note: "variation: medium, medium" }],
  },
  {
    page: "a2p6",
    period: "past",
    intended: [
      { rain: "heavy", storm: 2, water: "low", note: "PAGES.md 921-923: heavy, medium storm, water low" },
      { rain: "heavy", storm: 2, water: "medium", note: "PAGES.md 923: water medium" },
      { rain: "heavy", storm: 2, water: "high", note: "PAGES.md 923: water high" },
    ],
    extra: [{ rain: "medium", storm: 2, water: "high", note: "variation: a smaller storm on a high water table" }],
  },
  {
    page: "a3p4",
    period: "present",
    intended: [{ rain: "heavy", storm: 3, water: "high", note: "PAGES.md 1217: heavy, long, high (the past run is a snapshot picture, not a run)" }],
    extra: [{ rain: "heavy", storm: 3, water: "medium", note: "variation: water medium" }],
  },
  // PA3: the combined a4p5 (a4p7 retired into it): a4p5's intended runs, then a4p7's; the extras of both.
  {
    page: "a4p5",
    period: "present",
    intended: [
      { rain: "heavy", storm: 3, water: "high", note: "PAGES.md 1657: heavy, long, high, no levees" },
      { rain: "heavy", storm: 3, water: "high", levees: "bank0", note: "PAGES.md 1665, 1685: levees to protect the hospital (one bank)" },
      { rain: "heavy", storm: 3, water: "medium", note: "(a4p7) PAGES.md 1791: heavy, long, medium, no levees" },
      { rain: "heavy", storm: 3, water: "medium", levees: "bank1", note: "(a4p7) PAGES.md 1813: levees on the Retirement Village side" },
    ],
    extra: [
      { rain: "heavy", storm: 3, water: "high", levees: "bank0-other", note: "PAGES.md 1697: levees at another place" },
      { rain: "heavy", storm: 3, water: "medium", levees: "both", note: "(a4p7) PAGES.md 1807: both sides" },
    ],
  },
  {
    page: "a5p2",
    period: "present",
    intended: [
      { rain: "heavy", storm: 3, water: "high", note: "PAGES.md 1911: heavy, long, high" },
      { rain: "extreme", storm: 4, water: "high", note: "PAGES.md 1915: extreme, very long, high" },
    ],
    extra: [{ rain: "extreme", storm: 3, water: "high", note: "variation: extreme, long, high (storm held: ST-F-026's design)" }],
  },
  // PA3: the combined a5p5 (a5p4 retired into it): a5p4's intended run, then a5p5's; the extras of both.
  {
    page: "a5p5",
    period: "future",
    intended: [
      { rain: "heavy", storm: 3, water: "high", note: "(a5p4) PAGES.md 2035: heavy, long, high (Silver City is a snapshot picture)" },
      { rain: "extreme", storm: 3, water: "medium", levees: "bank0", note: "PAGES.md 2105, 2123: extreme, long, medium, 10 levees" },
    ],
    extra: [
      { rain: "extreme", storm: 3, water: "high", note: "(a5p4) variation: extreme rain (extremeRain=true)" },
      { rain: "extreme", storm: 3, water: "medium", note: "variation: the same with no levees (the comparison)" },
    ],
  },
];

// PA3: the four old separate paths (PA0's PATHS at 880956d, verbatim), each played alone on the page that now serves it.
const A4P5_OLD: PagePath = { page: "a4p5", period: "present", intended: PATHS.find((p) => p.page === "a4p5")!.intended.slice(0, 2), extra: PATHS.find((p) => p.page === "a4p5")!.extra.slice(0, 1) };
const A4P7_OLD: PagePath = { page: "a4p7", period: "present", intended: PATHS.find((p) => p.page === "a4p5")!.intended.slice(2), extra: PATHS.find((p) => p.page === "a4p5")!.extra.slice(1) };
const A5P4_OLD: PagePath = { page: "a5p4", period: "future", intended: PATHS.find((p) => p.page === "a5p5")!.intended.slice(0, 1), extra: PATHS.find((p) => p.page === "a5p5")!.extra.slice(0, 1) };
const A5P5_OLD: PagePath = { page: "a5p5", period: "future", intended: PATHS.find((p) => p.page === "a5p5")!.intended.slice(1), extra: PATHS.find((p) => p.page === "a5p5")!.extra.slice(1) };
export const PA3_SEPARATE: readonly { readonly was: string; readonly on: string; readonly path: PagePath }[] = [
  { was: "a4p5", on: "a4p5", path: A4P5_OLD },
  { was: "a4p7", on: "a4p5", path: A4P7_OLD },
  { was: "a5p4", on: "a5p5", path: A5P4_OLD },
  { was: "a5p5", on: "a5p5", path: A5P5_OLD },
];

// The open page: a student who uses the time-period buttons (each map is its own view page, open:<map>).
export const OPEN_PATH: readonly { readonly view: string; readonly period: "past" | "present" | "future"; readonly runs: readonly Run[] }[] = [
  { view: "open:past", period: "past", runs: [{ rain: "heavy", storm: 3, water: "high", note: "open: past, heavy long high" }] },
  { view: "open:present", period: "present", runs: [{ rain: "heavy", storm: 3, water: "high", note: "open: present, same storm" }] },
  { view: "open:future", period: "future", runs: [{ rain: "heavy", storm: 3, water: "high", note: "open: future, same storm" }] },
];

// Measured keys (B1-replay.md): [first flooded hour, peak hour, peak acres]; the page's own key where measured.
const MEASURED: Record<string, [number, number, number] | null> = {
  "a5p2|heavy|3|high": [0, 95, 1822], "a5p2|extreme|4|high": [61, 121, 3261], "a1p7|medium|2|medium": null, "a2p1|heavy|3|medium": [72, 95, 1416],
  "a4p5|heavy|3|high": [48, 95, 1812], "a2p6|heavy|2|medium": [59, 73, 1046], "a2p1|heavy|1|medium": null, "a1p7|heavy|3|medium": [62, 91, 1703],
  "a2p6|heavy|2|low": [60, 70, 431], "a3p4|heavy|3|high": [43, 95, 1812], "a2p1|heavy|2|medium": [66, 72, 736], "a5p4|heavy|3|high": [49, 96, 2448],
  "a1p7|heavy|3|high": [42, 96, 1750], "a2p6|heavy|2|high": [51, 75, 1391], "a2p6|medium|2|medium": null, "a2p1|medium|3|medium": [85, 95, 716],
  "a5p5|extreme|3|medium": [68, 96, 1972], "a2p1|medium|2|medium": null, "a2p6|medium|2|high": [60, 70, 762], "a4p7|heavy|3|medium": [64, 95, 1393],
  "a2p6|medium|2|low": null, "a2p1|light|3|medium": null, "a5p2|extreme|4|medium": [54, 120, 3179], "a4p5|medium|2|medium": null, "a3p4|medium|2|medium": null,
  "a5p2|heavy|3|medium": [92, 130, 3080], "a4p7|medium|2|medium": null, "a2p6|heavy|3|low": [80, 97, 1319], "a4p7|heavy|3|high": [53, 95, 1812],
  "a2p1|heavy|3|high": [81, 81, 1510], "a2p6|heavy|3|high": [47, 83, 1834], "a2p1|medium|1|medium": null,
};
const STOP: Record<number, number> = { 1: 48, 2: 72, 3: 96, 4: 120 };
// PA3: the pages retired into `page` (a4p7 into a4p5, a5p4 into a5p5), whose measured curves are looked up after its own.
const retiredInto = (page: string): string[] => Object.entries(FLOOD_RETIRED_PAGES as Readonly<Record<string, string>>).filter(([, to]) => to === page).map(([from]) => from);
function curveOf(page: string, r: Run): { curve: { from: number; peakHour: number; until: number; peak: number } | null; source: string } {
  const host = page.startsWith("open:") ? "a3p4" : page;
  const key = [host, ...retiredInto(host)].map((p) => `${p}|${r.rain}|${r.storm}|${r.water}`).find((k) => k in MEASURED) ?? `${host}|${r.rain}|${r.storm}|${r.water}`;
  if (key in MEASURED) {
    const m = MEASURED[key]!;
    if (m === null) return { curve: null, source: "measured: never floods" };
    const peakHour = Math.max(m[1], m[0] + 1);
    return { curve: { from: m[0], peakHour, until: Math.min(335, Math.round(peakHour + 1.4 * (peakHour - m[0]) + 24)), peak: m[2] }, source: "measured" };
  }
  const floods =
    r.rain === "light" ? false : r.rain === "medium" ? r.storm >= 3 || r.water === "high" : r.storm >= 2 || r.water === "high";
  if (!floods) return { curve: null, source: "rule: does not flood" };
  const stop = STOP[r.storm]!;
  const from = Math.max(0, stop - (r.water === "high" ? 50 : 30));
  return { curve: { from, peakHour: stop, until: Math.min(335, Math.round(stop + 1.4 * (stop - from) + 24)), peak: r.rain === "extreme" ? 3000 : 1200 }, source: "rule" };
}

// A levee set on one bank, another place on the same bank, the other bank, or both banks (FLOOD_LEVEE_BANKS).
function leveesOf(period: string, l: Levees | undefined): { x: number; y: number; segmentIndex: number }[] {
  if (l === undefined || l === "none" || period === "past") return [];
  const map = FLOOD_LEVEE_BANKS.find((m) => m.period === period)!;
  const at = (s: { segmentIndex: number; cellX: number; cellY: number }) => ({ x: s.cellX / map.gridWidth, y: s.cellY / map.gridHeight, segmentIndex: s.segmentIndex });
  const b0 = map.segments.filter((s) => s.bank === map.segments[0]!.bank);
  const b1 = map.segments.filter((s) => s.bank !== map.segments[0]!.bank);
  if (l === "bank0") return b0.slice(0, 3).map(at);
  if (l === "bank0-other") return b0.slice(-3).map(at);
  if (l === "bank1") return b1.slice(0, 3).map(at);
  return [...b0.slice(0, 2), ...b1.slice(0, 2)].map(at);
}

const RAIN_WORD: Record<Rain, string> = { light: "Light", medium: "Medium", heavy: "Heavy", extreme: "Extreme" };
const statementOf = (id: string) => (FLOOD_STATEMENTS as readonly any[]).find((s) => s.id === id);
const truthStance = (id: string): "agree" | "disagree" => (statementOf(id)?.nodeKind === "misconception" ? "disagree" : "agree");

interface Step {
  readonly page: string;
  readonly what: string;
  readonly decisions: { readonly row: string; readonly claim: string | null; readonly triad?: string; readonly outcome: string; readonly why: string | null; readonly move: string }[];
  readonly moments: string[];
}

class Student {
  readonly r: LiveRecord;
  readonly scaffold;
  readonly log: Step[] = [];
  private page: string;
  private runsOnPage = new Map<string, number>();
  private toAnswer: { id: string; page: string }[] = [];
  private shown: EvidenceEntry[] = [];
  constructor(firstPage: string, id: string, d4?: { maxMoves?: number; maxCards?: number }) {
    this.page = firstPage;
    this.r = new LiveRecord(firstPage, id);
    this.scaffold = createFloodScaffold({
      ...(d4 ? { decisions: { d4 } } : {}),
      triadPoseable: (p, t) => {
        const tr = FLOOD_TRIADS.find((x) => x.id === t);
        return !!tr && tr.signs.length <= 3 && onPage(statementOf(tr.target)?.pages ?? [], p) && p === this.page;
      },
    });
    this.feedAll();
  }
  private fed = 0;
  private pendingDecisions: FloodDecision[] = [];
  // Observe every new record entry; before each, deliver what is due (replayFloodScaffold's rule), with the page's carry.
  private feedAll(): void {
    const es = this.r.entries();
    for (; this.fed < es.length; this.fed++) {
      const e = es[this.fed]!;
      this.deliverUntil(e.at, true);
      const step = this.scaffold.observe(e);
      this.pendingDecisions.push(...step.decisions);
    }
  }
  private carry = (c: { row: string; claim: string | null; page: string; triad?: string }) => {
    if (c.row === "R-card" || c.row === "R-revisit" || c.row === "R-suggest") {
      if (c.claim === null || !onPage(statementOf(c.claim)?.pages ?? [], this.page)) return false;
      this.toAnswer.push({ id: c.claim, page: this.page });
    }
    if (c.row === "R-triad" && c.triad) {
      const t = FLOOD_TRIADS.find((x) => x.id === c.triad)!;
      this.shown.push({ triad: t.id } as never);
      this.toAnswer.push({ id: `TRIAD:${t.id}`, page: this.page });
    }
    return true;
  };
  private deliverUntil(at: number, strict: boolean): void {
    for (let t = this.scaffold.nextDue(); t !== null && (strict ? t < at : t <= at); t = this.scaffold.nextDue()) {
      this.pendingDecisions.push(...this.scaffold.deliver(t, (c) => this.carry(c as never)));
    }
  }
  private flush(what: string): void {
    const moments = this.r
      .entries()
      .slice(-1)
      .map(() => "");
    void moments;
    this.log.push({
      page: this.page,
      what,
      decisions: this.pendingDecisions.map((d) => ({ row: d.candidate.row, claim: d.candidate.claim, ...(d.candidate.triad ? { triad: d.candidate.triad } : {}), outcome: d.outcome, why: d.why, move: d.candidate.move })),
      moments: [],
    });
    this.pendingDecisions = [];
  }
  private idle(ms: number): void {
    (this.r as unknown as { t: number }).t += ms;
    // The clock passes: deliver what falls due in the idle time (the page's timer).
    this.deliverUntil((this.r as unknown as { t: number }).t, false);
  }
  // Answer cards delivered so far (about 8 s after they arrive).
  private answer(): void {
    while (this.toAnswer.length > 0) {
      const a = this.toAnswer.shift()!;
      this.idle(8000);
      let id = a.id;
      if (id.startsWith("TRIAD:")) {
        const t = FLOOD_TRIADS.find((x) => x.id === id.slice(6))!;
        this.r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", signs: t.signs.map((s, i) => ({ sibling: ["a", "b", "c"][i], idea: s.ref, text: "w" })), layout: "stagger" } } as never);
        id = t.target;
        if (!statementOf(id)) continue;
      }
      const posed = this.r.record.append({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null } as never).seq;
      const run = this.runsOnPage.get(this.page) ?? 0;
      this.r.record.append({ kind: "statement", statementId: id, posedSeq: posed, response: truthStance(id), evidence: run > 0 ? [{ kind: "run", run }] : [], ...(run > 0 ? {} : { noEvidence: "not-seen-yet" }), prediction: null, assistance: "prompted-content", supportSeq: null } as never);
      this.feedAll();
      this.flush(`answered ${a.id} ${truthStance(id)}`);
    }
  }
  enter(page: string): void {
    this.page = page;
    this.r.rung(page);
    this.feedAll();
    this.idle(3000);
    this.flush(`enter ${page}`);
  }
  run(period: string, run: Run): string {
    const ev = (name: string, data?: unknown) => {
      this.r.ev(name, data);
      this.feedAll();
    };
    ev("RainIntensityUpdated", { value: RAIN_WORD[run.rain] });
    this.idle(2000);
    const levees = leveesOf(period, run.levees);
    ev("SimulationStarted", { rainIntensity: run.rain, stormDuration: run.storm, startingWaterLevel: run.water, simulationLength: 14, presetName: period, activeTimePeriod: period, levees });
    const c = curveOf(this.page, run);
    const series = curveSeries(c.curve ?? { from: 400, peakHour: 401, until: 402, peak: 0 }, 337);
    const end = this.r.ev("SimulationEnded", { reason: "ByItself", outcome: { presetName: period, activeTimePeriod: period, timeInDays: 14, timeInHours: 336, floodAreaAcres: series.area[336] ?? 0, baselineGaugeReadings: [], finalGaugeReadings: [], leveeWaterLevels: [] } });
    void end;
    this.feedAll();
    // The page writes the natural end's series on the next entry (tiers=1).
    (this.r as any).course(this.r.entries().at(-1)!.seq, series);
    this.feedAll();
    this.runsOnPage.set(this.page, (this.runsOnPage.get(this.page) ?? 0) + 1);
    this.idle(25_000);
    const label = `run ${run.rain}/${run.storm}d/${run.water}${run.levees && run.levees !== "none" ? `/levees:${run.levees}` : ""} [${c.source}]`;
    this.flush(label);
    this.answer();
    this.r.ev("SimulationRestarted");
    this.feedAll();
    this.idle(5000);
    this.flush("restart");
    return label;
  }
  moments(page: string): string[] {
    // The record's moments on `page` (the same derivation the page uses).
    return [];
  }
}

function playPage(s: Student, p: PagePath, withExtra: boolean): void {
  s.enter(p.page);
  for (const run of p.intended) s.run(p.period, run);
  if (withExtra) for (const run of p.extra) s.run(p.period, run);
}

const summarise = (log: Step[]) =>
  log.flatMap((st) => st.decisions.map((d) => ({ page: st.page, at: st.what, ...d })));

it("offline path audit", () => {
  const out: Record<string, unknown> = {};
  // FRESH: each page alone, a new student. Intended runs only, then intended + extra.
  for (const p of PATHS) {
    for (const extra of [false, true]) {
      const s = new Student(p.page, `pa0-fresh-${p.page}-${extra}`);
      playPage(s, p, extra);
      out[`fresh:${p.page}:${extra ? "intended+extra" : "intended"}`] = summarise(s.log);
    }
  }
  // CONTINUING: one student plays every page's intended path in Concord's order (and once with the extras).
  for (const extra of [false, true]) {
    const s = new Student("a1p7", `pa0-continuing-${extra}`);
    for (const p of PATHS) playPage(s, p, extra);
    // then the open page, map by map
    for (const v of OPEN_PATH) {
      s.enter(v.view);
      for (const run of v.runs) s.run(v.period, run);
    }
    out[`continuing:${extra ? "intended+extra" : "intended"}`] = summarise(s.log);
  }
  // FRESH on the open page.
  {
    const s = new Student("open:past", "pa0-fresh-open");
    for (const v of OPEN_PATH) {
      s.enter(v.view);
      for (const run of v.runs) s.run(v.period, run);
    }
    out["fresh:open:intended"] = summarise(s.log);
  }
  // FIX PROBES (what a candidate fix would change; not product behaviour).
  // (1) carry a past-map comparison run forward: a1p7 adds heavy/long/HIGH (a3p4's snapshot settings).
  {
    const s = new Student("a1p7", "pa0-fix-carry");
    for (const p of PATHS) {
      const q = p.page === "a1p7" ? { ...p, intended: [...p.intended, { rain: "heavy" as const, storm: 3 as const, water: "high" as const, note: "fix: Silverton under a3p4's snapshot storm" }] } : p;
      playPage(s, q, false);
    }
    out["fix:carry-past-run:continuing"] = summarise(s.log);
  }
  // (2) a3p4 with time-period buttons: a FRESH student runs past then present on a3p4 itself (same rung, the run's own period).
  {
    const s = new Student("a3p4", "pa0-fix-buttons");
    s.enter("a3p4");
    s.run("past", { rain: "heavy", storm: 3, water: "high", note: "fix: the Past button, a3p4's snapshot storm" });
    s.run("present", { rain: "heavy", storm: 3, water: "high", note: "PAGES.md 1217" });
    out["fix:time-period-buttons:fresh:a3p4"] = summarise(s.log);
  }
  {
    // PA3 (was on a5p4, retired into a5p5): the combined a5p5 keeps a5p4's Present button.
    const s = new Student("a5p5", "pa0-fix-buttons-a5p5");
    s.enter("a5p5");
    s.run("present", { rain: "heavy", storm: 3, water: "high", note: "fix: the Present button, a5p4's snapshot storm" });
    s.run("future", { rain: "heavy", storm: 3, water: "high", note: "PAGES.md 2035" });
    out["fix:time-period-buttons:fresh:a5p5"] = summarise(s.log);
  }
  // PA3: each OLD separate path, alone, fresh, on the page that now serves it (intended, then intended + extra).
  for (const sep of PA3_SEPARATE) {
    for (const extra of [false, true]) {
      const s = new Student(sep.on, `pa3-separate-${sep.was}-${extra}`);
      playPage(s, { ...sep.path, page: sep.on }, extra);
      out[`pa3:separate:${sep.was}-on-${sep.on}:${extra ? "intended+extra" : "intended"}`] = summarise(s.log);
    }
  }
  // (3) a larger budget per visit (maxMoves 4, maxCards 2): what the intended paths would then deliver.
  for (const extra of [false]) {
    const s = new Student("a1p7", "pa0-fix-budget", { maxMoves: 4, maxCards: 2 });
    for (const p of PATHS) playPage(s, p, extra);
    out["fix:budget-4-moves-2-cards:continuing"] = summarise(s.log);
  }
  mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
  writeFileSync(new URL("./out/paths-offline.json", import.meta.url), JSON.stringify(out, null, 1));
  for (const [k, v] of Object.entries(out)) {
    console.log(`\n== ${k}`);
    for (const d of v as any[]) console.log(`  ${d.page}\t${d.at}\t${d.row}\t${d.claim ?? "-"}${d.triad ? ` ${d.triad}` : ""}\t${d.outcome}${d.why ? ` (${d.why})` : ""}`);
  }
});
