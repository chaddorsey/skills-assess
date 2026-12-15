// Plan 031 unit M (M1; the owner, 2026-12-15, verbatim: "1) Yes -- build for wildfire and evo, but not for Lab";
// docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md "Iteration 5"; docs/completion/031-M.md):
// "Change my mind" on a family other than flood, FAMILY-NEUTRAL. Flood raises its counterclaims inside its own situations
// (flood-situations.ts FLOOD_PROVE_ROW, at a seen-enough moment for the counterclaim or its counterpart), unchanged. This
// module is the same rule for a family whose runs are read per statement at a run's CLOSE by its arc reader
// (evidence/arc-close.ts ArcReader: wildfire's and Evolution Readiness's, sims/counterclaim-ports.ts), over the
// curriculum's own members (its approved statements, its claims map, its triads). Pure: the record and tables in, plain
// data out; no DOM, no clock, no timer; no word of its own (a counterclaim is an approved statement, posed in its
// approved words by features/change-my-mind.ts).
//
// THE COUNTERABLE CLAIMS of a page (flood's floodCounterable, restated over a curriculum's members): a statement of the
// curriculum's approved table that
//  - is on the page (its `pages`, curricula/open-pages.ts onPage);
//  - has a claim record that is FALSE in the model (`trueInModel === false`) and is EITHER the misconception side of a
//    pair (it names counterpart statements, or its reveal is "see-counterpart") OR an approved rival of an unretired triad
//    (a sign of stance "against", not proposed). (Flood takes the misconception side and the rivals; a rival true in the
//    model would make Change my mind argue for a true claim, so it is left out here.)
//  - whose reveal (its counterpart's, for "see-counterpart") is not "cannot-show";
//  - that the family can READ on the page, itself or one of its counterparts (`reads`, the port's: a reader of the family
//    reads it there). This is flood's "with a seen-enough condition": a counterclaim no run can bear on is never posed.
// Its COUNTERPARTS: the record's `counterparts`, the "see-counterpart" reveal's statement, and the target of every
// unretired triad it is a rival in.
//
// THE MOMENT (flood's "a seen-enough moment for the counterclaim itself or for its counterpart"): at the CLOSE of a run of
// the page, when the family's reader says the run SHOWED the counterclaim (for a false statement: discounted it) or one of
// its counterparts (for a true one: supported it). Raised when the student has given no stance on it (no answer of any
// response) and it was never presented in a "Change my mind" session before (any page, any visit:
// evidence/prove.ts floodProveShown, which reads only the record), and the page can pose it (`poseable`). Once per
// counterclaim per page visit. The candidate is the row R-prove (FLOOD_PROVE_ROW), so a common scheduler applies flood's
// limits unchanged (flood-scheduler.ts: one per visit, never during a run, after the quiet interval and the visit's last
// card, dropped by a card naming it or an answer first, lowest priority).
import type { ClaimMap, EvidenceEntry, TriadRow } from "@hazbot/contracts";
import type { ArcReader } from "../../evidence/arc-close";
import { floodProveShown } from "../../evidence/prove";
import { onPage } from "../../curricula/open-pages";
import { FLOOD_PROVE_ROW, type FloodCandidate } from "./flood-situations";
import type { IntroClose } from "./intro-situations";

export interface CounterclaimMembers {
  // The curriculum's approved statements (id and pages).
  readonly table: readonly { readonly id: string; readonly pages: readonly string[] }[];
  readonly map: Pick<ClaimMap, "claims">;
  readonly triads?: readonly TriadRow[];
  // Whether a reader of the family reads statement `id` on `page` (sims/counterclaim-ports.ts).
  reads(id: string, page: string): boolean;
}

export interface Counterclaims {
  counterable(page: string): string[];
  counterparts(id: string): string[];
}

