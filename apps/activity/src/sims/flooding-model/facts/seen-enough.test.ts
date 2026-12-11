// Plan 018, unit F2: flood's live facts (seen-enough.ts). Synthetic records
// only (../seen-enough.testkit.ts): made-up flood curves through the app's own
// record. Shown, each with literal values:
//  - the conditions on one series, each with the first hour it held;
//  - the plan's amendment (M0 and F2), item 4: cuts 1, 5 and 10 hours after the
//    peak, judged "past only if the kept series reaches past the peak", and a
//    moment taken at a cut records how stale the kept series was;
//  - the F2 rules: one moment per claim per run at its first meeting; a pair
//    claim only when both runs met it; a claim across time periods only when
//    every arm met it; never from elapsed time alone;
//  - the two committed fixtures: their bytes, their round trip through the
//    record's parser, their facts and the literal moments (claim, condition,
//    run, seq, how);
//  - the snapshot part: only with `tiers: true`, exact against the schema, and
//    nothing in it a score.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { checkSchema } from "../../../engine/external/schema-check";
import { exportJsonl, parseJsonl } from "../../../evidence/export";
import { curveSeries, entriesText, HEAVY_LONG, HEAVY_MEDIUM, LiveRecord, prefixOf, SEEN_ENOUGH_FIXTURES } from "../seen-enough.testkit";
import { deriveFloodFacts } from "./fold";
import { deriveSeenEnough } from "../../../claims/seen-enough-moments";
import { conditionsOfSeries } from "./seen-enough";
import { buildFloodSnapshot } from "./snapshot";
import { buildFloodSnapshotSchema } from "./snapshot-schema";

const DIR = new URL("../../../../../../fixtures/flooding-model/", import.meta.url);
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const DEFAULT_SCHEMA_PATH = new URL("./snapshot.schema.json", import.meta.url);
const SCHEMA_PATH = new URL("./snapshot.tiers.schema.json", import.meta.url);
const SCHEMA_TEXT = JSON.stringify(JSON.parse(JSON.stringify(buildFloodSnapshotSchema({ tiers: true }))), null, 2) + "\n";
if (process.env.HAZBOT_WRITE_SCHEMA === "1") writeFileSync(SCHEMA_PATH, SCHEMA_TEXT);
const SCHEMA = JSON.parse(readFileSync(SCHEMA_PATH, "utf8"));

// A moment as (claim, condition, run start seq, run number, seq, how, first hour, stale hours, with).
const row = (m: { claim: string; condition: string; startedSeq: number; run: number | null; seq: number; how: string; hour: number; staleHours: number | null; with: readonly number[] }) =>
  [m.claim, m.condition, m.startedSeq, m.run, m.seq, m.how, m.hour, m.staleHours, [...m.with]] as const;

describe("conditions on one series (each with the first hour it held)", () => {
  const long = curveSeries(HEAVY_LONG, 337);
  it("a whole Heavy / Long series (rain stops at 96, peak at 96, dry from 188): every condition", () => {
    expect(conditionsOfSeries(long, 96, "natural end")).toEqual([
      { condition: "A", hour: 97 },
      { condition: "B", hour: 97 },
      { condition: "C", hour: 96 },
      { condition: "D", hour: 188 },
      { condition: "E", hour: 97 },
      { condition: "water-table-at-surface", hour: 61 },
    ]);
  });
  it("up to the peak hour only: not past it (no decline seen); flooded, and flooded after the rain stopped at hour 96", () => {
    expect(conditionsOfSeries(prefixOf(long, 97), 96, "cut").map((c) => c.condition)).toEqual(["C", "water-table-at-surface"]);
  });
  it("a decline before the rain stops is not past the peak (B1's rule for a peak not yet bracketed)", () => {
    const early = curveSeries({ from: 10, peakHour: 40, until: 90, peak: 500 }, 337);
    expect(conditionsOfSeries(prefixOf(early, 80), 96, "pause")).toEqual([{ condition: "water-table-at-surface", hour: 11 }]);
    // At hour 96 the rain has stopped and the decline is seen (A), the area is back to 0 (D, not C or B); no gauge is above its baseline then (no E).
    expect(conditionsOfSeries(prefixOf(early, 100), 96, "pause")).toEqual([
      { condition: "A", hour: 96 },
      { condition: "D", hour: 96 },
      { condition: "water-table-at-surface", hour: 11 },
    ]);
  });
  it("a series that never floods: past the peak only at a natural end, from the rain's stop hour; never at a pause or a cut", () => {
    const dry = { points: 337, area: new Array(337).fill(0), gauges: [new Array(337).fill(5.468)] };
    expect(conditionsOfSeries(dry, 96, "natural end")).toEqual([{ condition: "A", hour: 96 }]);
    expect(conditionsOfSeries({ ...dry, points: 200, area: dry.area.slice(0, 200), gauges: [dry.gauges[0]!.slice(0, 200)] }, 96, "cut")).toEqual([]);
    // Storm length unknown: at a natural end, from the last hour.
    expect(conditionsOfSeries(dry, null, "natural end")).toEqual([{ condition: "A", hour: 336 }]);
  });
  it("never from elapsed time alone: a series still rising at hour 300 is not past the peak", () => {
    const rising = { points: 301, area: Array.from({ length: 301 }, (_, h) => h), gauges: [Array.from({ length: 301 }, () => 5)] };
    expect(conditionsOfSeries(rising, 96, "cut").map((c) => c.condition)).toEqual(["C", "water-table-at-surface"]);
  });
});

