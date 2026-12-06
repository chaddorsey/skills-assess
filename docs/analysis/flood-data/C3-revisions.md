# C3: revisions of coded answers, and what the student did between the two saves (aggregates only)

Plan 015, unit C3, run 2026-12-05 on the part of the coding that exists. Written by the C2/C3/D1/D2/B4b agent (Claude
Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. Aggregates only: no student id, no class
id, no student text; counts of 1 to 4 are written "fewer than 5"; "withheld" marks a second cell held back so that a
"fewer than 5" cell cannot be recovered from its row total; a header ending " (n)" is a count column. Tags: **measured**,
**coded**, **inferred**.

## Rescored 2026-12-05: multiple-choice item 22366 under the owner's ruling k3

On 2026-12-05 the owner ruled option 3 of 22366 ("Both sides") a defensible design, not wrong
(`docs/completion/OWNER-ANSWERS-2026-12-05.md`, item k3, "Treat as defensible"; rubric reading `owner-k3`).
`tools/flood-data/c1-keyed.mjs` now scores 22366 under that reading, and this document's multiple-choice tables were
regenerated from it (`node tools/flood-data/c1-keyed.mjs`, then `node tools/flood-data/c3-revisions.mjs --report`); the
table gains a `right→right` column for changes between the two correct options. **The earlier version of this document
used the literal key (option 2 only); the figures below are superseded.** Nothing outside the multiple-choice tables
and the finding that quotes them changed (the coded revisions do not read the key: `analysis/c3-out/revisions.jsonl`
is byte-identical before and after).

| figure (multiple-choice choice changes) | literal key (superseded) | owner-k3 (now) |
|---|---|---|
| all: wrong→right (n) | 167 | 151 |
| all: right→wrong (n) | 91 | 74 |
| all: right→right (n) (new column) | — | 33 |
| after new runs: wrong→right, right→wrong (n) | 71, 43 | 56, 30 |
| after new runs: right→right (n) | — | 28 |
| after a Flood Explorer visit without a run: wrong→right, right→wrong (n) | 51, 28 | 50, 24 |
| item 22366 (40 changes): wrong→right, right→wrong (n) | 19, 21 | fewer than 5, fewer than 5 |

## Method

- **What a revision is** (the episode rule of `C1-text-sizing.md` section 4, unchanged): consecutive saved versions of one
  answer are one episode unless 120 seconds or more separate them, a run-related Flood Explorer event lies between them,
  or the student saved another question between them; the last version of an episode is its settled answer; a **real
  revision** is a change of normalised text between the settled answers of two consecutive episodes, both non-empty. The
  merged code table holds every settled answer (C1 coded option B), so a revision is analysable when **both** settled
  answers carry a code.
- **Change in codes** (SCHEME section 10, computed field by field from the two code sets; no text re-read): per claim
  added, dropped, reversed, firmed or softened; correctness up, down, same, from or to blank, unclassifiable (either side
  cannot-tell); support strengthened, weakened, mixed or same (evidence level of the derived `support`, then
  `mechanism_stated`); observation added; the simulation named as the source, added; mechanism added; misconception
  appeared or gone; completeness more or fewer; no code change. **Direction** (exclusive, this unit's summary): improved
  (correctness up or from blank; or correctness the same and support strengthened, a misconception gone or more parts, and
  nothing worse); worsened (the mirror); mixed; claim changed with no better or worse; other field changed only; no code
  change; unclassifiable.
- **What happened between the two saves** (first that applies, window from the earlier settled save to the later one):
  **new runs** (a run started on any Flood Explorer placement; runs reconstructed from B0's records with the flood run
  lifecycle per page, which reproduces B1's 4,586 starts, 1,071 natural ends, 2,323 abandoned and 1,192 left open
  exactly); a **Flood Explorer visit, no run**; a **Lab-model visit** (any event on a2p5 or a3p2); **another page or
  question** (an event on another page, or a save of another question); **nothing recorded**. For new runs: whether a run
  in the window met the **seen-enough** condition (L3, B1 section 2) of a revealable claim the question carries (a natural
  end, or a cut whose outcome met the claim's group condition; ST-F-020 and ST-F-023 are left out, since our readers cannot
  derive them under any lens), and whether an **attended** signal occurred (tab, layer, time slider or pause events in the
  window).
- **Page visits** come from a new query, `tools/flood-data/c3-page-visits.sql` (events placed by interactive id, else by
  activity index and page; pointer events dropped; consecutive events on one page are a visit), written to
  `analysis/c3-out/page-visits.csv` (21,436 visits).
- **Multiple choice:** the same episode rule over the keyed items' versions (`c1-lib.mjs`), choice changes between
  consecutive settled answers with something chosen, scored from `analysis/c1-mc/keyed.jsonl`.
- **Error cases of the rule, against the codes:** each revision's boundary cause (pause only, another question saved, a
  simulation event) and its string change (extension, small edit with similarity 0.8 or more, rewrite). Computing the
  string change touches the two settled texts mechanically (prefix test and edit distance, as `C1-text-sizing.md` did);
  nothing is printed or written.
- Commands: `tools/flood-data/run.sh tools/flood-data/c3-page-visits.sql /Users/chaddorsey/hazbot-data/flood/analysis/c3-out/page-visits.csv`;
  `node tools/flood-data/c3-revisions.mjs --report`.

## Main findings

- **Revision is rare** (measured): 634 real revisions in 542 of 9,992 student-question answers with text on the 36 coded
  questions (5.4%), by 184 of 308 students. Both versions are coded for 366 (269 on fully coded questions, 97 on partly
  coded ones).
- **Most coded revisions change something, and change it for the better more often than for the worse** (coded, fully
  coded questions): of 269, 88 improved, 18 worsened, 86 changed no code, 46 cannot be classed (one side cannot-tell, mostly
  a fragment saved early). Claims are added far more often than dropped (84 against 6); support strengthens 48 times and
  weakens 13.
- **No simulation activity stands out before an improvement** (coded): improved after nothing recorded 27%, after
  another page or question 38%, after a Flood Explorer visit without a run 29%, after new runs 33% (43 revisions), after a
  run that met the seen-enough condition of a claim the question carries 29% (21 revisions). The intervals overlap
  everywhere. New runs come before only 43 of 269 coded revisions on fully coded questions.
- **Multiple-choice changes move toward the key, most after runs** (measured, keyed items): 452 choice changes; after new
  runs 56 wrong to right against 30 right to wrong (174 changes, 28 more of them between the two correct options of
  22366); after a visit without a run 50 against 24; after another page 33 against 16. 22300 accounts for many
  right-to-wrong changes (students change their minds against the key in both directions). 22366's changes are now
  mostly between its two correct options: the owner ruled "Both sides" a defensible design (k3; note "Rescored
  2026-12-05" above).
- **The episode rule holds up against the codes** (coded): boundaries set by a pause alone yield code changes in most
  cases (extension after a pause: 70% change a code), so the 120-second rule is not mainly splitting one thought in two;
  small edits rarely change a code whatever decided the boundary (63% to 88% no code change).

## Tables (generated)

<!-- BEGIN GENERATED TABLES -->

### Coverage of revisions

Consecutive settled answers (episode ends) in the merged table: 1934. Real revisions (both non-empty, normalised text differs): 634. With both versions coded: 366.

| Q | coding | real revisions (n) | both versions coded (n) | students with a coded revision (n) |
|---|---|---|---|---|
| 22247 | fully | 20 | 20 | 17 |
| 22250 | fully | 38 | 38 | 35 |
| 22255 | fully | 25 | 25 | 24 |
| 22256 | fully | fewer than 5 | fewer than 5 | fewer than 5 |
| 22258 | fully | 18 | 18 | 16 |
| 22260 | fully | 19 | 19 | 17 |
| 22268 | fully | 29 | 29 | 25 |
| 22269 | fully | 25 | 25 | 22 |
| 22276 | fully | 13 | 13 | 13 |
| 22293 | fully | 5 | 5 | 5 |
| 22295 | partly | 24 | 16 | 13 |
| 22301 | fully | 6 | 6 | 6 |
| 22305 | fully | 10 | 10 | 6 |
| 22320 | fully | 21 | 21 | 17 |
| 22326 | partly | 14 | 5 | 5 |
| 22327 | partly | 30 | 15 | 12 |
| 22329 | partly | 26 | 7 | 7 |
| 22332 | partly | 10 | fewer than 5 | fewer than 5 |
| 22348 | partly | 6 | fewer than 5 | fewer than 5 |
| 22355 | fully | 11 | 11 | 8 |
| 22357 | fully | 25 | 25 | 22 |
| 22358 | partly | 30 | 15 | 13 |
| 22360 | fully | fewer than 5 | fewer than 5 | fewer than 5 |
| 22361 | partly | 12 | 10 | 9 |
| 22362 | fully | fewer than 5 | fewer than 5 | fewer than 5 |
| 22367 | partly | 27 | fewer than 5 | fewer than 5 |
| 22368 | partly | 7 | fewer than 5 | fewer than 5 |
| 22370 | partly | 19 | fewer than 5 | fewer than 5 |
| 22376 | partly | 18 | fewer than 5 | fewer than 5 |
| 22379 | partly | 27 | 8 | 8 |
| 22381 | not coded | fewer than 5 | 0 | 0 |
| 22384 | partly | 21 | fewer than 5 | fewer than 5 |
| 22390 | partly | 47 | fewer than 5 | fewer than 5 |
| 22392 | partly | 12 | 0 | 0 |
| 22393 | partly | 14 | 0 | 0 |
| 22397 | partly | 11 | 0 | 0 |
| 22403 | partly | 7 | 0 | 0 |

### What changed in the codes (coded revisions; flags are not exclusive)

|  | revisions (n) | claim added (n) | claim dropped (n) | claim reversed (n) | correctness up (n) | correctness down (n) | correctness same (n) | support strengthened (n) | support weakened (n) | support same (n) | observation added (n) | simulation named, added (n) | mechanism added (n) | no code change (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| fully coded questions | 269 | 84 | 6 | fewer than 5 | 59 | 7 | 157 | 48 | 13 | 208 | 22 | 8 | 32 | 86 |
| partly coded questions (sample) | 97 | 36 | 5 | 0 | 13 | fewer than 5 | 55 | 32 | fewer than 5 | 63 | 18 | 9 | 18 | 24 |
| 22247 (fully) | 20 | 7 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 10 | 5 | fewer than 5 | 13 | 0 | 0 | 5 | fewer than 5 |
| 22250 (fully) | 38 | 10 | 0 | 0 | 8 | 0 | 20 | 12 | fewer than 5 | 25 | 9 | fewer than 5 | 7 | 11 |
| 22255 (fully) | 25 | 7 | 0 | 0 | fewer than 5 | 0 | 15 | 6 | fewer than 5 | 18 | fewer than 5 | 0 | fewer than 5 | 6 |
| 22256 (fully) | fewer than 5 | 0 | 0 | 0 | 0 | 0 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | 0 | 0 | 0 |
| 22258 (fully) | 18 | 6 | 0 | 0 | 5 | 0 | 11 | fewer than 5 | fewer than 5 | 14 | fewer than 5 | 0 | fewer than 5 | 8 |
| 22260 (fully) | 19 | 7 | 0 | 0 | 5 | fewer than 5 | 10 | fewer than 5 | 0 | 15 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22268 (fully) | 29 | 11 | 0 | 0 | fewer than 5 | 0 | 14 | fewer than 5 | fewer than 5 | 23 | fewer than 5 | fewer than 5 | fewer than 5 | 10 |
| 22269 (fully) | 25 | 6 | fewer than 5 | 0 | 6 | 0 | 18 | fewer than 5 | fewer than 5 | 21 | fewer than 5 | fewer than 5 | fewer than 5 | 11 |
| 22276 (fully) | 13 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 7 | fewer than 5 | 0 | 10 | 0 | 0 | fewer than 5 | fewer than 5 |
| 22293 (fully) | 5 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | 5 | 0 | 0 | 0 | fewer than 5 |
| 22295 (partly) | 16 | 10 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 8 | 6 | fewer than 5 | 9 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22301 (fully) | 6 | 0 | 0 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 5 | 0 | fewer than 5 | 0 | fewer than 5 |
| 22305 (fully) | 10 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | 8 | 0 | fewer than 5 | 9 | 0 | 0 | 0 | fewer than 5 |
| 22320 (fully) | 21 | 10 | 0 | fewer than 5 | 9 | fewer than 5 | 11 | 6 | fewer than 5 | 14 | 0 | fewer than 5 | 6 | 9 |
| 22326 (partly) | 5 | 0 | 0 | 0 | 0 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | fewer than 5 |
| 22327 (partly) | 15 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 7 | fewer than 5 | 0 | 13 | fewer than 5 | fewer than 5 | fewer than 5 | 5 |
| 22329 (partly) | 7 | 0 | 0 | 0 | 0 | 0 | 6 | fewer than 5 | 0 | 6 | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| 22332 (partly) | fewer than 5 | fewer than 5 | 0 | 0 | 0 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | fewer than 5 |
| 22348 (partly) | fewer than 5 | 0 | 0 | 0 | 0 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | fewer than 5 |
| 22355 (fully) | 11 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 9 | fewer than 5 | 0 | 10 | 0 | 0 | fewer than 5 | fewer than 5 |
| 22357 (fully) | 25 | 8 | fewer than 5 | 0 | 8 | fewer than 5 | 15 | fewer than 5 | fewer than 5 | 23 | fewer than 5 | 0 | 0 | 11 |
| 22358 (partly) | 15 | 10 | 0 | 0 | fewer than 5 | 0 | 7 | 9 | 0 | 6 | 5 | fewer than 5 | 6 | fewer than 5 |
| 22360 (fully) | fewer than 5 | 0 | 0 | 0 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | fewer than 5 | 0 | fewer than 5 |
| 22361 (partly) | 10 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 6 | fewer than 5 | 0 | 6 | fewer than 5 | 0 | fewer than 5 | 0 |
| 22362 (fully) | fewer than 5 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 0 | 0 | 0 | fewer than 5 | 0 | 0 | 0 | 0 |
| 22367 (partly) | fewer than 5 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 0 | 0 | 0 | fewer than 5 |
| 22368 (partly) | fewer than 5 | fewer than 5 | 0 | 0 | 0 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 0 | 0 | 0 |
| 22370 (partly) | fewer than 5 | fewer than 5 | 0 | 0 | 0 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| 22376 (partly) | fewer than 5 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 |
| 22379 (partly) | 8 | fewer than 5 | 0 | 0 | 0 | 0 | 5 | fewer than 5 | 0 | 7 | 0 | 0 | fewer than 5 | fewer than 5 |
| 22381 (not coded) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 22384 (partly) | fewer than 5 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | fewer than 5 |
| 22390 (partly) | fewer than 5 | fewer than 5 | 0 | 0 | 0 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | 0 |
| 22392 (partly) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 22393 (partly) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 22397 (partly) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 22403 (partly) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### The episode rule against the codes (its error cases)

| boundary decided by | string change | coded revisions (n) | no code change (n) | share with no code change |
|---|---|---|---|---|
| pause only | extension | 61 | 18 | 30% (20%–42%) |
| pause only | small edit | 8 | 7 | 50% or more |
| pause only | rewrite | 21 | fewer than 5 | — |
| another question saved | extension | 49 | 9 | 18% (10%–31%) |
| another question saved | small edit | 27 | 17 | 63% (44%–78%) |
| another question saved | rewrite | 41 | 7 | 17% (9%–31%) |
| simulation event | extension | 66 | 17 | 26% (17%–37%) |
| simulation event | small edit | 16 | 11 | 69% (44%–86%) |
| simulation event | rewrite | 77 | 20 | 26% (17%–37%) |

### Cross-table, fully coded questions: what happened between the two saves, by direction of change

| what happened between | revisions (n) | improved (n) | worsened (n) | mixed (n) | claim changed, no better or worse (n) | other field changed only (n) | no code change (n) | unclassifiable (n) |
|---|---|---|---|---|---|---|---|---|
| nothing recorded | 62 | 17 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 21 | 18 |
| another page or question | 92 | 35 | 11 | 0 | fewer than 5 | withheld | 27 | 9 |
| Lab-model visit | fewer than 5 | fewer than 5 | 0 | 0 | 0 | 0 | fewer than 5 | fewer than 5 |
| Flood Explorer visit, no run | 68 | 20 | withheld | 0 | fewer than 5 | 8 | 24 | 9 |
| new runs | 43 | 14 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 13 | 9 |
| all | 269 | 88 | 18 | fewer than 5 | withheld | 23 | 86 | 46 |

### Cross-table, partly coded questions (random sample of texts; provisional)

| what happened between | revisions (n) | improved (n) | worsened (n) | mixed (n) | claim changed, no better or worse (n) | other field changed only (n) | no code change (n) | unclassifiable (n) |
|---|---|---|---|---|---|---|---|---|
| nothing recorded | 26 | 11 | 0 | 0 | 0 | fewer than 5 | 8 | withheld |
| another page or question | 23 | 6 | fewer than 5 | 0 | 0 | fewer than 5 | 5 | 7 |
| Lab-model visit | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Flood Explorer visit, no run | 39 | 11 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | 10 | 11 |
| new runs | 9 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 |
| all | 97 | 30 | fewer than 5 | fewer than 5 | fewer than 5 | 8 | 24 | 26 |

### Per question: what happened between (rows) and improved / worsened / no change (cells: improved · worsened · no code change · other)

| Q | coding | nothing recorded | another page or question | Lab-model visit | Flood Explorer visit, no run | new runs |
|---|---|---|---|---|---|---|
| 22247 | fully | fewer than 5 · 0 · fewer than 5 · fewer than 5 | fewer than 5 · 0 · 0 · fewer than 5 | 0 | 0 · fewer than 5 · 0 · fewer than 5 | fewer than 5 · 0 · fewer than 5 · 5 |
| 22250 | fully | 0 · 0 · fewer than 5 · fewer than 5 | fewer than 5 · 0 · fewer than 5 · fewer than 5 | 0 | 9 · 0 · 9 · 8 | fewer than 5 · 0 · 0 · fewer than 5 |
| 22255 | fully | fewer than 5 · 0 · 0 · fewer than 5 | 8 · fewer than 5 · 6 · fewer than 5 | 0 | 0 · fewer than 5 · 0 · 0 | 0 |
| 22256 | fully | 0 | 0 · fewer than 5 · 0 · 0 | 0 | 0 | 0 |
| 22258 | fully | fewer than 5 · 0 · fewer than 5 · fewer than 5 | fewer than 5 · fewer than 5 · 6 · fewer than 5 | 0 | fewer than 5 · 0 · 0 · 0 | 0 |
| 22260 | fully | fewer than 5 · 0 · 0 · fewer than 5 | fewer than 5 · fewer than 5 · fewer than 5 · fewer than 5 | 0 | 0 · 0 · 0 · fewer than 5 | 0 |
| 22268 | fully | 0 · 0 · 5 · fewer than 5 | 0 | 0 | fewer than 5 · 0 · fewer than 5 · fewer than 5 | 5 · fewer than 5 · fewer than 5 · 6 |
| 22269 | fully | fewer than 5 · 0 · fewer than 5 · 0 | fewer than 5 · 0 · 0 · 0 | 0 | 5 · 0 · 6 · fewer than 5 | fewer than 5 · 0 · fewer than 5 · fewer than 5 |
| 22276 | fully | fewer than 5 · 0 · fewer than 5 · fewer than 5 | fewer than 5 · fewer than 5 · fewer than 5 · 0 | 0 | 0 · 0 · 0 · fewer than 5 | 0 |
| 22293 | fully | 0 | 0 | fewer than 5 · 0 · fewer than 5 · fewer than 5 | 0 · 0 · fewer than 5 · 0 | 0 · 0 · fewer than 5 · 0 |
| 22295 | partly | 0 · 0 · fewer than 5 · fewer than 5 | fewer than 5 · 0 · 0 · 0 | 0 | fewer than 5 · 0 · 0 · 8 | 0 · fewer than 5 · 0 · 0 |
| 22301 | fully | 0 · fewer than 5 · 0 · 0 | fewer than 5 · fewer than 5 · fewer than 5 · 0 | 0 | fewer than 5 · fewer than 5 · 0 · 0 | 0 |
| 22305 | fully | fewer than 5 · 0 · fewer than 5 · fewer than 5 | fewer than 5 · fewer than 5 · 0 · 0 | 0 | 0 · 0 · 0 · fewer than 5 | 0 |
| 22320 | fully | fewer than 5 · 0 · 5 · 0 | fewer than 5 · fewer than 5 · fewer than 5 · fewer than 5 | fewer than 5 · 0 · 0 · 0 | 0 · 0 · fewer than 5 · 0 | fewer than 5 · 0 · 0 · 0 |
| 22326 | partly | fewer than 5 · 0 · fewer than 5 · fewer than 5 | 0 · 0 · fewer than 5 · 0 | 0 | 0 | 0 |
| 22327 | partly | fewer than 5 · 0 · fewer than 5 · fewer than 5 | 0 · fewer than 5 · fewer than 5 · fewer than 5 | 0 | fewer than 5 · 0 · fewer than 5 · fewer than 5 | 0 · 0 · 0 · fewer than 5 |
| 22329 | partly | 0 · 0 · fewer than 5 · 0 | fewer than 5 · 0 · 0 · 0 | 0 | 0 · 0 · fewer than 5 · fewer than 5 | fewer than 5 · 0 · 0 · fewer than 5 |
| 22332 | partly | 0 · 0 · 0 · fewer than 5 | 0 · 0 · fewer than 5 · 0 | 0 | 0 | 0 · 0 · fewer than 5 · 0 |
| 22348 | partly | fewer than 5 · 0 · 0 · fewer than 5 | 0 | 0 | 0 · 0 · fewer than 5 · 0 | 0 |
| 22355 | fully | fewer than 5 · 0 · 0 · 0 | 0 · 0 · fewer than 5 · fewer than 5 | 0 | 0 · 0 · 0 · fewer than 5 | 0 · 0 · fewer than 5 · 0 |
| 22357 | fully | 0 · 0 · fewer than 5 · fewer than 5 | 6 · fewer than 5 · fewer than 5 · 0 | 0 | fewer than 5 · fewer than 5 · 5 · 0 | 0 · 0 · fewer than 5 · 0 |
| 22358 | partly | fewer than 5 · 0 · fewer than 5 · 0 | 0 · 0 · 0 · fewer than 5 | 0 | 5 · 0 · fewer than 5 · fewer than 5 | 0 · 0 · 0 · fewer than 5 |
| 22360 | fully | 0 | 0 | 0 | 0 | fewer than 5 · 0 · fewer than 5 · 0 |
| 22361 | partly | fewer than 5 · 0 · 0 · fewer than 5 | fewer than 5 · 0 · 0 · fewer than 5 | 0 | fewer than 5 · 0 · 0 · fewer than 5 | 0 |
| 22362 | fully | 0 | fewer than 5 · 0 · 0 · 0 | 0 | 0 | 0 |
| 22367 | partly | 0 · 0 · fewer than 5 · 0 | 0 · fewer than 5 · 0 · fewer than 5 | 0 | 0 · 0 · fewer than 5 · 0 | 0 |
| 22368 | partly | 0 | 0 | 0 | 0 | 0 · fewer than 5 · 0 · 0 |
| 22370 | partly | 0 | 0 · 0 · 0 · fewer than 5 | 0 | 0 · 0 · fewer than 5 · 0 | 0 |
| 22376 | partly | fewer than 5 · 0 · 0 · 0 | fewer than 5 · 0 · fewer than 5 · 0 | 0 | 0 · 0 · fewer than 5 · 0 | 0 |
| 22379 | partly | fewer than 5 · 0 · 0 · 0 | fewer than 5 · 0 · fewer than 5 · fewer than 5 | 0 | fewer than 5 · 0 · fewer than 5 · fewer than 5 | 0 · 0 · 0 · fewer than 5 |
| 22381 | not coded | 0 | 0 | 0 | 0 | 0 |
| 22384 | partly | fewer than 5 · 0 · 0 · 0 | 0 | 0 | 0 · 0 · fewer than 5 · 0 | 0 |
| 22390 | partly | 0 | 0 | 0 | 0 · 0 · 0 · fewer than 5 | fewer than 5 · 0 · 0 · 0 |
| 22392 | partly | 0 | 0 | 0 | 0 | 0 |
| 22393 | partly | 0 | 0 | 0 | 0 | 0 |
| 22397 | partly | 0 | 0 | 0 | 0 | 0 |
| 22403 | partly | 0 | 0 | 0 | 0 | 0 |

### Revisions that followed a seen-enough run (L3) for a claim the question carries

Of 52 coded revisions with new runs between the saves, 26 had a run between that met the seen-enough condition of at least one claim the question carries (natural end, or a cut whose outcome met the claim's group condition, B1 section 2); 17 of those on the question's own placement. Questions carrying no revealable claim are left out (seen-enough undefined).

|  | revisions (n) | improved (n) | worsened (n) | mixed (n) | claim changed, no better or worse (n) | other field changed only (n) | no code change (n) | unclassifiable (n) |
|---|---|---|---|---|---|---|---|---|
| new runs, seen-enough for a carried claim | 26 | 6 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 9 | fewer than 5 |
| new runs, none seen-enough | 21 | 9 | 0 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 5 |
| new runs, attended signal between | 36 | 12 | fewer than 5 | fewer than 5 | fewer than 5 | 5 | 9 | 5 |
| new runs, no attended signal | 16 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 5 | 6 |

| questions in the seen-enough rows | coding | revisions (n) |
|---|---|---|
| 22247 | fully | fewer than 5 |
| 22250 | fully | fewer than 5 |
| 22268 | fully | 7 |
| 22269 | fully | fewer than 5 |
| 22293 | fully | fewer than 5 |
| 22295 | partly | fewer than 5 |
| 22327 | partly | fewer than 5 |
| 22332 | partly | fewer than 5 |
| 22355 | fully | fewer than 5 |
| 22358 | partly | fewer than 5 |
| 22360 | fully | fewer than 5 |
| 22368 | partly | fewer than 5 |

### Share improved, by what happened between (rates with Wilson intervals)

| what happened between | fully coded: improved | fully coded: no code change | partly coded: improved |
|---|---|---|---|
| nothing recorded | 17 of 62 = 27.4% (18%–40%) | 21 of 62 = 33.9% (23%–46%) | 11 of 26 = 42.3% (26%–61%) |
| another page or question | 35 of 92 = 38.0% (29%–48%) | 27 of 92 = 29.3% (21%–39%) | 6 of 23 = 26.1% (13%–46%) |
| Lab-model visit | n fewer than 5 | n fewer than 5 | — |
| Flood Explorer visit, no run | 20 of 68 = 29.4% (20%–41%) | 24 of 68 = 35.3% (25%–47%) | 11 of 39 = 28.2% (17%–44%) |
| new runs | 14 of 43 = 32.6% (20%–47%) | 13 of 43 = 30.2% (19%–45%) | fewer than 5 of 9 |
| new runs, seen-enough for a carried claim | 6 of 21 = 28.6% (14%–50%) | 8 of 21 = 38.1% (21%–59%) | 0 of 5 = 0.0% (0%–43%) |

### Multiple choice and fill-in: choice changes between settled answers (same episode rule), by what happened between

Choice changes between consecutive settled answers on keyed items: 452, by 191 students, on 26 items. Fill-in items are left out (no choice set).

| what happened between | changes (n) | wrong→right (n) | partly→right (n) | wrong→partly (n) | right→wrong (n) | right→partly (n) | partly→wrong (n) | wrong→wrong (n) | partly→partly (n) | right→right (n) | no key (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| nothing recorded | 13 | 7 | 0 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| another page or question | 107 | 33 | 9 | fewer than 5 | 16 | 0 | 0 | 13 | 16 | 0 | 16 |
| Lab-model visit | 7 | 5 | 0 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 0 | 0 |
| Flood Explorer visit, no run | 151 | 50 | 12 | fewer than 5 | 24 | fewer than 5 | fewer than 5 | 23 | 22 | 5 | 9 |
| new runs | 174 | 56 | 8 | 0 | 30 | 0 | 0 | 27 | 12 | 28 | 13 |
| new runs, seen-enough for a claim the item indicates | 56 | 20 | 7 | 0 | 14 | 0 | 0 | 13 | fewer than 5 | 0 | 0 |
| all | 452 | 151 | 29 | 6 | 74 | fewer than 5 | fewer than 5 | 65 | 51 | 33 | 39 |

| item | changes (n) | wrong→right (n) | right→wrong (n) | with new runs between (n) |
|---|---|---|---|---|
| 22246 | 19 | 13 | 5 | 6 |
| 22249 | 11 | 0 | 0 | 6 |
| 22251 | 18 | 16 | 0 | 6 |
| 22252 | 13 | 13 | 0 | fewer than 5 |
| 22259 | 7 | 0 | 0 | 0 |
| 22266 | 14 | 10 | fewer than 5 | 11 |
| 22267 | 11 | 7 | fewer than 5 | 8 |
| 22273 | fewer than 5 | fewer than 5 | 0 | 0 |
| 22290 | 7 | 5 | fewer than 5 | 0 |
| 22298 | 56 | 12 | 6 | 27 |
| 22299 | 37 | fewer than 5 | 0 | 10 |
| 22300 | 57 | 20 | 22 | 23 |
| 22303 | 10 | fewer than 5 | 0 | 0 |
| 22304 | 9 | fewer than 5 | 5 | 0 |
| 22323 | 21 | 7 | 9 | 6 |
| 22324 | 5 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22325 | 5 | fewer than 5 | fewer than 5 | 0 |
| 22328 | 7 | 0 | 0 | fewer than 5 |
| 22354 | 12 | 7 | fewer than 5 | 0 |
| 22366 | 40 | fewer than 5 | fewer than 5 | 30 |
| 22369 | 14 | 0 | 0 | 5 |
| 22375 | 41 | 0 | 0 | 10 |
| 22378 | 23 | 15 | 8 | 17 |
| 22383 | 5 | 5 | 0 | fewer than 5 |
| 22385 | 7 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22388 | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
<!-- END GENERATED TABLES -->

## Coverage and reliability

- Revisions on fully coded questions (269) are findings; those on partly coded questions (97) are a sample in which a
  revision is analysable only if **both** settled texts fell into the coded sample, so their share of a question's
  revisions (5 of 14 on 22326, 15 of 30 on 22358) is not a random draw of revisions; they are reported apart and are
  provisional. In activity 5 only 22379 has more than a handful of analysable revisions (8); the other activity-5 questions have
  fewer than 5 each, or none.
- Agreement is measured on six questions only (C2's coverage section): 22268 and 22293 among the questions with fully
  coded revisions here. A revision's direction combines several fields; a coder difference on any of them on either side
  shows as a change. **No agreement has been measured on code changes**: the pilots coded distinct texts, not pairs.
- Counts per cell are small; the cross-tables are descriptive.

## Known weaknesses

- Clocks: saves use the server's time; record events use the client clock (A0: 96.9% within 5 s). An event within
  seconds of a save can fall on the wrong side.
- "Unclassifiable" (46 on fully coded questions) is mostly an early fragment coded cannot-tell; SCHEME section 10 makes it
  unclassifiable rather than "improved", which understates improvement.
- Rewrites inside an episode (7% of within-episode pairs, `C1-text-sizing.md`) are not coded and so never appear as
  revisions.
- The seen-enough flag uses the run's group condition and the logged outcome only; a natural end counts for every group
  (every lens reads it).
- "Another page or question" includes another question on the same page (22268 and 22269 share a2p1).
- Lab-model visits come before fewer than 5 coded revisions: the Lab pages hold one coded question each (22293; 22320 is on
  a3p3).

## What this means for the engine and the claim-testing paths (inferred)

- **Unaided students almost never go back.** About one answer in twenty is revised, and runs come before a sixth of the
  coded revisions. Revisiting a claim after new evidence does not happen on its own; if the engine wants revision as
  evidence of critical thinking (plan 010's E6), it has to create the moment: after a seen-enough run on a claim the student
  has already written about, show them their earlier statement and ask whether the run agrees.
- **A run alone does not improve an answer more than leaving the page does.** The unaided data gives no reason to expect a
  run to change a written claim by itself; the change has to be prompted and tied to the claim (ask for the evidence, pose
  the statement).
- **Multiple-choice re-answers after runs lean right.** A cheap, checkable elicitation (a choice, then "run it and see")
  produces more wrong-to-right than right-to-wrong changes after runs; it is a candidate for the "predict, run, revisit"
  path, recorded as a revision with the run that preceded it.
- **The revision rule is usable as the engine's notion of "a new answer"** (a pause of two minutes, a run, or another
  answer between), so the record can stamp each settled answer with what preceded it.
