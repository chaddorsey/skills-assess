import { describe, expect, it } from "vitest";
import {
  FRAME_DIRECTIONS,
  FRAME_OUTCOMES,
  FRAME_VARIABLES,
  type EvidenceEntry,
  type RunRecord,
  type ThinkingEntry,
} from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import {
  EMPTY_CONTENT,
  contentChanged,
  describeRun,
  frameFromText,
  frameToText,
  isCausalEngine,
  latestVersions,
  normalise,
  planKeep,
  planSave,
  runChoices,
  type BoxContent,
} from "./thinking";

const c = (over: Partial<BoxContent>): BoxContent => ({ ...EMPTY_CONTENT, ...over });

// Appends through a real record, the way the feature does, so seq and stamps are real.
function saveAll(steps: { box: "think" | "maybe"; content: BoxContent }[]): readonly EvidenceEntry[] {
  const rec = createRecord({ store: createMemoryStore(), now: () => 1000 });
  for (const s of steps) {
    const d = planSave(rec.entries(), s.box, s.content);
    if (d) rec.append(d);
  }
  return rec.entries();
}
const thinking = (es: readonly EvidenceEntry[]) => es.filter((e): e is ThinkingEntry => e.kind === "thinking");

describe("isCausalEngine", () => {
  it("is on only for engine=causal", () => {
    expect(isCausalEngine("?engine=causal")).toBe(true);
    expect(isCausalEngine("?a=1&engine=causal")).toBe(true);
    expect(isCausalEngine("")).toBe(false);
    expect(isCausalEngine("?engine=other")).toBe(false);
  });
});

describe("frame and text", () => {
  it("writes the sentence from the frame", () => {
    expect(frameToText({ variable: "drought", outcome: "spread", direction: "increase" })).toBe(
      "If I increase drought, then the fire's spread will increase.",
    );
    expect(frameToText({ variable: "wind-speed", outcome: "burned-area", direction: "stay-the-same" })).toBe(
      "If I increase wind speed, then the area burned will stay the same.",
    );
  });
  it("round-trips every frame the contract allows", () => {
    let n = 0;
    for (const variable of FRAME_VARIABLES)
      for (const outcome of FRAME_OUTCOMES)
        for (const direction of FRAME_DIRECTIONS) {
          const f = { variable, outcome, direction };
          expect(frameFromText(frameToText(f))).toEqual(f);
          n++;
        }
    expect(n).toBe(54);
  });
  it("does not read other text as a frame (a hand edit is not a frame)", () => {
    expect(frameFromText("If I increase drought, then the fire's spread will increase")).toBeNull();
    expect(frameFromText("more drought, more fire")).toBeNull();
    expect(frameFromText("")).toBeNull();
  });
});

describe("change detection", () => {
  it("nothing to save for an empty first save", () => {
    expect(contentChanged("think", null, EMPTY_CONTENT)).toBe(false);
    expect(contentChanged("think", null, c({ text: "   " }))).toBe(false);
  });
  it("any first content is a change", () => {
    expect(contentChanged("think", null, c({ text: "a" }))).toBe(true);
    expect(contentChanged("think", null, c({ because: "b" }))).toBe(true);
    expect(contentChanged("think", null, c({ evidence: [{ kind: "run", run: 1 }] }))).toBe(true);
  });
  it("whitespace around the same words is not a change", () => {
    expect(contentChanged("think", c({ text: "a", because: "b" }), c({ text: " a ", because: "b\n" }))).toBe(false);
  });
  it("because, frame and evidence each count as a change", () => {
    const base = c({ text: "t", because: "b", frame: { variable: "drought", outcome: "spread", direction: "increase" }, evidence: [{ kind: "run", run: 1 }] });
    expect(contentChanged("think", base, base)).toBe(false);
    expect(contentChanged("think", base, { ...base, because: "b2" })).toBe(true);
    expect(contentChanged("think", base, { ...base, frame: null })).toBe(true);
    expect(contentChanged("think", base, { ...base, frame: { ...base.frame!, direction: "decrease" } })).toBe(true);
    expect(contentChanged("think", base, { ...base, evidence: [] })).toBe(true);
    expect(contentChanged("think", base, { ...base, evidence: [{ kind: "run", run: 2 }] })).toBe(true);
  });
  it("the maybe box has text only: the other fields never make a change", () => {
    expect(contentChanged("maybe", c({ text: "m" }), c({ text: "m", because: "ignored", evidence: [{ kind: "run", run: 1 }] }))).toBe(false);
    expect(normalise("maybe", c({ text: "m", because: "x" })).because).toBe("");
  });
  it("clearing a saved box is a change", () => {
    expect(contentChanged("think", c({ text: "t" }), EMPTY_CONTENT)).toBe(true);
  });
});

