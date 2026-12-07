// @vitest-environment jsdom
// Plan 016, unit L0: the Lab water model's adapter, its two pages, and its
// shell's pure part (`shell/core.js`): the definitions it reads, and the
// payloads it logs, against Lab's code and B4's logged vocabulary.
// jsdom: `features/actions.ts` imports `@hazbot/sim-host`, which reads
// `window` when it is imported.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LAB_ANCHORS, LAB_EVENTS, LAB_INTERACTIVES, LAB_KEY, LAB_PAGE_IDS } from "@hazbot/contracts";
import { SIM_KEYS, simByKey } from "../index";
import { resolveFrame, simUrl } from "../../sim-frame";
import { capabilityRefusals, surfaceTables } from "../../features/actions";
import { labAdapter, labQuery, LAB_PAGES } from "./adapter";
import {
  FOLLOW_TEXT_OFF,
  INTERACTIVES,
  SET_ORDER,
  alignSlider,
  buttonPayload,
  localModelUrl,
  propertiesPayload,
  pulldownPayload,
  readInteractive,
  sliderPayload,
} from "./shell/core.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../../../..");
const SEQ678 = JSON.parse(readFileSync(path.join(ROOT, "docs/sims/flooding-model/inputs/concord-sequence-678.json"), "utf8"));
const definition = (name: string): unknown => JSON.parse(readFileSync(path.join(ROOT, "docs/sims/lab/inputs/interactives", `${name}.json`), "utf8"));
const LOCK = JSON.parse(readFileSync(path.join(ROOT, "upstream.lock.json"), "utf8")) as Record<string, { url: string; commit: string }>;

// Every embed in the saved sequence, with its URL, wherever it sits.
function embeds(node: unknown, out: { ref: string; url: string }[] = []): { ref: string; url: string }[] {
  if (Array.isArray(node)) for (const n of node) embeds(n, out);
  else if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    if (typeof o.url === "string" && typeof o.ref_id === "string") out.push({ ref: o.ref_id, url: o.url });
    for (const v of Object.values(o)) embeds(v, out);
  }
  return out;
}

describe("the Lab water model adapter", () => {
  it("is registered under its key, last, and its key is a lock entry pinning agentscript-models", () => {
    expect(LAB_KEY).toBe("lab");
    expect(SIM_KEYS.at(-1)).toBe("lab");
    expect(simByKey("lab")).toEqual({ ok: true, key: "lab", adapter: labAdapter });
    expect(LOCK.lab!.url).toBe("https://github.com/concord-consortium/agentscript-models.git");
  });

  it("has the two pages of sequence 678 that embed the Lab model, each loading the interactive its embed names", () => {
    expect(LAB_PAGES.map((p) => p.id)).toEqual([...LAB_PAGE_IDS]);
    const all = embeds(SEQ678);
    for (const page of LAB_PAGES) {
      const found = all.filter((e) => e.ref === `${page.embedRef}-MwInteractive`);
      expect(found.length, page.id).toBeGreaterThanOrEqual(1);
      for (const e of found) expect(e.url.endsWith(`embeddable.html#interactives/water/${page.params.interactive}.json`), page.id).toBe(true);
    }
  });

  it("resolves ?sim=lab&page=a2p5 and a3p2 to the shell with the page's interactive", () => {
    const a = resolveFrame("?sim=lab&page=a2p5", simByKey);
    expect(a.ok && a.params).toBe("interactive=water-table");
    expect(simUrl("interactive=water-table", "lab")).toBe("/sim/lab/index.html?interactive=water-table");
    const b = resolveFrame("?sim=lab&page=a3p2", simByKey);
    expect(b.ok && b.params).toBe("interactive=water-permeability");
    expect(labQuery(LAB_PAGES[0]!)).toBe("interactive=water-table");
    const none = resolveFrame("?sim=lab", simByKey);
    expect(none.ok && none.page.id).toBe("a2p5");
  });

  it("passes the page's start-up table check and refuses what it lacks (empty vocabulary at L0)", () => {
    expect(surfaceTables(labAdapter).ok).toBe(true);
    // Plan 016, unit L1 (6b.3 named edit; was `expect(LAB_ANCHORS).toEqual({})`): the six anchors L1 adds.
    expect(Object.keys(LAB_ANCHORS)).toEqual(["template-pulldown", "rain-slider", "reset", "start-pause", "follow-droplet", "model-view"]);
    // Plan 016, unit L1 (6b.3 named edit; the list was "runLifecycle", "runData", "graphRead", "graphControl",
    // "regions", "highlight", "camera", "predicates", "engine", "scripts"): L1 declares runLifecycle, runData, regions.
    // Plan 016, unit L7 (6b.3 named edit; the list was "graphRead", "graphControl", "highlight", "camera",
    // "predicates", "engine", "scripts"): L7 declares scripts (S10, the two page tours).
    for (const absent of ["graphRead", "graphControl", "highlight", "camera", "predicates", "engine"] as const) {
      expect(labAdapter[absent], absent).toBeUndefined();
    }
    // As Connected Bio: no graph, no highlight, no camera, no predicates.
    expect(Object.keys(capabilityRefusals(labAdapter)).sort()).toEqual(
      ["clearGraphHighlight", "clearHighlight", "closeGraph", "highlight", "highlightGraph", "hold", "openGraph", "restoreView", "setGraphRange", "view"].sort(),
    );
  });
});

