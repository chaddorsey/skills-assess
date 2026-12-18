import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTION_SPECS, ACTION_TYPES, GRAPH_SERIES, PREDICATE_NAMES, WILDFIRE_VOCABULARY, type SimVocabulary } from "@hazbot/contracts";
import type { Action, ActionType, ParamSpec } from "@hazbot/contracts";
import { validateRequest } from "../../actions/validate";
import {
  MAX_SCRIPT_LINES,
  buildScriptSchema,
  formatAction,
  formatScript,
  parseScript,
  validateScript,
} from "./language";
import type { ScriptError } from "./language";
import schema from "./schema.json";
import { floodAdapter } from "../../sims/flooding-model/adapter";
import { cbioAdapter } from "../../sims/connected-bio-spaces/adapter";

const errorsOf = (text: string): readonly ScriptError[] => {
  const r = parseScript(text);
  if (r.ok) throw new Error("expected parse errors");
  return r.errors;
};
const actionsOf = (text: string): Action[] => {
  const r = parseScript(text);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.script.steps.flatMap((s) => (s.kind === "action" ? [s.action] : []));
};

describe("parseScript: the notation", () => {
  it("three lines are three actions, in order, with their source lines", () => {
    const r = parseScript("moveTo region:burned\n\n# a comment\nlookAt surface:home  # trailing\npointAt anchor:start-button\n");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.script.version).toBe(1);
    expect(r.script.steps.map((s) => s.line)).toEqual([1, 4, 5]);
    expect(r.script.steps.map((s) => s.kind === "action" && s.action)).toEqual([
      { type: "moveTo", target: { kind: "region", region: { name: "burned" } } },
      { type: "lookAt", target: { kind: "surface", id: "home" } },
      { type: "pointAt", target: { kind: "anchor", id: "start-button" } },
    ]);
  });

  it("parses the documented examples", () => {
    expect(actionsOf('say hazbot "Look where it burned."')).toEqual([
      { type: "say", presenter: "hazbot", text: "Look where it burned." },
    ]);
    expect(actionsOf("highlight burned tint")).toEqual([
      { type: "highlight", region: { name: "burned" }, style: "tint" },
    ]);
    expect(actionsOf("moveTo region:zone:1")).toEqual([
      { type: "moveTo", target: { kind: "region", region: { name: "zone", index: 1 } } },
    ]);
    expect(actionsOf("view region:zone:2")).toEqual([{ type: "view", region: { name: "zone", index: 2 } }]);
    expect(actionsOf('hold activity start-button "Change the setup, then run again." sim.setupChangedThenRun 60s')).toEqual([
      {
        type: "hold",
        presenter: "activity",
        anchor: "start-button",
        reason: "Change the setup, then run again.",
        until: "sim.setupChangedThenRun",
        maxMs: 60_000,
      },
    ]);
    expect(actionsOf("hold activity start-button \"x\" sim.runEnded 1500ms")[0]).toMatchObject({ maxMs: 1500 });
  });

  // Pedagogical engine plan, KE3.
  it("parses the graph target, the new verbs and the extra anchors", () => {
    expect(actionsOf("pointAt graph:zone1:steepest")).toEqual([
      { type: "pointAt", target: { kind: "graph", series: "zone1", stretch: "steepest" } },
    ]);
    expect(actionsOf("openGraph\nhighlightGraph zone2 whole\nclearGraphHighlight\ncloseGraph\n")).toEqual([
      { type: "openGraph" },
      { type: "highlightGraph", series: "zone2", stretch: "whole" },
      { type: "clearGraphHighlight" },
      { type: "closeGraph" },
    ]);
    expect(actionsOf("stepTo anchor:right-panel-tab\nstepTo graph:zone3:whole\n")).toEqual([
      { type: "stepTo", target: { kind: "anchor", id: "right-panel-tab" } },
      { type: "stepTo", target: { kind: "graph", series: "zone3", stretch: "whole" } },
    ]);
    expect(actionsOf("pulse right-panel-tab\nlookAt anchor:right-panel\n")).toEqual([
      { type: "pulse", anchor: "right-panel-tab" },
      { type: "lookAt", target: { kind: "anchor", id: "right-panel" } },
    ]);
    expect(formatAction({ type: "moveTo", target: { kind: "graph", series: "zone1", stretch: "steepest" } })).toBe(
      "moveTo graph:zone1:steepest",
    );
    expect(formatAction({ type: "highlightGraph", series: "zone1", stretch: "steepest" })).toBe("highlightGraph zone1 steepest");
    expect(formatAction({ type: "openGraph" })).toBe("openGraph");
  });

  // Unit E11 (plan amendment 58).
  it("parses and formats setGraphRange, and refuses a range not in the list", () => {
    expect(actionsOf("setGraphRange all\nsetGraphRange recent\n")).toEqual([
      { type: "setGraphRange", range: "all" },
      { type: "setGraphRange", range: "recent" },
    ]);
    expect(formatAction({ type: "setGraphRange", range: "all" })).toBe("setGraphRange all");
    const bad = parseScript("setGraphRange everything\n");
    expect(bad.ok).toBe(false);
    expect(parseScript("setGraphRange\n").ok).toBe(false);
  });

  it("parses wait for, wait and on blocks", () => {
    const r = parseScript("wait for sim.runEnded\nwait 2s\non sim.runStarted\n  pulse start-button\n  wait 500ms\ngoHome\n");
    expect(r).toEqual({
      ok: true,
      script: {
        version: 1,
        steps: [
          { kind: "waitFor", line: 1, predicate: "sim.runEnded" },
          { kind: "wait", line: 2, ms: 2000 },
          {
            kind: "on",
            line: 3,
            predicate: "sim.runStarted",
            steps: [
              { kind: "action", line: 4, action: { type: "pulse", anchor: "start-button" } },
              { kind: "wait", line: 5, ms: 500 },
            ],
          },
          { kind: "action", line: 6, action: { type: "goHome" } },
        ],
      },
    });
  });

  it("a # inside quotes is text, and escapes work", () => {
    expect(actionsOf('say hazbot "Look #1 \\"here\\" \\\\ ok"')[0]).toEqual({
      type: "say",
      presenter: "hazbot",
      text: 'Look #1 "here" \\ ok',
    });
  });

  it("an empty script is a valid, empty script", () => {
    expect(parseScript("# nothing\n\n")).toEqual({ ok: true, script: { version: 1, steps: [] } });
  });
});

