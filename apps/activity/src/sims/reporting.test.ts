// Plan 010, unit C4: the two extractors over the repository's record fixtures.
//  - Deterministic: two runs give byte-identical JSON (wildfire's
//    evidence-statement.jsonl and engine/*.jsonl; flood records built from every
//    runs-*.jsonl stream).
//  - Every item is well formed and rests on entries its record holds.
//  - No descriptor reads a thinking entry's or a prediction's text: replacing
//    every such text changes no output.
//  - Monotone: appending another fixture's runs to a record never removes an item.
//  - Design rule 4's words appear in no descriptor id or description.
//  - What each fixture yields, per descriptor (pinned; listed in docs/completion/C4.md).
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { DESCRIPTORS, itemProblem, type EvidenceItem } from "@hazbot/reporting";
import { floodExtractor } from "./flooding-model/reporting/extractor";
import { FLOOD_STREAM_FIXTURES, floodEntries, floodRecord, floodSessionId, floodStream } from "./flooding-model/reporting/fixtures.testkit";
import { wildfireExtractor } from "./wildfire-model/reporting/extractor";
import { WILDFIRE_RECORD_FIXTURES, asRecord, wildfireEntries } from "./wildfire-model/reporting/fixtures.testkit";
import { WildfireRecordBuilder } from "./wildfire-model/reporting/records.testkit";

// A wildfire record with statements, predictions, thinking and several runs,
// so the text and monotonicity tests reach the statement descriptors too.
function richWildfire(): EvidenceEntry[] {
  const b = new WildfireRecordBuilder("a2p3", "synthetic-rich");
  b.thinking({ variable: "drought", outcome: "spread", direction: "increase" }, [], "dry burns fast", "less water");
  const p = b.pose("ST-W-001");
  b.wonder(p, "ST-W-001", { variable: "drought", outcome: "spread", direction: "increase" }, "If drought goes up, then spread goes up");
  b.run();
  b.run({ zones: [{ drought: "Medium Drought" }, {}] });
  b.event("ChartTabShown");
  b.answer(p, "ST-W-001", "agree", [2]);
  b.answer(b.pose("ST-W-003"), "ST-W-003", "disagree", [1]);
  b.thinking(null, [2], "zone one went faster", "");
  b.wonder(b.pose("ST-W-047"), "ST-W-047", null, "the model has no rain");
  return b.entries;
}

const WILDFIRE_RECORDS: [string, EvidenceEntry[]][] = [
  ...WILDFIRE_RECORD_FIXTURES.map((f): [string, EvidenceEntry[]] => [f, wildfireEntries(f)]),
  ["synthetic-rich", richWildfire()],
];
const FLOOD_RECORDS: [string, EvidenceEntry[]][] = FLOOD_STREAM_FIXTURES.map((f) => [
  `flooding-model/${f}`,
  floodEntries(floodStream(f), floodSessionId(f)),
]);

const wf = (entries: readonly EvidenceEntry[]): readonly EvidenceItem[] => wildfireExtractor.extract(asRecord(entries));
const fl = (entries: readonly EvidenceEntry[]): readonly EvidenceItem[] => {
  const s = entries.find((e) => e.kind === "session");
  const sid = s?.kind === "session" ? s.sessionId : "";
  return floodExtractor.extract(floodRecord(entries, sid));
};

