// Plan 009, unit M2 (from plan 001's unit 15; the owner's H5 "every page" and
// ruling 12 "wordless only while a page's tour plays"): a WORDLESS TOUR when a
// page is entered, introducing what is new on that page compared with the
// page before (docs/completion/009-M2.md has the per-page list).
//
// The switch: `tour=1` in the page's URL (the style of `inspect=1` and
// `family=1`). Without it nothing here is created, so the page is exactly what
// it was.
//
// How a tour starts. A page is entered at each `rung` entry of the record: the
// one the page writes at load (features/actions.ts) and the one a page change
// writes (features/page-change.ts). For the page entered, the simulation's
// script named `tour-<page>` (sims/wildfire-model/scripts.ts: `tour-a2p3`,
// `tour-a2p4`, `tour-a2p5`) is WAITING from the `rung` entry until the page is
// ready (`ready()`: Hazbot on the stage, the bridge ready, the next page not
// still loading), then PLAYS through the script runner, every action a
// dispatcher request with source `script`. A page with no such script has no
// tour.
//
// How it ends:
//  - `finished`: the script ran to its end (it ends with clearPulse, goHome);
//  - `stopped`: the student acted on the simulation (`isStudentAct`: any
//    press, a run started or paused, a spark placed, a setup value changed, the
//    graph opened...; the simulation's own list, `studentActs`, since plan 019
//    unit M2). The tour STOPS rather than yields: once the student is
//    acting, what the tour points at is in their hands, and pointing on during
//    a run would compete with the run for their attention (the reading is in
//    the completion note). Hazbot's pulse is cleared and it goes home;
//  - `left`: another page was entered while it waited or played;
//  - `failed`: the script did not parse (nothing was dispatched).
// A stop never blocks anything: the tour holds nothing and covers nothing, so
// the student can act at any moment, and the act itself is what stops it.
//
// Words: a tour script has only wordless actions (a test asserts it against
// ACTION_SPECS' `words` flag). Plan 020, unit FR2 (the owner's G-2 B, round 3,
// reversing plan 009 amendment 12 and plan 019 OD11 for approved caption rows
// only): the one exception is `caption` whose row is one of the page's approved
// caption rows (`captions.rows(page)`; features/tour-captions.ts); its words
// are the row's, never free text. The tour draws a caption itself
// (`captions.show`) and dispatches nothing for it, so it writes no record
// entry; it is cleared at the next caption and when the tour ends. Without
// `captions` (every page without tour=1 never gets here; and a simulation whose
// curriculum has no caption table) a caption is not admitted, exactly as before.
// Plan 031, unit Q (features/tour-words.ts): `captions.rows(page)` also admits the page's first-encounter rows (a
// control's approved first-use gloss wording, or a draft under drafts=1); the page decides at the step whether they
// show (the record's first encounter) and records what it showed (a `tour-words` entry, written by the page, not by
// this file, whose code is unchanged by unit Q).
// While a tour waits or plays, `busy()` is true,
// and the engine (engine/index.ts, option `busy`) starts nothing, asks nothing
// and poses nothing, and refuses a proposal's start; when it ends `onIdle`
// lets the engine read the record again, and the existing rule alone governs
// statements (plan 007 amendment 11: none before the session's first completed
// run).
//
// The reward (plan 001 unit 15, R24): at the start of the sitting, when the
// record holds no completed run yet, the script `first-run-reward` is armed:
// at the first run that burns out by itself Hazbot emotes `celebrate`. It is
// not part of any page's tour (it does not make the page busy), and it stays
// armed across a page change until it fires.
//
// Debug: window.__hazbot.tour.status() (plain data).
import { ACTION_SPECS, WILDFIRE_STUDENT_ACTS, type Action, type SimRunLifecycle, type SimRunTracker, type SimScripts, type SimTourCue, type SimVocabulary, type StreamEvent, type EvidenceEntry } from "@hazbot/contracts";
import type { EventStreamPort, Timers } from "../actions/holds";
import { statementSignals } from "../engine/facts/statements";
import { parseScript, type Script } from "../sources/script/language";
import { runScript, type DispatchHandleLike, type ScriptRequest, type ScriptRun } from "../sources/script/runner";
import { dropSilentStops } from "./tour-stops";