describe("parseScript: every error is reported at parse with its line", () => {
  const cases: [string, string, number, string, RegExp][] = [
    ["unknown verb", "goHome\ngoHome\nflyAway region:burned\n", 3, "unknown-verb", /flyAway/],
    ["too few arguments", "goHome\nmoveTo\n", 2, "wrong-argument-count", /moveTo takes 1/],
    ["too many arguments", "goHome now\n", 1, "wrong-argument-count", /goHome takes 0/],
    ["bad target kind", "goHome\nmoveTo burned\n", 2, "bad-argument", /target/],
    ["bad anchor in a target", "moveTo anchor:nope\n", 1, "bad-argument", /nope/],
    ["bad surface", "moveTo surface:nope\n", 1, "bad-argument", /nope/],
    ["bad region", "moveTo region:lava\n", 1, "bad-argument", /lava/],
    ["bad region index", "view zone:x\n", 1, "bad-argument", /index/],
    ["bad anchor", "pulse start\n", 1, "bad-argument", /anchor/],
    ["bad enum", "highlight burned glow\n", 1, "bad-argument", /glow/],
    ["bad graph series", "lookAt graph:zone4:whole\n", 1, "bad-argument", /zone4/],
    ["bad graph stretch", "lookAt graph:zone1:flattest\n", 1, "bad-argument", /flattest/],
    ["graph target without a stretch", "lookAt graph:zone1\n", 1, "bad-argument", /graph:SERIES:STRETCH/],
    ["graph target with too many parts", "lookAt graph:zone1:whole:3\n", 1, "bad-argument", /graph:SERIES:STRETCH/],
    ["bad highlightGraph series", "highlightGraph zone9 whole\n", 1, "bad-argument", /zone9/],
    ["highlightGraph without a stretch", "highlightGraph zone1\n", 1, "wrong-argument-count", /highlightGraph takes 2/],
    ["openGraph with an argument", "openGraph zone1\n", 1, "wrong-argument-count", /openGraph takes 0/],
    ["cover of an extra anchor", "cover right-panel-tab\n", 1, "bad-argument", /right-panel-tab/],
    ["hold of an extra anchor", 'hold activity right-panel "x" sim.runEnded 5s\n', 1, "bad-argument", /right-panel/],
    ["bad presenter", 'say robot "hi"\n', 1, "bad-argument", /robot/],
    ["unquoted text", "say hazbot hello\n", 1, "bad-argument", /double quotes/],
    ["quoted non-text", 'highlight "burned" tint\n', 1, "bad-argument", /quotes/],
    ["bad duration", 'hold activity start-button "x" sim.runEnded soon\n', 1, "bad-argument", /30s or 1500ms/],
    ["zero duration", "wait 0s\n", 1, "bad-argument", /zero/],
    ["over-long duration", "wait 600s\n", 1, "bad-argument", /limit/],
    ["unknown predicate in wait for", "goHome\nwait for sim.exploded\n", 2, "unknown-predicate", /sim\.exploded/],
    ["unknown predicate in on", "on sim.exploded\n  goHome\n", 1, "unknown-predicate", /sim\.exploded/],
    ["unknown predicate in hold", 'hold activity start-button "x" sim.nope 5s\n', 1, "bad-argument", /sim\.nope/],
    ["unterminated string", 'goHome\nsay hazbot "oops\n', 2, "unterminated-string", /not closed/],
    ["empty block at end", "goHome\non sim.runEnded\n", 2, "empty-block", /nothing/],
    ["empty block before more steps", "on sim.runEnded\n# only a comment\ngoHome\n", 1, "empty-block", /nothing/],
    ["stray indent", "goHome\n  goHome\n", 2, "unexpected-indent", /on block/],
    ["nested handler", "on sim.runEnded\n  on sim.runStarted\n    goHome\n", 2, "nested-handler", /inside/],
    ["empty text", 'say hazbot "  "\n', 1, "bad-argument", /empty/],
    ["text over the limit", `say hazbot "${"a".repeat(401)}"\n`, 1, "bad-argument", /limit/],
  ];
  for (const [name, text, line, kind, msg] of cases) {
    it(name, () => {
      const errs = errorsOf(text);
      const e = errs.find((x) => x.kind === kind);
      expect(e, JSON.stringify(errs)).toBeDefined();
      expect(e!.line).toBe(line);
      expect(e!.message).toMatch(msg);
    });
  }

  it("an over-long script is refused with the too-long error and no script", () => {
    const text = "goHome\n".repeat(MAX_SCRIPT_LINES + 1);
    const r = parseScript(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toMatchObject({ kind: "too-long", line: MAX_SCRIPT_LINES + 1 });
    expect(parseScript("goHome\n".repeat(MAX_SCRIPT_LINES - 1)).ok).toBe(true);
  });

  it("reports every error, not just the first, in line order, and returns no script", () => {
    const r = parseScript("goHome\nfly\nmoveTo\nwait for sim.nope\n");
    expect(r.ok).toBe(false);
    expect("script" in r).toBe(false);
    if (!r.ok) expect(r.errors.map((e) => [e.line, e.kind])).toEqual([
      [2, "unknown-verb"],
      [3, "wrong-argument-count"],
      [4, "unknown-predicate"],
    ]);
  });

  it("never throws, whatever it is handed", () => {
    for (const bad of [undefined, null, 42, {}, "\u0000\"\\", "\"", "on", "wait", "wait for", "on \"x\""]) {
      expect(() => parseScript(bad as unknown as string)).not.toThrow();
    }
    expect(parseScript(undefined as unknown as string).ok).toBe(false);
  });
});

// ---- Every verb round-trips ----------------------------------------------------

function samples(type: ActionType): Action[] {
  const params = Object.entries(ACTION_SPECS[type].params as Record<string, ParamSpec>);
  const variants = (spec: ParamSpec): unknown[] => {
    switch (spec.kind) {
      case "target":
        return [
          { kind: "anchor", id: "terrain-wind" },
          { kind: "surface", id: "sim" },
          { kind: "region", region: { name: "burned" } },
          { kind: "region", region: { name: "zone", index: 1 } },
          { kind: "anchor", id: "right-panel-tab" },
          { kind: "graph", series: "zone1", stretch: "steepest" },
          { kind: "graph", series: "zone3", stretch: "whole" },
        ];
      case "region": return [{ name: "burning" }, { name: "town", index: 3 }];
      case "anchor": return ["spark-button"];
      case "anyAnchor": return ["spark-button", "right-panel-tab", "right-panel", "vegetation-key-switch"];
      // Plan 004, S7: the kinds that were enums of wildfire's tables, with the same values.
      case "graphSeries": return [...GRAPH_SERIES];
      case "predicate": return [...PREDICATE_NAMES];
      case "text": return ['Say "this" \\ # that'];
      case "durationMs": return [1500, 30_000];
      case "enum": return [...spec.values];
      // Plan 008, unit A1: the family's kinds.
      case "idea": return ["ST-W-001", "idea-12"];
      // Plan 020, unit FR2 (named edit: a new parameter kind, `caption`'s row; was no case for it).
      case "wordingRow": return ["W-FR-a1p7-aff-2", "W1-why-prompt"];
      case "record": {
        let recs: Record<string, unknown>[] = [{}];
        for (const [n, f] of Object.entries(spec.fields)) recs = recs.flatMap((r) => variants(f).map((v) => ({ ...r, [n]: v })));
        return recs;
      }
      case "list": {
        // One item, and the longest list whose items keep `unique`.
        const items = variants(spec.of);
        const keyOf = (x: unknown) => JSON.stringify(typeof spec.unique === "string" ? (x as Record<string, unknown>)[spec.unique] : x);
        const longest: unknown[] = [];
        for (const x of items) {
          if (longest.length < spec.max && !longest.some((y) => keyOf(y) === keyOf(x))) longest.push(x);
        }
        return [items.slice(0, spec.min), longest];
      }
    }
  };
  let out: Record<string, unknown>[] = [{ type }];
  for (const [name, spec] of params) {
    out = out.flatMap((o) => variants(spec).map((v) => ({ ...o, [name]: v })));
  }
  return out as unknown as Action[];
}

describe("round trip through the notation", () => {
  for (const type of ACTION_TYPES) {
    it(`${type}`, () => {
      for (const action of samples(type)) {
        const line = formatAction(action);
        const r = parseScript(line);
        expect(r.ok, `${line}: ${JSON.stringify(r)}`).toBe(true);
        if (r.ok) expect(r.script.steps).toEqual([{ kind: "action", line: 1, action }]);
      }
    });
  }

  it("a whole script round-trips, and the notation survives JSON", () => {
    const text = "wait for sim.runEnded\nmoveTo region:zone:1\non sim.runStarted\n  pulse start-button\n  wait 2s\nwait 1500ms\n";
    const r = parseScript(text);
    if (!r.ok) throw new Error("parse");
    expect(formatScript(r.script)).toBe(text);
    expect(validateScript(JSON.parse(JSON.stringify(r.script)))).toEqual(r);
  });
});

// ---- Canonical JSON and the schema -------------------------------------------------

describe("schema.json", () => {
  const defs = (schema as unknown as { $defs: Record<string, { enum?: string[] }> }).$defs;
  it("is draft 2020-12", () => {
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
  });
  it("the verb enum equals ACTION_TYPES and the predicate enum equals PREDICATE_NAMES", () => {
    expect(defs.verb!.enum).toEqual([...ACTION_TYPES]);
    expect(defs.predicate!.enum).toEqual([...PREDICATE_NAMES]);
  });
  it("has a per-action definition for exactly the contracts' verbs, with their parameters", () => {
    const one = (schema as unknown as { $defs: { action: { oneOf: { required: string[]; properties: { type: { const: string } } }[] } } }).$defs.action.oneOf;
    expect(one.map((o) => o.properties.type.const)).toEqual([...ACTION_TYPES]);
    for (const o of one) {
      const t = o.properties.type.const as ActionType;
      expect(o.required).toEqual(["type", ...Object.keys(ACTION_SPECS[t].params)]);
    }
  });
  it("has the graph target, and keeps the gate anchors apart from the anchors a target or a pulse may name", () => {
    const d = (schema as unknown as { $defs: Record<string, any> }).$defs;
    expect(d.anchorId.enum).toHaveLength(10);
    expect(d.anyAnchorId.enum).toEqual([...d.anchorId.enum, "right-panel-tab", "right-panel", "vegetation-key-switch"]);
    const kinds = d.target.oneOf.map((t: any) => t.properties.kind.const);
    expect(kinds).toEqual(["anchor", "surface", "region", "graph"]);
    const graph = d.target.oneOf[3];
    expect(graph.required).toEqual(["kind", "series", "stretch"]);
    expect(graph.properties.series.enum).toEqual(["zone1", "zone2", "zone3"]);
    expect(graph.properties.stretch.enum).toEqual(["whole", "steepest"]);
    expect(d.target.oneOf[0].properties.id).toEqual({ $ref: "#/$defs/anyAnchorId" });
    const paramsOf = (type: string) => d.action.oneOf.find((o: any) => o.properties.type.const === type).properties;
    expect(paramsOf("pulse").anchor).toEqual({ $ref: "#/$defs/anyAnchorId" });
    for (const type of ["cover", "uncover", "hold", "operate"]) {
      expect(paramsOf(type).anchor, type).toEqual({ $ref: "#/$defs/anchorId" });
    }
    expect(paramsOf("highlightGraph").series).toEqual({ enum: ["zone1", "zone2", "zone3"] });
    expect(paramsOf("setGraphRange").range).toEqual({ enum: ["all", "recent"] });
  });

  it("is exactly what the contracts generate (so it cannot drift)", () => {
    expect(JSON.parse(JSON.stringify(buildScriptSchema()))).toEqual(schema);
  });
});

describe("validateScript", () => {
  const good = { version: 1, steps: [{ kind: "action", line: 1, action: { type: "goHome" } }] };
  it("accepts canonical JSON and returns a fresh copy", () => {
    const r = validateScript(good);
    expect(r).toEqual({ ok: true, script: good });
    if (r.ok) expect(r.script).not.toBe(good);
  });
  const bad: [string, unknown, string][] = [
    ["not an object", 3, "invalid-script"],
    ["wrong version", { version: 2, steps: [] }, "invalid-script"],
    ["steps not a list", { version: 1, steps: {} }, "invalid-script"],
    ["extra top key", { ...good, extra: 1 }, "invalid-script"],
    ["unknown verb", { version: 1, steps: [{ kind: "action", line: 7, action: { type: "fly" } }] }, "unknown-verb"],
    ["missing parameter", { version: 1, steps: [{ kind: "action", line: 7, action: { type: "moveTo" } }] }, "bad-argument"],
    ["unknown predicate", { version: 1, steps: [{ kind: "waitFor", line: 7, predicate: "sim.nope" }] }, "unknown-predicate"],
    ["bad wait", { version: 1, steps: [{ kind: "wait", line: 7, ms: -1 }] }, "bad-argument"],
    ["missing line", { version: 1, steps: [{ kind: "wait", ms: 10 }] }, "invalid-script"],
    ["empty on", { version: 1, steps: [{ kind: "on", line: 7, predicate: "sim.runEnded", steps: [] }] }, "empty-block"],
    [
      "nested on",
      { version: 1, steps: [{ kind: "on", line: 7, predicate: "sim.runEnded", steps: [{ kind: "on", line: 8, predicate: "sim.runStarted", steps: [] }] }] },
      "nested-handler",
    ],
    ["unknown step kind", { version: 1, steps: [{ kind: "dance", line: 7 }] }, "invalid-script"],
    [
      "bad graph target",
      { version: 1, steps: [{ kind: "action", line: 7, action: { type: "lookAt", target: { kind: "graph", series: "zone1" } } }] },
      "bad-argument",
    ],
  ];
  for (const [name, json, kind] of bad) {
    it(`rejects: ${name}`, () => {
      const r = validateScript(json);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.map((e) => e.kind)).toContain(kind);
    });
  }
  it("reports the step's own line", () => {
    const r = validateScript({ version: 1, steps: [{ kind: "action", line: 7, action: { type: "fly" } }] });
    if (!r.ok) expect(r.errors[0]).toMatchObject({ line: 7, kind: "unknown-verb" });
  });
  it("never throws", () => {
    const trap = new Proxy({}, { get() { throw new Error("boom"); }, ownKeys() { throw new Error("boom"); } });
    for (const x of [undefined, null, trap, { version: 1, steps: [trap] }]) {
      expect(() => validateScript(x)).not.toThrow();
    }
  });
});

