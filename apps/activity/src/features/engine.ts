// Unit E7: the pedagogical engine on the surface (plan KE1). Mounted from
// main.ts only when the page URL carries `engine=causal`; without it this
// module's mount is never called and nothing of the engine exists.
//
// Plan 004, unit S6 (K1, K7, amendment 69): the URL asks for an engine by name
// (`engine=causal`), and the page's simulation says which engine it has, by
// name, in its adapter's `engine` member (wildfire: `{ name: "causal" }`; the
// member names the engine rather than importing it, because only this module
// may import `engine/index`). A simulation without the member — flood,
// Connected Bio — has none: `engine=causal` there constructs nothing, mounts
// no thinking box, and is refused with a stated reason (chooseEngine,
// startEngine). The inspector, when open, states that the simulation has no
// engine (features/inspector/mount.ts, S4).
//
// This file is the engine's only DOM: the page's CARD at the top of the
// thinking region (plan amendments 43, 46, 47), where the ACTIVITY — never
// Hazbot — puts a question with statements to pick from, or one plain
// sentence. Everything else is engine/index.ts, which this wires to the real
// record, dispatcher, clock and timers.
//
// The card:
//  - a question: its words, two to four statements as buttons, the last of
//    which ("Something else…") opens a free-entry line instead of answering,
//    and a "Not now" control that dismisses it (recorded as an answer with no
//    choice and no text);
//  - a sentence: its words and an "OK" control that only hides it.
// It is in the DOM only while shown, as the first child of the thinking
// region, so the region is exactly the thinking box otherwise. Every control
// is a real button or input, in tab order, with an accessible name; what is
// shown is also announced through a polite live region.
import type { OpenView } from "./open-statements";
import { draftMembersRefusal, scaffoldWording } from "./scaffold-words"; // Plan 028 SI: + scaffoldWording
import { ENGINE_TIMING, FLOOD_CLAIM_MAP, FLOOD_FIRST_RUN_TARGET, FLOOD_PROPOSAL_TRIGGERS, WILDFIRE_TRIADS, type ClaimMap, type Curriculum, type EvidenceEntry, type IntroTriadRow, type PageSwitch, type SimAdapter, type SimRunLifecycle, type Target, type TriadRow } from "@hazbot/contracts";
import { createEngine, type Engine, type EngineUi } from "../engine/index";
import { WILDFIRE_STATEMENT_POLICY } from "../engine/policy/causal";
import { guidanceOwnsEngine } from "../guidance/mode";
import { acrossRunWordsFor } from "./engine-words";
import { cardsOn } from "./cards-switch";
import { predictOn } from "./predict-switch";
import { createExternal, type External } from "../engine/external/propose";
import { createWildfireSituationsSource, type WildfireSituationsMember } from "../engine/external/wildfire-situations";
import { RECORDED_PROPOSALS } from "../engine/external/library";
import { createRecordedProposer, modelParam, parseRecordedFile, type RecordedProposer } from "../engine/external/recorded";
import { createFloodExternal, type FloodLadderPorts, type FloodPoser } from "../engine/external/flood";
import { createFloodSituationsSource, type FloodArcPresenter, type FloodIntroPresenter, type FloodProvePresenter, type FloodResourcePresenter } from "../engine/external/flood-situations-source";
// Plan 030 Part C: the arc after the intro pages.
import { ARC_POINT_HOLD_MS, createArcPresenter } from "./arc";
import { arcStagesOf } from "../evidence/arc-stages";
// Plan 030, unit U8: the intro sequence (only with intro=1).
import type { FirstFlow, FirstFlowOptions } from "./first-flow";
import { userMarks } from "../users/seam";
import type { IntroReader } from "../evidence/intro-sequence";
import { createIntroPresenter, INTRO_POINT_HOLD_MS, introPortOf, introEligibleRows, introFaded, introOn, introRowsOn, introRowsOnFor, introSignsUp, introLiveFor } from "./intro-sequence";
// Plan 030 WP: the intro sequence on a page whose causal engine chooses the moves (wildfire), only with intro=1.
import { createEngineIntroSource, type EngineIntroSource } from "../engine/external/engine-intro";
// Plan 030 WA: the arc on the engine's page (wildfire).
import { createEngineArcSource, type EngineArcSource } from "../engine/external/engine-arc";
import { createArcRaiser } from "../engine/external/arc-situations";
import { currentPage } from "./statement";
import { draftsOn } from "./scaffold-words";
import { deriveRunCores } from "../evidence/runs";
import { fadeOn } from "../engine/external/flood-fade";
// Plan 021, unit OX4.
import { floodOpenMapSwitch } from "../engine/external/open-hazbot";
import { questionOn, questionPlace } from "./question-switch";
import { createQuestionPoint } from "./question-point";
import { FLOOD_SCAFFOLD_DEFAULTS, FLOOD_SITUATION_ROWS, floodScaffoldDecisions, type FloodScaffoldDecisions } from "../engine/external/flood-situations";
import { FLOOD_LADDER_TARGET_TABLE } from "../engine/ladder/flood-targets";
import { revisitBasis } from "../sims/flooding-model/facts/snapshot";
import { FLOOD_RECORDED_PROPOSALS } from "../engine/external/flood-library";
import { createFloodTriggerReader } from "../engine/external/flood-triggers";
import { createRowsSituationsSource, type SituationsReader } from "../engine/external/rows-situations";
import { situationsReaderFor } from "../engine/external/situation-readers";
import { SOMETHING_ELSE, CARD_WORDS, type QuestionOption } from "../engine/policy/words";
import type { FeatureContext } from "../main";
import type { Actions } from "./actions";
import type { StatementPoser } from "./statement";
import { FLOOD_SITUATIONS_PARAM, floodSituationsOn, floodStatementsOn, type FloodStatement } from "./flood-statement";
import { floodPausedPastPeak } from "../sims/flooding-model/paused-past-peak";
import { impliedSwitchOn } from "./situations-implies";
import { pauseForViewer } from "./replay";
import { pageSearch } from "../defaults";
import { curriculumFor, introScopeListOf, resolveSim } from "../curricula/index";
import { counterclaimPortOf } from "../sims/counterclaim-ports";
import { counterclaimsOf, createCounterclaimRaiser, type CounterclaimRaiser } from "../engine/external/counterclaims";
import { createEngineCounterclaimSource, type EngineCounterclaimSource } from "../engine/external/engine-counterclaims";
import { ENGINE_POSES, engineFreeFacts } from "../curricula/parts";

const THINKING_BOX: Target = { kind: "surface", id: "thinking" };

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Record<string, string>> = {},
  text?: string,
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

interface Card extends EngineUi {
  // What is on the card now, as plain data (for tests).
  shown(): { kind: "question" | "sentence"; text: string; options: string[] } | null;
}

function createCard(region: HTMLElement, onAnswer: (questionId: string, choice: string | null, text: string | null) => void): Card {
  const live = el("div", { class: "visually-hidden", role: "status", "aria-live": "polite", "data-testid": "engine-card-live" });
  document.body.appendChild(live);

  let card: HTMLElement | null = null;
  let current: { kind: "question" | "sentence"; text: string; options: string[] } | null = null;

  const remove = (kind: "question" | "sentence") => {
    if (!card || current?.kind !== kind) return;
    // Do not strand the keyboard: if focus is inside the card, hand it to the box.
    const hadFocus = card.contains(document.activeElement);
    card.remove();
    card = null;
    current = null;
    live.textContent = "";
    if (hadFocus) region.querySelector<HTMLElement>("textarea, button:not([disabled])")?.focus();
  };

  const mount = (kind: "question" | "sentence", text: string): { root: HTMLElement } => {
    card?.remove();
    const root = el("section", { class: "engine-card", "data-testid": "engine-card", "data-kind": kind, role: "group", "aria-labelledby": "engine-card-text" });
    root.append(el("p", { class: "engine-card-text", id: "engine-card-text", "data-testid": "engine-card-text" }, text));
    region.prepend(root);
    card = root;
    live.textContent = text;
    return { root };
  };

  return {
    showQuestion(q) {
      const { root } = mount("question", q.text);
      current = { kind: "question", text: q.text, options: q.options.map((o) => o.label) };
      const options = el("div", { class: "engine-card-options", role: "group", "aria-label": CARD_WORDS.regionLabel });
      const free = el("form", { class: "engine-card-free", hidden: "" });
      const input = el("input", { type: "text", id: "engine-card-free-input", maxlength: "280", autocomplete: "off", "data-testid": "engine-card-free-input" });
      free.append(
        el("label", { for: "engine-card-free-input" }, CARD_WORDS.freeEntryLabel),
        input,
        el("button", { type: "submit", "data-testid": "engine-card-free-send" }, CARD_WORDS.freeEntrySend),
      );
      free.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const text = input.value.trim();
        if (text === "") {
          input.focus();
          return;
        }
        onAnswer(q.questionId, null, text);
      });
      q.options.forEach((o: QuestionOption) => {
        const b = el("button", { type: "button", "data-testid": `engine-card-option-${o.id}` }, o.label);
        if (o.id === SOMETHING_ELSE) {
          b.setAttribute("aria-expanded", "false");
          b.setAttribute("aria-controls", "engine-card-free-input");
          b.addEventListener("click", () => {
            free.hidden = false;
            b.setAttribute("aria-expanded", "true");
            input.focus();
          });
        } else {
          b.addEventListener("click", () => onAnswer(q.questionId, o.id, null));
        }
        options.append(b);
      });
      const dismiss = el("button", { type: "button", class: "engine-card-dismiss", "data-testid": "engine-card-dismiss" }, CARD_WORDS.dismissQuestion);
      dismiss.addEventListener("click", () => onAnswer(q.questionId, null, null));
      root.append(options, free, dismiss);
    },
    hideQuestion: () => remove("question"),
    showSentence(text) {
      const { root } = mount("sentence", text);
      current = { kind: "sentence", text, options: [] };
      const dismiss = el("button", { type: "button", class: "engine-card-dismiss", "data-testid": "engine-card-dismiss" }, CARD_WORDS.dismissSentence);
      dismiss.addEventListener("click", () => remove("sentence"));
      root.append(dismiss);
    },
    hideSentence: () => remove("sentence"),
    shown: () => (current ? { ...current, options: [...current.options] } : null),
  };
}

const plain = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

// ---- Plan 012, unit G12: the claim table for the external, behind `claims=1` ----
//
// A NEW page switch, off by default (in the style of `facts=1` and
// `statements=1`). With it, on a page where the engine is mounted (wildfire,
// `engine=causal`), the external is given wildfire's claim table: the
// snapshot then carries `claims` (claim states, experiences, what is within
// reach; menus only for named claims, of which the page names none) and a
// proposal may carry a `pick` from a claim's menu, checked against the menu
// derived from the record at that moment (engine/external/propose.ts,
// claims/pick.ts). The switches the page knows are passed, so the menu marks a
// move whose switch is off (G11 decision 6). It changes nothing the engine or
// its policy does: only the external's snapshot and proposal check read it.
// Without the switch (the default) the external is created exactly as before.
// Without `engine=causal` there is no engine and so nothing to supply.
export const CLAIMS_PARAM = "claims";
export const claimsOn = (search: string): boolean => new URLSearchParams(search).get(CLAIMS_PARAM) === "1";

