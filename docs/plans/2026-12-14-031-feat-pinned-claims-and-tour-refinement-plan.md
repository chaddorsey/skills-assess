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