describe("the amendment's item 4: cuts 1, 5 and 10 hours after the peak (hour 96), with the kept series lagging", () => {
  // Run 1 (Heavy / Medium) ends by itself first, so the cut run (Heavy / Long)
  // has a partner for ST-F-005 (storm length, condition A).
  const cutAt = (cutHour: number, keptLast: number) => {
    const r = new LiveRecord("a2p1", "item-4");
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337)).restart();
    r.start({ storm: 3 }).cut("restart", cutHour, prefixOf(curveSeries(HEAVY_LONG, 337), keptLast + 1));
    return deriveSeenEnough(r.entries(), "a2p1");
  };
  // Expected: "past only if the kept series reaches the peak" read exactly:
  // past when the kept series holds an hour AFTER the peak (97 or later) whose
  // area is below the peak; never when it ends at or before the peak hour.
  const cases: [after: number, stale: number, past: boolean][] = [
    [1, 0, true], // kept to 97
    [1, 1, false], // kept to 96, the peak hour itself
    [1, 14, false], // kept to 83
    [5, 0, true], // kept to 101
    [5, 4, true], // kept to 97
    [5, 5, false], // kept to 96
    [5, 14, false], // kept to 87
    [10, 0, true], // kept to 106
    [10, 9, true], // kept to 97
    [10, 10, false], // kept to 96
    [10, 14, false], // kept to 92
  ];
  for (const [after, stale, past] of cases) {
    it(`cut at hour ${96 + after}, kept to hour ${96 + after - stale} (${stale} stale): ${past ? "past" : "not past"}`, () => {
      const f = cutAt(96 + after, 96 + after - stale);
      const cut = f.reads.find((x) => x.how === "cut")!;
      expect(cut.staleHours).toBe(stale);
      expect(cut.hour).toBe(96 + after - stale);
      expect(cut.conditions.includes("A")).toBe(past);
      const a = f.moments.filter((m) => m.condition === "A");
      expect(a.map(row)).toEqual(past ? [["ST-F-005", "A", 7, null, 8, "cut", 97, stale, [3]]] : []);
    });
  }
});

