// The simulation's iframe: same origin, at /sim/<key>/index.html?<page parameters>
// (plan 004, K8: every bundle, wildfire's included, lives in public/sim/<key>/).
// No `allowfullscreen`, and fullscreen denied by Permissions Policy (plan K1:
// Concord's fullscreen button must not render, so it cannot fullscreen the
// simulation out from under our overlays).
//
// Which simulation and page: the URL's `sim` (default wildfire-model) and `page`
// (default the adapter's first page). An unknown value of either is a stated
// error, and nothing is started: no iframe, no LARA host, no feature (bootSim).
//
// This module does not import the registry (`sims/index.ts`): the wildfire
// adapter imports SIM_TITLE from here, so a runtime import would be a cycle.
// The lookup is passed in; only its type is imported.

import type { SimAdapter, SimPage } from "@hazbot/contracts";
import type { SimLookup } from "./sims/index";

// Rung 1: Concord's Activity 2 page 3 parameters with `hazbotRules` removed
// (plan K5). A placeholder until Unit 6's rung table is swapped in at merge.
export const RUNG1_PARAMS =
  "preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false" +
  "&showBurnIndex=false&forestWithSuppressionAvailable=false&showZoneLines";

export const SIM_TITLE = "Wildfire simulation";

// The default simulation's key. The registry's DEFAULT_SIM_KEY is the same
// value (sim-frame.test.ts checks); repeated here for the cycle noted above.
const DEFAULT_FRAME_SIM = "wildfire-model";

export const simUrl = (params: string, key: string = DEFAULT_FRAME_SIM): string => `/sim/${key}/index.html?${params}`;

// Creates the iframe inside `slot` with its `src` already set, which the LARA
// host needs (it takes the target origin from `src`). Create the host in the
// same task, before the simulation can say hello.
export function createSimFrame(
  slot: HTMLElement,
  params: string = RUNG1_PARAMS,
  key: string = DEFAULT_FRAME_SIM,
  title: string = SIM_TITLE,
): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  iframe.className = "sim-frame";
  iframe.dataset.testid = "sim-frame";
  iframe.title = title;
  // Leaving out `allowfullscreen` is not enough for a same-origin frame: the
  // Permissions Policy default for `fullscreen` is 'self', so the frame could
  // still go fullscreen and Concord's button would render. Deny it outright.
  iframe.allow = "fullscreen 'none'";
  iframe.src = simUrl(params, key);
  slot.appendChild(iframe);
  return iframe;
}

// Plan 005, unit V8 (K13): the replay viewer's SECOND frame of the simulation,
// with its own test id. It is given no LARA host, so it is wired to nothing:
// whatever it logs reaches no record (R14). It is `inert` (no focus, no
// pointer): the student works the replay through the viewer's own controls,
// never the replay instance's buttons. Fullscreen is denied as for the live
// frame. The caller removes it (closing the viewer destroys it).
//
// Plan 019, unit N3: `interactive` when the simulation declares a replay view
// (evidence/run-record.ts `SimReplayView`): its query then turns on the
// simulation's replay mode, in which its own patch disables every control that
// would change the run, so the student may flip its tabs, open a gauge and
// move the camera as in a live run. Without one, inert as before.
export const REPLAY_FRAME_TESTID = "replay-frame";
export function createReplayFrame(
  slot: HTMLElement,
  query: string,
  key: string = DEFAULT_FRAME_SIM,
  title: string = SIM_TITLE,
  o: { readonly interactive?: boolean } = {},
): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  iframe.className = "replay-frame";
  iframe.dataset.testid = REPLAY_FRAME_TESTID;
  iframe.title = title;
  iframe.allow = "fullscreen 'none'";
  if (o.interactive) {
    iframe.dataset.interactive = "true";
  } else {
    iframe.inert = true;
    iframe.tabIndex = -1;
  }
  iframe.src = simUrl(query, key);
  slot.appendChild(iframe);
  return iframe;
}

