(function() {
  var Agent, BasicAnimal, Environment, Events, Interactive, Rule, Species, ToolButton, Trait, env, hawkSpecies, helpers, plantSpecies, rabbitSpecies;

  helpers = require('helpers');

  Environment = require('models/environment');

  Species = require('models/species');

  Agent = require('models/agent');

  Rule = require('models/rule');

  Trait = require('models/trait');

  Interactive = require('ui/interactive');

  Events = require('events');

  ToolButton = require('ui/tool-button');

  BasicAnimal = require('models/agents/basic-animal');

  plantSpecies = require('species/fast-plants-roots');

  rabbitSpecies = require('species/white-brown-rabbits');

  hawkSpecies = require('species/hawks');

  env = require('environments/open');

  window.model = {
    run: function() {
      rabbitSpecies.defs.MATURITY_AGE = 35;
      rabbitSpecies.defs.MAX_AGE = 4000;
      this.interactive = new Interactive({
        environment: env,
        speedSlider: false,
        addOrganismButtons: [
          {
            species: plantSpecies,
            imagePath: "images/agents/grass-tall.png",
            traits: [
              new Trait({
                name: 'resource consumption rate',
                "default": 2
              })
            ],
            limit: 4000,
            scatter: 400,
            showRemoveButton: true
          }, {
            species: rabbitSpecies,
            imagePath: "images/agents/button-rabbit-white.png",
            traits: [
              new Trait({
                name: "maturity age",
                "default": 2000
              }), new Trait({
                name: "mating desire bonus",
                "default": -12
              }), new Trait({
                name: "fear bonus",
                "default": -200
              }), new Trait({
                name: "hunger bonus",
                "default": -15
              }), new Trait({
                name: "age",
                min: 1,
                max: 25
              }), new Trait({
                name: "resource consumption rate",
                "default": 10
              }), new Trait({
                name: "min offspring",
                "default": 1
              }), new Trait({
                name: "max offspring",
                "default": 3
              }), new Trait({
                name: "metabolism",
                "default": 0.6
              }), new Trait({
                name: "chance of being seen",
                "default": 0.3
              }), new Trait({
                name: "mating distance",
                "default": 900
              }), new Trait({
                name: "vision distance",
                "default": 1000
              }), new Trait({
                name: "color",
                "default": "white"
              })
            ],
            limit: 150,
            scatter: 50,
            showRemoveButton: true
          }, {
            species: hawkSpecies,
            imagePath: "images/agents/button-hawk.png",
            traits: [
              new Trait({
                name: "age",
                min: 1,
                max: 10
              }), new Trait({
                name: "mating desire bonus",
                "default": -25
              }), new Trait({
                name: "min offspring",
                "default": 0
              }), new Trait({
                name: "max offspring",
                "default": 1
              }), new Trait({
                name: "mating distance",
                "default": 340
              }), new Trait({
                name: "eating distance",
                "default": 150
              }), new Trait({
                name: "vision distance",
                "default": 1000
              }), new Trait({
                name: "metabolism",
                "default": 1
              })
            ],
            limit: 15,
            scatter: 5,
            showRemoveButton: true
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
      this.hawkSpecies = hawkSpecies;
      return this.rabbitSpecies = rabbitSpecies;
    },
    setupGraph: function() {
      var outputOptions;
      outputOptions = {
        title: "Number of organisms",
        xlabel: "Time (s)",
        ylabel: "Number of organisms",
        xmax: 30,
        xmin: 0,
        ymax: 50,
        ymin: 0,
        xTickCount: 10,
        yTickCount: 10,
        xFormatter: "2d",
        yFormatter: "2d",
        realTime: false,
        fontScaleRelativeToParent: true,
        sampleInterval: Environment.DEFAULT_RUN_LOOP_DELAY / 1000,
        dataType: 'samples',
        dataColors: [[0, 170, 0], [153, 153, 187], [163, 31, 5], [222, 183, 9]]
      };
      this.outputGraph = LabGrapher('#graph', outputOptions);
      Events.addEventListener(Environment.EVENTS.RESET, (function(_this) {
        return function() {
          return _this.outputGraph.reset();
        };
      })(this));
      return Events.addEventListener(Environment.EVENTS.STEP, (function(_this) {
        return function() {
          return _this.outputGraph.addSamples(_this._countOrganisms());
        };
      })(this));
    },
    _countOrganisms: function() {
      var a, hawks, plants, rabbits, _i, _len, _ref;
      plants = 0;
      rabbits = 0;
      hawks = 0;
      _ref = this.env.agents;
      for (_i = 0, _len = _ref.length; _i < _len; _i++) {
        a = _ref[_i];
        switch (a.species) {
          case this.plantSpecies:
            plants++;
            break;
          case this.rabbitSpecies:
            rabbits++;
            break;
          case this.hawkSpecies:
            hawks++;
        }
      }
      return [plants, rabbits, hawks];
    },
    _showMessage: function(message, callback) {
      return helpers.showMessage(message, this.env.getView().view.parentElement, callback);
    },
    _agentsOfSpecies: function(species) {
      var a, set, _i, _len, _ref;
      set = [];
      _ref = this.env.agents;
      for (_i = 0, _len = _ref.length; _i < _len; _i++) {
        a = _ref[_i];
        if (a.species === species) {
          set.push(a);
        }
      }
      return set;
    },
    _addedHawks: false,
    _hawksAreDead: false,
    _hawksRemoved: false,
    _addedRabbits: false,
    _rabbitsAreDead: false,
    _rabbitsRemoved: false,
    _endMessageShown: false,
    _timeOfExtinction: 0,
    setupPopulationControls: function() {
      Events.addEventListener(Environment.EVENTS.STEP, (function(_this) {
        return function() {
          var allGrass, allHawks, allRabbits;
          allGrass = _this._agentsOfSpecies(_this.plantSpecies);
          allRabbits = _this._agentsOfSpecies(_this.rabbitSpecies);
          allHawks = _this._agentsOfSpecies(_this.hawkSpecies);
          _this._checkExtinction(allRabbits, allHawks);
          _this._checkGrass(allGrass);
          _this._checkPredators(allHawks);
          _this._checkRabbits(allRabbits);
          if ((_this.env.date + 1) % 400 === 0) {
            return _this._showEndMessage();
          }
        };
      })(this));
      Events.addEventListener(Environment.EVENTS.RESET, (function(_this) {
        return function() {
          if (!_this._endMessageShown) {
            _this._showEndMessage();
          }
          _this._hawksRemoved = _this._rabbitsRemoved = _this._hawksAreDead = _this._rabbitsAreDead = _this._endMessageShown = _this._addedRabbits = _this._addedHawks = false;
          return _this._timeOfExtinction = 0;
        };
      })(this));
      return Events.addEventListener(Environment.EVENTS.USER_REMOVED_AGENTS, (function(_this) {
        return function(evt) {
          var species;
          species = evt.detail.species;
          if (species === _this.hawkSpecies) {
            return _this._hawksRemoved = true;
          } else if (species === _this.rabbitSpecies) {
            return _this._rabbitsRemoved = true;
          }
        };
      })(this));
    },
    _showEndMessage: function() {
      var popupText;
      popupText = "If you've been able to discover what happens in the model, you can continue on.\n\n" + "If not, you can keep running the model, or reset it if you want to run a new model.";
      this._showMessage(popupText);
      this.env.stop();
      return this._endMessageShown = true;
    },
    _checkExtinction: function(allRabbits, allHawks) {
      if (allRabbits.length > 0) {
        this._addedRabbits = true;
        this._rabbitsRemoved = false;
        this._rabbitsAreDead = false;
      }
      if (allHawks.length > 0) {
        this._addedHawks = true;
        this._hawksRemoved = false;
        this._hawksAreDead = false;
      }
      if (this._hawksAreDead || this._rabbitsAreDead) {
        if (this.env.date === (this._timeOfExtinction + 50)) {
          if ((this._hawksAreDead && !this._hawksRemoved) || (this._rabbitsAreDead && !this._rabbitsRemoved)) {
            return this._showEndMessage();
          }
        }
      } else if (this._addedRabbits) {
        if (allRabbits.length === 0) {
          this._rabbitsAreDead = true;
          return this._timeOfExtinction = this.env.date;
        }
      }
    },
    _setProperty: function(agents, property, value) {
      var agent, _i, _len, _results;
      _results = [];
      for (_i = 0, _len = agents.length; _i < _len; _i++) {
        agent = agents[_i];
        _results.push(agent.set(property, value));
      }
      return _results;
    },
    _checkPredators: function(allHawks) {
      if (allHawks.length > 17) {
        this._setProperty(allHawks, "min offspring", 0);
        this._setProperty(allHawks, "max offspring", 0);
        return this._setProperty(allHawks, "metabolism", 3);
      } else if (allHawks.length > 14) {
        this._setProperty(allHawks, "min offspring", 0);
        this._setProperty(allHawks, "max offspring", 1);
        return this._setProperty(allHawks, "metabolism", 0.2);
      } else if (allHawks.length < 8) {
        this._setProperty(allHawks, "min offspring", 0);
        this._setProperty(allHawks, "max offspring", 2);
        return this._setProperty(allHawks, "metabolism", 0.1);
      } else {
        this._setProperty(allHawks, "min offspring", 0);
        this._setProperty(allHawks, "max offspring", 2);
        return this._setProperty(allHawks, "metabolism", 0.2);
      }
    },
    _checkRabbits: function(allRabbits) {
      if (allRabbits.length > 60) {
        this._setProperty(allRabbits, "min offspring", 0);
        this._setProperty(allRabbits, "max offspring", 1);
        this._setProperty(allRabbits, "metabolism", 2);
        this._setProperty(allRabbits, "chance of being seen", 0.3);
        return this._setProperty(allRabbits, "mating desire bonus", -15);
      } else if (allRabbits.length < 40) {
        this._setProperty(allRabbits, "min offspring", 3);
        this._setProperty(allRabbits, "max offspring", 6);
        this._setProperty(allRabbits, "metabolism", 2);
        this._setProperty(allRabbits, "chance of being seen", 0.001);
        return this._setProperty(allRabbits, "mating desire bonus", 15);
      } else if (allRabbits.length < 30) {
        this._setProperty(allRabbits, "min offspring", 4);
        this._setProperty(allRabbits, "max offspring", 7);
        this._setProperty(allRabbits, "metabolism", 1);
        this._setProperty(allRabbits, "chance of being seen", 0.0005);
        return this._setProperty(allRabbits, "mating desire bonus", 50);
      } else {
        this._setProperty(allRabbits, "min offspring", 1);
        this._setProperty(allRabbits, "max offspring", 4);
        this._setProperty(allRabbits, "metabolism", 2);
        this._setProperty(allRabbits, "chance of being seen", 0.01);
        return this._setProperty(allRabbits, "mating desire bonus", -12);
      }
    },
    _checkGrass: function(allGrass) {
      var i, plant, _i, _ref, _results;
      if (allGrass.length > 720) {
        this._setProperty(allGrass, "max offspring", 1);
        this._setProperty(allGrass, "growth rate", 0.0002);
      } else if (allGrass.length > 620) {
        this._setProperty(allGrass, "max offspring", 1);
        this._setProperty(allGrass, "growth rate", 0.0005);
      } else if (allGrass.length > 400) {
        this._setProperty(allGrass, "max offspring", 2);
        this._setProperty(allGrass, "growth rate", 0.001);
      } else if (allGrass.length < 100) {
        this._setProperty(allGrass, "max offspring", 3);
        this._setProperty(allGrass, "growth rate", 0.003);
      } else {
        this._setProperty(allGrass, "max offspring", 3);
        this._setProperty(allGrass, "growth rate", 0.003);
      }
      if (allGrass.length < 60) {
        _results = [];
        for (i = _i = 1, _ref = Math.ceil(Math.random() * 2); 1 <= _ref ? _i <= _ref : _i >= _ref; i = 1 <= _ref ? ++_i : --_i) {
          plant = plantSpecies.createAgent();
          plant.setLocation(this.env.randomLocation());
          _results.push(this.env.addAgent(plant));
        }
        return _results;
      }
    },
    preload: ["images/agents/grass-tall.png", "images/agents/button-rabbit-white.png", "images/agents/button-hawk.png"]
  };

  window.onload = function() {
    return helpers.preload([model, env, plantSpecies, rabbitSpecies, hawkSpecies], function() {
      model.run();
      model.setupGraph();
      return model.setupPopulationControls();
    });
  };

}).call(this);
