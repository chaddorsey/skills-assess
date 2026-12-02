---
title: "feat: family actions in the dispatcher — signs, the sibling presenter, the signPicked event, every page (preparatory for plan 007)"
type: feat
status: approved by the owner 2026-12-01 with the answers in amendments 1-16; all units A1-A6 done on branch family-actions; amendment 17 (2026-12-02) measures full statements on the signs; amendment 18 (2026-12-02) makes statement signs stagger-only and the signs stand-aside obstacles
date: 2026-12-01
---

# feat: family actions in the dispatcher (preparatory for plan 007)

**Approved 2026-12-01, as amended below.** Written 2026-12-01 at the owner's request as a draft; reviewed
by the session orchestrating plan 007 (`docs/REVIEW-2026-12-01-plan-008.md` on branch `statements`,
commit `1f79dee`); approved by the owner with the answers recorded there. **The amendments at the end of
this file govern wherever they differ from the units above them.** Executed in worktree
`~/.hazbot-worktrees/family-actions`, branch `family-actions`, created from `main` at `0708943`.

**The goal in one sentence:** make the family a first-class part of the action vocabulary, so the engine,
scripts and plan 007's statements can drive it the way they drive Hazbot, through the single gate and into
the record. That means:
- entering and leaving;
- showing, changing, raising and lowering signs with words;
- reacting, looking and pointing;
- a student's pick of a sign recorded as a stream event;
- on every simulation page.

**Why now.** Plan 007's unit T6 (the family holds a statement's sign) cannot start until these are
dispatcher actions. Today the family is driven only through a debug handle, `window.__hazbot.family`.

## Start here

1. `docs/completion/FR-D2-proposal.md`: the proposed actions and the owner's amendment of 2026-11-30
   (presenter `"sibling"` adopted; siblings may speak in a bubble at times; exits reuse entrance clips or fade).
2. `docs/completion/FR-C4-proposal.md` and `FR-C.md`: signs and picking. `FR-H.md`: the huddle (FR-16).
3. `apps/activity/src/features/family.ts`: `mountFamily`, the `Family` interface, the debug handle (`enter`,
   `leave`, `showSigns`, `address`, `openPick`, `pick`, `picks`, `deliberate`), `SIGN_LAYOUTS`, and the
   `family:signpicked` window event.
4. `packages/contracts/src/actions.ts`: `PRESENTERS`, `ACTION_SPECS`, tiers, `DEFAULT_PERMISSIONS`.
   `apps/activity/src/actions/` holds the dispatcher, validator and permissions.
   `apps/activity/src/features/actions.ts` holds `CAPABILITY_NEEDS` and `capabilityRefusals`.
5. Plan 003 amendment 68 (the owner's ruling of 2026-12-01: the family may be drawn over the simulation,
   on every page).
6. `docs/plans/2026-12-01-007-feat-statements-and-idea-state-wildfire-plan.md`, unit T6, the consumer.

## Decided already (do not reopen)

| Decision | Where |
|---|---|
| Third presenter `"sibling"` on sign actions; `say` also accepts it (a bubble, `sibling` named); `setPrompt` does not | FR-D2 amendment, 2026-11-30 |
| The family never blocks, operates or changes the simulation: no `gate`, `operate` or `edit` actions | FR-D2 |
| Exits reuse entrance clips off-stage, or fade (chick) | FR-D2 amendment |
| The family may be drawn over the simulation, on every page | plan 003 amendment 68 |
| The pick is changeable; Hazbot does not comment on it | FR-14, in `family.ts` |

## Owner decisions needed first

- **G1. `IdeaId`.** Proposed: a sign's idea id is plan 007's statement id when a statement is shown
  (`ST-W-…`), and a free id (`idea-<n>`) otherwise, so the record knows which idea a sign holds through any
  change of text.
- **G2. Who may drive the family.** Proposed: `script` and `rules` may use every family action. `model` may
  use the indicate-tier ones (enter, leave, react, look, point, raise, lower). A model may not put words on a
  sign until the owner says so. This matches the model's `edit: false` default.
- **G3. Does the huddle (`deliberate`) become an action**, or stay a choreography the page runs before
  `showSigns`? Proposed: an action `familyDeliberate { signs }` (tier indicate), because a script needs it.

## Units

