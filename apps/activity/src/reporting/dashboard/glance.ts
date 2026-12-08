// Plan 019, unit G8: the dashboard's at-a-glance arrangement (docs/completion/019-G8.md). A pure function of the
// DashboardView (./model.ts): it groups the critical-thinking indicators by the rubric's subskills, classifies each
// indicator into one display state, finds the highest provisional level per subskill and overall, and writes the
// one-line summary. It computes no level and reads no record: every level here is one the model already carries.
//
// The systems-reasoning profile is arranged separately and carries evidence counts only. Ruling S5: it has no level,
// so nothing in its cards is a level, a ladder or a level state.
import { CRITICAL_THINKING_RUBRIC } from "@hazbot/contracts";
import { CRITICAL_THINKING } from "@hazbot/reporting";
import { STATUS_WORDS, type DashboardView, type FrameworkView, type IndicatorStatus, type IndicatorView, type ItemView } from "./model";

// The four levels, lowest first, in the rubric's own order and words.
export const LEVELS: readonly string[] = CRITICAL_THINKING.levels;

// One display state per critical-thinking indicator. "level" is the only state drawn in the level colours; the
// others are drawn so that none can be mistaken for a level (outlined, hatched, grey).
export type TileState = "level" | "seen" | "not-yet-seen" | "no-opportunity" | "opportunity-unknown";
export const TILE_WORDS: { readonly [S in TileState]: string } = {
  level: "provisional level",
  seen: "seen, no level yet",
  "not-yet-seen": STATUS_WORDS["not-yet-seen"],
  "no-opportunity": STATUS_WORDS["no-opportunity"],
  "opportunity-unknown": STATUS_WORDS["opportunity-unknown"],
};
export const NEEDS_MODEL_BADGE = "needs a model (K4)";
export const NO_LEVEL_YET = "no level yet";

export function tileState(ind: Pick<IndicatorView, "status" | "level">): TileState {
  if (ind.level !== null) return "level";
  return ind.status;
}

// The level's position in LEVELS, -1 when there is none (or the name is not one of the four).
export const levelIndex = (level: string | null | undefined): number => (level == null ? -1 : LEVELS.indexOf(level));

export interface TileView {
  readonly key: string;
  readonly id: string;
  readonly name: string;
  readonly state: TileState;
  readonly words: string;
  readonly level: string | null;
  readonly levelIndex: number;
  readonly items: number;
  readonly needsModel: boolean;
  readonly status: IndicatorStatus;
}

export interface Highest {
  readonly level: string;
  readonly index: number;
  // The indicators at that level, in rubric order.
  readonly indicators: readonly string[];
}

export interface SubskillCard {
  readonly id: number;
  readonly name: string;
  readonly highest: Highest | null;
  // "highest: Analyzing" or "no level yet".
  readonly headline: string;
  readonly tiles: readonly TileView[];
}

export interface SystemsCard {
  readonly key: string;
  readonly id: string;
  readonly name: string;
  readonly status: IndicatorStatus;
  readonly words: string;
  readonly items: number;
  // Pages (rated ones) that gave a chance for it.
  readonly pagesWithChance: number;
}

export interface Glance {
  readonly framework: FrameworkView | null;
  readonly total: number;
  readonly levelled: number;
  readonly highest: Highest | null;
  readonly summary: string;
  // "5 seen · 2 not yet seen · …", counting each indicator once by its status (a levelled indicator is seen).
  readonly counts: string;
  readonly subskills: readonly SubskillCard[];
  readonly systems: { readonly framework: FrameworkView; readonly cards: readonly SystemsCard[] } | null;
}

function highestOf(tiles: readonly TileView[]): Highest | null {
  let best = -1;
  for (const t of tiles) best = Math.max(best, t.levelIndex);
  if (best < 0) return null;
  return { level: LEVELS[best]!, index: best, indicators: tiles.filter((t) => t.levelIndex === best).map((t) => t.id) };
}

