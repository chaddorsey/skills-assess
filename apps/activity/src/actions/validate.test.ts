import { describe, expect, it } from "vitest";
import {
  ACTION_SPECS,
  ACTION_TYPES,
  ANCHOR_IDS,
  ANY_ANCHOR_IDS,
  EXTRA_ANCHOR_IDS,
  FLOOD_ANCHORS,
  FLOOD_GRAPH_SERIES,
  FLOOD_REGION_NAMES,
  GRAPH_SERIES,
  GRAPH_STRETCHES,
  HOLD_MAX_MS_LIMIT,
  REJECTION_CODES,
  TEXT_MAX_LENGTH,
  WILDFIRE_VOCABULARY,
  type SimVocabulary,
} from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createDispatcher } from "./dispatcher";
import { createValidator, validateAction, validateRequest, validateSource } from "./validate";

const anchor = (id: string) => ({ kind: "anchor", id });
const hold = {
  type: "hold",
  presenter: "activity",
  anchor: "start-button",
  reason: "Change the setup, then run again.",
  until: "sim.setupChangedThenRun",
  maxMs: 60_000,
};

// One well-formed example per action type; the table must stay complete.
const GOOD: Record<string, unknown> = {
  moveTo: { type: "moveTo", target: anchor("start-button") },
  stepTo: { type: "stepTo", target: { kind: "graph", series: "zone2", stretch: "whole" } },
  lookAt: { type: "lookAt", target: { kind: "region", region: { name: "burned" } } },
  pointAt: { type: "pointAt", target: { kind: "surface", id: "prompt" } },
  emote: { type: "emote", name: "celebrate" },
  goHome: { type: "goHome" },
  pulse: { type: "pulse", anchor: "spark-button" },
  say: { type: "say", presenter: "hazbot", text: "Look at that." },
  view: { type: "view", region: { name: "zone", index: 1 } },
  restoreView: { type: "restoreView" },
  openGraph: { type: "openGraph" },
  closeGraph: { type: "closeGraph" },
  setGraphRange: { type: "setGraphRange", range: "all" },
  highlightGraph: { type: "highlightGraph", series: "zone1", stretch: "steepest" },
  clearGraphHighlight: { type: "clearGraphHighlight" },
  highlight: { type: "highlight", region: { name: "burned", index: 0 }, style: "tint" },
  clearHighlight: { type: "clearHighlight" },
  clearPulse: { type: "clearPulse" },
  cover: { type: "cover", anchor: "terrain-button" },
  uncover: { type: "uncover", anchor: "terrain-button" },
  hold,
  operate: { type: "operate", anchor: "start-button" },
  setPrompt: { type: "setPrompt", presenter: "activity", text: "What changed?" },
  clearPrompt: { type: "clearPrompt" },
  // Plan 008, unit A1: the family.
  familyEnter: { type: "familyEnter", siblings: ["chick", "rabbit"] },
  familyLeave: { type: "familyLeave", siblings: ["chick", "crocodile", "rabbit"] },
  familyDeliberate: {
    type: "familyDeliberate",
    presenter: "sibling",
    signs: [
      { sibling: "chick", idea: "ST-W-001", text: "Fire spreads faster uphill." },
      { sibling: "rabbit", idea: "idea-2", text: "The wind matters more." },
    ],
  },
  showSigns: {
    type: "showSigns",
    presenter: "sibling",
    signs: [{ sibling: "crocodile", idea: "idea-1", text: "It's the grass." }],
    layout: "stagger",
  },
  changeSign: { type: "changeSign", presenter: "sibling", sibling: "chick", idea: "ST-FL-012", text: "Water pools low." },
  lowerSigns: { type: "lowerSigns", siblings: ["crocodile"] },
  raiseSign: { type: "raiseSign", sibling: "rabbit", style: "thrust" },
  siblingReact: { type: "siblingReact", sibling: "chick", emote: "react-concern" },
  siblingLookAt: { type: "siblingLookAt", sibling: "crocodile", target: anchor("spark-button") },
  siblingPointAt: { type: "siblingPointAt", sibling: "rabbit", target: { kind: "graph", series: "zone1", stretch: "whole" } },
  // Plan 009, unit M5: the page change (no parameters).
  nextPage: { type: "nextPage" },
  // Plan 021, unit T2: the table set-up (added to the table of every action type).
  changeMyMind: { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "ST-W-026", text: "A bigger fire is always a hotter fire.", entrance: "walkOn" },
  // Plan 020, unit FR2 (named edit: the new action `caption`; the table had no entry for it): a row id, never text.
  caption: { type: "caption", presenter: "activity", anchor: "spark-button", row: "W-FR-a1p7-aff-2" },
  // The owl (docs/completion/034-OWL.md): the question it holds, and the owl sent off (no parameters).
  owlAsk: { type: "owlAsk", presenter: "sibling", text: "What did you notice about where the fire spread fastest?" },
  owlLeave: { type: "owlLeave" },
  // Plan 033, unit O2: the same question with a picture of the allowlist.
  owlAskPicture: { type: "owlAskPicture", presenter: "sibling", text: "What do you notice in these two photos?", picture: "wildfire-two-forests" },
};

