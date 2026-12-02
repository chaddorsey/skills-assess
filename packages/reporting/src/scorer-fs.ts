// The node-side half of unit C6: writing a request to disk, and reading
// canned results. Kept apart from scorer.ts so the pure code never imports
// node:fs. Not exported from index.ts. No network.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ScorerRequest } from "./interfaces";
import { scorerRequestKey, type RecordedFixture } from "./scorer";

// The request as pretty JSON, with a final newline. Stable key order (the
// order the builder wrote them in), no timestamps.
export function scorerRequestJson(request: ScorerRequest): string {
  return JSON.stringify(request, null, 2) + "\n";
}

// Writes `<dir>/<name>.json` so that what a hosted model WOULD receive can be
// read before any is called (also in recorded mode). Returns the path. The
// file name is built from the request's own key parts, so it holds no session id.
export function writeScorerRequest(request: ScorerRequest, dir: string): string {
  mkdirSync(dir, { recursive: true });
  const name = scorerRequestKey(request).replace(/[^A-Za-z0-9._-]+/g, "_");
  const path = join(dir, `${name}.json`);
  writeFileSync(path, scorerRequestJson(request));
  return path;
}

// Every `*.json` file in `dir` (sorted by name), each one a fixture or an array of them.
export function readRecordedFixtures(dir: string): RecordedFixture[] {
  const out: RecordedFixture[] = [];
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    const v = JSON.parse(readFileSync(join(dir, name), "utf8")) as RecordedFixture | RecordedFixture[];
    out.push(...(Array.isArray(v) ? v : [v]));
  }
  return out;
}
