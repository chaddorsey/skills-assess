# Model rules — `five-sunlight-three-plants-graph` (page a1p3, activity 1) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/five-sunlight-three-plants-graph.coffee` (140 lines). Page: `interactives/five-sunlight-three-plants-graph.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-flowerboxes.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Same three seed packs and boxes as five-sunlight-three-plants, plus a "Make graph" button and a bar chart of flowering plants by leaf size (sizes 1, 5 and 9 only).
- The chart redraws on each step only after "Make graph" is pressed, and only when a count changed.

## What it cannot show (for claims)

- The chart counts only leaf sizes 1, 5 and 9 (rows 0, 4, 8); other sizes cannot appear on it.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/five-sunlight-three-plants-graph.coffee lines=12-13
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-flowerboxes'
```

```coffee path=interactives/models/five-sunlight-three-plants-graph.coffee lines=17-49
    plantSpecies.defs.CAN_SEED = false

    @interactive = new Interactive
      environment: env
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_10.png"
          traits: [
            new Trait {name: "size", default: 1}
            new Trait {name: "root size", default: 5}
          ]
          limit: 20
        }
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_6.png"
          traits: [
            new Trait {name: "size", default: 5}
            new Trait {name: "root size", default: 5}
          ]
          limit: 20
        }
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_2.png"
          traits: [
            new Trait {name: "size", default: 9}
            new Trait {name: "root size", default: 5}
          ]
          limit: 20
        }
      ]
```

