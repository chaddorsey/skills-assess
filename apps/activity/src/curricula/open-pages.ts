// Plan 019, unit F5 (OD2, confirmed in plan 019 section 6a): the open page's VIEW PAGES. On a page that switches maps
// (flood's open page, `page=open&open=1`), with `open-statements=1`, the posing machinery reads the record as if each
// map were its own page: `open:past`, `open:present`, `open:future` (features/open-statements.ts rewrites the entries'
// rung for those readers only; the record itself keeps the rung `open`). A view page stands for the curriculum pages
// that use its map (the curriculum's `openPages` member, K13: curricula/geo-flood-678/open-pages.ts), so a statement,
// a claim's reveal, a triad or a move is "on" the view page when it is on any of them.
//
// On every other page `viewPagesOf(page)` is `[page]` and `onPage(list, page)` is exactly `list.includes(page)`: the
// curriculum pages read nothing new (plan 019 F5: "nothing changes on the nine curriculum pages").
//
// Data only (as the curricula are): it reads the registry's members and imports nothing from features/.
import { CURRICULA } from "./registry";

// The open-pages member (K13): host page id -> { maps: map name -> the curriculum pages that use that map }.
export interface OpenPagesMember {
  readonly [hostPage: string]: { readonly maps: { readonly [map: string]: readonly string[] } };
}

export const OPEN_VIEW_SEPARATOR = ":";

// The view page of host page `page` with map `map` in view.
export const openViewPage = (page: string, map: string): string => `${page}${OPEN_VIEW_SEPARATOR}${map}`;

// The host page and map of a view page, or null for any other page id.
export function parseViewPage(page: string): { readonly host: string; readonly map: string } | null {
  const i = page.indexOf(OPEN_VIEW_SEPARATOR);
  if (i <= 0 || i === page.length - 1) return null;
  return { host: page.slice(0, i), map: page.slice(i + 1) };
}

// The first curriculum's open-pages entry for host page `host`, or null.
export function openPagesEntry(host: string): OpenPagesMember[string] | null {
  for (const c of CURRICULA) {
    const m = c.openPages as OpenPagesMember | undefined;
    if (m !== undefined && m[host] !== undefined) return m[host]!;
  }
  return null;
}

// The curriculum pages a page stands for: a view page's map's pages; any other page itself.
export function viewPagesOf(page: string): readonly string[] {
  const v = parseViewPage(page);
  if (v === null) return [page];
  return openPagesEntry(v.host)?.maps[v.map] ?? [page];
}

// Whether `page` is among `pages`: for a view page, whether any page of its map is.
export function onPage(pages: readonly string[], page: string | null): boolean {
  if (page === null) return false;
  if (pages.includes(page)) return true;
  if (parseViewPage(page) === null) return false;
  return viewPagesOf(page).some((p) => pages.includes(p));
}
