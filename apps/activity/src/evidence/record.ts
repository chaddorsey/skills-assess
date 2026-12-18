import type {
  AssistanceStamp,
  AttachmentEntry,
  EvidenceDraft,
  EvidenceEntry,
  SavedEntry,
  SignPickEntry,
  StreamEvent,
  StudentEventEntry,
  ThinkingEntry,
  SimRunLifecycle,
  SimRunTracker,
  UnsavedEntry,
} from "@hazbot/contracts";
import { createRunTracker, trackerOf } from "./runs";
import { openingLinkProblem, openingProblem, orderedOpening } from "./opening";
import { contextLinkProblem, contextProblem, orderedContext } from "./context";
import { cmmTurnLinkProblem, cmmTurnProblem, orderedCmmTurn } from "./cmm";
import { orderedOwlResponse, owlResponseLinkProblem, owlResponseProblem } from "./owl";
import { orderedStoryboard, storyboardLinkProblem, storyboardProblem } from "./storyboard";
import { orderedTourWords, tourWordsProblem } from "./tour-words";
import { noteLinkProblem, noteProblem, orderedNote } from "./note";
import { orderedQuestion, questionProblem } from "./question";
import { claimEntryLinkProblem, claimEntryProblem, orderedClaimEntry, thinkingClaimLinkProblem, thinkingClaimProblem } from "./claims";
import { orderedRationale, rationaleLinkProblem, rationaleProblem } from "./rationale";
import { orderedSavedRun, savedRunLinkProblem, savedRunProblem } from "./saved";
import { orderedStatement, statementLinkProblem, statementProblem } from "./statement";
import { orderedTimeCourse, timeCourseLinkProblem, timeCourseProblem } from "./time-course";
import type { EvidenceStore } from "./store";
import { upgradeEntry } from "./upgrade";
import { frameProblem, setupKey, setupsOf, shownSetup } from "./frames";

type Stamped = "seq" | "at" | "rung" | "assistance" | "supportSeq";
// (`kept` is part of the subject: the hook may read it.)

// What the `assist` hook is shown: the entry about to be appended, complete
// except for its stamps. For a stream event `actor` and `causeSeq` are
// already decided, so the hook can tell a Hazbot-opened graph from a
// student-opened one. Plan 008, unit A3: a `sign-pick` is stamped the same
// way (amendment 7); no ladder target shows one, so the ladder's hook stamps
// it unaided. Plan 005, unit V1 (K3): so are `saved`, `unsaved` and
// `attachment`, for the same reason.
export type AssistSubject =
  | Omit<StudentEventEntry, Stamped>
  | Omit<ThinkingEntry, Stamped>
  | Omit<SignPickEntry, Stamped>
  | Omit<SavedEntry, Stamped>
  | Omit<UnsavedEntry, Stamped>
  | Omit<AttachmentEntry, Stamped>;
export type AssistHook = (subject: AssistSubject) => AssistanceStamp;

const UNAIDED: AssistanceStamp = { assistance: "unaided", supportSeq: null };

