// Plan 023, unit EC7 (decision D6, layer 2; section 8, EC7 "Done when"): a synthetic `er-run/1` state of the shape of
// plan 022 K10 gives counts by `color` for hawk-rabbit-evolution and by `size` for dam-plants-rabbits; an input of
// another shape gives null, not a throw.
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ER_STATE_FOCUS, ER_STATE_FORMAT, readErState, stateOfEntry, totalOf } from "./state-read";

const hawk = {
  model: "hawk-rabbit-evolution",
  date: 410,
  season: null,
  running: false,
  counts: {
    "fast plants": { total: 120, by: { roots: { 1: 40, 2: 40, 3: 40 } } },
    rabbits: { total: 25, by: { color: { white: 9, brown: 16 } } },
    hawks: { total: 2, by: {} },
  },
  settings: {},
};
const dam = {
  model: "dam-plants-rabbits",
  date: 1200,
  season: null,
  running: true,
  counts: { "fast plants": { total: 90, by: { roots: { 1: 10, 2: 30, 3: 50 } } }, rabbits: { total: 30, by: { size: { 1: 4, 2: 10, 3: 16 } } } },
  settings: { water: 4 },
};

describe("reading a plan 022 K10 state (plan 023 D6, unit EC7)", () => {
  it("hawk-rabbit-evolution: counts by color", () => {
    const s = readErState({ format: ER_STATE_FORMAT, ...hawk })!;
    expect(s.focus).toEqual({ species: "rabbits", trait: "color", counts: { white: 9, brown: 16 } });
    expect(s.running).toBe(false);
    expect(totalOf(s, "hawks")).toBe(2);
    expect(totalOf(s, "foxes")).toBe(0);
  });

  it("dam-plants-rabbits: counts by size", () => {
    const s = readErState(dam)!;
    expect(s.focus).toEqual({ species: "rabbits", trait: "size", counts: { 1: 4, 2: 10, 3: 16 } });
    expect(s.settings).toEqual({ water: 4 });
  });

  it("the hook's wrapper {format: \"er-run/1\", state} reads the same", () => {
    expect(readErState({ format: ER_STATE_FORMAT, state: hawk })).toEqual(readErState(hawk));
  });

  it("an input of another shape gives null, not a throw", () => {
    const bad: unknown[] = [
      null,
      undefined,
      7,
      "er-run/1",
      [],
      {},
      { ...hawk, format: "er-run/2" },
      { ...hawk, model: "not-a-model" },
      { ...hawk, date: "410" },
      { ...hawk, running: "no" },
      { ...hawk, counts: { rabbits: { total: -1, by: {} } } },
      { ...hawk, counts: { rabbits: { total: 3, by: { color: { white: 1.5 } } } } },
      { ...hawk, counts: [] },
      { ...hawk, season: 3 },
      { format: ER_STATE_FORMAT, state: "no" },
      { sim: "lab", ticks: 40, template: "x" },
    ];
    for (const x of bad) expect(() => readErState(x)).not.toThrow();
    for (const x of bad) expect(readErState(x), JSON.stringify(x) ?? String(x)).toBeNull();
  });

  it("a state with no count of the focus trait, or an incarnation with none, has no focus", () => {
    expect(readErState({ ...hawk, counts: { rabbits: { total: 2, by: {} } } })!.focus).toBeNull();
    expect(ER_STATE_FOCUS["rabbit-controllable"].trait).toBeNull();
    expect(readErState({ model: "rabbit-controllable", date: 1, season: null, running: true, counts: { rabbits: { total: 1, by: {} } }, settings: {} })!.focus).toBeNull();
  });

  it("stateOfEntry: an entry carrying a state in `state`; never a stream event, never another entry", () => {
    const e = (x: object) => x as unknown as EvidenceEntry;
    expect(stateOfEntry(e({ kind: "er-state", seq: 3, at: 0, rung: "a9p5", state: hawk }))?.model).toBe("hawk-rabbit-evolution");
    expect(stateOfEntry(e({ kind: "student-event", seq: 3, at: 0, rung: "a9p5", name: "ModelStopped", data: { by: "student" }, state: hawk }))).toBeNull();
    expect(stateOfEntry(e({ kind: "rung", seq: 1, at: 0, rung: "a9p5", enteredRung: "a9p5" }))).toBeNull();
    expect(stateOfEntry(e({ kind: "er-state", seq: 3, at: 0, rung: "a9p5", state: { nope: true } }))).toBeNull();
  });

  // Plan 023, unit EC9 (BG27; a test added): sim-host's `readErState` (plan 022 ER3) returns the bridge's Reach,
  // `{ok: true, value: {format: "er-run/1", build, current, state, digests}}`; an entry carrying that reads as the state
  // inside it, and a failed read (`{ok: false, reason}`) as none.
  it("stateOfEntry: an entry carrying ER3's Reach, as sim-host's readErState returns it", () => {
    const e = (x: object) => x as unknown as EvidenceEntry;
    const value = { format: ER_STATE_FORMAT, build: "b", current: { model: "hawk-rabbit-evolution", seed: 1, tick: 3, running: false }, state: hawk, digests: { "50": null, "100": null } };
    expect(stateOfEntry(e({ kind: "er-state", seq: 3, at: 0, rung: "a9p5", state: { ok: true, value } }))?.model).toBe("hawk-rabbit-evolution");
    expect(stateOfEntry(e({ kind: "er-state", seq: 3, at: 0, rung: "a9p5", state: { ok: false, reason: "no-run-hook" } }))).toBeNull();
  });
});
