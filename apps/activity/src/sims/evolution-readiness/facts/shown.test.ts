// Plan 028, unit CR: the readers of what a student's runs SHOWED, for the 14 claims that read the field's population or
// trait mix (./shown.ts). Every record is built the way the page builds it: each event appended to the app's own
// evidence record (evidence/record.ts `appendStreamEvent`, through curricula/evolution-readiness/streams.testkit.ts
// `erStreamRecord`), with the model's state in the DATA of `ModelStarted`, `ModelStopped` and `ModelReset` (the shell's
// shape, shell/log.js `withState`; ./state-live.test.ts) and no synthetic `er-state` entry. The readings are hand-built
// in that shape: no browser-captured record with `data.state` is on disk (docs/completion/028-FS.md).
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { EVO_CLAIM_MAP } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { deriveErFacts } from "./fold";
import { ER_SHOWN_CLAIMS, ER_SHOWN_RULES, deriveErShown, erShownOnPage } from "./shown";

const BUILD = "er/867018e+5+022-ER2";
type Counts = Record<string, { total: number; by: Record<string, Record<string, number>> }>;
interface Reading {
  date?: number;
  season?: string | null;
  counts: Counts;
  settings?: Record<string, unknown>;
}
type Ev = [name: string, data?: Record<string, unknown>];

// A page's record: ModelLoaded, then the events; a `state` is the K10 reading run.js `stateOf` makes.
function record(page: string, model: string, events: readonly Ev[]): EvidenceEntry[] {
  let tick = 0;
  const text = [["ModelLoaded", { model, seed: 7, build: BUILD, tick: 0, phase: "setup" }] as Ev, ...events]
    .map(([name, data = {}], i) => {
      const d = { ...data } as Record<string, unknown>;
      if (d.state !== undefined) {
        const r = d.state as Reading;
        d.state = { model, date: r.date ?? (tick += 100), season: r.season ?? null, running: name !== "ModelReset", counts: r.counts, settings: r.settings ?? {} };
      }
      return JSON.stringify({ name, data: d, at: i * 1000 } satisfies StreamEvent);
    })
    .join("\n");
  return erStreamRecord(text + "\n", page);
}
const start = (s: Reading): Ev => ["ModelStarted", { tick: 0, phase: "setup", state: s }];
const pause = (s: Reading): Ev => ["ModelStopped", { by: "student", tick: 1, phase: "running", state: s }];
const modelStop = (s: Reading): Ev => ["ModelStopped", { by: "model", tick: 1, phase: "running", state: s }];

const plants = (size: Record<string, number>, band?: Record<string, number>): Counts => ({
  "varied plants": { total: Object.values(size).reduce((a, b) => a + b, 0), by: { size, ...(band ? { "health band": band } : {}) } },
});
const grassRabbits = (roots: Record<string, number>, rabbits: Record<string, number>, trait = "size"): Counts => ({
  "fast plants": { total: Object.values(roots).reduce((a, b) => a + b, 0), by: { roots } },
  rabbits: { total: Object.values(rabbits).reduce((a, b) => a + b, 0), by: { [trait]: rabbits } },
});
const totals = (t: Record<string, number>): Counts => Object.fromEntries(Object.entries(t).map(([sp, n]) => [sp, { total: n, by: {} }]));
const mountains = (h: number) => Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`mountains${i}`, i === h]));

const shown = (entries: readonly EvidenceEntry[], page: string, claim: string) => erShownOnPage(deriveErFacts(entries, page)).filter((p) => p.claim === claim);

