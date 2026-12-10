// Plan 020, unit FD1 (docs/completion/020-FD1.md): the matcher from a student's starter to claim-map claims, over the
// WHOLE starter vocabulary, the table's derivation from the authored claims file, and the holdings fold.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FLOOD_CLAIM_MAP, FLOOD_STARTER_WORDS, type EvidenceEntry, type ThinkingStarter } from "@hazbot/contracts";
import { floodAdapter } from "../../sims/flooding-model/adapter";
import { DEFAULTS_PROFILE } from "../../defaults";
import { FADE_PARAM, FLOOD_FADE_DIRECTIONS, FLOOD_FADE_OUTCOMES, FLOOD_FADE_RELATIONS, FLOOD_FADE_VARIABLES, coveredClaims, fadeOn, fadeRelationsOf, floodFadeCovers, heldStarters, matchStarter } from "./flood-fade";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const AUTHORED = JSON.parse(readFileSync(path.join(ROOT, "docs/pedagogy/store/authored/claims-flood.json"), "utf8")) as { claims: Parameters<typeof fadeRelationsOf>[0] };
const vocab = floodAdapter.starterVocabulary!;

// Every starter of flood's vocabulary (5 variables x 2 outcomes x 3 directions = 30) and what it matches. A starter not
// listed matches nothing.
const EXPECTED: Record<string, string> = {
  "rain-amount/flooded-area/increase": "ST-F-026 same",
  "rain-amount/flooded-area/decrease": "ST-F-026 opposite",
  "rain-amount/flooded-area/stay-the-same": "ST-F-026 opposite",
  "starting-water-level/flooded-area/increase": "ST-F-010 opposite, ST-F-011 same",
  "starting-water-level/flooded-area/decrease": "ST-F-010 opposite, ST-F-011 opposite",
  "starting-water-level/flooded-area/stay-the-same": "ST-F-010 same, ST-F-011 opposite",
  // Named edit (plan 020 CG2, 2026-12-09: ST-F-016 entered as an effect record): each time-period row gains ST-F-016.
  "time-period/flooded-area/increase": "ST-F-014 same, ST-F-015 opposite, ST-F-016 opposite, ST-F-027 same",
  "time-period/flooded-area/decrease": "ST-F-014 opposite, ST-F-015 opposite, ST-F-016 opposite, ST-F-027 opposite",
  "time-period/flooded-area/stay-the-same": "ST-F-014 opposite, ST-F-015 same, ST-F-016 same, ST-F-027 opposite",
};

const all = (): ThinkingStarter[] => vocab.variables.flatMap((v) => vocab.outcomes.flatMap((outcome) => vocab.directions.map((direction) => ({ variable: v.id, outcome, direction }))));

describe("FD1 matcher: the table", () => {
  it("is the rule applied to the authored claims file (docs/pedagogy/store/authored/claims-flood.json), byte for byte", () => {
    expect(JSON.stringify(fadeRelationsOf(AUTHORED.claims))).toBe(JSON.stringify(FLOOD_FADE_RELATIONS));
  });
  it("speaks flood's starter vocabulary: its variables are the adapter's, and every outcome and direction it maps to is the adapter's", () => {
    expect(FLOOD_FADE_VARIABLES).toEqual(vocab.variables.map((v) => v.id));
    for (const o of Object.values(FLOOD_FADE_OUTCOMES)) expect(vocab.outcomes).toContain(o);
    expect(Object.values(FLOOD_FADE_DIRECTIONS).sort()).toEqual([...vocab.directions].sort());
    // Every id has a word row, so a student can choose it.
    for (const r of FLOOD_FADE_RELATIONS) {
      for (const id of [`W-ST-variable-${r.variable}`, `W-ST-outcome-${r.outcome}`, `W-ST-direction-${r.direction}`]) expect(FLOOD_STARTER_WORDS.some((w) => w.id === id)).toBe(true);
    }
  });
  it("names only claims of the flood claim map", () => {
    const ids = new Set(FLOOD_CLAIM_MAP.claims.map((c) => c.id));
    for (const r of FLOOD_FADE_RELATIONS) expect(ids.has(r.claim)).toBe(true);
  });
});

