(function() {
  var Agent, Environment, Events, Interactive, Rule, Species, ToolButton, Trait, env, helpers, plantSpecies;

  helpers = require('helpers');

  Environment = require('models/environment');

  Species = require('models/species');

  Agent = require('models/agent');

  Rule = require('models/rule');

  Trait = require('models/trait');

  Interactive = require('ui/interactive');

  Events = require('events');

  ToolButton = require('ui/tool-button');

  plantSpecies = require('species/varied-plants');

  env = require('environments/sunlight-mountain');

  window.model = {
    emptyBarriers: [[0, 0, 42, 520], [558, 0, 42, 520]],
    run: function() {
      this.interactive = new Interactive({
        environment: env,
        speedSlider: true,
        addOrganismButtons: [
          {
            limit: 40,
            species: plantSpecies,
            imagePath: "images/agents/seedpack-6.png",
            traits: [
              new Trait({
                name: "size",
                "default": 5
              }), new Trait({
                name: "root size",
                "default": 5
              })
            ]
          }
        ],
        toolButtons: [
          {
            type: ToolButton.INFO_TOOL
          }
        ]
      });
      document.getElementById('environment').appendChild(this.interactive.getEnvironmentPane());
      this.env = env;
      this.plantSpecies = plantSpecies;
      return Events.addEventListener(Environment.EVENTS.STEP, (function(_this) {
        return function() {
          var numPlants, plant, _i, _j, _k, _l, _len, _len1, _len2, _len3, _ref, _ref1, _ref2, _ref3, _results, _results1, _results2, _results3;
          numPlants = _this.env.agents.length;
          if (numPlants > 500) {
            _ref = _this.env.agents;
            _results = [];
            for (_i = 0, _len = _ref.length; _i < _len; _i++) {
              plant = _ref[_i];
              plant.set("min offspring", 0);
              _results.push(plant.set("max offspring", 1));
            }
            return _results;
          } else if (numPlants > 400) {
            _ref1 = _this.env.agents;
            _results1 = [];
            for (_j = 0, _len1 = _ref1.length; _j < _len1; _j++) {
              plant = _ref1[_j];
              plant.set("min offspring", 0);
              _results1.push(plant.set("max offspring", 2));
            }
            return _results1;
          } else if (numPlants > 250) {
            _ref2 = _this.env.agents;
            _results2 = [];
            for (_k = 0, _len2 = _ref2.length; _k < _len2; _k++) {
              plant = _ref2[_k];
              plant.set("min offspring", 0);
              _results2.push(plant.set("max offspring", 3));
            }
            return _results2;
          } else {
            _ref3 = _this.env.agents;
            _results3 = [];
            for (_l = 0, _len3 = _ref3.length; _l < _len3; _l++) {
              plant = _ref3[_l];
              plant.set("min offspring", 1);
              _results3.push(plant.set("max offspring", 3));
            }
            return _results3;
          }
        };
      })(this));
    },
    preload: ["images/agents/seedpack-10.png", "images/environments/mountains-1.png"]
  };

  window.onload = function() {
    return helpers.preload([model, env, plantSpecies], function() {
      return model.run();
    });
  };

}).call(this);
