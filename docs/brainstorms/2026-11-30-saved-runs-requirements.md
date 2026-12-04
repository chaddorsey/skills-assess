---
date: 2026-11-30
topic: saved-runs
---

# Saved runs: save, recall, replay, and use as evidence

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`. Product decisions here were made
by the owner, Chad Dorsey, in a brainstorm session on 2026-11-30, by choosing among stated
options; the options not chosen are recorded under "Alternatives rejected". Items marked
**(assumed)** were set by the session without being asked and are the owner's to overturn.

**Status (2026-12-04):** built for wildfire by
`docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md`, units V0 to V9, on branch
`saved-runs` (not yet merged to `main`). Slice 1 (save, recall, attach as evidence) is
proved by `apps/activity/e2e/m4a.spec.ts` and `docs/completion/M4a.md`; slice 2 (seeded runs
and exact replay) by `apps/activity/e2e/m4b.spec.ts` and `docs/completion/M4b.md`. Flood and
Connected Bio are not built. The words the replay viewer shows are drafts the owner has not
reviewed (`docs/completion/V8.md`, "Words for the owner to review").

This document says **what** is built. It does not govern how. The mechanics were ruled
before it and are not reopened here:

- `docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md`, amendments 61–67: saved runs
  are in scope; notebook, storyboard and teacher view are not (63). Wildfire replay is exact,
  from seed, timed inputs and a recorded step for every tick, with the live simulation's
  timing unchanged (64, 67). Patches are allowed when named in a plan (62). Rings and
  highlights stay our own code (66).
- `docs/research/saved-runs/history-systems-and-capabilities.md`: what Concord's history
  systems do, what each simulation can reproduce, and why a replay must never be recorded as
  new student activity.
- `docs/sims/<key>/INVENTORY.md` for flood and Connected Bio; root `INVENTORY.md` for wildfire.

## Problem Frame

A student using Hazbot's page runs a simulation many times and states what they think in the
thinking box ("Right now, I think … because …"). Today a run is gone from the student's view
as soon as they restart, and nothing connects a run to the idea it bears on. The engine
exists to know how much help each piece of evidence had; it cannot yet know which run the
student believes supports their idea. The engine requirements
(`docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md` §9, and §8 "the boxes hold
multimodal evidence") asked for runs, and points within runs, that can be saved, replayed,
kept and used as evidence for an argument.

Every run is already in the evidence record, and wildfire already sends each run's full end
state to our page (the research note, "Key finding"). So saving adds no data that would
otherwise be lost. What it adds is the student's **choice** that a run matters, and the
assertion of how it bears on their idea. That choice is the product.

## Requirements

**Saving**
- R1. Saving is an explicit act by the student, through a control on our page (not inside
  the simulation). Runs are not saved automatically.
- R2. The student can save only what is on screen: while a run is playing, paused or just
  finished, they can save the whole run; while it is paused they can instead save that
  moment in it.
- R3. **Amended 2026-11-30 (plan 005 amendment 74).** A finished run that was not saved can
  still be saved until the student starts the next run; after that it is gone from their
  view. It remains in the evidence record for the engine, as today. Originally: "once they
  restart or change the setup". Changed because Hazbot's own prompts send the student to
  Setup after a run, and Setup is reachable only through Restart.
- R4. A whole run saved before it finishes completes its saved form when the run ends. If
  the run is abandoned, the saved item says it was stopped early.
- R5. The student can remove a saved item. **(assumed)** Removal is recorded as a new event;
  nothing is deleted from the record.
- R6. Hazbot and the page never save, remove, attach or detach on the student's behalf.

**Recalling**
- R7. Saved items are shown together on our page, near the thinking box. **(assumed)**
- R8. A saved item opens as a card: a picture of the simulation at the end of the run or at
  the saved moment, the setup, the outcome, the graph line (up to the saved moment for a
  moment), and the page it came from. The card is precise enough about the setup for the
  student to set it up again by hand.
- R9. Saved items last for the whole activity, are visible on every page of it, and survive
  reloads. The inspector's "Start over" clears them with everything else.
- R10. A saved item never goes back into the live simulation. There is no "continue from
  here" and no "use this setup". The live simulation changes only by the student's hands.

**Replaying**
- R11. Where the simulation can reproduce a run, the card has a Replay control. Replay opens
  a viewer over the page with play, pause and a scrubber. The live simulation underneath is
  not touched and keeps its state.
- R12. A replay of a saved moment starts at that moment; a replay of a whole run starts at
  the beginning. **(assumed)**
- R13. Each saved run states whether it reproduces exactly. Where it does not, replay is
  either not offered or is labelled as not exact, with the reason kept.
- R14. Nothing that happens inside a replay counts as a new run or as student activity in
  the simulation. That the student started, stopped or scrubbed a replay is itself recorded.
- R14a. **Added 2026-11-30 (plan 005 amendment 75).** Replay can be opened only when the
  live run is not running. While the viewer is open the engine neither starts nor advances
  a prompt, and that time does not count toward any wait.

**Using as evidence**
- R15. The student can attach a saved item to their current idea in the thinking box and
  must say whether it **supports** the idea or **goes against** it. No free text is required.
- R15a. (Owner, 2026-11-30, while plan 005 was being written; plan 005 amendment 72.) The
  thinking box already had a slot, "the run that shows it", citing any completed run with
  no saving and no stance. Saved-item attachments **replace** that slot. The student saves
  runs into a place they can browse later, and when they want to, calls up the list of
  saved items from an idea and selects **one or more** to attach to it. A run must be
  saved before it can be cited. This document was written before that slot was noticed;
  R15–R18 are to be read with this. Also (plan 005 amendment 73): attaching has **no
  effect on the engine for now**. It is recorded as its own entry tied to the idea, not as
  a new version of the thinking box, because the engine treats every new version as the
  student revising their idea.
- R16. The student can detach an item or change its stance. **(assumed)** Each change is
  recorded; earlier states are kept.
- R17. **Amended 2026-11-30 (plan 005 amendment 76).** When the student changes the wording
  of an idea that has attachments, the box asks whether to keep them with the changed idea
  or leave them with the earlier wording. Originally **(assumed)**: they always stayed with
  the earlier wording. Changed because the box saves when focus leaves it, so a typo fix
  would have detached everything silently.
- R18. One saved item may be attached to more than one idea over time, with a different
  stance each time. **(assumed)**

**Record and engine**
- R19. Every save, removal, attachment, detachment, stance change and replay action is in
  the evidence record with who did it and the assistance it was done under, like every other
  student-authored entry.
- R20. The engine derives facts from them and the inspector shows those facts. At minimum:
  whether the current idea has attached evidence for it and against it; whether an attached
  run bears on the variable the idea is about; which saved items were never attached. No
  score or count-as-quality is derived (engine requirements §7, rule 1).
- R21. The first slice adds no policy rows, no prompts and no Hazbot behaviour that reacts
  to saves or attachments.
- R22. A saved run is identified by something stable across reloads and re-derivation, not
  by its ordinal position among runs.

**Across simulations**
- R23. One rule everywhere: the student saves what is on screen, and attaching works the
  same. What differs by simulation is whether the item is a run or a moment and whether
  replay exists.
- R24. Wildfire and flood: runs and moments; replay offered (exact for both once the wildfire
  patches of amendments 64 and 67 exist; flood is already deterministic on its default path).
- R25. Connected Bio: moments only, never replay. The saved moment holds the simulation's
  full state, with the key elements kept as distinct, named parts of it rather than buried in
  one blob: the space, the selected organism, the protein or chromosome being inspected, the
  breeding pair and its litters, the environment and hawks setting, and the population chart
  so far. (Owner, 2026-11-30: "state should be fully saved with key elements (e.g., selected
  organism, protein, etc.) distinguished".) The card shows those elements.
- R26. Full state is saved for all three simulations where it is available, so that a later
  ruling could add restore (R10) without migrating saved items.

**Privacy and storage**
- R27. Saved items stay on the student's browser. Nothing is sent anywhere. They leave only
  through the inspector's existing manual export.
- R28. This feature adds no new place for the student to type.

## Slices

1. **Wildfire save and attach.** R1–R10, R15–R22, R27–R28 on wildfire, with no upstream
   patch. No replay yet: cards only.
2. **Exact wildfire replay.** R11–R14 on wildfire, using the patches of amendments 64 and 67.
3. **Flood**, with replay, after the shared simulation adapter exists (generalisation plan,
   not yet written; `docs/research/generalisation/coupling-audit.md`).
4. **Connected Bio moments** (R25), after Hazbot is attached to Connected Bio at all.

## Success Criteria

- On the wildfire drought page, a student can run, save the run, restart, run again, pause,
  save that moment, and see both items as cards after a reload and on another page.
- A student can attach one item as "supports" and another as "goes against" the same idea,
  and the inspector shows both facts, each with the assistance it was made under.
- An exported record, loaded back through the inspector, reproduces the same saved items,
  attachments and facts. (Plan 005, K14: "loaded back" means the inspector's read-only
  loaded view shows them; it does not restore them into a live profile.)
- Opening a card, and (slice 2) playing a replay, adds no run and no simulation event
  attributed to the student; the count of runs in the inspector is unchanged by it.
- Slice 2: a replayed wildfire run ends in the same end state as the saved one, checked
  byte for byte, on the same browser.
- No saved item, picture or attachment causes a network request off the machine.

## Scope Boundaries

- No notebook, storyboard, teacher view, sharing or report (amendment 63).
- No annotation or drawing on a saved picture; no free-text caption on a saved item.
- No comparison view of two saved runs side by side. Two cards can be opened one after the
  other; a designed comparison is a later brainstorm.
- No restore into the live simulation (R10).
- No Hazbot or page behaviour triggered by saves or attachments in these slices (R21).
- No saved runs shared across different activities or simulations.
- No replay for Connected Bio.

## Key Decisions

- **Primary purpose is evidence for a claim**, not a history or a comparison tool. It is
  what gives the engine something new: the student's own statement of which run bears on
  their idea, and how.
- **Explicit save, not keep-everything.** The owner chose this over the session's
  recommendation. Saving is itself a signal of what the student thinks matters; the cost,
  accepted, is that a run the student did not save cannot be recalled by them.
- **Stance is required and binary** (supports / goes against). Counter-evidence is as useful
  to the engine as support, and no typing is needed.
- **Card first, replay on demand.** Opening a card is cheap; replay pays the simulation's
  load time only when asked for.
- **Replay is separate from the live simulation**, so the record never confuses a replay
  with a run (research note §3.4).
- **Record and facts now, behaviour later.** Every policy row needs a cited source, and no
  student has yet seen the existing ones (`docs/HANDOFF-2026-11-29.md` §8, item 1).

## Alternatives rejected

| Decision | Rejected | Why |
|---|---|---|
| Purpose | Comparing runs; Hazbot pointing back at runs; plain review history | Each can follow; none gives the engine the student's claim-to-run link |
| Saving act | Keep all runs and attach some; keep all, star, attach | Owner's choice: saving should be deliberate |
| Save moment | Whole run only; any recent run after the fact | "A run, or a point within a run" is the stated aspiration; saving later weakens the signal |
| Recall view | Always a replay viewer; beside the live simulation; taking over the live simulation | Load time on every open; layout already contested by Hazbot, panels and the card; taking over displaces the student's setup and mixes replay with activity |
| Attach meaning | Supports only; stance plus a written sentence; no stance | A surprising run needs a place; typed text raises the owed privacy item; no stance tells the engine little |
| Engine use | Record only; also prompt for evidence when an idea has none | Facts are cheap and needed by the inspector; a prompt would spend an untested, tight budget (6 per page) |
| Connected Bio | Define a "population run" from Reset to Reset; leave Connected Bio out | Owner chose moments only, with full state and named key elements |
| Lifetime | Per page only; across activities | Evidence should carry between pages; cross-activity needs a notion of "same student" that does not exist |
| Restore | Restore where the simulation allows; show setup to copy as a separate feature | The page does not operate the simulation (handoff §6). The card already shows the setup (R8) |
| First slice | Wildfire with replay together; flood first | Replay's engine patch would gate everything; flood has no engine or thinking box yet |

## Dependencies / Assumptions

- The thinking box (`apps/activity/src/features/thinking.ts`) keeps every version of the
  student's idea. R17 depends on that.
- Slice 1 assumes a picture of the simulation at a moment can be taken from our page without
  an upstream patch. Not verified.
- Slices 3 and 4 depend on the generalisation plan.
- The two privacy items owed before any sharing (handoff §8, item 6) are untouched by this
  work because nothing is shared and no text field is added.

## Outstanding Questions

### Resolve Before Planning
- None. The **(assumed)** items R5, R7, R12, R16, R18 stand unless the owner changes them.
  R17 was changed by the owner (see R17).

### Deferred to Planning
- [Affects R8][Technical] How the picture for a card is captured mid-run and at the end, and
  whether wildfire's own end-state message is enough to draw it.
- [Affects R2, R4][Technical] How a paused moment is identified so that replay (slice 2) can
  start there.
- [Affects R9, R27][Technical] How much browser storage saved items need, and what happens
  at the limit.
- [Affects R13][Needs research] The size of the per-tick record for a wildfire run
  (amendment 67 notes it is unmeasured), and whether exactness holds across browsers.
- [Affects R20][Technical] The exact fact definitions, in particular "bears on the variable
  the idea is about", using the existing facts for setup and comparison.
- [Affects R7][Design] Where the saved items sit at each viewport size, measured against the
  real simulation (handoff §10: layout is measured, never hard-coded).
- [Affects R24][Technical] Flood's run-lifecycle differences (an end event with no run; a
  start after a natural end that never closes; no simulation time on mid-run levee changes),
  listed in `docs/sims/flooding-model/INVENTORY.md` §3.
- [Affects R25][Technical] Connected Bio's own saved state omits the population model and
  organism substance levels (`docs/sims/connected-bio-spaces/INVENTORY.md`); what must be
  captured beyond it to meet "fully saved".

## Next Steps

Planned: `docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md` covers slices 1 and 2.
This document said slice 1 "does not wait for the adapter". That is superseded: plan 005
starts after plan 004's flood milestone, because the two plans edit the same files (plan
005, "Sequencing against plan 004"). Where this document and plan 005 differ, plan 005 wins.