// Plan 028, unit AP (named edit; was 14 claims, ending ST-E-049): + ST-E-051, read by ST-E-010's rule (shown.ts).
describe("the 15 claims that read population or trait mix", () => {
  it("are exactly the map's claims whose reveal reads `population` or `trait-mix`, one rule each", () => {
    const reading = EVO_CLAIM_MAP.claims
      .filter((c) => c.reveal.kind === "conditions" && c.reveal.read.some((r) => r.outcome === "population" || r.outcome === "trait-mix"))
      .map((c) => c.id);
    expect(reading).toEqual(["ST-E-010", "ST-E-012", "ST-E-018", "ST-E-020", "ST-E-022", "ST-E-023", "ST-E-024", "ST-E-030", "ST-E-031", "ST-E-035", "ST-E-039", "ST-E-040", "ST-E-046", "ST-E-049", "ST-E-051"]);
    expect([...ER_SHOWN_CLAIMS]).toEqual(reading);
    expect(ER_SHOWN_RULES.filter((r) => r.status !== "computable").every((r) => (r.note ?? "").length > 40)).toBe(true);
  });
});

describe("a run with no state reading, or still running, shows nothing", () => {
  it("an old record (no data.state) and an open run give no piece", () => {
    const old = record("a7p3", "grass-variation", [["ModelStarted", {}], ["ModelStopped", { by: "student" }]]);
    expect(erShownOnPage(deriveErFacts(old, "a7p3"))).toEqual([]);
    const open = record("a7p3", "grass-variation", [start({ counts: grassRabbits({ 1: 3, 3: 4 }, {}) })]);
    expect(erShownOnPage(deriveErFacts(open, "a7p3"))).toEqual([]);
  });
  it("a claim is read only on its own pages (availableOn)", () => {
    const r = record("a1p3", "five-sunlight-one-plant", [start({ counts: grassRabbits({ 1: 3, 3: 4 }, {}) }), pause({ counts: grassRabbits({ 1: 3, 3: 4 }, {}) })]);
    expect(shown(r, "a1p3", "ST-E-035")).toEqual([]);
  });
});

