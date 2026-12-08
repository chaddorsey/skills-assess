// @vitest-environment jsdom
// Plan 019, unit G2b (docs/completion/019-G2b.md, fault 2): R2's "warming" card's event trigger reads the key the
// current wildfire build logs on a drought change, ZoneUpdated {zone, moisture: <label>} (measured: the build's
// DroughtSelector onChangeCommitted, and e2e/g2b-drought-key.spec.ts in a browser). `droughtLevel` (an older capture's
// key) is read too. Synthetic records through the app's own record.
import type { StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { WILDFIRE_RESOURCES } from "../curricula/wildfire-830/resources";
import { resourcesDue } from "./resources";

function wildfireRecord(page: string) {
  let t = 1796095000000;
  const record = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => (t += 1000), sessionId: "g2b", runLifecycle: wildfireRunLifecycle });
  record.setRung(page);
  const ev = (name: string, data: unknown) => record.appendStreamEvent({ name, data, at: t } as StreamEvent);
  const due = () => resourcesDue(record.entries(), page, WILDFIRE_RESOURCES, { lifecycle: wildfireRunLifecycle }).due.map((d) => d.offer);
  return { ev, due };
}

describe("G2b: the warming card's drought trigger", () => {
  it("ZoneUpdated with moisture Severe Drought (the current build's key) brings the warming card; a milder level does not", () => {
    const w = wildfireRecord("a2p4");
    w.ev("ZoneUpdated", { zone: 1, moisture: "Medium Drought" });
    expect(w.due()).toEqual([]);
    w.ev("ZoneUpdated", { zone: 1, moisture: "Severe Drought" });
    expect(w.due()).toEqual(["warming"]);
  });

  it("an older capture's droughtLevel key still brings it", () => {
    const w = wildfireRecord("a2p4");
    w.ev("ZoneUpdated", { zone: 0, droughtLevel: "Severe Drought" });
    expect(w.due()).toEqual(["warming"]);
  });

  it("a drought level inside SimulationStarted's zones is not a ZoneUpdated and brings nothing", () => {
    const w = wildfireRecord("a2p4");
    w.ev("SimulationStarted", { zones: [{ droughtLevel: "Severe Drought" }] });
    expect(w.due()).not.toContain("warming");
  });
});
