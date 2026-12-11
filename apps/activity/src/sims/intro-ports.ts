// Plan 030 EP (the owner's round-4 answer BR4-E-mechanism = port, "family-neutral"; docs/completion/030-EP.md): each
// simulation's PORT into the shared intro sequence (features/intro-sequence.ts), by adapter key: its reader (the
// statement ids one saved run of a page settles, over the page's intro rows) and the anchor of its Start (where the runs
// nudge points). Kept here, not in features/ (curricula/no-key-tests.test.ts: no feature tests a simulation's key), and
// not on the facts members (importing flood's intro reader into flood's facts member makes an import cycle through
// claims/state.ts, measured: "Cannot read properties of undefined (reading 'consulted')").
//  - Flood: sims/flooding-model/facts/intro-reader.ts over the rows, and "start-stop-button" (R-first-run's), as before.
//  - Evolution Readiness: the per-box readers (sims/evolution-readiness/facts/boxes.ts erBoxesIntroReader), and "play"
//    (R-er-first-run's); plan 030 EA: its arc reader (sims/evolution-readiness/facts/arc-reader.ts erArcReading).
// A simulation not listed has no intro sequence (features/engine.ts refuses intro=1 there with a stated reason).
import type { IntroTriadRow } from "@hazbot/contracts";
import type { IntroReader } from "../evidence/intro-sequence";
import { floodIntroReaderFor } from "./flooding-model/facts/intro-reader";
import { erBoxesIntroReader } from "./evolution-readiness/facts/boxes";
import type { ArcReader } from "../evidence/arc-close";
import { erArcReading } from "./evolution-readiness/facts/arc-reader";

export interface IntroPort {
  reader(rows: readonly IntroTriadRow[]): IntroReader;
  readonly startAnchor: string;
  // Plan 030 EA: the family's per-run statement reader for the arc's two points on the rows path
  // (engine/external/arc-situations.ts). Absent: the rows path raises no arc point (flood raises its own).
  readonly arcReader?: ArcReader;
}

export const INTRO_PORTS: Readonly<Record<string, IntroPort>> = {
  "flooding-model": { reader: (rows) => floodIntroReaderFor(rows), startAnchor: "start-stop-button" },
  "evolution-readiness": { reader: () => erBoxesIntroReader, startAnchor: "play", arcReader: erArcReading },
};

export const introPortOf = (adapter: { readonly key?: string } | null | undefined): IntroPort | null => INTRO_PORTS[adapter?.key ?? ""] ?? null;
