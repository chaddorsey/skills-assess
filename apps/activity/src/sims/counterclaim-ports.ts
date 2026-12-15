// Plan 031 unit M (M1; the owner, 2026-12-15, verbatim: "1) Yes -- build for wildfire and evo, but not for Lab";
// docs/completion/031-M.md): each simulation's PORT into "Change my mind" on a family other than flood
// (engine/external/counterclaims.ts; features/change-my-mind.ts), by adapter key, as sims/intro-ports.ts is for the intro
// sequence and the arc. Kept here, not in features/ (curricula/no-key-tests.test.ts: no feature tests a simulation's key).
//  - `reader`: the family's per-run statement reader (evidence/arc-close.ts ArcReader), the SAME reader the arc reads:
//    which statements ONE closed run of a page showed (a true statement supported, a false one discounted).
//  - `reads(id, page)`: whether a reader of the family reads statement `id` on `page` at all (a counterclaim no reader
//    can bear on is never posed: flood's "with a seen-enough condition").
// Wildfire: sims/wildfire-model/facts/arc-reader.ts (its claim readers, intro-only readers and the two-run wind reader),
// read on a page among the statement's reveal pages. Evolution Readiness: sims/evolution-readiness/facts/arc-reader.ts
// erArcReads (its per-statement readers on the page).
// NOT here, each by decision: flood (its counterclaims are raised inside its own situations at seen-enough moments,
// engine/external/flood-situations.ts FLOOD_PROVE_ROW, unchanged); the Lab (the owner: "but not for Lab").
import type { ArcReader } from "../evidence/arc-close";
import { erArcReading, erArcReads } from "./evolution-readiness/facts/arc-reader";
import { wildfireArcReading, wildfireArcReads, wildfireRevealPages } from "./wildfire-model/facts/arc-reader";

export interface CounterclaimPort {
  readonly reader: ArcReader;
  reads(id: string, page: string): boolean;
}

export const COUNTERCLAIM_PORTS: Readonly<Record<string, CounterclaimPort>> = {
  "wildfire-model": { reader: wildfireArcReading, reads: (id, page) => wildfireArcReads(id) && wildfireRevealPages(id).includes(page) },
  "evolution-readiness": { reader: erArcReading, reads: (id, page) => erArcReads(id, page) },
};

export const counterclaimPortOf = (adapter: { readonly key?: string } | null | undefined): CounterclaimPort | null => COUNTERCLAIM_PORTS[adapter?.key ?? ""] ?? null;
