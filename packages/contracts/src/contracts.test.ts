import { afterAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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
  GRAPH_RANGES,
  TARGET_KINDS,
  SOURCES,
  TIERS,
  WILDFIRE_VOCABULARY,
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
    // Plan 004, S7 (K3): the series is a kind resolved from the simulation's
    // vocabulary; wildfire's values are the baseline's.
    expect(ACTION_SPECS.highlightGraph.params).toEqual({
      series: { kind: "graphSeries" },
      stretch: { kind: "enum", values: ["whole", "steepest"] },
    });
    expect(WILDFIRE_VOCABULARY.graphSeries).toEqual(["zone1", "zone2", "zone3"]);
    expect(ACTION_SPECS.clearGraphHighlight).toEqual({ tier: "annotate", words: false, params: {} });
    expect(ACTION_SPECS.stepTo).toEqual({ tier: "indicate", words: false, params: { target: { kind: "target" } } });
    // Unit E11 added setGraphRange: was 22. clearPulse (2026-11-23): was 23.
    expect(ACTION_TYPES).toHaveLength(24);
    expect(ACTION_SPECS.clearPulse).toEqual({ tier: "indicate", words: false, params: {} });
  });

  // Unit E11 (plan amendment 58): showing all the data is a view action, like
  // opening the graph; it takes one of two ranges and no other parameter.
  it("puts setGraphRange in the view tier, with a range of all or recent", () => {
    expect(ACTION_SPECS.setGraphRange).toEqual({
      tier: "view",
      words: false,
      params: { range: { kind: "enum", values: ["all", "recent"] } },
    });
    expect(GRAPH_RANGES).toEqual(["all", "recent"]);
    expect(ACTION_TYPES).toContain("setGraphRange");
    // The view tier is permitted to every source, operate to none (D7): the
    // range control is reachable without enabling operate.
    for (const source of SOURCES) {
      expect(DEFAULT_PERMISSIONS[source].view, source).toBe(true);
      expect(DEFAULT_PERMISSIONS[source].operate, source).toBe(false);
    }
  });

  it("has a fourth target kind, graph", () => {
    expect(TARGET_KINDS).toEqual(["anchor", "surface", "region", "graph"]);
  });

  // Plan 004, S7: re-pointed at wildfire's vocabulary; the values are the baseline's.
  it("keeps the extra anchors apart from Concord's ten", () => {
    const gate = WILDFIRE_VOCABULARY.gateAnchors.ids;
    const all = Object.keys(WILDFIRE_VOCABULARY.anchors);
    expect(gate).toHaveLength(10);
    expect(all.filter((id) => !(gate as readonly string[]).includes(id))).toEqual(["right-panel-tab", "right-panel", "vegetation-key-switch"]);
    expect(gate).toBe(ANCHOR_IDS);
    expect(all).toEqual([...ANCHOR_IDS, ...EXTRA_ANCHOR_IDS]);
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
// @ts-expect-error setGraphRange takes "all" or "recent" only
const _rangeBad: Action = { type: "setGraphRange", range: "some" };
// @ts-expect-error setGraphRange needs its range
const _rangeMissing: Action = { type: "setGraphRange" };
const _rangeAll: Action = { type: "setGraphRange", range: "all" };
void [_pulseExtra, _targetExtra, _graphTarget, _coverExtra, _operateExtra, _openGraphParam];
void [_rangeBad, _rangeMissing, _rangeAll];

// Plan 004, unit S7 (K3): wildfire's vocabulary object, with the baseline's values.
describe("wildfire's vocabulary (contracts/src/sims/wildfire-model.ts)", () => {
  it("has the ten anchors and three extras, each found by its test id, in the baseline's order", () => {
    expect(Object.keys(WILDFIRE_VOCABULARY.anchors)).toEqual([
      "restart-button", "clear-all-button", "terrain-button", "spark-button", "start-button",
      "fireline-button", "helitack-button", "terrain-panel-container", "terrain-next", "terrain-wind",
      "right-panel-tab", "right-panel", "vegetation-key-switch",
    ]);
    for (const [id, locator] of Object.entries(WILDFIRE_VOCABULARY.anchors)) expect(locator, id).toEqual({ by: "testId", testId: id });
    expect(WILDFIRE_VOCABULARY.gateAnchors.name).toBe("Concord's ten anchors");
  });

  it("has the baseline's region names, graph series and predicate names", () => {
    expect(WILDFIRE_VOCABULARY.regions).toEqual(["burned", "burning", "zone", "spark", "town"]);
    expect(WILDFIRE_VOCABULARY.regions).toBe(contracts.REGION_NAMES);
    expect(WILDFIRE_VOCABULARY.graphSeries).toEqual(["zone1", "zone2", "zone3"]);
    expect(WILDFIRE_VOCABULARY.graphSeries).toBe(contracts.GRAPH_SERIES);
    expect(WILDFIRE_VOCABULARY.predicates).toBe(contracts.PREDICATE_NAMES);
    expect(contracts.PREDICATE_NAMES).toEqual([
      "sim.runStarted", "sim.runEnded", "sim.restarted", "sim.sparkPlaced", "sim.setupChanged", "sim.setupChangedThenRun",
    ]);
  });

  it("makes a hold's until a predicate kind and leaves the predicates' needs as they were", () => {
    expect(ACTION_SPECS.hold.params.until).toEqual({ kind: "predicate" });
    expect(Object.keys(contracts.PREDICATE_NEEDS)).toEqual([...contracts.PREDICATE_NAMES]);
    expect(contracts.WILDFIRE_INTERACTIVE_NAME).toBe("Wildfire");
  });
});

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
    const files = sourceFiles(dir);
    expect(files.length).toBeGreaterThan(0);
    expect(files).toContain("sim.ts");
    for (const file of files) {
      const text = readFileSync(join(dir, file), "utf8");
      expect(text, file).not.toMatch(EXPORTED_FUNCTION_OR_CLASS);
      expect(text, file).not.toMatch(EXPORTED_ARROW);
    }
    expect(functionOffenders(dir)).toEqual([]);
  });

  // Plan 004, unit S1 (K4): per-simulation tables go in subfolders
  // (`src/sims/<key>.ts`), so the check walks every subfolder. Shown with a
  // temporary tree written by the test: the offender sits in a subfolder, where
  // a top-level-only listing would not see it.
  describe("the no-function check reaches subfolders", () => {
    const tmp = mkdtempSync(join(tmpdir(), "hazbot-contracts-"));
    afterAll(() => rmSync(tmp, { recursive: true, force: true }));

    it("finds an exported function in a subfolder, and only there", () => {
      const write = (rel: string, text: string) => {
        mkdirSync(dirname(join(tmp, rel)), { recursive: true });
        writeFileSync(join(tmp, rel), text);
      };
      write("index.ts", 'export * from "./sims/flood";\n');
      write("sims/flood.ts", "export const FLOOD_TABS = [\"Graph\"] as const;\n");
      write("sims/flood.test.ts", "export function helper() {}\n");
      expect(functionOffenders(tmp)).toEqual([]);

      write("sims/deep/bad.ts", "export function locate(name: string) { return name; }\n");
      write("sims/arrow.ts", "export const read = (x: number) => x;\n");
      expect(functionOffenders(tmp).sort()).toEqual(["sims/arrow.ts", "sims/deep/bad.ts"]);
      // The listing this test used before S1 read the top level only.
      expect(readdirSync(tmp).filter((f) => f.endsWith(".ts"))).toEqual(["index.ts"]);
    });
  });
});

const EXPORTED_FUNCTION_OR_CLASS = /export\s+(default\s+)?(async\s+)?(function|class)\b/;
const EXPORTED_ARROW = /export\s+const\s+\w+\s*(:[^=]+)?=\s*(async\s*)?(\([^)]*\)|\w+)\s*=>/;

// Every non-test `.ts` file under `dir`, in every subfolder, relative to `dir`
// with forward slashes.
function sourceFiles(dir: string, rel = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const path = rel === "" ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules") out.push(...sourceFiles(dir, path));
    } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
      out.push(path);
    }
  }
  return out;
}

function functionOffenders(dir: string): string[] {
  return sourceFiles(dir).filter((file) => {
    const text = readFileSync(join(dir, file), "utf8");
    return EXPORTED_FUNCTION_OR_CLASS.test(text) || EXPORTED_ARROW.test(text);
  });
}
