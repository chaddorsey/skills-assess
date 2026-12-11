# Plan 020 — the central question, the notebook, richer run cards, faster flood runs (DRAFT, for the owner)

Status: **DRAFT**, written 2026-12-08 by the orchestrator (Claude Opus 5.5) from the owner's request below. Nothing
here is approved or built. Every "best guess" is open until the owner answers it; units start only after the owner's
answers are recorded in this file. Branch `flood-engine`, worktree `/Users/chaddorsey/.hazbot-worktrees/engine`.

## The owner's request (2026-12-08, verbatim)

> OK -- there's a lot to make sense of here; we've built a lot of things. Now I'm going through the various elements
> and will be talking through what I experience and what I'd like to experience. Let's take stock of my thoughts and
> brainstorm together a bit and then plan for how we can leverage what we've built to revise things somewhat.
>
> First of all, the open exploration is our key target, but we're going to start by working through the activity
> pages. The goal with the activity pages is to help nudge the learner toward the general goal of each section without
> driving them directly toward it. This may involve thinking about how to frame each page, and also how to introduce
> the affordances of each page or activity in a manner slightly different than we are right now. Let's start by
> creating a new affordance -- the central question. We want to be able to hold a driving question front and center at
> any given time. For activities, this will often be a question that the activity page itself poses. In open
> exploration, the user will likely pose it. When the activity provides the question (or also when the user creates
> it), there will be claims posed underneath the question. The question should stay at the top center of the screen.
> The claims will be worked through in a "notebook" that will be at the left side of the screen, effectively the
> drawer we have now, but with a lined notebook background to indicate that it's a working space. We'll use a
> handwriting-like font in the notebook area to indicate that we're working through ideas, and the runs will appear as
> icons on stylized Post-It note cards with curled corners and slight drop shadows.
>
> When it's shown as a sidebar, the notebook will have a tab for claims (the current interface for now) and a tab for
> run post-it notes. The notebook will be expandable from the right to appear as a drawer extending across the screen.
> When it appears as a full-width extension, the runs tab will have sorting and filtering affordances so the user can
> examine the runs for patterns.
>
> As the user works out claims and supports them with evidence, they can "attach" them to the question. Only claims
> with at least one piece of evidence can be attached to the question.
>
> We also want to modify run cards so they show a split-screen card with the main graph for each run next to an image
> of the map at the flood peak. When the user clicks on a run card to highlight it and display the replay button,
> mousing over the expanded card and moving left and right should flip through the other graphs for that card. Graph
> thumbnails should all be shown with their full y axis visible so they are comparable to each other across cards.
>
> Also, the runs in flood are very slow. Can we double the speed of the simulation runs overall?
>
> That's a starting set for working through more. Can we plan how to approach these pieces while I explore further for
> broader interface and engine thinking?

## What already exists to build on (read from the code, 2026-12-08)

| Need | What exists | Where |
|---|---|---|
| A left working column | flood's and the Lab's left column (`.surface-left`): the words box ("What I think", starters, run choice, Save, the collapsed attach control) and the saved-runs shelf | `features/flood-words.ts`, `features/words-box.ts`, `features/saved-runs.ts`, `index.html` |
| Run cards | the saved-runs shelf: a card per saved run or paused moment, a picture captured at the run's end or pause (`bridge/capture.ts`), its settings, notes, a replay viewer | `features/saved-runs.ts`, `features/replay*.ts`, plan 005 V2, plan 018 RR1 |
| Claims with evidence | statement cards (agree / disagree / wonder, citing runs), the words box's ideas with attachments; the linked-piece descriptor counts an idea with attached evidence | `features/statement.ts`, `flood-statement.ts`, `attach-control.ts`, `packages/reporting/src/linked.ts` |
| Page framing | the opening (`opening=modal|beside`), page tours (`tour=1`), Next page, glosses, resources | plan 019 |
| A question per page | not as an affordance. The curriculum's text has the module's guiding question ("How might river flood risks and impacts change over the next 100 years?", `docs/pedagogy/flooding-model/PAGES.md` line 111) and per-page prompts | PAGES.md |
| Run speed | flood advances in fixed steps per animation frame: `speedMult` 2 x `timeStep` 5 = 0.5 simulated hours a frame; the state per tick is deterministic and independent of wall-clock | `docs/sims/flooding-model/INVENTORY.md` lines 96, 369–373 |

## The pieces, with a design sketch, options and best guesses

### A. The central question (new common affordance)

- **What it is.** One driving question, shown top centre at all times, above the simulation. On an activity page the
  page poses it; on the open page the student writes it (or picks one). Claims sit "underneath" it: the claims the
  student is working on, and the ones attached to it (piece C).
- **Common, not flood-only.** A curriculum member (`question`) read by a common feature, so wildfire and the Lab get it
  by data (the owner's standing direction: features common across simulations through a generalized API).
- **Words.** Each page's question is student-facing wording, so it is drafted on a review sheet for the owner's
  approval (as statements were). Sources: the page's own text in PAGES.md and the module's guiding question.
- **Nudging, not driving.** The question names the goal of the page ("What makes a flood bigger?") without naming the
  answer or the procedure. The page's claims are offered under it as ideas to test, not as tasks.
- Questions for the owner:
  - Q-A1: one question per page, or one per activity (shared by its pages) with the module's guiding question above?
    *Best guess:* one per activity, with the page able to override; the module question as a small line above.
  - Q-A2: on activity pages, may the student edit or replace the page's question? *Best guess:* no on activity pages
    (they may add their own sub-question in the notebook); yes on the open page.
  - Q-A3: which claims appear under the question at the start: all of the page's statements, a few, or none until
    the student meets them? *Best guess:* none at the start; a claim appears under the question when the student
    first takes a stance on it or writes an idea, so the page does not hand over the answers' candidates up front.

### B. The notebook (restyle and extend the left column)

- **Sidebar form.** The left column becomes a notebook: lined-paper background, a handwriting-like font, two tabs:
  **Claims** (today's words box and statement work) and **Runs** (saved runs as Post-it notes: curled corner, soft
  shadow, slight rotation). Nothing it does today is removed.
- **Expanded form.** A control on the notebook's right edge pulls it out as a drawer across the screen (the
  simulation stays mounted behind it, so a run is not lost). In the Runs tab, expanded: sort (by when run, any
  setting, peak flood area, days flooded) and filter (by setting values, by map, saved runs vs. moments, attached or
  not), so a student can line up runs and look for patterns.
