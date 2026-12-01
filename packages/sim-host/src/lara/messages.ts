// The Activity Player (LARA) protocol as this host speaks it, over iframe-phone.
// Message names are those of `@concord-consortium/lara-interactive-api` 1.15.0
// (the version the pinned simulation bundles; see `index-bundle.d.ts` there).
//
// The simulation itself uses exactly: getInitInteractiveMessage (answered by
// our `initInteractive`), setInteractiveState + flushStateUpdates (arrive as
// `interactiveState`), setSupportedFeatures (`supportedFeatures`),
// unlockQuestions (`unlockQuestions`) and log (`log`) — plan, "Verified
// upstream facts". Every other message type the client library can send is
// listed so it is recorded as known; anything else is recorded as unknown.

import { WILDFIRE_INTERACTIVE_NAME } from "@hazbot/contracts";

// Messages the interactive (client) may send to its host.
export const CLIENT_MESSAGE_TYPES = [
  // iframe-phone handshake
  "hello",
  // LoggerClientMessage
  "log",
  // IRuntimeClientMessage
  "interactiveState",
  "height",
  "hint",
  "getAttachmentUrl",
  "getAuthInfo",
  "supportedFeatures",
  "navigation",
  "getFirebaseJWT",
  "authoredState",
  "authoringCustomReportFields",
  "runtimeCustomReportValues",
  "showModal",
  "closeModal",
  "getLibraryInteractiveList",
  "getInteractiveSnapshot",
  "addLinkedInteractiveStateListener",
  "removeLinkedInteractiveStateListener",
  "decoratedContentEvent",
  "setDirtyState",
  "customMessage",
  "createChannel",
  "publish",
  "subscribe",
  "unsubscribe",
  "createJob",
  "cancelJob",
  "focusExit",
  "unlockQuestions",
  // GlobalIFrameSaverClientMessage
  "interactiveStateGlobal",
  // DeprecatedRuntimeClientMessage
  "setLearnerUrl",
] as const;
export type ClientMessageType = (typeof CLIENT_MESSAGE_TYPES)[number];

const KNOWN = new Set<string>(CLIENT_MESSAGE_TYPES);
export const isKnownClientMessage = (type: string): type is ClientMessageType => KNOWN.has(type);

// `interactiveState` values that are signals, never state
// (activity-player iframe-runtime.tsx: "nochange" means unchanged, "touch"
// means "mark as updated").
export const STATE_SIGNALS = ["nochange", "touch"] as const;
export const isStateSignal = (content: unknown): boolean =>
  typeof content === "string" && (STATE_SIGNALS as readonly string[]).includes(content);

// The log payload the client sends: lara-interactive-api `log(action, data)`
// posts `{action, data}`.
export interface LogContent {
  readonly action: string;
  readonly data?: unknown;
}
export const isLogContent = (content: unknown): content is LogContent =>
  typeof content === "object" && content !== null && typeof (content as { action?: unknown }).action === "string";

// The host's answer to every `hello` (IRuntimeInitInteractive, the fields a
// runtime interactive reads; the simulation reads `mode` and `interactiveState`).
export interface InitInteractiveMessage {
  readonly version: 1;
  readonly mode: "runtime";
  readonly authoredState: null;
  readonly interactiveState: unknown;
  readonly globalInteractiveState: null;
  readonly interactive: { readonly id: string; readonly name: string };
  readonly linkedInteractives: readonly never[];
  readonly hostFeatures: Record<string, never>;
}

// Plan 004, unit S7: `interactiveName` is the simulation's (its adapter's
// `interactiveName`), which the page passes to the host
// (`LaraHostOptions.interactiveName`). Without it the name is wildfire's, as
// it was before plan 004, so callers that pass none are unchanged.
export const initInteractive = (
  interactiveState: unknown,
  interactiveName: string = WILDFIRE_INTERACTIVE_NAME,
): InitInteractiveMessage => ({
  version: 1,
  mode: "runtime",
  authoredState: null,
  interactiveState: interactiveState ?? null,
  globalInteractiveState: null,
  interactive: { id: "hazbot-sim", name: interactiveName },
  linkedInteractives: [],
  hostFeatures: {},
});

// One message as the host recorded it. `type` is "(unparsed)" for a message
// from the simulation's window that is not an iframe-phone `{type, content}`.
export interface RecordedMessage {
  readonly direction: "in" | "out";
  readonly type: string;
  readonly content: unknown;
  readonly at: number;
  // False for an incoming type the protocol does not define: recorded, ignored.
  readonly known: boolean;
}