describe("versions", () => {
  it("count per box from 1, and previousSeq is that box's previous version", () => {
    const es = saveAll([
      { box: "think", content: c({ text: "one" }) },
      { box: "maybe", content: c({ text: "m1" }) },
      { box: "think", content: c({ text: "two" }) },
      { box: "maybe", content: c({ text: "m2" }) },
    ]);
    const t = thinking(es);
    expect(t.map((e) => [e.box, e.version])).toEqual([
      ["think", 1],
      ["maybe", 1],
      ["think", 2],
      ["maybe", 2],
    ]);
    expect(t[0]!.previousSeq).toBeNull();
    expect(t[1]!.previousSeq).toBeNull();
    expect(t[2]!.previousSeq).toBe(t[0]!.seq);
    expect(t[3]!.previousSeq).toBe(t[1]!.seq);
  });
  it("writes an entry only for a box whose content changed", () => {
    const es = saveAll([
      { box: "think", content: c({ text: "one" }) },
      { box: "think", content: c({ text: "one" }) },
      { box: "maybe", content: c({ text: "" }) },
      { box: "think", content: c({ text: "one", because: "why" }) },
    ]);
    expect(thinking(es).map((e) => [e.box, e.version, e.because])).toEqual([
      ["think", 1, ""],
      ["think", 2, "why"],
    ]);
  });
  it("stamps ideaSource student and leaves assistance to the record's hook (default unaided / null)", () => {
    const [e] = thinking(saveAll([{ box: "think", content: c({ text: "x" }) }]));
    expect(e!.ideaSource).toBe("student");
    expect(e!.assistance).toBe("unaided");
    expect(e!.supportSeq).toBeNull();
  });
  it("stores text, because and frame together in the think entry", () => {
    const frame = { variable: "drought", outcome: "spread", direction: "increase" } as const;
    const [e] = thinking(saveAll([{ box: "think", content: c({ text: frameToText(frame), because: "dry fuel", frame, evidence: [{ kind: "run", run: 2 }] }) }]));
    expect(e).toMatchObject({ box: "think", version: 1, previousSeq: null, because: "dry fuel", frame, evidence: [{ kind: "run", run: 2 }] });
  });
  it("latestVersions finds the highest version of each box", () => {
    const es = saveAll([
      { box: "think", content: c({ text: "a" }) },
      { box: "think", content: c({ text: "b" }) },
    ]);
    const l = latestVersions(es);
    expect(l.think!.text).toBe("b");
    expect(l.maybe).toBeNull();
  });
});

describe("the runs a student can point to", () => {
  const run = (zones: object[]): RunRecord =>
    ({ run: 1, rung: null, startedSeq: 1, endedSeq: 2, setup: { zones, wind: { speed: 0, direction: 0 }, sparks: [] }, durationMinutes: 0, burned: [], supports: [] }) as unknown as RunRecord;
  it("describes zones that differ in drought", () => {
    expect(
      describeRun(run([{ droughtLevel: "Mild Drought", terrainType: "Plains", vegetation: "Shrub" }, { droughtLevel: "No Drought", terrainType: "Plains", vegetation: "Shrub" }])),
    ).toBe("zones differ in drought (zone 1 mild drought, zone 2 no drought)");
  });
  it("says so when the zones are the same", () => {
    const z = { droughtLevel: "Mild Drought", terrainType: "Plains", vegetation: "Shrub" };
    expect(describeRun(run([z, { ...z }]))).toBe("all zones set the same");
  });
  it("lists nothing before a run completes", () => {
    expect(runChoices([])).toEqual([]);
  });
});

// ---- Unit E7, plan amendment 19: "I still think this" -------------------------------
describe("keeping a claim (planKeep)", () => {
  const START = { name: "SimulationStarted", data: { zones: [], sparks: [], wind: { speed: 0, direction: 0 } }, at: 0 };
  const END = { name: "SimulationEnded", data: { reason: "ByItself", outcome: { durationMinutes: 60, zones: [] } }, at: 0 };
  function withClaim() {
    const rec = createRecord({ store: createMemoryStore(), now: () => 1000 });
    rec.append(planSave(rec.entries(), "think", c({ text: "more drought, more fire", because: "dry plants" }))!);
    return rec;
  }
  const onScreen = c({ text: "more drought, more fire", because: "dry plants" });

  it("is not offered with nothing saved, nor before a run has completed since the save", () => {
    const empty = createRecord({ store: createMemoryStore(), now: () => 1000 });
    expect(planKeep(empty.entries(), onScreen)).toBeNull();
    const rec = withClaim();
    expect(planKeep(rec.entries(), onScreen)).toBeNull();
    rec.appendStreamEvent(START);
    expect(planKeep(rec.entries(), onScreen)).toBeNull();
  });

  it("after a run: a new version with the same content, kept: true, and the count goes on", () => {
    const rec = withClaim();
    rec.appendStreamEvent(START);
    rec.appendStreamEvent(END);
    const first = thinking(rec.entries())[0]!;
    expect(first.kept).toBe(false);
    const draft = planKeep(rec.entries(), onScreen)!;
    expect(draft).toEqual({
      kind: "thinking",
      box: "think",
      version: 2,
      previousSeq: first.seq,
      text: "more drought, more fire",
      because: "dry plants",
      frame: null,
      evidence: [],
      ideaSource: "student",
      kept: true,
    });
    const kept = rec.append(draft) as ThinkingEntry;
    expect(kept).toMatchObject({ kept: true, version: 2, assistance: "unaided" });
    // Kept once: not again until another run completes.
    expect(planKeep(rec.entries(), onScreen)).toBeNull();
    // An ordinary save after it counts on from the kept version, and is not kept.
    const next = planSave(rec.entries(), "think", c({ text: "changed my mind" }))!;
    expect(next).toMatchObject({ version: 3, previousSeq: kept.seq, kept: false });
    // Saving the unchanged text is still "nothing new" (amendment 5 holds for the save button).
    expect(planSave(rec.entries(), "think", onScreen)).toBeNull();
  });

  it("is not offered while what is on screen differs from the saved version", () => {
    const rec = withClaim();
    rec.appendStreamEvent(START);
    rec.appendStreamEvent(END);
    expect(planKeep(rec.entries(), c({ text: "more drought, more fire!", because: "dry plants" }))).toBeNull();
    expect(planKeep(rec.entries(), c({ text: " more drought, more fire ", because: "dry plants" }))).not.toBeNull();
  });
});
