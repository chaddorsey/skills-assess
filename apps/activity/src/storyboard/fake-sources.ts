// Plan 025, unit SB-B: a fake `StorySources` for the cards' tests and the static test page
// (storyboard-cards-test.html). Not used by the activity. Two claims (one citing two runs), three runs with the six
// views of flood's face (four graphs, the pictures at the peak and at the end), one run that cannot be replayed.

import type { ClaimSource, RunSource, RunView, StorySources } from "./types";

const SVG = "http://www.w3.org/2000/svg";
const STEPS = 72;

// A simple graph filling its host: a soft grid, a baseline and a rising-then-falling curve.
function graphView(id: string, label: string, peak: number, color: string): RunView {
  return {
    id,
    label,
    render(host, at) {
      const doc = host.ownerDocument;
      const svg = doc.createElementNS(SVG, "svg");
      svg.setAttribute("viewBox", "0 0 160 120");
      svg.setAttribute("preserveAspectRatio", "none");
      if (at !== undefined && at !== null) svg.setAttribute("data-at", String(at));
      svg.setAttribute("data-fake", id);
      svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;background:#fff";
      let d = "";
      for (let x = 0; x <= 150; x += 5) {
        const t = x / 150;
        const y = 108 - peak * 92 * Math.exp(-Math.pow((t - 0.42) / 0.2, 2));
        d += `${x === 0 ? "M" : "L"}${(x + 6).toFixed(1)},${y.toFixed(1)}`;
      }
      const grid = [30, 60, 90].map((y) => `<line x1="6" x2="156" y1="${y}" y2="${y}" stroke="rgba(90,81,71,0.16)" vector-effect="non-scaling-stroke"/>`).join("");
      svg.innerHTML = `${grid}<line x1="6" x2="156" y1="108" y2="108" stroke="#5a5147" vector-effect="non-scaling-stroke"/><line x1="6" x2="6" y1="8" y2="108" stroke="#5a5147" vector-effect="non-scaling-stroke"/><path d="${d} L156,108 L6,108 Z" fill="${color}" fill-opacity="0.12"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
      if (at !== undefined && at !== null) {
        const x = (6 + (150 * Math.min(STEPS, Math.max(0, at))) / STEPS).toFixed(1);
        svg.innerHTML += `<line class="fake-at" x1="${x}" x2="${x}" y1="6" y2="108" stroke="#c48a16" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>`;
      }
      host.append(svg);
    },
  };
}

// A coloured placeholder picture (a map: land, a river, flooded ground).
function pictureView(id: string, label: string, flood: number): RunView {
  return {
    id,
    label,
    render(host) {
      const doc = host.ownerDocument;
      const svg = doc.createElementNS(SVG, "svg");
      svg.setAttribute("viewBox", "0 0 160 120");
      svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
      svg.setAttribute("data-fake", id);
      svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      const r = 10 + flood * 34;
      svg.innerHTML = `<rect width="160" height="120" fill="#cfdcb4"/><path d="M0,30 C40,20 60,60 90,58 S140,90 160,84" fill="none" stroke="#7fa6c9" stroke-width="9"/><ellipse cx="88" cy="62" rx="${r * 1.6}" ry="${r}" fill="#5b8fc4" fill-opacity="0.55"/><rect x="20" y="78" width="14" height="10" fill="#b49a7c"/><rect x="118" y="20" width="12" height="9" fill="#b49a7c"/><rect x="40" y="16" width="10" height="8" fill="#b49a7c"/>`;
      host.append(svg);
    },
  };
}

function runOf(n: number, peak: number, canReplay: boolean, rain: string, soil: string): RunSource {
  return {
    item: `item-${n}`,
    label: `Run ${n}, Activity 5, page 5`,
    chips: [
      { id: "rain", text: `Rain: ${rain}` },
      { id: "soil", text: `Soil: ${soil}` },
      { id: "levee", text: n === 2 ? "Levee: on" : "Levee: off" },
    ],
    stats: [
      { label: "Flooded area at its peak", value: `${Math.round(peak * 38)} km² at day ${3 + n}` },
      { label: "Gauge 1 at its peak", value: `${(peak * 6.2).toFixed(1)} m at day ${2 + n}` },
      { label: "Gauge 2 at its peak", value: `${(peak * 4.8).toFixed(1)} m at day ${3 + n}` },
      { label: "Gauge 3 at its peak", value: `${(peak * 3.1).toFixed(1)} m at day ${4 + n}` },
    ],
    views: [
      graphView("graph:area", "Flooded area", peak, "#2f7fd1"),
      graphView("graph:gauge1", "Gauge 1", peak * 0.9, "#c0632b"),
      graphView("graph:gauge2", "Gauge 2", peak * 0.7, "#7a5bb5"),
      graphView("graph:gauge3", "Gauge 3", peak * 0.5, "#3f8f5a"),
      pictureView("picture:peak", "Map at the peak", peak),
      pictureView("picture:end", "Map at the end", peak * 0.3),
    ],
    canReplay,
    timeline: { steps: STEPS, unit: "hour" },
  };
}

export interface FakeSources extends StorySources {
  readonly replayed: string[];
}

export function fakeSources(): FakeSources {
  const runs: RunSource[] = [runOf(1, 0.9, true, "heavy", "clay"), runOf(2, 0.55, true, "heavy", "sand"), runOf(3, 0.3, false, "light", "sand")];
  const claims: ClaimSource[] = [
    {
      ref: "claim-a",
      text: "When the soil is clay, the same heavy rain floods much more of the town, because the water cannot soak into the ground and runs straight into the river.",
      state: "claim",
      runs: ["item-1", "item-2"],
      where: "Activity 5, page 5",
    },
    { ref: "claim-b", text: "A levee might keep the houses dry.", state: "think", runs: [], where: "Activity 4, page 2" },
  ];
  const replayed: string[] = [];
  return {
    replayed,
    claims: () => claims,
    claim: (ref) => claims.find((c) => c.ref === ref) ?? null,
    runs: () => runs,
    run: (item) => runs.find((r) => r.item === item) ?? null,
    replay: (item) => {
      replayed.push(item);
    },
    subscribe: () => () => {},
  };
}
