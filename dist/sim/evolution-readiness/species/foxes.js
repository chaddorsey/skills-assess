(function() {
  require.register("species/foxes", function(exports, require, module) {
    var BasicAnimal, Species, Trait;
    Species = require('models/species');
    BasicAnimal = require('models/agents/basic-animal');
    Trait = require('models/trait');
    return module.exports = new Species({
      speciesName: "foxes",
      agentClass: BasicAnimal,
      defs: {
        CHANCE_OF_MUTATION: 0,
        INFO_VIEW_SCALE: 1
      },
      traits: [
        new Trait({
          name: 'speed',
          "default": 60
        }), new Trait({
          name: 'prey',
          "default": [
            {
              name: 'rabbits'
            }
          ]
        }), new Trait({
          name: 'vision distance',
          "default": 300
        }), new Trait({
          name: 'eating distance',
          "default": 50
        }), new Trait({
          name: 'mating distance',
          "default": 50
        }), new Trait({
          name: 'max offspring',
          "default": 2
        }), new Trait({
          name: 'resource consumption rate',
          "default": 10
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
          name: 'fox',
          rules: [
            {
              image: {
                animations: [
                  {
                    path: "images/agents/fox.json",
                    movement: "stop",
                    animationName: "fox-stop",
                    length: 1
                  }, {
                    path: "images/agents/fox.json",
                    movement: "walk",
                    animationName: "fox-walk",
                    length: 5,
                    frameRate: 12,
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
