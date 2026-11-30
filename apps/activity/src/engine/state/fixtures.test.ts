import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FIXTURE_NAMES,
  RUNG_1,
  STATE_FIXTURE_NAMES,
  STATE_FIXTURES,
} from "../../../../../fixtures/wildfire-model/engine/generate";
import { loadFixture } from "../../../../../fixtures/wildfire-model/engine/load";
import { exportJsonl, parseJsonl } from "../../evidence/export";
import { deriveFacts } from "../facts/index";
import { deriveState, evidenceIndex } from "./index";

// Plan Unit E5: the exact learner state for the six E3 fixtures and the two
// added here (`predicted-then-ran`, `revised-after-run`), whose JSONL and
// exact facts are also checked here (the E3 test names exactly six).
// HAZBOT_WRITE_FIXTURES=1 rewrites the files instead of checking them.

const DIR = new URL("../../../../../fixtures/wildfire-model/engine/", import.meta.url);
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const ALL = [...FIXTURE_NAMES, ...STATE_FIXTURE_NAMES];

const file = (name: string, ext: string) => new URL(`${name}.${ext}`, DIR);
const json = (x: unknown) => JSON.stringify(x, null, 2) + "\n";

describe("the two fixtures added by E5", () => {
  it("are the two the plan names", () => {
    expect(STATE_FIXTURE_NAMES).toEqual(["predicted-then-ran", "revised-after-run"]);
  });
  for (const name of STATE_FIXTURE_NAMES) {
    it(`${name}: JSONL on disk is exactly what the generator builds`, () => {
      const built = exportJsonl(STATE_FIXTURES[name]!());
      if (WRITE) writeFileSync(file(name, "jsonl"), built);
      expect(readFileSync(file(name, "jsonl"), "utf8")).toBe(built);
      expect(exportJsonl(parseJsonl(built))).toBe(built);
    });
    it(`${name}: facts equal the checked-in expected object exactly`, () => {
      const { facts } = loadFixture(name);
      if (WRITE) writeFileSync(file(name, "facts.json"), json(facts));
      expect(facts).toEqual(JSON.parse(readFileSync(file(name, "facts.json"), "utf8")));
    });
  }
});

describe("learner state of every engine fixture", () => {
  it("covers all eight", () => {
    expect(ALL).toHaveLength(8);
  });
  for (const name of ALL) {
    describe(name, () => {
      it("equals the checked-in expected state exactly", () => {
        const { state } = loadFixture(name);
        if (WRITE) writeFileSync(file(name, "state.json"), json(state));
        expect(existsSync(file(name, "state.json"))).toBe(true);
        expect(state).toStrictEqual(JSON.parse(readFileSync(file(name, "state.json"), "utf8")));
      });
      it("round-trips through JSON unchanged", () => {
        const { state } = loadFixture(name);
        expect(JSON.parse(JSON.stringify(state))).toStrictEqual(state);
      });
      it("is identical on two derivations, and after a reload of the record", () => {
        const { state } = loadFixture(name);
        expect(json(loadFixture(name).state)).toBe(json(state));
        // A reload re-reads the stored entries: export then parse is that path.
        const entries = parseJsonl(exportJsonl(parseJsonl(readFileSync(file(name, "jsonl"), "utf8"))));
        expect(json(deriveState(entries, deriveFacts(entries, RUNG_1), RUNG_1))).toBe(json(state));
      });
      it("lists in `evidence` exactly the seqs the index names", () => {
        const { state } = loadFixture(name);
        const { evidence, ...rest } = state;
        const named = [...new Set(evidenceIndex(rest).flatMap((r) => r.seqs))].sort((a, b) => a - b);
        expect(evidence.map((e) => e.seq)).toEqual(named);
      });
    });
  }
});
