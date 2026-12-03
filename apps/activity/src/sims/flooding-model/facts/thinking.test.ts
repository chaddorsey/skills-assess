// Plan 011, unit F8: the thinking fact. Pure; seqs only, never the words.
// The expected value is committed in thinking.expected.json.
import { readFileSync } from "node:fs";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { floodRunLifecycle } from "../run-lifecycle";
import { deriveFloodFacts } from "./fold";
import { floodThinkingFact } from "./thinking";

const draft = (text: string, version: number, previousSeq: number | null) =>
  ({ kind: "thinking", box: "think", version, previousSeq, text, because: "", frame: null, evidence: [], ideaSource: "student", kept: false }) as const;

// A synthetic record: page a2p1 has three versions of the words, page a2p6 one
// (and one "maybe" box entry that the fact does not count).
function record(): readonly EvidenceEntry[] {
  let t = 0;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f8-synthetic", runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
  const a = r.append(draft("one", 1, null));
  const b = r.append(draft("two", 2, a.seq));
  r.append({ ...draft("maybe", 1, null), box: "maybe" });
  r.append(draft("three", 3, b.seq));
  r.setRung("a2p6");
  r.append(draft("elsewhere", 1, null));
  return r.entries();
}

describe("floodThinkingFact", () => {
  it("carries every version's seq and the latest one, for the page asked about", () => {
    const entries = record();
    const expected = JSON.parse(readFileSync(new URL("thinking.expected.json", import.meta.url), "utf8"));
    expect(floodThinkingFact(entries, "a2p1")).toEqual(expected["a2p1"]);
    expect(floodThinkingFact(entries, "a2p6")).toEqual(expected["a2p6"]);
    expect(floodThinkingFact(entries, "a4p5")).toEqual(expected["a4p5"]);
  });
  it("is the `thinking` field of the fold's facts, equal to the committed expected value", () => {
    const entries = record();
    const expected = JSON.parse(readFileSync(new URL("thinking.expected.json", import.meta.url), "utf8"));
    expect(deriveFloodFacts(entries, "a2p1").thinking).toEqual(expected["a2p1"]);
    expect(deriveFloodFacts(entries, "a2p6").thinking).toEqual(expected["a2p6"]);
    expect(deriveFloodFacts(entries, "a4p5").thinking).toEqual(expected["a4p5"]);
    expect(deriveFloodFacts(entries, "a2p1").thinking.latestSeq).toBe(6);
  });
  it("holds no words", () => {
    expect(JSON.stringify(floodThinkingFact(record(), "a2p1"))).not.toMatch(/one|two|three|elsewhere/);
  });
  it("is pure", () => {
    const entries = record();
    expect(floodThinkingFact(entries, "a2p1")).toEqual(floodThinkingFact(entries, "a2p1"));
  });
});
