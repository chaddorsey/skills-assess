// Plan 030 WA (docs/completion/030-WA.md; the owner's round-10 answer R10-wf-arc = here, "Build it in this session now";
// docs/pedagogy/review/answers-2026-12-14-intro-round-10/responses.json, rows as seen in
// docs/pedagogy/review/intro-round-10-2026-12-12/extra-sections.json): wildfire's PORT into the arc's shared rules
// (evidence/arc-close.ts ArcRunReading), as Evolution Readiness's (sims/evolution-readiness/facts/arc-reader.ts) and the
// Lab's (sims/lab/facts/arc-reader.ts): for ONE closed run of a wildfire page, the statements it SHOWED, and for a
// statement whether wildfire can tell at all whether a run of the page showed it. Pure: the record in, sets out; no
// clock, no frame, no wording. Wired by sims/intro-ports.ts (`arcReader`) and read on the engine's page by
// engine/external/engine-arc.ts, only with intro on.
//
// WHICH READERS (each already built and tested; nothing here changes them):
//  - ./claims.ts (plan 030 WR): the one-run claim readers of eleven approved statements (ST-W-001 drought; ST-W-003, 008,
//    011, 012, 013, 014, 015, 020 the spark's place; ST-W-016, 018 vegetation), read at the run's close;
//  - ./intro-statements.ts (plan 030 WR2/WP): the approved intro-only statements (WILDFIRE_INTRO_IDS, from the generated table; no
//    hold), read the same way;
//  - ./wind.ts (plan 030 WR2/WP; the owner's WR2-wind-speeds = any-two, WP-wind-direction = as-built): ST-W-006, a TWO-RUN
//    reader. The closing run is paired with every EARLIER run of the same page; the closing run showed ST-W-006 when one
//    such pair supports it (the faster run burned more in every lit zone by the last hour both report). This is the
//    reading the R10-wf-arc row's context names ("the readers now exist, including the two-run wind reader for a2p4");
//    row WA-wind-pair of docs/completion/030-WA-rows.json asks the owner to confirm it for the adapt point.
// "Showed" is the intro port's sense (A5.3): a true statement supported, a false one discounted.
//
// canTell(id) on a page (as Evolution Readiness's and the Lab's ports read it; the owner's EA-author-cantell = keep):
//  - an approved intro-only statement (WILDFIRE_INTRO_IDS): true (its reader has no hold, so it reads a run of any page);
//  - a statement with no claim record in WILDFIRE_CLAIM_MAP (ST-W-002, 004, 005, 009: no G3 reveal): false (cannot tell);
//  - the page is not among the statement's reveal pages (its own `availableOn` with offers "all"; a "see-counterpart"
//    reveal is read through its counterpart's; "cannot-show" has none): true (by the reveal, a run there does not show
//    it, so "not shown" is a reading, not a guess);
//  - the page is among them and a reader above reads the statement: true; otherwise false.
// "Cannot tell" never counts as "not shown" (evidence/arc-close.ts authorAtRunClose).
import { WILDFIRE_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import type { ArcRunReading } from "../../../evidence/arc-close";
import { WILDFIRE_CLAIM_READER_IDS, wildfireClaimsIntroReader } from "./claims";
import { WILDFIRE_INTRO_IDS, wildfireIntroStatementsReader } from "./intro-statements";
import { WILDFIRE_WIND_READER_IDS, wildfireWindReader } from "./wind";

type MapClaim = (typeof WILDFIRE_CLAIM_MAP.claims)[number];
const claimOf = (id: string): MapClaim | undefined => WILDFIRE_CLAIM_MAP.claims.find((c) => c.id === id);

// The statement's reveal pages (see the header).
export function wildfireRevealPages(id: string, seen: ReadonlySet<string> = new Set()): readonly string[] {
  const c = claimOf(id);
  if (c === undefined || seen.has(id)) return [];
  const r = c.reveal;
  if (r.kind === "conditions") return r.availableOn.filter((a) => a.offers === "all").map((a) => a.page);
  if (r.kind === "see-counterpart") return wildfireRevealPages(r.counterpart, new Set([...seen, id]));
  return [];
}

// Whether a wildfire reader reads `id` (on any page: the readers above read a run of any page; the reveal decides where
// a run can show it).
export const wildfireArcReads = (id: string): boolean => WILDFIRE_CLAIM_READER_IDS.includes(id) || WILDFIRE_WIND_READER_IDS.includes(id) || WILDFIRE_INTRO_IDS.includes(id);

// Whether a run of `page` can be read for `id` at all.
// Plan 031 unit N (N11; the owner's round-11 answer WA-author-cantell = strict, "strict: only statements with a reader
// count; any other held statement stops the point"; docs/pedagogy/review/answers-2026-12-14-intro-round-11/
// responses.json; named edit): only a statement a wildfire reader reads can be told; every other held statement (no
// claim record; a reveal that does not list the page; a "cannot-show" reveal) is "cannot tell", which stops the
// write-your-own point. Was (EA-author-cantell = keep, as Evolution Readiness still reads it): a statement whose reveal
// does not list the page counted as "not shown" there (true here). `page` is kept for the port's shape.
export function wildfireArcCanTell(id: string, _page: string): boolean {
  if (WILDFIRE_INTRO_IDS.includes(id)) return true;
  return wildfireArcReads(id);
}

// The statements the run of `page` that started at `startedSeq` showed, read at its close, over the record so far.
export function wildfireRunShown(entries: readonly EvidenceEntry[], page: string, startedSeq: number): Set<string> {
  return new Set<string>([
    ...wildfireClaimsIntroReader(entries, page, startedSeq, null),
    ...wildfireIntroStatementsReader(entries, page, startedSeq, null),
    ...wildfireWindReader(entries, page, startedSeq, null),
  ]);
}

// The arc's reader (evidence/arc-close.ts ArcReader) for wildfire.
export function wildfireArcReading(entries: readonly EvidenceEntry[], page: string, startedSeq: number): ArcRunReading {
  return { shown: wildfireRunShown(entries, page, startedSeq), canTell: (id) => wildfireArcCanTell(id, page) };
}