- **The font.** It must be bundled (no network at run time) and openly licensed (OFL). Candidates: Patrick Hand,
  Kalam, Gochi Hand. Getting the file is a download, which needs the owner's approval. Legibility for grades 6–8:
  *best guess* handwriting font for headings, labels and the student's own writing, and a plain font for approved
  statement words and long text, so reading load does not rise.
- Questions for the owner:
  - Q-B1: approve downloading one OFL handwriting font (named above) into the repo?
  - Q-B2: handwriting for everything in the notebook, or headings and the student's writing only (best guess)?
  - Q-B3: wildfire's thinking box column: become a notebook too (best guess: yes, same component), or flood first?

### C. Attaching claims to the question

- A claim can be attached to the question only when it has at least one piece of evidence: a statement answered with
  a cited run, or an idea with an attached run. The control is disabled otherwise, with a short reason.
- Attached claims show under the question (top centre, compact) and in the Claims tab.
- **Record.** New entry kinds (`question-set`, `claim-attached`, `claim-detached`), so the record keeps what was
  attached, when, and with which evidence. The replay's fixtures have none, so replay is unchanged; a reporting
  descriptor for "attached a supported claim to the question" can follow later (needs the owner, plan 010 K3).
- Question for the owner: Q-C1, can a student detach a claim, or attach a claim against the question ("this claim
  is false")? *Best guess:* detach yes; the claim keeps its own stance (agree/disagree), so a refuted claim can be
  attached as evidence of what does not happen.

### D. Run cards: graph beside the map at the peak; flip through graphs

- **Card face (split).** Left: the run's main graph (flood area over time). Right: the map at the moment of peak
  flood area. Settings as small chips under it.
- **Selected card.** Clicking highlights it and shows Replay. Moving the pointer left and right across the expanded
  card flips through that run's other graphs (gauge 1, 2, 3 where the page has gauges), with a dot indicator; keyboard
  arrows do the same.
- **Comparable axes.** Every thumbnail of the same graph uses one fixed y range for the whole page (the model's own
  maxima, not each run's), so cards compare at a glance.
- **How the peak map is got.** Two options:
  - (a) capture the map canvas while the run plays, each time flood area reaches a new maximum (keep the last), as a
    small image; cheap to show, costs a capture during runs, works only for runs played in this page load;
  - (b) render it on demand by replaying the run to the peak tick off screen (the replay is exact per tick;
    INVENTORY 369–373); costs time per card, works for any run in the record.
  - *Best guess:* (a) for live runs, (b) as the fallback for older runs.
- **Graph data.** The flood-area and gauge series per run come from the record's facts (the flood facts fold) or
  from the replay; no new logging is needed if the facts already hold them (to be measured in the unit).
- Question for the owner: Q-D1, the same card in the Runs tab and in the statement card's run picker, or the rich card
  only in the notebook? *Best guess:* rich card in the notebook; the picker keeps its compact line.

### E. Faster flood runs

- Today a frame advances 0.5 simulated hours. Two ways to double it:
  - (a) set `speedMult` 4 through the simulation's own configuration (one frame = 1 simulated hour). If the
    simulation is held back by drawing, this doubles speed; if it is held back by the physics, the frame rate drops
    and the gain is smaller.
  - (b) the host drives extra `sim.tick()` calls per frame.
- Both keep the physics identical per tick. Things that read time per frame could change: pause precision (half an
  hour to an hour), the time slider, "paused past the peak", the facts readers, the record's event times, and the
  browser specs' waits (they would get shorter).
- The unit **measures first** (simulated hours per wall-clock second today, and with each option, on the demo
  machine), then builds the cheaper option that reaches 2x, and lists every time-reading place it checked.
- The past student data (H2) and the replay read recorded records, not live runs, so neither should move; both are
  measured.
- Question for the owner: Q-E1, flood only, or every simulation (wildfire, the Lab)? *Best guess:* flood now; the
  Lab next if it feels slow; wildfire left as is.

### F. Framing pages and introducing affordances differently

- The question (A) becomes the page's frame. The opening and page tours then introduce affordances *in service of
  the question* ("to find out, you can change the rain…") rather than as a feature list.
- This needs the owner's experience notes from the walk-through now under way; it is listed so the units above
  leave room for it, and is not planned in detail yet.

## Units (proposed order; each in its own worktree, gates as in plan 019)

1. **S1 — speed.** Measure, choose (a) or (b), build behind no switch if exact, else behind `speed=2`. Gates: replay
   and H2 unchanged; flood browser specs pass.
2. **N1 — notebook shell.** Lined background, tabs (Claims / Runs), the expand drawer; today's contents moved in,
   unchanged in behaviour. Font per Q-B1/Q-B2. Behind `notebook=1` until the owner approves it as the default.
3. **R1 — run cards.** Split face, peak map (capture plus replay fallback), fixed axes, flip through graphs.
4. **N2 — the expanded Runs tab.** Sort and filter.
5. **Q1 — the central question.** Curriculum member, display, review sheet of drafted questions (PROPOSED until
   approved), open-page authoring.
6. **Q2 — attaching claims.** The evidence rule, the record entries, the display under the question.
7. **F1 — framing pass.** After the owner's walk-through notes.

S1 can start at once. N1 and R1 can run in parallel. Q1 needs the owner's answers to Q-A1 to Q-A3 and the drafted
questions approved before it shows a question to a student.

## Boundaries — do not

- Change approved wording; every new student-facing word is drafted for approval.
- Download a font or anything else without the owner's approval.
- Move replay or H2 without the owner.
- Remove what the left column does today; the notebook re-homes it.
- Show levels or ratings to a student (plan 010).

## Bail-outs (bail out and report — do not decide)

- The speed change alters any recorded value replay or H2 reads.
- A fixed graph axis needs a value no source gives (the model's maxima not readable).
- The peak map cannot be captured without slowing a run visibly.

## Owner's answers (2026-12-08, verbatim)

> 1) Yes, one per activity -- pages may generate sub-claims (or may not be relevant at times, depending on the
> situation); 2) Agreed, no for now, but can add sub-questions as well as claims, and can optionally attach claims to
> sub-questions if they exist; 3) Claims are the student's to adopt and support with evidence -- only claims the
> student attaches will show under the question; 4) Yes, and yes for those uses; 5) Flood for now; 6) Yes -- same
> component.
>
> Start speed work and then the rest. I'll keep exploring and taking notes.

