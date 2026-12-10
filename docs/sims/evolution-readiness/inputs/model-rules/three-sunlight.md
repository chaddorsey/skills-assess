# Model rules — `three-sunlight` (page a2p2, activity 2) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/three-sunlight.coffee` (230 lines). Page: `interactives/three-sunlight.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-3-flowerboxes.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- One seed pack (`size` 5, `root size` 5), limit 1; INFO and CARRY tools. `env.usingSeasons` true; `CAN_SEED` false: the script does the seeding.
- Three flowerboxes (light 7/6/5). Ten steps after the first plant flowers in fall, the script creates six generation-2 plants of sizes 5,5,5,5,4,6. All plants are immortal until the script frees them.
- Eight scripted message strings; the model stops while each shows and restarts on Ok.

## What it cannot show (for claims)

- The six young and their sizes are scripted, not bred by the model: this page shows variation, not heredity as a process.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/three-sunlight.coffee lines=12-13
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-3-flowerboxes'
```

```coffee path=interactives/models/three-sunlight.coffee lines=17-17
    plantSpecies.defs.CAN_SEED = false        # we'll script the seeding ourselves
```

```coffee path=interactives/models/three-sunlight.coffee lines=20-42
    @interactive = new Interactive
      environment: env
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_6.png"
          traits: [
            new Trait {name: "size", default: 5}
            new Trait {name: "root size", default: 5}
            new Trait {name: "gen", default: 1}
            new Trait {name: "complete", default: false}
          ]
          limit: 1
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

```coffee path=interactives/models/three-sunlight.coffee lines=56-56
      @env.usingSeasons = true
```

```coffee path=interactives/models/three-sunlight.coffee lines=93-97
          if firstAgent.get("health") < 1.0    # seed planted in the wrong place
            if season is "summer"
              if !shownWiltedMessage
                showMessage("You planted your seed in a flowerbox where the light level is wrong for it.\n" +
                "It won't make a flower and it won't drop any seeds.")
```

```coffee path=interactives/models/three-sunlight.coffee lines=163-172
      if agents.length is 0
        if !atLeastOneAgentAdded
          @env.date = 0   # don't start counting days until a seed is planted
          return

        if !shownNoMorePlantsMessage and atLeastOneAgentAdded and !@env.carriedAgent?
          if waitingForMessage3
            showMessage "Your plant wilted and died, and left no seeds so no new plants will grow.\n Hit 'reset' and try again."
          else
            showMessage "You have no more plants!\n If you want to restart, click the Restart button."
```

```coffee path=interactives/models/three-sunlight.coffee lines=176-177
      if agents.length < popSize and agents.length < 6 and !@env.carriedAgent?
        showMessage "Uh oh, you dropped a plant in between the flower boxes and it died!\n If you want to restart, click the Restart button."
```

```coffee path=interactives/models/three-sunlight.coffee lines=193-197
      if waitingForMessage1
        message1StepCount++;
        if message1StepCount is 15
          season = @env.season
          showMessage "Two of the new plants are wilted.\nUse the Information Tool to look at the plants more closely.\nDo all the plants have the same leaf size?"
```

```coffee path=interactives/models/three-sunlight.coffee lines=202-206
      if waitingForMessage2
        message2StepCount++
        if message2StepCount is 50
          if !allAgentsAreHealthy(agents)
            showMessage "Try moving your wilted plants to different flowerboxes and see what happens."
```

```coffee path=interactives/models/three-sunlight.coffee lines=210-219
          @env.usingSeasons = false

      if waitingForMessage4
        if allAgentsAreHealthy(agents)
          message4StepCount++
        if message4StepCount is 16
          if @env.agents.length is 6
            showMessage "Good job! Each of your plants is in an environment that makes it healthy!\nIf you want to experiment again, you can reset the model,\nor you can continue on."
          else
            showMessage "Each of your plants is in an environment that makes it healthy!\nHowever, some of your plants were dropped between flower boxes.\nIf you want to try again to make all six plants healthy, you can reset the model."
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/three-sunlight.coffee lines=142-147
        if i < 5
          child.set('size', 5)
        else if i < 6
          child.set('size', 4)
        else if i < 7
          child.set('size', 6)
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

```coffee path=interactives/environments/sunlight-3-flowerboxes.coffee lines=41-41
    flowers = agent.get('age') > agent.species.defs.MATURITY_AGE and agent.get('health') >= 0.99
```
