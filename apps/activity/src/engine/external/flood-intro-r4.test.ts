// Plan 030 round 4 (docs/completion/030-R4.md; the owner's answers on round 3's results, plan 030 section "Owner's
// answers on round 3's results": R3-effect = intro-only, and Q2-M1, M2, G1, G2, G3 approved).
//  Part 1: the short-storm hold on ST-F-009 / ST-F-032 is lifted ONLY for intro rows (a row's `introHolds`), read only
//          by the intro reader port; the ordinary reading (FLOOD_CLAIM_MAP) holds the short storm, as before round 3.
//  Part 2: the intro-only statements (INTRO_STATEMENTS): their readers over one run's series, and their scope (in no
//          ordinary table).
//  Both:   with intro=1 on pages past the intro scope, the scheduler's whole output equals intro off.
// The real a1p7 page run (plan 011 F6, heavy / Long / medium: docs/completion/011-F6-data/run1-series.json) and
// SYNTHETIC flood records; the real situations and scheduler.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FLOOD_CLAIM_MAP, FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, FLOOD_TRIAD_STATEMENTS, INTRO_STATEMENTS, INTRO_TRIADS, type EvidenceEntry, type IntroStatementRow } from "@hazbot/contracts";
import type { TimeCourseSeries } from "../../evidence/time-course";
import { describe, expect, it } from "vitest";
import { APPROVED_SIGN_WORDS } from "../../actions/sign-words";
import { floodCurriculum } from "../../curricula/geo-flood-678/index";
import { TEST_FROM_IDS } from "../../evidence/claims";
import { claimMapWithIntroHolds, floodIntroReader, floodIntroReaderFor, introStatementShown } from "../../sims/flooding-model/facts/intro-reader";
import { replayFloodScaffold } from "./flood-scheduler";
import { HEAVY_LONG, LiveRecord, curveSeries, idle } from "./flood-situations.testkit";

const raw = JSON.parse(readFileSync(new URL("../../../../../docs/completion/011-F6-data/run1-series.json", import.meta.url), "utf8")) as { area: { y: number }[] };
const F6_AREA = raw.area.map((p) => p.y);
const F6: TimeCourseSeries = { points: F6_AREA.length, holes: 0, nonFinite: 0, area: F6_AREA, gauges: [] };
const DRY = curveSeries({ from: 0, peakHour: 1, until: 2, peak: 0 }, 337);
const ORDER = floodCurriculum.pageOrder!;
const stmt = (id: string): IntroStatementRow => INTRO_STATEMENTS.find((s) => s.id === id)!;
// Plan 030 EP (named edit; was every row of activity a1): flood's (evo's IE rows are activity a1 too).
const A1_ROWS = INTRO_TRIADS.filter((r) => r.activity === "a1" && r.curriculum === "geo-flood-678");

// One a1p7 run of the page's own set-up (heavy rain, a Long storm, medium level), with the real F6 series.
function pageRun(series: TimeCourseSeries = F6, setup: { rain?: string; storm?: number } = {}): { entries: readonly EvidenceEntry[]; started: number } {
  const r = new LiveRecord("a1p7", "r4");
  r.start({ storm: 3, ...setup }).end(series);
  const started = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!.seq;
  return { entries: r.entries(), started };
}

