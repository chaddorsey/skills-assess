// Plan 021, unit OX9: "Test this" on pushed cards (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, "Owner's
// answers (2026-12-09, verbatim)", OX-D13; docs/completion/021-OX9.md). The owner, verbatim: "Pushed cards should be
// able to be testable as well -- a student may wonder or not know about a pushed claim and want/need to test it out."
//
// What it does, only when the notebook's claim cards are mounted (notebook=1; features/claim-cards.ts) and every W-CT
// row may be shown on the page (all draft today: drafts=1):
//  - The page's statement card (features/statement.ts, in the claim dock) offers "Test this" once it is answered, with
//    any answer (Agree, Disagree, Wonder, the opinion answer, an uncited one), beside Close.
//  - Its press switches the notebook to "My claims" and opens a new "I think" card at the top of the pinned strip: an
//    empty, focused text box prompted "Put this idea in your own words", with the statement's approved words shown read
//    only above it as a reference. Save appends version 1 of a new statement in the think form with `from: <statement
//    id>` (evidence/claims.ts `planTestClaim`); the statement's words are never written. Cancel writes nothing.
//  - Not on the "Prove me wrong" card (features/prove.ts): that card already asks the student to test a claim.
//
// All or nothing on words: while a W-CT row may not be shown, nothing is offered (`__hazbot.claimTestRefused`) and the
// card and the notebook are exactly as before. Debug: __hazbot.claimTest.status().
import { CLAIM_TEST_WORDS, NOTEBOOK_WORDS, type AttachmentStance, type ScaffoldWordRow } from "@hazbot/contracts";
import type { ClaimCards, ClaimTestWordId, ClaimTestWords, ClaimWord } from "./claim-cards";
import type { Notebook } from "./notebook";
import { shownAs } from "./scaffold-words";
import { SAVED_RUNS_WORDS } from "./saved-runs";
import type { StatementCard } from "./statement";

export const CLAIM_TEST_WORD_IDS: readonly ClaimTestWordId[] = ["W-CT-test", "W-CT-prompt", "W-CT-from", "W-CT-save", "W-CT-cancel"];

// The words on a page with this search, or the stated reason they are refused (a row not shown here).
export function claimTestWords(search: string, rows: readonly ScaffoldWordRow[] = CLAIM_TEST_WORDS): { words: ClaimTestWords } | { refused: string } {
  const out: Partial<Record<ClaimTestWordId, ClaimWord>> = {};
  const hidden: string[] = [];
  for (const id of CLAIM_TEST_WORD_IDS) {
    const r = rows.find((x) => x.id === id);
    if (!r) throw new Error(`claim-test: no wording row ${id}`);
    const as = shownAs(r, search);
    if (as === null || r.text === null) hidden.push(id);
    else out[id] = { text: r.text, draft: as === "draft" };
  }
  if (hidden.length > 0) return { refused: `Test this is not offered: its words (${hidden.join(", ")}) are proposed, not approved (shown only with drafts=1)` };
  return { words: out as ClaimTestWords };
}

export interface ClaimTestOptions {
  readonly search: string;
  readonly card: StatementCard;
  readonly cards: ClaimCards;
  // The notebook, to open "My claims" on a press; null when it is not mounted.
  readonly notebook: Pick<Notebook, "show"> | null;
  readonly debug?: Record<string, unknown>;
  readonly rows?: readonly ScaffoldWordRow[];
}

export interface ClaimTest {
  status(): { readonly offered: true; readonly testing: string | null };
}

export function mountClaimTest(o: ClaimTestOptions): ClaimTest | null {
  const got = claimTestWords(o.search, o.rows);
  if ("refused" in got) {
    if (o.debug) o.debug.claimTestRefused = got.refused;
    return null;
  }
  const words = got.words;
  if (!o.card.offerTest) return null;
  // Plan 031 iteration 2 (I2-N1, I2-N2; docs/completion/031-N.md "Iteration 2"): the answered card offers only "Test this
  // claim" (W-NB-test-claim, the owner's words) and a small "Dismiss" (W-NB-dismiss); either puts the card away.
  // "Test this claim" keeps the statement pinned (pinning it if the answer did not: features/claim-cards.ts `test`) and
  // opens My Claims on it; "Dismiss" discards that pin. Was (OX9): "Test this" opened a separate "I think" card asking
  // for the student's own words (the owner's "two cards"); that is now the pinned card's "Edit".
  const row = (id: string): { text: string; draft: boolean } | null => {
    const r = NOTEBOOK_WORDS.find((x) => x.id === id);
    const as = r ? shownAs(r, o.search) : null;
    return r && as !== null && r.text !== null ? { text: r.text, draft: as === "draft" } : null;
  };
  const testLabel = row("W-NB-test-claim") ?? words["W-CT-test"];
  const dismissLabel = row("W-NB-dismiss");
  const attachLabel = row("W-NB-attach-run");
  const attachWord = row("W-NB-attach");
  const cancelWord = row("W-NB-cancel");
  o.card.offerTest({
    label: testLabel,
    onTest: (t) => {
      o.notebook?.show("claims");
      o.cards.test({ statementId: t.statementId, words: t.words }, words);
    },
    ...(dismissLabel ? { dismiss: { label: dismissLabel, onDismiss: (t: { readonly statementId: string }) => void o.cards.dismiss(t.statementId) } } : {}),
    // Plan 031 iteration 3 (I3-N2): the small "Attach a run" link (W-NB-attach-run) and its view's "Attach" and "Cancel"
    // (W-NB-attach, W-NB-cancel, the owner's words); with no saved run the view says the shelf's "Nothing saved yet."
    ...(attachLabel && attachWord && cancelWord
      ? {
          attachRun: {
            label: attachLabel,
            attach: attachWord,
            cancel: cancelWord,
            empty: SAVED_RUNS_WORDS.empty,
            choices: () => o.cards.savedChoices(),
            // Plan 031 unit H (H1): with the stance chosen in the card's second pulldown.
            onAttach: (t: { readonly statementId: string }, item: string, stance: AttachmentStance) => {
              const ok = o.cards.attachRun(t.statementId, item, stance);
              if (ok) o.notebook?.show("claims");
              return ok;
            },
          },
        }
      : {}),
  });
  const handle: ClaimTest = { status: () => ({ offered: true, testing: o.cards.testing() }) };
  if (o.debug) o.debug.claimTest = handle;
  return handle;
}
