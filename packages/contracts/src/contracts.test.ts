import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as contracts from "./index";
import {
  ACTION_SPECS,
  ACTION_TYPES,
  ANCHOR_IDS,
  ANY_ANCHOR_IDS,
  DEFAULT_PERMISSIONS,
  EXTRA_ANCHOR_IDS,
  TARGET_KINDS,
  SOURCES,
  TIERS,
  type Action,
  type ActionOf,
  type ActionType,
  type Presenter,
} from "./index";

describe("vocabulary", () => {
  it("names four places on our own surface, the thinking box among them (Unit E4)", () => {
    expect(contracts.SURFACE_IDS).toEqual(["home", "prompt", "sim", "thinking"]);
  });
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

  // Pedagogical engine plan, KE3.
  it("puts the graph actions and stepTo in their tiers, with their parameters", () => {
    expect(ACTION_SPECS.openGraph).toEqual({ tier: "view", words: false, params: {} });
    expect(ACTION_SPECS.closeGraph).toEqual({ tier: "view", words: false, params: {} });
    expect(ACTION_SPECS.highlightGraph.tier).toBe("annotate");
    expect(ACTION_SPECS.highlightGraph.params).toEqual({
      series: { kind: "enum", values: ["zone1", "zone2", "zone3"] },
      stretch: { kind: "enum", values: ["whole", "steepest"] },
    });
    expect(ACTION_SPECS.clearGraphHighlight).toEqual({ tier: "annotate", words: false, params: {} });
    expect(ACTION_SPECS.stepTo).toEqual({ tier: "indicate", words: false, params: { target: { kind: "target" } } });
    expect(ACTION_TYPES).toHaveLength(22);
  });

  it("has a fourth target kind, graph", () => {
    expect(TARGET_KINDS).toEqual(["anchor", "surface", "region", "graph"]);
  });

  it("keeps the extra anchors apart from Concord's ten", () => {
    expect(ANCHOR_IDS).toHaveLength(10);
    expect(EXTRA_ANCHOR_IDS).toEqual(["right-panel-tab", "right-panel", "vegetation-key-switch"]);
    for (const id of EXTRA_ANCHOR_IDS) expect(ANCHOR_IDS as readonly string[]).not.toContain(id);
    expect(ANY_ANCHOR_IDS).toEqual([...ANCHOR_IDS, ...EXTRA_ANCHOR_IDS]);
  });

  it("lets only pulse take an extra anchor as a parameter; gates and operate stay on Concord's ten", () => {
    const kindOf = (type: ActionType): string[] =>
      Object.values(ACTION_SPECS[type].params as Record<string, { kind: string }>).map((p) => p.kind);
    expect(ACTION_TYPES.filter((t) => kindOf(t).includes("anyAnchor"))).toEqual(["pulse"]);
    expect(ACTION_TYPES.filter((t) => kindOf(t).includes("anchor"))).toEqual(["cover", "uncover", "hold", "operate"]);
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
// An extra anchor may be pulsed and targeted, but not covered, held or operated.
const _pulseExtra: Action = { type: "pulse", anchor: "right-panel-tab" };
const _targetExtra: Action = { type: "lookAt", target: { kind: "anchor", id: "right-panel" } };
const _graphTarget: Action = { type: "pointAt", target: { kind: "graph", series: "zone1", stretch: "steepest" } };
// @ts-expect-error cover takes one of Concord's ten
const _coverExtra: Action = { type: "cover", anchor: "right-panel-tab" };
// @ts-expect-error operate takes one of Concord's ten
const _operateExtra: Action = { type: "operate", anchor: "right-panel-tab" };
// @ts-expect-error openGraph has no parameters
const _openGraphParam: Action = { type: "openGraph", series: "zone1" };
void [_say, _prompt, _hold, _holdActivityOnly, _wordless, _noPresenter, _hazbotHold];
void [_pulseExtra, _targetExtra, _graphTarget, _coverExtra, _operateExtra, _openGraphParam];

describe("default permissions", () => {
  it("deny operate for script, rules and model", () => {
    expect([...SOURCES].sort()).toEqual(["model", "rules", "script"]);
    for (const source of SOURCES) {
      expect(DEFAULT_PERMISSIONS[source].operate, source).toBe(false);
    }
  });

  it("are unchanged by the pedagogical engine plan: operate off everywhere, every other cell as before", () => {
    expect(DEFAULT_PERMISSIONS).toEqual({
      script: { indicate: true, view: true, annotate: true, gate: true, operate: false, edit: true },
      rules: { indicate: true, view: true, annotate: true, gate: true, operate: false, edit: true },
      model: { indicate: true, view: true, annotate: true, gate: false, operate: false, edit: false },
    });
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
