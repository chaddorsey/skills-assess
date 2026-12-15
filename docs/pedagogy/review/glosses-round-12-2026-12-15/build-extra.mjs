#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-12 page (plan 031 unit W's drafted glosses, wildfire captions and slides).
// Sources: branch ux031, docs/pedagogy/review/tour-glosses-031-W-2026-12-14.md and docs/completion/031-W.md section 7.
// Then: node docs/pedagogy/review/glosses-round-12-2026-12-15/page/build-page.mjs
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const g = (id, where, text, context, flag) => ({ id: 'W3-gloss-' + id, text, context: where + ' Source: ' + context, ...(flag ? { flag } : {}) });
const ch = (...labels) => labels.map((l, i) => ({ id: 'c' + (i + 1), label: l }));
const out = {
  intro: [
    'Every line here is a draft. None shows to students until you approve it. Approve, Edit (type the exact words) or Reject each; a section button approves all its unflagged rows at once. Answers save as you go.',
    'A gloss is the yellow box beside a ringed control during a page tour. It says what the control is, in the form "Word: what it means."',
  ],
  first: [
    { id: 'wf-captions', title: 'Wildfire: tour captions', member: null,
      what: 'What Hazbot says at each tour stop. All three follow the activity page\'s own instructions.',
      rows: [
        { id: 'W3-caption-a2p3', text: 'Place one spark in each zone. Then start the model and watch the fire spread.', context: 'a2p3, at Spark. Source: the page\'s instructions, steps 5 and 6: "Place one Spark in each zone. Start the model." and "Watch the fire spread!"' },
        { id: 'W3-caption-a2p4', text: 'Open the Graph while the fire is burning to watch its progress.', context: 'a2p4, at the Graph tab. Source: the page\'s own sentence, word for word.' },
        { id: 'W3-caption-a2p5', text: 'Which caption at Spark on a2p5?', context: 'The activity page itself gives the precise instruction: "In Zone 1, place a spark at the bottom of a mountain. In Zone 2, place a spark at the top of a mountain." The draft repeated it. You asked for something more general, in your words: "Try placing sparks at different places on the mountains".',
          choices: ch('Try placing sparks at different places on the mountains.', 'The activity\'s precise wording (bottom in Zone 1, top in Zone 2)', 'Other (write it in the note)'), recommend: 'c1' },
      ] },
    { id: 'wf-deck', title: 'Wildfire: the opening slides', member: null,
      what: 'The three drafted slides each restate one of the activity\'s pages (a2p1 Fire season, a2p2 The Fire Triangle, a2p3\'s text about the model). They read as definitions. Flood\'s approved slides do a different job: they set a scene and ask what the student expects ("Meet Silverton", "A big storm is coming ... Where do you think the water will go?"). The second set below is a redraft in flood\'s shape, built from a2p3\'s own text. Pick a direction in the first row, then mark the lines you want.',
      rows: [
        { id: 'W1-deck-shape', text: 'Which direction for wildfire\'s slides?', context: 'Either way the deck ends on the question card.',
          choices: ch('Scene-setting, like flood (set B)', 'Definitions, as drafted (set A)', 'No slides for wildfire: the question card only', 'Other (note)'), recommend: 'c1' },
        { id: 'W1-deck-A1', text: 'Set A, slide 1. Fire season: "Fire season is when most wildfires happen. In the United States, it usually lasts from June to December."', context: 'Source: a2p1, "fire season, the time of the year when most wildfires occur. Fire season in the United States typically starts in June and continues through December." Picture: Witch Creek Fire at night (in the repo).' },
        { id: 'W1-deck-A2', text: 'Set A, slide 2. The Fire Triangle: "A fire needs three things: heat, fuel and oxygen. Fuel is anything that can burn, like dry grass, leaves and trees."', context: 'Source: a2p2\'s title; the sentences are your approved fire-triangle card, used in a new place. Picture: the fire triangle (in the repo).' },
        { id: 'W1-deck-A3', text: 'Set A, slide 3. The Wildfire Explorer: "The Wildfire Explorer is a model of how wildfires spread. It has two zones, so you can compare two fires."', context: 'Source: a2p3, "The Wildfire Explorer is a model that allows you to simulate wildfires ... The model has two zones that you can set to compare wildfires burning under different environmental conditions." Picture: the model with a fire spreading (in the repo).' },
        { id: 'W1-deck-B1', text: 'Set B, slide 1. Not all wildfires are alike: "Some wildfires spread fast. Some spread slowly. It depends on the land, the plants and the weather."', context: 'New draft. Source: a2p3\'s title "Not all wildfires behave the same way" and "Wildfire behaviors depend on several environmental factors." Picture: Witch Creek Fire at night.' },
        { id: 'W1-deck-B2', text: 'Set B, slide 2. Dry hills, green hills: "In a drought, plants dry out. Dry plants catch fire much more easily than green ones."', context: 'New draft. Source: a2p3, "During a drought ... When plants lose too much water, they catch fire much more easily." and its two photos (dry grass, green grass).',
          flag: 'The activity\'s two hill photos are not in the repo. This slide needs them downloaded (your yes per file) or would use the U.S. drought map that is in the repo.' },
        { id: 'W1-deck-B3', text: 'Set B, slide 3. Two zones, two fires: "The Wildfire Explorer has two zones. You can set them up differently and start a fire in each. Which fire do you think will spread faster?"', context: 'New draft. Source: a2p3, "The model has two zones that you can set to compare wildfires burning under different environmental conditions." The closing question copies the shape of flood\'s "Where do you think the water will go?" Picture: the model with a fire spreading.' },
      ] },
    { id: 'gl-wf', title: 'Glosses: wildfire', member: null, what: 'One tour stop on wildfire has no gloss.',
      rows: [g('wf-graph', 'a2p4, the Graph tab.', 'Graph: shows the number of acres burned in each zone.', 'the activity page, "It shows you the number of acres burned in each zone."')] },
    { id: 'gl-flood', title: 'Glosses: flood', member: null, what: 'Six tour stops on flood have no gloss. Each line is built from a caption or gloss you already approved.',
      rows: [
        g('flood-maps', 'a1p7 and the open page, the Maps tab.', 'Maps: the same land shown in other ways, such as how high it is.', 'approved caption "The Maps tab shows the land in other ways."'),
        g('flood-slider', 'a1p7, the time slider.', 'Time slider: drag it to see any moment of the flood again.', 'approved caption "To look again, drag the time slider to any moment of the flood."'),
        g('flood-start', 'The last stop of every flood page tour, Start.', 'Start: begins the storm. Press it again to stop.', 'approved caption "Start the storm and watch the map as the water spreads."'),
        g('flood-question', 'The open page, the question field.', 'Your question: write the question you want to explore, or choose one.', 'approved "What question are you exploring?" and "Not sure? Choose a question to investigate".'),
        g('flood-notebook', 'The open page, the notebook.', 'Notebook: where your questions, claims and runs are kept.', 'approved caption "To keep track, save your ideas and your runs in your notebook." and your tab names.'),
        g('flood-lab-tabs', 'The open page, the two Lab tabs.', 'Water close-up: a closer look at how water moves under the ground.', 'approved caption "To see what happens under the ground, try the Lab tab." and the tabs\' approved labels.'),
      ] },
    { id: 'gl-lab', title: 'Glosses: the Lab', member: null, what: 'Your earlier ruling (plan 016, OL11) gave the Lab no glosses. Answer the first row; the three lines only matter if you reverse it.',
      rows: [
        { id: 'W3-gloss-lab', text: 'Should the Lab\'s tour stops get glosses?', context: 'Reverses OL11 for these three controls only.', choices: ch('Yes, for these three controls', 'No, keep the Lab without glosses', 'Other (note)') },
        g('lab-water', 'Lab a2p5 and a3p2, the Starting Water Level pulldown.', 'Starting Water Level: how much water is in the ground when the model starts.', 'the Lab\'s inventory and flood\'s approved Starting Water Level gloss.'),
        g('lab-rain', 'The Rain amount slider.', 'Rain amount: how much rain falls. Slide toward the umbrella for more.', 'the Lab\'s inventory (sun at the left end, umbrella at the right).'),
        g('lab-start', 'Start/Pause.', 'Start: runs the model. Press it again to pause.', 'the Lab\'s inventory.'),
      ] },
    { id: 'gl-evo', title: 'Glosses: Evolution Readiness', member: null, what: 'Seventeen lines cover the 21 page tours. Every stop already has your approved caption, which says what to do; these say what the control is. Written for fourth-grade readers. Controls that share a job share a line.',
      rows: [
        g('evo-seeds', 'Seed packets.', 'Seeds: click a seed packet, then click a flower box to plant.', 'approved caption "Plant the seeds by clicking on the seed packet button and then clicking inside the flower boxes."'),
        g('evo-grass', 'Grass buttons.', 'Grass: click it, then click in the field to plant grass.', 'approved caption "Plant Grass A by clicking the Grass A button, then clicking in the environment."'),
        g('evo-rabbits', 'Rabbits button.', 'Rabbits: adds rabbits to the model.', 'approved caption "Click the rabbit button to add a population of rabbits to the Virtual Ecosystem."'),
        g('evo-foxes', 'Foxes button.', 'Foxes: adds foxes to the model.', 'approved caption "Add plants and animals to the model."'),
        g('evo-remove', 'Remove foxes, Remove hawks.', 'Remove: takes these animals out of the model.', 'the model\'s inventory.'),
        g('evo-build-dam', 'Build Dam.', 'Build Dam: puts a dam in the model.', 'approved caption "After a few seconds, press the button to Build Dam."'),
        g('evo-remove-dam', 'Remove Dam.', 'Remove Dam: takes the dam away.', 'approved caption "After a few seconds, press the button to Remove the Dam."'),
        g('evo-graph', 'Graph button.', 'Graph: shows how many plants there are.', 'the model\'s inventory.'),
        g('evo-info', 'Information Tool.', 'Information Tool: click a plant to learn more about it.', 'approved caption "Use the Information Tool to get more information about a plant."'),
        g('evo-carry', 'Carry.', 'Carry: picks up a plant so you can move it.', 'approved caption "Move wilted baby plants to a better flower box with the carry button."'),
        g('evo-ground', 'White / Sandy / Brown radio buttons.', 'White, Sandy, Brown: the colour of the ground.', 'the model\'s inventory.', 'The inventory says these three buttons are wired to nothing. A gloss would describe a control that does nothing. Recommend Reject.'),
        g('evo-show-graph', 'Show Graph.', 'Show Graph: shows or hides the graph.', 'the model\'s inventory.'),
        g('evo-arrows', 'Arrow buttons.', 'Arrows: move your rabbit up, down, left and right.', 'approved caption "Use the up, down, left and right arrows to move your rabbit."'),
        g('evo-hunger', 'Hunger meter.', 'Hunger meter: shows how hungry your rabbit is.', 'approved caption "Watch the slider to see how hungry your rabbit is."'),
        g('evo-rainfall', 'Rainfall chooser.', 'Rainfall: choose how much rain falls.', 'the model\'s inventory (the rain dialog).'),
        g('evo-ok', 'Ok, in the rain dialog.', 'Ok: starts with the rainfall you chose.', 'the model\'s inventory.'),
        g('evo-play', 'Play.', 'Play: starts the model. Press it again to pause.', 'approved caption "Click the Play button to start growing the plants."'),
      ] },
  ],
  sections: [],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log(out.first.map((s) => s.id + ':' + s.rows.length).join(' '));
