(function() {
  var Agent, Environment, Events, Interactive, Rule, Species, ToolButton, Trait, addClass, env, helpers, plantSpecies, removeClass;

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

  env = require('environments/desert');

  addClass = function(el, className) {
    var all, current, found, i;
    if (el.classList) {
      return el.classList.add(className);
    } else {
      current = el.className;
      found = false;
      all = current.split(' ');
      i = 0;
      while (i < all.length && !found) {
        found = all[i] === className;
        i++;
      }
      if (!found) {
        if (current === '') {
          return el.className = className;
        } else {
          return el.className += ' ' + className;
        }
      }
    }
  };

  removeClass = function(el, className) {
    if (el.classList) {
      return el.classList.remove(className);
    } else {
      return el.className = el.className.replace(new RegExp('(^|\\b)' + className.split(' ').join('|') + '(\\b|$)', 'gi'), ' ');
    }
  };

  window.model = {
    startTime: 0,
    previousTime: 0,
    showMessage: function(message, callback) {
      return helpers.showMessage(message, this.env.getView().view.parentElement, callback);
    },
    run: function() {
      this.interactive = new Interactive({
        environment: env,
        speedSlider: false,
        addOrganismButtons: [
          {
            species: plantSpecies,
            imagePath: "images/agents/grass-medium.png",
            traits: [
              new Trait({
                name: "roots",
                possibleValues: [1, 2, 3]
              })
            ],
            limit: 60,
            scatter: 60
          }
        ],
        toolButtons: []
      });
      document.getElementById('environment').appendChild(this.interactive.getEnvironmentPane());
      this.env = env;
      env.depthPerception = true;
      this.plantSpecies = plantSpecies;
      this._reset();
      return Events.addEventListener(Environment.EVENTS.RESET, (function(_this) {
        return function() {
          return _this._reset();
        };
      })(this));
    },
    _reset: function() {
      var popup;
      this.startTime = 0;
      this.previousTime = 0;
      model.interactive.toolbar.organismButtons[0].disable();
      popup = document.getElementById("modal-popup");
      removeClass(popup, "hidden");
      return this._setTime(0);
    },
    setRain: function() {
      var indicatorLevel, indicatorMin, popup, waterLevel, waterLevelIndicator, waterLevelName, waterLevels;
      waterLevels = {
        Most: 10,
        Medium: 8.5,
        Least: 6.7
      };
      waterLevelName = document.getElementById("water-level-select").value;
      waterLevel = waterLevels[waterLevelName];
      this._setEnvironmentProperty('water', waterLevel, true);
      waterLevelIndicator = document.getElementById('water-level-indicator');
      indicatorMin = 6;
      indicatorLevel = (waterLevel - indicatorMin) * (10 / 4);
      waterLevelIndicator.style.height = "" + (indicatorLevel * 10) + "%";
      popup = document.getElementById("modal-popup");
      addClass(popup, "hidden");
      return model.interactive.toolbar.organismButtons[0].reset();
    },
    _setTime: function(time) {
      return document.getElementById("time").innerHTML = time;
    },
    chartData: null,
    chart: null,
    setupCharts: function() {
      var options, updateCharts;
      this.chartData = new google.visualization.DataTable();
      this.chartData.addColumn('string', 'Plant types');
      this.chartData.addColumn('number', 'Number of plants');
      this.chartData.addColumn({
        type: 'string',
        role: 'style'
      });
      this.chartData.addRows([["Small", 0, "color: #00FF00"], ["Medium", 0, "color: #00CC00"], ["Big", 0, "color: #008800"]]);
      options = {
        title: 'Grass',
        hAxis: {
          title: 'Grass types'
        },
        vAxis: {
          title: 'Number of plants',
          minValue: 0,
          maxValue: 50,
          gridlines: {
            count: 6
          }
        },
        legend: {
          position: 'none'
        },
        width: 300,
        height: 250
      };
      this.chart = new google.visualization.ColumnChart(document.getElementById('chart'));
      this.chart.draw(this.chartData, options);
      updateCharts = (function(_this) {
        return function() {
          var agent, counts, i, _i, _j, _len, _ref;
          counts = [0, 0, 0, 0];
          _ref = _this.env.agents;
          for (_i = 0, _len = _ref.length; _i < _len; _i++) {
            agent = _ref[_i];
            counts[agent.get('roots')] += 1;
          }
          for (i = _j = 0; _j <= 2; i = ++_j) {
            _this.chartData.setValue(i, 1, counts[i + 1]);
          }
          return _this.chart.draw(_this.chartData, options);
        };
      })(this);
      Events.addEventListener(Environment.EVENTS.STEP, updateCharts);
      return $(".button:nth-child(3)").on('click', updateCharts);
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
    setupTimer: function() {
      var that;
      that = this;
      Events.addEventListener(Environment.EVENTS.STEP, function() {
        var timePassed;
        if (that.startTime) {
          timePassed = (window.performance.now() - that.startTime) / 1000 + that.previousTime;
          return that._setTime(Math.floor(timePassed));
        } else {
          if (that.env.agents.length && that.env._isRunning) {
            return that.startTime = window.performance.now();
          }
        }
      });
      return Events.addEventListener(Environment.EVENTS.STOP, function() {
        var timePassed;
        that.previousTime += timePassed = (window.performance.now() - that.startTime) / 1000;
        return that.startTime = 0;
      });
    },
    _setAgentProperty: function(agents, prop, val) {
      var a, _i, _len, _results;
      _results = [];
      for (_i = 0, _len = agents.length; _i < _len; _i++) {
        a = agents[_i];
        _results.push(a.set(prop, val));
      }
      return _results;
    },
    _setAgentProperty: function(agents, prop, val) {
      var a, _i, _len, _results;
      _results = [];
      for (_i = 0, _len = agents.length; _i < _len; _i++) {
        a = agents[_i];
        _results.push(a.set(prop, val));
      }
      return _results;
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
      return this.env.addAgent(agent);
    },
    setupPopulationMonitoring: function() {
      return Events.addEventListener(Environment.EVENTS.STEP, (function(_this) {
        return function() {
          return _this._setPlantGrowthRate();
        };
      })(this));
    },
    _setPlantGrowthRate: function() {
      var allPlants, plant, rootSize, varieties, variety, _i, _j, _len, _len1, _results;
      allPlants = this._agentsOfSpecies(this.plantSpecies);
      varieties = [[], [], [], [], [], []];
      for (_i = 0, _len = allPlants.length; _i < _len; _i++) {
        plant = allPlants[_i];
        rootSize = plant.get("roots");
        varieties[rootSize].push(plant);
      }
      _results = [];
      for (_j = 0, _len1 = varieties.length; _j < _len1; _j++) {
        variety = varieties[_j];
        _results.push(this._setGrowthRateForVariety(variety));
      }
      return _results;
    },
    _setGrowthRateForVariety: function(plants) {
      var growthRate, health, plant, _i, _len, _results;
      if (plants.length > 0) {
        growthRate = 0.004;
        health = plants[0].get("chance of survival");
        if (health > 0.999) {
          if (plants.length > 220) {
            growthRate = 0;
          } else if (plants.length > 180) {
            growthRate = 0.001;
          } else if (plants.length > 160) {
            growthRate = 0.002;
          } else if (plants.length > 110) {
            growthRate = 0.0025;
          }
        } else {
          if (plants.length > 49) {
            growthRate = 0;
          }
        }
        _results = [];
        for (_i = 0, _len = plants.length; _i < _len; _i++) {
          plant = plants[_i];
          _results.push(plant.set("growth rate", growthRate));
        }
        return _results;
      }
    },
    preload: ["images/environments/grass-field.png"]
  };

  window.onload = function() {
    return helpers.preload([model, env, plantSpecies], function() {
      model.run();
      model.setupTimer();
      model.setupCharts();
      return model.setupPopulationMonitoring();
    });
  };

}).call(this);
