# Flood framing pass (plan 020, unit F1) — PROPOSED, NOT APPROVED

Written 2026-12-09 by plan 020 unit F1 (Claude Opus 5.5), worktree `/Users/chaddorsey/.hazbot-worktrees/f1x`, branch
`f1x`, cut from `flood-engine` at `880956d`. **Docs only:** no code, no store, no script reads this sheet.

**State (read this first).**

- **PROPOSED, NOT APPROVED.** Every line below is a draft of new student-facing wording. None is shown to a student.
  A build unit enters approved lines as wording rows (`W-FR-*`, status `draft` until approved), so they show only with
  `drafts=1` until the owner approves them (features/scaffold-words.ts, the standing rule).
- **Governing doc:** `docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md`, section F and the last
  section ("F1, the framing pass: drafts for the owner's review"). Where this sheet and the plan differ, the plan wins.
- **To answer:** fill each `Owner:` cell with `approve` (the best guess), a letter, or `change:` and the wording. An
  untouched cell means the best guess (the owner's standing practice, plan 020, 2026-12-09).

## 1. The brief (so this sheet stands alone)

The owner, verbatim (plan 020, "The owner's request"):

> The goal with the activity pages is to help nudge the learner toward the general goal of each section without
> driving them directly toward it. This may involve thinking about how to frame each page, and also how to introduce
> the affordances of each page or activity in a manner slightly different than we are right now.

Plan 020 section F: the activity's question becomes the page's frame; openings and tours introduce affordances *in
service of the question* ("to find out, you can change the rain…"), not as a feature list. CG-03
(`docs/pedagogy/review/flood-claim-gaps-2026-12-09.md`, option 2, handed to F1): a line inviting a Past run on a3p4.

**Rules every draft was held to.**
1. **Nudge, never name the answer.** No line says what causes the outcome (not "low land floods", not "pavement",
   not "levees push water across", not "a full ground floods more"). Rejected wording is listed under each activity and in section 12.
2. **Grade 6–8, short.** One sentence, about 15 words or fewer; only words the activity already uses; control names
   as the simulation labels them (Amount of Rain, Storm Duration, Starting Water Level, Levees, Maps, Graph, Gauge 1–3,
   Past / Present / Future) or as approved rows name them (W4-*).
3. **Purpose before control.** Each affordance line starts from what the student wants to find out ("To compare…",
   "To see…"), then names the control.
4. **No claim words.** No line repeats an approved statement (ST-F-*); e.g. "the highest point on the graph" is out,
   because W4-graph-peak was withdrawn for stating ST-F-003.

## 2. What exists today (read in code at `880956d`)

| Piece | Today | Where |
|---|---|---|
| Central question | Approved, one per activity, top centre in its band (`question=1`, in flood's profile). Nothing under it but the student's attached claims (owner, Q-A3) | `docs/pedagogy/store/authored/questions-flood.json`; `features/question.ts` |
| Context decks | Approved slides (W-CX-*), `context=1` in flood's profile. Activity decks on a1p7, a2p1, a3p4, a4p5, a5p2 end on a **question card** ("Our question" + the question, nothing else). One-slide page cards on a2p6 and a5p4 (no question card). The open deck has 2 slides, no question card. a4p7 and a5p5 have no deck | `curricula/geo-flood-678/context.ts`; `features/context.ts` `resolveDeck` |
| Opening (a1p7) | Owner's fixed clip, captions, know/wonder; W7-caption. Order: clip → slides → know/wonder → question card → Start Exploring → (tour=1) tour | `packages/contracts/src/opening.ts`; `features/context.ts` header |
| Page tours | **Wordless** by owner rulings (plan 009 amendment 12, "wordless only while a page's tour plays"; plan 019 OD11, "no new words"). Only what is new against the page before: tours exist on **a1p7, a2p6, a4p5, a5p5** only; `tour-open` on the open page. `tour=1` is **not** in flood's profile | `sims/flooding-model/scripts.ts`; `docs/pedagogy/review/page-tours-flood.md` |
| Glosses | Definitions at first use (`glosses=1`, in profile): W4-amount-of-rain, W4-storm-duration, W4-starting-water-level, W4-levee-word + W4-levee-tool, W4-flood-size, W4-graph-hover, gauges, W4-topographic, W12-permeability, W4-map-title, W10-floodplain. They say *what* a control is, never *why* to use it | `curricula/geo-flood-678/glosses.ts` |
| Time-period buttons | Since PA2: on **a3p4** (Past/Present/Future; Future cannot be hidden) and **a5p4** (with Present). Drawn only inside the Maps tab. `affordances-flood.json` row `time-period` still has `pages: []` (stale; noted, not changed here) | `sims/flooding-model/pages.json`; 020-PA0 section 7 |
| Pages | a4p5 + a4p7 and a5p4 + a5p5 are approved to combine (PA3, running). Every line below is written so it holds on the separate pages and on the combined page | plan 020, "Owner's answers on the path audit's fixes" |

## 3. Placement: the general decisions (answer these first; the tables follow them)

**G-1. Where the page's frame line shows.**
- **A. On the question card** of the context deck, as one line under the question, chosen by the page the deck is
  shown on. Also seen when the student re-opens "Introduction". Nothing new on screen while working.
- B. In the question band, as a small second line under the question, always visible. Risk: the owner ruled that
  "only claims the student attaches will show under the question"; a frame line there competes with that slot.
- C. Both.
- **Best guess: A.** It keeps the band as the owner ruled it, and the card is where the question is introduced.

Owner:

**G-2. Where the affordance lines ("To find out, you can…") show.**
- **A. On the question card,** under the frame line, at most 3 lines, in the order the tour (if any) then rings the
  controls. When `tour=1` is on, Start Exploring is followed by the wordless tour, so the student has just read why
  each control matters when Hazbot rings it. The tours stay wordless.
- B. As a **caption on the wordless tour step.** A new mechanism (section 11, item 5). It **puts words into tours**,
  which reverses two owner rulings (plan 009 amendment 12; OD11). It reaches only the 4 pages that have a tour, and
  only with `tour=1`, which is not in flood's profile. It would not reach a3p4 or a5p4, where the new Past / Present
  buttons are.
- C. As a **purpose line added to the control's gloss** at first use. Glosses come after the student already found
  the control, so a purpose line arrives late; and glosses are one table for all pages, so a per-activity purpose needs
  a new per-page field.
- **Best guess: A**, with C only for the page invitations in G-3 (a control the student must go looking for).

Owner:

**G-3. How a page invitation shows** (a3p4, a5p4; section 10).
- **A. A one-time caption beside the Maps tab after the trigger** (the gloss box: no Hazbot speech, no record entry,
  `pointer-events: none`, gone at the student's next act), and the same line on the question card.
- B. On the question card only (no trigger; data only).
- C. A Hazbot move (point at the Maps tab with the line as a prompt). Needs an engine row and words while Hazbot acts.
- **Best guess: A.**

Owner:

**G-4. Pages with no deck** (a4p7, a5p5 if PA3 does not combine them) and the page cards (a2p6, a5p4).
- **A.** Page cards gain the activity's question card (data: `question: "a2"` / `"a5"`), so they carry the frame and
  affordance lines like the decks. a4p7 and a5p5 get a page card only if PA3 leaves them separate.
- B. Leave page cards as they are; frame lines only on activity decks.
- **Best guess: A.**

Owner:

---

## 4. Activity 1 — Go with the Flow. Question: "Why do some places along a river flood while others stay dry?"

Page a1p7 (past map; the page asks for one storm, heavy / long / medium, PAGES.md 383). Shown in the opening modal on
a1p7: clip → slides → know/wonder → **question card with these lines** → Start Exploring → tour (unchanged).

| Id | Kind | Draft | Where (best guess) | Best guess | Owner |
|---|---|---|---|---|---|
| W-FR-a1p7-frame | frame | a. "Watch where the water goes. Which places flood, and which stay dry?" b. "Look closely at the places that flood and the places that stay dry. How are they different?" | question card | **b** (asks for a comparison of places, names no cause) | |
| W-FR-a1p7-aff-1 | affordance (Start, map) | "To find out, start the storm and watch the map as the water spreads." | question card | approve | |
| W-FR-a1p7-aff-2 | affordance (time slider) | "To look again, drag the time slider to any moment of the flood." | question card | approve | |
| W-FR-a1p7-aff-3 | affordance (Maps tab) | "To look closer, the Maps tab shows the land in other ways." | question card | approve | |
| W-FR-a1p7-aff-4 | affordance (rain, storm) | "To try another storm, change the Amount of Rain or the Storm Duration." | not shown (the page asks for one storm; a2p1 carries it) | drop | |

Notes. Rejected: "The Maps tab shows how high and low the land is" (names topography, the activity's answer, PAGES.md
447). The opening, its captions and W7-caption are unchanged. No invitation: slide W-CX-a1p7-4 already asks "Where do
you think the water will go?".

## 5. Activity 2 — Here Comes the Flood. Question: "What causes floods to be different sizes?"

a2p1 (several storms; graph), a2p6 (same storm, three starting water levels; gauges new, the a2p6 tour rings them).

| Id | Kind | Draft | Where (best guess) | Best guess | Owner |
|---|---|---|---|---|---|
| W-FR-a2p1-frame | frame | a. "Every storm is different. Which storms make the biggest floods, and which the smallest?" b. "Try different storms. What changes how big the flood gets?" | question card (flood-a2 deck, on a2p1) | **a** (b leans toward the procedure) | |
| W-FR-a2p1-aff-1 | affordance (rain, storm) | "To find out, you can change how hard it rains and how long the storm lasts." | question card | approve | |
| W-FR-a2p1-aff-2 | affordance (Graph, My runs) | "To compare floods, open the Graph after each run. Your runs are kept in My runs." | question card | approve | |
| W-FR-a2p6-frame | frame | a. "Can the same storm make a small flood one time and a big flood another?" b. "The storm stays the same here. What else could change the flood's size?" | page card + question card (G-4 A) | **a** (a puzzle; names no cause) | |
| W-FR-a2p6-aff-1 | affordance (Starting Water Level) | "To find out, you can change how full of water the ground and river are before the storm." | page card | approve (see note) | |
| W-FR-a2p6-aff-2 | affordance (Gauge 1–3) | "To see how high the river got, open Gauge 1, 2 or 3." | page card (the a2p6 tour then rings the three tabs) | approve | |

Notes. W-FR-a2p6-aff-1 names the page's variable; the page's own text already asks for three runs at different
starting water levels (PAGES.md 921–923), so it adds no answer, but the owner may prefer the softer "Before the rain
starts, the ground and river can already hold water." Re-open: on a2p6 the "Introduction" control re-opens the flood-a2
deck; with the frame chosen by page (section 11, item 2) its card shows a2p6's lines there.

## 6. Activity 3 — Permeability Problems. Question: "What makes floods change as a town grows into a city?"

a3p4 (present map, permeability layer; the page compares to a PICTURE of the past, PAGES.md 1199; since PA2 the Past
button is in the Maps tab). No tour (nothing new against a2p6).

| Id | Kind | Draft | Where (best guess) | Best guess | Owner |
|---|---|---|---|---|---|
| W-FR-a3p4-frame | frame | a. "Silverton grew into Silver City. Does the same storm flood it the same way?" b. "Same river, same storm, 100 years later. What is different, and why?" | question card | **a** | |
| W-FR-a3p4-aff-1 | affordance (Past button) | "To compare, open the Maps tab and press Past to run the same storm on Silverton." | question card **and** the invitation (section 10, I-a3p4) | approve | |
| W-FR-a3p4-aff-2 | affordance (Maps layers) | "To see what covers the ground, look at the Maps tab." | not shown (slide W-CX-a3p4-3 already reads the map) | drop | |
| W-FR-a3p4-aff-3 | affordance (Gauge 3) | "To see how high the river got near town, open Gauge 3." | question card | approve | |

Notes. Rejected: any line naming paving, roofs or "water cannot soak in" (ST-F-014's content). The Future button also
shows on a3p4 (cannot be hidden by URL, PA0 section 7); no line mentions it.

## 7. Activity 4 — Flood Hazards. Question: "What harm can floods do, and how can people reduce it?"

a4p5 (protect the hospital with levees; tour rings Levees), a4p7 (several levee plans; title "Can you protect
everyone?"). PA3 is combining them; if combined, the page shows both frames in order (a4p5's, then a4p7's as the
second stage) or a4p5's alone (owner's choice, H-a4 below).

| Id | Kind | Draft | Where (best guess) | Best guess | Owner |
|---|---|---|---|---|---|
| W-FR-a4p5-frame | frame | a. "The hospital is close to the river. How could the town keep it safe?" b. "Which places in Silver City are in harm's way?" | question card | **a** (the page's own task, PAGES.md 1665; names no tool) | |
| W-FR-a4p5-aff-1 | affordance (Levees) | "To protect a place, press Levees, then click a river bank." | question card (the a4p5 tour then rings Levees) | approve | |
| W-FR-a4p5-aff-2 | affordance (map places) | "To see who is in harm's way, look for the places named on the map." | question card | approve | |
| W-FR-a4p7-frame | frame | a. "Try your levees in different places. Who stays dry, and who does not?" b. "Can your levees keep everyone dry?" | page card (G-4 A; only if not combined) or second line on a4p5's card | **a** (b is the yes/no title rejected as a question) | |
| W-FR-a4p7-aff-1 | affordance (Restart, levees) | "To try another plan, press Restart and move your levees." | same as the frame | approve | |
| H-a4 | combined page | If a4p5 + a4p7 combine: show (A) both frames, a4p5's first; (B) a4p5's only. | — | **A** | |

Notes. Rejected: "Protecting one side sends water to the other side" (ST-F-023) and "Where levees go matters"
(ST-F-021, SW-F-021).

## 8. Activity 5 — Future Floods. Question: "How might flood risk for Silver City's people change in the next 100 years?"

a5p2 (present; heavy/long/high then extreme/very long/high), a5p4 (future; since PA2 the Present button), a5p5 (future,
10 levees; tour rings Levees). PA3 combines a5p4 + a5p5.

| Id | Kind | Draft | Where (best guess) | Best guess | Owner |
|---|---|---|---|---|---|
| W-FR-a5p2-frame | frame | a. "What could a storm bigger than any before do to Silver City?" b. "Future storms may be bigger. What would one do here?" | question card | **a** | |
| W-FR-a5p2-aff-1 | affordance (Extreme, Very Long) | "To find out, try the new Extreme rain and Very Long storm settings." | question card (replaces nothing; slide W-CX-a5p2-3 stays) | approve | |
| W-FR-a5p4-frame | frame | a. "Silver City keeps growing. In 100 years, will the same storm flood it the same way?" b. "Silver City, 100 years from now: what changes for the people who live here?" | page card + question card (G-4 A) | **a** (mirrors a3p4's frame one step later, on purpose) | |
| W-FR-a5p4-aff-1 | affordance (Present button) | "To compare, open the Maps tab and press Present to run the same storm on Silver City today." | page card **and** the invitation I-a5p4 | approve | |
| W-FR-a5p5-frame | frame | a. "You have 10 levees for the city of the future. Where would they keep the most people safe?" b. "Who would you protect first, and why?" | page card (only if not combined) or second line on a5p4's card | **a** (the page's own task, PAGES.md 2105) | |
| W-FR-a5p5-aff-1 | affordance (Levees counter) | "To plan, watch the number on Levees: it shows how many you have left." | same as the frame | approve | |

Notes. Within a5p4 "the same storm" holds on both maps (the page's URL `rainStrength` applies to both), but it is not
the same rain as a3p4's heavy (PA0 section 6, the authoring quirk); no line compares across those pages. No line
compares heavy with extreme on a5p4 or a5p5 (extreme is weaker there; CG-F1). PA0's a5p2 fix (a), a suggested third
run extreme / long / high for ST-F-026, is **not** drafted: it changes the page's instructions, and ST-F-026 is
`instructionCannotReveal` by the owner's ruling. Owner, if wanted: ____

## 9. The open page (no fixed question)

The frame is the student's own question (W-CQ-write, approved: "What question are you exploring?"). The draft
W-CQ-vars-prompt ("What will you change to find out?", OX3) is already purpose-first.

| Id | Kind | Draft | Where (best guess) | Best guess | Owner |
|---|---|---|---|---|---|
| W-CX-open-2-body (change) | affordance (all) | Approved today: "You can change the storm, how wet the ground is at the start, the map, and where levees go." Proposed: "To explore your question, you can change the storm, how wet the ground is at the start, the map, and where levees go." | open deck slide 2 (a change to an APPROVED row) | approve the change | |
| W-FR-open-aff-1 | affordance (Past / Present / Future) | "To compare times, open the Maps tab and press Past, Present or Future." | open deck slide 2, after the body | approve | |
| W-FR-open-aff-2 | affordance (notebook) | "To keep track, save your ideas and your runs in your notebook." | open deck slide 2 | approve | |
| W-FR-open-aff-3 | affordance (Lab tab) | "To see what happens under the ground, try the Lab tab." | open deck slide 2 (only where `companion=` gives the tab) | approve | |

Notes. `tour-open` stays wordless (OX-D14 (a)). The open deck has no question card; the lines go on slide 2, which
hands off to the question field.

## 10. Page invitations (with triggers)

| Id | Page | Line | Trigger | Where (best guess) | Best guess | Owner |
|---|---|---|---|---|---|---|
| I-a3p4 (CG-03) | a3p4 | W-FR-a3p4-aff-1: "To compare, open the Maps tab and press Past to run the same storm on Silverton." | The page's first run that ends by itself (`SimulationEnded`, reason `ByItself`) on the **present** map, when the record holds no run on the **past** map on a3p4. Once per page visit. Never during a run. Ends at the student's next act. | caption beside the Maps tab (G-3 A) + question card | approve | |
| I-a5p4 | a5p4 | W-FR-a5p4-aff-1: "To compare, open the Maps tab and press Present to run the same storm on Silver City today." | The same, with **future** for present and **present** for past, on a5p4 (or the combined page). | as I-a3p4 | approve | |

Rejected invitations: a2p1 "keep the rain the same and change only the storm" (names the procedure, LP-F-R3); a1p7
"look where the land is low" (names the answer); a4p7 "try the other bank" (leads to ST-F-023).

## 11. What changes in the code if approved (for the build unit)

1. **Words.** A new `framing` section in `docs/pedagogy/store/authored/scaffold-wording-flood.json` with rows
   `W-FR-*` (draft until approved), generated into contracts by `node scripts/pedagogy-scaffold-wording.mjs`. The open
   slide's change edits the approved row W-CX-open-2-body (owner's approval required; else leave it).
2. **Frame and affordance lines on the question card (G-1 A, G-2 A).** A new optional member on the curriculum's
   questions member, `questions.frames: { [page]: { frame: rowId; affordances: rowId[] } }` (contracts), one source
   for the card and, if G-1 B/C, the band. `features/context.ts` `resolveDeck` takes the page shown on and appends that
   page's rows to the question card's `sentences` after the question (each through `contextWords`, so a draft shows
   only with `drafts=1`). Named test edits in `features/context.test.ts`.
3. **Page cards (G-4 A).** Data only: `question: "a2"` on `flood-a2p6-card`, `"a5"` on `flood-a5p4-card`
   (`curricula/geo-flood-678/context.ts`); new page cards for a4p7 / a5p5 only if PA3 keeps them separate.
4. **Invitations (G-3 A).** A new gloss trigger kind in `GlossWhen` (`curricula/geo-flood-678/glosses.ts`):
   `{ runEnded: { period, unlessRunOn, pages } }`, read by `features/glosses.ts` from the `SimulationEnded` event and
   the record's runs (`activeTimePeriod`); anchor `maps-tab`. Glosses dispatch nothing and write nothing, so no new
   record entry. `scripts/pedagogy-glosses.mjs --check` must accept the new kind.
5. **Tour captions (only if G-2 B).** A **new action type** (e.g. `caption { anchor, row }`, tier `indicate`,
   `words: true`) in `packages/contracts/src/actions.ts` ACTION_SPECS, the script parser and a realiser that draws the
   row's words at the anchor; `features/tour.ts`'s wordless check changed to admit `caption` with a row id only (never
   free text); a per-activity caption table, since `floodPageTour` builds tours from per-affordance tours and the purpose
   is per question. **It shows words during a tour: an approved-wording risk and a reversal of plan 009 amendment 12
   and OD11.** Not the best guess.
6. **Not changed:** the opening (FLOOD_OPENING, captions, W7-caption), the wordless tours, the band (under G-1 A),
   claim records, situations rows, the engine. Nothing writes a new record entry, so replay
   (`2ba4fae3…`) and H2 (`646a7c5f…`) should not move; the build unit measures both, and any move is a bail-out to
   the owner.
7. **Noted, not changed:** `affordances-flood.json` `time-period` has `pages: []` though a3p4 and a5p4 show the
   buttons since PA2.

## 12. Rejected (so they are not re-proposed)

- **A frame line in the band under the question as the default** — the owner reserved that space for attached claims.
- **Captions on tours as the default** — reverses two owner rulings; reaches 4 pages, behind a switch not in the profile.
- **Purpose lines in every gloss** — late (after first use), and glosses are per curriculum, not per activity.
- **A feature-list slide ("What's new on this page")** — the owner's brief asks for affordances in service of the
  question, not as a list.
- **Lines that name a cause, a procedure or a statement** — rule 1 and rule 4 above; examples under each activity.
