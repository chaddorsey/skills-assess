# How wildfire's Hazbot reads claim cards: six decisions (plan 020, unit WF4, 2026-12-11)

**Answered 2026-12-11 (unit WF5):** the owner approved the recommended package, WE-1, WE-2, WE-3, WE-5 and WE-6 on
their best guesses (B): "Please do, yes." (plan 020, last section). They are built behind `cards=1`, now in wildfire's
defaults profile (`docs/completion/020-WF5.md`). WE-4 is not answered and not built. The text below is WF4's proposal as
written; where it says "nothing is built", read it as of WF4.

**WE-4, 2026-12-11 (unit WF6):** the owner asked for the starter words to be drafted ("2) yes", plan 020, "The owner on
three follow-ups (2026-12-11, verbatim)"). They and the design for reading a starter-made card as the frame are on
`docs/pedagogy/review/wildfire-starter-words-2026-12-11.md` (PROPOSED, NOT APPROVED). WE-4 is still not built.

**WE-4, 2026-12-11 (unit WF7): BUILT.** The owner approved the starter sheet's best guesses: "build it" (plan 020, "The
owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). Wildfire's card box offers
the starter (rows `W-ST-W-*`, approved), and under `cards=1` the engine reads a starter-made card as the frame: row 5
stays quiet when every standing card is a starter card about a variable the run did not change, and a starter-made card
is a wish to test (ST-W-009's route). See `docs/completion/020-WF7.md`.

**(As written by WF4:) PROPOSED, NOT APPROVED.** Nothing on this sheet is built. No engine rule, word, switch, profile, fixture or test was
changed. Each decision ends with a blank **Owner:** line. Until the owner answers, the engine reads claim cards exactly
as `docs/completion/020-WF3.md` ("The engine") describes.

- **Written by:** unit WF4 (Claude), 2026-12-11, worktree `/Users/chaddorsey/.hazbot-worktrees/wf4`, branch `wf4`, cut
  from `flood-engine` at `b239bfb6`.
- **Governing doc:** `docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md`, last section, "The owner's
  answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)". The owner, on point 3 (how the
  engine reads a page's cards): "sounds like this should be revisited/revised". Where this sheet and the plan differ,
  the plan wins.
- **Evidence:** `docs/completion/020-WF4.md` (what was read, each finding with its source line) and
  `docs/completion/020-WF4-data/wf4-demo-output.txt` (the engine's own reading of each scenario below, printed by
  `wf4-demo.test.ts` in the same folder; synthetic records, the real record, plans and engine folds).
- **How to answer.** On each **Owner:** line write a letter, **edit:** followed by what you want instead, or a question.
  A line left blank means the best guess has not been approved.

## Start here

### What wildfire's Hazbot does, row by row

On the three causal pages (a2p3 drought, a2p4 wind, a2p5 terrain), with `engine=causal`, Hazbot follows a table of
rows (`apps/activity/src/engine/policy/causal.ts`; built in unit E7, `docs/completion/E7.md`; wind page fixes in
020-WF1 and 020-AP2). What each row is for:

| Row | When | What the page shows | What it is for |
|---|---|---|---|
| 1 | A spark is placed before the first run, and the student has written nothing on the page | "What do you think will happen when you press Start? Jot it in the box below first." | Commit to an idea before seeing evidence. |
| 2 | A run at the page's starting set-up that tests nothing | "What were you trying to find out?" | Tell exploring apart from trying to find out; point to Setup. |
| 3 | A run that changed two things at once | (a2p4) "These two runs differ in more than one way. What do you think changed the fire?" | Change one thing at a time. |
| 4 | A fair test with a big fire, and the student never opened the graph | Hazbot points at the graph | Look at the evidence. |
| **5** | **A fair test finished after the student last wrote or kept their idea** | **"Look at how each zone burned. Does this change what you think?"** | **Send the student back to their own idea with the new evidence. Hazbot hands the judgment back; it does not judge.** |
| 6 | The same set-up three runs in a row | "You have run the same setup a few times. What are you looking for?" | Repeating may be checking or may be stuck: ask. |
| **7** | **A fair test, the graph seen after it, and the idea written or kept after it** | **"You changed one thing, checked the graph, and came back to your idea. That is how scientists work."** Then Hazbot goes quiet for the rest of the page. | **Affirm the whole cycle and let go.** |

