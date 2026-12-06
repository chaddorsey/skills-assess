# The Lab water model in the curriculum (`lab`)

Written 2026-12-05 for plan 016, unit L0. **This note does not govern**; plan 016 does. Source: the saved public
sequence 678 (`docs/sims/flooding-model/inputs/concord-sequence-678.json`; its page table is in
`docs/sims/flooding-model/CURRICULUM.md`, rows A2P5 and A3P2), and B4 (`docs/analysis/flood-data/B4-lab-model.md`) for
how students used it. No student data was read for this note.

| Page id (`?sim=lab&page=`) | Sequence page | Embed (`ref_id`) | URL the curriculum embeds (not fetched) | Interactive the shell loads (`?interactive=`) |
|---|---|---|---|---|
| `a2p5` | Activity 2 "Here Comes the Flood", page 5 "Water Model" | `103720-MwInteractive`, 576 x 435 | `https://lab.concord.org/embeddable.html#interactives/water/water-table.json` | `water-table` |
| `a3p2` | Activity 3 "Permeability Problems", page 2 "That's how we flow" | `103723-MwInteractive`, 576 x 435 | `https://lab.concord.org/branch/no-fingerprint/embeddable.html#interactives/water/water-permeability.json` | `water-permeability` |

The page texts and questions are quoted in plan 016, "What the module does with the Lab water model". The two pages
use two different Lab framework builds (production root and `branch/no-fingerprint`); under option A neither is used
(`docs/sims/lab/INVENTORY.md` section 1). `apps/activity/src/sims/lab/adapter.test.ts` checks the page table above
against the saved sequence.
