// Plan 023, unit EC7 (decision D13): the curriculum's synthetic streams (./streams/*.jsonl), for the tests of this unit
// and of the units that replay them (EC5's paths.test.ts, EC9's situations reader, EC10's extractor).
//
// A stream is a page's log as plan 022's captured fixtures have it (fixtures/evolution-readiness/log-stream-*.jsonl):
// one `{name, data, at}` line per event of contracts ER_EVENTS, named `<page id>-<short name>.jsonl`. Beside some is a
// `<same name>.states.json` with layer-2 states (plan 022 K10's shape) and the stream line after which each was read.
// `erStreamRecord` builds the record a page would hold: the app's own evidence record (evidence/record.ts, no run
// lifecycle: plan 022 ER3 has not given the adapter one), on the page's rung, every event appended in order; and each
// state, after its line, as an entry `{kind: "er-state", seq, at, rung, state}` (the shape the facts fold reads until ER3
// commits its own; sims/evolution-readiness/facts/state-read.ts `stateOfEntry`, best guess EC7-1 of docs/completion/023-EC7.md). The seqs are then
// renumbered 1, 2, … so the state entries sit in order (no entry here refers to another by seq).
import { readdirSync, readFileSync } from "node:fs";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";

export const ER_STREAMS_DIR = new URL("./streams/", import.meta.url);

export interface ErStreamFile {
  readonly file: string;
  readonly page: string;
  readonly text: string;
  readonly states: ErStatesFile | null;
}

export interface ErStatesFile {
  readonly stream: string;
  readonly states: readonly { readonly after: number; readonly state: unknown }[];
}

export const pageOfStream = (file: string): string => /^(a\d+p\d+)-/.exec(file)?.[1] ?? "";

export function erStreamFiles(): ErStreamFile[] {
  const names = readdirSync(ER_STREAMS_DIR).sort();
  return names
    .filter((n) => n.endsWith(".jsonl"))
    .map((file) => {
      const statesName = file.replace(/\.jsonl$/, ".states.json");
      const states = names.includes(statesName) ? (JSON.parse(readFileSync(new URL(statesName, ER_STREAMS_DIR), "utf8")) as ErStatesFile) : null;
      return { file, page: pageOfStream(file), text: readFileSync(new URL(file, ER_STREAMS_DIR), "utf8"), states };
    });
}

export const streamEvents = (text: string): StreamEvent[] =>
  text
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);

// The record of one page holding the stream (and its states, if given).
export function erStreamRecord(text: string, page: string, states: ErStatesFile | null = null): EvidenceEntry[] {
  let t = 0;
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => t, sessionId: "er-stream", runLifecycle: null });
  r.setRung(page);
  const out: EvidenceEntry[] = [...r.entries()];
  streamEvents(text).forEach((e, i) => {
    t = e.at;
    const before = r.entries().length;
    r.appendStreamEvent(e);
    out.push(...r.entries().slice(before));
    for (const s of states?.states ?? []) {
      if (s.after === i) out.push({ kind: "er-state", seq: 0, at: e.at, rung: page, state: s.state } as unknown as EvidenceEntry);
    }
  });
  return out.map((e, i) => ({ ...e, seq: i + 1 }) as EvidenceEntry);
}
