// Entry point: the surface, the simulation's iframe, the LARA host, and the one
// place features are registered (plan Unit 3). The orchestrator owns this file.
//
// Plan 004, unit S2 (K8): the URL's `sim` and `page` choose the simulation and
// its page. Everything is created inside `start`, which runs only when both
// resolve; an unknown value shows a stated error and creates no iframe, no
// LARA host and no feature (sim-frame.ts, bootSim).
//
// Plan 004, unit S6: the page takes everything simulation-specific from the
// adapter — its title (`interactiveName`), its layout and vocabulary (checked
// here before anything is created: a table naming an anchor its vocabulary
// lacks is a stated start-up error, K3), its scripts, and whether it has the
// engine the URL asks for (`engine=causal`; features/engine.ts).
import { createBridge, createLaraHost, type LaraHost, type RecordedMessage } from "@hazbot/sim-host";
import type { AnyAnchorId, Rect, SiblingId, SimAdapter, StreamEvent, SurfaceId } from "@hazbot/contracts";
import { createSurface, type Surface } from "./surface";
import { bootSim, createSimFrame, showStartError } from "./sim-frame";
import { SIM_KEYS, simByKey } from "./sims/index";
import { mountHazbot } from "./features/hazbot";
import { mountActions, surfaceTables, type PageFamily } from "./features/actions";
import { parseFamily } from "./features/family-port";
import { resolveGuidance } from "./guidance/mode";
import { mountScript, type PageOwl } from "./features/script";
import { createOwlPort, owlOn } from "./features/owl-switch";
import { mountThinking } from "./features/thinking";
import { mountWildfireClaimTest, mountWildfireClaims, type WildfireClaims } from "./features/wildfire-claims";
import { mountStatement, type StatementPoser } from "./features/statement";
import { chooseEngine, introFlowPending, mountEngine, mountEngineCounterclaims, mountFloodChooser, startEngine } from "./features/engine";
import { mountPageChange, pageChangePort, type PageChange } from "./features/page-change";
import { mountTour } from "./features/tour-mount";
import { createNextPresenter, nextOn } from "./features/next-point";
import { mountSeedPots } from "./features/seed-pots";
import { mountAffordanceTour } from "./features/affordance-tour";
import { busyOf, mountOpening } from "./features/opening";
import { prepareContextReopen } from "./features/context";
import { mountFloodStatement } from "./features/flood-statement";
import { frameContentBox, mountClaimDock } from "./features/claim-dock";
import { mountClaimTest } from "./features/claim-test";
import { mountFloodFacts } from "./features/flood-facts";
import { mountLabFacts } from "./features/lab-facts";
import { mountFloodWords } from "./features/flood-words";
import { mountGlosses } from "./features/glosses";
import { mountVocabulary } from "./features/vocabulary";
import { mountMarks } from "./features/marks";
import { mountResources } from "./features/resources";
import { mountSavedRuns } from "./features/saved-runs";
import { erCardFigure } from "./features/er-story-views";
import { mountEvidenceSignal, signalOn } from "./features/evidence-signal";
import { defaultsChoice, mergeDefaults, openingByDefault, setPageSearch } from "./defaults";
// Plan 028, unit OG: whether the page's user is open in a users VIEW (no opening by default there).
import { currentUser } from "./users/seam";
import { loadDispute, withDisputeFamily } from "./features/dispute-switch";
import { loadQuestion, questionOn, questionPlace, reserveQuestionBand } from "./features/question-switch";
import { mountProve } from "./features/prove";
import { counterclaimFrame, mountChangeMyMind } from "./features/change-my-mind";
import { curriculumParts, simParts } from "./curricula/parts";
import { prepareCompanion } from "./features/companion";
import { mountLabBack } from "./features/lab-back";
import { withPageTargets } from "./features/page-anchors";
// Plan 030, unit U7: the intro switch (in flood's and evo's defaults profiles since plan 030 EA; intro=0 turns it off).
import { introOn, introRowsOn, introScopePages } from "./evidence/intro-sequence";
import { introScopeListOf } from "./curricula/index";
import { mountOpenView, openStatementsOn } from "./features/open-statements";
// Plan 021, unit OX4.
import { openPagesEntry } from "./curricula/open-pages";
import { mountNotebook, notebookColumn } from "./features/notebook";
// Plan 025, unit SB-A.
import { loadStoryboard, storyboardOn } from "./storyboard/switch";
import type { DrawerItem } from "./storyboard/types";
import type { SimRunRecord } from "./features/run-record";
// Plan 029, unit DU1.
import { usersOn } from "./users/switch";
// Plan 029, round 7, VIEW-saved (unit DU4): whether the page's demo user is only viewed (seam: already loaded through
// features/actions.ts; null without users), and the word said under a claim then.
import { userWord } from "./users/words";

export interface FeatureContext {
  // The page's simulation (plan 004, K8).
  readonly sim: SimAdapter;
  readonly surface: Surface;
  readonly frame: HTMLIFrameElement;
  readonly host: LaraHost;
  // The debug handle (`window.__hazbot`), for tests. A feature may add its own
  // read-only entries; everything reachable from it returns plain data.
  readonly debug: DebugHandle;
}
// A feature wires itself up from the context, once, at start.
export type Feature = (ctx: FeatureContext) => void;

// Debug handle for tests. Returns copies (plain data).
export interface DebugHandle {
  events(): readonly StreamEvent[];
  messages(): readonly RecordedMessage[];
  state(): unknown;
  rectOf(id: SurfaceId): Rect;
  [feature: string]: unknown;
}
declare global {
  interface Window {
    __hazbot?: DebugHandle;
  }
}