Read by the orchestrator as (these supersede the best guesses above where they differ):
- **Q-A1:** one question per ACTIVITY (flood has five: Go with the Flow, Here Comes the Flood, Permeability Problems,
  Flood Hazards, Future Floods). A page does not override it; a page may generate sub-claims, or none, as the
  situation needs.
- **Q-A2:** students cannot edit the activity's question for now. They can add **sub-questions** and **claims** in the
  notebook, and may optionally attach a claim to a sub-question when one exists (as well as to the main question).
- **Q-A3:** claims are the student's to adopt and support. **Only claims the student attaches show under the
  question.** Nothing is pre-filled under it.
- **Q-B1, Q-B2:** download one OFL handwriting font into the repo (approved); use it for headings, labels and the
  student's own writing only; approved wording and long text stay in the plain font.
- **Q-E1:** speed: flood only, for now.
- **Q-B3:** wildfire's thinking box becomes the notebook too, the same component (after flood).
- **Order:** S1 (speed) first, then the rest. The orchestrator runs S1, N1 (notebook shell) and the drafting of the
  five activity questions (a review sheet only) in parallel worktrees; R1 (run cards) follows N1 because both change
  the left column. Merges wait for the owner's go-ahead, since each reloads the demo server.

## Owner's request: context before each activity (2026-12-08, verbatim)

> Let's also check the inventory -- what additional context might students need for each activity that we're not
> providing yet? This is context that goes beyond (and would be presented before) the tour of new affordances. It
> would likely be in the same modal as the initial video and captions, but might take the form of pictures and words
> or a brief set of slides the user clicks through that sets the stage / context for the activity.

How the orchestrator reads it: unit CX0 does a gap analysis and drafts, per activity, a short set of context slides
(pictures and words) shown before the affordance tour, in the opening modal. It is a review sheet only. Every word on
it is a draft for the owner's approval. Pictures are named by source; the module's own pictures stay internal-testing
only and are never committed, under the standing rule.

## Owner's direction on posing claims and "Prove me wrong" (2026-12-08, verbatim)

> We should continue to push cards -- providing a list of claims to sort through becomes either overwhelming or an
> invitation to cherry-pick. Ideally we will encourage the student to begin to make claims themselves in ways that
> obviate the pushes increasingly. The claims the student makes and supports should focus on the current relevant
> question (which may span multiple pages, but changes per activity for sure). Past claims should be available in a
> collapsed expandable section (or a different tab if needed). The student should not see which claims are
> misconceptions -- they should be engaged in both proving and disproving claims.
>
> We should also be in the practice of identifying counterclaims that can be posed at a point where the student has
> sufficient evidence or experience to point to or generate evidence to disprove them. We want to start by posing
> these in a separate card at the bottom right of the screen that we will eventually turn into a family-supported
> feature. These counterable claims should be headed with "Prove me wrong:" and have an open-response and
> evidence-attachment affordance pair.

How the orchestrator reads it:
- **No claim bank.** Pushed cards stay; the earlier idea of a claim bank to sort through is REJECTED (the owner:
  overwhelming, or an invitation to cherry-pick).
- **Fade the pushes.** Later work should let the student's own claims make pushes unnecessary. One route: a claim
  the student writes with the sentence starter names a variable and a direction, so it can be matched to a claim on
  the map without a model, and the push for that claim is suppressed.
- **Claims follow the activity's question.** The notebook's current claims are the current activity's. Claims from
  past activities sit in a collapsed section, or a separate tab if needed (NB and Q2 units).
- **Misconceptions are never labelled to the student.** Students prove and disprove claims alike.
- **New unit PW1, "Prove me wrong".**
  - Counterclaims are posed in a separate card at the bottom right, headed with the owner's words "Prove me wrong:".
  - The card pairs an open response with evidence attachment.
  - A counterclaim is posed when the student has enough evidence or experience to point to, or to generate, evidence
    against it.
  - It is later to become a family feature.

## Owner's direction on card motion and placement (2026-12-08, verbatim)

> Prove me wrong cards should show up with a slight pulsing effect that degrades after about 7 seconds. Claim cards in
> general should show up to the right of the notebook at upper-right of the screen (they may appear above the
> simulation) and should appear with animated sparkle adornments, initially several in number and then fading to
> alternating pulse-sparkles that continue until the card is taken up or dismissed.

How the orchestrator reads it:
- **"Prove me wrong" (PW1):** the card arrives with a slight pulse that fades away over about 7 s.
- **Claim cards in general** (the pushed statement card, revisit and suggest; new unit CC1):
  - **Placement:** the card appears to the right of the notebook, in the upper right of the screen, and may overlay the
    simulation. It must not cover the central question at top centre.
  - **Arrival:** several animated sparkles at first. These then fade to a few sparkles that pulse in turn, and keep
    going until the student takes up or dismisses the card.
  - **Reduced motion:** honour the reduced-motion setting with a static marker. This is a best guess.
- **Order:** CC1 follows NB1, because both move the card out of or within the left column.
- **Open reading:** "to the right of the notebook" and "upper-right of the screen" could mean two different places.
  The best guess is the upper right of the screen, beside the notebook when it is wide. The owner is asked to confirm.

**The owner's answer on placement (2026-12-08, verbatim):** "b -- the notebook stays where it is; the cards appear to the right of the notebook sidebar, at the top of that space but under the main question, yes."

So in CC1 the claim cards sit just right of the notebook sidebar, at the top of that space (the top-left of the simulation area), beneath the central question. The notebook does not move.

Owner, 2026-12-08, verbatim: "and merge yes" (merge CQ1 and CX1).

## Path audit (unit PA0): the owner's go-ahead (2026-12-08, verbatim)

> Go

This answers the orchestrator's proposal, which followed the owner's report on a3p4: "I've run a number of things but don't see much interaction or posed suggestions … There are a lot of settings and options -- we need to start moving through, weeding out, and finding paths."

PA0 produces a report and no code. For each flood page and each wildfire page it covers:
- the intended path;
- an automated play-through as a fresh student and as a continuing student;
- what fires on that path, and what is held back and why;
- dead spots, gaps against the page's central question, and noise.