describe("the F2 rules", () => {
  const long = curveSeries(HEAVY_LONG, 337);
  it("one moment per claim per run, at its first meeting: a pause past the peak, then the natural end, give one moment (the pause's)", () => {
    const r = new LiveRecord("a2p1", "once");
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337)).restart();
    r.start({ storm: 3 }).pause(110, long).resume().end(long);
    const f = deriveSeenEnough(r.entries(), "a2p1");
    expect(f.moments.filter((m) => m.claim === "ST-F-005").map(row)).toEqual([["ST-F-005", "A", 7, 2, 8, "pause", 97, null, [3]]]);
    expect(f.moments.filter((m) => m.startedSeq === 7).every((m) => m.how === "pause")).toBe(true);
  });
  it("a pair claim only when both runs met the condition: a partner cut before the peak gives no moment; a later run past the peak pairs with the first", () => {
    const r = new LiveRecord("a2p1", "pair");
    r.start({ storm: 2 }).cut("restart", 60, prefixOf(curveSeries(HEAVY_MEDIUM, 337), 55));
    r.start({ storm: 3 }).cut("restart", 130, prefixOf(long, 125));
    expect(deriveSeenEnough(r.entries(), "a2p1").moments.filter((m) => m.claim === "ST-F-005")).toEqual([]);
    r.start({ storm: 2 }).pause(100, curveSeries(HEAVY_MEDIUM, 337));
    const f = deriveSeenEnough(r.entries(), "a2p1");
    // The third run (storm 2) meets A at its pause; it pairs with the second (storm 3).
    expect(f.moments.filter((m) => m.claim === "ST-F-005").map(row)).toEqual([["ST-F-005", "A", 13, null, 14, "pause", 75, null, [8]]]);
  });
  it("a claim across time periods only when every arm met it (ST-F-014: past against present; Heavy, Long, High)", () => {
    const r = new LiveRecord("a2p6", "arms");
    r.start({ water: "high", storm: 3 }).cut("restart", 130, prefixOf(long, 120));
    expect(deriveSeenEnough(r.entries(), "a2p6").moments.filter((m) => m.claim === "ST-F-014")).toEqual([]);
    r.rung("a3p4").start({ water: "high", storm: 3, period: "present" }).cut("reload", 100, prefixOf(long, 99));
    // Hour 98 is past the peak: the present arm is met, so the moment is that run's.
    const present = deriveSeenEnough(r.entries(), "a3p4");
    expect(present.moments.filter((m) => m.claim === "ST-F-014").map(row)).toEqual([["ST-F-014", "A", 9, null, 10, "cut", 97, 2, []]]);
    // The past run, read on its own page, has no ST-F-014 moment: its read did not complete the arms.
    expect(deriveSeenEnough(r.entries(), "a2p6").moments.filter((m) => m.claim === "ST-F-014")).toEqual([]);
  });
  it("a cut whose recorded hour is before the kept series' last hour (a scrub during a pause) records no staleness", () => {
    const r = new LiveRecord("a2p1", "scrub");
    r.start({ storm: 3 }).pause(113, long).cut("restart", 48, prefixOf(long, 114));
    expect(deriveSeenEnough(r.entries(), "a2p1").reads.map((x) => [x.how, x.hour, x.staleHours])).toEqual([
      ["pause", 113, null],
      ["cut", 113, null],
    ]);
  });
  it("a record with no time-course entry has no reads and no moments (nothing is made up from the outcome)", () => {
    const r = new LiveRecord("a2p1", "none");
    r.start({ storm: 3 }).cut("restart", 150);
    const f = deriveSeenEnough(r.entries(), "a2p1");
    expect([f.reads, f.moments]).toEqual([[], []]);
  });
});

// ---- The committed fixtures.

const entriesOf = (name: string) => new URL(`${name}.entries.json`, DIR);
const expectedOf = (name: string) => new URL(`${name}.seen-enough.json`, DIR);
const outputOf = (entries: readonly EvidenceEntry[], page: string) => ({ facts: deriveFloodFacts(entries, page), seenEnough: deriveSeenEnough(entries, page) });
const load = (name: string): EvidenceEntry[] => JSON.parse(readFileSync(entriesOf(name), "utf8")) as EvidenceEntry[];

