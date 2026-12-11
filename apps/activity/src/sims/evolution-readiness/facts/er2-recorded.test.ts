// Plan 030 ER2: the new readers (./young-places.ts ST-E-019; ./inspect.ts ST-E-013, 016, 017) on a REAL recorded run:
// the record e2e/ea1-evo-arc.spec.ts's ER2-a walk wrote from the browser with HAZBOT_EA1_WRITE=1
// (fixtures/evolution-readiness/er2-a2p7.json). On a2p7 (three-sunlight, intro on): one seed in the middle box; run 1
// grows the scripted young and ends at the model's "Two of the new plants are wilted" message; run 2 (the model's
// restart after Ok) is paused; the information tool on the size-4 young (size 6 if 4 was covered); the carry tool takes
// it to the box where it grows well and one size-5 young to the same box; the information tool on that size-5 young;
// Play, Pause; the information tool on both again; Play, Pause; the size-5 young once more; Play, Pause. Read only: no
// test writes the file.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveErFacts } from "./fold";
import { erArcReading } from "./arc-reader";
import { erInspectPieces, erInspectShown } from "./inspect";
import { erYoungPlacesPiece, erYoungPlacesShown } from "./young-places";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "..", "..");
const es: readonly EvidenceEntry[] = JSON.parse(readFileSync(join(ROOT, "fixtures", "evolution-readiness", "er2-a2p7.json"), "utf8")).entries;
const runs = deriveErFacts(es, "a2p7").runs;
const ev0 = (name: string) => es.filter((e) => e.kind === "student-event" && (e as { name: string }).name === name) as unknown as { data: Record<string, any> }[];
// The young of another size the walk moved (4, or 6 when 4 was covered) and the light of the box it went to.
const OFF: number = ev0("AgentInspected")[0]!.data.properties.size;
const LIGHT = OFF === 4 ? 7 : 5;
const ev = (name: string) => es.filter((e) => e.kind === "student-event" && (e as { name: string }).name === name) as unknown as { seq: number; data: Record<string, any> }[];

describe("plan 030 ER2: the new readers on the browser's recorded a2p7 walk", () => {
  it("the record: two runs (run 1 completed by the model's message, run 2 paused), five inspections with `at`, two carries, places at every reading", () => {
    expect(runs.map((r) => [r.run, r.status, r.closedBy])).toEqual([
      [1, "completed", "model"],
      [2, "paused", "student"],
    ]);
    expect(ev("AgentInspected").map((e) => e.data.properties.size)).toEqual([OFF, 5, OFF, 5, 5]);
    expect(ev("AgentInspected").every((e) => Number.isFinite(e.data.at?.x) && Number.isFinite(e.data.at?.y))).toBe(true);
    expect(ev("AgentCarried")).toHaveLength(2);
    expect([...ev("ModelStarted"), ...ev("ModelStopped")].every((e) => Array.isArray(e.data.state?.places?.cells))).toBe(true);
  });

  it("run 1 (the young made in the parent's box) shows none of the four", () => {
    expect(erYoungPlacesShown(es, "a2p7", runs[0]!.startedSeq)).toEqual([]);
    expect(erInspectShown(es, "a2p7", runs[0]!.startedSeq)).toEqual([]);
  });

  it("run 2 shows ST-E-019 (the moved young flowering where size 5 was seen wilting) and ST-E-013, 016, 017 (the same plants looked at twice)", () => {
    const run2 = runs[1]!.startedSeq;
    const piece = erYoungPlacesPiece(es, "a2p7", run2);
    expect(piece?.detail).toEqual([expect.stringMatching(/^parent size 5 /), expect.stringMatching(new RegExp(`^size 5 wilting at light ${LIGHT} `)), expect.stringMatching(new RegExp(`^size ${OFF} flowering at light ${LIGHT} `))]);
    expect(erInspectShown(es, "a2p7", run2)).toEqual(["ST-E-013", "ST-E-016", "ST-E-017"]);
    const pieces = erInspectPieces(es, "a2p7", run2);
    expect(pieces.find((p) => p.claim === "ST-E-013")!.detail[0]).toMatch(new RegExp(`^root size 5 at #\\d+ \\(light 6\\) and at #\\d+ \\(light ${LIGHT}\\)`));
    expect(pieces.find((p) => p.claim === "ST-E-016")!.detail[0]).toMatch(/^leaf size 5, wilted/);
    const shown = erArcReading(es, "a2p7", run2).shown;
    for (const id of ["ST-E-013", "ST-E-016", "ST-E-017", "ST-E-019"]) expect(shown.has(id)).toBe(true);
  });
});
