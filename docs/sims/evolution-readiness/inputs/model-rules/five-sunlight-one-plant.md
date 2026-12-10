# Model rules — `five-sunlight-one-plant` (page a1p1, activity 1) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/five-sunlight-one-plant.coffee` (95 lines). Page: `interactives/five-sunlight-one-plant.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-flowerboxes.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- One add button: a seed pack of one plant type (`size` 1), limit 20; no tools, no speed slider.
- Five flowerboxes with light 10/8/6/4/2 (environment `sunlight-flowerboxes`). The plant flowers only in the box whose light suits its leaf size.
- `CAN_SEED` is set false: plants never make seeds on this page.
- Three messages: out of seeds (20 added before the first step), found the right box (all plants mature and one flowers), not yet found it (all mature, none flowers, over 100 steps since the last add). Each shows once per reset.

## What it cannot show (for claims)

- The model never says which box is right; only that one flowers. The size-to-light match is in the environment rule, not on this page.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/five-sunlight-one-plant.coffee lines=11-12
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-flowerboxes'
```

```coffee path=interactives/models/five-sunlight-one-plant.coffee lines=16-29
    plantSpecies.defs.CAN_SEED = false

    @interactive = new Interactive
      environment: env
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_10.png"
          traits: [
            new Trait {name: "size", default: 1}
          ]
          limit: 20
        }
      ]
```

```coffee path=interactives/models/five-sunlight-one-plant.coffee lines=45-50
    Events.addEventListener Environment.EVENTS.AGENT_ADDED, (evt) =>
      agentsAdded++
      stepsSinceLastAgentAdded = 0
      if (agentsAdded == 20 and not started)
        @showMessage "You ran out of seeds! <br/><br/> Each seed packet only has 20 seeds. <br/>
                      Press play to start the model and watch your plants grow"
```

```coffee path=interactives/models/five-sunlight-one-plant.coffee lines=60-60
        if agent.get('age') < (plantSpecies.defs.MATURITY_AGE+20)
```

```coffee path=interactives/models/five-sunlight-one-plant.coffee lines=65-68
      if not shownFlowerMessage and allAreAdult and hasFlower
        addMore = if agentsAdded < 20 then " Try planting the rest of your seeds in the other boxes." else ""
        @showMessage "Great! You found the right flower box for the plant.<br/><br/>
                      Look to see how much sun the plant needs to grow a flower."+addMore
```

```coffee path=interactives/models/five-sunlight-one-plant.coffee lines=72-74
      if not shownNoFlowerMessage and allAreAdult and not hasFlower and stepsSinceLastAgentAdded > 100
        @showMessage "You haven't yet found out which flower box is right for your plant.<br/><br/>
                      Try planting the rest of your seeds in the other boxes."
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/environments/sunlight-flowerboxes.coffee lines=38-39
    diff = Math.abs((11 - size) - sunlight)
    health = 1 - (diff /  20)
```

```coffee path=interactives/environments/sunlight-flowerboxes.coffee lines=49-49
    flowers = agent.get('age') > agent.species.defs.MATURITY_AGE and agent.get('health') >= 0.95
```

```coffee path=interactives/environments/sunlight-flowerboxes.coffee lines=44-44
    immortal = agent.get('age') < (agent.species.defs.SPROUT_AGE + 10) or agent.get('health') >= 0.87
```