// The page switches the engine's page knows, as G10's menu names them.
export function knownSwitches(search: string): Partial<Record<PageSwitch, boolean>> {
  const q = new URLSearchParams(search);
  return { "engine=causal": true, family: q.get("family") !== null, "model=recorded": modelParam(search).kind === "recorded" };
}

// ---- Plan 004, unit S6: which engine, if any -----------------------------------

// What the page's `engine` parameter asks of its simulation.
export type EngineChoice =
  | { readonly kind: "off" }
  | { readonly kind: "on"; readonly name: string }
  | { readonly kind: "refused"; readonly asked: string; readonly reason: string };

// The name of the engine the adapter's `engine` member names, or null when the
// simulation has none.
export function engineName(sim: Pick<SimAdapter, "engine">): string | null {
  const engine = sim.engine;
  if (typeof engine !== "object" || engine === null) return null;
  const name = (engine as { readonly name?: unknown }).name;
  return typeof name === "string" && name.length > 0 ? name : null;
}

// `search` is `location.search`. No `engine` parameter: off, as before. A
// name the simulation has: on. Anything else is refused, and nothing of the
// engine is constructed (for wildfire, `engine=` with another name was
// already "off"; it now also says why).
export function chooseEngine(search: string, sim: Pick<SimAdapter, "key" | "engine">): EngineChoice {
  const asked = new URLSearchParams(search).get("engine");
  if (asked === null) return { kind: "off" };
  const has = engineName(sim);
  if (has === null) {
    return { kind: "refused", asked, reason: `engine=${asked} is refused: the simulation "${sim.key}" has no engine` };
  }
  if (asked !== has) {
    return { kind: "refused", asked, reason: `engine=${asked} is refused: the simulation "${sim.key}" has the engine "${has}" only` };
  }
  return { kind: "on", name: has };
}

// Mounts the thinking box and the engine only for "on"; for "refused" it
// mounts nothing and puts the reason where tests and a developer can read it
// (`window.__hazbot.engineRefused`, the console). Returns the engine, or null.
export function startEngine<E>(
  choice: EngineChoice,
  ctx: Pick<FeatureContext, "debug">,
  mounts: { readonly thinking: () => void; readonly engine: () => E },
): E | null {
  if (choice.kind === "refused") {
    ctx.debug.engineRefused = choice.reason;
    console.warn(choice.reason);
    return null;
  }
  if (choice.kind === "off") return null;
  mounts.thinking();
  return mounts.engine();
}

// Plan 018, unit FT2: the wildfire triad rule's port (engine/index.ts `EngineUi.triads`), only when the statement
// poser has a triad poser (triads=1 with a family; features/statement.ts). The triad is shown with the rule's support;
// a pick opens that statement's card. Otherwise nothing (the engine is as before).
export function triadsEngineUi(statements: StatementPoser | null): Pick<EngineUi, "triads"> {
  const tp = statements?.triads;
  const shown = statements?.triadsShown;
  if (!tp || !shown) return {};
  return {
    triads: {
      table: WILDFIRE_TRIADS,
      fits: (t) => tp.fits(t) === null,
      shown: () => shown(),
      pose: (t, supportSeq) => {
        void tp.pose(t, { supportSeq }).catch((e: unknown) => console.warn("the family could not show a triad:", e));
        return true;
      },
    },
  };
}

// `statements` (plan 007, unit T5): who poses a statement, mounted with the
// thinking box (features/statement.ts): the page's statement card, or (unit
// T6) a sibling when the page has a family. The engine is given the statement
// table, so its learner state has `ideas`, and poses through it. Only a
// simulation with the causal engine (wildfire) reaches here.
// `busy` (plan 009, unit M2): true while the page's wordless tour waits or
// plays (features/tour.ts); the engine does nothing while it is.
export function mountEngine(ctx: FeatureContext, actions: Actions, statements: StatementPoser | null = null, busy?: () => boolean): Engine {
  const model = modelParam(pageSearch());
  // Plan 019, unit F4: with situations=1 and what it needs (engineSituationsRefusal), the situations table is this page's
  // statement chooser. Plan 019, unit F4b (the owner's engine ruling of 2026-12-07; coexistence option B; was: the
  // built-in policy is off, as with model=): the policy stays on and yields only its statement posings
  // (`statementPosing: "external"`). Without situations=1 this is false and nothing below changes.
  const situationsHere = engineSituationsRefusal(ctx.sim, pageSearch(), true) === null;
  let engine: Engine | null = null;
  // Plan 030 WP: the page's intro sequence (mountEngineIntro below), only with intro=1; bound after the engine exists.
  // While one of its points is held the engine is busy; while it holds the statement row the row poses nothing.
  let intro: EngineIntro | null = null;
  // Plan 030 WA: the page's arc (mountEngineArc below), only with intro on; bound after the engine exists. While one of
  // its points is held the engine is busy; while an adapt point is pending or held the statement row poses nothing.
  let arc: EngineArcSource | null = null;
  const card = createCard(ctx.surface.thinking, (questionId, choice, text) => {
    engine?.answer(questionId, { choice, text });
  });
  const ui: EngineUi = statements
    ? { ...card, poseStatement: (statementId, supportSeq) => statements.pose(statementId, supportSeq), statementPresenter: () => statements.presenter, ...triadsEngineUi(statements) }
    : card;

  // Plan 005, unit V8 (amendment 75): while the replay viewer is open
  // everything else waits. The engine sees the record, its clock and its
  // timers with the viewer's open intervals left out (features/replay.ts,
  // `pauseForViewer`: a pure fold over the record's own `replay` opened and
  // closed entries), and is busy (not evaluated, starts nothing) while it is
  // open. With no `replay` entry in the record the engine's ports behave
  // exactly as before: the same entries, Date.now, window.setTimeout.
  const paused = pauseForViewer({
    record: actions.record,
    now: Date.now,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
  });
  engine = createEngine({
    record: paused.record,
    dispatch: (request) => actions.dispatcher.dispatch(request),
    now: paused.now,
    schedule: paused.schedule,
    ui,
    places: { thinkingBox: THINKING_BOX },
    statements: WILDFIRE_STATEMENT_POLICY,
    // Unit E8: with `model=` in the URL only proposals act; the policy is off.
    // Plan 019, unit F4b (was F4's `&& !situationsHere`, the policy off): with the situations table on this page
    // (situations=1) the policy keeps its prompts, hints and questions and only the table's cards pose statements.
    // Plan 033, unit G5: in the pilot's scope (guidance=pilot) the built-in policy is off too, in both arms, so the one
    // reviewed glance never competes with another automatic helper (guidance/mode.ts pilotScope).
    // (Unit C1: and in the chooser mode, where the chooser owns every boundary's decision: guidanceOwnsEngine.)
    policy: model.kind === "none" && !guidanceOwnsEngine(pageSearch()),
    ...(situationsHere ? { statementPosing: "external" as const } : {}),
    // Plan 020, unit AP2 (WF2's F1): the approved W-EN-W words rows 2, 3 and 4 speak on a page compared across runs.
    acrossRunWords: acrossRunWordsFor(pageSearch()),
    // Plan 031, unit W4 (the owner: "Let's put predictions behind a switch and off by default."): row 1, the prediction
    // invitation, only with predict=1 (in no profile); otherwise the engine behaves as if row 1 were already spent.
    predict: predictOn(pageSearch()),
    // Plan 020, unit WF5: with cards=1 the rules read the claim cards card by card (engine/state/cards.ts).
    ...(cardsOn(pageSearch()) ? { claimReading: "cards" as const } : {}),
    // Plan 009, M2: the wordless tour; plan 005, V8: the replay viewer.
    // Plan 030 WP: and, with intro=1 only, an intro point held (mountEngineIntro); without it `intro` is null, as before.
    // Plan 030 WA: and, with intro on only, an arc point held (mountEngineArc); without it `arc` is null, as before.
    busy: () => paused.open() || busy?.() === true || intro?.source.holding() === true || arc?.holding() === true,
    // Plan 030 WP: with intro=1 only, the intro sequence's hold on the statement row (mountEngineIntro).
    // (Plan 030 WA added the arc's hold for an adapt point; plan 031 M2 retired R-adapt and removed it.)
    ...(introOn(pageSearch()) ? { statementHold: () => intro?.statementHold() ?? null } : {}),
  });
  // When the viewer closes, the engine reads the record again (as when the
  // tour ends), on its own clock: a debounce later.
  actions.record.subscribe((entry) => {
    if (entry.kind === "replay" && entry.op === "closed") paused.schedule(() => engine?.evaluate(), ENGINE_TIMING.debounceMs);
  });
  const e = engine;
  // Plan 019, unit A3: the claim table is the page's curriculum's claims member (wildfire's map and paths).
  const curriculumClaims = curriculumFor(ctx.sim)?.claims;
  const external = createExternal({
    record: actions.record,
    engine: e,
    dispatch: (request) => actions.dispatcher.dispatch(request),
    now: Date.now,
    // Plan 009, unit M1: the same table the engine has, so the snapshot
    // carries `ideas` and a proposal may name an approved statement by id.
    statements: WILDFIRE_STATEMENT_POLICY,
    // Plan 012, unit G12: wildfire's claim table, only with `claims=1`.
    ...(claimsOn(pageSearch()) && curriculumClaims ? { claims: { map: curriculumClaims.map, paths: curriculumClaims.paths, switches: knownSwitches(pageSearch()) } } : {}),
  });
  // `model=recorded:<name>`: the bundled file's proposals, replayed on their triggers. No network.
  let proposer: RecordedProposer | null = null;
  let proposerNote = model.kind === "none" ? (situationsHere ? "the situations table poses statements (situations=1); the built-in policy acts for everything else" : "no external proposer (the built-in policy acts)") : "";
  if (model.kind === "recorded") {
    const file = parseRecordedFile(RECORDED_PROPOSALS[model.name]);
    if (!(model.name in RECORDED_PROPOSALS)) proposerNote = `no recorded proposals named ${model.name} (known: ${Object.keys(RECORDED_PROPOSALS).join(", ")})`;
    else if (!file.ok) proposerNote = `recorded proposals ${model.name} are not valid: ${file.error}`;
    else {
      proposerNote = `replaying recorded proposals ${model.name}`;
      proposer = createRecordedProposer({
        record: actions.record,
        external,
        items: file.items,
        // Plan 005, V8: its debounce waits out the replay viewer too.
        schedule: paused.schedule,
        debounceMs: ENGINE_TIMING.debounceMs,
        // Plan 018, SC1 (G1-13, the owner's "yes"): a proposal stopped only by the quiet interval is held until it ends.
        hold: { now: Date.now },
      });
    }
  } else if (model.kind === "invalid") {
    proposerNote = `model=${model.value} is not understood (use model=recorded:<name>); nothing acts`;
  }
  // From here on the record asks the ladder what help each entry had.
  actions.bindAssist((subject) => e.assist(subject));

  // For tests: everything as plain data.
  ctx.debug.engine = {
    status: () => plain(e.status()),
    facts: () => plain(e.facts()),
    state: () => plain(e.state()),
    ladder: () => plain(e.ladder()),
    decisions: () => plain(e.decisions()),
    fired: () => plain(e.fired()),
    // Plan 020, WF1: every decision the engine acted on, with why (the statement row's included).
    trace: () => plain(e.trace()),
    card: () => plain(card.shown()),
    // Unit E8: what an outside model reads, how it answers, and the recorded stand-in.
    snapshot: () => external.snapshot(),
    propose: async (input: unknown) => plain(await external.propose(input)),
    proposer: () => plain({ policy: model.kind === "none" ? "on" : "off", ...(situationsHere ? { statementPosing: "external" } : {}), note: proposerNote, ...(proposer?.status() ?? {}) }),
  };
  // Plan 019, unit F4: the situations table's ports, for mountSituations (only with situations=1 and what it needs).
  if (situationsHere) ENGINE_SITUATION_PORTS.set(ctx.debug, { external });
  // Plan 030 WP: the intro sequence, only with intro=1 and what it needs (mountEngineIntro states its refusals).
  intro = mountEngineIntro(ctx, actions, statements, e, pageSearch(), () => paused.open() || busy?.() === true);
  // Plan 030 WA: the arc's two points, only with intro on and what they need (mountEngineArc states its refusals).
  arc = mountEngineArc(ctx, actions, e, pageSearch(), () => paused.open() || busy?.() === true, () => intro?.source.holding() === true);
  // Plan 031 unit M (M1): what "Change my mind" on this page reads of the engine (mountEngineCounterclaims, called by
  // main.ts once the session is mounted): the engine, the page's busy, and the other points held.
  ENGINE_COUNTERCLAIM_PORTS.set(ctx.debug, { engine: e, pageBusy: () => paused.open() || busy?.() === true, otherHolding: () => intro?.source.holding() === true || arc?.holding() === true });
  return engine;
}

