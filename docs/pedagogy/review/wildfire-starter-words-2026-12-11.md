# Wildfire's sentence starter in the claim-card box, and Hazbot reading it as "the frame" (plan 020, unit WF6, 2026-12-11)

**APPROVED AND BUILT (2026-12-11).** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). Every best guess below (D-1..D-8) is approved as written, and unit WF7
built it (`docs/completion/020-WF7.md`). The rows are in the store as `W-ST-W-*`, all approved. **Left out, offered
nowhere (D-3 B):** "wind direction" (`W-ST-W-variable-wind-direction`) and "the fire's intensity"
(`W-ST-W-outcome-intensity`): no row holds them, the adapter's starter lists omit them, and the generator's check refuses
them. The text from here on is WF6's proposal as it was written, kept for its reasoning; its "not built" and "draft" are
WF6's, before the approval.

**Was: PROPOSED, NOT APPROVED.** Nothing on this sheet is built or shown to a student. No word row was entered in any store,
no switch, profile, engine rule, fixture or test was changed for it. Each decision ends with a blank **Owner:** line.
Until the owner answers, wildfire's card box has no starter and Hazbot reads a card exactly as
`docs/completion/020-WF5.md` describes (row 5 asks after any fair run).

- **Written by:** unit WF6 (Claude), 2026-12-11, worktree `/Users/chaddorsey/.hazbot-worktrees/wf6`, branch `wf6`, cut
  from `flood-engine` at `d2040527`.
- **Governing doc:** `docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md`, section "The owner on
  three follow-ups (2026-12-11, verbatim)". The orchestrator asked: "The sentence starter as the frame (the one
  mismatch not built): it needs starter words drafted. Do you want those drafted?" The owner: "2) yes." So this sheet
  drafts the words and states the next build's design for approval. Where this sheet and the plan differ, the plan wins.
