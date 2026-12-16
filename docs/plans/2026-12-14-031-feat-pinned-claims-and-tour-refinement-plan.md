# Plan 031: pinned claims at the centre, three notebook tabs, and tour refinements

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`. This plan governs; a brief or goal statement that differs loses to it.

## Summary

The owner stepped back after plan 030 (intro triads and the adapt-then-author arc, on `main`, on by default for flood,
Evolution Readiness, the Lab and wildfire) and asked for a more streamlined experience centred on **pinned claim
cards**: the student should always be investigating one or more claims. This plan records the owner's direction
verbatim, the reading of it, the split into units, and the testing mode. It applies to **every simulation family**
through the shared notebook, card, triad and tour code; nothing is to be built for one family by copying another's.

## The owner's direction (2026-12-14, in chat, verbatim)

> I answered round 11 mostly to leave things where they are because I now want to take a step back. We need to do some
> refining of the overall approach so it's a bit more streamlined. I'm going to describe some things we should do in
> general and I'd like to talk about how to apply them in general in a way that can work for all our simulations but
> happens efficiently. That may mean doing minimal browser testing so we can be as efficient as possible about
> iterating on features for the time being.
>
> First, when a tour happens, the appropriate glosses should show up along with each ring/highlight. Second, the intro
> page tour on a1p7 of flood at least (and maybe other places) doesn't end with play highlighted, but should.
>
> Then some larger UI/UX rethinking:
> 1) The thing we want to center on is the pinned cards -- we'd like the student to be aiming at one or more of these
> at a time. Let's simplify this into three tabs: My Questions, My Claims, and My Runs, with questions showing up in
> the first tab, persisting across activities and pages, and able to be added to the storyboard.
>
> Make the claim section default to just displaying the pinned card section when there is a claim, with the What I
> think section shown as the default when no claim is yet made and a "Make a claim" label instead of What I think.
> However, when one or more active claims exists, they take up the whole vertical section provided now, with the What
> I think section reduced to an accordion section at the bottom with a link labeled "Make another claim" at the bottom
> that reveals the What I think instead and collapses the pinned claims into a top accordion with a View my claims link
> that re-reveals it. In the machinery to make a claim, the UI should simply have Add a run that shows it as a link
> rather than a pulldown and Investigate my claim as a button. The Investigate button automatically adds the claim as
> a pinned claim and collapses the claim-making UI again. That way, the default is to always be investigating a claim.
>
> The Make this a Claim button should instead be a Post My Claim, and should attach the claim to the main question on
> the page and post it at the top by default. Posted claims should move to a third accordion section at the bottom
> called My Posted Claims and should be added to the notebook/storyboard drawer automatically. Questions should also
> be added to the storyboard drawer automatically.
>
> When a statement card is offered and The student agrees or disagrees, the statement should automatically become
> another pinned claim under investigation. If the student clicks Wonder, the card should be added to the pinned
> claims, but with a pastel blue card backgrond and "I wonder" instead of "I think" at the top. It should have a Remove
> link, and also when a run is added, it should change to an I think statement with a yellow card.
>
> When triads come out, there should be a floating note "Whom do you agree or disagree with? Pick a sign." Once the
> student has chosen a sign, it should directly become a pinned claim at the top of the stack. Also, as soon as the
> student has chosen a sign, the triad should pack up and leave the screen.
>
> Last, can we have Hazbot float around the screen during the tour and point directly at the things that are being
> highlighted and gloss-signed? Leave enough margin that the glosses will show.
>
> Do this all as best you can and give me a link before you run extensive browser tests so we can iterate.

## Wording the owner gave (approved by being the owner's own words; use exactly)

`My Questions`, `My Claims`, `My Runs` (tab labels); `Make a claim` (replaces "What I think" as the label);
`Make another claim` (link); `View my claims` (link); `Add a run that shows it` (link); `Investigate my claim`
(button); `Post My Claim` (button, replaces "Make this a claim"); `My Posted Claims` (accordion heading); `I wonder`
and `I think` (card tops); `Remove` (link on an "I wonder" card);
`Whom do you agree or disagree with? Pick a sign.` (floating note beside a triad).

Any other new student-facing wording a unit finds it needs is NOT approved: build with the nearest existing approved
wording or leave the spot unlabelled, and list it for the owner in the unit's rows file.

## The reading (the orchestrator's; each point the owner may correct on seeing the build)

**Tours (unit T).**
- T1. Every tour stop that rings or highlights a control also shows that control's gloss (the approved vocabulary
  gloss for the term, where one exists for that control) while the ring is on. Family-neutral: wherever a tour and a
  glossary both exist. A stop whose control has no approved gloss shows none; list those stops.
- T2. The page tour on flood a1p7 must end with the Play/Start control highlighted. Audit every page tour of every
  family for the same gap; fix those where ending on Play is plainly the same intent (the tour introduces the controls
  of a model the student is then to run); list the rest.
- T3. During a tour Hazbot leaves home and moves to each stop, pointing directly at the ringed control, placed so
  that neither he nor his pointing covers the control, its ring or its gloss (leave margin for the gloss). He returns
  home when the tour ends. Reduced-motion settings are respected as elsewhere.

**Notebook (unit N).**
- N1. The notebook column has three tabs: My Questions, My Claims, My Runs. Whatever tabs exist today map into these;
  nothing a student saved is lost.
- N2. My Questions: the student's questions (their own and the page's central question where the family has one)
  show here, persist across pages and activities of the curriculum, and each can be added to the storyboard. Every
  question is also added to the storyboard drawer automatically.
- N3. My Claims, with no active claim: the claim-making section is shown open, labelled "Make a claim".
- N4. My Claims, with one or more active (pinned, under investigation) claims: the pinned cards fill the section; the
  claim-making section is a collapsed accordion at the bottom, opened by the link "Make another claim". Opening it
  collapses the pinned cards into a top accordion with the link "View my claims", which reverses the two.
- N5. Claim-making controls: the run picker pulldown becomes the link "Add a run that shows it"; the button
  "Investigate my claim" pins the claim as a claim under investigation and collapses the claim-making section. So the
  default state is always investigating a claim.
- N6. "Post My Claim" replaces "Make this a claim": it attaches the claim to the page's main (central) question and
  posts it at the top. A posted claim leaves the pinned stack for a third accordion at the bottom, "My Posted Claims",
  and is added to the storyboard drawer automatically.
- N7. Statement cards: Agree or Disagree makes the statement a pinned claim under investigation (with the stance
  kept). Wonder adds it to the pinned claims as a pastel-blue card headed "I wonder", with a "Remove" link; when a
  run is added to it, it becomes a yellow "I think" card.
- N8. Triads: a floating note "Whom do you agree or disagree with? Pick a sign." shows while the signs are up. On a
  pick, the chosen statement becomes a pinned claim at the top of the stack, and the three siblings pack up and leave
  the screen at once (this supersedes the earlier "signs leave at the next Start", EP-signs-clear, for every triad
  kind: intro, ordinary and Lab).
- N9. Plan 030's arc points keep working against the new layout: the adapt point still rings "Test this" where that
  control now lives, and the write-your-own point rings the claim-making section (opening its accordion if collapsed
  is NOT done automatically; the ring goes on the "Make another claim" link when collapsed).
- N10. Recorded data: prefer no change to the record format. Where pinning needs a new record entry, add the minimum,
  keep older records readable, and say exactly what was added. The reporting dashboards must still read old and new
  records.
- N11. Round 11's one changed answer rides along: `WA-author-cantell` = strict ("only statements with a reader
  count; any other held statement stops the point").

## Rejected / not in this plan

- No per-family copies of the notebook, cards or tour code.
- No new statements, triads or readers.
- No change to which statements or triads are posed, or when, beyond N7/N8's consequences.
- Connected Bio's opening stays on hold. Nothing is pushed or deployed.

## Testing mode (the owner: "minimal browser testing … give me a link before you run extensive browser tests")

- Units keep `tsc` (contracts, reporting, sim-host, stage, activity) and vitest (unit and jsdom) green, updating
  tests whose expectations the new design changes, as named edits.
- NO browser regression batches. A unit may make at most two short runs through `tools/e2e/run-queue.sh` of ONE new
  smoke spec (boot each family's first model page, take screenshots, ≤3 minutes per test) to see that it renders.
- Existing browser specs are expected to break. Do not fix them now; list, by reading, which will need updating.
- The replay and flood H2 pins must still match (they do not go through the page).
- The owner iterates from a running link on the integration branch before any extensive browser testing.

## Units and branches

- **Unit T** (tours): branch `ux031-tours`, worktree `/Users/chaddorsey/.hazbot-worktrees/ux031-tours`.
- **Unit N** (notebook, cards, triads): branch `ux031-notebook`, worktree
  `/Users/chaddorsey/.hazbot-worktrees/ux031-notebook`.
- **Integration**: branch `ux031`, worktree `/Users/chaddorsey/.hazbot-worktrees/ux031`; the orchestrator merges both
  units there, re-runs tsc and vitest on the merged tree, and serves it for the owner. `main` is not touched until
  the owner says the design is ready.
- Completion notes: `docs/completion/031-T.md`, `031-N.md`; owner rows: `031-T-rows.json`, `031-N-rows.json`.

## Round 11 (recorded here for continuity)

The owner answered the nine round-11 rows (page https://claude.ai/artifact/Y7Zk82mqcA1R1N1DGSn6fN, slug
`fbf5f0a1-3097-49de-a2f4-bf9499f91e5d`; saved in
`docs/pedagogy/review/answers-2026-12-14-intro-round-11/responses.json`): all as built / recommended except
`WA-author-cantell` = strict.

## State after the first build (2026-12-14)

- Unit T is on `ux031-tours` (head `3d4ad3ab`; `docs/completion/031-T.md`, nine open rows in `031-T-rows.json`).
  Unit N is on `ux031-notebook` (head `74e93216`; `docs/completion/031-N.md`, twelve open rows in `031-N-rows.json`).
  Both are merged into `ux031` (head `74be2728`, no conflicts). Those notes exist on the branches, not on `main`.
- Checked on the merged `ux031` tree by the orchestrator: tsc clean ×5; vitest activity 452 files, 6068 passed;
  reporting 183 passed. Pins, `test:scripts` and pedagogy-check were the units', on their branches. Browser: only each
  unit's two short smoke runs; unit N's pictures cover the Lab and wildfire, and only the first screen of flood and
  evo (the context deck blocked the rest; the fixed spec was not re-run).
- Record additions by unit N: a pinned statement (a first card version with empty text and `from` = the statement
  id), `removed: true` on a later version, and a storyboard drawer item of kind `question`.
- Served for the owner from the `ux031` worktree: `npx vite --port 5480 --strictPort` in `apps/activity`
  (http://localhost:5480/?sim=<sim>&page=<page>&defaults=on). `main` is untouched by plan 031's code.
- Existing browser specs are expected to break and are not fixed (lists in the two notes). Nothing is pushed.

## The owner's first-look feedback (2026-12-14, in chat, verbatim) — iteration 2

> Great. Remove the "To find out," and "To look closer," from glosses and always start the sentence with the verb that
> follows those. And there's a Start highlight that happens too early in the a1p7 tour.
>
> When I choose a card from a triad, once I fill in the Why explanation in my own words, there should be only a "Test
> this claim" button and a small "Dismiss" link. The Test this claim button should make this a claim directly -- the
> card should no longer be shown once I've answered it; either it's a claim I'm testing or it's dismissed.
>
> Also, I got two cards just now -- one was added to the claims board with my Disagree properly. But another card
> appeared prompting me to say the claim in my own words. The former is correct for the initial interaction -- the card
> should appear pinned with an Edit link. But the Edit link should open the current restate-in-own-words UI along with
> the run-adding machinery, so we combine the two modes. There should also be a subtle garbage can link in the lower
> right corner of pinned claims that sends them to a "Discarded" portion at the bottom of the past claims accordion.
>
> Bugs: The pinned claims window doesn't vertical-scroll fully. When I post a claim, the pill under the question only
> reads "I claim." I just saw a "This claim was removed." card in my storyboard drawer but I'm not sure what claim it's
> for. I added a sub-question and it shows up twice, once under the Sub-question link with no storyboard button and
> once under the question with a storyboard button. It should show up under the question only. If I add the main
> question to the storyboard, I get a blank card in the drawer. The Change My Mind character that says only one place
> will flood does not go away when I show it a run that has multiple places on the run flooded.
>
> Tweaks: The Disagree pill on a claim card should be in red, stamp-like text at a slight angle as if stamped onto the
> card. Questions, runs, and claims that are added to the storyboard already should have a "storyboard-check" icon for
> the button to indicate that they're already in the storyboard. The "Add a run that shows it" link and Attach Saved
> Runs button are redundant -- the link malfunctions sometimes; let's remove it.
>
> We should figure out how and when to indicate the student should move to the next page. Let's set a reasonable gauge
> and have the robot point to the Next Page button and have the button ring glow when the student gets there.

New owner wording from this message (approved as the owner's words): `Test this claim` (button), `Dismiss` (link),
`Discarded` (heading). Gloss wording change, by the owner: drop the lead-ins "To find out," and "To look closer," and
start the sentence with the verb that followed, capitalised.

The orchestrator's reading, by item:

- **I2-T1 (glosses).** Every gloss that begins "To find out, " or "To look closer, " loses that lead-in in the
  authored store and everything generated from it; approval records note the owner's edit of 2026-12-14.
- **I2-T2.** Flood a1p7's tour rings Start too early: Start is ringed once, at the end only.
- **I2-N1 (a card picked from a triad).** After the pick and the student's "Why" in their own words, the card shows
  only the button "Test this claim" and a small link "Dismiss". "Test this claim" makes it a pinned claim under
  investigation directly; either way the card is then gone (a claim being tested, or dismissed). Apply the same end
  state to an ordinary statement card where it has the same steps; say where a family's card differs.
- **I2-N2 (no second card).** After Agree/Disagree the statement appears pinned with an "Edit" link and NO separate
  card asking the student to say it in their own words. "Edit" on a pinned claim opens one combined editor: the
  restate-in-your-own-words UI together with the run-adding machinery.
- **I2-N3 (discard).** A subtle garbage-can link in the lower right corner of each pinned claim moves it to a
  "Discarded" portion at the bottom of the "My Posted Claims" accordion (the owner's "past claims accordion").
  "Remove" on an "I wonder" card does the same.
- **I2-N4 (bugs).** (a) The pinned-claims area scrolls fully. (b) A posted claim's pill under the question shows the
  claim's words, not only "I claim". (c) No "This claim was removed." card in the storyboard drawer: a removed or
  discarded claim's drawer item is taken out, or shows which claim it was. (d) A sub-question shows once, under its
  question, with the storyboard button; not also under the "Sub-question" link. (e) Adding the main question to the
  storyboard gives a card with the question's words, not a blank card.
- **I2-N5 (tweaks).** The Disagree chip on a claim card is red, stamp-like text at a slight angle. A question, run or
  claim already in the storyboard shows a "storyboard-check" icon on its button. The link "Add a run that shows it"
  is removed; the "Attach saved runs" button stays as the one way to add a run.
- **I2-C1 (Change my mind).** The flood "Change my mind" character whose statement says only one place will flood
  must go away when shown a run in which more than one place flooded. Find why it does not and fix it.
- **I2-P1 (next page).** A reasonable, family-neutral gauge for "this page is done", at which Hazbot points at the
  Next Page button and the button's ring glows. The unit proposes and builds a default gauge and records it as a row
  for the owner; wordless; once per page visit; never during a run; it must not nag a student who stays.

Testing mode is unchanged (minimal browser; a link for the owner first).

## The owner's second-look feedback (2026-12-14, in chat, verbatim) — iteration 3

> The Maps ring stays and keeps blinking until clicked -- check that. During the intro video in floods, the "This is
> Silverton" text is visible. On the timeline slider, remove the "To look again" clause. After the tour, the robot
> points toward Start but Maps blinks instead. The robot stays pointing right after the tour; he should point at Start
> and Start should flash, but after the simulation is started, he should face forward until needed again. Can we start
> the user's first activity/run with the rain amount set to Heavy rather than Medium? In the user's first time with
> the simulation, our goals are to get the user to save a run and make a claim, probably in that order. Ideally, we'd
> like the user to save a run, then meet a triad and select a card to be their claim. Let's start with an empty claim
> pinboard at the user's first load, then prompt the user to save a run (flash it and have the robot point -- pointing
> upward if perched at home), then bring out the triad right after the run is saved if the user has not yet made a
> claim. Once the user has chosen a claim, we'd ideally like to prompt them through their first attaching and claim
> posting process. That means sensing whether they have a run that supports the claim (if agreed) or contradicts the
> claim (if disagree) and then--after the claim is pinned, or if needed after a qualifying run is completed--ringing
> the Attach saved runs button, then the runs box, then the choose... pulldown after the checkbox is checked, then the
> Attach button, then the Post my claim button. Once the user has posted their first claim, the posted claim pill
> should pulse and the robot should do a significant celebration. On the questions tab, the link should be a button
> and it should read Add a sub-question. Also let me edit the title of a saved run (the current metadata should appear
> in italics next to the activity metadata if the run title is edited -- editing should be a pencil icon to the left
> of the storyboard icon button. At some point (may be after more than one activity) if the user has not yet opened
> the storyboard but has accumulated three or more runs in the drawer, the storyboard button should blink and the
> robot should point from home toward the pulsing storyboard button until the user opens it.
>
> Bug: I chose a claim from a card, then attached a run and clicked Test this claim, but the claim did not appear in
> the pinboard. The Added to Storyboard icon is not clearly different -- there should be a clear checkmark superimposed
> on the storyboard add icon. On a posted claim, Attach to should read Attach to subquestion and be oriented above the
> pulldown. Edit links on claims should be a pencil icon and located to the left of the storyboard icon button. Did we
> lose our method for opening up the left sidebar to show the run-sorting screen? If we didn't, it's not obvious how
> to open it. On wildfire, the Start button blinked after I had already completed my first run and at a point where it
> wasn't even activated. Later, the robot pointed at the Graph button, but there was no ring shown.
>
> Extension/questions:
> * Why do we not have questions for wildfires? Do we have activity intro slides that are just not turned on, or do we
>   not have them? Can we derive them from the materials if we haven't yet? If we can't have them for some reason, can
>   we still post claim pills at the top of the screen?
> * What triggers the wildfire tour? I didn't see it.
> * Can we add the Know/Wonder questions after the wildfire intro and get rid of the prediction card?
> * Is there meant to be a replay scrubber for wildfire, or is that not a feature we have? (Only on run replay because
>   of the nature of the simulation?)
> * In Evolution, when the user clicks on the Seeds button for the first time, the flowerpots should ring-pulse in
>   sequence, once each, from top to bottom, to indicate that the seeds should be planted there.
> * Is there no storyboard for Evolution? Any reason? Can we enable it?
> * Should replay work for Evolution, or is that not implemented?
>
> We also want to simplify the claim-from-card posting UI; instead of the full run-choosing UI on the card, let's just
> have it present a Test this Claim button and a smaller Attach a Run link below it -- only clicking the link exposes
> the full run-addition UI on the card; otherwise, the expected UX is for the Test this Claim button to send the card
> to the pinboard (and for the card itself to disappear). When the full run-addition UI is exposed, it should take
> over the card and have only one run pulldown and an Attach button presented and a Cancel link to go back to the
> prior card with the Test this Claim button. When the Attach button is clicked to attach a run, the card should move
> to the pinboard with the Post this Claim button exposed (and the card should disappear).

New owner wording (approved as the owner's words): `Add a sub-question` (button), `Attach to subquestion` (label),
`Attach a run` (link), `Cancel` (link), `Attach` (button). The owner wrote "Test this Claim", "Attach a Run" and "Post
this Claim" with capitals in running prose; the build keeps the already-approved labels `Test this claim` and
`Post My Claim` for those two buttons and sets the new link as `Attach a run`; the capitalisation is a row for the
owner. The timeline slider's gloss loses its "To look again" clause, by the owner.

The orchestrator's reading, split into three build units and one research unit.

**Unit T (branch `ux031-tours`): tours, pointing, settings.**
- I3-T1. A tour ring (seen on flood's Maps tab) must end with its stop; no ring outlives the tour or blinks until
  clicked. After the tour Hazbot points at Start and START flashes (not Maps); once the simulation is started he faces
  forward (his neutral pose) until needed again; he never stays pointing after his point's hold.
- I3-T2. Flood's opening clip: the map label "This is Silverton" (and anything else of the page) must not show over
  or beside the intro video.
- I3-T3. The time slider's gloss: remove the clause beginning "To look again".
- I3-T4. On the student's first model page of flood (a1p7) the rain amount starts at Heavy, not Medium. Settle how
  (the page's prescribed start in the page table / adapter, not a change to the model), check what the tour, the
  first-run nudge, the intro readers and the "Change my mind" checks assume about the starting rain, and that the
  replay and H2 pins hold. If other families have an equivalent "first run should show something" default, list them;
  do not change them.
- I3-T5. Wildfire: Start blinked after the first run was already complete and while Start was disabled; and Hazbot
  pointed at the Graph button with no ring. A point at a disabled or absent control is not made; a point always comes
  with its ring; the first-run nudge does not fire after a run has been completed.
- I3-T6. Evolution Readiness: the first time the student presses the Seeds button on a page, the flower pots (boxes)
  ring-pulse in sequence, once each, top to bottom.

**Unit N (branch `ux031-notebook`): notebook, cards, runs.**
- I3-N1 (bug). A claim picked from a card, with a run attached on the card and then "Test this claim", must appear on
  the pinboard with its run. Reproduce in a test first.
- I3-N2 (the card, simplified). An answered card shows the button "Test this claim" and, below it, the smaller link
  "Attach a run" (and "Dismiss" as built). "Test this claim" sends the claim to the pinboard and the card goes. The
  link makes the run-adding UI take over the card: ONE run pulldown, an "Attach" button and a "Cancel" link (back to
  the prior card). On "Attach" the claim moves to the pinboard with its run attached and its "Post My Claim" button
  showing, and the card goes.
- I3-N3. The already-in-storyboard icon is the storyboard add icon with a clear checkmark superimposed.
- I3-N4. On a posted claim, "Attach to" reads "Attach to subquestion" and sits above its pulldown.
- I3-N5. "Edit" on claims becomes a pencil icon placed to the left of the storyboard icon button.
- I3-N6. My Questions: the add link becomes a button reading "Add a sub-question".
- I3-N7. A saved run's title can be edited: a pencil icon to the left of the storyboard icon button; when the title
  has been edited, the run's original (generated) title shows in italics next to the activity metadata.
- I3-N8. The left sidebar's run-sorting screen: find whether its opener survived plan 031; restore it or make it
  obvious (a visible control with existing approved wording), and say what happened.
- I3-N9. Stable anchors for unit F's rings (data attributes on the pinned claim's controls), exactly these names:
  `claim:attach-open` (the "Attach saved runs" button), `claim:runs-box` (the list of runs), `claim:run-choose` (the
  "choose…" pulldown that follows a checked run), `claim:attach` (the Attach button), `claim:post` ("Post My Claim"),
  `claim:posted-pill` (the posted claim's pill under the question), `runs:save` ("Save this run"),
  `storyboard:open` (the storyboard button).

**Unit F (branch `ux031-flow`): the first-time flow.** Family-neutral, through the plan-030 intro presenter and rules,
reworked, not a parallel mechanism; on by the same `intro` switch.
- I3-F1. First load: the pinboard is empty (no claim-making section forced open is fine; nothing pre-pinned).
- I3-F2. After the student's first completed run, "Save this run" flashes and Hazbot points at it (pointing upward
  when he is perched at home). This replaces plan 030's wait for a run that supports a true sign and its run-4
  fallback.
- I3-F3. Right after the run is saved, if the student has no claim yet, the page's intro triad comes out (chosen by
  the saved run as today where rows exist; one per activity as today).
- I3-F4. After the student has a pinned claim from it: when the student has a saved run that supports the claim (if
  they agreed) or contradicts it (if they disagreed) — sensed with the existing readers; if none yet, wait until a
  qualifying run is completed and saved — ring in order, each ring waiting for the student's own action on the one
  before: `claim:attach-open`, `claim:runs-box`, `claim:run-choose` (after a run is checked), `claim:attach`,
  `claim:post`. Wordless. First claim only. If the student does these on their own, the remaining rings are skipped.
- I3-F5. When the student posts their first claim: the posted pill (`claim:posted-pill`) pulses and Hazbot does a
  significant celebration (use his existing celebration animation if one exists; if none, the nearest existing
  animation, and list the need for art).
- I3-F6. The storyboard nudge: if the student has never opened the storyboard and three or more runs are in the
  drawer (it may be after more than one activity), the storyboard button blinks and Hazbot points at it from home
  until the student opens it; then never again.
- I3-F7. The Next Page point (iteration 2) waits for this flow: it does not fire while F2–F5 are pending on a page.

**Unit R (research, read-only): the owner's questions.** Answer each with file-and-line evidence and what it would
take: wildfire questions / activity intro slides (exist but off? derivable from the materials? can claim pills be
posted at the top without them?); what triggers the wildfire tour; Know/Wonder questions after the wildfire intro in
place of the prediction card; a replay scrubber for wildfire; whether Evolution Readiness has the storyboard and why
it is not showing; whether replay works for Evolution Readiness.

## The owner's decisions on unit R's findings (2026-12-14, in chat, verbatim) — unit W

Unit R's report (read-only research; the orchestrator relayed it in chat) found: wildfire has no central question and
no intro slides (never written; sources in `docs/pedagogy/wildfire-model/PAGES.md` A2P1, A2P2); wildfire's tour switch
is not in its profile; Know/Wonder already exists on wildfire as the opening's second half; the "prediction card" is
the wildfire engine's row 1 (`row1.ask`, `engine/policy/causal.ts`); evo's storyboard is built but `storyboard=1` is
not in evo's profile; evo replay is exact on all 24 setups and on by default; the Lab has no page order, so no Next
Page. The owner answered:

> Add questions and slides to wildfire and use for pills. Fine with pointing Lab at the approved questions.
>
> Turn on wildfire tour by default. By captions, do you mean glosses? Can we add those?
>
> Let's put predictions behind a switch and off by default.
>
> Put storyboards and replay on for evo by default.
>
> From a Lab page, there should be a Back to the Activity page -- Next Page happens from there.
>
> Decisions (redundant mostly):
> 1) Yes; 2) yes; 3) yes; 4) Yes; 5) Yes.

The orchestrator's reading (unit W, branch `ux031-content`):

- **W1. Wildfire central question and intro slides.** Draft ONE central question for wildfire's Activity 2 and a
  short intro deck (3–4 slides, from PAGES.md A2P1 "Fire season" and A2P2 "The Fire Triangle", ending on the question
  card) through the same data path as flood and evo. The wording is new and student-facing: it is stored PROPOSED and
  shown only under `drafts=1` until the owner approves it on a review sheet; pictures only from files already in the
  repo (`public/resource-media/wildfire`), each listed for the owner. Wire wildfire's claim cards to the question band
  so posted claims show as pills under the question (as flood's do). `question=1` and `context=1` go into wildfire's
  profile; while the wording is PROPOSED the band and deck show only with `drafts=1`.
- **W2. The Lab's questions.** The Lab's pages a2p5 and a3p2 use flood's approved questions for activities 2 and 3
  (data only), `question=1` in the Lab's profile, and the Lab's claim cards wired to the band for pills.
- **W3. Wildfire's tour on by default** (`tour=1` in wildfire's profile; named test edits). Tour **captions** are the
  short sentences beside a stop saying what the control is for (flood's "Start the storm and watch the map as the water
  spreads."); **glosses** are the definitions of a control's term. Wildfire has neither except one gloss (the Spark).
  Draft captions for wildfire's three tours and the missing control glosses, PROPOSED, shown under `drafts=1`, listed
  for the owner. Likewise list (do not draft more than asked) the stops lacking glosses on flood, evo and the Lab from
  `031-T-rows.json`, and draft those too as PROPOSED rows, since the owner asked "Can we add those?".
- **W4. Predictions behind a switch, off by default.** The wildfire engine's row 1 (the prediction invitation and its
  engine card) runs only with a new switch `predict=1`, in no profile. Record that the owner lifted the earlier "do not
  change row 1 without the owner" rule; state what else changes (procedure statements unlock later; the
  predicted-before-run fact is no longer met by default).
- **W5. Evo's storyboard on by default** (`storyboard=1` in evo's profile; named test edits; rebuild note for the evo
  bundle). Evo replay is already on by default: confirm in one browser look that Replay shows on a saved evo run's
  card.
- **W6. The Lab's way back.** A Lab page shows a "Back to the Activity" control that returns to the flood activity
  page the Lab page belongs to (a2p5 → flood a2p5's place in flood's order; a3p2 likewise); Next Page happens from
  there. "Back to the Activity" is the owner's wording. Work out how a student reaches the Lab page today (the
  companion tab on a flood page, or the Lab's own page) and make the control appear where it makes sense.

## State after iteration 3 and unit W (2026-12-14, late)

- Everything is merged into `ux031` (head `ba7f056e`): units N and T through iteration 3, unit F
  (`docs/completion/031-F.md`), unit W (`docs/completion/031-W.md`). Those notes and their rows files
  (`031-N-rows.json`, `031-T-rows.json`, `031-F-rows.json`, `031-W-rows.json`) are on `ux031`, not on `main`.
- Checked on the merged `ux031` tree by the orchestrator: tsc clean ×5; vitest activity (`--testTimeout=30000`, the
  machine being heavily loaded) 468 files, 6153 passed. One unit-T evidence test that pinned the old point-at-Start
  rule was updated to unit F's rule (`a719113c`). Pins, `test:scripts` and pedagogy-check were the units', on their
  branches. Browser: each unit's short smoke runs, plus one walk of `f031-first-flow-smoke` on the merged tree (queue
  label `ux031f`, 1 passed; pictures committed in `docs/completion/031-F-shots/`).
- Seen by the orchestrator in those pictures and not fixed: a posted claim made from a Disagree reads "I claim
  <statement>" in the pill with no sign of the disagreement; flood's floodplain gloss stays over the map through the
  triad and the rings; Hazbot points sideways from home at targets above him (no upward-point art).
- Unit W's drafted wording (wildfire's question, deck, tour captions; control glosses for four families) is PROPOSED;
  the question band and deck show on wildfire only with `drafts=1`; draft captions and glosses show nowhere yet.
- Profile changes on `ux031`: wildfire gains `tour=1`, `question=1`, `context=1`; evo gains `storyboard=1`; the Lab
  gains `question=1`, `back=1`; every family has `next=1`; the wildfire engine's row 1 needs `predict=1` (in no
  profile). Record additions: unit N's pin / `removed` / question drawer item, and a run-title `note` field.
- Still served from the `ux031` worktree on port 5480. `main` has none of plan 031's code. Nothing is pushed. The
  existing browser specs expected to break are listed in each unit's note; none is fixed.

## Round 12 (2026-12-15): the owner's answers on glosses, wildfire captions and slides; unit G

**The owner's words (chat, 2026-12-15, verbatim).** First: "1) Recommended question; 2) Where did those slides come
from? Do they echo the activity info? They seem like different-level setup than the flood cards -- and what about the
tour caption for a2p5 -- does the activity suggest that? Can we be more general so we're not suggesting precisely what
is needed? Like "Try placing sparks at different places on the mountains" Can you give me an HTML page to review the
glosses?" Then, after answering the page: "Replied on review page. Make floodplain gloss disappear after a standard
display period. Change disagree pills to I disagree: XXXXX. Leave Hazbot's point for now -- can he look upward? Turn
his head sideways-up?"

**The page's answers** are saved whole at `docs/pedagogy/review/answers-2026-12-15-round-12/responses.json` (38 rows;
page sources `docs/pedagogy/review/glosses-round-12-2026-12-15/`). That file is the authority for exact words. In short:

- Wildfire's question: APPROVED, "How do environmental factors affect how and where wildfires spread?" (row CQ-W-a2).
- Wildfire's slides: set A (the three definition slides unit W built) REJECTED; set B APPROVED as written on the page
  (titles "Not all wildfires are alike", "Dry hills, green hills", "Two zones, two fires"). Slide B2's picture: the
  activity's two hill photos are not in the repo and the owner has NOT said yes to downloading them; use the U.S.
  drought map already in `apps/activity/public/resource-media/wildfire/` until the owner says otherwise.
- Wildfire's tour captions: a2p3 and a2p4 APPROVED as drafted; a2p5 is the owner's own "Try placing sparks at
  different places on the mountains."
- Glosses: every one answered. The owner rewrote all but one as a plain sentence WITHOUT the "Word:" prefix; each
  edit replaces the whole drafted line. Wildfire's Graph gloss was approved as drafted (with its "Graph:" prefix), which
  is inconsistent with the rest; applied as answered, raised to the owner. The Lab gets glosses for its three controls
  (reverses plan 016 OL11 for those three only). Evolution Readiness's White/Sandy/Brown gloss is REJECTED.

**Unit G (branch `ux031-round12`, cut from `ux031`): what to build.**

- G1. Apply the answers above to the stores so the approved words show by default (no `drafts=1`).
- G2. Flood's floodplain gloss must go away by itself after the standard gloss display period (it stayed over the map
  through the triad and the rings in the first-flow walk).
- G3. A posted Disagree claim's pill reads "I disagree: <statement>" (the owner's form), not "I claim <statement>".
- G4. Hazbot's pointing art is left as it is. Asked: can he look upward, head turned sideways-up, when the target is
  above him? Do it if the existing rig or clips allow it without new art; otherwise report what art it would need.

Testing mode is unchanged (tsc x5 + vitest + generator checks; at most one short smoke spec; no regression batches).

**Two follow-up decisions (the owner, chat, 2026-12-15, verbatim):** "OK to download the two image files; Change the
graph gloss to "Shows the number of acres burned in each zone."" So: slide B2 uses the activity's own two a2p3 hill
photos (download of exactly those two files allowed; listed in `public/resource-media/SOURCES.md`), not the drought
map; and wildfire's Graph-tab gloss is "Shows the number of acres burned in each zone." (this supersedes the
`W3-gloss-wf-graph` answer in responses.json).

**State after unit G (2026-12-15).** Unit G is merged into `ux031` (merge `f872d377`); on the merged tree tsc is clean
for the five packages, activity vitest is 468 files / 6,158 passed, stage vitest 359 passed. Note and open rows:
`docs/completion/031-G.md` on `ux031`. One file was downloaded, not two (the activity stores both hill photos as one
side-by-side picture, `wildfire/DryandRainySeasons2.jpg`). Open for the owner: the posted card in My Posted Claims
still reads "I claim" above its DISAGREE stamp (only pills changed); the Lab's three glosses show only with `tour=1`,
which the Lab's profile lacks; Hazbot's upward look (head pitch cap 8 -> 20 degrees when pointing above his head) is
unit-tested but unseen in a browser; alt texts for slides B1 and B2 are still drafts (the pictures show with empty alt).

## Iteration 4 (2026-12-15): the owner's feedback on the round-12 build; units H and K

**The owner's words (chat, 2026-12-15, verbatim).**

> 1) Yes; 2) Yes, card should read "I disagree" too. And approve the two alt text wordings.
>
> * So I don't think I understand what glosses are or are intended to be. Tell me the difference between glosses and tour captions? Right now I'm seeing both on some/all tours and it's confusing. Tour captions generally look good already, so I think I'm missing something or we have redundancies baked in. Are they intended to be first-use notes? If so, let's return that functionality and not show them on tours.
>
> Other various things:
> In evo, When a triad card is selected, it appears as a glinting presented card. When I agree with it, it presents me with the choose a run UI. Instead, no matter whether I click agree, disagree or wonder, it should next present me with a "Test this Claim" button and a small text link to "Attach a run". Pressing Test this Claim should move the card to pinned -- it does. Clicking the link to Attach a run should present the pulldown UI and allow me to select a run and use an Attach button. That should be the only button in the UI along with a Cancel text link (which should go back to the prior screen with the Test this Claim button). If I select a run and attach it with the Attach button, the card should move to the notebook as a claim with an attached run, ready to post, and the card should disappear. This behavior should be consistent across all simulations.
>
> Note: This worked just this way just now with a regular card presented in evo a2p2. But then not with another card in a2p2 ("The plant with the biggest leaves grows best in every place"), which presented the dual-pulldown UI.
>
> Bugs: In evo, when I use the info tool, I see the text data on a card that's too wide and not tall enough to display it, and the card says "Speed Plant Leaf Sizespeed" (Speed is superimposed at least twice on the card and the card is partially blocked by the plant image, which is 20% too high in its white rectangle. Evo cards in the notebook show numbers on the graphs, not visual bars. On saved runs in wildfire at least, the edit and storyboard icon buttons are shown on top of the screenshot and not visible. Let's add a margin above the screenshot for these icons. When Hazbot is trying to point to Next Page while standing at home, he points to the left instead of down. Can we have him tilt his head down slightly and move his hand inward to point down? When there are many runs available and you try to attach runs to a card, the pinboard vertical scrolling doesn't work to show the bottom of the card you're trying to attach the run to. Let's fix that, but also make the run chooser a pulldown-add function instead of laying out all the runs vertically. (The user should choose a run from the pulldown, then be presented with a second pulldown for designating supporting or going against before the Attach button is enabled.) The Open the notebook wide button is unnecessary -- the arrows buttons are visible now -- but when the notebook is open wide, the filters are no longer visible, at least in the view I'm looking at now. They should be available by default any time the notebook is open wide. And when a card is expanded in the wide notebook view it takes up the full horizontal extent -- it should expand to a set width to make things visible but not take up the whole width -- perhaps double the width of an unexpanded run note?
>
> Also, what determines when the Change My Mind appears? I have played a long time in wildfire and feel as if it should have come out by now. And what triggers the initial triad? The user's first saved run? If not, that should be our trigger for the first triad.

("1) Yes" answers "Turn the Lab's tour on by default so its three glosses show?"; "2)" answers "Should the posted card
also read 'I disagree' for a Disagree?". "The two alt text wordings" are rows W-CX-W-a2p3-b1-alt and W-CX-W-a2p3-b2-alt.)

**The orchestrator's reading.**

- Glosses vs captions. A CAPTION is what Hazbot says at a tour stop (what to do). A GLOSS was, before plan 031, a
  first-use note: a yellow box that shows once, the first time the student meets a control (`glosses=1`). Plan 031
  unit T made tours also show the control's gloss beside each ring, which is the redundancy the owner sees. RULING
  (the owner's, above): glosses go back to being first-use notes only; tours show captions only. All approved glosses,
  including round 12's, are first-use notes (the round-12 `when: {tour: true}` trigger is replaced by the family's
  ordinary first-use trigger). The Lab: tour on by default (owner's yes) and its three glosses as first-use notes.

**Unit H (branch `ux031-h`, cut from `ux031`): claim cards, notebook, run cards.**

- H1. One card flow on EVERY presented statement card (triad card, ordinary card, every family): after Agree, Disagree
  or Wonder the card shows the button "Test this Claim" and a small text link "Attach a run". "Test this Claim" pins
  the card (as now). "Attach a run" shows the attach UI: a run pulldown, then (once a run is chosen) a second pulldown
  for supports / goes against, then the Attach button enabled; the only other control is a "Cancel" text link back to
  the Test this Claim screen. Attach moves the claim to the notebook with its run attached, ready to post, and the
  presented card disappears. No card may show the old dual-pulldown UI (found on evo a2p2, "The plant with the biggest
  leaves grows best in every place").
- H2. The same pulldown-add chooser replaces the vertical list of runs wherever a run is attached to a pinned or
  notebook card; and the pinboard must scroll to show the bottom of a card being attached to when there are many runs.
- H3. A posted Disagree's card in My Posted Claims reads "I disagree" where it now reads "I claim".
- H4. Saved-run cards: a margin above the screenshot holds the edit and storyboard icon buttons (they sit on top of the
  screenshot and cannot be seen, wildfire at least).
- H5. Evolution Readiness cards in the notebook show their graphs as visual bars, not numbers.
- H6. Wide notebook: remove the "Open the notebook wide" button (the arrows do it); the filters show whenever the
  notebook is wide; an expanded card takes a set width, about twice an unexpanded run note, not the full width.

**Unit K (branch `ux031-k`, cut from `ux031`): glosses, Hazbot, evo's info tool.**

- K1. Glosses off tours and back to first-use notes, as ruled above; the Lab's tour on by default.
- K2. The two alt texts approved (owner's word above).
- K3. Hazbot pointing at Next Page from home points left; he should tilt his head down slightly and bring his hand
  inward to point down (procedural pose if the rig allows; report if it needs art).
- K4. Evolution Readiness's info tool card: too wide and not tall enough for its text, "Speed" drawn more than once
  ("Speed Plant Leaf Sizespeed"), partly covered by the plant image, which sits about 20% too high in its white box.

**Questions the owner asked** (answered in chat; recorded here): the first triad is posed after the student's first
SAVED run on an activity's anchor page (evidence/intro-sequence.ts, step 3), inside the intro scope's first pages. What
makes "Change My Mind" appear is being investigated in unit H (report the rule and why it did not appear on wildfire).

**State after unit K (2026-12-15).** Merged into `ux031` (merge `ff2a6776`); tsc clean x5, activity vitest 6,160 passed,
stage 364 passed (one stage failure in a first run under load did not repeat). Note: `docs/completion/031-K.md` on
`ux031`. Open for the owner: three approved glosses on page anchors (question field, notebook, Lab tabs) have no
first-use moment and are unshown; the Lab's tour has no approved captions, so it is rings and pointing with no words;
the downward point at Next page (arm turned toward the target, head tilt 12 degrees) is subtle in the smoke picture
and may need a point-down clip; the evo info-card fix is in `shell.css`/`shell.js`, copied into `ux031`'s git-ignored
bundle, and the main checkout's bundle needs `npm run build:sim -- evolution-readiness` at merge. Unit H still running.

**State after unit H (2026-12-15).** Merged into `ux031` (merge `7c4f181d`), which now holds units G, K, CF and H. On
the merged tree: tsc clean x5; activity vitest 470 files, 6,206 passed, 0 failed; stage 364 passed; pedagogy-check 33
passed. Note: `docs/completion/031-H.md` on `ux031`. NOT seen in a browser: anything of H on Evolution Readiness (the
smoke's evo steps failed: the run-and-save click timed out), the attach view's two pulldowns, a pinned card's chooser.
"Change my mind" (answer to the owner): flood only (`cmm=1` is in flood's profile alone, and `change-my-mind.ts`
refuses any other family's statements), so it cannot appear on wildfire; bringing it there is new code. Open for the
owner: R-adapt (plan 030's adapt point) fires only from a card answer that cites a run, and in the new flow no card
answer cites a run, so it no longer fires from a card in any family (options: count a run attached to the pin, retire
it, or leave it); "Why?" still comes before "Test this claim" on `ask=1` pages; filters exist only for flood's run
cards; evo's opened run card keeps its counts line beside the new bars; the cause of the pinboard scroll bug was not
measured (the chooser scrolls Attach into view); "Test this claim" keeps its approved lower-case c.

## Iteration 5 (2026-12-15): the owner's decisions after unit H; unit M

**The owner's words (chat, 2026-12-15, verbatim):** "1) Yes -- build for wildfire and evo, but not for Lab; 2) Retire
the nudge; 3) Keep the Why? for now; 4) Test this claim; 5) Yes." The questions were: 1) Should Change My Mind be built
for wildfire (and evo and the Lab)? 2) For the "Test this" nudge (plan 030's adapt point, R-adapt): count a run
attached to a pinned claim as the trigger, retire the nudge, or leave it dormant? 3) Should "Why?" stay before "Test
this claim", or go? 4) "Test this claim" or "Test this Claim"? 5) Build the `deploy` branch and push it with the
updated integration branch now?

Done by the orchestrator the same day: `deploy` built from `ux031` at `7c4f181d` (`node scripts/build-deploy.mjs
--commit`, 744 files, 119.7 MiB, commit `62f39859`) and pushed; `ux031` and `main` pushed. Nothing exists at Cloudflare
until the owner does the one-time steps in `docs/DEPLOY-CLOUDFLARE.md`.

**Unit M (branch `ux031-m`, cut from `ux031`).**

- M1. "Change my mind" for wildfire and Evolution Readiness (NOT the Lab). Today it is flood's only: `cmm=1` is in
  flood's defaults profile alone and `change-my-mind.ts` refuses any other family's statements; wildfire and evo have
  no counterclaim tables. Build it family-neutral where flood's code allows, with the same rule as flood's (a run
  reaches a moment that bears on a claim whose counterclaim the student has not answered or been shown; the
  scheduler's limits unchanged), and put it in wildfire's and evo's defaults profiles. This REVERSES evo's earlier
  "D-change-my-mind = no" by the owner's word above. Any counterclaim or other student-facing wording wildfire or evo
  needs that is not already approved is a DRAFT, shown only with `drafts=1`, listed for the owner with its source.
- M2. Retire R-adapt (plan 030's point at "Test this" after a run that shows again a statement the student answered
  citing a run): remove the rule and its dead paths in every family, and update the tests that pin it. Record what was
  removed.
- Unchanged by decision: "Why?" stays before "Test this claim"; "Test this claim" keeps its lower-case c (row
  `N3-capitals` is closed for that label).

**State after unit M (2026-12-15).** Merged into `ux031` (merge `279f7612`). On the merged tree: tsc clean x5; activity
vitest 473 files, 6,203 passed, 0 failed; pedagogy-check 33 passed. Note: `docs/completion/031-M.md` on `ux031`.
Change my mind is on by default on wildfire and evo (`cmm=1` in both profiles; evo's "D-change-my-mind = no" reversed
by the owner's word), with no new wording (approved statements, sign words and flood's W-CM rows reused). R-adapt is
removed in every family. Open: on wildfire the smoke picture shows the engine's own statement card for the SAME claim
(ST-W-012) beside the Change my mind table; whether a student can be shown one claim twice is NOT established (the
pose was a debug pose, which skips the same-claim rule). Wildfire's counterclaim arriving by itself was seen only in
jsdom. The reused move words were approved for flood's older readers; they pass evo's reading check but the owner has
not read them for fourth graders. The session's own run picker is still the old checkbox list. The live site
(`deploy` `23fef4b2`) does NOT include unit M.

## Iteration 6 (2026-12-15): words at a control's first tour encounter; the users pop-up and the family

### The owner's words (chat, 2026-12-15, verbatim)

"I think I was just expecting captions because other activity pages have had them for all the flood controls. Can we
move the control captions to the user's first encounter so they get captions for each control on a tour the first time
they encounter the control (or a new caption and revisit if there is any new tool functionality that's notable for a
given page?) I think the triad issue was evanescent; I'll keep testing it. The users popup can open over the family but
its appearance or clicks on it should not dismiss the family."

Context: unit P (`docs/completion/032-P.md` on `ux031`) found the flood a1p7 tour rings rain, storm length, water level
and graph with no words, then Maps, the time slider and Start with captions; the owner read the wordless stops as
missing captions.

### Unit Q: what to build (branch `ux031-q` from `ux031` at `49ae76e5`)

Q1. **Every control a tour rings has words the first time this user's tour rings it.** "First" is per record (the
    user's record when users are on; the session's otherwise), across pages: a control already captioned on an earlier
    tour is rung without words on a later page, unless that page has its own caption row for it (the existing
    `tourCaptions` rows are exactly "a new caption for notable new functionality on this page" and always show).
    All families (flood, wildfire, evo, Lab), one mechanism.
Q2. **Wording.** No build writes or approves student-facing wording. In order: (a) a page's own approved caption row
    for the control; (b) else the control's APPROVED first-use gloss wording (the owner asked for the control captions
    "moved to the first encounter"; the orchestrator's reading is that this is the same approved text shown at an
    earlier moment, and it is recorded here as a reading, not the owner's words); (c) else a PROPOSED draft, shown only
    under `drafts=1`, listed for the owner in `docs/completion/031-Q-rows.json`. Without `drafts=1` such a stop rings
    with no words, as today.
Q3. **No doubling.** A control whose words were shown on a tour counts as encountered: its first-use gloss does not
    show again when the student first uses it. A control never rung by a tour keeps its first-use gloss (unit K).
    This narrows unit K's `NO_TOUR_GLOSSES` rule: tours still never show a gloss BESIDE a caption; the gloss wording
    may now BE the caption under Q2(b).
Q4. **Placement.** Unit P measured captions dropped for "no free place" at 1152x620 and 1024x700. Report, per family's
    first tour, which first-encounter captions are placed at 1440x900 and 1152x620 (a unit test on the placement
    function with the real anchor boxes is enough; no browser batch). Do not redesign placement.
Q5. **The users pop-up never dismisses the family.** Its appearing (by itself or opened) and any click inside it must
    not lower the signs, send the family away, write an uptake, or count as a student act that stops a tour. It may
    cover the family. Find whether any of these happens today (unit P saw the triad stay when the panel opened by
    itself; clicks inside it were not tried) and fix what does; add tests either way.

Rejected, do not re-propose: a once-per-user rule for the whole tour (the owner asked for first-encounter words, not a
shorter tour); dropping the wordless stops; restoring the intro triad after a reload (the owner: "evanescent; I'll keep
testing it": no change asked).

Gates: tsc x5, vitest (contracts, reporting, sim-host, stage, activity), `node scripts/pedagogy-check.mjs`, generators
`--check`. No browser regression batch. Completion note `docs/completion/031-Q.md`.

### State after unit Q (2026-12-15)

Merged into `ux031` (fast-forward to `0f5a5480`), pushed; deployed as `deploy` `d9dd324f` (the live page names the new
build's `assets/main-Ds232eRO.js`). Gates re-run on the merged tree: tsc clean x5; vitest contracts 55, reporting 183,
sim-host 243, stage 364, activity 477 files / 6,236 passed / 23 skipped; pedagogy-check 33. Notes:
`docs/completion/031-Q.md`, rows for the owner in `docs/completion/031-Q-rows.json`.

- Built: a `tour-words` record entry is written when a tour places words beside a control; a control already named in
  one is rung without words (page caption rows excepted); its first-use gloss no longer shows afterwards.
- Q5: no defect found. A new test (`features/users-over-family.test.ts`) passes on unchanged code: the users pop-up
  appearing and every click in it leave the family and a playing tour alone. Not fixed, reported: Escape inside the
  pop-up also closes the wide notebook and the storyboard.
- Waiting on the owner (NOT approved; asked in chat): the one draft `W-Q-E-tour-mountains` (evo a4p3, shown only under
  `drafts=1`); and the build's readings `Q-tour-only-glosses`, `Q-gauge-once`, `Q-which-gloss`, `Q-caption-counts`.
- Not seen in a browser by anyone: the flood, wildfire and evo tours with the new words; the reload case with users on.
  Only the Lab a2p5 smoke ran (ux031q3). Labels used: ux031q1, ux031q2, ux031q3.
- Browser specs expected to break (not fixed): `fr2-framing`, `k031-smoke`, possibly `t031-tour-smoke`,
  `g031-round12-smoke`, `p032-captions`, and evo specs asserting first-use glosses (`ie1`, `ea1`, `it1`, `er-*`).
  `test:scripts` SB-G still expects "Draw" (the Annotate rename, `9abb30b1`).

## Iteration 7 (2026-12-15): unit Q's answers; the family leaving at a paused run

### The owner's words (chat, 2026-12-15, verbatim)

"1) approve; 2) Keep; 3) OK; 4) OK.

Family still leaves very quickly, before I have a chance to click a sign. How can we diagnose that?"

The four numbers answer the orchestrator's four questions, in this order: (1) evo a4p3 mountain-height draft
`W-Q-E-tour-mountains`, "Click a height to make the mountains taller or shorter.": APPROVED; (2) flood question field,
notebook and Lab tabs use the round-12 rows at first encounter (`Q-tour-only-glosses`): keep; (3) Gauges 2 and 3 ring
without words after Gauge 1's caption (`Q-gauge-once`): OK; (4) the Graph tab's caption is "Flood size here is shown as
the area under water, in acres." (the Graph part of `Q-which-gloss`): OK. NOT asked, so not answered: `Q-caption-counts`
and the rest of `Q-which-gloss`.

### The family leaving: cause found and fixed (`ux031` `05a883a7`, live in `deploy` `b0256cd2`)

- How it was diagnosed: with users on, every visit's record is in the D1 table `entries`. The owner's latest record
  (user `cabin-clam-snow-28`, read with `wrangler d1 execute skills-assess --remote`) shows: seq 70 SimulationStarted,
  73 SimulationStopped at day 5.75 of 14 (a PAUSE, not the end), 76 saved, 80 `showSigns`, and 2.9 s later seq 81
  `SimulationMouseEnter`, seq 82 `uptake` "superseded" and seq 83 `familyLeave`, the last two at the same millisecond.
- Cause: flood allows a triad at a run paused past its peak (plan 018 SC1). The poser keeps the signs up while that
  pause lasts (`features/statement-family.ts` `blocked`), but the intro presenter (`features/intro-sequence.ts`) took
  ANY student-event with a run open as a Start, and a pointer move over the simulation is a student-event. Unit P did
  not reproduce it because its walks let the run play to its end and never moved the pointer.
- Fix: the presenter has the same allowance (`pausedNow`, flood's `floodPausedPastPeak`, given in
  `features/engine.ts`); a resume still takes the family away. Test in `features/intro-sequence-walk.test.ts` (fails
  without the fix: checked). Gates on the tree: activity tsc clean; activity vitest 477 files / 6,237 passed.
- Wildfire is not affected (its triad waits for the run's end, `pausedPastPeak: false`). Evo: not checked.
- Not verified in a browser; the owner's next visit is the check.

### Unit R (branch `ux031-q` reset to `ux031`): apply answer 1

Move `W-Q-E-tour-mountains` out of `features/tour-words-drafts.ts` into evo's wording store with the owner's words as
`approvedBy` ("1) approve", chat 2026-12-15, in answer to the question quoted above), read from there, shown without
`drafts=1`. Mark answers 2 to 4 as the owner's in `docs/completion/031-Q-rows.json`. Check whether evo's intro
presenter can lose a triad to a pointer move as flood's did; fix with a test if so. Gates as unit Q.

### State after unit R (2026-12-15)

Merged into `ux031` (fast-forward to `e02ee304`), pushed, deployed (`deploy` 2b7c35e7). Gates on the merged tree: tsc clean x5;
vitest contracts 55, reporting 183, sim-host 243, stage 364, activity 478 files / 6,241 passed / 23 skipped;
pedagogy-check 33; `pedagogy-scaffold-wording.mjs --check` exit 0. Note: `docs/completion/031-R.md`.
- `W-Q-E-tour-mountains` is approved in `docs/pedagogy/store/authored/scaffold-wording-evo.json` (new list `tourWords`)
  and shows without `drafts=1`. Answers 1 to 4 are recorded in `docs/completion/031-Q-rows.json`.
- Evo cannot lose an intro triad as flood did (a pause closes an evo run; evo logs no pointer events):
  `features/intro-evo-paused.test.ts`. Unit tests only; not seen in a browser.
- Still open for the owner: `Q-caption-counts`; whether the flood fix holds on the live site.

## Iteration 8 (2026-12-15): the graph caption; tour gestures at nothing; evo's link; wildfire's Start

### The owner's words (chat, 2026-12-15, verbatim)

"Those four decisions are okay, yes. 1) approve; 2) keep; 3) OK; 4) Use "The graph shows the number of acres of land
submerged during a flood."

In the middle of the first tour on floods, Hazbot turns to the left and motions twice toward something that's not there
or highlighted -- can we remove that?

And in evo, it doesn't look as if the link goes to a version with the intro and tour?

In the wildfire tour, the Hazbot gestures at something (setup?) that it doesn't ring or caption before it moves to the
spark. If it's the setup, should we ring and caption that? If not, can we skip it? Maybe first get the user to run the
simulation even once with two sparks? After the user's first two sparks are placed and the play is enabled, can we have
Hazbot point, ring the Start button, and display a caption?"

Readings (the orchestrator's, not the owner's words): answers 1 to 3 repeat iteration 7's. Answer 4 REPLACES the words
at the flood a1p7 tour's Graph-tab stop with the owner's sentence, verbatim, approved by these words. It was asked
about that stop only; the first-use gloss row `W4-flood-size` keeps its own words (it no longer shows after the tour,
Q3). `Q-caption-counts` was described to the owner in the message these words answer; "Those four decisions are okay"
does not clearly cover it, so it stays as built and is NOT marked answered.

Known from the owner's live record (iteration 7): after the Maps stop the a1p7 tour dispatches `lookAt`/`pointAt` at
the regions `river-at-gauge-1` and `river-at-gauge-2` with no `pulse` and no words (two motions at nothing).

### Unit S (branch `ux031-q`, fast-forwarded to `ux031` first)

S1. Flood a1p7 tour's Graph-tab stop shows "The graph shows the number of acres of land submerged during a flood." as
    an approved caption row (new row in flood's authored store, `approvedBy` the owner's answer 4 above).
S2. One rule for every tour in every family: **a tour stop that neither rings a control nor shows words is not
    played.** Remove flood a1p7's two gauge-region motions under it. List every stop the rule removes, per family and
    page, in the note.
S3. Evo: find why `/?sim=evolution-readiness&defaults=on&users=1` (the landing page's Explore link; also check what a
    new user is redirected to by `users/boot.ts`) shows no intro (opening) and no tour, and what flood's link does
    differently. Report the cause with evidence. If the cause is a defect (a switch missing from evo's defaults
    profile, the landing page, the redirect), fix it. If evo's first page has no opening or tour by design, change
    nothing and report what exists, on which pages, for the owner to decide.
S4. Wildfire's first tour: find the stop that gestures with no ring and no words before the spark stop and say what it
    is. Under S2 it goes. Then: once the student has placed two sparks and the simulation's Start is enabled, Hazbot
    points at Start, rings it, and shows a caption (first encounter, recorded as `tour-words`, per unit Q). Words: an
    approved row for wildfire's Start if one exists; else a PROPOSED draft, shown only under `drafts=1`, listed in
    `docs/completion/031-S-rows.json`; without `drafts=1` the stop then rings with no words. Read "two sparks placed and
    Start enabled" from the simulation's own events/state, not a timer. If the student starts a run first, nothing is
    shown.

Rejected: ringing and captioning wildfire's setup control (the owner offered it only "if it's the setup ... if not,
can we skip it"; S2 skips it; if it IS a setup control with approved words, report that and still skip, for the owner
to reverse). Gates as unit Q. No browser batch; at most one queued smoke per family. Note `docs/completion/031-S.md`.

### State after unit S (2026-12-16)

Merged into `ux031` (fast-forward to `e945a3dc`), pushed, deployed (`deploy` af05ef41). Gates on the merged tree: tsc clean
x5; vitest contracts 55, reporting 183, sim-host 243, stage 364, activity 479 files / 6,255 passed / 23 skipped;
pedagogy-check 33. Note `docs/completion/031-S.md`; owner rows `docs/completion/031-S-rows.json`.
- S1: approved row `W-FR-a1p7-aff-graph` is the a1p7 Graph-tab caption (seen in smoke ux031s1).
- S2: `dropSilentStops` (`features/tour-stops.ts`). Removed: flood a1p7's two gauge-region motions; wildfire a2p3
  Setup, zone 0, zone 1, the look at Start; a2p4 Setup; a2p5 zones 0 and 1; evo's look at `region:field:0` after Play
  on all 21 page tours; Lab a2p5 left-bank and river; Lab a3p2 follow-droplet, farm, pavement; flood's
  `affordance=map` tour's two stops.
- S3: cause: no `page=` in the link, and evo's page list starts with plan 022's bare model pages
  (`five-sunlight-one-plant`: no opening, no tour). Fix: optional `SimPages.first`; evo's is a1p3. A returning user
  whose saved place is the bare page still resumes there.
- S4: the wildfire gesture was Setup (`terrain-button`, no approved words): skipped. Start cue (`SimTourCue`,
  `tourCues`): after the second `SparkPlaced` on a2p3 before any run, Hazbot goes to Start, points, rings; seen in a
  real page (smoke ux031s2, with and without `drafts=1`), about 9 s after the second spark because Hazbot first
  finishes the stopped tour's `goHome`. Words: only the PROPOSED draft `W-S-W-tour-start`, "Press Start to run the
  model and watch the fire spread.", under `drafts=1`.
- Waiting on the owner (asked in chat 2026-12-15/16, unanswered as of this note): approve or reword
  `W-S-W-tour-start`; whether the cue is before the first run on a2p3 only (`S-start-cue-once`); whether the evo and
  Lab removals stand (`S2-removed-elsewhere`); whether the 9 s is acceptable or Hazbot should skip home when a cue is
  armed; `Q-caption-counts`.
- Labels used: ux031s1, ux031s2. Browser specs expected to break (not fixed): `wordless-tour`, `ec-tours`,
  `lab-tours`, `t031-tour-smoke`, `g031-round12-smoke`, `p032-captions`, `fr2-framing`.

## Iteration 9 (2026-12-16): wildfire's first runs

### The owner's words (chat, 2026-12-16, verbatim)

"1) approve; 2) Hazbot can stay at home and point for the first ringing of Start after the sparks. 3) keep only on the
first page before the first run; 4) Silent stops should be removed from any tour.

After the first wildfire run, Hazbot moved to the about this model and celebrated -- that celebration shouldn't happen,
and if the fire triangle is slated to appear that early, we should change it to appear later.

Also, can we not ring save this run after the first wildfire run but add a Setup caption so that becomes a stop on an
immediately triggered second wildfire tour after the user's first run? "Use Setup to adjust conditions in each zone
before sparking a wildfire." Hazbot should move to setup and ring it so the user opens and adjusts it before a run. The
run saving highlighting and triad should come after the first setup-modified run. And remind me: Do we have a tour for
the Setup menu?"

The numbers answer, in order: (1) the draft `W-S-W-tour-start`, "Press Start to run the model and watch the fire
spread.": APPROVED; (2) the 9 s wait before the Start cue; (3) `S-start-cue-once`: as built; (4)
`S2-removed-elsewhere`: the removals stand, in every tour.

### Unit V (branch `ux031-q`, fast-forwarded to `ux031` at `e945a3dc` first)

V1. Move `W-S-W-tour-start` from `curricula/wildfire-830/tour-words-drafts.ts` into wildfire's authored wording store
    with the owner's "1) approve" as `approvedBy` (as unit R did for evo); shown without `drafts=1`.
V2. The Start cue: Hazbot does NOT travel. From home he looks at Start, points at it, and Start is rung with its
    caption. It should come promptly after the second spark (no wait behind a `goHome` that changes nothing: if the
    stopped tour is still floating to the Spark button, Hazbot goes home and then points; measure and report the time
    from the second spark to the ring).
V3. After the first wildfire run, Hazbot "moved to the about this model and celebrated". Find what that is (which
    rule or script, which card, whether the fire triangle is what it shows) from the code and, if useful, from a
    record. The celebration there is removed. If the fire triangle (or whatever that move presents) is raised by the
    first run, make it later: not before the student's first setup-modified run has ended (the orchestrator's reading
    of "later"; list it for the owner in `031-V-rows.json` with what the rule was and is).
V4. Wildfire's second tour. On the first sparks page (a2p3), when the student's FIRST run ends: no ring on "Save this
    run" and no intro save nudge. Instead, at once, Hazbot moves to Setup, rings it, and shows the caption "Use Setup
    to adjust conditions in each zone before sparking a wildfire." (the owner's words, verbatim, approved by the
    message above; a new approved row in wildfire's store). The stop lingers until the student acts, as a tour's last
    stop does. Once per record (a `tour-words` entry for it means it is not repeated).
V5. The save-run highlight (the intro save nudge) and the intro triad come only after the student's first
    SETUP-MODIFIED run: a run made after the student changed something in Setup (read from the simulation's own
    events/state: the run's setup differs from the page's starting setup, or a setup-change event precedes its start;
    say which you used and why). Runs before that raise neither. If the student never opens Setup, neither comes
    (report this consequence plainly; list it for the owner). Wildfire only: flood's and evo's flows are unchanged.
V6. Answer for the owner, with evidence: is there a tour of the Setup dialog itself (its controls, once open)? On
    which pages, what stops, what words. Build nothing for this.

Not changing: the Start cue stays a2p3-only and before the first run only (answer 3); silent stops stay removed
everywhere (answer 4).

Gates as unit Q. Browser: wildfire-only queued smokes, labels `ux031v1` to `ux031v4` at most, walking: two sparks,
Start cue, run to its end, Setup stop, a Setup change, second run, save highlight, triad. Report what was seen and what
was not. Note `docs/completion/031-V.md`.

### Iteration 9, amendment (the owner, chat, 2026-12-16, verbatim)

"Fire triangle after the triads and a pinned claim have resulted in at least one run. The second run should aim to
trigger the run saving loop and triad regardless."

This overrides unit V's V3 and V5 readings above:
- V3: the fire triangle is not raised until the intro triad has been shown, the student has a pinned claim, and at
  least one run has been made after that pin. (Reading: "resulted in a run" = a run started after the claim was pinned.)
- V5: the student's SECOND wildfire run brings the save-run highlight and then the triad, whether or not Setup was
  changed. The first run brings neither (it brings the Setup stop, V4). The "setup-modified run" reading is dropped.
Sent to the unit's agent the same day.

### State after unit V (2026-12-16)

Merged into `ux031` (fast-forward to `afad2e4a`), pushed, deployed (`deploy` 521959e0). Gates on the merged tree: tsc clean
x5; vitest contracts 55, reporting 183, sim-host 243, stage 364, activity 479 files / 6,269 passed / 23 skipped;
pedagogy-check 33. Note `docs/completion/031-V.md`; owner rows `docs/completion/031-V-rows.json`.
- V1: `W-S-W-tour-start` and `W-V-W-tour-setup` approved in `scaffold-wording-wildfire.json` (`tourWords`).
- V2: the Start cue is look, point, ring from home. Second spark to ring: 3.4 to 3.7 s in four smokes (the stopped
  tour's float home from the Spark button). Words 1 to 3 s after the ring. Not fixed: the Start caption is drawn over
  the sparks first-use note.
- V3: the "about this model" move was the Fire Triangle resource card arriving in the tray at the first natural run
  end; the celebration was the `first-run-reward` script (no longer registered). The card now needs: intro triad
  shown, a pinned claim not removed, and a run started after the pin. Not seen in a browser.
- V4: the Setup cue plays at the close of the first a2p3 run, once per record. DEFECT OF FIT, open for the owner (row
  `V-setup-disabled`): the simulation disables its Setup button when a run ends, until Restart or Clear All, so the
  words show beside a greyed Setup with no ring and Hazbot at home.
- V5: wildfire's save highlight and intro triad start from the SECOND closed run (flood and evo: the first, unchanged).
  Smoke ux031v4: second run to highlight 9 to 25 s; save to triad 14 s.
- V6: there is no tour of the Setup dialog; inside it only approved first-use notes (drought, vegetation, terrain,
  wind speed and direction).
- Labels used: ux031v1 to ux031v4. Specs expected to break: `s031-smoke` (wildfire), `wordless-tour`,
  `wp1-wildfire-intro`.

## Iteration 10 (2026-12-16): wildfire's Restart stop, then Setup

### The owner's words (chat, 2026-12-16, verbatim)

"Ring Restart and then Setup. Restart should say "Use restart to erase this run and set up a new one." Don't ring Clear
All, but do show the Setup ring after Clear All in the same way as for Restart. Agreed that we should only tour/ring the
Setup button for now, and prompt for run saving after the first run following the Setup tour regardless of whether
Setup was used."

Context: unit V's open row `V-setup-disabled` (the simulation disables Setup when a run ends, until Restart or Clear
All, so the Setup stop at the run's end could not ring it).

### Unit W (branch `ux031-q`, fast-forwarded to `ux031` at `afad2e4a` first). Wildfire only.

W1. When the student's first a2p3 run ends by itself (burns out): Hazbot goes to Restart, points, rings it, with the
    caption "Use restart to erase this run and set up a new one." (the owner's words, verbatim, approved by the
    message above; a new approved row in wildfire's `tourWords`). It lingers until the student acts. Once per record.
    Clear All is never rung.
W2. The Setup stop (unit V's V4: move to Setup, ring, "Use Setup to adjust conditions in each zone before sparking a
    wildfire.") plays when the student presses Restart OR Clear All after that first run, when Setup is enabled, not at
    the run's end. If the student cuts the first run short with Restart or Clear All, the Restart stop is skipped and
    the Setup stop plays at once. Once per record. It must actually ring Setup in a real page (unit V's did not).
W3. The save-run highlight and then the intro triad come at the first run that closes AFTER the Setup stop has been
    shown, whether or not Setup was opened or changed. (This replaces unit V's "second closed run" where the two
    differ; say where they differ, if anywhere.) No dead end: if the Setup stop could not be shown (no free place, the
    student left the page), the second closed run still brings the save highlight.
W4. No tour inside the Setup dialog (the owner: "only tour/ring the Setup button for now"). Build nothing there.

Gates as unit Q. Browser: wildfire-only queued smokes, labels `ux031w1` to `ux031w4` at most, sampling each second:
first run to its end, Restart ring and words, Restart pressed, Setup ring and words, second run, save highlight; and
once with Clear All instead of Restart. Note `docs/completion/031-W.md`.

### State after iteration 10's unit W (2026-12-16)

Merged into `ux031` (fast-forward to `62f56362`), pushed, deployed (`deploy` 3a280719). Gates on the merged tree: tsc clean
x5; vitest contracts 55, reporting 183, sim-host 243, stage 364, activity 479 files / 6,277 passed / 23 skipped;
pedagogy-check 33. Notes: the "Iteration 10" section at the end of `docs/completion/031-W.md` (the file's first part
is the EARLIER unit W of 2026-12-14); rows section `W10` in `031-W-rows.json`.
- Approved row `W-W-W-tour-restart`, "Use restart to erase this run and set up a new one."
- Seen in a real page (smoke ux031w1, 2 of 2; the orchestrator viewed the Setup picture): Restart rung with words about
  4.1 s after the first run's end; Setup rung with words about 2.6 to 2.7 s after Restart or Clear All; Clear All never
  rung; no save point at run 1; save point after run 2 with Setup never opened.
- The save point and triad come at the first run ending after the Setup stop's words (fallback: the second run).
- The agent also marked `V6-setup-tour` answered "no" from the owner's "only tour/ring the Setup button for now".
- Readings open for the owner (rows `W10`): the Restart stop only when the first run ends by itself; lower-case
  "restart" in the caption vs the button's "Restart"; a reload mid-first-run then Clear All brings the save point at
  the same run end as the Restart stop.
- Not seen in a browser: cutting the first run short; reload and once-per-user cases; the triad after the save; the
  Fire Triangle's new timing. Specs expected to break: `v031-smoke`, `wordless-tour`, `wp1-wildfire-intro`,
  `s031-smoke`; possibly other wildfire specs (list in the note).

### Iteration 10, amendment (the owner, chat, 2026-12-16, verbatim)

"1) Capital R; 2) Yes; 3) Leave it."

In answer to: (1) the Restart caption's lower-case "restart" against the button's "Restart"; (2) the Restart stop
playing only when the first run ends by itself; (3) the reload-mid-first-run-then-Clear-All case that brings the save
point one run early. Applied: `W-W-W-tour-restart` is now "Use Restart to erase this run and set up a new one."
(`ux031` 88eb099c, deployed as `deploy` d4a5cdc1; contracts and activity tsc clean; activity vitest 479 files / 6,277 passed;
pedagogy-check 33; scaffold-wording `--check` exit 0). 2 and 3: no change.