export function counterclaimsOf(m: CounterclaimMembers): Counterclaims {
  const byId = new Map(m.map.claims.map((c) => [c.id, c]));
  const tableIds = new Set(m.table.map((s) => s.id));
  const live = (m.triads ?? []).filter((t) => !t.retired);
  const rivalTargets = new Map<string, Set<string>>();
  for (const t of live) for (const s of t.signs) if (s.stance === "against" && !s.proposed) (rivalTargets.get(s.ref) ?? rivalTargets.set(s.ref, new Set()).get(s.ref)!).add(t.target);
  const counterparts = (id: string): string[] => {
    const r = byId.get(id);
    const out = new Set<string>(r?.counterparts ?? []);
    if (r?.reveal.kind === "see-counterpart") out.add(r.reveal.counterpart);
    for (const t of rivalTargets.get(id) ?? []) out.add(t);
    out.delete(id);
    return [...out].filter((x) => tableIds.has(x) || byId.has(x)).sort();
  };
  const ownReveal = (id: string) => {
    let r = byId.get(id)?.reveal;
    if (r?.kind === "see-counterpart") r = byId.get(r.counterpart)?.reveal;
    return r;
  };
  const counterable = (page: string): string[] =>
    m.table
      .filter((s) => {
        if (!onPage(s.pages, page)) return false;
        const r = byId.get(s.id);
        if (r === undefined || r.trueInModel !== false) return false;
        const pairSide = r.counterparts.length > 0 || r.reveal.kind === "see-counterpart";
        if (!pairSide && !rivalTargets.has(s.id)) return false;
        const rev = ownReveal(s.id);
        if (rev === undefined || rev.kind === "cannot-show") return false;
        return m.reads(s.id, page) || counterparts(s.id).some((c) => m.reads(c, page));
      })
      .map((s) => s.id)
      .sort();
  return { counterable, counterparts };
}

// Whether the run's reading bears on counterclaim `id`: it showed `id` or one of its counterparts.
export const runBearsOn = (shown: ReadonlySet<string>, id: string, cc: Pick<Counterclaims, "counterparts">): boolean => shown.has(id) || cc.counterparts(id).some((c) => shown.has(c));

export interface CounterclaimRaiserOptions {
  readonly counterclaims: Counterclaims;
  readonly reader: ArcReader;
  // Whether the page can pose counterclaim `claim` now (features/change-my-mind.ts `poseable`).
  readonly poseable: (page: string, claim: string) => boolean;
}

export interface CounterclaimRaiser {
  observe(e: EvidenceEntry, closes: readonly IntroClose[]): FloodCandidate[];
}

export function createCounterclaimRaiser(o: CounterclaimRaiserOptions): CounterclaimRaiser {
  const seen: EvidenceEntry[] = [];
  let visit = 0;
  const once = new Set<string>();
  const stanced = new Set<string>();
  return {
    observe(e, closes) {
      seen.push(e);
      if (e.kind === "rung") visit++;
      if (e.kind === "statement" && e.response !== null) stanced.add(e.statementId);
      const out: FloodCandidate[] = [];
      for (const c of closes) {
        const shown = o.reader(seen, c.page, c.startedSeq).shown;
        if (shown.size === 0) continue;
        let presented: ReadonlySet<string> | null = null;
        for (const x of o.counterclaims.counterable(c.page)) {
          if (stanced.has(x) || !runBearsOn(shown, x, o.counterclaims)) continue;
          if ((presented ??= floodProveShown(seen)).has(x)) continue;
          const k = `${visit}|${x}`;
          if (once.has(k) || !o.poseable(c.page, x)) continue;
          once.add(k);
          const moment = shown.has(x) ? x : o.counterclaims.counterparts(x).find((cp) => shown.has(cp))!;
          out.push({
            row: FLOOD_PROVE_ROW.id,
            situation: FLOOD_PROVE_ROW.situation,
            folded: null,
            move: FLOOD_PROVE_ROW.move,
            claim: x,
            page: c.page,
            triggerSeq: e.seq,
            at: e.at,
            card: false,
            check: FLOOD_PROVE_ROW.check,
            moment: { claim: moment },
            points: [],
            signPair: null,
            pair: [x, ...o.counterclaims.counterparts(x)],
          });
        }
      }
      return out;
    },
  };
}
