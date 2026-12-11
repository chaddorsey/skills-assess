# Model rules — `dam-plants-rabbits-reverse` (page a8p2, activity 8) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/dam-plants-rabbits-reverse.coffee` (428 lines). Page: `interactives/dam-plants-rabbits-reverse.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots.coffee`, `interactives/species/varied-rabbits.coffee`, `interactives/environments/dam.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Like dam-plants-rabbits but with no add buttons (the dam is already built) and a "Remove the Dam" button; the water below rises over ten years (backgrounds `dam-rv-year{n}.png`).
- Same highlight radios, year counter and two charts. No messages.

## What it cannot show (for claims)

- Starts populated by the model (`setup`), not by the student; adds are not offered.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/dam-plants-rabbits-reverse.coffee lines=13-15
plantSpecies  = require 'species/fast-plants-roots'
rabbitSpecies = require 'species/varied-rabbits'
env           = require 'environments/dam'
```

```coffee path=interactives/models/dam-plants-rabbits-reverse.coffee lines=22-30
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: []
      toolButtons: [
        {
          type: ToolButton.INFO_TOOL
        }
      ]
```

```coffee path=interactives/models/dam-plants-rabbits-reverse.coffee lines=65-65
    newPlant.set("growth rate", 0.04)
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/dam-plants-rabbits-reverse.coffee lines=195-195
        @env.setBarriers []
```

```coffee path=interactives/models/dam-plants-rabbits-reverse.coffee lines=233-233
      waterLevel = Math.min(10, year)
```

```coffee path=interactives/species/fast-plants-roots.coffee lines=17-17
      new Trait {name: "max offspring distance", default: 200 }
```