It also inventories every switch, sorted into product, testing and retire, and lists the drafts still waiting on the owner.

**Owner, 2026-12-08, verbatim (added to PA0's scope):** "It may be that activities don't need all their pages -- in the review, look for places where pages might be combined and mechanisms we could leverage to allow that if such opportunities exist. (If not, say so.)"

## Owner's answers on the path audit's fixes (2026-12-08, verbatim)

> one card per run yes. Turn on the past/present for 2. Add a Present for 3. Let page claims go before repeats for 4.
> And do 5's suggestions. Also agree on the combines and keep separates.

These answer the preliminary PA0 fixes (branch `pa0`, `docs/completion/020-PA0-path-audit-table.md`). The orchestrator
reads them as follows:

- **Fix 1 (budget).** D4 becomes one card per RUN, no longer one per page visit. The two-moves rule and the quiet gap
  still apply within each run.
- **Fix 2 (a3p4).** Turn on the Past/Present time-period buttons, so the page can make the past-map comparison for
  ST-F-014 and ST-F-015.
- **Fix 3 (a5p4).** Add a Present button beside Future.
- **Fix 4 (priority).** The page's own claims go before repeated claims from other pages, e.g. ST-F-042 on a2p1 and
  a5p2.
- **Fix 5 (switches).**
  - Put `question=1` in flood's profile.
  - Fold `facts` and `tiers` into `situations`, so they are implied.
  - Retire `signs` and `certainty`.
- **Combines.**
  - Combine a4p5 with a4p7, and a5p4 with a5p5.
  - Keep a2p1/a2p6, a1p7 and a3p4 separate.
  - a5p2 + a5p4 was a conditional combine. Fix 3 instead gives a5p4 a Present button, so the best guess is that a5p2
    stays separate. The owner is asked to confirm.
- **Units.**
  - PA1: budget and priority, in the engine.
  - PA2: the page shapes for a3p4 and a5p4, and the switch cleanup.
  - PA3: the combines, after PA2.
- **Pins.** Replay and H2 are measured. A moved pin is reported with its diff for the owner. Nothing is re-pinned
  without the owner.

## Owner: a saved claim becomes a card (2026-12-08, verbatim)

> Will the fixes running now address the fact that a claim made currently just sits on the page? When saved, it should
> become a card and make way for a new claim to be created.

The orchestrator's answer: none of the running units does this. NB1 re-homes the words box without changing its
behaviour. Today the box holds ONE idea per page as a chain of versions; a `thinking` entry has no claim id. This
becomes unit CL1, "claims as cards", built on NB1 and folded together with Q2 (attaching claims to the question):

- **Save makes a card.** Saving turns the text into a claim card in the notebook's Claims tab, under the current
  activity, and the box clears for a new claim.
- **Editing a card is a new version of that claim.**
- **The card carries:** its text in the handwriting font; its evidence (runs attached, including the "run that shows
  it" slot); and attach to the question or a sub-question, allowed only with at least one piece of evidence.
- **Record.** `thinking` entries gain an optional `claim` id (`claim-<n>`). An entry without one reads as the page's
  single claim, as today, so replay and H2 are unchanged.
- **Claims from past activities** go in a collapsed section, per the owner's earlier ruling.

**Owner, 2026-12-08, verbatim (CL1):** "Yes -- edit in place. And I should be able to say "Still investigating" on a claim I don't have a run for yet and have it turn into an "I think" statement -- claims should be "I claim" statements. When I'm investigating something, it should be pinned at the top as an I think statement--literally with a visible pin as if on a cork board, and tilted at a slight angle to indicate that it's in process."

How the orchestrator reads it for CL1:

- **Editing.** A claim card is edited in place. Each edit adds a new version of the same claim.
- **"I claim" and "I think".** A student's statement takes one of two forms.
  - **"I claim …"** is a claim. It is the form that can carry evidence and be attached to the question or a
    sub-question.
  - **"Still investigating"** is a control on a statement that has no run yet. Using it turns the statement into an
    **"I think …"** statement.
- **Where "I think" sits.** It is pinned at the TOP of the Claims tab, with a visible pin, as if on a cork board, and
  tilted slightly to show it is in process. Best guess: it becomes "I claim" when the student attaches a run to it
  and chooses to claim it, and the "I think" history is kept as earlier versions.
- **Approved words.** "Still investigating", "I think" and "I claim" are the owner's own words, so they are APPROVED.
- **Record.** The stance form (think or claim) is added to the claim's version entry as an optional field. Records
  without it read as today's.

**Owner, 2026-12-08, verbatim (CL1):** "There should be a Make this a Claim button as soon as evidence is attached, so it's a conscious act."

For CL1:
- An "I think" statement becomes a claim only through a **"Make this a Claim"** button. That button appears as soon as evidence is attached.
- Attaching evidence alone never converts the statement.
- "Make this a Claim" is the owner's own wording, so it is APPROVED.

**S1 paused (2026-12-08).** The owner, verbatim: "What if we pause the double run speed to give the others a chance to clear?"

The orchestrator stopped the S1 agent. Its uncommitted work, 12 files, is left as it stands in worktree `s1`.

At the stop, S1 had measured replay as matching the pin and was about to run H2 into `s1-root`. That last line of its output is unreviewed.

To resume, continue the S1 agent with a message, or start a new S1 from the worktree's state.

**Owner, 2026-12-08, verbatim (NB1 words and merge):** "go with my claims and runs and the draft for the other two and merge now"

Approved wording:
- **Tabs:** "My claims" and "My runs".
- **Wide-view controls:** "Open the notebook wide" and "Put the notebook back at the side".

NB1 merges once its tests reflect the approval.

## Owner's answers after PA1, PA2 and PA0 (2026-12-08, verbatim)

> 1) yes; 2) agree; 3) yes -- per run and four. And approve the second H2 repin.
>
> Others:
> 1) agree; 2) Can be off, actually; 3) fix as small after flood; 4) check; 5) if they are truly such in the original,
> leave it; 6) agree -- only on open page.

How the orchestrator reads it:
- **H2 re-pin (conditional).** APPROVED on the merged tree, if every difference from `ac95fd06…` traces to two
  sources: (a) PA1's per-run budget and its rule that the page's own claims go first; (b) PA2's new partly-revealed
  claims from the time-period buttons. "approve the second H2 repin" covers PA2's change. Any difference from another
  cause is a bail-out to the owner.
