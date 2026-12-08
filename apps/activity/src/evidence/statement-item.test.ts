// Plan 016, unit L6c (b) (docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md, 6b.3 L7,
// "Owner's answers, 2026-12-07 (verbatim)": "yes on evidence as pointing to saved item"; docs/completion/016-L6d.md):
// the evidence reference `{kind: "item", item}` on a statement answer. The record accepts it only when the item is on
// the shelf, is a saved run, and that run is completed in its frame's view of the record (the frame's run lifecycle);
// it is written as `{kind, item}`. A record file read back (parseJsonl) checks the shelf and the item kind. Readers of
// run numbers skip it (evidence/refs.ts).
import { describe, expect, it } from "vitest";
import type { EvidenceDraft, EvidenceEntry, EvidenceRef, SavedEntry } from "@hazbot/contracts";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord, type EvidenceRecord } from "./record";
import { citedItems, citedRunNumbers, refRun } from "./refs";
import { itemIdOf } from "./saved";
import { statementItemProblem, statementProblem } from "./statement";
import { createMemoryStore } from "./store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";

const ID = "ST-TEST-1";
const WORDS = "Test wording, never shown to a student.";

function fresh(): EvidenceRecord {
  let t = 1000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "s", runLifecycle: floodRunLifecycle });
  r.addFrame("lab", labRunLifecycle);
  r.setRung("open");
  return r;
}
const ev = (r: EvidenceRecord, name: string, frame?: string): EvidenceEntry => r.appendStreamEvent({ name, data: {}, at: 0 }, frame)!;
const pose = (r: EvidenceRecord): number => r.append({ kind: "statement", statementId: ID, presenter: "activity", words: WORDS, response: null, supportSeq: null }).seq;
const answer = (posedSeq: number, evidence: readonly EvidenceRef[]): EvidenceDraft =>
  ({ kind: "statement", statementId: ID, posedSeq, response: "agree", evidence, prediction: null, assistance: "prompted-content", supportSeq: null }) as EvidenceDraft;
const save = (r: EvidenceRecord, startedSeq: number, frame?: string, pausedSeq: number | null = null): SavedEntry =>
  r.append({
    kind: "saved",
    item: itemIdOf({ sessionId: "s", startedSeq, pausedSeq }),
    itemKind: pausedSeq === null ? "run" : "moment",
    sessionId: "s",
    startedSeq,
    pausedSeq,
    page: "open",
    pieces: [],
    reproducible: false,
    reason: "test",
    ...(frame !== undefined ? { frame } : {}),
  } as EvidenceDraft) as SavedEntry;

// A Lab span saved while paused; `complete` closes it with a Reset (ReloadedModel: completed, OL6b).
function labSpan(r: EvidenceRecord, complete: boolean): SavedEntry {
  const start = ev(r, "StartedModel", "lab");
  const stop = ev(r, "StoppedModel", "lab");
  const saved = save(r, start.seq, "lab");
  void stop;
  if (complete) ev(r, "ReloadedModel", "lab");
  return saved;
}

describe("L6c (b): an answer citing a saved item", () => {
  it("is accepted for a saved Lab run once its span is completed, and written as {kind, item}", () => {
    const r = fresh();
    const posed = pose(r);
    const saved = labSpan(r, false);
    expect(() => r.append(answer(posed, [{ kind: "item", item: saved.item }]))).toThrow(/whose run is not completed/);
    ev(r, "ReloadedModel", "lab");
    const e = r.append(answer(posed, [{ kind: "item", item: saved.item }]));
    expect(e).toMatchObject({ response: "agree", evidence: [{ kind: "item", item: saved.item }] });
    expect(JSON.stringify((e as { evidence: unknown }).evidence)).toBe(`[{"kind":"item","item":"${saved.item}"}]`);
    // A flood run number and a Lab item together, in the order cited.
    const both = r.append(answer(posed, [{ kind: "run", run: 1 }, { kind: "item", item: saved.item }]));
    expect((both as { evidence: unknown }).evidence).toEqual([{ kind: "run", run: 1 }, { kind: "item", item: saved.item }]);
  });

  it("is refused for an item never saved, one removed from the shelf, a saved moment, and an empty id", () => {
    const r = fresh();
    const posed = pose(r);
    expect(() => r.append(answer(posed, [{ kind: "item", item: "run:s:99" }]))).toThrow(/which is not on the shelf/);
    const saved = labSpan(r, true);
    r.append({ kind: "unsaved", item: saved.item } as EvidenceDraft);
    expect(() => r.append(answer(posed, [{ kind: "item", item: saved.item }]))).toThrow(/which is not on the shelf/);
    const start = ev(r, "StartedModel", "lab");
    const stop = ev(r, "StoppedModel", "lab");
    const moment = save(r, start.seq, "lab", stop.seq);
    ev(r, "ReloadedModel", "lab");
    expect(() => r.append(answer(posed, [{ kind: "item", item: moment.item }]))).toThrow(/a saved moment, which cannot be cited/);
    expect(statementProblem(answer(posed, [{ kind: "item", item: " " } as EvidenceRef]))).toBe("evidence[0] is an item reference without an item id");
  });

  it("is checked against its own frame: a flood run's completion does not complete a Lab span, nor the reverse", () => {
    const r = fresh();
    const posed = pose(r);
    const saved = labSpan(r, false);
    // Flood events of the page's own frame do not close the Lab span.
    ev(r, "SimulationStarted");
    ev(r, "SimulationStopped");
    expect(() => r.append(answer(posed, [{ kind: "item", item: saved.item }]))).toThrow(/whose run is not completed/);
    // A saved flood run, not completed, is refused by flood's lifecycle; a frame with no lifecycle has no runs.
    const floodStart = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!;
    const floodSaved = save(r, floodStart.seq);
    expect(() => r.append(answer(posed, [{ kind: "item", item: floodSaved.item }]))).toThrow(/whose run is not completed/);
    expect(statementItemProblem(answer(posed, [{ kind: "item", item: saved.item }]) as never, r.entries(), () => null)).toMatch(/whose run is not completed/);
  });

  it("reads back from a record file (the shelf and the kind checked there), and a file citing an unsaved item is refused", () => {
    const r = fresh();
    const posed = pose(r);
    const saved = labSpan(r, true);
    r.append(answer(posed, [{ kind: "item", item: saved.item }]));
    const text = exportJsonl(r.entries());
    expect(parseJsonl(text).at(-1)).toMatchObject({ evidence: [{ kind: "item", item: saved.item }] });
    const lines = text.trim().split("\n").filter((l) => !l.includes('"kind":"saved"'));
    expect(() => parseJsonl(lines.join("\n"))).toThrow(/which is not on the shelf/);
  });

  it("is not read as a run number (evidence/refs.ts)", () => {
    const refs: EvidenceRef[] = [{ kind: "run", run: 2 }, { kind: "item", item: "run:s:5" }, { kind: "snapshot" }, { kind: "run", run: 1 }];
    expect(citedRunNumbers(refs)).toEqual([2, 1]);
    expect(citedItems(refs)).toEqual(["run:s:5"]);
    expect(refs.map(refRun)).toEqual([2, null, null, 1]);
  });
});
