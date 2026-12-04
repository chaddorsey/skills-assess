// Plan 011, unit F3: the page-side displays fold (consulted.ts) and the
// reporting extractor's displays loop (reporting/extractor.ts) are two copies
// of one rule. The extractor's loop was NOT moved (docs/completion/011-F3.md):
// this test holds them together instead. On every flood fixture stream (the
// captured ones and F5's synthetic ones) and on synthetic records that include
// an event our own action caused, the consulting events the fold finds are
// exactly the extractor's display items, kind for kind and seq for seq. Levee
// mode is the fold's only kind with no extractor item; the extractor's
// clicked-a-place-on-the-map and placed-or-removed-a-levee are not displays.
// (A test file may import the reporting side; page code may not.)
import { readdirSync, readFileSync } from "node:fs";
import type { EvidenceEntry, StudentEventEntry, StreamEvent } from "@hazbot/contracts";
import type { EvidenceItem } from "@hazbot/reporting";
import { describe, expect, it } from "vitest";
import { createRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { upgradeEntry } from "../../../evidence/upgrade";
import { FACTS_FIXTURE_NAMES, SyntheticStream, floodPageEntries, pageOf, streamOf } from "../facts-fixtures.testkit";
import { floodExtractor } from "../reporting/extractor";
import { floodRecord } from "../reporting/fixtures.testkit";
import { floodRunLifecycle } from "../run-lifecycle";
import { floodConsultedEvents } from "./consulted";

const DIR = new URL("../../../../../../fixtures/flooding-model/", import.meta.url);

type Seen = [kind: string, which: string | null, seq: number];

function fromExtractor(items: readonly EvidenceItem[]): Seen[] {
  const out: Seen[] = [];
  for (const i of items) {
    const seq = i.seqs[i.seqs.length - 1]!;
    const f = (i.facets ?? {}) as Record<string, readonly string[] | undefined>;
    switch (i.descriptor) {
      case "opened-the-graph":
        out.push(["graph-tab", null, seq]);
        break;
      case "opened-a-gauge":
        out.push(["gauge-tab", f.gauge![0]!, seq]);
        break;
      case "moved-the-time-slider":
        out.push(["time-slider", null, seq]);
        break;
      case "paused-a-run-midway":
        out.push(["pause-mid-run", null, seq]);
        break;
      case "opened-the-permeability-layer":
        out.push(["map-layer", "permeability", seq]);
        break;
      case "opened-a-map-layer": {
        const layer = f.layer![0]!;
        if (layer === "places") out.push(["places-layer", null, seq]);
        else if (layer === "points-of-interest") out.push(["points-of-interest-layer", null, seq]);
        else out.push(["map-layer", layer, seq]);
        break;
      }
    }
  }
  return out.sort((a, b) => a[2] - b[2]);
}

function fromFold(entries: readonly EvidenceEntry[], page: string): Seen[] {
  const events = entries.map(upgradeEntry).filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
  return floodConsultedEvents(events)
    .filter((c) => c.kind !== "levee-mode")
    .map((c): Seen => [c.kind, c.which, c.seq]);
}

function withEcho(stream: readonly StreamEvent[], echoAt: readonly number[], page: string): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "agree", runLifecycle: floodRunLifecycle });
  const rung = r.setRung(page);
  stream.forEach((e, i) => {
    if (echoAt.includes(i)) r.expectEcho(e.name, rung.seq, 60_000);
    r.appendStreamEvent(e);
  });
  return [...r.entries()];
}

const CAPTURED_PAGE: Readonly<Record<string, string>> = { "runs-levee-mid-run.jsonl": "a4p5" };

const cases: { name: string; page: string; entries: EvidenceEntry[] }[] = [
  ...readdirSync(DIR)
    .filter((f) => f.endsWith(".jsonl") && !f.startsWith("facts-"))
    .sort()
    .map((f) => {
      const page = CAPTURED_PAGE[f] ?? "a2p1";
      return { name: f, page, entries: floodPageEntries(streamOf(readFileSync(new URL(f, DIR), "utf8")), "agree", page) };
    }),
  ...FACTS_FIXTURE_NAMES.map((n) => ({
    name: n,
    page: pageOf(n),
    entries: floodPageEntries(streamOf(readFileSync(new URL(`${n}.jsonl`, DIR), "utf8")), "agree", pageOf(n)),
  })),
  (() => {
    const s = new SyntheticStream()
      .tab("graph")
      .run()
      .tab("gauge1")
      .tab("gauge1")
      .tab("maps")
      .tab("gauge2")
      .ev("TimeSliderChanged", { day: 3 })
      .start()
      .ev("SimulationStopped", { outcome: {} })
      .ev("MapLayerChanged", { value: "permeability" })
      .ev("MapLayerChanged", { value: "topo" })
      .ev("PlacesLayerShow")
      .ev("POILayerShown")
      .start()
      .end()
      .ev("SimulationStopped", { outcome: {} });
    return { name: "synthetic: every display, by the student", page: "a2p6", entries: floodPageEntries(s.events, "agree", "a2p6") };
  })(),
  (() => {
    const s = new SyntheticStream().run().tab("graph").tab("maps").tab("graph").tab("gauge3").tab("gauge1").ev("TimeSliderChanged", { day: 1 });
    return { name: "synthetic: some displays opened by our own action", page: "a2p6", entries: withEcho(s.events, [3, 6, 8], "a2p6") };
  })(),
];

describe("the page-side displays fold agrees with the extractor's displays loop", () => {
  for (const c of cases) {
    it(c.name, () => {
      const items = floodExtractor.extract(floodRecord(c.entries, "agree", c.page));
      expect(fromFold(c.entries, c.page)).toEqual(fromExtractor(items));
    });
  }

  it("the comparison is not empty: the synthetic records exercise every compared kind, and an echo is excluded by both", () => {
    const every = cases.find((c) => c.name.startsWith("synthetic: every"))!;
    expect(new Set(fromFold(every.entries, every.page).map((s) => s[0]))).toEqual(
      new Set(["graph-tab", "gauge-tab", "time-slider", "pause-mid-run", "map-layer", "places-layer", "points-of-interest-layer"]),
    );
    const echo = cases.find((c) => c.name.startsWith("synthetic: some"))!;
    const hazbot = echo.entries.filter((e) => e.kind === "student-event" && e.actor === "hazbot").map((e) => e.seq);
    expect(hazbot).toHaveLength(3);
    for (const s of fromFold(echo.entries, echo.page)) expect(hazbot).not.toContain(s[2]);
  });
});