describe("C4 extractors over the record fixtures", () => {
  it("give byte-identical JSON on two runs", () => {
    for (const [name, entries] of WILDFIRE_RECORDS) expect(JSON.stringify(wf(entries)), name).toBe(JSON.stringify(wf(structuredClone(entries))));
    for (const f of FLOOD_STREAM_FIXTURES) {
      const sid = floodSessionId(f);
      const a = JSON.stringify(fl(floodEntries(floodStream(f), sid)));
      const b = JSON.stringify(fl(floodEntries(floodStream(f), sid)));
      expect(a, f).toBe(b);
    }
  });

  it("make well-formed items with unique ids, each resting on entries of its record", () => {
    for (const [name, entries, items] of [
      ...WILDFIRE_RECORDS.map(([n, e]) => [n, e, wf(e)] as const),
      ...FLOOD_RECORDS.map(([n, e]) => [n, e, fl(e)] as const),
    ]) {
      const seqs = new Set(entries.map((e) => e.seq));
      expect(new Set(items.map((i) => i.id)).size, name).toBe(items.length);
      for (const i of items) {
        expect(itemProblem(i), `${name} ${i.id}`).toBeNull();
        for (const s of i.seqs) expect(seqs.has(s), `${name} ${i.id} seq ${s}`).toBe(true);
        expect(i.bearsOn).toEqual(DESCRIPTORS.find((d) => d.id === i.descriptor)!.bearsOn);
      }
    }
  });

  it("flood's records yield evidence items (the goal's bail-out does not apply)", () => {
    expect(FLOOD_RECORDS.flatMap(([, e]) => fl(e)).length).toBeGreaterThan(0);
  });

  it("read no thinking or prediction text: replacing every such text changes nothing", () => {
    const blank = (entries: readonly EvidenceEntry[], t: string): EvidenceEntry[] =>
      entries.map((e) => {
        if (e.kind === "thinking") return { ...e, text: t, because: t };
        if (e.kind === "statement" && e.response === "wonder" && e.prediction !== null) return { ...e, prediction: { ...e.prediction, text: t } };
        return e;
      });
    let touched = 0;
    for (const [name, entries] of WILDFIRE_RECORDS) {
      if (entries.some((e) => e.kind === "thinking" || (e.kind === "statement" && e.response === "wonder"))) touched++;
      const base = JSON.stringify(wf(entries));
      expect(JSON.stringify(wf(blank(entries, "x"))), name).toBe(base);
      expect(JSON.stringify(wf(blank(entries, "something else entirely, because of reasons"))), name).toBe(base);
    }
    expect(touched).toBeGreaterThanOrEqual(7);
  });

  it("never lose an item when another fixture's runs are appended to a record", () => {
    const appendRuns = (a: readonly EvidenceEntry[], b: readonly EvidenceEntry[]): EvidenceEntry[] => {
      const page = a.find((e) => e.kind === "rung")!.rung;
      let at = Math.max(...a.map((e) => e.at));
      const more = b
        .filter((e) => e.kind === "student-event")
        .map((e, k) => ({ ...e, seq: a.length + k + 1, at: (at += 1000), rung: page }) as EvidenceEntry);
      return [...a, ...more];
    };
    let checked = 0;
    for (const [an, a] of WILDFIRE_RECORDS) {
      const before = wf(a).map((i) => JSON.stringify(i));
      for (const [bn, b] of WILDFIRE_RECORDS) {
        if (an === bn) continue;
        const after = new Set(wf(appendRuns(a, b)).map((i) => JSON.stringify(i)));
        for (const i of before) expect(after.has(i), `${an} + ${bn}: ${i}`).toBe(true);
        checked++;
      }
    }
    for (const af of FLOOD_STREAM_FIXTURES) {
      const sid = floodSessionId(af);
      const before = fl(floodEntries(floodStream(af), sid)).map((i) => JSON.stringify(i));
      for (const bf of FLOOD_STREAM_FIXTURES) {
        if (af === bf) continue;
        const after = new Set(fl(floodEntries([...floodStream(af), ...floodStream(bf)], sid)).map((i) => JSON.stringify(i)));
        for (const i of before) expect(after.has(i), `${af} + ${bf}: ${i}`).toBe(true);
        checked++;
      }
    }
    // 11 wildfire records since the merge of saved-runs (its engine/saved-and-attached.jsonl; docs/completion/MERGE-005-012.md).
    expect(checked).toBe(11 * 10 + 6 * 5);
  });
});

describe("the descriptor list", () => {
  const FORBIDDEN = ["fair", "confounded", "correct", "incorrect", "wrong", "failed", "mistake", "properly"];
  it("has unique kebab-case ids with one-line descriptions, and no forbidden word in either", () => {
    const ids = DESCRIPTORS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of DESCRIPTORS) {
      expect(d.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(d.description).not.toMatch(/\n/);
      expect(d.description.length).toBeGreaterThan(10);
      for (const w of FORBIDDEN) {
        expect(d.id.toLowerCase(), `${d.id} has "${w}"`).not.toContain(w);
        expect(d.description.toLowerCase(), `${d.id}'s description has "${w}"`).not.toContain(w);
      }
    }
  });
});

// What each fixture yields: item counts per descriptor. Pinned so a change in
// any extractor shows here; docs/completion/C4.md lists the same table.
const count = (items: readonly EvidenceItem[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const i of items) out[i.descriptor] = (out[i.descriptor] ?? 0) + 1;
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
};

describe("what each fixture yields", () => {
  it("matches the table in docs/completion/C4.md", () => {
    const got: Record<string, Record<string, number>> = {};
    for (const [n, e] of WILDFIRE_RECORDS) got[n] = count(wf(e));
    for (const [n, e] of FLOOD_RECORDS) got[n] = count(fl(e));
    expect(got).toEqual(YIELDS);
  });
});