// ---- Plan 031 unit M (M1): "Change my mind" on a page whose causal engine chooses the moves (wildfire) ----
//
// docs/completion/031-M.md; the owner, 2026-12-15, verbatim: "1) Yes -- build for wildfire and evo, but not for Lab".
// Wildfire's profile has no situations scheduler, so the counterclaims are scheduled on the engine's page by
// engine/external/engine-counterclaims.ts (flood's counterclaim limits restated over the record), raised by the
// family-neutral raiser (engine/external/counterclaims.ts, counterclaimRaiserFor) and posed by the page's session
// (features/change-my-mind.ts). It needs: the engine mounted here (mountEngine), the session (cmm=1, not refused), a
// counterclaim port and the simulation's run lifecycle. Otherwise null, and nothing of it exists. Debug:
// __hazbot.counterclaims = { decisions(), pending() }.
const ENGINE_COUNTERCLAIM_PORTS = new WeakMap<object, { readonly engine: Pick<Engine, "ladder" | "status" | "evaluate">; readonly pageBusy: () => boolean; readonly otherHolding: () => boolean }>();
export function mountEngineCounterclaims(ctx: Pick<FeatureContext, "sim" | "debug">, actions: Pick<Actions, "record">, prove: FloodProvePresenter | null): EngineCounterclaimSource | null {
  const ports = ENGINE_COUNTERCLAIM_PORTS.get(ctx.debug);
  const lifecycle = resolveSim(ctx.sim)?.runLifecycle;
  if (ports === undefined || prove === null || lifecycle === undefined) return null;
  const raiser = counterclaimRaiserFor(ctx.sim, prove);
  if (raiser === null) return null;
  const situations = curriculumFor(ctx.sim)?.situations as { readonly defaults?: FloodScaffoldDecisions } | undefined;
  const quietMs = floodScaffoldDecisions(situations?.defaults ?? {}).d4.quietMs;
  const runOpen = (entries: readonly EvidenceEntry[]): boolean => {
    const t = lifecycle.create();
    for (const e of entries) if (e.kind === "student-event" && (e as { frame?: unknown }).frame === undefined) t.observe(e.name, e.data, e.seq);
    return t.openSeq !== null;
  };
  const source = createEngineCounterclaimSource({
    raiser,
    record: actions.record,
    lifecycle,
    engineIdle: engineIdleOf(ports.engine, ports.pageBusy, INTRO_ENGINE_SETTLE_MS),
    otherHolding: ports.otherHolding,
    runOpen,
    present: (claim, key) => {
      const ok = prove.present(claim, key);
      if (ok) window.setTimeout(() => ports.engine.evaluate(), 0);
      return ok;
    },
    quietMs,
    now: Date.now,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
  });
  ctx.debug.counterclaims = { decisions: () => source.decisions(), pending: () => source.pending() };
  return source;
}

// ---- Plan 030 WP: the intro sequence on a page whose causal engine chooses the moves (wildfire) ----
//
// docs/completion/030-WP.md; the owner's round-9 answers (docs/pedagogy/review/answers-2026-12-12-intro-round-9/
// responses.json): wildfire's intro triad IW-6 on a2p3 (WR2-rows, note "IW-6"; WR2-a2p4 = a2p3-only). Plan B3.4:
// "wildfire: no situations in its profile, so a small mounted feature reading the same pure predicates". The SAME
// raiser (engine/external/intro-situations.ts, inside engine/external/engine-intro.ts's schedule), the SAME presenter
// (features/intro-sequence.ts createIntroPresenter: the wordless runs point at Start, the wordless save point at "Save
// this run", the intro triad chosen by the saved run, its signs sent away at the next Start after the answer) and the
// SAME rules (evidence/intro-sequence.ts) as flood's and Evolution Readiness's; the simulation's port (sims/intro-ports.ts:
// its reader and its Start anchor). No new word.
// It needs: intro=1; the intro poser (features/statement.ts: triads=1 with a family, and the curriculum's intro rows,
// K18); the simulation's saved-runs shelf (its adapter's runRecord and runPhase) and run lifecycle; an intro port; a
// page list; at least one posable row. Otherwise the reason is on `__hazbot.introRefused` and nothing of it exists.
// On a page with no intro row of its own (wildfire's a2p4 and a2p5) it raises nothing and holds nothing.
// Debug: __hazbot.intro = { rows, carried(), showing(), decisions(), pending(), hold() }.
export const INTRO_ENGINE_SETTLE_MS = 2_000;
interface EngineIntro {
  readonly source: EngineIntroSource;
  statementHold(): string | null;
}

export function mountEngineIntro(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  actions: Pick<Actions, "record" | "dispatcher">,
  statements: Pick<StatementPoser, "intro"> | null,
  engine: Pick<Engine, "ladder" | "status" | "evaluate">,
  search: string,
  pageBusy: () => boolean,
  o: { readonly quietMs?: number; readonly pollMs?: number } = {},
): EngineIntro | null {
  if (!introOn(search)) return null;
  const refuse = (reason: string): null => {
    ctx.debug.introRefused = `intro=1 is refused: ${reason}`;
    console.warn(ctx.debug.introRefused);
    return null;
  };
  const curriculum = curriculumFor(ctx.sim);
  if (curriculum?.introTriads === undefined || curriculum.introTriads.length === 0) return refuse(`the curriculum "${curriculum?.id ?? "(none)"}" has no intro triads (K18); nothing of the intro sequence is mounted`);
  const poser = statements?.intro;
  if (poser === undefined) return refuse("the intro triad is put up by the family: it needs triads=1 with family=");
  const adapter = resolveSim(ctx.sim);
  if (adapter?.runRecord === undefined || adapter.runPhase === undefined || adapter.runLifecycle === undefined) return refuse("this simulation has no saved-runs shelf (its adapter's runRecord and runPhase) or no run lifecycle");
  const port = introPortOf(adapter)?.intro;
  if (port === undefined) return refuse(`the simulation "${adapter.key}" has no intro port (sims/intro-ports.ts: a reader and a Start anchor)`);
  const pageOrder = introScopeListOf(curriculum);
  if (pageOrder === undefined) return refuse("the curriculum has no page list (K12, K1)");
  const rows = introEligibleRows(curriculum.introTriads, { drafts: draftsOn(search), memberIsDraft: curriculum.drafts?.includes("introTriads") === true });
  if (rows.length === 0) return refuse(`the curriculum "${curriculum.id}" has its intro triads proposed, not approved (shown only with drafts=1)`);
  const questionPages = curriculum.questions?.pages;
  const lifecycle = adapter.runLifecycle;
  const runOpenNow = (entries: readonly EvidenceEntry[]): boolean => {
    const t = lifecycle.create();
    for (const e of entries) if (e.kind === "student-event" && (e as { frame?: unknown }).frame === undefined) t.observe(e.name, e.data, e.seq);
    return t.openSeq !== null;
  };
  const reader = port.reader(rows);
  const faded = (entries: readonly EvidenceEntry[]) => introFaded(entries, deriveRunCores(entries, lifecycle).map((r) => r.core));
  const presenter = createIntroPresenter({
    record: actions.record,
    dispatch: (request) => actions.dispatcher.dispatch(request as never),
    poser: poser.poser,
    page: () => currentPage(actions.record.entries()) ?? "",
    rows: (p) => introRowsOn(rows, p, pageOrder, questionPages),
    reader,
    targetOk: (id) => poser.targetOk(id),
    nodeKindOf: (id) => poser.nodeKindOf(id),
    // Wildfire's statement rules have no "paused past the peak" allowance (flood's D8): a triad waits for the run's end.
    pausedPastPeak: false,
    runOpen: runOpenNow,
    startAnchor: port.startAnchor,
    // Plan 030 WA (WP's "seen, not decided", picture w01): each point made from home, not from wherever the engine's last
    // episode left Hazbot (position only).
    fromHome: true,
    // Plan 031 iteration 3 (I3-F4..F6): the first-time flow, part of this presenter; its turns also wait for the engine.
    flow: firstFlowOptions(curriculum, rows, reader, lifecycle, () => pageBusy() || engineIdleOf(engine, () => false, o.quietMs ?? INTRO_ENGINE_SETTLE_MS)() !== null),
  });
  INTRO_FLOW_PENDING.set(ctx.debug, () => presenter.pending());
  // How long after the engine's last episode ended an intro point waits (Hazbot settles first). NOT the engine's own quiet
  // interval (ENGINE_BUDGET.minQuietIntervalMs, 20 s): measured in the browser (attempts it030wp5 to it030wp7), the
  // engine's episodes at a run's end (the thinking-box invitation climbing its rungs, then a watch-only episode, each
  // ending resets that interval) kept the runs point waiting past 90 s, until the student's next Start dropped it. With
  // a short settle the point comes once no episode is open; the engine then waits only for the point's hold.
  const quietMs = o.quietMs ?? INTRO_ENGINE_SETTLE_MS;
  // The engine's next evaluation once an intro point's hold is over (the engine was busy meanwhile).
  const evaluateLater = (ms: number) => window.setTimeout(() => engine.evaluate(), ms);
  const source = createEngineIntroSource({
    rows,
    pageOrder,
    ...(questionPages !== undefined ? { questionPages } : {}),
    reader,
    faded,
    startAnchor: port.startAnchor,
    // Plan 031, unit V (V5): wildfire's save nudge and triad from the second closed run (sims/intro-ports.ts).
    ...(port.saveFromRun !== undefined ? { saveFromRun: port.saveFromRun } : {}),
    // Plan 031, unit W (W3): and from the first close after the Setup stop's words.
    ...(port.saveAfterWordsAt !== undefined ? { saveAfterWordsAt: port.saveAfterWordsAt } : {}),
    record: actions.record,
    lifecycle,
    engineIdle: engineIdleOf(engine, pageBusy, quietMs),
    runOpen: runOpenNow,
    present: (row, key, point) => {
      const ok = presenter.present(row, key, point);
      if (ok && row !== "R-intro-triad") evaluateLater(INTRO_POINT_HOLD_MS + 50);
      return ok;
    },
    holdMs: INTRO_POINT_HOLD_MS,
    now: Date.now,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
    ...(o.pollMs !== undefined ? { pollMs: o.pollMs } : {}),
  });
  // The statement row's hold (EngineOptions.statementHold): on the page now, the sequence live (rows offered, not faded,
  // the intro triad not answered: BR2) or the intro triad's signs up (R4-card-over-signs).
  const statementHold = (): string | null => {
    const entries = actions.record.entries();
    const page = currentPage(entries);
    if (page === null) return null;
    const here = introRowsOn(rows, page, pageOrder, questionPages);
    if (here.length === 0) return null;
    if (introSignsUp(entries, here)) return "the intro triad's signs are up (plan 030 R4-card-over-signs = wait)";
    // Plan 031 I3-F3: not live once the student has a claim and no triad was put up (introLiveFor).
    if (introLiveFor(entries, introRowsOnFor(entries, rows, page, pageOrder, questionPages), faded(entries))) return "the intro sequence is live on this page: statement cards wait until the intro triad is answered (plan 030 BR2)";
    return null;
  };
  // When the hold ends, the engine reads the record again (its statement row may pose now).
  let wasHeld = statementHold() !== null;
  actions.record.subscribe(() => {
    const held = statementHold() !== null;
    if (wasHeld && !held) evaluateLater(0);
    wasHeld = held;
  });
  ctx.debug.intro = {
    rows: rows.map((r) => r.id),
    carried: () => presenter.carried(),
    showing: () => plain(presenter.showing()),
    decisions: () => source.decisions(),
    pending: () => source.pending(),
    hold: () => statementHold(),
    ...flowDebug(presenter),
  };
  return { source, statementHold };
}

