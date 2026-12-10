// The offline replay (plan 010, unit C8): output over the repository's own
// fixtures is the same on two runs; every level rating names items of its own
// record, a rule and a rule set version; the two rule set versions are never
// mixed in one report; and a pinned summary of the version 2 counts, so a later
// change to an extractor or a rule shows up as a diff here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MixedRuleSetsError, assembleReport, readCtRuleSet, ruleSetLabel, type CtRuleSet } from "@hazbot/reporting";
import { repositoryFixtureInputs, ruleSetFile } from "./fixtures";
import { erStreamFiles, erStreamRecord } from "../../curricula/evolution-readiness/streams.testkit"; // Plan 023, unit EC10 (no old line)
import { formatReplay, replay, shortItemId } from "./replay";

const rules = (v: 1 | 2): CtRuleSet => readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(v), "utf8")));
const run = (v: 1 | 2) => replay(repositoryFixtureInputs(), rules(v));

describe("the replay over the repository's record fixtures", () => {
  // 11 wildfire since the merge of saved-runs added engine/saved-and-attached.jsonl (docs/completion/MERGE-005-012.md).
  it("replays 17 records: 11 wildfire and 6 flood, and flood yields evidence", () => {
    const r = run(2);
    expect(r.records.map((x) => x.record.activity.sim).filter((s) => s === "wildfire-model")).toHaveLength(11);
    const flood = r.records.filter((x) => x.record.activity.sim === "flooding-model");
    expect(flood).toHaveLength(6);
    expect(flood.reduce((n, x) => n + x.items.length, 0)).toBeGreaterThan(0);
  });

  it("gives identical output on two runs, for each rule set version", () => {
    for (const v of [1, 2] as const) {
      const a = formatReplay(run(v));
      const b = formatReplay(run(v));
      expect(b).toBe(a);
      expect(a).toContain(`rule set ct-rules@${v}`);
    }
  });

  it("every level rating names item ids present in its record's items, a rule id and a rule set version", () => {
    for (const v of [1, 2] as const) {
      const r = run(v);
      let levels = 0;
      for (const rec of r.records) {
        const ids = new Set(rec.items.map((i) => i.id));
        for (const x of rec.ratings.filter((x) => x.state === "level")) {
          levels++;
          expect(x.basis.length).toBeGreaterThan(0);
          for (const id of x.basis) expect(ids.has(id)).toBe(true);
          expect(x.rule).not.toBe("");
          expect(x.ruleSet).toEqual({ id: "ct-rules", version: v });
        }
      }
      expect(levels).toBeGreaterThan(0);
      // And the printed lines carry them.
      const text = formatReplay(r);
      const lines = text.split("\n").filter((l) => /^ {2}\d\.\d \w+ \| rule /.test(l));
      expect(lines).toHaveLength(levels);
      for (const l of lines) expect(l).toMatch(new RegExp(`\\| rule \\S+ \\| rule set ct-rules@${v} \\| items \\S`));
      const known = new Set(r.records.flatMap((x) => x.items.map((i) => shortItemId(i.id))));
      for (const l of lines) for (const id of l.split("| items ")[1]!.split(", ")) expect(known.has(id)).toBe(true);
    }
  });

  it("version 1 and version 2 give different rule set versions and are never mixed in one report", () => {
    const one = run(1);
    const two = run(2);
    expect(one.report.ruleSet).toEqual({ id: "ct-rules", version: 1 });
    expect(two.report.ruleSet).toEqual({ id: "ct-rules", version: 2 });
    expect(ruleSetLabel(one.report.ruleSet!)).not.toBe(ruleSetLabel(two.report.ruleSet!));
    // The same records, the same items.
    expect(two.report.items.map((i) => i.id)).toEqual(one.report.items.map((i) => i.id));
    // Ratings from the two cannot share a report.
    const mixed = [...one.records.flatMap((r) => r.ratings).slice(0, 1), ...two.records.flatMap((r) => r.ratings).slice(0, 1)];
    expect(() => assembleReport({ records: one.records.map((r) => r.record), items: one.report.items, ratings: mixed })).toThrow(MixedRuleSetsError);
    // Within a replay, every rating is of its one rule set.
    for (const r of [one, two]) for (const x of r.records.flatMap((y) => y.ratings)) expect(x.ruleSet.version).toBe(r.ruleSet.version);
  });

  // Plan 023, unit EC10 (the named row; no old line): EXTRACTORS has the Evolution Readiness key. A replay of such a
  // record gets past the extractor table (a simulation with none fails there); it then stops at OFFERS, which section 7
  // leaves without the key (docs/completion/023-EC10.md).
  it("has an extractor for evolution-readiness", () => {
    const f = erStreamFiles().find((x) => x.page === "a8p1")!;
    const input = { source: f.file, sim: "evolution-readiness", page: f.page, learner: "learner-er", sessionId: "er-stream", entries: erStreamRecord(f.text, f.page) };
    expect(() => replay([{ ...input, sim: "no-such-sim" }], rules(2))).toThrow(/no extractor for simulation "no-such-sim"/);
    let message = "";
    try {
      replay([input], rules(2));
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).not.toMatch(/no extractor for simulation/);
  });

  it("prints no forbidden word in a label (fixture file names, in their own column, are existing names)", () => {
    const FORBIDDEN = /\b(correct|incorrect|wrong|failed|mistake|properly|fair|confounded)\b/i;
    for (const v of [1, 2] as const) {
      const r = run(v);
      let text = formatReplay(r);
      for (const rec of r.records) text = text.split(rec.input.source).join("<fixture file>");
      expect(text.match(FORBIDDEN)).toBeNull();
    }
  });
});

