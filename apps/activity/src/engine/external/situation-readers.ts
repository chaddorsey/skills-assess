// Plan 019, unit G2d (docs/completion/019-G2d.md, task 2): which reader drives a curriculum face's situations rows on
// a page whose rows are not flood's (flood's rows keep flood's own stack: flood-situations-source.ts; an engine's rows
// keep wildfire-situations.ts). Decided by the face's `situations.rows` member (the very array), never by the
// simulation's key: a face whose rows have no reader here has no page mount, and features/engine.ts refuses its
// situations=1 with the reason it had before G2d. A new face's rows enter by one row in READERS and a reader of the
// shape engine/external/rows-situations.ts `SituationsReader` gives.
import { LAB_SITUATION_ROWS } from "../../curricula/geo-flood-678/situations";
import { ER_SITUATION_ROWS } from "../../curricula/evolution-readiness/situations";
import { createErSituationsReader, type ErReaderOptions } from "./er-situations-reader";
import { createLabSituationsReader } from "./lab-situations-reader";
import type { SituationsReader } from "./rows-situations";

// Plan 028, unit SI: `opts` (additive; the Lab's reader ignores it): what the page lets a reader say (the curriculum's
// wording rows as the page may show them) and whether it shows the question band. Absent: as before.
const READERS: readonly { readonly rows: readonly unknown[]; create(opts: ErReaderOptions): SituationsReader }[] = [
  // Plan 016 L8's rows for the guided Lab pages (PROPOSED; the Lab face's `drafts` holds "situations").
  { rows: LAB_SITUATION_ROWS, create: () => createLabSituationsReader(LAB_SITUATION_ROWS) },
  // Plan 023, unit EC9 (one row; was the Lab's row alone): Evolution Readiness's row R-er-card (PROPOSED; the face's
  // `drafts` holds "situations").
  // Plan 028, unit SI: + the nudges (six more rows, same array), and the page's options.
  { rows: ER_SITUATION_ROWS, create: (opts) => createErSituationsReader(ER_SITUATION_ROWS, opts) },
];

export function situationsReaderFor(rows: unknown, opts: ErReaderOptions = {}): SituationsReader | null {
  return READERS.find((r) => r.rows === rows)?.create(opts) ?? null;
}
