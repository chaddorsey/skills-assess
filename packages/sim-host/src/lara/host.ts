/// <reference path="./iframe-phone.d.ts" />
// The host side of the Activity Player (LARA) protocol (plan Unit 3, R6).
//
// - Every `hello` is answered with `initInteractive` (`mode:"runtime"`),
//   carrying the last stored state — the simulation says hello twice per load,
//   and again after every reload.
// - `log` `{action, data}` becomes a StreamEvent `{name, data, at}`, `at`
//   stamped on arrival from the injectable clock, delivered in order.
// - `interactiveState` is stored, except the signals "nochange" and "touch".
// - Every incoming message is recorded; an unknown type is recorded and
//   otherwise ignored. Nothing here throws on a message.
// - Plan 005, unit V1 (K8): each stored state is also reported with the count
//   of end events (`SimulationEnded` log messages, or the `endEvent` option)
//   received so far, and that count as it stood at the latest `hello`. The
//   simulation sends a run's state after its end event, as a separate message,
//   so the page can pair the state with the run whose end preceded it; and a
//   state from a document that has logged no end yet (after the simulation's
//   own Reload or a page change) has `ends === endsAtHello`, so it is paired
//   with no earlier run. A hello marks a document; a second hello of the same
//   document sets the same mark, so counting hellos is never needed.
//
// Returns plain data only (plan K2).
import { ParentEndpoint } from "iframe-phone";
import type { StreamEvent } from "@hazbot/contracts";
import {
  CLIENT_MESSAGE_TYPES,
  initInteractive,
  isKnownClientMessage,
  isLogContent,
  isStateSignal,
  type RecordedMessage,
} from "./messages";

// The phone, reduced to what the host needs, so tests can supply a fake.
export interface LaraEndpoint {
  post(type: string, content: unknown): void;
  dispose(): void;
}

export interface EndpointHandlers {
  // Called after the endpoint has answered iframe-phone's own `hello`.
  onHello(): void;
  // Called for every other message from the iframe, whatever its type.
  onMessage(type: string, content: unknown): void;
}

export type EndpointFactory = (iframe: HTMLIFrameElement, handlers: EndpointHandlers) => LaraEndpoint;

export interface LaraHostOptions {
  // Must already have its `src` set (the target origin is taken from it) and
  // be in the document before the simulation can say hello.
  readonly iframe: HTMLIFrameElement;
  readonly now?: () => number;
  readonly endpointFactory?: EndpointFactory;
  // Plan 004, unit S7: the interactive's name in every `initInteractive`, the
  // simulation's (its adapter's `interactiveName`); the page always passes it.
  // Without it, wildfire's name, as before (`initInteractive` in messages.ts).
  readonly interactiveName?: string;
  // Plan 005, V1: the log action whose arrival is counted for state reports.
  // Without it, wildfire's `SimulationEnded`.
  readonly endEvent?: string;
}

// One stored state, with where it arrived among the end events (plan 005, K8).
export interface StateReport {
  readonly state: unknown;
  readonly at: number;
  // End events received by this host before this state arrived.
  readonly ends: number;
  // `ends` as it stood when the latest `hello` arrived (0 before any).
  readonly endsAtHello: number;
}

export interface LaraHost {
  // Called for each log event as it arrives; returns an unsubscribe function.
  subscribe(listener: (event: StreamEvent) => void): () => void;
  // Every log event so far, in arrival order.
  events(): readonly StreamEvent[];
  // The last stored interactive state (null before any).
  state(): unknown;
  // Every message in and out, in order.
  messages(): readonly RecordedMessage[];
  // Plan 005, V1 (additive). The latest state report (null before any).
  stateReport(): StateReport | null;
  // Called for each stored state, with its report; returns an unsubscribe.
  subscribeState(listener: (report: StateReport) => void): () => void;
  // Called after each `hello` has been answered; returns an unsubscribe.
  // A load says hello once or twice (docs/completion/V0.md): whoever registers
  // something per document must check the document, not count calls.
  subscribeHello(listener: () => void): () => void;
  dispose(): void;
}

// The marker for a message from the simulation's window that is not an
// iframe-phone `{type, content}` object.
export const UNPARSED = "(unparsed)";

