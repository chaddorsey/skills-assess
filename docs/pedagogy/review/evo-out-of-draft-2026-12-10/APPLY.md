# Applying the owner's Evolution Readiness sign-off (taking content out of draft)

Written 2026-12-10 by a research agent (Claude Opus 5.5), read-only, against `main` at
`9d9d44dfcdcb7e4f83373ce1f8772fc1d8bdfd4d`. It says how to apply the owner's answers on the sign-off page
(`docs/pedagogy/review/evo-out-of-draft-2026-12-10/page/`, rows from `items.json` and `extra-sections.json` beside
this file). It decides nothing for the owner: where an answer is needed that the page does not give, it says
"bail out and report — do not decide".

**Marks.** `[V file:line]` or `[V file fn]`: verified by reading that code on 2026-12-10. `[I]`: inferred, not run or
not read end to end. Nothing here was executed except `node scripts/pedagogy-statements-table.mjs --module evo
--check` (exit 0) and greps.

**Governing documents.** Plan 023 (`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`), decisions
D3 (every content member PROPOSED; only the owner's marks change a status), D4, D11, D15, section 8 "Gates". The one
approval mechanism that exists today: `docs/completion/026-OWNER-ANSWERS-2026-12-10.md`, `026-S2.md`, `026-FINAL.md`.
Where this file and plan 023 differ, plan 023 and the owner's answers win.

---

## 0. Preconditions and order of operations

### 0.1 Where to work

- **Never in `/Users/chaddorsey/Dropbox/dev/hazbot`** (plan 023 section 8: "commits by path … never in
  /Users/chaddorsey/Dropbox/dev/hazbot"). Plan 026 precedent [V 026-FINAL.md "Plan" and "Gates" sections]: a worktree
  from `main`, work and commit there, gates there, then one `git -C /Users/chaddorsey/Dropbox/dev/hazbot merge --no-ff
  <branch>` after `git -C /Users/chaddorsey/Dropbox/dev/hazbot status --short` prints nothing.
- Make it: `git -C /Users/chaddorsey/Dropbox/dev/hazbot worktree add /Users/chaddorsey/.hazbot-worktrees/evo-signoff -b
  evolution-readiness-signoff main`.
- Set it up exactly as plan 025's "Setting up the worktree" says
  (`docs/plans/2026-12-10-025-feat-evolution-readiness-replay-and-saved-runs-plan.md`, lines 228–243): `npm ci`; `npm ci`
  in `tools/populations-build`; copy `upstream/` and the four other bundles from
  `/Users/chaddorsey/.hazbot-worktrees/evo-curr` (or `evo-shared-edits`); `npm run upstream:sync -- evolution-readiness`;
  `npm run build:sim -- evolution-readiness`. Pick a free `PORT` for the queue (5392 and 5391 were used before).
- Commit by path only: `git add -- <path> <path> …`. Never `git add -A` (blocked by this repo's rules: thousands of
  unrelated tracked files). Message prefix `feat(evo-signoff):` / `docs(evo-signoff):`.
- Before editing, run gate N and the two pins on the untouched worktree and record them (plan 026 S0 precedent). The
  last recorded pins are replay sha1 `63b903c0bc9c6e8f52d9b4518267c2f6a187923a` and flood H2
  `cdd032f38a140ade9ff38dda8ef67aef774323b3` (`026-FINAL.md`, measured at `5c31ac5c`); `main` has since merged NB2, so
  **the values measured at the new base are the ones to hold**.

### 0.2 The owner's answers: save and normalise

The page does not export `{decision, newWording, note, at}` directly [V `page/template.html` lines 149–184, 312–316]:
"Copy all answers as JSON" gives `{read: <iso>, answers: {<id>: {id, choice, note, edit, at}}}`, plus entries
`"section--<section id>": {choice: "approve-unflagged"}`. The page's own rule for what a row's answer is
[V template.html `effective`]: the row's own `choice` if set; else, if the row has no `flag` and no `choices` and its
section entry is `approve-unflagged`, **approve (inherited)**; else **no answer**.

1. Save the owner's export verbatim as `docs/pedagogy/review/answers-<date>-evo/responses-raw.json` (folder named as
   the flood precedents `docs/pedagogy/review/answers-2026-12-01-flood/`; do not write into this folder, which another
   agent owns).
2. Write `docs/pedagogy/review/answers-<date>-evo/responses.json` keyed by row id, one entry per row of
   `items.json` + `extra-sections.json`: `{decision, newWording, note, at, inherited}` where `decision` is `choice`
   (`approve` | `edit` | `reject`, or the row's own choice id such as `yes`/`no` for rows with `choices`), `newWording`
   is `edit` (empty string if none), `inherited: true` when it came from the section default. A row with no answer gets
   `decision: null`. Keep both files; the sheet (0.3) quotes the raw one.
3. Re-read every `edit`: a wording row's `{n}`, `{time}`, `{total}`, `{setup}` placeholders must survive in
   `newWording`; if one is lost, bail out and report — do not decide.

### 0.3 The sheet: `docs/completion/EVO-OWNER-ANSWERS-<date>.md`

Written by the applying agent, as `docs/completion/026-OWNER-ANSWERS-2026-12-10.md` is [V that file]: who recorded it,
from what, the owner's words verbatim (the notes, the edits, the decisions rows `DEC-*` and `D-*`), and one line per
answered row in the form

```
- row <id>: <decision>[, "<new wording>"][ — note: "<owner's note>"][ (approved with the section)]
```

The rule that reads it [V `scripts/pedagogy-scaffold-wording.mjs` `evoOwnerApproval`, lines 1238–1247]: `approvedBy.sheet`
matches `^docs/completion/[\w.-]+\.md$`, the file exists and contains `row <id>:`, and `approvedBy.answer` contains
`row <id>:`. `evoOwnerApproval` takes any object with `id` and `approvedBy`, so it can serve any section **whose items
are objects with an `id` and room for `status`/`approvedBy`**.

**Where the "row <id>:" convention fits, and where it does not (verified by the store shapes, 2026-12-10):**

| Section (page row ids) | Store item that would carry the mark | Fits "row <id>:"? |
|---|---|---|
| wording, starters, question-words, context words (`W-*`) | `scaffold-wording-evo.json` rows (`status`, `approvedBy`) | **Yes, today** (plan 026; guards already accept it) |
| questions `CQ-E-i1..4` | `questions-evo.json` `questions[]` (`status`, `approvedBy`) | Yes, after the guard edits of 7(f) |
| triads `TR-E-*`, sign wordings `SW-E-*`, `PROP-E-R1` | `triads-evo.json` `triads[]`, `signWordings[]`, `proposals[]` (`approved` boolean) | Only if `approved: true` is paired with an `approvedBy` (new field) or flood's `approval {date, by, how}`; guard edits 2(f) |
| statements `ST-E-*` | **not** a store row: the decision goes through `docs/pedagogy/review/evo-statements.md` → `pedagogy-review-read.mjs` → `approved-statements-evo.json` (`decision`, `reviewer`, `date`) | **No.** The statement record is the filled sheet (plan 023 D3; flood precedent). The completion sheet still lists `row ST-E-nnn:` lines for traceability |
| claims `CL-ST-E-*`, `CL-map-paths` | `claims-evo.json` records carry only `reviewed_by_owner` (boolean), no `status` | No per-row mark exists; file-level `review` block (flood: `claims-flood.json` `review {date, by, how, answer, applied}`) |
| dependencies `DE-E-*`, `EXP-E-ran`; gaps `GAP-E-*`; reveal (no page rows) | file-level `reviewed_by_owner` only | No; file-level `review` block (flood `dependencies-flood.json`) |
| affordances `AF-*`, `TOUR-*`, `gen-evo-*` | `affordances-evo.json` file `status`, `reviewed_by_owner`; flood rows carry `owner {answer, note}` | No per-row mark; flood precedent is file `APPROVED` + `review` + per-row `owner` |
| learning `LP-E-*`, `MC-E-*`, `KE-E-*`, `LESSON-pages` | file-level `status` only (`lesson-evolution-readiness.json`, `misconceptions-evo.json`, `knowledge-edges-evo.json`) | No |
| questions `QV-*` | `question-variables-evo.json` file `status` (flood: `APPROVED`) | No (file-level) |
| glosses `GL-none`; situations `R-er-*` | `glosses-evo.json` file; situations has **no store** (`apps/activity/src/curricula/evolution-readiness/situations.ts` is hand-written TS) | No |
| sequence `SEQ-*` | `curriculum-provisional.json`, page table, title | No |

So: the sheet convention works per row for wording (today) and, with guard edits, for questions and triad-bank items;
everything else is approved per file. For a per-file approval use one shape everywhere (proposal, to be confirmed by
`DEC-record-sheet`): `"status": "APPROVED"`, `"reviewed_by_owner": true`, `"review": {"date", "by": "the owner",
"sheet": "docs/completion/EVO-OWNER-ANSWERS-<date>.md", "answer": "<the rows, quoted>", "applied": "<what changed>"}`
(flood's `review` keys [V claims-flood.json, dependencies-flood.json, affordances-flood.json] plus `sheet`).

### 0.4 Guard edits are themselves an owner decision

Plan 023 D3's guards refuse any approved evo item (section 14 lists every one). In plan 026 the session's permission
system **refused** an agent's edit of these guards until the owner answered a question naming the files [V 026-S2.md
"Why the row is not approved"; "a; yes"]. Therefore:

- Read the owner's `DEC-guards` answer (and `DEC-record-sheet`, `DEC-drafts-guards`, `DEC-bg39`). Quote it in the sheet.
- If `DEC-guards` is not `yes`, apply only wording rows (which pass today) and bail out and report — do not decide.
- Even with `yes`, `DEC-guards` does not name files. Plan 026's precedent is an answer naming the files. If the
  permission system refuses a guard edit, stop, list the exact files of section 14 to the owner, and wait.

### 0.5 Order of operations (one recommended order)

1. Worktree, setup, baseline gates and pins (0.1). Save responses (0.2). Write the sheet (0.3). Commit
   `docs(evo-signoff): the owner's answers`.
2. Guard edits (section 14), each marked in a comment `Plan <n>/sign-off <date>: … Old value: …` as plan 026 did
   [V `pedagogy-check.mjs` 594–597]; their tests updated in the same commit.
3. Authored stores, section by section (1–12). For each section, after editing: run its generator(s) (b), then its
   `--check` and `node scripts/pedagogy-check.mjs`.
4. Members out of `ER_DRAFT_MEMBERS` and the BG40/BG44 guards (section 13), only for members whose every item the owner
   approved (13.1 gives the rule).
5. Tests that assert draft state (section 15).
6. Gates N, F, pins, the owner's page check, then the browser queue (Gates).
7. Completion note `docs/completion/EVO-SIGNOFF-<date>.md` (what changed per section, commands and exit codes, every
   pinned value old and new, "Not verified"); a "State after the sign-off" section in `docs/sims/README.md` (plan 026 S5
   precedent). Commit by path. Merge with `--no-ff` from the main checkout.

### 0.6 What a decision means, by section (what is mechanical and what is not)

| Section | approve | edit | reject |
|---|---|---|---|
| Statements | sheet `approve` | sheet `edit` + new wording | sheet `drop` (the reader knows `approve`, `edit`, `drop` only [V pedagogy-review-read.mjs:36]) + the drop cascade of 1(a) |
| Wording rows | `status: "approved"`, `approvedBy` | same, `text` = new words (keep `a`; the draft-cell rule applies only to drafts [V pedagogy-scaffold-wording.mjs:466–469]) | `status: "withdrawn"`, `withdrawn {answer, note}` (flood's form [V :463–465]) — needs guard edit 5(f) |
| Questions | `status: "approved"` + `approvedBy` | same with new `text` | no mechanical form (one question per investigation is required [V pedagogy-questions.mjs:234]): bail out and report |
| Triads, sign wordings, proposal | `approved: true` + approval record | words fields only (`signWordings[].words`, `proposals[].words`); a change of a triad's signs is re-authoring: report | evo forbids `retired` [V pedagogy-triads.mjs:763]: removing a triad needs its claims served elsewhere or a `noTriad` reason: report |
| Claims, reveal, deps, gaps, learning, QV, affordances | file-level approval | no mechanical form (claim truth, edges, tours are not words): report | report; the file stays PROPOSED and its member stays in drafts |

A row with `decision: null` is not approved. A member whose items are not all approved stays in drafts (13.1).

---

## 1. Statements (`ST-E-001` … `ST-E-050`, 49 rows; ST-E-041 already dropped)

**(a) Files and fields.**
- `docs/pedagogy/review/evo-statements.md` (generated, blank cells): fill by hand **without regenerating it** (the
  generator's header warns not to run it over a filled sheet [V pedagogy-review-sheet.mjs:5]): the `Date:` line, and
  per row `decision` (`approve`|`edit`|`drop`), `new wording`, `reviewer` = `Chad Dorsey` (flood precedent: responses
  carried an empty reviewer, the filled sheet says "Chad Dorsey" [V flood-statements.md:19; commit 8ac88267]).
  The sheet has 49 statement rows and 0 ask rows [V evo-statements.md:15,69]. Page row `ST-E-041` (already dropped) is
  not in the sheet; record its answer in the completion sheet only.
- Then `node scripts/pedagogy-review-read.mjs --module evo` writes `docs/pedagogy/store/approved-statements-evo.json`
  (`{rows: [{id, decision, original, new_wording, reviewer, date}]}`) [V pedagogy-review-read.mjs:33–35, 71–108].
  **It fails unless every one of the 49 rows has a decision** ("store row is missing from the sheet", "decision is
  blank") [V :92, :96]. So a partly answered statements section cannot be read: bail out and report.
- `docs/pedagogy/store/proposed-statements-evo.json` stays as the agent-review record, unchanged (`decision:
  "proposed"`; E1 refuses any `approve`/`edit` in it, with no reader exception [V pedagogy-check.mjs:650]).
- **The table does not read the approved file today.** `scripts/pedagogy-statements-table.mjs --module evo` reads only
  `proposed-statements-evo.json` and **throws** on any decision but `proposed` [V :36, :77, :259 `defaultsOf`].
  `approved-statements-evo.json` is read by nothing [V grep: only pedagogy-review-read.mjs and a test name it]. Plan 023
  D3's sentence "the existing reader … writes approved-statements-evo.json and a member leaves drafts" is therefore
  incomplete: the generator must change (f).
- Edits: words come from `new_wording` (flood's rule [V :82]); `statements.json` and `statements-evo.json` keep the
  original (flood precedent). Check each new wording against the reading bar (≤ 25 words, ≤ 118 characters) and the
  eight unglossed words (species, offspring, extinct, environment, population, trait, predator, prey) — E2 checks only
  the store text [V pedagogy-check.mjs:637–638], not edits [I: nothing else checks the new words].
- Drops (`drop`): the statement leaves the table, so every record keyed to it must go or be re-served (EC4/EC5 precedent
  for ST-E-041 [V 023-EC4.md:22–31]): `claims-evo.json` record or `about` entry (G1 refuses an id not in the table
  [V pedagogy-claims.mjs:507]), `reveal-evo.json` entry (G3 wants one per claim record, in order [V
  pedagogy-reveal.mjs:823]), derived gaps, `dependencies-evo.json` edges, triad positions in `triads-evo.json`, its sign
  wording `SW-E-nnn`. Keep it in `statements-evo.json`/`claim-kinds.json` (C1 wants claim-kinds to cover statements.json
  exactly) [I]. If a drop leaves a triad without a target or a rival, bail out and report.

**(b) Generators.** `node scripts/pedagogy-review-read.mjs --module evo` (no check form; writes only when valid);
`node scripts/pedagogy-statements-table.mjs --module evo` then `… --module evo --check`; after drops also
`node scripts/pedagogy-claims.mjs`, `pedagogy-reveal.mjs`, `pedagogy-claim-gaps.mjs`, `pedagogy-dependencies.mjs`,
`pedagogy-triads.mjs` (each then `--check`), `node scripts/pedagogy-triads-table.mjs`, `node
scripts/pedagogy-sign-wordings-table.mjs`, `node scripts/pedagogy-claims-map-table.mjs`, `node
scripts/pedagogy-claims-paths-table.mjs` (these four have no `--check`; they also rewrite wildfire/flood/Lab tables, so
`git diff --stat` must show only `*-evo*` files changed; their check is pedagogy-check lines G6, G8, G13).

**(c) Generated tables.** `packages/contracts/src/statements/evolution.ts` (`EVO_PROPOSED_STATEMENTS`,
`EVO_PROPOSED_STATEMENT_IDS`). There is no approved evo table. Recommended: keep the export names (consumers:
`curricula/evolution-readiness/index.ts`, `engine/external/er-situations-reader.ts`,
`sims/evolution-readiness/reporting/extractor.ts`, `offers.ts`, `scripts/pedagogy-claims.mjs` and 8 test files
[V grep]) and change only the header text; a rename is a separate refactor. Dropped/edited rows change
`EVO_SIGN_WORDINGS` and `EVO_TRIADS` inputs only if a triad or sign names them.

**(d) Drafts and code.** `statements` gates `features/flood-statement.ts:703` (`draftMembersRefusal(curriculum,
["statements"], …)`) and `features/inspector/model.ts:454` (`ideasTable` returns null while `statements` is in drafts:
leaving drafts **turns on the inspector's Ideas tab for Evolution Readiness**, a visible change) [V]. `StatementRow`
has no status, so the table rows cannot say "proposed"; the member could technically leave `drafts` with the table
still built from `proposed-statements-evo.json` — **it must not**: leave drafts only after the generator reads the
approved file and every row is approve/edit/drop. `statements.signWordings` (`EVO_SIGN_WORDINGS`) are read on a
sibling's sign, which is gated by `triads` [V index.ts:140–142; flood-statement.ts:797]; see 2(d).

**(e) Tests.** Section 15, rows T1–T8, T20, T22, T27, T28, T31.

**(f) Guards.** G-ST1 `pedagogy-statements-table.mjs:77` (evo throws unless `proposed`): read
`approved-statements-evo.json` for `--module evo` (approve/edit enter, drop omitted), keep the proposed file as the
fallback only while no approved file exists [proposal]. G-ST2 `pedagogy-triads.mjs:718,735` (`EVO_TRIADS.approved` points
at `proposed-statements-evo.json` and keeps `decision === 'proposed'` ids): point at the approved file, keep
approve/edit. Headers: `renderEvo` (statements-table:209–216, "PROPOSED, NOT APPROVED").

## 2. Triads, sign wordings, the proposal, the experience mapping (`TR-E-01..26`, `SW-E-030/035/036/039/043`, `PROP-E-R1`, `TXM-*`)

**(a)** `docs/pedagogy/store/authored/triads-evo.json`: file `status` `PROPOSED`, `reviewed_by_owner` false; 26
`triads[].approved` false; 5 `signWordings[].approved` false with `status` "PROPOSED, NOT APPROVED…"; 1
`proposals[]` (PROP-E-R1) `approved` false; `experienceMapping.status` "proposed" [V store scan]. Flood precedent
[V triads-flood.json]: file `reviewed_by_owner: true` + `review {date, by, how, applied}` + `owner_rulings[]`; a sign
wording or proposal `approved: true` + `approval {date, by, how}` and a `status` text "APPROVED …"; an approved mapping
`status: "approved"` with each entry's `owner {answer, note}` [V pedagogy-triads.mjs:472–473]. Use flood's fields, with
`how` naming the completion sheet. `TXM-ran-the-model` / `TXM-used-the-info-tool` are the mapping entries.

**(b)** `node scripts/pedagogy-triads.mjs` then `--check` (sheet `docs/pedagogy/review/triads-evo.md`);
`node scripts/pedagogy-triads-table.mjs`; `node scripts/pedagogy-sign-wordings-table.mjs`;
`node scripts/pedagogy-claims-paths-table.mjs` (copies an **approved** experience mapping into the paths table
[V pedagogy-claims-paths-table.mjs:400 `experienceMappingOf`; mapping note in triads-evo.json]).

**(c)** `packages/contracts/src/statements/triads-evo.ts` (`EVO_TRIADS`; rows carry no `approved` field, header says
PROPOSED [V]), `sign-wordings-evo.ts` (`EVO_SIGN_WORDINGS`: today **includes** the proposed wordings by design
[V pedagogy-sign-wordings-table.mjs:92–102]; flood's table includes only approved ones — once triads leave drafts, an
unapproved sign wording would show, so the evo builder must then keep only approved ones), `claims/claim-paths-evo.ts`
(`experienceMapping` and `triads`).

**(d)** `triads` gates `features/flood-statement.ts:797` [V]. Leave drafts only with `statements` already out (a
triad poses statements).

**(e)** Section 15: T6, T7, T21, T23, T24, T25.

**(f)** G-TR1 `pedagogy-triads.mjs:759–760` (file PROPOSED, reviewed false); G-TR2 `:762` (every triad `approved`
false); G-TR3 `:772` (sign wordings and proposals `approved` false); G-TR4 `pedagogy-triads-table.mjs:166` (throws on
an approved triad); G-TR5 `pedagogy-sign-wordings-table.mjs:102` (throws on an approved entry); E1 (section 14).

## 3. Claims map: claims, reveal, dependencies, gaps (`CL-ST-E-*`, `CL-map-paths`, `DE-E-*`, `EXP-E-ran`, `GAP-E-*`)

**(a)** `claims-evo.json`: file `status` PROPOSED, `reviewed_by_owner` false; 44 `claims[].reviewed_by_owner` false,
5 `about[].reviewed_by_owner` false. `reveal-evo.json`, `dependencies-evo.json`, `gaps-evo.json`: file `status`
PROPOSED, `reviewed_by_owner` false [V store scan]. Flood precedent: `claims-flood.json` and `dependencies-flood.json`
file `reviewed_by_owner: true` + `review {date, by, how, answer, applied}`; `reveal-flood.json` and `gaps-flood.json`
still `reviewed_by_owner: false` (flood never approved them; the flood claims map runs anyway) [V]. So for evo, approving
`CL-*` sets claims-evo (file and every record) reviewed true with a `review`; `DE-E-*`/`EXP-E-ran` sets
dependencies-evo; `GAP-E-*` sets gaps-evo. Reveal has no page rows: `CL-map-paths` ("accept the generated claims map
and paths") is the nearest answer; quote it in reveal's `review` or leave reveal PROPOSED as flood did (owner's call
via `CL-map-paths`; if unclear, report). Read `DEC-state-layer`, `DEC-bg9`, `DEC-in-the-model`, `DEC-foxes` first:
a `no` on any of them means claim records change — re-authoring, not applying: bail out and report.

**(b)** `node scripts/pedagogy-claims.mjs`, `pedagogy-reveal.mjs`, `pedagogy-claim-gaps.mjs`,
`pedagogy-dependencies.mjs` (each writes its sheet `docs/pedagogy/review/{claims,reveal,gaps,dependencies}-evo.md`; then
each `--check`); `node scripts/pedagogy-claims-map-table.mjs`, `node scripts/pedagogy-claims-paths-table.mjs`.

**(c)** `packages/contracts/src/claims/claim-map-evo.ts` (`EVO_CLAIM_MAP`), `claim-paths-evo.ts` (`EVO_CLAIM_PATHS`):
rows do not carry review state [I: header text only says PROPOSED]; expect header-only diffs unless a generator copies
`reviewed_by_owner` [not checked].

**(d)** `claims` gates the chooser (`features/engine.ts:636`) and the affordance tours (`features/affordance-tour.ts:84`,
with parts `claims.affordances`, `claims.claimAffordances`) [V]. Contracts allow a part to stay drafted while the
member leaves (`CurriculumDraftPart` = `claims.affordances` | `claims.claimAffordances` | `claims.ruleMoves`
[V packages/contracts/src/curriculum.ts:181]; Lab precedent `curricula/geo-flood-678/lab.ts:122–131`). There is no part
for the map alone, so affordances approved while the map is not cannot be released: report. `claims.ruleMoves`
(`ER_RULE_MOVES`, situations.ts) belongs with situations (9).

**(e)** T9 (members via `claims`), T26, T29, T30, T33, T34.

**(f)** G-CL1 `pedagogy-claims.mjs:498,500,568,575` (file PROPOSED; file, every claim and about `reviewed_by_owner`
false); G-CL2 `pedagogy-reveal.mjs:819–820`; G-CL3 `pedagogy-claim-gaps.mjs:494–495`; G-CL4
`pedagogy-dependencies.mjs:717–718`; G-CL5 `pedagogy-claims-paths-table.mjs:399` (throws if any evo edge gates: "every
… edge is order-only until the owner reviews it") — only relevant if the owner asks for gating edges; E1.

## 4. Affordances and tours (`AF-*`, `TOUR-a1p1..a10p2`, `gen-evo-drafts`, `gen-evo-stop`)

**(a)** `affordances-evo.json`: file `status` PROPOSED, `reviewed_by_owner` false; 6 affordances, 21 `pageTours`, 2
`general` rows [V]. Flood precedent [V affordances-flood.json]: file `status: "APPROVED"`, `reviewed_by_owner: true`,
`review {date, by, how, …}`, each affordance `owner {answer, note}`. The script's own check **already accepts**
`APPROVED` with `true` [V pedagogy-affordances.mjs:685–689 `checkEvo`]; only E1 and the sheet text refuse it.
Note: row `gen-evo-drafts` says "the page tours play with tour=1 alone", but since EC9's merge the page tours are held
behind `drafts=1` by BG44 [V sims/evolution-readiness/scripts.ts:12–20]. Tell the owner which the answer approves if
`gen-evo-drafts` is answered without a note.

**(b)** `node scripts/pedagogy-affordances.mjs` then `--check` (writes `claim-affordances-evo.ts` and
`docs/pedagogy/review/affordance-tours-evo.md`; it also rewrites wildfire/flood/Lab outputs, which must not change).

**(c)** `packages/contracts/src/claims/claim-affordances-evo.ts` (`EVO_AFFORDANCES`, `EVO_CLAIM_AFFORDANCES`,
`EVO_PAGE_TOURS`): header names `evo ${status}` [V renderEvo], so the header changes.

**(d)** Affordance tours: refused while `claims` (or a listed part) is in drafts (3(d)). Page tours: BG44
(`scripts.ts`: `erScripts = ER_QUESTIONS_SHOWN ? {...EVO_PAGE_TOURS} : {}`) — they borrow the **questions** guard. If
the tours are approved (`DEC-drafts-guards` yes) make `erScripts = { ...EVO_PAGE_TOURS }`; if questions are approved but
tours not, give scripts.ts a guard of its own (same address rule) before removing BG40 [V scripts.ts:17–20].

**(e)** T10 (`pedagogy-affordances.test.mjs:202–212`), T35 (ec-tours).

**(f)** `renderEvoSheet` hard-codes "**Status: PROPOSED.** Not reviewed by the owner." [V pedagogy-affordances.mjs:756]
and `renderEvo` the header; E1 (doc status and `reviewed_by_owner`).

## 5. Wording rows (`W15-*`, `W16-*`, `W-PW-*`; starters `W-ST-*`; question words `W-CQ-*`)

**(a)** `scaffold-wording-evo.json`: `rows` 9 (W16-film-time already approved), `starters` 28, `questionWords` 19,
`prove` 2, `context` 52 (section 6), `notebook` 0, `claimCards` 0, `glosses` 0; every other row `status: "draft"`
[V store scan]. Per approved row: `"status": "approved"`, `"approvedBy": {"sheet":
"docs/completion/EVO-OWNER-ANSWERS-<date>.md", "answer": "row <id>: approve …"}`; for an edit also `"text"` (and
`parts` if any) = the owner's words; leave `a`, `b`, `source` (append the sheet). File `status` stays `PROPOSED` (E1 and
`checkEvoTable` require it [V pedagogy-check.mjs:601; pedagogy-scaffold-wording.mjs:1252]). `W-PW-*` are for flood's
prove card, "not mounted for Evolution Readiness" [V store `where`]: approving them shows nothing.

**(b)** `node scripts/pedagogy-scaffold-wording.mjs` then `--check` (writes `packages/contracts/src/statements/scaffold-words-evo.ts`,
`apps/activity/src/curricula/evolution-readiness/context.ts`, `docs/pedagogy/review/scaffold-wording-evo.md`,
`activity-context-evo.md`, and every flood/wildfire/common output, which must not change); `node
scripts/pedagogy-questions.mjs` then `--check` (reads the `W-ST-variable-*` and `W-CQ-vars-*` ids, not statuses [V :282]).

**(c)** `scaffold-words-evo.ts`: `EVO_SCAFFOLD_WORDS`, `EVO_STARTER_WORDS`, `EVO_QUESTION_WORDS`, `EVO_PROVE_WORDS`,
`EVO_CONTEXT_WORDS` (each row's `status` and `text`).

**(d)** Row status is the real gate: `features/scaffold-words.ts:63` shows a draft only with `drafts=1`, marked
`data-wording="draft"` and " [draft]"; an approved row shows always, unmarked [V]. The `wording`, `starters`,
`questions`, `context`, `glosses` entries of `ER_DRAFT_MEMBERS` are read by no runtime code — only `draftMembersRefusal`
calls in `features/engine.ts:636,726`, `affordance-tour.ts:84`, `flood-statement.ts:703,797` and
`inspector/model.ts:454` read `drafts`, for `claims`, `situations`, `statements`, `triads` [V grep]. Removing a word
member from drafts is declarative; do it when every row of its list is approved or withdrawn.

**(e)** T11–T19 (the `[draft]` strings), T32, T36 (ec-evidence).

**(f)** G-W1 `checkEvoTable` (`pedagogy-scaffold-wording.mjs:1262–1263`): `approved` passes with the owner's mark;
**`withdrawn` is refused** — needed for a reject. G-W2 E1 already exempts marked approved rows only when called with
the file reader [V pedagogy-check.mjs:606–609]; a `withdrawn` row's `withdrawn` key passes E1 [I: E1 flags only
`approvedBy`, `approved`, `status ^approved`, `decision`, `reviewed_by_owner`].

## 6. Context decks (`CXD-er-i1..i4`, `CXD-er-open`, `W-CX-*`)

**(a)** Authored in `scaffold-wording-evo.json`: `contextDecks` (5 decks, no status field: er-i1..i4 kind
`activity`, er-open kind `open`) and `context` (52 `W-CX-*` rows, all draft) [V]. A deck is approved by approving its
`W-CX-*` rows (5); record `CXD-*` answers in the sheet. Slides have `picture: null` and `needsPicture` [V
checkEvoTable 1314–1315]: see `DEC-text-only-decks` and `D-picture-source`; with `no` on text-only, keep the rows
draft and report.

**(b)/(c)** As 5: `apps/activity/src/curricula/evolution-readiness/context.ts` (`ER_CONTEXT`) and `EVO_CONTEXT_WORDS`.

**(d)** `features/context.ts` refuses a deck whose words are drafts without `drafts=1` [V :155]. **A defect approval
exposes [V]:** the deck's last card looks up the question with `curriculum.questions.rows.find((r) => r.activity ===
deck.question)` and shows it only if `status === "approved"` [V features/context.ts:113–115]; the decks say
`question: "i1"…"i4"` [V context.ts:24–60] but the questions member's rows carry `activity: "a101"…"a104"` (BG39
[V index.ts:79, 97]). So even with approved questions, no evo deck ends on its question. `DEC-bg39` (edit
`apps/activity/src/evidence/question.ts` to accept `i1..i4`, drop the mapping) would fix it; otherwise the deck's
`question` must be mapped too. BG39 itself is **not** part of the approval mechanism (it keys evidence entries, not
draft state).

**(e)** T13, T14 (members.test context deck), T32.

## 7. Central questions and the keyword table (`CQ-E-i1..i4`, `CQ-E-open`, `QV-*`)

**(a)** `questions-evo.json`: file `status` PROPOSED; 4 `questions[].status` "proposed"; `open`. Per approved
question: `status: "approved"`, `approvedBy {sheet, answer: "row CQ-E-i<n>: …"}` (evo convention), `text` = new words
on edit. Flood shape for comparison [V questions-flood.json]: file `status: "APPROVED"`, `sheet` (a review file),
`review {date, by, answer}`, rows `approvedBy.sheet === doc.sheet`. `question-variables-evo.json`: file `status`
PROPOSED → `APPROVED` (flood [V question-variables-flood.json]); `QV-*` answers quoted in a `review`. The hand-written
sheet `docs/pedagogy/review/central-questions-evo.md` stays as it is [V 023-EC4.md:34].

**(b)** `node scripts/pedagogy-questions.mjs` then `--check` (writes `packages/contracts/src/statements/questions-evo.ts`
and `question-variables-evo.ts`).

**(c)** `questions-evo.ts`: `EVO_QUESTIONS: readonly ProposedCentralQuestionRow[]` with `status: "proposed"`
[V generator `renderEvoTs` :241–270]. On approval the generator should emit `CentralQuestionRow` rows (status
`"approved"`, the flood type [V questions-flood.ts:9–18]) and drop `ProposedCentralQuestionRow` (used only in
index.ts's cast comment [V grep]); then remove the `as unknown as readonly CentralQuestionRow[]` cast at
`curricula/evolution-readiness/index.ts:97`. Partial approval (some questions proposed) needs a union type: report.
`question-variables-evo.ts`: `status: "APPROVED"` (the type allows it [V question-variables-flood.ts:17]).

**(d)** BG40 [V index.ts:104–115, 162]: `features/question.ts` does not read `drafts`, so the questions member is
present only when the address has `drafts=1` (`erQuestionsShownAt`, `ER_QUESTIONS_SHOWN`). With the questions approved
and `DEC-drafts-guards` yes: delete `erQuestionsShownAt`, `LOADED_AT`, `ER_QUESTIONS_SHOWN` and use `questions:
ER_QUESTIONS_MEMBER` unconditionally — but first move `scripts.ts`'s import (4(d)). The `W-CQ-*` words stay gated by
their own row status. BG39's `a101…a104` mapping is unrelated to approval (6(d)).

**(e)** T3, T4, T12, T13, T16, T26 (CQ-E lines), T33, T37, T38.

**(f)** G-Q1 `pedagogy-questions.mjs:214` (file PROPOSED), `:227` (row `proposed`), `:228` (no `approvedBy`): accept
`approved` rows with `evoOwnerApproval`; G-Q2 `:289` (`checkEvoVariables`: status PROPOSED); E1.

## 8. Glosses (`GL-none`)

**(a)** `glosses-evo.json`: `status` PROPOSED, `reviewed_by_owner` false, `glosses: []` (none of the eight words
occurs) [V]. Wildfire precedent [V glosses-wildfire.json]: `status: "APPROVED"`, `reviewed_by_owner: true`,
`review {date, by, how, answer, applied}`. **(b)** `node scripts/pedagogy-glosses.mjs` then `--check` (writes
`apps/activity/src/curricula/evolution-readiness/glosses.ts`, `docs/pedagogy/review/glosses-evo.md`). **(c)**
`glosses.ts` (`ER_GLOSSES`, header). **(d)** `glosses` in drafts is declarative (5(d)); `features/glosses.ts` reads only
flood's and wildfire's tables [V store `notBuilt`]. **(e)** T15, T39. **(f)** G-GL1 `pedagogy-glosses.mjs:268`
(PROPOSED with false); E1.

## 9. Situations (`R-er-card`, `R-er-parameters`)

**(a)** No authored store: `apps/activity/src/curricula/evolution-readiness/situations.ts` (`ER_SCAFFOLD_DEFAULTS`,
`ER_SITUATION_ROWS`, `ER_RULE_MOVES`) is hand-written; its header says PROPOSED [V :1–22]. `scripts/pedagogy-situations.mjs`
has no evo code [V grep]. Record the answer in the sheet and in the file's header comment (wildfire precedent of a
store `situations-wildfire.json` with `review` does not exist here). `R-er-parameters` = flood's parameters; `DEC-run-over`
governs R-er-card's trigger: a `no` there is a code change, report.

**(b)/(c)** None. **(d)** `situations` gates `features/engine.ts:724–726` (`mountRowsSituations` runs the rows only
with `drafts=1`) [V]. The card poses statements: release `situations` with or after `statements` and `claims`.
**(e)** T40 (`er-situations-reader.test.ts:116`), T22. **(f)** None beyond the drafts list.

## 10. Learning points, misconceptions, knowledge edges, page entries (`LP-E-*`, `MC-E-*`, `KE-E-*`, `LESSON-pages`)

**(a)** `lesson-evolution-readiness.json`, `misconceptions-evo.json`, `knowledge-edges-evo.json`, `statements-evo.json`:
each only a file `status: "PROPOSED"` [V store scan]. Flood's counterparts carry no status at all [V]. The merge into
the shared stores (`scripts/pedagogy-graphs.mjs`, `pedagogy-lesson.mjs`) copies nodes, edges, statements and learning
points, not `status` [V pedagogy-graphs.mjs:35–36; pedagogy-lesson.mjs:60–66], so changing `status` changes no shared
store. Read `DEC-learning-basis` first. Approval = file `status: "APPROVED"` + `review` (0.3).

**(b)** Nothing to regenerate for a status change; for content edits `node scripts/pedagogy-graphs.mjs`,
`node scripts/pedagogy-lesson.mjs` (each then `--check`) and `pedagogy-surface.mjs --check`.

**(e)** T5 (`coverage.test.ts:45–46` statements-evo status). **(f)** E1 only (`doc.status !== 'PROPOSED'`).

## 11. The PROVISIONAL sequence (`SEQ-*`)

What "accept the sequence as final" (`SEQ-final`) touches [V each]:

| Where | Today | Note |
|---|---|---|
| `apps/activity/src/curricula/evolution-readiness/index.ts:134` | title "Evolution Readiness (PROVISIONAL sequence; no Concord export)" | T2 expects `/PROVISIONAL/` |
| `apps/activity/src/curricula/evolution-readiness/attached.ts:21` and `apps/activity/src/sims/evolution-readiness/pages.json` (21 titles "… (<id>; PROVISIONAL)") | page titles a student can see | index.test checks pages.json's last 21 rows equal `ER_CURRICULUM_PAGES` [V index.test.ts:114]; pages.json is plan 022's file |
| `packages/contracts/src/sims/evolution-readiness-page-table.ts` | `ErPageRow.provisional: true` (literal type), 21 rows, header | T1 (`index.test.ts:47`) |
| `docs/sims/evolution-readiness/curriculum-provisional.json` | `status: "PROVISIONAL"` | `er-curriculum-reconcile.test.mjs:42` requires `PROVISIONAL` unless `inputs/STATE.json` says `PRESENT` (then `FROM-EXPORT`); no "final without export" value exists: a test edit |
| `docs/sims/evolution-readiness/CURRICULUM.md`, `inputs/model-rules/*.md` first lines | say PROVISIONAL | reconcile.test:94 requires it in model-rules |
| `scripts/er-curriculum-reconcile.mjs` | prints ABSENT with no export | unchanged: still the path for a later export (D12) |
| `ER_CURRICULUM_ID` `evolution-readiness-000` | D1 | `SEQ-id`; `curricula.test.ts:63` pins it; changing it renames every curriculum-keyed record: do not, unless the owner gives a Concord number |

`SEQ-final` is a separate decision from content approval; apply it in its own commit. Generator texts that say
PROVISIONAL (`pedagogy-review-sheet.mjs:82`, `docs/completion/023-review/build.mjs`) are historical and may stay.

## 12. PROP-E-R1

Today a proposal in `triads-evo.json` `proposals[]` (`approved: false`), used as the rival sign of `TR-E-07`, "in no
statement table" [V store]. Two routes:

- **Approve as a proposal** (flood precedent `PROP-F-R1`: `approved: true` + `approval`, status "APPROVED …, NOT IN ANY
  TABLE"). Flood's approved proposals reach a table through `buildFloodProposals` into `FLOOD_PROPOSAL_STATEMENTS`
  [V pedagogy-statements-table.mjs:131–200]; **evo has no such path**, so TR-E-07 still cannot be posed. Guards: G-TR3,
  G-TR4 (a sign with `proposed: true` [V triads-evo.ts:19]).
- **Enter as `ST-E-051`** (`DEC-prop-e-r1`): a new row in `statements-evo.json` (text, node — a misconception node, pages
  `lesson:E:a2p1`, responses, basis), `node scripts/pedagogy-graphs.mjs` (statements.json), a `claim-kinds.json`
  entry and its generated `claim-kinds.ts`, `packages/reporting/src/claim-kinds.generated.ts`,
  `docs/pedagogy/CT-EVIDENCE-MATRIX.md` (BG18 precedent), a sheet row (an addendum file
  `docs/pedagogy/review/evo-statements-additions-<date>.md`, which the reader reads by name order
  [V pedagogy-review-read.mjs:9–15, 40–43]), a proposed row for the agent review (D4: an agent review is required before
  the owner sees a statement; the owner already saw this wording on the page — say so in the sheet), a claim record
  (`truth: false`, evidence quoted), a reveal entry, TR-E-07's sign changed from the proposal to the statement, then
  every generator of sections 1–3. Counts pinned at 49 change to 50 (T6, T8). This is authoring, not applying: do it
  in its own commit, after the rest, and measure the replay pin (it reads `claim-kinds`-derived reporting code [I]).

## 13. Leaving `ER_DRAFT_MEMBERS`

**13.1 Rule.** A member leaves `ER_DRAFT_MEMBERS` (`apps/activity/src/curricula/evolution-readiness/index.ts:69`) only
when the owner approved every item it reads and its guards and generator now say approved. Edit the line with a
comment in the Lab's form [V geo-flood-678/lab.ts:122–130]: `// Sign-off <date> (docs/completion/EVO-OWNER-ANSWERS-<date>.md;
was [...]): …`. Also update the header comments (index.ts:2, 25–28, 36–38, 68, 90–95, 104–110, 139–150, 165).
Suggested release groups: {statements, claims, situations}; then triads; {questions, context}; wording, starters,
glosses at any time.

**13.2 Code paths that change** [V]: statements → flood-statement.ts:703 and the inspector Ideas tab (1(d)); triads →
flood-statement.ts:797; claims → engine.ts:636 (chooser) and affordance-tour.ts:84; situations → engine.ts:724–726;
questions → BG40 removal (7(d)); page tours → BG44 (4(d)); wording/starters/glosses/context → none (row status).

**13.3 Without a defaults profile** (D15; `D-defaults` on the page) approved features still need their switches in the
address (`question=1`, `claims=1`, …); leaving drafts removes only `drafts=1`.

## 14. The D3 guards (each refuses an approved evo item today)

| Id | File:line | Refuses | Edit needed for |
|---|---|---|---|
| E1a | `scripts/pedagogy-check.mjs:601` | any `-evo` store whose file `status` is not `PROPOSED` | per-file approval (sections 3, 4, 7 QV, 8, 10) |
| E1b | `pedagogy-check.mjs:606–614` | in any `-evo` store: `reviewed_by_owner` ≠ false, `approved: true`, any `approvedBy`, `status` ^approved, `decision` approve/edit — except rows passing `evoOwnerApproval` **when a reader is given** | triads (`approved`), claims/deps/gaps/reveal/affordances/glosses (`reviewed_by_owner`), questions (row status) |
| E1c | `pedagogy-check.mjs:650` | `proposed-statements-evo.json` with no reader | nothing if the file stays the agent record (recommended) |
| E8 | `pedagogy-check.mjs:655–659` (runs G-W1, G-GL1, EC8 lines of questions) | as those | — |
| G-ST1 | `pedagogy-statements-table.mjs:77` | evo decision ≠ proposed | statements |
| G-ST2 | `pedagogy-triads.mjs:718, 735` | reads proposed file, `proposed` ids | statements |
| G-TR1..3 | `pedagogy-triads.mjs:759, 760, 762, 772` | file, triads, sign wordings, proposals approved | triads |
| G-TR4 | `pedagogy-triads-table.mjs:166` | approved triad | triads |
| G-TR5 | `pedagogy-sign-wordings-table.mjs:102` | approved sign wording | triads; then include only approved |
| G-CL1 | `pedagogy-claims.mjs:498, 500, 568, 575` | file PROPOSED, reviewed false (file, claims, about) | claims |
| G-CL2 | `pedagogy-reveal.mjs:819–820` | same | reveal |
| G-CL3 | `pedagogy-claim-gaps.mjs:494–495` | same | gaps |
| G-CL4 | `pedagogy-dependencies.mjs:717–718` | same | dependencies |
| G-AF | `pedagogy-affordances.mjs:687–689` | — (already accepts APPROVED + true) | only sheet/header text |
| G-W1 | `pedagogy-scaffold-wording.mjs:1252, 1262–1263` | file not PROPOSED; any status but draft or marked approved (so `withdrawn`) | wording rejects |
| G-Q1 | `pedagogy-questions.mjs:214, 227, 228` | file PROPOSED; row proposed; `approvedBy` | questions |
| G-Q2 | `pedagogy-questions.mjs:289` | keyword table PROPOSED | QV |
| G-GL1 | `pedagogy-glosses.mjs:268` | PROPOSED with false | glosses |

Generated-text guards (header strings saying PROPOSED, NOT APPROVED, some pinned by tests): statements-table
`renderEvo`, questions `renderEvoTs`/`renderEvoVariablesTs`, scaffold-wording `renderEvoTs`, glosses `renderEvoTs`,
triads `renderEvoSheet` (:791), triads-table `renderEvo` (:177), sign-wordings-table `renderEvo` (:128), claims
`renderEvoSheet` (:589), reveal `renderEvoRevealSheet` (:876), claim-gaps `renderEvoSheet` (:523), claims-map and
claims-paths `renderEvo`, affordances `renderEvo`/`renderEvoSheet`. Do not change the `add('<id> …')` names of
pedagogy-check lines G1–G8, G13: `pedagogy-check.test.mjs:166–200` matches their prefixes and phrases [V].

## 15. Tests that assert the draft state today (grep of 2026-12-10; file:line — what it asserts)

| # | File:line | Asserts |
|---|---|---|
| T1 | `apps/activity/src/curricula/evolution-readiness/index.test.ts:43–47` | every page-table row `provisional: true` |
| T2 | `index.test.ts:67–70` | id `evolution-readiness-000`, title `/PROVISIONAL/` |
| T3 | `index.test.ts:76–81` | every present content member in drafts; drafts = the nine D3 members; `ER_DRAFT_MEMBERS` is `drafts` |
| T4 | `coverage.test.ts:123–126` | questions-evo `PROPOSED`, each row `proposed` |
| T5 | `coverage.test.ts:45–46` | statements-evo `PROPOSED` |
| T6 | `sign-fit.test.ts:52` (49 rows), `:88–90` (drafts contain triads and statements; triads-evo `PROPOSED`) | |
| T7 | `sign-fit.test.ts:59,70,76,112` | sign wordings measured against `EVO_PROPOSED_STATEMENTS` words (edits change them) |
| T8 | `wording-cover.test.ts:185` | 49 statements |
| T9 | `members.test.ts:72–77` | each word member refused by `draftMembersRefusal` without drafts=1 |
| T10 | `scripts/pedagogy-affordances.test.mjs:202–212` | affordances-evo `PROPOSED`, `reviewed_by_owner` false |
| T11 | `members.test.ts:34, 36, 99–100` | address with drafts=1; `ER_QUESTIONS_SHOWN` true |
| T12 | `members.test.ts:108–122` | "Save [draft]", "Not sure? Pick a question to work on [draft]", chips `data-wording="draft"`, "which kind I take away [draft]" |
| T13 | `members.test.ts:124, 134, 153–164` | without drafts=1 no controls; GAP 2: no question text without drafts=1; index.ts source has no `draftMembersRefusal`/`draftsOn`/`.drafts` |
| T14 | `members.test.ts:190, 213, 240` | starters null without drafts=1; decks have no slide without drafts=1, every word draft; curriculum rows only with drafts=1 |
| T15 | `members.test.ts:70` | `parts.wording` length 9 (changes only if rows are added) |
| T16 | `wording-cover.test.ts:96–99` | `OWNER_APPROVED = ["W16-film-time"]`; every other row draft |
| T17 | `wording-cover.test.ts:108` | wording, starters, glosses, questions, context each in drafts |
| T18 | `stop-point.test.ts:25, 70, 95, 98, 109, 119, 140–149` | W16-title-stopped / W16-stopped-no-time status `draft`; labels "… [draft]"; without drafts=1 statements refused and no "[draft]" |
| T19 | `apps/activity/src/sims/evolution-readiness/run-record.test.ts:316, 320–329, 393–410, 424–435` | W16 rows `draft`; "At the start: … [draft]", "Run 1, stopped at 0:03 [draft]", "Run 2 [draft]"; only W16-film-time non-draft |
| T20 | `apps/activity/src/features/statement-stale-choices.test.ts:19, 55` | drafts=1 URL; "Run 1, stopped at 1:05 [draft]" |
| T21 | `wording-cover.test.ts:166–167` | `EVO_QUESTION_VARIABLES.status` `PROPOSED` |
| T22 | `stop-point.test.ts:146` | statements refused "proposed, not approved" without drafts=1 |
| T23 | `scripts/pedagogy-triads.test.mjs:517–560` ("nothing approved"), `:562` (sheet says PROPOSED) | |
| T24 | `scripts/pedagogy-triads-table.test.mjs:106–116` | an approved evo triad throws |
| T25 | `scripts/pedagogy-sign-wordings-table.test.mjs:118` | an approved evo sign wording refused |
| T26 | `scripts/pedagogy-questions.test.mjs:102, 110, 121, 133, 147` | CQ-E `PROPOSED`, rows proposed, approved status/approvedBy fail; keyword table `PROPOSED`, APPROVED refused |
| T27 | `scripts/pedagogy-statements-table.test.mjs:119–126` | evo table from proposed rows, text `PROPOSED, NOT APPROVED` |
| T28 | `pedagogy-statements-table.test.mjs:128–133` | approve/edit/drop rows throw for evo |
| T29 | `scripts/pedagogy-claims.test.mjs:248` | the check catches "an owner mark" |
| T30 | `scripts/pedagogy-claim-gaps.test.mjs:238` | catches an owner mark |
| T31 | `pedagogy-statements-table.test.mjs:135–140` | committed evolution.ts = generate(EVO_PROPOSED) |
| T32 | `scripts/pedagogy-scaffold-wording.test.mjs:692, 717, 742` | evo wording PROPOSED, every row draft but W16-film-time; sheet cells blank (`| draft | |`); approved row refused without the mark |
| T33 | `scripts/pedagogy-check.test.mjs:126–150` | E1: `APPROVED`, `reviewed_by_owner` true, `approved` true, `approvedBy`, decision approve each fail |
| T34 | `scripts/pedagogy-dependencies.test.mjs:213`, `pedagogy-reveal.test.mjs:390–415` | evo checks on the committed files [I: whether they assert PROPOSED was not read] |
| T35 | `apps/activity/e2e/ec-tours.spec.ts:72, 78` | tours with drafts=1 |
| T36 | `apps/activity/e2e/ec-evidence.spec.ts:36–38, 206, 208, 225, 257` | drafts=1 URLs; "At the stop: … [draft]", "At the start: … [draft]", "Run 1, stopped at m:ss [draft]" |
| T37 | `apps/activity/e2e/ec-question.spec.ts:17`, `ec-open.spec.ts:14` | question=1&drafts=1 |
| T38 | `apps/activity/e2e/ec-statements.spec.ts:25`, `ec-pages.spec.ts:22` | drafts=1 URLs |
| T39 | `scripts/pedagogy-glosses.test.mjs:69` | glosses-evo PROPOSED and unreviewed |
| T40 | `apps/activity/src/engine/external/er-situations-reader.test.ts:116` | drafts contain `situations` |
| T41 | `scripts/er-review-page.test.mjs:18, 28, 43–49, 51` | the 023 page: every `EVO_PROPOSED_STATEMENTS` id; PROVISIONAL at top; "PROPOSED, NOT APPROVED"; blank decision cells; `index.html` = `build()` |
| T42 | `scripts/er-curriculum-reconcile.test.mjs:42, 94` | `PROVISIONAL` status (section 11 only) |
| T43 | `apps/activity/src/curricula/curricula.test.ts:63` | id `evolution-readiness-000` (section 11 only) |

Specs with `drafts=1` keep passing after approval (the switch is harmless); to show the release, add assertions
without `drafts=1` rather than removing the existing ones [proposal]. `paths.test.ts`, `er-situations-reader.test.ts`,
`extractor.test.ts`, `offers.test.ts` read `EVO_PROPOSED_STATEMENTS` and change only with drops or a rename.

---

## Gates (exact commands; cwd is the worktree root `/Users/chaddorsey/.hazbot-worktrees/evo-signoff`)

**Gate N (19 steps, plan 023 section 8 item N; `er-additive.test.mjs` retired 2026-12-09) and gate F (2 steps):**

```sh
cd /Users/chaddorsey/.hazbot-worktrees/evo-signoff
S=$(mktemp -d); fail=0
g() { n="$1"; shift; ( eval "$*" ) >"$S/$(printf %s "$n" | tr ' /:' '___').log" 2>&1; c=$?; echo "[$n] exit=$c"; [ $c = 0 ] || fail=$((fail+1)); }
for p in packages/contracts packages/reporting packages/sim-host packages/stage apps/activity; do g "tsc $p" "cd $p && npx tsc --noEmit"; done
for p in packages/contracts packages/reporting packages/sim-host; do g "vitest $p" "cd $p && npx vitest run"; done
g "vitest apps/activity" "cd apps/activity && npx vitest run --maxWorkers=3"
g "test:scripts" "npm run -s test:scripts"
g "check-no-notify" "node scripts/check-no-notify.mjs"
g "pedagogy-check" "node scripts/pedagogy-check.mjs"
for s in surface scaffold-wording glosses situations affordances dependencies questions; do g "pedagogy-$s --check" "node scripts/pedagogy-$s.mjs --check"; done
g "F: write fixtures" "cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run --maxWorkers=3"
g "F: git diff fixtures" "git diff --exit-code -- fixtures/"
echo "GATES fail=$fail  (logs in $S)"
```

A file whose only failures are `Test timed out` is run once more alone (`npx vitest run <file>`), with `uptime` load
averages recorded (plan 023 section 8).

**Extra evo checks (not in gate N; read-only):** `node scripts/pedagogy-statements-table.mjs --module evo --check`;
`node scripts/pedagogy-{claims,reveal,claim-gaps,triads}.mjs --check`; `node docs/completion/023-review/build.mjs
--check`; `node scripts/er-curriculum-reconcile.mjs` (prints ABSENT, exit 0).

**The owner's 023 page.** `docs/completion/023-review/build.mjs` reads `proposed-statements-evo.json`,
`claims-`, `lesson-evolution-readiness`, `misconceptions-`, `questions-`, `statements-`, `triads-evo.json`,
`curriculum-provisional.json`, `switches.json`, `023-PLANNING.md`, `evo-statements-agent-review.md` and **plan 023's
text** [V build.mjs:21–41, 100]. Its `--check` fails when any of these change; then run `node
docs/completion/023-review/build.mjs` and keep T41 true (it still renders blank decisions and PROPOSED text: it is the
historical proposal page) [I: whether it renders approved questions' new words was not traced].

**The two pins** (plan 025 lines 251–264; write to scratch, not `/tmp` directly):

```sh
cd /Users/chaddorsey/.hazbot-worktrees/evo-signoff/apps/activity
S=$(mktemp -d)
REPLAY_OUT=$S/replay.json npm run -s replay && shasum $S/replay.json          # replay sha1
D=/Users/chaddorsey/hazbot-data/flood/analysis; T=evo-$(date +%s)
mkdir -p $D/$T-root/analysis $D/$T-out
for l in b1-out c3-out codes records; do ln -sfn $D/$l $D/$T-root/analysis/$l; done
ln -sfn $D/$T-out $D/$T-root/analysis/e3-out
HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=$D/$T-root \
  npx vitest run --maxWorkers=2 src/sims/flooding-model/data-replay/e2-offline.test.ts
shasum "$D/$T-out/all+D8-strict+product/e2-aggregates.json"                    # flood H2
rm -rf $D/$T-root $D/$T-out
```

**Expected: both unchanged.** Why: the replay runner replays only wildfire's and flood's record fixtures with the CT rule
set (`src/sims/reporting-replay/replay.run.ts`, `fixtures.ts` [V imports: flood stream fixtures, `wildfire-model/engine`
fixtures, `ct-rules-*.json`]); H2 is flood data through flood code. Approval edits evo stores, evo tables and evo
curriculum code only. Evidence it holds even when ST-E rows change: EC3–EC5 added 49 `ST-E-` rows to shared stores
and dropped ST-E-041, and the EC5 pins equal EC0's [V 023-EC0.md:40–41, 023-EC5.md:80]. It could move if a shared-code
edit is made (BG39's `evidence/question.ts`, a contracts type such as `CentralQuestionRow`) or ST-E-051 is added
(`claim-kinds.generated.ts`): measure; a difference is a bail-out (plan 023 section 10).

**Browser (one queue; `tools/e2e/README.md` governs; never run Playwright directly):**

```sh
cd /Users/chaddorsey/.hazbot-worktrees/evo-signoff/apps/activity
PORT=5393 ../../tools/e2e/run-queue.sh evo-signoff ec-pages ec-question ec-statements ec-open ec-tours ec-evidence
# results: /tmp/hazbot-e2e/e2e-evo-signoff-summary.txt (ends DONE), logs log-evo-signoff-<spec>.txt
```

Optionally add the unedited boot specs (`er-boots sim-boots flood-boots lab-boots`, as 023's Q2 did [V 023-FINAL.md:26]).
Record each `<spec> exit=…` line in the completion note.

---

## Not determined

1. **The responses' final shape.** Built from `page/template.html` as read on 2026-12-10; if the page changes, redo 0.2.
2. **Whether the permission system will let an agent make the guard edits of section 14 on `DEC-guards: yes`** without
   a further answer naming files (plan 026 needed one).
3. **Partial approvals inside a member.** `pedagogy-review-read.mjs` needs all 49 statements decided; questions need a
   union type if only some are approved; triads poser has no per-triad approval switch [I]. Each is report-and-stop.
4. **Generated claim-map/paths content under approval:** whether `renderEvo` of claims-map/claims-paths copies any
   `reviewed_by_owner` field (only headers were read).
5. **`pedagogy-dependencies.test.mjs:213` and `pedagogy-reveal.test.mjs:390–415`:** whether they assert `PROPOSED`.
6. **The 023 page after approval** (whether build.mjs shows new question or statement words).
7. **Fixtures (gate F):** no fixture-writing test names Evolution Readiness [V grep of `HAZBOT_WRITE_FIXTURES`]; that
   approval leaves `fixtures/` unchanged is inferred.
8. **The `D-*` plan rows** (merge 027, opening, defaults, dashboard, resources, graph, …) are recorded in the sheet but
   are new work, not this application; out of scope here.
9. **Whether `evo-statements.md`, once filled, is checked by anything** besides the reader (`pedagogy-review-flood.test.mjs:128`
   renders the blank sheet from the stores and does not compare it with the committed file [V]).
