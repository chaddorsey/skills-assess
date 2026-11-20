import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as contracts from "./index";
import {
  ACTION_SPECS,
  ACTION_TYPES,
  DEFAULT_PERMISSIONS,
  SOURCES,
  TIERS,
  type Action,
  type ActionOf,
  type ActionType,
  type Presenter,
} from "./index";

describe("vocabulary", () => {
  it("gives every action exactly one tier", () => {
    expect(Object.keys(ACTION_SPECS).sort()).toEqual([...ACTION_TYPES].sort());
    expect(new Set(ACTION_TYPES).size).toBe(ACTION_TYPES.length);
    for (const type of ACTION_TYPES) {
      const tier = ACTION_SPECS[type].tier;
      expect(typeof tier).toBe("string");
      expect(TIERS.filter((t) => t === tier)).toHaveLength(1);
    }
  });

  it("requires presenter on every word-bearing action, and only on those", () => {
    for (const type of ACTION_TYPES) {
      const spec = ACTION_SPECS[type];
      expect("presenter" in spec.params, type).toBe(spec.words);
    }
    expect(ACTION_TYPES.filter((t) => ACTION_SPECS[t].words).sort()).toEqual(["hold", "say", "setPrompt"]);
  });
});

// Type-level: these are checked by `tsc --noEmit`, not at runtime.
type WordBearing = "say" | "setPrompt" | "hold";
type RequiresPresenter<T extends ActionType> = ActionOf<T> extends { presenter: Presenter } ? true : false;
const _say: RequiresPresenter<"say"> = true;
const _prompt: RequiresPresenter<"setPrompt"> = true;
const _hold: RequiresPresenter<"hold"> = true;
// A hold is presented by the activity only (OD2).
const _holdActivityOnly: ActionOf<"hold">["presenter"] extends "activity" ? true : false = true;
// No action outside the word-bearing ones carries a presenter.
type Wordless = Exclude<ActionType, WordBearing>;
const _wordless: "presenter" extends keyof ActionOf<Wordless> ? false : true = true;
// @ts-expect-error a `say` without a presenter is not an Action
const _noPresenter: Action = { type: "say", text: "hello" };
// @ts-expect-error a hold presented by Hazbot is not an Action
const _hazbotHold: Action = { type: "hold", presenter: "hazbot", anchor: "start-button", reason: "r", until: "sim.runEnded", maxMs: 1 };
void [_say, _prompt, _hold, _holdActivityOnly, _wordless, _noPresenter, _hazbotHold];

describe("default permissions", () => {
  it("deny operate for script, rules and model", () => {
    expect([...SOURCES].sort()).toEqual(["model", "rules", "script"]);
    for (const source of SOURCES) {
      expect(DEFAULT_PERMISSIONS[source].operate, source).toBe(false);
    }
  });

  it("do not let the model gate", () => {
    expect(DEFAULT_PERMISSIONS.model.gate).toBe(false);
  });
});

describe("the package", () => {
  it("exports no function at runtime", () => {
    for (const [name, value] of Object.entries(contracts)) {
      expect(typeof value, name).not.toBe("function");
    }
  });

  it("declares no exported function or class in any source file", () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = readFileSync(join(dir, file), "utf8");
      expect(text, file).not.toMatch(/export\s+(default\s+)?(async\s+)?(function|class)\b/);
      expect(text, file).not.toMatch(/export\s+const\s+\w+\s*(:[^=]+)?=\s*(async\s*)?(\([^)]*\)|\w+)\s*=>/);
    }
  });
});