export const TOUR_PARAM = "tour";
export const tourOn = (search: string): boolean => new URLSearchParams(search).get(TOUR_PARAM) === "1";
export const tourScriptName = (page: string): string => `tour-${page}`;
export const REWARD_SCRIPT = "first-run-reward";

// The simulation's events that are the student acting on it, besides every press (`…Clicked`). Plan 019, unit M2 (the
// owner's G2 mark 3c, 2026-12-07): each simulation declares its own, the adapter member `studentActs` (contracts
// WILDFIRE_STUDENT_ACTS, FLOOD_STUDENT_ACTS, LAB_STUDENT_ACTS), given to createTour as `studentActs`. Absent: wildfire's
// list, which until M2 was this file's ACT_EVENTS, the one list for every simulation (moved unchanged to contracts
// wildfire-model.ts), so wildfire's tours stop exactly as before and a simulation that declares none is unchanged.
export const DEFAULT_STUDENT_ACTS: readonly string[] = WILDFIRE_STUDENT_ACTS;
export const isStudentAct = (name: string, acts: ReadonlySet<string> | readonly string[] = DEFAULT_STUDENT_ACTS): boolean =>
  name.endsWith("Clicked") || ("has" in acts ? acts.has(name) : acts.includes(name));

// True when every action of the script is wordless (ACTION_SPECS `words`). Plan 020, unit FR2: or a `caption` whose
// row is in `captionRows` (the page's approved caption rows); any other word-bearing action, or a caption of another row,
// is refused. Absent `captionRows`: none, so every caption is refused (was: `wordlessOnly(script)`, unchanged for a
// script without a caption).
export function wordlessOnly(script: Script, captionRows: ReadonlySet<string> = new Set()): boolean {
  const ok = (a: Action): boolean => !ACTION_SPECS[a.type].words || (a.type === "caption" && captionRows.has(a.row));
  return script.steps.every((s) => (s.kind === "on" ? s.steps.every((t) => t.kind !== "action" || ok(t.action)) : s.kind !== "action" || ok(s.action)));
}

// Plan 020, unit FR2: how a tour shows its captions (features/tour-captions.ts).
export interface TourCaptions {
  // The rows a caption on `page`'s tour may name (its approved caption rows).
  rows(page: string): ReadonlySet<string>;
  // Draws the row's words beside the anchor (replacing any caption showing; plan 024 round 4 FR-a4p7, unit AP4: or, for
  // the anchor already captioned, adding them to its box).
  show(anchor: string, row: string): void;
  clear(why: string): void;
}
const DONE: DispatchHandleLike = { accepted: Promise.resolve(), completed: Promise.resolve() };

// Plan 031, unit T (T1, T3; docs/completion/031-T.md): what the tour tells the page about its rings. `ring` when the tour
// rings an anchor (`pulse`), after the pulse is dispatched (the page shows the control's gloss, features/tour-glosses.ts);
// `unring` at the tour's `clearPulse` and when the tour ends, however it ends. Absent: nothing is told, as before.
export interface TourRings {
  ring(anchor: string): void;
  unring(why: string): void;
}

export type TourEnd = "finished" | "stopped" | "left" | "failed";
export interface TourVisit {
  readonly page: string;
  readonly script: string;
  // The `rung` entry that entered the page.
  readonly rungSeq: number;
  // The record's last seq when the tour began to play (its window is the
  // entries after it, up to and including `endSeq`); null if it never played.
  readonly startSeq: number | null;
  readonly endSeq: number | null;
  readonly end: TourEnd | null;
  // The simulation event that stopped it (`stopped` only).
  readonly stoppedBy: string | null;
}
export interface TourStatus {
  readonly state: "idle" | "waiting" | "playing";
  readonly visits: readonly TourVisit[];
  readonly reward: { readonly armed: boolean; readonly fired: boolean };
  // Plan 031 iteration 3, I3-T1: a finished tour's last stop still standing (`linger`). Absent in older readers' data.
  readonly lingering?: boolean;
}

