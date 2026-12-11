// @vitest-environment jsdom
// Plan 025, unit SB-C: the annotator's pure logic (thin, moveShape, hitTest, the undo stack) and a session driven by
// pointer events (draw a rectangle, undo, save hands back the shapes, cancel hands back nothing, undo stops at the
// opening state), plus the static overlay.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANNOTATE_WORDS, createHistory, drawShapes, hitTest, moveShape, openAnnotator, thin } from "./annotate";
import type { OpenAnnotator, Shape } from "./types";

const rect = (id: string, a: [number, number], b: [number, number]): Shape => ({ id, tool: "rect", points: [a, b], color: "#d62828" });

describe("pure logic", () => {
  it("thin keeps neighbours at least 0.004 apart", () => {
    const out = thin([[0, 0], [0.001, 0], [0.003, 0], [0.005, 0], [0.006, 0], [0.02, 0.02]]);
    expect(out).toEqual([[0, 0], [0.005, 0], [0.02, 0.02]]);
    for (let i = 1; i < out.length; i++) expect(Math.hypot(out[i]![0] - out[i - 1]![0], out[i]![1] - out[i - 1]![1])).toBeGreaterThanOrEqual(0.004);
  });

  it("moveShape offsets every point and clamps so the shape stays in 0..1", () => {
    const s = rect("a", [0.1, 0.2], [0.3, 0.4]);
    const near = (got: readonly (readonly number[])[], want: number[][]) =>
      want.forEach((p, i) => p.forEach((c, j) => expect(got[i]![j]).toBeCloseTo(c, 9)));
    near(moveShape(s, 0.1, 0.1).points, [[0.2, 0.3], [0.4, 0.5]]);
    const far = moveShape(s, 5, -5);
    near(far.points, [[0.8, 0], [1, 0.2]]);
    expect(far.id).toBe("a");
  });

  it("hitTest finds the topmost shape and misses empty space", () => {
    const shapes: Shape[] = [
      rect("r", [0.1, 0.1], [0.5, 0.5]),
      { id: "p", tool: "pen", points: [[0.2, 0.2], [0.4, 0.4]], color: "#000" },
      { id: "c", tool: "callout", points: [[0.7, 0.7], [0.75, 0.1]], color: "#000", text: "hi" },
    ];
    expect(hitTest(shapes, 0.3, 0.3, 0.01)).toBe("p");
    expect(hitTest(shapes, 0.45, 0.15, 0.01)).toBe("r");
    expect(hitTest(shapes, 0.8, 0.12, 0.01)).toBe("c");
    expect(hitTest(shapes, 0.9, 0.9, 0.01)).toBeNull();
  });

  it("the undo stack steps back one state at a time and never below the opening state", () => {
    const start = [rect("a", [0, 0], [0.1, 0.1])];
    const h = createHistory(start);
    expect(h.canUndo).toBe(false);
    h.push([]);
    h.push([...start, rect("b", [0, 0], [1, 1])]);
    expect(h.current).toHaveLength(2);
    expect(h.undo()).toEqual([]);
    expect(h.undo()).toBe(start);
    expect(h.canUndo).toBe(false);
    expect(h.undo()).toBe(start);
  });

  it("every word id is W-SB-draw-*", () => {
    expect(Object.keys(ANNOTATE_WORDS).every((k) => k.startsWith("W-SB-draw-"))).toBe(true);
    expect(ANNOTATE_WORDS["W-SB-draw-ellipse"]).toBe("Oval");
  });
});

// ---- DOM ------------------------------------------------------------------------------------------------------------