// The real endpoint: iframe-phone's ParentEndpoint does the handshake and the
// posting. iframe-phone only dispatches types that have a registered listener
// (and warns about the rest), so to see every message — including unknown
// types — this endpoint also listens on `window` with the same filter
// iframe-phone applies (same source window, same origin) and forwards
// everything except `hello`, which arrives through the connect callback.
export const iframePhoneEndpoint: EndpointFactory = (iframe, handlers) => {
  const origin = new URL(iframe.src, window.location.href).origin;
  const phone = new ParentEndpoint(iframe, origin, () => handlers.onHello());
  // Silence iframe-phone's "unrecognized message type" warning for known
  // types; their handling happens in `receive` below.
  for (const type of CLIENT_MESSAGE_TYPES) if (type !== "hello") phone.addListener(type, () => undefined);

  const receive = (event: MessageEvent) => {
    if (event.source !== iframe.contentWindow || event.origin !== origin) return;
    let data: unknown = event.data;
    if (typeof data === "string") {
      try {
        data = JSON.parse(data);
      } catch {
        handlers.onMessage(UNPARSED, data);
        return;
      }
    }
    if (typeof data !== "object" || data === null || typeof (data as { type?: unknown }).type !== "string") {
      handlers.onMessage(UNPARSED, data);
      return;
    }
    const { type, content } = data as { type: string; content?: unknown };
    if (type === "hello") return;
    handlers.onMessage(type, content);
  };
  window.addEventListener("message", receive);

  return {
    post: (type, content) => phone.post(type, content),
    dispose: () => {
      window.removeEventListener("message", receive);
      phone.disconnect();
    },
  };
};

export function createLaraHost(options: LaraHostOptions): LaraHost {
  const now = options.now ?? Date.now;
  const factory = options.endpointFactory ?? iframePhoneEndpoint;
  const events: StreamEvent[] = [];
  const messages: RecordedMessage[] = [];
  const listeners = new Set<(event: StreamEvent) => void>();
  let state: unknown = null;
  let disposed = false;
  const endEvent = options.endEvent ?? "SimulationEnded";
  let ends = 0;
  let endsAtHello = 0;
  let report: StateReport | null = null;
  const stateListeners = new Set<(report: StateReport) => void>();
  const helloListeners = new Set<() => void>();
  // A failing subscriber must not stop the host or the other subscribers.
  const notify = (calls: readonly (() => void)[], what: string) => {
    for (const call of calls) {
      try {
        call();
      } catch (error) {
        console.error(`LARA host: a ${what} subscriber threw`, error);
      }
    }
  };

  const record = (direction: "in" | "out", type: string, content: unknown, at: number) => {
    messages.push({ direction, type, content, at, known: direction === "out" || isKnownClientMessage(type) });
  };

  const send = (type: string, content: unknown) => {
    record("out", type, content, now());
    endpoint.post(type, content);
  };

  const emit = (event: StreamEvent) => {
    events.push(event);
    for (const listener of [...listeners]) {
      try {
        listener(event);
      } catch (error) {
        // A failing subscriber must not stop the stream or the other subscribers.
        console.error("LARA host: a stream subscriber threw", error);
      }
    }
  };

  const handlers: EndpointHandlers = {
    onHello: () => {
      if (disposed) return;
      record("in", "hello", undefined, now());
      endsAtHello = ends;
      send("initInteractive", initInteractive(state, options.interactiveName));
      notify([...helloListeners], "hello");
    },
    onMessage: (type, content) => {
      if (disposed) return;
      const at = now();
      record("in", type, content, at);
      if (type === "log") {
        if (isLogContent(content)) {
          if (content.action === endEvent) ends += 1;
          emit({ name: content.action, data: content.data, at });
        }
      } else if (type === "interactiveState") {
        if (!isStateSignal(content)) {
          state = content ?? null;
          report = { state, at, ends, endsAtHello };
          const r = report;
          notify([...stateListeners].map((l) => () => l(r)), "state");
        }
      }
      // supportedFeatures, unlockQuestions, height and the rest: recorded
      // above, nothing more to do (the surface owns its own locks, plan K5).
      // Unknown types: recorded above, otherwise ignored.
    },
  };

  const endpoint = factory(options.iframe, handlers);

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    events: () => events.slice(),
    state: () => state,
    messages: () => messages.slice(),
    stateReport: () => report,
    subscribeState(listener) {
      stateListeners.add(listener);
      return () => {
        stateListeners.delete(listener);
      };
    },
    subscribeHello(listener) {
      helloListeners.add(listener);
      return () => {
        helloListeners.delete(listener);
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      stateListeners.clear();
      helloListeners.clear();
      endpoint.dispose();
    },
  };
}
