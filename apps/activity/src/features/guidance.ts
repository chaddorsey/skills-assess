// Plan 033, unit G2 (docs/completion/033-G2.md): guidance on the page. Loaded on demand, only when the URL carries a
// known `guidance=` mode other than off (guidance/mode.ts; main.ts). Without it none of this exists and the page is
// unchanged: no element, no style, no listener, no entry.
//
// What it mounts in this goal: ONE passive observer over the native record, writing the interaction journal to a
// memory sink. It shows nothing, dispatches nothing and sets no timer, in every mode: no session can deliver
// (`session.delivery` is false until an authorized server configuration exists). The journal is read by the
// inspector's guidance panel (`inspect=1`) and by the debug handle.
//
// Unit G4 adds, still showing nothing to the learner: the coordinator running live over the record (decisions and
// "planned only" reservations in the journal), and, with `inspect=1`, the read-only guidance panel
// (features/guidance-panel.ts).
//
// Debug: `window.__hazbot.guidance` — `session()`, `journal()` (plain copies), `status()`.
import { INTERACTION_SCHEMA, type EvidenceEntry, type JournalHeader, type JournalRow, type JournalSink } from "@hazbot/contracts";
import { GUIDANCE_CATALOG_DIGEST } from "../guidance/catalog";
import { readingFor } from "../guidance/adapters/index";
import { alias } from "../guidance/alias";
import { createCoordinator, type AdvisorAnswer, type StepInput, type StepResult } from "../guidance/coordinator";
import { createDeliverer, type Deliverer, type DeliveryPorts } from "../guidance/delivery";
import { UI_AT_REST, type StatedGoal } from "../guidance/read";
import type { TargetPorts } from "../guidance/targets";
import { createMemorySink } from "../guidance/journal";
import type { ResolvedGuidance } from "../guidance/mode";
import { createGuidanceClient, createJournalUploader, readReviewCode, writeReviewCode, type FetchLike, type GuidanceClient, type StorageLike } from "../guidance/client";
import { PILOT_PAGE, PILOT_SIM, pilotExclusivityProblem, pilotOtherSwitches, type ResolvedGuidance as Resolved } from "../guidance/mode";
import { tutorRouteOf, type TutorSurface } from "./tutor-surface";
import { asCode, createObserver, type ObservedRecord, type Observer } from "../guidance/observe";

export interface GuidanceHandle {
  readonly sink: JournalSink;
  readonly observer: Observer;
  // Unit T1: the tutor window once it is there, or null in a session with no tutor route.
  readonly tutor: Promise<TutorSurface | null>;
  dispose(): void;
}

// The record's own identity: the session id of its FIRST `session` entry. Every page load appends a new `session`
// entry with a new id, so the load's id changes on a reload while the record (and the learner) do not (unit G5; found
// in the browser). A record that holds no session entry yet falls back to the load's id.
export function stableSessionOf(entries: readonly EvidenceEntry[], sessionId: string): string {
  const first = entries.find((e) => e.kind === "session");
  return first && typeof (first as { sessionId?: unknown }).sessionId === "string" ? (first as { sessionId: string }).sessionId : sessionId;
}

// Unit T1: the tutor messages of a recorded exchange (fixtures/guidance/partner/*.exchange.json): the text of each
// recorded response's `learner_message`, as it is. Anything else in the file is ignored.
export const GUIDANCE_EXCHANGE_PARAM = "guidance-exchange";
export function recordedTutorTexts(exchange: unknown): string[] {
  const wire = (exchange as { wire?: unknown } | null)?.wire;
  if (!Array.isArray(wire)) return [];
  return wire.flatMap((w) => {
    const text = (w as { kind?: unknown; raw?: { learner_message?: { text?: unknown } } } | null)?.kind === "response" ? (w as { raw?: { learner_message?: { text?: unknown } } }).raw?.learner_message?.text : undefined;
    return typeof text === "string" && text.trim() !== "" ? [text] : [];
  });
}

