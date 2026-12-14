// Plan 030 WA: wildfire's arc reader (./arc-reader.ts) on SYNTHETIC records and as a table, and on REAL recorded runs.
//  - canTell, statement by statement, for wildfire's ordered pages' own statements (a2p3..a2p5) and the intro-only ones,
//    as an assertion (the table docs/completion/030-WA.md gives);
//  - shown: the one-run readers joined with the two-run wind reader (the closing run against every EARLIER run of the
//    same page);
//  - real runs (the recordings of plan 030 WR, WR2 and WP, fixtures/wildfire-model/): every close of each recording read
//    as the arc reads it at that close.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WILDFIRE_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRunTracker } from "../../../evidence/runs";
import { wildfireArcCanTell, wildfireArcReading, wildfireArcReads, wildfireRevealPages } from "./arc-reader";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../..");
const INTRO = ["ST-WI-002", "ST-WI-003", "ST-WI-004", "ST-WI-005", "ST-WI-006"];

describe("plan 030 WA: canTell on wildfire's pages", () => {
  it("the statements of a2p3, a2p4 and a2p5 and the intro-only ones: which wildfire can tell on a2p4 and on a2p5", () => {
    const ids = [...WILDFIRE_STATEMENTS.filter((s) => s.pages.some((p) => ["a2p3", "a2p4", "a2p5"].includes(p))).map((s) => s.id), ...INTRO];
    const cannot = (page: string) => ids.filter((id) => !wildfireArcCanTell(id, page));
    // No claim record (no G3 reveal): ST-W-002, 004, 005, 009 and the cross-cutting ST-X-001, 003. Reveal lists the page,
    // no reader: ST-W-010.
    // Plan 031 unit N (N11, the owner's round-11 WA-author-cantell = strict; named edit): ST-W-007 joins them (no reader);
    // was: told by its reveal ("cannot-show": not shown is a reading).
    const NO = ["ST-W-002", "ST-W-004", "ST-W-005", "ST-W-007", "ST-W-009", "ST-W-010", "ST-X-001", "ST-X-003"];
    expect(cannot("a2p4")).toEqual(NO);
    expect(cannot("a2p5")).toEqual(NO);
    // ST-W-007 ("cannot-show": the model cannot show it) has no reveal page and no reader: strict, so it cannot be told.
    expect(wildfireRevealPages("ST-W-007")).toEqual([]);
    expect(wildfireArcCanTell("ST-W-007", "a2p4")).toBe(false);
    // A see-counterpart reveal is read through its counterpart (ST-W-003 through ST-W-011): a2p5 is a reveal page, and
    // the spark reader reads it.
    expect(wildfireRevealPages("ST-W-003")).toEqual(wildfireRevealPages("ST-W-011"));
    expect(wildfireRevealPages("ST-W-003")).toContain("a2p5");
    expect(wildfireArcReads("ST-W-003")).toBe(true);
    // ST-W-016 (vegetation) lists a2p3 and a2p4, not a2p5; it has a reader, so it can be told on a2p5 (strict keeps it).
    expect(wildfireRevealPages("ST-W-016").filter((p) => p.startsWith("a2"))).toEqual(["a2p3", "a2p4"]);
    expect(wildfireArcCanTell("ST-W-016", "a2p5")).toBe(true);
    // An id of no table at all: cannot tell.
    expect(wildfireArcCanTell("ST-W-999", "a2p5")).toBe(false);
    for (const id of INTRO) expect(wildfireArcCanTell(id, "a2p5"), id).toBe(true);
  });
});