const app = document.getElementById("app")!;
// Plan 018, unit DF1: the defaults profile (defaults.ts), merged into the URL's parameters here, before anything
// reads them; a parameter the URL names wins. `defaults=off` in the URL, or the build-time value
// VITE_HAZBOT_DEFAULTS=off (the Playwright configuration), leaves the URL's parameters exactly as they are. From
// here on every feature reads `search` (or `pageSearch()`), never `window.location.search`. Debug: __hazbot.defaults.
const addressSearch = window.location.search;
const addressSim = simByKey(new URLSearchParams(addressSearch).get("sim"));
const defaults = mergeDefaults(
  addressSearch,
  addressSim.ok ? addressSim.key : null,
  defaultsChoice(addressSearch, import.meta.env.VITE_HAZBOT_DEFAULTS),
);
// Plan 019, unit G9: with `dispute=1` (a testing control, in no profile), `family=1` when the parameters name no
// family (features/dispute-switch.ts); without the switch the merged parameters are unchanged, byte for byte.
const search = withDisputeFamily(defaults.search);
setPageSearch(search);
// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md): with `users=1` (or a
// `user=<id>` link), the page's user is chosen and installed (users/page.ts, users/seam.ts) BEFORE `begin` creates
// any store, so every store below is that user's; then the user control. Without the switch `begin` runs at once,
// exactly as before, and nothing of users/ beyond the switch's parsing is loaded. Debug: __hazbot.users.
const begin = (): void => void bootSim(app, search, simByKey, ({ key, adapter, page, params }) => {
  const checked = surfaceTables(adapter);
  if (!checked.ok) {
    showStartError(app, checked.problems.join(" "));
    return;
  }
  // Plan 019, unit A4: the generalized API's members (curricula/parts.ts), checked as the bridge checks its own: a
  // present member of the wrong shape is a stated start-up error naming the simulation or curriculum and the member.
  try {
    simParts(adapter);
    curriculumParts(adapter.curriculum, adapter);
  } catch (e) {
    showStartError(app, e instanceof Error ? e.message : String(e));
    return;
  }
  document.title = adapter.interactiveName;
  const surface = createSurface(app);
  // Plan 020, unit CQ1: with question=1 on a page that shows a central question, the band at the top of the page is
  // reserved now, before the simulation's frame lays out (features/question-switch.ts); without the switch, nothing.
  if (questionOn(search) && questionPlace(adapter.curriculum?.questions, adapter.curriculum?.id ?? null, page.id, search).kind !== "none") reserveQuestionBand(surface.root);
  // The surface opens on the URL's page, by default the adapter's first (for
  // wildfire, rung 1: Concord's Activity 2 page 3; plan K5, OD1).
  const frame = createSimFrame(surface.simSlot, params, key, adapter.title);
  // Same task as the iframe's creation, so the listener is in place before the
  // simulation's first hello.
  const host = createLaraHost({ iframe: frame, interactiveName: adapter.interactiveName });
  const debug: DebugHandle = {
    events: () => host.events(),
    messages: () => host.messages(),
    state: () => host.state(),
    rectOf: (id: SurfaceId) => surface.rectOf(id),
  };
  window.__hazbot = debug;
  debug.defaults = { on: defaults.on, source: defaults.source, added: [...defaults.added], search: defaults.search };
  const ctx: FeatureContext = { sim: adapter, surface, frame, host, debug };
  // The evidence signal (the owner, 2026-12-10; features/evidence-signal.ts): on every simulation's page, a turned-up
  // lower-right corner that opens the summary page, and a small card that flies into it when the record gains a piece
  // of evidence. signal=1|0 decides; with neither, it follows the defaults profile (so it is off under Playwright).
  // Debug: __hazbot.evidenceSignal.
  if (signalOn(search, defaults.on)) debug.evidenceSignal = mountEvidenceSignal(key);
  // Plan 025, unit SB-E: the "Add to storyboard" buttons call the storyboard's drawer, mounted later (on demand, below);
  // late-bound, and only with storyboard=1 (without it no option is passed and nothing of the storyboard exists).
  let storyboardMount: { addToDrawer(item: DrawerItem): void } | null = null;
  const storyAdd = storyboardOn(search) ? { addToStoryboard: (item: DrawerItem) => storyboardMount?.addToDrawer(item) } : {};
  // Plan 029, round 7, VIEW-saved (unit DU4): while only viewing a demo user, the claim box says "Not saved: you are
  // viewing" where it would say "Saved."; without users or viewing, no option is passed (byte-identical).
  const claimOpts = currentUser()?.view !== undefined ? { ...storyAdd, savedWord: userWord("W-DU4-view-not-saved") } : storyAdd;
  // Plan 029, "Owner's answers (2026-12-11)" ("You can give those messages the same treatment, yes."), unit NB3: the
  // same word, only while viewing, for the saved-runs shelf, the statement card's note and Prove me wrong's message.
  // Without users or viewing it is {} and nothing is passed (byte-identical).
  const viewSaved: { readonly savedWord?: string } = currentUser()?.view !== undefined ? { savedWord: userWord("W-DU4-view-not-saved") } : {};
  let storyShelf: ReturnType<typeof mountSavedRuns> = null;

  function registerFeature(feature: Feature): void {
    feature(ctx);
  }

  // Features, registered here and nowhere else.
  // Unit 8: the bridge into the simulation (window.__hazbot.bridge).
  const bridge = createBridge(frame, adapter);
  registerFeature((c) => {
    c.debug.bridge = bridge;
  });
  // Units 4, 5: Hazbot on the stage. Units 7, 9: the record and the single gate.
  const hazbot = mountHazbot(surface);
  // The family (task D1, plan 2026-11-20-002 "Family-ready pass"), only when the
  // URL carries family= (family=1, or ids like family=chick,rabbit); loaded on
  // demand, so without the switch none of it exists. Debug: __hazbot.family.
  // On every simulation page (plan 003 amendment 68, owner ruling 2026-12-01).
  // Plan 008, unit A2: it is also the page's family capability: the dispatcher
  // realises the family actions through it, and without it refuses them
  // ("this page has no family"). Unit A3: every pick of a sign is recorded.
  // The family is loaded where it always was (below, after the engine); the
  // dispatcher is handed a promise of it now.
  const familyParam = new URLSearchParams(search).get("family");
  let familyLoaded: (loading: PageFamily["loading"]) => void = () => {};
  const family: PageFamily | undefined = familyParam
    ? {
        ids: parseFamily(familyParam),
        loading: new Promise<Awaited<PageFamily["loading"]>>((resolve, reject) => {
          familyLoaded = (loading) => loading.then(resolve, reject);
        }),
      }
    : undefined;
  // Plan 016, unit L2 (K15): a companion simulation on this page, as tabs within one stage, only when the URL carries
  // companion=<sim>:<page> and the page's curriculum declares it (features/companion.ts; refused with a stated reason
  // otherwise, and nothing of it is created). Its prefixed anchors join the actions' vocabulary, and an action at the
  // model not in view is refused; so it is prepared before the actions and put on the page after them. Without the
  // switch nothing of it exists and the actions are as before. Debug: __hazbot.companion, __hazbot.companionRefused.
  const companion = prepareCompanion(ctx, page.id, search, (k) => simByKey(k));
  // Plan 021, unit OX5 (OX-D14 (a)): with tour=1, our page's own controls (the central question, the notebook) join the
  // actions' vocabulary as page anchors `page:<name>`, located on our page (features/page-anchors.ts), for a page tour
  // that names them (flood's `tour-open`). Without tour=1 the targets are the companion's exactly, as before.
  // Plan 021, unit OX4 (OX-D2 (b)), merged: the same page anchors also on an open page with question=1 and
  // open-statements=1, so Hazbot's wordless point at `page:question` (the situations' R-question,
  // features/question-point.ts) is located there. One source for the anchor: features/page-anchors.ts.
  const questionPoint = questionOn(search) && openStatementsOn(search) && openPagesEntry(page.id) !== null;
  // Plan 030, unit U7: with intro=1, the intro sequence's page anchor `page:save-run` (features/page-anchors.ts
  // INTRO_PAGE_ANCHORS) as well, for the wordless point at "Save this run". Without it, exactly as before.
  // Plan 033, unit M1: with a guidance mode, the places of our page Hazbot may attend to for guidance as well
  // (guidance/page-anchors.ts). Without a `guidance` parameter, exactly as before.
  const paged = withPageTargets(companion?.targets, ctx.sim.vocabulary, search, undefined, questionPoint, introOn(search), nextOn(search), resolveGuidance(search).mounted);
  if (paged.refused !== null) debug.pageAnchorsRefused = paged.refused;
  const actions = mountActions(ctx, bridge, hazbot, page.id, family, paged.targets);
  companion?.mount(actions.record);
  // Unit 11: an authored script, when the URL asks for one (?script=fixture-cross),
  // from the simulation's own scripts. Plan 008, unit A5: and the page's family,
  // whose picks are the page predicate `family.signPicked`.
  // The owl (docs/completion/034-OWL.md): the family member that asks, only when the URL carries owl=1
  // (features/owl-switch.ts); loaded on demand below, so without the switch none of it exists and `owlAsk` and
  // `owlLeave` are refused ("this page has no owl"). The dispatcher and the script are handed a promise of it now.
  // Debug: __hazbot.owl.
  type LoadedOwl = Awaited<ReturnType<typeof import("./features/owl").mountOwl>>;
  let owlLoaded: (loading: Promise<LoadedOwl>) => void = () => {};
  const owl: (PageOwl & { readonly loading: Promise<LoadedOwl> }) | undefined = owlOn(search)
    ? {
        loading: new Promise<LoadedOwl>((resolve, reject) => {
          owlLoaded = (loading) => loading.then(resolve, reject);
        }),
      }
    : undefined;
  if (owl) actions.bindOwl(createOwlPort(owl.loading));
  const script = mountScript(actions.dispatcher, host, adapter, search, family, owl);
  debug.script = () => ({ name: script.name, running: script.run !== null, errors: script.errors });
  // Unit E4: the thinking box, only when the URL carries engine=causal (plan KE1).
  // Unit E7: the pedagogical engine, under the same switch. Without it nothing
  // of the engine is created and the surface behaves exactly as at M1.
  // Plan 004, unit S6: and only when the simulation has that engine; a
  // simulation without one refuses `engine=causal` and creates nothing of it.
  // Plan 007, unit T3: the statement card, beside the thinking box and under
  // the same switch (amendment 2); window.__hazbot.statement poses one.
  // Plan 007, unit T5: the engine poses statements through that card.
  // Plan 007, unit T6: with the family on the page, a sibling poses them
  // instead, holding a sign with the words, through the dispatcher.
  let statementPoser: StatementPoser | null = null;
  // Plan 030 WA: wildfire's claim cards when mounted (features/wildfire-claims.ts), for "Test this".
  let wildfireClaims: WildfireClaims | null = null;
  // Plan 009, unit M2: the page's wordless tour, only when the URL carries
  // tour=1 (features/tour.ts). It plays at each page entry, for a page whose
  // simulation has a `tour-<page>` script; while it waits or plays the engine
  // does nothing (its `busy`), and when it ends the engine reads the record
  // again. Without the switch nothing of it exists. Debug: __hazbot.tour.
  let pageChangeControl: PageChange | null = null;
  let engineForTour: { evaluate(): void } | null = null;
  // Plan 010, unit C11: the pre-simulation opening, on the first page of the simulation's
  // first activity (features/opening.ts). It comes first (the owner's Q7):
  // while it is up the engine does nothing (its `busy`, with the tour's) and
  // the tour waits for its dismissal; on dismissal the engine reads the record
  // again. It is put on the page once every feature below is mounted.
  // Plan 028, unit OG (plan 028 section 10, the owner 2026-12-11): shown BY DEFAULT, in the modal, with the defaults
  // profile on and not in a users view (defaults.ts `openingByDefault`), once per record (until its `dismissed` entry);
  // `opening=modal|beside` in the URL asks for a form and `opening=0` turns it off. Was: "only when the URL carries
  // opening=modal or opening=beside ... Without the switch nothing of it exists and the tour and engine are as before."
  // Off (the profile off, or opening=0, or not its page, or dismissed): nothing of it exists, as before.
  // Debug: __hazbot.opening.
  const opening = mountOpening(ctx, actions.record, page.id, () => engineForTour?.evaluate(), search, openingByDefault(defaults.on, currentUser()?.view !== undefined));
  const tour = mountTour(ctx, actions, bridge, () => pageChangeControl?.status().loading ?? false, () => engineForTour?.evaluate(), search, opening?.whenDismissed, paged.targets?.vocabulary);
  // Plan 012, unit G14: an affordance tour chosen at page load, only when the
  // URL carries affordance=<id> (features/affordance-tour.ts). It plays as a
  // page tour does, once, when the page is ready; while it waits or plays the
  // engine does nothing (its `busy`), and when it ends the engine reads the
  // record again. Without the switch nothing of it exists. Debug:
  // __hazbot.affordanceTour.
  const affordanceTour = mountAffordanceTour(ctx, actions, bridge, page.id, () => pageChangeControl?.status().loading ?? false, () => engineForTour?.evaluate(), search, opening?.whenDismissed);
  // Plan 016, unit L7: the model-tab tour (`tour:model-tab`), only on a page with a companion and only when the URL
  // carries tour=model-tab (features/companion.ts). It plays as a page tour does, once, when the page is ready; while
  // it waits or plays the engine does nothing. Without both switches nothing of it exists. Debug:
  // __hazbot.modelTabTour.
  const modelTabTour = companion?.mountTour(ctx, actions, bridge, page.id, () => pageChangeControl?.status().loading ?? false, () => engineForTour?.evaluate(), search, opening?.whenDismissed) ?? null;
  // Plan 020, unit CX1: with context=1 (in no profile), the opening's modal also carries the page's context deck
  // (features/context.ts, through mountOpening above), and a small control re-opens the activity's deck. While a
  // re-opened deck is up the engine does nothing, as while the opening is up. Without the switch it is null and
  // busyOf is given exactly what it was before. Debug: __hazbot.context, __hazbot.contextReopen.
  const contextReopen = prepareContextReopen(ctx, actions.record, page.id, search, () => opening?.busy() ?? false);
  const busy = contextReopen ? busyOf(tour, opening, affordanceTour, modelTabTour, contextReopen) : busyOf(tour, opening, affordanceTour, modelTabTour);
  const engine = startEngine(chooseEngine(search, adapter), ctx, {
    thinking: () => {
      // Plan 020, unit WF3 (plan 025 round 6, WF-claims): with notebook=1, the claim cards (the same component as
      // flood's) take the place of wildfire's own thinking box (features/wildfire-claims.ts); otherwise its box, as before.
      // Plan 030 WA: the mounted cards are kept for "Test this" (mountWildfireClaimTest below; was: the result unused).
      wildfireClaims = mountWildfireClaims(ctx, actions.record, page.id, search, claimOpts);
      if (!wildfireClaims) mountThinking(ctx, actions.record);
      statementPoser = mountStatement(
        ctx,
        actions.record,
        family ? { siblings: family.ids, dispatch: (request) => actions.dispatcher.dispatch(request) } : undefined,
        search,
        viewSaved,
      );
    },
    engine: () => mountEngine(ctx, actions, statementPoser, busy),
  });
  // Plan 009, unit M4: the student's "Next page" control (A2P3, A2P4, A2P5,
  // Concord's order: amendment 10), under the same switch, in its own cell of
  // the surface below Hazbot's home. It reloads the simulation with the next
  // page's parameters between runs; the record carries on. Debug:
  // window.__hazbot.pageChange. Unit M5: `nextbutton=0` hides the button, and
  // the same change is the action `nextPage`, realised through it.
  // Plan 005, unit V2: the student saves a run or a paused moment, and finds
  // it on the shelf as a card, under the same switch (B7), in our page's own
  // column beside Hazbot's home, outside the thinking region. Only the student
  // saves or removes; nothing reacts to a save but, with intro=1 only, plan
  // 030's two uses (the intro save point's drop, the intro triad's selection
  // and posing; plan 030 "Owner's answers", B9 Q11). The picture comes through the
  // bridge (`bridge.capture`, V0's method). The page control's status line is
  // told when a finished run is not saved (B5). Debug: __hazbot.savedRuns.
  if (engine) {
    // Plan 020, unit WF2 (the owner's answer 6, "Yes -- same component"): with notebook=1 (in flood's defaults profile since plan 021 OX5; not wildfire's), the
    // thinking region goes into a left column built as flood's is, the shelf is mounted in it, and the notebook moves
    // both into its Claims and Runs tabs (features/notebook.ts). Without the switch `notebookColumn` is null and the
    // shelf is mounted exactly as before. Debug: __hazbot.notebook.
    const nbColumn = notebookColumn({ root: surface.root, claims: surface.thinking, search });
    // Plan 005, V7: and the run hook (`bridge.run`, patch 0005), read at a save.
    const savedRuns = mountSavedRuns(ctx, actions.record, bridge.capture, { run: bridge.run, ...(nbColumn ? { host: nbColumn } : {}), ...storyAdd, ...viewSaved });
    storyShelf = savedRuns;
    const wildfireNotebook = nbColumn ? mountNotebook({ column: nbColumn, claims: surface.thinking, shelf: nbColumn.querySelector<HTMLElement>(":scope > .saved-runs"), search, debug }) : null;
    // Plan 020, unit CC1: the same dock as flood's (below) for the engine's statement card, when the notebook is mounted.
    const wildfireCard = (statementPoser as StatementPoser | null)?.card ?? null;
    if (nbColumn && wildfireCard) mountClaimDock({ search, notebook: wildfireNotebook, column: nbColumn, root: surface.root, simSlot: surface.simSlot, card: wildfireCard, debug });
    // Plan 030 WA (the owner's round-10 R10-wf-arc = here; C-adapt = test-this): "Test this" on wildfire's answered
    // statement card, the same control and words as flood's, only with intro on and the claim cards mounted
    // (features/wildfire-claims.ts mountWildfireClaimTest); otherwise nothing changes. Debug: __hazbot.claimTest.
    mountWildfireClaimTest({ search, card: wildfireCard, claims: wildfireClaims, notebook: wildfireNotebook, debug });
    // Plan 016, unit L6c: a companion frame's runs join the shelf (features/companion.ts).
    if (savedRuns) companion?.attachShelf(savedRuns);
    const pageChange = mountPageChange(
      ctx,
      actions.record,
      (statementPoser as StatementPoser | null)?.card ?? null,
      search,
      savedRuns ? () => savedRuns.unsavedEndedRun() : undefined,
    );
    if (pageChange) actions.bindPageChange(pageChangePort(pageChange));
    pageChangeControl = pageChange;
  }
  engineForTour = engine;
  // Plan 010, unit C13: plan 007's statement card on flood pages, only when
  // the URL carries statements=1 (features/flood-statement.ts). Plan 019, unit A4: on any simulation without an
  // engine whose curriculum declares statements for its pages, through the one card mount (features/statement-mount.ts). Flood has no
  // engine: a statement is posed only through window.__hazbot.statement.pose,
  // within the page's rules. Without the switch nothing of it is created.
  // Plan 018, unit FS1: with signs=1 and family= as well, a sibling poses every flood statement on a sign.
  // Plan 019, unit F5: on the open flood page, only when the URL carries open-statements=1 (features/open-statements.ts):
  // the card's posing rules and the situations' chooser read the record with each map as its own page, so the
  // statements of the curriculum pages that use the map in view are posed at the moments the situations table raises
  // (OD2, plan 019 6a). The record is unchanged. Without the switch nothing of it exists. Debug: __hazbot.openStatements.
  const openView = mountOpenView(ctx, actions.record, page.id, new URLSearchParams(params).get("preset"), search);
  const floodStatement = mountFloodStatement(
    ctx,
    actions.record,
    page.id,
    search,
    family ? { siblings: family.ids, dispatch: (request) => actions.dispatcher.dispatch(request) } : undefined,
    // Plan 016, unit L6c (b): the companion simulations, whose saved runs the card's picker offers (only with companion=).
    companion?.sims,
    openView,
    viewSaved,
  );
  // Plan 014, unit P1: the flood chooser, only on a flood page whose URL
  // carries both claims=1 and model=recorded:<name> naming a flood file
  // (features/engine.ts mountFloodChooser): a recorded file's picks, checked
  // against the flood claims menu, carried out at its triggers; a posing goes
  // through the card above (statements=1). Without both switches nothing of
  // it is created. Debug: __hazbot.floodChooser.
  // Plan 018, units P4, RC1 and RC2: resource cards, the "about this model" note, and the family's risk claims,
  // only when the URL carries resources=1 on a flood page (features/resources.ts): cards and the note in a tray
  // opposite our column, opened in a larger view only by the student's click; Hazbot ushers each card in with a
  // wordless point; the family (with family=) holds approved statements on signs; words only through the wording
  // table (none without drafts=1 while every row is a draft); never a correction. RC2 removed recurrence (the
  // `recurrence-claims` dispute and the `recurrence` card; the owner, 2026-12-06). Mounted before the chooser, which
  // schedules its offers when situations=1 mounts. Debug: __hazbot.resources.
  const resources = mountResources(ctx, actions.record, page.id, search, { ...(family ? { siblings: family.ids } : {}), dispatch: (request) => actions.dispatcher.dispatch(request) });
  // Plan 020, unit PW1: the "Prove me wrong" card at the bottom right, only when the URL carries prove=1 (with
  // statements=1) on a flood page (features/prove.ts); the situations table's chooser poses counterclaims in it (row
  // R-prove) when situations=1 mounts. Without the switch nothing of it exists. Debug: __hazbot.prove.
  // Plan 021, unit OX4 (gap G9): on the open page, with the open view, the card reads each map as its own page.
  // Plan 024, unit CM1 (CM-D2): with cmm=1 a family sibling poses the counterclaim at its "Change my mind" table and
  // the student argues back in a panel (features/change-my-mind.ts); the PW1 card is then NOT mounted (cmm=1 wins over
  // prove=1, features/cmm-switch.ts `counterclaimFrame`). Without cmm=1 the line below it runs exactly as before.
  // Debug: __hazbot.cmm, __hazbot.cmmRefused.
  const prove =
    counterclaimFrame(search) === "cmm"
      ? mountChangeMyMind(ctx, actions.record, page.id, search, { ...(family ? { family } : {}), dispatch: (request) => actions.dispatcher.dispatch(request), ...(openView !== null ? { view: openView } : {}) })
      : mountProve(ctx, actions.record, page.id, search, { ...(openView !== null ? { view: openView } : {}), ...viewSaved });
  // Plan 031 iteration 2, I2-T2: and the page's busy, so no situation acts while a tour plays (the a1p7 tour's early Start).
  const floodChooser = mountFloodChooser(ctx, actions, page.id, search, floodStatement, resources?.offers ?? null, openView, prove, busy);
  // Plan 031 unit M (M1): on a page whose engine chooses the moves (wildfire), "Change my mind"'s counterclaims are
  // scheduled on the engine's page (features/engine.ts mountEngineCounterclaims); null and nothing created without the
  // engine, the session or a counterclaim port. (Evolution Readiness's go through its situations, in mountFloodChooser.)
  mountEngineCounterclaims(ctx, actions, prove);
  // Plan 011, unit F4: flood's facts and snapshot on window.__hazbot.flood,
  // only when the URL carries facts=1 (features/flood-facts.ts). Nothing reads
  // it to act. Unit F7: under the same switch, each run's time course is read
  // from the simulation's own datasets at its natural end and recorded (one
  // `time-course` entry per run). Without the switch nothing of it is created.
  // Plan 018, unit F2: with tiers=1 as well, the page also keeps unfinished
  // runs' series (a read-only incremental read once a second while a run is
  // running; a whole read at a pause) and records them at pauses and cuts.
  mountFloodFacts(ctx, actions.record, page.id, search);
  // Plan 016, unit L4: under the same switch, on a simulation whose facts member reads its state in the frame (the
  // Lab water model's), reads of the model's state at a pause, a cut and a seen-enough moment are recorded
  // (features/lab-facts.ts; `time-course` entries with `sim: "lab"`). Debug: __hazbot.labFacts.
  mountLabFacts(ctx, actions.record, page.id, search);
  // Plan 011, unit F8: under the same switch, a free-text box with no sentence
  // frame on flood pages (features/flood-words.ts); each saved version is a
  // `thinking` entry with a null frame. Debug: __hazbot.floodWords.
  const floodWords = mountFloodWords(ctx, actions.record, page.id, search, claimOpts);
  // Plan 018, unit P3: glosses and keys at first use, only when the URL carries
  // glosses=1 on a flood page (features/glosses.ts): a caption beside the
  // anchor first used, once a visit, never over an anchor; words only through
  // the wording table (none without drafts=1 while every row is a draft). It
  // writes nothing and dispatches nothing. Debug: __hazbot.glosses.
  mountGlosses(ctx, bridge, actions.record, page.id, search);
  // Plan 028, unit OG (plan 028 section 10): under the same switch, glosses anchored by term in the page's own text, on a
  // curriculum with a `vocabulary` (Evolution Readiness's twelve approved glosses; features/vocabulary.ts). None on any
  // other curriculum: nothing is created. It writes nothing and dispatches nothing. Debug: __hazbot.vocabulary.
  mountVocabulary({ vocabulary: adapter.curriculum?.vocabulary, search, debug });
  // Plan 019, unit W1m (the owner's "all recommendations", 2026-12-07, item 4): under the same switch, the simulation's
  // display marks (its adapter member `marks`; flood's: a wordless point at the graph's peak, one at the Maps tab the
  // first time the map shows, the simulation's own permeability key kept visible while that layer is on, and the key
  // under the graph). Interface elements only: nothing written, nothing dispatched (features/marks.ts). Debug:
  // __hazbot.marks.
  mountMarks(ctx, bridge, actions.record, page, search, { ...(opening ? { after: opening.whenDismissed } : {}), busy });
  // Plan 018, unit RR1: saved runs, the shelf and the replay viewer on a simulation with no engine whose adapter
  // declares them (`runPhase` and the `runRecord` member; flood since RR1), only once our column is there (flood:
  // statements=1 or the free-text box, facts=1; both are in the defaults profile). Unit RR1b (the owner's placement,
  // plan 018 "Amendment 2026-12-06 (owner: plan 019 answered; flood's saved-runs shelf placement)"): directly under
  // the thinking region ("What I think"), at the column's full width. The thinking region (the same element, its
  // children kept) and the shelf go into one stack, `.surface-left` (index.html says how it sizes). A simulation with
  // an engine keeps plan 005's rule (B7): only with its engine, above, and wildfire's placement. Only the student
  // saves, removes or replays; nothing reacts to a save but, with intro=1 only, plan 030's two uses (the intro save
  // point is dropped by a save; the intro triad is selected and posed after one: plan 030 "Owner's answers", B9 Q11,
  // features/intro-sequence.ts). Debug: __hazbot.savedRuns.
  const ourColumn = surface.root.dataset.statements === "flood" || surface.root.dataset.words === "flood";
  let floodShelf: ReturnType<typeof mountSavedRuns> = null;
  if (!adapter.engine && adapter.runRecord && adapter.runPhase && ourColumn) {
    surface.root.dataset.saved = "flood";
    const left = document.createElement("div");
    left.className = "surface-left";
    left.dataset.testid = "left-column";
    surface.root.append(left);
    left.append(surface.thinking);
    // Plan 031 unit H (H5): Evolution Readiness's run cards draw the page's graphs (features/er-story-views.ts erCardFigure).
    const cardFigure = key === "evolution-readiness" ? { cardFigure: erCardFigure } : {};
    const shelf = mountSavedRuns(ctx, actions.record, bridge.capture, { run: bridge.run, host: left, ...storyAdd, ...viewSaved, ...cardFigure });
    // Plan 016, unit L6c: the shelf takes one source per frame: a companion frame's (its run phase, run hook, capture
    // and frame) is supplied by features/companion.ts once the frame exists (docs/completion/016-L6c.md).
    if (shelf) companion?.attachShelf(shelf);
    floodShelf = shelf;
    storyShelf = shelf;
    // Plan 020, unit NB1: the notebook shell, only when the URL carries notebook=1 (in flood's defaults profile since plan 021 OX5; was: in no profile; its words were
    // drafts, so it also needs drafts=1): the column's thinking region and shelf, moved (not re-created) into a lined
    // notebook with Claims and Runs tabs and an expand drawer (features/notebook.ts). Without the switch it returns at
    // once and nothing on the page changes. Debug: __hazbot.notebook, __hazbot.notebookRefused.
    const notebook = mountNotebook({ column: left, claims: surface.thinking, shelf: left.querySelector<HTMLElement>(":scope > .saved-runs"), search, debug });
    // Plan 020, unit CC1: with the notebook mounted, the claim card (the page's statement card) sits in a floating dock
    // just right of the notebook, at the top of the simulation, under the central question, with sparkles
    // (features/claim-dock.ts). Without the notebook it returns null and the card stays in the column. Debug:
    // __hazbot.claimDock.
    // Plan 028, unit FX: on a simulation whose layout names its content box (`dockContent`: Evolution Readiness only), the
    // dock keeps off that box; every other simulation passes nothing and is placed as before.
    const dockContent = (adapter.layout as { readonly dockContent?: unknown }).dockContent;
    const contentOpts = typeof dockContent === "string" ? { content: () => frameContentBox(frame, dockContent), contentFrame: frame } : {};
    if (floodStatement?.card) mountClaimDock({ search, notebook, column: left, root: surface.root, simSlot: surface.simSlot, card: floodStatement.card, debug, ...contentOpts });
    // Plan 021, unit OX9: "Test this" on an answered statement card, opening a new "I think" card in "My claims", only
    // with the claim cards mounted and the W-CT words shown here (all draft: drafts=1); otherwise nothing changes
    // (features/claim-test.ts). Debug: __hazbot.claimTest, __hazbot.claimTestRefused.
    if (floodStatement?.card && floodWords?.cards) mountClaimTest({ search, card: floodStatement.card, cards: floodWords.cards, notebook, debug });
  }
  // Plan 019, unit F6 (OD10): the student's "Next page" control on a simulation with no engine whose curriculum has a
  // page order (flood: Concord's order, curricula/geo-flood-678), only when the URL carries nextpage=1
  // (features/page-change.ts `mountPageChange` refuses it otherwise). The same control as wildfire's (between runs
  // only, by the simulation's own run lifecycle; refused while the page's statement card waits for an answer; the
  // record carries on with one `rung` entry); the same words. Without the switch nothing of it exists. Debug:
  // window.__hazbot.pageChange. Plan 019, unit F6b: on flood the change is a full page navigation (the address with
  // the next page, every other switch kept; the record persists), so every feature above mounts afresh on the new
  // page; the load reached by it writes no second `rung` entry (features/page-arrival.ts, features/actions.ts).
  if (!adapter.engine) {
    const pageChange = mountPageChange(ctx, actions.record, floodStatement?.card ?? null, search, floodShelf ? () => floodShelf!.unsavedEndedRun() : undefined);
    if (pageChange) actions.bindPageChange(pageChangePort(pageChange));
    pageChangeControl = pageChange;
  }
  // Plan 031, unit W6 (the owner: "From a Lab page, there should be a Back to the Activity page -- Next Page happens from
  // there."): on a page with no Next page whose curriculum face names the activity page it belongs to (the Lab's a2p5 and
  // a3p2), "Back to the Activity" in Next page's place, with back=1 (the Lab's profile). Debug: __hazbot.labBack.
  if (!pageChangeControl) mountLabBack({ search, curriculum: adapter.curriculum, page: page.id, host: surface.root, debug });
  if (familyParam) {
    // Plan 021, unit T2: the gate, for the debug handle's changeMyMind (dispatched as source script).
    // Plan 030 EA (R5-covered = fix): with intro on, on a page of the intro scope, where the layout says the family stands
    // (`introFamilySlots`, Evolution Readiness's); otherwise null (slotsOver, as before).
    const introPlace = (adapter.layout as { readonly introFamilySlots?: { readonly left: number; readonly right: number; readonly hand?: "R" | "L" } }).introFamilySlots;
    const scopeList = adapter.curriculum ? introScopeListOf(adapter.curriculum) : undefined;
    // Plan 030 WP (named edit; was: on every page of the intro scope): only on a page of the intro scope where an intro
    // row is offered (introRowsOn), so on wildfire's a2p4 (in the scope, IW-6 offered on a2p3 only: the owner's
    // WR2-a2p4) the family stands where it always has. Evolution Readiness unchanged: its rows are offered on both a1p3
    // and a1p4.
    const offeredHere = scopeList !== undefined && introRowsOn(adapter.curriculum?.introTriads ?? [], page.id, scopeList, adapter.curriculum?.questions?.pages).length > 0;
    const familyPlace = introOn(search) && introPlace !== undefined && scopeList !== undefined && introScopePages(scopeList).includes(page.id) && offeredHere ? introPlace : null;
    familyLoaded(import("./features/family").then((m) => m.mountFamily(ctx, hazbot, familyParam, (request) => actions.dispatcher.dispatch(request), familyPlace)));
  }
  // Plan 033, unit G2 (docs/completion/033-G2.md): guidance, only when the URL carries a known `guidance=` mode other
  // than off (guidance/mode.ts); loaded on demand, so without the switch none of it exists and the page is unchanged.
  // In this build it only observes: a passive journal beside the record, nothing shown, dispatched or timed.
  // Debug: __hazbot.guidance, __hazbot.guidanceRefused.
  const guidance = resolveGuidance(search);
  if (guidance.problem !== null) debug.guidanceRefused = guidance.problem;
  const guidanceMounted = guidance.mounted
    ? import("./features/guidance").then(async (m) => {
        // Unit G5 (docs/completion/033-G5.md): the page's own server is asked once what this session may do. Only
        // `guidance=pilot`, with the server's permission, a reviewer code and the arm `glance`, can deliver; then the
        // one reviewed gesture goes through the engine's ladder under a hard ceiling (engine `startBounded`).
        const prepared = await m.prepareGuidance({
          resolved: guidance,
          entries: actions.record.entries(),
          sessionId: actions.record.sessionId,
          sim: key,
          page: page.id,
          merged: search,
          hasBoundedStart: engine !== null,
          hasOwl: owl !== undefined,
          fetchFn: typeof fetch === "function" ? (input, init) => fetch(input, init) : null,
          storage: (() => {
            try {
              return window.sessionStorage;
            } catch {
              return null;
            }
          })(),
        });
        return m.mountGuidance({
          record: actions.record,
          sim: key,
          page: page.id,
          resolved: prepared.resolved,
          debug,
          search,
          server: prepared.server,
          // Unit T1 (docs/completion/033-T1.md): where the tutor window sits, when the session has a tutor route.
          tutorAnchor: () => surface.rectOf("sim"),
          // Unit Q1 (docs/completion/033-Q1.md): on a page with the owl, a question of the reviewed allowlist may be
          // asked through the page's single gate (source `rules`), and a "Not now" is heard from the owl's own event.
          owl: owl !== undefined,
          // Unit C1 (docs/completion/033-C1.md): how the chooser's menu looks at the page. A simulation control is there
          // when its anchor is found; a place of our page when its element is connected and has a size; a graph line
          // when the record says the graph is open and that zone was in the latest run.
          targets: {
            anchor: (id: string) => (paged.targets?.anchorRect(id) ?? bridge.anchorRect(id as AnyAnchorId)).found,
            element: (selector: string) => {
              const el = document.querySelector(selector);
              const r = el?.getBoundingClientRect();
              return !!el && el.isConnected && !!r && r.width > 0 && r.height > 0;
            },
            graphLine: (series: string) => {
              let open = false;
              let zones = 0;
              for (const e of actions.record.entries()) {
                if (e.kind !== "student-event") continue;
                if (e.name === "ChartTabShown") open = true;
                else if (e.name === "ChartTabHidden") open = false;
                else if (e.name === "SimulationStarted") zones = Array.isArray((e.data as { zones?: unknown } | null)?.zones) ? (e.data as { zones: unknown[] }).zones.length : 0;
              }
              const n = Number(/^zone(\d)$/.exec(series)?.[1] ?? "0");
              return open && n >= 1 && n <= zones;
            },
          },
          // A gesture on Wildfire rides the engine's ladder; elsewhere Hazbot attends through the gate.
          hazbotGestures: key === "wildfire-model" ? engine !== null : true,
          // Unit M1 (docs/completion/033-M1.md): the page's family, when it has one (`family=`).
          ...(family ? { family: family.ids } : {}),
          onOwlDismissed: (listener) => {
            const heard = (e: Event): void => {
              const seq = (e as CustomEvent<{ askedSeq: number | null }>).detail?.askedSeq;
              if (typeof seq === "number") listener(seq);
            };
            window.addEventListener("owl:dismissed", heard);
            return () => window.removeEventListener("owl:dismissed", heard);
          },
          ...(engine !== null || owl !== undefined || family !== undefined
            ? {
                delivery: {
                  startBounded: (intent, o) => (engine !== null ? engine.startBounded(intent, o) : { ok: false, reason: "invalid-request", detail: "this page has no engine" }),
                  cancelBounded: (k, r) => (engine !== null ? engine.cancelBounded(k, r) : false),
                  ...(owl !== undefined
                    ? {
                        askOwl: async (q: { readonly text: string; readonly picture: string | null }) => {
                          const action = q.picture === null ? ({ type: "owlAsk", presenter: "sibling", text: q.text } as const) : ({ type: "owlAskPicture", presenter: "sibling", text: q.text, picture: q.picture } as const);
                          const outcome = await actions.dispatcher.dispatch({ source: "rules", action }).accepted;
                          return outcome.ok ? { ok: true as const, seq: outcome.seq } : { ok: false as const, reason: outcome.code };
                        },
                      }
                    : {}),
                  // Unit M1: a sign or a triad through the page's single gate, with the existing family actions (the
                  // siblings enter, then ONE showSigns in the layout statement signs use); and their leaving.
                  ...(family !== undefined
                    ? {
                        showSigns: async (signs: readonly { readonly sibling: string; readonly idea: string; readonly text: string }[]) => {
                          const siblings = signs.map((x) => x.sibling) as SiblingId[];
                          const enter = await actions.dispatcher.dispatch({ source: "rules", action: { type: "familyEnter", siblings } }).completed;
                          if (!enter.ok) return { ok: false as const, reason: enter.code };
                          const shown = await actions.dispatcher.dispatch({ source: "rules", action: { type: "showSigns", presenter: "sibling", signs: signs.map((x) => ({ sibling: x.sibling as SiblingId, idea: x.idea, text: x.text })), layout: "stagger" } }).accepted;
                          return shown.ok ? { ok: true as const, seq: shown.seq } : { ok: false as const, reason: shown.code };
                        },
                        dismissSigns: (siblings: readonly string[]) => void actions.dispatcher.dispatch({ source: "rules", action: { type: "familyLeave", siblings: siblings as SiblingId[] } }),
                      }
                    : {}),
                  // Unit M1: Hazbot attends to a place of our page outside the ladder (the native move attend:hazbot):
                  // he goes there, the place pulses, he points; and lets go.
                  attend: async (anchor: string) => {
                    const id = anchor as AnyAnchorId;
                    const moved = await actions.dispatcher.dispatch({ source: "rules", action: { type: "moveTo", target: { kind: "anchor", id } } }).accepted;
                    if (!moved.ok) return { ok: false as const, reason: moved.code };
                    void actions.dispatcher.dispatch({ source: "rules", action: { type: "pulse", anchor: id } });
                    void actions.dispatcher.dispatch({ source: "rules", action: { type: "pointAt", target: { kind: "anchor", id } } });
                    return { ok: true as const, seq: moved.seq };
                  },
                  release: () => {
                    void actions.dispatcher.dispatch({ source: "rules", action: { type: "clearPulse" } });
                    void actions.dispatcher.dispatch({ source: "rules", action: { type: "goHome" } });
                  },
                  schedule: (fn, ms) => {
                    const t = window.setTimeout(fn, ms);
                    return () => window.clearTimeout(t);
                  },
                  now: () => Date.now(),
                },
              }
            : {}),
        });
      })
    : null;
  void guidanceMounted?.catch((e: unknown) => console.warn("guidance could not be mounted:", e));
  if (owl) owlLoaded(import("./features/owl").then((m) => m.mountOwl(ctx, hazbot, actions.record, page.id, (request) => actions.dispatcher.dispatch(request))));
  // The inspector (docs/completion/inspector.md), only when the URL carries
  // inspect=1; loaded on demand, so without the switch none of it exists.
  if (new URLSearchParams(search).get("inspect") === "1") {
    void import("./features/inspector/mount").then((m) =>
      m.mountInspector({ record: actions.record, engine, debug, sim: key, ...(floodChooser ? { floodChooser: () => floodChooser.status() } : {}) }),
    );
  }
  // Plan 019, unit G9 (the owner, 2026-12-08: a subtle button "to trigger a family dispute at any given time", "actually
  // lower right"): the dispute button, only when the URL carries dispute=1; loaded on demand, so without the switch
  // none of it exists (features/dispute-switch.ts, features/dispute.ts). Debug: __hazbot.dispute.
  void loadDispute(search, () => import("./features/dispute"))?.then((m) => m.mountDispute({ debug }));
  // Plan 020, unit CQ1 (the owner: "The question should stay at the top center of the screen."): the central question,
  // only when the URL carries question=1; loaded on demand, so without the switch none of it exists (features/
  // question-switch.ts, features/question.ts). Read from the curriculum's K16 member; a curriculum without it shows
  // nothing (__hazbot.questionRefused). Debug: __hazbot.question.
  // Plan 020, unit CL1: with notebook=1 too, the claims the student attaches to the question are listed under it
  // (features/claim-cards.ts `bindQuestion`, into the band's `cq-attached` slot).
  const questionView = loadQuestion(search, () => import("./features/question"))?.then((m) => {
    const view = m.mountQuestion({ root: surface.root, curriculum: adapter.curriculum, record: actions.record, page: page.id, search, debug });
    if (view && floodWords?.cards) floodWords.cards.bindQuestion(view.el);
    // Plan 031, unit W1: and wildfire's claim cards (features/wildfire-claims.ts), so a posted claim is a pill there too.
    else if (view && wildfireClaims?.cards) wildfireClaims.cards.bindQuestion(view.el);
    return view;
  });
  // Plan 025, unit SB-A (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D1..D7): the storyboard, a full-page
  // graph-paper notebook shared by every page of the curriculum (stored in localStorage under `storyboard:<curriculum
  // id>`, never in the record), toggled by an icon at the upper right; only when the URL carries storyboard=1 on a page
  // whose curriculum has a run-card face. Loaded on demand, so without the switch none of it exists. Until SB-B, SB-C
  // and SB-D merge, cards, tiles, the annotator and the sources are the stand-ins in storyboard/placeholders.ts.
  // Debug: __hazbot.storyboard.
  // Unit SB-E: the real pieces (storyboard/live.ts: SB-B's cards, SB-C's annotator, SB-D's sources with SB-F's moment
  // from the replay and views providers). A curriculum whose simulation has a run-card face (flood; its Lab companion
  // through `frameViews`) or a views provider (wildfire: storyboard/views.ts `wildfireStoryViews`).
  const storyCurriculum = adapter.curriculum?.id ?? null;
  const storyFace = Boolean((adapter.runRecord as SimRunRecord | undefined)?.card.face);
  const storyWildfire = key === "wildfire-model";
  // Plan 028, unit SB (docs/completion/028-SB.md; docs/handoff/025-storyboard-for-evolution-readiness.md): Evolution
  // Readiness's views provider (features/er-story-views.ts `erStoryViews`), loaded with the storyboard.
  const storyEvo = key === "evolution-readiness";
  if (storyCurriculum !== null && (storyFace || storyWildfire || storyEvo)) {
    void loadStoryboard(search, () => Promise.all([import("./storyboard/live"), import("./storyboard/views"), storyEvo ? import("./features/er-story-views") : Promise.resolve(null)]))?.then(([live, views, evo]) => {
      storyboardMount = live.mountLiveStoryboard({
        search,
        curriculum: storyCurriculum,
        record: actions.record,
        sim: ctx.sim,
        page: page.id,
        shelf: storyShelf?.story ?? null,
        // Plan 028, unit SB: Evolution Readiness's provider (was: wildfire's for every simulation with no face).
        ...(storyFace ? {} : { views: evo ? evo.erStoryViews : views.wildfireStoryViews }),
        frameViews: { lab: views.labStoryViews },
        // Plan 025 round 5, SB-replay-other (unit SB-G): a card whose run was made on another page links to that page
        // through the activity's own page change (features/page-change.ts `changeTo`: one `rung` entry, the arrival
        // mark, the reload), only on a simulation with no engine (flood: a full page navigation, so the storyboard
        // mounts afresh on the new page) and only where that control exists (nextpage=1, in flood's profile).
        ...(!adapter.engine && pageChangeControl ? { goToPage: (p: string) => pageChangeControl?.changeTo(p) ?? false } : {}),
        // Plan 025 round 6, SB-link-quiet (unit SB-H): the link is quiet while that change would be refused (the same
        // control's `canChangeTo`), and is told when the control is updated.
        ...(!adapter.engine && pageChangeControl ? { pageNav: { canChangeTo: (p: string) => pageChangeControl?.canChangeTo(p) ?? false, onUpdate: (fn: () => void) => pageChangeControl?.onUpdate(fn) ?? (() => undefined) } } : {}),
        debug,
      });
    });
  }
  // Plan 031 iteration 3, I3-T6 (features/seed-pots.ts): the flower boxes ringed in turn at the first press of a seed
  // button, on a simulation whose layout declares `seedPots` (Evolution Readiness); pots=0 turns it off.
  mountSeedPots({ frame, layout: adapter.layout, bridge, search, debug });
  // Plan 031 iteration 2, I2-P1 (features/next-point.ts): with next=1 (in every family's defaults profile) and the page's
  // Next page control, Hazbot points at the control once a visit when the page's gauge is met. Debug: __hazbot.next.
  if (nextOn(search) && pageChangeControl) {
    const control = pageChangeControl;
    const next = createNextPresenter({
      record: actions.record,
      page: page.id,
      lifecycle: ctx.sim.runLifecycle,
      control: () => {
        const s = control.status();
        return { next: s.next, enabled: s.enabled && s.shown };
      },
      // Plan 031 iteration 3, I3-F7: the point also waits while the first-time flow is pending on the page (a save point
      // held or owed, the intro triad owed, the attach guide active, the celebration playing: features/engine.ts
      // introFlowPending). Given through this page-side `busy`, so features/next-point.ts (unit T's) is unchanged.
      busy: () => busy?.() === true || introFlowPending(debug),
      dispatch: (request) => actions.dispatcher.dispatch(request as never),
    });
    debug.next = { status: () => JSON.parse(JSON.stringify(next.status())) as unknown, check: () => next.check(), point: () => next.point() };
  }
  opening?.attach();
  contextReopen?.attach();
  // Plan 020, unit CX1, with CQ1: with question=1 and a band on this page, the re-open control moves beside the central
  // question (the band's aside); without question=1 (or no band on the page) it stays on the simulation's header strip.
  if (contextReopen) void questionView?.then((v) => v && contextReopen.moveTo(v.aside()));
});
if (usersOn(search)) void import("./users/page").then((u) => u.startUsers("activity", addressSim.key, SIM_KEYS, begin));
else begin();