describe("plan 030 R4 Part 1: the lift is intro-only", () => {
  it("the ordinary claims map holds the short storm on ST-F-009 and ST-F-032 again (pre-round-3 data)", () => {
    for (const id of ["ST-F-009", "ST-F-032"]) {
      const c = FLOOD_CLAIM_MAP.claims.find((x) => x.id === id)!;
      expect(c.reveal.kind === "conditions" && c.reveal.hold).toEqual([{ item: "setting", id: "storm-length", values: ["short"] }]);
      expect(c.seenEnough).toBe("C");
    }
  });

  it("the generated rows carry the intro-only condition (hold none) on exactly the signs the owner's ruling covers", () => {
    // Plan 030 EP (named edit; was over every row): flood's rows; evo's carry none (`{}`).
    expect(INTRO_TRIADS.filter((r) => r.curriculum === "evolution-readiness-000").every((r) => Object.keys(r.introHolds ?? {}).length === 0)).toBe(true);
    expect(INTRO_TRIADS.filter((r) => r.curriculum === "geo-flood-678").map((r) => [r.id, r.introHolds])).toEqual([
      ["IF-5", { "ST-F-009": [] }],
      ["IF-6", { "ST-F-009": [] }],
      ["IF-7", { "ST-F-032": [] }],
      ["IF-8", { "ST-F-009": [] }],
    ]);
  });

  it("on the long-storm a1p7 page run the INTRO path counts ST-F-009 and ST-F-032; the ORDINARY path on the same record does not (as before round 3)", () => {
    const { entries, started } = pageRun();
    const intro = floodIntroReaderFor(A1_ROWS)(entries, "a1p7", started, null);
    expect(intro).toEqual(expect.arrayContaining(["ST-F-009", "ST-F-032"]));
    const ordinary = floodIntroReader(entries, "a1p7", started, null);
    expect(ordinary).not.toContain("ST-F-009");
    expect(ordinary).not.toContain("ST-F-032");
    // Everything else the ordinary path reads, the intro path reads the same.
    expect(intro.filter((x) => !["ST-F-009", "ST-F-032"].includes(x) && !x.startsWith("ST-FI-")).sort()).toEqual([...ordinary].sort());
  });

  it("the copy is a copy: FLOOD_CLAIM_MAP is unchanged after building the intro map; no condition is loosened beyond the hold", () => {
    const before = JSON.stringify(FLOOD_CLAIM_MAP);
    const m = claimMapWithIntroHolds({ "ST-F-009": [] });
    expect(JSON.stringify(FLOOD_CLAIM_MAP)).toBe(before);
    const c = m.claims.find((x) => x.id === "ST-F-009")!;
    const o = FLOOD_CLAIM_MAP.claims.find((x) => x.id === "ST-F-009")!;
    expect({ ...c, reveal: { ...c.reveal, hold: null } }).toEqual({ ...o, reveal: { ...o.reveal, hold: null } });
  });

  it("the reader's seen-enough condition is not loosened: a long storm whose flooding ends before the rain stops (hour 96) shows neither on the intro path", () => {
    const early = curveSeries({ from: 10, peakHour: 40, until: 90, peak: 900 }, 337);
    const { entries, started } = pageRun(early);
    const intro = floodIntroReaderFor(A1_ROWS)(entries, "a1p7", started, null);
    expect(intro).not.toContain("ST-F-009");
    expect(intro).not.toContain("ST-F-032");
  });
});

describe("plan 030 R4 Part 2: the intro-only statements' readers (one run's series)", () => {
  const heavyLong = { "rain-amount": "heavy", "storm-length": "long", "starting-water-level": "medium", "time-period": "past" };
  it("the real a1p7 page run shows all five (M1, M2: peak 1,361 acres < a quarter of 15,815; G1, G2: past the peak; G3: dry to hour 36, flooded from 60)", () => {
    for (const id of ["ST-FI-001", "ST-FI-002", "ST-FI-003", "ST-FI-004", "ST-FI-005"]) expect(introStatementShown(stmt(id), F6_AREA, heavyLong), id).toBe(true);
    const { entries, started } = pageRun();
    expect(floodIntroReaderFor(INTRO_TRIADS)(entries, "a1p7", started, null).filter((x) => x.startsWith("ST-FI-")).sort()).toEqual(["ST-FI-001", "ST-FI-002", "ST-FI-003", "ST-FI-005"]);
  });
  it("a run that floods nothing shows none of them", () => {
    for (const s of INTRO_STATEMENTS) expect(introStatementShown(s, DRY.area, heavyLong), s.id).toBe(false);
  });
  it("M1 needs heavy rain (\"even in a big storm\"); M2 does not", () => {
    const medium = { ...heavyLong, "rain-amount": "medium" };
    expect(introStatementShown(stmt("ST-FI-001"), F6_AREA, medium)).toBe(false);
    expect(introStatementShown(stmt("ST-FI-002"), F6_AREA, medium)).toBe(true);
  });
  it("M1 and M2: a peak at or above a quarter of the map is not counted", () => {
    const big = curveSeries({ ...HEAVY_LONG, peak: 0.25 * 15815 + 1 }, 337).area;
    expect(introStatementShown(stmt("ST-FI-001"), big, heavyLong)).toBe(false);
    expect(introStatementShown(stmt("ST-FI-002"), big, heavyLong)).toBe(false);
  });
  it("past-the-peak readers (G1, G2, M1, M2) need the series past a flooded peak: a series cut before the peak shows none", () => {
    const cut = F6_AREA.slice(0, 90);
    for (const id of ["ST-FI-001", "ST-FI-002", "ST-FI-003", "ST-FI-004"]) expect(introStatementShown(stmt(id), cut, heavyLong), id).toBe(false);
  });
  it("G3: flooding at or before hour 36 (rain start 24 + 12) is not counted; a series that ends by hour 36 is not either", () => {
    const early = curveSeries({ from: 30, peakHour: 96, until: 188, peak: 1400 }, 337).area;
    expect(introStatementShown(stmt("ST-FI-005"), early, heavyLong)).toBe(false);
    expect(introStatementShown(stmt("ST-FI-005"), F6_AREA.slice(0, 37), heavyLong)).toBe(false);
  });
  it("a saved MOMENT before the peak (paused) does not show the past-the-peak statements", () => {
    const r = new LiveRecord("a1p7", "r4");
    r.start({ storm: 3 }).pause(80, F6).resume().end(F6);
    const started = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!.seq;
    const pause = r.entries().filter((e) => e.kind === "time-course").at(0)!.seq;
    const atPause = floodIntroReaderFor(INTRO_TRIADS)(r.entries(), "a1p7", started, pause);
    expect(atPause.filter((x) => ["ST-FI-001", "ST-FI-002", "ST-FI-003", "ST-FI-004"].includes(x))).toEqual([]);
    expect(atPause).toContain("ST-FI-005");
  });
});

