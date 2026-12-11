// Plan 019, unit G9 (docs/completion/019-G9.md; the owner, 2026-12-08, verbatim: "Can you give me a switch to display a
// subtle button at lower left to trigger a family dispute at any given time?", then "actually lower right"): a small,
// subtle, round testing button fixed at the LOWER RIGHT of the activity page, only with `dispute=1`
// (features/dispute-switch.ts; main.ts loads this module on demand, so without the switch none of it exists).
//
// A press poses the next triad that can pose on the page now, cycling through the page's triad bank in bank order,
// through the page's existing triad poser exactly as the console does (`window.__hazbot.triads.pose(id)`: the debug
// handle's path, no support until the student's pick; features/statement-family.ts `createTriadPoser`, mounted by
// features/flood-statement.ts on flood and the Lab and by features/statement.ts on wildfire). It never bypasses a
// rule: the poser's own `whyNot` decides (no triad during a run, the target a statement of this page, the family's
// size, the drafts gate). A refused press shows the refusal briefly in a small note beside the button, which fades.
//
// No student-facing words: the button carries an icon, and `title` / `aria-label` "Family dispute (testing)". The note
// is for the tester (the poser's own refusal reasons, or the posed triad's id).
//
// Debug: __hazbot.dispute: `press()` (as a click; resolves with the outcome), `status()`.

// The page's triad poser as its debug handle exposes it (statement-family.ts `triadsDebug`).
export interface TriadHandle {
  list(): readonly string[];
  whyNot(id: unknown): { readonly code: string; readonly reason: string } | null;
  // Unit G9: the checks that do not change while the student works (`TriadPoser.fits`). Absent on an older handle.
  fits?(id: unknown): { readonly code: string; readonly reason: string } | null;
  pose(id: unknown): Promise<{ readonly ok: true; readonly showing: { readonly triad: string } } | { readonly ok: false; readonly code: string; readonly reason: string }>;
}

export type DisputeChoice =
  | { readonly kind: "pose"; readonly id: string; readonly index: number }
  | { readonly kind: "refused"; readonly code: string; readonly reason: string };

export const NO_POSER = "No triad poser on this page: it needs triads=1 and a family (and statements=1 on flood and the Lab; engine=causal on wildfire).";

// Pure. Which triad a press poses: the first, in bank order starting at `cursor` and wrapping, whose `whyNot` is null.
// When none may: the refusal of the first that fits the page (its lasting checks pass), so a run in progress or a
// waiting card is named; when none fits at all, that this page has no triad, with the first triad's own reason.
export function chooseDispute(handle: TriadHandle | null, cursor: number, refused?: string | null): DisputeChoice {
  if (handle === null) return { kind: "refused", code: "no-poser", reason: refused ?? NO_POSER };
  const ids = handle.list();
  if (ids.length === 0) return { kind: "refused", code: "no-triad", reason: "No triad fits this page: its triad bank is empty." };
  const n = ids.length;
  const start = ((cursor % n) + n) % n;
  const order = Array.from({ length: n }, (_, k) => (start + k) % n);
  let firstFitting: { code: string; reason: string } | null = null;
  let firstAny: { code: string; reason: string } | null = null;
  for (const i of order) {
    const id = ids[i]!;
    const no = handle.whyNot(id);
    if (no === null) return { kind: "pose", id, index: i };
    firstAny ??= no;
    const fits = handle.fits ? handle.fits(id) === null : no.code === "run-open" || no.code === "statement-refused";
    if (fits && firstFitting === null) firstFitting = no;
  }
  if (firstFitting !== null) return runRefusal(firstFitting) ?? { kind: "refused", code: firstFitting.code, reason: firstFitting.reason };
  return { kind: "refused", code: "no-triad", reason: `No triad fits this page (${firstAny!.reason}).` };
}

export const RUN_REFUSAL = "A run is in progress: no dispute until it ends.";
// A run in progress, whether the poser's own check said so (`run-open`) or the page's statement rule did first (flood's
// `floodPoseProblem` refuses the target with "a run is in progress", code `statement-refused`): one note, code run-open.
function runRefusal(no: { readonly code: string; readonly reason: string }): DisputeChoice | null {
  return no.code === "run-open" || /\ba run is in progress\b/i.test(no.reason) ? { kind: "refused", code: "run-open", reason: RUN_REFUSAL } : null;
}

export interface DisputeOutcome {
  readonly ok: boolean;
  readonly triad?: string;
  readonly code?: string;
  readonly reason?: string;
}

export interface DisputeButton {
  readonly button: HTMLButtonElement;
  readonly note: HTMLElement;
  press(): Promise<DisputeOutcome>;
  status(): { readonly cursor: number; readonly busy: boolean; readonly last: DisputeOutcome | null; readonly note: string | null };
  dispose(): void;
}

