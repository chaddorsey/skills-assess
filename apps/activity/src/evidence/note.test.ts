// Plan 019, unit N1: the `note` entry (contracts evidence.ts NoteEntry; note.ts): its kind's place in the list, its
// runtime check, its key order in the record and the export, and the fold that gives an item's note.
import { EVIDENCE_KINDS, NOTE_MAX_CHARS, type EvidenceEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { exportJsonl, parseExport } from "./export";
import { noteLinkProblem, noteOf, noteProblem, notesOf, noteText } from "./note";
import { createRecord, type EvidenceRecord } from "./record";
import type { EvidenceStore } from "./store";

let clock = 1_000;
let record: EvidenceRecord;
const store = (): EvidenceStore => ({ persisted: true, load: () => [], append: () => undefined });
beforeEach(() => {
  clock = 1_000;
  record = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("a2p3");
});
const ev = (name: string, data: unknown = {}) => record.appendStreamEvent({ name, data, at: clock })!;
const saveRun = (): string => {
  const start = ev("SimulationStarted", {});
  const item = `run:s1:${start.seq}`;
  record.append({ kind: "saved", item, itemKind: "run", sessionId: "s1", startedSeq: start.seq, pausedSeq: null, page: "a2p3", pieces: [], reproducible: false, reason: "saved before replay existed" });
  return item;
};
const notes = (): EvidenceEntry[] => record.entries().filter((e) => e.kind === "note");

describe("the note entry (plan 019, N1)", () => {
  it("is its own kind, before rationale, which stays last", () => {
    expect(EVIDENCE_KINDS).toContain("note");
    expect(EVIDENCE_KINDS.indexOf("note")).toBe(EVIDENCE_KINDS.indexOf("rationale") - 1);
    expect(EVIDENCE_KINDS.at(-1)).toBe("rationale");
    expect(NOTE_MAX_CHARS).toBe(140);
  });

  it("keeps what was typed as one trimmed line of at most 140 characters; nothing left is null", () => {
    expect(noteText("  wind  from the\nwest  ")).toBe("wind from the west");
    expect(noteText("   \n ")).toBeNull();
    expect(noteText("")).toBeNull();
    expect([...noteText("é".repeat(200))!]).toHaveLength(NOTE_MAX_CHARS);
  });

  it("checks its shape: exactly kind, item, text; text null or one trimmed line within the limit", () => {
    expect(noteProblem({ kind: "note", item: "run:s1:3", text: "dry grass" })).toBeNull();
    expect(noteProblem({ kind: "note", item: "run:s1:3", text: null })).toBeNull();
    expect(noteProblem({ kind: "note", item: "run:s1:3", text: "" })).toMatch(/null/);
    expect(noteProblem({ kind: "note", item: "run:s1:3", text: " padded " })).toMatch(/one trimmed line/);
    expect(noteProblem({ kind: "note", item: "run:s1:3", text: "x".repeat(141) })).toMatch(/one trimmed line|longer/);
    expect(noteProblem({ kind: "note", item: "", text: "a" })).toMatch(/item/);
    expect(noteProblem({ kind: "note", item: "run:s1:3" })).toMatch(/missing/);
    expect(noteProblem({ kind: "note", item: "run:s1:3", text: "a", assistance: "unaided" })).toMatch(/not part/);
    expect(noteProblem({ kind: "saved" })).toBeNull();
  });

  it("is appended in key order, only on a saved item, and only when it changes the note", () => {
    const item = saveRun();
    expect(() => record.append({ kind: "note", item: "run:s1:999", text: "x" })).toThrow(/never saved/);
    expect(() => record.append({ kind: "note", item, text: null })).toThrow(/no note to remove/);
    const first = record.append({ kind: "note", item, text: "dry grass burns fast" });
    expect(Object.keys(first)).toEqual(["seq", "at", "rung", "kind", "item", "text"]);
    expect(first).not.toHaveProperty("assistance");
    expect(() => record.append({ kind: "note", item, text: "dry grass burns fast" })).toThrow(/unchanged/);
    record.append({ kind: "note", item, text: "dry grass, west wind" });
    expect(noteOf(record.entries(), item)).toBe("dry grass, west wind");
    record.append({ kind: "note", item, text: null });
    expect(noteOf(record.entries(), item)).toBeNull();
    expect(notesOf(record.entries()).size).toBe(0);
    expect(notes().map((e) => (e.kind === "note" ? e.text : "?"))).toEqual(["dry grass burns fast", "dry grass, west wind", null]);
    expect(noteLinkProblem({ kind: "note", item, text: null }, record.entries())).toMatch(/no note to remove/);
  });

  it("goes out in the export and back in unchanged; a malformed note in a file is refused with its line", () => {
    const item = saveRun();
    record.append({ kind: "note", item, text: "fast in the grass" });
    const text = exportJsonl(record.entries());
    const back = parseExport(text);
    expect(back.entries.filter((e) => e.kind === "note")).toEqual(notes());
    expect(exportJsonl(back.entries)).toBe(text);
    const bad = text.replace('"text":"fast in the grass"', '"text":""');
    expect(() => parseExport(bad)).toThrow(/note entry refused/);
  });
});
