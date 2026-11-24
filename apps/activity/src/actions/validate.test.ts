import { describe, expect, it } from "vitest";
import {
  ACTION_SPECS,
  ACTION_TYPES,
  ANCHOR_IDS,
  ANY_ANCHOR_IDS,
  EXTRA_ANCHOR_IDS,
  GRAPH_SERIES,
  GRAPH_STRETCHES,
  HOLD_MAX_MS_LIMIT,
  REJECTION_CODES,
  TEXT_MAX_LENGTH,
} from "@hazbot/contracts";
import { validateAction, validateRequest, validateSource } from "./validate";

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