- [x] **A1: Contracts.**
  - **What:**
    - `PRESENTERS` gains `"sibling"`.
    - `SiblingId` (`chick`, `crocodile`, `rabbit`) and `IdeaId`.
    - The FR-D2 actions with their tiers: `familyEnter`, `familyLeave`, `familyDeliberate` (G3), `showSigns`,
      `changeSign`, `lowerSigns`, `raiseSign`, `siblingReact`, `siblingLookAt`, `siblingPointAt`.
    - `say` accepting `presenter: "sibling"` with `sibling`.
    - Layout as an enum from `SIGN_LAYOUTS`.
  - **Rules:** `ACTION_SPECS` states every parameter; the type-level test that word-bearing actions require
    `presenter` still holds. Sign text has the same limit as other words (`TEXT_MAX_LENGTH`).
  - **Done when:**
    - `npx tsc --noEmit` exits 0 in four packages;
    - contract tests cover every new action;
    - a test shows `setPrompt` with `presenter: "sibling"` is rejected.
- [x] **A2: A `family` capability and its realisers.**
  - **What:** the page's family becomes an optional adapter-side capability, in the K7 pattern. With no
    `?family=`, every family action is refused with a reason ("… has no family capability"), not stubbed.
    Realisers call the `Family` API that `mountFamily` returns. That API must be extended from the debug
    handle's calls without changing their behaviour.
  - **Done when:**
    - dispatcher tests show each family action refused without the family, and realised with it (a fake
      family);
    - every family action is written to the record as `action-dispatched` with its presenter and source;
    - existing fixtures are unchanged (`HAZBOT_WRITE_FIXTURES=1`, then `git diff --exit-code -- fixtures/`).
- [x] **A3: `family.signPicked` in the stream and the record.**
  - **What:** the `family:signpicked` window event becomes a stream event `family.signPicked { sibling,
    slot, idea, text }`. It is recorded as a student event with actor `student`, and changeable picks each
    record.
  - **Done when:** an activity e2e picks a sign twice and the record holds two `family.signPicked` entries
    with the right ideas, in order.
