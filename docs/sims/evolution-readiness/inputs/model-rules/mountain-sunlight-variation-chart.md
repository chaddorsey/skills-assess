# Model rules — `mountain-sunlight-variation-chart` (no real page: was provisional a4p2, dropped by plan 028 RN; activity 4) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/mountain-sunlight-variation.coffee` (300 lines). Page: `interactives/mountain-sunlight-variation-chart.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-mountain.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- The same model file as mountain-sunlight-variation (`models/mountain-sunlight-variation.coffee`); only the page differs: the chart is always visible and there is no Show/Hide button (compare the two `.jade` pages).
- Everything under mountain-sunlight-variation applies: radios, light 6/6 to 10/2, 0.21 mutation, the same seven messages.

## What it cannot show (for claims)

- Same limits as mountain-sunlight-variation.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/mountain-sunlight-variation.coffee lines=11-12
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-mountain'
```

```coffee path=interactives/models/mountain-sunlight-variation.coffee lines=34-34
    plantSpecies.defs.CHANCE_OF_MUTATION = 0.21
```

```coffee path=interactives/models/mountain-sunlight-variation.coffee lines=37-56
    @interactive = new Interactive
      environment: env
      speedSlider: true
      addOrganismButtons: [
        {
          scatter: 8
          limit: 40
          species: plantSpecies
          imagePath: "images/agents/seedpack-6.png"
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

```coffee path=interactives/models/mountain-sunlight-variation.coffee lines=135-148
        if allExtinct || halfExtinct
          if successful && (allExtinct || willAnyoneSurvive)
            # case 2
            @showMessage "The plants went extinct. Why did the plants go\nextinct when the mountains changed quickly?"
            env.stop()
            extinctionCount++
          else if extinctionCount is 0
            # case 1, first time
            if allExtinct
              @showMessage "Your plants went extinct. Click reset and try again."
              env.stop()
              extinctionCount++
            else if willAnyoneSurvive
              @showMessage "Your plants went extinct on one side. Remember, the challenge is to have flowering plants\ngrowing on both sides of the mountains. Click reset and try again."
```

```coffee path=interactives/models/mountain-sunlight-variation.coffee lines=151-158
          else
            # case 1, next times
            if allExtinct
              @showMessage "Your plants went extinct again. The environment changed too quickly.\nWait a few seasons before you change the mountain height."
              env.stop()
              extinctionCount++
            else if willAnyoneSurvive
              @showMessage "Half your plants went extinct again. The environment changed too quickly.\nWait a few seasons before you change the mountain height."
```

```coffee path=interactives/models/mountain-sunlight-variation.coffee lines=168-179
            if @_atLeastTenPlantsHealthyOnBothSides()
              yearsSuccessful++
              if yearsSuccessful > 1
                successful = true
                if extinctionCount > 0
                  # case 1 success
                  @showMessage "Great job! The mountains grew slowly enough so that the plants could evolve.\nTake a Snapshot to help answer the question."
                  env.stop()
                  shownMessage = true
                else
                  # case 2 success
                  @showMessage "Congratulations! The mountains grew slowly and the plants had time to evolve.\n Take a Snapshot to help answer the question.\nThen click reset and try changing the environment quickly. What do you think will happen?"
```

