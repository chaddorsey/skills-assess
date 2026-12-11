// Plan 025, unit SB-C: the entry of storyboard-annotate-test.html (a static page for judging the overlay's look).
// Two view slots (a fake graph, a coloured picture), each with a pencil; saved shapes are redrawn, and redrawn again on
// a half-size copy to show they scale.
import { drawShapes, openAnnotator } from "./annotate";
import type { Shape } from "./types";

const PENCIL = `<svg viewBox="0 0 24 24"><path d="M4.5 19.5l1-4.2L16.3 4.5a2 2 0 012.9 0l.3.3a2 2 0 010 2.9L8.7 18.5z"/><path d="M14.5 6.3l3.2 3.2"/></svg>`;

const GRAPH = `<svg viewBox="0 0 400 300" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">
  <g stroke="#e8e4da">${Array.from({ length: 9 }, (_, i) => `<line x1="40" x2="390" y1="${20 + i * 30}" y2="${20 + i * 30}"/>`).join("")}</g>
  <line x1="40" y1="260" x2="390" y2="260" stroke="#555"/><line x1="40" y1="20" x2="40" y2="260" stroke="#555"/>
  <path d="M40 250 C90 245 120 230 150 180 S200 40 230 60 S290 200 330 225 S370 240 390 242" fill="none" stroke="#2f6db5" stroke-width="2.5"/>
  <path d="M40 255 C110 252 170 220 210 170 S300 150 390 150" fill="none" stroke="#c77a1e" stroke-width="2" stroke-dasharray="5 4"/>
  <text x="44" y="16" font-size="11" fill="#666">water depth (m)</text><text x="330" y="278" font-size="11" fill="#666">hours</text>
</svg>`;
const PICTURE = `<div style="position:absolute;inset:0;border-radius:6px;overflow:hidden;background:
  radial-gradient(circle at 35% 55%, #3d7fd1 0 18%, transparent 19%),
  radial-gradient(ellipse at 62% 40%, #5b9be0 0 22%, transparent 23%),
  linear-gradient(160deg, #a9cf8a 0%, #7fb36a 45%, #d8c890 100%)"></div>`;

const initial: Record<string, Shape[]> = {
  graph: [
    { id: "g1", tool: "ellipse", points: [[0.47, 0.1], [0.65, 0.32]], color: "#d62828" },
    { id: "g2", tool: "callout", points: [[0.56, 0.2], [0.68, 0.04]], color: "#d62828", text: "the peak arrives at hour 6" },
    { id: "g3", tool: "arrow", points: [[0.25, 0.62], [0.42, 0.46]], color: "#1f6fd1" },
  ],
  picture: [
    { id: "p1", tool: "highlight", points: [[0.18, 0.55], [0.3, 0.52], [0.42, 0.56], [0.55, 0.5]], color: "#ffd60a" },
    { id: "p2", tool: "rect", points: [[0.5, 0.2], [0.78, 0.6]], color: "#2a9d4b" },
  ],
};

function slot(key: "graph" | "picture"): void {
  const host = document.getElementById(`slot-${key}`)!;
  const small = document.getElementById(`small-${key}`)!;
  host.innerHTML = key === "graph" ? GRAPH : PICTURE;
  small.innerHTML = host.innerHTML;
  let shapes: readonly Shape[] = initial[key]!;
  const redraw = () => {
    drawShapes(host, shapes);
    drawShapes(small, shapes);
    document.getElementById("out")!.dataset[key] = JSON.stringify(shapes);
  };
  const pencil = document.createElement("button");
  pencil.className = "pencil";
  pencil.title = "Draw";
  pencil.setAttribute("aria-label", "Draw");
  pencil.innerHTML = PENCIL;
  pencil.addEventListener("click", () => {
    host.classList.add("editing");
    openAnnotator(host, shapes, {
      save(next) { shapes = next; host.classList.remove("editing"); redraw(); },
      cancel() { host.classList.remove("editing"); },
    });
  });
  host.appendChild(pencil);
  redraw();
}
slot("graph");
slot("picture");
// ?open=graph|picture opens that slot's annotator on load (for a headless picture of the tool strip).
const openKey = new URLSearchParams(location.search).get("open");
if (openKey) document.querySelector<HTMLButtonElement>(`#slot-${openKey} .pencil`)?.click();
