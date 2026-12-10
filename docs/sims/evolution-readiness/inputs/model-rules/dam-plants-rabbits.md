# Model rules — `dam-plants-rabbits` (page a8p1, activity 8) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/dam-plants-rabbits.coffee` (416 lines). Page: `interactives/dam-plants-rabbits.jade`.
- Species and environment files the page loads: `interactives/species/fast-plants-roots.coffee`, `interactives/species/varied-rabbits.coffee`, `interactives/environments/dam.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Grass add button (`population size modifier` 0.0, `roots` random 1 to 3; scatter 140, limit 140); rabbit button (`size` from the varied-rabbits species; scatter 40, limit 40); INFO tool.
- "Build Dam" sets the clock to the start of a ten-second year; time does not pass until it is pressed. Each year the background and the water below the dam change (water falls from 10 over ten years). Highlight radios (None / Big / Medium / Small rabbits) set `glow`.
- Two bar charts (top and bottom half of the field): rabbits per size and plants per root size. No messages.

## What it cannot show (for claims)

- Plants are shown as floor(count times 1.5) in the charts. Rules tie `chance of survival` and growth rate to `water` and `roots` (environment `dam`).

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/dam-plants-rabbits.coffee lines=13-15
plantSpecies  = require 'species/fast-plants-roots'
rabbitSpecies = require 'species/varied-rabbits'
env           = require 'environments/dam'
```

```coffee path=interactives/models/dam-plants-rabbits.coffee lines=22-50
    @interactive = new Interactive
      environment: env
      speedSlider: false
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/grass/medgrass.png"
          traits: [
            new Trait {name: "population size modifier", default: 0.0, float: true}
            new Trait {name: "roots", possibleValues: [1,2,3] }
          ]
          limit: 140
          scatter: 140
        }
        {
          species: rabbitSpecies
          imagePath: "images/agents/rabbits/smallbunny.png"
          traits: [
            new Trait {name: "age", possibleValues: [3,50,100]}
          ]
          limit: 40
          scatter: 40
        }
      ]
      toolButtons: [
        {
          type: ToolButton.INFO_TOOL
        }
      ]
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/environments/dam.coffee lines=29-38
    return agent instanceof FastPlant && agent.get('roots') is 1
  action: (agent)->
    water = agent.get('water')/10.0
    pop_size_mod = agent.get 'population size modifier'
    pop_size_mod = 0 if (water < 0.8)
    distFrom90 = Math.max(0.9-water, 0.0)
    dryness = Math.min(1.0, distFrom90/0.4)

    # chance of survival is 1.0 at water > 0.9, 0.8 at water < 0.5, and decreases linearly between
    agent.set 'chance of survival', (1 - (dryness * 0.2))
```

```coffee path=vendor.js lines=35248-35254
  Agent.prototype._mutate = function() {
    var currentVal, mutatedVal, trait, _i, _len, _ref, _results;
    _ref = this.species.traits;
    _results = [];
    for (_i = 0, _len = _ref.length; _i < _len; _i++) {
      trait = _ref[_i];
      if (trait.mutatable && Math.random() < this.species.defs.CHANCE_OF_MUTATION) {
```

```coffee path=interactives/models/dam-plants-rabbits.coffee lines=216-216
      waterLevel = 11-Math.min(11, year)
```

```coffee path=interactives/environments/dam.coffee lines=23-23
    trait = new Trait({name: 'roots', possibleValues: [agent.get('size')]})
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
