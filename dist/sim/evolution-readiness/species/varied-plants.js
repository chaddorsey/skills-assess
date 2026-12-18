(function() {
  require.register("species/varied-plants", function(exports, require, module) {
    var BasicPlant, Species, Trait;
    Species = require('models/species');
    BasicPlant = require('models/agents/basic-plant');
    Trait = require('models/trait');
    return module.exports = new Species({
      speciesName: "varied plants",
      agentClass: BasicPlant,
      defs: {
        MAX_AGE: 10000,
        MAX_HEALTH: 1,
        SPROUT_AGE: 10,
        MATURITY_AGE: 25,
        CAN_SEED: true,
        IS_ANNUAL: true,
        CHANCE_OF_SEEDING: 0.6,
        CHANCE_OF_MUTATION: 0.2,
        INFO_VIEW_PROPERTIES: {
          "Leaf Size: ": 'size',
          "Root Size: ": 'root size'
        }
      },
      traits: [
        new Trait({
          name: "size",
          min: 1,
          max: 10,
          mutatable: true
        }), new Trait({
          name: "root size",
          min: 1,
          max: 10,
          mutatable: true
        })
      ],
      imageRules: [
        {
          name: 'plant',
          contexts: ['environment', 'info-tool', 'carry-tool'],
          rules: [
            {
              image: {
                path: "images/agents/seed.png",
                scale: 0.5
              },
              useIf: function(agent) {
                return agent.get('age') < this.defs.SPROUT_AGE;
              }
            }, {
              image: {
                path: "images/agents/leaves-1.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 1 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-1.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 1 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-2.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 2 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-2.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 2 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-3.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 3 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-3.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 3 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-4.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 4 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-4.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 4 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-5.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 5 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-5.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 5 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-6.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 6 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-6.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 6 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-7.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 7 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-7.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 7 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-8.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 8 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-8.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 8 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-9.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 9 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-9.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 9 && agent.get('health') <= 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-10.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 10 && agent.get('health') > 0.99;
              }
            }, {
              image: {
                path: "images/agents/leaves-wilted-10.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 1
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 10 && agent.get('health') <= 0.99;
              }
            }
          ]
        }, {
          name: 'roots',
          contexts: ['info-tool', 'carry-tool'],
          rules: [
            {
              image: {
                path: "images/agents/roots-10.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 10;
              }
            }, {
              image: {
                path: "images/agents/roots-9.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 9;
              }
            }, {
              image: {
                path: "images/agents/roots-5.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 5;
              }
            }, {
              image: {
                path: "images/agents/roots-8.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 8;
              }
            }, {
              image: {
                path: "images/agents/roots-7.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 7;
              }
            }, {
              image: {
                path: "images/agents/roots-6.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 6;
              }
            }, {
              image: {
                path: "images/agents/roots-5.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 5;
              }
            }, {
              image: {
                path: "images/agents/roots-4.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 4;
              }
            }, {
              image: {
                path: "images/agents/roots-3.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 3;
              }
            }, {
              image: {
                path: "images/agents/roots-2.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 2;
              }
            }, {
              image: {
                path: "images/agents/roots-1.png",
                scale: 0.4,
                anchor: {
                  x: 0.5,
                  y: 0
                },
                position: {
                  y: -2
                }
              },
              useIf: function(agent) {
                return agent.get('age') >= this.defs.SPROUT_AGE && agent.get('root size') === 1;
              }
            }
          ]
        }, {
          name: "flower",
          contexts: ['environment', 'info-tool', 'carry-tool'],
          rules: [
            {
              image: {
                path: "images/agents/flower-10.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 10 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-9.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 9 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-8.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 8 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-7.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 7 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-6.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 6 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-5.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 5 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-4.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 4 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-3.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 3 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-2.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 2 && agent.get('has flowers');
              }
            }, {
              image: {
                path: "images/agents/flower-1.png",
                scale: 0.4,
                position: {
                  x: 0,
                  y: -50
                }
              },
              useIf: function(agent) {
                return agent.get('size') === 1 && agent.get('has flowers');
              }
            }
          ]
        }
      ]
    });
  });

}).call(this);