// ---- The fixture ---------------------------------------------------------------------

describe("fixture-cross.hazbot", () => {
  const text = readFileSync(new URL("../../scripts/fixture-cross.hazbot", import.meta.url), "utf8");
  const r = parseScript(text);

  it("parses with zero errors", () => {
    expect(r.ok).toBe(true);
  });

  it("is the M1 choreography, wordless, with no operate or hold", () => {
    if (!r.ok) throw new Error("parse");
    const kinds = r.script.steps.map((s) =>
      s.kind === "action" ? s.action.type : s.kind === "waitFor" ? `waitFor:${s.predicate}` : s.kind === "wait" ? `wait:${s.ms}` : "on",
    );
    expect(kinds).toEqual([
      "waitFor:sim.runEnded",
      "moveTo",
      "lookAt",
      "highlight",
      "pointAt",
      "wait:3000",
      "clearHighlight",
      "goHome",
    ]);
    const actions = actionsOf(text);
    expect(actions[0]).toEqual({ type: "moveTo", target: { kind: "region", region: { name: "burned" } } });
    expect(actions[2]).toEqual({ type: "highlight", region: { name: "burned" }, style: "tint" });
    for (const forbidden of ["say", "operate", "hold", "setPrompt"]) {
      expect(actions.map((a) => a.type)).not.toContain(forbidden);
    }
  });

  it("its actions pass validateRequest as script requests", () => {
    for (const action of actionsOf(text)) {
      expect(validateRequest({ source: "script", action, owner: "t" })).toMatchObject({ ok: true });
    }
  });

  it("is valid canonical JSON and matches the schema's step shapes", () => {
    if (!r.ok) throw new Error("parse");
    expect(validateScript(JSON.parse(JSON.stringify(r.script)))).toEqual(r);
  });
});

