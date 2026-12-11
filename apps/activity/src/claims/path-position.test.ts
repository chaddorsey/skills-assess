// Plan 018, unit F4 (docs/completion/018-F4.md): path positions
// (./path-position.ts, whose header gives every rule) and the flood
// snapshot's `claimTiers` part (./snapshot-part.ts `buildClaimTiersPart`).
// Checked:
//  1. the part for unit F3's synthetic record fixtures/claims-map/tiers-a2p1.entries.json
//     on a2p1 equals fixtures/claims-map/tiers-a2p1.claim-tiers.json byte for
//     byte (HAZBOT_WRITE_FIXTURES=1 rewrites it), and the literal position of
//     every claim on a2p1 and on a2p6;
//  2. one synthetic case for each position the fixture does not reach (P1,
//     P3, f5's one-arm P2) and for the mechanism rule of P6;
//  3. the snapshot carries the part only with `claimTiers: true`; its schema is
//     snapshot.claim-tiers.schema.json, generated (HAZBOT_WRITE_SCHEMA=1
//     rewrites it), exact; the facts and tiers schemas do not describe it;
//  4. the kinds come from the contracts claim-kinds table and agree with the map;
//  5. no key or string of the part is a score, level, rank or verdict.
import { readFileSync, writeFileSync } from "node:fs";
import {
  CLAIM_KIND_IDS,
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  STATEMENT_CLAIM_KINDS,
  type EvidenceEntry,
  type FloodClaimTiers,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { checkSchema } from "../engine/external/schema-check";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { buildFloodSnapshotSchema } from "../sims/flooding-model/facts/snapshot-schema";
import { HEAVY_LONG, HEAVY_MEDIUM, LiveRecord, curveSeries, prefixOf } from "../sims/flooding-model/seen-enough.testkit";
import { CLAIMS_DIR } from "./load.testkit";
import { buildClaimTiersPart } from "./snapshot-part";
import { cited } from "./tiers.testkit";

const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const ENTRIES = new URL("tiers-a2p1.entries.json", CLAIMS_DIR);
const EXPECTED = new URL("tiers-a2p1.claim-tiers.json", CLAIMS_DIR);
const SCHEMA_PATH = new URL("../sims/flooding-model/facts/snapshot.claim-tiers.schema.json", import.meta.url);
const SCHEMA_TEXT = JSON.stringify(JSON.parse(JSON.stringify(buildFloodSnapshotSchema({ claimTiers: true }))), null, 2) + "\n";
if (process.env.HAZBOT_WRITE_SCHEMA === "1") writeFileSync(SCHEMA_PATH, SCHEMA_TEXT);

const load = (): EvidenceEntry[] => JSON.parse(readFileSync(ENTRIES, "utf8")) as EvidenceEntry[];
const positions = (part: FloodClaimTiers): Record<string, string> =>
  Object.fromEntries(part.claims.map((c) => [c.id, c.position.position === c.position.path ? String(c.position.path) : `${c.position.position} (path ${c.position.path})`]));
const positionOf = (entries: readonly EvidenceEntry[], page: string, id: string) => buildClaimTiersPart(entries, page).claims.find((c) => c.id === id)!.position;

// The claims a2p1 cannot reveal: their reveal (or their counterpart's) does not list a2p1.
// Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was without ST-F-044): + ST-F-044 (cannotShow).
// Unit G4 (owner, 2026-12-08, P2 (a); was without ST-F-043): + ST-F-043 (cannotShow).
// Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-11/12; docs/completion/020-CG2.md; was without ST-F-012 and
// ST-F-013): ST-F-013 needs the three gauge tabs, which a2p1 does not have (not in its availableOn), and ST-F-012 reads
// ST-F-013's reveal.
const NOT_ON_A2P1 = ["ST-F-010", "ST-F-012", "ST-F-013", "ST-F-020", "ST-F-028", "ST-F-029", "ST-F-031", "ST-F-034", "ST-F-035", "ST-F-036", "ST-F-043", "ST-F-044"];

describe("the claim tiers part of the tiers fixture (synthetic)", () => {
  it("equals the committed expected file exactly; identical on two derivations", () => {
    const text = JSON.stringify(buildClaimTiersPart(load(), "a2p1"), null, 2) + "\n";
    if (WRITE) writeFileSync(EXPECTED, text);
    expect(readFileSync(EXPECTED, "utf8")).toBe(text);
    expect(JSON.stringify(buildClaimTiersPart(load(), "a2p1"), null, 2) + "\n").toBe(text);
  });

  it("the literal position of every claim on a2p1", () => {
    expect(positions(buildClaimTiersPart(load(), "a2p1"))).toEqual({
      // Agreed citing run 2, whose pause and natural end exposed it: attested, an effect.
      "ST-F-001": "P6",
      // Read through ST-F-001: run 2's pieces attended (pause, slider); no stance.
      "ST-F-002": "P5",
      // Runs 1 and 2 differ in one setting (storm length) and a run ended by itself: P2, nothing of the claim exposed.
      "ST-F-004": "P2",
      // Disagreed citing run 1, which holds the pair's piece: a stance linked to evidence (a rival statement; no label).
      "ST-F-005": "P6",
      "ST-F-006": "P2",
      "ST-F-008": "P2",
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was "stated-nothing-behind (path P2)"
      // (disagreed with "I haven't seen it yet"; nothing of it exposed anywhere). With no hold, runs 1-3 expose it as they
      // do ST-F-042 and run 2's pieces are attended: P5, and a stance with exposure behind it is not stated-nothing-behind.
      "ST-F-009": "P5",
      "ST-F-010": "null",
      "ST-F-011": "P2",
      // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses; docs/completion/020-CG2.md; was absent): ST-F-012 and
      // ST-F-013 (interaction; not offered on a2p1: no gauge tabs) have no position; ST-F-016 reads ST-F-014's reveal
      // and ST-F-017 reads ST-F-033's (both offered in part on a2p1), so P2 as ST-F-014.
      "ST-F-012": "null",
      "ST-F-013": "null",
      "ST-F-014": "P2",
      "ST-F-015": "P2",
      "ST-F-016": "P2",
      "ST-F-017": "P2",
      "ST-F-019": "P2",
      "ST-F-020": "null",
      "ST-F-021": "P2",
      "ST-F-023": "P2",
      "ST-F-026": "P2",
      "ST-F-027": "P2",
      "ST-F-028": "null",
      "ST-F-029": "null",
      "ST-F-030": "P2",
      "ST-F-031": "null",
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was "stated-nothing-behind (path P2)"
      // (agreed citing run 1, a mismatch). Run 1 (medium storm) now exposes it, so the answer is attested; an effect
      // needs no attended piece: P6.
      "ST-F-032": "P6",
      // Unit CG2 (plan 020, 2026-12-09, CG-01; was absent): ST-F-033, offered in part on a2p1 (missing time-period present).
      "ST-F-033": "P2",
      "ST-F-034": "null",
      "ST-F-035": "null",
      "ST-F-036": "null",
      // A mechanism: agreed citing run 1, whose pieces were not attended; run 2's were. P5, not P6.
      "ST-F-042": "P5",
      // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was absent): ST-F-044, a claim record the Flood
      // Explorer cannot show (cannotShow), so no position, as ST-F-035.
      // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was absent): ST-F-043, cannotShow, as ST-F-044.
      "ST-F-043": "null",
      "ST-F-044": "null",
    });
    for (const c of buildClaimTiersPart(load(), "a2p1").claims) expect(c.position.pageCanReveal).toBe(!NOT_ON_A2P1.includes(c.id));
  });

  it("the literal position of every claim on a2p6 (visited, no run): P0 where a2p6 can reveal it", () => {
    const p = positions(buildClaimTiersPart(load(), "a2p6"));
    // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was without ST-F-044): + ST-F-044 (cannotShow).
    // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was without ST-F-043): + ST-F-043 (cannotShow).
    const off = ["ST-F-028", "ST-F-029", "ST-F-031", "ST-F-035", "ST-F-036", "ST-F-043", "ST-F-044"];
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ["ST-F-009", "ST-F-032"]; both now
    // have exposed pieces on a2p1, so their stances are no longer "stated-nothing-behind" anywhere: P0 on a2p6 as the rest.
    const stated: string[] = [];
    for (const c of FLOOD_CLAIM_MAP.claims) {
      expect(p[c.id], c.id).toBe(off.includes(c.id) ? "null" : stated.includes(c.id) ? "stated-nothing-behind (path P0)" : "P0");
    }
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the "stated-nothing-behind (path P0)"
    // case the fixture no longer reaches, kept: the fixture's posings and answers alone (every run entry dropped), so
    // ST-F-009's "I haven't seen it yet" and ST-F-032's cited answer have nothing exposed behind them.
    const stancesOnly = load().filter((e) => e.kind === "statement" || e.kind === "session" || e.kind === "rung");
    for (const id of ["ST-F-009", "ST-F-032"]) expect(positions(buildClaimTiersPart(stancesOnly, "a2p6"))[id], id).toBe("stated-nothing-behind (path P0)");
  });
});

describe("positions the fixture does not reach", () => {
  it("P1: runs on the page, none past the peak (a run cut at hour 50, before the flood)", () => {
    const r = new LiveRecord("a2p1", "f4-p1");
    r.start({ storm: 2 }).cut("restart", 50, prefixOf(curveSeries(HEAVY_MEDIUM, 337), 46));
    const p = buildClaimTiersPart(r.entries(), "a2p1");
    expect(new Set(p.claims.filter((c) => c.position.pageCanReveal).map((c) => c.position.path))).toEqual(new Set(["P1"]));
  });

  it("P3: two runs differing in rain and storm length, no one-factor pair; exploration is no fault, nothing else changes", () => {
    const r = new LiveRecord("a2p1", "f4-p3");
    const kept = prefixOf(curveSeries(HEAVY_MEDIUM, 337), 46);
    r.start({ rain: "heavy", storm: 2 }).cut("restart", 50, kept);
    r.start({ rain: "medium", storm: 3 }).cut("restart", 50, kept);
    const p = buildClaimTiersPart(r.entries(), "a2p1");
    expect(new Set(p.claims.filter((c) => c.position.pageCanReveal).map((c) => c.position.path))).toEqual(new Set(["P3"]));
    // A third run changing one setting from the second makes a one-factor pair: no longer P3.
    r.start({ rain: "medium", storm: 2 }).cut("restart", 50, kept);
    expect(new Set(buildClaimTiersPart(r.entries(), "a2p1").claims.filter((c) => c.position.pageCanReveal).map((c) => c.position.path))).toEqual(new Set(["P1"]));
  });

  it("f5: an across-period claim with one arm seen is P2 where the same runs put other claims at P3", () => {
    const r = new LiveRecord("a2p1", "f4-f5");
    r.start({ rain: "medium", storm: 2, water: "medium" }).end(curveSeries(HEAVY_MEDIUM, 337)).restart();
    r.start({ rain: "heavy", storm: 3, water: "high" }).end(curveSeries(HEAVY_LONG, 337));
    const e = r.entries();
    // The runs differ in all three settings. Both are in the past period: an arm of ST-F-015 (past, present,
    // future; the rest held the same), and the second, Heavy, Long, High, is in ST-F-014's design (past, present).
    expect(positionOf(e, "a2p1", "ST-F-014").path).toBe("P2");
    expect(positionOf(e, "a2p1", "ST-F-015").path).toBe("P2");
    // ST-F-027 compares present and future: the past is no arm of it, so nothing of it is seen: P3.
    expect(positionOf(e, "a2p1", "ST-F-027").path).toBe("P3");
    expect(positionOf(e, "a2p1", "ST-F-004").path).toBe("P3");
    expect(positionOf(e, "a2p1", "ST-F-006").path).toBe("P3");
  });

  it("P6 for a mechanism needs a cited piece that was attended; for an effect a cited piece is enough", () => {
    const long = curveSeries(HEAVY_LONG, 337);
    const plain = new LiveRecord("a2p1", "f4-p6-plain");
    plain.start({ storm: 3 }).end(long);
    cited(plain, "ST-F-042", "agree", [1]);
    cited(plain, "ST-F-001", "agree", [1]);
    expect(positionOf(plain.entries(), "a2p1", "ST-F-042").path).toBe("P4");
    expect(positionOf(plain.entries(), "a2p1", "ST-F-001").path).toBe("P6");
    const paused = new LiveRecord("a2p1", "f4-p6-paused");
    paused.start({ storm: 3 }).pause(101, long).resume().end(long);
    cited(paused, "ST-F-042", "disagree", [1]);
    expect(positionOf(paused.entries(), "a2p1", "ST-F-042").path).toBe("P6");
  });

  it("a wonder states nothing: no stated-nothing-behind; an agree or disagree with nothing exposed is", () => {
    const r = new LiveRecord("a2p6", "f4-wonder");
    const pose = (id: string) => r.record.append({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null } as never).seq;
    r.record.append({ kind: "statement", statementId: "ST-F-034", posedSeq: pose("ST-F-034"), response: "wonder", evidence: [], prediction: { text: "invented", frame: null }, assistance: "prompted-content", supportSeq: null } as never);
    expect(positionOf(r.entries(), "a2p6", "ST-F-034")).toEqual({ pageCanReveal: true, path: "P0", position: "P0" });
    r.record.append({ kind: "statement", statementId: "ST-F-035", posedSeq: pose("ST-F-035"), response: "agree", evidence: [], noEvidence: "cannot-show", prediction: null, assistance: "prompted-content", supportSeq: null } as never);
    // ST-F-035 no run can show: no page can reveal it, and the stance has nothing behind it.
    expect(positionOf(r.entries(), "a2p6", "ST-F-035")).toEqual({ pageCanReveal: false, path: null, position: "stated-nothing-behind" });
  });
});

describe("the snapshot's claimTiers part", () => {
  const entries = load();

  it("only with claimTiers: true; tiers: true alone and no option are exactly what they were", () => {
    const off = JSON.stringify(buildFloodSnapshot(entries, "a2p1"));
    const tiers = JSON.stringify(buildFloodSnapshot(entries, "a2p1", undefined, { tiers: true }));
    expect("claimTiers" in JSON.parse(off)).toBe(false);
    expect("claimTiers" in JSON.parse(tiers)).toBe(false);
    const withPart = buildFloodSnapshot(entries, "a2p1", undefined, { claimTiers: true });
    expect(withPart.claimTiers).toEqual(buildClaimTiersPart(entries, "a2p1"));
    const { claimTiers: _c, ...rest } = withPart;
    expect(JSON.stringify(rest)).toBe(off);
    const both = buildFloodSnapshot(entries, "a2p1", undefined, { tiers: true, claimTiers: true });
    expect(Object.keys(both).slice(-2)).toEqual(["seenEnough", "claimTiers"]);
    const { claimTiers: _d, ...restBoth } = both;
    expect(JSON.stringify(restBoth)).toBe(tiers);
  });

  it("its schema is snapshot.claim-tiers.schema.json, generated; it is the tiers schema plus the claimTiers key", () => {
    expect(readFileSync(SCHEMA_PATH, "utf8")).toBe(SCHEMA_TEXT);
    const schema = JSON.parse(SCHEMA_TEXT);
    const tiers = JSON.parse(JSON.stringify(buildFloodSnapshotSchema({ tiers: true })));
    expect(schema.$id).toBe("hazbot-flood-snapshot.claim-tiers.schema.json");
    expect(Object.keys(schema.properties).at(-1)).toBe("claimTiers");
    const { claimTiers: _p, ...props } = schema.properties;
    expect(props).toEqual(tiers.properties);
    for (const [k, v] of Object.entries(tiers.$defs)) expect(schema.$defs[k], k).toEqual(v);
    expect(Object.keys(schema.$defs).filter((k) => !(k in tiers.$defs)).every((k) => k.startsWith("claimTiers-"))).toBe(true);
    // Neither earlier schema describes the key.
    expect(checkSchema(tiers, buildFloodSnapshot(entries, "a2p1", undefined, { claimTiers: true })).join(" | ")).toContain("unknown key claimTiers");
  });

  it("is exact against its schema, alone, with tiers and with the claims part; an extra key fails", () => {
    const schema = JSON.parse(SCHEMA_TEXT);
    const records: [EvidenceEntry[], string][] = [
      [entries, "a2p1"],
      [entries, "a2p6"],
      [readFileSync(new URL("stance-uncited-synthetic.jsonl", CLAIMS_DIR), "utf8").trim().split("\n").map((l) => JSON.parse(l) as EvidenceEntry), "a4p5"],
    ];
    for (const [e, page] of records) {
      expect(checkSchema(schema, buildFloodSnapshot(e, page, undefined, { claimTiers: true }))).toEqual([]);
      expect(checkSchema(schema, buildFloodSnapshot(e, page, { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS }, { tiers: true, claimTiers: true }))).toEqual([]);
    }
    const withPart = buildFloodSnapshot(entries, "a2p1", undefined, { claimTiers: true });
    const part = withPart.claimTiers!;
    const bad = { ...withPart, claimTiers: { ...part, claims: [{ ...part.claims[0]!, position: { ...part.claims[0]!.position, score: 1 } }, ...part.claims.slice(1)] } };
    expect(checkSchema(schema, bad).join(" | ")).toContain("unknown key score");
  });
});

describe("kinds", () => {
  it("every claim's kind is its row in the contracts claim-kinds table and equals the map's claimKind", () => {
    const part = buildClaimTiersPart(load(), "a2p1");
    for (const c of part.claims) {
      expect(c.kind).toEqual(STATEMENT_CLAIM_KINDS[c.id]);
      expect(c.kind).toEqual({ claim: FLOOD_CLAIM_MAP.claims.find((x) => x.id === c.id)!.claimKind });
      expect(CLAIM_KIND_IDS as readonly string[]).toContain((c.kind as { claim: string }).claim);
    }
  });
});

describe("no field of the part is a score, level, rank or verdict", () => {
  const parts = [buildClaimTiersPart(load(), "a2p1"), buildClaimTiersPart(load(), "a2p6")];

  it("no key is a score, level, rank, count or verdict word; no key names a node's kind (no rival label)", () => {
    const keys = new Set<string>();
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v !== null && typeof v === "object") for (const [k, x] of Object.entries(v)) (keys.add(k), walk(x));
    };
    parts.forEach(walk);
    const bad = [...keys].filter((k) => /^(score|level|percent|percentage|average|grade|rank|ranking|priority|weight|strength|count|total|correct|incorrect|right|wrong|error|mistake|good|bad|should|next|nextMove|recommended|verdict|mastery|met|threshold|confidence|certainty|nodeKind|misconception|rival|trueInModel)$/i.test(k));
    expect(bad).toEqual([]);
  });

  it("no string says right or wrong", () => {
    const strings = new Set<string>();
    const walk = (v: unknown) => {
      if (typeof v === "string") strings.add(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v !== null && typeof v === "object") Object.values(v).forEach(walk);
    };
    parts.forEach(walk);
    expect([...strings].filter((s) => /\b(right|wrong|correct|incorrect|error|mistake|misconception|fail|failed|pass|passed|score|grade|bad|good)\b/i.test(s))).toEqual([]);
  });
});
