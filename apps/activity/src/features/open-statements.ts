// Plan 019, unit F5: the open flood page's statements, behind the switch `open-statements=1` (off by default; plan 019
// 6a: it joins flood's defaults profile at DF3, not here). OD2, confirmed in plan 019 section 6a: on the open page,
// "the statements of the curriculum pages that use the map in view, at the same moments a2p1 uses (seen-enough moments,
// pauses past the peak)".
//
// How (docs/completion/019-F5.md):
//  - The curriculum's `openPages` member (K13, curricula/geo-flood-678/open-pages.ts) names, for the open page, the
//    curriculum pages that use each map (from pages.json's `preset`).
//  - The simulation's facts member's `openView` (sims/flooding-model/open-view.ts) reads the map in view from the record
//    alone (the page's preset at each load, then each `TimePeriodChanged`) and gives the record as the posing machinery
//    reads it: each map is a page of its own, the VIEW PAGE `open:<map>` (curricula/open-pages.ts).
//  - The card's posing rules (features/flood-statement.ts) and the situations table's chooser (features/engine.ts
//    mountSituations: the trigger reader, the situations, the scheduler and the flood external) are given that view.
//    So the moments are those every page's situations table raises (the same rows and the curriculum's D3 to D10, as on
//    a2p1), and a statement, a claim's reveal, a triad or a move is on the view page when it is on any page of its map
//    (curricula/open-pages.ts `onPage`).
//  - The record itself is never changed: every entry keeps the rung `open`; nothing is written that was not written
//    before. Without the switch, or on any other page, nothing of this exists.
//
// Debug: __hazbot.openStatements ({ page(), map(), pages() }), or __hazbot.openStatementsRefused (a stated reason).
import type { EvidenceEntry } from "@hazbot/contracts";
import { curriculumFor, resolveSim } from "../curricula/index";
import { openPagesEntry, openViewPage, viewPagesOf, type OpenPagesMember } from "../curricula/open-pages";
import type { FeatureContext } from "../main";

export const OPEN_STATEMENTS_PARAM = "open-statements";
export const openStatementsOn = (search: string): boolean => new URLSearchParams(search).get(OPEN_STATEMENTS_PARAM) === "1";

// The facts member's open view (sims/flooding-model/facts/index.ts `openView`), as this feature reads it.
interface OpenViewMember {
  entries(entries: readonly EvidenceEntry[], host: string, preset: string, viewPage: (map: string) => string): EvidenceEntry[];
  mapInView(entries: readonly EvidenceEntry[], host: string, preset: string): string | null;
}
const isOpenViewMember = (x: unknown): x is OpenViewMember =>
  typeof x === "object" && x !== null && typeof (x as OpenViewMember).entries === "function" && typeof (x as OpenViewMember).mapInView === "function";

// The record as the posing machinery reads it on the open page.
export interface OpenView {
  readonly host: string;
  // The entries with each map as its own view page (a copy; the record is unchanged).
  entries(raw: readonly EvidenceEntry[]): readonly EvidenceEntry[];
  // The view page of the map in view now (`open:<map>`), or the host page when no map is in view.
  page(raw: readonly EvidenceEntry[]): string;
  // A record whose reads are the view's and whose writes go to `record` itself.
  record<R extends { entries(): readonly EvidenceEntry[]; subscribe(listener: (entry: EvidenceEntry) => void): () => void }>(record: R): R;
}

export function createOpenView(host: string, preset: string, member: OpenViewMember): OpenView {
  const viewPage = (map: string) => openViewPage(host, map);
  // One copy per length of the record (the record only grows; a different array is read afresh).
  let memo: { raw: readonly EvidenceEntry[]; length: number; out: readonly EvidenceEntry[] } | null = null;
  const entries = (raw: readonly EvidenceEntry[]): readonly EvidenceEntry[] => {
    if (memo !== null && memo.raw === raw && memo.length === raw.length) return memo.out;
    const out = member.entries(raw, host, preset, viewPage);
    memo = { raw, length: raw.length, out };
    return out;
  };
  const page = (raw: readonly EvidenceEntry[]): string => {
    const map = member.mapInView(raw, host, preset);
    return map === null ? host : viewPage(map);
  };
  return {
    host,
    entries,
    page,
    record(record) {
      const viewed = Object.create(record) as typeof record;
      Object.defineProperties(viewed, {
        entries: { value: () => entries(record.entries()) },
        subscribe: {
          value: (listener: (entry: EvidenceEntry) => void) =>
            record.subscribe((e) => {
              // The viewed entry of the same seq (another listener may have appended after it before this one runs).
              const v = entries(record.entries());
              let i = v.length - 1;
              while (i >= 0 && v[i]!.seq !== e.seq) i--;
              listener(i >= 0 ? v[i]! : e);
            }),
        },
      });
      return viewed;
    },
  };
}

// Called from main.ts on every page. Null, and nothing created, unless the URL carries open-statements=1; refused with
// a stated reason unless the page is an open page of the simulation's curriculum (its `openPages` member) and the
// simulation's facts member has an open view.
export function mountOpenView(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  record: { entries(): readonly EvidenceEntry[] },
  page: string,
  preset: string | null,
  search: string,
): OpenView | null {
  if (!openStatementsOn(search)) return null;
  const refuse = (reason: string): null => {
    ctx.debug.openStatementsRefused = reason;
    console.warn(reason);
    return null;
  };
  const member = curriculumFor(ctx.sim)?.openPages as OpenPagesMember | undefined;
  // Plan 020, unit PA2 (the owner, 2026-12-08: "agree -- only on open page"): the switch is read only on an open page;
  // on any other page it does nothing and says nothing (the path audit flagged the refusal on every curriculum page as
  // noise). Was: refused with "open-statements=1 is refused: page <page> is not an open page of this simulation's
  // curriculum". The other two refusals below are unchanged.
  if (member === undefined || member[page] === undefined) return null;
  const openView = (resolveSim(ctx.sim)?.facts as { readonly openView?: unknown } | undefined)?.openView;
  if (!isOpenViewMember(openView)) return refuse(`open-statements=1 is refused: the simulation "${ctx.sim.key}" has no open view in its facts member`);
  if (preset === null || openPagesEntry(page)?.maps[preset] === undefined) return refuse(`open-statements=1 is refused: the page's preset (${String(preset)}) is not one of its maps`);
  const view = createOpenView(page, preset, openView);
  ctx.debug.openStatements = {
    page: () => view.page(record.entries()),
    map: () => openView.mapInView(record.entries(), page, preset),
    pages: () => [...viewPagesOf(view.page(record.entries()))],
  };
  return view;
}