- [x] **A4: Every page.** (done: `docs/completion/008-A4.md`; Connected Bio's ground per amendment 16)
  - **What:** the family's slots are computed over the simulation rectangle (`slotsOver`). Measure them on
    flood (A1P7, A2P1, A4P5) and Connected Bio (A2P1, A11P2) as the wildfire pages were measured:
    - boards at least 14 px text;
    - no overlap between boards;
    - feet on the stage;
    - no family figure covering a bar control while the student might need it (or the owner rules it allowed,
      as for Hazbot on flood's bar, plan 004 amendment 97).
  - **Done when:** an e2e per simulation enters the family, shows three signs, picks one and leaves, and the
    measurements are recorded in the completion note.
- [x] **A5: Scripts drive the family.** (done: `docs/completion/008-A5.md`)
  - **What:** the script parser (`?script=`) accepts the family actions, so demos and fixtures can run
    without the console.
  - **Done when:** an authored script `family-demo` enters, deliberates, shows signs, waits for a pick
    (predicate `family.signPicked`) and leaves; its e2e passes on wildfire.
- [x] **A6: Inspector and demo note.** (done: commit `017fa07`; `e2e/inspector-family.spec.ts`; "How to demo the family" in `docs/sims/README.md`)
  - **What:** the inspector shows family actions and picks. `docs/sims/README.md` (or the activity README)
    gains a short "how to demo the family" section: URL flags and the `family-demo` script.
  - **Done when:** the inspector spec shows a pick, and the section exists.

## Order

G1–G3 → A1 → A2 → (A3 · A5) → A4 → A6. A4 can start after A2, in parallel with A3 and A5.

## Completion metrics (checkable without judgement)

- Gates A, B and C as plan 004 defines them, on the final commit.
- The four family e2e specs from `docs/HANDOFF-FAMILY-INTEGRATION.md`, plus A3's, A4's and A5's new specs,
  pass.
- Without `?family=`, `main`'s gate B specs pass unchanged; the family changes nothing when it is off.
- The full stage e2e (`STAGE_PORT=5182 FAMILY_CHARACTERS=mannequin,chick,crocodile,rabbit`) passes. Timeouts
  under load are re-run alone before being called failures, as the handoff measured.

## Boundaries — do not

- Change `packages/stage/src/rig-contract.ts`, `assets/hazbot/`, Hazbot's face, proportions, palette or look,
  or anything under `docs/design/family/`.
- Add a family action of tier `gate`, `operate` or `edit`, or let any family action press a simulation control.
- Let a model put words on a sign (G2) without a new owner decision.
- Loosen a metric. A reading of an ambiguous one is a dated amendment.

**Bail out and report, do not decide:**
- extending the `Family` API changes the behaviour of an existing family e2e;
- the family cannot be placed on a flood or Connected Bio page without covering what the student needs;
- the stage e2e fails for a reason other than load.

## Rejected options

- **Keep the debug handle and have plan 007 call it.** Rejected: nothing would pass through the single
  gate or reach the record, so plan 007 could not record who held a statement.
- **Siblings present under `"activity"`.** Rejected in FR-D2 and by the owner: the record must tell a
  sibling's proposal from the activity's assertion.
- **Family on the wildfire page only.** Rejected by the owner (plan 003 amendment 68: "on all the pages").

## Amendments

All dated 2026-12-01. Amendments 1 and 2 copy the owner's approval from
`docs/REVIEW-2026-12-01-plan-008.md` (branch `statements`, commit `1f79dee`, section "The owner's answers,
2026-12-01"); the answers verbatim are in `docs/pedagogy/review/answers-2026-12-01/responses.json` on that
branch. The review's twelve findings are numbered there; "finding N" below means that file's finding N.
Amendments 3 to 14 are the executing session's readings of how to build each answer, where the answer
leaves a detail open; each says so. The owner may overrule any reading.

1. **Approval.** The owner, to the plan 007 session: "wait -- approve 008 with my responses included."
   That supersedes the owner's earlier answer on the review page ("Not yet: write the answers below into
   the plan first, then I approve"). The owner answered "Keep" for all twelve family actions of
   `actions.json` (the nine of `docs/completion/FR-D2-proposal.md`, `familyDeliberate`, `say` as a
   sibling, and `family.signPicked`).

2. **The owner's answers, as given on the review page** (in the owner's words where quoted):

   | Question | Answer |
   |---|---|
   | G1, the idea on a sign | "As proposed": a statement id (`ST-W-…`) when a statement is shown, else `idea-<n>` |
   | G2, who drives the family | "A model may also put approved statement words on a sign (by id, never its own words)" |
   | G3, the huddle | "Yes, an action (as proposed)" |
   | Finding 1, list parameters | "Add list and record parameter kinds to the vocabulary" |
   | Finding 2, sibling speech | "Defer sibling speech: signs are their only words in this plan" |
   | Finding 3, the queue | "A second queue for the family, alongside Hazbot's, with its own limits" |
   | Finding 4, the pick | "Its own record entry kind (a sign pick), as plan 007 does for statements" |
   | Finding 5, the predicate | "A page-level predicate table, separate from each simulation's, used by both plans" |
   | Finding 6a, the capability | "The page's: refused with \"this page has no family\" when ?family= is absent" |
   | Finding 6b, enforcing G2 | "Make the sign-word actions tier edit (a model has edit off by default)" |
   | Finding 10, the ladder | "Yes: the same ask-rung support, with sibling added as who the student saw" |
   | Finding 11, shared places | "Siblings keep to their slots; Hazbot's standing spot avoids occupied slots; measured per page" |

   Two tensions, settled by the owner as "1A, 2A":
   - **1A, the model picks and the engine shows.** A model never dispatches a sign-word action. It
     proposes a statement by id; the engine checks the id against the approved table and dispatches
     the sign itself with the approved words. The sign-word actions stay tier `edit`. Building the
     proposing route is plan 007's and plan 009's (M1) work, not this plan's; this plan makes the tier
     `edit` and tests that a model's sign-word action is refused.
   - **2A, sibling speech is designed and built later.** `say` does not accept `"sibling"` in this
     plan. `PRESENTERS` gains `"sibling"` for the sign actions, and `say` and `setPrompt` each keep a
     two-value presenter list of their own (`SPEECH_PRESENTERS = ["hazbot", "activity"]`). The words
     realiser, the queue rule for `say` and the inspector's presenter labels for speech do not change.

3. **The action list this plan builds** (replaces A1's list). Tiers restated here, not left to FR-D2.
   A sign-word action is any action that puts words on a sign; by finding 6b they are tier `edit`.
   `familyDeliberate` ends by showing signs with words, so it is a sign-word action and tier `edit`
   too (reading; G3 proposed `indicate` before finding 6b was answered).

   | Action | Tier | Parameters (all required: the vocabulary has no optional parameters) |
   |---|---|---|
   | `familyEnter` | indicate | `siblings: SiblingId[]` (1 to 3, no repeats) |
   | `familyLeave` | indicate | `siblings: SiblingId[]` (1 to 3, no repeats; FR-D2's "default all" is the full list) |
   | `familyDeliberate` | edit | `presenter: "sibling"`, `signs: { sibling, idea, text }[]` (1 to 3) |
   | `showSigns` | edit | `presenter: "sibling"`, `signs: { sibling, idea, text }[]` (1 to 3), `layout: SignLayout` |
   | `changeSign` | edit | `presenter: "sibling"`, `sibling`, `idea`, `text` |
   | `lowerSigns` | indicate | `siblings: SiblingId[]` |
   | `raiseSign` | indicate | `sibling`, `style: "raise" \| "thrust"` (FR-D2's optional `thrust` as an enum) |
   | `siblingReact` | indicate | `sibling`, `emote: Emote` |
   | `siblingLookAt` | indicate | `sibling`, `target: Target` |
   | `siblingPointAt` | indicate | `sibling`, `target: Target` |

   `SiblingId` and `SIBLINGS` move from `apps/activity/src/features/family.ts` to
   `packages/contracts` (re-exported from `family.ts`, so its importers compile unchanged); likewise
   `SIGN_LAYOUTS`. `IdeaId` (G1) is a string matching `^(ST-[A-Z]+-\d{3}|idea-\d+)$`; the validator
   checks the pattern, not membership of any table (plan 007's statement table is on `statements`, not
   `main`). A sign's text has the limit `TEXT_MAX_LENGTH`. Every `signs` list names each sibling at
   most once.

4. **Parameter kinds** (finding 1). `ParamSpec` gains `{ kind: "list"; of: ParamSpec; min; max }`,
   `{ kind: "record"; fields: { [name]: ParamSpec } }` and `{ kind: "idea" }`. The validator, the
   schema generator (`schema.json`) and the script language accept them. In a script, a list or record
   parameter is written as JSON in one argument (reading: the script language's arguments are
   whitespace-separated tokens, and JSON is the smallest form that carries a list of records).

5. **Presenters** (finding 2, 2A). `PRESENTERS = ["hazbot", "activity", "sibling"]`;
   `SPEECH_PRESENTERS = ["hazbot", "activity"]` with type `SpeechPresenter`; `SayAction.presenter` and
   `SetPromptAction.presenter` become `SpeechPresenter`, and their specs list `SPEECH_PRESENTERS`. So
   both the type and the schema reject `"sibling"` on `say` and `setPrompt`, and a test shows it.
   `engine.ts`'s ladder presenter and `evidence.ts`'s support presenter widen to include `"sibling"`
   (finding 10's answer), type only: no existing entry's bytes change.

6. **A second queue** (finding 3). Family actions wait in their own queue, alongside Hazbot's, one at a
   time, in order; Hazbot's queue does not wait for them nor they for it. Limits, from
   `docs/completion/FR-H.md` (under heavy load: enter about 16-18 s, sign production about 19 s, the
   squabble 3-5 s on top): `FAMILY_QUEUE_LIFETIME_MS = 60_000`; `FAMILY_MAX_REALISE_MS = 30_000`,
   except `familyDeliberate`, `60_000`. What `done` means: `familyEnter`/`familyLeave`, every named
   sibling's entrance or exit resolved; `showSigns`/`changeSign`, every board laid out; `lowerSigns`/
   `raiseSign`, the sign state reached; `siblingReact`, the clip ended; `siblingLookAt`, at once;
   `siblingPointAt`, the point pose started. `familyLeave` cancels a deliberation in progress: the
   deliberation's `done` then settles, its `action-dispatched` entry stands, and nothing more is
   recorded for it (a script sees its `completed` settle when the leave begins).

7. **The pick's record entry** (finding 4). A new evidence kind `sign-pick`:
   `{ kind: "sign-pick", actor: "student", sibling, slot, idea, text, shownSeq }` with an assistance
   stamp, where `shownSeq` is the `action-dispatched` entry that put that sign up. It is appended by
   `append`, not `appendStreamEvent`: it is not a `student-event`, so no run tracker, uptake rule or
   `LearnerState` derivation that filters on `student-event` sees it (reading: the answer "its own
   record entry kind" was chosen to keep a pick out of those). A pick that comes from the debug handle
   with no `shownSeq` (the sign was put up by `__hazbot.family.showSigns`, not by an action) is recorded
   with `shownSeq: null` and `idea: null`. The stamp is the record's assistance state when the pick is
   appended, as for an elicitation answer. Each changed pick is a further entry; none is withdrawn.

8. **The page's predicate table** (finding 5). `PAGE_PREDICATE_NAMES = ["family.signPicked"]` in
   `packages/contracts`, separate from every simulation's `PREDICATE_NAMES`, with no `PREDICATE_NEEDS`
   row (it needs no control). A script's `wait for` and `on` accept a page predicate on every
   simulation. `hold`'s `until` does not (a hold waits on the simulation; plan 009's H1 answer "no
   holds" leaves the page table one user, this one). Plan 007's later page predicates join this table.

9. **The capability is the page's** (finding 6a). When the page has no `?family=`, every family action
   is refused, code `refused`, reason `this page has no family`, without touching `CAPABILITY_NEEDS` or
   the adapters. When it has one, the family's port is a promise that `mountFamily` resolves; a family
   action that arrives first waits in the family queue, and the time it waits counts against its
   realise limit (amendment 6). A sibling the page did not load (`?family=chick`, action names
   `rabbit`) is refused with a reason naming it.

10. **Records written before this plan** (finding 8). The reader accepts them unchanged: they have no
    `sign-pick` entry and no family action. A test reads a record fixture written before this plan.

11. **Generated files and fixtures** (finding 7). Expected to change: `apps/activity/src/sources/script/
    schema.json` (and its pinned bytes in `schema-bytes.test.ts`). Must not change: gate C's
    `fixtures/wildfire-model` bytes, and every other file under `fixtures/`
    (`HAZBOT_WRITE_FIXTURES=1` then `git diff --exit-code -- fixtures/`).

12. **Gate B** (finding 9) is plan 004's list less `m1` (amendment 96): `sim-boots`,
    `upstream-contract`, `geometry`, `view`, `highlight-burn`, `hazbot-on-surface`, `graph`,
    `graph-probe`, `thinking`, `engine-smoke`, `inspector`, `m2`. `m1` is run and recorded, not
    required. `flood-actions.spec.ts`'s bar-control test is a known failure (plan 004 amendment 98):
    run and recorded, not required.

13. **Standing places** (finding 11). Siblings stand only on their slots (`slotsOver`) and do not move
    to point or look; `siblingPointAt` points from the slot. While siblings are on stage, Hazbot's
    `standingSpot` avoids every occupied slot (no overlap of Hazbot's box with a sibling's box), and
    A4's per-page measurement adds that check. The engine-side readings of finding 10 are plan 007's
    (T6): a sibling's posing is the ask rung's support with presenter `"sibling"`; this plan provides
    the type. `goHomeIfDue` (plan 003 amendment 40) does not move siblings: they leave only by
    `familyLeave` (reading).

14. **Form and the point hold** (finding 12). A4's "or the owner rules it allowed" becomes a bail-out:
    *a sibling's box covers a bar control the student needs on a measured page: bail out and report,
    do not decide.* `siblingPointAt`'s e2e asserts that the action is dispatched and recorded and that
    the point clip started; it does not assert a held pose's hand position. (The lost-hold fix of plan
    004 amendment 100, `f660855`, is in `Character`, which `FamilyCharacter` extends; the short pose of
    amendment 98 is undiagnosed.)

15. **Later rulings that bear on this plan, recorded so they are not rebuilt here.**
    - Plan 009 H1, "no holds": the page predicate table has one user (amendment 8).
    - Plan 007 amendment 18 (owner ruling S7): a procedure statement is posed only after the student
      signals a wish to test a claim, never out of the blue. That is engine policy (plan 007's T5, T6),
      not a family action rule; this plan adds nothing that would let a sign pose one by itself.

16. **The family stands higher on Connected Bio** (dated 2026-12-01; owner ruling on A4's amendment-14
    bail-out). The owner's words: **"Raise the family on CBio"**.
    - **What prompted it.** A4's first measurement (`docs/completion/008-A4.md`, 1440 x 900, slots at the
      default ground 0.82): on Connected Bio A2P1 the crocodile's body box (x 740.5-840.7, y 545.6-674.7)
      covered the population toolbar's Reset (`reset-button`, x 774.0, y 643.8, 65.1 x 62.6) by
      **65.1 x 31.0 px**. No other page had a control covered.
    - **Rejected options.** (a) Slots that keep clear of every control, on every page: a bigger change, and
      every page's slots would move and need re-measuring. (b) Allowing the cover, as plan 004 amendment 97
      allowed Hazbot over flood's bar: rejected by the owner.
    - **What is built.** A simulation's layout may carry `familyGround`, the fraction of the frame's height
      at which the family's feet stand (`slotsOver`'s `ground`); `features/family.ts` reads it from the
      page's layout, table-driven, with no check for any one simulation. Wildfire and flood set none, so
      their slots stay at 0.82 exactly. Connected Bio sets **0.77**.
    - **Derivation of 0.77.** Measured on A2P1 and A11P2: the frame is y 16, height 802; the toolbar's top
      is y 643.8 on both (Run/Reset on A2P1, Breed on A11P2); a sibling's body box ends 0.0-1.3 px below its
      feet. With an 8 px margin (the stand-aside gap) the feet must be at y <= 643.8 - 8 - 1.3 = 634.5, so
      ground <= (634.5 - 16) / 802 = 0.7712. 0.77 puts the feet at y 633.5 (inside the frame) and the body
      boxes at least 8.9 px above the toolbar.
    - **Check.** `family-pages.spec.ts` now asserts that no control of a page's anchor table is covered by
      a sibling's body box or board, on all six pages.

17. **Signs carry full statements** (dated 2026-12-02; a measurement, not a change of rule). The owner, to
    the session orchestrating plans 007 and 008, 2026-12-02 (relayed, not verbatim): the family's signs
    will carry plan 007's approved statements as full sentences; the examples given were 91 and 107
    characters long. A4 had shown only short texts (`docs/completion/008-A4.md`, "Sign texts": plain boards
    with about 30 characters overlapped on wildfire). Measured on branch `sign-length` (from `main`
    `ef90156`); full numbers in `docs/completion/008-sign-length.md`.
    - **The bank.** 53 `ST-` statements, read from branch `statements` at `c7d8226`
      (`docs/pedagogy/store/approved-statements.json`; shown text = `new_wording` if non-null, else
      `original`), snapshotted in `apps/activity/src/features/sign-length.statements.json`. Longest
      ST-W-021 (118 characters), ST-W-011 (117), ST-W-002 (112).
    - **Stagger (the owner's layout, FR-12 "Staggered is good"; `familyDeliberate`'s default): every
      statement fits every sibling**, shown on its own, with no overflow, at 17-18 px (never the 14 px
      minimum). Largest boards: chick 9 x 6 cells (stagger's cap is 9 wide and, at the 3:2 target shape,
      `max(4, round(9 / 1.5))` = 6 tall: `sign-text.ts`, owner 2026-11-30; unchanged here), crocodile
      7 x 4, rabbit 6 x 4. The three longest together share 17 px.
    - **Plain (C1 alone, 9 x 4 cap): four statements overflow the chick's board at 14 px**: ST-W-021
      (118), ST-W-011 (117), ST-W-002 (112), ST-W-017 (100). Every statement fits the crocodile and the
      rabbit at 18 px. The chick's plain board holds typical text (the bank's own words) up to 93-109
      characters (smallest / median over 52 starts); its stagger board 168-193.
    - **Reading: statement signs use `stagger`.** A `showSigns` that carries a statement should pass
      `layout: "stagger"`. Nothing enforces this yet (the validator accepts any `SIGN_LAYOUTS` value);
      whether to enforce it, or to give the chick a larger plain board, is the owner's.
    - **Every page.** `apps/activity/e2e/family-pages-long.spec.ts` shows ST-W-021 (chick), ST-W-011
      (crocodile) and ST-W-002 (rabbit) in stagger on A4's six pages at 1440 x 900 and asserts A4's checks
      plus every board wholly inside the simulation rectangle and no overflow. **All six pass**: 17 px on
      every board (chick 8 x 6, crocodile 6 x 4, rabbit 5 x 4), no overlap (smallest gap 31.7 px), every
      board at least 197 px inside the rectangle, top of the upper row at y 213-258, no control covered.
      Measured only: after stand-aside moved Hazbot up (Connected Bio A2P1, wildfire), its box overlapped
      the crocodile's raised board by a 5-7 px strip (amendment 13 covers bodies only). No layout code
      changed. The check without a browser is `apps/activity/src/features/sign-length.test.ts`, using the
      page's own stagger rule (`staggerTextOptions`, `sharedSignPx`, moved into
      `features/sign-length.ts` with no change of behaviour) and the browser's canvas widths, checked
      against the page itself for all 53 x 3 x 2 layouts (identical cells, lines and overflow).

18. **Statement signs use stagger; Hazbot stands clear of the signs** (dated 2026-12-02; owner decisions on
    the two questions in `docs/completion/008-sign-length.md`, "For the owner", relayed by the session
    orchestrating plans 007 and 008). Built on branch `sign-rules` (from `main` `6a35849`). Full numbers
    are in `docs/completion/008-sign-rules.md`.
    - **Stagger for statements.** The owner's words: **"go with your recommendation"** (the
      recommendation was amendment 17's reading, that statement signs use `stagger`).
      - **The rule.** A sign whose idea is a statement id (`ST-…`) is shown only in `stagger`. A
        sign-word action that would show one in another layout is refused through the single gate, code
        `refused`, recorded `action-rejected`. The reason names the sign, the layout and amendment 17,
        e.g. `showSigns is refused: sign 2 (crocodile) holds statement ST-W-021 in the plain layout, and
        statement signs use the stagger layout (plan 008 amendment 17)`. Free ids (`idea-<n>`) take any
        layout.
      - **Where.** In the family realisers (`realisers/family.ts`), with the other refusals that need
        the page, and after them, so "this page has no family" still comes first. Not in the validator:
        the validator checks form only, and `changeSign` needs the page.
      - **`showSigns`:** its `layout`.
      - **`familyDeliberate`:** no layout parameter; the huddle always ends in `stagger` (FR-12), now
        passed explicitly, so it is never refused by this rule.
      - **`changeSign`:** no layout parameter; its board is produced in the layout of the last
        `showSigns` or huddle (`plain` if none). The family reports that layout through a new optional
        `FamilyOps.signLayout()`, and a statement is refused unless it is `stagger`.
      - **Committed scripts and specs:** none is refused. Every `ST-` sign in them is shown in
        `stagger`, and `family-demo` uses free ids.
    - **Boards are stand-aside obstacles.** The owner's word: **"yes"**.
      - **The rule.** Amendment 13's rule is unchanged (8 px gap, left/right/up candidates, ties left,
        right, up, least-overlap fallback, no down). Its obstacles are now the on-stage siblings' body
        boxes and their sign boards (not stowed, sibling on stage). The boards come through the page
        family's port as the bodies do (`boards()`), for `moveTo`/`stepTo` spots and `goHome`'s home.
      - **Checked.** `family-pages.spec.ts` and `family-pages-long.spec.ts` assert on all six pages that
        Hazbot's box overlaps no board after `pointAt` and after `goHome`, and that no spot was placed by
        the fallback.
    - **Evidence.**
      - **Board overlap.** Hazbot over a raised stagger board was 105 x 6.9 px (Connected Bio A2P1,
        Reset) and 96.6 x 5.1 px (wildfire, Restart) before this change, and is 0 on every page now.
      - **What moved.** Only those two pages' spots moved again. Flood's and Connected Bio A11P2's spots
        and home are unchanged.
      - **Hand gap.** At the two moved spots the hand ends 281-296 px from the control's box (reach
        given up, as amendment 13 allows). Before, at the bodies-only spots, it was roughly 200-240 px.
      - **The fallback was never used,** so no bail-out fired.
    - **Owner rulings on the findings** (2026-12-02, relayed by the coordinating session):
      - **Hazbot over the Run button.** At Connected Bio A2P1, Hazbot's new spot (left, at the toolbar's
        level) covers the Run button by 54.4-56.4 x 62.6 px while it points at Reset. The owner: **"This
        is okay for now; we'll adjust as we go."** Accepted as measured; no code change.
      - **The hand's gap.** At the moved spots the hand is 281-296 px from the control. The owner:
        **"Let's leave this as well unless there is a clear and easy alternative."** None was seen, and
        nothing was implemented. The hand sits at a fixed offset from the feet, so preferring the clear
        candidate whose hand ends nearest the control picks the same spot as the current rule (nearest
        the original spot) on both moved pages. The completion note gives the reasoning.
      - **The placement difference under load.** Once, under load, Connected Bio A2P1 (long statements)
        placed Hazbot right of the rabbit instead of left of the chick. It was clear of everything and
        did not reproduce. The owner: **"fine."**
