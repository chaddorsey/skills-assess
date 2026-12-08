// Plan 016, unit L8 (section 6b.3 L8; section 4.4): the rows a companion simulation brings to a page that hosts it,
// reading BOTH frames of the page's one record (plan 016 L3). Pure: entries in, candidates out. PROPOSED (the Lab face's
// `situations.hosted`, curricula/geo-flood-678/situations.ts COMPANION_SITUATION_ROWS). MACHINERY ONLY: posing on the
// open flood page waits for plan 019 F5 (open-statements=1), so nothing on a page reads this; it is tested at unit level
// (docs/completion/016-L8.md). Written generically: the host's map and paths, the companions with their frames and maps
// (claims/linked.ts LinkOptions), and which host pages offer which companion setups (K15's `pages`); nothing here names
// a simulation's key.
//
// The link pairs are claims/linked.ts `linkPairs` (today DE-F-24: ST-F-034 with ST-F-011; DE-F-25: ST-F-035 with
// ST-F-014). A pair is "on the page" when the page offers a companion setup (a page of the companion) on which the
// companion's map reveals the mechanism in full (a2p5 for ST-F-034, a3p2 for ST-F-035).
//
// The state after each entry on such a page (the record up to and including it), per pair on the page:
//  - effect exposed or better: the host's claim tiers (claims/snapshot-part.ts buildClaimTiersPart over the host's
//    frame view, the host's map) give the effect claim an exposed, attended or attested piece;
//  - mechanism has nothing: the host's tiers give the mechanism no piece and no stance, AND the companion's view of that
//    setup has no span, no read and no saved item (the Lab facts of the setup's page, sims/lab/facts/fold.ts, over the
//    companion's frame view with each companion entry placed on the setup shown at the time, by the page's ModelShown
//    entries; and no `saved` entry of the companion's frame whose page is the setup);
//  - mechanism exposed on the companion: a Lab seen-enough moment for it on that setup (the same view);
//  - host in view: the last ModelShown entry so far has no `frame` (or there is none);
//  - linked: claims/linked.ts linkedPieces gives a piece for the pair.
// R-co-model-tab: effect exposed or better, mechanism has nothing, host in view -> tour:model-tab at the setup's tab.
// R-co-link: effect exposed or better, mechanism exposed on the companion, not linked -> ask:link.
// Each once per row and pair per page visit (a `rung` entry starts a visit), at the first entry at which it holds.
import { MODEL_SHOWN_EVENT, type ClaimMap, type EvidenceEntry, type FloodClaimTiers } from "@hazbot/contracts";
import type { CompanionSituationRowId, LabSituationRow } from "../curricula/geo-flood-678/situations";
import { COMPANION_SITUATION_ROWS } from "../curricula/geo-flood-678/situations";
import { frameView } from "../evidence/frames";
import { deriveLabFacts } from "../sims/lab/facts/fold";
import { linkedPieces, linkPairs, type LinkOptions, type LinkPair } from "./linked";
import { buildClaimTiersPart } from "./snapshot-part";

export interface CompanionCandidate {
  readonly row: CompanionSituationRowId;
  readonly situation: LabSituationRow["situation"];
  readonly move: LabSituationRow["move"];
  // The mechanism claim (the move serves it); the effect and edge of its pair.
  readonly claim: string;
  readonly effect: string;
  readonly edge: string;
  // The host page, and the companion setup (`<sim>:<page>`) that reveals the mechanism.
  readonly page: string;
  readonly setup: string;
  readonly triggerSeq: number;
  readonly at: number;
  readonly card: boolean;
  // R-co-model-tab: the tab anchor it would point at (features/companion.ts modelTabAnchor).
  readonly points: readonly string[];
}

export interface CompanionSituationsOptions extends LinkOptions {
  // K15's `pages` (host page id -> the companion setups it offers).
  readonly hostPages: { readonly [hostPageId: string]: readonly { readonly sim: string; readonly page: string }[] };
  readonly rows?: readonly LabSituationRow[];
  // The host's claim tiers on a page (default: buildClaimTiersPart over the host's frame view, the host's map).
  readonly hostTiers?: (entries: readonly EvidenceEntry[], page: string, map: ClaimMap) => FloodClaimTiers;
}

const defaultTiers = (entries: readonly EvidenceEntry[], page: string, map: ClaimMap): FloodClaimTiers => buildClaimTiersPart(frameView(entries, null), page, map);