const rejected = (input: unknown) => {
  const v = validateAction(input);
  if (v.ok) throw new Error(`expected a rejection, got ${JSON.stringify(v.value)}`);
  expect(REJECTION_CODES).toContain(v.code);
  expect(v.reason.length).toBeGreaterThan(0);
  return v;
};

describe("validateAction — accepts the whole vocabulary", () => {
  it("has an example for every action type", () => {
    expect(Object.keys(GOOD).sort()).toEqual([...ACTION_TYPES].sort());
  });
  for (const type of ACTION_TYPES) {
    it(`accepts a well-formed ${type}`, () => {
      const v = validateAction(GOOD[type]);
      expect(v).toEqual({ ok: true, value: GOOD[type] });
    });
  }
  it("returns a fresh copy, never the caller's object", () => {
    const input = { type: "moveTo", target: anchor("start-button") };
    const v = validateAction(input);
    expect(v.ok && v.value).not.toBe(input);
  });
});

describe("validateAction — rejections", () => {
  it("unknown type", () => {
    expect(rejected({ type: "teleport", target: "moon" }).code).toBe("unknown-type");
    expect(rejected({ type: "teleport" }).reason).toContain("teleport");
  });
  it("a type that is only an Object.prototype key is unknown", () => {
    for (const type of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      expect(rejected({ type }).code).toBe("unknown-type");
    }
  });
  it("no type, or a non-string type, is unknown", () => {
    expect(rejected({}).code).toBe("unknown-type");
    expect(rejected({ type: 7 }).code).toBe("unknown-type");
  });
  it("not an object at all", () => {
    for (const input of [null, undefined, 3, "moveTo", [], () => 1]) {
      expect(rejected(input).code).toBe("invalid-parameter");
    }
  });
  it("missing parameter — every parameter of every action is required", () => {
    for (const type of ACTION_TYPES) {
      for (const param of Object.keys(ACTION_SPECS[type].params)) {
        const input = { ...(GOOD[type] as Record<string, unknown>) };
        delete input[param];
        const v = rejected(input);
        expect(v.code, `${type} without ${param}`).toBe("missing-parameter");
        expect(v.reason).toContain(param);
      }
    }
  });
  // Plan 020, unit FR2: a caption's row is a wording row id; free text is rejected.
  it("a caption whose row is free text is rejected", () => {
    const v = rejected({ type: "caption", presenter: "activity", anchor: "spark-button", row: "To look again, drag the slider." });
    expect(v.code).toBe("invalid-parameter");
    expect(v.reason).toContain("wording row id");
  });
  it("a say with no presenter is rejected", () => {
    const v = rejected({ type: "say", text: "hello" });
    expect(v.code).toBe("missing-parameter");
    expect(v.reason).toContain("presenter");
  });
  it("a hold without reason, until or maximum is rejected", () => {
    for (const param of ["reason", "until", "maxMs"]) {
      const input: Record<string, unknown> = { ...hold };
      delete input[param];
      const v = rejected(input);
      expect(v.code).toBe("missing-parameter");
      expect(v.reason).toContain(param);
    }
  });
  it("a hold presented by Hazbot is rejected (OD2)", () => {
    expect(rejected({ ...hold, presenter: "hazbot" }).code).toBe("invalid-parameter");
  });
  it("a hold until an unregistered predicate is rejected", () => {
    expect(rejected({ ...hold, until: "sim.exploded" }).code).toBe("invalid-parameter");
  });
  it("maxMs must be a positive finite number within the limit", () => {
    for (const maxMs of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, "60000", HOLD_MAX_MS_LIMIT + 1]) {
      expect(rejected({ ...hold, maxMs }).code, String(maxMs)).toBe("invalid-parameter");
    }
    expect(validateAction({ ...hold, maxMs: HOLD_MAX_MS_LIMIT }).ok).toBe(true);
  });
  it("bad enum values", () => {
    expect(rejected({ type: "emote", name: "backflip" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "say", presenter: "teacher", text: "hi" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "highlight", region: { name: "burned" }, style: "circle" }).code).toBe(
      "invalid-parameter",
    );
  });
  it("text must be a non-empty string within the limit", () => {
    for (const text of ["", "   ", 5, null, "x".repeat(TEXT_MAX_LENGTH + 1)]) {
      const v = rejected({ type: "say", presenter: "hazbot", text });
      expect(v.code, String(text).slice(0, 20)).toBe("invalid-parameter");
    }
    expect(validateAction({ type: "say", presenter: "hazbot", text: "x".repeat(TEXT_MAX_LENGTH) }).ok).toBe(true);
  });
  it("extra unknown keys", () => {
    const v = rejected({ type: "goHome", fast: true });
    expect(v.code).toBe("invalid-parameter");
    expect(v.reason).toContain("fast");
    expect(rejected({ type: "moveTo", target: { kind: "anchor", id: "start-button", dx: 4 } }).code).toBe(
      "invalid-parameter",
    );
    expect(rejected({ type: "view", region: { name: "burned", colour: "red" } }).code).toBe("invalid-parameter");
  });
  it("the thinking box is a valid surface target (Unit E4)", () => {
    expect(validateRequest({ source: "script", action: { type: "pointAt", target: { kind: "surface", id: "thinking" } } }).ok).toBe(true);
  });
  it("unknown target: anchor, surface id, region name, target kind", () => {
    expect(rejected({ type: "moveTo", target: anchor("moon-button") }).code).toBe("unknown-target");
    expect(rejected({ type: "moveTo", target: { kind: "surface", id: "ceiling" } }).code).toBe("unknown-target");
    expect(rejected({ type: "lookAt", target: { kind: "region", region: { name: "lake" } } }).code).toBe(
      "unknown-target",
    );
    expect(rejected({ type: "lookAt", target: { kind: "pixel", x: 1, y: 2 } }).code).toBe("unknown-target");
    expect(rejected({ type: "pulse", anchor: "moon-button" }).code).toBe("unknown-target");
    expect(rejected({ type: "highlight", region: { name: "lake" }, style: "tint" }).code).toBe("unknown-target");
    expect(rejected({ type: "cover", anchor: "toString" }).code).toBe("unknown-target");
  });
  it("malformed targets and regions", () => {
    expect(rejected({ type: "moveTo", target: "start-button" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "view", region: "burned" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "pulse", anchor: 3 }).code).toBe("invalid-parameter");
    for (const index of [-1, 1.5, "0", Number.NaN]) {
      expect(rejected({ type: "view", region: { name: "zone", index } }).code).toBe("invalid-parameter");
    }
  });
});

