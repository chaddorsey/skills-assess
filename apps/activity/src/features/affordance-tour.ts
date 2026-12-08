// Plan 012, unit G14: an AFFORDANCE TOUR, chosen at page load. With
// `affordance=<id>` in the page's URL, Hazbot plays the wordless tour of that
// affordance (a setting, tool or display a G3 reveal condition names; the
// generated table packages/contracts/src/claims/claim-affordances.ts, read from the
// page's curriculum since plan 019 A2; authored
// in docs/pedagogy/store/authored/affordances-<sim>.json) once the page is
// ready, exactly as a page tour of plan 009 plays (features/tour.ts): it waits
// from the page's `rung` entry until Hazbot, the bridge and the tour's targets
// are settled on screen (tour-mount.ts readyFor), plays through the script
// runner with every action a dispatcher request of source `script`, and stops
// at the student's first act on the simulation (Hazbot's pulse cleared, Hazbot
// home). It plays once, on the page the URL opens; a page entered later has no
// affordance tour.
//
// This is the menu's `tour:affordance` move set going by a chooser at page
// load (the `script` channel, as flood's demonstration script is chosen;
// plan 012 G12): nothing here decides to play a tour, and nothing plays one
// by rule. Without the switch nothing of it is created.
//
// Refused, with a stated reason on window.__hazbot.affordanceTourRefused and
// nothing dispatched: a simulation with no affordance table; an id that is no
// affordance of the simulation; an affordance with no tour (no anchor); a page
// where its targets do not exist; `tour=1` on the same page (one tour at a
// time).
//
// Words: the tour scripts have only wordless actions (createTour refuses a
// script that has any: wordlessOnly), and while one waits or plays `busy()`
// is true, so the engine (when mounted) starts nothing and poses nothing.
//
// Debug: window.__hazbot.affordanceTour.status() (plain data: the affordance,
// the page, the tour's state and visits, and how its wait ended).
import { draftMembersRefusal } from "./scaffold-words";
import type { Bridge } from "@hazbot/sim-host";
import type { AffordanceEntry } from "@hazbot/contracts";
import type { FeatureContext } from "../main";
import type { Actions } from "./actions";
import { createTour, tourOn, tourScriptName, type Tour } from "./tour";
import { readyFor, type Readiness } from "./tour-mount";
import { pageSearch } from "../defaults";
import { curriculumOf } from "../curricula/index";

export const AFFORDANCE_PARAM = "affordance";
export const affordanceParam = (search: string): string | null => new URLSearchParams(search).get(AFFORDANCE_PARAM);

// Plan 019, unit A2: the affordance table is the simulation's curriculum's (`claims.affordances`), not a table keyed by
// the simulation. A simulation whose curriculum has no claims member (or reaches none of its pages) has none.
const tableOf = (sim: string): readonly AffordanceEntry[] | null => curriculumOf(sim)?.claims?.affordances ?? null;

// The tour to play for `id` on `page` of simulation `sim`, or why there is none.
export function affordanceTourFor(sim: string, id: string, page: string): { readonly ok: true; readonly entry: AffordanceEntry; readonly script: string } | { readonly ok: false; readonly reason: string } {
  const table = tableOf(sim);
  if (table === null) return { ok: false, reason: `affordance=${id} is refused: the simulation "${sim}" has no affordance table` };
  const entry = table.find((a) => a.id === id);
  if (!entry) return { ok: false, reason: `affordance=${id} is refused: no affordance of ${sim} has that id (${table.map((a) => a.id).join(", ")})` };
  if (entry.tour === null) return { ok: false, reason: `affordance=${id} is refused: it has no tour (no anchor; docs/pedagogy/review/affordance-tours.md)` };
  if (!entry.pages.includes(page)) return { ok: false, reason: `affordance=${id} is refused: its tour's targets are not on page ${page} (its pages: ${entry.pages.join(", ")})` };
  return { ok: true, entry, script: entry.tour };
}

export function mountAffordanceTour(
  ctx: FeatureContext,
  actions: Pick<Actions, "record" | "dispatcher" | "hazbotReady" | "locate" | "frameBox">,
  bridge: Pick<Bridge, "ready">,
  page: string,
  loading: () => boolean,
  onIdle: () => void,
  search: string = pageSearch(),
  // The pre-simulation opening's dismissal, when it is on (as mountTour's `after`): the opening comes first.
  after?: Promise<void>,
): Tour | null {
  const id = affordanceParam(search);
  if (id === null) return null;
  if (tourOn(search)) {
    ctx.debug.affordanceTourRefused = `affordance=${id} is refused: tour=1 is on (one tour at a time)`;
    return null;
  }
  // Plan 016, unit L5: a curriculum whose claims are proposed (the Lab face's, OL13) plays their tours only with drafts=1.
  // Plan 016, unit L5m: the tour reads the claims member's affordances (and the claim -> affordances table), which may
  // be proposed on their own: the Lab face's are (unit L7's tours sheet) after the owner approved its map and paths
  // on 2026-12-07 (was: ["claims"] only). Plan 019, unit M2: the owner approved the Lab's tours (G2 mark 4=A), so the Lab
  // face no longer lists these parts in `drafts` and this refuses nothing there; the check stays for any curriculum that
  // lists them.
  const proposed = curriculumOf(ctx.sim.key);
  const draftRefusal = proposed !== null ? draftMembersRefusal(proposed, ["claims", "claims.affordances", "claims.claimAffordances"], search, `affordance=${id}`) : null;
  if (draftRefusal !== null) {
    ctx.debug.affordanceTourRefused = draftRefusal;
    return null;
  }
  const found = affordanceTourFor(ctx.sim.key, id, page);
  if (!found.ok) {
    ctx.debug.affordanceTourRefused = found.reason;
    return null;
  }
  // The page tour's machinery, given one script: this page's affordance tour.
  const scripts = { [tourScriptName(page)]: found.script };
  const readiness: Readiness[] = [];
  const readyNow = readyFor(ctx, actions, bridge, loading, scripts, readiness);
  const tour = createTour({
    record: actions.record,
    stream: ctx.host,
    scripts,
    vocabulary: ctx.sim.vocabulary,
    // Plan 019, unit M2: the simulation's own student acts (absent: tour.ts DEFAULT_STUDENT_ACTS, wildfire's).
    ...(ctx.sim.studentActs ? { studentActs: ctx.sim.studentActs } : {}),
    dispatch: (request) => actions.dispatcher.dispatch(request),
    cancelOwner: (owner) => actions.dispatcher.cancelOwner(owner),
    ready: after ? (name: string): Promise<void> => after.then(() => readyNow(name)) : readyNow,
    onIdle,
  });
  ctx.debug.affordanceTour = { status: () => JSON.parse(JSON.stringify({ affordance: id, page, ...tour.status(), readiness })) as unknown };
  return tour;
}