Only rows 1, 5 and 7 read the student's idea. Two other things read it as well:
- **The statement row's "wish to test".** A statement about procedure, such as ST-W-009 on a2p4 ("When I change only
  the wind speed I should keep the spark in the same spot."), is posed only after the student signals a wish to test
  (plan 007, amendment 18).
- **The record's notes on the investigation.** These include "idea stated", "idea revised after a run", "an
  alternative held" and "idea not returned to". They are read by the inspector and by the model behind Hazbot. They
  are not scores.

### What "the idea" meant before claim cards

Wildfire's own thinking box held **one idea per page** (plan 003, amendment 25: "Claims are per page"). It had:
- a sentence frame, "If I increase [variable], then [outcome] will [direction]."
- "because";
- a separate "maybe" box for a second idea;
- "I still think this";
- a history of versions.

So:
- **The claim** was that one box. Every save was a new version of it.
- **Returning to the claim** meant saving the box again after a run: with new words, or with "I still think this",
  which kept the words and could be pressed only after a run (amendment 19: "Keeping a claim is evidence").
- **A revision** was a save with changed words after a run. "I still think this" was NOT a revision.
- **The frame** named the variable. Row 5 then asked only after a run that tested that variable. A framed prediction
  also counted as a wish to test.
- **A second idea** went in the "maybe" box. It was noted as "an alternative held" and did not replace the claim.
- **Attaching a saved run** to the idea had no effect on Hazbot, on purpose (plan 005, amendment 73: "Attaching has no
  effect on the engine for now"). That amendment rejected, for then, "letting attaching count as returning to the
  idea (possibly right, but untested behaviour, to be decided deliberately in a later plan)". Decision WE-5 is that
  later decision.

### What claim cards write, and how the engine reads it today

With `notebook=1`, which is now in wildfire's default profile, the claim cards replace the box (020-WF3; the owner,
2026-12-11: "1) keep").

What the cards write:
- Each card has an id (`claim-1`, `claim-2` …) and its own versions.
- A new card starts as "I claim".
- "Still investigating" (offered only while a card has no evidence) turns it into "I think".
- "Make this a Claim" (offered once evidence is attached) turns it back. The owner called this "a conscious act".
- An edit changes the words in place.
- Evidence is a saved run attached to the card, with "supports it" or "goes against it". On wildfire it is stored as
  its own entry, not inside the card.
- A page can hold several cards. The cards of one activity show on all of its pages: a2p3, a2p4 and a2p5 are all
  Activity 2.

How the engine reads them today (pinned by `apps/activity/src/engine/wf3.test.ts`):
- It ignores the card id and the form.
- It reads every card version on the page as one chain, "the claim", with the newest as the current version.
- It never reads the attached runs.
- Cards have no frame.

### How flood reads the same cards

Flood's engine has no rows like 5 and 7. Where it reads cards, it reads **each card separately**: FD1's fading
(`engine/external/flood-fade.ts`, `heldStarters`) takes the latest version of each card by its id. The reporting
descriptors the owner approved (plan 020 RS3; `packages/reporting/src/notebook.ts`) also read card by card, and they
name each kind of move:
- "made a claim after investigating" ("Make this a Claim");
- "marked a claim still investigating";
- "revised a claim after new evidence" (an edit after a run or an attachment).

So among the readers of the cards, only the wildfire engine reads one standing claim per page.

### What any change here would move

- **The replay pin, `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`, cannot move from any option on this sheet**, with the
  switch on or off. The replay reads 11 wildfire record fixtures:
  - `fixtures/wildfire-model/evidence-statement.jsonl`;
  - `fixtures/wildfire-model/evidence-two-runs.jsonl`;
  - the nine `fixtures/wildfire-model/engine/*.jsonl`.

  None of them holds a card id (measured: 10 thinking entries in all, none with a `claim` field). The replay's wildfire
  reader also imports none of the engine code these options touch (`sims/wildfire-model/reporting/extractor.ts`
  imports only `engine/facts/compare`, `setup` and `view`).