// Plan 030 WP, shared since WA: whether the causal engine is idle now for a point of the page (the intro's, the arc's),
// or why not and, when known, until when (INTRO_ENGINE_SETTLE_MS after its last episode ended; the owner's round-10
// WP-engine-turns = as-built).
function engineIdleOf(engine: Pick<Engine, "ladder" | "status">, pageBusy: () => boolean, quietMs: number): () => { readonly why: string; readonly until?: number } | null {
  return () => {
    if (pageBusy()) return { why: "the page is busy (a tour, the opening or the replay viewer)" };
    const ls = engine.ladder();
    if (ls.open !== null) return { why: "an engine episode is open" };
    if (engine.status().openQuestion !== null) return { why: "the engine's question card is open" };
    const ended = ls.budget.lastEndedAt;
    if (ended !== null && ended + quietMs > Date.now()) return { why: "the engine's last episode has just ended (settling)", until: ended + quietMs };
    return null;
  };
}

// ---- Plan 030 WA: the arc's point on a page whose causal engine chooses the moves (wildfire) ----
//
// docs/completion/030-WA.md; the owner's round-10 answer R10-wf-arc = here (docs/pedagogy/review/answers-2026-12-14-intro-
// round-10/responses.json), with the owner's arc answers (plan 030, "Owner's answers on the arc": C-stages yes, C-point
// yes, C-author-trigger both, C-wildfire one-each: intro a2p3, adapt a2p4, write a2p5; "Owner's answers on Part C's seven
// choices": C-early-stage1 pages-3-4, C-unprompted and C-author-held as-built; round 6: EA-author-cantell = keep). The
// SAME raiser as the rows path (engine/external/arc-situations.ts createArcRaiser, scheduled by
// engine/external/engine-arc.ts), the SAME presenter and refusals (mountArcPresenter: features/arc.ts), the curriculum's
// stages (wildfire-830 `arcStages` { introPages 1, adaptUntilPage 2 }) and the simulation's arc reader
// (sims/intro-ports.ts `arcReader`: sims/wildfire-model/facts/arc-reader.ts). No word.
// Plan 031 unit M (M2; the owner, 2026-12-15: "Retire the nudge"; docs/completion/031-M.md): R-adapt (the point at "Test
// this" on a2p4) is retired; R-author (a2p5, or a2p4 after two unprompted adaptations) is the arc's only point here.
// It needs: intro on; an arc reader; the simulation's run lifecycle; a page list (mountArcPresenter). Otherwise the
// reason is on `__hazbot.arcRefused` and nothing of it exists. Debug: __hazbot.arc = { stages, carried(), decisions(),
// pending() }.
export function mountEngineArc(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  actions: Pick<Actions, "record" | "dispatcher">,
  engine: Pick<Engine, "ladder" | "status" | "evaluate">,
  search: string,
  pageBusy: () => boolean,
  otherHolding: () => boolean,
  o: { readonly quietMs?: number; readonly pollMs?: number } = {},
): EngineArcSource | null {
  if (!introOn(search)) return null;
  const adapter = resolveSim(ctx.sim);
  const reader = introPortOf(adapter)?.arcReader;
  if (reader === undefined) {
    ctx.debug.arcRefused = `the arc (intro=1) is refused: the simulation "${adapter?.key ?? "(none)"}" has no arc reader (sims/intro-ports.ts)`;
    return null;
  }
  if (adapter?.runLifecycle === undefined) {
    ctx.debug.arcRefused = "the arc (intro=1) is refused: this simulation has no run lifecycle";
    return null;
  }
  const lifecycle = adapter.runLifecycle;
  const runOpenNow = (entries: readonly EvidenceEntry[]): boolean => {
    const t = lifecycle.create();
    for (const e of entries) if (e.kind === "student-event" && (e as { frame?: unknown }).frame === undefined) t.observe(e.name, e.data, e.seq);
    return t.openSeq !== null;
  };
  const arcP = mountArcPresenter(ctx, actions, search, null, { fromHome: true });
  if (arcP === null) return null;
  const evaluateLater = (ms: number) => window.setTimeout(() => engine.evaluate(), ms);
  const source = createEngineArcSource({
    raiser: createArcRaiser({ ...arcP.situations, reader }),
    record: actions.record,
    lifecycle,
    engineIdle: engineIdleOf(engine, pageBusy, o.quietMs ?? INTRO_ENGINE_SETTLE_MS),
    otherHolding,
    runOpen: runOpenNow,
    present: (row, key, anchor) => {
      const ok = arcP.present(row, key, anchor);
      // The engine was busy while the point was held; it evaluates again after (its own moves are not starved).
      if (ok) evaluateLater(ARC_POINT_HOLD_MS + 50);
      return ok;
    },
    holdMs: ARC_POINT_HOLD_MS,
    now: Date.now,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
    ...(o.pollMs !== undefined ? { pollMs: o.pollMs } : {}),
  });
  // (Plan 031 M2: the statement row's hold for an adapt point, and its debug `hold()`, are removed with R-adapt.)
  const arcDebug = ctx.debug.arc as Record<string, unknown> | undefined;
  ctx.debug.arc = {
    ...(arcDebug ?? {}),
    decisions: () => source.decisions(),
    pending: () => source.pending(),
  };
  return source;
}

// ---- Plan 019, unit F4: the situations table on a simulation whose engine poses its statements (wildfire) ----
//
// OD6 reversed (plan 019 section 6a): wildfire moves onto the common situations framework, behind `situations=1`.
// HOW THE TABLE AND THE CAUSAL ENGINE COEXIST (docs/completion/019-F4.md; the owner's sheet
// docs/pedagogy/review/situations-wildfire.md, "The causal engine and the table"): with situations=1, and what it needs
// (engine=causal: the engine's card poses the table's cards; claims=1: every pick is held to the claims menu; the
// curriculum's `situations` member; a facts member with seen-enough moments; no model=, since the page takes one source),
// the table is the page's ONLY statement chooser. Plan 019, unit F4b (coexistence option B; was F4's option A, the
// engine created with its built-in policy OFF as with model=): the engine is created with its policy ON and
// `statementPosing: "external"`, so its prompts, hints and questions act as before but its statement row poses nothing;
// each card the table delivers is started through the engine's own statement start (engine/external/propose.ts
// `carryRule`), so the engine's statement rules, budget and quiet interval still decide whether it is posed. Without
// situations=1 none of this exists: the policy acts as before. With situations=1 but something missing, nothing of the
// table is mounted, the policy acts as before, and the reason is on `window.__hazbot.situationsRefused`.
// Debug: `window.__hazbot.situations` = { decisions(), status() }, plain JSON.
const ENGINE_SITUATION_PORTS = new WeakMap<object, { readonly external: Pick<External, "carryRule"> }>();

// Null when the table can mount on this simulation's page with `search`; otherwise why not, phrased to follow nothing
// (it starts "situations=1 is refused"). `fromEngine`: asked by mountEngine itself, so engine=causal is on.
export function engineSituationsRefusal(sim: SimAdapter, search: string, fromEngine = false): string | null {
  if (!floodSituationsOn(search)) return "situations=1 is off";
  const adapter = resolveSim(sim);
  const curriculum = curriculumFor(sim);
  if (adapter === null || curriculum === null || curriculum.claims?.engine === undefined) return "situations=1 is refused: no engine poses this simulation's statements";
  if (curriculum.situations === undefined) return `situations=1 is refused: the curriculum "${curriculum.id}" has no situations member`;
  const moments = (adapter.facts as { readonly seenEnough?: { readonly moments?: unknown } } | undefined)?.seenEnough?.moments;
  if (typeof moments !== "function") return `situations=1 is refused: the simulation "${adapter.key}" has no facts member with seen-enough moments`;
  const missing: string[] = [];
  if (!fromEngine && chooseEngine(search, adapter).kind !== "on") missing.push(`engine=${engineName(adapter) ?? "causal"}`);
  if (!claimsOn(search)) missing.push("claims=1");
  if (missing.length > 0) return `situations=1 is refused: it needs ${missing.join(", ")} as well`;
  if (modelParam(search).kind !== "none") return "situations=1 is refused with model=: the page takes one source, the situations table or a recorded file";
  return null;
}

