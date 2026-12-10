# Model rules — `five-water-three-plants` (page a5p1, activity 5) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/five-water-three-plants.coffee` (176 lines). Page: `interactives/five-water-three-plants.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/water-flowerboxes.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Three seed packs differing in `root size` (1, 5, 10; `size` 5), no limit; INFO and CARRY tools (the carry tool moves a plant to another box).
- Five vertical boxes with water 0.1 to 1 (environment `water-flowerboxes`); health depends on root size against water. Roots show only in the info popup.
- Bar chart of flowering plants by `root size`, redrawn each step. Five message strings (all in the right boxes; many healthy but a few or one wilted; N wilted or one wilted) shown once until a new seed or a reset, only when all plants are mature.

## What it cannot show (for claims)

- The code classes flowering plants by `roots is 5`, `is 10`, else; "right boxes" means at least 3 flowering plants in each class and none wilted.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/five-water-three-plants.coffee lines=12-13
plantSpecies = require 'species/varied-plants'
env          = require 'environments/water-flowerboxes'
```

```coffee path=interactives/models/five-water-three-plants.coffee lines=17-54
    plantSpecies.defs.CAN_SEED = false

    @interactive = new Interactive
      environment: env
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_x.png"
          traits: [
            new Trait {name: "root size", default: 1}
            new Trait {name: "size", default: 5}
          ]
        }
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_y.png"
          traits: [
            new Trait {name: "root size", default: 5}
            new Trait {name: "size", default: 5}
          ]
        }
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_z.png"
          traits: [
            new Trait {name: "root size", default: 10}
            new Trait {name: "size", default: 5}
          ]
        }
      ]
      toolButtons: [
        {
          type: ToolButton.INFO_TOOL
        }
        {
          type: ToolButton.CARRY_TOOL
        }
      ]
```

```coffee path=interactives/models/five-water-three-plants.coffee lines=136-136
        if agent.get('age') <= agent.species.defs.MATURITY_AGE
```

```coffee path=interactives/models/five-water-three-plants.coffee lines=151-163
      if numXFlowers >= 3 and numYFlowers >= 3 and numZFlowers >= 3
        if numWilted is 0
          showMessage("Good job! All your plants are in the right boxes.<br/>Take a picture of your model and continue on.")
        else
          if numWilted > 1
            showMessage("You've got lots of healthy plants, but still a few wilted ones! Can you work out where they should go?")
          else
            showMessage("You've got lots of healthy plants, but still one wilted one! Can you work out where it should go?")
      else if numWilted > 0
        if numWilted > 1
          showMessage("Uh oh, " + numWilted + " of your plants are wilted! Try to find the right environment for them using the Carry button.")
        else
          showMessage("Uh oh, one of your plants is wilted! Try to find the right environment for it using the Carry button.")
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/environments/water-flowerboxes.coffee lines=36-39
    size  = agent.get 'root size'
    water = agent.get 'water'
    diff = Math.abs(size - (water*10))
    health = 1 - (diff /  20)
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

```coffee path=interactives/models/five-water-three-plants.coffee lines=52-52
          type: ToolButton.CARRY_TOOL
```

```coffee path=interactives/environments/water-flowerboxes.coffee lines=39-40
    health = 1 - (diff /  20)
    agent.set 'health', health
```

```coffee path=interactives/models/five-water-three-plants.coffee lines=42-43
            new Trait {name: "root size", default: 10}
            new Trait {name: "size", default: 5}
```
