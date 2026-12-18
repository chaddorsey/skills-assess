// Plan 033, unit G4: what the host does with an advisor's reply. A reply is UNTRUSTED input. It is used only if it is
// well formed, answers the request that is still pending, arrives before the deadline, names an alias on that
// request's own menu, cites only facts the request sent, and the state it was asked about has not changed. Anything
// else produces NO delivery, and the reason is one of a closed list. A reply is never executed, quoted or shown:
// only its `choice` alias is read, and only to look a move up on the host's own menu.
import { ADVISOR_WIRE_VERSION } from "@hazbot/contracts";
import type { AdvisorPacket } from "./advisor";

export const ADVISOR_REPLY_REASONS = ["follow-goal", "locate-evidence", "invite-reasoning", "protect-work", "uncertain"] as const;
export const ADVISOR_REJECTIONS = ["malformed", "expired", "duplicate", "off-menu", "stale", "wrong-request"] as const;
export type AdvisorRejection = (typeof ADVISOR_REJECTIONS)[number];

export type AdvisorVerdict =
  | { readonly ok: true; readonly choice: "wait" }
  | { readonly ok: true; readonly choice: "move"; readonly move: string; readonly realization: string }
  | { readonly ok: false; readonly rejection: AdvisorRejection };

const ID = /^[A-Za-z0-9_-]{1,80}$/;
const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const KEYS = ["version", "request", "revision", "choice", "reason", "basis"];

export interface AdvisorState {
  // What the page is NOW, to compare with what the request was about.
  readonly throughSeq: number;
  readonly revision: string;
  readonly progressKey: string | null;
  readonly nowMs: number;
  // Request ids already answered (a second answer to one is a duplicate).
  readonly answered: ReadonlySet<string>;
}

export function judgeAdvisorReply(packet: AdvisorPacket, reply: unknown, state: AdvisorState): AdvisorVerdict {
  const no = (rejection: AdvisorRejection): AdvisorVerdict => ({ ok: false, rejection });
  if (!isRecord(reply)) return no("malformed");
  if (Object.keys(reply).some((k) => !KEYS.includes(k)) || KEYS.some((k) => !(k in reply))) return no("malformed");
  if (reply.version !== ADVISOR_WIRE_VERSION) return no("malformed");
  for (const k of ["request", "revision", "choice"] as const) if (typeof reply[k] !== "string" || !ID.test(reply[k] as string)) return no("malformed");
  if (typeof reply.reason !== "string" || !(ADVISOR_REPLY_REASONS as readonly string[]).includes(reply.reason)) return no("malformed");
  if (!Array.isArray(reply.basis) || reply.basis.length > 8 || reply.basis.some((b) => typeof b !== "string" || !ID.test(b))) return no("malformed");
  if (reply.request !== packet.request.request) return no("wrong-request");
  if (state.answered.has(packet.request.request)) return no("duplicate");
  if (state.nowMs - packet.basis.sentAtMs > packet.request.expiresInMs) return no("expired");
  // The state it was asked about: the same evidence prefix, the same interface revision, the same target.
  if (reply.revision !== packet.request.revision) return no("stale");
  if (state.throughSeq !== packet.basis.throughSeq || state.revision !== packet.basis.revision || state.progressKey !== packet.basis.progressKey) return no("stale");
  const sent = new Set(packet.request.facts.map((f) => f.id));
  if ((reply.basis as string[]).some((b) => !sent.has(b))) return no("off-menu");
  if (reply.choice === "wait") return { ok: true, choice: "wait" };
  const pick = packet.menu.get(reply.choice as string);
  if (!pick) return no("off-menu");
  return { ok: true, choice: "move", move: pick.move, realization: pick.realization };
}