- **Revisit spacing.** A claim is not revisited until at least one other run has followed the student's answer.
- **Budget.** One card per run, and at most **4 moves per page visit** in all.
- **Evidence picker.** It offers the paused or cut run that raised the card, labelled unfinished.
- **`drafts=1`.** Comes OUT of every defaults profile. The owner adds it to the URL to see drafts.
- **Wildfire.** a2p4's silence, a2p5's row 2 and the untraced ST-W-012: a small unit after flood.
- **ST-F-015.** Its "same" holds are checked across pages.
- **Future pages' `rainStrength`.** Check the original module. If the values truly are so there, leave them.
- **`open-statements`.** Read only on the open page, so there is no refusal on curriculum pages.
- **Where each goes.**
  - PA1 takes the spacing and the 4-per-visit cap.
  - PA2 takes `drafts` and `open-statements` (switches).
  - A new unit PA4 takes the evidence picker, ST-F-015 and the `rainStrength` check.
  - A difference in H2 from PA4 is outside the condition above, so it goes back to the owner.

## Owner's answers on PA4 and PW1 (2026-12-08, verbatim)

> 1) yes; 2) agree - count and unfinished; 3) number every started; 4) proceed.
>
> also
> 1) accept; 2) approve all; 3) fine; 4) keep

The first set answers the PA4 questions:
1. **ST-F-015.** Its cross-page "same" check is accepted. It joins the H2 re-pin condition as source (c), alongside
   PA1's budget and PA2's part entries.
2. **Paused or cut runs as evidence.** An answer citing a paused or cut run (`runPoint`) COUNTS as cited-run evidence
   in reporting, and is marked unfinished.
3. **Run numbers.** Every started run gets its own number, so a cut run keeps its number.
4. **Long run labels.** The long run labels in the narrow picker are restyled ("proceed").

The second set answers the PW1 questions:
1. **The heading's wording rule.** The narrow design-rule-4 exception for the owner's heading "Prove me wrong:" is
   accepted.
2. **Reused strings and "Your evidence".** The reused approved strings in their new places are confirmed, and the
   draft "Your evidence" is approved.
3. **Corner overlap.** The 300 px card covering the simulation's corner is fine.
4. **Rules.** The rules as built are kept: always a disagree; Save needs a run; Close collapses; once per student;
   never during an open run.

**Owner, 2026-12-08, verbatim (standing permission):** "merge each as it finishes"

From now on, each unit is merged into `flood-engine` as soon as it is green and merges cleanly. No separate go-ahead is needed, even though a merge reloads the demo server. The pins rule stands: replay and H2 must match their pins, or the change must fall inside the owner's re-pin condition.

**Owner, 2026-12-08, verbatim:** "wait on speed -- the rest can continue; use your best guesses to proceed."

S1 (speed) stays paused. All other planned units go ahead on best guesses:
- **RN1, now:** run cards and the wide Runs tab's sort and filter, together, since both are in the Runs tab.
- **WF1, now:** the wildfire fixes.
- **CC1:** card placement and sparkles, after CL1.
- **PA3:** page combines, after PA1 and PA2 merge.
- **F1:** the framing pass, which waits for the owner's notes.

