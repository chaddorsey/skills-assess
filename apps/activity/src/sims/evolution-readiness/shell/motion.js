// Plan 022, unit ER6 (section 13: "found while drafting ER6", b): the shell plays the organisms'
// animations. Nothing in the library or the models is changed; this wraps at load, as random.js
// and run.js do.
//
// Why it is needed. The species files (patch 0002) give an animal's image as `animations`
// (frames in an atlas, one sequence per movement: "stop", "walk"). The library's
// `AgentView.rerender` (views/agent-view in vendor.js) asks the agent `getMovement()` for the
// sequence to play, but only `AnimatedAgent` has that method, no species here uses it, and
// nothing ever sets a movement; called as it stands it throws. And when an agent's image rule
// changes (a hawk that starts to eat, a rabbit that becomes the selected one) the library keeps
// the old sprite, which for an animated sprite means the old frames.
//
// What this does, for agents of a species that has an animated image, and for no other:
//   - gives every agent a `getMovement()` that answers null, so the library's own animation
//     branch does nothing and cannot throw;
//   - before the library redraws an agent, drops a layer's sprite when that layer's chosen image
//     is no longer the one the sprite was made from (and either is animated), so the library
//     makes a new one;
//   - after the redraw, plays "walk" while the agent's position is changing and "stop" once it
//     has been still for a few redraws, advancing frames by real time.
//
// View only: it reads positions, draws no random number and changes no state of the model, so
// seeded runs (random.js) and the state hook (run.js) are unaffected.
(function (root) {
  "use strict";

  var STILL_REDRAWS = 3;      // redraws without movement before "stop" is shown
  var MAX_STEP = 0.1;         // seconds: the most one redraw advances an animation

  function isAnimated(species) {
    if (!species) return false;
    if (species.__erAnimated === undefined) {
      var found = false;
      var layers = species.imageRules || [];
      for (var i = 0; i < layers.length && !found; i++) {
        var rules = layers[i].rules || [];
        for (var j = 0; j < rules.length; j++) {
          if (rules[j].image && rules[j].image.animations) { found = true; break; }
        }
      }
      species.__erAnimated = found;
    }
    return species.__erAnimated;
  }

  // The movement to show for a view, from whether its agent moved since the last redraw.
  function movementOf(view) {
    var a = view.agent;
    var moved = view.__erX !== undefined && (Math.abs(a._x - view.__erX) > 0.01 || Math.abs(a._y - view.__erY) > 0.01);
    view.__erX = a._x;
    view.__erY = a._y;
    view.__erStill = moved ? 0 : (view.__erStill === undefined ? STILL_REDRAWS : view.__erStill + 1);
    return view.__erStill < STILL_REDRAWS ? "walk" : "stop";
  }

  function wrap(AgentView, Agent, PIXI, now) {
    if (AgentView.prototype.__erMotion) return false;
    if (Agent && typeof Agent.prototype.getMovement !== "function") {
      Agent.prototype.getMovement = function () { return null; };
    }
    var rerender = AgentView.prototype.rerender;
    AgentView.prototype.rerender = function (stage, context) {
      var agent = this.agent;
      if (!agent || !isAnimated(agent.species)) return rerender.apply(this, arguments);
      var ctx = context == null ? "environment" : context;
      var images = null;
      var i, layer, sprite;
      if (this._rendered && this._sprites) {
        images = agent.getImages({ context: ctx });
        for (i = 0; i < images.length; i++) {
          layer = images[i];
          sprite = this._sprites[layer.name];
          if (sprite && sprite.__erImage && sprite.__erImage !== layer.selectedImage &&
              (sprite instanceof PIXI.AnimatedSprite || layer.selectedImage.animations)) {
            this._container.removeChild(sprite);
            delete this._sprites[layer.name];
          }
        }
      }
      var result = rerender.apply(this, arguments);
      if (!this._sprites) return result;
      if (!images) images = agent.getImages({ context: ctx });
      var movement = movementOf(this);
      var t = now();
      var dt = this.__erAt === undefined ? 0 : Math.min(MAX_STEP, Math.max(0, (t - this.__erAt) / 1000));
      this.__erAt = t;
      for (i = 0; i < images.length; i++) {
        layer = images[i];
        sprite = this._sprites[layer.name];
        if (!sprite) continue;
        sprite.__erImage = layer.selectedImage;
        if (!(sprite instanceof PIXI.AnimatedSprite)) continue;
        if (sprite.sequences[movement] && (sprite.currentSequence !== movement || !sprite.playing)) {
          if (sprite.currentSequence !== movement || sprite.sequences[movement].loop) sprite.gotoAndPlay(movement);
        }
        sprite.advanceTime(dt);
      }
      return result;
    };
    AgentView.prototype.__erMotion = true;
    return true;
  }

  function install(win) {
    var AgentView, Agent;
    try {
      AgentView = win.require("views/agent-view");
      Agent = win.require("models/agent");
    } catch (e) {
      return false;
    }
    var clock = win.performance && typeof win.performance.now === "function"
      ? function () { return win.performance.now(); }
      : function () { return Date.now(); };
    return wrap(AgentView, Agent, win.PIXI, clock);
  }

  root.ErMotion = { install: install, wrap: wrap, isAnimated: isAnimated, movementOf: movementOf };
  if (root.document && root.ErShell) root.ErMotion.installed = install(root);
})(typeof window !== "undefined" ? window : globalThis);