// Pedagogical engine plan, KE3.
describe("validateAction — the graph target and the extra anchors", () => {
  const graph = (series: unknown, stretch: unknown) => ({ kind: "graph", series, stretch });

  it("accepts every series and stretch as a target of every targeting action", () => {
    for (const type of ["moveTo", "stepTo", "lookAt", "pointAt"]) {
      for (const series of GRAPH_SERIES) {
        for (const stretch of GRAPH_STRETCHES) {
          const input = { type, target: graph(series, stretch) };
          expect(validateAction(input)).toEqual({ ok: true, value: input });
        }
      }
    }
  });

  it("rejects a malformed graph target with the right code and a reason naming the field", () => {
    const missingStretch = rejected({ type: "lookAt", target: { kind: "graph", series: "zone1" } });
    expect(missingStretch.code).toBe("missing-parameter");
    expect(missingStretch.reason).toContain("stretch");
    const missingSeries = rejected({ type: "lookAt", target: { kind: "graph", stretch: "whole" } });
    expect(missingSeries.code).toBe("missing-parameter");
    expect(missingSeries.reason).toContain("series");
    const badSeries = rejected({ type: "lookAt", target: graph("zone4", "whole") });
    expect(badSeries.code).toBe("unknown-target");
    expect(badSeries.reason).toContain("zone4");
    const badStretch = rejected({ type: "lookAt", target: graph("zone1", "flattest") });
    expect(badStretch.code).toBe("unknown-target");
    expect(badStretch.reason).toContain("flattest");
    expect(rejected({ type: "lookAt", target: graph(1, "whole") }).code).toBe("invalid-parameter");
    expect(rejected({ type: "lookAt", target: { ...graph("zone1", "whole"), hour: 3 } }).code).toBe("invalid-parameter");
    // A graph target has no id, and the other kinds have no series.
    expect(rejected({ type: "lookAt", target: { ...graph("zone1", "whole"), id: "start-button" } }).code).toBe("invalid-parameter");
    expect(rejected({ type: "lookAt", target: { kind: "anchor", id: "start-button", series: "zone1" } }).code).toBe("invalid-parameter");
  });

  it("highlightGraph takes a series and a stretch from the closed lists, and nothing else", () => {
    expect(rejected({ type: "highlightGraph", series: "zone9", stretch: "whole" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "highlightGraph", series: "zone1", stretch: "peak" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "highlightGraph", series: "zone1" }).code).toBe("missing-parameter");
    expect(rejected({ type: "highlightGraph", series: "zone1", stretch: "whole", style: "tint" }).code).toBe("invalid-parameter");
    for (const type of ["openGraph", "closeGraph", "clearGraphHighlight"]) {
      expect(rejected({ type, series: "zone1" }).code, type).toBe("invalid-parameter");
    }
  });

  // Unit E11 (plan amendment 58).
  it("setGraphRange takes a range of all or recent, and nothing else", () => {
    for (const range of ["all", "recent"]) {
      expect(validateAction({ type: "setGraphRange", range })).toEqual({ ok: true, value: { type: "setGraphRange", range } });
    }
    expect(rejected({ type: "setGraphRange", range: "everything" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "setGraphRange", range: true }).code).toBe("invalid-parameter");
    expect(rejected({ type: "setGraphRange" }).code).toBe("missing-parameter");
    expect(rejected({ type: "setGraphRange", range: "all", anchor: "start-button" }).code).toBe("invalid-parameter");
  });

  it("an extra anchor may be a target and may be pulsed", () => {
    expect(EXTRA_ANCHOR_IDS.length).toBeGreaterThan(0);
    for (const id of EXTRA_ANCHOR_IDS) {
      for (const type of ["moveTo", "stepTo", "lookAt", "pointAt"]) {
        expect(validateAction({ type, target: anchor(id) }), `${type} ${id}`).toEqual({
          ok: true,
          value: { type, target: anchor(id) },
        });
      }
      expect(validateAction({ type: "pulse", anchor: id })).toEqual({ ok: true, value: { type: "pulse", anchor: id } });
    }
    for (const id of ANY_ANCHOR_IDS) expect(validateAction({ type: "pulse", anchor: id }).ok, id).toBe(true);
  });

  it("an extra anchor may not be covered, uncovered, held or operated; Concord's ten still may", () => {
    for (const id of EXTRA_ANCHOR_IDS) {
      for (const input of [
        { type: "cover", anchor: id },
        { type: "uncover", anchor: id },
        { type: "operate", anchor: id },
        { ...hold, anchor: id },
      ]) {
        const v = rejected(input);
        expect(v.code, `${input.type} ${id}`).toBe("unknown-target");
        expect(v.reason).toContain(id);
        expect(v.reason).toContain("Concord's ten");
      }
    }
    for (const id of ANCHOR_IDS) {
      expect(validateAction({ type: "cover", anchor: id }).ok, id).toBe(true);
      expect(validateAction({ ...hold, anchor: id }).ok, id).toBe(true);
    }
  });
});

