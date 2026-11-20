import type { EvidenceEntry } from "@hazbot/contracts";

// One entry per line, trailing newline. An empty record is the empty string.
export function exportJsonl(entries: readonly EvidenceEntry[]): string {
  return entries.map((e) => JSON.stringify(e) + "\n").join("");
}

export function parseJsonl(text: string): EvidenceEntry[] {
  const out: EvidenceEntry[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    out.push(JSON.parse(line) as EvidenceEntry);
  }
  return out;
}