describe("FD1 matcher: the whole starter vocabulary", () => {
  it("30 starters; each matches exactly what EXPECTED says (none for river-stage, storm-length, levees)", () => {
    const starters = all();
    expect(starters).toHaveLength(30);
    const got: Record<string, string> = {};
    for (const s of starters) {
      const m = matchStarter(s);
      if (m.length > 0) got[`${s.variable}/${s.outcome}/${s.direction}`] = m.map((x) => `${x.claim} ${x.kind}`).join(", ");
    }
    expect(got).toEqual(EXPECTED);
  });
  it("covers = the 'same' matches only", () => {
    expect(floodFadeCovers({ variable: "time-period", outcome: "flooded-area", direction: "increase" })).toEqual(["ST-F-014", "ST-F-027"]);
    expect(floodFadeCovers({ variable: "time-period", outcome: "flooded-area", direction: "decrease" })).toEqual([]);
    expect(floodFadeCovers({ variable: "levees", outcome: "flooded-area", direction: "decrease" })).toEqual([]);
  });
  it("an id outside the vocabulary matches nothing", () => {
    expect(matchStarter({ variable: "rain", outcome: "flooded-area", direction: "increase" })).toEqual([]);
    expect(matchStarter({ variable: "rain-amount", outcome: "flood-area", direction: "increase" })).toEqual([]);
  });
});

let seq = 0;
const think = (rung: string, starter: ThinkingStarter | null, claim?: string, form: "think" | "claim" = "claim"): EvidenceEntry =>
  ({ seq: ++seq, at: seq * 1000, rung, kind: "thinking", box: "think", version: 1, previousSeq: null, text: "t", because: "", frame: null, evidence: [], ideaSource: "own", kept: false, assistance: "unaided", supportSeq: null, ...(starter ? { starter } : {}), ...(claim ? { claim, form } : {}) }) as unknown as EvidenceEntry;
const RAIN_UP: ThinkingStarter = { variable: "rain-amount", outcome: "flooded-area", direction: "increase" };
const TIME_SAME: ThinkingStarter = { variable: "time-period", outcome: "flooded-area", direction: "stay-the-same" };

describe("FD1 holdings: the starters the student holds now", () => {
  it("the latest version of each statement, 'I think' and 'I claim' alike", () => {
    const es = [think("a2p1", RAIN_UP, "claim-1", "think"), think("a2p1", TIME_SAME, "claim-2")];
    expect(heldStarters(es)).toEqual([RAIN_UP, TIME_SAME]);
    // Named edit (plan 020 CG2): was ["ST-F-026", "ST-F-015"]; ST-F-016 now shares ST-F-015's starter.
    expect([...coveredClaims(es)]).toEqual(["ST-F-026", "ST-F-015", "ST-F-016"]);
  });
  it("a later version with no starter (a hand edit dropped it) holds none", () => {
    expect(heldStarters([think("a2p1", RAIN_UP, "claim-1"), think("a2p1", null, "claim-1")])).toEqual([]);
  });
  it("the page's single idea (no `claim`, notebook off): its latest version on that page", () => {
    expect(heldStarters([think("a2p1", RAIN_UP), think("a3p4", TIME_SAME), think("a2p1", null)])).toEqual([TIME_SAME]);
  });
  it("other boxes and other kinds hold nothing", () => {
    const maybe = { ...(think("a2p1", RAIN_UP) as object), box: "maybe" } as unknown as EvidenceEntry;
    expect(heldStarters([maybe])).toEqual([]);
  });
});

describe("FD1 switch", () => {
  // Named edit (plan 020 unit AP2, the owner's round 2: "put `fade=1` in flood's profile"): was "fade=1, in no defaults
  // profile", with every profile asserted not to contain "fade".
  it("fade=1, in flood's defaults profile only", () => {
    expect(FADE_PARAM).toBe("fade");
    expect(fadeOn("?fade=1")).toBe(true);
    expect(fadeOn("?fade=0")).toBe(false);
    expect(fadeOn("")).toBe(false);
    for (const [sim, rows] of Object.entries(DEFAULTS_PROFILE)) expect([sim, rows.some(([k, v]) => k === "fade" && v === "1")]).toEqual([sim, sim === "flooding-model"]);
  });
});