describe("validateSource / validateRequest", () => {
  it("accepts the three sources and nothing else", () => {
    for (const s of ["script", "rules", "model"]) expect(validateSource(s)).toEqual({ ok: true, value: s });
    for (const s of ["student", "", 1, null, undefined, "toString"]) {
      const v = validateSource(s);
      expect(v.ok).toBe(false);
    }
  });
  it("accepts an envelope, with an optional owner", () => {
    expect(validateRequest({ source: "script", action: GOOD.goHome })).toEqual({
      ok: true,
      value: { source: "script", action: { type: "goHome" } },
    });
    expect(validateRequest({ source: "script", owner: "script-7", action: GOOD.goHome })).toEqual({
      ok: true,
      value: { source: "script", owner: "script-7", action: { type: "goHome" } },
    });
  });
  it("rejects a bad envelope with a reason", () => {
    const cases: [unknown, string][] = [
      [null, "invalid-parameter"],
      ["goHome", "invalid-parameter"],
      [{ action: GOOD.goHome }, "missing-parameter"],
      [{ source: "script" }, "missing-parameter"],
      [{ source: "student", action: GOOD.goHome }, "invalid-parameter"],
      [{ source: "script", action: GOOD.goHome, owner: "" }, "invalid-parameter"],
      [{ source: "script", action: GOOD.goHome, owner: 4 }, "invalid-parameter"],
      [{ source: "script", action: GOOD.goHome, priority: 1 }, "invalid-parameter"],
      [{ source: "script", action: { type: "teleport" } }, "unknown-type"],
    ];
    for (const [input, code] of cases) {
      const v = validateRequest(input);
      expect(v.ok).toBe(false);
      if (!v.ok) {
        expect(v.code, JSON.stringify(input)).toBe(code);
        expect(v.reason.length).toBeGreaterThan(0);
      }
    }
  });
  it("never throws, whatever it is given", () => {
    const hostile = [
      Object.create(null),
      new Proxy({}, { get: () => { throw new Error("boom"); } }),
      { source: "script", get action() { throw new Error("boom"); } },
      Symbol("x"),
      10n,
    ];
    for (const input of hostile) {
      expect(() => validateRequest(input)).not.toThrow();
      expect(() => validateAction(input)).not.toThrow();
      expect(validateRequest(input).ok).toBe(false);
    }
  });
});