export interface EvidenceRecord {
  append(draft: EvidenceDraft): EvidenceEntry;
  // Appends one event of the simulation's stream as a `student-event`,
  // attributed to the student unless an expected echo claims it.
  // Returns the entry, or null while the event is HELD (see pendEcho): it is
  // then appended, in arrival order, as soon as the expectation it waits on
  // is bound, cancelled or runs out.
  appendStreamEvent(e: StreamEvent, frame?: string): EvidenceEntry | null;
  // Plan 016, unit L3 (evidence/frames.ts): `appendStreamEvent(e, frame)` appends a companion simulation's event with
  // `frame` (absent: the page's own simulation). `addFrame(frame, lifecycle)` gives that frame its own run tracker,
  // fed only its own events (and every page load), rebuilt from the entries the record already holds; an open span
  // the rebuild finds abandoned by a page load that the record does not yet say was abandoned is appended as
  // `abandoned` now. The page's own tracker sees only entries with no frame. A frame with no tracker is recorded and
  // opens no run. Adding a frame twice does nothing.
  // Plan 019, unit G2b: one tracker per companion SETUP of the frame (evidence/frames.ts `setupsOf`: the setup shown by
  // the last `ModelShown` into the frame), so two setups of one simulation on a page (`lab:a2p5`, `lab:a3p2`) never
  // share a span. With one setup, or none known, there is one tracker per frame, as before.
  addFrame(frame: string, lifecycle: SimRunLifecycle | null): void;
  // The simulation logs what Hazbot does to it exactly as if the student had
  // done it (plan KE4). Whoever causes such an event registers it BEFORE
  // causing it, with this call, and gets a ticket:
  //  - the NEXT stream event named `name` that arrives no later than `ttlMs`
  //    after this call is stamped `actor: "hazbot"` and uses the expectation
  //    up; expectations for one name are used oldest first;
  //  - `ticket.bind(seq)` names its cause: the `action-dispatched` entry. The
  //    event's `causeSeq` is that seq. If the event arrives BEFORE bind, the
  //    record holds it (and every stream event after it, so the order is
  //    kept) and appends it when bind is called, with `causeSeq` = the bound
  //    seq. So the echo's entry always comes after its cause's entry and its
  //    `causeSeq` is never provisional: no entry is ever rewritten.
  //  - `ticket.cancel()` withdraws it (nothing was pressed); a held event is
  //    then attributed as if the expectation had never existed.
  //  - `ticket.close()`, after bind, ends it: its echo, if any, has already
  //    arrived (the fence; see EchoTicket.close).
  //  - one that runs out (unbound or not) is dropped and the event is the
  //    student's; a held event whose expectation runs out unbound is appended
  //    as the student's, with `causeSeq: null`.
  // A `ttlMs` that is not a positive finite number registers nothing (the
  // ticket does nothing). Expectations are held in memory only: they do not
  // survive a reload.
  pendEcho(name: string, ttlMs: number): EchoTicket;
  // pendEcho(name, ttlMs).bind(causeSeq): for a cause already in the record.
  expectEcho(name: string, causeSeq: number, ttlMs: number): void;
  // Sets the current rung, then appends a `rung` entry (stamped with the new rung).
  setRung(id: string): EvidenceEntry;
  entries(): readonly EvidenceEntry[];
  subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  // Live: turns false if the store degrades to memory mid-session.
  readonly persisted: boolean;
  readonly sessionId: string;
}

// See EvidenceRecord.pendEcho. Both calls are idempotent and the first wins.
export interface EchoTicket {
  bind(causeSeq: number): void;
  cancel(): void;
  // After bind: everything the press made the simulation post has now been
  // delivered (the host's fence, features/actions.ts), so an echo that has not
  // come will not come. The expectation is dropped; a later event of that
  // name is the student's. Before bind it does nothing.
  close(): void;
}

export interface CreateRecordOptions {
  store: EvidenceStore;
  // The clock for `at` stamps and for the echo window. Defaults to Date.now.
  now?: () => number;
  sessionId?: string;
  // Called at append time for every `student-event`, `thinking` and
  // `sign-pick` entry, to
  // say what help it was produced under (plan KE4). Unit E6's ladder supplies
  // it. Absent — or if it throws — the stamp is unaided / null. A stamp given
  // in the draft itself is kept and the hook's value for that field unused.
  assist?: AssistHook;
  // Schedules the release of an event held for an unbound expectation that
  // runs out (pendEcho). Defaults to setTimeout.
  schedule?: (fn: () => void, ms: number) => unknown;
  // The simulation's run lifecycle (plan 004, K6), which decides when the
  // record appends an `abandoned` entry. The page passes its adapter's
  // (`features/actions.ts`, amendment 84): `null` when the adapter has none,
  // and then the record tracks no run and never appends `abandoned`.
  // Absent (undefined) means wildfire's tracker: callers written before the
  // adapter existed, chiefly the engine's test kit
  // (`engine/external/world.testkit.ts`, which K1 forbids editing), are
  // wildfire's and keep exactly their behaviour.
  runLifecycle?: SimRunLifecycle | null;
}

