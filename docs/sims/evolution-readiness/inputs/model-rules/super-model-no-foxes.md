# Model rules — `super-model-no-foxes` (page a10p5, activity 10) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/super-model-no-foxes.coffee` (288 lines). Page: `interactives/super-model-no-foxes.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots.coffee`, `interactives/species/white-brown-rabbits.coffee`, `interactives/species/hawks.coffee`, `interactives/environments/open.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Add buttons for grass (limit 4000, scatter 400), rabbits (limit 150, scatter 50) and hawks (limit 15, scatter 5), each with a remove button; INFO tool; graph with a legend (grass, rabbits, hawks).
- An end message shows every 400 steps, on reset, and 50 steps after a species dies out unless the student removed it; it stops the model.
- Silent rules adjust hawk, rabbit and grass offspring, metabolism and growth; grass below 60 spawns one or two grass per step. Rabbit `MATURITY_AGE` 35 and `MAX_AGE` 4000.

## What it cannot show (for claims)

- Many population-control rules are hidden constants, so a "balance" is partly built into the model.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/super-model-no-foxes.coffee lines=13-16
plantSpecies  = require 'species/fast-plants-roots'
rabbitSpecies = require 'species/white-brown-rabbits'
hawkSpecies   = require 'species/hawks'
env           = require 'environments/open'
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=20-67
    rabbitSpecies.defs.MATURITY_AGE = 35
    rabbitSpecies.defs.MAX_AGE = 4000

    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/grass-tall.png"
          traits: [
            new Trait {name: 'resource consumption rate', default: 2}
          ]
          limit: 4000
          scatter: 400
          showRemoveButton: true
        }
        {
          species: rabbitSpecies
          imagePath: "images/agents/button-rabbit-white.png"
          traits: [
            new Trait {name: "maturity age", default: 2000}
            new Trait {name: "mating desire bonus", default: -12}
            new Trait {name: "fear bonus", default: -200}
            new Trait {name: "hunger bonus", default: -15}
            new Trait {name: "age", min: 1, max: 25}
            new Trait {name: "resource consumption rate", default: 10}
            new Trait {name: "min offspring", default: 1}
            new Trait {name: "max offspring", default: 3}
            new Trait {name: "metabolism", default: 0.6}
            new Trait {name: "chance of being seen", default: 0.3}
            new Trait {name: "mating distance", default: 900}
            new Trait {name: "vision distance", default: 1000}
            new Trait {name: "color", default: "white"}
          ]
          limit: 150
          scatter: 50
          showRemoveButton: true
        }
        {
          species: hawkSpecies
          imagePath: "images/agents/button-hawk.png"
          traits: [
            new Trait {name: "age", min: 1, max: 10}
            new Trait {name: "mating desire bonus", default: -25}
            new Trait {name: "min offspring", default: 0}
            new Trait {name: "max offspring", default: 1}
            new Trait {name: "mating distance", default: 340}
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=177-179
  _showEndMessage: ->
    popupText = "If you've been able to discover what happens in the model, you can continue on.\n\n"+
                     "If not, you can keep running the model, or reset it if you want to run a new model."
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=233-233
      @_setProperty allRabbits, "chance of being seen", 0.3
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=239-239
      @_setProperty allRabbits, "chance of being seen", 0.001
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=245-245
      @_setProperty allRabbits, "chance of being seen", 0.0005
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=251-251
      @_setProperty allRabbits, "chance of being seen", 0.01
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=257-257
      @_setProperty allGrass, "growth rate", 0.0002
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=260-260
      @_setProperty allGrass, "growth rate", 0.0005
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=263-263
      @_setProperty allGrass, "growth rate", 0.001
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=266-266
      @_setProperty allGrass, "growth rate", 0.003
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=269-269
      @_setProperty allGrass, "growth rate", 0.003
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/super-model-no-foxes.coffee lines=239-239
      @_setProperty allRabbits, "chance of being seen", 0.001
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=198-199
        if (@_hawksAreDead and !@_hawksRemoved) or (@_rabbitsAreDead and !@_rabbitsRemoved)
          @_showEndMessage()
```

```coffee path=vendor.js lines=35843-35851
  BasicAnimal.prototype._getSurvivalChances = function() {
    var basicPct, energy, energyPct;
    if (this.get('is immortal')) {
      return 1.0;
    }
    basicPct = BasicAnimal.__super__._getSurvivalChances.call(this);
    energy = this.get('energy');
    energyPct = 1 - Math.pow(1 - (energy / 100), 8);
    return basicPct * energyPct;
```

```coffee path=vendor.js lines=35630-35630
  BasicAnimal.prototype._desireToMate = function() {
```

```coffee path=interactives/models/super-model-no-foxes.coffee lines=35-35
          showRemoveButton: true
```

```coffee path=vendor.js lines=35574-35580
  BasicAnimal.prototype._eatPrey = function(agent) {
    var currEnergy, food;
    food = agent.get('food');
    currEnergy = this.get('energy');
    this.set('energy', Math.min(this.get('max energy'), currEnergy + food));
    agent.die();
    this._hasEatenOnce = true;
```