// Synthetic a2p4 runs (as ./wind.test.ts builds them).
interface Z { terrainType: string; vegetation: string; droughtLevel: string }
const PS = (droughtLevel = "Mild Drought"): Z => ({ terrainType: "Plains", vegetation: "Shrub", droughtLevel });
const started = (mph: number, zones: Z[] = [PS(), PS()]) => ({
  zones,
  zonesCount: zones.length,
  sparks: zones.map((_, i) => ({ x: (i + 0.5) / zones.length, y: 0.5, zoneIdx: i, tpi: [-3, 1, 2] })),
  heightmapMaxElevation: 20000,
  tpiMarginFraction: 0.02,
  windSpeed: mph / 5,
  windDirection: 0,
  wind: { speed: mph / 5, direction: 0, scaleFactor: 0.2 },
});
const zone = (zoneIndex: number, burnRates: number[]) => ({ zoneIndex, burnPercentage: 60, burnedAcres: 1000, burnRates, maxBurnRate: Math.max(...burnRates), timeOfMaxBurnRate: 1 });
const CALM = { outcome: { durationMinutes: 600, durationHours: 10, zones: [zone(0, [0.1, 0.2, 0.1]), zone(1, [0.1, 0.2, 0.1])], towns: [] } };
const WINDY = { outcome: { durationMinutes: 600, durationHours: 10, zones: [zone(0, [0.3, 0.6, 0.4]), zone(1, [0.2, 0.5, 0.4])], towns: [] } };
class Rec {
  entries: EvidenceEntry[] = [];
  seq = 0;
  page = "a2p4";
  ev(name: string, data: unknown = null): number {
    this.seq += 1;
    this.entries.push({ seq: this.seq, at: 1000 + this.seq, rung: this.page, kind: "student-event", name, data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null } as unknown as EvidenceEntry);
    return this.seq;
  }
  run(mph: number, out: typeof CALM, zones?: Z[]): number {
    if (this.seq > 0) this.ev("SimulationRestarted");
    const s = this.ev("SimulationStarted", started(mph, zones));
    this.ev("SimulationEnded", { reason: "Cut", ...out });
    return s;
  }
}

describe("plan 030 WA: shown, the one-run readers joined with the two-run wind reader", () => {
  it("the first run shows no ST-W-006; a 20 mph run after a calm one on the same page shows it; the calm run read alone still not", () => {
    const r = new Rec();
    const a = r.run(0, CALM);
    expect(wildfireArcReading(r.entries, "a2p4", a).shown.has("ST-W-006")).toBe(false);
    const b = r.run(20, WINDY);
    expect(wildfireArcReading(r.entries, "a2p4", b).shown.has("ST-W-006")).toBe(true);
    // Read for the EARLIER run: it is paired only with runs before it (none).
    expect(wildfireArcReading(r.entries, "a2p4", a).shown.has("ST-W-006")).toBe(false);
    // Read on another page: nothing of a2p4's runs.
    expect(wildfireArcReading(r.entries, "a2p5", b).shown.size).toBe(0);
  });

  it("the same speed twice: no ST-W-006; the faster run burning less: no ST-W-006 (discounted, not shown)", () => {
    const same = new Rec();
    same.run(20, WINDY);
    expect(wildfireArcReading(same.entries, "a2p4", same.run(20, WINDY)).shown.has("ST-W-006")).toBe(false);
    const other = new Rec();
    other.run(0, WINDY);
    expect(wildfireArcReading(other.entries, "a2p4", other.run(20, CALM)).shown.has("ST-W-006")).toBe(false);
  });

  it("a one-run reading joins in: zones differing in drought show ST-W-001 (the drier zone steeper)", () => {
    const r = new Rec();
    r.page = "a2p3";
    const steep = { outcome: { durationMinutes: 600, durationHours: 10, zones: [zone(0, [0.1, 0.2, 0.1]), zone(1, [0.1, 0.5, 0.2])], towns: [] } };
    const s = r.run(0, steep, [PS("Mild Drought"), PS("Medium Drought")]);
    expect(wildfireArcReading(r.entries, "a2p3", s).shown.has("ST-W-001")).toBe(true);
  });
});

