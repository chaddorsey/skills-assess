// Plan 033, unit G1: the runtime check of a decision code (contracts guidance.ts DecisionCode; the closed lists are
// there, and the governing document docs/plans/2026-12-17-033-goal-G0-F2.md names the same strings).
import { ADVISOR_OUTCOMES, CANCEL_REASONS, PARTNER_OUTCOMES, WAIT_REASONS, type DecisionCode } from "@hazbot/contracts";

export function isDecisionCode(x: unknown): x is DecisionCode {
  if (typeof x !== "string") return false;
  const [head, ...rest] = x.split(":");
  const tail = rest.join(":");
  if (head === "pick") return /^[a-z0-9-]+$/.test(tail);
  if (head === "wait") return (WAIT_REASONS as readonly string[]).includes(tail);
  if (head === "defer") return tail === "until-boundary";
  if (head === "cancel") return (CANCEL_REASONS as readonly string[]).includes(tail);
  if (head === "route") return tail === "partner" || tail === "advisor";
  if (head === "advisor") return (ADVISOR_OUTCOMES as readonly string[]).includes(tail);
  if (head === "partner") return (PARTNER_OUTCOMES as readonly string[]).includes(tail);
  return false;
}
