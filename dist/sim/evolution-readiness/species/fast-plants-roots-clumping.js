(function() {
  require.register("species/fast-plants-roots", function(exports, require, module) {
    var FastPlant, Species, Trait;
    Species = require('models/species');
    FastPlant = require('models/agents/fast-plant');
    Trait = require('models/trait');
    return module.exports = new Species({
      speciesName: "fast plants",
      agentClass: FastPlant,
      defs: {
        CHANCE_OF_MUTATION: 0,
        MATURITY_AGE: 14,
        INFO_VIEW_SCALE: 2.5
      },
      traits: [
        new Trait({
          name: "growth rate",
          "default": 0.004,
          float: true
        }), new Trait({
          name: "max offspring",
          "default": 3
        }), new Trait({
          name: "max offspring distance",
          "default": 50
        }), new Trait({
          name: "roots",
          possibleValues: [1, 2, 3],
          "default": 2
        }), new Trait({
          name: "food quantity",
          "default": 100
        })
      ],
      imageRules: [
        {
          name: 'plant',
          rules: [
            {
              image: {
                path: "images/agents/grass-clump-small.png",
                scale: 0.6,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('roots') === 1 && agent.get('chance of survival') > 0.999;
              }
            }, {
              image: {
                path: "images/agents/grass-clump-small-dry.png",
                scale: 0.6,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('roots') === 1 && agent.get('chance of survival') <= 0.999;
              }
            }, {
              image: {
                path: "images/agents/grass-clump-medium.png",
                scale: 0.6,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('roots') === 2 && agent.get('chance of survival') > 0.999;
              }
            }, {
              image: {
                path: "images/agents/grass-clump-medium-dry.png",
                scale: 0.6,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('roots') === 2 && agent.get('chance of survival') <= 0.999;
              }
            }, {
              image: {
                path: "images/agents/grass-clump-tall.png",
                scale: 0.6,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('roots') === 3;
              }
            }
          ]
        }
      ]
    });
  });

}).call(this);