// Plan 033, unit Q1: every question in the catalog is a DRAFT (no wording review). This build is for reviewers and
// synthetic learners only (the owner, 2026-12-18), so drafts may be asked. A build for a classroom must set this false.
export const DRAFT_QUESTIONS_ALLOWED = true;

export function guidanceHeader(entries: readonly EvidenceEntry[], sessionId: string, sim: string, task: string, resolved: ResolvedGuidance, build: string): JournalHeader {
  // The visit: the seq of the `rung` entry that ENTERED the page the learner is on now. A reload re-enters the same
  // page with a new `rung` entry (the convention of evidence/owl.ts and change-my-mind's restore); that is the same
  // visit, so the visit's allowance, and the journal the server keeps for it, survive a reload (unit G5; found in the
  // browser: a reload began a new visit and would have shown the glance again). Was: the last `rung` entry's seq.
  let lastRung = 0;
  let onPage: string | null = null;
  for (const e of entries) {
    if (e.kind !== "rung") continue;
    if (e.enteredRung !== onPage) lastRung = e.seq;
    onPage = e.enteredRung;
  }
  return {
    schema: INTERACTION_SCHEMA,
    generation: alias("gen", stableSessionOf(entries, sessionId)),
    visit: `visit-${lastRung}`,
    build: asCode(build),
    sim: asCode(sim),
    task: asCode(task),
    session: { ...resolved.session, catalogDigest: GUIDANCE_CATALOG_DIGEST },
    clock: "native",
    // No surface reports a render yet: every native delivery is journaled `render: "unknown"`.
    observation: { renderCallbacks: "none" },
  };
}

// The stated purpose of a scripted research scenario, from the URL: `guidance-goal=causal:drought` or
// `guidance-goal=optimization:wind`. Wildfire has no central question, and nothing here invents one: absent, the
// goal is uncertain and both Wildfire rules wait.
export const GUIDANCE_GOAL_PARAM = "guidance-goal";
export function statedGoalOf(search: string): StatedGoal | null {
  const m = /^(causal|optimization|exploration):([a-z]{1,24})$/.exec(new URLSearchParams(search).get(GUIDANCE_GOAL_PARAM) ?? "");
  return m ? { status: "confirmed", kind: m[1] as "causal" | "optimization" | "exploration", focal: m[2]!, revision: "goal-url" } : null;
}

// Whether the student is composing now: a text field has the focus. Read when asked; no listener is added.
const composing = (): boolean => {
  if (typeof document === "undefined" || typeof HTMLElement === "undefined") return false;
  const a = document.activeElement;
  return a instanceof HTMLElement && (a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && (a as HTMLInputElement).type === "text") || a.isContentEditable);
};

