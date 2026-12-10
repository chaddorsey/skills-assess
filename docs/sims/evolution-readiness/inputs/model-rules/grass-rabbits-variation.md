# Model rules — `grass-rabbits-variation` (page a7p2, activity 7) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/grass-rabbits-variation.coffee` (104 lines). Page: `interactives/grass-rabbits-variation.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots-clumping.coffee`, `interactives/species/varied-rabbits.coffee`, `interactives/environments/desert.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Three add buttons labelled A, B, C (grass of `roots` 1, 2, 3), no limit. Three immortal rabbits (sizes 1, 2, 3; `max offspring` 0) are added at load and reset, with a custom `chase()`.
- Desert environment; every cell has water 10. No messages and no chart.

## What it cannot show (for claims)

- The rabbits do not breed (`max offspring` 0), so rabbit varieties cannot change in number.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/grass-rabbits-variation.coffee lines=12-14
plantSpecies  = require 'species/fast-plants-roots'
rabbitSpecies = require 'species/varied-rabbits'
env           = require 'environments/desert'
```

```coffee path=interactives/models/grass-rabbits-variation.coffee lines=22-48
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/grass/smallgrass-2.png"
          traits: [
            new Trait {name: "roots", default: 1 }
          ]
        }
        {
          species: plantSpecies
          imagePath: "images/agents/grass/medgrass-2.png"
          traits: [
            new Trait {name: "roots", default: 2 }
          ]
        }
        {
          species: plantSpecies
          imagePath: "images/agents/grass/tallgrass-2.png"
          traits: [
            new Trait {name: "roots", default:3 }
          ]
        }
      ]
      toolButtons: []
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/grass-rabbits-variation.coffee lines=25-25
      addOrganismButtons: [
```

```coffee path=interactives/environments/desert.coffee lines=21-22
    trait = new Trait({name: 'roots', possibleValues: [agent.get('size')]})
    agent.set 'prey', [{name: 'fast plants', traits: [trait]}]
```

```coffee path=interactives/models/grass-rabbits-variation.coffee lines=70-70
    @_addAgent(@rabbitSpecies, [["size", 3], ["is immortal", true], ["age", 50], ["max offspring", 0], ["vision distance", 800], ["eating distance", 30], ["metabolism", 20]])
```
