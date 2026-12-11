# Model rules — `rabbit-controllable` (page a6p1, activity 6) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/rabbit-controllable.coffee` (178 lines). Page: `interactives/rabbit-controllable.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-thin.coffee`, `interactives/species/white-rabbits.coffee`, `interactives/environments/grass-field.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- No add buttons; an arrow keypad moves one rabbit 20 px (only while running); a hunger bar; "Time: N seconds"; a graph of plant count.
- At 30 s the model stops with a success message; if the rabbit dies it stops with a failure message. Hunger = round(100 - energy); above 70 the food bubble shows; above 99 the rabbit dies.

## What it cannot show (for claims)

- There is one rabbit and no young; nothing here shows a population.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/rabbit-controllable.coffee lines=13-15
plantSpecies  = require 'species/fast-plants-thin'
rabbitSpecies = require 'species/white-rabbits'
env           = require 'environments/grass-field'
```

```coffee path=interactives/models/rabbit-controllable.coffee lines=41-45
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: []
      toolButtons: []
```

```coffee path=interactives/models/rabbit-controllable.coffee lines=134-139
    Events.addEventListener Environment.EVENTS.STEP, =>
      t = Math.floor(@env.date * Environment.DEFAULT_RUN_LOOP_DELAY / 1000) # this will calculate seconds at default speed
      time.innerHTML = "" + t
      if t >= 30
        @env.stop()
        @showMessage 'Congratulations! Your bunny was able to find enough food to live!'
```

```coffee path=interactives/models/rabbit-controllable.coffee lines=144-147
    Events.addEventListener Environment.EVENTS.STEP, =>
      if @rabbit.isDead
        @env.stop()
        @showMessage 'The bunny died because it was not able to find enough food to live. Click Reset and try again!'
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/rabbit-controllable.coffee lines=153-153
      if hunger > 99
```

```coffee path=interactives/models/rabbit-controllable.coffee lines=32-32
    @rabbit.set('is immortal', true)
```

```coffee path=vendor.js lines=35599-35607
  BasicAnimal.prototype._depleteEnergy = function() {
    var behavior, currEnergy, rate;
    currEnergy = this.get('energy');
    rate = this.get('metabolism');
    behavior = this.get('current behavior');
    if (behavior === BasicAnimal.BEHAVIOR.HIDING) {
      rate = rate / 2;
    }
    return this.set('energy', Math.max(0, currEnergy - rate));
```

```coffee path=interactives/models/rabbit-controllable.coffee lines=150-150
      hunger = Math.round(100 - @rabbit.get('energy'))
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