export function mountGuidance(
  o: { readonly record: ObservedRecord & { readonly sessionId: string }; readonly sim: string; readonly page: string; readonly resolved: ResolvedGuidance; readonly debug: Record<string, unknown>; readonly build?: string; readonly search?: string; readonly delivery?: DeliveryPorts & { readonly now: () => number }; readonly healthy?: () => boolean; readonly server?: ServerPart; readonly tutorAnchor?: () => { readonly x: number; readonly y: number; readonly width: number; readonly height: number }; readonly owl?: boolean; readonly onOwlDismissed?: (listener: (askedSeq: number) => void) => () => void;
    // Unit M1: the siblings of the page's family (`family=`), in its order; absent: the page has no family.
    readonly family?: readonly string[];
    // Unit C1: how the chooser's menu looks at the page (which targets are there now), and whether Hazbot has a way
    // to carry a gesture out on this page. Absent: nothing can be looked at, so no targeted option is offered.
    readonly targets?: TargetPorts; readonly hazbotGestures?: boolean },
): GuidanceHandle {
  const header = guidanceHeader(o.record.entries(), o.record.sessionId, o.sim, o.page, o.resolved, o.build ?? "dev");
  // Unit G5: a reloaded page continues the journal the server holds for this visit, so what was already decided and
  // shown (and the visit's allowance) survives the reload. Rows the sink refuses mean the journal cannot be continued:
  // the session then starts an empty one, is marked unhealthy, and delivers nothing.
  let inner = createMemorySink(header);
  let restoredOk = true;
  if (o.server?.restored && o.server.restored.length > 0) {
    try {
      inner = createMemorySink(header, o.server.restored);
    } catch {
      restoredOk = false;
    }
  }
  const uploader = o.server?.client && restoredOk ? createJournalUploader(o.server.client, () => inner.rows(), inner.rows().length) : null;
  const healthy = (): boolean => restoredOk && (uploader ? uploader.healthy() : true) && (o.healthy ? o.healthy() : true);
  // The panel is told when a row is written (no timer polls the journal).
  const listeners = new Set<() => void>();
  const sink: JournalSink = {
    header: inner.header,
    keeps: true,
    rows: () => inner.rows(),
    append(draft) {
      const before = inner.rows().length;
      const row = inner.append(draft);
      if (inner.rows().length !== before) {
        uploader?.push();
        for (const l of [...listeners]) l();
      }
      return row;
    },
  };
  // Unit G5: a native support a guidance decision started is that opportunity's own episode (observe.ts `owned`).
  let deliverer: Deliverer | null = null;
  const observer = createObserver(o.record, sink, { owned: (support) => deliverer?.owned(support.decisionKey) ?? null });
  // Live coordination on the two simulations that have bindings: at each native entry the coordinator reads the
  // record and decides, exactly as the replay does. No session can deliver, so the most it does is reserve ("planned
  // only") and write the journal. Nothing is dispatched and no timer is set.
  const reading = readingFor(o.sim);
  const search = o.search ?? "";
  const goal = statedGoalOf(search);
  // Unit Q1: on a page with the owl, a question of the catalog's draft allowlist may be chosen. Drafts are allowed
  // because this is the reviewer build (DRAFT_QUESTIONS_ALLOWED); a session that cannot deliver only plans them.
  // Unit M1: on a page with the family, a sign or a triad of the catalog may be chosen (last, after the questions).
  const familyIds = o.family ?? [];
  const coordinator = reading
    ? createCoordinator({ sink, session: inner.header.session, adapter: reading.adapter, page: o.page, capabilities: { ...reading.capabilities, owl: o.owl === true, ...(familyIds.length > 0 ? { family: familyIds } : {}) }, drafts: DRAFT_QUESTIONS_ALLOWED, family: familyIds.length > 0, ...(inner.header.session.mode === "chooser" ? { chooser: { targets: () => o.targets ?? null, hazbot: o.hazbotGestures !== false } } : {}) })
    : null;
  const t0 = o.record.entries()[0]?.at ?? 0;
  let queued = false;
  // Unit C1: how many decisions were sent to the chooser, and the provider's request IDs that came back (IDs only).
  let chooserAsked = 0;
  const chooserRequestIds: string[] = [];
  const learnerAlias = alias("lrn", stableSessionOf(o.record.entries(), o.record.sessionId));
  // The reading as it is now. `at`: the page's clock when a timer asks (unit G5); otherwise the last entry's time.
  const stepNow = (at?: number): StepInput => {
    const prefix = o.record.entries();
    const end = prefix.at(-1);
    // Unit Q1: a question still open on the owl's card makes the page busy for every decision maker, so a second
    // question (or any other move) is never put beside it.
    // Unit M1: so do signs guidance put up that are still up, and Hazbot attending to a place for guidance.
    const busy = [...(deliverer && deliverer.openQuestions().length > 0 ? ["owl-question"] : []), ...(deliverer && deliverer.openShowings().length > 0 ? ["family-signs"] : []), ...(deliverer && deliverer.attending() ? ["hazbot-attending"] : [])];
    return { prefix, ui: { ...UI_AT_REST, busy, revision: `seq-${end?.seq ?? 0}`, editing: composing(), foreground: typeof document === "undefined" || document.visibilityState !== "hidden" }, goal, elapsedMs: Math.max(0, (at ?? end?.at ?? t0) - t0) };
  };
  // Unit G5 (guidance/delivery.ts): only a session the SERVER allowed to deliver, on a page that gave the ladder's
  // bounded start, has a deliverer. Every other session is exactly as before: it plans and shows nothing.
  const ports = o.delivery;
  if (coordinator && ports && inner.header.session.delivery) {
    // The pilot's glance arm delivers the native gesture only; the reviewer experiment delivers questions only.
    // Unit M1: the reviewer experiment also delivers a sign or a triad, on a page with the family.
    // Unit C1: the chooser mode delivers whatever the chooser picks from its menu: a gesture, a question, a sign or a triad.
    const chooserMode = inner.header.session.mode === "chooser";
    const delivers = chooserMode ? { native: true, questions: true, family: true } : inner.header.session.condition === "g5-glance" ? { native: true, questions: false, family: false } : { native: false, questions: true, family: true };
    // The chooser is asked through the page's own server (guidance/server/choose.ts). Its request IDs are kept (IDs
    // only) so a decision can be traced; without a client every routed decision fails and nothing is shown.
    const ask = chooserMode
      ? async (result: StepResult): Promise<AdvisorAnswer> => {
          if (!o.server?.client || !result.request) return { outcome: "failed", chooser: null };
          chooserAsked++;
          const a = await o.server.client.choose(learnerAlias, result.request);
          if (a.requestId !== null) chooserRequestIds.push(a.requestId);
          return a.outcome === "choice" ? { outcome: "choice", choice: a.choice, reason: a.reason, chooser: a.chooser } : { outcome: a.outcome, chooser: a.chooser };
        }
      : undefined;
    deliverer = createDeliverer({ coordinator, sink, sim: o.sim, ports, step: () => stepNow(ports.now()), healthy, page: o.page, delivers, family: familyIds, reconsider: () => consider(), ...(ask ? { ask } : {}) });
  }
  const consider = (): void => {
    queued = false;
    if (!coordinator) return;
    try {
      const step = stepNow();
      if (deliverer) {
        // A delivering session rechecks when its settle time is up (delivery.ts), not at every entry: a recheck here
        // would reserve at once. A pick arms that timer; anything else changes nothing.
        deliverer.decided(coordinator.decide(step));
        return;
      }
      // A decision still pending from an earlier entry is rechecked first: the learner may have moved on.
      if (coordinator.pending() !== null) coordinator.recheck(step);
      const r = coordinator.decide(step);
      // Unit C1: a session that cannot deliver has nobody to ask: a decision routed to the chooser fails, journalled.
      if (r.code === "route:advisor" && coordinator.pending() !== null) coordinator.recheck(step, undefined, { outcome: "failed", chooser: null });
      else if (coordinator.pending() !== null && r.rows > 0) coordinator.recheck(step);
    } catch (e) {
      console.warn("guidance: the coordinator could not read this entry:", e);
    }
  };
  const stopDismissals = o.onOwlDismissed?.((askedSeq) => {
    const end = o.record.entries().at(-1);
    deliverer?.dismissed(askedSeq, end?.seq ?? 0, Math.max(0, (o.delivery?.now() ?? end?.at ?? t0) - t0));
  });
  // Unit L1 (docs/completion/033-L1.md): a response to a question guidance asked is sent, once, to ForeverLearning
  // Learn BY THE SERVER, and the tutor's reply is shown in the tutor window, labelled live. Only with the live route.
  // A refusal or failure shows nothing and asks nothing more. The reply never touches the record or the journal.
  let turns = 0;
  // The provider's request ID of each reply shown, so a turn made through the page can be traced (found in the L1
  // trial: the page kept only the text, and the third turn's ID was lost). IDs only; never the reply's words.
  const turnRequestIds: string[] = [];
  const unsubscribe = o.record.subscribe((entry) => {
    if (entry.kind === "owl-response" && route === "live" && o.server?.client && deliverer) {
      const questionId = deliverer.questionAsked(entry.askedSeq);
      if (questionId !== null) {
        turns++;
        void o.server.client.turn(learnerAlias, questionId, entry.text).then((reply) => {
          if (reply !== null && reply.requestId !== null) turnRequestIds.push(reply.requestId);
          if (reply !== null) void tutorReady.then((surface) => surface?.show({ text: reply.text, source: "live" }));
        });
      }
    }
    deliverer?.entry(entry, Math.max(0, entry.at - t0));
    if (queued) return;
    queued = true;
    queueMicrotask(consider);
  });
  o.debug.guidance = {
    session: () => JSON.parse(JSON.stringify(sink.header)) as JournalHeader,
    journal: () => JSON.parse(JSON.stringify(sink.rows())) as JournalRow[],
    status: () => ({ mode: sink.header.session.mode, delivery: sink.header.session.delivery, rows: sink.rows().length, open: observer.open(), problem: o.resolved.problem, reservations: coordinator?.reservations() ?? 0, coordinated: coordinator !== null, delivered: deliverer?.delivered() ?? 0, settling: deliverer?.waiting() ?? false, released: [...(deliverer?.refused() ?? [])], server: o.server?.status ?? null, journal: uploader ? { acked: uploader.acked(), failure: uploader.failure() } : null, tutorRoute: route, tutor: tutor?.status() ?? null, turns, turnRequestIds: [...turnRequestIds], chooser: { asked: chooserAsked, requestIds: [...chooserRequestIds] } }),
  };
  // Unit T1 (features/tutor-surface.ts): the tutor window, only in a session with a tutor route (a recorded partner
  // transport, or a live Learn route this session may use). Loaded on demand; without a route nothing of it exists.
  let tutor: TutorSurface | null = null;
  const route = o.tutorAnchor ? tutorRouteOf(inner.header.session, o.server?.status.live ?? false) : null;
  const tutorReady: Promise<TutorSurface | null> =
    route !== null && o.tutorAnchor
      ? import("./tutor-surface").then((m) => {
          tutor = m.mountTutorSurface({ anchor: o.tutorAnchor! });
          return tutor;
        })
      : Promise.resolve(null);
  // A recorded exchange named in the URL (`guidance-exchange=<name>`, one of fixtures/guidance/partner/*.exchange.json)
  // has its tutor message shown in the window, marked as a recording. Only with a recorded transport.
  const exchangeName = new URLSearchParams(search).get(GUIDANCE_EXCHANGE_PARAM);
  if (inner.header.session.transport === "recorded" && exchangeName !== null && /^[a-z0-9-]{1,60}$/.test(exchangeName)) {
    const all = import.meta.glob("../../../../fixtures/guidance/partner/*.exchange.json") as Record<string, () => Promise<unknown>>;
    const loader = all[`../../../../fixtures/guidance/partner/${exchangeName}.exchange.json`];
    if (loader) {
      void Promise.all([tutorReady, loader()]).then(([surface, mod]) => {
        for (const text of recordedTutorTexts((mod as { default: unknown }).default)) surface?.show({ text, source: "recorded" });
      });
    }
  }
  let panel: { dispose(): void } | null = null;
  if (new URLSearchParams(search).get("inspect") === "1") {
    void import("./guidance-panel").then((m) => {
      panel = m.mountGuidancePanel({ sink, search, onChange: (l) => void listeners.add(l), problem: o.resolved.problem, server: o.server?.status ?? null, setReviewCode: o.server?.setReviewCode ?? null });
    });
  }
  return {
    sink,
    observer,
    tutor: tutorReady,
    dispose() {
      unsubscribe();
      stopDismissals?.();
      // The off switch: the settle timer is cancelled and only an episode guidance itself started is ended.
      deliverer?.dispose();
      observer.dispose();
      tutor?.dispose();
      panel?.dispose();
      delete o.debug.guidance;
    },
  };
}

