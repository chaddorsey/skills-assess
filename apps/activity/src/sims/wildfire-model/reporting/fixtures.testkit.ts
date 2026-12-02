// Test helper (plan 010, C4): wildfire record fixtures read as records for the
// reporting layer. Reads files only; writes nothing.
import { readdirSync, readFileSync } from "node:fs";
import type { EvidenceEntry } from "@hazbot/contracts";
import { parseRecordJsonl, readRecord, type RecordRead } from "@hazbot/reporting";

export const FIXTURES = new URL("../../../../../../fixtures/", import.meta.url);

// The wildfire record fixtures the C4 metric names: evidence-statement.jsonl and every engine/*.jsonl.
export const WILDFIRE_RECORD_FIXTURES: readonly string[] = [
  "wildfire-model/evidence-statement.jsonl",
  ...readdirSync(new URL("wildfire-model/engine/", FIXTURES))
    .filter((f) => f.endsWith(".jsonl"))
    .sort()
    .map((f) => `wildfire-model/engine/${f}`),
];

export function wildfireEntries(path: string): EvidenceEntry[] {
  return parseRecordJsonl(readFileSync(new URL(path, FIXTURES), "utf8"));
}

// A record from entries: its session id from its session entry, its page from
// its first rung entry, its learner "learner-1".
export function asRecord(entries: readonly EvidenceEntry[]): RecordRead {
  const session = entries.find((e) => e.kind === "session");
  const rung = entries.find((e) => e.kind === "rung");
  if (session?.kind !== "session" || rung?.kind !== "rung") throw new Error("a record needs a session and a rung entry");
  const sim = session.sim ?? "wildfire-model";
  return readRecord(entries, session.sessionId, { sim, page: rung.enteredRung }, { [session.sessionId]: "learner-1" });
}
