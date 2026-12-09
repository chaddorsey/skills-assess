// Plan 016, unit L5 (section 2.2; the owner's O3 (iv)): linked pieces. A linked piece is ONE idea or ONE statement-card
// answer that carries items from two frames (two simulations) for a claim pair joined by a dependency edge: a mechanism
// the companion simulation reveals (the Lab water model: ST-F-034, ST-F-035) and the effect it explains that the host
// simulation reveals and the companion does not (the Flood Explorer: ST-F-011, ST-F-014). Written generically: any host
// map and paths, any companions with their frame names; nothing here names a simulation's key.
//
// What it reads (the record as it is; no new entry kind):
//  - ideas: every wording of the think box (evidence/saved.ts `wordingOf`) with its attachments (`attachmentsOf`); each
//    attached item is a `saved` entry, of the host when it has no `frame`, of the companion its `frame` names (L3);
//  - card answers: a `statement` answer (agree or disagree) citing evidence. Today a card cites only runs
//    (contracts EvidenceRef `run`), and a run number is the host's run (the record's run tracker for entries with no
//    `frame`), so a card answer carries host items only and cannot yet be a linked piece; unit L6b's picker
//    (saved items of both frames) is what can make one. The fold reads card answers now so that it needs no change then.
//    Plan 016, unit L6c (b): that picker is built; a card answer may cite `{kind: "item", item}` (a saved item), read
//    here as that saved item, so an answer citing a host run and a companion's saved run is a linked piece.
//
// Which pair an idea's companion item is for: the pairs whose mechanism the companion reveals IN FULL on the page the
// item's run happened on (the companion map's `availableOn`, offers all): a2p5 gives ST-F-034 with ST-F-011, a3p2 gives
// ST-F-035 with ST-F-014. A card answer's pair is the one whose mechanism or effect is its statement.
// Plan 019, unit G2b: "the page the item's run happened on" is, for a companion item, the page of the companion SETUP
// it was saved on (evidence/frames.ts `setupsOf`: the `ModelShown` tab `<sim>:<page>` in view) whenever the saved
// entry's `page` is not a page of the companion (it is the host page the companion sits on, `open`). A `page` that is a
// companion page, or an item with no known setup (no `ModelShown` into its frame), is read by its `page`, as before. Was (L5 to G2b): `page` only, so a Lab span saved on the open page never
// paired on the idea path (docs/completion/016-L6d.md, 016-L9.md gap 2).
//
// Tiers (section 2.2's table): each side's item was attached or cited by the student, so each side is "attested", and
// the link is attested only (never inferred from items merely co-occurring in the record). APPROVED with the Lab's
// claims content: the owner approved what counts as a linked piece as drafted (docs/pedagogy/review/lab-link-2026-12-07.md
// row 13 (a), 2026-12-07; entered by plan 016 unit L5m; was PROPOSED, OL13). Nothing on the page reads it yet (no
// student sees it). The plan 010 evidence item for a linked piece (row 14 (a), approved with the replay re-pin) is not
// built. Pure: entries in, data out.
import type { ClaimMap, ClaimPaths, EvidenceEntry, SavedEntry } from "@hazbot/contracts";
import { attachmentsOf, wordingOf } from "../evidence/saved";
import { upgradeEntry } from "../evidence/upgrade";
import { setupPage, setupsOf } from "../evidence/frames";

export interface LinkSim {
  readonly sim: string;
  readonly map: ClaimMap;
}
export interface LinkOptions {
  // The page's own simulation (entries with no `frame`), with its dependency edges.
  readonly host: LinkSim & { readonly paths: ClaimPaths };
  // Each companion simulation and the `frame` its entries carry.
  readonly companions: readonly (LinkSim & { readonly frame: string })[];
}

export interface LinkPair {
  readonly mechanism: string;
  readonly effect: string;
  readonly edge: string;
  readonly mechanismSim: string;
  readonly effectSim: string;
}

export interface LinkedItem {
  readonly sim: string;
  // The companion frame; null for the host's own.
  readonly frame: string | null;
  readonly kind: "saved" | "run";
  // The saved item's id, or the run number. Plan 020, unit PA4: an unfinished run a card answer cites (`runPoint`) has
  // no number: its ref is `point:<startedSeq>` and it carries `unfinished: true`.
  readonly ref: string | number;
  readonly page: string | null;
  readonly unfinished?: true;
}

export interface LinkedPiece {
  readonly source: "idea" | "card";
  // The idea's wording (its first think version) or the card answer's entry.
  readonly seq: number;
  readonly statementId: string | null;
  readonly pair: LinkPair;
  readonly mechanismItems: readonly LinkedItem[];
  readonly effectItems: readonly LinkedItem[];
  readonly tiers: { readonly mechanism: "attested"; readonly effect: "attested"; readonly link: "attested" };
  // Plan 020, unit CL1: the statement (`claim-<n>`) whose wording this idea piece is, when it is one of the notebook's
  // claim cards; absent for an idea written without claim cards (every record before CL1), so those read as before.
  readonly claim?: string;
}

const revealed = (map: ClaimMap, id: string): boolean => map.claims.some((c) => c.id === id && c.reveal.kind !== "cannot-show");
const pagesInFull = (map: ClaimMap, id: string): readonly string[] => {
  const r = map.claims.find((c) => c.id === id)?.reveal;
  return r !== undefined && r.kind === "conditions" ? r.availableOn.filter((a) => a.offers === "all").map((a) => a.page) : [];
};

