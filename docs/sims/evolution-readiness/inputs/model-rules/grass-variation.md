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

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/grass-variation.coffee lines=81-84
    waterLevels =
      Most: 10
      Medium: 8.5
      Least: 6.7
```

```coffee path=interactives/environments/desert.coffee lines=27-34
    return agent instanceof FastPlant && agent.get('roots') is 1
  action: (agent)->
    water = agent.get('water')/10.0           # 0-1       1 is wettest
    distFrom90 = Math.max(0.9-water, 0.0)     # 0-0.9     0 is wettest
    dryness = Math.min(1.0, distFrom90/0.4)   # 0-1       0 is wettest, 1 happens at water 0.4

    # chance of survival is 1.0 at water > 0.9, 0.8 at water < 0.5, and decreases linearly between
    agent.set 'chance of survival', (1 - (dryness * 0.1))
```

```coffee path=interactives/environments/desert.coffee lines=41-49
    return agent instanceof FastPlant && agent.get('roots') is 2
  action: (agent)->
    water = agent.get('water')/10
    distFrom70 = Math.max(0.7-water, 0.0)
    dryness = Math.min(1.0, distFrom70/0.4)

    # chance of survival is 1.0 at water > 0.7, 0.8 at water < 0.3, and decreases linearly between
    agent.set 'chance of survival', (1 - (dryness * 0.1))
    # growth rate is 0.04 at water > 0.7, 0 at water < 0.3, and decreases linearly between
```

```coffee path=interactives/models/grass-variation.coffee lines=54-54
            new Trait {name: "roots", possibleValues: [1,2,3] }
```