// The pinned summary of version 2: records per indicator state, and the descriptors that fired. A change to an
// extractor, an offer or a rule moves a number here on purpose.
describe("pinned summary, rule set version 2, synthetic fixtures only", () => {
  const r = run(2);
  const states = (ind: string) => {
    const mine = r.records.map((x) => x.ratings.find((y) => y.indicator === ind)!);
    const count = (f: (x: (typeof mine)[number]) => boolean) => mine.filter(f).length;
    return {
      Exploring: count((x) => x.state === "level" && x.level === "Exploring"),
      Analyzing: count((x) => x.state === "level" && x.level === "Analyzing"),
      Integrating: count((x) => x.state === "level" && x.level === "Integrating"),
      Extending: count((x) => x.state === "level" && x.level === "Extending"),
      none: count((x) => x.state === "no-opportunity"),
      few: count((x) => x.state === "not-enough-evidence"),
    };
  };

  it("indicators: records per level, no-opportunity (none) and not-enough-evidence (few)", () => {
    const got = Object.fromEntries(["1.1", "1.2", "1.3", "2.1", "2.2", "3.1", "3.2", "4.1", "4.2"].map((i) => [i, Object.values(states(i)).join(" ")]));
    // Exploring Analyzing Integrating Extending none few
    // The merge of saved-runs (docs/completion/MERGE-005-012.md) added one record, engine/saved-and-attached.jsonl:
    // one more in 1.1 and 1.2 Analyzing, 1.3 Exploring, 2.1 none, and few for the rest. Before:
    // 1.1 "0 5 0 0 6 5", 1.2 "9 5 0 0 0 2", 1.3 "4 1 0 0 6 5", 2.1 "0 0 0 0 16 0", 2.2 "0 0 0 0 7 9",
    // 3.1 "0 0 0 0 7 9", 3.2 "0 1 0 0 6 9", 4.1 "0 1 0 0 7 8", 4.2 "0 0 0 0 7 9".
    expect(got).toEqual({
      "1.1": "0 6 0 0 6 5",
      "1.2": "9 6 0 0 0 2",
      "1.3": "5 1 0 0 6 5",
      "2.1": "0 0 0 0 17 0",
      "2.2": "0 0 0 0 7 10",
      "3.1": "0 0 0 0 7 10",
      "3.2": "0 1 0 0 6 10",
      "4.1": "0 1 0 0 7 9",
      "4.2": "0 0 0 0 7 10",
    });
  });

  it("descriptors: records fired on, only those that fired", () => {
    const fired: Record<string, string> = {};
    for (const d of new Set(r.records.flatMap((x) => x.items.map((i) => i.descriptor)))) {
      const per = r.records.map((x) => x.items.filter((i) => i.descriptor === d).length);
      fired[d] = `${per.filter((n) => n > 0).length} records, ${per.reduce((a, b) => a + b, 0)} items`;
    }
    expect(Object.keys(fired).length).toBe(22);
    // Was "13 records, 19 items" before the merge added saved-and-attached (3 runs).
    expect(fired["ran-a-set-up"]).toBe("14 records, 22 items");
    expect(fired["opened-the-graph"]).toBe("5 records, 5 items");
    expect(fired["placed-or-removed-a-levee"]).toBe("1 records, 1 items");
    expect(fired["cited-a-run-in-the-thinking-box"]).toBe("1 records, 1 items");
  });

  it("systems profile: records with evidence, distinct pieces", () => {
    const got = Object.fromEntries(
      ["S1", "S2", "S3", "S4", "S5", "S6"].map((e) => {
        const mine = r.records.map((x) => x.profile.find((y) => y.indicator === e)!);
        return [e, `${mine.filter((x) => x.itemIds.length > 0).length} records, ${mine.reduce((a, x) => a + x.distinctPieces, 0)} pieces`];
      }),
    );
    expect(got).toEqual({
      S1: "10 records, 34 pieces", // was "9 records, 30 pieces" before the merge added saved-and-attached
      S2: "0 records, 0 pieces",
      S3: "2 records, 2 pieces",
      S4: "6 records, 6 pieces",
      S5: "0 records, 0 pieces",
      S6: "0 records, 0 pieces",
    });
  });
});