function mountEngineSituations(ctx: Pick<FeatureContext, "sim" | "debug">, actions: Pick<Actions, "record">, search: string): FloodChooser | null {
  const refuse = (reason: string): null => {
    ctx.debug.situationsRefused = reason;
    console.warn(reason);
    return null;
  };
  const why = engineSituationsRefusal(ctx.sim, search);
  if (why !== null) return refuse(why);
  const ports = ENGINE_SITUATION_PORTS.get(ctx.debug);
  const carryRule = ports?.external.carryRule;
  if (carryRule === undefined) return refuse("situations=1 is refused: the engine is not mounted on this page");
  const adapter = resolveSim(ctx.sim)!;
  const curriculum = curriculumFor(ctx.sim)!;
  const map = curriculum.claims!.map as ClaimMap;
  const moments = (adapter.facts as { readonly seenEnough: { moments(entries: readonly EvidenceEntry[], m: Pick<ClaimMap, "claims">): never[] } }).seenEnough.moments;
  const source = createWildfireSituationsSource({
    record: actions.record,
    situations: curriculum.situations as WildfireSituationsMember,
    map,
    statements: curriculum.statements?.table ?? [],
    moments: (entries, m) => moments(entries, m),
    carry: (proposal, meta) => {
      const r = carryRule(proposal, meta);
      return r.ok ? { ok: true, supportSeq: r.supportSeq } : { ok: false, reason: r.reason, ...(r.until === undefined ? {} : { until: r.until }) };
    },
    // Plan 019, unit F4c: a card the engine refuses on its quiet interval is held until it ends (the common scheduler's
    // option; docs/completion/019-F4c.md).
    holdOnQuiet: true,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
    now: Date.now,
  });
  ctx.debug.situations = {
    decisions: () => source.decisions(),
    status: () => plain({ source: "situations", ...source.status() }),
  };
  return {
    name: "situations",
    status: () => ({ source: "situations", ...source.status() }),
    dispose: () => source.dispose(),
  };
}

// ---- Plan 014, unit P1: the flood chooser, behind `claims=1` and `model=recorded:<name>` ----
//
// Steps 1 and 2 of the owner's direction of 2026-12-04 (plan 014, D-C): on a
// FLOOD page whose URL carries BOTH `claims=1` and `model=recorded:<name>`
// naming a file of the flood library (engine/external/flood-library.ts), a
// recorded proposer replays that file's proposals at flood's triggers
// (engine/external/flood-triggers.ts), and the flood external
// (engine/external/flood.ts) carries out each pick, checked against the flood
// claims menu at that moment: a pointing pick through the single gate as
// source `model`, a `pose:flood-card` pick through the flood card (only with
// `statements=1`; without it the menu marks the move `switch-off`). There is
// no model, no policy, no ladder and no rule of ours: the file's triggers
// decide when, and each item fires once per page visit.
//
// It lives here, not in a module of its own, because this file is the one
// module that mounts the external interface (actions/import-graph.test.ts:
// "only features/engine.ts mounts the external interface").
//
// Without both switches, on any simulation but flood, nothing of it exists: no
// module state, no subscription, no debug key. With `claims=1` and a `model=`
// that names no flood file or is malformed, nothing is mounted and the reason
// is on `window.__hazbot.floodChooserRefused` (as `statementsRefused`). On
// wildfire the two parameters keep their meaning (read only by mountEngine).
// Debug: `window.__hazbot.floodChooser` = { snapshot(menusFor?), propose(input),
// proposer() }, all plain JSON.
export interface FloodChooser {
  readonly name: string;
  // Items of the file fired on this page visit, and the file's length.
  // Plan 018, S2: with situations=1, the situations table's counts instead.
  status(): FloodChooserState;
  dispose(): void;
}

export type FloodChooserState =
  | { readonly name: string; readonly fired: number; readonly total: number }
  | { readonly source: "situations"; readonly delivered: number; readonly refused: number; readonly suppressed: number; readonly pending: number };

// ---- Plan 018, unit S2: the situations table drives the flood chooser, behind `situations=1` ----
//
// With `situations=1` on a flood page the chooser's source is the situations
// table (engine/external/flood-situations-source.ts, on unit S1's scaffold)
// instead of a recorded file. HOW THE SWITCHES COMBINE (docs/completion/018-S2.md):
// `situations=1` needs `claims=1` (the claims menu every pick is held to),
// `statements=1` (the card a card move poses), `facts=1` and `tiers=1` (the
// page's live reads at pauses and cuts, which make the seen-enough moments:
// unit F2's periodic read exists only with tiers=1, and tiers=1 only with
// facts=1). With any of them missing, or with `model=` as well (two sources),
// nothing is mounted and the reason is on window.__hazbot.floodChooserRefused.
// `revisit=1` (the card's revisit) and `ask=1` (the evidence request, "Why?")
// are optional: without revisit=1 a revisit pick is refused by the page's
// rules (one action-rejected). The owner's D3 to D10 are S1's defaults
// (FLOOD_SCAFFOLD_DEFAULTS); D8 (a card at a pause past the peak) reaches the
// card's posing rules here. Without `situations=1` nothing of this exists and
// the recorded path below is exactly as before.
// Plan 018, SC1: defined in features/flood-statement.ts (the card's rules read it for G1-6), re-exported here.
export { FLOOD_SITUATIONS_PARAM, floodSituationsOn };

// facts=1 and tiers=1, read as features/flood-facts.ts reads them (floodFactsOn, floodTiersOn); not imported, because
// that module reaches the simulation host, which a page without a simulation frame (and engine.test.ts) cannot load.
// Plan 020, unit PA2 (fix 5): both are implied by situations=1 unless the URL names them (./situations-implies.ts), so
// situations=1 alone no longer misses them. Was: each on only with its own `=1`.
const floodFactsOn = (search: string): boolean => impliedSwitchOn(search, "facts");
const floodTiersOn = (search: string): boolean => impliedSwitchOn(search, "tiers");

// The switches situations=1 needs, and those missing from `search`.
export function floodSituationsMissing(search: string): string[] {
  const missing: string[] = [];
  if (!claimsOn(search)) missing.push("claims=1");
  if (!floodStatementsOn(search)) missing.push("statements=1");
  if (!floodFactsOn(search)) missing.push("facts=1");
  if (!floodTiersOn(search)) missing.push("tiers=1");
  return missing;
}

// The page switches the situations' page knows, as G10's menu names them (no recorded file).
export function floodSituationsKnownSwitches(search: string): Partial<Record<PageSwitch, boolean>> {
  const q = new URLSearchParams(search);
  return { "statements=1": floodStatementsOn(search), family: q.get("family") !== null, "model=recorded": false };
}

// The page switches the flood chooser's page knows, as G10's menu names them.
export function floodKnownSwitches(search: string): Partial<Record<PageSwitch, boolean>> {
  const q = new URLSearchParams(search);
  return { "statements=1": floodStatementsOn(search), family: q.get("family") !== null, "model=recorded": true };
}

// ---- Plan 018, unit L2: the wordless flood ladder, behind `flood-ladder=1` (off by default) ----
//
// With `flood-ladder=1` on a page where the flood chooser mounts (either source:
// a recorded file, or situations=1), the flood external is given the ladder
// ports (engine/external/flood.ts, option `ladder`): it creates the flood
// ladder (engine/ladder/flood-targets.ts), binds the ladder's assist to the
// record (so a student's use of an affordance after help is stamped `cued`),
// routes `ladder:flood-<affordance>` picks to it, and rings every pointing
// move. With situations=1, R-display and R-slider start the ladder on their
// display. Without the switch nothing of it exists: no ladder, no assist hook.
// It needs no other switch than the chooser's own; alone, it mounts nothing.
export const FLOOD_LADDER_PARAM = "flood-ladder";
export const floodLadderOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_LADDER_PARAM) === "1";

// The ladder's ports on the page: the record's clock, window timers, and the record's assist hook when the caller has it.
function floodLadderPorts(search: string, actions: Partial<Pick<Actions, "bindAssist">>): FloodLadderPorts | undefined {
  if (!floodLadderOn(search)) return undefined;
  return {
    now: Date.now,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
    ...(actions.bindAssist ? { bindAssist: (hook) => actions.bindAssist!(hook) } : {}),
  };
}

// Plan 019, unit A7: the chooser of a simulation without an engine, decided by members, never by the key: it needs the
// simulation's facts member (the situations and the recorded external read the record through flood's facts); the
// situations source also needs the curriculum's `situations` member (its parameters: the owner's D3 to D10), and the
// wordless ladder the curriculum's `ladder` member. `mountFloodChooser` is the same function under its old name
// (main.ts and the unit tests call it so).
// Plan 030 BR: why intro=1 does nothing on this curriculum (it has no intro rows, K18), or null (intro off, or rows
// exist: flood's presenter states its own refusals).
// Plan 030 LB: `arc`, whether the simulation's port carries an arc reader with no intro part (the Lab water model,
// sims/intro-ports.ts): then the arc's points ARE mounted on its rows path, and the reason says so. Default false: as
// before.
export function introCurriculumRefusal(curriculum: Pick<Curriculum, "id" | "introTriads"> | null, search: string, arc: boolean = false): string | null {
  if (!introOn(search) || (curriculum !== null && curriculum.introTriads !== undefined)) return null;
  const tail = arc ? "nothing of the intro sequence is mounted (the arc's points are: this simulation has an arc reader)" : "nothing of the intro sequence or the arc is mounted";
  return `intro=1 is refused: the curriculum "${curriculum?.id ?? "(none)"}" has no intro triads (K18); ${tail}`;
}