- **The question it answers:** mismatch WE-4 on `docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md`
  ("Cards have no frame, so row 5 accepts any fair run"), whose best guess was "offer the sentence starter in the card
  box (`starters=1` is already in wildfire's profile) and read it as the frame".
- **Evidence:** `docs/completion/020-WF6.md` (what was read, with file and line).
- **How to answer.** On each **Owner:** line write a letter, **edit:** followed by what you want instead, or a question.
  A line left blank means the best guess has not been approved.
- **Where the draft words are kept:** on this sheet only (section 3). They were NOT entered in the wildfire wording
  store, because entering them needs a new list in the generator (`scripts/pedagogy-scaffold-wording.mjs`: a check, an
  output file and its wiring, about 40 lines plus a test), more than the few lines this unit was allowed. The build
  unit enters them, once the owner has marked them.

## Start here

### What a student had before claim cards

Wildfire's own thinking box (`apps/activity/src/features/thinking.ts`, built in unit E4, `docs/completion/E4.md`) had,
under the text box, a sentence to build from three lists:

> Or start from a sentence: If I increase [choose…], then [choose…] will [choose…].

- First list: drought, wind speed, wind direction, terrain steepness, vegetation, the spark's position.
- Second list: the fire's spread, the area burned, the fire's intensity.
- Third list: increase, decrease, stay the same.

The box also had a separate "because…" box and a "Maybe…" box. The same six, three and three choices were offered on
every page: the box did not change per page.

**What Hazbot did with it.** A sentence built this way was stored with its three choices (its "frame"). Hazbot then:
- **Row 5** ("Does this change what you think?") asked only after a fair run that changed the sentence's variable
  (`apps/activity/src/engine/policy/causal.ts`, row 5: "With a frame, a run since the save must bear on it; free text
  cannot be read, so any fair run counts."). "Changed the variable" means between the two zones of one run, or from the
  run before.
- **The wish to test.** A framed sentence saved on this visit counted as the student wanting to test something
  (`apps/activity/src/engine/facts/statements.ts`, plan 007 amendment 18). On the wind page, a2p4, the statement about
  procedure ST-W-009 ("When I change only the wind speed I should keep the spark in the same spot.") waits for that
  signal.
- **The record's reasoning notes** ("touched materials/space/time in a framed idea") came from the choices.

### What a student has now

With `notebook=1` (in wildfire's profile), the claim cards replace that box (`docs/completion/020-WF3.md`). The card box
is the common words box in card mode, set up for wildfire with **no starter** (`apps/activity/src/features/wildfire-claims.ts`:
`starter: null`, `vocabulary: null`). So every card is free text. Hazbot's row 5 then asks after any fair run, whatever
the card is about; there is no framed wish to test on a2p4; and no reasoning notes come from the student's idea.

### How flood's card box offers a starter today

Flood's box (`apps/activity/src/features/words-box.ts`, mounted by `features/flood-words.ts`) shows, with `starters=1`:

> Or start from a sentence: If I increase [choose…], then [choose…] will [choose…].

- Choosing all three fills the text with the sentence. Any hand edit of the text drops the starter (the words become the
  student's own). Free text is always allowed: the starter is optional (plan 019 OD4).
- A card made this way stores the three choices with it (`starter`, ids only). "Make this a Claim" and "Still
  investigating" keep it; an edit by hand drops it (`apps/activity/src/evidence/claims.ts`, lines 358-359).
- The words are the curriculum's rows `W-ST-*` (`docs/pedagogy/store/authored/scaffold-wording-flood.json`, `starters`).
  Their source is wildfire's own frame, and every one is **approved**: the owner's G2 mark "5=A (approved as drafted)",
  2026-12-07 (`docs/completion/019-G2-review.md`, item 5). The Lab copied the six sentence rows as `W-ST-lab-*`, approved
  by the same mark.
- The starter shows only if every one of its rows may be shown on the page; a draft row shows only with `drafts=1`,
  marked "[draft]" (all or nothing).

**Wildfire is already half set up for it.** Wildfire's simulation already declares the starter's lists
(`apps/activity/src/sims/wildfire-model/adapter.ts`, `starterVocabulary`): exactly the old frame's six variables, three
outcomes and three directions, by the same ids. `starters=1` is already in wildfire's defaults profile
(`apps/activity/src/defaults.ts`). What is missing: wildfire's starter word rows, and the box being told to use them.

## 1. What the starter would look like in wildfire's card box

Under the card box's text area, exactly as on flood:

> **Or start from a sentence**
> If I increase [choose…], then [choose…] will [choose…].

| Slot | Choices (best guess: the old frame's lists, in its order) |
|---|---|
| If I increase … | drought · wind speed · wind direction · terrain steepness · vegetation · the spark's position |
| then … | the fire's spread · the area burned · the fire's intensity |
| will … | increase · decrease · stay the same |

For example: "If I increase wind speed, then the area burned will increase." The student may then save it as a card,
or edit it (and it becomes free text), or ignore the lists and write freely.

## 2. Every word shown, and whether it is already approved

**(a) Already approved elsewhere, reused in the same sense.** These are the words of the same box component, the same
sentence, with the same meaning; their source was wildfire's own frame. Approved by the owner's G2 mark "5=A (approved
as drafted)", 2026-12-07 (`docs/completion/019-G2-review.md`, item 5; `approvedBy` on each row of
`docs/pedagogy/store/authored/scaffold-wording-flood.json` `starters`).

| Words | Approved row | Where it is shown now |
|---|---|---|
| Or start from a sentence | `W-ST-legend` (and `W-ST-lab-legend`) | flood's and the Lab's box |
| choose… | `W-ST-choose` | the empty first choice of each list |
| If I increase | `W-ST-slot-variable` | the label before the first list |
| then | `W-ST-slot-outcome` | the label before the second list |
| will | `W-ST-slot-direction` | the label before the third list |
| If I increase {variable}, then {outcome} will {direction}. | `W-ST-sentence` | the sentence placed in the text box |
| increase | `W-ST-direction-increase` | a choice in the third list |
| decrease | `W-ST-direction-decrease` | a choice in the third list |
| stay the same | `W-ST-direction-stay-the-same` | a choice in the third list |

**(b) New, needing approval: the nine choices of the first two lists.** They are the old wildfire box's own words
(`apps/activity/src/features/thinking.ts`, `VARIABLE_LABELS` and `OUTCOME_LABELS`). Students saw them in that box from
unit E4 on, but they were never put to the owner as word rows; flood's approved rows name flood's own settings, not
these. E4's own note flagged two as awkward ("If I increase terrain steepness / the spark's position read awkwardly",
`docs/completion/E4.md`). So each is drafted below as A (the old words) with an alternative B.

None of them names a cause as the answer: every variable is offered on equal terms, and the direction is the student's
choice. Grade 6–8: short noun phrases, no new terms beyond those the page and the approved glosses already use.

## 3. The draft rows (new words only; kept here, not in the store)

Proposed ids, under a prefix of wildfire's own (`W-ST-W-`, as the Lab's are `W-ST-lab-`). Status: draft. Not wired.

| Id | Where | Draft (A) | Alternative (B) | Note |
|---|---|---|---|---|
| W-ST-W-variable-drought | first list (setting `drought`) | "drought" | "the drought level" | A is the term of the approved gloss `W4-W-drought` ("Drought is a long period of unusually dry weather."). B is the page's own phrase (a2p3: "compare how drought level … may affect wildfire spread", `docs/pedagogy/wildfire-model/PAGES.md` line 497) and reads better after "If I increase". |
| W-ST-W-variable-wind-speed | first list (`wind-speed`) | "wind speed" | "the wind speed" | A is the term of the approved gloss `W4-W-wind-speed`. |
| W-ST-W-variable-wind-direction | first list (`wind-direction`) | "wind direction" | leave it out of the list | Direction has no order, so "increase wind direction" has no meaning (the engine also gives it no order, `engine/facts/thinking.ts`). See decision D-3. |
| W-ST-W-variable-terrain | first list (`terrain`) | "terrain steepness" | "how steep the land is" | The approved gloss `W4-W-terrain` says "Terrain is the shape of the land: plains, hills or mountains." The engine orders Plains < Foothills < Mountains. |
| W-ST-W-variable-vegetation | first list (`vegetation`) | "vegetation" | leave it out of the list | A is the term of the approved gloss `W4-W-vegetation`. Vegetation is a kind (grass, shrub, forest), with no order, so "increase vegetation" is unclear. See D-3. |
| W-ST-W-variable-spark-position | first list (`spark-position`) | "the spark's position" | "how high up the slope the spark starts" | The engine orders bottom < top, so "increase" means higher; B says so. |
| W-ST-W-outcome-spread | second list (`spread`) | "the fire's spread" | "how fast the fire spreads" | The engine measures this as the fastest hour's burn rate, so B is closer to what is read. |
| W-ST-W-outcome-burned-area | second list (`burned-area`) | "the area burned" | "the acres burned" | B is the approved graph gloss's own words (`W4-W-graph`: "the acres burned in each zone"). |
| W-ST-W-outcome-intensity | second list (`intensity`) | "the fire's intensity" | leave it out of the list | The model does not report intensity, so no run can show it (the engine marks it "undetermined"). |

**How the nine approved lines are carried** (decision D-5): best guess, copies under the same prefix
(`W-ST-W-legend`, `-choose`, `-slot-variable`, `-slot-outcome`, `-slot-direction`, `-sentence`, `-direction-increase`,
`-direction-decrease`, `-direction-stay-the-same`), each naming its approved `W-ST-*` row as its source, exactly as the
Lab's `W-ST-lab-*` copies were made.

**Owner (the nine new words; one mark per row, or "all A" / "all B"):** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). Read as: all A for the seven kept words ("drought", "wind speed", "terrain steepness", "vegetation", "the spark's position", "the fire's spread", "the area burned"), approved in the old box's form; "wind direction" and "the fire's intensity" left out (D-3 B). Entered by unit WF7.

