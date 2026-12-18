(function() {
  require.register("species/white-rabbits", function(exports, require, module) {
    var BasicAnimal, FastPlant, Species, Trait;
    Species = require('models/species');
    BasicAnimal = require('models/agents/basic-animal');
    FastPlant = require('models/agents/fast-plant');
    Trait = require('models/trait');
    return module.exports = new Species({
      speciesName: "rabbits",
      agentClass: BasicAnimal,
      defs: {
        CHANCE_OF_MUTATION: 0,
        INFO_VIEW_SCALE: 1
      },
      traits: [
        new Trait({
          name: 'speed',
          "default": 10
        }), new Trait({
          name: 'prey',
          "default": [
            {
              name: 'fast plants'
            }
          ]
        }), new Trait({
          name: 'vision distance',
          "default": 150
        }), new Trait({
          name: 'eating distance',
          "default": 30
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
          name: 'is selected',
          possibleValues: [true, false],
          "default": false
        }), new Trait({
          name: 'type',
          possibleValues: ['slow', 'fast'],
          "default": 'slow'
        })
      ],
      imageProperties: {
        initialFlipDirection: "right"
      },
      imageRules: [
        {
          name: 'white rabbit',
          rules: [
            {
              image: {
                animations: [
                  {
                    path: "images/agents/rabbit-fast.json",
                    movement: "stop",
                    animationName: "rabbit-fast-stop",
                    length: 1
                  }, {
                    path: "images/agents/rabbit-fast.json",
                    movement: "walk",
                    animationName: "rabbit-fast-walk",
                    length: 5,
                    frameRate: 12,
                    loop: true
                  }
                ],
                scale: 0.7,
                anchor: {
                  x: 0.5,
                  y: 0.47
                }
              },
              useIf: function(agent) {
                return agent.get('current behavior') !== BasicAnimal.BEHAVIOR.HIDING && agent.get('type') === 'fast';
              }
            }, {
              image: {
                animations: [
                  {
                    path: "images/agents/rabbit-selected.json",
                    movement: "stop",
                    animationName: "rabbit-selected-stop",
                    length: 1
                  }, {
                    path: "images/agents/rabbit-selected.json",
                    movement: "walk",
                    animationName: "rabbit-selected-walk",
                    length: 5,
                    frameRate: 12,
                    loop: true
                  }
                ],
                scale: 0.7,
                anchor: {
                  x: 0.5,
                  y: 0.47
                }
              },
              useIf: function(agent) {
                return agent.get('current behavior') !== BasicAnimal.BEHAVIOR.HIDING && agent.get('is selected');
              }
            }, {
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
                scale: 0.7,
                anchor: {
                  x: 0.5,
                  y: 0.47
                }
              },
              useIf: function(agent) {
                return agent.get('current behavior') !== BasicAnimal.BEHAVIOR.HIDING;
              }
            }
          ]
        }, {
          name: 'thought bubble',
          contexts: ['environment'],
          rules: [
            {
              image: {
                path: "images/agents/bubble-love.png",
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
                return agent.get('bubble showing') === 'love';
              }
            }, {
              image: {
                path: "images/agents/bubble-fear.png",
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
                return agent.get('bubble showing') === 'fear';
              }
            }, {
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