export interface TourOptions {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  };
  readonly stream: EventStreamPort;
  readonly scripts: SimScripts;
  readonly vocabulary?: SimVocabulary;
  // Plan 019, unit M2: the simulation's student acts (its adapter's `studentActs`); absent, DEFAULT_STUDENT_ACTS.
  readonly studentActs?: readonly string[];
  readonly dispatch: (request: ScriptRequest) => DispatchHandleLike;
  readonly cancelOwner: (owner: string) => unknown;
  // Resolves when the page entered can be toured (Hazbot and the simulation
  // ready, and the tour's targets settled on screen; features/tour-ready.ts).
  // Given the tour script's name. It must always resolve, in bounded time.
  readonly ready: (scriptName: string) => Promise<void>;
  // Called when a tour ends (the engine reads the record again).
  readonly onIdle?: () => void;
  readonly timers?: Timers;
  // How work started from a record or stream listener is deferred (tests may pass a synchronous one).
  readonly defer?: (fn: () => void) => void;
  // Plan 020, unit FR2: the page's tour captions (tour-captions.ts). Absent: no caption is admitted.
  readonly captions?: TourCaptions;
  // Plan 031, unit T: the page's tour rings (TourRings). Absent: nothing is told.
  readonly rings?: TourRings;
  // Plan 031 iteration 3, I3-T1 (the owner: "he should point at Start and Start should flash, but after the simulation is
  // started, he should face forward until needed again"): whether the script named `name`, once FINISHED, leaves its last
  // ring and point standing (features/tour-mount.ts: a page tour shaped to end on Play, its closing clearPulse and goHome
  // taken off). They stand, with the stop's caption, until the student's next act on the simulation (a Start among
  // them) or another page is entered; then the ring and caption are cleared and Hazbot goes home (tidy), where he faces
  // forward. The tour is idle meanwhile (the engine may act). Absent: nothing lingers, as before.
  readonly linger?: (name: string) => boolean;
  // Plan 031, unit S (S4; contracts SimTourCue; docs/completion/031-S.md): the simulation's tour cues. Each is armed at an
  // entry of its page (unless the record holds a student event of its `notAfter`), counts the simulation's events from
  // there, and at its count plays its script as a visit of its own (state "playing", `busy()` true), whose last stop
  // lingers until the student's next act. Its captions are admitted by `captions.rows(<the cue's script name>)`. Absent:
  // none, as before.
  readonly cues?: readonly SimTourCue[];
  // Plan 031, unit V (V4): the simulation's run lifecycle, for a cue that counts run closes (`count.runCloses`). Absent: such
  // a cue is never armed.
  readonly lifecycle?: SimRunLifecycle;
}

export interface Tour {
  // True while a tour waits for its page or plays.
  busy(): boolean;
  status(): TourStatus;
  dispose(): void;
}

let tourCounter = 0;