**Best guess (orchestrator, 2026-12-09, under the owner's "use your best guesses to proceed"), PA1 × PW1.**

The case: a run's card (R-card) would go to a claim that is counterable on the page, and a "Prove me wrong" for that claim is due.

The rule: the counterclaim TAKES THE PLACE of the plain card, in the way a triad takes an R-card's place. PA1's option (a).

Rejected:
- (b) Changing the spec so the card goes to another claim. It hides the interaction instead of resolving it.
- (c) Leaving it, so that counterclaims come only when a run's card is spent elsewhere. Under the per-run budget that would mostly suppress "Prove me wrong".

The owner may overrule this.

## H2 re-pinned on the merged tree (2026-12-09)

**New pin.** H2 moves from `ac95fd063faefaf04e6456dfffd4b0aea37753b7` to **`2e0a44345d75a0e30c66e09d50363f484d166b5e`**. The pin is measured on flood-engine `b72e69e` into `final-root`, and it is byte-equal to PA1's own measurement in `pa1-out`.

The owner's conditional approval covers it ("approve the second H2 repin"; ST-F-015 added by "1) yes"). Each difference was traced by the unit that caused it, with decomposition runs:
- **(a) PA1:** the per-run budget, revisit spacing, the 4-move visit cap and own-first priority. Each part was measured separately; PA1's option (a) by itself moves nothing.
- **(b) PA2:** the two new part entries, ST-F-028 on a3p4 and ST-F-031 on a5p4. Restoring `claim-map.ts` alone gives the old value.
- **(c) PA4:** the ST-F-015 same-holds check. With the picker change alone, H2 does not move.

Every other unit merged since measured H2 equal to its base: CQ1, NB1, CX1, PW1, RN1, WF1 and CL1.

**Replay** is unchanged at `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`.

**Owner, 2026-12-09, verbatim:** "I approve 1-3 so you can continue."

This approves the following, as listed in the orchestrator's message of 2026-12-09:
1. **CL1 words.** The 16 W-CL drafts are approved. "The run that shows it" and "No run chosen yet" are confirmed for the card's edit form. New statements start as "I claim". A claim that loses all its evidence is detached from the question automatically.
2. **RN1 words.** The 37 W-NB-rc drafts are approved, and the simulation's own gauge axes are kept.
3. **The open page's question band.** W-CQ-change "Change question" is approved, and the place of W-CQ-save "Save" next to the question field is confirmed.

## Waves for 2026-12-09 (the owner, verbatim: "We can put the open exploration design in this phase, yes." / "Proceed with these waves.")

**Wave 1**, in parallel:
- **OX1:** open exploration design.
- **FD1:** fade the pushed cards as the student makes matching claims.
- **CG1:** drafts that fill the content gaps (claim records and reveal rules).
- **RP1:** reporting proposals for the new evidence.
- **WF2:** wildfire follow-ups.
- **CX2:** apply the owner's slide review notes.
- **CC1:** resumed (card placement and sparkles).

**Wave 2**, after the owner's answers:
- build the approved records and descriptors;
- PA3, page combines;
- F1, framing drafts;
- the open exploration build.

**Wave 3:** one consolidated browser pass, then merge to main and update the handoff.

**Rules for every unit:**
- Unit and jsdom tests are the gate while building.
- Browser specs run once, at the end, and only the ones the unit touched.
- No more than 2 units use the browser queue at the same time.

**Owner, 2026-12-09, verbatim:** "Yes -- put anything you need my review or comment on into a single HTML page so I can ensure you don't get hung up waiting for me."

**Standing practice from here on.**
- Every open decision goes on one review page, https://claude.ai/artifact/CSfosFWixx7WLhLvFsztwh (scratchpad `review/index.html`), with the best guess pre-selected.
- Work proceeds on the best guess. The owner's later answers win, and any unit built on a guess the owner changes is revised.
- Two units start now on best guesses:
  - **OX2**, the question in force (OX-D3 a);
  - **CG2**, entering the claim-gap records CG-01, 02, 04 and 11/12, plus CG-F1, under the best guess of CG-H2: H2 is re-pinned once if every difference traces to those records.

**Owner's decisions review, 2026-12-09.** Verbatim, recorded in plan 021's last section: every CG item and every "other" item takes its best guess.
- CG-01, 02, 04, 11/12 and F1 are entered by CG2, with H2 re-pinned on the merged tree if every difference traces to those records.
- CX-on: `context=1` goes into flood's profile.
- SPEED stays paused.
- CX-open3 stands as applied.

## H2 re-pinned on the merged tree (2026-12-09, second)

H2 moves from `2e0a44345d75a0e30c66e09d50363f484d166b5e` to **`646a7c5f983f7121fccd4192191aeafa0ca887f2`**, measured into `final-root` on flood-engine after the CG2 merge and the fade-table fix.

**Why the re-pin is covered.** The owner's decisions review answered CG-H2 at its best guess: "Enter all approved records in one unit; re-pin H2 if every difference traces to those records". The new value is byte-equal to CG2's own measurement (`cg2-out`). CG2's decomposition (`docs/completion/020-CG2.md`, `020-CG2-data/`) traces all 115 differences to the five records:
- **CG-01 and CG-02:** 88 differences.
- **CG-04:** 6.
- **CG-11 and CG-12:** the rest.
- **CG-F1:** none.

**Other units merged since the last pin.** Each measured H2 equal to its base: FD1, WF2, CX2, OX2, OX3 and RP1.

**Replay** is unchanged at `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`.

**Open, the owner's call.** The E2 harness's hand-written `CLAIM_SEEN` table does not list the five new claims, so H2 counts stances on them as "no run here can show". Whether to add them is left to the owner.

## Owner's decisions review, round 2 (2026-12-09, verbatim)

> OK -- did the decisions review round 2 now. Decisions review: answers (untouched items = best guess)
> W-wf-D2: CHANGED to "Change" — NOTE: "These two runs differ in more than one way. What do you think changed the fire?"
>
> Proceed.

Every other item takes its best guess. How the orchestrator reads them:
- **Reporting (RP-1 to RP-12).** Each draft descriptor is rated as proposed. RP-6 is split into two descriptors, so that it rates only after a run or after evidence against. Unfinished runs keep the same weight as finished ones. **RP-12:** write rule set 3 now, in one unit, and re-pin replay if every difference traces to the approved descriptors. That unit is RS3.
- **Words.**
  - W-CQ-earlier "Earlier questions": approved.
  - The place of "On: <question>": confirmed.
  - Moving a claim to a new question stays detach-then-attach.
  - W-CX-a2p1-4-alt: approved.
  - The wildfire engine words: D1 and D3 approved as drafted. D2 approved with the owner's wording: "These two runs differ in more than one way. What do you think changed the fire?"
- **Fading.** Keep it as built, and put `fade=1` in flood's profile.
- **Unused picture.** Delete the "rain controls" picture.
- **Process.** RP1's review sheet is kept and merged. The owner settles the refusal-workaround question by accepting the file.
- **Units.** RS3 builds rule set 3. AP2 applies the words, the profile change and the picture deletion, and wires the wildfire D1–D3 rows (WF2's follow-up F1).

**Owner, 2026-12-09, verbatim:** "Yes, please." This approves starting two units now:
- **PA3**, the page combines (a4p5+a4p7, a5p4+a5p5), approved earlier as "agree on the combines and keep separates".
- **F1**, the framing pass: drafts for the owner's review.

## Replay re-pinned after RS3, under RP-12 (2026-12-09)

**Replay is re-pinned to `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`.** This uses the owner's round-2 condition for RP-12: "re-pin replay if every difference traces to the approved descriptors".
- **Measured** on flood-engine at `97c4e72` (RS3 merged): tsc 0; activity vitest 4242 passed, 23 skipped; replay `63b903c0…`. This equals RS3's own measurement on its branch.
- **RS3's decomposition** (`docs/completion/020-RS3.md`):
  - D1: the rows of the rule table gain the nine approved descriptors and nothing else.
  - D2: the rule-set label changes from `ct-rules@2` to `ct-rules@3`.
  - D3: no difference remains after D1 and D2.
- The previous pin was `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`.
- H2 is unchanged by RS3 at `646a7c5f…`.

## AP2 and PA3 merged; measured on the merged tree (2026-12-09)

AP2 (`ap2`) and PA3 (`pa3`) are merged into flood-engine. Both merges were clean. Measured on the merged tree:
- **Checks:** the seven pedagogy checks and `pedagogy-claims --check` all exit 0. tsc is 0 in all five packages.
- **vitest:**
  - activity 4253 passed, 23 skipped;
  - contracts 53, sim-host 206, stage 341 and reporting 183: all pass.
- **test:scripts:** 312 pass, 0 fail.
- **Replay:** `63b903c0…`, equal to the pin.
- **H2:** `3fd1b93b86407ea30d937dfc3a98ff34dbd2f6fd`, equal to PA3's own measurement in `pa3-root`.

**H2 is NOT re-pinned. It waits for the owner.**
- The pin stays `646a7c5f…`.
- PA3's decomposition is in `docs/completion/020-PA3.md`. Every one of the 1048 differences appears in the a4-alone or a5-alone combine run. 753 of them are the a4p7 and a5p4 keys merging into their survivors.
- The decision is on the decisions page, round 3, as item PA3-H2. Best guess: re-pin.
- The merge of flood-engine into `main` waits for that answer.

Named spec edit `c886b8b`: `pa2-pages.spec.ts` dismisses the context deck, which `context=1` (in flood's profile since CX2) opens on entry.

## Owner's decisions review, round 3 (2026-12-09, verbatim)

> Decisions review: answers (untouched items = best guess)
> G-2: CHANGED to "As captions on tour steps (reverses the wordless-tour rulings; only 4 pages)"
> W-FR-a2p1-frame: CHANGED to "b. 'Try different storms. What changes how big the flood gets?'" — NOTE: Combine: "Every storm is different. What changes how big the flood gets?"
> W-CQ-vars: CHANGED to "Change" — NOTE: "What will you do to investigate?"

Every other item takes its best guess. The round-3 items are on the decisions page (`review/index.html`, round 3). How the orchestrator reads them:

**Framing (F1 sheet, `docs/pedagogy/review/framing-flood-2026-12-09.md`)**
- **G-1 A.** The frame line goes on the question card.
- **G-2 B, the owner's change.** Affordance lines are captions on tour steps. This knowingly reverses plan 009 amendment 12 and plan 019 OD11 ("wordless only while a page's tour plays"; "no new words"), but only for approved `W-FR-*` caption rows, never free text.
  - Consequence the orchestrator reads: tours exist on a1p7, a2p6, a4p5 and a5p5 only, behind `tour=1`, which is not in flood's profile. Pages without a tour (a2p1, a3p4, a5p2) therefore get no affordance lines unless a later decision adds tours there.
  - The invitations (G-3 A) still carry the a3p4 and a5p5 "Past/Present" lines.
- **G-3 A.** A one-time caption beside the Maps tab, plus the line on the question card.
- **G-4 A.** Page cards gain the activity's question card.
- **Words.** Every W-FR draft is approved at its best guess, except a2p1's frame. The owner combined the two drafts into: "Every storm is different. What changes how big the flood gets?"
  - H-a4: both frames, a4p5's first.
  - W-FR-a5p2: as drafted.
  - The a5p5 lines: all four.
  - Open page: slide 2 changed to the "To explore your question, …" form, and the three lines added.

**Open page and cards**
- **W-CT words approved:** "Test this", "Put this idea in your own words", "The card said:", "Save", "Cancel".
- **W-CQ-bring-here approved:** "Bring here".
- **W-CQ-vars-prompt approved with the owner's text:** "What will you do to investigate?". The chips are approved.
- **OX3 keyword table:** approved as drafted.
- **OX4-assoc:** narrow "associated" to claims sharing a cause, or counterparts of claims the student holds.
- **OX4-fade:** the same rule as on activity pages.
- **OX4-point:** once per visit, as built.
- **CC1-dock:** keep as built.

**Page combines**
- **PA3-H2:** re-pin H2 to `3fd1b93b…`.
- **PA3-cap:** leave at 4.
- **PA3-perm:** leave it.
- **PA3-old:** keep (old records are read as their own page).
- **PA3-a5p2:** a5p2 stays separate (confirmed).

**Smaller items**
- **CG2:** keep as built.
- **CG-05:** leave ST-F-026 unreachable on those pages.
- **CLAIM_SEEN:** add the five claims. The orchestrator re-pins H2 if every difference traces to those five claims (the same condition the owner set for RP-12). Any other difference is a bail-out to the owner.
- **WF-a2p4:** draft a version about runs for the owner's approval.
- **SHELF:** raise the limit a little.
- **RS3-limits:** fix both as a small unit after this wave.

## H2 re-pinned to 3fd1b93b (2026-12-09)

**H2 is re-pinned to `3fd1b93b86407ea30d937dfc3a98ff34dbd2f6fd`** (owner, round 3, PA3-H2). It was measured on flood-engine at `5b667ff`, which equals PA3's measurement in `pa3-root`. The decomposition is in `docs/completion/020-PA3.md`. The previous pin was `646a7c5f…`.

## RS4 merged; H2 re-pinned to cdd032f3 under the owner's CLAIM_SEEN condition (2026-12-09)

**H2 is re-pinned to `cdd032f38a140ade9ff38dda8ef67aef774323b3`.** This uses the owner's round-3 condition for CLAIM_SEEN: re-pin if every difference traces to the five new entries.
- **Measured** on flood-engine after the RS4 merge, with change-my-mind (CM0) already merged.
- **Gates:** every gate passes. Activity vitest 4291 passed, 23 skipped. Stage 357. test:scripts 313 pass.
- **Replay** is unchanged at `63b903c0…`.
- **RS4's decomposition** (`docs/completion/020-RS4.md`, `020-RS4-data/`) added the five entries one at a time:

  | Entry | sha1 | Differences |
  |---|---|---|
  | ST-F-033 | `020da7cf` | 273 |
  | ST-F-017 | `a78623d4` | 34 |
  | ST-F-016 | `1f2b3eb8` | 30 |
  | ST-F-013 | `1eecf04a` | 263 |
  | ST-F-012 | `cdd032f3` | 25 |

  Each of the 412 differences from the pin appears at exactly one single-entry step.
- RS4's Part A (the RS3 limits) moved neither pin.
- The previous pin was `3fd1b93b…`.

## The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)

The orchestrator presented the six open items of `docs/pedagogy/review/flood-claim-gaps-2026-12-09.md` (CG-01, CG-02, CG-04, CG-11, CG-12, built by CG2 on best guesses; CG-05, not built) and five points on wildfire's notebook after 020-WF3, numbered:
1. wildfire's old thinking box (frame, "because", "maybe", "I still think this") is gone;
2. the words changed to flood's, and the claim-card words are in a new place;
3. the engine reads a page's cards as one standing claim;
4. older ideas do not become cards;
5. claims are grouped by activity.

The owner:

> approve the five claim-gaps items; leave CG-05 unreachable; Notebook: 1) keep; 2) confirm for now; 3) sounds like
> this should be revisited/revised; 4) keep; 5) keep.