// ---- Plan 033, unit G5: what the server allows, asked once at load --------------------------------------------------

export interface ServerStatus {
  // Whether the guidance endpoints answered.
  readonly reached: boolean;
  readonly reviewCode: "set" | "missing";
  readonly serverDelivery: boolean;
  readonly arm: "wait" | "glance" | null;
  // Why this session does not deliver, as a code, or null when it does.
  readonly why: string | null;
  readonly journal: "kept" | "unavailable" | "not-kept";
  readonly live: boolean;
  // Unit C1: the chooser code of the stand-in that answers on this server (`scripted`, `openai-<model>`), in the
  // chooser mode; absent otherwise.
  readonly chooser?: string | null;
}
export interface ServerPart {
  readonly client: GuidanceClient | null;
  readonly restored: readonly JournalRow[] | null;
  readonly status: ServerStatus;
  // Keeps (or, with null, forgets) the reviewer code for this tab; it takes effect at the next page load.
  readonly setReviewCode: (code: string | null) => boolean;
}

// Why this visit's journal could not be had: the code was refused (401), or the request failed with a status (or
// with none, when it never got an answer).
const journalWhy = (status: number | null): string => (status === 401 ? "reviewer-code-refused" : `journal-unavailable:${status ?? "no-answer"}`);

/**
 * Asks the page's own server what this session may do, before guidance is mounted. Only `guidance=pilot` can come
 * back able to deliver, and only when ALL of these hold: the server's config says delivery is on; a reviewer code is
 * kept in this tab; the server holds (or can start) this visit's journal; the page is the pilot's page with the
 * engine's ladder and no other automatic helper (mode.ts pilotExclusivityProblem); and the server assigned the arm
 * `glance`. Anything else, including any failure to reach the server, leaves `delivery` false. Never throws.
 */
