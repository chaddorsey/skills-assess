// Plan 018, unit F3 (docs/completion/018-F3.md): evidence tiers,
// `deriveClaimTiers` (./tiers.ts, whose header gives every rule). Checked:
//  1. the synthetic record fixtures/claims-map/tiers-a2p1.entries.json is
//     exactly what ./tiers.testkit.ts builds, and round-trips through the
//     record's parser;
//  2. the tiers of that record equal fixtures/claims-map/tiers-a2p1.expected.json
//     byte for byte (the plan's "the fixture's expected file is met literally");
//  3. hand-written literal rows of what the fixture exists to show, and the
//     rules no fixture row reaches (TD7, the student's own events, layers,
//     stamps, a record of exploration only).
// HAZBOT_WRITE_FIXTURES=1 rewrites (1) and (2) instead of checking them.
import { readFileSync, writeFileSync } from "node:fs";
import { FLOOD_CLAIM_MAP, WILDFIRE_CLAIM_MAP, type ClaimMap, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { exportJsonl, parseJsonl } from "../evidence/export";
import { entriesText } from "../sims/flooding-model/seen-enough.testkit";
import { CLAIMS_DIR } from "./load.testkit";
import { MISMATCH_WORDS, deriveClaimTiers, type AttendedPiece, type ClaimTiers, type ExposedPiece } from "./tiers";
import { tiersA2p1 } from "./tiers.testkit";

const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const ENTRIES = new URL("tiers-a2p1.entries.json", CLAIMS_DIR);
const EXPECTED = new URL("tiers-a2p1.expected.json", CLAIMS_DIR);
const load = (): EvidenceEntry[] => JSON.parse(readFileSync(ENTRIES, "utf8")) as EvidenceEntry[];
const claimOf = (entries: readonly EvidenceEntry[], id: string, map: ClaimMap = FLOOD_CLAIM_MAP): ClaimTiers => deriveClaimTiers(entries, map)!.claims.find((c) => c.id === id)!;

// One exposed piece as a row: produced (kind, run numbers) or a moment (condition, how, startedSeq, run, seq, hour, with).
const exposedRow = (x: ExposedPiece): unknown[] =>
  x.source === "produced"
    ? ["produced", x.piece.kind, ...(x.piece.kind === "runs" ? x.piece.runs.map((r) => r.run) : [x.piece.run.run])]
    : ["seen-enough", x.condition, x.how, x.startedSeq, x.run, x.seq, x.hour, x.with];
const signalsRow = (a: AttendedPiece): string[] => a.signals.map((s) => `${s.signal}@${s.seq}${s.which === null ? "" : `:${s.which}`}`);

describe("the tiers fixture (synthetic)", () => {
  it("the entries on disk are exactly what the builder builds", () => {
    const text = entriesText(tiersA2p1());
    if (WRITE) writeFileSync(ENTRIES, text);
    expect(readFileSync(ENTRIES, "utf8")).toBe(text);
  });

  it("round-trips through the record's parser byte for byte", () => {
    const jsonl = load().map((e) => JSON.stringify(e)).join("\n") + "\n";
    expect(exportJsonl(parseJsonl(jsonl))).toBe(jsonl);
  });

  it("the tiers equal the committed expected file exactly; identical on two derivations", () => {
    const text = JSON.stringify(deriveClaimTiers(load()), null, 2) + "\n";
    if (WRITE) writeFileSync(EXPECTED, text);
    expect(readFileSync(EXPECTED, "utf8")).toBe(text);
    expect(JSON.stringify(deriveClaimTiers(load()), null, 2) + "\n").toBe(text);
  });

  it("only six claims have anything; every other claim's tiers are empty lists", () => {
    const t = deriveClaimTiers(load())!;
    const any = t.claims.filter((c) => c.exposed.length + c.attended.length + c.attested.length + c.mismatches.length + c.statedNothingBehind.length > 0);
    // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-11/12; docs/completion/020-CG2.md; was the six without
    // ST-F-012 and ST-F-013): run 1 (heavy, medium storm, medium water, past) meets ST-F-013's within-run hold, so it and
    // ST-F-012 (which reads ST-F-013's reveal) have exposed pieces. The test's title keeps its old count.
    expect(any.map((c) => c.id)).toEqual(["ST-F-001", "ST-F-002", "ST-F-005", "ST-F-009", "ST-F-012", "ST-F-013", "ST-F-032", "ST-F-042"]);
  });

  it("exposed: produced pieces and seen-enough moments side by side, in the order they came to exist", () => {
    const e = load();
    expect(claimOf(e, "ST-F-042").exposed.map(exposedRow)).toEqual([
      ["produced", "within-run", 1],
      ["seen-enough", "C", "natural end", 3, 1, 5, 72, []],
      ["seen-enough", "C", "pause", 12, 2, 13, 96, []],
      ["produced", "within-run", 2],
      ["seen-enough", "C", "cut", 30, null, 31, 96, []],
    ]);
    expect(claimOf(e, "ST-F-001").exposed.map(exposedRow)).toEqual([
      ["seen-enough", "B", "pause", 12, 2, 13, 97, []],
      ["produced", "within-run", 2],
      ["seen-enough", "B", "cut", 30, null, 31, 97, []],
    ]);
    expect(claimOf(e, "ST-F-005").exposed.map(exposedRow)).toEqual([
      ["seen-enough", "A", "pause", 12, 2, 13, 97, [3]],
      ["produced", "runs", 1, 2],
      ["seen-enough", "A", "cut", 30, null, 31, 97, [3]],
    ]);
  });

  it("attended: run 2's pieces only; run 1 (nothing done; the graph chosen while it showed on load) and run 3 (cut; slider after the cut; graph after the return) stay exposed", () => {
    const e = load();
    const f042 = claimOf(e, "ST-F-042");
    expect(f042.attended.map((a) => exposedRow(a.exposed))).toEqual([
      ["seen-enough", "C", "pause", 12, 2, 13, 96, []],
      ["produced", "within-run", 2],
    ]);
    // The pause at hour 101 (C first held at hour 96), the graph tab opened from gauge 1, the slider after the end.
    expect(f042.attended.map(signalsRow)).toEqual([
      ["pause-at-state@13", "display-opened@16:graph", "time-slider@20"],
      ["pause-at-state@13", "display-opened@16:graph", "time-slider@20"],
    ]);
    // ST-F-001 reads the map and the time slider, not the graph or gauge 1: no display signal.
    expect(claimOf(e, "ST-F-001").attended.map(signalsRow)).toEqual([
      ["pause-at-state@13", "time-slider@20"],
      ["pause-at-state@13", "time-slider@20"],
    ]);
    // The pair of runs 1 and 2: attended through run 2's signals, each naming run 2's start.
    const pair = claimOf(e, "ST-F-005").attended.find((a) => a.exposed.source === "produced")!;
    expect(pair.signals.map((s) => s.startedSeq)).toEqual([12, 12, 12]);
  });

  it("attested, mismatch and stated with nothing behind, each with its answer's stamp", () => {
    const e = load();
    // Plan 020, unit PA4 (named edit): a cited run may now be unfinished (no `citedRun`); these fixtures cite none.
    const row = (a: { seq: number; response: string; citedRun?: number; citedStartedSeq: number | null; assistance: string; supportSeq: number | null }) => [a.seq, a.response, a.citedRun, a.citedStartedSeq, a.assistance, a.supportSeq];
    const f042 = claimOf(e, "ST-F-042");
    expect(f042.attested.map(row)).toEqual([[8, "agree", 1, 3, "prompted-content", null]]);
    // Only run 1's pieces, as they stood before the answer (seq 8).
    expect(f042.attested[0]!.exposed.map(exposedRow)).toEqual([
      ["produced", "within-run", 1],
      ["seen-enough", "C", "natural end", 3, 1, 5, 72, []],
    ]);
    expect(claimOf(e, "ST-F-001").attested.map(row)).toEqual([[22, "agree", 2, 12, "prompted-content", null]]);
    // Run 1 alone holds no piece of ST-F-005; the pair with run 2 (and run 2's moment, `with` run 1) does.
    const f005 = claimOf(e, "ST-F-005");
    expect(f005.attested.map(row)).toEqual([[24, "disagree", 1, 3, "prompted-content", null]]);
    expect(f005.attested[0]!.exposed.map(exposedRow)).toEqual([
      ["seen-enough", "A", "pause", 12, 2, 13, 97, [3]],
      ["produced", "runs", 1, 2],
    ]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was a mismatch ("ST-F-032 holds a short
    // storm; run 1 was a medium one"); with no hold, run 1 (medium) flooded after its rain stopped, so it exposes
    // ST-F-032 exactly as it does ST-F-042 and the answer citing it is attested.
    const f032 = claimOf(e, "ST-F-032");
    expect(f032.attested.map(row)).toEqual([[26, "agree", 1, 3, "prompted-content", null]]);
    expect(f032.attested[0]!.exposed.map(exposedRow)).toEqual([
      ["produced", "within-run", 1],
      ["seen-enough", "C", "natural end", 3, 1, 5, 72, []],
    ]);
    expect(f032.mismatches).toEqual([]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the fixture has no mismatch left, so one is
    // made here: the same answer (seqs 25/26) put on ST-F-001, which run 1 does not expose (its pieces are run 2's).
    const onF001 = e.map((x) => (x.kind === "statement" && (x.seq === 25 || x.seq === 26) ? ({ ...x, statementId: "ST-F-001" } as EvidenceEntry) : x));
    expect(claimOf(onF001, "ST-F-001").mismatches).toEqual([
      { page: "a2p1", seq: 26, posedSeq: 25, response: "agree", assistance: "prompted-content", supportSeq: null, mismatch: "cited does not match exposed", citedRun: 1, citedStartedSeq: 3 },
    ]);
    expect(MISMATCH_WORDS).toBe("cited does not match exposed");
    expect(claimOf(e, "ST-F-009").statedNothingBehind).toEqual([
      { page: "a2p1", seq: 28, posedSeq: 27, response: "disagree", noEvidence: "not-seen-yet", assistance: "prompted-content", supportSeq: null },
    ]);
  });
});

describe("the rules no fixture row reaches", () => {
  const set = (entries: EvidenceEntry[], seq: number, patch: Record<string, unknown>): EvidenceEntry[] =>
    entries.map((e) => (e.seq === seq ? ({ ...e, ...patch } as EvidenceEntry) : e));

  it("TD7: the graph tab showing on load is never attention (seq 4, during run 1; seq 38, after a return); a tab opened after a reset is not about the run before it (seq 11)", () => {
    const e = load();
    const seqs = deriveClaimTiers(e)!.claims.flatMap((c) => c.attended.flatMap((a) => a.signals.map((s) => s.seq)));
    expect(seqs).not.toContain(4);
    expect(seqs).not.toContain(11);
    expect(seqs).not.toContain(38);
    // Run 1's pieces of ST-F-042 (it reads the graph) stay exposed only.
    expect(claimOf(e, "ST-F-042").attended.some((a) => (a.exposed.source === "produced" ? a.exposed.piece.kind === "within-run" && a.exposed.piece.run.startedSeq === 3 : a.exposed.startedSeq === 3))).toBe(false);
    // Had the tab showing been gauge 1 (seq 4 then changes it), run 1 would be attended: the rule is the tab showing.
    const fromGauge = e.flatMap((x) => (x.seq === 4 ? [{ ...x, data: { value: "gauge1" } } as EvidenceEntry, { ...x, seq: 4.5 } as EvidenceEntry] : [x]));
    expect(claimOf(fromGauge, "ST-F-042").attended.map((a) => signalsRow(a)[0])[0]).toBe("display-opened@4.5:graph");
    // With seq 15 (gauge 1) removed, seq 16 names the tab already showing: no display signal for run 2.
    const without15 = e.filter((x) => x.seq !== 15);
    expect(claimOf(without15, "ST-F-042").attended.flatMap(signalsRow)).not.toContain("display-opened@16:graph");
  });

  it("only the student's own events count: a tab Hazbot's action opened (actor hazbot) is no signal, and it still sets the tab showing", () => {
    const e = set(load(), 16, { actor: "hazbot" });
    expect(claimOf(e, "ST-F-042").attended.map(signalsRow)).toEqual([
      ["pause-at-state@13", "time-slider@20"],
      ["pause-at-state@13", "time-slider@20"],
    ]);
  });

  it("a map layer counts for a claim whose reveal reads the maps display", () => {
    const e = set(load(), 15, { name: "MapLayerChanged", data: { value: "street" } });
    // ST-F-042 reads the graph only: the layer is no signal for it.
    expect(claimOf(e, "ST-F-042").attended[0]!.signals.map((s) => s.which)).toEqual([null, null]);
    // The same claim with its reveal reading the maps display instead.
    const map: ClaimMap = {
      ...FLOOD_CLAIM_MAP,
      claims: FLOOD_CLAIM_MAP.claims.map((c) =>
        c.id === "ST-F-042" && c.reveal.kind === "conditions" ? { ...c, reveal: { ...c.reveal, read: c.reveal.read.map((r) => ({ ...r, display: "maps" })) } } : c,
      ),
    };
    expect(claimOf(e, "ST-F-042", map).attended.map(signalsRow)).toEqual([
      ["pause-at-state@13", "display-opened@15:layer:street", "time-slider@20"],
      ["pause-at-state@13", "display-opened@15:layer:street", "time-slider@20"],
    ]);
  });

  it("every piece and signal keeps its assistance stamp", () => {
    const e = set(set(load(), 12, { assistance: "cued", supportSeq: 9 }), 20, { assistance: "cued", supportSeq: 9 });
    const f042 = claimOf(e, "ST-F-042");
    const moment = f042.exposed.find((x) => x.source === "seen-enough" && x.startedSeq === 12)!;
    expect(moment.source === "seen-enough" && [moment.assistance, moment.supportSeq]).toEqual(["cued", 9]);
    const produced = f042.exposed.find((x) => x.source === "produced" && x.piece.kind === "within-run" && x.piece.run.startedSeq === 12)!;
    expect(produced.source === "produced" && produced.piece.kind === "within-run" && [produced.piece.run.assistance, produced.piece.run.supportSeq]).toEqual(["cued", 9]);
    expect(f042.attended[0]!.signals.map((s) => [s.signal, s.assistance, s.supportSeq])).toEqual([
      ["pause-at-state", "unaided", null],
      ["display-opened", "unaided", null],
      ["time-slider", "cued", 9],
    ]);
  });

  it("a pause before the condition's first hour is no signal", () => {
    // The pause read at hour 101 says hour 90 instead (before C at 96 and B at 97): the read itself is unchanged.
    const e = load().map((x) => {
      if (x.seq !== 13 || x.kind !== "student-event") return x;
      const d = x.data as { outcome: Record<string, unknown> };
      return { ...x, data: { ...d, outcome: { ...d.outcome, timeInHours: 90 } } } as EvidenceEntry;
    });
    expect(claimOf(e, "ST-F-042").attended.map(signalsRow)[0]).toEqual(["display-opened@16:graph", "time-slider@20"]);
  });

  it("exploration alone is never negative evidence: a visit with tabs, a layer and the slider and no run gives every claim empty tiers", () => {
    const only = load().filter((x) => x.seq <= 2 || x.seq === 15 || x.seq === 16 || x.seq === 20);
    const t = deriveClaimTiers(only)!;
    for (const c of t.claims) {
      expect([c.exposed, c.attended, c.attested, c.mismatches, c.statedNothingBehind]).toEqual([[], [], [], [], []]);
    }
  });

  it("no claim table: null; a wildfire table is refused, not misread", () => {
    expect(deriveClaimTiers(load(), null)).toBeNull();
    expect(() => deriveClaimTiers(load(), WILDFIRE_CLAIM_MAP)).toThrow(/tiers are flood's/);
  });
});
