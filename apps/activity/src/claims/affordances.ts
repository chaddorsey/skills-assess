// Plan 012, unit G14: a fact for each affordance (a setting, tool or display a
// G3 reveal condition names): does the record show the student has used or
// consulted it? `deriveAffordanceUse(entries, sim)` reads each affordance's
// use rule from the generated table (contracts claim-affordances.ts):
//  - `student-event`: the student's own events of that name (actor student;
//    an event our own action caused is recorded actor hazbot and never counts),
//    with the named key in their data when the rule names one. Wildfire's view
//    facts count the graph the same way (engine/facts/view.ts `shownBy.student`);
//    the tool events are G7's (FireLineAdded, Helitack, LeveeAdded);
//  - `flood-consulted`: plan 011's displays-consulted fold, per page
//    (sims/flooding-model/facts/fold.ts `consulted`, built on consulted.ts);
//  - `not-observable`: the record cannot show it (reason on the review sheet).
// Only the simulation's own pages are read (the page table's), each page's
// events as G7 reads them. Pure: entries in, plain data out. A fact is pieces
// (page and seq), never a count standing for a level.
import {
  type AffordanceEntry,
  type AffordanceUseFact,
  type AffordanceUseFacts,
  type AffordanceUsePiece,
  type ClaimMapSim,
  type EvidenceEntry,
  type StudentEventEntry,
} from "@hazbot/contracts";
import { upgradeEntry } from "../evidence/upgrade";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { pagesOf, recordSim } from "./runs";
import { claimsOf } from "./curriculum";

// Plan 019, unit A3: the simulation's curriculum's affordances (claims member).
export const affordancesOf = (sim: ClaimMapSim): readonly AffordanceEntry[] => claimsOf(sim).affordances;

const hasKey = (data: unknown, key: string): boolean => typeof data === "object" && data !== null && Object.hasOwn(data, key);

export function deriveAffordanceUse(entries0: readonly EvidenceEntry[], sim: ClaimMapSim): AffordanceUseFacts {
  const recorded = recordSim(entries0);
  if (recorded !== sim) throw new Error(`deriveAffordanceUse: the record is of ${recorded}, the table of ${sim}`);
  const entries = entries0.map(upgradeEntry);
  const known = pagesOf(sim);
  const pages: string[] = [];
  for (const e of entries) if (e.kind === "student-event" && e.rung !== null && known.includes(e.rung) && !pages.includes(e.rung)) pages.push(e.rung);
  const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.actor === "student" && e.rung !== null && known.includes(e.rung));
  // Plan 019, unit A3: the consulted fold is read when the table has an affordance whose use rule needs it.
  const consulted = affordancesOf(sim).some((a) => a.use.kind === "flood-consulted") ? pages.map((page) => ({ page, facts: deriveFloodFacts(entries, page).consulted })) : [];

  const factOf = (a: AffordanceEntry): AffordanceUseFact => {
    const u = a.use;
    let pieces: AffordanceUsePiece[];
    switch (u.kind) {
      case "not-observable":
        return { id: a.id, observable: false };
      case "student-event":
        pieces = events.filter((e) => e.name === u.event && (u.dataKey === null || hasKey(e.data, u.dataKey))).map((e) => ({ page: e.rung!, seq: e.seq }));
        break;
      case "flood-consulted":
        pieces = consulted.flatMap(({ page, facts }) => facts.filter((c) => c.kind === u.consulted && (u.which === null || c.which === u.which)).flatMap((c) => c.seqs.map((seq) => ({ page, seq }))));
        break;
    }
    pieces.sort((x, y) => x.seq - y.seq);
    return { id: a.id, observable: true, used: pieces.length > 0, pieces };
  };
  return { sim, affordances: affordancesOf(sim).map(factOf) };
}
