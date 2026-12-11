// @vitest-environment jsdom
// Plan 027, unit AR2: `ErReplay.describeGraph` and `ErReplay.diffGraphs` (shell/replay.js, beside the checkpoint's
// snapshot), on hand-made graphs: the description is plain data keyed by path; the diff names the path, the key and
// both values of every difference and nothing else.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));

interface Described {
  nodes: Record<string, Record<string, string>>;
  objects: number;
  reason?: string;
}
interface Diff {
  equal: boolean;
  count: number;
  differences: { path: string; key: string; a: string; b: string }[];
}
interface Api {
  describeGraph(roots: Record<string, unknown>, isOpaque: ((v: unknown) => boolean) | null, win: Window, limit?: number): Described;
  diffGraphs(a: Described, b: Described, max?: number): Diff;
}

const w = window as unknown as { ErReplay: Api };
new Function("window", readFileSync(join(HERE, "replay.js"), "utf8"))(window);
const { describeGraph, diffGraphs } = w.ErReplay;

// A small stand-in for a page's state: an environment with two organisms, one holding a reference to the other.
function page() {
  const rabbit = { _props: { size: 2, colour: "white" }, _x: 10, _y: 20, mate: null as unknown };
  const hawk = { _props: { size: 5 }, _x: 1, _y: 2, prey: rabbit };
  const env = { agents: [rabbit, hawk], season: "summer", date: 0, cells: [[{ food: 1 }, {}]], view: document.createElement("div"), onStep() {} };
  const model = { env, numRabbits: 1, timer: undefined as unknown };
  return { env, model, rabbit, hawk };
}

describe("describeGraph: a page's state as data keyed by path", () => {
  it("names every object by its shortest path from a named root and writes each value as text", () => {
    const p = page();
    const d = describeGraph({ env: p.env, model: p.model }, null, window);
    expect(d.nodes["env"]).toMatchObject({ agents: "ref:env.agents", season: "s:summer", date: "n:0", view: "opaque:HTMLDivElement", onStep: "fn" });
    expect(d.nodes["env.agents"]).toEqual({ "0": "ref:env.agents.0", "1": "ref:env.agents.1", length: "n:2" });
    expect(d.nodes["env.agents.0"]).toMatchObject({ _x: "n:10", mate: "null", _props: "ref:env.agents.0._props" });
    // The hawk's prey is the rabbit already walked: a reference by the rabbit's path, not a second copy.
    expect(d.nodes["env.agents.1"]!.prey).toBe("ref:env.agents.0");
    expect(d.nodes["env.agents.1.prey"]).toBeUndefined();
    expect(d.nodes["model"]).toEqual({ env: "ref:env", numRabbits: "n:1", timer: "undefined" });
    expect(d.objects).toBe(Object.keys(d.nodes).length);
    expect(JSON.parse(JSON.stringify(d))).toEqual(d);
  });

  it("tells NaN, Infinity and an absent key apart, and refuses past its limit", () => {
    const d = describeGraph({ r: { a: NaN, b: Infinity, c: -1 } }, null, window);
    expect(d.nodes["r"]).toEqual({ a: "n:NaN", b: "n:Infinity", c: "n:-1" });
    expect(describeGraph({ r: [{}, {}, {}] }, null, window, 2).reason).toMatch(/more than 2 objects/);
  });

  it("does not walk what isOpaque names", () => {
    const view = { stage: { children: [1, 2] } };
    const d = describeGraph({ env: { view, n: 1 } }, (v) => v === view, window);
    expect(d.nodes["env"]).toEqual({ view: "opaque:Object", n: "n:1" });
    expect(Object.keys(d.nodes)).toEqual(["env"]);
  });
});

describe("diffGraphs: where two descriptions differ, with both values", () => {
  it("two equal pages have no difference", () => {
    const a = describeGraph({ env: page().env, model: page().model }, null, window);
    const b = describeGraph({ env: page().env, model: page().model }, null, window);
    expect(diffGraphs(a, b)).toEqual({ equal: true, count: 0, differences: [] });
  });

  it("names a changed value, a key on one side only, and an object on one side only", () => {
    const p = page();
    const q = page();
    q.rabbit._props.size = 3; // a value
    (q.env.cells[0]![1] as Record<string, unknown>)["num agents"] = -1; // a key only in b
    (q.model as Record<string, unknown>).timer = { id: 7 }; // an object only in b (and the value that holds it)
    q.env.agents.pop(); // an array one shorter: the hawk is gone from b
    const a = describeGraph({ env: p.env, model: p.model }, null, window);
    const b = describeGraph({ env: q.env, model: q.model }, null, window);
    const d = diffGraphs(a, b);
    expect(d.equal).toBe(false);
    const byPath = (x: { path: string; key: string }, y: { path: string; key: string }) => (x.path + "|" + x.key < y.path + "|" + y.key ? -1 : 1);
    expect([...d.differences].sort(byPath)).toEqual([
      { path: "model", key: "timer", a: "undefined", b: "ref:model.timer" },
      { path: "env.agents", key: "1", a: "ref:env.agents.1", b: "absent" },
      { path: "env.agents", key: "length", a: "n:2", b: "n:1" },
      { path: "env.agents.0._props", key: "size", a: "n:2", b: "n:3" },
      { path: "env.agents.1", key: "*", a: "present", b: "absent" },
      { path: "env.cells.0.1", key: "num agents", a: "absent", b: "n:-1" },
      { path: "env.agents.1._props", key: "*", a: "present", b: "absent" },
      { path: "model.timer", key: "*", a: "absent", b: "present" },
    ].sort(byPath));
    // In a's walk order (breadth first from the roots), then the nodes only b has.
    expect(d.differences[0]!.path).toBe("model");
    expect(d.differences[d.differences.length - 1]).toEqual({ path: "model.timer", key: "*", a: "absent", b: "present" });
    expect(d.count).toBe(8);
  });

  it("lists at most `max` differences and still counts them all", () => {
    const a = describeGraph({ r: [1, 2, 3, 4] }, null, window);
    const b = describeGraph({ r: [5, 6, 7, 8] }, null, window);
    const d = diffGraphs(a, b, 2);
    expect(d.count).toBe(4);
    expect(d.differences).toEqual([
      { path: "r", key: "0", a: "n:1", b: "n:5" },
      { path: "r", key: "1", a: "n:2", b: "n:6" },
    ]);
  });
});