// Plan 019, unit G2b: every page the map names in a reveal (the simulation's pages that reveal anything).
const pagesOf = (map: ClaimMap): ReadonlySet<string> =>
  new Set(map.claims.flatMap((c) => (c.reveal.kind === "conditions" ? c.reveal.availableOn.map((a) => a.page) : [])));

// The claim pairs that link a companion and the host: an edge of the host's paths from a mechanism the companion reveals
// to a claim the host reveals and the companion has no record of (the owner's O3 (ii): a companion observation never
// reveals the host's effect claim).
export function linkPairs(options: LinkOptions): LinkPair[] {
  const out: LinkPair[] = [];
  for (const c of options.companions) {
    for (const e of options.host.paths.edges) {
      if (e.toKind !== "claim") continue;
      if (!revealed(c.map, e.from) || !revealed(options.host.map, e.to) || c.map.claims.some((x) => x.id === e.to)) continue;
      out.push({ mechanism: e.from, effect: e.to, edge: e.id, mechanismSim: c.sim, effectSim: options.host.sim });
    }
  }
  return out;
}

const ATTESTED = { mechanism: "attested", effect: "attested", link: "attested" } as const;

export function linkedPieces(entries0: readonly EvidenceEntry[], options: LinkOptions): LinkedPiece[] {
  const entries = entries0.map(upgradeEntry);
  const pairs = linkPairs(options);
  const simOfFrame = new Map(options.companions.map((c) => [c.frame, c]));
  const saved = new Map<string, SavedEntry>();
  for (const e of entries) if (e.kind === "saved") saved.set(e.item, e);
  const itemOf = (s: SavedEntry): LinkedItem => {
    const frame = s.frame ?? null;
    return { sim: frame === null ? options.host.sim : (simOfFrame.get(frame)?.sim ?? frame), frame, kind: "saved", ref: s.item, page: s.page };
  };
  // G2b: the companion page an item's run happened on: its `page` when that is a page of the companion (a guided
  // page's own record), else its setup's page, else its `page`.
  const setups = setupsOf(entries);
  const runPage = (i: LinkedItem, companion: LinkSim): string | null => {
    if (i.page !== null && pagesOf(companion.map).has(i.page)) return i.page;
    const s = i.kind === "saved" ? saved.get(String(i.ref)) : undefined;
    return (s !== undefined ? setupPage(setups.get(s.seq) ?? null, companion.sim) : null) ?? i.page;
  };
  const out: LinkedPiece[] = [];

  // Ideas: one piece per wording and pair. Plan 020, unit CL1: a statement's wordings are read the same way (each version
  // is a thinking entry and its attachments are tied to it by seq; evidence/saved.ts `wordingOf` folds a change of form
  // into the wording before it), and its piece names the statement.
  const claimOf = new Map<number, string>();
  for (const e of entries) if (e.kind === "thinking" && e.claim !== undefined) claimOf.set(e.seq, e.claim);
  const wordings: number[] = [];
  for (const e of entries) {
    if (e.kind !== "thinking" || e.box !== "think") continue;
    const w = wordingOf(entries, e.seq);
    if (w !== null && !wordings.includes(w)) wordings.push(w);
  }
  for (const w of wordings) {
    const items = attachmentsOf(entries, w)
      .map((a) => saved.get(a.item))
      .filter((s): s is SavedEntry => s !== undefined)
      .map(itemOf);
    const host = items.filter((i) => i.frame === null);
    if (host.length === 0) continue;
    for (const pair of pairs) {
      const companion = options.companions.find((c) => c.sim === pair.mechanismSim)!;
      const mech = items.filter((i) => {
        const page = i.frame === companion.frame ? runPage(i, companion) : null;
        return page !== null && pagesInFull(companion.map, pair.mechanism).includes(page);
      });
      if (mech.length === 0) continue;
      const claim = claimOf.get(w);
      out.push({ source: "idea", seq: w, statementId: null, pair, mechanismItems: mech, effectItems: host, tiers: ATTESTED, ...(claim !== undefined ? { claim } : {}) });
    }
  }

  // Card answers: the items the answer cites: a `run` is the host's run by number; plan 016, unit L6c (b): an `item` is
  // the saved item it names (of the host or of the companion its `frame` names), through `itemOf` as an idea's are.
  for (const e of entries) {
    if (e.kind !== "statement" || (e.response !== "agree" && e.response !== "disagree") || !Array.isArray(e.evidence)) continue;
    const items: LinkedItem[] = e.evidence.flatMap((r): LinkedItem[] => {
      if (r.kind === "run") return [{ sim: options.host.sim, frame: null, kind: "run" as const, ref: r.run, page: e.rung }];
      if (r.kind === "item") {
        const s = saved.get(r.item);
        return s ? [itemOf(s)] : [];
      }
      // Plan 020, unit PA4 ("2) agree - count and unfinished"): an unfinished run of the host counts as the host's run.
      if (r.kind === "runPoint") return [{ sim: options.host.sim, frame: null, kind: "run" as const, ref: `point:${r.startedSeq}`, page: e.rung, unfinished: true as const }];
      return []; // `graph`, `snapshot`: reserved, no fields (contracts engine.ts)
    });
    for (const pair of pairs) {
      if (e.statementId !== pair.mechanism && e.statementId !== pair.effect) continue;
      const companion = options.companions.find((c) => c.sim === pair.mechanismSim)!;
      const mech = items.filter((i) => i.frame === companion.frame);
      const host = items.filter((i) => i.frame === null);
      if (mech.length === 0 || host.length === 0) continue;
      out.push({ source: "card", seq: e.seq, statementId: e.statementId, pair, mechanismItems: mech, effectItems: host, tiers: ATTESTED });
    }
  }
  return out.sort((a, b) => a.seq - b.seq);
}
