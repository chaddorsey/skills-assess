// Plan 025, unit RD1 (round 6, SBR-dash; docs/completion/025-RD1.md): the record behind the committed fixture
// fixtures/storyboard/flood-a2p1-storyboard.jsonl, built through the app's own record (`createRecord`) and the
// storyboard's one writer (storyboard/journal.ts `createJournaledStore`), with a counter for a clock and fixed ids, so
// that it is the same on every run. storyboard.test.ts checks the committed file is exactly what this writes.
//
// On flood a2p1, one session: two completed runs, both saved; a claim citing run 1; then a storyboard of two pages:
//  - page-1 "What I found": a statement, the claim card (run 1 checked, so its run card beside it), a run card for
//    run 2 (from the drawer), an artifact card of run 1 (graph and peak picture) with a drawing and a callout, and an
//    artifact card made from a replay moment of run 2 (hour 6);
//  - page-2 "Why": a statement.
import type { EvidenceEntry } from "@hazbot/contracts";
import { planNewClaim } from "../../evidence/claims";
import { exportJsonl } from "../../evidence/export";
import { createRecord } from "../../evidence/record";
import { NOT_REPRODUCIBLE_BEFORE_REPLAY, itemOf } from "../../evidence/saved";
import { createMemoryStore } from "../../evidence/store";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { createJournaledStore } from "../../storyboard/journal";
import { addDrawerItem, insertAfter, insertBlock, renamePage, selectPage, storyboardKey, updateBlock } from "../../storyboard/store";
import type { ArtifactBlock, ClaimBlock, Storyboard } from "../../storyboard/types";

export const STORYBOARD_FIXTURE = "storyboard/flood-a2p1-storyboard.jsonl";
export const STORYBOARD_FIXTURE_CURRICULUM = "geo-flood-678";
export const STORYBOARD_FIXTURE_SESSION = "synthetic-rd1";

const START = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] };

export function storyboardFixtureRecord(): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: STORYBOARD_FIXTURE_SESSION, runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
  const run = (): number => {
    const started = r.appendStreamEvent({ name: "SimulationStarted", data: START, at: 0 });
    r.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: 0 });
    r.appendStreamEvent({ name: "SimulationRestarted", data: {}, at: 0 });
    return (started as EvidenceEntry).seq;
  };
  const save = (startedSeq: number): string => {
    const id = itemOf(r.entries(), startedSeq)!;
    r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY });
    return id.item;
  };
  const run1 = save(run());
  const run2 = save(run());
  r.append(planNewClaim(r.entries(), { text: "Heavy rain makes a bigger flood.", evidence: [{ kind: "run", run: 1 }] })!);

  // The storyboard, through the one writer. The working copy starts as a one-page document with a fixed id (a fresh
  // document's ids are random), so the record's `create` is the same on every run.
  const map = new Map<string, string>();
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
  const start: Storyboard = { version: 1, pages: [{ id: "page-1", title: "", blocks: [] }], active: "page-1", drawer: [] };
  storage.setItem(storyboardKey(STORYBOARD_FIXTURE_CURRICULUM), JSON.stringify(start));
  const store = createJournaledStore({ curriculum: STORYBOARD_FIXTURE_CURRICULUM, record: r, storage, schedule: () => 1, cancel: () => undefined });
  const edit = (f: (d: Storyboard) => Storyboard): void => {
    store.set(f(store.get()));
    store.flush();
  };
  edit((d) => addDrawerItem(d, { kind: "run", ref: run2 }));
  edit((d) => addDrawerItem(d, { kind: "claim", ref: "claim-1" }));
  edit((d) => renamePage(d, "page-1", "What I found"));
  edit((d) => insertBlock(d, "page-1", 0, { id: "text-1", kind: "text", text: "" }));
  edit((d) => updateBlock(d, { id: "text-1", kind: "text", text: "Heavy rain floods the town faster." }));
  const claim: ClaimBlock = { id: "claim-card-1", kind: "claim", claim: "claim-1", expanded: false, runs: [] };
  edit((d) => insertBlock(d, "page-1", 1, claim));
  edit((d) => updateBlock(d, { ...claim, expanded: true, runs: [run1] }));
  edit((d) => insertAfter(d, "claim-card-1", [{ id: `claim-card-1:run:${run1}`, kind: "run", item: run1 }]));
  edit((d) => insertBlock(d, "page-1", 3, { id: "run-card-1", kind: "run", item: run2 }));
  const art: ArtifactBlock = { id: "art-1", kind: "artifact", item: run1, views: ["graph:area", "picture:peak"], flipped: false, annotations: [[], []], drawings: {} };
  edit((d) => insertAfter(d, "run-card-1", [art]));
  edit((d) =>
    updateBlock(d, {
      ...art,
      drawings: {
        "graph:area": [
          { id: "s1", tool: "pen", points: [[0.1, 0.8], [0.3, 0.5], [0.5, 0.2]], color: "#d33a2c" },
          { id: "s2", tool: "callout", points: [[0.5, 0.2], [0.6, 0.1]], color: "#2c6fd3", text: "the peak" },
        ],
      },
    }),
  );
  const moment: ArtifactBlock = { id: "art-2", kind: "artifact", item: run2, views: ["picture:moment:6", "graph:area"], flipped: false, annotations: [[], []], drawings: {}, moment: 6 };
  edit((d) => insertAfter(d, "art-1", [moment]));
  edit((d) => ({ ...d, pages: [...d.pages, { id: "page-2", title: "", blocks: [] }], active: "page-2" }));
  edit((d) => renamePage(d, "page-2", "Why"));
  edit((d) => insertBlock(d, "page-2", 0, { id: "text-2", kind: "text", text: "The river cannot hold it." }));
  edit((d) => selectPage(d, "page-1"));
  return [...r.entries()];
}

export const storyboardFixtureJsonl = (): string => exportJsonl(storyboardFixtureRecord());
