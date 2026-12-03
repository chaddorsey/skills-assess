import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryContent, saveItem } from "./content";
import { exportJsonl, exportWithContent, parseExport, parseJsonl } from "./export";
import { createRecord } from "./record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "./saved";
import type { EvidenceStore } from "./store";
import type { EvidenceEntry } from "@hazbot/contracts";

// Plan 005, unit V1 (K14): the export's content lines, and reading them back.

const FIX = new URL("../../../../fixtures/wildfire-model/", import.meta.url);

function persisted(): EvidenceStore {
  const xs: EvidenceEntry[] = [];
  return { persisted: true, load: () => [], append: (e) => void xs.push(e) };
}

async function sessionWithSaves() {
  let clock = 0;
  const record = createRecord({ store: persisted(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("a2p3");
  const content = createMemoryContent();
  const start = record.appendStreamEvent({ name: "SimulationStarted", data: { zones: [] }, at: 0 })!;
  const stop = record.appendStreamEvent({ name: "SimulationStopped", data: {}, at: 0 })!;
  const moment = itemOf(record.entries(), start.seq, stop.seq)!;
  await saveItem(record, content, { kind: "saved", ...moment, reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }, { picture: "data:image/jpeg;base64,/9j/AAAA" });
  record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: 0 });
  record.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself", outcome: { burned: 3 } }, at: 0 });
  const run = itemOf(record.entries(), start.seq)!;
  await saveItem(record, content, { kind: "saved", ...run, reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }, { picture: "data:image/jpeg;base64,/9j/BBBB", state: { version: 1, burned: [0, 1] } });
  const v1 = record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "Wind", because: "", frame: null, evidence: [], ideaSource: "student" });
  record.append({ kind: "attachment", op: "attach", item: run.item, stance: "supports", thinkingSeq: v1.seq });
  record.append({ kind: "unsaved", item: moment.item });
  return { entries: record.entries(), pieces: await content.list() };
}

describe("export and parse (K14)", () => {
  it("export then parse gives the same entries and the same content pieces", async () => {
    const { entries, pieces } = await sessionWithSaves();
    expect(pieces).toHaveLength(3);
    const text = exportWithContent(entries, pieces);
    const lines = text.split("\n").filter((l) => l !== "");
    expect(lines).toHaveLength(entries.length + 3);
    // Each content line begins with its `content` key, after every entry.
    for (const l of lines.slice(entries.length)) expect(l.startsWith('{"content":')).toBe(true);
    const back = parseExport(text);
    expect(back.entries).toEqual(entries);
    expect(back.content).toEqual(pieces);
    // Exported again: the same bytes.
    expect(exportWithContent(back.entries, back.content)).toBe(text);
    // The entries alone, as every reader before this plan read them.
    expect(parseJsonl(text)).toEqual(entries);
  });

  it("a record exported before this unit parses unchanged, and with no content is exactly exportJsonl", () => {
    for (const name of ["evidence-two-runs.jsonl", "evidence-statement.jsonl"]) {
      const text = readFileSync(new URL(name, FIX), "utf8");
      const parsed = parseExport(text);
      expect(parsed.content).toEqual([]);
      expect(parsed.entries).toEqual(parseJsonl(text));
      expect(exportWithContent(parsed.entries, [])).toBe(text);
      expect(exportJsonl(parsed.entries)).toBe(text);
    }
  });

  it("refuses a malformed content line or a saved-run entry that does not link, naming the line", async () => {
    const { entries } = await sessionWithSaves();
    const base = exportJsonl(entries);
    expect(() => parseExport(base + '{"content":"run:s1:3","piece":"movie","value":1}\n')).toThrow(`line ${entries.length + 1}: content line refused: piece is not a content piece`);
    expect(() => parseExport(base + '{"content":"run:s1:3","piece":"picture"}\n')).toThrow(/value is missing/);
    const unlinked = entries.filter((e) => e.kind !== "saved");
    expect(() => parseExport(exportJsonl(unlinked))).toThrow(/attachment entry refused: item run:s1:3 was never saved/);
  });
});
