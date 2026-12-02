// Wildfire's extractor (plan 010, C4): every descriptor wildfire can emit has a
// record where it fires and one where it does not. Shared descriptors
// (statements, runs) are exercised here; flood's own are in
// sims/flooding-model/reporting/extractor.test.ts.
import { describe, expect, it } from "vitest";
import { DESCRIPTORS, itemProblem, type EvidenceItem } from "@hazbot/reporting";
import { wildfireExtractor, wildfireStatementsCompete } from "./extractor";
import { WildfireRecordBuilder } from "./records.testkit";

const extract = (b: WildfireRecordBuilder): readonly EvidenceItem[] => wildfireExtractor.extract(b.record());
const fired = (b: WildfireRecordBuilder, d: string): readonly EvidenceItem[] => extract(b).filter((i) => i.descriptor === d);

const MED = "Medium Drought";
const two = (...rest: ((b: WildfireRecordBuilder) => void)[]) => {
  const b = new WildfireRecordBuilder();
  for (const f of rest) f(b);
  return b;
};

// Each case: a record where the descriptor fires, and one where it does not.
const CASES: Record<string, { yes: () => WildfireRecordBuilder; no: () => WildfireRecordBuilder }> = {
  "ran-a-set-up": { yes: () => two((b) => b.run()), no: () => two((b) => b.event("SimulationStarted", { zones: [] })) },
  "ran-pair-differing-in-one-variable": {
    yes: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED }, {}] })),
    no: () => two((b) => b.run(), (b) => b.run()),
  },
  "ran-pair-differing-in-two-variables": {
    yes: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED, vegetation: "Grass" }, {}] })),
    no: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED }, {}] })),
  },
  "ran-pair-differing-in-several-variables": {
    yes: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED, vegetation: "Grass", terrain: "Foothills" }, {}] })),
    no: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED, vegetation: "Grass" }, {}] })),
  },
  "repeated-a-set-up": {
    yes: () => two((b) => b.run(), (b) => b.run()),
    no: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED }, {}] })),
  },
  "tried-same-change-under-two-circumstances": {
    yes: () =>
      two(
        (b) => b.run(),
        (b) => b.run({ zones: [{ drought: MED }, {}] }),
        (b) => b.run({ wind: { speed: 5, direction: 0 } }),
        (b) => b.run({ zones: [{ drought: MED }, {}], wind: { speed: 5, direction: 0 } }),
      ),
    no: () =>
      two(
        (b) => b.run(),
        (b) => b.run({ zones: [{ drought: MED }, {}] }),
        (b) => b.run({ wind: { speed: 5, direction: 0 } }),
      ),
  },
  "returned-to-an-earlier-set-up": {
    yes: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED }, {}] }), (b) => b.run()),
    no: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED }, {}] }), (b) => b.run({ zones: [{ drought: "No Drought" }, {}] })),
  },
  "touched-materials-by-varying-a-setting": {
    yes: () => two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED }, {}] })),
    no: () => two((b) => b.run(), (b) => b.run()),
  },
  "touched-space-by-varying-a-setting": {
    yes: () => two((b) => b.run(), (b) => b.run({ zones: [{ terrain: "Foothills" }, { terrain: "Foothills" }] })),
    // Wind speed is `undecided`: varying it alone touches no dimension.
    no: () => two((b) => b.run(), (b) => b.run({ wind: { speed: 5, direction: 0 } })),
  },
  "ran-zones-differing-in-one-variable": {
    yes: () => two((b) => b.run({ zones: [{ drought: MED }, {}] })),
    no: () => two((b) => b.run()),
  },
  "ran-zones-differing-in-two-variables": {
    yes: () => two((b) => b.run({ zones: [{ drought: MED, vegetation: "Grass" }, {}] })),
    no: () => two((b) => b.run({ zones: [{ drought: MED }, {}] })),
  },
  "ran-zones-differing-in-several-variables": {
    yes: () => two((b) => b.run({ zones: [{ drought: MED, vegetation: "Grass", terrain: "Foothills" }, {}] })),
    no: () => two((b) => b.run({ zones: [{ drought: MED, vegetation: "Grass" }, {}] })),
  },
  "opened-the-graph": {
    yes: () => two((b) => b.event("ChartTabShown")),
    // Opened by Hazbot, not the student: a display counts only when the student opened it.
    no: () => two((b) => b.event("ChartTabShown", null, "hazbot")),
  },
  "toggled-the-graph-range": {
    yes: () => two((b) => b.event("GraphDataRangeToggled", { showAll: true })),
    no: () => two((b) => b.event("GraphDataRangeToggled", { showAll: true }, "hazbot")),
  },
  "opened-the-vegetation-key": {
    yes: () => two((b) => b.event("VegetationKeyShown")),
    no: () => two((b) => b.event("VegetationKeyShown", null, "hazbot")),
  },
  "touched-materials-in-a-framed-idea": {
    yes: () => two((b) => b.thinking({ variable: "drought", outcome: "intensity", direction: "increase" })),
    no: () => two((b) => b.thinking({ variable: "wind-speed", outcome: "intensity", direction: "increase" })),
  },
  "touched-space-in-a-framed-idea": {
    yes: () => two((b) => b.thinking({ variable: "terrain", outcome: "intensity", direction: "increase" })),
    no: () => two((b) => b.thinking({ variable: "wind-speed", outcome: "intensity", direction: "increase" })),
  },
  "touched-time-in-a-framed-idea": {
    yes: () => two((b) => b.wonder(b.pose("ST-W-001"), "ST-W-001", { variable: "wind-speed", outcome: "spread", direction: "increase" })),
    no: () => two((b) => b.wonder(b.pose("ST-W-001"), "ST-W-001", { variable: "wind-speed", outcome: "intensity", direction: "increase" })),
  },
  "wondered-about-a-statement": {
    yes: () => two((b) => b.wonder(b.pose("ST-W-001"), "ST-W-001")),
    no: () => two((b) => b.pose("ST-W-001")),
  },
  "ran-after-wondering": {
    yes: () => two((b) => b.wonder(b.pose("ST-W-001"), "ST-W-001"), (b) => b.run()),
    no: () => two((b) => b.run(), (b) => b.wonder(b.pose("ST-W-001"), "ST-W-001")),
  },
  "ran-after-framing-an-idea": {
    yes: () => two((b) => b.thinking({ variable: "drought", outcome: "spread", direction: "increase" }), (b) => b.run()),
    no: () => two((b) => b.thinking(null), (b) => b.run()),
  },
  "cited-runs-for-a-statement": {
    yes: () => two((b) => b.run(), (b) => b.answer(b.pose("ST-W-001"), "ST-W-001", "agree", [1])),
    no: () => two((b) => b.run(), (b) => b.wonder(b.pose("ST-W-001"), "ST-W-001")),
  },
  "cited-run-bearing-on-claim": {
    // ST-W-001 is an effect claim: zones differing in one setting bear on it.
    yes: () => two((b) => b.run({ zones: [{ drought: MED }, {}] }), (b) => b.answer(b.pose("ST-W-001"), "ST-W-001", "agree", [1])),
    no: () => two((b) => b.run(), (b) => b.answer(b.pose("ST-W-001"), "ST-W-001", "agree", [1])),
  },
  "tested-statement-before-answering": {
    yes: () =>
      two((b) => {
        const p = b.pose("ST-W-001");
        b.wonder(p, "ST-W-001");
        b.run();
        b.answer(p, "ST-W-001", "agree", [1]);
      }),
    no: () =>
      two((b) => {
        b.run();
        const p = b.pose("ST-W-001");
        b.wonder(p, "ST-W-001");
        b.answer(p, "ST-W-001", "agree", [1]);
      }),
  },
  "answered-competing-statements": {
    yes: () => two((b) => b.wonder(b.pose("ST-W-001"), "ST-W-001"), (b) => b.wonder(b.pose("ST-W-003"), "ST-W-003")),
    no: () => two((b) => b.wonder(b.pose("ST-W-001"), "ST-W-001"), (b) => b.wonder(b.pose("ST-W-011"), "ST-W-011")),
  },
  "disagreed-with-a-misconception-citing-a-run": {
    yes: () => two((b) => b.run(), (b) => b.answer(b.pose("ST-W-003"), "ST-W-003", "disagree", [1])),
    no: () => two((b) => b.run(), (b) => b.answer(b.pose("ST-W-003"), "ST-W-003", "agree", [1])),
  },
  "answered-a-statement-about-model-limits": {
    yes: () => two((b) => b.wonder(b.pose("ST-W-047"), "ST-W-047")),
    no: () => two((b) => b.wonder(b.pose("ST-W-001"), "ST-W-001")),
  },
  "cited-an-earlier-run": {
    yes: () => two((b) => b.run(), (b) => b.run(), (b) => b.answer(b.pose("ST-W-001"), "ST-W-001", "agree", [1])),
    no: () => two((b) => b.run(), (b) => b.run(), (b) => b.answer(b.pose("ST-W-001"), "ST-W-001", "agree", [2])),
  },
  "cited-a-run-in-the-thinking-box": {
    yes: () => two((b) => b.run(), (b) => b.thinking(null, [1])),
    no: () => two((b) => b.run(), (b) => b.thinking(null, [])),
  },
};

