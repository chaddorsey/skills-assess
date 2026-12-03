// @vitest-environment jsdom
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  FRAME_DIRECTIONS,
  FRAME_OUTCOMES,
  FRAME_VARIABLES,
  type AttachmentEntry,
  type EvidenceEntry,
  type RunRecord,
  type SimPage,
  type ThinkingEntry,
} from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { attachmentsOf, currentAttachments, itemIdOf, sessionAt, shelf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { RUNGS, rungQuery } from "../rungs/rungs";
import type { FeatureContext } from "../main";
import { SAVED_RUNS_WORDS } from "./saved-runs";
import {
  ATTACH_WORDS,
  EMPTY_CONTENT,
  STANCE_WORDS,
  asksBeforeSave,
  attachTarget,
  mountThinking,
  pickable,
  planAttach,
  planDetach,
  planKeepAttachments,
  planStance,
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
import type { EvidenceRecord } from "../evidence/record";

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

// ---- Plan 005, unit V3: the characterisation (written BEFORE the slot was changed) -----
// One fixture record, `fair-test-drought.jsonl`: the idea (think v1, seq 3) was stated
// before a fair test of drought (run 1, seqs 13–14). Any new think version after that run
// is "claim-revised-after-run" and policy row 7 would answer it (amendment 73), so this is
// the case where an attachment made as a version would show. Pinned here: the learner state
// (equal to the checked-in `fair-test-drought.state.json`), the policy's decision, and the
// thinking-version count.
const FIXTURE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../fixtures/wildfire-model/engine");
async function characterise(entries: readonly EvidenceEntry[]) {
  const { deriveFacts } = await import("../engine/facts/index");
  const { deriveState } = await import("../engine/state/index");
  const { decide, firedFromRecord, candidates, policySignals } = await import("../engine/policy/causal");
  const { ENGINE_TIMING } = await import("@hazbot/contracts");
  const page = "a2p3";
  const facts = deriveFacts(entries, page);
  const state = deriveState(entries, facts, page);
  const at = entries.at(-1)!.at;
  const base = { now: at + 60_000, signals: policySignals(entries, page), elicitTimeoutMs: ENGINE_TIMING.elicitTimeoutMs };
  const fired = new Set(firedFromRecord(entries, page, candidates(facts, state, base)));
  const decision = decide(facts, state, { ...base, fired }).map((d) => ({ row: d.row, intent: d.intent, target: d.target, key: d.key }));
  return { state, decision, versions: entries.filter((e) => e.kind === "thinking").length };
}
async function fixtureRecord() {
  const { readFileSync } = await import("node:fs");
  const { parseJsonl } = await import("../evidence/export");
  const disk = parseJsonl(readFileSync(path.join(FIXTURE_DIR, "fair-test-drought.jsonl"), "utf8"));
  const stateOnDisk = JSON.parse(readFileSync(path.join(FIXTURE_DIR, "fair-test-drought.state.json"), "utf8"));
  // The page reloaded on that record (the record appends its `session` entry), as a
  // student would be when they open the box and attach.
  const at = disk.at(-1)!.at + 1000;
  const rec = createRecord({ store: createMemoryStore(disk), now: () => at, sessionId: "v3-reload" });
  return { disk, stateOnDisk, rec };
}
// The values characterised before the slot changed (literal, from the run of this test on
// the unchanged code; see docs/completion/V3.md).
const PINNED = {
  versions: 1,
  decision: [{ row: 5, intent: "notice", target: "thinking-box", key: "5:14" }],
};

describe("V3 characterisation: fair-test-drought before any change", () => {
  it("the learner state equals the checked-in state; the decision and version count are as pinned", async () => {
    const { disk, stateOnDisk, rec } = await fixtureRecord();
    const onDisk = await characterise(disk);
    expect(onDisk.state).toStrictEqual(stateOnDisk);
    expect(onDisk.versions).toBe(PINNED.versions);
    expect(onDisk.decision).toEqual(PINNED.decision);
    const loaded = await characterise(rec.entries());
    expect(loaded.state).toStrictEqual(stateOnDisk);
    expect(loaded.versions).toBe(PINNED.versions);
    expect(loaded.decision).toEqual(PINNED.decision);
  });
});

describe("V3 characterisation: attach, stance change and detach on fair-test-drought", () => {
  it("leave the learner state, the policy decision and the thinking-version count equal (row 7 would fire on a version)", async () => {
    const { stateOnDisk, rec } = await fixtureRecord();
    const before = await characterise(rec.entries());
    expect(before.state).toStrictEqual(stateOnDisk);
    expect(before.decision).toEqual(PINNED.decision);
    expect(before.versions).toBe(PINNED.versions);
    // The student saved run 1 (V2's act; the entry as the shelf writes it).
    const start = rec.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!;
    const sessionId = sessionAt(rec.entries(), start.seq)!;
    const item = itemIdOf({ sessionId, startedSeq: start.seq, pausedSeq: null });
    rec.append({ kind: "saved", item, itemKind: "run", sessionId, startedSeq: start.seq, pausedSeq: null, page: start.rung, pieces: ["picture", "state"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY });
    const latest = latestVersions(rec.entries()).think!;
    const onScreen = { text: latest.text, because: latest.because, frame: latest.frame, evidence: latest.evidence };
    const steps: [string, () => void][] = [
      ["attach supports", () => planAttach(rec.entries(), onScreen, [{ item, stance: "supports" }])!.forEach((d) => rec.append(d))],
      ["stance to against", () => planStance(rec.entries(), item, "against").forEach((d) => rec.append(d))],
      ["detach", () => rec.append(planDetach(rec.entries(), item)!)],
    ];
    for (const [label, step] of steps) {
      const n = rec.entries().length;
      step();
      expect(rec.entries().length, label).toBeGreaterThan(n);
      const after = await characterise(rec.entries());
      expect(after.state, label).toStrictEqual(before.state);
      expect(after.decision, label).toEqual(before.decision);
      expect(after.versions, label).toBe(before.versions);
      // Nothing it appended is a thinking version.
      expect(rec.entries().slice(n).every((e) => e.kind === "attachment"), label).toBe(true);
    }
    expect(rec.entries().filter((e) => e.kind === "attachment").map((e) => [(e as AttachmentEntry).op, (e as AttachmentEntry).stance, (e as AttachmentEntry).thinkingSeq])).toEqual([
      ["attach", "supports", latest.seq],
      ["detach", "supports", latest.seq],
      ["attach", "against", latest.seq],
      ["detach", "against", latest.seq],
    ]);
  });
  it("control: the same record with a new think version instead does change the decision (so the check can fail)", async () => {
    const { rec } = await fixtureRecord();
    const before = await characterise(rec.entries());
    const latest = latestVersions(rec.entries()).think!;
    rec.append(planSave(rec.entries(), "think", { text: latest.text + " and faster", because: "", frame: null, evidence: [] })!);
    const after = await characterise(rec.entries());
    expect(after.versions).toBe(before.versions + 1);
    expect(after.decision).not.toEqual(before.decision);
    expect(after.decision.map((d) => d.row)).toContain(7);
  });
});

// ---- V3: the pure planners --------------------------------------------------------------
describe("V3: attaching saved items to the idea (pure)", () => {
  const START = { name: "SimulationStarted", data: { zones: [], sparks: [], wind: { speed: 0, direction: 0 } }, at: 0 };
  const END = { name: "SimulationEnded", data: { reason: "ByItself", outcome: { durationMinutes: 60, zones: [] } }, at: 0 };
  const IDEA = c({ text: "more drought, more fire", because: "dry plants" });
  // An idea saved, two runs completed and both saved.
  function setup() {
    const rec = createRecord({ store: createMemoryStore(), now: () => 1000, sessionId: "s1" });
    rec.setRung("a2p3");
    rec.append(planSave(rec.entries(), "think", IDEA)!);
    const items: string[] = [];
    for (let i = 0; i < 2; i++) {
      const s = rec.appendStreamEvent(START)!;
      rec.appendStreamEvent(END);
      const item = itemIdOf({ sessionId: "s1", startedSeq: s.seq, pausedSeq: null });
      rec.append({ kind: "saved", item, itemKind: "run", sessionId: "s1", startedSeq: s.seq, pausedSeq: null, page: "a2p3", pieces: [], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY });
      items.push(item);
    }
    return { rec, items: items as [string, string] };
  }
  const versions = (rec: EvidenceRecord) => thinking(rec.entries()).filter((e) => e.box === "think").length;
  const attachEntries = (rec: EvidenceRecord) => rec.entries().filter((e): e is AttachmentEntry => e.kind === "attachment");

  it("attach two items, one supports, one against: two attachment entries, no new thinking version", () => {
    const { rec, items } = setup();
    const v = latestVersions(rec.entries()).think!;
    expect(attachTarget(rec.entries(), IDEA)).toBe(v.seq);
    expect(pickable(rec.entries()).map((s) => s.item)).toEqual([items[1], items[0]]);
    const drafts = planAttach(rec.entries(), IDEA, [
      { item: items[0], stance: "supports" },
      { item: items[1], stance: "against" },
    ])!;
    drafts.forEach((d) => rec.append(d));
    expect(attachEntries(rec).map((e) => ({ op: e.op, item: e.item, stance: e.stance, thinkingSeq: e.thinkingSeq, assistance: e.assistance }))).toEqual([
      { op: "attach", item: items[0], stance: "supports", thinkingSeq: v.seq, assistance: "unaided" },
      { op: "attach", item: items[1], stance: "against", thinkingSeq: v.seq, assistance: "unaided" },
    ]);
    expect(versions(rec)).toBe(1);
    expect(currentAttachments(rec.entries()).map((a) => [a.item, a.stance])).toEqual([
      [items[0], "supports"],
      [items[1], "against"],
    ]);
    expect(pickable(rec.entries())).toEqual([]);
  });

  it("cannot be confirmed with no pick, a pick without a stance, twice the same item, or no saved idea / unsaved edits", () => {
    const { rec, items } = setup();
    expect(planAttach(rec.entries(), IDEA, [])).toBeNull();
    expect(planAttach(rec.entries(), IDEA, [{ item: items[0], stance: "supports" }, { item: items[1], stance: null }])).toBeNull();
    expect(planAttach(rec.entries(), IDEA, [{ item: items[0], stance: "supports" }, { item: items[0], stance: "against" }])).toBeNull();
    expect(planAttach(rec.entries(), c({ text: "an edit not saved yet" }), [{ item: items[0], stance: "supports" }])).toBeNull();
    expect(attachTarget(rec.entries(), c({ text: "an edit not saved yet" }))).toBeNull();
    const none = createRecord({ store: createMemoryStore(), now: () => 1000 });
    expect(attachTarget(none.entries(), EMPTY_CONTENT)).toBeNull();
    expect(planAttach(rec.entries(), IDEA, [{ item: "run:s1:999", stance: "supports" }])).toBeNull();
  });

  it("change one stance: a detach and an attach, no new thinking version; the same stance appends nothing", () => {
    const { rec, items } = setup();
    planAttach(rec.entries(), IDEA, [{ item: items[0], stance: "supports" }, { item: items[1], stance: "against" }])!.forEach((d) => rec.append(d));
    expect(planStance(rec.entries(), items[0], "supports")).toEqual([]);
    const v = latestVersions(rec.entries()).think!.seq;
    const ds = planStance(rec.entries(), items[0], "against");
    expect(ds).toEqual([
      { kind: "attachment", op: "detach", item: items[0], stance: "supports", thinkingSeq: v },
      { kind: "attachment", op: "attach", item: items[0], stance: "against", thinkingSeq: v },
    ]);
    ds.forEach((d) => rec.append(d));
    expect(versions(rec)).toBe(1);
    expect(currentAttachments(rec.entries()).map((a) => [a.item, a.stance])).toEqual([
      [items[1], "against"],
      [items[0], "against"],
    ]);
  });

  it("detach: one detach entry; the item is pickable again; an item removed from the shelf stays attached", () => {
    const { rec, items } = setup();
    planAttach(rec.entries(), IDEA, [{ item: items[0], stance: "supports" }, { item: items[1], stance: "against" }])!.forEach((d) => rec.append(d));
    rec.append(planDetach(rec.entries(), items[1])!);
    expect(attachEntries(rec).at(-1)).toMatchObject({ op: "detach", item: items[1], stance: "against" });
    expect(planDetach(rec.entries(), items[1])).toBeNull();
    expect(pickable(rec.entries()).map((s) => s.item)).toEqual([items[1]]);
    rec.append({ kind: "unsaved", item: items[0] });
    expect(shelf(rec.entries()).map((s) => s.item)).toEqual([items[1]]);
    expect(currentAttachments(rec.entries()).map((a) => a.item)).toEqual([items[0]]);
    expect(versions(rec)).toBe(1);
  });

  it("amendment 76, keep: the box asks; keeping saves the wording and appends two keep entries; the new wording shows both", () => {
    const { rec, items } = setup();
    planAttach(rec.entries(), IDEA, [{ item: items[0], stance: "supports" }, { item: items[1], stance: "against" }])!.forEach((d) => rec.append(d));
    const reworded = c({ text: "more drought, much more fire", because: "dry plants" });
    expect(asksBeforeSave(rec.entries(), reworded)).toBe(true);
    const v1 = latestVersions(rec.entries()).think!;
    const v2 = rec.append(planSave(rec.entries(), "think", reworded)!);
    const keeps = planKeepAttachments(rec.entries(), v2.seq);
    expect(keeps).toEqual([
      { kind: "attachment", op: "keep", item: items[0], stance: "supports", thinkingSeq: v2.seq },
      { kind: "attachment", op: "keep", item: items[1], stance: "against", thinkingSeq: v2.seq },
    ]);
    keeps.forEach((d) => rec.append(d));
    expect(versions(rec)).toBe(2);
    expect(currentAttachments(rec.entries()).map((a) => [a.item, a.stance])).toEqual([
      [items[0], "supports"],
      [items[1], "against"],
    ]);
    expect(attachmentsOf(rec.entries(), v1.seq)).toHaveLength(2);
  });

  it("amendment 76, leave: the wording is saved, nothing else; the new wording shows none, the earlier still both", () => {
    const { rec, items } = setup();
    planAttach(rec.entries(), IDEA, [{ item: items[0], stance: "supports" }, { item: items[1], stance: "against" }])!.forEach((d) => rec.append(d));
    const v1 = latestVersions(rec.entries()).think!;
    const n = rec.entries().length;
    rec.append(planSave(rec.entries(), "think", c({ text: "drought matters less than wind", because: "dry plants" }))!);
    expect(rec.entries().slice(n).map((e) => e.kind)).toEqual(["thinking"]);
    expect(currentAttachments(rec.entries())).toEqual([]);
    expect(attachmentsOf(rec.entries(), v1.seq).map((a) => [a.item, a.stance])).toEqual([
      [items[0], "supports"],
      [items[1], "against"],
    ]);
    // With none attached now, a further change does not ask.
    expect(asksBeforeSave(rec.entries(), c({ text: "something else" }))).toBe(false);
  });

  it("focus leaving the box with the wording unchanged: no ask and nothing to append", () => {
    const { rec, items } = setup();
    planAttach(rec.entries(), IDEA, [{ item: items[0], stance: "supports" }])!.forEach((d) => rec.append(d));
    expect(planSave(rec.entries(), "think", IDEA)).toBeNull();
    expect(asksBeforeSave(rec.entries(), IDEA)).toBe(false);
  });

  it("'I still think this' after attaching: the kept version shows the attachments", () => {
    const { rec, items } = setup();
    planAttach(rec.entries(), IDEA, [{ item: items[0], stance: "supports" }])!.forEach((d) => rec.append(d));
    rec.appendStreamEvent(START);
    rec.appendStreamEvent(END);
    const kept = rec.append(planKeep(rec.entries(), IDEA)!) as ThinkingEntry;
    expect(kept.kept).toBe(true);
    expect(currentAttachments(rec.entries()).map((a) => [a.item, a.stance])).toEqual([[items[0], "supports"]]);
    // And attaching after it ties to the kept version, in the same wording.
    const more = planAttach(rec.entries(), IDEA, [{ item: items[1], stance: "against" }])!;
    expect(more[0]!.thinkingSeq).toBe(kept.seq);
  });

  it("a version citing {kind: run, run: 2} by the old slot: unchanged on screen it is not a change; removed, the new version has none", () => {
    const rec = createRecord({ store: createMemoryStore(), now: () => 1000 });
    const old = c({ text: "drought", evidence: [{ kind: "run", run: 2 }] });
    rec.append(planSave(rec.entries(), "think", old)!);
    // What the box carries on screen is the latest version's evidence: opening and leaving appends nothing.
    expect(planSave(rec.entries(), "think", old)).toBeNull();
    // Another change carries the citation on.
    const next = planSave(rec.entries(), "think", { ...old, because: "dry" })!;
    expect(next.evidence).toEqual([{ kind: "run", run: 2 }]);
    // Removing it is a change; the version written has evidence [].
    const removed = planSave(rec.entries(), "think", { ...old, evidence: [] })!;
    expect(removed.evidence).toEqual([]);
  });

  it("nothing saved yet: nothing to pick (the picker shows the shelf's empty line)", () => {
    const rec = createRecord({ store: createMemoryStore(), now: () => 1000 });
    rec.append(planSave(rec.entries(), "think", IDEA)!);
    expect(pickable(rec.entries())).toEqual([]);
  });

  it("strings: none uses the words the owner ruled out, nor 'test'", () => {
    const all = [...Object.values(ATTACH_WORDS), ...Object.values(STANCE_WORDS)].join(" ").toLowerCase();
    for (const w of ["correct", "incorrect", "wrong", "failed", "mistake", "properly", "test"]) expect(all).not.toContain(w);
  });
});

// ---- V3: the mounted box ------------------------------------------------------------------
describe("V3: the mounted box (jsdom)", () => {
  const START = { name: "SimulationStarted", data: { zones: [], sparks: [], wind: { speed: 0, direction: 0 } }, at: 0 };
  const END = { name: "SimulationEnded", data: { reason: "ByItself", outcome: { durationMinutes: 60, zones: [] } }, at: 0 };
  const SIM = { key: "wildfire-model", pages: { list: RUNGS as readonly SimPage[], query: (p: SimPage) => rungQuery(p as (typeof RUNGS)[number]) } };
  const q = <T extends HTMLElement>(id: string): T => document.querySelector<T>(`[data-testid="${id}"]`)!;
  const qa = <T extends HTMLElement>(id: string): T[] => [...document.querySelectorAll<T>(`[data-testid="${id}"]`)];
  function mount(initial: readonly EvidenceEntry[] = []) {
    document.body.replaceChildren();
    const root = document.createElement("div");
    const region = document.createElement("div");
    root.append(region);
    document.body.append(root);
    const rec = createRecord({ store: createMemoryStore(initial), now: () => 1000, sessionId: "s1" });
    rec.setRung("a2p3");
    const ctx = { sim: SIM, surface: { root, thinking: region, rectOf: () => null }, debug: {} } as unknown as FeatureContext;
    mountThinking(ctx, rec);
    return { rec, region };
  }
  const saveRun = (rec: EvidenceRecord): string => {
    const s = rec.appendStreamEvent(START)!;
    rec.appendStreamEvent(END);
    const item = itemIdOf({ sessionId: "s1", startedSeq: s.seq, pausedSeq: null });
    rec.append({ kind: "saved", item, itemKind: "run", sessionId: "s1", startedSeq: s.seq, pausedSeq: null, page: "a2p3", pieces: [], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY });
    return item;
  };
  const select = (el: HTMLSelectElement, value: string) => {
    el.value = value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const check = (el: HTMLInputElement) => {
    el.checked = true;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const typeIdea = (text: string) => {
    q<HTMLTextAreaElement>("thinking-text").value = text;
    q<HTMLTextAreaElement>("thinking-text").dispatchEvent(new Event("input", { bubbles: true }));
  };

  it("the old slot is gone; the picker cannot open before an idea is saved; with nothing saved it shows the shelf's empty line", () => {
    const { rec } = mount();
    expect(q("thinking-evidence-run")).toBeNull();
    expect(q<HTMLButtonElement>("thinking-attach-open").disabled).toBe(true);
    expect(q("thinking-attach-hint").hidden).toBe(false);
    expect(q("thinking-attach-hint").textContent).toBe(ATTACH_WORDS.needIdea);
    // No hidden control is enabled: the enabled ones are the three text boxes, the three frame
    // selects, the two save buttons and the history's summary (thinking.spec.ts counts these).
    const enabled = [...document.querySelectorAll<HTMLElement>("textarea, select, button, summary, input")].filter((e) => !(e as HTMLButtonElement).disabled);
    expect(enabled.map((e) => e.dataset.testid ?? e.tagName)).toEqual([
      "thinking-text",
      "thinking-frame-variable",
      "thinking-frame-outcome",
      "thinking-frame-direction",
      "thinking-because",
      "thinking-save-think",
      "thinking-maybe",
      "thinking-save-maybe",
      "SUMMARY",
    ]);
    typeIdea("more drought, more fire");
    q<HTMLButtonElement>("thinking-save-think").click();
    expect(thinking(rec.entries())).toHaveLength(1);
    expect(q<HTMLButtonElement>("thinking-attach-open").disabled).toBe(false);
    q<HTMLButtonElement>("thinking-attach-open").click();
    expect(q("thinking-picker").hidden).toBe(false);
    expect(q("thinking-picker-empty").hidden).toBe(false);
    expect(q("thinking-picker-empty").textContent).toBe(SAVED_RUNS_WORDS.empty);
    expect(q<HTMLButtonElement>("thinking-picker-attach").disabled).toBe(true);
  });

  it("picks two with stances, attaches; changes a stance; detaches; rewords and keeps; rewords and leaves", () => {
    const { rec } = mount();
    typeIdea("more drought, more fire");
    q<HTMLButtonElement>("thinking-save-think").click();
    const a = saveRun(rec);
    const b = saveRun(rec);
    const v1 = latestVersions(rec.entries()).think!.seq;
    q<HTMLButtonElement>("thinking-attach-open").click();
    const checks = qa<HTMLInputElement>("thinking-picker-check");
    const stances = qa<HTMLSelectElement>("thinking-picker-stance");
    expect(checks.map((x) => x.dataset.item)).toEqual([b, a]);
    check(checks[0]!);
    check(checks[1]!);
    select(stances[0]!, "against");
    // A selected item with no stance: cannot be confirmed.
    expect(q<HTMLButtonElement>("thinking-picker-attach").disabled).toBe(true);
    select(stances[1]!, "supports");
    expect(q<HTMLButtonElement>("thinking-picker-attach").disabled).toBe(false);
    q<HTMLButtonElement>("thinking-picker-attach").click();
    expect(q("thinking-picker").hidden).toBe(true);
    const att = () => rec.entries().filter((e): e is AttachmentEntry => e.kind === "attachment").map((e) => [e.op, e.item, e.stance, e.thinkingSeq]);
    expect(att()).toEqual([
      ["attach", b, "against", v1],
      ["attach", a, "supports", v1],
    ]);
    expect(thinking(rec.entries())).toHaveLength(1);
    const rows = () => qa("thinking-attached-item").map((li) => [li.dataset.item, li.dataset.stance]);
    expect(rows()).toEqual([
      [b, "against"],
      [a, "supports"],
    ]);
    expect(q<HTMLSelectElement>("thinking-attached-stance").getAttribute("aria-label")).toBe("Run 2, Activity 2, page 3: supports it or goes against it");
    // Change b's stance.
    select(qa<HTMLSelectElement>("thinking-attached-stance")[0]!, "supports");
    expect(att().slice(2)).toEqual([
      ["detach", b, "against", v1],
      ["attach", b, "supports", v1],
    ]);
    // Detach a.
    qa<HTMLButtonElement>("thinking-attached-detach").find((x) => x.dataset.item === a)!.click();
    expect(att().at(-1)).toEqual(["detach", a, "supports", v1]);
    expect(rows()).toEqual([[b, "supports"]]);
    expect(thinking(rec.entries())).toHaveLength(1);
    // Reword: the box asks, and the wording is not saved until answered.
    typeIdea("more drought, much more fire");
    q<HTMLButtonElement>("thinking-save-think").click();
    expect(q("thinking-ask").hidden).toBe(false);
    expect(q("thinking-ask").textContent).toContain(ATTACH_WORDS.ask);
    expect(thinking(rec.entries())).toHaveLength(1);
    q<HTMLButtonElement>("thinking-ask-keep").click();
    expect(q("thinking-ask").hidden).toBe(true);
    const v2 = latestVersions(rec.entries()).think!.seq;
    expect(thinking(rec.entries())).toHaveLength(2);
    expect(att().at(-1)).toEqual(["keep", b, "supports", v2]);
    expect(rows()).toEqual([[b, "supports"]]);
    // Reword again and leave them with the earlier wording.
    typeIdea("wind matters more");
    q<HTMLButtonElement>("thinking-save-think").click();
    const n = rec.entries().length;
    q<HTMLButtonElement>("thinking-ask-leave").click();
    expect(rec.entries().slice(n).map((e) => e.kind)).toEqual(["thinking"]);
    expect(rows()).toEqual([]);
    expect(q("thinking-attached-none").hidden).toBe(false);
    // The earlier wording still shows its attachment, in the history.
    expect(qa("thinking-history-attached").map((x) => x.textContent)).toContain("attached: Run 2, Activity 2, page 3 (supports it)");
  });

  it("a record whose latest version cites run 2 by the old slot: shown, nothing appended on leaving, removable", () => {
    const seed = createRecord({ store: createMemoryStore(), now: () => 1000, sessionId: "s0" });
    seed.append(planSave(seed.entries(), "think", c({ text: "drought", evidence: [{ kind: "run", run: 2 }] }))!);
    const { rec } = mount(seed.entries());
    const n = rec.entries().length;
    expect(qa("thinking-old-citation").map((x) => x.textContent)).toEqual(["Chosen earlier: Run 2Remove"]);
    // Leaving the box with nothing changed appends nothing.
    q("thinking-text").focus();
    q("thinking-text").dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
    expect(rec.entries().length).toBe(n);
    q<HTMLButtonElement>("thinking-old-citation-remove").click();
    expect(qa("thinking-old-citation")).toHaveLength(0);
    q<HTMLButtonElement>("thinking-save-think").click();
    const latest = latestVersions(rec.entries()).think!;
    expect(latest.version).toBe(2);
    expect(latest.evidence).toEqual([]);
  });

  it("an item removed from the shelf stays attached and is shown as removed", () => {
    const { rec } = mount();
    typeIdea("idea");
    q<HTMLButtonElement>("thinking-save-think").click();
    const a = saveRun(rec);
    rec.append(planAttach(rec.entries(), c({ text: "idea" }), [{ item: a, stance: "supports" }])![0]!);
    rec.append({ kind: "unsaved", item: a });
    expect(q("thinking-attached-item").textContent).toContain(`(${ATTACH_WORDS.removed})`);
  });
});
