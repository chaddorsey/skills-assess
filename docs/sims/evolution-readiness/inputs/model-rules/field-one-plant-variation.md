# Model rules — `field-one-plant-variation` (page a3p2, activity 3) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/field-one-plant-variation.coffee` (107 lines). Page: `interactives/field-one-plant-variation.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-field.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- One seed pack (`size` 5, `root size` 5), no limit; INFO tool; speed slider. `CHANCE_OF_MUTATION` is 0.3; `root size` is not mutatable.
- Field with light 1 to 10 down the rows (`sunlight-field`); seasons; bar chart of flowering plants by leaf size 1 to 10, summer only.
- No messages.

## What it cannot show (for claims)

- Mutation is a fixed constant (0.3); a student cannot change it.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/field-one-plant-variation.coffee lines=12-13
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-field'
```

```coffee path=interactives/models/field-one-plant-variation.coffee lines=17-17
    plantSpecies.defs.CHANCE_OF_MUTATION = 0.3
```

```coffee path=interactives/models/field-one-plant-variation.coffee lines=20-37
    @interactive = new Interactive
      environment: env
      speedSlider: true
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_6.png"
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

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/field-one-plant-variation.coffee lines=17-17
    plantSpecies.defs.CHANCE_OF_MUTATION = 0.3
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

```coffee path=interactives/environments/sunlight-field.coffee lines=33-33
    agent.set 'health', health
```

```coffee path=vendor.js lines=35239-35245
  Agent.prototype._clone = function() {
    var clone, prop;
    clone = this.species.createAgent();
    for (prop in this._props) {
      clone.set(prop, this._props[prop]);
    }
    return clone;
```

```coffee path=interactives/environments/sunlight-field.coffee lines=38-40
    agent.get('health') <= 0.99
  action: (agent) ->
    agent.set 'chance of flowering', 0
```

```coffee path=vendor.js lines=35265-35269
  Agent.prototype._findOffspringLocation = function() {
    var angle, distance, loc, maxD, minD, xStep, yStep;
    loc = this.getLocation();
    minD = this.get('min offspring distance');
    maxD = this.get('max offspring distance');
```