export function summaryLine(total: number, levelled: number, highest: Highest | null): string {
  const head = `${levelled} of ${total} indicator${total === 1 ? "" : "s"} ${levelled === 1 ? "has" : "have"} a provisional level`;
  return highest === null ? head : `${head}; highest: ${highest.level} (${highest.indicators.join(", ")})`;
}

const ORDER: readonly IndicatorStatus[] = ["seen", "not-yet-seen", "no-opportunity", "opportunity-unknown"];
export function countsLine(indicators: readonly Pick<IndicatorView, "status">[]): string {
  return ORDER.map((s) => [s, indicators.filter((i) => i.status === s).length] as const)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => `${n} ${STATUS_WORDS[s]}`)
    .join(" · ");
}

function tileOf(ind: IndicatorView): TileView {
  const state = tileState(ind);
  return {
    key: ind.key,
    id: ind.id,
    name: ind.name,
    state,
    words: state === "level" ? `${TILE_WORDS.level}: ${ind.level!.level}` : TILE_WORDS[state],
    level: ind.level?.level ?? null,
    levelIndex: levelIndex(ind.level?.level),
    items: ind.items.length,
    needsModel: ind.notRuled.some((n) => n.needsModel),
    status: ind.status,
  };
}

export function buildGlance(v: Pick<DashboardView, "frameworks">): Glance {
  const ct = v.frameworks.find((f) => f.hasLevels) ?? null;
  const tiles = (ct?.indicators ?? []).map(tileOf);
  const byId = new Map(tiles.map((t) => [t.id, t]));
  const subskills: SubskillCard[] = CRITICAL_THINKING_RUBRIC.subskills.map((s) => {
    const mine = CRITICAL_THINKING_RUBRIC.indicators.filter((i) => i.subskill === s.id).flatMap((i) => (byId.has(i.id) ? [byId.get(i.id)!] : []));
    const highest = highestOf(mine);
    return { id: s.id, name: s.name, highest, headline: highest === null ? NO_LEVEL_YET : `highest: ${highest.level}`, tiles: mine };
  });
  const levelled = tiles.filter((t) => t.levelIndex >= 0).length;
  const highest = highestOf(tiles);
  const sr = v.frameworks.find((f) => !f.hasLevels) ?? null;
  return {
    framework: ct,
    total: tiles.length,
    levelled,
    highest,
    summary: summaryLine(tiles.length, levelled, highest),
    counts: countsLine(ct?.indicators ?? []),
    subskills,
    systems:
      sr === null
        ? null
        : {
            framework: sr,
            cards: sr.indicators.map((i) => ({
              key: i.key,
              id: i.id,
              name: i.name,
              status: i.status,
              words: STATUS_WORDS[i.status],
              items: i.items.length,
              pagesWithChance: i.pages.filter((p) => p.state === "opportunity").length,
            })),
          },
  };
}

// Every item that bears on an indicator, once, in record order (time, then id), with the indicators it bears on.
export function evidenceLog(frameworks: readonly FrameworkView[]): { readonly item: ItemView; readonly on: readonly string[] }[] {
  const out = new Map<string, { item: ItemView; on: string[] }>();
  for (const f of frameworks)
    for (const ind of f.indicators)
      for (const item of ind.items) {
        const row = out.get(item.id) ?? { item, on: [] };
        row.on.push(ind.id);
        out.set(item.id, row);
      }
  return [...out.values()].sort((a, b) => a.item.at - b.item.at || (a.item.id < b.item.id ? -1 : a.item.id > b.item.id ? 1 : 0));
}

// The indicator a detail panel shows, by key, from the current view (null when the view no longer has it).
export function indicatorByKey(frameworks: readonly FrameworkView[], key: string): { framework: FrameworkView; indicator: IndicatorView } | null {
  for (const f of frameworks) for (const i of f.indicators) if (i.key === key) return { framework: f, indicator: i };
  return null;
}
