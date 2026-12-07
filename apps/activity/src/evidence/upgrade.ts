import type { EvidenceEntry } from "@hazbot/contracts";

// Reading records written before the pedagogical engine plan's KE4.
//
// Until then a `student-event` entry was `{seq, at, rung, kind, name, data}`.
// KE4 added `actor`, `causeSeq`, `assistance` and `supportSeq`. Nothing was
// attributed and nothing was supported before KE4, so an entry lacking them
// is read as: the student did it (`actor: "student"`, `causeSeq: null`),
// without help (`assistance: "unaided"`, `supportSeq: null`).
//
// This is applied wherever stored entries are READ — by createRecord over
// what the store loads, and by parseJsonl — so everything downstream may rely
// on the fields being present. Storage is not rewritten: the record is
// append-only, an old entry keeps its old bytes under its key, and the
// storage prefix stays `hazbot.evidence.v1.`. A field that is present is kept
// as it is; an entry needing nothing is returned as the same object.
//
// Unit E7 (plan amendment 19) added `kept` to `thinking` entries; one written
// before it is read as `kept: false` (nothing could be kept before the
// control existed).
//
// Plan 016, unit L3: `frame` on a `student-event` or `saved` entry (evidence/frames.ts) needs no upgrade: absence is
// the page's own simulation, which is what every entry written before L3 records. An upgraded stream event keeps a
// `frame` it has (the spread below), in its place.
export function upgradeEntry(entry: EvidenceEntry): EvidenceEntry {
  if (entry === null || typeof entry !== "object") return entry;
  if (entry.kind === "thinking") {
    return (entry as { kept?: boolean }).kept === undefined ? { ...entry, kept: false } : entry;
  }
  if (entry.kind !== "student-event") return entry;
  const e = entry as Partial<typeof entry> & typeof entry;
  if (e.actor !== undefined && e.causeSeq !== undefined && e.assistance !== undefined && e.supportSeq !== undefined) {
    return entry;
  }
  return {
    ...entry,
    actor: e.actor ?? "student",
    causeSeq: e.causeSeq ?? null,
    assistance: e.assistance ?? "unaided",
    supportSeq: e.supportSeq ?? null,
  };
}
