// Plan 019, unit G2a (plan 016 L5 sheet rows 7 and 8, approved at (a) by the owner on 2026-12-07: TR-F-L1 and TR-F-L2
// "posed only on the open flood page"; docs/pedagogy/review/lab-link-2026-12-07.md): the triads a HOST page poses
// from its companions' curricula (K15 `companions`), beside the host curriculum's own triad bank (K3).
//
// The rule, read from data only (never from a simulation key):
//  - the host curriculum's `companions.pages[page]` names the companion simulations the page hosts;
//  - for each, its curriculum (found by the caller's resolver: curricula/index.ts `curriculumOf`);
//  - each triad of that curriculum's K3 bank whose authored pages (its claims paths' `fits.pages`, generated from
//    `fits.pages` of the authored triads file by scripts/pedagogy-claims-paths-table.mjs) name the host page itself;
//  - not retired, and not already in the host's bank (by id).
// So the Lab face's TR-F-L1 and TR-F-L2 (`fits.pages: ["open"]`, triads-flood.json `labProposals`) join the open flood
// page's bank, and no other page's: the nine curriculum pages host no companion, and the Lab's own pages (a2p5, a3p2)
// are not the host page their `fits.pages` names. The Lab face's own triad poser on a2p5 and a3p2 still refuses them
// without drafts=1 (`labFace.drafts` keeps "triads": posing there was option (b) of rows 7 and 8, not chosen).
//
// Why the companion's claims paths, not its `drafts`: the paths member is approved (LAB_CLAIM_PATHS, APPROVED by the
// owner on 2026-12-07, plan 016 L5m) and it is where the authored file says on which page each triad may be posed; the
// Lab face's `drafts: ["triads"]` gates posing on the Lab face's own pages, which the paths do not name.
//
// Data only: it imports types and nothing from features/ or the registry.
import type { Curriculum, TriadRow } from "@hazbot/contracts";

export function hostedTriads(host: Curriculum, page: string, curriculumOfSim: (sim: string) => Curriculum | null): readonly TriadRow[] {
  const companions = host.companions?.pages[page] ?? [];
  const own = new Set((host.triads ?? []).map((t) => t.id));
  const out: TriadRow[] = [];
  for (const sim of [...new Set(companions.map((c) => c.sim))]) {
    const c = curriculumOfSim(sim);
    if (c === null || c === host) continue;
    const paths = c.claims?.paths.triads ?? [];
    for (const t of c.triads ?? []) {
      if (t.retired || own.has(t.id) || out.some((x) => x.id === t.id)) continue;
      const pages = paths.find((p) => p.id === t.id)?.fits.pages ?? [];
      if (pages.includes(page)) out.push(t);
    }
  }
  return out;
}

// The triad bank of `page`: the host curriculum's own (K3), then the hosted triads above.
export function triadBankOf(host: Curriculum, page: string, curriculumOfSim: (sim: string) => Curriculum | null): readonly TriadRow[] {
  const hosted = hostedTriads(host, page, curriculumOfSim);
  const own = host.triads ?? [];
  return hosted.length === 0 ? own : [...own, ...hosted];
}