const YIELDS: Record<string, Record<string, number>> = {
  "wildfire-model/evidence-statement.jsonl": {"cited-runs-for-a-statement": 2, "ran-a-set-up": 1, "ran-after-wondering": 1, "tested-statement-before-answering": 2, "touched-space-in-a-framed-idea": 1, "touched-time-in-a-framed-idea": 1, "wondered-about-a-statement": 1},
  "wildfire-model/engine/confounded.jsonl": {"ran-a-set-up": 1, "ran-after-framing-an-idea": 1, "ran-zones-differing-in-two-variables": 1, "touched-materials-by-varying-a-setting": 1, "touched-materials-in-a-framed-idea": 1, "touched-time-in-a-framed-idea": 1},
  "wildfire-model/engine/explore-then-control.jsonl": {"opened-the-graph": 1, "ran-a-set-up": 4, "ran-pair-differing-in-one-variable": 3, "ran-pair-differing-in-several-variables": 3, "ran-zones-differing-in-one-variable": 2, "ran-zones-differing-in-two-variables": 1, "touched-materials-by-varying-a-setting": 3, "touched-materials-in-a-framed-idea": 1, "touched-space-by-varying-a-setting": 1, "touched-time-in-a-framed-idea": 1},
  "wildfire-model/engine/fair-test-drought.jsonl": {"opened-the-graph": 1, "ran-a-set-up": 1, "ran-after-framing-an-idea": 1, "ran-zones-differing-in-one-variable": 1, "touched-materials-by-varying-a-setting": 1, "touched-materials-in-a-framed-idea": 1, "touched-time-in-a-framed-idea": 1},
  "wildfire-model/engine/never-ran.jsonl": {"opened-the-graph": 1, "touched-materials-in-a-framed-idea": 1, "touched-time-in-a-framed-idea": 1},
  "wildfire-model/engine/predicted-then-ran.jsonl": {"opened-the-graph": 1, "ran-a-set-up": 1, "ran-after-framing-an-idea": 1, "ran-zones-differing-in-one-variable": 1, "touched-materials-by-varying-a-setting": 1, "touched-materials-in-a-framed-idea": 1, "touched-time-in-a-framed-idea": 1},
  "wildfire-model/engine/ran-defaults.jsonl": {"ran-a-set-up": 1},
  "wildfire-model/engine/repeat-x3.jsonl": {"opened-the-vegetation-key": 1, "ran-a-set-up": 3, "repeated-a-set-up": 3},
  // Added by the merge of saved-runs (docs/completion/MERGE-005-012.md): plan 005's fixture with saved, unsaved and attachment entries; they yield nothing of their own.
  "wildfire-model/engine/saved-and-attached.jsonl": {"ran-a-set-up": 3, "ran-after-framing-an-idea": 1, "ran-pair-differing-in-one-variable": 3, "ran-zones-differing-in-one-variable": 2, "touched-materials-by-varying-a-setting": 3, "touched-materials-in-a-framed-idea": 2, "touched-space-in-a-framed-idea": 1, "touched-time-in-a-framed-idea": 1},
  "wildfire-model/engine/revised-after-run.jsonl": {"cited-a-run-in-the-thinking-box": 1, "opened-the-graph": 1, "ran-a-set-up": 1, "ran-after-framing-an-idea": 1, "ran-zones-differing-in-one-variable": 1, "touched-materials-by-varying-a-setting": 1, "touched-materials-in-a-framed-idea": 2, "touched-time-in-a-framed-idea": 2},
  "synthetic-rich": {"answered-a-statement-about-model-limits": 1, "answered-competing-statements": 1, "cited-a-run-in-the-thinking-box": 1, "cited-an-earlier-run": 1, "cited-run-bearing-on-claim": 1, "cited-runs-for-a-statement": 2, "disagreed-with-a-misconception-citing-a-run": 1, "opened-the-graph": 1, "ran-a-set-up": 2, "ran-after-framing-an-idea": 1, "ran-after-wondering": 1, "ran-pair-differing-in-one-variable": 1, "ran-zones-differing-in-one-variable": 1, "tested-statement-before-answering": 1, "touched-materials-by-varying-a-setting": 1, "touched-materials-in-a-framed-idea": 2, "touched-time-in-a-framed-idea": 2, "wondered-about-a-statement": 2},
  "flooding-model/runs-levee-mid-run.jsonl": {"placed-or-removed-a-levee": 1, "ran-a-set-up": 1},
  "flooding-model/runs-restart-fresh.jsonl": {},
  "flooding-model/runs-start-after-end.jsonl": {"ran-a-set-up": 1},
  "flooding-model/runs-start-end.jsonl": {"ran-a-set-up": 1},
  "flooding-model/runs-start-restart.jsonl": {},
  "flooding-model/runs-start-stop-start-end.jsonl": {"paused-a-run-midway": 1, "ran-a-set-up": 1},
};

// The merge of saved-runs into claims-map (docs/completion/MERGE-005-012.md): plan 005's
// entry kinds (`saved`, `unsaved`, `attachment`, `replay`) are not read as evidence by the
// wildfire extractor: no item of the saved-and-attached record rests on one of them. (Removing
// them is not possible here: a record's seqs must run without a gap.)
describe("plan 005's entry kinds are not evidence to the extractors", () => {
  it("no item of saved-and-attached rests on a saved, unsaved, attachment or replay entry", () => {
    const entries = wildfireEntries("wildfire-model/engine/saved-and-attached.jsonl");
    const p005 = new Set(["saved", "unsaved", "attachment", "replay"]);
    const theirs = new Set(entries.filter((e) => p005.has(e.kind)).map((e) => e.seq));
    expect(theirs.size).toBeGreaterThan(0);
    const items = wf(entries);
    expect(items.length).toBeGreaterThan(0);
    expect(items.filter((i) => i.seqs.some((q) => theirs.has(q))).map((i) => i.id)).toEqual([]);
  });
});
