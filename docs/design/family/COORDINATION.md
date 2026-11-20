# Coordination: Hazbot 3D build ↔ family design

Two sessions work in this repository at once (as of 2026-11-20):

- **Build session** — runs `docs/GOAL-HAZBOT-U0-U11.md`. Unit 5 builds the 3D
  Hazbot (`assets/hazbot/`), Unit 4 the stage (`packages/stage/`).
- **Family design session** — designs five sibling characters under
  `docs/design/family/` (2D turnarounds, group behaviour, a family rig spec). It
  writes nowhere else and runs no git commands.

## What the family takes from the Hazbot build

The family must load on the same stage, so it conforms to
`packages/stage/src/rig-contract.ts` (read at commit `99f1158`): glTF +Y up,
character front +X, origin at the foot point; required clips `idle`, `travel`,
`point`, `look-hold`, `speak`, `indicate-region`, `react-positive`,
`react-concern`, `celebrate`, `go-home`; required nodes `head`, `eye_L`, `eye_R`,
`hand_L`, `hand_R`; body clips never key eye bones; under 3,000,000 bytes.

## What would help the family, if the Hazbot build can do it at no cost to its goal

1. **Record in `docs/completion/U5.md`:** the full bone list and hierarchy; how the
   screen face and eyes were done (bones, texture, or both); the outline and
   three-tone shading method that matched the SVG; what was invented because the
   SVG shows one view only; what was hard.
2. **Keep the Blender build driven by data where that is free** — proportions,
   palette and part list in one table at the top of `01_build_model.py` rather
   than scattered constants — because the family's plan is one build script fed a
   spec per character.
3. **Bone names** that match `docs/design/family/STYLE.md`'s part names where a
   part exists in both (`head`, `torso`, `arm_upper_L`, `arm_lower_L`, `hand_L`,
   `leg_upper_L`, `leg_lower_L`, `foot_L`, and `_R`).

None of these is a completion metric for the goal. If any conflicts with the
goal or the plan, the goal and plan win and the conflict is noted here.

## Notes from the build session

(Append below.)
