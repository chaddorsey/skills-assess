(function() {
  require.register("species/white-brown-rabbits", function(exports, require, module) {
    var BasicAnimal, Species, Trait;
    Species = require('models/species');
    BasicAnimal = require('models/agents/basic-animal');
    Trait = require('models/trait');
    return module.exports = new Species({
      speciesName: "rabbits",
      agentClass: BasicAnimal,
      defs: {
        MAX_HEALTH: 1,
        MATURITY_AGE: 20,
        CHANCE_OF_MUTATION: 0,
        INFO_VIEW_SCALE: 2.5,
        INFO_VIEW_PROPERTIES: {
          "Color: ": 'color'
        }
      },
      traits: [
        new Trait({
          name: 'speed',
          "default": 30
        }), new Trait({
          name: 'prey',
          "default": [
            {
              name: 'fast plants'
            }
          ]
        }), new Trait({
          name: 'predator',
          "default": [
            {
              name: 'hawks'
            }, {
              name: 'foxes'
            }
          ]
        }), new Trait({
          name: 'color',
          possibleValues: ['white', 'brown']
        }), new Trait({
          name: 'vision distance',
          "default": 200
        }), new Trait({
          name: 'eating distance',
          "default": 50
        }), new Trait({
          name: 'mating distance',
          "default": 50
        }), new Trait({
          name: 'max offspring',
          "default": 6
        }), new Trait({
          name: 'resource consumption rate',
          "default": 35
        }), new Trait({
          name: 'metabolism',
          "default": 0.5
        })
      ],
      imageProperties: {
        initialFlipDirection: "right"
      },
      imageRules: [
        {
          name: 'rabbit',
          rules: [
            {
              image: {
                animations: [
                  {
                    path: "images/agents/rabbit-white.json",
                    movement: "stop",
                    animationName: "rabbit-white-stop",
                    length: 1
                  }, {
                    path: "images/agents/rabbit-white.json",
                    movement: "walk",
                    animationName: "rabbit-white-walk",
                    length: 5,
                    frameRate: 12,
                    loop: true
                  }
                ],
                scale: 0.2,
                anchor: {
                  x: 0.5,
                  y: 0.47
                }
              },
              useIf: function(agent) {
                return agent.get('color') === 'white';
              }
            }, {
              image: {
                animations: [
                  {
                    path: "images/agents/rabbit-brown.json",
                    movement: "stop",
                    animationName: "rabbit-brown-stop",
                    length: 1
                  }, {
                    path: "images/agents/rabbit-brown.json",
                    movement: "walk",
                    animationName: "rabbit-brown-walk",
                    length: 5,
                    frameRate: 12,
                    loop: true
                  }
                ],
                scale: 0.2,
                anchor: {
                  x: 0.5,
                  y: 0.47
                }
              },
              useIf: function(agent) {
                return agent.get('color') === 'brown';
              }
            }
          ]
        }
      ]
    });
  });

}).call(this);