export function mountSituations(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  actions: Pick<Actions, "record" | "dispatcher"> & Partial<Pick<Actions, "bindAssist">>,
  page: string,
  search: string,
  floodStatement: Pick<FloodStatement, "pose" | "whyNot"> & Partial<Pick<FloodStatement, "revisit" | "revisitWhyNot" | "bySibling" | "triads" | "intro">> | null,
  // Plan 018, unit RC1: the page's resource offers (features/resources.ts, resources=1 only), scheduled by the
  // situations table's scaffold when situations=1 mounts; ignored by the recorded path.
  resources: FloodResourcePresenter | null = null,
  // Plan 019, unit F5: the open view (features/open-statements.ts, open-statements=1 on the open page only), read by
  // the situations table's chooser; ignored by the recorded path. Absent: exactly as before.
  openView: OpenView | null = null,
  // Plan 020, unit PW1: the "Prove me wrong" card (features/prove.ts, prove=1 only), read by the situations table's
  // chooser; ignored by every other path. Absent: exactly as before.
  prove: FloodProvePresenter | null = null,
  // Plan 031 iteration 2, I2-T2: the page's busy (main.ts `busyOf`: a tour, the opening, a re-opened deck). The situations
  // deliver nothing while it is true (flood-situations-source.ts, rows-situations.ts `busy`). Absent: never busy.
  pageBusy?: () => boolean,
): FloodChooser | null {
  // Plan 019, unit F2b: the facts member on a simulation whose curriculum names no engine (curricula/parts.ts
  // `engineFreeFacts`): wildfire's engine is its chooser (mountEngine), though it has a facts member.
  // Plan 019, unit F4 (named in plan 019's "F2b built 2026-12-07" bullet; was:
  // `if (engineFreeFacts(resolveSim(ctx.sim)).facts === null) return null;`): on a simulation whose curriculum names the
  // engine that poses its statements (ENGINE_POSES), situations=1 mounts the situations table with that engine
  // (mountEngineSituations, above); every other refusal, and every case without situations=1, returns null as before.
  // Plan 030 BR (the merge of main, which brought Evolution Readiness on its real curriculum): intro=1 on a curriculum
  // with no intro rows (K18 absent: Evolution Readiness, wildfire, the Lab face) is refused with a stated reason on
  // `__hazbot.introRefused`, whichever chooser mounts below (or none). Was: silently nothing. Nothing else changes; flood's
  // own refusals stay mountIntroPresenter's.
  const introNone = introCurriculumRefusal(curriculumFor(ctx.sim), search, introPortOf(resolveSim(ctx.sim))?.arcReader !== undefined);
  if (introNone !== null) {
    ctx.debug.introRefused = introNone;
    console.warn(introNone);
  }
  const free = engineFreeFacts(resolveSim(ctx.sim));
  if (free.facts === null) return free.missing === ENGINE_POSES && floodSituationsOn(search) ? mountEngineSituations(ctx, actions, search) : null;
  const curriculum = curriculumFor(ctx.sim);
  const situations = curriculum?.situations as { readonly defaults: FloodScaffoldDecisions; readonly rows?: unknown } | undefined;
  // Plan 016, unit L8: the flood scaffold evaluates flood's rows (FLOOD_SITUATION_ROWS) and the flood ladder realises flood's
  // targets (FLOOD_LADDER_TARGET_TABLE). A curriculum whose situations or ladder member holds other rows or targets (the
  // Lab face's, PROPOSED: claims/lab-situations.ts, engine/ladder/lab-targets.ts) has no page mount yet: its situations=1
  // is refused with a stated reason, and flood-ladder=1 starts no ladder for it. Decided by the members, never by the key.
  const ladder = floodLadderOn(search) && (curriculum?.ladder as { readonly targets?: unknown } | undefined)?.targets === FLOOD_LADDER_TARGET_TABLE;
  // Plan 019, unit G2d: rows that are not flood's mount through the common source (engine/external/rows-situations.ts)
  // with the reader their rows name (engine/external/situation-readers.ts); rows with no reader keep L8's refusal.
  if (situations !== undefined && floodSituationsOn(search) && situations.rows !== FLOOD_SITUATION_ROWS) {
    // Plan 028, unit SI (was `situationsReaderFor(situations.rows)`): the reader may say the curriculum's wording rows as
    // this page may show them (a draft only with drafts=1, marked " [draft]", the context slides' convention), and knows
    // whether the page shows the question band. A reader that says no words (the Lab's) ignores both.
    const wording = curriculum?.wording ?? null;
    const reader = situationsReaderFor(situations.rows, {
      words: (row) => {
        const w = scaffoldWording(row, search, wording);
        return w === null ? null : w.draft ? `${w.text} [draft]` : w.text;
      },
      questionBand: questionOn(search),
    });
    if (reader === null) {
      const reason = "situations=1 is refused: this simulation's situations rows (plan 016 L8, proposed) have no page mount yet";
      ctx.debug.floodChooserRefused = reason;
      console.warn(reason);
      return null;
    }
    return mountRowsSituations(ctx, actions, search, floodStatement, curriculum!, situations.defaults, reader, page, pageBusy, prove);
  }
  if (situations !== undefined && floodSituationsOn(search)) return mountFloodSituations(ctx, actions, page, search, floodStatement, resources, situations.defaults, ladder, openView, prove, pageBusy);
  if (!claimsOn(search)) return null;
  const model = modelParam(search);
  if (model.kind === "none") return null;
  const refuse = (reason: string): null => {
    ctx.debug.floodChooserRefused = reason;
    console.warn(reason);
    return null;
  };
  // Plan 016, unit L5: a curriculum whose claims are proposed (the Lab face's, OL13) runs the chooser only with drafts=1.
  // Plan 016, unit L5m: the Lab face's claims member is approved (the owner, 2026-12-07), so this no longer refuses it;
  // the chooser reads flood's tables (engine/external/flood.ts), none of the Lab face's still-proposed claims fields.
  const draftRefusal = curriculum !== null ? draftMembersRefusal(curriculum, ["claims"], search, "claims=1") : null;
  if (draftRefusal !== null) return refuse(draftRefusal);
  if (model.kind === "invalid") return refuse(`model=${model.value} is refused: the flood chooser takes model=recorded:<name>`);
  if (!(model.name in FLOOD_RECORDED_PROPOSALS)) {
    return refuse(`model=recorded:${model.name} is refused: no flood recorded proposals of that name (known: ${Object.keys(FLOOD_RECORDED_PROPOSALS).sort().join(", ")})`);
  }
  const file = parseRecordedFile(FLOOD_RECORDED_PROPOSALS[model.name], FLOOD_PROPOSAL_TRIGGERS);
  if (!file.ok) return refuse(`model=recorded:${model.name} is refused: the file is not valid: ${file.error}`);
  const external = createFloodExternal({
    record: actions.record,
    dispatch: (request) => actions.dispatcher.dispatch(request),
    page,
    vocabulary: ctx.sim.vocabulary,
    switches: floodKnownSwitches(search),
    ...(floodStatement
      ? {
          poser: {
            whyNot: (id: string) => floodStatement.whyNot(id),
            pose: (id: string, supportSeq: number) => floodStatement.pose(id, supportSeq),
            // Plan 018, FS1: only with signs=1 and a family.
            ...(floodStatement.bySibling ? { poseBySibling: (id: string, supportSeq: number) => floodStatement.bySibling!(id, supportSeq) } : {}),
          },
        }
      : {}),
    // Plan 018, L2: only with flood-ladder=1.
    ...(ladder ? { ladder: floodLadderPorts(search, actions)! } : {}),
  });
  const proposer = createRecordedProposer({
    record: actions.record,
    external,
    items: file.items,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
    debounceMs: ENGINE_TIMING.debounceMs,
    triggers: createFloodTriggerReader,
    // Plan 018, SC1 (G1-13, the owner's "yes"): a proposal stopped only by the quiet interval is held until it ends.
    hold: { now: Date.now },
  });
  const name = model.name;
  const status = () => {
    const s = proposer.status();
    return { name, fired: s.fired, total: s.total };
  };
  ctx.debug.floodChooser = {
    snapshot: (menusFor?: readonly string[]) => external.snapshot(menusFor),
    propose: async (input: unknown) => plain(await external.propose(input)),
    proposer: () => plain({ name, note: `replaying recorded proposals ${name}`, ...proposer.status() }),
    // Plan 018, L2: only with flood-ladder=1.
    ...(ladder ? { ladder: () => external.ladder() } : {}),
  };
  return {
    name,
    status,
    dispose() {
      proposer.dispose();
      external.dispose();
    },
  };
}

// ---- Plan 019, unit G2d: a face's own situations rows (not flood's, not an engine's) on its page ----
//
// With situations=1 on a page whose curriculum face's rows have a reader (engine/external/situation-readers.ts: today
// the Lab face's rows, plan 016 L8), the common source (engine/external/rows-situations.ts) drives the common scheduler
// with the face's parameters and rows, and carries each delivered candidate out through the page's card (a card) or the
// single gate, source `rules` (a wordless tour). It needs what flood's table needs (claims=1, statements=1, facts=1,
// tiers=1, no model=), refused with a stated reason as flood's.
// DRAFTS (best guess, docs/completion/019-G2d.md): a face whose `drafts` names "situations" runs its rows only with
// drafts=1. Without it nothing is mounted and nothing is refused aloud: the reason is on
// `window.__hazbot.situationsDraftsOnly` (no `*Refused` key, no console warning), as a draft wording row is simply not
// shown without drafts=1. The rows put up no words of their own: a card poses an approved statement in its approved
// words, a tour is wordless. Debug: `window.__hazbot.floodChooser` = { decisions(), status(), reader, drafts }.
// Plan 030 EP: the rows path's ordinary statement rows held by the intro sequence (BR2) and waiting for its signs
// (R4-card-over-signs): Evolution Readiness's card and its revisit (curricula/evolution-readiness/situations.ts).
export const ROWS_INTRO_HOLDS: ReadonlySet<string> = new Set(["R-er-card", "R-er-revisit"]);
// (Plan 030 LB's ROWS_ARC_HOLDS, the card rows that waited for an R-adapt point, is removed with R-adapt: plan 031 M2.)
function mountRowsSituations(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  actions: Pick<Actions, "record" | "dispatcher">,
  search: string,
  floodStatement: Pick<FloodStatement, "pose" | "whyNot"> | null,
  curriculum: Curriculum,
  decisions: FloodScaffoldDecisions,
  reader: SituationsReader,
  // Plan 030 EP: the page, for the intro presenter (intro=1 only).
  page: string = "",
  // Plan 031 iteration 2, I2-T2: the page's busy (mountSituations).
  pageBusy?: () => boolean,
  // Plan 031 unit M (M1): the page's "Change my mind" session (features/change-my-mind.ts, cmm=1). Absent or null: no
  // counterclaim is raised, as before.
  prove: FloodProvePresenter | null = null,
): FloodChooser | null {
  const refuse = (reason: string): null => {
    ctx.debug.floodChooserRefused = reason;
    console.warn(reason);
    return null;
  };
  const drafts = (curriculum.drafts ?? []).includes("situations");
  if (drafts) {
    const held = draftMembersRefusal(curriculum, ["situations"], search, "situations=1");
    if (held !== null) {
      ctx.debug.situationsDraftsOnly = held.replace("situations=1 is refused: ", "situations=1 does nothing here: ");
      return null;
    }
  }
  const missing = floodSituationsMissing(search);
  if (missing.length > 0) return refuse(`situations=1 is refused: it needs ${missing.join(", ")} as well`);
  if (modelParam(search).kind !== "none") return refuse("situations=1 is refused with model=: the page takes one source, the situations table or a recorded file");
  if (floodStatement === null) return refuse("situations=1 is refused: the page has no statement card");
  const fs = floodStatement;
  // Plan 030 EP (the owner's round-4 BR4-E-mechanism = port): the intro sequence on this path, only with intro=1 and
  // its requirements met (the same presenter and refusals as flood's, mountIntroPresenter; a reader that names no run
  // closes cannot raise the rows). Ordinary rows held: the face's statement card and its revisit (ROWS_INTRO_HOLDS).
  // Plan 030 LB: only on a curriculum with intro rows (K18): the Lab face has none, and its reader now names its run closes
  // for the arc (below), so the intro presenter's own refusal would replace the stated "no intro triads" reason.
  const introP = reader.introCloses !== undefined && curriculum.introTriads !== undefined ? mountIntroPresenter(ctx, actions, search, fs as Partial<Pick<FloodStatement, "intro">>, decisions, () => page, null, pageBusy) : null;
  const port = introPortOf(resolveSim(ctx.sim));
  const rowsIntro = introP !== null && port?.intro !== undefined ? { situations: { ...introP.situations, reader: introP.situations.reader!, startAnchor: port.intro.startAnchor }, holds: ROWS_INTRO_HOLDS, present: introP.present } : null;
  // Plan 030 EA (the owner's round-4 BR4-E-author = after-intro): the arc's point on this path, only with intro on and a
  // family arc reader (sims/intro-ports.ts `arcReader`): the same presenter and refusals as flood's (mountArcPresenter).
  // Plan 031 M2: R-adapt retired (was: two points, with the card rows held at an R-adapt's close).
  const arcReader = port?.arcReader;
  const arcP = reader.introCloses !== undefined && arcReader !== undefined ? mountArcPresenter(ctx, actions, search, null) : null;
  const rowsArc = arcP !== null && arcReader !== undefined ? { situations: { ...arcP.situations, reader: arcReader }, present: (row: "R-author", key: string, anchor: string) => arcP.present(row, key, anchor) } : null;
  // Plan 031 unit M (M1): "Change my mind" on this path (Evolution Readiness), with the session mounted and the family's
  // counterclaim port: the family-neutral raiser at the reader's run closes, carried out by the session.
  const counterRaiser = reader.introCloses !== undefined ? counterclaimRaiserFor(ctx.sim, prove) : null;
  const rowsCounter = counterRaiser !== null && prove !== null ? { raiser: counterRaiser, present: (claim: string, key: string) => prove.present(claim, key) } : null;
  const source = createRowsSituationsSource({
    ...(rowsIntro !== null ? { intro: rowsIntro } : {}),
    ...(rowsArc !== null ? { arc: rowsArc } : {}),
    ...(rowsCounter !== null ? { counterclaims: rowsCounter } : {}),
    // Plan 031 iteration 2, I2-T2: nothing is delivered while the page is busy (a tour plays).
    ...(pageBusy ? { busy: pageBusy } : {}),
    record: actions.record,
    reader,
    defaults: decisions,
    poser: { whyNot: (id) => fs.whyNot(id), pose: (id, supportSeq) => fs.pose(id, supportSeq) },
    dispatch: (request) => actions.dispatcher.dispatch(request),
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
    now: Date.now,
  });
  ctx.debug.floodChooser = {
    reader: reader.name,
    drafts,
    decisions: () => source.decisions(),
    status: () => plain({ source: "situations", ...source.status() }),
  };
  return {
    name: "situations",
    status: () => ({ source: "situations", ...source.status() }),
    dispose: () => source.dispose(),
  };
}

