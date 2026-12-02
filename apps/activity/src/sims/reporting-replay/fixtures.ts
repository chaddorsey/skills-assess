// The repository's own record fixtures, as replay inputs (plan 010, unit C8):
// nothing else is replayed. Reads files only. Wildfire records are the JSONL
// fixtures as they are. Flood has no record fixtures, only captured log
// streams (fixtures/flooding-model/runs-*.jsonl); each is turned into a record
// by the existing test helper (sims/flooding-model/reporting/fixtures.testkit.ts),
// which replays the stream through the app's own evidence record with a counter
// for a clock. Learner ids are made up (`fixture-learner-N`, in input order).

import { readdirSync, readFileSync } from "node:fs";
import { parseRecordJsonl } from "@hazbot/reporting";
import { FLOOD_STREAM_FIXTURES, floodEntries, floodSessionId, floodStream } from "../flooding-model/reporting/fixtures.testkit";
import type { ReplayInput } from "./replay";

export const FIXTURES = new URL("../../../../../fixtures/", import.meta.url);

// The page each flood stream is replayed on: a2p1 ("Let it Rain", no levees),
// except the stream that places a levee, which needs a page where levees can be
// placed (a4p5, maxLevees 10).
const FLOOD_PAGE: Readonly<Record<string, string>> = { "runs-levee-mid-run.jsonl": "a4p5" };

export function repositoryFixtureInputs(): ReplayInput[] {
  const wildfire = [
    "wildfire-model/evidence-statement.jsonl",
    "wildfire-model/evidence-two-runs.jsonl",
    ...readdirSync(new URL("wildfire-model/engine/", FIXTURES))
      .filter((f) => f.endsWith(".jsonl"))
      .sort()
      .map((f) => `wildfire-model/engine/${f}`),
  ];
  const inputs: Omit<ReplayInput, "learner">[] = [];
  for (const path of wildfire) {
    const entries = parseRecordJsonl(readFileSync(new URL(path, FIXTURES), "utf8"));
    const session = entries.find((e) => e.kind === "session");
    const rung = entries.find((e) => e.kind === "rung");
    if (session?.kind !== "session" || rung?.kind !== "rung") throw new Error(`${path}: a record needs a session and a rung entry`);
    inputs.push({ source: path, sim: "wildfire-model", page: rung.enteredRung, sessionId: session.sessionId, entries });
  }
  for (const file of FLOOD_STREAM_FIXTURES) {
    const page = FLOOD_PAGE[file] ?? "a2p1";
    const sessionId = floodSessionId(file);
    inputs.push({ source: `flooding-model/${file}`, sim: "flooding-model", page, sessionId, entries: floodEntries(floodStream(file), sessionId, page) });
  }
  return inputs.map((i, n) => ({ ...i, learner: `fixture-learner-${n + 1}` }));
}

// Rule set version 1 or 2 from packages/reporting/rules (default 2, the reviewed set).
export function ruleSetFile(version: 1 | 2): URL {
  return new URL(`../../../../../packages/reporting/rules/ct-rules-${version}.json`, import.meta.url);
}