**Earlier the same day**, on a list of four small items, the owner had said:

> 1-4 are okay -- let's leave the graph units as they are for now.

Those four were:
1. the risk-word picture's alt text;
2. the wildfire graph without numbers;
3. a stopped-early wildfire run showing only acres;
4. the disabled page link without a tooltip.

How the orchestrator reads this:
- **CG-01, CG-02, CG-04, CG-11, CG-12: approved as built** (`docs/completion/020-CG2.md`). The records for ST-F-033, 017, 016, 013 and 012 are no longer best guesses. Their "the owner has not answered" flags are replaced by this approval (unit CG3).
- **CG-05: ST-F-026 stays unreachable on a5p2.** No suggested third run. Closed.
- **Wildfire's notebook:**
  - 1: the old thinking box stays replaced by the claim cards.
  - 2: the words and their places on wildfire are confirmed "for now". The orchestrator reads "for now" as: in effect, and open to change later.
  - 4: older ideas do not become cards.
  - 5: claims are grouped by activity.
  - **3: to be revisited and revised.** How the wildfire engine reads claim cards (one standing claim per page; a form change counts as returning to the claim; a second statement counts as a revision) is NOT accepted as final. Unit WF4 studies it and proposes a revision for the owner. Nothing in the engine changes until the owner chooses.
