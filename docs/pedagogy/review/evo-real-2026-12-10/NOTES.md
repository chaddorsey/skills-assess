# Notes: the real Evolution Readiness content as data (plan 028, unit QD, 2026-12-10)

Written for a reader with no conversation history. Nothing here is approved, placed in a store, or committed. This
folder holds new files only; no other file in the repository was changed.

**Background.** The repo's "Evolution Readiness" ("evo") curriculum was reconstructed without the real Concord
curriculum. On 2026-12-10 the real one was fetched (branch `er-teacher`, worktree
`/Users/chaddorsey/.hazbot-worktrees/er-teacher`). The owner ruled that the real content replaces ours wherever it has
its own. Every source below is a file of that worktree; the stills are on branch `er-pictures`
(`/Users/chaddorsey/.hazbot-worktrees/er-pictures`, `apps/activity/public/context/evolution-readiness/`).
Page ids are REAL page ids (`a<activity>p<page>`, as headed in `PAGES.md`). The 21 model pages, by activity:
a1 a1p3 a1p4; a2 a2p2 a2p7; a3 a3p2 a3p5; a4 a4p2 a4p3; a5 a5p2 a5p4; a6 a6p2 a6p4; a7 a7p3 a7p5; a8 a8p4 a8p6;
a9 a9p4 a9p5; a10 a10p5 a10p8 a10p9.

## The files

| File | What it is |
|---|---|
| `questions-real.json` | The ten real discovery questions, `CQ-E-a1` .. `CQ-E-a10`, verbatim from the Teacher Edition item named in `locator` (`te:E:<n>`), in the shape of `docs/pedagogy/store/authored/questions-flood.json` (plus `source`, `locator`, `basis`, `reading`). |
| `decks-real.json` | Ten intro decks `er-a1` .. `er-a10` (32 slides) and their 109 wording rows (`rows`): title, two sentences and alt text per slide. Each deck is mounted on its activity's first model page (`page`), re-openable on all of that activity's model pages (`reopenOn`), and ends on its central question (`question`). |
| `opening-real.json` | The three wonder questions of the lesson plan "Evolution: Life on Earth Story", and the first computer page's opening line, verbatim with source and locator. |
| `prompts-real.json` | A catalogue (decides nothing) of the 21 model pages: text blocks, numbered instructions, "Your challenge:" lines, questions, marked-correct choices, and the Teacher Edition items (exemplar, correctExplanation, teacherTip ...) verbatim. |
| `check.mjs` | The check described below. Run `node check.mjs` in this folder; exit 0 means every check passed. |

Verbatim means: the text occurs in its source file after whitespace is collapsed and the Markdown block-quote (`>`),
bullet (`*`) and bold (`**`) markers are removed. Where a source has a double space (te:E:5918 "mean?  How") the data
holds a single space.

## Central questions (File 1): which fail the reading bar (at most 25 words and 118 characters)

| Id | te item | Words / chars | Passes | studentForm (verbatim span of the real text) | Its words / chars |
|---|---|---|---|---|---|
| CQ-E-a1 | te:E:6313 | 28 / 147 | no | "What do they need to live?" | 6 / 26 |
| CQ-E-a2 | te:E:6136 | 32 / 195 | no | "Do all plant and animal “babies” look exactly like their parents?" | 11 / 65 |
| CQ-E-a3 | te:E:6315 | 26 / 163 | no | "How might differences in the offspring be related to its chances of survival in the same environment?" | 17 / 101 |
| CQ-E-a4 | te:E:6137 | 22 / 131 | no (chars only) | "How might differences in offspring be related to the offspring's chances of survival" (a FRAGMENT, see doubts) | 13 / 84 |
| CQ-E-a5 | te:E:6317 | 47 / 278 | no | "Are there ways that plants or animals can be different that you cannot easily see?" | 15 / 82 |
| CQ-E-a6 | te:E:5884 | 10 / 65 | yes | none needed | |
| CQ-E-a7 | te:E:6319 | 17 / 104 | yes | none needed | |
| CQ-E-a8 | te:E:5918 | 14 / 92 | yes | none needed | |
| CQ-E-a9 | te:E:6321 | 10 / 65 | yes | none needed | |
| CQ-E-a10 | te:E:5931 | 12 / 67 | yes | none needed | |

