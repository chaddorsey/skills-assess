(function() {
  var BasicAnimal, Environment, FastPlant, Rule, Trait, env;

  Environment = require('models/environment');

  Trait = require('models/trait');

  Rule = require('models/rule');

  BasicAnimal = require('models/agents/basic-animal');

  FastPlant = require('models/agents/fast-plant');

  env = new Environment({
    columns: 45,
    rows: 45,
    imgPath: "images/environments/desert.png",
    barriers: [],
    wrapEastWest: false,
    wrapNorthSouth: false
  });

  env.addRule(new Rule({
    test: function(agent) {
      return agent instanceof BasicAnimal && agent.get('prey').length === 0;
    },
    action: function(agent) {
      var trait;
      trait = new Trait({
        name: 'roots',
        possibleValues: [agent.get('size')]
      });
      return agent.set('prey', [
        {
          name: 'fast plants',
          traits: [trait]
        }
      ]);
    }
  }));

  env.addRule(new Rule({
    test: function(agent) {
      return agent instanceof FastPlant && agent.get('roots') === 1;
    },
    action: function(agent) {
      var distFrom90, dryness, water;
      water = agent.get('water') / 10.0;
      distFrom90 = Math.max(0.9 - water, 0.0);
      dryness = Math.min(1.0, distFrom90 / 0.4);
      return agent.set('chance of survival', 1 - (dryness * 0.1));
    }
  }));

  env.addRule(new Rule({
    test: function(agent) {
      return agent instanceof FastPlant && agent.get('roots') === 2;
    },
    action: function(agent) {
      var distFrom70, dryness, water;
      water = agent.get('water') / 10;
      distFrom70 = Math.max(0.7 - water, 0.0);
      dryness = Math.min(1.0, distFrom70 / 0.4);
      return agent.set('chance of survival', 1 - (dryness * 0.1));
    }
  }));

  require.register("environments/desert", function(exports, require, module) {
    return module.exports = env;
  });

}).call(this);
