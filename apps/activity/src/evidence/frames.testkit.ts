// Test helper (plan 016, unit L3; 6b.3 L3 "Done when"): the SYNTHETIC record `fixtures/claims-map/companion-synthetic.jsonl`,
// written by us, not captured, built through the app's own evidence record (as claims/fixtures.testkit.ts builds its
// two), so its entries have exactly the shape the record writes. frames.test.ts checks the file on disk equals what
// this builds (HAZBOT_WRITE_FIXTURES=1 rewrites it). Imported by tests only. Every value is invented except the Lab
// events, which are the L0 capture `fixtures/lab/log-stream-a2p5.jsonl`, embedded whole and in order.
//
// The story, on the open flood page with the Lab's a2p5 setup as its companion:
//  1. load (session), page `open`; the companion frame `lab` added to the record (addFrame);
//  2. a flood run to its natural end, then Restart;
//  3. the student presses the Lab tab (`ModelShown` {from: flooding-model, to: lab:a2p5}, frame lab);
//  4. the nine Lab events of log-stream-a2p5.jsonl, frame lab (two completed spans);
//  5. back to the town model (`ModelShown` {from: lab:a2p5, to: flooding-model}, no frame);
//  6. a second flood run, interleaved with nothing;
//  7. to the Lab again; a Lab `StartedModel` (a span left open), back to the town model, a flood start (left open);
//  8. the page is reloaded (a second session): flood's open run and the Lab's open span are each abandoned, the
//     Lab's by its own tracker (addFrame at the load), each with no frame field of its own.
import { readFileSync } from "node:fs";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "./record";
import { createMemoryStore } from "./store";
import { modelShownDraft } from "./frames";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { SyntheticStream } from "../sims/flooding-model/facts-fixtures.testkit";

export const ROOT = new URL("../../../../", import.meta.url);
export const COMPANION_FIXTURE = new URL("fixtures/claims-map/companion-synthetic.jsonl", ROOT);
export const LAB_A2P5_STREAM = new URL("fixtures/lab/log-stream-a2p5.jsonl", ROOT);

export const labStream = (): StreamEvent[] =>
  readFileSync(LAB_A2P5_STREAM, "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);

export function companionSynthetic(): readonly EvidenceEntry[] {
  let t = 1796500000000;
  const store = createMemoryStore([], "flooding-model");
  const load = (sessionId: string): EvidenceRecord => {
    const r = createRecord({ store, now: () => ++t, sessionId, runLifecycle: floodRunLifecycle });
    r.addFrame("lab", labRunLifecycle);
    return r;
  };
  let r = load("companion-synthetic-1");
  const flood = (s: SyntheticStream) => {
    for (const e of s.events) r.appendStreamEvent(e);
  };
  r.setRung("open");
  flood(new SyntheticStream().run({ rain: "heavy", storm: 3, water: "high", period: "present" }));
  r.append(modelShownDraft("flooding-model", "lab:a2p5", "lab"));
  for (const e of labStream()) r.appendStreamEvent(e, "lab");
  r.append(modelShownDraft("lab:a2p5", "flooding-model", null));
  flood(new SyntheticStream().run({ rain: "heavy", storm: 3, water: "low", period: "present" }));
  r.append(modelShownDraft("flooding-model", "lab:a2p5", "lab"));
  r.appendStreamEvent(labStream()[0]!, "lab");
  r.append(modelShownDraft("lab:a2p5", "flooding-model", null));
  flood(new SyntheticStream().start({ rain: "medium", storm: 2, water: "medium", period: "present" }));
  // The reload.
  r = load("companion-synthetic-2");
  return r.entries();
}

export const jsonlOf = (entries: readonly EvidenceEntry[]): string => entries.map((e) => JSON.stringify(e) + "\n").join("");
