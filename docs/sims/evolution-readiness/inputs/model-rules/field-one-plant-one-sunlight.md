# Model rules — `field-one-plant-one-sunlight` (page a3p1, activity 3) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/field-one-plant-one-sunlight.coffee` (72 lines). Page: `interactives/field-one-plant-one-sunlight.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-mountain.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- One seed pack (`size` 5), limit 40; INFO tool; speed slider. Environment `sunlight-mountain`: uniform light 6, mountain barriers at the sides.
- A STEP handler throttles reproduction by population: above 500 plants offspring 0 to 1; above 400, 0 to 2; above 250, 0 to 3; otherwise 1 to 3.
- No messages and no graph.

## What it cannot show (for claims)

- Light is the same everywhere, so no place suits one plant better than another; the page shows spread, not selection.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/field-one-plant-one-sunlight.coffee lines=11-12
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-mountain'
```

```coffee path=interactives/models/field-one-plant-one-sunlight.coffee lines=20-38
    @interactive = new Interactive
      environment: env
      speedSlider: true
      addOrganismButtons: [
        {
          limit: 40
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