const newSessionId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function createRecord(opts: CreateRecordOptions): EvidenceRecord {
  const { store } = opts;
  const now = opts.now ?? Date.now;
  const sessionId = opts.sessionId ?? newSessionId();
  // Entries written before KE4 lack the attribution and assistance fields;
  // they are read as student / unaided (upgrade.ts). Storage is not rewritten.
  const log: EvidenceEntry[] = store.load().map(upgradeEntry);
  const listeners = new Set<(e: EvidenceEntry) => void>();
  const tracker: SimRunTracker = opts.runLifecycle === undefined ? createRunTracker() : trackerOf(opts.runLifecycle);
  // Plan 016, unit L6c (b): each frame's run lifecycle (null: the page's own, by the same rule as `tracker`; a
  // companion's from addFrame), so a statement answer citing a saved item is checked against that item's frame.
  const ownLifecycle: SimRunLifecycle | null = opts.runLifecycle === undefined ? { create: createRunTracker } : opts.runLifecycle;
  const frameLifecycles = new Map<string, SimRunLifecycle | null>();
  // Plan 019, unit G2b: The setup in view per companion frame (the last `ModelShown` into it), kept as entries are appended.
  const shownByFrame = new Map<string, string>();
  for (const e of log) {
    const s = shownSetup(e);
    if (s !== null && e.kind === "student-event") shownByFrame.set(e.frame!, s);
  }
  const lifecycleOf = (frame: string | null): SimRunLifecycle | null | undefined => (frame === null ? ownLifecycle : frameLifecycles.get(frame));

  let seq = 0;
  let rung: string | null = null;
  // Rebuild seq, rung and open-run state from what the store already holds, so
  // a reload continues the sequence and a reload mid-run still abandons it.
  for (const e of log) {
    if (e.seq > seq) seq = e.seq;
    if (e.kind === "rung") rung = e.enteredRung;
    // Plan 016, L3: the page's own tracker sees only its own events (no `frame`); a companion's go to addFrame's.
    else if (e.kind === "student-event") {
      if (e.frame === undefined) tracker.observe(e.name, e.data, e.seq);
    }
    // Plan 018, X1 Defect 1: each earlier load of the page, as the derivation reads it (runs.ts).
    else if (e.kind === "session") tracker.observeSession?.(e.seq);
  }

  const assistFor = (subject: AssistSubject): AssistanceStamp => {
    if (!opts.assist) return UNAIDED;
    try {
      return opts.assist(subject) ?? UNAIDED;
    } catch {
      // A failing hook must not break the record.
      return UNAIDED;
    }
  };

  // Fills in what a draft may leave out (EvidenceDraft). Key order is fixed
  // here so the exported bytes do not depend on how a draft was built.
  const complete = (draft: EvidenceDraft): object => {
    if (draft.kind === "student-event") {
      const { assistance, supportSeq, actor, causeSeq, frame, ...rest } = draft;
      // Plan 016, L3: `frame` after `data`, and only when given (an entry with none keeps its bytes).
      const problem = frameProblem(draft);
      if (problem !== null) throw new Error(`student-event entry refused: ${problem}`);
      const subject = { ...rest, ...(frame !== undefined ? { frame } : {}), actor: actor ?? "student", causeSeq: causeSeq ?? null };
      const stamp = assistance !== undefined && supportSeq !== undefined ? UNAIDED : assistFor(subject);
      return {
        ...subject,
        assistance: assistance ?? stamp.assistance,
        supportSeq: supportSeq !== undefined ? supportSeq : stamp.supportSeq,
      };
    }
    if (draft.kind === "thinking") {
      // Plan 020, CL1: a version of a statement (`claim`, `form`) that is malformed or does not follow its statement's
      // latest version is refused before it takes a seq (claims.ts). A version without them is appended as before.
      const claimProblem = thinkingClaimProblem(draft) ?? thinkingClaimLinkProblem(draft, log);
      if (claimProblem !== null) throw new Error(`thinking entry refused: ${claimProblem}`);
      const { assistance, supportSeq, kept, ...rest } = draft;
      // `kept` (plan amendment 19) defaults to false; only the box's "I still
      // think this" control sets it.
      const subject = { ...rest, kept: kept ?? false };
      const stamp = assistance !== undefined && supportSeq !== undefined ? UNAIDED : assistFor(subject);
      return {
        ...subject,
        assistance: assistance ?? stamp.assistance,
        supportSeq: supportSeq !== undefined ? supportSeq : stamp.supportSeq,
      };
    }
    if (draft.kind === "statement") {
      // Plan 007, T2: a malformed statement, or an answer to no posing of the
      // same statement, is refused before it takes a seq (statement.ts). The
      // appender supplies the assistance stamp; the record does not.
      const problem = statementProblem(draft) ?? statementLinkProblem(draft, log, lifecycleOf);
      if (problem !== null) throw new Error(`statement entry refused: ${problem}`);
      return orderedStatement(draft);
    }
    if (draft.kind === "opening") {
      // Plan 010, C11: a malformed opening entry, or one naming no earlier
      // showing (or version) of the same opening, is refused before it takes a
      // seq (opening.ts). The appender supplies an answer's assistance stamp.
      const problem = openingProblem(draft) ?? openingLinkProblem(draft, log);
      if (problem !== null) throw new Error(`opening entry refused: ${problem}`);
      return orderedOpening(draft);
    }
    if (draft.kind === "context") {
      // Plan 020, CX1: a malformed context entry, or a dismissal naming no earlier showing of the same deck, is refused
      // before it takes a seq (context.ts).
      const problem = contextProblem(draft) ?? contextLinkProblem(draft, log);
      if (problem !== null) throw new Error(`context entry refused: ${problem}`);
      return orderedContext(draft);
    }
    if (draft.kind === "cmm-turn") {
      // Plan 024, CM1: a "Change my mind" turn, malformed or naming no counterclaim posing of its statement, is refused
      // before it takes a seq (cmm.ts). No assistance stamp.
      const problem = cmmTurnProblem(draft) ?? cmmTurnLinkProblem(draft, log);
      if (problem !== null) throw new Error(`cmm-turn entry refused: ${problem}`);
      return orderedCmmTurn(draft);
    }
    if (draft.kind === "tour-words") {
      // Plan 031, Q (Q1): words a page tour showed beside a control; refused before it takes a seq when malformed
      // (tour-words.ts). No assistance stamp.
      const problem = tourWordsProblem(draft);
      if (problem !== null) throw new Error(`tour-words entry refused: ${problem}`);
      return orderedTourWords(draft);
    }
    if (draft.kind === "owl-response") {
      // The owl (docs/completion/034-OWL.md): a response, malformed or naming no unanswered `owlAsk` of its question,
      // is refused before it takes a seq (owl.ts). No assistance stamp.
      const problem = owlResponseProblem(draft) ?? owlResponseLinkProblem(draft, log);
      if (problem !== null) throw new Error(`owl-response entry refused: ${problem}`);
      return orderedOwlResponse(draft);
    }
    if (draft.kind === "storyboard") {
      // Plan 025, SB-R: a storyboard edit op, malformed, over the size cap, or not following its curriculum's `create`
      // (or a second `create`), is refused before it takes a seq (storyboard.ts). No assistance stamp.
      const problem = storyboardProblem(draft) ?? storyboardLinkProblem(draft, log);
      if (problem !== null) throw new Error(`storyboard entry refused: ${problem}`);
      return orderedStoryboard(draft);
    }
    if (draft.kind === "rationale") {
      // Plan 018, I1: a malformed reply to "Why?", or one following no stance or opening answer (or the wrong
      // earlier version), is refused before it takes a seq (rationale.ts). The appender supplies the stamp.
      const problem = rationaleProblem(draft) ?? rationaleLinkProblem(draft, log);
      if (problem !== null) throw new Error(`rationale entry refused: ${problem}`);
      return orderedRationale(draft);
    }
    if (draft.kind === "note") {
      // Plan 019, N1: a malformed note, a note on an item never saved, or one that changes nothing, is refused before
      // it takes a seq (note.ts). No assistance stamp: nothing prompts a note but the page's own field.
      const problem = noteProblem(draft) ?? noteLinkProblem(draft, log);
      if (problem !== null) throw new Error(`note entry refused: ${problem}`);
      return orderedNote(draft);
    }
    if (draft.kind === "question-set") {
      // Plan 020, CQ1: a malformed question-set entry is refused before it takes a seq (question.ts). No assistance
      // stamp: nothing prompts it but the page's own control.
      const problem = questionProblem(draft);
      if (problem !== null) throw new Error(`question-set entry refused: ${problem}`);
      return orderedQuestion(draft);
    }
    if (draft.kind === "claim-attached" || draft.kind === "claim-detached" || draft.kind === "sub-question") {
      // Plan 020, CL1: a statement attached to (or detached from) the question or a sub-question, and a sub-question;
      // refused before it takes a seq when malformed or unlinked (claims.ts). No assistance stamp, as `question-set`.
      const problem = claimEntryProblem(draft) ?? claimEntryLinkProblem(draft, log);
      if (problem !== null) throw new Error(`${draft.kind} entry refused: ${problem}`);
      return orderedClaimEntry(draft);
    }
    if (draft.kind === "time-course") {
      // Plan 011, F7: a malformed time-course entry, or one naming no earlier
      // natural end (or a run that already has one), is refused before it
      // takes a seq (time-course.ts).
      const problem = timeCourseProblem(draft) ?? timeCourseLinkProblem(draft, log);
      if (problem !== null) throw new Error(`time-course entry refused: ${problem}`);
      return orderedTimeCourse(draft);
    }
    if (draft.kind === "saved" || draft.kind === "unsaved" || draft.kind === "attachment") {
      // Plan 005, V1: a malformed entry, or one not linked to this record (a
      // save of a run the record never opened, a removal or attachment of an
      // item never saved, an attachment to no version of the think box), is
      // refused before it takes a seq (saved.ts).
      const problem = savedRunProblem(draft) ?? savedRunLinkProblem(draft, log);
      if (problem !== null) throw new Error(`${draft.kind} entry refused: ${problem}`);
      const { assistance, supportSeq } = draft;
      const subject = orderedSavedRun(draft) as AssistSubject;
      const stamp = assistance !== undefined && supportSeq !== undefined ? UNAIDED : assistFor(subject);
      return {
        ...subject,
        assistance: assistance ?? stamp.assistance,
        supportSeq: supportSeq !== undefined ? supportSeq : stamp.supportSeq,
      };
    }
    if (draft.kind === "sign-pick") {
      const { assistance, supportSeq, ...rest } = draft;
      const stamp = assistance !== undefined && supportSeq !== undefined ? UNAIDED : assistFor(rest);
      return {
        ...rest,
        assistance: assistance ?? stamp.assistance,
        supportSeq: supportSeq !== undefined ? supportSeq : stamp.supportSeq,
      };
    }
    return draft;
  };

  // Echoes expected from the simulation, oldest first (see pendEcho). An
  // unbound one has `causeSeq: null`.
  interface Echo {
    readonly name: string;
    causeSeq: number | null;
    readonly until: number;
  }
  const echoes: Echo[] = [];
  // The expectation a stream event that arrived at `t` uses: its cause seq,
  // null (none: the student's), or "hold" (the first one for that name is not
  // bound yet). One that ran out before `t` is dropped, and so is an unbound
  // one that has run out by now (a held event is claimed after it arrived).
  const claimEcho = (name: string, t: number): number | null | "hold" => {
    // The clock is read only when an unbound expectation needs it: the replay
    // fixtures' clock advances on every read, and their bytes must not change.
    let n: number | null = null;
    for (let i = echoes.length - 1; i >= 0; i--) {
      const x = echoes[i]!;
      if (x.until < t || (x.causeSeq === null && x.until < (n ??= now()))) echoes.splice(i, 1);
    }
    const i = echoes.findIndex((x) => x.name === name);
    if (i < 0) return null;
    if (echoes[i]!.causeSeq === null) return "hold";
    return echoes.splice(i, 1)[0]!.causeSeq;
  };
  // Stream events waiting, in arrival order, for the head one's expectation
  // to be bound, cancelled or run out. While any wait, every new one waits too.
  const held: { e: StreamEvent; t: number; frame: string | undefined }[] = [];
  const schedule = opts.schedule ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));

  const append = (draft: EvidenceDraft): EvidenceEntry => {
    const body = complete(draft);
    const entry = { seq: ++seq, at: now(), rung, ...body } as EvidenceEntry;
    log.push(entry);
    // Plan 019, unit G2b: the setup now in view in a companion frame.
    const shown = shownSetup(entry);
    if (shown !== null && entry.kind === "student-event") shownByFrame.set(entry.frame!, shown);
    store.append(entry);
    for (const l of [...listeners]) {
      try {
        l(entry);
      } catch {
        // A listener must not break the record.
      }
    }
    return entry;
  };

  // Plan 016, L3: each companion frame's tracker (addFrame), in the order added. Plan 019, unit G2b: keyed by frame
  // and setup (evidence/frames.ts `setupKey`); a setup first seen after addFrame gets its tracker then, fed the page
  // loads so far (it has no events yet, so it opens and abandons nothing).
  const frameTrackers = new Map<string, SimRunTracker>();
  const frameTrackerOf = (frame: string): SimRunTracker | undefined => {
    if (!frameLifecycles.has(frame)) return undefined;
    const key = setupKey(frame, shownByFrame.get(frame) ?? null);
    let t = frameTrackers.get(key);
    if (t === undefined) {
      t = trackerOf(frameLifecycles.get(frame)!);
      for (const e of log) if (e.kind === "session") t.observeSession?.(e.seq);
      frameTrackers.set(key, t);
    }
    return t;
  };

  // Appends one stream event that arrived at `t`, unless it must wait. `frame`: a companion's (absent: the page's own).
  const settleStreamEvent = (e: StreamEvent, t: number, frame: string | undefined): EvidenceEntry | null => {
    const causeSeq = claimEcho(e.name, t);
    if (causeSeq === "hold") return null;
    const entry = append({
      kind: "student-event",
      name: e.name,
      data: e.data,
      ...(frame !== undefined ? { frame } : {}),
      actor: causeSeq === null ? "student" : "hazbot",
      causeSeq,
    });
    const own = frame === undefined ? tracker : frameTrackerOf(frame);
    const r = own ? own.observe(e.name, e.data, entry.seq) : null;
    if (r?.kind === "abandoned") append({ kind: "abandoned", startedSeq: r.startedSeq });
    return entry;
  };

  // Appends held events, in order, until one must still wait.
  let releasing = false;
  const released = new Map<StreamEvent, EvidenceEntry>();
  const release = (): void => {
    if (releasing) return;
    releasing = true;
    try {
      while (held.length > 0) {
        const { e, t, frame } = held[0]!;
        const entry = settleStreamEvent(e, t, frame);
        if (entry === null) {
          waitFor(e.name);
          return;
        }
        released.set(e, entry);
        held.shift();
      }
    } finally {
      releasing = false;
    }
  };
  // A release no appendStreamEvent call is waiting on (bind, cancel, timer).
  // (Called from inside a release — a listener binding a ticket — the outer
  // loop picks the change up itself.)
  const releaseLater = (): void => {
    if (releasing) return;
    release();
    released.clear();
  };
  // The head held event waits for the first expectation named `name`; if it
  // is never bound or cancelled, release once it has run out.
  const waitFor = (name: string): void => {
    const x = echoes.find((y) => y.name === name);
    if (x) schedule(releaseLater, Math.max(0, x.until - now()) + 1);
  };

  const self: EvidenceRecord = {
    append,
    appendStreamEvent(e, frame) {
      const t = now();
      if (held.length > 0) {
        held.push({ e, t, frame });
        release();
        const entry = released.get(e) ?? null;
        released.clear();
        return entry;
      }
      const entry = settleStreamEvent(e, t, frame);
      if (entry === null) {
        held.push({ e, t, frame });
        waitFor(e.name);
      }
      return entry;
    },
    pendEcho(name, ttlMs) {
      if (!(Number.isFinite(ttlMs) && ttlMs > 0)) return { bind() {}, cancel() {}, close() {} };
      const x: Echo = { name, causeSeq: null, until: now() + ttlMs };
      echoes.push(x);
      let done = false;
      return {
        bind(causeSeq) {
          if (done) return;
          done = true;
          if (x.causeSeq === null) x.causeSeq = causeSeq;
          releaseLater();
        },
        cancel() {
          if (done) return;
          done = true;
          const i = echoes.indexOf(x);
          if (i >= 0) echoes.splice(i, 1);
          releaseLater();
        },
        close() {
          if (x.causeSeq === null) return;
          const i = echoes.indexOf(x);
          if (i >= 0) echoes.splice(i, 1);
        },
      };
    },
    expectEcho(name, causeSeq, ttlMs) {
      self.pendEcho(name, ttlMs).bind(causeSeq);
    },
    addFrame(frame, lifecycle) {
      if (frameLifecycles.has(frame)) return;
      frameLifecycles.set(frame, lifecycle);
      // Plan 019, unit G2b: one tracker per setup of the frame found in the log (in the order first seen), each fed the
      // page loads and its own setup's events, in log order.
      const setups = setupsOf(log);
      const keys: string[] = [];
      for (const e of log) {
        if (e.kind !== "student-event" || e.frame !== frame) continue;
        const k = setupKey(frame, setups.get(e.seq) ?? null);
        if (!keys.includes(k)) keys.push(k);
      }
      if (keys.length === 0) keys.push(setupKey(frame, shownByFrame.get(frame) ?? null));
      for (const k of keys) frameTrackers.set(k, trackerOf(lifecycle));
      const recorded = new Set<number>();
      for (const e of log) if (e.kind === "abandoned") recorded.add(e.startedSeq);
      const missing: number[] = [];
      for (const e of [...log]) {
        if (e.kind === "session") {
          for (const k of keys) {
            const r = frameTrackers.get(k)!.observeSession?.(e.seq);
            if (r?.kind === "abandoned" && !recorded.has(r.startedSeq)) missing.push(r.startedSeq);
          }
        } else if (e.kind === "student-event" && e.frame === frame) frameTrackers.get(setupKey(frame, setups.get(e.seq) ?? null))!.observe(e.name, e.data, e.seq);
      }
      for (const startedSeq of missing) append({ kind: "abandoned", startedSeq });
    },
    setRung(id) {
      rung = id;
      return append({ kind: "rung", enteredRung: id });
    },
    entries: () => log,
    subscribe(l) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    get persisted() {
      return store.persisted;
    },
    sessionId,
  };

  // `sim` only for a simulation other than the default (plan 004, K8), last,
  // so wildfire's session entry keeps its keys and bytes.
  const loaded = append({ kind: "session", sessionId, persisted: store.persisted, ...(store.sim !== undefined ? { sim: store.sim } : {}) });
  // Plan 018, X1 Defect 1: this load starts the simulation's frame afresh (run-lifecycle.ts). Plan 018, GF1: a run
  // left open at the reload is abandoned by it, and the record says so as it does for a Restart.
  const atLoad = tracker.observeSession?.(loaded.seq);
  if (atLoad?.kind === "abandoned") append({ kind: "abandoned", startedSeq: atLoad.startedSeq });
  return self;
}