// ---- Plan 004, unit S7 (K3): a validator per simulation's vocabulary ----------

// A vocabulary shaped like flood's will be once S9 fills it (FLOOD §5): bar
// controls by test id, tabs by role and text, gauges as regions, one series,
// no gate anchors and no predicates. Flood's own contracts table is empty
// until S9 (packages/contracts/src/sims/flooding-model.ts); S9 should re-point
// the first test below at it.
const FLOOD_LIKE: SimVocabulary = {
  anchors: {
    "start-stop-button": { by: "testId", testId: "start-stop-button" },
    "graph-tab": { by: "role", role: "tab", text: "Graph" },
  },
  regions: ["gauge"],
  graphSeries: ["flood-area"],
};

describe("createValidator (plan 004, S7; K3)", () => {
  it("wildfire's validator rejects an anchor that is in flood's table and not wildfire's, with the existing rejection code", () => {
    // Plan 004, S9: re-pointed at flood's own contracts table, now filled.
    // `start-stop-button` is flood's Start/Stop test id (FLOOD §5); wildfire's is `start-button`.
    const floodOnly = Object.keys(FLOOD_ANCHORS).filter((id) => !Object.keys(WILDFIRE_VOCABULARY.anchors).includes(id));
    expect(floodOnly).toContain("start-stop-button");
    const wildfire = createValidator(WILDFIRE_VOCABULARY);
    for (const id of floodOnly) {
      for (const input of [
        { type: "pulse", anchor: id },
        { type: "pointAt", target: anchor(id) },
      ]) {
        for (const v of [wildfire.validateAction(input), validateAction(input)]) {
          expect(v.ok, `${input.type} ${id}`).toBe(false);
          if (!v.ok) {
            expect(v.code).toBe("unknown-target");
            expect(v.reason).toContain(id);
          }
        }
      }
    }
    // And flood's own validator accepts them.
    const flood = createValidator({ anchors: FLOOD_ANCHORS, regions: FLOOD_REGION_NAMES, graphSeries: FLOOD_GRAPH_SERIES });
    for (const id of floodOnly) expect(flood.validateAction({ type: "pulse", anchor: id }).ok, id).toBe(true);
  });

  it("a validator made for wildfire's vocabulary decides every GOOD example as the module's exports do", () => {
    const wildfire = createValidator(WILDFIRE_VOCABULARY);
    for (const [type, input] of Object.entries(GOOD)) {
      expect(wildfire.validateAction(input), type).toEqual(validateAction(input));
    }
    for (const input of [
      { type: "highlightGraph", series: "zone4", stretch: "whole" },
      { ...hold, until: "sim.nope" },
      { ...hold, anchor: "right-panel" },
      { type: "view", region: { name: "gauge" } },
    ]) {
      expect(wildfire.validateAction(input), JSON.stringify(input)).toEqual(validateAction(input));
    }
  });

  it("a flood-like validator accepts its own anchors, regions and series, and none of wildfire's", () => {
    const flood = createValidator(FLOOD_LIKE);
    expect(flood.validateAction({ type: "lookAt", target: anchor("graph-tab") }).ok).toBe(true);
    expect(flood.validateAction({ type: "pointAt", target: { kind: "region", region: { name: "gauge", index: 1 } } }).ok).toBe(true);
    expect(flood.validateAction({ type: "pointAt", target: { kind: "graph", series: "flood-area", stretch: "whole" } }).ok).toBe(true);
    expect(flood.validateAction({ type: "highlightGraph", series: "flood-area", stretch: "whole" }).ok).toBe(true);
    // Wildfire's names are not flood's.
    const no = (input: unknown) => {
      const v = flood.validateAction(input);
      if (v.ok) throw new Error(`accepted ${JSON.stringify(input)}`);
      return v;
    };
    expect(no({ type: "lookAt", target: anchor("start-button") }).code).toBe("unknown-target");
    expect(no({ type: "view", region: { name: "burned" } })).toMatchObject({ code: "unknown-target", reason: expect.stringContaining("(known: gauge)") });
    expect(no({ type: "lookAt", target: { kind: "graph", series: "zone1", stretch: "whole" } }).code).toBe("unknown-target");
    expect(no({ type: "highlightGraph", series: "zone1", stretch: "whole" }).code).toBe("invalid-parameter");
    // No gate anchors: a known anchor may not be covered, and the reason says why.
    const cover = no({ type: "cover", anchor: "start-stop-button" });
    expect(cover.code).toBe("unknown-target");
    expect(cover.reason).toContain("can only be looked at");
    // No predicates: a hold's until names none.
    expect(no({ ...hold, anchor: "start-stop-button", until: "sim.runStarted" }).code).toBe("unknown-target");
  });

  it("an empty list is reported as none, not as an empty enumeration", () => {
    const empty = createValidator({ anchors: {}, regions: [], graphSeries: [] });
    const v = empty.validateAction({ type: "view", region: { name: "burned" } });
    expect(v).toMatchObject({ ok: false, code: "unknown-target", reason: expect.stringContaining("(known: none)") });
    const g = empty.validateAction({ type: "highlightGraph", series: "zone1", stretch: "whole" });
    expect(g).toMatchObject({ ok: false, code: "invalid-parameter", reason: expect.stringContaining("has none to name") });
  });
});