// ---- Plan 004, unit S7 (K3): the parser and the schema take a vocabulary -----------

describe("a simulation's vocabulary", () => {
  const FLOOD_LIKE: SimVocabulary = {
    anchors: { "start-stop-button": { by: "testId", testId: "start-stop-button" }, "graph-tab": { by: "role", role: "tab", text: "Graph" } },
    regions: ["gauge"],
    graphSeries: ["flood-area"],
  };

  it("wildfire's, given explicitly, parses and builds exactly as the default", () => {
    const text = "pulse start-button\nlookAt graph:zone2:whole\nhold activity start-button \"Run it.\" sim.runStarted 5s\nwait for sim.runEnded\n";
    expect(parseScript(text, WILDFIRE_VOCABULARY)).toEqual(parseScript(text));
    expect(JSON.stringify(buildScriptSchema(WILDFIRE_VOCABULARY))).toBe(JSON.stringify(buildScriptSchema()));
    expect(JSON.parse(JSON.stringify(buildScriptSchema(WILDFIRE_VOCABULARY)))).toEqual(schema);
  });

  it("a flood-like one parses its own anchors, regions and series and refuses wildfire's", () => {
    const ok = parseScript("pulse start-stop-button\nlookAt anchor:graph-tab\npointAt region:gauge:1\npointAt graph:flood-area:whole\n", FLOOD_LIKE);
    expect(ok.ok).toBe(true);
    const bad = parseScript("pulse start-button\nview burned\nwait for sim.runEnded\n", FLOOD_LIKE);
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.map((e) => [e.line, e.kind])).toEqual([[1, "bad-argument"], [2, "bad-argument"], [3, "unknown-predicate"]]);
      expect(bad.errors[2]!.message).toContain("(known: none)");
    }
    // And the same script is wildfire's.
    expect(parseScript("pulse start-button\nview burned\nwait for sim.runEnded\n").ok).toBe(true);
  });

  it("the schema for it holds its lists, inline where wildfire's were inline", () => {
    const d = (buildScriptSchema(FLOOD_LIKE) as { $defs: Record<string, any> }).$defs;
    expect(d.anyAnchorId.enum).toEqual(["start-stop-button", "graph-tab"]);
    expect(d.anchorId.enum).toEqual([]);
    expect(d.predicate.enum).toEqual([]);
    expect(d.regionRef.properties.name.enum).toEqual(["gauge"]);
    const paramsOf = (type: string) => d.action.oneOf.find((o: any) => o.properties.type.const === type).properties;
    expect(paramsOf("highlightGraph").series).toEqual({ enum: ["flood-area"] });
    expect(paramsOf("hold").until).toEqual({ enum: [] });
  });

  it("validateScript checks canonical JSON against it", () => {
    const step = { version: 1, steps: [{ kind: "action", line: 1, action: { type: "pulse", anchor: "start-stop-button" } }] };
    expect(validateScript(step, FLOOD_LIKE).ok).toBe(true);
    expect(validateScript(step).ok).toBe(false);
  });
});

