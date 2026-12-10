// Plan 025, unit SB-B: the entry of storyboard-cards-test.html (dev only): every card kind and state on fake sources,
// with a stand-in annotator (a dashed box; click Save) so the pencil can be tried before SB-C merges.

import type { ArtifactBlock, CardBlock, CardContext, Shape } from "./types";
import { renderCard, renderDrawerItem } from "./cards";
import { fakeSources } from "./fake-sources";

const sources = fakeSources();
const root = document.getElementById("root")!;
const log = document.createElement("div");
log.className = "log";

const note = (s: string): void => {
  log.textContent = `${s}\n${log.textContent ?? ""}`;
};

const SVG = "http://www.w3.org/2000/svg";
const drawShapes: CardContext["drawShapes"] = (host, shapes) => {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 1 1");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  for (const s of shapes) {
    const [a, b] = [s.points[0]!, s.points[1] ?? s.points[0]!];
    const e = document.createElementNS(SVG, "ellipse");
    e.setAttribute("cx", String((a[0] + b[0]) / 2));
    e.setAttribute("cy", String((a[1] + b[1]) / 2));
    e.setAttribute("rx", String(Math.abs(b[0] - a[0]) / 2));
    e.setAttribute("ry", String(Math.abs(b[1] - a[1]) / 2));
    e.setAttribute("fill", "none");
    e.setAttribute("stroke", s.color);
    e.setAttribute("stroke-width", "3");
    e.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(e);
  }
  host.append(svg);
  return svg;
};

const ring = (id: string): Shape => ({ id, tool: "ellipse", points: [[0.3, 0.2], [0.62, 0.62]], color: "#d2452f" });

const annotate: CardContext["annotate"] = (host, shapes, on) => {
  const bar = document.createElement("div");
  bar.style.cssText = "position:absolute;left:6px;top:6px;display:flex;gap:4px;z-index:2";
  const save = document.createElement("button");
  save.textContent = "Save (stand-in)";
  save.onclick = () => on.save([...shapes, ring(`s${Date.now()}`)]);
  const cancel = document.createElement("button");
  cancel.textContent = "Cancel";
  cancel.onclick = () => on.cancel();
  bar.append(save, cancel);
  host.append(bar);
  return { destroy: () => bar.remove() };
};

function section(title: string, blocks: CardBlock[]): void {
  const h = document.createElement("h2");
  h.textContent = title;
  const row = document.createElement("div");
  row.className = "row";
  root.append(h, row);
  const draw = (): void => {
    row.replaceChildren(...blocks.map((b) => renderCard(b, ctx)));
  };
  const ctx: CardContext = {
    sources,
    word: (id) => id,
    update: (b) => {
      note(`update ${JSON.stringify(b)}`);
      const i = blocks.findIndex((x) => x.id === b.id);
      if (i >= 0) blocks[i] = b;
      draw();
    },
    insertAfter: (after, bs) => {
      note(`insertAfter ${after} ${JSON.stringify(bs)}`);
      blocks.splice(blocks.findIndex((x) => x.id === after) + 1, 0, ...bs);
      draw();
    },
    remove: (id) => {
      note(`remove ${id}`);
      const i = blocks.findIndex((x) => x.id === id);
      if (i >= 0) blocks.splice(i, 1);
      draw();
    },
    annotate,
    drawShapes,
  };
  draw();
}

const art = (id: string, over: Partial<ArtifactBlock>): ArtifactBlock => ({ id, kind: "artifact", item: "item-1", views: ["graph:area", "picture:peak"], flipped: false, annotations: [[], []], ...over });

section("Claims", [
  { id: "c1", kind: "claim", claim: "claim-a", expanded: true, runs: ["item-1"] },
  { id: "c1:run:item-1", kind: "run", item: "item-1" },
  { id: "c2", kind: "claim", claim: "claim-b", expanded: false, runs: [] },
  { id: "c3", kind: "claim", claim: "gone", expanded: false, runs: [] },
]);
section("Runs", [
  { id: "r2", kind: "run", item: "item-2" },
  { id: "r3", kind: "run", item: "item-3" },
  { id: "r9", kind: "run", item: "gone" },
]);
section("Artifact view cards", [
  art("a1", { annotations: [[ring("s1")], []], moment: 30 }),
  art("a2", { item: "item-2", views: ["graph:gauge2"], annotations: [[]] }),
  art("a3", { item: "item-3", views: ["graph:area", "picture:end"], flipped: true }),
]);

const h = document.createElement("h2");
h.textContent = "Drawer";
const drawer = document.createElement("div");
drawer.className = "row";
for (const item of [
  { kind: "run", ref: "item-1" },
  { kind: "run", ref: "item-3" },
  { kind: "claim", ref: "claim-a" },
  { kind: "claim", ref: "claim-b" },
] as const)
  drawer.append(renderDrawerItem(item, sources, (id) => id));
root.append(h, drawer, document.createElement("h2"), log);
