# Plan 030 (investigation): intro triads, a first-encounter claim scaffold for every family

Date: 2026-12-10. Status: **INVESTIGATION AND PROPOSAL. Nothing is built, and nothing here is approved.** Part A
describes the code as it stands, with a citation for each claim. Part B is a proposal. Every decision in Part B
belongs to the owner (see B9). Any student-facing wording here is marked *illustration* and is not proposed text.

Read against: main checkout `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`, HEAD `a66eed0b`. Two worktrees
were also read: `/Users/chaddorsey/.hazbot-worktrees/er-fixes` (commit `95e85049`) and
`/Users/chaddorsey/.hazbot-worktrees/er-nudges`. Paths are relative to the main checkout unless they start with `/`.
Evo's governing plan is `docs/plans/2026-12-10-028-feat-evolution-readiness-parity-plan.md` (untracked in main). Its
§8f (lines 289-296) points here and defers evo's triad nudge until the posing rule in this document exists.

## Summary

Today a triad (three statements on three sibling signs) is never the first thing a student meets. On **flood** the
situations raise a triad in place of a statement card only at a "seen-enough" moment, when the student had already
seen one arm of the claim (path position P2 or P3). The earliest that can happen is the second past-the-peak moment on
a page, so at least two runs. Flood also raises triads at "route steps", after two factor claims are attested. On
**wildfire** a triad replaces the card only when the statement row has chosen a *knowledge* statement. The row poses
one statement per page visit, and only after a run completed on that visit. A knowledge statement is chosen only
beside a rival that was already posed. So the earliest wildfire triad is on the second visit to a page. On **evo** no
row poses a triad at all, and on main the poser cannot even read evo's statement table (fixed on branch `er-fixes`
only). The **Lab** face's two approved triads are in no rule's bank. **Connected Bio** has no statements, claims or
triads in code.

The authoring check, `scripts/pedagogy-triads.mjs`, forbids an all-true or all-false triad and requires a sign that
pulls against the target. Evo's check additionally requires exactly one target, one rival and one companion. I
confirmed by running the check that a three-true triad fails with three errors. Nothing at run time depends on one
sign being "the false one": the statement card never judges an answer.

The proposal: a separate **intro triad** class. It gets its own authored file, its own generated table, its own
checks, and its own curriculum member (K18 `introTriads`), so that no existing triad rule changes. Each sign must be
settled by ONE ordinary run on the page, by a reader that computes the result. Any truth mix is allowed, and at least one sign is a true statement that a default
run can support.

The owner's addendum (quoted below) governs timing. "Very early" means **after 2–3 exploratory runs and a saved run,
not on arrival**. The proposed sequence, on the first model page of each activity:
1. Family-neutral nudge rows get a new student to 2–3 runs.
2. A save nudge comes right after a run whose facts already show an intro-eligible statement. This matters because
   the save window closes at the next Start.
3. The intro triad is chosen at pose time from approved rows: one that contains at least one statement the saved run
   supports, by a computable reader evaluated over the record.
4. The pick, then the student cites/attaches the run they already saved.

Today:
- No row counts runs toward a target.
- No save nudge exists, beyond a status line when leaving a page.
- The saved-runs plan's boundary is "nothing reacts to a save" (plan 005, R21). The owner's addendum changes that.
- Triad selection is static: authored rows, first that fits.
- Flood, Lab and evo readers can be folded from the record at pose time, cheaply. Wildfire has no claim reader.

Existing statements give good candidates on flood (a1p7, a2p1, a3p4) and on wildfire (a2p5, a3p2). Wildfire has no
claim-specific reader yet. Evo has only four statements with a computable reader, never three on one page. The Lab
and Connected Bio need new statements.

**The owner's direction (2026-12-10, verbatim):** "Definitely investigate the triad rule -- overall, we will be
focusing on how we can incentivize claim generation by actually posing a triad very early on so the student can
choose an idea to test or discuss early on; ideally this should be a triad with more "obvious" statements that
incentivize thinking but make choosing a testable or discountable statement as straightforward as possible in the
first encounter. Our goal is to scaffold the student into learning how to test claims and support them by attaching
runs -- we may even consider having the triads provide statements that are all easily workable, including potentially
three true statements -- this may require a different "intro triad" class of statement triads. This notion should be
generalized and work across all types (wildfire, flood, evolution readiness, connectedbio)."

**The owner's addendum (2026-12-10, verbatim; it governs timing):** "These intro triads should appear after the
student has had a chance to test out the interface decently (Hazbot should nudge as needed to ensure 2-3 runs) and
ideally collect some evidence that could support one of the triad statements already; after the student has tried 2-3
runs, Hazbot should nudge the student to save a run -- this should ideally be a run that will support a
statement--and then the intro triad should be teed up with at least one statement that can be supported by the run
they have already saved."

The earlier requirements still hold: one-run workable statements, three-true allowed, and general across wildfire,
flood, Evolution Readiness and Connected Bio.

---

# PART A — How it works today (factual, cited)

## A1. The data model

### A1.1 Where triads live