- **The risk-word picture's alt text is approved:** `W-CX-risk-word-alt`, "The model's street map of Silver City and the towns beside the river. The weather box in the corner shows rain falling."
- **The wildfire graph stays without axis numbers** for now. A stopped-early run shows only acres. The disabled page link has no tooltip.

## The owner approves building WF4's recommended package (2026-12-11, verbatim)

The orchestrator presented WF4's six mismatches (`docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md`, WE-1 to WE-6) with a best guess for each, and asked: "Shall I build the recommended package (1, 2, 3, 5 and 6) on the best guesses above, or do you want to change any of them first?"

The owner: "Please do, yes."

**Approved to build, as the sheet's best guesses (unit WF5):**
- **WE-1.** Only a new version of a card that existed before the run counts as returning to it. A brand-new card does not.
- **WE-2a.** "Make this a Claim" counts as a return, and is not recorded as a revision.
- **WE-2b.** "Still investigating" stops the row 5 question, gets no affirmation, and does not quiet the page.
- **WE-3.** A revision means the same card with changed words, as the approved reporting descriptors define it. A new card is not a revision of another.
- **WE-5.** Attaching a run from this page to a card counts as returning to that card.
- **WE-6.** A page's rows read only cards first written on that page.

**Not in this unit:**
- **WE-4** (the sentence starter read as the frame) waits. It needs starter words approved.
- **Row 5's words on a2p4** ("Look at how each zone burned", on a page that compares runs): the orchestrator asked whether to draft a runs version, and the owner's "Please do, yes" answered the question about the package. Unit WF5 drafts a runs version as a DRAFT row only, shown to no student, for the owner to approve or decline.

**The switch.** The package is behind one switch. The owner asked for the reading to be "revisited/revised" and approved the build, so the orchestrator reads that as: the revised reading becomes wildfire's default once WF5's checks pass (the switch goes into wildfire's profile). With the switch off, the engine is exactly as today.

## The owner on three follow-ups (2026-12-11, verbatim)

The orchestrator listed three open items:
1. row 5's wording on a2p4: draft A, draft B, or keep the zone wording;
2. "The sentence starter as the frame (the one mismatch not built): it needs starter words drafted. Do you want those drafted?";
3. the one leftover best guess from the claim-gaps sheet, the note that the climate statement (ST-F-026) cannot be shown on a5p5 either (CG-F1).

The owner: "1) Remind me of the options? 2) yes. 3) go with your guess."

- **1: not decided.** The owner asked to see the options again.
- **2: draft the starter words for WE-4.** Drafts only, shown to no student (unit WF6).
- **3: CG-F1 approved as built.** ST-F-026 is recorded as `instructionCannotReveal` on a5p5 (and on the retired a5p4), because that page's "extreme" rain is weaker than "heavy". Its "the owner has not answered" notes in `reveal-flood.json` are replaced by this approval (unit WF6).

## The owner approves row 5's runs wording on a2p4 (2026-12-11, verbatim)

Follow-up 1 of the section above ("Remind me of the options?"). The orchestrator put the options for row 5's ask on the
wind page, a2p4 (the draft row `W-EN-W-row5-ask-a2p4`, entered by unit WF5, `docs/completion/020-WF5.md` section 7),
as "Keep / A / B":
- **Keep:** the approved zone sentence, "Look at how each zone burned. Does this change what you think?";
- **A:** "Look at how each run burned. Does this change what you think?";
- **B:** "Look at how the fire burned in your last two runs. Does this change what you think?"

The owner: "A is good, yes."

- **Approved:** draft A, as drafted. `W-EN-W-row5-ask-a2p4` becomes approved with the text "Look at how each run burned.
  Does this change what you think?", and the engine asks it for row 5 on a page compared between runs (a2p4), through
  the wiring WF5 built (`acrossRunWords.row5Ask`). Every other page keeps the approved zone sentence. Recorded and
  applied by unit WF6 (`docs/completion/020-WF6.md`), as plan 024 unit AP4 approved `W-EN-W-row2-ask-a2p4`.

## The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)

The orchestrator presented WF6's proposal (`docs/pedagogy/review/wildfire-starter-words-2026-12-11.md`) and its best guesses:
- the nine new words in the old box's form;
- leave out "wind direction" and "the fire's intensity";
- the same list on all three pages;
- "because" stays free text;
- the starter is optional;
- a free-text card leaves Hazbot as today.

It asked: "Shall I build it on those best guesses, or do you want to choose the words first?"

The owner: "build it"

**Approved to build, as the sheet's best guesses D-1 to D-8 (unit WF7):**
- **The sentence:** "Or start from a sentence: If I increase [choose…], then [choose…] will [choose…]." It uses the approved frame words, carried as copies under wildfire's prefix (D-1, D-5).
- **First slot's words, approved in the old box's form:** "drought", "wind speed", "terrain steepness", "vegetation", "the spark's position". "wind direction" is left out (D-3).
- **Second slot's words, approved in the old box's form:** "the fire's spread", "the area burned". "the fire's intensity" is left out (D-3).
- **Third slot:** "increase", "decrease", "stay the same" (approved frame words).
- **The same list** on a2p3, a2p4 and a2p5 (D-4).
- **"because" stays free text** (D-2). The starter is optional (D-6). A free-text card leaves Hazbot as today (D-7).
- **The engine reads a starter-made card as the frame** under `cards=1` (D-8), as WF6's scenario describes:
  - row 5 stays quiet for a card whose variable no run changed;
  - a wind-speed starter card counts as a wish to test again (ST-W-009's route).
