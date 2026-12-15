// Plan 025, unit RP5: the incarnations whose replay checkpoints are proven (K12: "built last and only where proven").
//
// A classic script, loaded by index.html before replay.js. `window.ErReplayCheckpoints[<incarnation id>] === true`
// puts `checkpoint()` and `restore(cp)` on that model's `window.hazbotReplay` (shell/replay.js); a model not listed
// gets neither, so the host keeps no checkpoint and goes back by reloading the replay frame (BG9). The list is
// incarnations.json's `replayCheckpoints: true`, which is the measured `checkpoints` of
// fixtures/evolution-readiness/replay-matrix.json (apps/activity/e2e/er-replay-checkpoints.spec.ts);
// shell/replay-matrix.test.ts holds the three to each other.
(function (root) {
  "use strict";
  root.ErReplayCheckpoints = {
    "five-sunlight-one-plant": true,
    "five-sunlight-three-plants": true,
    "five-sunlight-three-plants-graph": true,
    "three-sunlight": true,
    "field-one-plant-one-sunlight": true,
    "field-one-plant-variation": true,
    "field-water-one-plant-variation": true,
    "rabbit-controllable": true,
    "rabbit-controllable-multi": true,
    "hawk-controllable": true,
    "hawk-rabbit-evolution": true,
    "mountain-sunlight-variation": true,
    "mountain-sunlight-variation-chart": true,
    "grass-variation": true,
    "grass-rabbits-variation": true,
    "dam-plants-rabbits": true,
    "dam-plants-rabbits-reverse": true,
    "super-model-foxes-open": true,
    "super-model-no-foxes": true,
    "dam-plants": true,
    "hawk-rabbit-snow": true,
    "hawk-rabbit-brown": true
  };
})(window);
