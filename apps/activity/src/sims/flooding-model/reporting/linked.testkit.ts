// Plan 019, unit G2c: records for the linked-piece descriptor (extractor-linked.test.ts, extractor.test.ts):
// fixtures/claims-map/companion-synthetic.jsonl (26 entries, page `open`) with entries appended, as
// claims/linked.test.ts builds them, and the source a report would use (plan 016's fold over the flood page with
// the Lab beside it).
import { readFileSync } from "node:fs";
import type { EvidenceEntry } from "@hazbot/contracts";
import { linkedPieces } from "../../../claims/linked";
import { FLOOD_LAB_LINKS } from "../../../curricula/geo-flood-678/lab";
import { parseJsonl } from "../../../evidence/export";
import { COMPANION_FIXTURE } from "../../../evidence/frames.testkit";
import { linkedPieceRows, type LinkedSource } from "./extractor";

export const SID = "companion-synthetic-1";
export const fixture = (): EvidenceEntry[] => [...parseJsonl(readFileSync(COMPANION_FIXTURE, "utf8"))];
const stamp = { assistance: "unaided", supportSeq: null } as const;
export function extend(base: EvidenceEntry[], drafts: readonly Record<string, unknown>[]): EvidenceEntry[] {
  const out = [...base];
  for (const d of drafts) out.push({ seq: out.length + 1, at: 1796500001000 + out.length, rung: "open", ...d } as unknown as EvidenceEntry);
  return out;
}
export const savedRun = (item: string, startedSeq: number, page: string, frame?: string) => ({
  kind: "saved", item, itemKind: "run", sessionId: SID, startedSeq, pausedSeq: null, page, pieces: [], reproducible: false, reason: "test", ...stamp, ...(frame ? { frame } : {}),
});
export const think = (text: string) => ({ kind: "thinking", box: "think", version: 1, previousSeq: null, text, because: "", frame: null, evidence: [], ideaSource: "own", kept: false, ...stamp });
export const attach = (item: string, thinkingSeq: number) => ({ kind: "attachment", op: "attach", item, stance: "supports", thinkingSeq, ...stamp });

export const LINKED: LinkedSource = (e) => linkedPieceRows(e, linkedPieces(e, FLOOD_LAB_LINKS));
// Entries 27 to 31: a Lab span from a2p5 (27), a flood run (28), an idea (29), both attached (30, 31).
export const both = (): EvidenceEntry[] =>
  extend(fixture(), [savedRun("lab-span-1", 7, "a2p5", "lab"), savedRun("flood-run-1", 3, "open"), think("full ground makes the town flood"), attach("lab-span-1", 29), attach("flood-run-1", 29)]);
// Lab only: an idea carrying a Lab item and no flood item.
export const labOnly = (): EvidenceEntry[] => extend(fixture(), [savedRun("lab-span-1", 7, "a2p5", "lab"), think("water soaks in"), attach("lab-span-1", 28)]);
// Flood only: an idea carrying a flood run and no Lab item.
export const floodOnly = (): EvidenceEntry[] => extend(fixture(), [savedRun("flood-run-1", 3, "open"), think("the town flooded"), attach("flood-run-1", 28)]);
