// Plan 030 EP (the owner's round-4 answer BR4-E-mechanism = port, "family-neutral"; docs/completion/030-EP.md): each
// simulation's PORT into the shared intro sequence (features/intro-sequence.ts), by adapter key: its reader (the
// statement ids one saved run of a page settles, over the page's intro rows) and the anchor of its Start (where the runs
// nudge points). Kept here, not in features/ (curricula/no-key-tests.test.ts: no feature tests a simulation's key), and
// not on the facts members (importing flood's intro reader into flood's facts member makes an import cycle through
// claims/state.ts, measured: "Cannot read properties of undefined (reading 'consulted')").
//  - Flood: sims/flooding-model/facts/intro-reader.ts over the rows, and "start-stop-button" (R-first-run's), as before.
//  - Evolution Readiness: the per-box readers (sims/evolution-readiness/facts/boxes.ts erBoxesIntroReader), and "play"
//    (R-er-first-run's); plan 030 EA: its arc reader (sims/evolution-readiness/facts/arc-reader.ts erArcReading).
//  - The Lab water model (plan 030 LB, docs/completion/030-LB.md; the owner's C-lab-pages = stage-2): NO intro sequence
//    (the Lab face has no intro rows; R2-Q4: its pages are later pages of flood's sequence), so no `intro` part; its arc
//    reader (sims/lab/facts/arc-reader.ts labArcReading).
//    Plan 030 LB2 (docs/completion/030-LB2.md; the owner's round-8 answers,
//    docs/pedagogy/review/answers-2026-12-11-intro-round-8/responses.json):
//     - LB-bring-back = run-end: R-adapt when a run of the page that shows again a statement the student answered
//       before that run ENDS, as on Evolution Readiness (`arcAdaptAt: "run-close"`). A Lab run ends at its observation
//       span's close (sims/lab/run-lifecycle.ts: Reset or the Starting Water Level menu completes it, a page load
//       abandons it; engine/external/lab-situations-reader.ts `introCloses`). Was `arcAdaptAt: "answer"` (LB: flood's
//       rule, at the student's second answer, which nothing on the Lab could bring about).
//     - LB-budget = exempt: the adapt point does not count against the Lab's per-visit move budget and is not held
//       back by it (`arcAdaptOverBudget: true`).
//  - Wildfire (plan 030 WP, docs/completion/030-WP.md; the owner's round-9 answers): its reader (sims/wildfire-model/
//    facts/intro-reader.ts: the claim readers joined with the intro-only statements' readers) and "start-button" (the
//    model's Start, the anchor wildfire's engine and tours point at). Mounted on the engine's page (features/engine.ts
//    mountEngineIntro), not on a rows path: wildfire has no situations scheduler in its profile.
//    Plan 030 WA (docs/completion/030-WA.md; the owner's round-10 R10-wf-arc = here): its arc reader
//    (sims/wildfire-model/facts/arc-reader.ts wildfireArcReading: the claim readers, the intro-only statements' readers and
//    the two-run wind reader), read on the engine's page (features/engine.ts mountEngineArc, engine/external/engine-arc.ts)
//    at a run's close, as on Evolution Readiness and the Lab (`arcAdaptAt` absent: "run-close"; wildfire's engine never
//    poses a statement twice, so no second answer can come: row WA-adapt-moment). Was: "No arc reader: the adapt and
//    write points on wildfire are the later cards unit's (C-wildfire-pieces)".
// A simulation not listed has no intro sequence (features/engine.ts refuses intro=1 there with a stated reason).
// Plan 030 LB: `reader` and `startAnchor` became the optional `intro` part (a port may carry the arc alone).
import type { IntroTriadRow } from "@hazbot/contracts";
import type { IntroReader } from "../evidence/intro-sequence";
import { floodIntroReaderFor } from "./flooding-model/facts/intro-reader";
import { erBoxesIntroReader } from "./evolution-readiness/facts/boxes";
import type { ArcReader } from "../evidence/arc-close";
import { erArcReading } from "./evolution-readiness/facts/arc-reader";
import { labArcReading } from "./lab/facts/arc-reader";
import { wildfireIntroReaderFor } from "./wildfire-model/facts/intro-reader";
import { wildfireArcReading } from "./wildfire-model/facts/arc-reader";

export interface IntroPort {
  // The intro sequence's part: its reader and the anchor of its Start (where the runs nudge points). Absent: no intro
  // sequence on this simulation (features/engine.ts mountIntroPresenter refuses it, stated).
  readonly intro?: {
    reader(rows: readonly IntroTriadRow[]): IntroReader;
    readonly startAnchor: string;
  };
  // Plan 030 EA: the family's per-run statement reader for the arc's two points on the rows path
  // (engine/external/arc-situations.ts). Absent: the rows path raises no arc point (flood raises its own).
  readonly arcReader?: ArcReader;
  // Plan 030 LB: when the rows path raises R-adapt (engine/external/arc-situations.ts `adaptAt`). Absent: "run-close".
  readonly arcAdaptAt?: "run-close" | "answer";
  // Plan 030 LB2: R-adapt outside the face's move budget (engine/external/flood-scheduler.ts `arcAdaptOverBudget`).
  // Absent: within it (the owner's C-point).
  readonly arcAdaptOverBudget?: boolean;
}

export const INTRO_PORTS: Readonly<Record<string, IntroPort>> = {
  "flooding-model": { intro: { reader: (rows) => floodIntroReaderFor(rows), startAnchor: "start-stop-button" } },
  "evolution-readiness": { intro: { reader: () => erBoxesIntroReader, startAnchor: "play" }, arcReader: erArcReading },
  lab: { arcReader: labArcReading, arcAdaptAt: "run-close", arcAdaptOverBudget: true },
  "wildfire-model": { intro: { reader: (rows) => wildfireIntroReaderFor(rows), startAnchor: "start-button" }, arcReader: wildfireArcReading },
};

export const introPortOf = (adapter: { readonly key?: string } | null | undefined): IntroPort | null => INTRO_PORTS[adapter?.key ?? ""] ?? null;