- **The engine fixtures** `fixtures/wildfire-model/engine/*.facts.json` and `*.state.json` do not change either. Every
  option applies only to entries that carry a card id.
- **H2** is flood's and is not touched.
- **`wf3.test.ts`** passes UNEDITED with the switch off. With it on, a new test file pins the new reading.

## The decisions

Every scenario is on the wind page, a2p4: run 1 at 0 mph, then run 2 at 20 mph with the sparks unchanged (the fair
test), then the student opens the graph. "Transcript" names the block in `020-WF4-data/wf4-demo-output.txt`.

### WE-1. Two different cards on one page are read as one claim

**What happens now** (transcript M1/M3).
1. The student writes "A stronger wind makes the fire spread faster." and runs both tests.
2. Hazbot asks (row 5): "Does this change what you think?"
3. The student leaves the wind card alone and writes a second card: "Grass burns faster than shrub."
4. The engine takes the grass card as the claim "written after the run". Row 5 goes quiet. Row 7 says "You changed
   one thing, checked the graph, and came back to your idea."
5. Hazbot then stays quiet for the rest of the page.

The wind idea was never looked at again.

In the old box the grass idea would have gone in "maybe". Row 5 would still have been waiting for the wind idea
(transcript: "SAME STORY IN THE OLD BOX").

**Is that right?** Wrong. The affirmation is not true, and the one idea the fair test bears on is never revisited.

**Options**
- **A. Leave as is.** Any new card after a fair run counts as returning. Cost: none.
- **B. Read card by card.** Returning means a new version (an edit, or a form change as in WE-2) of a card that stood
  on the page before the fair run. A brand-new card is a new idea, not a return.
  - Row 5 asks once per fair run, while none of the cards that stood before the run has been returned to. Returning
    to any one of them answers it.
  - When no card stood before the run, the first card written after it is read as the old box read a first save after
    a run, so nothing changes for a student with one idea.

  The student experiences this: after writing the grass card they are still asked "Does this change what you think?",
  and are affirmed once they edit or claim the wind card. Cost: **medium** (a common fold of card moves, and rows 5
  and 7 read through it, behind a switch). Replay: does not move. No new words.
- **C. Card by card, and every card must be returned to.** Row 5 keeps asking until each card on the page has a new
  version. The student would be asked about the grass card after a wind run. Cost: medium.

**Best guess: B.**

**Rejected:**
- C: it asks about ideas the run has nothing to do with, and the engine cannot tell which card a run bears on
  without a frame (WE-4) or a cited run (WE-5).
- Making the student pick "which card is this run about": a new control and new words, for a question the
  attachments already answer (WE-5).

**Owner:** B, approved 2026-12-11: "Please do, yes." (plan 020, "The owner approves building WF4's recommended package (2026-12-11, verbatim)"; built by unit WF5, `docs/completion/020-WF5.md`).

### WE-2. A change of form with no new words counts as returning to the claim

**What happens now.**
- **"Still investigating"** (transcript M2a). The student wrote "Wind makes the fire bigger." as "I claim", ran both
  tests and saw the graph, and row 5 asked. They press "Still investigating" (the card had no evidence). The engine
  reads this as the claim written after the run. Row 7 says "…came back to your idea. That is how scientists work."
  Then Hazbot is quiet for the rest of the page. The record also notes the press as "idea revised after a run".
- **"Make this a Claim"** (transcript M2b). The student had an "I think" card, ran both tests, saved run 2 and
  attached it as "supports it". Row 5 was still asking, because attaching is invisible to the engine. They press
  "Make this a Claim". Row 7 affirms, exactly as the old "I still think this" did. The record notes it as "idea
  revised after a run", although the words did not change. The old keep was never called a revision (transcript:
  "SAME STORY IN THE OLD BOX"). Reporting calls the same press "made a claim after investigating". The engine does
  not note which run the claim rests on.

**Is that right?**
- "Make this a Claim": **right that it counts, wrong in how it is noted.** It is the owner's "conscious act", made
  with evidence in hand. It deserves at least what "I still think this" got. It should not be called a revision, and
  the run it rests on should be on record.
- "Still investigating" after a fair run: **arguable, leaning wrong.** It is a fair answer to row 5's question ("Does
  this change what you think?" "I am less sure now"), so row 5 should stop asking. But it is the opposite of "came back
  to your idea", and it switches Hazbot off for the page just as the student has said they are still working.