## 4. Per page: which variables the starter offers

| Page | What the page compares (`engine/facts/pages.ts`) | What a student can change there (`docs/pedagogy/review/wildfire-page-table.md`) | Best guess: the starter offers |
|---|---|---|---|
| a2p3 "Not all wildfires behave the same way" | drought between two zones | terrain, vegetation, drought per zone; wind; sparks | all six, in the old order |
| a2p4 "Red Flag Warning" | wind speed between two runs | the same as a2p3 | all six |
| a2p5 "The lay of the land" | the spark at the bottom or the top of a mountain | vegetation, drought, wind, sparks; terrain is fixed (Mountains) | all six |

**Why the same list everywhere (best guess A):** it is what the old box did (it had no per-page behaviour; the page
mattered only through which runs changed the chosen variable); the student learns one list; and offering only the
page's own variable would point at the variable the page wants tested. On a2p5 a student may still choose "terrain
steepness": no run on that page can change it, so Hazbot's row 5 would stay quiet about that card, exactly as the old
box behaved.

**Options**
- **A. The same list on every page** (as the old box). No new code for pages.
- **B. Only what the page lets the student change** (a2p5 drops terrain). Small new code (a per-page filter).
- **C. Only the page's own variable.** Rejected: it hands the student the variable to test, and the starter is no longer
  their idea.

**Owner (D-4):** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). A: the same list on a2p3, a2p4 and a2p5. Built by unit WF7.

## 5. How Hazbot would read a starter-made card as "the frame" (the next build's design, for approval; not built)

