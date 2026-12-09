# Model rules — `field-three-plants-breed-true` (page a2p1, activity 2) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/field-three-plants-breed-true.coffee` (156 lines). Page: `interactives/field-three-plants-breed-true.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-field.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Three seed packs (`size` 5, 1, 9), no limit; INFO tool; speed slider. `CHANCE_OF_MUTATION` is 0: young are always the same as the parent.
- A 60 by 70 field with light 1 to 10 down the rows (`sunlight-field`); four seasons [30,30,15,10]; winter kills the plants.
- One message, once: when the season at cell (0,0) is winter, the model pauses and resumes on Ok.
- Bar chart of flowering plants by leaf size (1, 5, 9 only), updated in summer only.

## What it cannot show (for claims)

- Mutation is switched off, so this page cannot show variation arising; it shows plants breeding true.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/field-three-plants-breed-true.coffee lines=12-13
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-field'
```

```coffee path=interactives/models/field-three-plants-breed-true.coffee lines=17-52
    plantSpecies.defs.CHANCE_OF_MUTATION = 0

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
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_10.png"
          traits: [
            new Trait {name: "size", default: 1}
            new Trait {name: "root size", default: 5}
          ]
        }
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_2.png"
          traits: [
            new Trait {name: "size", default: 9}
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

```coffee path=interactives/models/field-three-plants-breed-true.coffee lines=61-68
    Events.addEventListener Environment.EVENTS.STEP, =>
      if shownWinterMessage then return

      if @env.get(0, 0, "season") is "winter"
        @showMessage "Winter has come and snow has fallen. <br/><br/>
                      All your plants have died. Boo hoo! <br/><br/>
                      But if they've flowered and dropped seeds maybe baby plants will grow.<br/>
                      Click 'OK' and let's see what happens.", true
```

