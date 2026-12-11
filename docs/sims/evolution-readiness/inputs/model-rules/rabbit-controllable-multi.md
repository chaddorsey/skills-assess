# Model rules — `rabbit-controllable-multi` (page a6p4, activity 6) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/rabbit-controllable-multi.coffee` (197 lines). Page: `interactives/rabbit-controllable-multi.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-thin.coffee`, `interactives/species/white-rabbits.coffee`, `interactives/environments/grass-field.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Same keypad, hunger bar, timer and graph as rabbit-controllable. A new immortal, non-breeding rabbit joins every 10 s.
- When the controlled rabbit dies the model stops with a four-part message (survival time, number of rabbits, how to retry).

## What it cannot show (for claims)

- Other rabbits do not breed; the field only gets more rabbits by the script.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/rabbit-controllable-multi.coffee lines=13-15
plantSpecies  = require 'species/fast-plants-thin'
rabbitSpecies = require 'species/white-rabbits'
env           = require 'environments/grass-field'
```

```coffee path=interactives/models/rabbit-controllable-multi.coffee lines=43-47
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: []
      toolButtons: []
```

```coffee path=interactives/models/rabbit-controllable-multi.coffee lines=149-155
    Events.addEventListener Environment.EVENTS.STEP, =>
      if @rabbit.isDead
        @env.stop()
        @showMessage('The bunny died because it was not able to find enough food to live!<br/>' +
                     'How long were you able to survive for?<br/>' +
                     'How many rabbits are in the field?<br/>' +
                     "If you'd like to try again, click Reset.")
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/rabbit-controllable-multi.coffee lines=140-141
      if t isnt 0 and t % 10 is 0 and not createdRabbitThisCycle
        @addRabbit()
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
