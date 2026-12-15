(function() {
  require.register("species/hawks", function(exports, require, module) {
    var BasicAnimal, Species, Trait;
    Species = require('models/species');
    BasicAnimal = require('models/agents/basic-animal');
    Trait = require('models/trait');
    return module.exports = new Species({
      speciesName: "hawks",
      agentClass: BasicAnimal,
      defs: {
        CHANCE_OF_MUTATION: 0,
        INFO_VIEW_SCALE: 1,
        MATURITY_AGE: 15,
        MAX_AGE: 10000
      },
      traits: [
        new Trait({
          name: 'speed',
          "default": 80
        }), new Trait({
          name: 'prey',
          "default": [
            {
              name: 'rabbits'
            }
          ]
        }), new Trait({
          name: 'vision distance',
          "default": 150
        }), new Trait({
          name: 'eating distance',
          "default": 50
        }), new Trait({
          name: 'mating distance',
          "default": 50
        }), new Trait({
          name: 'max offspring',
          "default": 3
        }), new Trait({
          name: 'resource consumption rate',
          "default": 10
        }), new Trait({
          name: 'metabolism',
          "default": 0.5
        }), new Trait({
          name: 'wings',
          "default": 0
        })
      ],
      imageProperties: {
        rotate: true,
        initialRotationDirection: -1.5708
      },
      imageRules: [
        {
          name: 'hawk',
          rules: [
            {
              image: {
                animations: [
                  {
                    path: "images/agents/hawk.json",
                    movement: "stop",
                    animationName: "hawk-strike",
                    length: 1
                  }, {
                    path: "images/agents/hawk.json",
                    movement: "walk",
                    animationName: "hawk-strike",
                    length: 1
                  }
                ],
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0.5
                }
              },
              useIf: function(agent) {
                return agent.get('current behavior') === BasicAnimal.BEHAVIOR.EATING || agent.get('wings') === 1;
              }
            }, {
              image: {
                animations: [
                  {
                    path: "images/agents/hawk.json",
                    movement: "stop",
                    animationName: "hawk-soar",
                    length: 4,
                    frameRate: 6,
                    loop: true
                  }, {
                    path: "images/agents/hawk.json",
                    movement: "walk",
                    animationName: "hawk-soar",
                    length: 4,
                    frameRate: 6,
                    loop: true
                  }
                ],
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0.5
                }
              }
            }
          ]
        }
      ]
    });
  });

}).call(this);