export function createTour(o: TourOptions): Tour {
  const defer = o.defer ?? ((fn: () => void) => queueMicrotask(fn));
  const lastSeq = (): number => o.record.entries().at(-1)?.seq ?? 0;
  const visits: TourVisit[] = [];
  let state: TourStatus["state"] = "idle";
  let current: { index: number; token: number; owner: string; run: ScriptRun | null } | null = null;
  let token = 0;
  let disposed = false;

  const patch = (index: number, p: Partial<TourVisit>) => {
    visits[index] = { ...visits[index]!, ...p };
  };
  const tidy = (owner: string) => {
    o.dispatch({ source: "script", action: { type: "clearPulse" }, owner });
    o.dispatch({ source: "script", action: { type: "goHome" }, owner });
  };
  // Ends the current tour, if any.
  // Plan 031 iteration 3, I3-T1: a finished tour's last ring and point, standing until the student acts (`linger`).
  let lingering: { readonly owner: string } | null = null;
  // Plan 031, unit W (W2): `home` false: the ring is cleared but Hazbot is not sent home (a cue follows at once).
  const endLinger = (why: string, home = true) => {
    const l = lingering;
    if (l === null) return;
    lingering = null;
    if (home) tidy(l.owner);
    else o.dispatch({ source: "script", action: { type: "clearPulse" }, owner: l.owner });
    o.captions?.clear(why);
    o.rings?.unring(why);
  };
  const end = (how: TourEnd, by: string | null = null, notify = true) => {
    const c = current;
    if (!c) return;
    current = null;
    const wasPlaying = state === "playing";
    if (c.run && how !== "finished") {
      c.run.cancel();
      if (wasPlaying) tidy(c.owner);
    }
    state = "idle";
    const stays = how === "finished" && o.linger?.(visits[c.index]!.script) === true;
    if (stays) lingering = { owner: c.owner };
    // Plan 020, unit FR2: a caption ends with its tour, however it ends (Plan 031 I3-T1: but a lingering last stop's).
    if (!stays) o.captions?.clear(`the tour ${how}`);
    // Plan 031, unit T: and so does a ring's gloss.
    if (!stays) o.rings?.unring(`the tour ${how}`);
    patch(c.index, { end: how, stoppedBy: by, endSeq: visits[c.index]!.startSeq === null ? null : lastSeq() });
    if (notify) o.onIdle?.();
  };

  // Plan 031, unit S (S2; features/tour-stops.ts dropSilentStops): every script a tour plays loses its stops that neither
  // ring a control nor show words. Was: the script's text as given.
  const scriptText = (name: string): string | undefined => (Object.hasOwn(o.scripts, name) ? dropSilentStops(o.scripts[name]!).text : undefined);
  // Plan 031, unit S (S4): the cues armed for the page entered, each with its count. Plan 031, unit V (V4): several may be
  // armed on one page (wildfire a2p3: Start after two sparks, Setup at the first run's close), each counted alone; a cue
  // counting run closes has its own run tracker (the simulation's lifecycle), fed the visit's events. Was: one cue at a
  // time (`cue`).
  // Plan 031, unit W (W2): `primed`: a cue with `count.then` whose closes are counted, waiting for one of its `then` events.
  type ArmedCue = { readonly def: SimTourCue; count: number; readonly rungSeq: number; readonly runs: SimRunTracker | null; primed: boolean };
  let armed: ArmedCue[] = [];
  const armCue = (page: string, rungSeq: number) => {
    armed = [];
    for (const def of o.cues?.filter((c) => c.page === page) ?? []) {
      if (!Object.hasOwn(o.scripts, def.script)) continue;
      const entries = o.record.entries();
      if (entries.some((e) => e.kind === "student-event" && e.frame === undefined && def.notAfter.includes(e.name))) continue;
      if (def.notArmedWhen?.(entries, page) === true) continue;
      const closes = "runCloses" in def.count;
      if (closes && o.lifecycle === undefined) continue;
      armed.push({ def, count: 0, rungSeq, runs: closes ? o.lifecycle!.create() : null, primed: false });
    }
  };
  const needed = (def: SimTourCue): number => ("runCloses" in def.count ? def.count.runCloses : def.count.n);
  // What stream event `e` does to armed cue `c`: nothing, ends it unplayed ("drop"), or plays it ("fire").
  // Plan 031, unit W (W1, W2): a run-closes cue with `only: "completed"` is dropped when its n-th close is a cut run; one with
  // `then` is primed at its n-th close and fires at the next event named in `then` (the same event included). Was: `counts`,
  // and the cue fired at its n-th counted event.
  const step = (c: ArmedCue, e: StreamEvent): "none" | "drop" | "fire" => {
    if (c.def.cancelBy.includes(e.name)) return "drop";
    if (c.def.resetBy.includes(e.name)) {
      c.count = 0;
      return "none";
    }
    const def = c.def.count;
    if (!("runCloses" in def)) return e.name === def.event && ++c.count >= def.n ? "fire" : "none";
    if (!c.primed) {
      const t = c.runs!.observe(e.name, e.data, 0);
      if (t.kind !== "completed" && t.kind !== "abandoned") return "none";
      if (++c.count < def.runCloses) return "none";
      if (def.only === "completed" && t.kind !== "completed") return "drop";
      if (def.then === undefined) return "fire";
      c.primed = true;
    }
    return def.then!.includes(e.name) ? "fire" : "none";
  };
  const enter = (page: string, rungSeq: number) => {
    if (disposed) return;
    const name = tourScriptName(page);
    const text = scriptText(name);
    // Plan 031 iteration 3, I3-T1: another page entered ends a lingering last stop.
    endLinger("another page was entered");
    // Plan 031, unit S (S4): and arms the page's cue, if it has one.
    armCue(page, rungSeq);
    // The page left ends its tour; the engine hears of it only if no tour follows.
    if (current) end("left", null, text === undefined);
    if (text === undefined) return;
    const index = visits.push({ page, script: name, rungSeq, startSeq: null, endSeq: null, end: null, stoppedBy: null }) - 1;
    const mine = ++token;
    const owner = `tour-${page}-${++tourCounter}`;
    current = { index, token: mine, owner, run: null };
    state = "waiting";
    o.ready(name).then(
      () => {
        if (disposed || current?.token !== mine || state !== "waiting") return;
        play(index, mine, owner, text, page);
      },
      () => {
        if (current?.token === mine) end("failed");
      },
    );
  };

  // Plan 031, unit S (S4): a cue's count reached: its script is played now (the page is long ready: the student has
  // been acting on it), as a visit of its own.
  const playCue = (def: SimTourCue, rungSeq: number) => {
    if (disposed) return;
    const text = scriptText(def.script);
    if (text === undefined) return;
    endLinger("a tour cue began");
    if (current) end("left", null, false);
    const index = visits.push({ page: def.page, script: def.script, rungSeq, startSeq: null, endSeq: null, end: null, stoppedBy: null }) - 1;
    const mine = ++token;
    const owner = `tour-${def.script}-${++tourCounter}`;
    current = { index, token: mine, owner, run: null };
    play(index, mine, owner, text, def.script);
  };

  // Plays `text` as the current visit. `rowsKey`: what the captions' rows are asked by (the page; a cue's script name).
  const play = (index: number, mine: number, owner: string, text: string, rowsKey: string) => {
    if (current?.token !== mine) return;
    const parsed = parseScript(text, o.vocabulary);
    if (!parsed.ok || !wordlessOnly(parsed.script, o.captions?.rows(rowsKey))) {
      end("failed");
      return;
    }
    patch(index, { startSeq: lastSeq() });
    state = "playing";
    // Plan 020, unit FR2: a caption is drawn here, never dispatched (no record entry); every other action as before.
    // Plan 031, unit T: a `pulse` and a `clearPulse` are told to the page's rings (after the pulse is dispatched); a
    // `moveTo` that Hazbot could not make (refused: its target is not on screen) sends him home, so a stop he cannot
    // be placed for is pointed at from home (T3's fall-back) and the tour goes on.
    const captions = o.captions;
    const rings = o.rings;
    const dispatch =
      captions || rings
        ? (request: ScriptRequest): DispatchHandleLike => {
            const a = request.action;
            if (a.type === "caption" && captions) {
              if (current?.token === mine) captions.show(a.anchor, a.row);
              return DONE;
            }
            const handle = o.dispatch(request);
            if (rings && current?.token === mine) {
              if (a.type === "pulse") rings.ring(a.anchor);
              else if (a.type === "clearPulse") rings.unring("the tour cleared its ring");
              else if (a.type === "moveTo") return withHomeFallback(handle, request.owner);
            }
            return handle;
          }
        : o.dispatch;
    const withHomeFallback = (handle: DispatchHandleLike, owner: string): DispatchHandleLike => ({
      accepted: handle.accepted,
      completed: Promise.resolve(handle.completed).then(async (r) => {
        const ok = (r as { readonly ok?: unknown } | null | undefined)?.ok;
        if (ok === false && current?.token === mine) await o.dispatch({ source: "script", action: { type: "goHome" }, owner }).completed;
        return r;
      }),
    });
    const run = runScript(parsed.script, { dispatch, stream: o.stream, cancelOwner: o.cancelOwner, owner, ...(o.timers ? { timers: o.timers } : {}) });
    current.run = run;
    void run.done.then((r) => {
      if (r.completed && current?.token === mine) end("finished");
    });
  };

  // The student's first act on the simulation stops the tour (waiting or playing).
  const acts: ReadonlySet<string> = new Set(o.studentActs ?? DEFAULT_STUDENT_ACTS);
  const unsubStream = o.stream.subscribe((e: StreamEvent) => {
    if (disposed) return;
    // Plan 031, unit S (S4): the armed cues count, reset, are cancelled, or fire. Plan 031, unit W: worked out first (the
    // firing cues are played after the stop below, as before), so that a lingering stop ended by the very act that fires a
    // cue hands Hazbot straight on to it (W2: from the Restart stop to Setup, at the student's Restart).
    const firing: ArmedCue[] = [];
    for (const c of [...armed]) {
      const s = step(c, e);
      if (s === "none") continue;
      armed = armed.filter((x) => x !== c);
      if (s === "fire") firing.push(c);
    }
    // Plan 031 iteration 3, I3-T1: the student's act ends a lingering last stop (Start pressed, or anything else).
    // Plan 031, unit W (W2): when the act also fires a cue, the ring and words are cleared but Hazbot is not sent home: the
    // cue's own moves take him from where he stands. Was: always the full tidy (clearPulse, goHome).
    if (lingering !== null && isStudentAct(e.name, acts)) {
      const home = firing.length === 0;
      defer(() => endLinger(`the student's ${e.name}`, home));
    }
    if (current && isStudentAct(e.name, acts)) {
      const mine = current.token;
      defer(() => {
        if (current?.token === mine) end("stopped", e.name);
      });
    }
    for (const c of firing) defer(() => playCue(c.def, c.rungSeq));
  });

  // Every page entry; the page already entered at mount first.
  const unsubRecord = o.record.subscribe((e) => {
    if (e.kind === "rung") defer(() => enter(e.enteredRung, e.seq));
  });
  const entered = [...o.record.entries()].reverse().find((e) => e.kind === "rung");
  if (entered && entered.kind === "rung") defer(() => enter(entered.enteredRung, entered.seq));

  // The reward, armed once per sitting when no run has completed yet.
  let reward: ScriptRun | null = null;
  let rewardFired = false;
  const rewardText = Object.hasOwn(o.scripts, REWARD_SCRIPT) ? o.scripts[REWARD_SCRIPT] : undefined;
  if (rewardText !== undefined && statementSignals(o.record.entries(), null).firstCompletedRunSeq === null) {
    const parsed = parseScript(rewardText, o.vocabulary);
    if (parsed.ok && wordlessOnly(parsed.script)) {
      reward = runScript(parsed.script, { dispatch: o.dispatch, stream: o.stream, cancelOwner: o.cancelOwner, owner: `tour-reward-${++tourCounter}`, ...(o.timers ? { timers: o.timers } : {}) });
      void reward.done.then((r) => {
        rewardFired = r.completed;
      });
    }
  }

  return {
    busy: () => state !== "idle",
    status: () => ({ state, visits: visits.map((v) => ({ ...v })), reward: { armed: reward !== null && !rewardFired, fired: rewardFired }, lingering: lingering !== null }),
    dispose() {
      if (disposed) return;
      end("left");
      endLinger("the tour was disposed");
      disposed = true;
      unsubStream();
      unsubRecord();
      reward?.cancel();
    },
  };
}