describe("wildfire: each descriptor fires on one record and not on another", () => {
  it("every descriptor wildfire can emit has a case", () => {
    const wildfire = DESCRIPTORS.filter((d) => (d.sims as readonly string[]).includes("wildfire-model")).map((d) => d.id);
    expect(Object.keys(CASES).sort()).toEqual([...wildfire].sort());
  });
  for (const [id, c] of Object.entries(CASES)) {
    it(id, () => {
      const yes = fired(c.yes(), id);
      expect(yes.length).toBeGreaterThan(0);
      for (const i of yes) expect(itemProblem(i)).toBeNull();
      expect(fired(c.no(), id)).toEqual([]);
    });
  }
});

describe("wildfire: what items carry", () => {
  it("the competing pair in the cases competes and the other does not", () => {
    expect(wildfireStatementsCompete("ST-W-001", "ST-W-003")).toBe(true);
    expect(wildfireStatementsCompete("ST-W-001", "ST-W-011")).toBe(false);
  });

  it("a cited run is offered for the statement's claim kind, flagged by whether it bears on it (design rule 2)", () => {
    const bearing = fired(CASES["cited-run-bearing-on-claim"]!.yes(), "cited-runs-for-a-statement")[0]!;
    expect(bearing.claim).toEqual({ statementId: "ST-W-001", claimKind: "effect", bearsOnClaim: true });
    const other = fired(CASES["cited-run-bearing-on-claim"]!.no(), "cited-runs-for-a-statement")[0]!;
    expect(other.claim).toEqual({ statementId: "ST-W-001", claimKind: "effect", bearsOnClaim: false });
    // An "about" statement gets no flag.
    const b = two((x) => x.run(), (x) => x.answer(x.pose("ST-W-002"), "ST-W-002", "agree", [1]));
    expect(fired(b, "cited-runs-for-a-statement")[0]!.claim).toEqual({ statementId: "ST-W-002", about: "procedure" });
  });

  it("condition and interaction claims: the same change under two circumstances bears on them, a single change does not", () => {
    const cite = (zones: RunZones) =>
      two(
        (b) => {
          for (const z of zones) b.run(z);
        },
        (b) => b.answer(b.pose("ST-W-010"), "ST-W-010", "disagree", zones.map((_, i) => i + 1)),
      );
    type RunZones = Parameters<WildfireRecordBuilder["run"]>[0][];
    const crossing: RunZones = [{}, { zones: [{ drought: MED }, {}] }, { wind: { speed: 5, direction: 0 } }, { zones: [{ drought: MED }, {}], wind: { speed: 5, direction: 0 } }];
    expect(fired(cite(crossing), "cited-run-bearing-on-claim")[0]!.claim).toEqual({ statementId: "ST-W-010", claimKind: "condition", bearsOnClaim: true });
    expect(fired(cite([{}, { zones: [{ drought: MED }, {}] }]), "cited-run-bearing-on-claim")).toEqual([]);
  });

  it("a mechanism claim is borne on by a cited run whose graph the student opened before answering", () => {
    const b = (graph: boolean) =>
      two(
        (x) => x.run(),
        (x) => {
          if (graph) x.event("ChartTabShown");
        },
        (x) => x.answer(x.pose("ST-W-012"), "ST-W-012", "disagree", [1]),
      );
    expect(fired(b(true), "cited-runs-for-a-statement")[0]!.claim).toMatchObject({ claimKind: "mechanism", bearsOnClaim: true });
    expect(fired(b(false), "cited-runs-for-a-statement")[0]!.claim).toMatchObject({ claimKind: "mechanism", bearsOnClaim: false });
  });

  it("the deduction chain names the prediction, the run and the answer as sequence numbers, and says nothing of whether it came true", () => {
    const [item] = fired(CASES["tested-statement-before-answering"]!.yes(), "tested-statement-before-answering");
    // pose 3, wonder 4, run 5-6, answer 7
    expect(item!.seqs).toEqual([3, 4, 5, 6, 7]);
    // Read from the descriptor list, never a copy of it (it gained 1.1 in rule set version 2's review).
    expect(item!.bearsOn).toEqual(DESCRIPTORS.find((d) => d.id === "tested-statement-before-answering")!.bearsOn);
    expect(item!.bearsOn.map((b) => b.indicator)).toEqual(["1.1", "1.3", "4.1"]);
    expect(Object.keys(item!).sort()).toEqual(["activity", "assistance", "at", "bearsOn", "claim", "descriptor", "id", "kind", "learner", "seqs", "sessionId"]);
  });

  it("a run with no tie to a claim counts as exploration (1.2), never as fact-checking (1.3)", () => {
    const items = extract(two((b) => b.run(), (b) => b.run({ zones: [{ drought: MED }, {}] })));
    expect(items.length).toBeGreaterThan(0);
    expect(items.some((i) => i.bearsOn.some((r) => r.indicator === "1.3"))).toBe(false);
    expect(items.some((i) => i.bearsOn.some((r) => r.indicator === "1.2"))).toBe(true);
  });

  it("the assistance is the stamp of the entry the item rests on", () => {
    const b = two((x) => x.event("ChartTabShown", null, "student", "cued"));
    expect(fired(b, "opened-the-graph")[0]!.assistance).toBe("cued");
    expect(fired(CASES["wondered-about-a-statement"]!.yes(), "wondered-about-a-statement")[0]!.assistance).toBe("prompted-content");
  });

  it("items on another page of the record are not this page's", () => {
    const b = two((x) => x.run());
    const items = wildfireExtractor.extract({ ...b.record(), activity: { sim: "wildfire-model", page: "a2p5" } });
    expect(items).toEqual([]);
  });
});