// ---- Plan 008, unit A1: the family, and list, record and idea arguments ----------------

describe("the family in the notation (plan 008, amendment 4)", () => {
  const signs = [
    { sibling: "chick", idea: "ST-W-001", text: "It's uphill # not a comment" },
    { sibling: "rabbit", idea: "idea-7", text: 'The "wind" [maybe] {really}' },
  ];

  it("a list or record is one argument holding JSON, written as it is", () => {
    const text = [
      'familyEnter ["chick", "rabbit"]',
      `familyDeliberate sibling ${JSON.stringify(signs)}`,
      `showSigns sibling [ {"sibling": "crocodile", "idea": "idea-1", "text": "Grass  burns"} ] focus  # trailing`,
      'changeSign sibling chick ST-W-002 "Fire climbs."',
      'lowerSigns ["rabbit"]',
      "raiseSign chick thrust",
      "siblingReact rabbit react-positive",
      "siblingLookAt chick anchor:spark-button",
      "siblingPointAt crocodile graph:zone2:steepest",
      'familyLeave ["chick","crocodile","rabbit"]',
    ].join("\n");
    expect(actionsOf(text)).toEqual([
      { type: "familyEnter", siblings: ["chick", "rabbit"] },
      { type: "familyDeliberate", presenter: "sibling", signs },
      { type: "showSigns", presenter: "sibling", signs: [{ sibling: "crocodile", idea: "idea-1", text: "Grass  burns" }], layout: "focus" },
      { type: "changeSign", presenter: "sibling", sibling: "chick", idea: "ST-W-002", text: "Fire climbs." },
      { type: "lowerSigns", siblings: ["rabbit"] },
      { type: "raiseSign", sibling: "chick", style: "thrust" },
      { type: "siblingReact", sibling: "rabbit", emote: "react-positive" },
      { type: "siblingLookAt", sibling: "chick", target: { kind: "anchor", id: "spark-button" } },
      { type: "siblingPointAt", sibling: "crocodile", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
      { type: "familyLeave", siblings: ["chick", "crocodile", "rabbit"] },
    ]);
  });

  it("formats lists and records as compact JSON, and parses back to the same action", () => {
    const action = { type: "showSigns", presenter: "sibling", signs, layout: "stagger" } as unknown as Action;
    const line = formatAction(action);
    expect(line).toBe(`showSigns sibling ${JSON.stringify(signs)} stagger`);
    expect(actionsOf(line)).toEqual([action]);
    expect(formatAction({ type: "familyEnter", siblings: ["chick", "rabbit"] })).toBe('familyEnter ["chick","rabbit"]');
    expect(formatAction({ type: "changeSign", presenter: "sibling", sibling: "chick", idea: "idea-3", text: "t" }))
      .toBe('changeSign sibling chick idea-3 "t"');
  });

  it("a script of family steps round-trips through the notation and through canonical JSON", () => {
    const text = `familyEnter ["chick","rabbit"]\nshowSigns sibling ${JSON.stringify(signs)} plain\nwait 2s\nfamilyLeave ["chick","rabbit"]\n`;
    const r = parseScript(text);
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(formatScript(r.script)).toBe(text);
    expect(validateScript(JSON.parse(JSON.stringify(r.script)))).toEqual(r);
  });

  it("validateScript accepts the JSON form and rejects it by the same rules", () => {
    const step = (action: unknown) => ({ version: 1, steps: [{ kind: "action", line: 3, action }] });
    const good = step({ type: "showSigns", presenter: "sibling", signs, layout: "plain" });
    expect(validateScript(good)).toEqual({ ok: true, script: good });
    const dup = validateScript(step({ type: "showSigns", presenter: "sibling", signs: [signs[0], signs[0]], layout: "plain" }));
    expect(dup).toEqual({
      ok: false,
      errors: [{
        line: 3,
        kind: "bad-argument",
        path: "steps[0].action",
        message: 'showSigns.signs gives sibling "chick" twice (items 0 and 1); each sibling may appear at most once',
      }],
    });
    const extra = validateScript(step({ type: "familyEnter", siblings: ["chick"], layout: "plain" }));
    expect(extra.ok).toBe(false);
    const hazbot = validateScript(step({ type: "showSigns", presenter: "hazbot", signs, layout: "plain" }));
    expect(hazbot.ok).toBe(false);
  });

  it("bad JSON is a bad-argument error on its own line", () => {
    const errors = errorsOf('goHome\nfamilyEnter [chick]\nshowSigns sibling [{"sibling":"chick",}] plain\n');
    expect(errors.map((e) => [e.line, e.kind])).toEqual([[2, "bad-argument"], [3, "bad-argument"]]);
    expect(errors[0]!.message).toMatch(/^familyEnter siblings is not valid JSON: /);
    expect(errors[1]!.message).toMatch(/^showSigns signs is not valid JSON: /);
  });

  it("an unclosed bracket is an unterminated-string error on its line", () => {
    const errors = errorsOf('goHome\ngoHome\nfamilyEnter ["chick", "rabbit"\n');
    expect(errors).toEqual([{
      line: 3,
      kind: "unterminated-string",
      message: "a JSON argument is not closed: its opening [ or { has no matching ] or }",
    }]);
    expect(errorsOf('familyEnter ["chick"]x')[0]!.kind).toBe("unterminated-string");
  });

  it("checks the JSON's shape, the arguments' forms and the idea id", () => {
    const one = (text: string) => errorsOf(text)[0]!;
    expect(one("familyEnter []")).toMatchObject({ line: 1, kind: "bad-argument", message: "familyEnter.siblings must hold 1 to 3 item(s), got 0" });
    expect(one('familyEnter ["chick","rabbit","crocodile","chick"]').message).toBe("familyEnter.siblings must hold 1 to 3 item(s), got 4");
    expect(one('familyEnter ["chick","chick"]').message).toContain("twice");
    expect(one('familyEnter {"sibling":"chick"}')).toMatchObject({ kind: "bad-argument", message: "familyEnter.siblings must be a list, got [object Object]" });
    expect(one("familyEnter chick")).toMatchObject({ kind: "bad-argument", message: 'familyEnter siblings must be a JSON list such as [...] in one argument, got "chick"' });
    expect(one('raiseSign ["chick"] raise')).toMatchObject({ kind: "bad-argument", message: 'raiseSign sibling must not be JSON, got "[\\"chick\\"]"' });
    expect(one('changeSign sibling chick idea-x "t"')).toMatchObject({ kind: "bad-argument", message: 'changeSign idea must be an idea id such as ST-W-001 or idea-1, got "idea-x"' });
    expect(one('showSigns hazbot [{"sibling":"chick","idea":"idea-1","text":"t"}] plain').message).toBe('showSigns presenter must be one of sibling; got "hazbot"');
  });

  it("say and setPrompt do not accept a sibling presenter", () => {
    expect(errorsOf('say sibling "hi"')[0]!.message).toBe('say presenter must be one of hazbot, activity; got "sibling"');
    expect(errorsOf('setPrompt sibling "hi"')[0]!.message).toBe('setPrompt presenter must be one of hazbot, activity; got "sibling"');
  });

  it("the schema states lists, records and idea ids", () => {
    const d = (schema as unknown as { $defs: Record<string, any> }).$defs;
    const paramsOf = (type: string) => d.action.oneOf.find((o: any) => o.properties.type.const === type).properties;
    expect(paramsOf("familyEnter").siblings).toEqual({
      type: "array", minItems: 1, maxItems: 3, uniqueItems: true, items: { enum: ["chick", "crocodile", "rabbit"] },
    });
    expect(paramsOf("showSigns").signs).toEqual({
      type: "array",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "object",
        required: ["sibling", "idea", "text"],
        additionalProperties: false,
        properties: {
          sibling: { enum: ["chick", "crocodile", "rabbit"] },
          idea: { type: "string", pattern: "^(ST-[A-Z]+-\\d{3}|PROP-[A-Z]+-[A-Z]\\d+|idea-\\d+)$" },
          text: { type: "string", minLength: 1, maxLength: 400, pattern: "\\S" },
        },
      },
    });
    expect(paramsOf("changeSign").idea).toEqual({ type: "string", pattern: "^(ST-[A-Z]+-\\d{3}|PROP-[A-Z]+-[A-Z]\\d+|idea-\\d+)$" });
    expect(paramsOf("showSigns").presenter).toEqual({ enum: ["sibling"] });
    expect(paramsOf("say").presenter).toEqual({ enum: ["hazbot", "activity"] });
    expect(paramsOf("setPrompt").presenter).toEqual({ enum: ["hazbot", "activity"] });
  });
});

