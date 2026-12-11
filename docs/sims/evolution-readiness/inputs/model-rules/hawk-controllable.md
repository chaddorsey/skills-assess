# Model rules — `hawk-controllable` (page a9p4, activity 9) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/hawk-controllable.coffee` (215 lines). Page: `interactives/hawk-controllable.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots.coffee`, `interactives/species/white-brown-rabbits.coffee`, `interactives/species/hawks.coffee`, `interactives/species/plus-one.coffee`, `interactives/environments/snow.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus the five-patch series (`0001-no-own-logging.patch` removes the model's own logging; `0005-hawk-timers-by-step.patch`, plan 025 RP2, makes this model's two timers counts of model steps: the wings return to 0 four steps after a strike, a "+1" dies 18 steps after it was created).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- No add buttons; the hawk follows the mouse and a click tries to eat the nearest rabbit. "Rabbits caught: N"; graph of white and brown rabbits.
- A brown rabbit is always caught; a white one is caught only if `ExtMath.flip() is 1` (a coin flip, 50%). A catch shows "+1".
- At 20 s or when no rabbits remain the model stops; zero catches gives one message, otherwise a two-part message with the white and brown counts.
- Population top-ups each step: below 15 rabbits, with probability 0.4 one white and one brown are added; below 200 plants, 1 to 10 are added.

## What it cannot show (for claims)

- The catch rule is a coin flip, not something drawn: seeing is not modelled on this page. Rabbits are silently topped up.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/hawk-controllable.coffee lines=13-17
plantSpecies  = require 'species/fast-plants-roots'
rabbitSpecies = require 'species/white-brown-rabbits'
hawkSpecies   = require 'species/hawks'
plusOne       = require 'species/plus-one'
env           = require 'environments/snow'
```

```coffee path=interactives/models/hawk-controllable.coffee lines=54-58
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: []
      toolButtons: []
```

```coffee path=interactives/models/hawk-controllable.coffee lines=114-114
      if (whiteRabbits + brownRabbits) < 15 && Math.random() < 0.4
```

```coffee path=interactives/models/hawk-controllable.coffee lines=181-181
        if color is 'brown' or ExtMath.flip() is 1
```

```coffee path=interactives/models/hawk-controllable.coffee lines=197-205
    Events.addEventListener Environment.EVENTS.STEP, =>
      t = Math.floor(@env.date * Environment.DEFAULT_RUN_LOOP_DELAY / 1000) # this will calculate seconds at default speed
      if t >= 20 or @_numRabbits() is 0
        @env.stop()
        if @numEaten is 0
          @showMessage "Oh no, you didn't catch any rabbits!<br/>Press Reset to try again, and be sure to click on the rabbits to eat them."
        else
          @showMessage "Good job! You caught #{@numEaten} rabbits!<br/>You caught #{@whiteEaten} white rabbits and #{@brownEaten} brown rabbits.", =>
            @showMessage "Take a picture of the graph. Then continue on."
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/hawk-controllable.coffee lines=181-181
        if color is 'brown' or ExtMath.flip() is 1
```