// Plan 018, unit S2 (see above): the chooser with the situations table as its source.
function mountFloodSituations(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  actions: Pick<Actions, "record" | "dispatcher"> & Partial<Pick<Actions, "bindAssist">>,
  page: string,
  search: string,
  floodStatement: Pick<FloodStatement, "pose" | "whyNot"> & Partial<Pick<FloodStatement, "revisit" | "revisitWhyNot" | "bySibling" | "triads" | "intro">> | null,
  resources: FloodResourcePresenter | null = null,
  // Plan 019, unit A7: the curriculum's situations parameters (the owner's D3 to D10) and whether the ladder mounts.
  decisions: FloodScaffoldDecisions = FLOOD_SCAFFOLD_DEFAULTS,
  ladder: boolean = false,
  // Plan 019, unit F5: with the open view, every reader below reads the record through it (each map its own view page),
  // and the page is the view page of the map in view; writes still go to the record itself.
  openView: OpenView | null = null,
  // Plan 020, unit PW1: the "Prove me wrong" card (prove=1 only).
  prove: FloodProvePresenter | null = null,
  // Plan 031 iteration 2, I2-T2: the page's busy (mountSituations).
  pageBusy?: () => boolean,
): FloodChooser | null {
  const raw = actions.record;
  if (openView !== null) actions = { ...actions, record: openView.record(raw) };
  const pageNow = (): string => (openView === null ? page : openView.page(raw.entries()));
  const refuse = (reason: string): null => {
    ctx.debug.floodChooserRefused = reason;
    console.warn(reason);
    return null;
  };
  const missing = floodSituationsMissing(search);
  if (missing.length > 0) return refuse(`situations=1 is refused: it needs ${missing.join(", ")} as well`);
  if (modelParam(search).kind !== "none") return refuse("situations=1 is refused with model=: the flood chooser takes one source, the situations table or a recorded file");
  if (floodStatement === null) return refuse("situations=1 is refused: the page has no flood card");
  const fs = floodStatement;
  const poser: FloodPoser = {
    whyNot: (id, rules) => fs.whyNot(id, rules),
    pose: (id, supportSeq, rules) => fs.pose(id, supportSeq, rules),
    // Unit I4's revisit (revisit=1): beside the run that last met the claim's seen-enough moment on this page.
    ...(fs.revisit && fs.revisitWhyNot
      ? {
          revisitWhyNot: (id: string) => {
            const basis = revisitBasis(actions.record.entries(), id, pageNow(), FLOOD_CLAIM_MAP);
            return fs.revisitWhyNot!(id, basis === null ? null : basis.moment.startedSeq);
          },
          revisit: (id: string, supportSeq: number) => {
            const basis = revisitBasis(actions.record.entries(), id, pageNow(), FLOOD_CLAIM_MAP);
            return fs.revisit!(id, basis === null ? null : basis.moment.startedSeq, supportSeq);
          },
        }
      : {}),
    // Plan 018, FS1: only with signs=1 and a family.
    ...(fs.bySibling ? { poseBySibling: (id: string, supportSeq: number) => fs.bySibling!(id, supportSeq) } : {}),
    // Plan 018, FT2: only with triads=1 and a family (the flood card's triad poser).
    ...(fs.triads
      ? {
          // Plan 018, SC1: with the situations' D8 (`rules.pausedPastPeak`), a triad may come up at a pause past the peak.
          triadWhyNot: (triad: string, rules?: { readonly pausedPastPeak: boolean }) => fs.triads!.whyNot(triad, rules?.pausedPastPeak === true ? { pausedPastPeak: true } : undefined)?.reason ?? null,
          poseTriad: async (triad: string, supportSeq: number, rules?: { readonly pausedPastPeak: boolean }) => (await fs.triads!.pose(triad, { supportSeq, ...(rules?.pausedPastPeak === true ? { pausedPastPeak: true } : {}) })).ok,
        }
      : {}),
  };
  // Plan 030, unit U8: the intro sequence, only with intro=1 (in flood's and evo's defaults profiles since plan 030 EA; intro=0 turns it off) and its requirements met; a
  // refusal is stated on `__hazbot.introRefused` and the chooser mounts without it, exactly as before.
  const intro = mountIntroPresenter(ctx, actions, search, fs, decisions, pageNow, openView, pageBusy);
  // Plan 030 Part C: the arc (R-author; plan 031 M2 retired R-adapt), only with intro=1; independent of the intro presenter's refusals (the
  // arc's rows are points at existing controls, not intro rows).
  const arc = mountArcPresenter(ctx, actions, search, openView);
  const external = createFloodExternal({
    record: actions.record,
    dispatch: (request) => actions.dispatcher.dispatch(request),
    page,
    vocabulary: ctx.sim.vocabulary,
    switches: floodSituationsKnownSwitches(search),
    poser,
    rules: { pausedPastPeak: decisions.d8.pausedPastPeak },
    ...(openView !== null ? { pageOf: pageNow } : {}),
    // Plan 018, L2: only with flood-ladder=1.
    ...(ladder ? { ladder: floodLadderPorts(search, actions)! } : {}),
  });
  const source = createFloodSituationsSource({
    record: actions.record,
    external,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
    now: Date.now,
    // Plan 031 iteration 2, I2-T2: nothing is delivered while the page is busy (a tour plays).
    ...(pageBusy ? { busy: pageBusy } : {}),
    // Plan 018, L2: R-display and R-slider start the flood ladder (only with flood-ladder=1).
    ...(ladder ? { ladder: true } : {}),
    // Plan 018, RC1: resource offers as candidates (only with resources=1).
    ...(resources !== null ? { resources } : {}),
    // Plan 018, FS1: D7's sibling signs, only when the card poses through a sibling (signs=1 with a family).
    ...(fs.bySibling ? { signPoseable: () => true } : {}),
    // Plan 018, FT2: the triad rule, only with triads=1 and a family; a triad fits when the poser's lasting checks
    // pass on this page (the family's size, every sign in the table, the target a statement of the page).
    ...(fs.triads ? { triadPoseable: (p: string, triad: string) => p === pageNow() && fs.triads!.fits(triad) === null } : {}),
    // Plan 020, PW1: counterclaims in the "Prove me wrong" card, only with prove=1.
    ...(prove !== null ? { prove } : {}),
    // Plan 020, FD1: fading the pushes, only with fade=1 (engine/external/flood-fade.ts; in flood's defaults profile since plan 020 AP2).
    ...(fadeOn(search) ? { fade: true } : {}),
    // Plan 021, OX4 (OX-D6 (c)): on the open page's view, a map switch continues the host's visit (the cap counts per
    // question in force within it); (OX-D2 (b)) with question=1 and the band on the page, the wordless point at it.
    ...(openView !== null ? { continuesVisit: (e: EvidenceEntry) => floodOpenMapSwitch(raw.entries(), e), companionSpans: true } : {}),
    ...(openView !== null && questionOn(search) && questionPlace(curriculumFor(ctx.sim)?.questions, curriculumFor(ctx.sim)?.id ?? null, openView.host, search).kind !== "none"
      ? { questionPoint: createQuestionPoint(document, (request) => actions.dispatcher.dispatch(request as never)) }
      : {}),
     // Plan 030, U8: the intro sequence, only with intro=1 (mountIntroPresenter).
    ...(intro !== null ? { intro } : {}),
    // Plan 030 Part C: the arc, only with intro=1 (mountArcPresenter).
    ...(arc !== null ? { arc } : {}),
  });
  ctx.debug.floodChooser = {
    snapshot: (menusFor?: readonly string[]) => external.snapshot(menusFor),
    decisions: () => source.decisions(),
    status: () => plain({ source: "situations", ...source.status() }),
    // Plan 018, L2: only with flood-ladder=1.
    ...(ladder ? { ladder: () => external.ladder() } : {}),
  };
  return {
    name: "situations",
    status: () => ({ source: "situations", ...source.status() }),
    dispose() {
      source.dispose();
      external.dispose();
    },
  };
}