**The rule, in plain terms.** A card whose current version was built with the starter (its words are still the
starter's sentence, untouched by hand) is read as a framed prediction, as the old box's framed sentence was. A card
written freely, or edited by hand afterwards, is read as free text, exactly as today. It applies to the cards of this
page only (WE-6) and card by card (WE-1).
- **Row 5** asks about a fair run only if at least one card that stood before the run is free text, or is framed on a
  variable the run changed. If every standing card is framed on something the run did not change, row 5 stays quiet.
  Returning to any one of the cards the run bears on answers it, as today.
- **Row 7** (the affirmation) is unchanged.
- **The wish to test**: saving a starter-made card on this page, on this visit, counts as a wish to test, as a framed
  save did. So on a2p4, ST-W-009 can be posed again after such a card, not only after a "Wonder" answer.
- **Reasoning notes**: a starter-made card adds the record's "touched … in a framed idea" notes, as a framed save did.

**The scenario** (wind page, a2p4; the one in WE-4). Run 1 at 0 mph, run 2 at 20 mph with the sparks in the same
places (the page's fair test), then the student opens the graph.

| The student's card, written before the runs | Today | After the build |
|---|---|---|
| Starter: "If I increase terrain steepness, then the fire's spread will increase." | Row 5 asks "Look at how each run burned. Does this change what you think?" about a run that did not change the terrain. | **Row 5 stays quiet**: neither run changed the terrain. Hazbot does not ask the student to reconsider a slope idea on wind evidence. |
| Starter: "If I increase wind speed, then the area burned will increase." | Row 5 asks after run 2. ST-W-009 waits for a "Wonder" answer. | Row 5 asks after run 2, as today. **And** as soon as the card is saved, it counts as a wish to test, so ST-W-009 ("When I change only the wind speed I should keep the spark in the same spot.") may be posed once the statement row's other conditions hold, as it could be after a framed save in the old box. |
| Free text: "Steeper slopes make the fire spread faster." | Row 5 asks after run 2. | **Unchanged**: row 5 asks after run 2 (Hazbot cannot read free text, so any fair run counts). |
| Both cards: the terrain starter card and a free-text card | Row 5 asks. | Row 5 asks (the free-text card might be about wind). |

## 6. Decisions for the owner

### D-1. The sentence's shape

The two are the same words: flood's approved `W-ST-sentence` is "If I increase {variable}, then {outcome} will
{direction}.", copied from wildfire's old frame (`frameToText`), so there is nothing to choose between them.
- **A. The shared approved shape**, word for word (flood's, the Lab's, and wildfire's old one).
- **B. A wildfire-only shape**, for example "If I change {variable} …" so that unordered choices read well. Rejected
  as best guess: it needs new words, splits one component's wording across simulations, and "change" loses the
  direction the third list relies on.

**Best guess: A.**

**Owner:** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). D-1: A, the shared approved shape (copies W-ST-W-sentence etc.). Built by unit WF7.

### D-2. "because"

- **A. Free text.** The student types "because …" after the sentence if they wish; a hand edit makes the card free
  text (the frame is then not read). No new control or words.
- **B. A "because…" box under the starter**, as the old box had. A new control in the common card box, and the card
  would hold two texts; the approved reporting descriptors and the cards read one text. Medium cost.
- **C. A "because" slot inside the sentence that keeps the frame** (the reason typed into a field after the sentence,
  so the frame survives). New control and new words.

**Best guess: A.** Rejected for now: B and C, because the owner kept the cards in place of the old box ("1) keep",
plan 020), and a second text field changes the card for every simulation. The cost of A: a student who adds a reason by
hand loses the frame for that card; Hazbot then reads it as free text (as today).

**Owner:** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). D-2: A, "because" stays free text. Built by unit WF7.

### D-3. The two choices with no order (wind direction, vegetation) and the outcome the model cannot show (intensity)

- **A. Keep all of them**, as the old box did.
- **B. Leave out wind direction and the fire's intensity** ("increase wind direction" has no meaning; no run can show
  intensity); keep vegetation (its gloss term is approved, and "more vegetation" reads naturally to a student).
- **C. Leave out all three.**

Any of these is a small change in the build (the wildfire adapter's starter lists). None changes what old records mean.

**Best guess: B.**

**Owner:** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). D-3: B, wind direction and the fire's intensity left out; vegetation kept. Built by unit WF7.

### D-4. Per page (section 4)

**Best guess: A**, the same list on every page.

**Owner:** see section 4.

### D-5. How the nine already-approved lines are carried (section 3)

- **A. Copies under wildfire's prefix**, each naming its approved `W-ST-*` row, approved in one mark (as the Lab's
  `W-ST-lab-*` copies were).
