# Model rules — `five-sunlight-three-plants` (page a1p2, activity 1) — PROVISIONAL

What the pinned model source says this incarnation does, with the lines quoted. Written by EC1 of plan 023 as a truth source for claims (plan 023 D16). The page-to-activity mapping is PROVISIONAL (`../../curriculum-provisional.json`); the quotations are not: each fenced block below is checked, byte for byte per line, against `upstream/evolution-readiness/` by `scripts/er-curriculum-reconcile.test.mjs`.

## Where it lives

- Model: `interactives/models/five-sunlight-three-plants.coffee` (63 lines). Page: `interactives/five-sunlight-three-plants.jade`.
- Species and environment files the page loads: `interactives/species/varied-plants.coffee`, `interactives/environments/sunlight-flowerboxes.coffee`.
- Species traits and environment grids as data: `fixtures/evolution-readiness/species.json`, `fixtures/evolution-readiness/environments.json`.
- Clone: pin `867018e` plus plan 022's one patch (`0001-no-own-logging.patch`; it removes the model's own logging).

## What the model switches on

Source of each bullet: `docs/completion/022-PLANNING.md`, Appendix A (read there by plan 022's agent), against the quoted lines below.

- Three seed packs (`size` 1, 5, 9; `root size` 5), limit 20 each; no tools; no graph; no messages.
- Same five flowerboxes as five-sunlight-one-plant; `CAN_SEED` false.

## What it cannot show (for claims)

- No message, no graph: the model records nothing about which pack did best except the plants themselves.

## Quoted source

Path is relative to `upstream/evolution-readiness/`; the fence names the lines.

```coffee path=interactives/models/five-sunlight-three-plants.coffee lines=10-11
plantSpecies = require 'species/varied-plants'
env          = require 'environments/sunlight-flowerboxes'
```

```coffee path=interactives/models/five-sunlight-three-plants.coffee lines=15-47
    plantSpecies.defs.CAN_SEED = false

    @interactive = new Interactive
      environment: env
      addOrganismButtons: [
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_10.png"
          traits: [
            new Trait {name: "size", default: 1}
            new Trait {name: "root size", default: 5}
          ]
          limit: 20
        }
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_6.png"
          traits: [
            new Trait {name: "size", default: 5}
            new Trait {name: "root size", default: 5}
          ]
          limit: 20
        }
        {
          species: plantSpecies
          imagePath: "images/agents/varied-plants/buttons/seedpack_2.png"
          traits: [
            new Trait {name: "size", default: 9}
            new Trait {name: "root size", default: 5}
          ]
          limit: 20
        }
      ]
```

## Lines the claim records quote (plan 023, unit EC5; BG26)

Each block below is a quotation a claim record of `docs/pedagogy/store/authored/claims-evo.json` names in its evidence (plan 023 D16). Paths are relative to `upstream/evolution-readiness/`; `vendor.js` is the library, quoted in this fence format although it is JavaScript.

```coffee path=interactives/models/five-sunlight-three-plants.coffee lines=24-24
            new Trait {name: "size", default: 1}
```

```coffee path=interactives/models/five-sunlight-three-plants.coffee lines=42-42
            new Trait {name: "size", default: 9}
```

```coffee path=interactives/environments/sunlight-flowerboxes.coffee lines=38-39
    diff = Math.abs((11 - size) - sunlight)
    health = 1 - (diff /  20)
```