// The companion frame's view of the record, each of its entries placed on the companion setup shown at the time (the
// `to` of the last ModelShown into that frame), so the companion's facts fold reads it as it reads a guided page.
// Its `time-course` entries of the companion (a shared kind; `sim` names the simulation) are placed the same way.
export function companionSetupView(entries: readonly EvidenceEntry[], frame: string, sim: string): EvidenceEntry[] {
  let setup: string | null = null;
  const out: EvidenceEntry[] = [];
  for (const e of frameView(entries, frame)) {
    if (e.kind === "student-event" && e.name === MODEL_SHOWN_EVENT && e.frame === frame) {
      const to = (e.data as { to?: unknown } | null)?.to;
      if (typeof to === "string" && to.startsWith(`${sim}:`)) setup = to.slice(sim.length + 1);
    }
    const mine = (e.kind === "student-event" || e.kind === "saved") ? e.frame === frame : e.kind === "time-course" && (e as { sim?: string }).sim === sim;
    out.push(mine && setup !== null ? ({ ...e, rung: setup } as EvidenceEntry) : e);
  }
  return out;
}

const hasPiece = (row: FloodClaimTiers["claims"][number] | undefined): boolean => row !== undefined && (row.exposed.length > 0 || row.attended.length > 0 || row.attested.length > 0);

const inFull = (map: ClaimMap, id: string): readonly string[] => {
  const r = map.claims.find((c) => c.id === id)?.reveal;
  return r !== undefined && r.kind === "conditions" ? r.availableOn.filter((a) => a.offers === "all").map((a) => a.page) : [];
};

export function deriveCompanionCandidates(entries: readonly EvidenceEntry[], opts: CompanionSituationsOptions): CompanionCandidate[] {
  const rows = new Map((opts.rows ?? COMPANION_SITUATION_ROWS).map((r) => [r.id, r]));
  const tabRow = rows.get("R-co-model-tab");
  const linkRow = rows.get("R-co-link");
  const tiersOf = opts.hostTiers ?? defaultTiers;
  const pairs = linkPairs(opts);
  const out: CompanionCandidate[] = [];
  let once = new Set<string>();
  const prefix: EvidenceEntry[] = [];
  let hostShown = true;
  for (const e of entries) {
    prefix.push(e);
    if (e.kind === "rung") once = new Set();
    if (e.kind === "student-event" && e.name === MODEL_SHOWN_EVENT) hostShown = e.frame === undefined;
    const page = e.rung;
    if (page === null) continue;
    const offered = opts.hostPages[page] ?? [];
    if (offered.length === 0) continue;
    // The pairs on this page, each with the setup that reveals its mechanism.
    const onPage: { readonly pair: LinkPair; readonly frame: string; readonly sim: string; readonly setup: string }[] = [];
    for (const pair of pairs) {
      const c = opts.companions.find((x) => x.sim === pair.mechanismSim);
      if (c === undefined) continue;
      const setup = offered.find((o) => o.sim === c.sim && inFull(c.map, pair.mechanism).includes(o.page));
      if (setup !== undefined) onPage.push({ pair, frame: c.frame, sim: c.sim, setup: setup.page });
    }
    if (onPage.length === 0) continue;
    if (onPage.every((x) => once.has(`R-co-model-tab|${x.pair.edge}`) && once.has(`R-co-link|${x.pair.edge}`))) continue;
    const tiers = tiersOf(prefix, page, opts.host.map);
    let links: ReturnType<typeof linkedPieces> | null = null;
    for (const { pair, frame, sim, setup } of onPage) {
      const effectRow = tiers.claims.find((r) => r.id === pair.effect);
      if (!hasPiece(effectRow)) continue;
      const mechRow = tiers.claims.find((r) => r.id === pair.mechanism);
      const view = companionSetupView(prefix, frame, sim);
      const lab = deriveLabFacts(view, setup);
      const moment = lab.moments.some((m) => m.claim === pair.mechanism);
      // Plan 019, unit G2b: a saved item of the companion placed on this setup by the view (its `rung`), or saved on
      // that page; was `x.page === setup` only, which a Lab item saved on the host page (`page: "open"`) never met.
      const saved = view.some((x) => x.kind === "saved" && x.frame === frame && (x.page === setup || x.rung === setup));
      const nothing = !hasPiece(mechRow) && (mechRow?.stances.length ?? 0) === 0 && lab.spans.length === 0 && !moment && !saved;
      const base = { claim: pair.mechanism, effect: pair.effect, edge: pair.edge, page, setup: `${sim}:${setup}`, triggerSeq: e.seq, at: e.at };
      if (tabRow !== undefined && nothing && hostShown && !once.has(`R-co-model-tab|${pair.edge}`)) {
        once.add(`R-co-model-tab|${pair.edge}`);
        out.push({ row: "R-co-model-tab", situation: tabRow.situation, move: tabRow.move, card: tabRow.card, points: [`model-tab:${sim}:${setup}`], ...base });
      }
      if (linkRow !== undefined && moment && !once.has(`R-co-link|${pair.edge}`)) {
        links ??= linkedPieces(prefix, opts);
        if (links.some((p) => p.pair.edge === pair.edge)) continue;
        once.add(`R-co-link|${pair.edge}`);
        out.push({ row: "R-co-link", situation: linkRow.situation, move: linkRow.move, card: linkRow.card, points: [], ...base });
      }
    }
  }
  return out;
}