// Plan 016, unit L2 (K15, features/companion.ts): a companion simulation's frame in the same stage slot as the page's
// own, created on the student's first press of its tab (no cost for a student who never opens it), then kept and hidden
// when not shown. Same origin, at /sim/<key>/index.html?<its page's query> (the Lab: `interactive=<name>`, 016-L0.md);
// fullscreen denied as for the live frame. Unlike the replay frame it is a live model the student works.
export const COMPANION_FRAME_TESTID = "companion-frame";
export function createCompanionFrame(slot: HTMLElement, query: string, key: string, title: string, page: string): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  iframe.className = "companion-frame";
  iframe.dataset.testid = COMPANION_FRAME_TESTID;
  iframe.dataset.sim = key;
  iframe.dataset.page = page;
  iframe.title = title;
  iframe.allow = "fullscreen 'none'";
  iframe.src = simUrl(query, key);
  slot.appendChild(iframe);
  return iframe;
}

// What the page will load, resolved from its URL before anything is created.
export type FrameResolution =
  | {
      readonly ok: true;
      readonly key: string;
      readonly adapter: SimAdapter;
      readonly page: SimPage;
      // The page's query string, without "?".
      readonly params: string;
    }
  | { readonly ok: false; readonly message: string };

// `search` is `location.search`. `lookup` is the registry's `simByKey`.
// An empty `page=` is a page that was given, and is unknown.
export function resolveFrame(search: string, lookup: (key?: string | null) => SimLookup): FrameResolution {
  const q = new URLSearchParams(search);
  const sim = lookup(q.get("sim"));
  if (!sim.ok) return { ok: false, message: sim.message };
  const { adapter } = sim;
  const list = adapter.pages.list;
  const asked = q.get("page");
  // Plan 020, unit PA3: a retired page id (one half of a combined page) loads the page that now serves it
  // (SimPages.retired; flood's is contracts FLOOD_RETIRED_PAGES), so an old link keeps working and the record is
  // written under the surviving id.
  const wanted = asked !== null && adapter.pages.retired?.[asked] !== undefined ? adapter.pages.retired[asked]! : asked;
  // Plan 018, unit P2: a page behind a switch exists only with `<param>=1`.
  // Plan 031, unit S (S3): no page named opens the simulation's `first` page when it declares one (Evolution
  // Readiness: its curriculum's first page, a1p3), else the first of its list. Was: always `list[0]`.
  const page =
    wanted === null
      ? ((adapter.pages.first !== undefined ? list.find((p) => p.id === adapter.pages.first) : undefined) ?? list[0])
      : (list.find((p) => p.id === wanted) ??
        adapter.pages.behindSwitch?.find((s) => s.page.id === wanted && q.get(s.param) === "1")?.page);
  if (page === undefined) {
    const known = list.map((p) => p.id).join(", ");
    return {
      ok: false,
      message:
        wanted === null
          ? `The simulation "${sim.key}" has no pages.`
          : `Unknown page "${wanted}" for the simulation "${sim.key}". Known pages: ${known}.`,
    };
  }
  return { ok: true, key: sim.key, adapter, page, params: adapter.pages.query(page) };
}

// The stated error that replaces the page when `sim` or `page` is unknown.
export function showStartError(root: HTMLElement, message: string): HTMLElement {
  const el = document.createElement("p");
  el.className = "start-error";
  el.dataset.testid = "start-error";
  el.setAttribute("role", "alert");
  el.textContent = message;
  root.replaceChildren(el);
  return el;
}

// Resolves the URL and either calls `start` (which creates the iframe, the
// host and the features) or shows the stated error and calls nothing.
export function bootSim<T>(
  root: HTMLElement,
  search: string,
  lookup: (key?: string | null) => SimLookup,
  start: (frame: Extract<FrameResolution, { ok: true }>) => T,
): T | null {
  const resolved = resolveFrame(search, lookup);
  if (!resolved.ok) {
    showStartError(root, resolved.message);
    return null;
  }
  return start(resolved);
}
