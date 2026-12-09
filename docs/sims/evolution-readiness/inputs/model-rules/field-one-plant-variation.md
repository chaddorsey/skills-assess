# Model rules — `field-one-plant-variation` (page a3p2, activity 3) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/field-one-plant-variation.coffee` (107 lines). Page: `interactives/field-one-plant-variation.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-field.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- One seed pack (`size` 5, `root size` 5), no limit; INFO tool; speed slider. `CHANCE_OF_MUTATION` is 0.3; `root size` is not mutatable.
- Field with light 1 to 10 down the rows (`sunlight-field`); seasons; bar chart of flowering plants by leaf size 1 to 10, summer only.
- No messages.

## What it cannot show (for claims)

- Mutation is a fixed constant (0.3); a student cannot change it.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/field-one-plant-variation.coffee lines=12-13
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-field'
```

```coffee path=interactives/models/field-one-plant-variation.coffee lines=17-17
    plantSpecies.defs.CHANCE_OF_MUTATION = 0.3
```

```coffee path=interactives/models/field-one-plant-variation.coffee lines=20-37
    @interactive = new Interactive
      environment: env
      speedSlider: true
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_6.png"
          traits: [
            new Trait {name: "size", default: 5}
            new Trait {name: "root size", default: 5}
          ]
        }
      ]
      toolButtons: [
        {
          type: ToolButton.INFO_TOOL
        }
      ]
```

