# Model rules — `mountain-sunlight-variation` (page a4p1, activity 4) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/mountain-sunlight-variation.coffee` (300 lines). Page: `interactives/mountain-sunlight-variation.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-mountain.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- One seed pack (`size` 5), scatter 8, limit 40; INFO tool; speed slider. `CHANCE_OF_MUTATION` is 0.21; `root size` not mutatable.
- Five radios `mountains1` to `mountains5` ("Mountain height", Low to High) set the background, the barriers and the sunlight on the left and right (6/6, 7/5, 8/4, 9/3, 10/2). Agents inside a new barrier die; reset returns to radio 1.
- Seven messages, checked on season change (not winter or spring): five kinds of extinction and two successes. Success needs mountain height 4, fall, at least 10 healthy non-seed plants on each side, for more than a year.
- Bar chart of flowering plants by leaf size, summer only; the plain page has a "Show Graph" / "Hide Graph" button.

## What it cannot show (for claims)

- Bars for leaf sizes 1 to 9 only are written (loop 0..8); size 10 is not shown.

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

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/mountain-sunlight-variation.coffee lines=136-138
          if successful && (allExtinct || willAnyoneSurvive)
            # case 2
            @showMessage "The plants went extinct. Why did the plants go\nextinct when the mountains changed quickly?"
```

```coffee path=interactives/models/mountain-sunlight-variation.coffee lines=34-34
    plantSpecies.defs.CHANCE_OF_MUTATION = 0.21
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

```coffee path=interactives/environments/sunlight-mountain.coffee lines=18-18
    env.set col, row, "sunlight", 6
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
