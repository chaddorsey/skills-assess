(function() {
  var Agent, Environment, Events, Interactive, Rule, Species, ToolButton, Trait, env, helpers, plantSpecies, rabbitSpecies;

  helpers = require('helpers');

  Environment = require('models/environment');

  Species = require('models/species');

  Agent = require('models/agent');

  Rule = require('models/rule');

  Trait = require('models/trait');

  Interactive = require('ui/interactive');

  Events = require('events');

  ToolButton = require('ui/tool-button');

  plantSpecies = require('species/fast-plants-roots');

  rabbitSpecies = require('species/varied-rabbits');

  env = require('environments/desert');

  window.model = {
    run: function() {
      rabbitSpecies.imageRules.forEach(function(imageRule) {
        return imageRule.rules.forEach(function(rule) {
          return rule.image.scale = 0.6;
        });
      });
      this.interactive = new Interactive({
        environment: env,
        speedSlider: false,
        addOrganismButtons: [
          {
            species: plantSpecies,
            imagePath: "images/agents/button-grass-a.png",
            traits: [
              new Trait({
                name: "roots",
                "default": 1
              })
            ]
          }, {
            species: plantSpecies,
            imagePath: "images/agents/button-grass-b.png",
            traits: [
              new Trait({
                name: "roots",
                "default": 2
              })
            ]
          }, {
            species: plantSpecies,
            imagePath: "images/agents/button-grass-c.png",
            traits: [
              new Trait({
                name: "roots",
                "default": 3
              })
            ]
          }
        ],
        toolButtons: []
      });
      document.getElementById('environment').appendChild(this.interactive.getEnvironmentPane());
      model.interactive.toolbar.organismButtons[0].getView().innerHTML = "A " + model.interactive.toolbar.organismButtons[0].getView().innerHTML;
      model.interactive.toolbar.organismButtons[1].getView().innerHTML = "B " + model.interactive.toolbar.organismButtons[1].getView().innerHTML;
      model.interactive.toolbar.organismButtons[2].getView().innerHTML = "C " + model.interactive.toolbar.organismButtons[2].getView().innerHTML;
      this.env = env;
      env.depthPerception = true;
      this.plantSpecies = plantSpecies;
      this.rabbitSpecies = rabbitSpecies;
      this._setEnvironmentProperty('water', 10, true);
      this._reset();
      return Events.addEventListener(Environment.EVENTS.RESET, (function(_this) {
        return function() {
          return _this._reset();
        };
      })(this));
    },
    _reset: function() {
      this._addAgent(this.rabbitSpecies, [["size", 1], ["is immortal", true], ["age", 50], ["max offspring", 0], ["vision distance", 800], ["eating distance", 30], ["metabolism", 20]]);
      this._addAgent(this.rabbitSpecies, [["size", 2], ["is immortal", true], ["age", 50], ["max offspring", 0], ["vision distance", 800], ["eating distance", 30], ["metabolism", 20]]);
      return this._addAgent(this.rabbitSpecies, [["size", 3], ["is immortal", true], ["age", 50], ["max offspring", 0], ["vision distance", 800], ["eating distance", 30], ["metabolism", 20]]);
    },
    _setEnvironmentProperty: function(prop, val, all) {
      var col, row, _i, _ref, _results;
      if (all == null) {
        all = false;
      }
      _results = [];
      for (row = _i = 0, _ref = this.env.rows; 0 <= _ref ? _i <= _ref : _i >= _ref; row = 0 <= _ref ? ++_i : --_i) {
        if (all || row > this.env.rows / 2) {
          _results.push((function() {
            var _j, _ref1, _results1;
            _results1 = [];
            for (col = _j = 0, _ref1 = this.env.columns; 0 <= _ref1 ? _j <= _ref1 : _j >= _ref1; col = 0 <= _ref1 ? ++_j : --_j) {
              _results1.push(this.env.set(col, row, prop, val));
            }
            return _results1;
          }).call(this));
        } else {
          _results.push(void 0);
        }
      }
      return _results;
    },
    _addAgent: function(species, properties) {
      var agent, prop, _i, _len;
      if (properties == null) {
        properties = [];
      }
      agent = species.createAgent();
      agent.setLocation(this.env.randomLocation());
      for (_i = 0, _len = properties.length; _i < _len; _i++) {
        prop = properties[_i];
        agent.set(prop[0], prop[1]);
      }
      this.env.addAgent(agent);
      return agent.chase = function(agentDistance) {
        var directionRelativeToMe, directionToAgent, directionToMove, speed;
        directionToAgent = this._direction(this.getLocation(), agentDistance.agent.getLocation());
        directionRelativeToMe = ExtMath.normalizeRads(directionToAgent - this.get('direction'));
        directionToMove = this.get('direction') + (directionRelativeToMe / 5);
        this.set('direction', directionToMove);
        speed = Math.min(this.get('speed'), Math.sqrt(agentDistance.distanceSq));
        return this.move(speed);
      };
    },
    preload: ["images/agents/rabbit-small.json", "images/agents/rabbit-medium.json", "images/agents/rabbit-big.json", "images/environments/grass-field.png"]
  };

  window.onload = function() {
    return helpers.preload([model, env, plantSpecies], function() {
      return model.run();
    });
  };

}).call(this);