export async function prepareGuidance(o: {
  readonly resolved: Resolved;
  readonly entries: readonly EvidenceEntry[];
  readonly sessionId: string;
  readonly sim: string;
  readonly page: string;
  // The page's parameters after the defaults profile (defaults.ts pageSearch()).
  readonly merged: string;
  readonly hasBoundedStart: boolean;
  // Unit Q1: whether the page has the owl (`owl=1`).
  readonly hasOwl?: boolean;
  readonly fetchFn: FetchLike | null;
  readonly storage: StorageLike | null;
  readonly build?: string;
}): Promise<{ readonly resolved: Resolved; readonly server: ServerPart }> {
  const setReviewCode = (code: string | null): boolean => writeReviewCode(o.storage, code);
  const none = (why: string): { resolved: Resolved; server: ServerPart } => ({
    resolved: o.resolved,
    server: { client: null, restored: null, setReviewCode, status: { reached: false, reviewCode: readReviewCode(o.storage) === null ? "missing" : "set", serverDelivery: false, arm: null, why, journal: "not-kept", live: false } },
  });
  try {
    if (o.fetchFn === null) return none("no-server");
    const code = readReviewCode(o.storage);
    const client = createGuidanceClient(o.fetchFn, code);
    const config = await client.config();
    if (config === null) return none("server-unreachable");
    const header = guidanceHeader(o.entries, o.sessionId, o.sim, o.page, o.resolved, o.build ?? "dev");
    const restored = code === null ? null : await client.restore(header.generation, header.visit);
    const journal: ServerStatus["journal"] = code === null ? "not-kept" : restored === null ? "unavailable" : "kept";
    const pilot = o.resolved.session.condition === "g5-wait";
    // Unit Q1: the reviewer experiment (`guidance=local`) may deliver QUESTIONS through the owl, and nothing else. It
    // needs the server's permission, a reviewer code, a kept journal and the owl. It does not switch other helpers
    // off (the pilot does): it is coordinated with them by the hard checks, which see their supports in the journal.
    const experiment = o.resolved.session.mode === "local" && o.resolved.session.condition === "reviewed-experiment";
    // Unit C1: the chooser mode delivers what its chooser picks. It needs the server's permission, a reviewer code,
    // a kept journal, and a chooser route that can answer (the scripted stand-in always can; the model only when the
    // server's own live gate is open). Like the experiment it does not switch other helpers off.
    if (o.resolved.session.mode === "chooser") {
      let whyNot: string | null = null;
      if (!config.delivery) whyNot = "server-delivery-off";
      else if (code === null) whyNot = "no-reviewer-code";
      else if (journal !== "kept") whyNot = journalWhy(client.restoreStatus());
      else if (config.chooser === null) whyNot = "no-chooser-route";
      else if (!config.chooser.available) whyNot = "chooser-unavailable";
      return {
        resolved: { ...o.resolved, session: { ...o.resolved.session, delivery: whyNot === null } },
        server: { client: journal === "kept" ? client : null, restored, setReviewCode, status: { reached: true, reviewCode: code === null ? "missing" : "set", serverDelivery: config.delivery, arm: null, why: whyNot, journal, live: config.live.learn, chooser: config.chooser?.chooser ?? null } },
      };
    }
    let why: string | null = null;
    let arm: "wait" | "glance" | null = null;
    if (experiment) {
      if (!config.delivery) why = "server-delivery-off";
      else if (code === null) why = "no-reviewer-code";
      else if (journal !== "kept") why = journalWhy(client.restoreStatus());
      else if (o.hasOwl !== true) why = "no-owl";
      return {
        resolved: { ...o.resolved, session: { ...o.resolved.session, delivery: why === null } },
        server: { client: journal === "kept" ? client : null, restored, setReviewCode, status: { reached: true, reviewCode: code === null ? "missing" : "set", serverDelivery: config.delivery, arm: null, why, journal, live: config.live.learn } },
      };
    }
    if (!pilot) why = "mode-does-not-deliver";
    else if (!config.delivery) why = "server-delivery-off";
    else if (code === null) why = "no-reviewer-code";
    else if (journal !== "kept") why = journalWhy(client.restoreStatus());
    else if (o.sim !== PILOT_SIM || o.page !== PILOT_PAGE) why = "outside-the-pilot-page";
    else if (!o.hasBoundedStart) why = "no-engine";
    else if (pilotExclusivityProblem(o.merged) !== null) {
      // The parameters in the way are named (names only), so a reviewer can see what to take off the address.
      const others = pilotOtherSwitches(o.merged).map((k) => k.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24)).filter(Boolean);
      why = others.length > 0 ? `other-switches-on:${others.slice(0, 8).join(",")}` : "other-switches-on:engine-missing";
    }
    if (pilot && why === null) {
      arm = await client.assignment(alias("lrn", stableSessionOf(o.entries, o.sessionId)));
      if (arm === null) why = "no-assignment";
      else if (arm === "wait") why = "arm-wait";
    }
    const session = pilot ? { ...o.resolved.session, condition: arm === "glance" ? ("g5-glance" as const) : ("g5-wait" as const), delivery: why === null } : o.resolved.session;
    return {
      resolved: { ...o.resolved, session },
      server: { client: journal === "kept" ? client : null, restored, setReviewCode, status: { reached: true, reviewCode: code === null ? "missing" : "set", serverDelivery: config.delivery, arm, why, journal, live: config.live.learn } },
    };
  } catch {
    return none("server-unreachable");
  }
}