describe("the dispatcher validates with the vocabulary it is given (plan 004, S7)", () => {
  const dispatcherFor = (vocabulary?: SimVocabulary) => {
    const record = createRecord({ store: createMemoryStore(), now: () => 1, sessionId: "test", runLifecycle: null });
    const surface = { setPrompt: () => {}, clearPrompt: () => {}, pulse: () => {}, clearPulse: () => {} };
    const dispatcher = createDispatcher({
      record,
      stream: { subscribe: () => () => {} },
      context: { surface } as never,
      ...(vocabulary ? { vocabulary } : {}),
    });
    return (action: unknown) => dispatcher.dispatch({ source: "script", action }).outcome();
  };

  it("with flood's vocabulary a flood anchor is dispatched and a wildfire anchor rejected; without one, wildfire's rules hold", () => {
    const flood = dispatcherFor(FLOOD_LIKE);
    expect(flood({ type: "pulse", anchor: "start-stop-button" })).toMatchObject({ ok: true });
    expect(flood({ type: "pulse", anchor: "start-button" })).toMatchObject({ ok: false, code: "unknown-target" });
    const wildfire = dispatcherFor(WILDFIRE_VOCABULARY);
    expect(wildfire({ type: "pulse", anchor: "start-stop-button" })).toMatchObject({ ok: false, code: "unknown-target" });
    expect(wildfire({ type: "pulse", anchor: "start-button" })).toMatchObject({ ok: true });
    const none = dispatcherFor();
    expect(none({ type: "pulse", anchor: "start-stop-button" })).toMatchObject({ ok: false, code: "unknown-target" });
    expect(none({ type: "pulse", anchor: "start-button" })).toMatchObject({ ok: true });
  });
});

