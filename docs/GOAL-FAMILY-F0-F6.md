# GOAL — F0 → F1 → (F2·F3) → (F4·F5) → F6

**Goal:** three of Hazbot's sibling robots — chick, crocodile, rabbit — exist as rigged 3D characters on Hazbot's own skeleton and stand beside Hazbot on the stage, each holding a sign at its side.

**Repo:** `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`, no remote. **Venue:** this machine; Blender at `/opt/homebrew/bin/blender`. **Preconditions:** `assets/hazbot/hazbot.glb` exists and `packages/stage/src/hazbot-glb.test.ts` passes.

**Read before starting:** `docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, section "Start here". The plan governs; where the two differ, the plan wins.

**Discipline**
- Fable 5.2 orchestrates only: each unit goes to one subagent on the model the plan names (never stronger). Parenthesised units run in parallel, one worktree each.
- A subagent's report is a claim: run each unit's tests yourself before ticking its box.
- Each unit writes `docs/completion/F<n>.md`: what was built, test output, failures, every render looked at.
- Where Hazbot and the family differ, the family changes. Hazbot's face, proportions and look do not.
- Stage commits by path.

**Completion metrics**
- **F0** `assets/family/skeleton.json` exists; every bone in it matches the rebuilt `hazbot.glb` within 1e-5. Nodes `tele_L`, `tele_R`, `grip_L`, `grip_R` exist in `hazbot.glb`. `hazbot-glb.test.ts` passes UNEDITED. Front, side and back renders differ from `assets/hazbot/renders-before/` by ≤2 per channel at every pixel.
- **F1** `family-mannequin.test.ts` passes: `checkRig` clean; exactly the 25 shared clips the plan lists; shared bones within 1e-5 of `skeleton.json`; only `thrust-sign` keys `tele_*`; identical bytes on two builds; under 600,000 bytes.
- **F2** `family.spec.ts` passes: grip within 1 px of its socket over 60 frames; board and visor rectangles never intersect in `sign-hold`; `thrust` lifts the board top ≥40 px and returns within 2 px; a 3×1 board is 3× a 1×1 within 2 px; `showCard` zeroes the face nodes' scale and `hideCard` restores them.
- **F3** `chick-glb.test.ts` passes: family contract clean; shared clips byte-identical to the mannequin's; clips `eager-idle`, `enter-drop`, `egg-wobble`, `hatch`; nodes `jaw`, `tuft`, `eggshell_cap`, `eggshell_lower`; under 1,300,000 bytes.
- **F4** crocodile test passes: nodes `jaw`, `tail_1`..`tail_5`; clips `enter-slide`, `prone-to-stand`, `tail-thump`, `jaw-clack`; under 1,300,000 bytes.
- **F5** rabbit test passes: nodes `ear_L_1`, `ear_L_2`, `ear_R_1`, `ear_R_2`; clips `enter-hop`, `hop-back`, `ears-perk`, `ears-pinned`, `ears-fold`; under 1,300,000 bytes.
- **F4·F5** shared clips byte-identical across mannequin, chick, crocodile, rabbit.
- **F6** `lineup.spec.ts` passes: four characters load; the four GLBs total under 4,500,000 bytes; no two boards intersect; no board intersects a visor; all feet within 2 px of the ground line; `docs/completion/F6-lineup.png` written.
- **All** no browser test makes a request outside localhost and Google Fonts. Likeness to the 2D sheets is not a metric.

**Boundaries — do not**
- Change Hazbot's face, proportions, palette or look, or the lists in `rig-contract.ts`.
- Build the hedgehog, the elephant or the mole. Build a group conductor or the scramble.
- Push, add a remote, deploy, or contact `concord-consortium` or any `concord.org` host.
- Write under `docs/design/family/`.

**Bail out and report — do not decide**
- F0: any render pixel differs by more than 2, or two renders of the UNCHANGED Hazbot already do. Restore the old files first.
- A metric can only be met by changing Hazbot or the metric.
- Anything would cost money.
- A character cannot be built without redesigning it.

Anything else that fails: diagnose it in the unit's completion note and continue with units that do not depend on it. An honest failure is a written reason with evidence, never a loosened metric.