| Layer | File | What it holds |
|---|---|---|
| Authored (wildfire, flood) | `docs/pedagogy/store/authored/triads-wildfire.json`, `triads-flood.json` | `owner_rulings`, `conventions`, `kinds`, `stances`, `experiences`, `experienceMapping`, `proposals`, `signWordings`, `triads`, `noTriad`. Flood also has `labProposals` (the Lab face's TR-F-L1, TR-F-L2). Owner-reviewed 2026-12-03 (`review`, `owner_rulings`). |
| Authored (evo) | `docs/pedagogy/store/authored/triads-evo.json` | Same shape; `status: "PROPOSED"`, `reviewed_by_owner: false`, every triad `approved: false` (plan 023 D3). |
| Authored parts | `docs/pedagogy/store/authored/parts/triads-*.json` | Draft parts (not read by the generators below). |
| Check + owner sheets | `scripts/pedagogy-triads.mjs` (`checkTriads`, `checkEvoTriads`, `run`) | Writes `docs/pedagogy/review/triads-{wildfire,flood,evo}.md` and `triad-experience-mapping.md`. Run by `scripts/pedagogy-check.mjs:551-557` (G13) and `:687` (evo). |
| Generator | `scripts/pedagogy-triads-table.mjs` (`buildTriads`, lines 35-55) | Writes `packages/contracts/src/statements/triads.ts` (`WILDFIRE_TRIADS`, `FLOOD_TRIADS`), `triads-lab.ts` (`LAB_TRIADS`), `triads-evo.ts` (`EVO_TRIADS`). |
| Contract type | `packages/contracts/src/statements/triads.ts` | `TriadSign { ref; stance: "target"\|"against"\|"beside"\|"untestable"; proposed }` and `TriadRow { id; kind; target; retired; signs }`. Ids and closed words only. Sign words come from the statement table or the sign-wording tables at posing. |
| Curriculum member | `packages/contracts/src/curriculum.ts:134` | K3 `triads?: readonly TriadRow[]`. `drafts` (`:160-170`) lists members still PROPOSED; the poser refuses a draft member without `drafts=1`. |
| Paths/menu copy | `scripts/pedagogy-claims-paths-table.mjs` → `packages/contracts/src/claims/claim-paths*.ts` | Each triad's positions, `endsAt`, `fits`. Read by `apps/activity/src/claims/menu.ts` and `packages/reporting/src/opinion.ts:24-30` (`untestableTriadsOf`: WILDFIRE_ and FLOOD_CLAIM_PATHS only). |

### A1.2 Field meanings (authored triad)

The definitions are in `triads-flood.json` `conventions`, `kinds` and `stances`.

- **`target`** is the claim statement every sign's path leads back to.
- **`positions[3]`** are the signs. Each has:
  - `statement` (an approved id) or `proposal` (a `PROP-*` id), and `proposed`;
  - `role`;
  - `stance` (`target`, `against` = a rival, `beside` = compatible, `untestable`);
  - `truth`: G1's `trueInModel` from `claims-<sim>.json`, i.e. `true`, `false`, `unknown`, `not-a-claim` or `not-testable`;
  - `endsAt`, which follows the stance (`ENDS`, `scripts/pedagogy-triads.mjs:105`);
  - `established` (whether G1 settles the path's result);
  - `reveal` (a G3 entry of `reveal-<sim>.json`);
  - `leadsTo` (one or two sentences);
  - `signWords` (`table`, `proposal` or `signWording`);
  - `mechanism` (only on a mechanism sign).
- **`kind`** is one of 8 (`KINDS`, `:102`): `rival-pair-plus-third`, `two-rivals`, `three-conditions`, `interaction`, `whole-and-parts`, `fair-test`, `opinion`, `cannot-be-tested-here`.
- **`fits`** holds `interest`, `holds`, `notYet` and `pages`. `fits.pages` must be pages where G3 `availableOn` offers `all` for every sign's reveal (`:379-382`).
- The rest: `needs` (`"G15"` for an untestable sign), `serves`, `systems`, `signFit`, `responses`, `alternativeTo`, `retired`, `withoutTarget`.

A **reveal entry** (`reveal-<sim>.json`, G3) says how a run shows a claim. Its fields are `comparison` (`within-run`,
`runs`, `zones-or-runs`), `vary`, `hold`, `read`, **`minimumRuns`**, `minimumRunsReason`, `availableOn[{page, offers}]`
and, on flood, `seenEnough` (A–E, `water-table-at-surface`; defined in `reveal-flood.json` conventions, line 24).
`seeCounterpart` means "read through the counterpart's entry".

### A1.3 Composition rules today (quoted, with where enforced)

All of these are in `scripts/pedagogy-triads.mjs` `checkTriads` unless marked otherwise.

1. **Three signs:** "has ${ps.length} positions, want 3" (`:273`). Distinct: "the same statement is on two signs" (`:275`).
2. **Truth as G1:** "truth … differs from G1's record" (`:285`).
3. **Stance/truth consistency:** "a position against the target is true in the model" (`:303`); "a ${p.stance} position is false in the model" for target/beside (`:306`); untestable needs `not-testable` (`:304-305`).
4. **One target** (unless `withoutTarget`): "has N target positions, want 1 (or 0 with a withoutTarget note)" (`:348`). **The target must be true or unknown:** "the target must be true or unknown in the model" (`:357`).
5. **THE DISAGREE RULE (blocks three true):**
   - `if (tv.every((v) => v === true) || tv.every((v) => v === false)) te("all three statements are ${tv[0]} in the model: a dispute would have nothing to settle")` (`:368-369`).
   - `if (!ps.some((p) => p.stance === 'against' || p.stance === 'untestable')) te('no position pulls against the target …')` (`:370`).
   - Origin: plan 012 done-when, `docs/plans/2026-12-02-012-feat-claims-maps-and-moves-framework-plan.md:88-90`: "a test finds no triad whose three statements all sit on the same side (three true or three false, so a dispute would have nothing to settle) unless it is marked as an opinion triad". Pinned by `scripts/pedagogy-triads.test.mjs:78`.
6. **Kind rules:** opinion needs an untestable sign; an untestable sign needs kind opinion or cannot-be-tested-here; three-conditions needs `cannotAllHold` (`:371-373`); untestable needs `needs: ["G15"]` (`:361`).
7. **Mechanism rule:** a mechanism sign must be `refutable` (false, refuted by its own reveal) or `shown` (true, a G3 read shows it) (`:326-342`). This comes from the owner's ruling on TR-F-05, "Take out mechanism that can't be proven correct" (`triads-flood.json` `noTriad`).
8. **No first person on a sign** (`:313-324`). The owner, 2026-12-03: "\"I picked\" doesn't work for family signs".
9. **Pages:** `fits.pages` must offer every sign's reveal in full (`:377-382`).
10. **Evo, additionally** (`checkEvoTriads`, `:756-783`):
    - "wants exactly one target sign" (`:766`);
    - "wants a rival (a sign with stance against)" (`:767`);
    - "wants a target, a rival and a companion" (`:768`);
    - every triad `approved: false` (`:762`);
    - sign wording within `EVO_SIGN_BAR` words/characters and free of `EVO_BARRED_WORDS` (`:774-776`).
11. **Generator** (`scripts/pedagogy-triads-table.mjs:37-54`): the kind must be in `KINDS`, the stance in `STANCES`, and the target in the approved table. A proposal sign is carried as `proposed: true`.
12. **Run time** (`apps/activity/src/features/statement-family.ts:170-215`, `createTriadPoser`). `TRIAD_REFUSALS` (`:249`) are: `unknown-triad`, `retired`, `family-too-small` (never fewer signs than the triad has; owner 2026-12-06 "they don't degrade to two or one card"), `proposal-sign` (a sign not in the table given), `statement-refused` (the target must be a statement of this page; rivals pass `rivalWhyNot`), `run-open`, `dispatch-refused`.

**What does NOT exist:**
- No rule requires minimum runs, a computable reader, a shared variable or a shared page across a triad's signs (only `fits.pages` ⊆ the reveals' pages).
- No rule anywhere at run time reads which sign is "the false one". The statement card "Nothing judges the reply" (`features/statement.ts:66-78`, I4 note at `:79-86`).
- The pick's support intent is `rival` for a misconception and `compare` otherwise (`statement-family.ts:190-191`).

**What would break with three TRUE statements (verified 2026-12-10).** I ran a scratch script (not in the repo) that
calls `checkTriads` on `triads-flood.json`, with TR-F-05's rival ST-F-009 swapped for the true ST-F-033 as `beside`.
It prints exactly:

```
G13 flood: TR-F-05: all three statements are true in the model: a dispute would have nothing to settle
G13 flood: TR-F-05: no position pulls against the target (want an against or untestable position)
G13 flood: TR-F-05: serves ST-F-009, which is neither its target nor on a sign
```

The third error is an artifact of the edit. The full list of what breaks:
- The first two errors (`:369`, `:370`).
- In evo, also `:767` and `:768`.
- `pedagogy-check.mjs` fails, so the generator is not run.
- The contract type allows it.
- The poser and the card would show it without complaint: neither reads truth.
- Downstream, `stance` would have to be `target`/`beside` only. That is meaningless for an intro triad, and `endsAt` would all be `confirms-target`.

`node scripts/pedagogy-triads.mjs --check` on HEAD prints `pedagogy-triads: check ok`.

## A2. The posing rule, per family

### A2.1 Switches and profiles

`apps/activity/src/defaults.ts`:
- `triads=1` is in flood's profile (`:65`) and wildfire's (`:123`), both with `family=1`.
- The Lab's profile deliberately omits it (`:141-158`, comment `:153`; pinned by `apps/activity/e2e/lab-switches.spec.ts:149`).
- **There is no evo profile** (`DEFAULTS_PROFILE` has keys `flooding-model`, `wildfire-model`, `lab` only).
- `triadsOn` is `statement-family.ts:233-234`.
- `drafts=1` is in no profile (`defaults.ts:32-33`).
- Context deck: `context=1`, flood only (`:90`). Page tours: `tour=1`, flood only (`:108-113`), "after the context deck is dismissed".

### A2.2 Flood (geo-flood-678)

The rule is `apps/activity/src/engine/external/flood-situations.ts:169-196` (`FLOOD_TRIAD_ROW`, R-triad), code at `:614-649` and `:830-833`.
- **(a) In place of an R-card**:
  - at a seen-enough moment, when the card's claim is the target of an unretired FLOOD_TRIADS triad that fits;
  - AND the student was at **P2 or P3** for the claim just before the moment (`:619-628`).
  - Pinned: "at P1 before the moment (one run, none past the peak until the moment) the cards stay" (`flood-triad-rule.test.ts:53`); "at P3 before the moment, ST-F-032's R-card becomes R-triad TR-F-05" (`:32`).
- **(c) Route steps**:
  - at a stance or page entry, once ≥2 factor claims are attested: TR-F-03, then TR-F-16;
  - or an attested effect: the first triad holding one of its conditions (`:630-649`, `:830-833`).
- **Limits**:
  - once per student (`triadsShown`, any page) and once per visit;
  - a card under the budget, D4 `maxCards: 1` **per run**, `maxMoves: 2` per run, `maxVisitMoves: 4`, `quietMs: 20_000` (`curricula/geo-flood-678/situations.ts:48`);
  - due at a pause past the peak like a card, and ranked 1.5, ahead of R-card (`flood-scheduler.ts:99-114`, `:431-441`).
- **Hard-wired to flood**:
  - `FLOOD_TRIADS` in `flood-situations.ts:93,325,621`, `flood-scheduler.ts:210,728` and `engine/external/flood.ts:635` ("names no triad whose target it is");
  - on main, `FLOOD_TRIAD_STATEMENTS` in `features/flood-statement.ts:592,741,812`.

**First session on a1p7 (flood's first page, `FLOOD_LIVE_PAGE_IDS`), read from code:**
1. The context deck, then the a1p7 tour.
2. At the first act, R-first-run points at Start (P0, `flood-situations.ts:31-33`, `:786-791`).
3. Run 1 passes the peak. A seen-enough moment raises R-card for the knowledge side of ST-F-001/002 (or another a1p7 claim). The student is at P1, so it is **a card, not a triad**.
4. On a later run, a moment for a claim now at P2/P3 (e.g. ST-F-032) becomes TR-F-05 (ST-F-032 / ST-F-009 / ST-F-026).

**Earliest triad: the second past-peak moment, i.e. after ≥2 runs and after one card.**

### A2.3 Wildfire (wildfire-830)

`apps/activity/src/engine/policy/causal.ts:1025-1058` (`decideTriad`) rides on the statement row: `engine/index.ts:483`, wired by `features/engine.ts:242-251`, poser in `features/statement.ts:1219-1244`.

- The **statement row's gate** (`causal.ts:853-865`):
  - a causal page;
  - no run in progress;
  - "no run has been completed yet (amendment 11)";
  - "no run has been completed on this page during this visit (plan 020 WF2)";
  - one posing per page visit.
- **Ranking** (`:876-954`): a knowledge statement is posed **only beside a rival already posed** (`:911-917`).
- **`decideTriad`** picks a triad only when its *target* is the decided statement. Triad targets must be true (rule 4 above), so the row's first posing on a page (a misconception) is always a **card**. Pinned: "visit 1 decides ST-W-012 (no triad targets it): the card. Visit 2 decides ST-W-011: TR-W-04's three signs" (`engine/statements-family.engine.test.ts:635`).
- **TR-W-01 and TR-W-02 can never be posed.** They hold `PROP-W-*` proposal signs, and the wildfire poser's table is `WILDFIRE_STATEMENTS` (refusal `proposal-sign`, `apps/activity/src/features/flood-triads.test.ts:281`).
- Wildfire has **no situations in its profile** (`defaults.ts:125-126`).

**Earliest wildfire triad: the second visit to a page, after a completed run on that visit, with that page's rival already posed as a card.** Hard-wired: `WILDFIRE_TRIADS` and `WILDFIRE_STATEMENTS` in `statement.ts:1224-1242` and `features/engine.ts:251`.

### A2.4 The Lab (flood's Lab face) and Connected Bio

**What they are.**
- **The Lab** is the Concord water-model sim (`sim=lab`). It is a *face* of the flood curriculum (`apps/activity/src/curricula/geo-flood-678/lab.ts`, pages `a2p5`, `a3p2`, `:102-106`). It is reached two ways:
  - as guided pages;
  - as a companion tab on flood's open page (`geo-flood-678/index.ts:115-117`; `defaults.ts:103`).
- **Connected Bio** (`apps/activity/src/curricula/connected-bio-573/index.ts:1-23`) is a page table only: "its 51 authored statements are all inferred and none is approved (plan 019 OD12), so no statement, claim or triad runs there". `statements-bio.json` holds 51 rows marked `basis: "inferred"`. There is no `triads-bio`, `reveal-bio` or affordances file.

**The Lab's triads.**
- `LAB_TRIADS` is TR-F-L1 (ST-F-034 / 010 / 011) and TR-F-L2 (ST-F-035 / 015 / 014). They were approved 2026-12-07 "to be posed only on the open flood page".
- `curricula/hosted-triads.ts:23-45` adds them to the open page's bank only.
- **No rule poses them.** R-triad picks from `FLOOD_TRIADS` only, and `flood.ts:635` rejects others. `docs/completion/019-G2a.md:88-92` says: "Today they are posed through the triad poser (the debug handle `__hazbot.triads.pose`) only."
- On the guided Lab pages, `triads` is in `drafts` (`lab.ts:131`).
- The Lab's rows are R-lab-card, R-lab-tour, R-co-model-tab and R-co-link (`geo-flood-678/situations.ts:151-168`). None of them is a triad.

### A2.5 Evolution Readiness (evolution-readiness)

- **Data.** `EVO_TRIADS` has TR-E-01…26 (`packages/contracts/src/statements/triads-evo.ts`), all PROPOSED. `triads` is in the curriculum's `drafts`.
- **Situations on main.** One row, R-er-card (`apps/activity/src/curricula/evolution-readiness/situations.ts:1-20`): at a run's close it poses one claim card, never before the page's first closed run, never twice in one run.
- **On `er-nudges`.** Six PROPOSED nudge rows were added (`/Users/chaddorsey/.hazbot-worktrees/er-nudges/apps/activity/src/curricula/evolution-readiness/situations.ts:77-82`): R-er-revisit, -suggest, -display, -control, -first-run, -question.
- **The triad row was designed but not built.** Quoted from `/Users/chaddorsey/.hazbot-worktrees/er-nudges/docs/completion/028-SI.md:106-114`: "row `R-er-triad` (situation S7, `card: true`, priority 2 as flood's `FLOOD_TRIAD_ROW`, check "moment", move `pose:triad`), raised at a run's close (as R-er-card) for the first non-retired triad of EVO_TRIADS whose target and every non-proposed sign list the page, whose target the student has answered and whose other signs are unanswered … Left out." Plan 028 §8f (lines 289-296) defers it "for 029's posing rule".
- **On main the poser cannot read evo's statements** (it hard-codes `FLOOD_TRIAD_STATEMENTS`). Branch `er-fixes` commit `95e85049` adds `CurriculumStatements.triadTable` (`packages/contracts/src/curriculum.ts:62-66` there) and `statements.triadTable ?? FLOOD_TRIAD_STATEMENTS` in `flood-statement.ts`. Evo sets `triadTable: EVO_PROPOSED_STATEMENTS` (`/Users/chaddorsey/.hazbot-worktrees/er-fixes/docs/completion/028-FX.md:22-48`).
- **Today, even on er-fixes, a triad appears only through `__hazbot.triads.pose`**, with the URL `?sim=evolution-readiness&page=a1p1&drafts=1&…&family=1&triads=1` (`e2e/ec-triads.spec.ts`).
- **TEST_FROM_IDS** ("Test this", `apps/activity/src/evidence/claims.ts:299`) is flood + wildfire only. Evo statements cannot be taken up with "Test this".

## A3. What happens after a pick

1. **The pick.** A `sign-pick` on a triad's showing appends ONE `support`: intent `rival` for a misconception, else `compare`; rung 6; `decisionKey "<triad>:<showSeq>"`. It then appends the posing, which opens the statement card for the picked statement, and lowers the other signs (`statement-family.ts:188-196`). The pick is not a stance (plan 018 T10). If nothing is picked, the signs come down at the next Start (`:208-209`).
2. **The card** (`features/statement.ts:19-24`, `:66-78`).
   - **Agree / Disagree** require citing a completed run ("With no completed run the two are disabled and the card says so and offers Wonder"). Up to two runs can be cited (C10, `:47-55`).
   - **Wonder** takes a prediction.
   - **With `ask=1`** (flood's and wildfire's profiles), the picker adds "None of these" and "I haven't seen it yet", and a "Why?" box follows each answer.
   - **"Can't test -- this statement is an opinion."** appears only for rows listing `opinion` (owner ruling 19, 2026-12-04: only ST-W-046 and ST-F-024).
3. **Bringing it back.** R-revisit (flood, priority 1) re-poses a claim beside a later run with the earlier stance shown (I4, `statement.ts:79-86`). On wildfire a revisit is posed only through the debug handle (`statement.ts:1245-1248`). Evo's R-er-revisit exists on `er-nudges` only.
4. **Claim cards and attaching runs.**
   - Notebook claim cards (plan 020 CL1, `evidence/claims.ts`) offer `claim-attached` / `claim-detached` and "Make this a Claim".
   - "Test this" on an answered pushed card (OX9) opens a new "I think" statement with `from: <statement id>` (`claims.ts:290-328`).
   - The attach control on flood's words box is `attach=1` (`defaults.ts:82`).
5. **What counts as support.** Nothing in the product decides that a cited run supports or refutes the statement. What exists:
   - The flood claim tiers (`packages/contracts/src/sims/flood-claim-tiers.ts`) record exposure: seen-enough moments by condition A–E, "attested", and "cited does not match exposed".
   - Wildfire's seen-enough moment is one provisional, claim-independent condition, "fire-stopped-spreading" (`apps/activity/src/sims/wildfire-model/facts/index.ts:14-30`, OD9).
   - Evo's "shown" readers (er-nudges `028-CR.md:55-70`) rate 14 claims: 4 computable (ST-E-022 as against, 023, 031, 035) and 10 approximate. Evo runs carry readings only at start, pause and close, with no place and no birth or death (`028-CR.md:44-52`).
   - The Lab has three single-read conditions (`apps/activity/src/sims/lab/facts/seen-enough.ts:7-17`).
6. **Where a first-time student is likely to get stuck:**
   - (i) the first triad comes after ≥2 runs and a card (flood), or on a second visit (wildfire), so the "choose an idea" moment is late;
   - (ii) many triad signs need 2–8 runs (ST-F-028: 8; ST-F-005/006/010: 3; ST-F-008/011: 4; ST-W-024: 8; ST-W-049: 4);
   - (iii) several statements' truth is `unknown` in G1 (ST-F-004, 011, 028, 031, 034, 042; ST-W-024, 027, 036);
   - (iv) evo readers are mostly approximate;
   - (v) Agree/Disagree are disabled before any run;
   - (vi) misconceptions read through a counterpart (`seeCounterpart`), so the run that discounts them is the true claim's run, which the student must recognise.

**One-run workable statements, per family.** These need a reveal with `minimumRuns` 1 and a computable reader. For
wildfire, one run means `zones-or-runs` with ≤3 zones (no wildfire page has more than three zones,
`reveal-wildfire.json` ST-W-049 reason).

| Family | Statement (truth) | Page(s) offering it in full | Reader today |
|---|---|---|---|
| Flood | ST-F-001 "The areas next to the river and lower than it are the ones that flood." (T) | a1p7, a2p1, a2p6, a3p4, a4p5, a5p2, a5p5 | seen-enough B (computed from the run's series) |
| Flood | ST-F-002 "Only the spot I picked will flood…" (F; sign wording SW-F-002) | via ST-F-001 | B (counterpart) |
| Flood | ST-F-032 "A flood can keep going after the rain stops." (T) | same seven | C |
| Flood | ST-F-009 "When the rain stops, the flood is over." (F) | same seven | C |
| Flood | ST-F-033 "A flood can affect people whose buildings stay dry, by cutting off the roads they need." (T, mechanism, shown) | same seven | B |
| Flood | ST-F-017 "A flood only affects people whose buildings are under water." (F) | via ST-F-033 | B |
| Flood | ST-F-013 "Risk is higher where a flood is likely and there is more to lose." (T) | a2p6, a3p4, a4p5, a5p2, a5p5 | E |
| Flood | ST-F-012 "The place that floods the most is the place at the highest risk." (F) | via ST-F-013 | E |
| Flood | ST-F-029 "With enough levees in the right places I can keep the city dry, even in extreme rain." (F; first person) | a4p5, a5p2, a5p5 | E, but setting it up takes many levees |
| Lab | ST-F-035 "Rain soaks into farmland, but on pavement it cannot soak in, so it runs off." (truth unknown in G1; the Lab reveal is approved) | Lab a3p2 | computable `pavementStanding > farmStanding` |
| Lab | ST-F-043 "Rain makes a river rise only when it falls straight into the river." (misconception; G1 unknown) | Lab a2p5 | computable `bankRainInRiver > 0` |
| Lab | ST-F-044 "Water under the ground sits in big underground lakes…" (misconception; G1 unknown) | Lab a2p5 | computable (water-table-at-surface) |
| Wildfire | ST-W-011 (T, spark at bottom vs top), ST-W-012/013/014/015 (F, via 011) | a2p5 (and a2p3, a2p4, a3p3…a5p5 offer all) | **no claim-specific reader** (OD9 generic moment only) |
| Wildfire | ST-W-016 (T, grass vs forest), ST-W-018 (F, 3 vegetation zones) | a3p2 (and most pages) | none claim-specific |
| Wildfire | ST-W-001 (T, drought zones), ST-W-003 (F, via 011) | a2p3 onward | none claim-specific |
| Wildfire | ST-W-039 (T, line flattens after a good move, within-run) | a4p4, a4p6, a5p5 | none claim-specific |
| Evo | ST-E-023 (T), ST-E-022 (F) | a4p1, a4p2 | computable |
| Evo | ST-E-031 (T) | a6p2 | computable |
| Evo | ST-E-035 (T) | a7p1, a7p2 | computable |
| Evo | all others (G3 says `minimumRuns: 1, within-run` generically) | — | approximate (10) or no reader (the rest, incl. every a1 statement: ST-E-001, 002, 004, 005, 008) |
| Connected Bio | none | — | no statements approved, no reveal, no reader |

Notes on the table:
- Flood's G1 truth is `true`/`false` for every flood row above except where noted.
- The Lab rows' G1 truth is in `claims-flood.json`.
- The evo page ids are the current provisional ones and are being renamed (plan 028 §8).

## A4. Existing first-encounter scaffolds, and the decisions that shaped triads

**Scaffolds that already exist:**
- **First-run nudge.**
  - Flood R-first-run is a wordless point at Start at the first act (D9).
  - Evo R-er-first-run is on `er-nudges`, with draft W17-first-run.
- **Opening.**
  - The pre-simulation opening is plan 010 C11, behind a switch (ruling S8, plan 007:360-364).
  - The flood context deck is `context=1`.
  - Evo's decks are rebuilt per real activity (plan 028:170, 206-208).
- **Tours.**
  - Wordless page tours: `tour=1`, flood only, after the deck.
  - Affordance tours: G14, approved 27/27.
- **Ladder and fade.**
  - `apps/activity/src/engine/ladder/`: "glance, indicate, … ask, tell".
  - Fade of pushed cards: FD1, `fade=1` in flood's profile.
- **Testing control.** The "Family dispute" button (`dispute=`, `features/dispute.ts`; plan 019 G9) poses the next triad that fits.
- **No intro triad and no pre-run statement card exist.**

**Owner rulings a redesign would touch.** Paths as given, verbatim where quoted.

| Ruling | Where | What an intro triad would change |
|---|---|---|
| "No statement is posed before the session's first completed run (the owner, 2026-12-01)… it is not a standing product decision." (amendment 11) | `docs/plans/2026-12-01-007-feat-statements-and-idea-state-wildfire-plan.md:158`; code `causal.ts:857`; R-er-card "never before a page's first closed run" | **Not touched**: under the owner's addendum the intro triad comes after 2–3 runs. |
| Pre-simulation introduction "we will want to experiment with this as a switch" (S8) | plan 007:360-364 | Not used: no pre-run intro. |
| Triads must "lead to reinforcing the desired node either through confirmation or refutation" | plan 012:65-68 | The intro class has no target node. Each sign leads to its own one-run result. |
| Same-side triads forbidden "unless it is marked as an opinion triad" | plan 012:88-90; code `pedagogy-triads.mjs:369` | The intro class is exempt; existing triads are unchanged. |
| "triads don't absolutely have to include the claim, but often should…" | `triads-flood.json` owner_rulings | The intro class has no target. |
| Bank free of pages; "for other sequential cases, it will likely be tied" (Q3) | `triads-flood.json` owner_rulings | Intro triads are tied to an activity's first model page. |
| "Triads / disputes are the family mode for statements -- they don't degrade to two or one card" | plan 018:1561-1565 | Kept: intro triads always have three signs. |
| A triad may come up wherever its TARGET may be posed; a rival opens off-page (answer 1) | plan 018:1684-1698 | Intro rule: every sign must be one-run workable on the page. |
| Triad "never raised during a run"; at a pause past the peak like a card; ahead of a plain card (SC1) | plan 018:1786-1787; `flood-scheduler.ts:105-114` | Kept for intro triads. |
| Each triad once per student | plan 018:1592-1597 | Kept. |
| "Can't test" only for ST-W-046 and ST-F-024 (ruling 19) | `docs/completion/OWNER-RULINGS-2026-12-04.md:26` | Intro triads hold no opinion sign. |
| Mechanism rule | `triads-flood.json` owner_rulings; `pedagogy-triads.mjs:326-342` | Kept. |
| Evo: target + rival + companion; everything PROPOSED | plan 023:839-846; `checkEvoTriads` | The intro class is exempt from the shape; still PROPOSED on evo. |
| Plan 028 §8f: "pose an easy 'intro triad' very early … statements one-run workable, three true statements allowed" | plan 028:289-296 | This document. |
| "R6. Hazbot and the page never save, remove, attach or detach on the student's behalf." | `docs/brainstorms/2026-11-30-saved-runs-requirements.md:67` | Kept. The student saves and attaches; Hazbot only points. |
| "R21. The first slice adds no policy rows, no prompts and no Hazbot behaviour that reacts to saves or attachments." Restated in plan 005: "Nothing reacts to a save or an attachment (R6, R21, amendment 73): no policy row, prompt, elicitation, ladder target or Hazbot behaviour reads one" | requirements `:125-126`; `docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md:263-265`; code comments `features/saved-runs.ts:13-15`, `main.ts:262-264`, `:374-375` | **Changed by the owner's addendum.** A save nudge and an intro triad chosen by the saved run both react to the record of runs and saves. R21 was scoped to "the first slice"; the code comments state it as standing, so they must be updated with the change. |

## A5. Runs, saves, and evaluating a saved run (for the owner's addendum)

### A5.1 Nudges toward runs today, and whether any counts runs

| Family | Rows | Counts runs? |
|---|---|---|
| Flood | R-first-run (P0): a wordless point at Start at the visit's first act, only when no run was ever started on the page (`engine/external/flood-situations.ts:31-33`, code `:786-791`). R-slider (S1): a run cut before the peak (`:27-30`). R-suggest (S2): a run closed with no seen-enough moment for the last-answered claim (`:18-22`). R-display (S4) (`:23-26`). R-question (OQ): a run started on the open page with no question (`:214-226`). | **No.** Only "no run ever on the page" (`runEver`, `:791`). |
| Wildfire | Causal rows in `engine/policy/causal.ts`: row 1 "spark placed before the first completed run, thinking box empty, not yet invited" (`:246`); "third run in a row with exactly the same setup" (`:408`); fair-test and graph rows (`:270-469`). | One row counts *identical* consecutive runs (`:408`). Nothing counts runs toward a goal. |
| Lab | R-lab-card, R-lab-tour, R-co-model-tab, R-co-link (`curricula/geo-flood-678/situations.ts:144-168`). | No. |
| Evo | Main: R-er-card only (`curricula/evolution-readiness/situations.ts:14-20`). `er-nudges`: R-er-first-run (first act, no `ModelStarted` on the page), R-er-control (a run closed and the page's control never changed), R-er-suggest, R-er-display, R-er-revisit, R-er-question (`/Users/chaddorsey/.hazbot-worktrees/er-nudges/apps/activity/src/curricula/evolution-readiness/situations.ts:77-82`; `028-SI.md:22-29`). | No. |
| Connected Bio | None. | — |

### A5.2 How a run is saved

- **Saving is the student's act only.**
  - `apps/activity/src/features/saved-runs.ts:7-15`: "Save this run" works "while a run is running or paused, and after it ends **until the next run starts or the page changes**". "Save this moment" works while paused. "Neither Hazbot nor the page saves or removes anything, and nothing reacts to a save."
  - A save appends a `saved` entry (`packages/contracts/src/evidence.ts:814-830`): `item` (`run:<sessionId>:<startedSeq>` or `moment:<sessionId>:<startedSeq>:<pausedSeq>`, `evidence/saved.ts:47-49`), `startedSeq`, `pausedSeq`, `page`, `pieces` (picture, end state, replay), `reproducible`, and optionally `sim` (companion runs, L3).
  - Remove appends `unsaved`.
- **Where the shelf is:**
  - **Wildfire:** with its engine (`main.ts:265-289`).
  - **Flood, the Lab and evo:** pages without an engine whose adapter declares `runRecord` and `runPhase`, once "our column" exists, i.e. `statements=1` or the words box (`main.ts:368-389`). `mountFloodStatement` sets `dataset.statements = "flood"` for every curriculum it mounts (`features/flood-statement.ts:709`). The adapters that declare `runRecord` are flood, Lab, evo and wildfire (`apps/activity/src/sims/*/adapter.ts`).
  - **With `notebook=1`** (flood's profile, `defaults.ts:97`): the shelf moves into the notebook's Runs tab. Its save row ("Save this run") moves to the notebook footer, "shown under BOTH tabs" (`features/notebook.ts:14-19`).
  - Companion (Lab) runs join flood's shelf (`main.ts:386-388`).
  - **Connected Bio:** no adapter `runRecord` was found; not checked further.
- **The only save reminder today** is the page-change control's status line: "Once you go to the next page, this run can no longer be saved." (`features/page-change.ts:81-83`, `:177-183`, fed by `savedRuns.unsavedEndedRun()`, `main.ts:285`). It does not block the page change, and Hazbot does not point.
- **No page anchor for the save control exists.** `features/page-anchors.ts:37-38` has `page:question` and `page:notebook` only. A wordless point at "Save this run" needs one new anchor row there.

### A5.3 Can a claim reader be evaluated against an already-saved run at pose time?

A saved item names its run by `startedSeq` (and `pausedSeq` for a moment). Each family's facts are pure folds over
the record, so a pose-time check is "fold the record, keep the pieces whose run is the saved run".

| Family | Reader | Keyed by | Pose-time check |
|---|---|---|---|
| Flood | `deriveSeenEnough(entries, page, map)` (`apps/activity/src/claims/seen-enough-moments.ts:109`) → moments with `claim`, `condition`, `startedSeq` (`packages/contracts/src/sims/flood-seen-enough.ts:44-56`) | `startedSeq` | Direct match with `saved.startedSeq`. Needs the time-course entries `facts=1`/`tiers=1` write (implied by `situations=1`). For a saved *moment*, count only reads at or before `pausedSeq`. Cost: one fold per pose, linear in the record; no access to the simulation. |
| Lab | Lab seen-enough moments from `time-course` entries with `sim: "lab"` (`features/lab-facts.ts` via `main.ts:348-351`; rules `packages/contracts/src/sims/lab-facts.ts:106-114`; fold `sims/lab/facts/fold.ts:85`) | the run's `startedSeq` | Same as flood. A companion run's `saved` entry carries `sim: "lab"`. |
| Evo | `deriveErShown(entries)` (er-nudges `sims/evolution-readiness/facts/shown.ts:406`) → `ErShownPiece { claim, page, run, seqs }` (`:40-48`) | the run's ordinal `run`, not `startedSeq` | Needs a join from ordinal to `startedSeq` through the same fold's runs (`facts/runs.ts`). This is a small pure helper. Only 4 claims are computable; 10 are approximate. |
| Wildfire | No claim-specific reader. The OD9 moment is one generic condition (`sims/wildfire-model/facts/index.ts:14-30`). The saved item's end state (K8, `saved-runs.ts` header) and the logged outcome (per-zone `burnRates`, burned acres) hold what a reader would need. | — | Not possible until readers are written (B7 unit U8). |
| Connected Bio | None. | — | Not possible. |

**Truth direction.** A flood moment says the run has *shown enough* of a claim, not which way. For a true claim, a
moment means the run supports it. For a misconception read through its counterpart (`seeCounterpart`), the same
moment means the run discounts it. Evo's "shown" pieces are written per claim and include "evidence against" pieces
(ST-E-018, ST-E-022).

### A5.4 Is triad selection static or dynamic today?

- **The composition is static.** Every triad is an authored triple (A1).
- **The selection is record-filtered but order-fixed**, always "the first that fits" in authored order:
  - flood R-triad: `ts[0]` of the triads targeting the card's claim that fit (`flood-situations.ts:621-627`); route steps fixed to TR-F-03, then TR-F-16 (`:196`, `:636-641`);
  - wildfire `decideTriad`: first in table order (`causal.ts:1053-1057`);
  - the dispute button: the next that fits, in bank order (plan 019 G9).
- **Filters:** retired, `fits` (family size, signs in the table, target on the page), once per student (`triadsShown`), path position P2/P3.
- No filter reads run *content* or saved runs. Choosing a row by "contains a statement the saved run supports" is new, but it is the same shape as today's filters: a predicate over the record, applied to authored rows in order.

---

# PART B — PROPOSAL (not approved; the owner decides)

## B1. The class: "intro triad"

**Definition.** Three statements, put up together by three siblings on the first model page of an activity, after the
student's 2–3 runs and a saved run (B3), before any ordinary triad. Each statement is "obvious" and settled, for or against, by ONE ordinary run of that page, read
by a computable reader. No sign is privileged: there is no target and no stances. Any truth mix is allowed, including
three true. The pick is the start of a guided test, not a dispute.

**Composition rules.** Each is checkable by a script with no judgment. IT = intro triad.

| # | Rule | How the check reads it |
|---|---|---|
| IT1 | Exactly three signs, three different statement ids | array length, Set size |
| IT2 | Every sign is a statement in the curriculum's statement table (approved; on evo, in `EVO_PROPOSED_STATEMENTS` while evo is a draft): no `PROP-*` | membership in the generated table |
| IT3 | Every sign is a G1 claim record with `trueInModel` exactly `true` or `false`: not `unknown`, not an "about" statement, not `not-testable` | `claims-<sim>.json` |
| IT4 | One run: the sign's reveal entry (after following `seeCounterpart`) has `comparison` `within-run` and `minimumRuns` 1, or (wildfire) `zones-or-runs` with `minimumRuns` ≤ 3 | `reveal-<sim>.json` / `reveal-lab.json` |
| IT5 | Offered in full on the page: `availableOn` lists the posing page with `offers: "all"` | same |
| IT6 | A computable reader exists for the sign on that sim | the reader table of B2 (`readerStatus === "computable"`) |
| IT7 | Mechanism rule as today (`refutable` or `shown`) | reuse `checkTriads` lines 326-342 |
| IT8 | No first person on the sign (sign wording where needed) | reuse `firstPersonIn` |
| IT9 | Short: ≤ `EVO_SIGN_BAR.maxWords` words on the sign (applied to every family), and the measured sign fit (`sign-length.statements.json`) is not "too long" | word count, existing snapshot |
| IT10 | Not all false (see owner question Q1) | truth values |
| IT11 | At most one sign needs a setting change from the page's defaults (`vary` non-empty) | reveal `vary` |
| IT12 | At least one sign is TRUE and settled by a run with the page's default settings (`vary` empty), so an ordinary saved run can support it (the owner's addendum: "at least one statement that can be supported by the run they have already saved") | truth + reveal `vary` |

"Reading level" is left out as a check. No measure in the repo is objective, so IT9 stands in for it.

## B2. Data-model change (smallest that works for every family)

**Recommended: a new authored file, generated table and curriculum member.**
- **Authored.** `docs/pedagogy/store/authored/intro-triads.json`, one file for all curricula, keyed by curriculum id. Rows are `{ id: "IT-<F|W|E|L|C>-nn", activity: "a1", signs: ["ST-…","ST-…","ST-…"], why: "…", status: "PROPOSED" | "APPROVED", approval? }`.
  - `activity`, not a page id, so the row survives evo's page renaming (plan 028 §8). The page is chosen by the rule in B3.
  - The file never copies wording, as with the triad bank.
- **Reader table.** A small authored or derived map `readerStatus` per sim and statement: `computable | approximate | none`.
  - Flood: computable where `reveal-flood.json` has `seenEnough`.
  - Lab: computable where `LAB` seen-enough rules exist (`packages/contracts/src/sims/lab-facts.ts:106-114`).
  - Evo: from er-nudges `028-CR.md` (4 computable).
  - Wildfire: none today.
- **Check.** `scripts/pedagogy-intro-triads.mjs --check` implements IT1–IT11. It is one new line in `scripts/pedagogy-check.mjs`.
- **Generator.** `scripts/pedagogy-intro-triads-table.mjs` writes `packages/contracts/src/statements/intro-triads.ts` with `IntroTriadRow { id; curriculum; activity; signs: readonly string[] }`.
- **Contracts.** A new member **K18 `introTriads?: readonly IntroTriadRow[]`** on `Curriculum` (`packages/contracts/src/curriculum.ts`), added to `CURRICULUM_MEMBERS` and the capability table (`apps/activity/src/curricula/capabilities.ts`). Being a member lets it be listed in `drafts`, which is how evo, the Lab and wildfire keep proposed content off without `drafts=1`.

**Untouched:**
- `triads-*.json`, `TriadRow`, `FLOOD_TRIADS` / `WILDFIRE_TRIADS` / `EVO_TRIADS` / `LAB_TRIADS`;
- `checkTriads`, `checkEvoTriads`;
- R-triad, `decideTriad`, the claim paths, the menu, `untestableTriadsOf`.

**No existing check needs to learn the new class**, because intro triads are never in the `triads` arrays. The
disagree rule (`pedagogy-triads.mjs:369-370`) and evo's shape rules (`:766-768`) keep guarding disputes.

**Answer and feedback logic when no sign is "the false one".** No such logic exists (A1.3). The card never judges,
and the pick's support intent is `rival`/`compare` by node kind. Nothing at run time changes.

**Rejected options:**
- **(R1) `kind: "intro"` inside the existing `triads` arrays.** Every consumer would need an exclusion: `decideTriad`, R-triad (`flood-situations.ts:621`), `flood.ts:635`, `flood-scheduler.ts:728`, the dispute button, the claim-paths generator, `untestableTriadsOf`, and `checkTriads`' target/stance/disagree rules. Missing one exposes an all-true triad as a dispute.
- **(R2) Relaxing the disagree rule globally.** This loses the plan 012 guarantee for disputes, which the owner set.
- **(R3) Keying rows by page id.** Evo's ids are being renamed (plan 028 §8). Wildfire and flood page ids are stable, but one keying rule for all families is simpler.
- **(R4) Putting `introTriads` inside `CurriculumStatements`, as er-fixes put `triadTable`.** It could not then be listed in `drafts` separately from the statements.

## B3. The sequence and the posing rule (one rule, every family)

The owner's addendum governs. Each family gets the same four steps, on the **anchor page**: the first model page of
each activity, i.e. the first page in the curriculum's `pageOrder` whose activity is the row's `activity` (read as
K16 `questions.pages` already reads activities) and on which at least one approved intro row passes IT5.

### B3.1 Step 1: get to 2–3 runs (row `R-intro-runs`, family-neutral)

- **When.** At a run's close on the anchor page (flood: `run-ended`/`run-cut` once its series is in; evo:
  `er-run-closed`; Lab: span close; wildfire: `SimulationEnded`/cut), when:
  - the page's closed runs this activity are fewer than **N** (owner's Q2; recommend N = 2 before the save nudge may
    fire, 3 as the cap);
  - no intro triad of this activity has been shown.
- **What.** A wordless point at Start. It reuses the `offer-first-run` point R-first-run makes (`start-stop-button`),
  or on evo the page control of R-er-control when that control was never changed. A different setting gives the
  reader more to find.
- **Limits.** Dropped if the student starts a run first (`dropWhen: run-started`, as R-first-run). Priority 6, as
  R-first-run. It counts against the run's moves, not its card.
- **Run 1 is already covered** by R-first-run (flood) and R-er-first-run (evo, er-nudges). **Missing:** wildfire's row 1
  only invites the thinking box, and the Lab has no first-run row. R-intro-runs at "zero closed runs, first act" gives
  them one.

### B3.2 Step 2: the save nudge (row `R-intro-save`, family-neutral)

- **When.** At a run's close on the anchor page, inside the save window (before the next Start: `saved-runs.ts:8-10`),
  when:
  - (a) the page has at least N−1 closed runs, counting this one (recommend: from the 2nd run);
  - (b) the student has saved nothing from this page in this activity;
  - (c) **the closing run supports** (A5.3: a computable reader's piece on this run) at least one statement that is a
    **true** sign of an approved intro row for this page. A discounted false sign counts only if Q1 allows
    "support" to mean "discount".
- **What.** A wordless point at the save control. The new anchor is `page:save-run` in `features/page-anchors.ts`,
  the notebook footer's "Save this run" (`notebook.ts:17-19`) or the shelf's.
- **Limits.**
  - Dropped when the student saves or starts a run.
  - Once per run, at most twice per activity.
  - Priority 5: ahead of R-intro-runs, behind cards.
  - It is a move, not a card.
- **If no run shows an eligible statement by run N (the cap)**, choose among:
  - **(i, recommended)** nudge one more run (R-intro-runs once more), then, after run N+1, nudge a save of the latest
    run anyway;
  - (ii) nudge the save at run N whatever it shows;
  - (iii) never nudge, and wait for an unprompted save.

  "Ideally a run that will support a statement" is what (c) steers.

### B3.3 Step 3: pose the intro triad, chosen by the saved run

- **When.** At the first quiet moment (D4 `quietMs`) after a `saved` entry for a run of the anchor page, with no run
  open. That is the next pause-past-the-peak or close if the student restarted at once. Never during a run (kept from
  plan 018 T8/SC1). Also offered on a later visit to the page if it was never posed.
- **Which row** (pose-time selection, `selectIntroTriad(entries, page, rows)`, pure):
  1. Take the approved rows for this activity, in authored order, that pass IT5 on the page and were never shown.
  2. Keep those with at least one sign the **most recent saved run** of the page supports (A5.3). Prefer a row where
     that sign is true. Among equals, authored order.
  3. If none qualifies with the latest save, try the student's other saved runs of the page, newest first.
  4. If still none (the student saved an unhelpful run despite step 2):
     - **(i, recommended)** pose the first row anyway. Each sign is one-run workable, so the pick leads to "run it
       once and save it", the B4 path for an unsupported pick;
     - (ii) hold the triad and nudge one more run and save;
     - (iii) skip the activity.
- **What is recorded.** The `support` names `decisionKey "intro:<row>:<saved item>"`, so the record says which saved run
  chose the row.
- **Budget.** The triad is the run's one card (it takes the place of that run's R-card / R-er-card / statement row),
  ranked as triads are (1.5).
- **Recurrence.** Once per activity, never again for that activity. Fade: skip an activity's intro sequence once the
  student has twice, unprompted, cited a saved run in an Agree/Disagree (checkable from `statement` entries whose
  `evidence` names a run that has a `saved` entry).
- **Hand-off.** The intro triad's statements count as posed (`causal.ts:896`'s rule; flood's `once`). Ordinary
  triads take over from the next page.
- **Amendment 11** ("no statement before the first completed run") **is no longer touched**: 2–3 runs precede the
  triad. The earlier pre-run options of this document (pose on arrival; pose at first act) are **rejected by the
  owner's addendum**.

### B3.4 Where it lives

- Steps 1–2 are **rows**, raised by each family's existing scheduler:
  - flood: candidate kinds beside R-resource/R-triad/R-prove, `flood-situations.ts:228-237` pattern;
  - Lab: `lab-situations`;
  - evo: `ER_SITUATION_ROWS`, on the er-nudges reader;
  - wildfire: no situations in its profile (`defaults.ts:125-126`), so a small mounted feature reading the same pure
    predicates.
- The **predicates are shared and pure**, in `apps/activity/src/features/intro-sequence.ts`:
  - `closedRunsOn(entries, page)`;
  - `savedFrom(entries, page)`;
  - `supportsOf(entries, startedSeq, pausedSeq) -> statement ids` (a per-family reader port: flood `deriveSeenEnough`,
    Lab fold, evo `deriveErShown` plus the ordinal join, wildfire U8);
  - `selectIntroTriad`.
- Posing uses the page's triad poser (`createTriadPoser`, `statement-family.ts:309`). The intro row is adapted as
  `TriadLike { id, retired: false, target: <the supported sign>, signs }`. Using the supported sign as `target`
  passes the poser's page rule.
- The switch is `intro=1`, which needs `family=` (≥3 siblings), `triads=1`, and a shelf (A5.2).
- **Rejected:**
  - one generic situations row for every family (wildfire has no scheduler in its profile);
  - composing triads freely from an eligible pool at pose time (every triple would need owner review; authored rows
    plus dynamic *selection* give the needed flexibility).

## B4. The first-encounter walk-through (ending with the saved run attached)

1. **Runs 1–3.**
   - The deck and tour play.
   - R-first-run points at Start.
   - Run 1 closes, and R-intro-runs points at Start (or at an unchanged control).
   - Run 2 closes. Its reader shows, say, ST-F-032 (flood, condition C: water stays after the rain).
2. **Save.** R-intro-save points at "Save this run" while the window is open. The student saves: a `saved` entry,
   item `run:<s>:<startedSeq of run 2>`. The new card's note field opens (plan 019 N1, existing).
3. **Pose.** At the next quiet moment, `selectIntroTriad` picks the first row containing ST-F-032, e.g. IF-1
   (ST-F-001, ST-F-002, ST-F-032). Three siblings put it up (existing poser), and the decision key names the saved
   item.
4. **Pick.**
   - **The student picks a sign the saved run supports** (ST-F-032). The card opens. Agree's picker ("Which run is
     your evidence?") lists the completed runs, including run 2 (statement card, C10). **Missing:** a wordless point
     at run 2's option, or at its shelf card. That is a new point target or a pre-selected option; the owner's call.
     The student agrees, citing run 2. "Why?" follows (`ask=1`).
   - **The student picks a sign the saved run does not settle** (e.g. ST-F-002): Wonder or "I haven't seen it yet",
     then R-first-run-style point at Start, run, then R-revisit (I4, priority 1) beside the new run, cite, and a save
     nudge for that run.
5. **Attach.**
   - With claim cards (`notebook=1`), the answered card offers "Test this" (`evidence/claims.ts:290-328`). The
     student's own statement then takes the saved run by `claim-attached` (CL1). This is the existing attach path,
     ending with the run they saved in step 2 attached.
   - **Missing:**
     - evo: `TEST_FROM_IDS` (`claims.ts:299`) is flood and wildfire only;
     - wildfire: the notebook is not in its profile, and its revisit is debug-only (`statement.ts:1245-1248`);
     - Lab: no revisit row.
6. **No verdict anywhere** (existing rule; Q4).


## B5. Candidate intro triads per family (existing statements first)

Every row below must pass IT1–IT11 before it is proposed. "Fails ITn" means it needs work first. Truth is from G1.

**Flood (geo-flood-678).** Readers are computable (seen-enough B/C/E). These are the strongest candidates.
- **IF-1, activity a1 (a1p7):** ST-F-001 (T) · ST-F-002 (F, sign wording SW-F-002) · ST-F-032 (T). One heavy/long storm (the page's prescribed run) settles all three: B for 001/002, C for 032.
- **IF-2, all true, a1 (a1p7):** ST-F-001 (T) · ST-F-032 (T) · ST-F-033 (T, mechanism `shown`). Same single run. ST-F-033's table `pages` are a3p4/a5p2, but its reveal offers all on a1p7. IT5 reads the reveal, not the table's pages, as ordinary rivals already do (answer 1 of 2026-12-06).
- **IF-3, activity a3 (a3p4):** ST-F-033 (T) · ST-F-017 (F, via 033) · ST-F-032 (T). Roads cut off while buildings stay dry; one run.
- **a2 (a2p1):** ST-F-032 · ST-F-009 · ST-F-001 also passes, but 032 and 009 are direct opposites. The owner may prefer that, or may not.
- **a4/a5:** no strong candidate. Levee and future-map claims need 2+ runs, and ST-F-029 is first person and needs many levees.

**Wildfire (wildfire-830).** **Every candidate fails IT6** until claim-specific readers exist (OD9's moment is generic). The logged outcome has per-zone `burnRates` and burned acres (`facts/index.ts:18-22`), so a two-zone comparison reader is plausible. Building it is unit U8.
- **IW-1, a2p5:** ST-W-011 (T) · ST-W-012 (F) · ST-W-013 (F). These are exactly TR-W-04's signs: one run with two zones (spark bottom, spark top) settles all three. TR-W-04 is the closest thing to an intro triad that exists today.
- **IW-2, a3p2:** ST-W-016 (T, grass vs forest) · ST-W-018 (F, three vegetation zones) · ST-W-001 (T, two drought zones). One run with up to three zones; IT11 allows one setting change.
- **IW-3, a2p3 (wildfire's first model page):** ST-W-001 (T) · ST-W-003 (F, via ST-W-011) · ST-W-016 (T). Each is a two-zone run, but three different setups, so it fails "one run" for the triad as a whole. Prefer IW-1/IW-2, or a new a2p3 statement.

**Evolution Readiness.** Only ST-E-022, 023, 031 and 035 are computable, and no page has three. All evo statements are PROPOSED.
- **IE-1, activity a4 (first model page):** ST-E-023 (T) · ST-E-022 (F) · ST-E-024 (T). This is TR-E-13's signs. **Fails IT6** on ST-E-024 (approximate).
- **IE-2, activity a7:** ST-E-035 (T) · ST-E-033 (T) · ST-E-034 (F). **Fails IT6** on 033 and 034 (no reader).
- **Activity a1 (where a student starts):** ST-E-001 (T) · ST-E-002 (T) · ST-E-004 (F) are "obvious" and `within-run` in G3, but **no reader exists**. The run state holds no place (`028-CR.md:44-52`), so whether a per-box reader is computable at all is an open engineering question.
- **What evo needs:** computable readers for a1's statements, or a1 statements whose result is a whole-field count. *Illustration of the kind only:* a statement about whether any plant makes flowers in a run.

**Lab face (sim `lab`, pages a2p5 and a3p2).** Readers are computable. Statements are missing.
- **a2p5:** ST-F-043 (misconception) and ST-F-044 (misconception) are computable from one run. ST-F-034 is a single-read reader, but G1 truth is `unknown` (**fails IT3**). It needs a **true** one-run statement, e.g. the true counterpart GAP-F-20 already named in `triads-flood.json` `noTriad` for ST-F-043.
- **a3p2:** only ST-F-035 is a statement of the page, and its G1 truth is `unknown` (**fails IT3** unless the owner accepts the Lab reveal as settling it). It needs two more one-run statements about the same view (pavement vs farmland).

**Connected Bio.** No candidates: no statement is approved, and there is no reveal, reader, claim map or family wiring. It needs, in order:
1. owner approval of statements (OD12);
2. reveal entries;
3. readers;
4. a curriculum statements member.

The kind of statement needed is one whose result one run of the spaces sim shows on screen. The intro rule itself would need no change.

## B6. Shared code vs per-family data

- **Shared:**
  - the IT check and table generator;
  - `IntroTriadRow` and K18;
  - `features/intro-sequence.ts`: the pure predicates `closedRunsOn`, `savedFrom`, `supportsOf` (port), `selectIntroTriad`, the fade reading, and the `intro=1` switch;
  - the row definitions R-intro-runs and R-intro-save (one shape; each family's scheduler raises them);
  - the page anchor `page:save-run` (`features/page-anchors.ts`);
  - the `TriadLike` adapter into `createTriadPoser`.
- **Per family:**
  - the rows in `intro-triads.json`;
  - the reader-status entries;
  - the readers themselves (wildfire, evo, Connected Bio need new ones), and each family's `supportsOf` port (flood `deriveSeenEnough`; Lab fold; evo `deriveErShown` plus the ordinal→`startedSeq` join);
  - where R-intro-runs and R-intro-save are raised (flood situations, Lab situations, evo ER rows, a small wildfire mount);
  - which mount passes the poser (flood, Lab and evo through `mountFloodStatement`; wildfire through `features/statement.ts`);
  - the revisit row for step 4 (wildfire and Lab missing).
- **Also shared, and not the intro feature, but needed for evo:** generalise the flood-hard-wired places listed in A2.2 and `TEST_FROM_IDS` to read the curriculum's tables. The er-fixes `triadTable` change is the first of these.

## B7. Units (each small enough for a cheaper model)

Each unit is checkable without judgment. U1–U6 change no behaviour without `intro=1`. The replay hashes and existing e2e must stay byte-identical.

| Unit | Goal | Files | Done when |
|---|---|---|---|
| U1 | Contracts: `IntroTriadRow`, K18 `introTriads` member | `packages/contracts/src/statements/intro-triads.ts` (type + empty tables), `curriculum.ts`, `apps/activity/src/curricula/capabilities.ts` | `npx vitest run src/curricula` passes; `tsc -b` exits 0; capability table lists `introTriads` for every curriculum as absent |
| U2 | Reader-status table | `docs/pedagogy/store/authored/reader-status.json` (or derived in the script) | a test asserts the computable sets exactly: flood = ids with `seenEnough` in `reveal-flood.json`; Lab = {ST-F-034, 035, 043, 044}; evo = {ST-E-022, 023, 031, 035}; wildfire = {} |
| U3 | Check IT1–IT11 | `scripts/pedagogy-intro-triads.mjs`, `.test.mjs`, one line in `pedagogy-check.mjs` | fixtures: IF-1 passes, IF-2 (all true) passes, an all-false row fails IT10, a row with ST-F-008 fails IT4, with ST-F-004 fails IT3, with a `PROP-*` fails IT2, with ST-W-011 fails IT6; `node scripts/pedagogy-check.mjs` exits 0 on HEAD data |
| U4 | Generator | `scripts/pedagogy-intro-triads-table.mjs` | two runs give identical bytes; refuses (exit 1) any row failing U3 |
| U5 | Poser takes intro rows | `features/statement-family.ts` (adapter only) | unit test: posing IF-1 on a1p7 dispatches one `showSigns` with ideas [ST-F-001, ST-F-002, ST-F-032] in order; `triadsShown` over the intro table finds it; existing `flood-triads.test.ts` passes unedited |
| U6 | Shared predicates | `features/intro-sequence.ts`, `.test.ts` | pure tests on recorded fixtures: `closedRunsOn` counts closed runs per page; `savedFrom` returns the page's `saved` items minus `unsaved`; flood `supportsOf(entries, startedSeq)` returns ST-F-032 for a fixture run that passed condition C and [] for a run cut before the rain ended; for a saved *moment* only reads ≤ `pausedSeq` count; `selectIntroTriad` returns the first approved row holding a supported true sign, else (fallback i) the first row, and never a row already shown |
| U7 | Rows R-intro-runs, R-intro-save + anchor | flood `engine/external/flood-situations.ts` (candidate rows beside R-triad, not in FLOOD_SITUATION_ROWS), `flood-scheduler.ts` ordering, `features/page-anchors.ts` | scheduler tests: after run 1 closes with no save, R-intro-runs is raised and dropped by a Start; after run 2 closes showing ST-F-032 and nothing saved, R-intro-save points at `page:save-run`; dropped by a `saved` entry; never raised without `intro=1` (E2/H2 harness output byte-identical) |
| U8 | Pose after the save | `features/intro-sequence.ts` mount, `features/flood-statement.ts` (poser gets intro rows) | test: a `saved` entry for run 2 then a quiet interval with no run open → one `showSigns` with IF-1's ideas, support `decisionKey` `intro:IF-1:run:<s>:<seq>`; not during a run; not twice; without `intro=1` nothing |
| U9 | Lab and evo ports + rows | Lab situations, evo ER rows (on the er-nudges base), evo ordinal join | per family, the U7/U8 tests' equivalents on one fixture; evo behind `drafts=1` |
| U10a | Wildfire readers + mount | `sims/wildfire-model/facts/` readers for ST-W-011, 016, 018 from per-zone outcome; small wildfire mount for the two rows | reader tests on recorded outcomes (true when the bottom-spark zone's burned acres exceed the top's at the read, false otherwise); U2's wildfire set becomes {ST-W-011, 016, 018}; the wildfire replay sha1 unchanged without `intro=1` |
| U10b | Follow-through | `TEST_FROM_IDS` from the curriculum (`evidence/claims.ts:299`); R-revisit for an unsupported intro pick | evo `planTestClaim` accepts an evo id; flood test: intro pick of a statement the saved run did not show, then a run, then that run's card is R-revisit for the picked id |
| U11 | Rows, as drafts | `intro-triads.json`: IF-1, IF-2, IF-3, IW-1, IW-2 (PROPOSED) | U3 passes; the owner's review sheet is generated |

**Bail-outs (bail out and report — do not decide):**
- any wording a student would see;
- promoting any row to APPROVED;
- adding `intro=1` to a defaults profile;
- choosing N, the save fallback, or the pre-selected/pointed run in the card's picker (Q2, Q5, Q6);
- editing the "nothing reacts to a save" comments beyond what the owner's addendum covers (R21's change is recorded here; anything wider is the owner's);
- evo or Connected Bio readers that need new model logging;
- any nonzero spend.

## B8. Risks

- **The save window is short.** It closes when the next run starts (`saved-runs.ts:8-10`). A student who restarts at once never sees R-intro-save land. Hence the fallback in B3.2.
- **Reacting to saves** reverses a standing boundary (plan 005 R6/R21). Every comment that states it must be updated, or a later agent will "restore" it.
- **Readers say "shown enough", not "supports".** For a true sign that is support. A run that shows a misconception's counterpart discounts it; B3.2(c) counts only true signs unless Q1 says otherwise.
- **Budget visibility.** A posing made by a mounted feature (wildfire) is outside a scheduler. It must append a `support` so budget readers see it.
- **Covered controls.** A sign layout may cover controls: `er-fixes` screenshot `ec-triads-2-signs.png` shows a chick covering Play (028-FX.md:46-48).
- **Wildfire readers.** These are new interpretation code over `burnRates`. OD9 is provisional.
- **Evo.** Few computable readers, and statements are PROPOSED. Intro triads would stay behind `drafts=1` there.
- **"Obvious" may become trivial.** IT-rows with three true statements give nothing to discount. Q1 decides.

## B9. Questions only the owner can answer (each with a recommendation)

1. **Truth mix.** May an intro triad be three true? Three false? *Recommend:* any mix except all-false (IT10). At least one sign then always ends in "supported", and three-true is allowed as the direction suggests.
2. **N, the number of runs.** The save nudge may fire from run N−1, and N is the cap before the fallback. *Recommend N = 3* (save nudge from run 2, fallback after run 3). This follows "2-3 runs" in the addendum.
3. **How often.** Once per activity on its first model page, faded after two completed pick→run→cite cycles? *Recommend yes.*
4. **Read-back.** After the run, should anything say what the run showed (a verdict), or stay with the student's own Agree/Disagree and "Why?" as today? *Recommend no verdict.* Keep the existing "nothing judges the reply" rule. The revisit card puts the run beside the earlier answer.
5. **No supporting run.** If no run by N shows an eligible statement, or the student saves a run that supports none: nudge one more run and save, then pose anyway (B3.2 (i), B3.3 (i))? *Recommend yes.* Does "support" include *discounting* a false sign? *Recommend: true signs only for the save nudge; any sign for selection.*
5b. **Budget.** Should the intro triad take the run's one card (ahead of R-card) and should R-intro-runs/R-intro-save be moves that count against the run's moves? *Recommend yes.*
6. **Wildfire.** Build two-zone claim readers (U8) so wildfire meets IT6, or allow wildfire intro triads without a computable reader? *Recommend building readers.*
7. **Evo.** Pose evo intro triads only behind `drafts=1` until the statements are approved, and fund readers for a1 statements? *Recommend yes to drafts; readers as a separate unit after renaming (plan 028 RN) settles.*
8. **Lab and Connected Bio.** Write new one-run true statements for the Lab (a2p5, a3p2), and leave Connected Bio until OD12? *Recommend yes and yes.*
9. **Wording and the picker.** Any new words, and whether the card's evidence picker points at or pre-selects the saved run, are yours. *Recommend:* a wordless point at the saved run's option; no pre-selection; no new words beyond what the owner drafts.
11. **Reacting to saves.** Confirm that the addendum lifts plan 005's "nothing reacts to a save" (R21) for these two uses: the save nudge and the selection of the intro triad. *Recommend: lift it for those two uses only.*
10. **Unknown-truth Lab statements.** May ST-F-034/035, whose G1 truth is unknown but whose Lab reveals you approved, be intro signs? *Recommend no*, until G1 records a truth.

## Start here (for the agent who builds it)

Read this document first, then:
- `scripts/pedagogy-triads.mjs` (the rules being kept);
- `apps/activity/src/features/statement-family.ts:170-330` (the poser);
- `apps/activity/src/engine/external/flood-situations.ts:169-196` (R-triad);
- plan 028 §8f.

Begin with U1 only after the owner has answered B9 Q1, Q2, Q3, Q5 and Q11. Where this document and a later owner ruling differ, the
ruling wins.

## Owner's answers (2026-12-10, about 22:00 EST, in chat)

The orchestrator put five of B9's questions to the owner with the recommendations above: Q1 truth mix (three true
allowed, all-false not), Q2 N (save nudge from run 2, fallback after run 3), Q3 how often (once per activity on its
first model page, fading after two unprompted cite cycles), Q5 no supporting run (one more run and save, then pose
anyway), Q11 lifting "nothing reacts to a save" for the save nudge and the intro triad's selection only. The owner
answered, verbatim: **"Yes to all five intro triad recommendations"**. So those five are decided as recommended;
they are no longer bail-outs.

Not put to the owner, so still open: Q4, Q5's second half (does "support" include discounting a false sign), Q5b,
Q6, Q7, Q8, Q9, Q10. Until the owner answers, the build takes each recommendation as a default that a switch or one
constant can change, and records it as the orchestrator's default, not the owner's ruling. No student-facing words
are written by the build; every new word is a draft row for the owner.

Build order chosen by the orchestrator: the shared mechanism and flood first (U1–U8, U11's flood rows IF-1…IF-3),
on branch `intro-triads` from `main`, behind `intro=1`, in no defaults profile. Lab, evo, wildfire readers and
follow-through (U9, U10a, U10b) after that works and after plan 028's `er-028` has landed.

## Owner's second direction (2026-12-10 about 23:55 EST) — changes Q3 and the flood rows

The round-2 review page (answers in `docs/pedagogy/review/answers-2026-12-10-evo-round-2/responses.json`) gave:
`IT-verdict` no, `IT-discount` yes, `IT-budget` yes, `IT-wildfire` yes, `IT-evo` yes, `IT-lab-cb` yes, `IT-picker`
none, `IT-unknown` no, `IF-budget` exempt (the intro triad goes through even when the visit's moves are used up),
`IF-1` approve, `IF-3` approved with its section, `IF-2` rejected with the note "The first statement doesn't work on
Activity 1 where the gauges aren't visible especially -- let's find a triad that works for this activity."

Asked which row the note meant (IF-2 is posed on activity 3; IF-1, on activity 1, holds the same first statement,
ST-F-001), the owner answered, verbatim: *"Both if they can't be shown -- we want intro triads to be achievable. But
to be clear, the intro triad concept is something we want to fade after a few pages -- it should return to our prior
paradigm after the first couple pages -- we want to scaffold students to begin to adapt given claims and then
ultimately get them soon to creating their own claims after that. Adjust activity / triad paradigms following the
first activity across simulation types accordingly."*

What that changes (the orchestrator's reading; the owner's words govern):
1. **Achievability is the test.** An intro row may hold only statements a student can actually see supported or
   discounted on that page with what the page shows them (ST-F-001 is doubtful on flood's activity 1 because the
   gauges are not visible there). IF-1 and IF-2 are both withdrawn unless that is shown; a triad that works on
   flood's first activity is to be found.
2. **Scope shrinks: Q3's answer ("once per activity") is replaced.** Intro triads belong to the first couple of
   model pages of a curriculum only. After those, posing returns to the prior paradigm (the ordinary statement card
   and triads, by their existing rules).
3. **The arc after that:** the student adapts given claims, then soon creates their own. What exists for adapting
   and for authoring a claim, per family, and what is missing, is to be investigated and designed; nothing of it is
   built yet.

---

# PART C — after the intro pages (investigation and design; NOTHING BUILT)

Written 2026-12-11 in plan 030 round 2 (docs/completion/030-R2.md), under the owner's second direction: "we want to
scaffold students to begin to adapt given claims and then ultimately get them soon to creating their own claims after
that. Adjust activity / triad paradigms following the first activity across simulation types accordingly."

**How this was read.** Read on branch `intro-triads` (code head `b091ae0b`) and on `er-028`
(`/Users/chaddorsey/.hazbot-worktrees/er-028`, head `881ec7ef`, prefixed `er-028:`). Paths are relative to a
worktree's root. Citations were gathered by a read-only sweep and spot-checked; where a header comment contradicts the
code, the code is cited and the comment is called stale.

**The scope this builds on.** The intro scope (Part 3 of round 2) is `INTRO_SCOPE_MODEL_PAGES = 2`, at
`apps/activity/src/evidence/intro-sequence.ts:82-92`. The arc below begins on the page after it.

## C1. What exists today to ADAPT a given claim, and to AUTHOR one

**Shared machinery.** It is generic in code, but mounted in practice only through flood's column.

### The words box

`apps/activity/src/features/words-box.ts`:
- free text, an optional run slot, and an optional STARTER;
- the starter is three dropdowns (variable / outcome / direction) that fill one sentence frame;
- a hand edit drops the starter (`:2-7`, `:195-221`).

Switch and requirements:
- switch `starters=1` (`:38`);
- the simulation's `starterVocabulary` and the curriculum's K6 `starters` (`:9-14`, `:59-60`).

Where it mounts: only through `mountFloodWords` (`features/flood-words.ts:94`). That needs `facts=1` (`:78`, implied by
`situations=1`) and a simulation with no engine (`:79-83`). **So it never mounts on wildfire.**

### Claim cards

`features/claim-cards.ts`, `evidence/claims.ts`. Switch: `notebook=1` (`claim-cards.ts:14`). Mounted only from
`flood-words.ts:108`. What a card does:
- Saving the words box makes an "I claim" card (`claims.ts:268-286`).
- **Edit in place** changes the card's words and its run slot (`claim-cards.ts:386-406`; `claims.ts:365-371`). A hand
  edit drops the starter (`claims.ts:358-359`).
- "Still investigating" turns a claim into "I think" (`claims.ts:376-384`). "Make this a Claim" turns an "I think"
  with evidence back into a claim (`:386-395`).
- `claim-attached` / `claim-detached` attach a claim to the QUESTION or a sub-question, not a run (`claims.ts:444-464`).
- Runs are attached through the attach control (`attach=1`, `claim-cards.ts:417-419`; `features/attach-control.ts:15-21`).
  The control records saved runs as supports or against.
- Words: W-CL rows approved (`packages/contracts/src/statements/scaffold-wording-claims.ts:11-30`).

### "Test this"

`features/claim-test.ts`. This is **the one existing "adapt a given claim" move.** On an answered statement card the
student writes their OWN words beside the approved words, which are shown read-only. The result is saved as an "I think"
with `from: <statement id>` (`claim-test.ts:6-12`; `claims.ts:288-328`).

Limits:
- `TEST_FROM_IDS` is flood's and wildfire's statements only (`claims.ts:299`). Evo is excluded here and on
  `er-028:apps/activity/src/evidence/claims.ts:299`.
- It is mounted only in flood's and the Lab's column (`main.ts:409-412`).
- Its words W-CT are approved (`scaffold-wording-claim-test.ts:11-15`). The "all draft" header at `claim-test.ts:5` is
  stale.

### The central question

`features/question.ts`, switch `question=1`.
- On an activity page the question is fixed (`question-switch.ts:25-26`).
- On an open page the student writes a question or chooses one, plus OX3 variable chips (`question.ts:13-29`).
- Sub-questions are typed by the student (`claim-cards.ts:305-330`; `claims.ts:488-500`).
- There is no question for wildfire, the Lab or Connected Bio (`question.ts:20-21`).

### Per family

| Family | ADAPT a given claim | AUTHOR a claim | In the defaults profile? |
|---|---|---|---|
| Flood | "Test this" (own words from a statement); claim card edit; starter refill; "Change my mind" (`cmm=1`: the sibling's counterclaim answered with free text and cited runs; the claim itself is not editable, `features/change-my-mind.ts:22-25, 42-46`); storyboard arranges and annotates but does not edit claims (`storyboard/cards.ts:3-5`) | words box (free text or starter), claim cards, sub-questions, open page question; "Bring here" copies an earlier claim to the open page as "I think" (`claims.ts:397-442`) | yes: `starters` (`defaults.ts:73`), `notebook` (`:97`), `attach` (`:82`), `question` (`:86`), `open`/`open-statements` (`:68,74`), `cmm` (`:102`), `storyboard` (`:117`) |
| Wildfire | the thinking box's fill-in frame (variable/outcome/direction; a hand edit clears it, `features/thinking.ts:1-12, 86-88, 387`); runs attach with a stance, built in (`:13-23`); no claim cards, no "Test this", no cmm | free text in the thinking box; no question band, no open page | the box: yes (`engine=causal`, `defaults.ts:120`); `starters=1` (`:131`) is INERT (no K6 member; the words box never mounts) |
| Lab face | the same starter (W-ST-lab-*, approved, `scaffold-wording-lab-starters.ts:13-25`) | words box only | `starters`, `situations` yes (`defaults.ts:156-157`); no `notebook`/`attach`, so no claim cards or "Test this" by default; no question; no open page |
| Evo (this branch) | words box with `facts=1`; the starter needs `drafts=1`; claim cards with `notebook=1`; "Test this" CANNOT (not in TEST_FROM_IDS) | words box; questions proposed (drafts) | no evo profile (`defaults.ts:54-159`) |
| Evo (er-028) | as above, but statements, triads, starters and questions are APPROVED and out of drafts (`er-028:apps/activity/src/curricula/evolution-readiness/index.ts:78-88, 140-148`); "Test this" still excludes evo | words box; questions always present (`:110-113, 165`); open page a10p9 | no evo profile (`er-028:apps/activity/src/defaults.ts`) |
| Connected Bio | nothing | nothing (page ids only, `curricula/connected-bio-573/index.ts:1-22`; no facts member, so no words box) | no profile |

## C2. The "prior paradigm" on pages 3+

**Flood** (pages a2p6, a3p4, a4p5, a5p2, a5p5, `FLOOD_PAGE_ORDER` at `curricula/geo-flood-678/index.ts:64`; and the
open page).
- The same situations rows run on every page: R-first-run, R-slider, R-suggest, R-display, R-card at seen-enough, and
  R-revisit (`curricula/geo-flood-678/situations.ts:103-110`).
- Budget: 2 moves and 1 card per run, 4 moves a visit, 20 s quiet (`:44-55`).
- R-triad replaces an R-card when the student is at P2/P3, plus the route triads TR-F-03 and TR-F-16, once per student
  (`engine/external/flood-situations.ts:174-201, 667-702`).
- R-prove (cmm) offers a counterclaim at seen-enough, once per visit (`:203-217`).
- R-resource: at most one per visit (`:163-172`).
- R-question: open page only (`:219-231`).
- So posing is ALWAYS given statements. The student's own claims are reached only by "Test this" and the words box, at
  the student's initiative.
- **No row asks the student to adapt or to author.** The only reader of the student's own claims is `fade=1`, which
  suppresses an R-card a held STARTER covers (`engine/external/flood-fade.ts:1-30`).

**Wildfire.** The causal statement row poses one approved statement per page visit after a completed run
(`engine/policy/causal.ts:845-865`). `decideTriad` swaps in a triad once per student (`:1025-1059`). Only three pages
are in order (a2p3, a2p4, a2p5), so with a two-page intro scope **wildfire's "pages 3+" is one page.**

**Lab.**
- R-lab-card at a Lab seen-enough moment (ST-F-034 on a2p5, ST-F-035 on a3p2) and R-lab-tour
  (`curricula/geo-flood-678/situations.ts:150-161`).
- The budget is per visit (`lab.ts:118-120`).

**Evo.**
- On this branch: R-er-card only, PROPOSED (`curricula/evolution-readiness/situations.ts:1-48`).
- On er-028: R-er-card plus six nudges, all PROPOSED; no triad row (`er-028:...situations.ts:23-27, 81-89, 101-111,
  133-140`).

**Connected Bio.** Nothing.

## C3. The proposed arc (family-neutral)

One constant per boundary, counted on the curriculum's page list as the intro scope is: `INTRO_SCOPE_MODEL_PAGES = 2`
now, then `ADAPT_UNTIL_MODEL_PAGE` (proposed 4). **Stage 3 starts after it.** Every stage keeps the prior paradigm's
posing; the stages add one move at the right moment and do not replace the R-card / triad rules.

### Stage 1, pages 1-2: intro triads (built, behind `intro=1`)

The student picks a given claim and attaches the run they already saved. Status:
- **Data:** an achievable row per family (none on flood today: docs/completion/030-R2.md).
- **Code:** done for flood; Lab, evo and wildfire ports are U9 and U10.

### Stage 2, pages 3-4: adapt a given claim

**What the student changes.** The WORDING of a given statement into their own claim ("Test this"), or the SLOTS of a
starter pre-filled from the statement's claim record (variable / outcome / direction). Then the student attaches a run.

**Mechanism options:**
- **(a) Recommended.** A new situations row, `R-adapt`, at a moment when a statement the student ANSWERED (Agree or
  Disagree, citing a run) has a seen-enough moment on a later run. It is a wordless point at the card's existing
  "Test this" control.
  - It uses "Test this" as is (it already saves an "I think" with `from:`, and the cited run can be attached by the
    attach control).
  - Needs: the row; a page anchor for "Test this" (as `page:save-run` was added); `TEST_FROM_IDS` read from the
    curriculum (round 1's U10b) so evo can join; the claim-cards mount outside flood's column for wildfire.
- **(b)** A pre-filled starter: open the words box with the statement's claim record's variable, outcome and direction
  selected, the student changes one slot.
  - Data: the claim records already hold `relation.causes/outcome/direction` (`claims-flood.json`).
  - Code: a "prefill from statement" entry to the words box. It is family-neutral where K6 starters exist (flood, Lab,
    evo), and absent on wildfire (its thinking box has its own frame) and Connected Bio.
- **(c)** Data and config only: put `notebook=1` / `attach=1` in more profiles and rely on the student finding "Test
  this". No nudge. This is the cheapest, but it is not a scaffold.

**Recommendation:** (a) first, (b) as the option where the statement's record has a clean relation. Data/config alone
gives only (c).

### Stage 3, page 5 on: author a claim

**When.** From the first model page after `ADAPT_UNTIL_MODEL_PAGE`, or earlier for a student who has adapted twice
unprompted. This is the same shape of fade as the intro's cite fade.

**What scaffolds it:**
- the central question (flood: fixed per activity; open page: written);
- an EMPTY starter;
- the claim cards' "Make this a Claim" once evidence is attached.

**Hand-off from Stage 2.** A new row, `R-author`, is a wordless point at the words box after a run that showed enough of
NO statement the student holds and when the student has no claim on the page. On flood, R-suggest already reads "no
seen-enough moment for the last-answered claim" (`flood-situations.ts:18-22`).

**Data/config alone:** `question=1` and `starters=1` exist for flood. **Code:** the row; for wildfire, a point at the
thinking box; for evo, the words box with approved starters (er-028).

### Units (each checkable without judgment; none built)

| Unit | Goal | Done when |
|---|---|---|
| C-U1 | `ADAPT_UNTIL_MODEL_PAGE` and a stage reader `stageOf(pageOrder, page)` | pure test: flood a1p7, a2p1 -> 1; a2p6, a3p4 -> 2; a4p5 and later -> 3 |
| C-U2 | `TEST_FROM_IDS` from the curriculum's statement table (= round 1 U10b) | evo `planTestClaim` accepts an ST-E id; flood tests unedited |
| C-U3 | page anchor `page:test-this`; row `R-adapt` (flood situations, stage 2 only) | scheduler test: answered + later seen-enough on a2p6 -> point at `page:test-this`; none on a1p7 or a4p5; pins unchanged with the switch off |
| C-U4 | starter prefill from a statement's relation (option b) | words-box test: prefill selects the record's three values; a hand edit drops it |
| C-U5 | row `R-author` (stage 3) | scheduler test on a4p5: a run with no held statement shown and no claim -> point at the words box |
| C-U6 | wildfire and evo ports (thinking box point; er-028 rows) | the U3/U5 tests' equivalents per family |

## C4. Per family: how the stages would map after the first activity

| Family | Stage 1 (intro) | Stage 2 (adapt) | Stage 3 (author) | Missing |
|---|---|---|---|---|
| Flood | a1p7, a2p1 (no achievable row yet) | a2p6, a3p4 (gauges appear: ST-F-012/013 become readable) | a4p5, a5p2, a5p5, open page | an achievable a1p7 row; R-adapt; R-author |
| Wildfire | a2p3, a2p4 | a2p5 only (three ordered pages) | none on the ordered pages | claim readers (U10a), claim cards/"Test this" mount, a longer page order (owner) |
| Lab face | a2p5, a3p2 (its own two pages) | none | none | the Lab's place in flood's sequence (R2-Q4); notebook in its profile |
| Evo (er-028) | a1p3, a1p4 | a2p2, a2p7 | a3p2 onward (18 pages) | readers for a1 statements, "Test this" for ST-E, an evo profile, all rows still PROPOSED |
| Connected Bio | none | none | none | approved statements (OD12), readers, a words box (facts member) |

## C5. Questions only the owner can answer (each with a recommendation)

1. **Stage boundaries.** Intro on pages 1-2, adapt on pages 3-4, author from page 5? *Recommend yes,* as two constants
   on each curriculum's page list.
2. **What "adapt" means.** Rewriting a given statement in the student's own words ("Test this"), or changing one slot of
   a pre-filled starter? *Recommend "Test this" first;* the prefill where the record has a clean relation.
3. **Does Hazbot point at the adapt and author controls** (wordless points, as the intro nudges are)? *Recommend yes,*
   wordless, under the run's move budget.
4. **Stage 3's trigger.** By page position alone, or also earlier for a student who adapted twice unprompted?
   *Recommend both* (page, or the fade).
5. **Wildfire's short sequence.** With three ordered pages, wildfire would barely reach Stage 2. Extend wildfire's page
   order, or compress its stages to one page each? *Recommend one page each* (intro a2p3, adapt a2p4, author a2p5) until
   the order grows.

---

# Owner rounds after Part C (merged 2026-12-11 from the main checkout's untracked copy of this file; nothing lost from either copy)

## Round 2 built; round 3 questions with the owner (2026-12-11 about 00:15 EST)

Round 2 is on branch `intro-triads` (worktree `/Users/chaddorsey/.hazbot-worktrees/intro-triads`, head `f5d53a1c`;
note `docs/completion/030-R2.md` there, which also holds Part C of this plan in that branch's copy of this file:
when the two copies differ, merge them, losing neither). Outcome: with the statements approved today no achievable
intro triad exists on flood's first two model pages (a1p7, a2p1: no gauges; the page's prescribed run is a long
storm; two near statements are only counted by the reader after a short storm). IF-1, IF-2 and IF-3 are withdrawn;
flood's list is empty, so `intro=1` is refused on flood. Scope is the first two model pages
(`INTRO_SCOPE_MODEL_PAGES = 2`); achievability is rule IT13; the over-budget exemption is in.
The owner's questions are on https://claude.ai/artifact/BCPP7KoGZTXgpkPnUvr1P3 (slug
`52925c68-6dff-4fb1-93b4-a72845ae4016`, collection `answers`; rows in
`docs/pedagogy/review/intro-triads-round-3-2026-12-11/extra-sections.json`): R2-Q1…Q4, C-stages, C-adapt, C-point,
C-author-trigger, C-wildfire, R3-IF-3. Nothing further is built on plan 030 until they are answered.

## Owner's answers to R2-Q1…Q4 (2026-12-11 about 00:20 EST, in chat)

Verbatim: *"1-3 yes; 4 later."* So: **R2-Q1 lift** the short-storm condition on ST-F-009 and ST-F-032 (the ordinary
statement cards read the same condition, as the owner was told) and propose the row ST-F-002 / ST-F-009 / ST-F-032
for flood's first page; **R2-Q2 commission** two new true statements for flood's first page, one seen on the map and
one on the graph (drafts for the owner; nothing approved by the build); **R2-Q3 yes**: after a run that flooded
nothing, the runs nudge points at the setting the page prescribes; **R2-Q4 later**: the Lab's pages count as later
pages of the flood sequence, so no intro triads there. The arc questions (C-*) and R3-IF-3 are not answered yet.

## Round 3 built (2026-12-11)

On branch `intro-triads`; note `docs/completion/030-R3.md` (with `030-R3-rows.json` for the owner's review page). R2-Q1:
the short-storm hold on ST-F-009 and ST-F-032 is lifted in `reveal-flood.json` (owner ruling recorded there); their
seen-enough C is unchanged. **The flood H2 pin moves `cdd032f38a140ade9ff38dda8ef67aef774323b3` →
`fdc2d16eb130f111c4f9dce252aee6b81c8e1822`, every difference traced to that lift** (diff and classes in
`docs/completion/030-R3-data/`); the replay pin `63b903c0bc9c6e8f52d9b4518267c2f6a187923a` holds. Row IF-4 (ST-F-002 /
ST-F-009 / ST-F-032, PROPOSED) passes IT1-IT14; `intro=1` (with drafts=1) mounts on flood. R2-Q2: drafts in
`docs/pedagogy/review/flood-new-claims-2026-12-11.md`, nothing entered. R2-Q3: the runs nudge points at the prescribed
setting after a run that flooded nothing. R2-Q4: the Lab face counts flood's page order. Still open: the arc questions
(C-*), R3-IF-3, IF-4's approval, the Q2 wordings.

<!-- The two sections below were merged 2026-12-11 (round 4) from the main checkout's untracked copy of this file; nothing lost from either copy. -->

## Owner's answers on the arc (read 2026-12-11 about 00:25 EST from the round-3 page, 6 documents)

`C-stages` yes (intro triads on pages 1–2; adapting a given claim on pages 3–4; writing one's own claim from page
5). `C-adapt` test-this (adapting means rewriting the statement in one's own words through "Test this").
`C-point` yes (Hazbot points, wordlessly, at the adapt and write-your-own controls, within the move budget).
`C-author-trigger` both (by page, or earlier after two unprompted adaptations). `C-wildfire` one-each (intro a2p3,
adapt a2p4, write a2p5). `R3-IF-3` withdrawn (stays withdrawn). With R2-Q1…Q4 above, every question of round 3 is
answered. Part C's units C-U1…C-U6 (in the copy of this plan on branch `intro-triads`) may be built, after round 3's
unit (docs/completion/030-R3.md on that branch) has finished in the same worktree.

## Owner's answers on round 3's results (2026-12-11, pasted into chat; the page's export read 06:12Z)

`R3-effect` = **intro-only**: the lift of the short-storm condition applies only to intro triads on pages 1–2;
ordinary flood statement cards behave as before round 3 (flood H2 pin back to
`cdd032f38a140ade9ff38dda8ef67aef774323b3`). `IF-4` = change, with the note "Let's keep looking -- this is still a
pretty weak triad."; on `R2-Q1` the note "See above -- lift condition but look for better triads, mainly for the
first statement about one spot on the map, which is just pretty lame." So IF-4 is not approved: ST-F-002 ("Only one
spot on the map will flood…") is to be replaced. New statements: `Q2-M1` "Even in a big storm, most of the land on
the map stays dry.", `Q2-M2` "In this storm, the water covers only a small part of the map.", `Q2-G1` "The flood
grows to its biggest size, then gets smaller.", `Q2-G2` "In this storm, the flooded area goes up and then comes back
down.", `Q2-G3` "It has to rain for a while before the land starts to flood." are **approved** (wordings as
written); `Q2-M3` rejected. `R2-Q2` commission, `R2-Q3` yes, `R2-Q4` later, and the arc answers (C-stages yes,
C-adapt test-this, C-point yes, C-author-trigger both, C-wildfire one-each, R3-IF-3 withdrawn) as recorded above.

## Round 4 built (2026-12-11)

On branch `intro-triads`; note `docs/completion/030-R4.md` (with `030-R4-rows.json` for the owner's review page).
R3-effect (intro-only): ordinary flood is restored to its pre-round-3 state (commit `5a68173b`: reveal-flood.json holds
the short storm on ST-F-009/032 again; generated tables, 20 fixtures and 17 flood test files back to `87e21a92^`).
Replay `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`, flood H2 `cdd032f38a140ade9ff38dda8ef67aef774323b3`, and the whole H2
output byte-identical to `it-out-r2`, with intro off, after every round-4 change. The lift now lives only in the intro
file: a row's `introConditions` (rule IT15), read only by the intro reader port. The five approved wordings (Q2-M1, M2,
G1, G2, G3) are ST-FI-001..005 in the intro file's own statement table (`statementsScope: "intro-only"`, rule IT16), in
no ordinary table, posed only through an intro row. IF-4 is WITHDRAWN; IF-5 (M1 / G1 / ST-F-009), IF-6 (G3 / ST-F-009 /
M1), IF-7 (M1 / G1 / ST-F-032) on a1p7 and IF-8 (G3 / ST-F-009 / M2) on a2p1 are PROPOSED, ranked; the walk test runs on
IF-5. Still open: the owner's choice of rows, the reader thresholds and learning-point links (030-R4-rows.json), a
browser run, and Part C's units.

<!-- The section below was appended 2026-12-11 (Part C round) from the main checkout's untracked copy of this file; nothing lost from either copy. -->

## Owner's answers on round 4 (2026-12-11, pasted into chat; the page's export read 06:34Z)

From https://claude.ai/artifact/RmpiDn2rUXTMz18jhkVNwP (slug `c89d74db-de8a-45ce-a0a4-ec6c30fc6956`): **IF-5, IF-6,
IF-7 and IF-8 are approved** (flood's intro triads: three for the first model page a1p7, one for the second a2p1).
`R4-scope` confirm (the five new statements stay intro-only), `R4-reader-M` confirm (a quarter of the map),
`R4-reader-G3` confirm (12 hours), `LP-M1-M2`, `LP-G1-G2`, `LP-G3` confirm (learning points LP-F-C2, LP-F-P3,
LP-F-C4). The rows may be marked APPROVED on branch `intro-triads` with this section as the record. `intro=1` is
still in no defaults profile, and the branch is not merged: both remain the owner's word.

<!-- The section below was appended 2026-12-11 (plan 030 BR) from the main checkout's untracked copy of this file; nothing lost from either copy. -->

## Owner's answers on Part C's seven choices (read 2026-12-11 about 01:55 EST from https://claude.ai/artifact/HBf2x3wJGeTEph1WoYWis1, slug `830f1865-bbdc-4ea6-845f-1ace72bf4b90`, 7 documents)

`C-adapt-when` as-built (the point at "Test this" comes right after the student's second answer to a statement).
`C-early-stage1` pages-3-4 (the early start of writing one's own applies only on pages 3 and 4). `C-unprompted`
as-built. `C-author-held` as-built. `C-prefill` not-now. **`C-lab-pages` stage-2**: both Lab pages (a2p5, a3p2) are
adapt pages, counted by their place; today they have no stage, so this is a change, as data on the curriculum.
`C-wildfire-pieces` commission-later (wildfire's claim cards / "Test this" / pointable box, as a later unit after its
claim readers, U10a).

<!-- The section below was appended 2026-12-11 (plan 030 BR) from the main checkout's untracked copy of this file; nothing lost from either copy. -->

## The Lab's profile gains the notebook (the owner, 2026-12-11 about 02:00 EST, in chat)

Asked whether the Lab should have the notebook, since the adapt point needs "Test this", which lives in the notebook,
the owner answered, verbatim: *"Yes, add the notebook to the Lab's profile"*. So `notebook=1` joins the Lab face's
defaults profile (a change to the Lab's default experience, by the owner), and the adapt point is then no longer
refused on the Lab's pages.

<!-- The section below was appended 2026-12-11 (plan 030 BR2) from the main checkout's untracked copy of this file; nothing lost from either copy. -->

## The owner on the first browser run (2026-12-11 about 09:05 EST, in chat)

Put to the owner from `docs/completion/030-BR.md` and `docs/completion/030-BR-rows.json` (branch `intro-triads`); their words: "1/2) Yes, definitely; 5) defer; 6) behind the switch for now."

| Row | Answer |
|---|---|
| `BR-cmm-clash` | Yes: while the intro sequence is live on a page (intro on, page inside the intro scope, intro triad not yet answered), "Change my mind" does not open. |
| ordinary card before the triad (seen in `030-BR-shots/02-save-point.png`: an ordinary statement card posed, and "Answer the statement above before going on", before the intro triad) | Yes: on those same pages ordinary statement cards wait until the intro triad is answered. |
| `BR-lab-adapt` | Defer: no adapt point on the Lab's pages for now. |
| `BR-evo-test-this` | Behind the switch for now: with `intro` off, evo's "Test this" behaves exactly as on `main`. |

Not decisions, defects to trace and fix: `BR-save-point-aim` (Hazbot's point misses "Save this run" and the words box) and `BR-adapt-reach` (no statement card posed on a2p6 in four Heavy/Long runs, so no adapt point).

<!-- The section below was appended 2026-12-11 (plan 030 BR2) from the main checkout's untracked copy of this file; nothing lost from either copy. -->

## Renumbered to plan 030 (the owner, 2026-12-11 about 09:35 EST, in chat)

Another session's work (demo users and shared records, `docs/plans/…-029-feat-demo-users-and-shared-records-plan.md`, merged to `main`) also calls itself plan 029. The owner: "Yes, renumber intro triads to 030." From here this plan is **plan 030**. Files of this plan named `029-*` (completion notes `029-U1-U8.md`, `029-R2.md`, `029-R3.md`, `029-R4.md`, `029-C.md`, `029-C-rows.json`, `029-BR.md`, `029-BR-rows.json`, `029-BR-shots/`) are renamed `030-*` on branch `intro-triads`, with every reference to them. Commit messages already written with "029" are not rewritten; a commit on branch `intro-triads` that says "029" means this plan.

<!-- The section below was appended 2026-12-11 (plan 030 BR4). The main checkout's untracked copy of this file was compared first: it holds nothing this copy lacks (only the old 029 numbering). -->

## The owner's answers on BR3's three rows (2026-12-11; read from the round-3 review page)

Source: the owner's answers on the round-3 review page https://claude.ai/artifact/A4sCSmJNRXqDq9qFTb4KcL (slug
`496c6a18-fba0-41a1-9a68-2d96ffdc18e1`, collection `answers`, written 2026-12-11T16:55Z to 17:01Z), committed on main
as `docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json` (main `6b586401`). The rows as the owner saw
them, with each choice's label, are in `docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json`. No answer
carries a note or edited text.

| Row | Question (short) | Answer | Its label, verbatim |
|---|---|---|---|
| `BR3-adapt-cmm` | On an adapt-stage page, should an answer in a "Change my mind" session count toward the nudge that points at "Test this"? | `count` | "Yes: a \"Change my mind\" answer counts" |
| `BR3-pose` | Is a ring around the target plus Hazbot's one generic pointing pose good enough for now? | `ring` | "The ring is enough for now" |
| `BR3-budget` | After the intro triad is answered, should an ordinary statement card be able to follow in the same visit? | `follow` | "Yes: intro moves do not count against the limit" |

What each means for the build (BR4, `docs/completion/030-BR4.md`):
1. **`BR3-adapt-cmm` count.** A "Change my mind" session that ends with a run cited writes ONE statement answer (a
   `disagree` citing the runs, on the counterclaim's posing). That answer is one of the two answers R-adapt needs.
   **Measured in BR4:** the adapt rule (`evidence/arc-stages.ts` `adaptMomentAt`) already read it so, so the rule needed
   no change. 030-BR3.md's "Today it does not look at it" was wrong. On a2p6 the nudge was unreachable in BR3's browser
   walk because the walk never answered the session (BR4's jsdom walk `features/arc-a2p6-cmm.test.ts`: with the
   session answered, run 4 brings ST-F-010's card back by R-revisit and its answer raises R-adapt; with the session
   closed uncited, nothing). The ruling is recorded at `adaptMomentAt` and pinned by tests.
2. **`BR3-pose` ring.** Nothing to build: the ring added in BR2 stays, and Hazbot keeps his one pointing pose. No aimed
   pose or art is commissioned.
3. **`BR3-budget` follow.** The runs nudge, the save nudge and the intro triad are outside the page visit's cap of moves
   (D4 `maxVisitMoves`): they are not counted in it and it does not hold them back. The run's own budget (two moves, one
   card) is unchanged, so the intro triad is still its run's one card. Constant `INTRO_MOVES_USE_VISIT_CAP = false`
   (`evidence/intro-sequence.ts`), scheduler option `introUsesVisitCap`. With intro off nothing changes (no intro row is
   raised).

Unchanged and still the owner's word only: this branch is not merged into main, and `intro=1` is in no defaults profile.

<!-- The section below was appended 2026-12-11 (plan 030 EP). -->

## The owner's round-4 answers (2026-12-11; read from the round-4 review page)

Source: the owner's answers on the round-4 review page https://claude.ai/artifact/RX5jMaJggr4Gv2enS2JD6W (slug
`c68e8e5a-1942-4c82-b88e-4bfb8b822a07`, collection `answers`, written 2026-12-11T17:56Z to 17:59Z), committed on main as
`docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json` (main `56f27dc3`, merged into this branch at
`5218aa49`). The rows as the owner saw them, with each choice's label, are in
`docs/pedagogy/review/evo-round-4-2026-12-11/extra-sections.json`. No answer carries a note; every answer is the
recommended choice. The page's other rows (`R4-021-runs`, `R4-a5p4-lead`, `R4-all-graphs-squeeze`, `R4-db-notebook`,
`R4-du4-spec`) are plan 028's, not this plan's.

| Row | Answer | Its label, verbatim |
|---|---|---|
| `R4-adapt-why` | `retry` | "Yes: hold it and fire when \"Why?\" closes" |
| `R4-card-over-signs` | `wait` | "Yes: the ordinary card waits until the signs are cleared" |
| `BR4-E-scope` | `confirm` | "confirm: these pages, by the same rule as flood" |
| `BR4-E-IE-a1p3` | `candidate` | "candidate: keep as a candidate until its reader exists" |
| `BR4-E-IE-a1p4-A` | `candidate` | "candidate" |
| `BR4-E-IE-a1p4-B` | `candidate` | "candidate" |
| `BR4-E-reader` | `fund` | "fund: build per-box readers for the seven a1 statements first" |
| `BR4-E-mechanism` | `port` | "port: give evo's rows path the three intro rows and the presenter, family-neutral" |
| `BR4-E-adapt` | `after-intro` | "after-intro: build after the intro port" |
| `BR4-E-author` | `after-intro` | "after-intro" |

What each means for the build (EP, `docs/completion/030-EP.md`, which records what was built and measured):
1. **`R4-adapt-why` retry.** The point at "Test this" that falls due while the card's "Why?" box hides it is held and made
   when "Why?" closes (`features/arc.ts`). It is dropped if the card goes away first or a run is open when "Why?" closes
   (the arc's points never come during a run; row `EP-why-run` asks the owner).
2. **`R4-card-over-signs` wait.** Ordinary statement cards wait (the scheduler's `waitsFor`) while an intro triad's signs
   are on the screen. Nothing cleared them before, so the intro presenter now sends the intro triad's three siblings away
   (`familyLeave`) at the first Start after the intro triad is answered or passed by (row `EP-signs-clear` asks the
   owner whether that moment is right).
3. **`BR4-E-scope` confirm.** Evo's intro pages are a1p3 and a1p4. They share activity a1, so the rule "one intro triad
   per activity, on its anchor page" would have posed nothing on a1p4. It is now one per intro-scope page that offers a
   row (`introRowsOn`, check IT14). Flood is unchanged (its two intro pages are different activities). Row
   `EP-scope-per-page` asks the owner to confirm.
4. **`BR4-E-IE-*` candidate.** The three rows are status `CANDIDATE`: posed with intro=1 alone once their readers exist
   (IT6 checks it), never approved by the build. Row `EP-E-candidates` asks for approval.
5. **`BR4-E-reader` fund.** Per-box readers for ST-E-001, 002, 004, 005, 006, 007, 008
   (`apps/activity/src/sims/evolution-readiness/facts/boxes.ts`), over a per-box reading the shell now records
   (`places`, beside the pinned `modelState()`). `reader-status.json` also gains ST-E-021 (computable) and ST-E-051
   (approximate).
6. **`BR4-E-mechanism` port.** The runs nudge, save nudge and intro triad on evo's rows path, with the same presenter
   (`engine/external/intro-situations.ts`, `rows-situations.ts` option `intro`, `features/intro-sequence.ts`
   INTRO_PORTS). The nudges are wordless points, as on flood, so no new wording was needed.
7. **`BR4-E-adapt`, `BR4-E-author` after-intro.** Not built. A scoped proposal is in `docs/completion/030-EP.md`.

Unchanged and still the owner's word only: this branch is not merged into main, and `intro=1` is in no defaults profile.

## The owner's round-5 answers, and unit EA (2026-12-11)

Source: the owner's round-5 review page https://claude.ai/artifact/HH6Qr1KBGwo1J3YBJfCwp6 (slug
`83d1741f-2b1d-4ed8-aa25-2b866f53bffb`, collection `answers`, written 2026-12-11T19:05Z to 19:08Z), committed on main
(`793a9b1c`) as `docs/pedagogy/review/answers-2026-12-11-intro-round-5/responses.json`; the rows as the owner saw them,
with each choice's label, in `docs/pedagogy/review/intro-round-5-2026-12-11/extra-sections.json`. Merged into this branch
at `a9e79331`. Unit EA's note, `docs/completion/030-EA.md`, records what was built and measured; where it and this
section differ, this section wins.

| Row | Answer | Its label, verbatim | Built in EA |
|---|---|---|---|
| `EP-E-candidates` | `approve` | "approve: mark IE-1, IE-2 and IE-3 APPROVED" | IE-1..3 `APPROVED` with the owner's approval record (`intro-triads.json`) |
| `EP-signs-clear` | `next-start` | "next-start: at the first Start after the answer (as built)" | as built in EP; recorded only |
| `EP-E-places` | `keep` | "keep: record it for every student" | as built in EP; recorded only |
| `EP-E-fallback` | `keep-fallback` | "keep-fallback: as on flood (pose the first row anyway)" | as built; recorded only |
| `EP-scope-per-page` | `once` | "once: one per activity (a1p4 would then pose nothing after a1p3)" | `evidence/intro-sequence.ts introRowsOnFor`: a page poses nothing once an intro row of its activity was shown on another scope page (row `EA-once-reading` asks whether a page whose activity's triad was never shown should still pose its own, as built) |
| `EP-why-run` | `drop` | "drop: as built" | as built; recorded only |
| `R5-covered` | `fix` | "Yes: place the signs clear of the model's controls" | evo's intro family stands in the right part of the panel (`layout.ts introFamilySlots`, `family.ts slotsBetween`), only with intro on, on a1p3 and a1p4 |
| `R5-merge` | `other` | the owner's note, exactly: "Merge and leave intro=1 on for testing" | see below |

**R5-merge, the orchestrator's reading** (recorded in the responses file's `orchestratorReading`): merge branch
`intro-triads` into main, and put intro ON by default in the defaults profile of each family that has intro rows
(flood and Evolution Readiness); `intro=0` turns it off. **This lifts the earlier rule "intro=1 in no defaults
profile".** Built on the branch as its own commit (`45437a48`, "intro ON by default ...") so it can be reverted alone;
row `EA-intro-default` asks the owner to confirm the reading. This unit does not merge: the orchestrator does.

**The adapt and author points on evo** (`BR4-E-adapt`, `BR4-E-author` = after-intro, round 4), built in EA behind intro
on, through the rows path and the family-neutral arc presenter: R-adapt (a2p2, a2p7) when a run ends that shows again
a statement the student answered before it (citing a run), as a ring on "Test this" of that statement's card; R-author
(a3p2 on) at a run's end that showed none of the held statements, as a ring on the words box, never when a held
statement cannot be read on the page. Which statements have a reader, and the rows the build's readings raised
(`EA-adapt-moment`, `EA-adapt-card-hold`, `EA-author-cantell`, `EA-E-places-three`, `EA-E-inspect`, `EA-once-reading`,
`EA-intro-default`): `docs/completion/030-EA.md` and `docs/completion/030-EA-rows.json`.

## The owner's round-6 answers, and unit ER2 (2026-12-11)

Source: the owner's round-6 review page https://claude.ai/artifact/Cfx1HisqVcKeUnRCjZtSAY (slug
`5e84afc0-ed7a-4b3a-ac40-7d38a48a8ea5`, collection `answers`, written 2026-12-11T21:33Z to 21:35Z), committed on main
(`b872a738`) as `docs/pedagogy/review/answers-2026-12-11-intro-round-6/responses.json`; the rows as the owner saw them,
with each choice's label, in `docs/pedagogy/review/intro-round-6-2026-12-11/extra-sections.json`. No notes. Merged into
this branch by fast-forward (the branch was at `be21edb0`; main had merged it at `60906935`). Unit ER2's note,
`docs/completion/030-ER2.md`, records what was built and measured; where it and this section differ, this section wins.

| Row | Answer | Its label, verbatim | Built in ER2 |
|---|---|---|---|
| `EA-E-places-three` | `fund` | "fund: record places on three-sunlight and build ST-E-019's reader" | three-sunlight's per-box places recorded for every student (`shell/run.js` PLACE_MODELS; digests unchanged); ST-E-019's reader `facts/young-places.ts` |
| `EA-E-inspect` | `fund` | "fund: readers over the information tool's records for 013, 016, 017" | on three-sunlight only, `AgentInspected` also carries `at` (the organism's location); readers `facts/inspect.ts` |
| `EA-adapt-moment` | `run-end` | "run-end: when the run that shows it again ends (as built)" | as built in EA; recorded only |
| `EA-adapt-card-hold` | `wait` | "wait: the point first, the card after its hold (as built)" | as built in EA; recorded only |
| `EA-author-cantell` | `keep` | "keep: both readings as built" | as built in EA; recorded only |
| `EA-once-reading` | `first-shown` | "first-shown: whichever page shows it first (as built)" | as built in EA; recorded only |
| `EA-intro-default` | `confirm` | "confirm: as built" | confirms intro ON by default in flood's and Evolution Readiness's defaults profiles (commit `45437a48`), `intro=0` off; recorded only |

**Still without a reader:** ST-E-011 (not funded; the state is read only at Starts and pauses). ST-E-006 and ST-E-007 on
a2p2: a2p2's model is a field (`field-three-plants-breed-true`), not three-sunlight, so the places recorded in ER2 do
not reach it; computing them there would need new recording on that model (not built, not funded).

**Rejected in ER2, and why** (so they are not re-proposed): (1) giving each organism a shell-made id (a counter kept
beside the library's objects) to join inspections: it is not the model's own state, and the location already is; (2)
recording `at` on every model: only three-sunlight's pages are read, so recording more would change other pages'
records for nothing (row `ER2-E-inspect-pages` asks); (3) reading ST-E-019's "would wilt" from the model's light rule
alone: the reveal says "where its parent wilted", so the build needs the wilt seen (row `ER2-E-019-would` asks).

**R5-covered = fix, finished:** EA left the crocodile's and the rabbit's intro signs overlapping at the edge on a1p3 and
a1p4 (the crocodile held its sign on its outer side, the rabbit's was turned inward at the screen's edge). ER2: every
sibling of the intro family on those pages holds its sign on the same side (`layout.ts introFamilySlots.hand = "R"`,
`family.ts mountFamily place.hand`), checked in the browser (no two boards overlap; no board covers a control of the
model's frame). Layout only.

New rows from ER2's readings (none approved): `docs/completion/030-ER2-rows.json` (`ER2-E-019-would`,
`ER2-E-013-box`, `ER2-E-inspect-pages`).

<!-- The section below was appended 2026-12-11 (plan 030 WR). -->

## Unit WR: wildfire's claim readers (2026-12-11)

Source: the owner, 2026-12-11, in chat: *"Do the Lab statements and the wildfire claim readers"*. This section covers
the wildfire claim readers (B7 U10a's readers); the Lab statements were another session's, in another worktree. Unit
WR's note, `docs/completion/030-WR.md`, records what was built and measured; where it and this section differ, this
section wins. The owner's decisions it raises are in `docs/completion/030-WR-rows.json` (nothing approved).

**Built (readers only; nothing a student sees changed):** `apps/activity/src/sims/wildfire-model/facts/claims.ts`, pure
readers that say whether ONE run supports or discounts a statement, from the run's logged setup (zones, wind, sparks
with their tpi) and outcome (per zone `maxBurnRate`, `burnedAcres`): ST-W-011 (spark at the bottom vs the top of a
mountain) with ST-W-003, 012, 013, 014, 015, 020 read through it and ST-W-008 at 0 mph (false ones discounted only);
ST-W-001 (drought); ST-W-016 (Grass vs Forest, slope and acres at burn-out); ST-W-018 (three kinds all burn; discounted
only). `reader-status.json` lists these eleven as computable (wildfire was empty). Each is confirmed on a real
browser-recorded run (`fixtures/wildfire-model/wr-*.json`). Nothing was added to the record. Not wired into the intro
ports: no wildfire intro row is approved, and the cards / "Test this" pieces are the later unit (`C-wildfire-pieces`).

**Not read, and why** (so it is not re-proposed without new recording or a ruling): ST-W-039 (the record logs no model
time for a fire line or helitack, "a good move" makes it impossible to discount, and its pages are outside wildfire's
page order); ST-W-049 (four vegetation kinds, at most three zones); ST-W-011's map read (no map at a time is recorded).

**Measured for the arc:** with approved statements, no intro triad is achievable on wildfire's intro page a2p3: its own
run (drought varied between two Plains zones) settles only ST-W-001; the only reader that settles three statements from
one run is the spark comparison, a2p5's own run. The intro-triad check, run on all 165 three-sign rows of the eleven
(`docs/completion/030-WR-data/it-probe.out.json`), passes IT6 for every row now and fails IT11, IT12 and IT13 for every
row (IT11 and IT12 as written fail any wildfire row; IT13 has no wildfire page-run table). Row `WR-W-intro-a2p3` asks the
owner (recommend: commission intro-only a2p3 statements, as flood's round 4).
## Unit LB: the Lab's statements in the arc (2026-12-11)

The owner (relayed by the orchestrator, 2026-12-11): "Do the Lab statements and the wildfire claim readers". This
section is the Lab half (branch `lab-intro`, worktree `/Users/chaddorsey/.hazbot-worktrees/lab-intro`, from main
`3ed4f3c1`); the unit's note `docs/completion/030-LB.md` records what was built and measured, and its open rows are in
`docs/completion/030-LB-rows.json` (none approved). Where the note and this section differ, this section wins.

- **Built, behind intro=1 only:** the adapt point on both Lab pages (the owner's `C-lab-pages` = stage-2), on the Lab's
  rows path through the family-neutral arc raiser and presenter, at flood's moment (`C-adapt-when` = as-built: right
  after the student's second answer to a statement, after a run that showed it). Per-run readers for all five Lab
  statements: ST-F-034, 035, 043, 044 by the card's own single-read conditions, read per run; ST-F-010 by a new two-run
  reader (a Low and a High run, same rain; row `LB-010-pair`). "Test this" already took every Lab id.
- **Found:** the Lab has no way to bring an answered statement back (R-lab-card poses a statement only at the page's
  first moment for it and only before any answer; no row calls the card's revisit), so flood's moment is not reachable
  by a Lab student today. The build did not choose another moment: row `LB-bring-back` (recommended: run-end, Evolution
  Readiness's moment). Also: the Lab's two-moves-per-visit budget can drop the point on a2p5 (row `LB-budget`).
- **Not changed:** the Lab's defaults profile has no `intro`, so by default a Lab student sees nothing new (row
  `LB-default`); no intro triads, triads or wording on the Lab; TR-F-L1/L2 stay drafts there; `IT-unknown` untouched.
- Pins: replay `63b903c0bc9c6e8f52d9b4518267c2f6a187923a` and flood H2 `cdd032f38a140ade9ff38dda8ef67aef774323b3`
  unchanged (gates in the note).

<!-- The section below was appended 2026-12-11 (plan 030 LB2). -->

## Unit LB2: the owner's round-8 answers for the Lab (2026-12-11)

Source: the owner's answers `docs/pedagogy/review/answers-2026-12-11-intro-round-8/responses.json` (rows as the owner
saw them: `docs/pedagogy/review/intro-round-8-2026-12-11/extra-sections.json`, section `lb`): `LB-bring-back` = run-end,
`LB-default` = after-bring-back, `LB-budget` = exempt, `LB-010-pair` = as-built, `LB-034-reading` = card. Branch
`lab-intro`; the note `docs/completion/030-LB2.md` records what was built and measured (where it and this section
differ, this section wins). This section supersedes the "Not changed" bullet of "Unit LB" above.

- **The moment (run-end):** on the Lab the adapt point comes when a run of the page that shows again a statement the
  student answered (Agree or Disagree citing a run) before that run ENDS, as on Evolution Readiness: the Lab port's
  `arcAdaptAt` is `"run-close"` (`apps/activity/src/sims/intro-ports.ts`). A Lab run ends at its span's close, from the
  Lab's own lifecycle (`sims/lab/run-lifecycle.ts`): Reset or the Starting Water Level menu completes it; a page load
  abandons it, and then the reload's page entry drops the point (measured; no ring after a reload). A Pause is not an
  end. LB's "answer" moment (flood's rule) stays in the code, used by no port: rejected by this answer because nothing
  on the Lab brings an answered statement back.
- **On by default:** `intro=1` is last in the Lab's defaults profile (`apps/activity/src/defaults.ts`); `intro=0` turns
  it off. The Lab gets only the arc's points; no intro triads (R2-Q4), none added.
- **Budget (exempt):** R-adapt on the Lab is outside its per-visit move budget (scheduler option `arcAdaptOverBudget`,
  set only by the Lab port): not counted, not held back. Flood's and Evolution Readiness's arc points, and the Lab's
  write-your-own point, stay inside their budgets (row `LB2-author-budget` in `docs/completion/030-LB2-rows.json` asks
  about the latter; nothing approved).
- **The Lab as a companion tab on the open flood page:** unchanged and checked (jsdom): the page merges flood's
  profile, the arc is refused there with its stated reason, the Lab's arc reader is not mounted, and two Lab spans with
  a hosted statement answered between them raise no arc point.
- Pins unchanged: replay `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`, flood H2 `cdd032f38a140ade9ff38dda8ef67aef774323b3`.
## Unit WR2: the owner's round-8 answers for wildfire (2026-12-11)

Source: the owner's round-8 answers (`docs/pedagogy/review/answers-2026-12-11-intro-round-8/responses.json`; the rows
as the owner saw them, each choice's label: `docs/pedagogy/review/intro-round-8-2026-12-11/extra-sections.json`,
sections `wr` and `r8-test`). The answers are the authority; this section records what each one changed. Unit WR2's
note, `docs/completion/030-WR2.md`, records what was built and measured; its open rows are in
`docs/completion/030-WR2-rows.json` (none approved). Where the note and this section differ, this section wins.

- **`WR-W-intro-a2p3` = commission** ("draft new intro-only statements for a2p3 that one drought run settles, for your
  approval (as flood's ST-FI-001..005)"). Six DRAFTS, status PROPOSED, no approval, in a new file
  `docs/pedagogy/store/authored/intro-drafts.json` that no generator reads (`intro-triads.json` gets a statement only
  on approval, as flood's did in round 4): ST-WI-001 (true, map) "When the fire goes out, most of the land in each zone
  has not burned."; ST-WI-002 (true, graph) "At first the fire spreads slowly, and then it spreads faster."; ST-WI-003
  (true, graph) "The fire stops spreading by itself, even though nobody puts it out."; ST-WI-004 (false, ST-WI-002's
  counterpart) "A fire spreads at the same speed from start to finish."; ST-WI-005 (false, ST-WI-001's counterpart) "A
  fire keeps spreading until all the land in its zone has burned."; ST-WI-006 (false, ST-WI-003's counterpart) "A fire
  never stops on its own; people have to put it out." Each has a pure reader
  (`apps/activity/src/sims/wildfire-model/facts/intro-drafts.ts`) tested on synthetic records, a mutation check and 33
  real recorded a2p3 runs (all 33 settled all six the model's way; none went the other way). Four draft rows IW-4 to
  IW-7 (three with ST-W-001); each passes IT1 to IT14 with its drafts approved and fails only IT2 as drafted.
  **Rejected while drafting, so not re-proposed without new measurement:** a statement on the drier zone burning MORE
  ACRES (the same comparison as ST-W-001, so a row with both would show one fact twice); a "drier fire burns out
  sooner/later" statement (on the recorded Mild/Medium run the drier zone's last burning hour was earlier, so neither
  direction is reliably true); anything about fire crossing from one zone to the other (per-zone acres cannot tell
  which fire burned a cell).
- **`WR-W-IW-1` = drop; `WR-W-IW-2-IW-3` = withdraw.** IW-1, IW-2, IW-3 (B5) are WITHDRAWN rows in
  `intro-triads.json`, curriculum `wildfire-830`, each with the owner's answer as its reason. Do not re-propose them.
- **`WR-W-IT11-IT12` = page-target.** On wildfire only, a sign's `vary` entry counts as the page's own run when its
  setting is a page `target` or the page prescribes two or more values for it; IT11 and IT12 are read page by page and
  must hold together on one page. Flood's and evo's results are byte-identical (`docs/completion/030-WR2-data/
  flood-evo-invariance.{before,after}.json`).
- **`WR-W-018-zones` = tighten.** On wildfire IT4 allows `zones-or-runs` with minimumRuns at most the zone count of the
  activity's pages (was: at most 3), and IT13 refuses a page with fewer zones than a sign needs. ST-W-018 now fails IT4
  on a2 (two zones).
- **`WR-W-IT13` = after-rows** ("build them together with the first wildfire intro rows"): built with the drafts.
  `wildfirePageRun` (from `wildfire-page-table.ts`) and wildfire's `surfaces` in `intro-triads.json` (the eleven
  statements with a one-run reader; all on the graph).
- **`WR-W-adapt-write` = fund** ("build a two-run wind reader"): `apps/activity/src/sims/wildfire-model/facts/wind.ts`
  reads ST-W-006 from a 0 mph run and a 20 mph run (G3's two values) with the same zones and sparks; listed computable
  in `reader-status.json`; on 8 real a2p4 runs all 16 calm/windy pairs supported it. Readers only: nothing on screen.
- **Record only:** `WR-W-spread-measure` = steepest-hour, `WR-W-016-reads` = both, `WR-W-other-way` = as-built,
  `WR-W-pause` = as-built, `WR-W-extra-readers` = keep. Nothing changed.
- **`R8-ft2` = here.** `apps/activity/e2e/ft2-triads.spec.ts`'s wildfire test now makes a run on visit 2 and opens the
  graph as the student (wildfire's row 4, "graph never opened by the student", outranks the statement row when a zone
  burned 6,000 acres or more); held to 5 minutes. Test only.
- **Nothing a wildfire student sees changed:** no wildfire intro row is posed (none exists outside the drafts file), no
  profile change, no wiring of any new reader.

<!-- The section below was appended 2026-12-12 (plan 030 WP). -->

## Unit WP: the owner's round-9 answers, and wildfire's intro sequence (2026-12-12)

Source: the owner's round-9 answers, `docs/pedagogy/review/answers-2026-12-12-intro-round-9/responses.json` (review page
https://claude.ai/artifact/F75APAHyGYFWUzG6V8scdT, written 2026-12-12T23:28Z to 23:32Z; its `orchestratorReading`
recorded there), the rows as the owner saw them in `docs/pedagogy/review/intro-round-9-2026-12-11/extra-sections.json`.
Unit WP's note, `docs/completion/030-WP.md`, records what was built and measured; its open rows are in
`docs/completion/030-WP-rows.json` (none approved). Where the note and this section differ, this section wins. This
section supersedes WR2's "Nothing a wildfire student sees changed" for pages loaded with `intro=1`.

| Row | Answer | Its label, verbatim | Done in WP |
|---|---|---|---|
| `WR2-D2`..`WR2-D6` | `approve` | "approve: as written" | ST-WI-002..006 entered in `intro-triads.json` (intro-only, approval records citing the responses file), the ST-FI route; the learning-point links stay unconfirmed (row `WP-LP`) |
| `WR2-D1` | `drop` | "drop: not a wildfire statement" | ST-WI-001 removed; its id retired (`intro-drafts.json` `dropped`); its reader rule removed |
| `WR2-rows` | `other`, note "IW-6" | "other: say which" | IW-6 (ST-W-001 / ST-WI-005 / ST-WI-006) APPROVED; IW-4, IW-7 WITHDRAWN (they hold ST-WI-001); IW-5 left a PROPOSED draft (row `WP-IW-5`) |
| `WR2-a2p4` | `a2p3-only` | "a2p3 only: wildfire's intro rows are posed on a2p3" | row field `onlyPages` (checked by IT14); IW-6 generated with `pages: ["a2p3"]` |
| `WR2-001-hold` | `as-built` | "as built: a2p3's settings only" | moot (ST-WI-001 dropped) |
| `WR2-wind-speeds` | `any-two` | "any two: any two different speeds, the faster one should burn more" | `facts/wind.ts` reads any two different known speeds (two windy runs: one direction, row `WP-wind-direction`); 8 real a2p4 runs at 10 and 30 mph recorded, all 16 pairs support ST-W-006; wired nowhere |
| `LB2-author-budget` | `keep` | "keep: the write-your-own point stays inside the Lab's visit budget (as built)" | recorded only |

**Wildfire's intro sequence, built behind `intro=1` only** (not in wildfire's defaults profile; row `WP-default`): on
a2p3 the wordless runs point at Start, the wordless save point at "Save this run" (for a run that supports ST-W-001, a
true sign of IW-6; the fallback after run 4), then IW-6 chosen by the saved run, through the SAME raiser
(`engine/external/intro-situations.ts`), presenter (`features/intro-sequence.ts`) and rules
(`evidence/intro-sequence.ts`) as flood's and Evolution Readiness's, mounted on the engine's page (B3.4: no situations
scheduler on wildfire) by `features/engine.ts mountEngineIntro` with a pure schedule `engine/external/engine-intro.ts`,
and the port `sims/intro-ports.ts` (`sims/wildfire-model/facts/intro-reader.ts`, Start `start-button`). It takes turns
with the engine: an intro point waits while an engine episode or question is open (and 2 s after an episode ends; not
the engine's 20 s quiet interval, measured to starve the runs point), and holds the engine for its 10 s; the engine's
statement row is held while the sequence is live or its signs are up, and an intro posing is not the visit's one
posing (BR3-budget = follow). The intro family stands left of the graph panel on a2p3 (R5-covered = fix, as on evo).
With intro off wildfire is as on main (jsdom equality of actions and posings; the browser case without `intro=1`; the
replay and flood H2 pins).

**Not built (the owner's `C-wildfire-pieces` = commission-later):** the adapt point on a2p4 and the write point on a2p5;
a scoped proposal is in `docs/completion/030-WP.md`.

**Rejected in WP, and why** (so they are not re-proposed without new measurement): (1) the intro point waiting for the
engine's own 20 s quiet interval: measured in the browser (attempts it030wp5 to it030wp7) to keep run 1's runs point
waiting past 90 s, until the next Start drops it; (2) mounting a situations scheduler on wildfire for the intro rows (B3.4
rejected "one generic situations row for every family", wildfire having no scheduler in its profile; beside the engine
it would be a second chooser of Hazbot's moves); (3) withdrawing IW-5 without the owner's word (the answer named IW-6
and did not drop IW-5); (4) the intro family's default placement on a2p3: measured, the rabbit's sign stood over the open
graph panel (ST-W-001's evidence).

## Unit WA: the owner's round-10 answers, and wildfire's adapt and write points (2026-12-14)

Source: the owner's round-10 answers, `docs/pedagogy/review/answers-2026-12-14-intro-round-10/responses.json` (review page
https://claude.ai/artifact/YAanBFeaXi7xjrFbRVfL85, written 2026-12-14T13:51Z to 13:52Z), the rows as the owner saw them in
`docs/pedagogy/review/intro-round-10-2026-12-12/extra-sections.json`. Unit WA's note, `docs/completion/030-WA.md`, records
what was built and measured; its open rows are in `docs/completion/030-WA-rows.json` (none approved). Where the note and
this section differ, this section wins. This section supersedes WP's "Not built: the adapt point on a2p4 and the write
point on a2p5" and WP's "intro=1 is NOT in wildfire's defaults profile".

| Row | Answer | Its label, verbatim | Done in WA |
|---|---|---|---|
| `WP-default` | `on` | "on: intro=1 in wildfire's defaults profile; intro=0 turns it off (as flood and Evolution Readiness)" | `["intro", "1"]` last in wildfire's profile, its own commit `aa66bda1`; named profile/spec edits |
| `WP-IW-5` | `withdraw` | "withdraw: IW-5 is not a wildfire intro triad" | IW-5 moved to `intro-triads.json` as WITHDRAWN (record cites the answer); no draft row left |
| `WP-LP` | `confirm` | "confirm: as chosen" | ST-WI-002..006 learning-point links marked CONFIRMED |
| `WP-save-true-sign`, `WP-engine-turns`, `WP-visit-card`, `WP-wind-direction` | `as-built` | (each "as built: ...") | recorded only |
| `R10-wf-arc` | `here` | "Build it in this session now" | built (below) |

**Built, on by default for wildfire (intro=0 turns all of it off; with intro=0 wildfire is as before plan 030):**
"Test this" on wildfire's statement card (the same control and approved W-CT words as flood's); wildfire's arc reader
(`sims/wildfire-model/facts/arc-reader.ts`: claim readers + intro-only readers + the two-run wind reader; canTell as evo's
and the Lab's); the arc on the engine's page through the SAME raiser (`engine/external/arc-situations.ts`, scheduled by the
pure `engine/external/engine-arc.ts`) and presenter (`features/arc.ts`, via `features/engine.ts mountEngineArc`), taking
turns with the engine as WP's intro points (`WP-engine-turns` as built); R-adapt on a2p4 at the CLOSE of the run that
shows again an answered statement (wildfire's engine never re-poses a statement, so flood's second-answer moment cannot
occur; evo's and the Lab's run-end applies; row `WA-adapt-moment`); R-author on a2p5 (stage 3); ordinary cards wait while
an adapt point is pending or held (`EA-adapt-card-hold` = wait); `page:words` finds wildfire's words box. WP's "Hazbot
points from wherever the engine left him" fixed (position only: presenters' `fromHome`, engine page only); the claim
dock covering the zone 1 label and wind meter noted, not moved (row `WA-dock-cover`).

**Measured consequences (rows for the owner):** on a2p4 the engine's first card is ST-W-010 (no reader), and ST-W-006
comes only on a later visit (triad TR-W-03), so the adapt point needs a second visit (`WA-a2p4-reach`); every recorded
run shows the intro-only statements, so a student holding ST-WI-005/006 never gets the a2p5 write point
(`WA-author-intro-held`); held statements with no reader stop it (`WA-author-cantell`).

**Rejected in WA, and why:** (1) flood's second-answer moment on wildfire (no second answer can occur: the engine never
re-poses a statement); (2) a copy of the intro schedule for the arc inside engine-intro.ts (kept separate so the arc does
not depend on the intro sequence's own refusals, as on the rows path where the arc is independent of the intro
presenter); (3) counting the arc points in the engine's episode budget without the owner (row `WA-budget`); (4) writing
any new reader (ST-W-010) or changing the engine's order on a2p4 (decisions: row `WA-a2p4-reach`); (5) moving the claim
dock (plan 020's placement; row `WA-dock-cover`).
