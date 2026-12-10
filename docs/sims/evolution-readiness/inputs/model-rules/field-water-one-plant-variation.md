# Model rules — `field-water-one-plant-variation` (page a5p2, activity 5) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/field-water-one-plant-variation.coffee` (120 lines). Page: `interactives/field-water-one-plant-variation.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/water-field.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- One seed pack (`size` 5, `root size` 1), limit 20; INFO tool; speed slider. `CHANCE_OF_MUTATION` 0.3; `size` not mutatable.
- Field with water by column (`water-field`); health depends on root size against water; seasons.
- A "Money remaining: $20" box in the page (`field-water-one-plant-variation.jade`), $1 per planted seed (not for bred ones); bar chart of flowering plants by `root size`, summer only. No messages.

## What it cannot show (for claims)

- The money box is page markup and a counter; nothing quoted here ties it to the seed-pack limit (20).

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/field-water-one-plant-variation.coffee lines=12-13
plantSpecies = require 'species/varied-plants'
env          = require 'environments/water-field'
```

```coffee path=interactives/models/field-water-one-plant-variation.coffee lines=17-17
    plantSpecies.defs.CHANCE_OF_MUTATION = 0.3
```

```coffee path=interactives/models/field-water-one-plant-variation.coffee lines=20-38
    @interactive = new Interactive
      environment: env
      speedSlider: true
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_6.png"
          traits: [
            new Trait {name: "size", default: 5}
            new Trait {name: "root size", default: 1}
          ]
          limit: 20
        }
      ]
      toolButtons: [
        {
          type: ToolButton.INFO_TOOL
        }
      ]
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/field-water-one-plant-variation.coffee lines=17-17
    plantSpecies.defs.CHANCE_OF_MUTATION = 0.3
```

```coffee path=interactives/environments/water-field.coffee lines=24-26
    size     = agent.get 'root size'
    water    = agent.get 'water'
    diff = Math.abs(size - (water*10))
```
