// Plan 016, unit L3 (6b.3 L3 "Done when"; section 3.4): one record for two frames. The synthetic record
// fixtures/claims-map/companion-synthetic.jsonl (frames.testkit.ts; HAZBOT_WRITE_FIXTURES=1 rewrites it), `frame` on
// `student-event` and `saved`, `ModelShown`, `frameView`, and the record's tracker per frame. (That every existing
// fixture round-trips byte for byte is evidence/stance-uncited.test.ts's loop over every .jsonl under fixtures/,
// this fixture included.)
import { readFileSync, writeFileSync } from "node:fs";
import { MODEL_SHOWN_EVENT, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { exportJsonl, parseJsonl } from "./export";
import { framesOf, frameView, modelShownDraft } from "./frames";
import { createRecord } from "./record";
import { deriveRunCores } from "./runs";
import { orderedSavedRun, savedRunProblem } from "./saved";
import { createMemoryStore } from "./store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { COMPANION_FIXTURE, companionSynthetic, jsonlOf, labStream } from "./frames.testkit";

const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const text = () => readFileSync(COMPANION_FIXTURE, "utf8");
const cores = (entries: readonly EvidenceEntry[], lifecycle = floodRunLifecycle) => deriveRunCores(entries, lifecycle).map((r) => r.core);

describe("the synthetic record companion-synthetic.jsonl", () => {
  it("on disk is exactly what the builder builds; export.ts loads it with no refusal; it round-trips byte for byte", () => {
    const built = jsonlOf(companionSynthetic());
    if (WRITE) writeFileSync(COMPANION_FIXTURE, built);
    expect(text()).toBe(built);
    const entries = parseJsonl(text());
    expect(entries).toHaveLength(companionSynthetic().length);
    expect(exportJsonl(entries)).toBe(text());
  });

  it("flood's tracker gives the same runs as the same file with every frame: \"lab\" entry removed", () => {
    const entries = parseJsonl(text());
    const without = entries.filter((e) => !((e.kind === "student-event" || e.kind === "saved") && e.frame === "lab"));
    expect(without.length).toBeLessThan(entries.length);
    expect(cores(entries)).toEqual(cores(without));
    expect(cores(entries)).toHaveLength(2);
  });

  it("the Lab tracker fed frameView(entries, \"lab\") gives L1's two spans of the embedded a2p5 stream, lines 1-5 and 8-9", () => {
    const entries = parseJsonl(text());
    // The Lab's own events (the page's ModelShown to the Lab carries frame lab too).
    const lab = entries.filter((e) => e.kind === "student-event" && e.frame === "lab" && e.name !== MODEL_SHOWN_EVENT);
    // The embedded stream: the first nine Lab events, in order, with the capture's names and data.
    const stream = labStream();
    expect(lab.slice(0, 9).map((e) => e.kind === "student-event" && [e.name, e.data])).toEqual(stream.map((s) => [s.name, s.data]));
    const seqOfLine = (line: number) => lab[line - 1]!.seq;
    expect(cores(frameView(entries, "lab"), labRunLifecycle).map((c) => ({ startedSeq: c.startedSeq, endedSeq: c.endedSeq }))).toEqual([
      { startedSeq: seqOfLine(1), endedSeq: seqOfLine(5) },
      { startedSeq: seqOfLine(8), endedSeq: seqOfLine(9) },
    ]);
    // At the end of the view no span is open (the third was abandoned by the reload).
    const t = labRunLifecycle.create();
    for (const e of frameView(entries, "lab")) {
      if (e.kind === "session") t.observeSession?.(e.seq);
      else if (e.kind === "student-event") t.observe(e.name, e.data, e.seq);
    }
    expect(t.openSeq).toBeNull();
  });

  it("ModelShown carries {from, to}; frame is the model shown, absent for the page's own", () => {
    const shown = parseJsonl(text()).filter((e) => e.kind === "student-event" && e.name === MODEL_SHOWN_EVENT);
    expect(shown.map((e) => e.kind === "student-event" && { data: e.data, frame: e.frame, actor: e.actor })).toEqual([
      { data: { from: "flooding-model", to: "lab:a2p5" }, frame: "lab", actor: "student" },
      { data: { from: "lab:a2p5", to: "flooding-model" }, frame: undefined, actor: "student" },
      { data: { from: "flooding-model", to: "lab:a2p5" }, frame: "lab", actor: "student" },
      { data: { from: "lab:a2p5", to: "flooding-model" }, frame: undefined, actor: "student" },
    ]);
    for (const e of shown) if (e.kind === "student-event" && e.frame === undefined) expect(Object.keys(e)).not.toContain("frame");
  });

  it("the reload abandons each frame's open run once, by its own tracker; frameView puts each abandonment in its start's frame", () => {
    const entries = parseJsonl(text());
    const abandoned = entries.filter((e) => e.kind === "abandoned");
    expect(abandoned).toHaveLength(2);
    const frames = framesOf(entries);
    const startOf = (e: EvidenceEntry) => entries.find((x) => e.kind === "abandoned" && x.seq === e.startedSeq)!;
    expect(abandoned.map((e) => [startOf(e).kind === "student-event" && (startOf(e) as { name: string }).name, frames.get(e.seq)])).toEqual([
      ["SimulationStarted", null],
      ["StartedModel", "lab"],
    ]);
    expect(frameView(entries, null).filter((e) => e.kind === "abandoned")).toEqual([abandoned[0]]);
    expect(frameView(entries, "lab").filter((e) => e.kind === "abandoned")).toEqual([abandoned[1]]);
    // The host view holds no Lab event; both views share the page's own entries (sessions, rungs).
    expect(frameView(entries, null).some((e) => e.kind === "student-event" && e.frame !== undefined)).toBe(false);
    expect(frameView(entries, "lab").filter((e) => e.kind === "session")).toHaveLength(2);
    // A second load of the same record adds no abandonment again.
    const again = createRecord({ store: createMemoryStore(entries, "flooding-model"), now: () => 1, sessionId: "x", runLifecycle: floodRunLifecycle });
    again.addFrame("lab", labRunLifecycle);
    expect(again.entries().filter((e) => e.kind === "abandoned")).toHaveLength(2);
  });
});

describe("frame on the record's entries", () => {
  const record = () => {
    let t = 0;
    return createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "s", runLifecycle: floodRunLifecycle });
  };

  it("a companion's stream event carries frame after data; the page's own carries no frame key", () => {
    const r = record();
    const own = r.appendStreamEvent({ name: "SimulationStarted", data: {}, at: 1 })!;
    const lab = r.appendStreamEvent({ name: "StartedModel", data: { rainProbability: 0.5 }, at: 2 }, "lab")!;
    expect(Object.keys(own)).toEqual(["seq", "at", "rung", "kind", "name", "data", "actor", "causeSeq", "assistance", "supportSeq"]);
    expect(Object.keys(lab)).toEqual(["seq", "at", "rung", "kind", "name", "data", "frame", "actor", "causeSeq", "assistance", "supportSeq"]);
    const shown = r.append(modelShownDraft("flooding-model", "lab:a2p5", "lab"));
    expect(Object.keys(shown)).toEqual(["seq", "at", "rung", "kind", "name", "data", "frame", "actor", "causeSeq", "assistance", "supportSeq"]);
  });

  it("a Lab event never opens or closes a flood run in the record (no abandoned entry from it)", () => {
    const r = record();
    r.addFrame("lab", labRunLifecycle);
    r.appendStreamEvent({ name: "SimulationStarted", data: {}, at: 1 });
    for (const e of labStream()) r.appendStreamEvent(e, "lab");
    expect(r.entries().filter((e) => e.kind === "abandoned")).toEqual([]);
  });

  it("a malformed frame is refused at append and at parse", () => {
    const r = record();
    expect(() => r.append({ kind: "student-event", name: "x", data: null, frame: "" })).toThrow(/frame is neither absent nor a simulation key/);
    const line = JSON.stringify({ seq: 1, at: 1, rung: null, kind: "student-event", name: "x", data: null, frame: 3, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
    expect(() => parseJsonl(line + "\n")).toThrow(/line 1: student-event entry refused: frame is neither absent nor a simulation key/);
  });

  it("a saved entry may carry frame (L3); an empty one is refused", () => {
    const saved = { kind: "saved", item: "moment:s:3:5", itemKind: "moment", sessionId: "s", startedSeq: 3, pausedSeq: 5, page: "open", pieces: [], reproducible: false, reason: "invented" };
    expect(savedRunProblem(saved)).toBeNull();
    expect(savedRunProblem({ ...saved, frame: "lab" })).toBeNull();
    expect(savedRunProblem({ ...saved, frame: "" })).toBe("frame is neither absent nor a simulation key");
    expect(savedRunProblem({ ...saved, other: 1 })).toBe('field "other" is not part of a saved entry');
    expect(Object.keys(orderedSavedRun({ ...saved, frame: "lab" } as Parameters<typeof orderedSavedRun>[0])).at(-1)).toBe("frame");
    expect(Object.keys(orderedSavedRun(saved as Parameters<typeof orderedSavedRun>[0]))).not.toContain("frame");
  });
});
