// Plan 033, unit G4 (docs/completion/033-G4.md): what a decision maker may be OFFERED. For one rule on one simulation
// this lists every move the catalog makes legal, independent of anybody's ranking, and then, per route, which of them
// that route can actually express, with the reason each other one is left out. Four separate things are kept apart
// (Plan 033 "Equivalent moves and information"): host-legal, representable by the route, offered, and (later) chosen.
// A move the route cannot represent is an OMISSION with a cause, never a pedagogical decision to stay quiet.
import { GUIDANCE_CATALOG } from "./catalog";

export type Route = "local" | "partner-ap-v1";
export interface Offer {
  // Every move the rule allows here (the host-legal set), `wait` first.
  readonly legal: readonly string[];
  // The moves this route can express now, each with the realization it would use.
  readonly offered: readonly { readonly move: string; readonly realization: string; readonly assistance: number; readonly nto: string | null; readonly apV1: string | null }[];
  readonly omitted: readonly { readonly id: string; readonly reason: string }[];
}

const MOVES = GUIDANCE_CATALOG.moves.moves;
export const moveOf = (id: string) => MOVES.find((m) => m.id === id);

// The moves of `rule` (or, with null, every move of the catalog: a partner-led boundary is not limited to a local rule).
export function offerFor(rule: string | null, sim: string, route: Route): Offer {
  const ids: readonly string[] = rule === null ? MOVES.map((m) => m.id) : (GUIDANCE_CATALOG.bindings.rules.find((r) => r.id === rule)?.moves ?? ["wait"]);
  const offered: Offer["offered"][number][] = [];
  const omitted: { id: string; reason: string }[] = [];
  for (const id of ids) {
    const m = moveOf(id);
    if (!m) {
      omitted.push({ id, reason: "not-in-catalog" });
      continue;
    }
    const here = m.realizations.filter((z) => (z.sims as readonly string[]).includes(sim));
    if (here.length === 0) {
      omitted.push({ id, reason: "not-on-this-simulation" });
      continue;
    }
    // Local: a realization the host has and whose words (if any) are approved. Partner AP v1: one a v1 operation expresses.
    const usable = route === "local" ? here.filter((z) => z.status === "reviewed") : here.filter((z) => z.apV1 !== null);
    if (usable.length === 0) {
      omitted.push({ id, reason: route === "local" ? (here.some((z) => z.status === "proposed") ? "wording-unreviewed" : "not-yet-coordinated") : "not-representable-in-ap-v1" });
      continue;
    }
    const z = usable[0]!;
    offered.push({ move: id, realization: z.id, assistance: m.assistance, nto: z.nto, apV1: z.apV1 });
  }
  return { legal: [...ids], offered, omitted };
}