let host: HTMLElement;
beforeEach(() => {
  host = document.createElement("div");
  host.style.position = "relative";
  document.body.appendChild(host);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 300, width: 400, height: 300, toJSON: () => ({}),
  } as DOMRect);
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const layer = () => host.querySelector<SVGSVGElement>('[data-sb-annotator="layer"]')!;
const btn = (key: string) => host.querySelector<HTMLButtonElement>(`[data-key="${key}"]`)!;
function fire(type: string, x: number, y: number): void {
  layer().dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }));
}
function drag(from: [number, number], to: [number, number]): void {
  fire("pointerdown", ...from);
  fire("pointermove", (from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
  fire("pointermove", ...to);
  fire("pointerup", ...to);
}
function open(shapes: readonly Shape[] = []) {
  const on = { save: vi.fn(), cancel: vi.fn() };
  const session = openAnnotator(host, shapes, on);
  return { on, session };
}

describe("the session", () => {
  it("is assignable to OpenAnnotator and takes words", () => {
    const f: OpenAnnotator = openAnnotator;
    expect(f).toBe(openAnnotator);
    openAnnotator(host, [], { save() {}, cancel() {} }, (id) => `[${id}]`);
    expect(btn("tool-pen").getAttribute("aria-label")).toBe("[W-SB-draw-pen]");
    expect(btn("tool-pen").title).toBe("[W-SB-draw-pen]");
  });

  it("draws a rectangle, and Save hands it back in 0..1 coordinates", () => {
    const { on } = open();
    btn("tool-rect").click();
    expect(btn("tool-rect").getAttribute("aria-pressed")).toBe("true");
    drag([40, 30], [200, 150]);
    expect(layer().querySelectorAll('[data-tool="rect"]')).toHaveLength(1);
    btn("save").click();
    expect(on.save).toHaveBeenCalledTimes(1);
    const saved = on.save.mock.calls[0]![0] as Shape[];
    expect(saved).toHaveLength(1);
    expect(saved[0]!.tool).toBe("rect");
    expect(saved[0]!.points).toEqual([[0.1, 0.1], [0.5, 0.5]]);
    expect(saved[0]!.id).toMatch(/^\w{3,16}$/);
    expect(on.cancel).not.toHaveBeenCalled();
    // The session destroyed itself.
    expect(host.children).toHaveLength(0);
  });

  it("Undo removes the last action and is disabled at the opening state", () => {
    const start = [rect("keep", [0.6, 0.6], [0.9, 0.9])];
    const { on } = open(start);
    expect(btn("undo").disabled).toBe(true);
    btn("tool-rect").click();
    drag([40, 30], [200, 150]);
    drag([20, 20], [60, 60]);
    expect(btn("undo").disabled).toBe(false);
    btn("undo").click();
    btn("undo").click();
    expect(btn("undo").disabled).toBe(true);
    btn("undo").click(); // cannot go below the opening state
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true }));
    btn("save").click();
    expect(on.save.mock.calls[0]![0]).toEqual(start);
  });

  it("Ctrl+Z undoes", () => {
    const { on } = open();
    btn("tool-ellipse").click();
    drag([40, 30], [200, 150]);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true }));
    btn("save").click();
    expect(on.save.mock.calls[0]![0]).toEqual([]);
  });

  it("Cancel hands back nothing and restores the static overlay", () => {
    drawShapes(host, [rect("a", [0.1, 0.1], [0.2, 0.2])]);
    const overlay = host.querySelector("svg[data-sb-annotations]") as SVGSVGElement;
    const { on } = open([rect("a", [0.1, 0.1], [0.2, 0.2])]);
    expect(overlay.style.display).toBe("none");
    btn("tool-pen").click();
    drag([10, 10], [300, 200]);
    btn("cancel").click();
    expect(on.cancel).toHaveBeenCalledTimes(1);
    expect(on.save).not.toHaveBeenCalled();
    expect(overlay.style.display).toBe("");
    expect(host.children).toHaveLength(2); // the static svg and its text layer
  });

  it("Escape cancels", () => {
    const { on } = open();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(on.cancel).toHaveBeenCalledTimes(1);
  });

  it("select, drag to move, and Delete removes", () => {
    const { on } = open([rect("a", [0.1, 0.1], [0.3, 0.3])]);
    btn("tool-select").click();
    expect(btn("delete").hidden).toBe(true);
    drag([80, 60], [120, 90]); // +0.1, +0.1
    expect(btn("delete").hidden).toBe(false);
    expect(layer().querySelector("[data-selection]")).not.toBeNull();
    btn("save").click();
    const moved = (on.save.mock.calls[0]![0] as Shape[])[0]!;
    expect(moved.points[0]![0]).toBeCloseTo(0.2);
    expect(moved.points[1]![1]).toBeCloseTo(0.4);

    const second = open([rect("a", [0.1, 0.1], [0.3, 0.3])]);
    btn("tool-select").click();
    fire("pointerdown", 80, 60);
    fire("pointerup", 80, 60);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete" }));
    btn("save").click();
    expect(second.on.save.mock.calls[0]![0]).toEqual([]);
  });

  it("a callout: click the tip, click the box, type, Enter commits; empty text removes it", () => {
    const { on } = open();
    btn("tool-callout").click();
    fire("pointerdown", 40, 30);
    fire("pointerup", 40, 30);
    fire("pointerdown", 200, 60);
    fire("pointerup", 200, 60);
    const input = host.querySelector<HTMLInputElement>(".sb-ann-input")!;
    expect(input.placeholder).toBe("Write a note");
    input.value = "peak here";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(host.querySelector(".sb-ann-note")?.textContent).toBe("peak here");
    // A second callout with no text is dropped.
    drag([300, 250], [350, 280]);
    const empty = host.querySelector<HTMLInputElement>(".sb-ann-input")!;
    empty.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    btn("save").click();
    const saved = on.save.mock.calls[0]![0] as Shape[];
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ tool: "callout", text: "peak here", points: [[0.1, 0.1], [0.5, 0.2]] });
  });

  it("the pen thins its points", () => {
    const { on } = open();
    btn("tool-pen").click();
    fire("pointerdown", 0, 0);
    for (let i = 1; i <= 100; i++) fire("pointermove", i * 0.5, 0); // 0.00125 per step
    fire("pointerup", 50, 0);
    btn("save").click();
    const pts = (on.save.mock.calls[0]![0] as Shape[])[0]!.points;
    expect(pts.length).toBeLessThan(40);
  });
});

describe("drawShapes", () => {
  it("draws a static overlay and replaces its own previous one", () => {
    const shapes: Shape[] = [
      rect("r", [0.1, 0.1], [0.5, 0.5]),
      { id: "a", tool: "arrow", points: [[0.1, 0.9], [0.8, 0.2]], color: "#1f6fd1" },
      { id: "h", tool: "highlight", points: [[0.1, 0.5], [0.4, 0.5], [0.6, 0.55]], color: "#ffd60a" },
      { id: "c", tool: "callout", points: [[0.5, 0.5], [0.6, 0.1]], color: "#22252b", text: "note" },
    ];
    const svg = drawShapes(host, shapes);
    expect(svg.getAttribute("viewBox")).toBe("0 0 1000 1000");
    expect(svg.getAttribute("preserveAspectRatio")).toBe("none");
    expect(svg.querySelector("rect")!.getAttribute("vector-effect")).toBe("non-scaling-stroke");
    expect(svg.querySelector('[data-tool="arrow"] polygon')).not.toBeNull();
    expect(svg.querySelector('[data-tool="highlight"] path')!.getAttribute("stroke-width")).toBe("14");
    expect(host.querySelector(".sb-ann-note")!.textContent).toBe("note");
    const again = drawShapes(host, []);
    expect(host.querySelectorAll("svg")).toHaveLength(1);
    expect(again.isConnected).toBe(true);
    expect(svg.isConnected).toBe(false);
  });
});