const STYLE_ID = "hazbot-dispute-style";
// Plan 029, unit DU4 (the owner, 2026-12-11, on the button sitting on the evidence signal's corner: "move it a little
// in general to avoid collisions overall"; docs/completion/029-DU4.md, the lower-right inventory): the button sits
// LEFT of the evidence corner (was right:10px, on it): its right edge 33 px from the viewport's, clear of the corner at
// rest (20 px) and hovered (32 px), and still inside the lower-right 60 px that e2e/g9-dispute-button.spec.ts test 5
// asks of it. Its note sits ABOVE it (was left of it, right:44px, bottom:12px, where it covered the view bar of plan 029
// DU2b), under the Change my mind / Prove me wrong panels (z-index below theirs) when both show. A testing control: it
// yields to everything else.
const CSS = `
.hz-dispute{position:fixed;right:33px;bottom:10px;z-index:2147483000;width:26px;height:26px;padding:0;border-radius:50%;
  border:1px solid rgba(52,44,34,.35);background:rgba(255,255,255,.7);color:rgba(52,44,34,.9);opacity:.3;cursor:pointer;
  display:grid;place-items:center;transition:opacity .15s ease}
.hz-dispute:hover,.hz-dispute:focus-visible,.hz-dispute:focus{opacity:1;outline:none}
.hz-dispute:focus-visible{box-shadow:0 0 0 2px rgba(40,90,160,.8)}
.hz-dispute[aria-busy="true"]{cursor:progress}
.hz-dispute svg{width:16px;height:16px;display:block}
.hz-dispute-note{position:fixed;right:33px;bottom:42px;z-index:2147482985;max-width:320px;padding:4px 8px;border-radius:4px;
  font:12px/1.35 system-ui,sans-serif;background:rgba(40,36,30,.88);color:#fff;pointer-events:none;opacity:0;transition:opacity .4s ease}
.hz-dispute-note[data-shown="true"]{opacity:1}
@media (prefers-color-scheme: dark){.hz-dispute{background:rgba(30,30,30,.7);color:rgba(240,236,228,.9);border-color:rgba(240,236,228,.35)}}
`;
// Three small figures: a family of three, wordless.
const ICON =
  '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="currentColor">' +
  '<circle cx="3.2" cy="5" r="1.7"/><circle cx="8" cy="3.6" r="1.9"/><circle cx="12.8" cy="5" r="1.7"/>' +
  '<path d="M0.6 12.5c0-2 1.2-3.6 2.6-3.6s2.6 1.6 2.6 3.6z"/><path d="M5 11.6c0-2.4 1.3-4.2 3-4.2s3 1.8 3 4.2z"/>' +
  '<path d="M10.2 12.5c0-2 1.2-3.6 2.6-3.6s2.6 1.6 2.6 3.6z"/></svg>';

export const DISPUTE_LABEL = "Family dispute (testing)";
// How long the note stays before it fades (ms).
export const NOTE_MS = 4000;

export function mountDispute(o: {
  readonly debug: Record<string, unknown>;
  readonly root?: HTMLElement;
  readonly setTimer?: (fn: () => void, ms: number) => unknown;
  readonly clearTimer?: (t: unknown) => void;
}): DisputeButton {
  const doc = (o.root ?? document.body).ownerDocument;
  const root = o.root ?? doc.body;
  const setTimer = o.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = o.clearTimer ?? ((t) => clearTimeout(t as ReturnType<typeof setTimeout>));
  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    doc.head.append(style);
  }
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "hz-dispute";
  button.dataset.testid = "dispute-button";
  button.title = DISPUTE_LABEL;
  button.setAttribute("aria-label", DISPUTE_LABEL);
  button.innerHTML = ICON;
  const note = doc.createElement("div");
  note.className = "hz-dispute-note";
  note.dataset.testid = "dispute-note";
  note.setAttribute("role", "status");
  note.setAttribute("aria-live", "polite");
  note.dataset.shown = "false";
  root.append(note, button);

  let cursor = 0;
  let busy = false;
  let last: DisputeOutcome | null = null;
  let timer: unknown = null;
  const show = (text: string, code: string) => {
    note.textContent = text;
    note.dataset.code = code;
    note.dataset.shown = "true";
    if (timer !== null) clearTimer(timer);
    timer = setTimer(() => {
      note.dataset.shown = "false";
      timer = null;
    }, NOTE_MS);
  };
  const handle = () => (o.debug.triads as TriadHandle | undefined) ?? null;
  const refusedText = () => (o.debug.triadsRefused as string | undefined) ?? (o.debug.statementsRefused as string | undefined) ?? null;

  async function press(): Promise<DisputeOutcome> {
    if (busy) return { ok: false, code: "busy", reason: "A dispute is being posed." };
    const choice = chooseDispute(handle(), cursor, refusedText());
    if (choice.kind === "refused") {
      last = { ok: false, code: choice.code, reason: choice.reason };
      show(choice.reason, choice.code);
      return last;
    }
    busy = true;
    button.setAttribute("aria-busy", "true");
    try {
      const res = await handle()!.pose(choice.id);
      if (res.ok) {
        cursor = choice.index + 1;
        last = { ok: true, triad: res.showing.triad };
        show(res.showing.triad, "posed");
      } else {
        const run = runRefusal(res);
        last = run && run.kind === "refused" ? { ok: false, code: run.code, reason: run.reason } : { ok: false, code: res.code, reason: res.reason };
        show(last.reason!, last.code!);
      }
      return last;
    } finally {
      busy = false;
      button.removeAttribute("aria-busy");
    }
  }
  button.addEventListener("click", () => void press());

  const self: DisputeButton = {
    button,
    note,
    press,
    status: () => ({ cursor, busy, last, note: note.dataset.shown === "true" ? note.textContent : null }),
    dispose: () => {
      if (timer !== null) clearTimer(timer);
      button.remove();
      note.remove();
    },
  };
  o.debug.dispute = { press: async () => JSON.parse(JSON.stringify(await press())) as DisputeOutcome, status: () => JSON.parse(JSON.stringify(self.status())) as unknown };
  return self;
}
