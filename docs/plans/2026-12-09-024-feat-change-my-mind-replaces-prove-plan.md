---
title: "feat: Change my mind replaces Prove me wrong (the family's table, a conversation panel, runs as evidence; model-ready)"
type: feat
status: active 2026-12-09 (owner's direction of 2026-12-09; best guesses in force until the owner answers)
date: 2026-12-09
---

# Plan 024: Change my mind replaces Prove me wrong

**The goal in one sentence:** the flood counterclaims that plan 020's "Prove me wrong" card poses today are posed instead
by a family sibling holding a "Change my mind" session: the sibling sets up the table with the counterclaim's approved
sign words, and the student argues back in a conversation panel, attaching runs as evidence. The sibling's turns come
from a closed menu of approved moves, chosen today by rules and later by a model through the same port.

**Where.**
- Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, local only.
- Integration branch `flood-engine` (worktree `/Users/chaddorsey/.hazbot-worktrees/engine`). Each unit gets its own worktree, cut from it.
- **This document governs.** A goal statement or chat message never does; where they differ, this doc wins.

## The owner's direction (2026-12-09, verbatim)

> By the way, a separate session has now created the ability for a family member to hold a "Change My Mind" session
> that foregrounds a specific card/claim for the student to engage with. This functionality should be swapped in for
> the Prove Me Wrong statements and machinery -- we would like to build out additional functions to accompany this,
> including chat features and run connection that may start as basic claim affordances but should be expected to be
> model-connected shortly.

This is the step plan 020 PW1 anticipated. Its brief, verbatim: "We want to start by posing these in a separate card at
the bottom right of the screen that we will eventually turn into a family-supported feature."

## Start here (reading order)

1. **This plan:** the decisions (CM-D*), units and boundaries.
2. **`docs/plans/2026-12-09-021-feat-change-my-mind-table-plan.md`.** Read it on branch `change-my-mind`; merged into flood-engine by unit CM0. It covers:
   - the table set-up: `packages/stage/src/table-routine.ts`;
   - the action `changeMyMind { presenter: "sibling", sibling, idea, text }`, tier `edit`, `words: true`. A statement id's text must be its approved sign words (`signWordsFor`). A model cannot dispatch it.
   - its Amendment 4: four questions open for the owner.
3. **`docs/completion/020-PW1.md`.** What is being replaced:
   - row `R-prove` (`engine/external/flood-situations.ts` `FLOOD_PROVE_ROW`, `floodCounterable`, `floodCounterclaimsAt`);
   - the card (`features/prove.ts`, `features/prove-switch.ts`, switch `prove=1`, in flood's profile since OX5);
   - its record mark (`evidence/prove.ts`: a `support` with decision key `R-prove:<seq>:<claim>`, then an ordinary posing naming it). No new entry field.
   - the words `W-PW-*` (`FLOOD_PROVE_WORDS`).
4. **`docs/completion/021-OX4.md`:** Prove me wrong on the open page (the view-page pool, OX-D7 widened).
5. **Plan 020's round-3 reading `OX4-assoc`**, built by unit SM1: the open-page pool narrowed to a shared cause or counterparts.
6. **`docs/plans/2026-12-05-017-feat-model-behind-hazbot-and-family-plan.md`.** ON HOLD by the owner. It holds the model's future seat: snapshot, closed menu, proposal check, and recorded stand-ins for every model call in tests. CM-D6 designs the port to fit it.

## Decided (best guesses; the owner's later answers win, and a unit built on a changed guess is revised)

| Id | Decision (best guess) | Why / rejected |
|---|---|---|
| CM-D1 | **What triggers a session is unchanged.** Row `R-prove`, its counterable set, its seen-enough trigger, the open-page pool (with SM1's narrowing) and the per-visit cap all stay. Only the *presentation* changes. The record keeps PW1's mark (support key `R-prove:`), so reporting (RP-10) and every reader keep working. | The owner said "swapped in for the Prove Me Wrong statements and machinery". The *what* and *when* were approved under PW1 and OX4; the *who* and *how* change. Rejected: a new trigger row, which would re-open approved timing. |
| CM-D2 | **A new switch `cmm=1`.** When it is on, the sibling poses instead of the PW1 card, and the card is not mounted. `prove=1` stays as it is for comparison. Flood's profile swaps `prove=1` for `cmm=1` once CM1's browser pass is green (owner: "should be swapped in"). | Switch-gated like every feature. Rejected: deleting the PW1 card now. It is the fallback, and its tests pin behaviour that CM1 reuses. |
| CM-D3 | **Which sibling:** the one that has not held the table most recently, in the fixed order chick, crocodile, rabbit. Only one table at a time (CMM Amendment 4, item 2). A new session packs up the old table first, which is built. | Simple and deterministic, so replay-stable. |
| CM-D4 | **The panel.** A "Change my mind" conversation panel opens beside the table, where the PW1 card's bottom-right slot was. It holds:<br>• the claim as the sign shows it;<br>• the student's turns: free text plus attached evidence. This reuses PW1's open-response + evidence-attachment pair, and saved runs are cited by run number as PW1 does;<br>• the sibling's turns, as chat bubbles attributed to the sibling.<br>The "Prove me wrong:" heading is not used; the cloth already says CHANGE MY MIND. | The owner's "chat features". The table carries the claim; the panel carries the talk. |
| CM-D5 | **The sibling's turns come from a closed menu** of moves, each with an approved word row (`W-CM-*`, drafted by CM1, shown only with drafts=1 until approved):<br>• `ask-for-run` (e.g. "Show me a run that proves it.");<br>• `ask-which` ("Which part of that run shows it?");<br>• `not-yet` ("I'm not convinced yet.");<br>• `reconsider` ("Hmm. That makes me think again.");<br>• `concede` ("OK — you changed my mind!");<br>• `close` (packs up).<br>No free text from the sibling. | The sign-word rule (plan 008 amendment 3): words a character shows come from approved tables. A model may later *choose* a move, never write its words, until the owner rules otherwise (CM-Q3). |
| CM-D6 | **Model-ready port: `CmmResponder`.** Input: a snapshot (claim id, page, the student's turns, each attached run's descriptors, the reveal/seen-enough reading of each run). Output: one move from the CM-D5 menu. Today a **rule responder** implements it. A model responder (plan 017, on hold) must return a move from the same menu, checked like plan 017's proposal check. Tests use recorded stand-ins. | The owner: "should be expected to be model-connected shortly". A port now means the model swaps in without touching the panel, the record or the table. Rejected: building model calls now (no model API, no spending). |
| CM-D7 | **Run connection, by rules.** When the student attaches a run, the rule responder asks the claim's reveal record (`reveal-flood.json`: the counterpart's seen-enough condition and holds) whether that run shows evidence against the claim.<br>• If yes: `reconsider`, then `concede` once the student has also written a reason. A run alone gets `ask-which`.<br>• If not: `not-yet`, plus `ask-for-run`.<br>The student's text is recorded but not judged; reading it is the model's future job. | Uses the machinery that already decides when the claim is counterable. "Basic claim affordances" now, a model later. |
| CM-D8 | **Record.** The posing keeps PW1's shape. The student's turns are recorded as the answer PW1 records (a disagree citing evidence) plus a new entry kind `cmm-turn` for each turn: who, move or text, cited runs. It appears only under `cmm=1`. Old records and their replay are unchanged; replay of a record with no `cmm-turn` is byte-identical. | Replay pin `63b903c0…` and H2 pin `3fd1b93b…` must hold (H2 reads cohort records, which have no `cmm-turn`). |
| CM-D9 | **Where the table stands:** a per-simulation place, as `familyGround` is, chosen to clear flood's graph panel (CMM Amendment 4, item 3). For the other CMM questions, a sibling already at its spot uses the in-place set-up (item 1), and the view numbers are kept as built (item 4). | Best guesses for CMM's open items. Each is a constant; the owner can change them. |
| CM-D10 | **Ending a session.** The student may close it at any time, and the sibling packs up and leaves. After `concede`, the sibling `siblingReact`s (a happy emote), packs up and leaves. The stance is recorded as PW1 records it. Only one session per counterclaim per visit. | |
| CM-D11 | **Flood first.** Wildfire has no Prove me wrong; it gets sessions later, from its own counterable set. | |
| CM-D12 | **`change-my-mind` is merged into flood-engine** (unit CM0). Its plan says merging is the owner's call; the owner's direction to swap it in is read as that call. | |

## Open for the owner (on the decisions page; best guess in force)

- **CM-Q1.** The `W-CM-*` words. CM1 drafts them.
- **CM-Q2.** When to swap `prove=1` for `cmm=1` in flood's profile. Best guess: after CM1's browser pass.
- **CM-Q3.** Model words. When the model connects, may it write the sibling's words, or only choose approved moves? Best guess: only choose, until the owner rules.
- **CM-Q4.** CMM Amendment 4's four items (CM-D9 holds the best guesses).
- **CM-Q5.** Should a concession count for reporting as the student "changing a mind with evidence" (RP-10 at Exploring), and should a `not-yet` exchange count at all? Best guess: RP-10 as approved, counted from the PW1-shaped answer; `cmm-turn` is not yet rated.

## Units

- **CM0 (orchestrator).**
  - Merge `change-my-mind` into flood-engine. The trial merge onto `8863fd7` was clean, on branch `cmm-merge`.
  - Gates: the pedagogy checks, tsc, vitest, test:scripts, and replay equal to `63b903c0…`.
- **CM1, the swap, behind `cmm=1`:**
  - the posing goes through `changeMyMind` (CM-D1, D3);
  - the panel (D4), the menu and draft words (D5), the port and the rule responder (D6, D7), the record (D8), the place (D9) and ending (D10);
  - the PW1 card unmounted under `cmm=1`;
  - unit tests;
  - a new e2e spec, `cm1-change-my-mind.spec.ts`.
  - Replay and H2 must hold; any move is a bail-out.
  - Completion note `docs/completion/024-CM1.md`.
- **CM2.**
  - The profile swap (CM-Q2), once CM1's browser pass is green.
  - Approve the words when the owner answers (CM-Q1).
- **CM3 (later, on hold with plan 017).** The model responder behind `CmmResponder`.

## Boundaries — do not

- Let any character show words that are not in an approved table, or let a model dispatch `changeMyMind` or write words.
- Change the R-prove trigger, the counterable set or the caps (CM-D1).
- Delete the PW1 card or loosen its tests.
- Change `packages/stage/src/rig-contract.ts`, `assets/` or `docs/design/family/`.
- Move replay or H2 without the owner.
- Push, add a remote, call a model API, or spend money.

**Bail out and report — do not decide:**
- replay or H2 moves;
- an existing family or PW1 e2e changes behaviour;
- the table and the panel cannot both fit 1280 x 800 with an approved statement at 14 px.

An honest failure is a written reason with evidence in the unit's completion note, never a loosened metric.

## Progress (2026-12-09)

**CM0 done.** `change-my-mind` was merged into flood-engine (`ec0e6f9`, fast-forwarded at `6ab396c`). The surface inventory was regenerated for `changeMyMind`, and every gate passes. Replay was unchanged at `63b903c0…`.

**CM1 done and merged** (`3bf5d175`). Its record is `docs/completion/024-CM1.md`.
- **Merge conflicts.** CM1 and FR2 each added a words table to the wording generator and the contracts index; the merge keeps both.
- **Measured on the merged tree:**
  - tsc 0 in all five packages;
  - activity vitest 4350 passed, 23 skipped;
  - contracts 55, sim-host 206, stage 357, reporting 183;
  - test:scripts 315 pass;
  - replay `63b903c0…` and H2 `cdd032f3…`, both equal to the pins.
- **Browser** (queue `postcm`), every spec passed:

  | Spec | Passed |
  |---|---|
  | cm1-change-my-mind | 2 |
  | pw1-prove | 3 |
  | flood-saved-runs | 2 |
  | ox4-open-hazbot | 1 |
  | wf1-wildfire | 3 |
  | fr2-framing | 4 |
  | defaults-on | 7 |
  | family-actions | 2 |

**Open, on the decisions page (round 4).** Best guesses are in force:
- the `W-CM-*` words (CM-Q1);
- the profile swap (CM-Q2);
- model words (CM-Q3);
- reporting (CM-Q5);
- CM1's choices: reload, Close without a run, panel overlap, the emote;
- CMM's table items.

`cmm=1` stays out of every profile until the W-CM words are approved. Without `drafts=1`, a refused `cmm=1` would turn counterclaims off.

## Owner's decisions review, round 4 (2026-12-09, verbatim)

> done with decisions review:
> Decisions review: answers (untouched items = best guess)
> CM-Q3: CHANGED to "Yes, with a review step" — NOTE: yes fully without review - standards will be policed separately; no gating in our code
> CM-reload: CHANGED to "Brings the table and chat back"
> FR-tour: CHANGED to "Add tour=1 to flood's default settings"
> FR-a4p7: CHANGED to "Put it on the Levees caption"

Every other item takes its best guess. The items are on the decisions page (`review/index.html`, round 4). The orchestrator reads them as follows.

**Change my mind**
- **W-CM: approved.** Every W-CM row is approved as drafted:
  - the heading "Change my mind";
  - "Show me a run that changes my mind.", "Which part of that run shows it?", "I'm not convinced yet.", "Hmm. That run makes me think again." and "OK, you changed my mind!";
  - the bubble names "You", "Chick", "Crocodile" and "Rabbit";
  - "Send".
- **CM-Q2: swap now.** In flood's profile, `prove=1` is replaced by `cmm=1` as soon as the words are approved. That is now.
- **CM-Q3, the owner's change: a model may write the sibling's chat words fully, with no review step and no gating in our code.** The owner: "standards will be policed separately".
  - Consequence: CM-D5's "No free text from the sibling" and the boundary against a model writing words no longer hold for the CHAT replies of a model responder. Unit CM2 widens the `CmmResponder` port so a responder may return its own words with a move. The rule responder keeps the approved menu words.
  - The orchestrator's reading of scope: the TABLE SIGN still shows the claim's approved sign words. The sign is the claim itself, and CM-Q3 asked about the sibling's replies. If the owner means the sign too, that is a later change.
  - No model is connected and no model API is called (plan 017 stays on hold).
- **CM-Q5: best guess.** A concession citing a run counts as RP-10. Chat turns are recorded but not rated.
- **CM-reload, the owner's change.** A reload during a session brings the table and the chat back.
- **CM-close, CM-panel, CM-emote and CMM-table: best guesses.**
  - CM-close: Close records only the turns unless a run was cited.
  - CM-panel: the panel overlays the graph's lower-right, as built.
  - CM-emote: `react-positive`.
  - CMM-table: as built.

**Framing (plan 020, FR2)**
- **FR-tour, the owner's change.** Add `tour=1` to flood's default profile.
- **FR-a4p7, the owner's change.** "To try another plan, press Restart and move your levees." becomes a second caption on the combined a4p5 tour's Levees step.
- **FR-unshown: leave.** The other lines without a tour step stay unshown.
- **FR-a5p5: keep** the order of the lines on the a5p5 card.

**Smaller items**
- **WF-a2p4: approve draft A**, "Take a look at how each run was set up. What do you notice?" (row `W-EN-W-row2-ask-a2p4`).
- **SHELF-cost: accept.** The words box's Save sits below the fold in the no-notebook layout at 1440x900.

**Units**
- **AP4**, approvals and profile:
  - the W-CM and W-EN-W-row2-ask-a2p4 approvals;
  - the profile: `prove=1` → `cmm=1`, plus `tour=1`;
  - the FR-a4p7 caption;
  - named test edits;
  - a browser sweep of every spec that loads `defaults=on`.
- **CM2**, Change my mind:
  - reload restores the session;
  - the responder port takes model-written words, with no gating.

## Round 4 built and merged (2026-12-09)

- **AP4** (`docs/completion/024-AP4.md`):
  - the W-CM rows and the wildfire row `W-EN-W-row2-ask-a2p4` are approved;
  - flood's profile now has `cmm=1` in place of `prove=1`, plus `tour=1`;
  - FR-a4p7 is a second caption line at a4p5's Levees step, which needed a small change in `tour-captions.ts`;
  - the sweep made named edits in six specs.
- **CM2** (`docs/completion/024-CM2.md`):
  - a reload restores the session (`cmmRestorable`, `restoreTable`), writing nothing until the student acts;
  - the responder port takes `{ move, text? }` with no gating, and `cmm-turn` gains `said`;
  - cm2b fixed a race in the cm2-reload spec. No product change.
- **Orchestrator:** a named edit to the g9 Lab test (`drafts=1`, AP4's finding 3).
- **Measured on flood-engine with AP4 and CM2 merged:**
  - every pedagogy check, tsc and test:scripts pass (316);
  - activity vitest 4368 passed, 23 skipped;
  - replay `63b903c0…` and H2 `cdd032f3…`, both equal to the pins.
- **Browser:** queue `r4` passed 8 of 9 specs, and cm2-reload passed after cm2b.

**Open for the owner (best guesses in force):**
- the two-line Levees caption shows for about 3–4 s (leave the tour timing);
- the caption says "press Levees" but the button reads "Levee" (approved words kept);
- after a reload the table stands about 80 px to the right (accept);
- the sign keeps the approved words (CM-Q3 read as chat only).
