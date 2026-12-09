---
title: "feat: the table set-up — a sibling walks on, unfolds a table draped CHANGE MY MIND, places a sign and perches"
type: feat
status: in progress 2026-12-09 (owner's brief of 2026-12-09; units T0-T4 below)
date: 2026-12-09
---

# feat: the table set-up ("Change my mind")

**The goal in one sentence:** a family character (chick, crocodile or rabbit) walks on from the right,
produces and unfolds a folding table from nowhere, a white cloth painted `CHANGE MY MIND` in dull red
over it, sets a sign with given words on the table, and perches behind the table to the left of the sign,
in about seven seconds, triggered as one dispatcher action like every other family action.

**Where:** repo `/Users/chaddorsey/Dropbox/dev/hazbot` (local only, no remote), worktree
`/Users/chaddorsey/.hazbot-worktrees/cmm`, branch `change-my-mind`, created from `main` at `bb7d64e`.
Unit T2 works in worktree `/Users/chaddorsey/.hazbot-worktrees/cmm-api`, branch `change-my-mind-api`,
created from `change-my-mind`. Never commit in the main checkout. Merging into `main` is the owner's call.

## The owner's brief (2026-12-09), verbatim in substance

- The family characters enter from the right side of the screen, unfold and set up a folding table that
  appears from nowhere, perch behind it, and place a sign on the left side of the table.
- The table has a white tablecloth draped over it with the words "CHANGE MY MIND" in all caps, as if
  painted on in dull-red paint.
- About seven seconds in all: the walk on about 3 s; producing and unfolding the table about 2.5 s; the
  rest (about 1.5 s) placing the sign and perching.
- The character is visible to the left of the sign after the sign is placed.
- Triggered in the same manner as the other animations of these characters; launched with a specified
  sign / message or a custom message; in compliance with and leveraging the existing statements and API.
- Later the same day: use subagents and appropriate models wherever feasible; Fable where it counts
  (motion and appeal) and as orchestrator of lesser agents.

**Reading of "the left side of the table" (recorded, the owner may overrule):** the character faces the
viewer, so its left is the viewer's right. The sign stands on the table's right-hand part as the viewer
sees it, and the character sits behind the left-hand part: it is seen to the left of the sign, as the brief
requires. This is also the arrangement of the well-known "change my mind" picture.

## Start here

1. `packages/stage/src/table-routine.ts`: `TableSetup` (the whole routine: props, timing, poses). Its
   header comment states the design. `TABLE_TIMING`, `TABLE_PHASES`, `phaseAt`, `rects()`, `pack()`,
   `cancel()`, `done`.
2. `packages/stage/src/family-character.ts`, section "routines (plan 021)": `CharacterRoutine`,
   `addPoseHook`, `beginRoutine`, `endRoutine`, `activeRoutine`, `setRoutineMoving`. `moveTo`, `enter`
   and `stop` cancel a routine; `leave` packs it up first.
3. `docs/plans/2026-12-01-008-feat-family-actions-plan.md` and its amendments: the family's action
   vocabulary, the `sibling` presenter, tiers, the family queue, sign words from approved tables only.
4. `packages/contracts/src/actions.ts` (`ACTION_SPECS`), `apps/activity/src/realisers/family.ts`,
   `apps/activity/src/features/family.ts` (`FamilyOps`, the debug handle),
   `apps/activity/src/features/statement-family.ts` (`signWordsFor`: a statement's sign words).
5. `docs/HANDOFF-FAMILY-READY.md`, "Rules that still hold".

## Decided (do not reopen without the owner)

| Decision | Why |
|---|---|
| Built at runtime in `packages/stage`; **no Blender work, no GLB or manifest change** | A GLB rebuild touches the byte-identity and size tests of every character and cannot be done and verified in a day. The three characters share one skeleton, so one runtime routine serves all. |
| The props (table, cloth, sign, puffs) are three.js meshes made by the routine, in a group on the stage scene at the character's spot, in the character's GLB units | As `SignProp` builds the held sign. The table stays put while the character perches. |
| The character's own clips play underneath (`travel` walking, `eager-idle` after); the routine poses arms (two-bone IK), legs (a seat) and the root over them through a pose hook | No new clips. Every pose is a pure function of time `t`, so any frame can be computed and tested. |
| The table sign is NOT a `SignProp` and is not a held sign: `holdsSign` stays false at the table | It has no pole and no hand. |
| The table's width follows the sign: the sign's text is laid out by `layoutSignText` at >= 14 px (`SIGN_TEXT_MIN_PX`), options `TABLE_SIGN_TEXT` | The same legibility rule as every sign (FR-C1). |
| One action, **`changeMyMind { presenter: "sibling", sibling, idea, text }`**, tier `edit`, `words: true`, in the family queue | It puts words on a sign, so it is a sign-word action (plan 008 amendment 3, finding 6b): a model cannot dispatch it. Same parameter shape as `changeSign`. |
| "A specified sign" = `idea` is a statement id (`ST-…`, `PROP-…`); the words are that statement's sign words from the approved tables (`signWordsFor`). "A custom message" = `idea` is `idea-<n>` with any text up to `TEXT_MAX_LENGTH` | Plan 008 G1 and 1A. The realiser refuses a statement id whose `text` is not the approved table's words for it. |
| `familyLeave` of a sibling at a table packs the table up first (0.6 s), then the sibling leaves as before | One way off the stage. |
| Under reduced motion the finished set-up appears at once | As every family action. |
| The set-up is centred on the simulation frame, feet on the family's ground line | `slotsOver`'s ground; clamped to the stage. |

## Rejected

- **Author `table-unfold` / `perch` clips in Blender.** See the first row above.
- **Reuse `SignProp` on the table.** It is built around a pole in a fist and the sign clips.
- **A new presenter or tier.** The existing `sibling` presenter and `edit` tier say exactly what this is.
- **Make the table sign pickable in this plan.** The pick layer tracks `SignProp` boards. Recorded as a
  follow-up, not built; `changeMyMind` is recorded as `action-dispatched` with its idea, so the record
  already knows which idea is on the table.

## Units

- [x] **T0: the routine's first draft** (Opus 5.5, in the session). `table-routine.ts`, the routines
  section of `family-character.ts`, exports in `index.ts`. `npx tsc --noEmit` exits 0 in
  `packages/stage`. Never yet seen running: T1 starts by looking at it.
- [ ] **T1: the motion and look** (Fable 5.2). A test page `packages/stage/test-page/table.html` +
  `table.ts` (`?character=`, `?text=`, buttons to set up, pack, scrub `t`; exposes `window.__tableTest`).
  Look at every phase on all three characters, by screenshots at fixed `t`, and revise the routine until it
  reads well: the walk, the table appearing, unfolding, legs, the set-down, the cloth, the sign's carry and
  landing (the arm is short: use the telescope and a lean, or restage), the perch, the pack-up. Then
  `packages/stage/e2e/table.spec.ts`.
  **Done when** (each on chick, crocodile, rabbit, at 1280 x 800):
  - the phases begin at 0, 3.0, 5.5 s and the set-up is done at 7.0 s (stage time), within 0.05 s;
  - at the end the board's rectangle lies wholly right of the character's body rectangle (no overlap), and
    both lie inside the viewport;
  - the cloth's front is on screen, at least 40 px tall, and its texture holds red-dominant pixels (the
    words) on a near-white ground;
  - the sign's text is laid out at >= 14 px with `overflow` false for a 20-character and a 160-character text;
  - feet: at t = 3.0 s within 2 px of the spot's ground line;
  - `pack()` resolves true and leaves no object of the set-up in the scene; `cancel()` likewise at once;
  - under reduced motion the end state is reached on the first frame;
  - `npx vitest run` and `npx tsc --noEmit` in `packages/stage` pass, existing tests UNEDITED.
  Completion note `docs/completion/021-T1.md` with the screenshots looked at (under
  `docs/completion/021-shots/`).
- [ ] **T2: the action** (Opus 5.5). `changeMyMind` in `packages/contracts/src/actions.ts`
  (`Action`, `ACTION_TYPES`, `ACTION_SPECS`); realiser in `apps/activity/src/realisers/family.ts`;
  `FamilyOps.changeMyMind(sign, origin)` in `features/family.ts` calling `setUpTable`; the debug handle
  `window.__hazbot.family.changeMyMind(sibling, { statement } | { text })`, which dispatches the action
  through the page's dispatcher as source `script`; `FAMILY_ACTION_TYPES`; the inspector's family list;
  the script language and its regenerated `schema.json`; the claim-moves table; every other list a test
  says must name each action. `bodies()`/`boards()` report the table's rectangles so Hazbot stands clear.
  **Done when:**
  - `npx tsc --noEmit` exits 0 in all four packages; `npx vitest run` passes in `packages/contracts` and
    `apps/activity` with no existing assertion loosened;
  - tests show: refused with "this page has no family" without `family=`; refused from source `model`
    (`not-permitted`); refused when a statement id's text differs from the approved words; accepted and
    realised with a fake family; recorded as `action-dispatched` with presenter `sibling`;
  - a test lays out every approved statement's sign words (wildfire and flood tables) with
    `TABLE_SIGN_TEXT` at each sibling's measured cell px and finds `overflow` false;
  - a script `change-my-mind-demo` exists and an activity e2e runs it on wildfire with `family=1`:
    the action completes and the record holds it;
  - existing fixtures unchanged (`HAZBOT_WRITE_FIXTURES=1`, then `git diff --exit-code -- fixtures/`).
  Completion note `docs/completion/021-T2.md`.
- [ ] **T3: merge and verify** (orchestrator). Merge `change-my-mind-api` into `change-my-mind`; re-run
  T1's and T2's checks on the merged tree; add "How to demo the table" to `docs/sims/README.md`.
- [ ] **T4: an independent look** (Fable 5.2, fresh agent, given the code and the brief, not this
  session's opinions): watch the routine in the activity on wildfire and flood, list what reads badly,
  fix what is cheap, report the rest.

## Boundaries — do not

- Change `packages/stage/src/rig-contract.ts`, anything under `assets/`, or `docs/design/family/`.
- Change what any existing family action does, or loosen any existing test.
- Add a `gate` or `operate` action, or let a model put words on the table.
- Push, add a remote, deploy, or contact `concord-consortium` or any `concord.org` host.

**Bail out and report — do not decide:** an existing family e2e changes behaviour; the set-up cannot fit
a 1280 x 800 page with an approved statement at 14 px; anything would cost money beyond session usage.

An honest failure is a written reason with evidence in the unit's completion note, never a loosened metric.
