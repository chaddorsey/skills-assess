(function() {
  require.register("species/varied-rabbits", function(exports, require, module) {
    var BasicAnimal, Species, Trait;
    Species = require('models/species');
    BasicAnimal = require('models/agents/basic-animal');
    Trait = require('models/trait');
    return module.exports = new Species({
      speciesName: "rabbits",
      agentClass: BasicAnimal,
      defs: {
        MAX_HEALTH: 1,
        MATURITY_AGE: 10,
        CHANCE_OF_MUTATION: 0,
        INFO_VIEW_SCALE: 2.5
      },
      traits: [
        new Trait({
          name: 'speed',
          "default": 30
        }), new Trait({
          name: 'prey',
          "default": []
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
          name: 'vision distance',
          "default": 200
        }), new Trait({
          name: 'eating distance',
          "default": 50
        }), new Trait({
          name: 'mating distance',
          "default": 100
        }), new Trait({
          name: 'max offspring',
          "default": 6
        }), new Trait({
          name: 'resource consumption rate',
          "default": 35
        }), new Trait({
          name: 'metabolism',
          "default": 0.5
        }), new Trait({
          name: 'bubble showing',
          possibleValues: ['love', 'food', 'fear', 'none'],
          "default": 'none'
        }), new Trait({
          name: 'glow',
          possibleValues: [true, false],
          "default": false
        }), new Trait({
          name: 'size',
          possibleValues: [1, 2, 3]
        })
      ],
      imageProperties: {
        initialFlipDirection: "right"
      },
      imageRules: [
        {
          name: 'glow',
          contexts: ['environment'],
          rules: [
            {
              image: {
                path: "images/agents/rabbit-small-glow.png",
                scale: 0.2,
                anchor: {
                  x: 0.5,
                  y: 0.478
                }
              },
              useIf: function(agent) {
                return agent.get('glow') && agent.get('size') === 1;
              }
            }, {
              image: {
                path: "images/agents/rabbit-medium-glow.png",
                scale: 0.2,
                anchor: {
                  x: 0.5,
                  y: 0.477
                }
              },
              useIf: function(agent) {
                return agent.get('glow') && agent.get('size') === 2;
              }
            }, {
              image: {
                path: "images/agents/rabbit-big-glow.png",
                scale: 0.2,
                anchor: {
                  x: 0.5,
                  y: 0.476
                }
              },
              useIf: function(agent) {
                return agent.get('glow') && agent.get('size') === 3;
              }
            }
          ]
        }, {
          name: 'rabbit',
          rules: [
            {
              image: {
                animations: [
                  {
                    path: "images/agents/rabbit-small.json",
                    movement: "stop",
                    animationName: "rabbit-small-stop",
                    length: 1
                  }, {
                    path: "images/agents/rabbit-small.json",
                    movement: "walk",
                    animationName: "rabbit-small-walk",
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
                return agent.get('size') === 1;
              }
            }, {
              image: {
                animations: [
                  {
                    path: "images/agents/rabbit-medium.json",
                    movement: "stop",
                    animationName: "rabbit-medium-stop",
                    length: 1
                  }, {
                    path: "images/agents/rabbit-medium.json",
                    movement: "walk",
                    animationName: "rabbit-medium-walk",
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
                return agent.get('size') === 2;
              }
            }, {
              image: {
                animations: [
                  {
                    path: "images/agents/rabbit-big.json",
                    movement: "stop",
                    animationName: "rabbit-big-stop",
                    length: 1
                  }, {
                    path: "images/agents/rabbit-big.json",
                    movement: "walk",
                    animationName: "rabbit-big-walk",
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
                return agent.get('size') === 3;
              }
            }
          ]
        }, {
          name: 'thought bubble',
          contexts: ['environment'],
          rules: [
            {
              image: {
                path: "images/agents/bubble-food.png",
                scale: 0.7,
                anchor: {
                  x: 0.77,
                  y: 1
                },
                position: {
                  y: -16
                }
              },
              useIf: function(agent) {
                return agent.get('bubble showing') === 'food';
              }
            }
          ]
        }
      ]
    });
  });

}).call(this);
