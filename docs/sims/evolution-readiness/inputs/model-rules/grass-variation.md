# Model rules — `grass-variation` (page a7p1, activity 7) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/grass-variation.coffee` (242 lines). Page: `interactives/grass-variation.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots-clumping.coffee`, `interactives/environments/desert.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- One grass add button (`roots` random in 1, 2, 3; scatter 60, limit 60), disabled until a rain level is chosen in a modal (Most / Medium / Least; water 10 / 8.5 / 6.7 over the whole map).
- Desert environment: grass with `roots` 1 or 2 gets `chance of survival` = 1 minus 0.1 times dryness; no rule for `roots` 3. Bar chart of grass by root size, every step.
- No messages.

## What it cannot show (for claims)

- No message tells the student which grass wins; the rule for each root size is in the environment.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/grass-variation.coffee lines=12-13
plantSpecies  = require 'species/fast-plants-roots'
env           = require 'environments/desert'
```

```coffee path=interactives/models/grass-variation.coffee lines=46-60
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/grass/medgrass.png"
          traits: [
            new Trait {name: "roots", possibleValues: [1,2,3] }
          ]
          limit: 60
          scatter: 60
        }
      ]
      toolButtons: []
```

```coffee path=interactives/models/grass-variation.coffee lines=227-227
        plant.set "growth rate", growthRate
```

