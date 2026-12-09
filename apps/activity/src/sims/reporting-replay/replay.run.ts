// The runner: `npm run replay` in apps/activity (vitest, which this repository
// already uses to run TypeScript; there is no tsx or ts-node). Prints the
// replay of the repository's record fixtures, or writes it to the file named
// by REPLAY_OUT. REPLAY_RULES=1 or 2 selects rule set version 1 or 2; the default is 3 (plan 020, unit RS3).
// REPLAY_RULES_FILE=<path> reads the rule set from that file instead (plan 020, RS3: to measure what a rule set's
// label alone changes in the output, by a copy of a set under another version).
import { readFileSync, writeFileSync, writeSync } from "node:fs";
import { it } from "vitest";
import { readCtRuleSet, reportFile, reportFileText } from "@hazbot/reporting";
import { demoFixtureInputs, repositoryFixtureInputs, ruleSetFile } from "./fixtures";
import { formatReplay, replay } from "./replay";

function ruleSetText(): string {
  const f = process.env.REPLAY_RULES_FILE;
  return f ? readFileSync(f, "utf8") : readFileSync(ruleSetFile(ruleVersion()), "utf8");
}

function ruleVersion(): 1 | 2 | 3 {
  const v = process.env.REPLAY_RULES;
  return v === "1" ? 1 : v === "2" ? 2 : 3;
}

it("replays the repository's record fixtures", () => {
  const rs = readCtRuleSet(JSON.parse(ruleSetText()));
  const text = formatReplay(replay(repositoryFixtureInputs(), rs));
  const to = process.env.REPLAY_OUT;
  if (to) writeFileSync(to, text);
  else writeSync(1, text);
});

// REPLAY_REPORT_OUT=<file>: the serialised report (docs: packages/reporting/src/report-file.ts)
// of the demonstration learners, which scripts/ct-pages.mjs turns into pages.
it("writes the serialised report of the demonstration learners", () => {
  const to = process.env.REPLAY_REPORT_OUT;
  if (!to) return;
  const rs = readCtRuleSet(JSON.parse(ruleSetText()));
  const r = replay(demoFixtureInputs(), rs);
  writeFileSync(to, reportFileText(reportFile(r.report, r.profile, rs)));
});
