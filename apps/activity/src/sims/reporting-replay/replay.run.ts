// The runner: `npm run replay` in apps/activity (vitest, which this repository
// already uses to run TypeScript; there is no tsx or ts-node). Prints the
// replay of the repository's record fixtures, or writes it to the file named
// by REPLAY_OUT. REPLAY_RULES=1 selects rule set version 1; the default is 2.
import { readFileSync, writeFileSync, writeSync } from "node:fs";
import { it } from "vitest";
import { readCtRuleSet } from "@hazbot/reporting";
import { repositoryFixtureInputs, ruleSetFile } from "./fixtures";
import { formatReplay, replay } from "./replay";

it("replays the repository's record fixtures", () => {
  const version = process.env.REPLAY_RULES === "1" ? 1 : 2;
  const rs = readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(version), "utf8")));
  const text = formatReplay(replay(repositoryFixtureInputs(), rs));
  const to = process.env.REPLAY_OUT;
  if (to) writeFileSync(to, text);
  else writeSync(1, text);
});
