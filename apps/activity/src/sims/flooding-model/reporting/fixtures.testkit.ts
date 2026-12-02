// Test helper (plan 010, C4): flood records built from the captured log
// streams (fixtures/flooding-model/runs-*.jsonl), which are streams, not
// records. Each stream is replayed through the app's own evidence record as
// the live page does (createRecord with flood's lifecycle; as
// sims/flooding-model/run-lifecycle.test.ts `replay`), so the record holds its
// session entry (sim "flooding-model"), a rung entry for the page, every event
// as a `student-event`, and the `abandoned` entries the lifecycle appends.
// The clock is a counter, so the bytes are the same on every run. Reads files only.
import { readdirSync, readFileSync } from "node:fs";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { readRecord, type RecordRead } from "@hazbot/reporting";
import { createRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { floodRunLifecycle } from "../run-lifecycle";

const FLOOD = new URL("../../../../../../fixtures/flooding-model/", import.meta.url);

export const FLOOD_STREAM_FIXTURES: readonly string[] = readdirSync(FLOOD)
  .filter((f) => /^runs-.*\.jsonl$/.test(f))
  .sort();

export function floodStream(file: string): StreamEvent[] {
  return readFileSync(new URL(file, FLOOD), "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);
}

export function floodSessionId(file: string): string {
  return `fixture-flood-${file.replace(/\.jsonl$/, "")}`;
}

// The record a flood page on `page` would hold after `stream`.
export function floodEntries(stream: readonly StreamEvent[], sessionId: string, page = "a2p1"): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({
    store: createMemoryStore([], "flooding-model"),
    now: () => ++t,
    sessionId,
    runLifecycle: floodRunLifecycle,
  });
  r.setRung(page);
  for (const e of stream) r.appendStreamEvent(e);
  return [...r.entries()];
}

export function floodRecord(entries: readonly EvidenceEntry[], sessionId: string, page = "a2p1"): RecordRead {
  return readRecord(entries, sessionId, { sim: "flooding-model", page }, { [sessionId]: "learner-1" });
}

export function floodFixtureRecord(file: string, page = "a2p1"): RecordRead {
  const sid = floodSessionId(file);
  return floodRecord(floodEntries(floodStream(file), sid, page), sid, page);
}
