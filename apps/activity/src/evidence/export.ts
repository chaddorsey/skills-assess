import type { EvidenceEntry } from "@hazbot/contracts";
import { upgradeEntry } from "./upgrade";

// One entry per line, trailing newline. An empty record is the empty string.
export function exportJsonl(entries: readonly EvidenceEntry[]): string {
  return entries.map((e) => JSON.stringify(e) + "\n").join("");
}

// Entries written before KE4 are upgraded as they are read (upgrade.ts), so
// parse-then-export of such a file adds the four fields to its stream events.
export function parseJsonl(text: string): EvidenceEntry[] {
  const out: EvidenceEntry[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    out.push(upgradeEntry(JSON.parse(line) as EvidenceEntry));
  }
  return out;
}
