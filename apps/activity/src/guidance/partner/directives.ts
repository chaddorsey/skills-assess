// Plan 033, unit F1a (docs/completion/033-F1a.md): carrying out a partner's directives. Three operations exist in
// Activity Player v1: `highlight`, `focus` and a learner-advanced `tour`. (`no_reply` is a disposition: it has no
// directive and reserves nothing.)
//
// A directive run is planned once and then stepped:
//  - PLAN: every directive is checked against the request's declared capabilities (partner/check.ts). A tour is all
//    or nothing: one step with an undeclared target rejects the whole tour before step 1.
//  - STEP: immediately before each visible step the target is checked again against the page as it is NOW. A missing
//    target or a moved state stops the run there (`unavailable` or `stale`); nothing later is shown. The learner
//    advances a tour (`next`) and may dismiss it at any step (`dismiss`). Nothing advances on a timer.
//  - RECEIPTS: each component and step gets its own, once (partner/receipts.ts): rendered, unknown (the surface did
//    not say), stale, unavailable, dismissed, refused.
//
// Presentation goes through ONE port, `present(op, targetId, text)`: it is handed a target id the request declared
// and a caption as plain text. A caption is never parsed, matched for commands or executed, so nothing can be
// smuggled in one: there is no code path from a caption to an action.
import { checkDirective, stepStillValid, type DirectiveVerdict, type LiveState } from "./check";
import type { ReceiptLedger, ReceiptStatus } from "./receipts";
import type { ApContextPacket, ApDirective, ApOperation } from "./types";

export interface Presenter {
  // Shows one step. Returns whether the surface confirmed a render; "unknown" when it cannot say.
  present(op: ApOperation, targetId: string, text: string | null): "rendered" | "unknown";
  // Removes what this run is showing (the tour's current step). Never touches anything the learner opened.
  clear(): void;
}

export type RunState = "planned" | "refused" | "showing" | "done" | "stopped" | "dismissed";
export interface DirectiveRun {
  readonly verdict: DirectiveVerdict;
  state(): RunState;
  // Shows the first step (a highlight or focus has one step). Returns the step's receipt status.
  start(live: LiveState, atMs: number): ReceiptStatus;
  // The learner pressed Next: checks and shows the next step, or ends the tour after the last.
  next(live: LiveState, atMs: number): ReceiptStatus | "done";
  // The learner dismissed it.
  dismiss(atMs: number): void;
  // The index of the step now showing (-1 before the first).
  at(): number;
}

interface Step { readonly id: string; readonly targetId: string; readonly text: string | null }
const stepsOf = (d: ApDirective): Step[] => (d.op === "tour" ? d.steps.map((s) => ({ id: s.step_id, targetId: s.target.target_id, text: s.caption })) : [{ id: "", targetId: d.target!.target_id, text: d.label }]);

export function planDirective(request: ApContextPacket, d: ApDirective, o: { readonly exchangeId: string; readonly ledger: ReceiptLedger; readonly presenter: Presenter }): DirectiveRun {
  const verdict = checkDirective(request, d);
  const steps = verdict.ok ? stepsOf(d) : [];
  let state: RunState = verdict.ok ? "planned" : "refused";
  let index = -1;
  const receipt = (step: string, status: ReceiptStatus, atMs: number, phase: "reserved" | "final" = "final") => o.ledger.record({ exchangeId: o.exchangeId, component: d.directive_id, step, phase, status, atMs });
  if (!verdict.ok) receipt(verdict.failedStep ?? "", "refused", 0);
  const show = (i: number, live: LiveState, atMs: number): ReceiptStatus => {
    const s = steps[i]!;
    const valid = stepStillValid(request, s.targetId, live);
    if (valid !== "ok") {
      o.presenter.clear();
      state = "stopped";
      receipt(s.id, valid, atMs);
      return valid;
    }
    receipt(s.id, "ok", atMs, "reserved");
    o.presenter.clear();
    const shown = o.presenter.present(d.op, s.targetId, s.text);
    index = i;
    state = "showing";
    receipt(s.id, shown, atMs);
    return shown;
  };
  return {
    verdict,
    state: () => state,
    at: () => index,
    start(live, atMs) {
      if (state !== "planned") return "refused";
      const status = show(0, live, atMs);
      // `show` has set the state (the compiler cannot see that through the call).
      if ((state as RunState) === "showing" && steps.length === 1) state = "done";
      return status;
    },
    next(live, atMs) {
      if (state !== "showing") return "refused";
      if (index + 1 >= steps.length) {
        o.presenter.clear();
        state = "done";
        return "done";
      }
      return show(index + 1, live, atMs);
    },
    dismiss(atMs) {
      if (state !== "showing" && state !== "planned") return;
      o.presenter.clear();
      // The step that was showing was rendered; the dismissal is the run's own receipt.
      o.ledger.record({ exchangeId: o.exchangeId, component: d.directive_id, step: "run", phase: "final", status: "dismissed", atMs });
      state = "dismissed";
    },
  };
}
