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

// Rule set version 1, 2 or 3 from packages/reporting/rules (default 3, the set in use since plan 020, unit RS3).
export function ruleSetFile(version: 1 | 2 | 3): URL {
  return new URL(`../../../../../packages/reporting/rules/ct-rules-${version}.json`, import.meta.url);
}

// The same repository fixtures, grouped under three made-up learners so that one
// learner has several activities (and, for learner-a, two simulations): the
// input of the report pages' demonstration file (plan 010, unit C9). Nothing is
// new data; the learner ids are invented.
const DEMO_LEARNERS: Readonly<Record<string, readonly string[]>> = {
  "learner-a": [
    "wildfire-model/evidence-statement.jsonl",
    "wildfire-model/engine/fair-test-drought.jsonl",
    "flooding-model/runs-start-end.jsonl",
  ],
  "learner-b": ["wildfire-model/engine/confounded.jsonl", "flooding-model/runs-levee-mid-run.jsonl"],
  "learner-c": ["wildfire-model/engine/never-ran.jsonl"],
};

export function demoFixtureInputs(): ReplayInput[] {
  const all = repositoryFixtureInputs();
  let n = 0;
  // Session ids are renamed (the fixtures' own names are test labels, one of which holds a word
  // the report pages must not show); only the session entry names the id.
  return Object.entries(DEMO_LEARNERS).flatMap(([learner, sources]) =>
    sources.map((source) => {
      const found = all.find((i) => i.source === source);
      if (found === undefined) throw new Error(`no fixture input "${source}"`);
      const sessionId = `demo-session-${++n}`;
      const entries = found.entries.map((e) => (e.kind === "session" && e.sessionId === found.sessionId ? { ...e, sessionId } : e));
      return { ...found, learner, sessionId, entries };
    }),
  );
}