`text` is never shortened. The table in `docs/completion/028-TE.md` agrees with every item (checked by script: nine of the ten rows are contained in the table verbatim; a5 is quoted there as "R2's
question plus ...", and the Teacher Edition holds the full four-sentence text, which is what `text` has). Activity 10 is the open exploration: `a10p9` "Your own experiment" is its
free-play page (flagged in `CQ-E-a10.freePlayPage`); `a10p5` and `a10p8` are the two guided experiments.

## Decks (File 2)

Counts: 10 decks, 32 slides, 109 rows (32 titles, 64 sentences, 13 alt rows). Sources of the words are the real
Introduction page of each activity first, then the model pages' own text (instructions, "Your challenge:"), and for
a10 the two hypothesis pages that precede the model. Every title is a verbatim span of a real page heading or
sentence; every sentence is a verbatim span of the real text except one (below). No sentence is a combination of two
spans; where a row holds two sentences they are adjacent in the source.

**Pictures reused (13 slides):** a1-2 `i1-1`; a1-3 `i1-2`; a2-2 `i2-1`; a4-3 `i4-1`; a5-2 `i1-4`; a6-1 `i3-1`; a6-2
`i3-2`; a8-2 `i4-2`; a9-2 `i3-3`; a9-3 `i4-3-field` + `i4-3-graph`; a10-1 `open-1`; a10-2 `open-3`; a10-4 `open-2`.
Each is the still of the same model as the slide (`SOURCES.md` in er-pictures says which: i1-1 five-sunlight-one-plant;
i1-2 five-sunlight-three-plants; i2-1 field-three-plants-breed-true; i4-1 mountain-sunlight-variation; i1-4
five-water-three-plants; i3-1 and i3-2 rabbit-controllable; i4-2 dam-plants-rabbits; i3-3 hawk-controllable; i4-3
hawk-rabbit-evolution; open-1 and open-3 super-model-no-foxes). The alt row of a reused still is a NEW row id
(`W-CX-a<n>-<k>-alt`) holding the old row's text unchanged; `oldRowId` names the old row (e.g. `W-CX-i1-1-alt`),
`basis: "ours"`. Those alt texts were approved by the owner for the old slides (not for i4-3, re-captured after).
Doubt: i1-2 is a still of five-sunlight-three-plants and the real a1p4 model is the "-graph" version of it (same
field, plus a graph); a6-3 and a8-3 got no still for the same reason (a sibling model is not the model).

**Slides left without a picture (19; `picture: null`, `needsPicture` says what a still would show):**
a1-1 (real-world plants), a2-1 (empty Virtual Field), a2-3 (three-sunlight model; a2p7), a3-1 (parent and young with
different leaves), a3-2 (the NEW page a3p2, three-sunlight model), a3-3 (field-one-plant-variation; a3p5), a4-1 (a
real changing environment), a4-2 (field-one-plant-one-sunlight; a4p2), a5-1 (same-leaf plants), a5-3
(field-water-one-plant-variation; a5p4), a6-3 (rabbit-controllable-multi; a6p4), a7-1, a7-2, a7-3, a7-4 (all four
a7 slides: no old still was of the grass models), a8-1 (a real dam), a8-3 (dam-plants-rabbits-reverse; a8p6), a9-1 (a
hawk), a10-3 (the fox model; a10p8).

**Stills not reused:** `i1-3` (young plants browning, a1p4 model), `i2-2-summer`/`i2-2-winter` (seasons) and
`i2-3-parent`/`i2-3-young` (seed drop, young plants). The real pages that match them (A2P3 "Mystery plant life
cycle" for the last four) come AFTER the model in the real activity, so no intro slide uses them; the owner may want
a slide for A2P3. Old slide `i4-3` "Many years" and old `i3-3` "More to come" have no real counterpart and were
dropped, as were all old slide words (no old word was reused).

**Paraphrases: exactly one.** `W-CX-a8-1-s1`: "In this activity, you will explore how adding a dam to the Virtual
Ecosystem affects the plants and animals there." The real sentence (A8P1, the second paragraph's first sentence) is
21 words and 121 characters, 3 over the character bar, and ends "...living there." The one word "living" is dropped;
`paraphraseOf` holds the real sentence. Nothing else was shortened or reworded; sentences that did not fit were
replaced by another real sentence instead. One sentence row ends without its full stop because the real sentence
continues past a bracketed marker: `W-CX-a10-2-s2` "Your challenge: Run the model and test your hypothesis" (real
A10P5 continues "[8486decc-...]!"). One more drops a trailing parenthesis the same way: `W-CX-a4-3-s2` is the span
`Click the button for "Mountain height" to watch the mountains grow` (the real step continues "(remember: this would
take millions of years in real life).").

**Real sentences avoided because they say an individual adapts (owner rule), with locators.** I searched PAGES.md for
"adapt", "evolv" and "change" and avoided these, none of which appears in any row:
- A4P2: "For a population of plants or animals to evolve, it takes many, many years. One particular plant or animal doesn't change. For example, the plant on your teacher's desk does not grow bigger leaves if it needs more sun." (It DENIES that an individual changes; avoided anyway because the deck is not the place for it. It is the real source of ST-E-016/017/024.)
- A4P5 answer choice (a distractor): "The parent plants changed their leaf size to grow better in the new environment."
- A4P7: "The Leaf Size 5 plant was able to adapt to the change in the environment if the environment changed very slowly." and "The Leaf Size 5 plant evolved into two different plants, a larger leaf plant ... and a smaller leaf plant ..." (a singular kind of plant, not one plant).
- A5P3 correct answer: "Plant Z's offspring will adapt to living in other parts of the field." (offspring, but the answer-choice wording is the individual-adapts reading the owner rules out; recorded in `prompts-real.json` as it stands.)
- A8P1: "When the environment changes, plants and animals must adapt in order to survive." / "Along with the plants, the animals that eat those plants must change. If they cannot adapt, the population will die." (plural, but readable per animal.)
- A3P7: "variations within a population can help the population adapt to living in a different environment."
- A4P1: "plants and animals living in that environment must respond to those changes in order to stay alive" and "plants and animals can adapt to survive in the new environment over many generations".
- A4P8: "Over a long time, animal bodies can adapt to live in different environments."
- A1P1: "You will learn how plants are adapted to live in different environments." (plural and a state, not "adapts"; avoided as a precaution; the Introduction slide uses the sentence before it instead.)
- A7P2 / A7P3 / A9P5: "Plants and animals are adapted to survive best in certain environments", "There is one type of grass that is adapted to grow well in any level of water", "White rabbits are adapted to live in the snow" (kind-level, state; not used).
The a1-1 and a6-1 slides do say "you will help a rabbit survive" and "A healthy plant grows a flower"; neither says an
individual adapts, evolves or changes.

## Opening (File 3)

Wonder questions from `docs/inputs/teacher/evolution-readiness/gdoc-1JnWkpauNpASAgkTURbr5TKnSHSu8uZQMuNlJauLUHdc.txt`
(lesson plan "Evolution: Life on Earth Story", step 3 "Guided inquiry (Explore)", three bullets). All three pass the
bar: "Where did all life come from?" 6 words, 29 chars; "Why have some plants and animals died while others
survived?" 10 words, 60 chars; "Why are there so many different forms of life?" 9 words, 46 chars. The first computer
page line (A1P1, `a1p1`, the Introduction page, which is not a model page) is 14 words, 84 characters. In the lesson
plan the questions are for the TEACHER to have students "think about ... as they listen to the story"; the three are
a bulleted list in the source (the single paragraph in `docs/completion/028-TE.md` is that file's joining of them).

## Prompts (File 4)

21 pages, all present. Each question carries `markedCorrect` where PAGES.md marks one (multiple choice only); open
responses have none, and their Teacher Edition `exemplar` is attached. Teacher Edition items attached to a question's
`ref` are on that question; the rest (window shades, the model embed's tip) are in `teacherEditionOther`. Image
questions are `"(empty)"` in PAGES.md and kept so. Page texts keep the `[image ...]` markers of PAGES.md.

## Doubts (every one)

1. **CQ-E-a1 studentForm.** "What do they need to live?" names the model pages' subject best (what each plant needs: a
   different amount of sunlight) but "they" has no antecedent when the sentence stands alone. The self-contained
   alternative, "How are plants in deserts and forests alike and how are they different?" (13 words, 71 chars), is about
   deserts and forests, which no model page shows. Owner's choice.
2. **CQ-E-a4 studentForm is a fragment.** The real question is a single sentence (22 words, 131 chars, 13 over the
   character bar), so no whole sentence passes and a no-rewording rule leaves only a clipped span. The span chosen
   ends before "when there is a big change in the environment?", which is the part the model pages (a4p2 same light,
   a4p3 mountains) are about. Flag `studentFormIsFragment: true`. Owner's choice (a reworded form would break the rule).
3. **CQ-E-a3 and CQ-E-a5** choose the sentence that matches the pages (reasons in `studentFormWhy`); other sentences
   are defensible.
4. **Reading bar is not the repo's whole bar.** Only the per-string maxima (25 words, 118 characters) were checked; the
   statement table's mean-index bar (4.74) was not applied to the decks.
5. **Deck mount and the "later page" slides.** Each deck is on the activity's first model page but holds slides for
   later model pages of the same activity (a2-3, a3-3, a4-3, a5-3, a6-3, a7-3/4, a8-3, a10-3/4), as the old decks did
   (old `i1-4` "Later: water"). The owner may prefer them only when that page opens.
6. **Titles** are real page headings or spans of real sentences; two are activity names ("Natural Selection",
   "Predators and Prey") because the real Introduction pages are titled just "Introduction".
7. **a10-4 / `open-2`** is a still of our question band, not of the model (labels read "[draft]"; the typed question is
   an example). It is reused because a10p9 is the free-play page; it was approved only as an idea.
8. **Alt rows were not re-checked against the new slide's words.** They describe the still, so they still fit, except
   that i3-2's alt says "bar named Hunger" where the real a6p2 text says "slider"; and the i4-3 alt was never reviewed
   by the owner after the re-capture.
9. **Real text quirks kept verbatim in `prompts-real.json`:** "Artemesia" (A1P2), "as little as money as possible"
   (A5P4), duplicate "Embeddable" refs; none is in a deck row.
10. A5's te:E:6317 uses straight quotes around "babies", A2's te:E:6136 uses curly ones; both kept as in the file.
11. The table in `docs/completion/028-TE.md` agrees with the items for nine rows (script check); a5 is abbreviated there.

## Check output (`node check.mjs`, exit 0)

```
checked {"verbatimChecked":115,"sentenceRows":64,"titles":32,"ids":165,"pageIds":73,"prompts":73} unique ids 165
OK: all checks pass
```

What it verifies: every `basis: "verbatim"` text (questions, studentForms, deck rows, opening rows) occurs in its
source file after normalisation, and the one paraphrase's `paraphraseOf` does; every page id used (question pages,
deck mount and reopen pages, prompt pages) is one of the 21; every sentence row passes the bar (at most 25 words and
118 characters), every title is at most 6 words; every question passes or has a passing `studentForm`; the stored
reading numbers equal the recomputed ones; ids are unique across questions, decks, slides, rows and opening rows; each
slide's rows exist; each picture file exists in er-pictures; no deck row says an individual "adapts", "evolves" or
"changes to fit"; the prompts hold all 21 pages with verbatim texts, questions, choices and Teacher Edition fields.
Alt rows are reported but not gated (none is over the bar).