**Options**
- **A. Leave as is.** Both presses count as returning. Row 7 affirms either one and holds the page.
- **B. Treat the two presses differently.**
  - "Make this a Claim" counts as returning, as "I still think this" did. Row 7 affirms with the same approved
    words. It is noted as a return, not a revision, and the runs attached to the card are noted as cited (WE-5).
  - "Still investigating" counts as having looked again: row 5 stops. But row 7 does not affirm it and does not quiet
    the page. Row 7 can still affirm later, when the student comes back with an edit or "Make this a Claim".

  The student experiences this: after "Still investigating", Hazbot stays available. After attaching the run and
  pressing "Make this a Claim", they hear the affirmation. Cost: **small** (on top of WE-1's fold). Replay: does not
  move. No new words.
- **C. As B, and give "Make this a Claim" with the fair run attached its own affirmation that names the evidence.**
  More credit than the old keep, spoken. Cost: small to build, but it **needs new words** for the owner's approval.

**Best guess: B.**

**Rejected:**
- Not counting either press (a form change is not new thinking): the owner made "Make this a Claim" a conscious
  act, and it carries evidence.
- C now: B already notes the evidence on record. New spoken words can follow if the owner wants them.

**Owner:** B, approved 2026-12-11: "Please do, yes." (plan 020, "The owner approves building WF4's recommended package (2026-12-11, verbatim)"; built by unit WF5, `docs/completion/020-WF5.md`).

### WE-3. A second, unrelated card after a run is noted as a revision of the first

**What happens now** (transcript M1/M3, second block).
- The grass card is version 1 of a new card, yet the record notes "idea revised after a run". The claim's history
  holds two version-1s from two different cards.
- The "maybe" box is gone, so "an alternative held" can no longer be noted on wildfire.

**Is that right?** Wrong. It is two ideas, not one idea changed. This disagrees with the approved reporting
descriptors.

**Options**
- **A. Leave as is.**
- **B. Note moves as reporting names them.** A revision is a new version of the same card with changed words, after
  a run (or after evidence was attached). A new card is only "idea stated". Form changes are noted as in WE-2. Cost:
  **small** (the same fold as WE-1). Replay: does not move. No new words.
- **C. As B, and also note a new card written while another card stands on the page as "an alternative held"** (the
  old maybe box's note). Cost: small.

**Best guess: B.**

**Rejected:** C. The maybe box was the student marking a rival idea. A second card may be a rival, a refinement or
something unrelated (wind, then vegetation), and the engine reads no words, so calling it a rival would be a guess.

**Owner:** B, approved 2026-12-11: "Please do, yes." (plan 020, "The owner approves building WF4's recommended package (2026-12-11, verbatim)"; built by unit WF5, `docs/completion/020-WF5.md`).

### WE-4. Cards have no frame, so row 5 accepts any fair run

**What happens now** (transcript M4). A student writes "Steeper slopes make the fire spread faster." on a card, then
does the wind runs. Row 5 asks "Does this change what you think?" about a run that did not test slope.

With the old box's frame ("If I increase terrain steepness, then the fire's spread will increase.") row 5 stayed
quiet, because no run had tested terrain. A framed wind prediction got the question.

Two other things are also lost:
- **The wish to test.** A framed prediction counted as a wish to test, so on a2p4 ST-W-009 (procedure) can now be
  reached only through a "Wonder" answer.
- **Reasoning dimensions.** The record's reasoning dimensions are no longer noted from the student's own idea.

**Is that right?** Arguable. Asking "does this change what you think?" after any fair test is harmless and sometimes
useful. But the old box asked more precisely, and the wish-to-test route for ST-W-009 is gone.

**Options**
- **A. Leave as is.** Any fair run counts. No frame means no wish to test and no dimensions from the idea.
- **B. Offer the sentence starter in wildfire's card box, and read a card's starter as its frame.** Flood's box
  already has this (`starters=1`, already in wildfire's profile). Wildfire's simulation already declares the
  starter's lists, and they are the frame's own lists. The student may start a card with "If I increase [wind speed],
  then [the area burned] will [increase]." or write freely.
  - Row 5's precision returns.
  - A framed prediction is again a wish to test.
  - Later, wildfire's pushed cards could fade as flood's do (FD1).

  Cost: **medium**. It **needs words**: wildfire starter rows for the owner's approval. The old box's frame words in
  `features/thinking.ts` are the natural draft. Replay: does not move.
- **C. Use the cited run instead of a frame (WE-5).** A card that cites runs is asked about only those runs. A card
  with no runs is asked about any fair run (as now). Cost: small, with WE-5.

**Best guess: B, built after the package below, as its own step, because it needs words.** Until then, A.

**Rejected:** bringing back the old box's frame beside the cards. The owner kept the cards in place of the old box
("1) keep"), and two boxes for one act was rejected in 020-WF3.

**Owner:** the owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"), on the starter sheet `docs/pedagogy/review/wildfire-starter-words-2026-12-11.md` (this decision's B: the starter, read as the frame). Built by unit WF7 (`docs/completion/020-WF7.md`).

### WE-5. The engine does not read which run a card cites

**What happens now** (transcripts M2b, M5).
- **Attaching does nothing.** Attaching run 2 to a card changes nothing in the engine. Row 5 keeps asking "Does this
  change what you think?" of a student who has just attached the fair run as "supports it".
- **A dead end for "I claim" cards** (transcript M5). A card written as "I claim" before the runs, with the fair run
  attached, has no "Still investigating" (it has evidence) and no "Make this a Claim" (it is already a claim). The
  only card act the engine can see is rewording it. The old box had "I still think this" for exactly this moment.
- **Which run it cites makes no difference.** "Make this a Claim" citing run 1 (0 mph, which tests nothing about wind)
  "goes against it" gets the same affirmation as citing the fair run (transcript M2b, VARIANT).

**Is that right?** Wrong for the first two: the student has done the thinking row 5 asks for and cannot be credited.
The third is arguable: the affirmation's words ("changed one thing, checked the graph, came back to your idea") are
still true of what the student did.

**Options**
- **A. Leave as is** (amendment 73 stands for cards).
- **B. Attaching a run of this page to a card, after that run ended, counts as returning to that card for that run.**
  - Row 5 does not ask about a run the student has already put on a card themselves.
  - Row 7 can affirm when the attached run is the fair test whose graph they saw.
  - The card's attached runs are noted as "a run cited".
  - Runs from other pages do not count here (as plan 021 OX-D9 ruled for "Bring here").

  The student experiences this: attach the fair run, and Hazbot affirms instead of asking. Cost: **small to medium**.
  Replay: does not move. No new words. This **reverses amendment 73's "for now" for cards only**; wildfire's old box
  is unchanged.
- **C. As B, and row 7 affirms only when the fair run itself is among the card's evidence.** "Make this a Claim"
  citing only run 1 would not be affirmed. Precise, but stricter than the old box: a student who returns by rewording,
  with nothing attached, would lose the affirmation they get today. Cost: small.

**Best guess: B.**

**Rejected:** C, because it withdraws an affirmation the matrix gives today. Asking a student to pick the run each
time they reword is a new control and new words.

**Owner:** B, approved 2026-12-11: "Please do, yes." (plan 020, "The owner approves building WF4's recommended package (2026-12-11, verbatim)"; built by unit WF5, `docs/completion/020-WF5.md`).

### WE-6. A card from another page of the activity, touched here, becomes this page's claim

**What happens now** (transcript M6).
1. On a2p3 the student wrote "Drier land burns more." as "I think" and attached a2p3's drought run.
2. On a2p4, where the card still shows because it is the same activity, they do the wind runs and press "Make this a
   Claim" on the drought card.
3. The engine on a2p4 reads that press as the wind page's claim, returned to after the wind test. Row 7 affirms on the
   wind page for a drought idea, and the page goes quiet.

**Is that right?** Wrong. Under the old box this could not happen, because the box was per page.

**Options**
- **A. Leave as is.**
- **B. A page's rows read only the cards first written on that page** (the card's page, as the notebook records it).
  A version written here of another page's card is kept in the record and is not a return for this page. Cost:
  **small** (with WE-1). Replay: does not move. No new words.
- **C. As B, but a card from another page also counts here when it cites a run of this page (with WE-5).** Cost:
  small.

**Best guess: B.** C can follow if students are seen carrying one card across the activity on purpose.

**Owner:** B, approved 2026-12-11: "Please do, yes." (plan 020, "The owner approves building WF4's recommended package (2026-12-11, verbatim)"; built by unit WF5, `docs/completion/020-WF5.md`).

## Recommended package

The smallest set that makes the engine's reading match what the cards mean: **WE-1 B, WE-2 B, WE-3 B, WE-5 B and
WE-6 B**, behind one switch. It needs no new words. WE-4 B follows as its own step, because it needs words.

Order to build:
1. **A common fold of card moves** (`apps/activity/src/evidence/claims.ts`, simulation-agnostic). For each card
   version on a page it gives:
   - the kind of move: new card, edit, "Make this a Claim" or "Still investigating";
   - the card it belongs to;
   - the page the card was first written on;
   - the runs of this page attached to the card.

   The kinds use the definitions of the approved reporting descriptors (`packages/reporting/src/notebook.ts`), and a
   test checks that the two agree on the same records. Size: small.
2. **An engine option** (`createEngine`, `claimReading: "page" | "cards"`, default "page") that rows 1, 5 and 7, the
   record's notes and the wish to test read through, set by a URL switch (best guess `cards=1`; name not final). With
   the option at "page", or on any record without card ids, every rule reads exactly as today. Covers WE-1, WE-3 and
   WE-6. Size: medium.
3. **WE-2:** the two presses read differently. Size: small.
4. **WE-5:** attachments read as returns, and attached runs noted as cited. Size: small to medium.
5. **Later, separately, WE-4:** wildfire starter rows to the owner, then the starter read as the frame. Size: medium,
   plus words.

**Total for steps 1 to 4: medium (one unit).**

**Gates for steps 1 to 4:**
- the replay pin `63b903c0…` is unchanged;
- `wf3.test.ts`, `wf1.engine.test.ts`, `ap2.test.ts` and the engine fixture tests pass UNEDITED with the switch off;
- a new test file pins each scenario on this sheet with the switch on.

The switch goes into wildfire's profile only when the owner says so.

**Common across simulations.** The fold is common. The engine option is general: any simulation using the causal
engine gets it. Flood already reads card by card (FD1) and has no rows that read "returning to the claim", so flood
needs nothing now. If flood or the Lab later gains a "go back to your claim" row, it reads the same fold.

## What must NOT change without the owner

- **The approved words of every row:** rows 1–8 (`engine/policy/words.ts`), the a2p4 rows W-EN-W-* (020-AP2), and the
  card words W-CL-*. Nothing in the package changes a word or adds one.
- **The matrix's intent:**
  - row 1 asks for a prediction before the first run;
  - row 5 hands judgment back after a fair test and never judges;
  - row 7 affirms the whole cycle, then Hazbot lets go for the page;
  - "I claim" / "I think" and "Make this a Claim" as a conscious act stay as the owner ruled.
- **Amendment 73** (attaching does nothing) stands for wildfire's old box. Only WE-5 B reverses it, and only for
  cards.
- **Amendment 25** (one claim per page) stands for the old box and for records without card ids.

## A bug found (not a design question; not fixed)

`apps/activity/src/engine/facts/saved.ts` `wordingSeqOf` restates `apps/activity/src/evidence/saved.ts` `wordingOf`
"rule for rule" (its comment), but it was not updated when claim cards (CL1) taught `wordingOf` that a form-only
version keeps its wording.

So after "Make this a Claim" the **inspector's** saved-runs facts show the card's idea with no evidence, while the card
itself shows the attached run (transcript M2b, "BUG CHECK": `hasEvidenceFor: false`; the card: one item, "supports").
Also, its "current idea" is the record's latest card version of any card, not one card's.

Only the inspector reads this fold. No row, word or record is affected. It is a small fix, a candidate for step 1.

## Noticed outside the brief

Row 5's approved words on a2p4 say "Look at how **each zone** burned." On the wind page the comparison is between
runs, not zones (020-WF1 changed rows 2, 3 and 4 for this, not row 5). This is a wording question for the owner, and
it is independent of the cards.
