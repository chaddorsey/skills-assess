// Loads an engine fixture from disk and folds it, for the learner-state tests
// (apps/activity/src/engine/state/*.test.ts). Test support only.

import { readFileSync } from "node:fs";
import type { Facts, LearnerState } from "@hazbot/contracts";
import { parseJsonl } from "../../../apps/activity/src/evidence/export";
import { deriveFacts } from "../../../apps/activity/src/engine/facts/index";
import { deriveState } from "../../../apps/activity/src/engine/state/index";
import { RUNG_1 } from "./generate";

export const FIXTURE_DIR = new URL("./", import.meta.url);

export function loadFixture(name: string): { facts: Facts; state: LearnerState } {
  const entries = parseJsonl(readFileSync(new URL(`${name}.jsonl`, FIXTURE_DIR), "utf8"));
  const facts = deriveFacts(entries, RUNG_1);
  return { facts, state: deriveState(entries, facts, RUNG_1) };
}
