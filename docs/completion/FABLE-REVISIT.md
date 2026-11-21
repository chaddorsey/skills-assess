# Built on Opus 5.5 — candidates for a Fable 5.2 revision pass

The owner decided on 2026-11-20 to finish the family-rig goal on Opus 5.5
rather than wait for the Fable limit, and to note what may need revising with
Fable later (governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, "Owner decision,
2026-11-20").

**How a revision pass works.** A character is two editable files —
`assets/family/<name>/spec.json` (shapes, proportions, colours, add-on parts,
`sign.clear`) and `assets/family/blender/clips_<name>.py` (its own clips). Revise
them, rebuild (deterministic Blender build), re-run `<name>-glb.test.ts`, the
F2 stage checks with `?character=<name>`, and `lineup.spec.ts`. Fixed and NOT
revisable this way: shared bones (`assets/family/skeleton.json`), required node
names, the 24 shared clips (byte-identical across characters). A library change
(`lib.py`, `build_character.py`, `clips_shared.py`) reaches every character and
requires rebuilding all of them.

**Already built on Fable 5.2 (not candidates):** F1 build library, mannequin and
shared clips; F3 chick GLB.

## Entries

Each unit built on Opus adds an entry: what was built, what the agent itself
judged weakest (with the render that shows it), any library change it made, and
what a Fable pass should look at first.

| Unit | Built by | Entry |
|---|---|---|
| F2 stage support | Opus 5.5 (as planned) | Runtime code, not avatar craft; listed only for completeness. |
| F4 crocodile | Opus 5.5 (owner decision; plan named Fable) | pending |
| F5 rabbit | Opus 5.5 (owner decision; plan named Fable) | See below. Commit `e80b53f`, merged; 863,000 bytes; tests re-run by orchestrator (stage 158 passed). |
| F6 line-up | Sonnet 5.5 (as planned) | Not avatar craft. |
| Orchestration after the pause | Opus 5.5 (owner decision) | Verification and merges; no revision needed. |

## Known defects carried from the Fable-built units (owner's call)

From amendment F3-d and F1-e/F1-f: chick brows about 1 px at 0.62 scale; chick
wings sink into its head in shared `celebrate` / `react-positive`; beak overlaps
the pictogram card's bottom centre; no right-arm point; modest telescope stroke.

## F5 rabbit — for a Fable revision pass

From `docs/completion/F5.md`, priority order (renders under
`assets/family/rabbit/renders/`). No library changes were made.

1. **Head proportions around the visor.** The lilac frame round Hazbot's visor
   is thin and the head is boxier and deeper than the sheet's. Renders
   `rabbit-three-quarter.png`, `rabbit-side.png`. Governed by the head shape and
   cheek-pod parts in `spec.json`.
2. **Sign held high over the ears.** `sign.clear_margin` 7 au puts the board
   well above the face to clear the ear tips; the sheet sweeps the ears away
   instead, which needs an ear clip not yet built. Renders `sheet-sign.jpg`,
   `rabbit-sign-hold-front.png`. `spec.json` `sign`.
3. **Ear shape and acting.** Ears narrower than drawn; `eager-idle` ear ticks
   subtle at stage size; no thinking or pictogram ear states. `sheet-rest.jpg`,
   `sheet-own-clips-1.jpg`. Ear parts in `spec.json`; `_eager_idle`, `PERK`,
   `PINNED`, `FOLD` in `clips_rabbit.py`.
4. **Legs and the hop.** Gentle leg fold, short foot, head pitches far forward
   in the `enter-hop` crouch. `frames/enter-hop-*.png`. Leg parts in
   `spec.json`; `LEG_AIR`, `HOP`, torso pitch in `clips_rabbit.py`.
5. **Raised fists sink into the head** in shared `celebrate` and
   `react-positive` (same as the chick, F3-d). `frames/celebrate-11.png`. Only
   head width can change it, which works against item 1.

Orchestrator's own look at `sheet-rest.jpg` and `sheet-sign.jpg`: reads at once
as a robot rabbit and as Hazbot's sibling (purple body, pink-lined ears, nose
light, teeth below the visor). Agree with items 1 and 2: the head reads as a box
with ears attached, and the high board leaves a long bare pole.