// Plan 030, unit U8 (docs/plans/2026-12-10-030-intro-triads-investigation.md B3.4; docs/completion/030-U1-U8.md): the
// intro sequence's presenter for the flood situations (features/intro-sequence.ts createIntroPresenter), or null. Only
// with intro=1. It needs: the card's intro poser (statements=1, triads=1 and a family: the intro triad is put up by the
// family), a simulation with a saved-runs shelf (its adapter's runRecord and runPhase), the curriculum's intro rows
// (K18), at least one of them posable (APPROVED, or PROPOSED with drafts=1), and not the open page (its view pages are
// no activity's first model page). Otherwise the reason is on `__hazbot.introRefused` and nothing of it exists.
// Debug: __hazbot.intro = { rows, carried(), showing() }.
function mountIntroPresenter(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  actions: Pick<Actions, "record" | "dispatcher">,
  search: string,
  fs: Partial<Pick<FloodStatement, "intro">>,
  decisions: FloodScaffoldDecisions,
  pageNow: () => string,
  openView: OpenView | null,
  // Plan 031 iteration 3 (I3-F4..F6): the page's busy, for the first-time flow's turns. Absent: never busy.
  pageBusy?: () => boolean,
): FloodIntroPresenter | null {
  if (!introOn(search)) return null;
  // Plan 030 EP: the simulation's port (its facts member's `intro`: its reader and its Start anchor).
  const port = introPortOf(resolveSim(ctx.sim));
  const refuse = (reason: string): null => {
    ctx.debug.introRefused = `intro=1 is refused: ${reason}`;
    console.warn(ctx.debug.introRefused);
    return null;
  };
  if (fs.intro === undefined) return refuse("the intro triad is put up by the family: it needs triads=1 with family= (and statements=1)");
  if (openView !== null) return refuse("the open page is in no curriculum's page order, so never in the intro scope");
  const adapter = resolveSim(ctx.sim);
  if (adapter?.runRecord === undefined || adapter.runPhase === undefined) return refuse("this simulation has no saved-runs shelf (its adapter's runRecord and runPhase)");
  // Plan 030 LB: a port with no intro part (the Lab's carries the arc alone) is "no intro port", as before.
  const introPart = port?.intro;
  if (introPart === undefined) return refuse(`the simulation "${adapter.key}" has no intro port (its facts member's intro: a reader and a Start anchor)`);
  const curriculum = curriculumFor(ctx.sim);
  // Plan 030 round 2: an empty K18 (every authored row withdrawn: flood today, docs/completion/030-R2.md) is "no intro triads".
  // Plan 030 round 2 (Part 3, the scope): the page list the scope counts on is K12 `pageOrder`, else K1 `pages.ids`.
  // Plan 030 round 3 (the owner's R2-Q4): a face of a curriculum (the Lab's) counts the page order of the curriculum it is
  // a face of (curricula/index.ts introScopeListOf), so its pages are later pages, never in the scope.
  const scopeList = curriculum === null ? undefined : introScopeListOf(curriculum);
  if (curriculum?.introTriads === undefined || curriculum.introTriads.length === 0 || scopeList === undefined) return refuse("the curriculum has no intro triads (K18) or no page list (K12, K1)");
  const rows = introEligibleRows(curriculum.introTriads, { drafts: draftsOn(search), memberIsDraft: curriculum.drafts?.includes("introTriads") === true });
  if (rows.length === 0) return refuse(`the curriculum "${curriculum.id}" has its intro triads proposed, not approved (shown only with drafts=1)`);
  const pageOrder = scopeList;
  const questionPages = curriculum.questions?.pages;
  // Plan 030 round 4: the reader port over these rows (their intro-only holds and intro-only statements: the owner's
  // R3-effect, intro-only; sims/flooding-model/facts/intro-reader.ts), for the save nudge and the selection alike.
  const introReader = introPart.reader(rows);
  const situations = { rows, pageOrder, ...(questionPages !== undefined ? { questionPages } : {}), reader: introReader, faded: (entries: readonly EvidenceEntry[]) => introFaded(entries, deriveRunCores(entries, adapter.runLifecycle).map((r) => r.core)) };
  const presenter = createIntroPresenter({
    record: actions.record,
    dispatch: (request) => actions.dispatcher.dispatch(request as never),
    poser: fs.intro.poser,
    page: pageNow,
    rows: (p) => introRowsOn(rows, p, pageOrder, questionPages),
    reader: introReader,
    targetOk: (id) => fs.intro!.targetOk(id),
    nodeKindOf: (id) => fs.intro!.nodeKindOf(id),
    pausedPastPeak: decisions.d8.pausedPastPeak,
    pausedNow: floodPausedPastPeak,
    runOpen: (entries) => engineFreeFacts(adapter).facts?.runOpen(entries) ?? false,
    startAnchor: introPart.startAnchor,
    // Plan 031 iteration 3 (I3-F4..F6): the first-time flow, part of this presenter.
    ...(adapter.runLifecycle !== undefined ? { flow: firstFlowOptions(curriculum, rows, introReader, adapter.runLifecycle, pageBusy) } : {}),
  });
  ctx.debug.intro = { rows: rows.map((r) => r.id), carried: () => presenter.carried(), showing: () => plain(presenter.showing()), ...flowDebug(presenter) };
  INTRO_FLOW_PENDING.set(ctx.debug, () => presenter.pending());
  return { situations, present: (row, key, point) => presenter.present(row, key, point) };
}

// Plan 030, Part C (docs/plans/2026-12-10-030-intro-triads-investigation.md C3; docs/completion/030-C.md): the arc's
// presenter for the flood situations (features/arc.ts), or null. Only with intro=1 (in flood's and evo's defaults profiles since plan 030 EA; intro=0 turns it off). It needs a
// page list the stages are counted on (curricula/index.ts introScopeListOf) and not the open page (in no page order).
// The stage boundaries are the curriculum's (`arcStages`, else the default). Otherwise the reason is on
// `__hazbot.arcRefused`. Debug: __hazbot.arc. (Plan 031 M2: R-adapt retired; the presenter carries R-author only.)
function mountArcPresenter(
  ctx: Pick<FeatureContext, "sim" | "debug">,
  actions: Pick<Actions, "dispatcher" | "record">,
  search: string,
  openView: OpenView | null,
  // Plan 030 WA (the engine's page): the presenter's `fromHome`. Absent: exactly as before. (Plan 031 M2: the run-open
  // reader served only R-adapt's hold behind "Why?" and is removed.)
  po: { readonly fromHome?: boolean } = {},
): FloodArcPresenter | null {
  if (!introOn(search)) return null;
  const refuse = (reason: string): null => {
    ctx.debug.arcRefused = `the arc (intro=1) is refused: ${reason}`;
    return null;
  };
  if (openView !== null) return refuse("the open page is in no curriculum's page order");
  const curriculum = curriculumFor(ctx.sim);
  const pageOrder = curriculum === null ? undefined : introScopeListOf(curriculum);
  if (curriculum === null || pageOrder === undefined) return refuse("the curriculum has no page list (K12, K1)");
  const stages = arcStagesOf(curriculum);
  const presenter = createArcPresenter({ dispatch: (request) => actions.dispatcher.dispatch(request as never), ...(po.fromHome === true ? { fromHome: true } : {}) });
  ctx.debug.arc = { stages, carried: () => presenter.carried() };
  return { situations: { pageOrder, stages }, present: (row, key, anchor) => presenter.present(row, key, anchor) };
}

export const mountFloodChooser = mountSituations;

// Plan 031 unit M (M1; docs/completion/031-M.md): the family-neutral counterclaim raiser (engine/external/counterclaims.ts)
// for a simulation with a counterclaim port (sims/counterclaim-ports.ts: wildfire, Evolution Readiness) and the page's
// "Change my mind" session, over the curriculum's statements, claims map and triads. Null otherwise (no session, flood,
// the Lab, a curriculum without those members).
export function counterclaimRaiserFor(sim: FeatureContext["sim"], prove: FloodProvePresenter | null): CounterclaimRaiser | null {
  if (prove === null) return null;
  const port = counterclaimPortOf(resolveSim(sim));
  const c = curriculumFor(sim);
  const map = c?.claims?.map as ClaimMap | undefined;
  if (port === null || c?.statements === undefined || map === undefined) return null;
  const counterclaims = counterclaimsOf({ table: c.statements.table, map, ...(c.triads !== undefined ? { triads: c.triads as readonly TriadRow[] } : {}), reads: (id, page) => port.reads(id, page) });
  return createCounterclaimRaiser({ counterclaims, reader: port.reader, poseable: (page, claim) => prove.poseable(page, claim) });
}

// ---- Plan 031 iteration 3, unit F: the first-time flow's options for the intro presenter (features/first-flow.ts) ----
// The F4 reader is the intro port's over the curriculum's eligible rows (it reads every statement the port reads, and
// the rows' intro-only statements); a statement's truth is its intro row's (`truths`), else the curriculum claim map's
// `trueInModel` (true / false; "unknown" is null: no ring, row F-no-reader).
function firstFlowOptions(curriculum: Curriculum, rows: readonly IntroTriadRow[], reader: IntroReader, lifecycle: SimRunLifecycle, busy: (() => boolean) | undefined): FirstFlowOptions {
  const truths = new Map<string, boolean>();
  for (const r of rows) r.signs.forEach((s, i) => (truths.has(s) ? null : truths.set(s, r.truths[i] === true)));
  const map = (curriculum.claims?.map as ClaimMap | undefined)?.claims ?? [];
  return {
    reader,
    truthOf: (id) => truths.get(id) ?? (() => {
      const t = map.find((c) => c.id === id)?.trueInModel;
      return t === true || t === false ? t : null;
    })(),
    lifecycle,
    busy: busy ?? (() => false),
    marks: userMarks(),
    curriculum: curriculum.id,
  };
}
const flowDebug = (presenter: { readonly flow: FirstFlow | null; pending(): boolean }) =>
  presenter.flow === null ? {} : { flow: { status: () => plain(presenter.flow!.status()), log: () => presenter.flow!.log(), pending: () => presenter.pending() } };
// I3-F7: the page's intro presenter's `pending`, by the page's debug object (main.ts gives it to the Next Page point).
const INTRO_FLOW_PENDING = new WeakMap<object, () => boolean>();
export const introFlowPending = (debug: object): boolean => INTRO_FLOW_PENDING.get(debug)?.() === true;

// Plan 020, unit PW1: what the "Prove me wrong" card (features/prove.ts) reads of the flood external, through this file,
// the one feature that mounts it (actions/import-graph.test.ts): the counterable claims of a page, and a card posing's
// intent and rung.
export { floodCounterable, floodCounterpart } from "../engine/external/flood-situations";
export { FLOOD_POSING_RUNG, floodPosingIntent } from "../engine/external/flood";
export type { FloodProvePresenter };
// Plan 024, unit CM1: what the "Change my mind" session (features/change-my-mind.ts) reads of the flood external, through
// this file: the port and its rule responder, the proposal check, the recorded stand-in, and the runs' readings.
export { CMM_MAX_REPLY_MOVES, CMM_RULE_RESPONDER, cmmMoveProblem, cmmReplyParts, cmmRuleResponderFor, cmmRunReadings, cmmRunShows, recordedCmmResponder } from "../engine/external/cmm-responder";
// Plan 031 unit M (M1): the family-neutral counterclaims (engine/external/counterclaims.ts), for "Change my mind" on
// wildfire and Evolution Readiness.
export { counterclaimsOf, createCounterclaimRaiser } from "../engine/external/counterclaims";
export type { CmmMoveResponder, CmmReply, CmmResponder, CmmRunReading, CmmSnapshot, CmmSnapshotTurn } from "../engine/external/cmm-responder";
