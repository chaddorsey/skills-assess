# Model rules — `dam-plants-rabbits` (page a8p1, activity 8) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/dam-plants-rabbits.coffee` (416 lines). Page: `interactives/dam-plants-rabbits.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots.coffee`, `interactives/species/varied-rabbits.coffee`, `interactives/environments/dam.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Grass add button (`population size modifier` 0.0, `roots` random 1 to 3; scatter 140, limit 140); rabbit button (`size` from the varied-rabbits species; scatter 40, limit 40); INFO tool.
- "Build Dam" sets the clock to the start of a ten-second year; time does not pass until it is pressed. Each year the background and the water below the dam change (water falls from 10 over ten years). Highlight radios (None / Big / Medium / Small rabbits) set `glow`.
- Two bar charts (top and bottom half of the field): rabbits per size and plants per root size. No messages.

## What it cannot show (for claims)

- Plants are shown as floor(count times 1.5) in the charts. Rules tie `chance of survival` and growth rate to `water` and `roots` (environment `dam`).

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/dam-plants-rabbits.coffee lines=13-15
plantSpecies  = require 'species/fast-plants-roots'
rabbitSpecies = require 'species/varied-rabbits'
env           = require 'environments/dam'
```

```coffee path=interactives/models/dam-plants-rabbits.coffee lines=22-50
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/grass/medgrass.png"
          traits: [
            new Trait {name: "population size modifier", default: 0.0, float: true}
            new Trait {name: "roots", possibleValues: [1,2,3] }
          ]
          limit: 140
          scatter: 140
        }
        {
          species: rabbitSpecies
          imagePath: "images/agents/rabbits/smallbunny.png"
          traits: [
            new Trait {name: "age", possibleValues: [3,50,100]}
          ]
          limit: 40
          scatter: 40
        }
      ]
      toolButtons: [
        {
          type: ToolButton.INFO_TOOL
        }
      ]
```

