// Wildfire's extractor (plan 010, C4): every descriptor wildfire can emit has a
// record where it fires and one where it does not. Shared descriptors
// (statements, runs) are exercised here; flood's own are in
// sims/flooding-model/reporting/extractor.test.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DESCRIPTORS, itemProblem, readCtRuleSet, weigh, type EvidenceItem } from "@hazbot/reporting";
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

// The owner's ruling on rule set version 2 (docs/completion/C5.md, "Two further
// rulings on version 2"): a statement the learner tested before answering
// counts as independent work, so the chain carries the stamp of the learner's
// own run, not of the answers (which plan 007's card stamps prompted-content).
describe("wildfire: assistance on the tested chain", () => {
  const chain = (runAssistance: "unaided" | "cued") =>
    two((b) => {
      const p = b.pose("ST-W-001");
      b.wonder(p, "ST-W-001");
      b.run({ zones: [{ drought: MED }, {}], assistance: runAssistance });
      b.answer(p, "ST-W-001", "agree", [1]);
    });
  // The builder's agree answer is unaided; make both answers prompted-content, as the card does.
  const asCard = (b: WildfireRecordBuilder): WildfireRecordBuilder => {
    for (let i = 0; i < b.entries.length; i++) {
      const e = b.entries[i]!;
      if (e.kind === "statement" && e.response !== null) b.entries[i] = { ...e, assistance: "prompted-content" };
    }
    return b;
  };
  const rs2 = readCtRuleSet(JSON.parse(readFileSync(new URL("../../../../../../packages/reporting/rules/ct-rules-2.json", import.meta.url), "utf8")));
  const rate41 = (items: readonly EvidenceItem[]) => weigh(rs2, "4.1", items.filter((i) => i.bearsOn.some((r) => r.indicator === "4.1")), true);

  it("an unaided run makes the chain unaided although both answers are prompted-content", () => {
    const b = asCard(chain("unaided"));
    const answers = b.entries.filter((e) => e.kind === "statement" && e.response !== null);
    expect(answers.map((e) => (e as { assistance: string }).assistance)).toEqual(["prompted-content", "prompted-content"]);
    const [item] = fired(b, "tested-statement-before-answering");
    expect(item!.assistance).toBe("unaided");
    // The answers keep the answer's stamp.
    expect(fired(b, "wondered-about-a-statement")[0]!.assistance).toBe("prompted-content");
    expect(fired(b, "cited-runs-for-a-statement")[0]!.assistance).toBe("prompted-content");
    expect(fired(b, "cited-run-bearing-on-claim")[0]!.assistance).toBe("prompted-content");
  });

  it("a cued run makes the chain cued (the run's own stamp, never a fixed unaided)", () => {
    const b = asCard(chain("cued"));
    expect(fired(b, "tested-statement-before-answering")[0]!.assistance).toBe("cued");
    expect(fired(b, "ran-after-wondering")[0]!.assistance).toBe("cued");
  });

  it("ran-after-framing-an-idea takes the run's stamp too", () => {
    const b = two((x) => x.thinking({ variable: "drought", outcome: "spread", direction: "increase" }), (x) => x.run({ assistance: "cued" }));
    expect(fired(b, "ran-after-framing-an-idea")[0]!.assistance).toBe("cued");
  });

  it("under rule set version 2 the unaided chain reaches 4.1 Analyzing and the cued one stays at Exploring", () => {
    expect(rs2.version).toBe(2);
    expect(rate41(extract(asCard(chain("unaided"))))).toMatchObject({ state: "level", level: "Analyzing", rule: "4.1-analyzing-tested-a-statement-unaided" });
    expect(rate41(extract(asCard(chain("cued"))))).toMatchObject({ state: "level", level: "Exploring", rule: "4.1-exploring-tested-a-statement" });
  });
});

// Plan 010, unit C10: the card may now cite two runs in one answer, and (with
// the page switch `certainty=1`) carry the student's certainty. The shared
// statement extractor (packages/reporting/src/statements.ts) already read
// every cited run; nothing in it changed. These tests pin what a two-run
// answer yields, and that a certainty is carried by no item and read by no
// rule in this unit.
describe("C10: two cited runs, and a certainty, in wildfire's items", () => {
  // ST-W-001 is an effect claim. Two runs, each with identical zones, that
  // differ from each other in one setting (drought).
  const record = (cite: readonly number[], certainty?: string) =>
    two(
      (b) => b.run(),
      (b) => b.run({ zones: [{ drought: MED }, { drought: MED }] }),
      (b) => {
        const seq = b.answer(b.pose("ST-W-001"), "ST-W-001", "disagree", cite);
        if (certainty !== undefined) b.entries[seq - 1] = { ...b.entries[seq - 1]!, certainty } as never;
      },
    );

  it("both runs are read, whatever order the student chose: their seqs are on the citation items", () => {
    // seqs: session 1, rung 2, run 1 = 3-4, run 2 = 5-6, posing 7, answer 8
    for (const order of [[1, 2], [2, 1]]) {
      const [cited] = fired(record(order), "cited-runs-for-a-statement");
      // An item's seqs are sorted (the item builder's rule), so the order chosen
      // is the record's, not the item's.
      expect(cited!.seqs).toEqual([3, 4, 5, 6, 7, 8]);
    }
    expect(fired(record([2, 1]), "cited-runs-for-a-statement")).toHaveLength(1);
  });

  it("a pair of cited runs differing in one setting bears on an effect claim, where either run alone does not (design rule 2)", () => {
    expect(fired(record([1, 2]), "cited-run-bearing-on-claim").map((i) => i.claim)).toEqual([{ statementId: "ST-W-001", claimKind: "effect", bearsOnClaim: true }]);
    expect(fired(record([1]), "cited-run-bearing-on-claim")).toEqual([]);
    expect(fired(record([2]), "cited-run-bearing-on-claim")).toEqual([]);
    // Citing run 1 when run 2 was the latest: one "earlier run" item, for run 1 only.
    expect(fired(record([2, 1]), "cited-an-earlier-run").map((i) => i.seqs)).toEqual([[3, 4, 7, 8]]);
  });

  it("a certainty on the answer changes no item: the same items, and no item key names it", () => {
    for (const c of ["not-sure", "a-little-sure", "fairly-sure", "very-sure"]) {
      const withIt = extract(record([2, 1], c));
      expect(withIt).toEqual(extract(record([2, 1])));
      expect(JSON.stringify(withIt)).not.toContain("certainty");
      expect(JSON.stringify(withIt)).not.toContain(c);
    }
  });
});