describe("plan 030 R4 Part 2: the intro-only statements are in no ordinary table (the scope)", () => {
  const ids = INTRO_STATEMENTS.map((s) => s.id);
  it("five, the owner's approved wordings exactly", () => {
    // Plan 030 WP (named edit; was the whole table): flood's rows; wildfire's ST-WI-002..006 follow (pinned by
    // sims/wildfire-model/facts/intro-statements.test.ts and scripts/pedagogy-intro-triads-wp.test.mjs).
    expect(INTRO_STATEMENTS.filter((s) => s.curriculum === "geo-flood-678").map((s) => [s.id, s.words])).toEqual([
      ["ST-FI-001", "Even in a big storm, most of the land on the map stays dry."],
      ["ST-FI-002", "In this storm, the water covers only a small part of the map."],
      ["ST-FI-003", "The flood grows to its biggest size, then gets smaller."],
      ["ST-FI-004", "In this storm, the flooded area goes up and then comes back down."],
      ["ST-FI-005", "It has to rain for a while before the land starts to flood."],
    ]);
  });
  it("not in FLOOD_STATEMENTS, FLOOD_TRIAD_STATEMENTS, the claims map, the sign wordings, the approved sign words or \"Test this\"", () => {
    for (const id of ids) {
      expect(FLOOD_STATEMENTS.some((s) => s.id === id), id).toBe(false);
      expect(FLOOD_TRIAD_STATEMENTS.some((s) => s.id === id), id).toBe(false);
      expect(FLOOD_CLAIM_MAP.claims.some((c) => c.id === id), id).toBe(false);
      expect(id in FLOOD_SIGN_WORDINGS, id).toBe(false);
      expect(APPROVED_SIGN_WORDS.has(id), id).toBe(false);
      expect(TEST_FROM_IDS.has(id), id).toBe(false);
    }
  });
  it("only the intro modules name INTRO_STATEMENTS (the reader port and the intro poser's table)", () => {
    const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : [path.join(d, f)]));
    const users = walk(src)
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && !f.endsWith(".spec.ts"))
      .filter((f) => /\bINTRO_STATEMENTS\b/.test(readFileSync(f, "utf8")))
      .map((f) => path.relative(src, f))
      .sort();
    // Plan 030 WP (named edit; was flood's two only): wildfire's card and intro poser (features/statement.ts
    // introOnlyRowsOf, read only with intro=1) and its intro-only statements' readers.
    // Plan 031 iteration 3 (I3-N1; named edit): and the record's check of a pinned statement's `from` (evidence/claims.ts
    // STATEMENT_FROM_IDS), so a claim picked from an intro triad can be pinned; it reads the ids only.
    // Plan 033, unit M1 (named edit; the owner, 2026-12-18: "Bind IW-6"; docs/completion/033-M1.md): and guidance's
    // family moves (guidance/family-moves.ts), which look up the approved words of an intro statement only when it is a
    // sign of an approved intro triad the guidance catalog binds (the catalog's check refuses any other use).
    expect(users).toEqual(["evidence/claims.ts", "features/flood-statement.ts", "features/statement.ts", "guidance/family-moves.ts", "sims/flooding-model/facts/intro-reader.ts", "sims/wildfire-model/facts/intro-statements.ts"]);
  });
});

describe("plan 030 R4: intro=1 past the intro scope equals intro off (the real rows)", () => {
  function visit(page: string): readonly EvidenceEntry[] {
    const r = new LiveRecord(page, "r4-scope");
    r.start({ storm: 3 }).end(F6);
    idle(r, 30_000).tab("graph");
    r.restart().start({ storm: 3 }).end(curveSeries(HEAVY_LONG, 337));
    idle(r, 30_000).tab("graph");
    return r.entries();
  }
  it("on every page from the third (a2p6 on), the scheduler's whole output with intro=1 equals intro off", () => {
    const later = ORDER.slice(2);
    expect(later).toEqual(["a2p6", "a3p4", "a4p5", "a5p2", "a5p5"]);
    for (const page of later) {
      const es = visit(page);
      expect(replayFloodScaffold(es, { intro: { rows: INTRO_TRIADS, pageOrder: ORDER } }), page).toEqual(replayFloodScaffold(es));
    }
  });
  it("not vacuous: on a1p7 and a2p1 the sequence fires", () => {
    for (const page of ["a1p7", "a2p1"]) {
      const out = replayFloodScaffold(visit(page), { intro: { rows: INTRO_TRIADS, pageOrder: ORDER } });
      expect(out.decisions.some((d) => d.candidate.row.startsWith("R-intro")), page).toBe(true);
    }
  });
});
