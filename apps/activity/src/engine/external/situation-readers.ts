// Plan 019, unit G2d (docs/completion/019-G2d.md, task 2): which reader drives a curriculum face's situations rows on
// a page whose rows are not flood's (flood's rows keep flood's own stack: flood-situations-source.ts; an engine's rows
// keep wildfire-situations.ts). Decided by the face's `situations.rows` member (the very array), never by the
// simulation's key: a face whose rows have no reader here has no page mount, and features/engine.ts refuses its
// situations=1 with the reason it had before G2d. A new face's rows enter by one row in READERS and a reader of the
// shape engine/external/rows-situations.ts `SituationsReader` gives.
import { LAB_SITUATION_ROWS } from "../../curricula/geo-flood-678/situations";
import { createLabSituationsReader } from "./lab-situations-reader";
import type { SituationsReader } from "./rows-situations";

const READERS: readonly { readonly rows: readonly unknown[]; create(): SituationsReader }[] = [
  // Plan 016 L8's rows for the guided Lab pages (PROPOSED; the Lab face's `drafts` holds "situations").
  { rows: LAB_SITUATION_ROWS, create: () => createLabSituationsReader(LAB_SITUATION_ROWS) },
];

export function situationsReaderFor(rows: unknown): SituationsReader | null {
  return READERS.find((r) => r.rows === rows)?.create() ?? null;
}
