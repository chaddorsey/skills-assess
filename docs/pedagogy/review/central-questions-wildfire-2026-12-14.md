# Wildfire central question, Activity 2 — PROPOSED, NOT APPROVED

Written 2026-12-14 by plan 031 unit W (branch `ux031-content`, worktree `/Users/chaddorsey/.hazbot-worktrees/ux031-content`).
Governing doc: `docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md`, last section ("The owner's
decisions on unit R's findings … unit W", item W1). Where this sheet and the plan differ, the plan wins.

**State (read this first).**

- **PROPOSED, NOT APPROVED.** The recommended wording is built into the app as a draft
  (`docs/pedagogy/store/authored/questions-wildfire.json`, row `CQ-W-a2`, status `proposed`). A student sees it only
  with `drafts=1` in the address, marked "[draft]". Without `drafts=1` the wildfire pages show no question band at all.
- To approve: on the `Owner:` line write `approve`, `approve alternative <n>`, `change:` followed by the wording wanted,
  or `drop`. The same three choices are rows `W1-question` in `docs/completion/031-W-rows.json`.
- On approval the row's `status` becomes `approved` with `approvedBy` naming this sheet and the answer
  (`scripts/pedagogy-questions.mjs` refuses an approved row without it); nothing else changes, and the band, the deck's
  question card and the claim pills then show without `drafts=1`.

## What it is for

The owner, 2026-12-14, verbatim: "Add questions and slides to wildfire and use for pills." A central question sits at
the top centre of the page; a claim the student posts ("Post My Claim") is attached to it and shows as a pill under it
(as on flood). Plan 020's rule: one question per activity. All three wildfire pages (a2p3, a2p4, a2p5) are Activity 2,
"Earth, Wind, and Wildfire", so wildfire has ONE question.

## Criteria (the flood sheet's, `docs/pedagogy/review/central-questions-flood-2026-12-08.md`)

1. Nudge, not drive: names the activity's goal, not the answer (drought, wind and slope all make fires spread faster)
   or the procedure.
2. Answerable with Wildfire Explorer runs on a2p3 (drought), a2p4 (wind) and a2p5 (slope / where a fire starts).
3. Grade 6–8 reading, one sentence, about 15 words or fewer, using words the activity itself uses. (Checked by the
   generator: one question sentence, at most 15 words, no forbidden word.)

## Sources

| What | Where |
|---|---|
| The activity's aim | `docs/pedagogy/wildfire-model/PAGES.md` line 397, A2P1 "Fire season", Text 174420: "In this activity, you will investigate how environmental factors affect how and where wildfires spread." |
| The module's guiding question (rejected below) | PAGES.md line 115: "How will wildfire risks and impacts change over the next 100 years?" |
| A2P3's title | PAGES.md line 479: "Not all wildfires behave the same way" |
| A2P3's opening sentence | PAGES.md line 485: "Wildfire behaviors depend on several environmental factors." |
| The three investigations | PAGES.md lines 505–515 (A2P3 drought), 564–600 (A2P4 wind), 680–694 (A2P5 mountains) |

## Activity 2 (pages a2p3, a2p4, a2p5)

| # | Wording | Words | Source |
|---|---|---|---|
| **Recommended (built as the draft)** | How do environmental factors affect how and where wildfires spread? | 10 | PAGES.md:397, the activity's own aim, turned into a question (paraphrase of "how environmental factors affect how and where wildfires spread") |
| Alternative 1 | Why don't all wildfires behave the same way? | 8 | PAGES.md:479, A2P3's title as a question |
| Alternative 2 | What environmental factors change how a wildfire spreads? | 8 | PAGES.md:485, "Wildfire behaviors depend on several environmental factors." |

Why the recommendation: it is the activity's own stated aim, nearly word for word, and it covers all three pages
("how" = how fast and how far, a2p3 and a2p4; "where" = where a fire goes and where it starts, a2p5). "Environmental
factors" is the activity's own phrase (A2P1 and A2P3); a student meets it on the page before the model. Alternative 1
is plainer but names no cause; alternative 2 leaves out "where" (a2p5's slope investigation).

- **Owner:**

## Rejected (so they are not re-proposed)

- The module's guiding question (PAGES.md:115, "How will wildfire risks and impacts change over the next 100 years?"):
  it is Activity 5's (future risk), not Activity 2's; the model on these pages does not change over years.
- One question per page (drought / wind / slope): the owner's plan 020 rule is one per activity, and all three pages
  are one activity.
- Naming the answer ("Why does drought make fires spread faster?"): drives rather than nudges (criterion 1).
