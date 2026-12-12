// Plan 030 WP (docs/completion/030-WP.md; the owner's round-9 answers, docs/pedagogy/review/answers-2026-12-12-intro-
// round-9/responses.json): wildfire's PORT READER for the intro sequence (evidence/intro-sequence.ts IntroReader), wired
// by sims/intro-ports.ts. The statement ids one saved run of `page` has SHOWN (a true statement supported, a false one
// discounted; A5.3), read up to `pausedSeq` for a saved moment: the approved statements' claim readers (./claims.ts,
// plan 030 WR: ST-W-001 the drought comparison, and the others) joined with the approved intro-only statements'
// readers (./intro-statements.ts: ST-WI-002..006). The rows' intro-only holds (`introHolds`) are not read: no wildfire
// row has one (IW-6 has none; rule IT15 would make every live row naming a sign carry the same). Pure.
//
// IW-6 (ST-W-001 / ST-WI-005 / ST-WI-006) on a2p3: a run whose two zones differ in drought (and nothing else) shows
// ST-W-001 (the drier zone's line steeper); a run that burns out by itself with most of each zone unburned shows
// ST-WI-005 and ST-WI-006 (both discounted). A run at a2p3's defaults (both zones Mild) shows the last two only.
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import type { IntroReader } from "../../../evidence/intro-sequence";
import { wildfireClaimsIntroReader } from "./claims";
import { wildfireIntroStatementsReader } from "./intro-statements";

export const wildfireIntroReader: IntroReader = (entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null) => [
  ...wildfireClaimsIntroReader(entries, page, startedSeq, pausedSeq),
  ...wildfireIntroStatementsReader(entries, page, startedSeq, pausedSeq),
];

// The port takes the page's rows (as flood's does); wildfire's rows carry no intro-only hold, so the reader is the same
// for every set of rows.
export const wildfireIntroReaderFor = (_rows: readonly IntroTriadRow[]): IntroReader => wildfireIntroReader;