describe("the shell's reading of the two interactive definitions", () => {
  it("knows exactly the two interactives the contracts name", () => {
    expect([...INTERACTIVES]).toEqual([...LAB_INTERACTIVES]);
  });

  it("water-table (a2p5): low template, rain 0.5 in 50 steps, the pulldown, reload on template change", () => {
    const d = readInteractive(definition("water-table"));
    expect(d.modelUrl).toBe("water/lab-embeddable.html#greenSoil=true");
    expect(d.initial).toEqual({
      template: "state/low-res/water-table-low.json",
      rainProbability: 0.5,
      evapProbability: 0,
      controls: { wells: false, water: false, draw: false, remove: false },
    });
    expect(d.rain).toMatchObject({ id: "rainSlider", title: "Rain amount", min: 0, max: 1, steps: 50, property: "rainProbability" });
    expect(d.pulldown).toEqual({
      id: "templatePulldown",
      label: "Starting Water Level",
      labelOn: "top",
      property: "template",
      options: [
        { text: "Low", value: "state/low-res/water-table-low.json" },
        { text: "Medium", value: "state/low-res/water-table-medium.json" },
        { text: "High", value: "state/low-res/water-table-high.json" },
      ],
    });
    expect(d.follow).toEqual({ id: "followRainButton", text: FOLLOW_TEXT_OFF, width: "11em" });
    expect(d.rows).toEqual([["templatePulldown", "rainSlider", "playback"], ["followRainButton"]]);
    expect(d.boundProperties).toEqual(["rainProbability", "template"]);
    expect(d.reloadOnTemplateChange).toBe(true);
    expect([d.aspectRatio, d.modelAspectRatio, d.controlButtons]).toEqual([1.6, 2.8, "play_reset"]);
  });

  it("water-permeability (a3p2): the permeability template, no pulldown, one row", () => {
    const d = readInteractive(definition("water-permeability"));
    expect(d.initial.template).toBe("state/low-res/permeability.json");
    expect(d.pulldown).toBeNull();
    expect(d.follow.width).toBe("14em");
    expect(d.rows).toEqual([["rainSlider", "playback", "followRainButton"]]);
    expect(d.boundProperties).toEqual(["rainProbability"]);
    expect(d.reloadOnTemplateChange).toBe(false);
  });

  it("refuses a definition whose scripts differ from the ones it implements", () => {
    const d = definition("water-table") as { models: { onLoad: string[] }[] };
    d.models[0]!.onLoad = [...d.models[0]!.onLoad, "start();"];
    expect(() => readInteractive(d)).toThrow(/unsupported onLoad script/);
    expect(() => localModelUrl("https://example.invalid/x.html")).toThrow(/unsupported model url/);
    expect(() => localModelUrl("//example.invalid/agentscript/../x.html")).toThrow(/unsupported model url/);
    expect(localModelUrl("//example.invalid/agentscript/water/lab-embeddable.html#greenSoil=true")).toBe("water/lab-embeddable.html#greenSoil=true");
  });

  it("sends the model's properties in Lab's order", () => {
    expect([...SET_ORDER]).toEqual(["template", "rainProbability", "evapProbability", "controls"]);
  });
});

describe("the shell's payloads, against B4's logged parameters", () => {
  const table = readInteractive(definition("water-table"));
  const perm = readInteractive(definition("water-permeability"));

  it("StartedModel / StoppedModel / ReloadedModel carry rainProbability, and template on a2p5 only", () => {
    const values = { template: "state/low-res/water-table-high.json", rainProbability: 0.5, evapProbability: 0, controls: {} };
    expect(propertiesPayload(table.boundProperties, values)).toEqual({ rainProbability: 0.5, template: "state/low-res/water-table-high.json" });
    expect(Object.keys(propertiesPayload(table.boundProperties, values))).toEqual(["rainProbability", "template"]);
    expect(propertiesPayload(perm.boundProperties, values)).toEqual({ rainProbability: 0.5 });
  });

  it("SliderChanged has id, property, startVal, minVal, maxVal, endVal, time, and no label", () => {
    const data = sliderPayload(table.rain, { startVal: 0.5, minVal: 0.5, maxVal: 1, endVal: 1, time: 0.7 });
    expect(data).toEqual({ id: "rainSlider", property: "rainProbability", startVal: 0.5, minVal: 0.5, maxVal: 1, endVal: 1, time: 0.7 });
    expect(Object.keys(data)).toEqual(["id", "property", "startVal", "minVal", "maxVal", "endVal", "time"]);
  });

  it("PulldownChanged has id, selected, label, property, value", () => {
    const opt = table.pulldown!.options[2]!;
    expect(pulldownPayload(table.pulldown!, opt)).toEqual({
      id: "templatePulldown",
      selected: "High",
      label: "Starting Water Level",
      property: "template",
      value: "state/low-res/water-table-high.json",
    });
  });

  it("ButtonClicked has id and the label pressed", () => {
    expect(buttonPayload("followRainButton", "Follow water droplet")).toEqual({ id: "followRainButton", label: "Follow water droplet" });
  });

  it("slider values sit on jQuery UI's 0.02 steps, as the logs' values do", () => {
    expect(alignSlider(0.511, 0, 1, 50)).toBe(0.52);
    expect(alignSlider(0.505, 0, 1, 50)).toBe(0.5);
    expect(alignSlider(0.98, 0, 1, 50)).toBe(0.98);
    expect(alignSlider(1.2, 0, 1, 50)).toBe(1);
    expect(alignSlider(-1, 0, 1, 50)).toBe(0);
  });

  it("names only the six events of the contracts", () => {
    expect([...LAB_EVENTS]).toEqual(["StartedModel", "StoppedModel", "ReloadedModel", "SliderChanged", "PulldownChanged", "ButtonClicked"]);
  });
});