describe("each rule, shown and not shown", () => {
  it("ST-E-010: a winter, then plants again in the same run", () => {
    const yes = record("a2p2", "field-three-plants-breed-true", [
      start({ season: "spring", counts: plants({ 1: 1, 5: 1, 9: 1 }) }),
      ["MessageShown", { text: "Winter has come and snow has fallen. <br/><br/>\n                      All your plants have died. Boo hoo! <br/><br/>\n                      But if they've flowered and dropped seeds maybe baby plants will grow.<br/>\n                      Click 'OK' and let's see what happens." }],
      pause({ season: "summer", counts: plants({ 1: 14, 9: 7 }) }),
    ]);
    expect(shown(yes, "a2p2", "ST-E-010")).toMatchObject([{ run: 1, detail: [expect.stringMatching(/^winter at #/), expect.stringMatching(/^21 plants in summer/)] }]);
    const winterOnly = record("a2p2", "field-three-plants-breed-true", [start({ season: "fall", counts: plants({ 5: 3 }) }), pause({ season: "winter", counts: plants({}) })]);
    expect(shown(winterOnly, "a2p2", "ST-E-010")).toEqual([]);
  });

  it("ST-E-012: the size that rose most is a parent's size", () => {
    const yes = record("a2p2", "field-three-plants-breed-true", [start({ counts: plants({ 1: 1, 5: 1, 9: 1 }) }), pause({ counts: plants({ 1: 14, 9: 7 }) })]);
    expect(shown(yes, "a2p2", "ST-E-012")).toMatchObject([{ detail: ["leaf sizes {1: 1, 5: 1, 9: 1} -> {1: 14, 9: 7}", "most young: size 1, a parent's size"] }]);
    const no = record("a3p5", "field-one-plant-variation", [start({ counts: plants({ 5: 1 }) }), pause({ counts: plants({ 4: 6, 5: 2 }) })]);
    expect(shown(no, "a3p5", "ST-E-012")).toEqual([]);
  });

  it("ST-E-018 (misconception): young appeared and some plants are wilted at the close", () => {
    const yes = record("a2p7", "three-sunlight", [start({ counts: plants({ 5: 1 }, { high: 1 }) }), pause({ counts: plants({ 4: 1, 5: 5 }, { high: 4, low: 2 }) })]);
    expect(shown(yes, "a2p7", "ST-E-018")).toMatchObject([{ detail: ["plants 1 -> 6", expect.stringMatching(/^2 wilted at #/)] }]);
    const allWell = record("a2p7", "three-sunlight", [start({ counts: plants({ 5: 1 }, { high: 1 }) }), pause({ counts: plants({ 5: 6 }, { high: 6 }) })]);
    expect(shown(allWell, "a2p7", "ST-E-018")).toEqual([]);
  });

  it("ST-E-020: new leaf sizes appear and the plants grow in number", () => {
    const yes = record("a3p5", "field-one-plant-variation", [start({ counts: plants({ 4: 3, 5: 18, 6: 3 }) }), pause({ counts: plants({ 2: 6, 3: 9, 4: 8, 5: 14, 6: 9, 7: 7, 8: 4 }) })]);
    expect(shown(yes, "a3p5", "ST-E-020")).toMatchObject([{ detail: [expect.stringMatching(/^new size 2, 3, 7, 8 at #/), "plants 24 -> 57"] }]);
    const fewer = record("a3p5", "field-one-plant-variation", [start({ counts: plants({ 5: 18 }) }), pause({ counts: plants({ 4: 1, 5: 2 }) })]);
    expect(shown(fewer, "a3p5", "ST-E-020")).toEqual([]);
  });

  it("ST-E-022 and ST-E-023: a new leaf size with the mountains low at both readings; not when they were raised", () => {
    const low = record("a4p3", "mountain-sunlight-variation", [start({ counts: plants({ 5: 20 }), settings: mountains(1) }), pause({ counts: plants({ 4: 2, 5: 30 }), settings: mountains(1) })]);
    expect(shown(low, "a4p3", "ST-E-023")).toMatchObject([{ detail: [expect.stringMatching(/^new leaf size 4 at #/), "mountains low at both readings"] }]);
    expect(shown(low, "a4p3", "ST-E-022")).toHaveLength(1);
    const raised = record("a4p3", "mountain-sunlight-variation", [
      start({ counts: plants({ 5: 20 }), settings: mountains(1) }),
      ["ControlChanged", { id: "mountains4", value: true }],
      pause({ counts: plants({ 4: 2, 5: 30 }), settings: mountains(4) }),
    ]);
    expect(shown(raised, "a4p3", "ST-E-023")).toEqual([]);
    expect(shown(raised, "a4p3", "ST-E-022")).toEqual([]);
  });

  it("ST-E-024: the commonest value of the page's trait changes in the run", () => {
    const yes = record("a9p5", "hawk-rabbit-evolution", [
      start({ counts: { ...grassRabbits({ 1: 30 }, { white: 26, brown: 4 }, "color"), hawks: { total: 2, by: {} } } }),
      modelStop({ counts: { ...grassRabbits({ 1: 100 }, { white: 3, brown: 19 }, "color"), hawks: { total: 2, by: {} } } }),
    ]);
    expect(shown(yes, "a9p5", "ST-E-024")).toMatchObject([{ detail: ["rabbits color {brown: 4, white: 26} -> {brown: 19, white: 3}", "commonest white -> brown"] }]);
    const same = record("a8p4", "dam-plants-rabbits", [start({ counts: grassRabbits({ 1: 30 }, { 1: 5, 2: 5, 3: 9 }) }), pause({ counts: grassRabbits({ 1: 30 }, { 1: 2, 2: 5, 3: 12 }) })]);
    expect(shown(same, "a8p4", "ST-E-024")).toEqual([]);
  });

  it("ST-E-030: the grass count falls with a steered rabbit (a6p2)", () => {
    const steered = record("a6p2", "rabbit-controllable", [
      start({ counts: totals({ "fast plants": 40, rabbits: 1 }) }),
      ["ControlChanged", { id: "left" }],
      pause({ counts: totals({ "fast plants": 31, rabbits: 1 }) }),
    ]);
    expect(shown(steered, "a6p2", "ST-E-030")).toMatchObject([{ detail: ["grass 40 -> 31", "1 rabbit at the start"] }]);
    const notSteered = record("a6p2", "rabbit-controllable", [start({ counts: totals({ "fast plants": 40, rabbits: 1 }) }), pause({ counts: totals({ "fast plants": 31, rabbits: 1 }) })]);
    expect(shown(notSteered, "a6p2", "ST-E-030")).toEqual([]);
  });

  it("ST-E-031: more rabbits and less grass for each", () => {
    const yes = record("a6p4", "rabbit-controllable-multi", [start({ counts: totals({ "fast plants": 60, rabbits: 1 }) }), pause({ counts: totals({ "fast plants": 50, rabbits: 5 }) })]);
    expect(shown(yes, "a6p4", "ST-E-031")).toMatchObject([{ detail: ["rabbits 1 -> 5", "grass for each rabbit 60 -> 10"] }]);
    const noNew = record("a6p4", "rabbit-controllable-multi", [start({ counts: totals({ "fast plants": 60, rabbits: 2 }) }), pause({ counts: totals({ "fast plants": 50, rabbits: 2 }) })]);
    expect(shown(noNew, "a6p4", "ST-E-031")).toEqual([]);
  });

  it("ST-E-035: a reading counts grass of two root sizes or more", () => {
    const yes = record("a7p3", "grass-variation", [start({ counts: grassRabbits({ 2: 5 }, {}) }), pause({ counts: grassRabbits({ 1: 3, 2: 5, 3: 4 }, {}) })]);
    expect(shown(yes, "a7p3", "ST-E-035")).toMatchObject([{ detail: [expect.stringMatching(/^grass roots \{1: 3, 2: 5, 3: 4\} at #/)] }]);
    const one = record("a7p3", "grass-variation", [start({ counts: grassRabbits({ 2: 5 }, {}) }), pause({ counts: grassRabbits({ 2: 9 }, {}) })]);
    expect(shown(one, "a7p3", "ST-E-035")).toEqual([]);
  });

  it("ST-E-039: with the dam built, the grass mix changes no later than the rabbit mix", () => {
    const g0 = { 1: 47, 2: 46, 3: 47 };
    const r0 = { 1: 14, 2: 13, 3: 13 };
    const grassFirst = record("a8p4", "dam-plants-rabbits", [
      ["ControlChanged", { id: "build-button" }],
      start({ counts: grassRabbits(g0, r0) }),
      pause({ counts: grassRabbits({ 1: 8, 2: 41, 3: 161 }, r0) }),
      start({ counts: grassRabbits({ 1: 8, 2: 41, 3: 161 }, r0) }),
      pause({ counts: grassRabbits({ 1: 2, 2: 30, 3: 200 }, { 1: 2, 2: 7, 3: 26 }) }),
    ]);
    expect(shown(grassFirst, "a8p4", "ST-E-039")).toMatchObject([{ detail: [expect.any(String), expect.any(String), "grass first"] }]);
    const rabbitsFirst = record("a8p4", "dam-plants-rabbits", [
      ["ControlChanged", { id: "build-button" }],
      start({ counts: grassRabbits(g0, r0) }),
      pause({ counts: grassRabbits(g0, { 1: 2, 2: 7, 3: 26 }) }),
      start({ counts: grassRabbits(g0, { 1: 2, 2: 7, 3: 26 }) }),
      pause({ counts: grassRabbits({ 1: 8, 2: 41, 3: 161 }, { 1: 2, 2: 7, 3: 26 }) }),
    ]);
    expect(shown(rabbitsFirst, "a8p4", "ST-E-039")).toEqual([]);
    const noDam = record("a8p4", "dam-plants-rabbits", [start({ counts: grassRabbits(g0, r0) }), pause({ counts: grassRabbits({ 1: 8, 2: 41, 3: 161 }, { 1: 2, 2: 7, 3: 26 }) })]);
    expect(shown(noDam, "a8p4", "ST-E-039")).toEqual([]);
  });

  it("ST-E-040: with the dam removed, more small-root grass at the close", () => {
    const yes = record("a8p6", "dam-plants-rabbits-reverse", [
      start({ counts: grassRabbits({ 1: 2, 2: 20, 3: 90 }, { 3: 20 }) }),
      ["ControlChanged", { id: "remove-button" }],
      pause({ counts: grassRabbits({ 1: 15, 2: 25, 3: 80 }, { 3: 20 }) }),
    ]);
    expect(shown(yes, "a8p6", "ST-E-040")).toMatchObject([{ detail: ["small-root grass 2 -> 15"] }]);
    const kept = record("a8p6", "dam-plants-rabbits-reverse", [start({ counts: grassRabbits({ 1: 2, 3: 90 }, { 3: 20 }) }), pause({ counts: grassRabbits({ 1: 15, 3: 80 }, { 3: 20 }) })]);
    expect(shown(kept, "a8p6", "ST-E-040")).toEqual([]);
  });

  it("ST-E-046: the brown share of the rabbits rises", () => {
    const yes = record("a9p5", "hawk-rabbit-evolution", [start({ counts: grassRabbits({ 1: 30 }, { white: 26, brown: 4 }, "color") }), pause({ counts: grassRabbits({ 1: 30 }, { white: 10, brown: 6 }, "color") })]);
    expect(shown(yes, "a9p5", "ST-E-046")).toHaveLength(1);
    const no = record("a9p5", "hawk-rabbit-evolution", [start({ counts: grassRabbits({ 1: 30 }, { white: 26, brown: 4 }, "color") }), pause({ counts: grassRabbits({ 1: 30 }, { white: 30, brown: 2 }, "color") })]);
    expect(shown(no, "a9p5", "ST-E-046")).toEqual([]);
  });

  it("ST-E-049: a kind removed in the run is gone at the close and another kind's count changed", () => {
    const yes = record("a10p5", "super-model-no-foxes", [
      start({ counts: totals({ "fast plants": 980, rabbits: 61, hawks: 6 }) }),
      ["OrganismsRemoved", { species: "hawks" }],
      pause({ counts: totals({ "fast plants": 120, rabbits: 148, hawks: 0 }) }),
    ]);
    expect(shown(yes, "a10p5", "ST-E-049")).toMatchObject([{ detail: ["removed hawks", "plants 980 -> 120", "rabbits 61 -> 148"] }]);
    const none = record("a10p5", "super-model-no-foxes", [start({ counts: totals({ "fast plants": 980, rabbits: 61, hawks: 6 }) }), pause({ counts: totals({ "fast plants": 120, rabbits: 148, hawks: 5 }) })]);
    expect(shown(none, "a10p5", "ST-E-049")).toEqual([]);
  });
});

describe("deriveErShown over a whole record", () => {
  it("lists every one of the 15 claims with its status, and the pieces of each page read", () => {
    const r = record("a7p3", "grass-variation", [start({ counts: grassRabbits({ 2: 5 }, {}) }), pause({ counts: grassRabbits({ 1: 3, 2: 5 }, {}) })]);
    const all = deriveErShown(r);
    expect(all.map((f) => f.claim)).toEqual([...ER_SHOWN_CLAIMS]);
    expect(all.filter((f) => f.pieces.length > 0).map((f) => f.claim)).toEqual(["ST-E-035"]);
    expect(Object.fromEntries(all.map((f) => [f.claim, f.status]))).toEqual({
      "ST-E-010": "approximate",
      "ST-E-012": "approximate",
      "ST-E-018": "approximate",
      "ST-E-020": "approximate",
      "ST-E-022": "computable",
      "ST-E-023": "computable",
      "ST-E-024": "approximate",
      "ST-E-030": "approximate",
      "ST-E-031": "computable",
      "ST-E-035": "computable",
      "ST-E-039": "approximate",
      "ST-E-040": "approximate",
      "ST-E-046": "approximate",
      "ST-E-049": "approximate",
      "ST-E-051": "approximate", // plan 028 AP
    });
  });
});
