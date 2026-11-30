// The inspector's `explain` (docs/completion/inspector.md): beside `decide`,
// never instead of it. On all eight engine fixtures, at several moments and
// with several fired sets, the rows `explain` marks `fired` carry exactly
// `decide`'s output, in order; every row has a reason; and the reason table
// (WHY_NOT) agrees with each row's own `when` about whether it produces
// anything.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { FIXTURE_NAMES, RUNG_1, STATE_FIXTURE_NAMES } from "../../../../../fixtures/wildfire-model/engine/generate";
import { parseJsonl } from "../../evidence/export";
import { deriveFacts } from "../facts/index";
import { deriveState } from "../state/index";
import { candidates, decide, explain, firedFromRecord, policySignals, rowProduces, whyNot, type PolicyContext, type RowNumber } from "./causal";

const DIR = new URL("../../../../../fixtures/wildfire-model/engine/", import.meta.url);
const ALL = [...FIXTURE_NAMES, ...STATE_FIXTURE_NAMES];
const fixture = (name: string): EvidenceEntry[] => parseJsonl(readFileSync(new URL(`${name}.jsonl`, DIR), "utf8"));
const LATER = [0, 1_000, 46_000, 3_600_000];

function inputs(entries: readonly EvidenceEntry[], later: number) {
  const facts = deriveFacts(entries, RUNG_1);
  const state = deriveState(entries, facts, RUNG_1);
  const base: PolicyContext = { now: entries.at(-1)!.at + later, signals: policySignals(entries, RUNG_1) };
  return { facts, state, base };
}

describe("explain beside decide", () => {
  it("there are eight fixtures", () => {
    expect(ALL).toHaveLength(8);
  });

  for (const name of ALL) {
    it(`${name}: fired rows equal decide's output, with every fired set tried`, () => {
      const entries = fixture(name);
      for (const later of LATER) {
        const { facts, state, base } = inputs(entries, later);
        const all = candidates(facts, state, base);
        const firedSets: (ReadonlySet<string> | undefined)[] = [
          undefined,
          new Set<string>(),
          new Set(firedFromRecord(entries, RUNG_1, all)),
          new Set(all.slice(0, 1).map((d) => d.key)),
          new Set(all.map((d) => d.key)),
        ];
        for (const fired of firedSets) {
          const ctx = { ...base, fired };
          const ex = explain(facts, state, ctx);
          const fromExplain = ex.rows.filter((r) => r.status === "fired").flatMap((r) => r.decisions);
          expect(fromExplain).toEqual(decide(facts, state, ctx));
          expect(ex.rows.map((r) => r.row)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
          for (const r of ex.rows) {
            expect(r.reason.length, `${name} row ${r.row}`).toBeGreaterThan(10);
            if (r.status !== "fired") expect(r.decisions).toEqual([]);
          }
          // A fired key never shows as fired; a would-fire row names the key that held it back.
          for (const r of ex.rows.filter((x) => x.status === "would-fire")) expect(r.alreadyFired.length + (ex.gate ? 1 : 0)).toBeGreaterThan(0);
        }
      }
    });
  }

  it("the reason table agrees with each row's own condition on every fixture prefix and moment", () => {
    let checked = 0;
    for (const name of ALL) {
      const entries = fixture(name);
      for (let n = 2; n <= entries.length; n++) {
        const prefix = entries.slice(0, n);
        for (const later of LATER) {
          const { facts, state, base } = inputs(prefix, later);
          if (state.inquiry !== "causal") continue;
          for (const row of [1, 2, 3, 4, 5, 6, 7, 8] as RowNumber[]) {
            const produces = rowProduces(row, facts, state, base);
            const why = whyNot(row, facts, state, base);
            expect(why === null, `${name}[0..${n}) +${later} ms row ${row}: ${why}`).toBe(produces);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it("names the gate on a page that is not causal", () => {
    const entries = fixture("confounded");
    const facts = deriveFacts(entries, "a1p1");
    const state = deriveState(entries, facts, "a1p1");
    const ex = explain(facts, state, { now: entries.at(-1)!.at, signals: policySignals(entries, "a1p1") });
    expect(ex.gate).toMatch(/not a causal page/);
    expect(ex.rows.every((r) => r.status === "not-applicable")).toBe(true);
  });

  it("confounded: row 3 fired with a plain reason; row 4 not applicable because the run is not fair", () => {
    const entries = fixture("confounded");
    const { facts, state, base } = inputs(entries, 1_000);
    const ex = explain(facts, state, base);
    expect(ex.rows[2]).toMatchObject({ status: "fired" });
    expect(ex.rows[2]!.reason).toMatch(/^compare → setup-button, from ladder rung 6/);
    expect(ex.rows[3]).toMatchObject({ status: "not-applicable" });
    expect(ex.rows[3]!.reason).toMatch(/is not a fair test/);
    // Acted on: the same row would fire, held back by its key.
    const again = explain(facts, state, { ...base, fired: new Set([ex.rows[2]!.decisions[0]!.key]) });
    expect(again.rows[2]).toMatchObject({ status: "would-fire", alreadyFired: [ex.rows[2]!.decisions[0]!.key] });
  });
});