// ---- Plan 008, unit A5 (amendment 8): the page's predicates -------------------------

describe("page predicates (family.signPicked)", () => {
  const VOCABS: [string, SimVocabulary | undefined][] = [
    ["wildfire", undefined],
    ["flood", floodAdapter.vocabulary],
    ["Connected Bio", cbioAdapter.vocabulary],
  ];

  it.each(VOCABS)("wait for and on accept it on %s, in the line form and canonical JSON", (_name, vocabulary) => {
    const r = parseScript("wait for family.signPicked\non family.signPicked\n  wait 1s\n", vocabulary);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.script.steps).toEqual([
      { kind: "waitFor", line: 1, predicate: "family.signPicked" },
      { kind: "on", line: 2, predicate: "family.signPicked", steps: [{ kind: "wait", line: 3, ms: 1000 }] },
    ]);
    expect(formatScript(r.script)).toBe("wait for family.signPicked\non family.signPicked\n  wait 1s\n");
    const v = validateScript(JSON.parse(JSON.stringify(r.script)), vocabulary);
    expect(v).toEqual(r);
  });

  it.each(VOCABS)("hold's until refuses it on %s", (_name, vocabulary) => {
    const anchor = vocabulary === undefined ? "start-button" : Object.keys(vocabulary.anchors)[0]!;
    const r = parseScript(`hold activity ${anchor} "Pick one." family.signPicked 5s\n`, vocabulary);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors[0]!.kind).toBe("bad-argument");
    const j = validateScript(
      { version: 1, steps: [{ kind: "action", line: 1, action: { type: "hold", presenter: "activity", anchor, text: "x", until: "family.signPicked", maxMs: 5000 } }] },
      vocabulary,
    );
    expect(j.ok).toBe(false);
  });

  it("an unknown predicate's message lists the simulation's and the page's", () => {
    expect(errorsOf("wait for sim.nope\n")[0]!.message).toBe(
      `unknown predicate "sim.nope" (known: ${PREDICATE_NAMES.join(", ")}) (the page's: family.signPicked, owl.answered)`,
    );
    const flood = parseScript("on family.signpicked\n  wait 1s\n", floodAdapter.vocabulary);
    expect(flood.ok).toBe(false);
    if (!flood.ok) expect(flood.errors[0]!.message).toBe(`unknown predicate "family.signpicked" (known: none) (the page's: family.signPicked, owl.answered)`);
    const json = validateScript({ version: 1, steps: [{ kind: "waitFor", line: 4, predicate: "sim.nope" }] });
    expect(json.ok).toBe(false);
    if (!json.ok) expect(json.errors[0]!.message).toContain("(the page's: family.signPicked, owl.answered)");
  });

  it("the schema emits it for wait for and on, and not for hold's until", () => {
    const d = (schema as unknown as { $defs: Record<string, any> }).$defs;
    expect(d.pagePredicate).toEqual({ enum: ["family.signPicked", "owl.answered"] });
    const either = { anyOf: [{ $ref: "#/$defs/predicate" }, { $ref: "#/$defs/pagePredicate" }] };
    expect(d.waitForStep.properties.predicate).toEqual(either);
    expect(d.onStep.properties.predicate).toEqual(either);
    expect(d.predicate.enum).not.toContain("family.signPicked");
    const paramsOf = (type: string) => d.action.oneOf.find((o: any) => o.properties.type.const === type).properties;
    expect(paramsOf("hold").until).toEqual({ enum: [...PREDICATE_NAMES] });
    for (const [, vocabulary] of VOCABS) {
      const dv = (buildScriptSchema(vocabulary) as { $defs: Record<string, any> }).$defs;
      expect(dv.pagePredicate).toEqual({ enum: ["family.signPicked", "owl.answered"] });
      expect(dv.waitForStep.properties.predicate).toEqual(either);
    }
  });

  it("family-demo.hazbot parses on wildfire: enter, deliberate, wait for a pick, react, leave", () => {
    const text = readFileSync(new URL("../../scripts/family-demo.hazbot", import.meta.url), "utf8");
    const r = parseScript(text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.script.steps.map((s) => (s.kind === "action" ? s.action.type : s.kind === "waitFor" ? `waitFor:${s.predicate}` : s.kind))).toEqual([
      "familyEnter", "familyDeliberate", "waitFor:family.signPicked", "siblingReact", "familyLeave",
    ]);
    const deliberate = r.script.steps[1]!;
    expect(deliberate.kind === "action" && deliberate.action).toEqual({
      type: "familyDeliberate",
      presenter: "sibling",
      signs: [
        { sibling: "chick", idea: "idea-1", text: "Fire spreads faster uphill" },
        { sibling: "crocodile", idea: "idea-2", text: "Wind matters more than slope" },
        { sibling: "rabbit", idea: "idea-3", text: "Dry grass burns fastest" },
      ],
    });
  });
});