- **B. The build reads flood's approved rows directly** for those lines (a small change in the words box: a second
  source of rows). Nothing to mark, but the wildfire box then depends on flood's table.

**Best guess: A.**

**Owner:** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). D-5: A, copies under W-ST-W-, each naming its approved W-ST-* row (`copyOf`). Built by unit WF7.

### D-6. Optional, or the box's default

- **A. Optional, as on flood:** the lists sit under the text area; the student may ignore them (plan 019 OD4).
- **B. The default:** the lists come first and free text is "or write your own". Pushes students toward the frame.

**Best guess: A.** It is how the old box and flood's box both work, and the owner's design keeps free text first.

**Owner:** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). D-6: A, optional, under the text box, as on flood. Built by unit WF7.

### D-7. A free-text card with no starter

- **A. Hazbot as today:** row 5 asks after any fair run; no wish to test; no reasoning notes from it.
- **B. Treat a free-text card as unreadable and stop row 5** unless the card cites the run (WE-5). This would quiet
  Hazbot for most students, who write freely.

**Best guess: A.**

**Owner:** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). D-7: A, a free-text card leaves Hazbot as WF5 left it. Built by unit WF7.

### D-8. The switch

- **A. Read the frame under `cards=1`** (already wildfire's default). No record before the build holds a wildfire card
  with a starter, so with the switch on, every existing record reads exactly as now.
- **B. Its own switch** (for example `cardframe=1`), added to wildfire's profile only when the owner says so.

**Best guess: A**, with a test that every engine fixture and WF5's scenarios read byte-identically.

**Owner:** The owner, 2026-12-11, verbatim: "build it" (plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"). D-8: A, read under `cards=1`, with the identity check (apps/activity/src/engine/wf7.test.ts). Built by unit WF7.

## 7. Rejected, and why

- **Bring back the old box's frame beside the cards.** The owner kept the cards in place of the old box ("1) keep"),
  and two boxes for one act was rejected in `docs/completion/020-WF3.md`.
- **Have the box write the old `frame` field on cards** instead of reading `starter`. It would change what is written
  (the common box writes `frame: null` by contract, `features/words-box.ts`), and flood's starter ids are not frame
  ids. Reading `starter` on wildfire, whose starter ids ARE the frame ids, needs no record change.
- **Use the cited run instead of a frame** (WE-4 option C). WE-5 is built and already counts an attached run as a
  return; it does not tell Hazbot what the idea is about before any run is attached, so it cannot keep row 5 quiet for
  a slope idea after wind runs, and it gives no wish to test.
- **Teach reporting to read a card's starter as a framed idea.** Reporting's descriptors were approved as they are
  (plan 020 RS3); a change there is its own question, not part of this build.

## 8. What the build would cost, and what it would move

**Files (one unit, medium):**
1. Words: `scripts/pedagogy-scaffold-wording.mjs` (a `starters` list in the wildfire table: check, output, wiring, ~40
   lines) and its test; the generated `packages/contracts/src/statements/scaffold-wording-wildfire-starters.ts` and its
   export; `apps/activity/src/curricula/wildfire-830/index.ts` (a `starters` member, prefix `W-ST-W-`); and
   `apps/activity/src/features/wildfire-claims.ts` (the starter offer and the vocabulary in place of `null`). Small.
2. Engine, behind the switch (D-8): `engine/state/cards.ts` (a card's frame from its current version's starter; per
   fair run, whether it bears on any standing card), `engine/policy/causal.ts` row 5 and its why-not,
   `engine/facts/statements.ts` (the wish to test), `engine/state/reasoning.ts` (the notes), and the contract type
   `CardReadingState` in `packages/contracts/src/engine.ts`. Medium.
3. Tests: a new engine test pinning the four rows of section 5's scenario on and off, plus WF5's "every fixture reads
   identically" check; the words box tests for wildfire's starter; one e2e spec. If D-3 is B or C, the adapter's lists
   change and the tests that pin them get named edits.

**The replay pin (`63b903c0bc9c6e8f52d9b4518267c2f6a187923a`) cannot move.** Measured in WF6: the 11 replayed wildfire
records hold no card id and no starter; 9 old framed sentences sit in 7 engine fixtures (box "think", no card id), and
the change reads only card versions with a starter, so they read the same. The replay's wildfire reader
(`apps/activity/src/sims/wildfire-model/reporting/extractor.ts`) reads those framed sentences for reporting, but imports
no engine code that the build changes. **H2** is flood's and is not touched.

**What must not change without the owner:** the approved words of every row and of `W-ST-*`; row 7; the matrix's
intent (row 5 hands judgment back and never judges); free text always allowed.
