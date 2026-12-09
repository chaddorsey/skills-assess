# Model rules — `super-model-foxes-open` (page a10p2, activity 10) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/super-model-foxes-open.coffee` (265 lines). Page: `interactives/super-model-foxes-open.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots.coffee`, `interactives/species/white-brown-rabbits.coffee`, `interactives/species/hawks.coffee`, `interactives/species/foxes.coffee`, `interactives/environments/open.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Add buttons for grass (limit 4000, scatter 400), rabbits (limit 700, scatter 70), hawks (limit 150, scatter 6) and foxes (limit 140, scatter 6), each with a remove button; INFO tool; four-series graph with a legend.
- An end message shows every 350 steps, on reset, and 20 steps after a species dies out unless the student removed it; it stops the model.
- Silent population-control rules adjust hawks, foxes and rabbits; grass below 60 spawns one or two per step.

## What it cannot show (for claims)

- As for super-model-no-foxes: hidden constants shape the outcome.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/super-model-foxes-open.coffee lines=13-17
plantSpecies  = require 'species/fast-plants-roots'
rabbitSpecies = require 'species/white-brown-rabbits'
hawkSpecies   = require 'species/hawks'
foxSpecies    = require 'species/foxes'
env           = require 'environments/open'
```

```coffee path=interactives/models/super-model-foxes-open.coffee lines=21-65
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/grass/tallgrass.png"
          traits: [
            new Trait {name: 'resource consumption rate', default: 2}
          ]
          limit: 4000
          scatter: 400
          showRemoveButton: true
        }
        {
          species: rabbitSpecies
          imagePath: "images/agents/rabbits/rabbit2.png"
          traits: [
            new Trait {name: "mating desire bonus", default: -20}
            new Trait {name: "hunger bonus", default: -10}
            new Trait {name: "age", default: 3}
            new Trait {name: "resource consumption rate", default: 10}
            new Trait {name: "min offspring", default: 3}
            new Trait {name: "max offspring", default: 10}
            new Trait {name: "metabolism", default: 1}
            new Trait {name: "chance of being seen", default: 0.17}
            new Trait {name: "mating distance", default: 250}
            new Trait {name: "vision distance", default: 500}
            new Trait {name: "color", default: "white"}
          ]
          limit: 700
          scatter: 70
          showRemoveButton: true
        }
        {
          species: hawkSpecies
          imagePath: "images/agents/hawks/hawk.png"
          traits: [
            new Trait {name: "min offspring", default: 2}
            new Trait {name: "max offspring", default: 4}
            new Trait {name: "mating distance", default: 140}
            new Trait {name: "eating distance", default:  50}
            new Trait {name: "vision distance", default: 350}
            new Trait {name: "metabolism", default: 6}
          ]
```

```coffee path=interactives/models/super-model-foxes-open.coffee lines=186-188
  _showEndMessage: ->
    popupText = "If you've been able to discover what happens in the model, you can continue on.\n\n"+
                     "If not, you can keep running the model, or reset it if you want to run a new model."
```