const load = (name: string): EvidenceEntry[] => JSON.parse(readFileSync(path.join(ROOT, "fixtures/wildfire-model", `${name}.json`), "utf8")).entries;
// Every close of a recording read as the arc reads it at that close (the record up to the closing entry).
const atCloses = (es: readonly EvidenceEntry[]): { startedSeq: number; shown: string[] }[] => {
  const t = createRunTracker();
  const out: { startedSeq: number; shown: string[] }[] = [];
  es.forEach((e, i) => {
    if (e.kind !== "student-event") return;
    const r = t.observe(e.name, e.data, e.seq);
    if (r.kind === "completed" || r.kind === "abandoned") out.push({ startedSeq: r.startedSeq, shown: [...wildfireArcReading(es.slice(0, i + 1), e.rung!, r.startedSeq).shown].sort() });
  });
  return out;
};
const NAMES = ["wp-a2p4-wind-10-30", "wr2-a2p4-wind", "wr-a2p5-spark", "wr2-a2p3-mild-medium"];
describe.skipIf(!NAMES.every((n) => existsSync(path.join(ROOT, "fixtures/wildfire-model", `${n}.json`))))("plan 030 WA: the arc reader on REAL recorded runs", () => {
  it("a2p4 at 10 and 30 mph by turns (WP, 8 runs): every close after the first shows ST-W-006 (paired with an earlier run of the other speed); the first does not", () => {
    const c = atCloses(load("wp-a2p4-wind-10-30"));
    expect(c).toHaveLength(8);
    expect(c.map((x) => x.shown.includes("ST-W-006"))).toEqual([false, true, true, true, true, true, true, true]);
    // Every run burned out by itself with most of each zone unburned: the intro-only readers settle all five each time.
    for (const x of c) expect(x.shown.filter((id) => id.startsWith("ST-WI-"))).toEqual(INTRO);
  });

  it("a2p4 at 0 and 20 mph by turns (WR2, 8 runs): the same", () => {
    const c = atCloses(load("wr2-a2p4-wind"));
    expect(c).toHaveLength(8);
    expect(c.map((x) => x.shown.includes("ST-W-006"))).toEqual([false, true, true, true, true, true, true, true]);
  });

  it("a2p5, a spark at the bottom and one at the top (WR, 1 run): the spark statements", () => {
    const c = atCloses(load("wr-a2p5-spark"));
    expect(c.map((x) => x.shown)).toEqual([["ST-W-003", "ST-W-008", "ST-W-011", "ST-W-012", "ST-W-013", "ST-W-014", "ST-W-015", "ST-W-020", ...INTRO]]);
  });

  it("a2p3, zone 2 at Medium Drought (WR2, 8 runs): ST-W-001 and the intro-only statements each time; no ST-W-006", () => {
    const c = atCloses(load("wr2-a2p3-mild-medium"));
    expect(c).toHaveLength(8);
    for (const x of c) expect(x.shown).toEqual(["ST-W-001", ...INTRO]);
  });
});

// Every recording of wildfire's ordered pages (a2p3, a2p4, a2p5) of plans 030 WR, WR2 and WP. Row WA-author-intro-held's
// evidence: every run burned out by itself and showed all five intro-only statements at its close.
const ALL = ["wr2-a2p3-mild-mild", "wr2-a2p3-mild-medium", "wr2-a2p3-no-mild", "wr2-a2p3-no-medium", "wr-a2p3-drought", "wr2-a2p4-wind", "wp-a2p4-wind-10-30", "wr-a2p5-spark"];
describe.skipIf(!ALL.every((n) => existsSync(path.join(ROOT, "fixtures/wildfire-model", `${n}.json`))))("plan 030 WA: the intro-only statements on every recorded run of a2p3, a2p4 and a2p5", () => {
  it("50 runs; each close shows all five intro-only statements (a held one never counts as not shown on these pages)", () => {
    const closes = ALL.flatMap((n) => atCloses(load(n)));
    expect(closes).toHaveLength(50);
    for (const x of closes) expect(x.shown.filter((id) => id.startsWith("ST-WI-"))).toEqual(INTRO);
  });
});
