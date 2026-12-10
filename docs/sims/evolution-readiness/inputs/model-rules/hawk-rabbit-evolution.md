# Model rules — `hawk-rabbit-evolution` (page a9p2, activity 9) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/hawk-rabbit-evolution.coffee` (271 lines). Page: `interactives/hawk-rabbit-evolution.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots.coffee`, `interactives/species/white-brown-rabbits.coffee`, `interactives/species/hawks.coffee`, `interactives/environments/snow.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Grass (scatter 45, limit 180), rabbit (scatter 30, limit 30) and hawk (scatter 2, limit 2) add buttons; INFO tool; speed slider; graph of white and brown rabbits.
- Every 10 s (t = 10 to 90) `brownness` rises by 0.1 and the snow background changes; reset restores snow. A rabbit's `chance of being seen` is 0.6 minus brownness times 0.6 for brown and brownness times 0.6 for white.
- After t over 99 the model stops with "All the snow is gone". Three further messages cover all rabbits, all animals, or all hawks dying.
- Silent tuning each step: below 9 rabbits, four are added; below 2 hawks, a hawk is added; plant growth rate is set by plant count.

## What it cannot show (for claims)

- Rabbits and hawks are silently topped up; the colours of added rabbits are partly "faked" by the script (see the quoted lines), so counts are not pure heredity.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=13-16
plantSpecies  = require 'species/fast-plants-roots'
rabbitSpecies = require 'species/white-brown-rabbits'
hawkSpecies   = require 'species/hawks'
env           = require 'environments/snow'
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=21-58
    @interactive = new Interactive
      environment: env
      speedSlider: true
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/grass/tallgrass.png"
          traits: [          ]
          limit: 180
          scatter: 45
        }
        {
          species: rabbitSpecies
          imagePath: "images/agents/rabbits/rabbit2.png"
          traits: [
            new Trait {name: "mating desire bonus", default: -20}
            new Trait {name: "hunger bonus", default: -10}
            new Trait {name: "age", default: 3}
            new Trait {name: "resource consumption rate", default: 10}
          ]
          limit: 30
          scatter: 30
        }
        {
          species: hawkSpecies
          imagePath: "images/agents/hawks/hawk.png"
          traits: [
            new Trait {name: "mating desire bonus", default: -10}
          ]
          limit: 2
          scatter: 2
        }
      ]
      toolButtons: [
        {
          type: ToolButton.INFO_TOOL
        }
      ]
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=71-73
            agent.set 'chance of being seen', (0.6 - (@brownness*0.6))
          else
            agent.set 'chance of being seen', (@brownness*0.6)
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=123-127
    Events.addEventListener Environment.EVENTS.STEP, =>
      t = Math.floor(@env.date * Environment.DEFAULT_RUN_LOOP_DELAY / 1000) # this will calculate seconds at default speed
      if t > 99
        @env.stop()
        @showMessage "All the snow is gone. Look at the graph.<br/>How many white and brown rabbits are left in the field?"
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=131-131
        @brownness = 0.1 * t/changeInterval
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=168-177
  checkRabbits: ->
    allRabbits = @agentsOfSpecies(@rabbitSpecies)
    allPlants  = @agentsOfSpecies(@plantSpecies)

    @numRabbits = allRabbits.length

    if @numRabbits is 0
      if @addedRabbits and not @addedHawks
        @env.stop()
        @showMessage "Uh oh, all the rabbits have died!<br/>Did you add any plants? Reset the model and try it again."
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=209-216
    if numHawks is 0
      if @addedHawks
        if @addedRabbits
          @env.stop()
          @showMessage "Uh oh, all the animals have died!<br/>Was there any food for the rabbits to eat? Reset the model and try it again."
        else
          @env.stop()
          @showMessage "Uh oh, all the hawks have died!<br/>Were there any rabbits for them to eat? Reset the model and try it again."
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=243-247
      @setProperty(allPlants, 'growth rate', 0.007)
    else if allPlants.length < 300
      @setProperty(allPlants, 'growth rate', 0.0035)
    else
      @setProperty(allPlants, 'growth rate', 0.0005)
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/species/white-brown-rabbits.coffee lines=13-13
      CHANCE_OF_MUTATION: 0
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=187-188
      # faking here
      color = if @brownness > 0.5 then "brown" else "white"
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=71-71
            agent.set 'chance of being seen', (0.6 - (@brownness*0.6))
```

```coffee path=vendor.js lines=35805-35805
        if (opts.camo && agent instanceof BasicAnimal && ExtMath.randomFloat() > agent.get('chance of being seen')) {
```

```coffee path=interactives/models/hawk-rabbit-evolution.coffee lines=225-226
    if numHawks < 3 and @numRabbits > 0
      @setProperty(allHawks, "is immortal", true)
```
