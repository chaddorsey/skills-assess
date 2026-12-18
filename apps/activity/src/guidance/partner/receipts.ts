// Plan 033, units F1 and F2: receipts. What was reserved, permitted and actually rendered, per message, directive
// and step, written once each. A receipt is keyed by exchange, component, step and phase: sending it twice changes
// nothing, and a different status for a phase already recorded is refused (a conflict), never overwritten.
//
// A saved result and a confirmed exposure are independent facts. `rendered` is recorded only when a surface says so;
// when no surface reports, the status is `unknown`, which is not the same as `unavailable` (the target was gone) or
// `stale` (the state had moved on).
export const RECEIPT_PHASES = ["reserved", "permitted", "final"] as const;
export type ReceiptPhase = (typeof RECEIPT_PHASES)[number];
export const RECEIPT_STATUSES = ["ok", "rendered", "stale", "unavailable", "unknown", "dismissed", "refused"] as const;
export type ReceiptStatus = (typeof RECEIPT_STATUSES)[number];

export interface Receipt {
  readonly exchangeId: string;
  // "message", or a directive id.
  readonly component: string;
  // A tour step id, or "" for a component with no steps.
  readonly step: string;
  readonly phase: ReceiptPhase;
  readonly status: ReceiptStatus;
  readonly atMs: number;
}
export interface ReceiptLedger {
  // "recorded" the first time; "duplicate" for the same receipt again; "conflict" for a different status of a phase
  // already recorded (nothing changes).
  record(r: Receipt): "recorded" | "duplicate" | "conflict";
  all(): readonly Receipt[];
  // The final status of a component (and step), or null while there is none.
  finalOf(exchangeId: string, component: string, step?: string): ReceiptStatus | null;
  // Components with a `reserved` receipt and no `final` one: what a reload must reconcile.
  unsettled(): readonly Receipt[];
}

const keyOf = (r: Pick<Receipt, "exchangeId" | "component" | "step" | "phase">): string => [r.exchangeId, r.component, r.step, r.phase].join("\u0000");

export function createReceiptLedger(restored: readonly Receipt[] = []): ReceiptLedger {
  const byKey = new Map<string, Receipt>();
  const order: Receipt[] = [];
  const record = (r: Receipt): "recorded" | "duplicate" | "conflict" => {
    const had = byKey.get(keyOf(r));
    if (had) return had.status === r.status ? "duplicate" : "conflict";
    byKey.set(keyOf(r), r);
    order.push(r);
    return "recorded";
  };
  for (const r of restored) record(r);
  return {
    record,
    all: () => order.slice(),
    finalOf: (exchangeId, component, step = "") => byKey.get(keyOf({ exchangeId, component, step, phase: "final" }))?.status ?? null,
    unsettled: () => order.filter((r) => r.phase === "reserved" && !byKey.has(keyOf({ ...r, phase: "final" }))),
  };
}