describe("the F2 fixtures (synthetic)", () => {
  for (const [name, { page, build }] of Object.entries(SEEN_ENOUGH_FIXTURES)) {
    describe(name, () => {
      it("the entries on disk are exactly what the builder builds", () => {
        const text = entriesText(build().entries());
        if (WRITE) writeFileSync(entriesOf(name), text);
        expect(readFileSync(entriesOf(name), "utf8")).toBe(text);
      });
      it("round-trip through the record's parser byte for byte (every time-course entry passes the record's checks)", () => {
        const jsonl = load(name).map((e) => JSON.stringify(e)).join("\n") + "\n";
        expect(exportJsonl(parseJsonl(jsonl))).toBe(jsonl);
      });
      it("facts and live facts equal the committed expected object exactly; identical on two derivations", () => {
        const out = outputOf(load(name), page);
        const text = JSON.stringify(out, null, 2) + "\n";
        if (WRITE) writeFileSync(expectedOf(name), text);
        expect(existsSync(expectedOf(name))).toBe(true);
        expect(readFileSync(expectedOf(name), "utf8")).toBe(text);
        expect(JSON.stringify(outputOf(load(name), page), null, 2) + "\n").toBe(text);
      });
    });
  }

  it("a2p1 cut past the peak: the literal moments (claim, condition, run, seq, how, first hour, stale hours, with)", () => {
    const f = deriveSeenEnough(load("facts-synthetic-a2p1-cut-past-peak"), "a2p1");
    expect(f.moments.map(row)).toEqual([
      // Run 1 (Heavy / Medium), its natural end: flooded after the rain stopped at hour 72.
      // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-11/12; docs/completion/020-CG2.md; was ST-F-042's row
      // alone): ST-F-013's within-run hold (heavy, medium storm, medium water, past) is this run's set-up, so it and
      // ST-F-012 (which reads ST-F-013's reveal) get a moment at E (a gauge above its baseline past the peak), hour 75.
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009 and ST-F-032 now
      // get a C moment on every run that floods after its rain stops, the same rows as ST-F-042 (runs 1, 2 and 4: Medium
      // and Long storms, C first held at hours 72, 96, 96).
      ["ST-F-009", "C", 3, 1, 4, "natural end", 72, null, []],
      ["ST-F-012", "E", 3, 1, 4, "natural end", 75, null, []],
      ["ST-F-013", "E", 3, 1, 4, "natural end", 75, null, []],
      ["ST-F-032", "C", 3, 1, 4, "natural end", 72, null, []],
      ["ST-F-042", "C", 3, 1, 4, "natural end", 72, null, []],
      // Run 2 (Heavy / Long), cut by Restart at hour 120, kept to 110 (10 stale).
      ["ST-F-001", "B", 7, null, 8, "cut", 97, 10, []],
      ["ST-F-002", "B", 7, null, 8, "cut", 97, 10, []],
      ["ST-F-005", "A", 7, null, 8, "cut", 97, 10, [3]],
      ["ST-F-009", "C", 7, null, 8, "cut", 96, 10, []],
      ["ST-F-032", "C", 7, null, 8, "cut", 96, 10, []],
      ["ST-F-042", "C", 7, null, 8, "cut", 96, 10, []],
      // Run 3, cut by Reload at hour 85 (kept to 79, before the peak): none.
      // Run 4, paused at hour 101: its moments are the pause's; its cut after the return adds none.
      ["ST-F-001", "B", 17, null, 18, "pause", 97, null, []],
      ["ST-F-002", "B", 17, null, 18, "pause", 97, null, []],
      ["ST-F-005", "A", 17, null, 18, "pause", 97, null, [3]],
      ["ST-F-009", "C", 17, null, 18, "pause", 96, null, []],
      ["ST-F-032", "C", 17, null, 18, "pause", 96, null, []],
      ["ST-F-042", "C", 17, null, 18, "pause", 96, null, []],
    ]);
    expect(f.reads.map((x) => [x.seq, x.startedSeq, x.how, x.hour, x.staleHours])).toEqual([
      [4, 3, "natural end", 336, null],
      [8, 7, "cut", 110, 10],
      [13, 12, "cut", 79, 6],
      [18, 17, "pause", 101, null],
      [23, 17, "cut", 125, 5],
    ]);
    expect(f.reads.find((x) => x.seq === 13)!.conditions).toEqual(["water-table-at-surface"]);
    // Items 4 and 5: the visit left for a2p6 with run 4 paused past the peak; the return visit started no run.
    expect(f.visits).toEqual([
      { enteredSeq: 2, leftSeq: 20, runsStarted: 4, displayOpened: false, settingTouched: false },
      { enteredSeq: 21, leftSeq: null, runsStarted: 0, displayOpened: false, settingTouched: false },
    ]);
    expect(f.leftOpen).toEqual([{ leftSeq: 20, startedSeq: 17, paused: true, conditionsMet: ["A", "B", "C", "E", "water-table-at-surface"] }]);
  });

  it("a2p6 water table: ST-F-034 at the high-water run's pause (flooded from hour 39), paired with the low-water run's cut", () => {
    const f = deriveSeenEnough(load("facts-synthetic-a2p6-water-table"), "a2p6");
    expect(f.moments.map(row)).toEqual([
      ["ST-F-034", "water-table-at-surface", 8, 1, 9, "pause", 39, null, [3]],
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the high-water run (Medium
      // storm, rain stops at hour 72) floods after the stop, so ST-F-009 and ST-F-032 get ST-F-042's C row.
      ["ST-F-009", "C", 8, 1, 12, "natural end", 72, null, []],
      ["ST-F-032", "C", 8, 1, 12, "natural end", 72, null, []],
      ["ST-F-042", "C", 8, 1, 12, "natural end", 72, null, []],
    ]);
    expect(f.reads.map((x) => [x.seq, x.startedSeq, x.how, x.hour, x.staleHours, x.conditions])).toEqual([
      [4, 3, "cut", 62, 8, ["water-table-at-surface"]],
      [9, 8, "pause", 50, null, ["water-table-at-surface"]],
      [12, 8, "natural end", 336, null, ["A", "B", "C", "D", "E", "water-table-at-surface"]],
    ]);
  });
});

// ---- The snapshot part.

describe("the snapshot's seenEnough part", () => {
  // Built, not read from disk, so this block does not depend on the fixture files' order of writing.
  const entries = SEEN_ENOUGH_FIXTURES["facts-synthetic-a2p1-cut-past-peak"]!.build().entries();
  it("only with tiers: true; without it the snapshot is exactly what it was (no key, same bytes)", () => {
    const before = JSON.stringify(buildFloodSnapshot(entries, "a2p1"));
    expect(JSON.stringify(buildFloodSnapshot(entries, "a2p1", undefined, {}))).toBe(before);
    expect(JSON.stringify(buildFloodSnapshot(entries, "a2p1", undefined, { tiers: false }))).toBe(before);
    expect("seenEnough" in buildFloodSnapshot(entries, "a2p1")).toBe(false);
    const withPart = buildFloodSnapshot(entries, "a2p1", undefined, { tiers: true });
    expect(withPart.seenEnough).toEqual(JSON.parse(JSON.stringify(deriveSeenEnough(entries, "a2p1"))));
    const { seenEnough: _s, ...rest } = withPart;
    expect(JSON.stringify(rest)).toBe(before);
  });
  it("its schema is snapshot.tiers.schema.json, generated (regenerate with HAZBOT_WRITE_SCHEMA=1); snapshot.schema.json is the option-off schema, without the key", () => {
    expect(readFileSync(SCHEMA_PATH, "utf8")).toBe(SCHEMA_TEXT);
    const off = JSON.parse(readFileSync(DEFAULT_SCHEMA_PATH, "utf8"));
    expect(off).toEqual(JSON.parse(JSON.stringify(buildFloodSnapshotSchema())));
    expect("seenEnough" in off.properties).toBe(false);
    expect(Object.keys(SCHEMA.properties).at(-1)).toBe("seenEnough");
    const { seenEnough: _p, ...props } = SCHEMA.properties;
    expect(props).toEqual(off.properties);
    expect(checkSchema(off, buildFloodSnapshot(entries, "a2p1", undefined, { tiers: true })).join(" | ")).toContain("unknown key seenEnough");
  });
  it("is exact against the tiers schema, alone and with the claims part; an extra key fails", () => {
    const withPart = buildFloodSnapshot(entries, "a2p1", undefined, { tiers: true });
    expect(checkSchema(SCHEMA, withPart)).toEqual([]);
    const both = buildFloodSnapshot(entries, "a2p1", { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS }, { tiers: true });
    expect(both.claims).toBeDefined();
    expect(checkSchema(SCHEMA, both)).toEqual([]);
    const bad = { ...withPart, seenEnough: { ...withPart.seenEnough!, moments: [{ ...withPart.seenEnough!.moments[0]!, score: 1 }] } };
    expect(checkSchema(SCHEMA, bad).join(" | ")).toContain("unknown key score");
  });
  it("no key is a verdict word and every number is a seq, an hour, a run number or a count", () => {
    const part = buildFloodSnapshot(entries, "a2p1", undefined, { tiers: true }).seenEnough!;
    const text = JSON.stringify(part);
    expect(text).not.toMatch(/"(score|level|percent|percentage|average|grade|correct|incorrect|good|bad|should|next|rank|priority|verdict)"\s*:/i);
    const numeric = new Set<string>();
    const walk = (x: unknown, at: string): void => {
      if (typeof x === "number") numeric.add(at);
      else if (Array.isArray(x)) x.forEach((v) => walk(v, `${at}[]`));
      else if (x !== null && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, `${at}.${k}`);
    };
    walk(part, "seenEnough");
    const MEANING: Record<string, string> = {
      "seenEnough.reads[].seq": "seq",
      "seenEnough.reads[].courseSeq": "seq",
      "seenEnough.reads[].startedSeq": "seq",
      "seenEnough.reads[].hour": "hour (simulated)",
      "seenEnough.reads[].staleHours": "hours (simulated)",
      "seenEnough.moments[].startedSeq": "seq",
      "seenEnough.moments[].seq": "seq",
      "seenEnough.moments[].courseSeq": "seq",
      "seenEnough.moments[].hour": "hour (simulated)",
      "seenEnough.moments[].staleHours": "hours (simulated)",
      "seenEnough.moments[].with[]": "seq",
      "seenEnough.visits[].enteredSeq": "seq",
      "seenEnough.visits[].leftSeq": "seq",
      "seenEnough.visits[].runsStarted": "count",
      "seenEnough.leftOpen[].leftSeq": "seq",
      "seenEnough.leftOpen[].startedSeq": "seq",
      "seenEnough.moments[].run": "run number",
    };
    expect([...numeric].filter((p) => !(p in MEANING))).toEqual([]);
  });
});
