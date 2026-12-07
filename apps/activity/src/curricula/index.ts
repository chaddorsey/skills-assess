// Plan 019, unit A2: how a feature finds the curriculum of the page's simulation (section 3.1). A simulation names its
// curriculum (`adapter.curriculum`); a feature reads the members it needs from it, never a table keyed by the
// simulation's key.
//
// A curriculum reaches a simulation only where its page table (K1, `pages`) holds at least one of the simulation's
// pages. The Lab model names flood's curriculum (sequence 678), but none of flood's nine curriculum pages is a Lab
// page, so no curriculum content reaches it until plan 016 L5 adds the Lab's two pages; that is how the Lab keeps
// exactly the behaviour it had when features chose their tables by key. A curriculum without a page table reaches
// every simulation that names it.
//
// Not imported by any adapter (it reads the registry, which imports the adapters).
import type { Curriculum, SimAdapter } from "@hazbot/contracts";
import { SIMS } from "../sims/index";

export function reaches(curriculum: Curriculum, adapter: Pick<SimAdapter, "pages">): boolean {
  if (!curriculum.pages) return true;
  const ids = curriculum.pages.ids;
  return adapter.pages.list.some((p) => ids.includes(p.id));
}

// Plan 019, unit A4: the adapter a feature is given, or, when it is given only a key (unit tests hand features
// `{ key }`), the registry's adapter of that key: the rule RR1 set for the run-record member (features/run-record.ts
// `runRecordOf`). Null for an unknown key.
export type SimLike = { readonly key: string } & Partial<Pick<SimAdapter, "pages" | "curriculum" | "engine" | "vocabulary">>;
export function resolveSim(sim: SimLike): SimAdapter | null {
  if (sim.pages !== undefined && sim.vocabulary !== undefined) return sim as SimAdapter;
  return Object.hasOwn(SIMS, sim.key) ? SIMS[sim.key]! : null;
}

// The curriculum whose content reaches this simulation's pages, or null.
export function curriculumFor(sim: SimLike): Curriculum | null {
  const adapter = resolveSim(sim);
  const c = adapter?.curriculum;
  return adapter !== null && c !== undefined && reaches(c, adapter) ? c : null;
}

// The same, by the simulation's key (for the pure functions that are given a key); null for an unknown key.
export function curriculumOf(simKey: string): Curriculum | null {
  return curriculumFor({ key: simKey });
}
