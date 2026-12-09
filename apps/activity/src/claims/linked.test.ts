// Plan 016, unit L5 (6b.3 done-when: "linkedPieces over companion-synthetic.jsonl yields exactly the pieces the test
// lists"): the pairs flood and the Lab link, the fixture's pieces (none: it holds no idea and no card answer), and a
// record built from the fixture with one idea carrying a Lab item and a flood item (one piece), a card answer citing a
// flood run only (no piece: a card cites runs, which are the host's, until unit L6b), and an idea with Lab items only
// (no piece).
import { readFileSync } from "node:fs";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { parseJsonl } from "../evidence/export";
import { COMPANION_FIXTURE } from "../evidence/frames.testkit";
import { FLOOD_LAB_LINKS } from "../curricula/geo-flood-678/lab";
import { linkPairs, linkedPieces } from "./linked";

const fixture = (): EvidenceEntry[] => [...parseJsonl(readFileSync(COMPANION_FIXTURE, "utf8"))];

const stamp = { assistance: "unaided", supportSeq: null } as const;
// Appends entries with the next seqs, on page `open`.
function extend(base: EvidenceEntry[], drafts: readonly Record<string, unknown>[]): EvidenceEntry[] {
  const out = [...base];
  for (const d of drafts) out.push({ seq: out.length + 1, at: 1796500001000 + out.length, rung: "open", ...d } as unknown as EvidenceEntry);
  return out;
}
const savedRun = (item: string, startedSeq: number, page: string, frame?: string) => ({
  kind: "saved", item, itemKind: "run", sessionId: "companion-synthetic-1", startedSeq, pausedSeq: null, page, pieces: [], reproducible: false, reason: "test", ...stamp, ...(frame ? { frame } : {}),
});
const think = (text: string, previousSeq: number | null = null, version = 1) => ({
  kind: "thinking", box: "think", version, previousSeq, text, because: "", frame: null, evidence: [], ideaSource: "own", kept: false, ...stamp,
});
const attach = (item: string, thinkingSeq: number) => ({ kind: "attachment", op: "attach", item, stance: "supports", thinkingSeq, ...stamp });

describe("linkedPieces (plan 016, unit L5)", () => {
  it("links flood and the Lab through DE-F-24 (ST-F-034 with ST-F-011) and DE-F-25 (ST-F-035 with ST-F-014), and no other edge", () => {
    expect(linkPairs(FLOOD_LAB_LINKS)).toEqual([
      { mechanism: "ST-F-034", effect: "ST-F-011", edge: "DE-F-24", mechanismSim: "lab", effectSim: "flooding-model" },
      { mechanism: "ST-F-035", effect: "ST-F-014", edge: "DE-F-25", mechanismSim: "lab", effectSim: "flooding-model" },
    ]);
  });

  it("fixtures/claims-map/companion-synthetic.jsonl: no piece (it holds no idea and no card answer)", () => {
    expect(linkedPieces(fixture(), FLOOD_LAB_LINKS)).toEqual([]);
  });

  it("an idea carrying a saved Lab span from a2p5 and a saved flood run: exactly one piece, ST-F-034 with ST-F-011, both sides attested", () => {
    const base = fixture(); // 26 entries
    const entries = extend(base, [
      savedRun("lab-span-1", 7, "a2p5", "lab"), // 27
      savedRun("flood-run-1", 3, "open"), // 28
      think("full ground makes the town flood"), // 29
      attach("lab-span-1", 29), // 30
      attach("flood-run-1", 29), // 31
      { kind: "statement", statementId: "ST-F-011", posedSeq: 31, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, ...stamp }, // 32
      think("the river only fills from the sky"), // 33
      attach("lab-span-1", 33), // 34
    ]);
    expect(linkedPieces(entries, FLOOD_LAB_LINKS)).toEqual([
      {
        source: "idea",
        seq: 29,
        statementId: null,
        pair: { mechanism: "ST-F-034", effect: "ST-F-011", edge: "DE-F-24", mechanismSim: "lab", effectSim: "flooding-model" },
        mechanismItems: [{ sim: "lab", frame: "lab", kind: "saved", ref: "lab-span-1", page: "a2p5" }],
        effectItems: [{ sim: "flooding-model", frame: null, kind: "saved", ref: "flood-run-1", page: "open" }],
        tiers: { mechanism: "attested", effect: "attested", link: "attested" },
      },
    ]);
  });

  it("a Lab item from a3p2 pairs with ST-F-035 and ST-F-014, not ST-F-034", () => {
    const entries = extend(fixture(), [savedRun("lab-span-p", 7, "a3p2", "lab"), savedRun("flood-run-1", 3, "open"), think("pavement"), attach("lab-span-p", 29), attach("flood-run-1", 29)]);
    expect(linkedPieces(entries, FLOOD_LAB_LINKS).map((p) => [p.pair.mechanism, p.pair.effect])).toEqual([["ST-F-035", "ST-F-014"]]);
  });
});

// Plan 020, unit CL1 (claims as cards): each statement's versions are read as wordings, as an idea's are; a piece names
// its statement; a change of form only ("Make this a Claim") is not a new wording, so it makes no second piece.
describe("linkedPieces over claim cards (plan 020, unit CL1)", () => {
  const claimVersion = (claim: string, form: "think" | "claim", text: string, previousSeq: number | null = null, version = 1) => ({ ...think(text, previousSeq, version), claim, form });
  it("two statements on one page: one piece each, naming its statement; a form-only version makes no second piece", () => {
    const entries = extend(fixture(), [
      savedRun("lab-span-1", 7, "a2p5", "lab"), // 27
      savedRun("flood-run-1", 3, "open"), // 28
      claimVersion("claim-1", "think", "full ground floods the town"), // 29
      attach("lab-span-1", 29), // 30
      attach("flood-run-1", 29), // 31
      claimVersion("claim-1", "claim", "full ground floods the town", 29, 2), // 32: Make this a Claim (form only)
      claimVersion("claim-2", "claim", "wet ground makes more runoff"), // 33
      attach("lab-span-1", 33), // 34
      attach("flood-run-1", 33), // 35
    ]);
    const pieces = linkedPieces(entries, FLOOD_LAB_LINKS);
    expect(pieces.map((p) => [p.seq, p.claim, p.pair.mechanism])).toEqual([
      [29, "claim-1", "ST-F-034"],
      [33, "claim-2", "ST-F-034"],
    ]);
  });
  it("an idea without a claim (every record before CL1) has no `claim` key on its piece", () => {
    const entries = extend(fixture(), [savedRun("lab-span-1", 7, "a2p5", "lab"), savedRun("flood-run-1", 3, "open"), think("x"), attach("lab-span-1", 29), attach("flood-run-1", 29)]);
    const [p] = linkedPieces(entries, FLOOD_LAB_LINKS);
    expect(p).toBeDefined();
    expect("claim" in p!).toBe(false);
  });
});
