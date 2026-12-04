// Test helper (plan 012, units G6 and G7): the records the claim and
// experience folds are checked on, each read from a committed fixture.
//  - wildfire: the eight engine fixtures (fixtures/wildfire-model/engine/*.jsonl,
//    all on a2p3), the statement fixture (fixtures/wildfire-model/evidence-statement.jsonl,
//    a2p5) and this unit's synthetic record (fixtures/claims-map/claims-wildfire-synthetic.jsonl);
//  - flood: the six plan 011 facts fixtures (fixtures/flooding-model/facts-*.jsonl,
//    streams replayed through the app's record on the page their name gives),
//    the captured a1p7 record with its measured series (the only record with
//    time courses), and this unit's synthetic record (fixtures/claims-map/claims-flood-synthetic.jsonl).
// Imported by tests only. Nothing here changes a fixture; it reads them.
import { readdirSync, readFileSync } from "node:fs";
import type { ClaimMapSim, EvidenceEntry } from "@hazbot/contracts";
import { parseJsonl } from "../evidence/export";
import { CAPTURED_FIXTURE, floodPageEntries, floodPageEntriesWithSeries, pageOf, seriesThroughTheReader, streamOf } from "../sims/flooding-model/facts-fixtures.testkit";

export const ROOT = new URL("../../../../", import.meta.url);
export const CLAIMS_DIR = new URL("fixtures/claims-map/", ROOT);
const WILDFIRE_ENGINE = new URL("fixtures/wildfire-model/engine/", ROOT);
const WILDFIRE = new URL("fixtures/wildfire-model/", ROOT);
const FLOOD = new URL("fixtures/flooding-model/", ROOT);

export interface LoadedFixture {
  readonly name: string;
  readonly sim: ClaimMapSim;
  readonly entries: () => EvidenceEntry[];
}

const read = (u: URL) => readFileSync(u, "utf8");

export function loadedFixtures(): LoadedFixture[] {
  const out: LoadedFixture[] = [];
  for (const f of readdirSync(WILDFIRE_ENGINE).filter((x) => x.endsWith(".jsonl")).sort()) {
    out.push({ name: `wildfire-engine-${f.replace(/\.jsonl$/, "")}`, sim: "wildfire-model", entries: () => parseJsonl(read(new URL(f, WILDFIRE_ENGINE))) });
  }
  out.push({ name: "wildfire-evidence-statement", sim: "wildfire-model", entries: () => parseJsonl(read(new URL("evidence-statement.jsonl", WILDFIRE))) });
  out.push({ name: "claims-wildfire-synthetic", sim: "wildfire-model", entries: () => parseJsonl(read(new URL("claims-wildfire-synthetic.jsonl", CLAIMS_DIR))) });
  for (const f of readdirSync(FLOOD).filter((x) => /^facts-.*\.jsonl$/.test(x)).sort()) {
    const name = f.replace(/\.jsonl$/, "");
    out.push({ name: `flood-${name}`, sim: "flooding-model", entries: () => floodPageEntries(streamOf(read(new URL(f, FLOOD))), `fixture-flood-${f}`, pageOf(name)) });
  }
  out.push({
    name: `flood-${CAPTURED_FIXTURE}-with-series`,
    sim: "flooding-model",
    entries: () => {
      const measured = [1, 2].map((n) => JSON.parse(read(new URL(`${CAPTURED_FIXTURE}.run${n}-series.json`, FLOOD))));
      return floodPageEntriesWithSeries(streamOf(read(new URL(`${CAPTURED_FIXTURE}.jsonl`, FLOOD))), "claims-with-series", "a1p7", measured.map((m) => seriesThroughTheReader(m)));
    },
  });
  out.push({ name: "claims-flood-synthetic", sim: "flooding-model", entries: () => parseJsonl(read(new URL("claims-flood-synthetic.jsonl", CLAIMS_DIR))) });
  return out;
}