// ---- Plan 008, unit A1: the family's actions and parameter kinds ---------------------

describe("validateAction — the family (plan 008, unit A1)", () => {
  const sign = (sibling: string, idea = "idea-1", text = "A claim.") => ({ sibling, idea, text });
  const showSigns = (signs: unknown, extra: Record<string, unknown> = {}) =>
    ({ type: "showSigns", presenter: "sibling", signs, layout: "plain", ...extra });

  it("accepts one to three siblings, and one to three signs", () => {
    for (const siblings of [["chick"], ["chick", "crocodile"], ["rabbit", "crocodile", "chick"]]) {
      for (const type of ["familyEnter", "familyLeave", "lowerSigns"]) {
        expect(validateAction({ type, siblings }), `${type} ${siblings}`).toEqual({ ok: true, value: { type, siblings } });
      }
    }
    const three = [sign("chick"), sign("crocodile", "ST-W-002"), sign("rabbit", "idea-30")];
    expect(validateAction(showSigns(three))).toEqual({ ok: true, value: showSigns(three) });
    expect(validateAction({ type: "familyDeliberate", presenter: "sibling", signs: three }).ok).toBe(true);
  });

  it("each family action is rejected when a parameter is missing", () => {
    for (const type of ACTION_TYPES.filter((t) => /^(family|sibling)|Signs?$/.test(t))) {
      for (const name of Object.keys(ACTION_SPECS[type].params)) {
        const input = { ...(GOOD[type] as Record<string, unknown>) };
        delete input[name];
        const v = rejected(input);
        expect(v.code, `${type} without ${name}`).toBe("missing-parameter");
        expect(v.reason).toBe(`${type} is missing ${name}`);
      }
    }
  });

  it("a sign record missing a field is rejected as a missing parameter", () => {
    const v = rejected(showSigns([{ sibling: "chick", text: "A claim." }]));
    expect(v.code).toBe("missing-parameter");
    expect(v.reason).toBe("showSigns.signs[0] is missing idea");
  });

  it("an unknown key in a sign record is rejected", () => {
    const v = rejected(showSigns([{ ...sign("chick"), colour: "red" }]));
    expect(v.code).toBe("invalid-parameter");
    expect(v.reason).toBe("showSigns.signs[0] has unknown key(s): colour");
    expect(rejected(showSigns(["chick"])).reason).toBe('showSigns.signs[0] must be a record, got "chick"');
  });

  it("a sibling named twice is rejected, in a siblings list and across a signs list", () => {
    const enter = rejected({ type: "familyEnter", siblings: ["chick", "rabbit", "chick"] });
    expect(enter.code).toBe("invalid-parameter");
    expect(enter.reason).toBe('familyEnter.siblings names "chick" twice (items 0 and 2); each may appear at most once');
    const signs = rejected(showSigns([sign("rabbit", "idea-1"), sign("rabbit", "idea-2", "Another.")]));
    expect(signs.code).toBe("invalid-parameter");
    expect(signs.reason).toBe('showSigns.signs gives sibling "rabbit" twice (items 0 and 1); each sibling may appear at most once');
    expect(rejected({ type: "familyDeliberate", presenter: "sibling", signs: [sign("chick"), sign("chick")] }).code).toBe("invalid-parameter");
    expect(rejected({ type: "lowerSigns", siblings: ["crocodile", "crocodile"] }).code).toBe("invalid-parameter");
  });

  it("an empty list, and a list of four, are rejected", () => {
    expect(rejected({ type: "familyEnter", siblings: [] }).reason).toBe("familyEnter.siblings must hold 1 to 3 item(s), got 0");
    expect(rejected({ type: "familyLeave", siblings: ["chick", "crocodile", "rabbit", "chick"] }).reason)
      .toBe("familyLeave.siblings must hold 1 to 3 item(s), got 4");
    expect(rejected(showSigns([])).reason).toBe("showSigns.signs must hold 1 to 3 item(s), got 0");
    const four = [sign("chick"), sign("crocodile"), sign("rabbit"), sign("chick")];
    expect(rejected(showSigns(four)).reason).toBe("showSigns.signs must hold 1 to 3 item(s), got 4");
    expect(rejected({ type: "familyDeliberate", presenter: "sibling", signs: [] }).code).toBe("invalid-parameter");
    expect(rejected({ type: "familyEnter", siblings: "chick" }).reason).toBe('familyEnter.siblings must be a list, got "chick"');
  });

  it("an unknown sibling is rejected", () => {
    expect(rejected({ type: "familyEnter", siblings: ["chick", "mannequin"] }).reason)
      .toBe('familyEnter.siblings[1] must be one of chick, crocodile, rabbit; got "mannequin"');
    expect(rejected({ type: "raiseSign", sibling: "hazbot", style: "raise" }).code).toBe("invalid-parameter");
  });

  it("checks an idea id's form only", () => {
    for (const idea of ["ST-W-001", "ST-FLOOD-123", "idea-0", "idea-4567"]) {
      expect(validateAction({ type: "changeSign", presenter: "sibling", sibling: "chick", idea, text: "t" }).ok, idea).toBe(true);
    }
    for (const idea of ["ST-W-1", "st-w-001", "ST-W-0001", "idea-", "idea-x", "idea 1", " idea-1", "W-001", 7, ""]) {
      const v = rejected({ type: "changeSign", presenter: "sibling", sibling: "chick", idea, text: "t" });
      expect(v.code, String(idea)).toBe("invalid-parameter");
      expect(v.reason).toContain("changeSign.idea must be an idea id");
    }
    expect(rejected(showSigns([sign("chick", "statement-1")])).reason).toBe(
      'showSigns.signs[0].idea must be an idea id such as ST-W-001 or idea-1, got "statement-1"',
    );
  });

  it("sign text has the same rules as other words", () => {
    const long = "x".repeat(TEXT_MAX_LENGTH + 1);
    expect(validateAction(showSigns([sign("chick", "idea-1", "x".repeat(TEXT_MAX_LENGTH))])).ok).toBe(true);
    expect(rejected(showSigns([sign("chick", "idea-1", long)])).reason)
      .toBe(`showSigns.signs[0].text is ${TEXT_MAX_LENGTH + 1} characters; the limit is ${TEXT_MAX_LENGTH}`);
    expect(rejected({ type: "changeSign", presenter: "sibling", sibling: "chick", idea: "idea-1", text: long }).code).toBe("invalid-parameter");
    expect(rejected(showSigns([sign("chick", "idea-1", "  ")])).reason).toBe("showSigns.signs[0].text must not be empty");
    expect(rejected(showSigns([sign("chick", "idea-1", 5 as unknown as string)])).code).toBe("invalid-parameter");
  });

  it("sign-word actions are presented by a sibling only", () => {
    expect(rejected(showSigns([sign("chick")], { presenter: "hazbot" })).reason)
      .toBe('showSigns.presenter must be one of sibling; got "hazbot"');
    expect(rejected({ ...(GOOD.changeSign as object), presenter: "activity" }).code).toBe("invalid-parameter");
    expect(rejected({ ...(GOOD.familyDeliberate as object), presenter: "hazbot" }).code).toBe("invalid-parameter");
  });

  it("say and setPrompt are not presented by a sibling (plan 008, amendment 5)", () => {
    expect(rejected({ type: "say", presenter: "sibling", text: "Hi." }).reason)
      .toBe('say.presenter must be one of hazbot, activity; got "sibling"');
    expect(rejected({ type: "setPrompt", presenter: "sibling", text: "Hi." }).reason)
      .toBe('setPrompt.presenter must be one of hazbot, activity; got "sibling"');
  });

  it("layouts, raise styles and emotes come from their closed lists", () => {
    for (const layout of ["plain", "stagger", "focus"]) expect(validateAction(showSigns([sign("chick")], { layout })).ok).toBe(true);
    expect(rejected(showSigns([sign("chick")], { layout: "grid" })).code).toBe("invalid-parameter");
    expect(rejected({ type: "raiseSign", sibling: "chick", style: "wave" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "siblingReact", sibling: "chick", emote: "dance" }).code).toBe("invalid-parameter");
    expect(rejected({ type: "siblingLookAt", sibling: "chick", target: anchor("nowhere") }).code).toBe("unknown-target");
  });

  it("returns fresh copies of lists and records", () => {
    const signs = [sign("chick")];
    const v = validateAction(showSigns(signs));
    if (!v.ok) throw new Error(v.reason);
    const out = (v.value as unknown as { signs: unknown[] }).signs;
    expect(out).toEqual(signs);
    expect(out).not.toBe(signs);
    expect(out[0]).not.toBe(signs[0]);
  });
});
