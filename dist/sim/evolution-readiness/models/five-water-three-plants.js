(function() {
  var Agent, Environment, Events, Interactive, Rule, Species, ToolButton, Trait, env, helpers, plantSpecies;

  helpers = require('helpers');

  Environment = require('models/environment');

  Species = require('models/species');

  Agent = require('models/agent');

  Rule = require('models/rule');

  Trait = require('models/trait');

  Interactive = require('ui/interactive');

  ToolButton = require('ui/tool-button');

  Events = require('events');

  plantSpecies = require('species/varied-plants');

  env = require('environments/water-flowerboxes');

  window.model = {
    run: function() {
      plantSpecies.defs.CAN_SEED = false;
      this.interactive = new Interactive({
        environment: env,
        addOrganismButtons: [
          {
            species: plantSpecies,
            imagePath: "images/agents/seedpack-x.png",
            traits: [
              new Trait({
                name: "root size",
                "default": 1
              }), new Trait({
                name: "size",
                "default": 5
              })
            ]
          }, {
            species: plantSpecies,
            imagePath: "images/agents/seedpack-y.png",
            traits: [
              new Trait({
                name: "root size",
                "default": 5
              }), new Trait({
                name: "size",
                "default": 5
              })
            ]
          }, {
            species: plantSpecies,
            imagePath: "images/agents/seedpack-z.png",
            traits: [
              new Trait({
                name: "root size",
                "default": 10
              }), new Trait({
                name: "size",
                "default": 5
              })
            ]
          }
        ],
        toolButtons: [
          {
            type: ToolButton.INFO_TOOL
          }, {
            type: ToolButton.CARRY_TOOL
          }
        ]
      });
      document.getElementById('environment').appendChild(this.interactive.getEnvironmentPane());
      this.env = env;
      return this.plantSpecies = plantSpecies;
    },
    chartData: null,
    chart: null,
    setupChart: function() {
      var options;
      this.chartData = new google.visualization.DataTable();
      this.chartData.addColumn('string', 'Plant Type (Root Size)');
      this.chartData.addColumn('number', 'Flowers');
      this.chartData.addColumn({
        type: 'string',
        role: 'style'
      });
      this.chartData.addRows([["1", 0, "color: #888"], ["2", 0, "color: #888"], ["3", 0, "color: #888"], ["4", 0, "color: #888"], ["5", 0, "color: #888"], ["6", 0, "color: #888"], ["7", 0, "color: #888"], ["8", 0, "color: #888"], ["9", 0, "color: #888"], ["10", 0, "color: #888"]]);
      options = {
        title: 'Number of Flowers',
        hAxis: {
          title: 'Plant Type (Root Size)'
        },
        vAxis: {
          title: 'Flowers',
          minValue: 0,
          maxValue: 10,
          gridlines: {
            count: 6
          }
        },
        legend: {
          position: 'none'
        },
        width: 450,
        height: 360
      };
      this.chart = new google.visualization.ColumnChart(document.getElementById('chart'));
      this.chart.draw(this.chartData, options);
      return Events.addEventListener(Environment.EVENTS.STEP, (function(_this) {
        return function() {
          var agent, counts, i, _i, _j, _k, _len, _ref;
          counts = [];
          for (i = _i = 0; _i <= 10; i = ++_i) {
            counts.push(0);
          }
          _ref = _this.env.agents;
          for (_j = 0, _len = _ref.length; _j < _len; _j++) {
            agent = _ref[_j];
            if (agent.get('has flowers')) {
              counts[agent.get('root size')] += 1;
            }
          }
          for (i = _k = 0; _k <= 9; i = ++_k) {
            _this.chartData.setValue(i, 1, counts[i + 1]);
          }
          if (counts[1] > 10 || counts[5] > 10 || counts[9] > 10) {
            options.vAxis.gridlines.count = -1;
          }
          return _this.chart.draw(_this.chartData, options);
        };
      })(this));
    },
    setupDialogs: function() {
      var messageShown, showMessage;
      messageShown = false;
      showMessage = (function(_this) {
        return function(message) {
          if (!messageShown) {
            helpers.showMessage(message, _this.env.getView().view.parentElement);
            return messageShown = true;
          }
        };
      })(this);
      Events.addEventListener(Environment.EVENTS.RESET, (function(_this) {
        return function() {
          return messageShown = false;
        };
      })(this));
      Events.addEventListener(Environment.EVENTS.AGENT_ADDED, (function(_this) {
        return function(evt) {
          if (evt.detail.agent.get('age') === 0) {
            return messageShown = false;
          }
        };
      })(this));
      return Events.addEventListener(Environment.EVENTS.STEP, (function(_this) {
        return function() {
          var agent, numWilted, numXFlowers, numYFlowers, numZFlowers, roots, _i, _len, _ref;
          numWilted = 0;
          numXFlowers = 0;
          numYFlowers = 0;
          numZFlowers = 0;
          _ref = _this.env.agents;
          for (_i = 0, _len = _ref.length; _i < _len; _i++) {
            agent = _ref[_i];
            if (agent.get('age') <= agent.species.defs.MATURITY_AGE) {
              return;
            }
            if (agent.get("health") < 0.99) {
              numWilted++;
            }
            if (agent.get("has flowers")) {
              roots = agent.get("root size");
              if (roots === 5) {
                numXFlowers++;
              } else if (roots === 10) {
                numYFlowers++;
              } else {
                numZFlowers++;
              }
            }
          }
          if (numXFlowers >= 3 && numYFlowers >= 3 && numZFlowers >= 3) {
            if (numWilted === 0) {
              return showMessage("Good job! All your plants are in the right boxes.<br/>Take a picture of your model and continue on.");
            } else {
              if (numWilted > 1) {
                return showMessage("You've got lots of healthy plants, but still a few wilted ones! Can you work out where they should go?");
              } else {
                return showMessage("You've got lots of healthy plants, but still one wilted one! Can you work out where it should go?");
              }
            }
          } else if (numWilted > 0) {
            if (numWilted > 1) {
              return showMessage("Uh oh, " + numWilted + " of your plants are wilted! Try to find the right environment for them using the Carry button.");
            } else {
              return showMessage("Uh oh, one of your plants is wilted! Try to find the right environment for it using the Carry button.");
            }
          }
        };
      })(this));
    },
    preload: ["images/agents/seedpack-x.png", "images/agents/seedpack-y.png", "images/agents/seedpack-z.png"]
  };

  window.onload = function() {
    return helpers.preload([model, env, plantSpecies], function() {
      model.run();
      model.setupChart();
      return model.setupDialogs();
    });
  };

}).call(this);
