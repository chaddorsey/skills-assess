#!/usr/bin/env node
// Plan 015, unit E1b: the flood module's concept map / knowledge graph, and the inventory of everything other than
// the two simulations that students meet.
//
//   node tools/flood-data/build-concept-map.mjs           writes tools/flood-data/concept-map.json
//   node tools/flood-data/build-concept-map.mjs --check   re-derives everything and compares with the file on disk;
//                                                          exits 1 on any failure, 0 when every check passes
//   node tools/flood-data/build-concept-map.mjs --md      prints the generated tables of the analysis document
//
// NO STUDENT DATA. Reads only the authoring snapshot (curriculum text), our store files under
// docs/pedagogy/store/authored/, the review addendum that holds ST-F-040, and unit A1's question map. Run from the
// repository root.
//
// Mechanical (from the authoring): every text block, picture, video, simulation placement and Teacher Edition window
// shade of the five activities, with its activity, page, order, and the text, caption and credit it carries; the
// prompts, options, feedback and hints of the questions listed in QUESTION_ITEMS; elicited-by edges from A1's map;
// store edges (knowledge edges, dependency edges, misconception competition, statement-to-node).
// Authored by hand (unit E1b's reading, every line of it inferred unless a basis says otherwise): what each item
// carries as propositions, which concepts it touches, what simulation display it helps a student read; the candidate
// concept nodes (CN-F-*); every node's class, lens tags, testability, data note, what goes wrong without it, and how
// our environment could supply it; the hand edges.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = process.cwd();
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const MD = args.includes("--md");
const AUTHORING = "docs/sims/flooding-model/inputs/concord-sequence-678.json";
const OUT = "tools/flood-data/concept-map.json";
const STORE = "docs/pedagogy/store/authored";
const QMAP = "tools/flood-data/question-map.json";
const HELD = "docs/pedagogy/review/flood-statements-additions-2026-12-05.md";
const read = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const strip = (h) => String(h ?? "").replace(/<br\s*\/?>/g, " ").replace(/<\/p>/g, " ").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/&rsquo;|&#x27;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;|&quot;/g, '"')
  .replace(/&amp;/g, "&").replace(/&deg;/g, "°").replace(/\s+/g, " ").trim();
const cut = (s, n = 400) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// ---------------------------------------------------------------------------------------------------------------
// Vocabulary
const CLASSES = {
  S: "comes from a simulation by exploring",
  "S+": "comes from a simulation only if the student already has an outside idea (named in `needs`)",
  "O-critical": "comes from no simulation and is critical or prerequisite for interpreting a simulation or the phenomenon",
  "O-enriching": "outside, valuable, not prerequisite",
  R: "representational: how to read a display or a control",
};
const EDGE_TYPES = ["prerequisite-for", "needed-to-interpret", "explains", "condition-of", "part-of", "rival-of",
  "introduced-by", "elicited-by", "testable-in"];
const BASES = ["module text", "teacher edition", "our store", "simulation code", "inferred"];
const STRANDS = {
  W: "water and ground", R: "rain and storms", L: "land use and time periods", V: "levees and mitigation",
  K: "risk, consequence and recurrence", D: "reading the displays", F: "the phenomenon, the frame and the model",
};
const FACT = ["fact to give", "claim to reason toward", "doubtful"];

// ---------------------------------------------------------------------------------------------------------------
// Content items from the authoring. Keyed by the embeddable's numeric ref id (window shades: "te" + plugin id;
// questions: "q" + id). Fields: t title; k kind; p propositions (what a student could learn or is told there, plain
// words); c concepts (node ids); i displays of a simulation it helps read (SIM-* ids); n "no concept" reason;
// u what could not be seen.
const ITEMS = {
  // ---- A1 Go with the Flow
  "165598": { t: "Welcome and survey framing", k: "reading", p: ["The module is about flood risks and impacts."], n: "a welcome before the demographic survey" },
  "161025": { t: "Introduction to river floods", k: "reading", p: ["Floods are the most frequent natural disaster (WHO) and among the most destructive.", "Floods happen near coasts or inland near rivers.", "Floods bring dangerous currents and deep water to usually dry neighbourhoods and can kill.", "Guiding question: how might river flood risks and impacts change over the next 100 years?"], c: ["CN-F-river-flood-phenomenon", "K-LP-F-C1", "CN-F-strong-currents", "CN-F-inundation"] },
  "103716": { t: "PBS video: the 2019 Midwest floods", k: "video", p: ["(From 22229's prompt and keyed options, not from the video) people lost fresh water, homes were damaged, farms, animals and crops were ruined, people evacuated, roads and bridges closed."], c: ["CN-F-flood-impacts", "ST-F-033", "CN-F-river-flood-phenomenon"], u: "The video itself (PBS player, external); its content is inferred from the question beside it." },
  "161026": { t: "Floods happen! (satellite images)", k: "reading", p: ["Scientists monitor rivers and floods with maps, photographs and models.", "Satellite pictures compare one stretch of the Missouri River in 2018 (normal) and 2019 (flood).", "Dark blue in the picture is the extent (area covered) of the water."], c: ["CN-F-models-as-tools", "CN-F-read-map-water"] },
  "22234": { t: "Satellite pair: Missouri River at Omaha, 2018 and 2019 (NASA)", k: "photograph", p: ["The same river stretch without and with a flood: the flooded land lies along the river."], c: ["ST-F-001", "CN-F-floodplain", "CN-F-read-map-water"], u: "The picture itself; only its caption and the page text were read." },
  "161027": { t: "The Flood Diamond (why people live by rivers)", k: "reading", p: ["Rivers flooded each year and laid down mineral-rich soil good for farming, so civilisations grew along rivers.", "Farms, towns and cities lie on river banks; half the world's people live within 5 miles of fresh water.", "Scientists consider four main factors in a flood, shown as the Flood Diamond."], c: ["CN-F-flood-benefits", "CN-F-why-live-near-rivers", "CN-F-flood-diamond"] },
  "22235": { t: "The Flood Diamond (four factors)", k: "diagram", p: ["Four factors of flooding: precipitation, topography, permeability, water table."], c: ["CN-F-flood-diamond", "CN-F-topography", "CN-F-permeability", "CN-F-water-table"], u: "The diagram's drawing; only the caption was read." },
  "22238": { t: "Photo: Silverton, Colorado, below mountains", k: "photograph", p: ["A small town at the foot of mountains with a river running past it."], c: ["CN-F-water-flows-downhill", "CN-F-topography"], u: "The photo. Inferred: this real Silverton, Colorado, shares a name with the model's Silverton, which is a different, fictional place." },
  "161028": { t: "A river runs through it (topography, rivers flow downhill)", k: "reading", p: ["Topography is the shape of the land; a topographic map shows mountains, valleys and rivers.", "Rivers start high; tributaries join into a larger river.", "Rivers always flow downhill, from higher to lower ground, because of gravity, to a lake or the ocean."], c: ["CN-F-topography", "CN-F-water-flows-downhill", "CN-F-river-flow-direction", "CN-F-upstream-water"] },
  "22243": { t: "Diagram: the course of a stream (NPS)", k: "diagram", p: ["A stream runs from mountains to the sea; the questions name three zones (steep, middle, low and flat)."], c: ["CN-F-flow-speed-slope", "CN-F-floodplain", "CN-F-water-flows-downhill"], u: "The diagram; zones are known only from the questions beside it." },
  "161029": { t: "Life in the past: reading the Silverton relief map", k: "instruction", p: ["The picture is a rural area called Silverton.", "Darker shaded areas are steeper."], c: ["CN-F-read-relief-shading", "CN-F-time-period-maps"], i: ["SIM-FE-topo-key", "SIM-FE-map-terrain"] },
  "22248": { t: "Map: the topography of Silverton (areas A to D)", k: "map", p: ["A shaded-relief map of the model's Silverton with lettered areas (letters known from the questions)."], c: ["CN-F-read-relief-shading", "ST-F-001"], i: ["SIM-FE-topo-key", "SIM-FE-map-terrain"], u: "The map image; only its caption was read." },
  "161030": { t: "Flood Explorer: check your prediction; models as tools", k: "reading", p: ["Models are another tool scientists use to think about flooding and predict where floods might occur.", "A video shows how to use the Flood Explorer."], c: ["CN-F-models-as-tools"] },
  "22253": { t: "Video: how to use the Flood Explorer", k: "video", p: ["(Title and prompt only) how to use the Flood Explorer's controls and displays."], c: ["CN-F-storm-amount-duration", "CN-F-starting-water-level-control", "CN-F-read-flood-graph", "CN-F-model-time"], i: ["SIM-FE-rain-amount", "SIM-FE-storm-duration", "SIM-FE-starting-water-level", "SIM-FE-graph", "SIM-FE-time-slider"], u: "The video's content: no transcript or caption in the authoring; what it covers is inferred from its title." },
  "161031": { t: "A big storm is on the way (set-up)", k: "instruction", p: ["A big rainstorm is coming to Silverton.", "Set Amount of Rain to heavy, Storm Duration to long, Starting Water Level medium; press Start; the flood takes a few seconds to develop."], c: ["CN-F-river-flood-phenomenon", "CN-F-storm-amount-duration"], i: ["SIM-FE-rain-amount", "SIM-FE-storm-duration", "SIM-FE-starting-water-level"] },
  "161032": { t: "Floodplains (definition)", k: "definition", p: ["Low-lying areas next to rivers that fill with water after a large rainstorm are called floodplains."], c: ["CN-F-floodplain", "ST-F-001"] },
  "22254": { t: "Photo: a flooded floodplain", k: "photograph", p: ["A floodplain under water."], c: ["CN-F-floodplain"], u: "The photo; caption only." },
  "161033": { t: "Topography changes little over time", k: "reading", p: ["Topography is a very important factor in which areas flood.", "Topography changes very little over time."], c: ["CN-F-topography", "ST-F-001"] },
  "22261": { t: "Satellite pair again (Omaha)", k: "photograph", p: ["The same before-and-after pair, used for the questions on why areas flooded and will again."], c: ["ST-F-001", "CN-F-read-map-water"], u: "The picture; caption only." },
  "161034": { t: "Flood magnitudes: real data on trends", k: "reading", p: ["Scientists use past and current flood data to see whether flood magnitude (size) changes over time.", "On the map, larger triangles mean a larger increase in flood size."], c: ["CN-F-real-flood-trends", "CN-F-flood-size-measures"] },
  "22265": { t: "Map: trends in US flood magnitude, 1920s to 2008", k: "data map", p: ["Triangle size is the trend's size; green is increasing, brown decreasing."], c: ["CN-F-real-flood-trends"], u: "The map; caption only." },
  // ---- A2 Here Comes the Flood
  "161035": { t: "Let it rain: storms vary; risk defined; how flood size is measured", k: "reading", p: ["Storms vary in length (duration) and intensity (how much rain).", "Both the storm's duration and the amount of rain influence the risk of flooding.", "Risk is the likelihood of people and their property being impacted by floods.", "Flood size is measured by the total flooded area on the graph; keep track of your runs."], c: ["CN-F-storm-amount-duration", "CN-F-hazard-impact-risk", "CN-F-flood-size-measures", "ST-F-008"], i: ["SIM-FE-rain-amount", "SIM-FE-storm-duration", "SIM-FE-graph"] },
  "161036": { t: "The graph shows Total Flood Area over Time", k: "instruction", p: ["The Flood Explorer's graph shows the total land flooded at any time during the storm."], c: ["CN-F-read-flood-graph"], i: ["SIM-FE-graph"] },
  "161037": { t: "Once-in-a-lifetime floods: what is a 500-year flood?", k: "reading", p: ["Elkader, Iowa, had 500-year floods in 1991, 1999, 2004, 2008 and 2016 ('five in only 25 years').", "A 500-year flood is a certain height (level) of the river.", "From historical data, that level 'would be expected once every 500 years'.", "Flood extent (size) is measured in acres; this activity explores precipitation and the water table."], c: ["CN-F-recurrence-interval", "CN-F-river-stage", "CN-F-flood-size-measures", "MC-F-100yr-schedule"] },
  "22270": { t: "Map: simulated 10-year flood, Elkader (IFIS)", k: "map", p: ["The area a 10-year flood covers."], c: ["CN-F-recurrence-interval", "ST-F-041"], u: "The map; caption only." },
  "22271": { t: "Map: simulated 500-year flood, Elkader (IFIS)", k: "map", p: ["The (larger) area a 500-year flood covers."], c: ["CN-F-recurrence-interval", "ST-F-041"], u: "The map; caption only." },
  "161038": { t: "Real photos of Elkader in 2016", k: "reading", p: ["The 2016 flood was a 500-year flood, the fifth in the past 30 years (the page above says 25; a2p7's question says 'four times in 27 years')."], c: ["CN-F-recurrence-interval", "ST-F-037"] },
  "22274": { t: "Photo: Elkader town flooding, 2016 (NWS)", k: "photograph", p: ["A town under flood water."], c: ["CN-F-flood-impacts"], u: "The photo; caption only." },
  "22275": { t: "Photo: rural flooding on the Turkey River, 2016 (NWS)", k: "photograph", p: ["Farmland under flood water."], c: ["CN-F-flood-impacts"], u: "The photo; caption only." },
  "161039": { t: "Rainy days ahead: precipitation and trends", k: "reading", p: ["Low-lying areas near rivers, called floodplains, flood first (recalled from Activity 1).", "Precipitation (snow and rain) varies from year to year; many dry years in a row are a trend and may be a drought.", "Some US areas have had more precipitation than the national average."], c: ["CN-F-floodplain", "CN-F-real-flood-trends", "CN-F-climate-vs-weather"] },
  "22281": { t: "Map: precipitation change 1991-2012 vs 1901-1960", k: "data map", p: ["Colours show the change in annual precipitation; the Midwest and Southwest are outlined."], c: ["CN-F-real-flood-trends"], u: "The map; caption only." },
  "22277": { t: "Map: flood magnitude trends (second use)", k: "data map", p: ["Upright triangles increase, upside-down decrease, in large floods 1920-2008."], c: ["CN-F-real-flood-trends"], u: "The map; caption only." },
  "161040": { t: "Monitoring rivers", k: "reading", p: ["Scientists monitor rivers' water level and flow with instruments to forecast floods."], c: ["CN-F-stream-gauge-warning", "CN-F-river-stage"] },
  "22288": { t: "Video: stream gauges in Raleigh, NC", k: "video", p: ["(Prompt and 22285's keyed options) gauges help decide road closures and evacuations, when to lower nearby lakes, predict floods, keep residents safe."], c: ["CN-F-stream-gauge-warning"], u: "The video's content; inferred from its prompt and the question beside it." },
  "22289": { t: "Photo: a stream gauge in the Big Wood River, Idaho (USGS)", k: "photograph", p: ["A gauge measures the water level in a river."], c: ["CN-F-river-stage", "CN-F-stream-gauge-warning"], u: "The photo; caption only." },
  "161041": { t: "Water model: water already in the ground; the water table", k: "reading", p: ["Rain adds water to the ground; the ground usually already holds water.", "Dig far enough near a river and you reach a level saturated with water.", "The water table marks the surface of that water; visible in rivers, not underground; its level varies.", "Run the model and try different starting water levels."], c: ["CN-F-water-in-ground", "CN-F-water-table", "CN-F-starting-water-level-control"], i: ["SIM-LAB-water-table", "SIM-LAB-start-level"] },
  "22294": { t: "Diagram: the water table", k: "diagram", p: ["The water table is the boundary between saturated and unsaturated ground.", "Below it, water fills the spaces between sediments.", "A river is where the water table is above the land's surface."], c: ["CN-F-water-table", "CN-F-water-in-ground", "MC-F-groundwater-lake"], i: ["SIM-FE-gauge-cross-section", "SIM-LAB-water-table"], u: "The drawing; caption only." },
  "161042": { t: "Starting water level: the three stream gauges and their cross-sections", k: "instruction", p: ["Gauge 1 is on undeveloped land, gauge 2 near Hidden Valley Farm, gauge 3 near the edge of Silverton.", "Each gauge has a cross-section view showing how the water table's height changes as it rains.", "In the cross-section, blue is water underground and the dark blue line is the top of the water table."], c: ["CN-F-read-gauge-cross-section", "CN-F-gauge-locations", "CN-F-water-table"], i: ["SIM-FE-gauge-cross-section", "SIM-FE-gauge-markers"] },
  "22297": { t: "Video: the stream gauges in the Flood Explorer", k: "video", p: ["(Prompt only) repeats the cross-section key: blue is water underground, the dark blue line the top of the water table."], c: ["CN-F-read-gauge-cross-section", "CN-F-water-table"], i: ["SIM-FE-gauge-cross-section", "SIM-FE-river-stage-graph"], u: "The video's content beyond its prompt." },
  "161043": { t: "Investigate starting water levels (three prescribed runs)", k: "instruction", p: ["Set heavy rain and a medium storm; run at low, medium and high starting water level; examine all three gauges."], c: ["CN-F-starting-water-level-control", "ST-F-011", "ST-F-007"], i: ["SIM-FE-starting-water-level", "SIM-FE-gauge-cross-section"] },
  "161044": { t: "Turkey River: three factors", k: "case study", p: ["Precipitation, topography and the water table influence the likelihood of flooding; apply them to the Turkey River."], c: ["CN-F-flood-diamond", "ST-F-037"] },
  "22306": { t: "Photo: Elkader town flooding (second use)", k: "photograph", p: ["A town under flood water."], c: ["CN-F-flood-impacts"], u: "The photo; caption only." },
  "22307": { t: "Photo: rural Turkey River flooding (second use)", k: "photograph", p: ["Farmland under flood water."], c: ["CN-F-flood-impacts"], u: "The photo; caption only." },
  // ---- A3 Permeability Problems
  "161045": { t: "More people, more people at risk", k: "reading", p: ["Some US areas are more likely to flood now than in the past.", "People did not move away from rivers: rivers carry trade and offer jobs and homes."], c: ["CN-F-why-live-near-rivers", "CN-F-urbanization", "CN-F-real-flood-trends"] },
  "22310": { t: "Drawing: Kansas City in 1869", k: "image", p: ["A small city by the river."], c: ["CN-F-urbanization"], u: "The drawing; caption only." },
  "22311": { t: "Photo: Kansas City in 2007", k: "photograph", p: ["A large city built up along the river."], c: ["CN-F-urbanization"], u: "The photo; caption only." },
  "161046": { t: "That's how we flow: development and permeability", k: "reading", p: ["As a city grows, farms and forests become houses, schools and roads.", "Covering land with pavement and buildings makes it hard or impossible for rain to pass into the ground.", "Scientists call this the permeability of the surface, the fourth Flood Diamond factor."], c: ["CN-F-urbanization", "CN-F-impermeable-surfaces", "CN-F-permeability", "ST-F-035"] },
  "22410": { t: "Diagram: Flood Diamond, permeability highlighted", k: "diagram", p: ["Permeability is the fourth factor."], c: ["CN-F-flood-diamond", "CN-F-permeability"], u: "The drawing; caption only." },
  "161047": { t: "Lab model instructions: farm and pavement; follow a droplet", k: "instruction", p: ["Green is a field or farm, black a paved area like a parking lot.", "Run the model and follow droplets to see how water moves on and below each surface."], c: ["CN-F-read-lab-permeability"], i: ["SIM-LAB-permeability", "SIM-LAB-droplet"] },
  "161048": { t: "Permeability: Silverton (1800s) becomes Silver City (today)", k: "reading", p: ["Silverton is a rural town in the 1800s with little development.", "Silver City is the same area today: more people; farms and parks, and city and suburban areas."], c: ["CN-F-time-period-maps", "CN-F-urbanization"], i: ["SIM-FE-place-labels"] },
  "22322": { t: "Maps: Silverton beside Silver City", k: "map", p: ["The same area in the 1800s and today."], c: ["CN-F-time-period-maps"], i: ["SIM-FE-place-labels", "SIM-FE-presets"], u: "The maps; caption only." },
  "161050": { t: "Local effects: compare Silverton and Silver City in the same storm", k: "instruction", p: ["Over 100 years Silverton became Silver City.", "A given snapshot shows a large flood in Silverton with heavy rain, a long storm and a high starting level."], c: ["CN-F-time-period-maps", "ST-F-014", "ST-F-015"] },
  "22330": { t: "Snapshot: Silverton's flood (heavy, long, high)", k: "image (simulation snapshot)", p: ["(From the page text) the other arm of the comparison: the past map's flood under the same storm."], c: ["ST-F-014", "CN-F-read-flood-graph"], u: "The snapshot itself has no caption; whether it shows the graph, the map or both was not seen." },
  "161051": { t: "The snapshot on the right shows a large flood in Silverton", k: "instruction", p: ["Repeats the snapshot's set-up."], c: ["ST-F-014"] },
  "161052": { t: "Run Silver City under the same conditions", k: "instruction", p: ["Set heavy, long, high; use observations from the map and the graph."], c: ["CN-F-read-flood-graph", "CN-F-read-map-water"], i: ["SIM-FE-graph", "SIM-FE-map-water"] },
  "161053": { t: "Flash flood! Floods happen two ways", k: "reading", p: ["'In the two models that you used in this activity' floods occur two ways: rivers overflow, or rain water stays on the surface and the ground cannot absorb it."], c: ["CN-F-two-ways-floods", "ST-F-040", "CN-F-flash-flood"] },
  "22333": { t: "Video: flash floods (NOAA)", k: "video", p: ["(Title and credit only) flash flooding."], c: ["CN-F-flash-flood"], u: "The video's content: no transcript; the prompt field reads only 'NOAA'." },
  "161054": { t: "Greening up the river banks: St. Louis", k: "case study", p: ["St. Louis is built on floodplains of three rivers.", "Large areas of low-permeability surface tend to increase the severity of floods.", "St. Louis has tried to combat this."], c: ["ST-F-014", "CN-F-green-space", "CN-F-floodplain"] },
  "22337": { t: "Photo: Gateway Arch, downtown St. Louis on the river", k: "photograph", p: ["A grassy park lies between the river and the buildings (from 22334's key)."], c: ["CN-F-green-space"], u: "The photo; caption only." },
  // ---- A4 Flood Hazards
  "161055": { t: "Flood hazards: people live by rivers (Pittsburgh 1996)", k: "reading", p: ["41 million people in the US lived next to rivers at risk of flood damage (Yale study, 2018), and more move there each year.", "Pittsburgh lies where two rivers join; its 1996 flood came from heavy rain and snowmelt: no deaths, enormous damage."], c: ["CN-F-why-live-near-rivers", "CN-F-other-flood-causes", "CN-F-flood-impacts"] },
  "22338": { t: "Photo: Pittsburgh, where two rivers join", k: "photograph", p: ["The Allegheny and Monongahela merge into the Ohio."], c: ["CN-F-why-live-near-rivers", "CN-F-river-flow-direction"], u: "The photo; caption only." },
  "161056": { t: "A flood is a natural phenomenon that causes hazards", k: "definition", p: ["A flood is a natural phenomenon that causes hazards that can harm people, property and resources.", "Natural hazards create risks when they happen close to where people live."], c: ["CN-F-phenomenon-vs-hazard", "CN-F-hazard-impact-risk", "K-LP-F-C2"] },
  "161057": { t: "Inundation (definition)", k: "definition", p: ["Inundation is water flowing above normally dry ground in a flood: from a few inches to whole houses; the more water, the more danger."], c: ["CN-F-inundation"] },
  "22345": { t: "Photo: a submerged neighbourhood in Michigan", k: "photograph", p: ["Houses nearly under water."], c: ["CN-F-inundation", "CN-F-flood-impacts"], u: "The photo; caption only." },
  "161058": { t: "Strong currents", k: "reading", p: ["Floods can bring fast-moving water (strong currents).", "In the video a heavy rain made the river overflow its banks."], c: ["CN-F-strong-currents", "CN-F-river-flood-phenomenon"] },
  "22351": { t: "Video: a river floods a suburban neighbourhood", k: "video", p: ["(Prompt, and 22348's prompt) a river flooding a neighbourhood after heavy rain, while the sun shines."], c: ["ST-F-032", "CN-F-strong-currents"], u: "The video (stock footage); no transcript." },
  "161059": { t: "Warning people: currents are deadly", k: "reading", p: ["Many people are injured or die by being swept away by flood currents; the National Weather Service warns residents."], c: ["CN-F-strong-currents", "CN-F-risk-communication"] },
  "22349": { t: "Video: 'Turn Around, Don't Drown' (NWS)", k: "video", p: ["(Prompt only) the hazards of strong currents, in a song."], c: ["CN-F-risk-communication", "CN-F-strong-currents"], u: "The video's content beyond its prompt." },
  "161060": { t: "Building barriers: levees (definition)", k: "definition", p: ["Dams, spillways and levees are used to control flooding.", "Levees are high barriers built along rivers, of dirt, concrete or wood."], c: ["CN-F-levee", "CN-F-mitigation-options"] },
  "22352": { t: "Photo: a concrete levee", k: "photograph", p: ["A concrete wall along a river in a city."], c: ["CN-F-levee"], u: "The photo; caption only." },
  "22353": { t: "Photo: repairing a breached levee (Army Corps, 2019)", k: "photograph", p: ["A levee (a grassy bank) was breached in a flood and is being repaired."], c: ["CN-F-levee", "CN-F-about-this-model"], u: "The photo; caption only." },
  "161061": { t: "Levees: Silver City's resources and the mayor's plan", k: "instruction", p: ["Silver City has built hospitals, markets, parks and roads.", "The mayor plans levees to protect city resources.", "Levees are expensive; as in the real world you cannot build one along the whole river."], c: ["CN-F-levee-tool", "CN-F-place-functions", "CN-F-time-period-maps"], i: ["SIM-FE-levee-button", "SIM-FE-poi-labels"] },
  "165708": { t: "Investigate which areas flood before placing levees", k: "instruction", p: ["With heavy rain, a long storm and a high starting level, find which areas flood."], c: ["CN-F-place-functions", "ST-F-001"], i: ["SIM-FE-poi-labels", "SIM-FE-map-water"] },
  "161062": { t: "Protect the hospital; levee instructions below", k: "instruction", p: ["The mayor wants to protect the hospital."], c: ["CN-F-levee-tool"], i: ["SIM-FE-levee-button"] },
  "353306": { t: "Picture: how to place levees (cartoon)", k: "image (instructions)", p: ["(Inferred from the text above it) how to place levees in the Flood Explorer."], c: ["CN-F-levee-tool"], i: ["SIM-FE-levee-button", "SIM-FE-levee-line"], u: "The picture has no caption or alt text; its content was not seen." },
  "161063": { t: "Unintended consequences: Valley Park's levee", k: "case study", p: ["Valley Park, Missouri, built a 3-mile levee (1994-2007) against the Meramec River; the red line on the map is the levee."], c: ["CN-F-levee"] },
  "22364": { t: "Map: Valley Park levee and Fenton (Google Maps)", k: "map", p: ["The levee surrounds Valley Park; Fenton is outlined."], c: ["ST-F-030", "CN-F-river-flow-direction"], u: "The map; caption only. Which way the river flows is not stated in the caption." },
  "161064": { t: "Fenton flooded worse; residents blame the levee", k: "case study", p: ["Valley Park has had no inundation since the levee was finished in 2007.", "Fenton, downstream, had an extreme flood in 2017; many residents blame Valley Park's levee."], c: ["ST-F-030", "CN-F-river-flow-direction"] },
  "22365": { t: "Map: USGS flood-inundation maps, Valley Park and Fenton, 2017", k: "map", p: ["The 2017 flood's extent."], c: ["ST-F-030", "CN-F-hazard-map"], u: "The map; caption only." },
  "161065": { t: "Can you protect everyone? (levees can make it worse elsewhere)", k: "reading", p: ["Levees protect centres of population and infrastructure.", "Levees can make flooding worse in other areas.", "Levees can go on one or both sides; placement depends on the topography and what is to be protected."], c: ["ST-F-023", "CN-F-vulnerability", "CN-F-levee-tool"] },
  "161066": { t: "Run several experiments with levees", k: "instruction", p: ["Heavy rain, long storm, medium starting level; place levees to minimise flood damage risks."], c: ["CN-F-levee-tool"], i: ["SIM-FE-levee-button"] },
  // ---- A5 Future Floods
  "161067": { t: "Back to the future: climate and the two graphs", k: "reading", p: ["Climate is the long-term weather pattern of an area.", "Scientists have monitored temperature and precipitation for about 100 years.", "The left graph shows each year's departure from the 1951-1980 average; the right how warming changes water vapour and precipitation."], c: ["CN-F-climate-vs-weather", "CN-F-temp-anomaly"] },
  "22373": { t: "Graph: global air temperature anomaly 1880-2021 (NASA)", k: "data graph", p: ["Temperatures compared with the 1951-1980 average."], c: ["CN-F-temp-anomaly"], u: "The graph; caption only." },
  "22374": { t: "Graph: warming and water vapour (Climate Central)", k: "data graph", p: ["As the air warms, more water evaporates; each 1°F of warming lets the air hold about 4% more water vapour."], c: ["CN-F-warming-heavier-rain"], u: "The graph; caption only." },
  "161068": { t: "Extreme rainfall", k: "reading", p: ["Many US areas have had more extreme rainfall because of rising temperatures.", "Extreme rainfall: the amount and the duration much greater than normal."], c: ["CN-F-warming-heavier-rain", "CN-F-extreme-rain-setting", "ST-F-026"], i: ["SIM-FE-rain-amount"] },
  "161069": { t: "Two experiments, record maximum acres", k: "instruction", p: ["Run heavy, long, high; then extreme, very long, high; record each maximum."], c: ["CN-F-read-flood-graph", "CN-F-extreme-rain-setting"], i: ["SIM-FE-graph", "SIM-FE-rain-amount", "SIM-FE-storm-duration"] },
  "161070": { t: "Urbanization and the future map", k: "reading", p: ["83% of the US population lives in urban areas (64% in 1950), 89% projected by 2050.", "Growing towns add houses, buildings and roads.", "The Flood Explorer's 'future' map, Silver Metropolis, is Silver City 100 years on."], c: ["CN-F-urbanization", "CN-F-time-period-maps"], i: ["SIM-FE-presets"] },
  "22380": { t: "Maps: permeability of Silver City and Silver Metropolis", k: "map", p: ["Low permeability (urban) is red, medium (suburban) yellow, high (rural) green."], c: ["CN-F-read-permeability-layer", "CN-F-time-period-maps"], i: ["SIM-FE-perm-key"], u: "The maps; caption only. The caption says red; the Flood Explorer's key says orange (simulation surface)." },
  "161071": { t: "Future problems: compare Silver Metropolis and Silver City", k: "reading", p: ["Compare the two maps to see what more urbanization does to flooding and risk."], c: ["ST-F-027"] },
  "161073": { t: "Heading: Snapshot of Silver City", k: "instruction", p: ["A label."], n: "a heading" },
  "22389": { t: "Snapshot: Silver City flood (heavy, long, high)", k: "image (simulation snapshot)", p: ["(From the page text) the other arm: the present map's flood under the same storm."], c: ["ST-F-027"], u: "The snapshot has no caption; not seen." },
  "161074": { t: "Heading: Flood Explorer: Silver Metropolis", k: "instruction", p: ["A label naming the map."], c: ["CN-F-time-period-maps"] },
  "161072": { t: "Run Silver Metropolis with the same storm", k: "instruction", p: ["Look at the snapshot, then run heavy, long, high on Silver Metropolis."], c: ["ST-F-027"] },
  "161075": { t: "Future floods: can levees protect people in extreme rain?", k: "reading", p: ["More heavy rain from climate change and more developed land make flood mitigation hard.", "You may build only 10 levees: levees are expensive.", "Extreme rain, long storm, medium starting level."], c: ["ST-F-031", "ST-F-029", "CN-F-levee-tool"], i: ["SIM-FE-levee-button"] },
  "161076": { t: "Putting it all together: Cedar Rapids hazard map", k: "reading", p: ["Scientists used a model to make a flood hazard map of Cedar Rapids.", "Dark red is the river; pink the 100-year floodplain; blue the 500-year floodplain."], c: ["CN-F-hazard-map", "CN-F-recurrence-interval"] },
  "22398": { t: "Map: flood zones for Cedar Rapids (FEMA 2010)", k: "map", p: ["The 100-year and 500-year flood areas around the river."], c: ["CN-F-hazard-map"], u: "The map; caption only." },
  "161077": { t: "Rainfall events: warmer air, more rain, bigger flood zones", k: "reading", p: ["Higher air temperatures cause more evaporation and more precipitation; more precipitation can bring more severe flooding.", "Many cities are expanding their flood hazard zones."], c: ["CN-F-warming-heavier-rain", "CN-F-real-flood-trends", "ST-F-026"] },
  "22405": { t: "Map: flood magnitude trends (third use)", k: "data map", p: ["As on a1p9 and a2p3."], c: ["CN-F-real-flood-trends"], u: "The map; caption only." },
  // ---- the eleven simulation placements
  "103717": { t: "Flood Explorer placement (Silverton, past; maps and graph)", k: "simulation placement", p: ["One prescribed run (heavy, long, medium) to check the a1p6 prediction."], c: ["ST-F-001", "ST-F-004", "ST-F-032"] },
  "103719": { t: "Flood Explorer placement (Silverton; the free storm page)", k: "simulation placement", p: ["Rain amount and storm duration free (Light/Med/Heavy; Short/Medium/Long); water level held at medium by the text."], c: ["ST-F-008", "ST-F-005", "ST-F-006", "ST-F-032"] },
  "103720": { t: "Lab water model: water table", k: "simulation placement", p: ["A side view of ground, banks and a river; rain amount and starting water level can be changed."], c: ["ST-F-034", "CN-F-read-lab-water-table"] },
  "103721": { t: "Flood Explorer placement (Silverton; three gauges)", k: "simulation placement", p: ["Three prescribed runs at low, medium and high starting level; gauges 1 to 3."], c: ["ST-F-011", "ST-F-010", "ST-F-034", "ST-F-013"] },
  "103723": { t: "Lab water model: permeability (farm and pavement)", k: "simulation placement", p: ["Rain on a green farm surface and a black paved surface side by side; follow a droplet."], c: ["ST-F-035", "CN-F-read-lab-permeability"] },
  "103724": { t: "Flood Explorer placement (Silver City, present; opens on the permeability layer)", k: "simulation placement", p: ["One prescribed run (heavy, long, high) compared with a given Silverton snapshot."], c: ["ST-F-014", "ST-F-015", "ST-F-013", "ST-F-016", "ST-F-033"] },
  "103725": { t: "Flood Explorer placement (Silver City; up to 10 levees; street map)", k: "simulation placement", p: ["Place levees to protect the hospital; one more place to protect."], c: ["ST-F-019", "ST-F-021", "ST-F-023", "ST-F-022"] },
  "103726": { t: "Flood Explorer placement (Silver City; levees on either bank)", k: "simulation placement", p: ["Several experiments with levees to minimise flood damage risks."], c: ["ST-F-023", "ST-F-020", "ST-F-024", "ST-F-025"] },
  "103727": { t: "Flood Explorer placement (Silver City; Extreme and Very Long offered; 2D)", k: "simulation placement", p: ["Two prescribed runs: heavy and long, then extreme and very long."], c: ["ST-F-026", "ST-F-032", "ST-F-022", "ST-F-033"] },
  "103728": { t: "Flood Explorer placement (Silver Metropolis, future; permeability picture, no key by code reading)", k: "simulation placement", p: ["One prescribed run compared with a given Silver City snapshot."], c: ["ST-F-027", "ST-F-028", "ST-F-015", "ST-F-016"] },
  "103729": { t: "Flood Explorer placement (Silver Metropolis; 10 levees; extreme rain)", k: "simulation placement", p: ["Place 10 levees to protect as many people as possible; judge from three gauges."], c: ["ST-F-029", "ST-F-031", "ST-F-030", "ST-F-022"] },
  // ---- questions whose prompt, options, feedback or hint themselves carry information
  q22229: { t: "Q: how were people in the video impacted?", k: "question prompt that carries information", p: ["Every option is keyed true: no fresh water, homes damaged, farms ruined, evacuation, roads and bridges closed."], c: ["CN-F-flood-impacts", "ST-F-033"] },
  q22236: { t: "Q: which Flood Diamond factor is about slope? (definitions in the options)", k: "question prompt that carries information", p: ["Precipitation is rain and snow; topography the elevation of the land; permeability the ease with which water can pass through a surface; the water table the upper surface of water in the ground.", "Feedback on a wrong choice: think about the elevation of the land."], c: ["CN-F-topography", "CN-F-permeability", "CN-F-water-table", "CN-F-flood-diamond"] },
  q22237: { t: "Q: what happens to rain on the hills? (all options keyed)", k: "question prompt that carries information", p: ["Rain may turn to ice and snow, flow down the mountain into the river, soak into the ground, or evaporate."], c: ["CN-F-where-rain-goes", "CN-F-water-flows-downhill"] },
  q22239: { t: "Q: where does water flow fastest? (feedback)", k: "feedback text", p: ["The steep slope lets water rush through quickly; think how fast water moves in a waterfall."], c: ["CN-F-flow-speed-slope"] },
  q22251: { t: "Q: maximum total area flooded (feedback)", k: "feedback text", p: ["Wrong answers: check the vertical axis.", "The keyed answer is 1400 acres but its feedback says 'around 2000 acres'."], c: ["CN-F-read-flood-graph", "ST-F-003"], i: ["SIM-FE-graph"] },
  q22252: { t: "Q: how many days did Silverton flood? (feedback)", k: "feedback text", p: ["Wrong answers: check the horizontal axis (days)."], c: ["CN-F-read-flood-graph"], i: ["SIM-FE-graph"] },
  q22266: { t: "Q: maximum acres, heavy and long (hint)", k: "hint", p: ["Hover over the graph line to see the exact acres; use the Time (days) slider to rewind and replay the flood."], c: ["CN-F-read-flood-graph", "CN-F-model-time"], i: ["SIM-FE-graph", "SIM-FE-time-slider"] },
  q22267: { t: "Q: which combination floods? (hint)", k: "hint", p: ["Run three experiments (very long and light; long and medium; short and heavy) and look at the acres graph for each.", "Very Long is not offered on this page."], c: ["ST-F-008", "CN-F-read-flood-graph"], i: ["SIM-FE-storm-duration", "SIM-FE-graph"] },
  q22269: { t: "Q: hold rain heavy and water medium; vary duration", k: "question prompt that carries information", p: ["An instruction to hold two settings and vary the third."], c: ["ST-F-007", "ST-F-008"] },
  q22272: { t: "Q: which flood covers a greater area? (feedback)", k: "feedback text", p: ["A 10-year flood level is expected on average about once every 10 years and is not as extreme as a 500-year flood.", "A 500-year flood has extremely high water and much area flooded."], c: ["CN-F-recurrence-interval", "ST-F-041"] },
  q22273: { t: "Q: which flood is more likely? (feedback)", k: "feedback text", p: ["10-year floods are expected on average about once every 10 years.", "Several 500-year floods at Elkader was very unlikely; '500-year floods are only expected to happen once every 500 years'."], c: ["CN-F-recurrence-interval", "MC-F-100yr-schedule"] },
  q22285: { t: "Q: how is gauge information used? (all options keyed)", k: "question prompt that carries information", p: ["Gauge data informs road closures and evacuations, lowering nearby lakes, flood prediction, residents' safety."], c: ["CN-F-stream-gauge-warning"] },
  q22287: { t: "Q: discharge (definition and feedback)", k: "question prompt that carries information", p: ["Gauge data helps calculate discharge (streamflow): the volume of water moving down a river per unit of time.", "Higher than normal discharge means a high likelihood of flooding; discharge is 'definitely related to flood risk'."], c: ["CN-F-discharge", "CN-F-river-stage"] },
  q22290: { t: "Q: what happens to the water table when rain falls? (options)", k: "question prompt that carries information", p: ["The options distinguish the water table near the river from in the river."], c: ["CN-F-water-table", "MC-F-rain-only-in-river"] },
  q22298: { t: "Q: low starting level, which areas flood? (options name the gauge places)", k: "question prompt that carries information", p: ["Gauge 1 is the undeveloped area, gauge 2 Hidden Valley Farm, gauge 3 near the edge of Silverton."], c: ["CN-F-gauge-locations"], i: ["SIM-FE-gauge-markers"] },
  q22300: { t: "Q: highest risk of flood damage (prompt defines risk)", k: "question prompt that carries information", p: ["Check the water level at all three gauges.", "Consider both the likelihood of flooding and the damage it can cause in the area."], c: ["CN-F-hazard-impact-risk", "ST-F-013"], i: ["SIM-FE-gauge-cross-section"] },
  q22309: { t: "Q: how have buildings and roads changed flooding? (prompt)", k: "question prompt that carries information", p: ["Consider both the likelihood of flooding and the damages to people."], c: ["CN-F-hazard-impact-risk", "ST-F-013"] },
  q22314: { t: "Q: which surface is less permeable? (definition and feedback)", k: "question prompt that carries information", p: ["A high-permeability surface lets water move through it quickly; a low-permeability one slows it.", "Feedback: drops on the paved area run off rather than sinking in."], c: ["CN-F-permeability", "ST-F-035"] },
  q22327: { t: "Q: explain greater risk (prompt)", k: "question prompt that carries information", p: ["Consider both changes in the likelihood of flooding and the people and properties resulting from urbanization."], c: ["CN-F-hazard-impact-risk", "ST-F-013"] },
  q22326: { t: "Q: what happens along Route 8? (prompt)", k: "question prompt that carries information", p: ["Route 8 is in the bottom right of the map; how does what happens there affect people across the region?"], c: ["ST-F-033", "CN-F-place-functions"], i: ["SIM-FE-highway-shields"] },
  q22331: { t: "Q: why flash floods in developed areas? (options)", k: "question prompt that carries information", p: ["The options name four factors (flatter topography, more rain, lower water tables, fewer permeable surfaces); the key is permeability."], c: ["CN-F-flash-flood", "CN-F-impermeable-surfaces"] },
  q22336: { t: "Q: the combination of conditions for the most extreme floods (fill-in)", k: "question prompt that carries information", p: ["'While any one factor in the Flood Diamond could cause a flood …' precipitation, level of terrain, permeability and water table set high or low."], c: ["ST-F-028", "CN-F-flood-diamond"] },
  q22340: { t: "Q: why don't people move away? (all options keyed)", k: "question prompt that carries information", p: ["Jobs, family, recreation and education keep people in flood-prone places."], c: ["CN-F-why-live-near-rivers"] },
  q22341: { t: "Q: impacts of inundation (all keyed; feedback)", k: "question prompt that carries information", p: ["Ruined furniture and clothes, damaged cars, unsafe structures, polluted standing water that makes people sick, roads washed away; 'there are even more impacts'."], c: ["CN-F-flood-impacts", "CN-F-inundation"] },
  q22344: { t: "Q: impacts on a farm (options)", k: "question prompt that carries information", p: ["Animals drown, food cannot be sold, farm chemicals spread (keyed); 'crops watered' and 'tractors washed clean' are not."], c: ["CN-F-flood-impacts"] },
  q22342: { t: "Q: benefits of flooding (prompt and options)", k: "question prompt that carries information", p: ["'It might seem like there are only negative impacts … there are some benefits, too!': soil moisture, nutrients, replenished water."], c: ["CN-F-flood-benefits"] },
  q22346: { t: "Q: harms of strong currents (options)", k: "question prompt that carries information", p: ["Eroding banks, knocking down houses, washing chemicals into the river, carrying cars away."], c: ["CN-F-strong-currents", "CN-F-flood-impacts"] },
  q22348: { t: "Q: a rainstorm caused this flood but it is sunny (prompt)", k: "question prompt that carries information", p: ["The prompt states that flooding happened after the rain stopped."], c: ["ST-F-032", "MC-F-floods-stop-with-rain"] },
  q22354: { t: "Q: which Flood Diamond side does a levee change? (options)", k: "question prompt that carries information", p: ["The options pair a levee with each factor; the key is topography (the Teacher Edition accepts the others)."], c: ["ST-F-036", "CN-F-levee"] },
  q22359: { t: "Q: which places have major flood damage? (place names)", k: "question prompt that carries information", p: ["Names the places on the present map: airport, Brookside University, Bend Elementary, grocery store, retirement village."], c: ["CN-F-place-functions"], i: ["SIM-FE-poi-labels"] },
  q22360: { t: "Q: snapshot at the river's highest point (instruction)", k: "instruction", p: ["Set long, heavy, high; snapshot when the river is at its highest."], c: ["CN-F-model-time", "CN-F-levee-tool"], i: ["SIM-FE-time-slider"] },
  q22363: { t: "Q: what did Valley Park's levee protect? (feedback)", k: "feedback text", p: ["The levees were built to surround Valley Park; find the thick red line labelled 'Levee'."], c: ["CN-F-levee"] },
  q22366: { t: "Q: gauge 1 lies between Waterworks Park and the Retirement Village (prompt)", k: "question prompt that carries information", p: ["Gauge 1 is on the river between a park and a retirement village."], c: ["CN-F-place-functions", "CN-F-vulnerability"], i: ["SIM-FE-gauge-markers", "SIM-FE-poi-labels"] },
  q22371: { t: "Q: temperature anomaly (definition and feedback)", k: "question prompt that carries information", p: ["An anomaly is the difference between one year's average and the average over many years.", "Feedback: the red areas are higher than average."], c: ["CN-F-temp-anomaly"] },
  q22372: { t: "Q: water vapour and rain (prompt)", k: "question prompt that carries information", p: ["A 1°F rise gives 4% more water vapour in the air."], c: ["CN-F-warming-heavier-rain"] },
  q22375: { t: "Q: places that affect the most people (names)", k: "question prompt that carries information", p: ["Hospital, Bend Elementary, airport, retirement village, Bend Fields, Hidden Valley Farms."], c: ["CN-F-place-functions", "ST-F-022"], i: ["SIM-FE-poi-labels"] },
  q22395: { t: "Q: the hazard map in 100 years (feedback)", k: "feedback text", p: ["If warming brings more frequent large downpours, the floodplains would be expected to expand."], c: ["CN-F-warming-heavier-rain", "CN-F-hazard-map", "ST-F-026"] },
  q22401: { t: "Q: reasons for a decrease (prompt lists the factors)", k: "question prompt that carries information", p: ["The Flood Diamond's factors: topography, permeability, precipitation, water level."], c: ["CN-F-flood-diamond"] },
};
const QUESTION_ITEMS = Object.keys(ITEMS).filter((k) => k.startsWith("q")).map((k) => k.slice(1));

// Teacher Edition window shades (teacher-facing; listed because they are the basis for several nodes, and because
// what a teacher would have said aloud is part of what students met). Keyed "te" + plugin id.
const TE = {
  te17837: { t: "TE framing: module goals", c: ["CN-F-flood-diamond", "CN-F-phenomenon-vs-hazard", "K-LP-F-C8", "CN-F-time-period-maps"], p: ["The module's goal: how precipitation, topography, permeability and water table affect flood risk and impact; precipitation is amplified by climate change, the others by human action.", "Silverton is the same area as Silver City before development (consistent high permeability)."] },
  te17838: { t: "TE tip: the class dashboard; early questions elicit prior ideas", c: [], n: "classroom tool" },
  te18811: { t: "TE background: students form their own ideas from real data first", c: ["ST-F-001"], p: ["Students explore real data and cases to form their own ideas about why some areas flood."] },
  te17842: { t: "TE tip: Ambitious Science Teaching; incomplete answers are expected", c: [], n: "pedagogy" },
  te17848: { t: "TE discussion: how the four factors connect, before each one", c: ["CN-F-flood-diamond", "ST-F-028"], p: ["Students explain how the four factors connect before investigating each (the second route to the whole, ANY-F-028-routes)."] },
  te17854: { t: "TE tip: a flood as natural phenomenon versus natural hazard", c: ["CN-F-phenomenon-vs-hazard", "CN-F-flood-benefits"], p: ["A flood is a natural, often expected event; it becomes a hazard near people; floods benefit ecosystems."] },
  te18027: { t: "TE how-to: the Flood Explorer's three variables, revealed in stages", c: ["CN-F-storm-amount-duration", "CN-F-starting-water-level-control"], p: ["Three adjustable variables: Amount of Rain, Storm Duration, Starting Water Level; more features appear later."] },
  te17864: { t: "TE digging deeper: free play with the settings", c: ["ST-F-008"], p: ["Let students change settings to change the size of the flood."] },
  te17865: { t: "TE background: hazard, impact, risk", c: ["CN-F-hazard-impact-risk", "CN-F-inundation", "CN-F-strong-currents", "CN-F-flood-impacts"], p: ["A hazard is anything that can harm people or the environment; flood hazards are inundation and strong currents.", "An impact is an outcome of a hazard, negative or positive.", "Risk is the likelihood of a hazard causing a specific impact, and is uncertain."] },
  te17870: { t: "TE tip: certainty, from personal to scientific", c: ["ST-F-018", "ST-F-025"], p: ["Claim, explanation, rating of certainty; move from personal to scientific uncertainty."] },
  te18028: { t: "TE digging deeper: USGS current flood map", c: ["CN-F-real-flood-trends"], p: ["An outside interactive map of current flooding."] },
  te17874: { t: "TE discussion: who is at risk; the Summary Table", c: ["CN-F-vulnerability", "CN-F-socioeconomic-equity"], p: ["Older, sick and low-income people find preparing and evacuating harder."] },
  te17878: { t: "TE framing A2: precipitation and water table", c: ["ST-F-011", "ST-F-034", "ST-F-007"], p: ["Students set up 'controlled' experiments; the higher the water table, the more likely a flood even with fewer days of rain; the water model shows saturation."] },
  te17882: { t: "TE tip: dashboard and snapshots", c: [], n: "classroom tool" },
  te17884: { t: "TE background A2: why 500-year floods recur; flood size depends on two factors", c: ["CN-F-recurrence-interval", "ST-F-008", "ST-F-011", "CN-F-read-gauge-cross-section"], p: ["The flood's size on the acres graph depends on the amount of rain and the starting water table."] },
  te17888: { t: "TE tip: 100- and 500-year floods are hard; USGS recurrence resource", c: ["CN-F-recurrence-interval"], p: ["Recurrence designations are difficult for students; an outside USGS resource explains them."] },
  te17900: { t: "TE background: stage, velocity, width, discharge", c: ["CN-F-river-stage", "CN-F-discharge"], p: ["Gauges measure stage; velocity and width with stage give discharge."] },
  te17905: { t: "TE discussion: wells; a beach hole filling with water", c: ["CN-F-water-in-ground", "CN-F-water-table"], p: ["Everyday experiences of groundwater."] },
  te18030: { t: "TE background: cross-sections show the water table while the map shows flooding; pause and rewind", c: ["CN-F-read-gauge-cross-section", "CN-F-model-time"], p: ["Cross-sections show the water table while the map shows surface flooding; the time slider pauses and rewinds."] },
  te17913: { t: "TE discussion: flood names mislead; NPR article", c: ["CN-F-recurrence-interval", "MC-F-100yr-schedule", "MC-R-format-longer-likelier"], p: ["10-, 100- and 500-year names are based on history but suggest severity; ask whether the naming misleads."] },
  te17917: { t: "TE framing A3: land use, permeability, all four factors", c: ["ST-F-014", "ST-F-035", "CN-F-time-period-maps", "CN-F-green-space", "ST-F-028"], p: ["Silverton to Silver City; infiltration differs on surfaces; with all four factors students can reason through 'most any flood scenario'."] },
  te17920: { t: "TE digging deeper: local photos past and present", c: ["CN-F-urbanization"], p: ["Compare one's own town then and now."] },
  te17931: { t: "TE discussion: our community's development and flood risk", c: ["CN-F-urbanization", "CN-F-permeability"], p: ["How local development affects permeability and risk."] },
  te18024: { t: "TE how-to: the permeability map's colours", c: ["CN-F-read-permeability-layer"], p: ["Urban (red overlay) least permeable, rural (green) most, suburban (yellow) between; the Maps tab shows the other map types."] },
  te17936: { t: "TE discussion: talk moves; effects beyond the flooded places", c: ["ST-F-033", "CN-F-flood-impacts"], p: ["Midwest floods hurt farmers and cut food and goods transport to other regions."] },
  te17942: { t: "TE discussion: high water on roads; flash floods", c: ["CN-F-flash-flood", "CN-F-strong-currents"], p: ["The dangers of fast water on roads."] },
  te17945: { t: "TE discussion: guiding question; Summary Table", c: ["ST-F-014", "ST-F-026"], p: ["City expansion and reduced permeability raise risk; climate change."] },
  te17947: { t: "TE framing A4: inundation and strong currents; levees; vulnerability", c: ["CN-F-inundation", "CN-F-strong-currents", "CN-F-levee", "CN-F-vulnerability", "ST-F-030"], p: ["Two hazards; levees as the most widely used mitigation; who should be protected; negative impacts of levees."] },
  te17951: { t: "TE digging deeper: Missouri River 2011 documentary", c: ["CN-F-mitigation-options"], p: ["Community mitigation stories."] },
  te17952: { t: "TE discussion: how humans change flood outcomes", c: ["K-LP-F-C7"], p: ["Human settlement and land management can make floods better or worse; no claim is wrong."] },
  te18032: { t: "TE tip: inundation's dangers beyond drowning", c: ["CN-F-flood-impacts"], p: ["Students with little flood experience may not see the other dangers."] },
  te17961: { t: "TE digging deeper: make a PSA", c: ["CN-F-risk-communication"], p: ["Students warn their community."] },
  te17962: { t: "TE discussion: why a music video warns better", c: ["CN-F-risk-communication"], p: ["How safety messages are conveyed."] },
  te17965: { t: "TE discussion: many ways a levee works (topography, permeability, water table)", c: ["ST-F-036", "CN-F-levee"], p: ["A levee changes the bank's topography; a concrete levee is less permeable; levees on both sides raise the river's water and spare the land; the factors are not mutually exclusive."] },
  te17971: { t: "TE discussion: which place to protect; budgets", c: ["CN-F-vulnerability", "ST-F-022"], p: ["Groups defend their choice; what leaders weigh on a tight budget."] },
  te17972: { t: "TE digging deeper: USACE levees near you", c: ["CN-F-levee"], p: ["An outside map of real levees."] },
  te17980: { t: "TE discussion: who gets protected; equity", c: ["CN-F-socioeconomic-equity", "CN-F-vulnerability"], p: ["Wealthier neighbourhoods may get protection first."] },
  te17986: { t: "TE framing A5: climate change and development; Extreme rain; Silver Metropolis", c: ["CN-F-extreme-rain-setting", "CN-F-warming-heavier-rain", "CN-F-time-period-maps"], p: ["The 'Extreme rain' setting simulates more heavy downpours from climate change; Silver Metropolis is the future map."] },
  te18034: { t: "TE background: heavier precipitation; 'when it rains, it pours more'", c: ["CN-F-warming-heavier-rain", "CN-F-extreme-rain-setting", "CN-F-other-flood-causes"], p: ["Warming brings heavier precipitation and earlier snowmelt; heavier rain raises the potential for floods, not floods automatically."] },
  te18035: { t: "TE background: land use and urban expansion", c: ["CN-F-urbanization", "CN-F-impermeable-surfaces", "CN-F-time-period-maps"], p: ["Floodplain construction, impermeable surfaces, wetland removal, levees and channels change how land accommodates rain; Silver Metropolis has more impermeable surface."] },
  te18813: { t: "TE discussion: what other data would help place levees?", c: ["ST-F-025", "CN-F-about-this-model"], p: ["The map alone may not be enough to place levees well."] },
  te18010: { t: "TE tip: the post-test", c: [], n: "assessment" },
  te18021: { t: "TE discussion: the Summary Table, the guiding question, uncertainty", c: ["ST-F-028", "ST-F-025", "CN-F-mitigation-options"], p: ["Bring the patterns together into one explanation; the uncertainties of predicting future risk."] },
};

// The two simulations' own surfaces (from the code and the bundle; see the analysis document's sources).
const SURFACE = [
  ["SIM-FE-rain-amount", "Amount of Rain slider: Light / Med / Heavy / Ext (Ext only where offered); no units", ["CN-F-storm-amount-duration", "CN-F-extreme-rain-setting"]],
  ["SIM-FE-storm-duration", "Storm Duration menu: Short / Medium / Long / Very Long; never says days (1, 2, 3, 4 days)", ["CN-F-storm-amount-duration", "CN-F-model-time"]],
  ["SIM-FE-starting-water-level", "Starting Water Level slider: Low / Med / High; unexplained on screen (sets the ground's starting saturation 0, 1/3, 2/3)", ["CN-F-starting-water-level-control", "CN-F-water-table"]],
  ["SIM-FE-levee-button", "Levee button with the number of levees left (only on a4p5, a4p7, a5p5; 10 each)", ["CN-F-levee-tool", "CN-F-levee"]],
  ["SIM-FE-run-buttons", "Start/Stop, Restart (keeps settings and levees), Reload (resets); the difference is not stated", ["CN-F-model-time"]],
  ["SIM-FE-time-slider", "Time (days) slider 0 to 14; rewinds and replays a run", ["CN-F-model-time"]],
  ["SIM-FE-clock-weather", "Clock 'N days M hours' with a weather picture: partly cloudy before day 1, rain icons while it rains, sunny after the rain stops", ["CN-F-model-time"]],
  ["SIM-FE-map-water", "Light-blue water over the map, deeper water more opaque; no legend", ["CN-F-read-map-water"]],
  ["SIM-FE-map-terrain", "3D relief, elevation exaggerated 3x, near top-down (2D on a5p2)", ["CN-F-read-relief-shading", "CN-F-topography"]],
  ["SIM-FE-gauge-markers", "Numbered gauge markers 1 to 3 on the map; a click opens the gauge's tab", ["CN-F-gauge-locations"]],
  ["SIM-FE-levee-line", "Placed levees drawn as a pink line on the bank (no raised ground on the map)", ["CN-F-levee-tool"]],
  ["SIM-FE-place-labels", "Place labels: Silverton, Hidden Valley Farms, Hidden Lake (past); Silver City, Brookside, Plainsville, Southside, Waterworks Park, Bend Fields, Pine Hill Park (present and future)", ["CN-F-place-functions", "CN-F-time-period-maps"]],
  ["SIM-FE-poi-labels", "Points of interest: General Store (past); Brookside University, Retirement Village, Bend Elementary, Grocery Store, Hospital, Airport (present); plus theatre, high school, mall, amusement park (future)", ["CN-F-place-functions", "CN-F-vulnerability"]],
  ["SIM-FE-highway-shields", "Highway shields (8, 90, 52 on the present map); 'Route 8' is a shield, not a word", ["CN-F-place-functions"]],
  ["SIM-FE-presets", "Past / present / future maps; no on-screen name of the period; 'Silver Metropolis' appears nowhere on screen (its labels read Silver City)", ["CN-F-time-period-maps"]],
  ["SIM-FE-maps-tab", "Maps tab: Street, Topographic, Permeability buttons; the key shows only inside the active button", ["CN-F-read-permeability-layer", "CN-F-read-relief-shading"]],
  ["SIM-FE-perm-key", "Permeability key: High (rural) green, Medium (suburban) yellow, Low (urban) orange; absent on a5p4 by code reading", ["CN-F-read-permeability-layer", "CN-F-permeability"]],
  ["SIM-FE-topo-key", "Topographic key: flat and hilly terrain swatches; 'darker shaded areas are steeper'", ["CN-F-read-relief-shading"]],
  ["SIM-FE-graph", "Graph: Total Flood Area vs. Time; y 'Flood Area (acres)' 0 to 3400; x 'Time (days)' 0 to 14; one line; hover 'Days, Acres'", ["CN-F-read-flood-graph", "CN-F-acre-unit", "ST-F-003"]],
  ["SIM-FE-gauge-cross-section", "Gauge tab, 'Stream Gauge N: Cross-section': a side view of banks and river with no labels; blue fill under ground, a dark line (the water table) that rises; water above the ground when flooding; levees drawn as walls", ["CN-F-read-gauge-cross-section", "CN-F-water-table"]],
  ["SIM-FE-river-stage-graph", "Gauge tab, 'River Stage vs. Time': stage in feet over days, a coloured 'Flood Stage' line (13.6, 15, 28 ft); the hover says 'Acres'", ["CN-F-flood-stage", "CN-F-river-stage"]],
  ["SIM-FE-about", "About text: models explore the occurrence and extent of floods; cross-sections show how the water table's height is linked to flooding; the graph shows how fast flood water rises and recedes; place levees to mitigate risk; calls the Start button 'Play'", ["CN-F-models-as-tools", "CN-F-read-gauge-cross-section", "CN-F-levee-tool"]],
  ["SIM-LAB-water-table", "Lab water-table model: a side view of sandy ground, grass top, banks and a river; water as blue drops; no numbers, axes or labels", ["CN-F-read-lab-water-table", "CN-F-water-in-ground"]],
  ["SIM-LAB-start-level", "Lab Starting Water Level pulldown: Low / Medium / High (reloads the model; starts at Low)", ["CN-F-read-lab-water-table", "CN-F-starting-water-level-control"]],
  ["SIM-LAB-rain-slider", "Lab rain slider: sun to umbrella, no units", ["CN-F-read-lab-water-table"]],
  ["SIM-LAB-permeability", "Lab permeability model: green farm (soil) and black pavement side by side, starting dry", ["CN-F-read-lab-permeability"]],
  ["SIM-LAB-droplet", "Follow water droplet button: darkens the view except around one drop", ["CN-F-read-lab-permeability"]],
];

// ---------------------------------------------------------------------------------------------------------------
// Candidate concept nodes the store lacks. Fields: s strand; l label; lens (M materials, S space, T time); pw part |
// whole | frame; cls; f fact-or-claim; fe Flood Explorer; lab; needs (for S+); data; wrong (what goes wrong without
// it; required for S+, O-critical, R); now (what carries it today); sup {form, trigger, content, reuse, not, owner}.
const CN = {
  // F: the phenomenon, the frame, the model
  "CN-F-river-flood-phenomenon": { s: "F", l: "A river flood: a river overflows its banks onto normally dry land, here a town on a river with a storm coming", lens: "MST", pw: "frame", cls: "O-critical", f: "fact to give", fe: "shown as an effect (water leaves the river)", lab: "shown (the river rises)", data: "Not measured. The flood opening's know answers are recorded, not read.", wrong: "Without the scenario the map is an abstract picture: a student cannot tell what the blue is, why a storm matters, or whose town it is; the module set it with a video and 'a big rain storm on the way to Silverton' (a1p7).", now: "The opening clip and captions (plan 010 C11, built behind a switch on a1p7): floods in general, not this river or this storm.", sup: { form: "context set in the opening: one caption naming the place and the coming storm", trigger: "the opening, before the first run", content: "A town on a river, a storm on the way (a1p7's own sentence could be reused; Concord's text, licence not established).", not: "say where the town will flood", owner: "whether the opening names the place and the storm (design 6a decision)" } },
  "CN-F-flood-diamond": { s: "F", l: "The Flood Diamond: scientists consider four factors (precipitation, topography, permeability, water table)", lens: "MS", pw: "frame", cls: "O-critical", f: "doubtful", fe: "not modelled as such (three of the four are controls or maps)", lab: "not", data: "22336 (fill-in, the four at their extremes): 74.2% correct at final; the permeability and water-table blanks most often reversed (C1). EXP-F-met-flood-diamond cannot be detected (B3).", wrong: "The store's whole claim ST-F-028 requires it (dependencies, stated); with no channel, ST-F-028 stays out of reach (B3: in reach for fewer than 5 students). Without the names, 'the ground' and 'the water table' are not recognisable as causes at all.", now: "Nothing. The system-view question asks how 'the things that cause floods' connect without naming them.", sup: { form: "a small openable resource (the module's own diagram), offered by the family when the student has evidence under two factors", trigger: "two factors each have an exposure piece (design 6a: condition → interaction → the whole)", content: "The four names with a one-line gloss each; the module's diagram (credit Ethan McElroy; licence unknown).", not: "say how the factors combine or that they 'decide the flood together' (that is ST-F-028)", owner: "whether naming the four factors is a fact to give or already the whole claim; whether the diagram may be reused" } },
  "CN-F-models-as-tools": { s: "F", l: "Models are tools scientists use to predict where floods occur", lens: "", pw: "frame", cls: "O-enriching", f: "fact to give", fe: "n/a", lab: "n/a", data: "Not measured." },
  "CN-F-phenomenon-vs-hazard": { s: "K", l: "A flood is a natural phenomenon; it becomes a hazard when it reaches people and property", lens: "S", pw: "part", cls: "O-critical", f: "fact to give", fe: "not modelled (no people); the map shows where water reaches places", lab: "not", data: "Not measured directly; risk-by-flood-size answers (below) are its symptom.", wrong: "Without it a flood on empty land and a flood on a town look equally 'bad' (ST-F-012): 29.9% chose the undeveloped area as highest risk on 22300 (C1).", now: "Nothing in our environment.", sup: { form: "a sibling's sign that uses the idea as a claim someone holds (paired with the rival ST-F-012), and the risk words glossed where a risk statement first appears", trigger: "the first statement card about risk", content: "a4p1's sentence (Concord; licence unknown).", not: "say which place is at higher risk", owner: "wording of a gloss" } },
  "CN-F-about-this-model": { s: "F", l: "What the Flood Explorer does not model: rain landing on the land (runoff), flow speed and currents, levee failure, damage and people, water from upstream, climate", lens: "MST", pw: "frame", cls: "O-critical", f: "fact to give", fe: "n/a (it is a statement about the model)", lab: "n/a", data: "ST-F-025 asserted 17% on 22260 (C2); GAP-F-11: the systems S6 cell rated none.", wrong: "A student reads the model's silence as the world's: no damage means no harm; no breach means levees never fail; standing water from rain never appears, so a3p5's 'two ways' cannot be checked. The module's own text says 'in the two models' floods came both ways, which the Flood Explorer does not do (code reading, A2c).", now: "ST-F-025 (approved, about 'model limits'); nothing names a specific limit.", sup: { form: "an 'about this model' note the student can open, worded as what the model leaves out", trigger: "on request; or when a stance is given on a claim the model cannot show (e.g. ST-F-035, ST-F-037)", content: "a list of omissions, ours, checked against the code", not: "use it to correct a stance", owner: "write or approve the note" } },
  // W: water and ground
  "CN-F-water-table": { s: "W", l: "The water table: the top of the water-saturated ground; seen in a river, hidden underground; it rises with rain", lens: "MS", pw: "part", cls: "O-critical", f: "fact to give", fe: "drawn (the gauge cross-section's dark line), never named on screen", lab: "shown", data: "22290 (rain raises the table near and in the river): 51.9% first, 67.2% final; 19.2% first chose only 'near the river' (C1).", wrong: "The Starting Water Level control and the cross-section's dark line mean nothing; ST-F-011 and ST-F-034 cannot be read from a run. ST-F-011 is in reach for only 21 students because its prerequisite was met on the Lab page, outside the record (B1, B3).", now: "Nothing (the affordance tours point at gauge tabs, wordless).", sup: { form: "vocabulary at the moment it first matters: a gloss on the cross-section and on the Starting Water Level label, with the module's diagram openable", trigger: "the first time a gauge tab is opened, or the Starting Water Level changed", content: "a2p5's definition and diagram (Concord; licence unknown)", not: "say that a high table makes floods (ST-F-011)", owner: "gloss wording; whether the simulation's surface may carry a label" } },
  "CN-F-water-in-ground": { s: "W", l: "Ground holds water in the spaces between grains; below the water table those spaces are full (saturated)", lens: "M", pw: "part", cls: "O-critical", f: "fact to give", fe: "not shown (the cross-section has a blue fill, no grains)", lab: "shown (drops among sand)", data: "ST-F-034 asserted 52% on 22293 (C2); B4b: no association with comparing in the Lab model once class is accounted for.", wrong: "Saturation (ST-F-034) has no picture behind it; the rival 'groundwater is an underground lake' (MC-F-groundwater-lake) stays.", now: "Nothing.", sup: { form: "the Lab water model as the place it is seen; the module's diagram as an openable picture", trigger: "a stance or wonder on ST-F-034 or ST-F-011 (design 6a: effect → mechanism)", content: "a2p5 diagram", not: "assert ST-F-034", owner: "plan 016 decisions" } },
  "CN-F-starting-water-level-control": { s: "D", l: "Reading the Starting Water Level control: it sets how full of water the ground and river are at the start (the water table's starting height)", lens: "M", pw: "part", cls: "R", f: "fact to give", fe: "the control itself", lab: "the Lab pulldown of the same name", data: "22298 and 22299 pair: 29 of 308 reported the same areas at low and high (C1).", wrong: "Students change a slider labelled 'water level' and may read it as the river's height or the flood's depth, not the ground's wetness; then ST-F-011's result reads as trivial ('more water, more flood') and ST-F-010 is never confronted. The module never says it on a2p6; the About text links it only through the cross-sections.", now: "The wordless tour of starting-water-level points at it (affordances-flood.json); no words.", sup: { form: "a gloss on the label (hover or a picture of the cross-section's line at low, medium, high)", trigger: "first change of the control", content: "ours: three cross-section pictures", not: "say what follows for flooding", owner: "wording; whether the simulation's surface may be overlaid" } },
  "CN-F-permeability": { s: "W", l: "Permeability: how easily water passes through a surface; high on farms and fields, low on pavement and roofs", lens: "M", pw: "part", cls: "O-critical", f: "fact to give", fe: "drawn as the Permeability layer and key, never defined", lab: "shown (soaks in vs runs off)", data: "22336's permeability blank reversed by 29 of 306 at final (C1). 22314, 22317 not scored.", wrong: "The permeability layer is three colours with no meaning; ST-F-014 is read as 'cities are bigger' or 'more people' (the population-only reading ST-F-016: 61% on 22357, C2).", now: "Nothing.", sup: { form: "vocabulary at the moment: the Permeability key's words glossed; the Lab model for the mechanism", trigger: "the Maps tab's Permeability button first opened, or a period-map comparison first made", content: "a3p2's definition (22314's prompt); Concord, licence unknown", not: "say that paving makes floods bigger (ST-F-014)", owner: "gloss wording" } },
  "CN-F-impermeable-surfaces": { s: "L", l: "Development covers land with pavement, roofs and roads, which are low-permeability surfaces", lens: "MS", pw: "part", cls: "O-critical", f: "doubtful", fe: "drawn (the urban colour grows from past to future)", lab: "shown (black pavement)", data: "ST-F-035 asserted 62% on 22320 (C2, fully coded).", wrong: "Without it the map change is cosmetic; with it stated as fact the runoff mechanism (ST-F-035) is half given: a3p2's own text says building 'makes it difficult, if not impossible, for rainwater to pass into the ground'.", now: "Nothing.", sup: { form: "the period maps' own legends; a sibling's sign for the mechanism", trigger: "a period comparison", content: "the permeability key words", not: "state ST-F-035 as fact", owner: "where the fact (pavement is impermeable) ends and the claim (so it runs off and floods) begins" } },
  "CN-F-where-rain-goes": { s: "W", l: "Rain that falls may soak in, run downhill, evaporate or freeze", lens: "M", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled (rain raises saturation only)", lab: "shown (soak and run off)", data: "22237 has every option keyed; not scored." },
  "CN-F-two-ways-floods": { s: "W", l: "Floods come two ways: the river overflows, or rain stays on ground that cannot absorb it", lens: "MS", pw: "part", cls: "O-enriching", f: "claim to reason toward", fe: "not modelled (only river overflow)", lab: "shown (standing water on pavement)", data: "Not coded separately; the held ST-F-040 states it.", now: "Held (ST-F-040, owner's hold)." },
  "CN-F-flash-flood": { s: "W", l: "Flash floods: fast floods where water cannot soak in, commoner in developed areas", lens: "MT", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "not", data: "22332 ST-F-014 asserted 58% (C2, partly coded)." },
  // R: rain and storms
  "CN-F-storm-amount-duration": { s: "D", l: "Reading the rain controls: storms differ in how much rain falls (Light to Extreme) and how long (Short 1 day to Very Long 4 days)", lens: "MT", pw: "part", cls: "R", f: "fact to give", fe: "the controls", lab: "rain slider only", data: "22267: 24 of 308 chose a storm a2p1 does not offer (C1).", wrong: "The menu never says days; a student cannot connect 'Long' with how long the rain falls on the clock, so a flood lasting past the storm (ST-F-032) is invisible as such.", now: "Wordless tours of rain-amount and storm-length.", sup: { form: "a gloss on the Storm Duration menu: 'Long: 3 days of rain'", trigger: "first change of the menu", content: "ours, from FLOOD_STORM_LENGTHS", not: "say what any setting does to the flood", owner: "wording" } },
  "CN-F-extreme-rain-setting": { s: "D", l: "The Extreme setting stands for the heavier downpours a warmer climate brings", lens: "M", pw: "part", cls: "R", f: "fact to give", fe: "the setting (a5p2, a5p4, a5p5 only)", lab: "n/a", data: "ST-F-026 produced by fewer than 5 under L1 (B1).", wrong: "Without it ST-F-026's 'from a warmer climate' has no link to anything a run shows; Extreme is just 'more'. Note: on a5p4 and a5p5 Heavy raises the river more than Extreme (page values, 011-F6).", now: "Nothing.", sup: { form: "a gloss on 'Ext' where it is offered", trigger: "first time Extreme is selectable", content: "a5p2 page text (Concord)", not: "say climate change causes a particular flood", owner: "wording; the a5p4/a5p5 rain values" } },
  "CN-F-upstream-water": { s: "R", l: "Rivers gather water from far upstream (tributaries), which keeps arriving after local rain stops", lens: "ST", pw: "part", cls: "O-critical", f: "claim to reason toward", fe: "not modelled (no upstream inflow; the river rises from rain on saturation)", lab: "not", data: "ST-F-032 asserted 60% on 22348 (partly coded).", wrong: "ST-F-032's approved wording gives this as its 'because'; a student testing it in the Flood Explorer sees the flood continue for a different reason (the ground stays saturated while water stands, code reading), so the stated mechanism is not testable here.", now: "Only inside ST-F-032's approved wording.", sup: { form: "outside material (the a4p3 video) at the route's end; never on a sign as testable", trigger: "a Wonder on why the flood lasts", content: "a4p3 video (stock footage; licence unknown)", not: "pose it as testable in the Flood Explorer", owner: "whether ST-F-032's 'because' clause stays (it asserts a mechanism the model does not have)" } },
  "CN-F-water-flows-downhill": { s: "R", l: "Water flows downhill under gravity, so rivers and low land collect it", lens: "S", pw: "part", cls: "O-critical", f: "fact to give", fe: "shown as an effect (water spreads from the river to low land)", lab: "shown", data: "22246 (where floods first): 64.6% correct at final (C1).", wrong: "Without it ST-F-001 is a pattern with no reason; a prediction picks steep or high places (35% did not choose C on 22246 at final).", now: "Nothing.", sup: { form: "assumed prior knowledge; the relief map's key ('darker is steeper') makes it usable", trigger: "none needed beyond the key", content: "-", not: "-", owner: "none" } },
  "CN-F-flow-speed-slope": { s: "R", l: "Water flows faster down steep slopes", lens: "S", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "not", data: "22239, 22240 not scored." },
  "CN-F-river-flow-direction": { s: "V", l: "Which way the river flows: upstream and downstream on the map", lens: "S", pw: "part", cls: "O-critical", f: "fact to give", fe: "not shown (no arrow or label)", lab: "n/a", data: "ST-F-030 asserted 77% on 22361 (case study, partly coded), 9% on 22362, 24% on 22392.", wrong: "'More water farther down the river' (ST-F-030) cannot be looked for: a student does not know which side of a levee is downstream on the Flood Explorer map.", now: "Nothing.", sup: { form: "a wordless point along the river from source to outlet, then a word ('downstream') when a levee is placed", trigger: "first levee placed", content: "ours", not: "say what happens downstream", owner: "whether a flow arrow may be drawn" } },
  "CN-F-warming-heavier-rain": { s: "R", l: "Warmer air holds more water vapour (about 4% per °F), so downpours get heavier", lens: "MT", pw: "part", cls: "O-critical", f: "fact to give", fe: "not modelled (no climate)", lab: "not", data: "ST-F-026 asserted 61% on 22276, 36% on 22305 (C2); produced almost never (B1).", wrong: "ST-F-026 says 'from a warmer climate': without this link the model's Extreme storm and the climate are unconnected, and the climate rival ideas (MC-R-*) stay untouched.", now: "Nothing.", sup: { form: "outside material: the module's graph, openable", trigger: "when Extreme is first used, or a stance on ST-F-026", content: "a5p1 graph (Climate Central; licence unknown)", not: "attach it to a single run as proof", owner: "whether outside material belongs in the open environment (design decision 10)" } },
  "CN-F-climate-vs-weather": { s: "R", l: "Climate is long-term weather; one year or one storm is weather", lens: "T", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "not", data: "Not measured." },
  "CN-F-temp-anomaly": { s: "R", l: "Reading a temperature anomaly graph (difference from a long-term average)", lens: "T", pw: "part", cls: "O-enriching", f: "fact to give", fe: "n/a", lab: "n/a", data: "22371 not separately reported." },
  "CN-F-real-flood-trends": { s: "R", l: "Real data: more large floods in the Midwest and Northeast, fewer in the Southwest; more precipitation in the Midwest", lens: "ST", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "not", data: "22262, 22278, 22282, 22400 not scored (none of ours)." },
  "CN-F-other-flood-causes": { s: "R", l: "Floods also come from snowmelt and storm surges", lens: "M", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "not", data: "Not measured." },
  // L: land use and time periods
  "CN-F-topography": { s: "L", l: "Topography: the shape and height of the land", lens: "S", pw: "part", cls: "O-critical", f: "fact to give", fe: "drawn (3D relief; Topographic layer)", lab: "drawn (banks)", data: "22236 not scored.", wrong: "The word is in the whole claim and in the levee question (a levee changes the topography, ST-F-036); without it a student cannot name the land as a cause.", now: "Nothing.", sup: { form: "the Topographic key and a gloss on the button", trigger: "first time the Topographic layer is opened", content: "a1p5 definition (Concord)", not: "-", owner: "gloss wording" } },
  "CN-F-read-relief-shading": { s: "D", l: "Reading relief: darker shading is steeper; flat land is light", lens: "S", pw: "part", cls: "R", f: "fact to give", fe: "Topographic key says so", lab: "n/a", data: "22244, 22245 not scored. Map layers ever opened by 79 of 306 students (A0).", wrong: "A student cannot find the low flat land the flood will reach before running; ST-F-001 becomes 'the blue went there' rather than 'the low flat land floods'.", now: "The simulation's own key (inside the active button only).", sup: { form: "the key already exists; a wordless point at the Maps tab once", trigger: "first visit with the map", content: "-", not: "-", owner: "none" } },
  "CN-F-floodplain": { s: "L", l: "Floodplain: the low land beside a river that floods", lens: "S", pw: "part", cls: "O-enriching", f: "doubtful", fe: "shown as an effect (where the water goes)", lab: "n/a", data: "Not measured.", now: "Nothing.", sup: { form: "the word, after ST-F-001 is attested", trigger: "ST-F-001 attested", content: "a1p7's definition", not: "give it before: the definition states ST-F-001", owner: "whether the word may be given before the claim" } },
  "CN-F-time-period-maps": { s: "D", l: "The three maps are the same place at three times: Silverton (1800s, farms), Silver City (today), Silver Metropolis (100 years on)", lens: "ST", pw: "part", cls: "R", f: "fact to give", fe: "the presets; no period name on screen", lab: "n/a", data: "ST-F-014 stated 47.9% if exposed vs 46.0% if not (D1): no exposure effect.", wrong: "With no period name on screen, a student may take a new map for a new town, so 'the same storm floods more here' does not mean 'development changed the flood' (ST-F-014, ST-F-027); the rival ST-F-015 is not even in play.", now: "Nothing; no page lets the student change the map (A1).", sup: { form: "a title on the map naming place and year; a picture of the other period openable beside the run", trigger: "each period page entered", content: "a3p3's paired maps (Concord)", not: "say which floods more", owner: "whether an open page offers period switching (it would make ST-F-014 testable within one student's runs)" } },
  "CN-F-urbanization": { s: "L", l: "Towns grow along rivers: more people, buildings and roads, less natural land", lens: "MST", pw: "part", cls: "O-enriching", f: "fact to give", fe: "drawn (maps differ)", lab: "n/a", data: "22308 every option keyed; not scored." },
  "CN-F-why-live-near-rivers": { s: "K", l: "People live by rivers for trade, jobs, farming soil and family", lens: "S", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "n/a", data: "22340 every option keyed." },
  "CN-F-green-space": { s: "V", l: "A permeable green buffer between river and city lowers damage", lens: "MS", pw: "part", cls: "O-enriching", f: "claim to reason toward", fe: "not testable (maps fixed)", lab: "not", data: "22335 not coded." },
  // V: levees and mitigation
  "CN-F-levee": { s: "V", l: "A levee: a high bank or wall of earth or concrete along a river; real levees can be breached", lens: "MS", pw: "part", cls: "O-critical", f: "fact to give", fe: "the tool places raised ground, drawn as a pink line on the map and a wall in a cross-section", lab: "not", data: "22354 (levee changes topography): 71.4% final by the key, 96.8% by the Teacher Edition's reading (C1).", wrong: "The levee tool is a pink line; without knowing a levee is raised ground the student cannot reason why water goes round its end (ST-F-021) or onto the other bank (ST-F-023), and ST-F-036 has nothing to rest on.", now: "Wordless tour of the levee button.", sup: { form: "the module's two photos openable from the levee button; a gloss 'a raised bank'", trigger: "first time the levee button is available", content: "a4p4 photos (Roy Arrigo; Army Corps, public domain likely but not established)", not: "say what a levee does to the flood", owner: "photo licences; gloss" } },
  "CN-F-levee-tool": { s: "D", l: "Using the levee tool: choose bank segments, a limited number (levees are expensive)", lens: "S", pw: "part", cls: "R", f: "fact to give", fe: "the tool", lab: "n/a", data: "Placed levees 145, 134, 183 students on a4p5, a4p7, a5p5; a completed run with levees 28, 26, 63 (B2).", wrong: "Most who placed levees never saw a run end with them in place, so levee claims (ST-F-019, 021, 023) rest on nothing they saw. The instruction picture (a4p5) is uncaptioned.", now: "Wordless tour of the levee button.", sup: { form: "a wordless tour of the bank segments (no anchor exists today)", trigger: "first levee button press", content: "ours", not: "suggest where to place", owner: "whether bank segments get anchors" } },
  "CN-F-mitigation-options": { s: "V", l: "Other ways to reduce flood harm: dams, spillways, warnings, green space, not building in floodplains", lens: "S", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "not", data: "22397 not separately reported." },
  // K: risk, consequence, recurrence
  "CN-F-hazard-impact-risk": { s: "K", l: "The words hazard (what can harm), impact (the harm done) and risk (how likely a hazard is to cause an impact)", lens: "S", pw: "part", cls: "O-critical", f: "doubtful", fe: "not modelled", lab: "not", data: "Risk by flood size alone 42% on 22295 (partly coded); by population alone 61% on 22357 (fully coded), 8-10% elsewhere (C2).", wrong: "Risk is judged by one side only: the place that floods most (ST-F-012) or the place with most people (ST-F-016). The module defines risk for students once (a2p1) and otherwise leaves it to the teacher (TE a1p8).", now: "Nothing; ST-F-013 is an approved statement but stating it is the claim.", sup: { form: "a gloss of the word 'risk' where a risk statement is posed; the two rivals as siblings' signs", trigger: "the first statement card about risk", content: "a2p1's sentence (Concord)", not: "say which place is at higher risk; give 'risk = likelihood and loss' as a rule (that is ST-F-013)", owner: "where the line falls: is the definition a fact to give or the claim itself" } },
  "CN-F-flood-impacts": { s: "K", l: "What floods do: ruin homes and belongings, cut roads, ruin farms, pollute water, endanger health", lens: "MS", pw: "part", cls: "O-critical", f: "fact to give", fe: "not modelled (water only, never damage)", lab: "not", data: "ST-F-033 asserted 51-78% where coded (partly coded). The Teacher Edition warns that students with little flood experience miss the dangers beyond drowning (a4p2).", wrong: "The model shows water, never loss; 'more to lose' (ST-F-013, ST-F-022) and 'cut off by a road' (ST-F-033) need the student to supply the harm.", now: "The opening clip's captions ('damage homes').", sup: { form: "the opening (impact pictures); later a small openable gallery of the module's photos", trigger: "the opening; a risk card", content: "a1p2 video, a4p2 photo (licences unknown)", not: "rank places", owner: "outside material decision" } },
  "CN-F-vulnerability": { s: "K", l: "Some people and places are more vulnerable: the elderly, the sick, schools, hospitals, people who cannot afford to leave", lens: "S", pw: "part", cls: "O-critical", f: "fact to give", fe: "not modelled (labels only)", lab: "not", data: "22366 (protect the retirement village side): 45.8% final, 'both sides' 45.5% (C1). 22375's exact key not meaningful.", wrong: "The keyed answers on a4p7 and a5p2 depend on knowing a retirement village or school holds vulnerable people; without it a levee choice is about acreage alone.", now: "Nothing.", sup: { form: "a sibling raises it as a value ('I'd protect the retirement village first')", trigger: "levee page with a choice of places", content: "ours", not: "say which place to protect", owner: "wording; TR-F-10's proposal PROP-F-O2 is the nearest" } },
  "CN-F-place-functions": { s: "D", l: "Reading the street map's places: what each labelled place is and who uses it (hospital, school, retirement village, airport, university, fields, park, Route 8)", lens: "S", pw: "part", cls: "R", f: "fact to give", fe: "labels on the map", lab: "n/a", data: "Not measured (the map has no event).", wrong: "Without it a flooded label is just a word; Route 8 is a numbered shield, so 'what happens along Route 8' (22326) cannot be found from the screen.", now: "Labels on the map image.", sup: { form: "hover names on points of interest; 'Route 8' readable", trigger: "first levee page; first risk card", content: "ours", not: "rank places", owner: "whether the map may carry hover text" } },
  "CN-F-inundation": { s: "K", l: "Inundation: water over normally dry ground; deeper is more dangerous", lens: "MS", pw: "part", cls: "O-enriching", f: "fact to give", fe: "shown as extent; depth only as opacity", lab: "n/a", data: "Not measured." },
  "CN-F-strong-currents": { s: "K", l: "Strong currents: fast flood water that erodes, knocks down and sweeps away", lens: "MS", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "not", data: "Not coded (22346, 22350)." },
  "CN-F-flood-benefits": { s: "K", l: "Floods also benefit land and ecosystems: soil nutrients, moisture, water", lens: "MT", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not modelled", lab: "not", data: "22342 not scored; GAP-F-04 recommends 'leave out'." },
  "CN-F-recurrence-interval": { s: "K", l: "A '500-year flood' is a river level with about a 1-in-500 chance each year, from the historical record", lens: "T", pw: "part", cls: "O-critical", f: "doubtful", fe: "not modelled (one storm per run)", lab: "not", data: "22304 (another 500-year flood soon?): 84.1% 'yes' at final, 49 'no' (15.9%); 22273 99.7% (C1). ST-F-037 asserted 81% on 22305 (fully coded).", wrong: "The module's own wording ('would be expected once every 500 years', a2p2 text and 22273's feedback) is the schedule idea ST-F-038; with no model and no outside material, a student meeting a recurrence statement has nothing to reason from.", now: "ST-F-037, 038, 039, 041 approved (no page, no reveal, no triad).", sup: { form: "outside material: the a2p2 case (five 500-year floods) as a puzzle someone raises; a sibling holding ST-F-038 against one holding ST-F-037", trigger: "at the route's end, or a Wonder about how often floods come", content: "a2p2 text and maps (IFIS; licence unknown)", not: "define it in the module's 'expected once every 500 years' words", owner: "the recurrence strand has no channel: decide whether it is in scope for the open environment" } },
  "CN-F-hazard-map": { s: "K", l: "Reading a flood hazard map (100- and 500-year zones; inundation maps)", lens: "S", pw: "part", cls: "O-enriching", f: "fact to give", fe: "n/a", lab: "n/a", data: "22395, 22396 not separately reported." },
  "CN-F-river-stage": { s: "K", l: "River stage: the water level at a gauge", lens: "ST", pw: "part", cls: "O-critical", f: "fact to give", fe: "drawn (River Stage vs. Time in feet)", lab: "n/a", data: "Gauge tabs opened by 191 of 306 students on some page (A0).", wrong: "The gauge tab's right-hand graph is unreadable without it; the stage is the only display of the river at a place over time.", now: "Wordless gauge tours.", sup: { form: "a gloss on the graph title", trigger: "first gauge tab", content: "a2p4 caption", not: "-", owner: "wording" } },
  "CN-F-flood-stage": { s: "D", l: "Reading the Flood Stage line: water above it means flooding at that gauge", lens: "ST", pw: "part", cls: "R", f: "fact to give", fe: "drawn, with a key reading 'Flood Stage'", lab: "n/a", data: "Not measured; never mentioned by the module.", wrong: "The line is the gauge's verdict on flooding; without reading it 22298 and 22299 (which areas flood) are answered from the map or not at all (22298: 43.2% correct at final).", now: "The simulation's own key.", sup: { form: "a gloss on the 'Flood Stage' key", trigger: "first gauge tab", content: "ours", not: "-", owner: "wording" } },
  "CN-F-stream-gauge-warning": { s: "K", l: "Stream gauges measure rivers so communities can warn, close roads and evacuate", lens: "ST", pw: "part", cls: "O-enriching", f: "fact to give", fe: "gauges exist; warnings not modelled", lab: "n/a", data: "22285 every option keyed." },
  "CN-F-discharge": { s: "K", l: "Discharge: volume of water passing per unit time; above normal signals flooding", lens: "MT", pw: "part", cls: "O-enriching", f: "fact to give", fe: "not shown", lab: "n/a", data: "22287 not scored." },
  "CN-F-risk-communication": { s: "K", l: "How warnings reach people ('Turn Around, Don't Drown')", lens: "", pw: "part", cls: "O-enriching", f: "fact to give", fe: "n/a", lab: "n/a", data: "Not coded." },
  "CN-F-socioeconomic-equity": { s: "K", l: "Preparing, evacuating and protection cost money; poorer communities are hit first and worst (teacher materials)", lens: "S", pw: "part", cls: "O-enriching", f: "claim to reason toward", fe: "not modelled", lab: "n/a", data: "Not coded." },
  "CN-F-flood-size-measures": { s: "D", l: "Flood size is measured as area flooded (acres) and how long land stays flooded (days)", lens: "ST", pw: "part", cls: "R", f: "fact to give", fe: "the graph", lab: "n/a", data: "22323 (longer now): 45.7% final; 22324 (more acres now) 71.1% (C1): duration is read worse than area.", wrong: "Students compare 'how much blue' at one moment; duration (A1 proposal C9) is missed, and ST-F-014 and ST-F-027 say 'bigger' and 'worse' without naming duration.", now: "Nothing.", sup: { form: "graph gloss (below)", trigger: "first graph view", content: "a2p1's sentence", not: "-", owner: "-" } },
  "CN-F-read-flood-graph": { s: "D", l: "Reading the Total Flood Area graph: acres over days; the peak; how long it stays above zero; hover and rewind", lens: "ST", pw: "part", cls: "R", f: "fact to give", fe: "the graph", lab: "n/a", data: "22251 69.7% at first save, 98.7% final after feedback; 22266 without a check button 68.5% to 72.1% (C1). The graph is open on load, so reading cannot be detected (B1, D2).", wrong: "About three in ten first misread the peak; without feedback they stay misread (22266). Flood after the rain (ST-F-032) is read off this graph; only 17.5% of exposed students showed any attention signal at that moment (B1).", now: "ST-F-003 (approved 'about representation') and the wordless graph tour.", sup: { form: "a wordless point at the peak and at the day the rain stopped, the first time a run passes them unattended (design 6a 'time and place')", trigger: "seen-enough C or D with no attention signal", content: "ours", not: "read the value for the student", owner: "already in design 6a; approve" } },
  "CN-F-acre-unit": { s: "D", l: "An acre is a unit of land area (about a football field)", lens: "S", pw: "part", cls: "R", f: "fact to give", fe: "axis label", lab: "n/a", data: "Not measured; never defined in the module.", wrong: "Inferred: numbers like 1,400 acres carry no sense of scale; comparisons still work, so the harm is small.", now: "Nothing.", sup: { form: "a hover gloss on the axis", trigger: "first graph hover", content: "ours", not: "-", owner: "wording" } },
  "CN-F-model-time": { s: "D", l: "Model time: days and hours on the clock; rain starts on day 1 and stops after the storm's days (the sun shows); runs last 14 days; the slider rewinds", lens: "T", pw: "part", cls: "R", f: "fact to give", fe: "clock, weather picture, time slider", lab: "never ends by itself", data: "Half the abandoned runs were cut after day 4.8 of 14, mostly after the peak (B0); 17% of visits ran and saw nothing (design 1).", wrong: "A student who does not see when the rain stops cannot see the flood go on after it (ST-F-032 attended 17.5%), and cuts runs before anything is shown (situation S1).", now: "The clock's weather icon (unlabelled); wordless time-slider tour.", sup: { form: "a wordless point at the clock's sun when the rain stops, once", trigger: "the first rain-ends moment in a run the student is watching", content: "-", not: "say the flood continues", owner: "approve the point" } },
  "CN-F-read-map-water": { s: "D", l: "Reading water on the map or a satellite picture: blue is water; flooded land is blue outside the river's usual course", lens: "S", pw: "part", cls: "R", f: "fact to give", fe: "the map", lab: "n/a", data: "Not measured (the map has no event).", wrong: "Inferred: low; the module and the simulation both rely on it without a legend.", now: "Nothing.", sup: { form: "none needed beyond the opening's pictures", trigger: "-", content: "-", not: "-", owner: "none" } },
  "CN-F-gauge-locations": { s: "D", l: "Where the gauges are: 1 on undeveloped land, 2 near Hidden Valley Farm, 3 at the edge of town", lens: "S", pw: "part", cls: "R", f: "fact to give", fe: "numbered markers; places only by label", lab: "n/a", data: "22300 (highest risk at medium): 45.1% chose gauge 3; 29.9% gauge 1 (C1).", wrong: "Risk at a gauge needs knowing what is there; the tabs all read 'Gauge'.", now: "Wordless gauge tours (tab, not marker).", sup: { form: "tab tooltips naming the place", trigger: "first gauge tab", content: "a2p6 page text", not: "-", owner: "wording" } },
  "CN-F-read-gauge-cross-section": { s: "D", l: "Reading a gauge cross-section: a side slice of banks and river; blue fill is water underground, the dark line its top (the water table); water above the ground is flooding", lens: "MS", pw: "part", cls: "R", f: "fact to give", fe: "the picture has no labels", lab: "similar side view", data: "Gauge tabs opened by 152 of 281 on a2p6 (A0); ST-F-011 attended 96.7% where exposed (B1).", wrong: "The saturation proxy (ST-F-034's reveal) is a moving line nobody has named; without the key a2p6 gave in text and video, the line is decoration.", now: "Nothing (tours point at the tab only).", sup: { form: "a key beside the cross-section: three words with pointers", trigger: "first gauge tab", content: "a2p6 page text (Concord)", not: "say the line reaching the top causes the flood", owner: "wording; overlay on the simulation" } },
  "CN-F-read-permeability-layer": { s: "D", l: "Reading the Permeability layer: green high (rural), yellow medium (suburban), orange low (urban)", lens: "MS", pw: "part", cls: "R", f: "fact to give", fe: "key inside the active button; no key on a5p4 (code reading)", lab: "n/a", data: "Permeability layer opened by 10 students on a3p4 (A0); a3p4 opens on it.", wrong: "On a3p4 and a5p4 the page opens on colours a student may never decode (a5p4 has no key by code reading); a5p3's caption says red where the key says orange.", now: "The simulation's key, when shown.", sup: { form: "make the key visible whenever the layer is", trigger: "layer shown", content: "-", not: "-", owner: "a5p4's missing key" } },
  "CN-F-read-lab-water-table": { s: "D", l: "Reading the Lab water-table model: a side view of ground and river; drops are water; rain and starting level controls", lens: "MS", pw: "part", cls: "R", f: "fact to give", fe: "n/a", lab: "the model", data: "a2p5: 247 ran; 99 compared two conditions; 16 changed nothing (B4).", wrong: "Watched once without comparing (half on a3p2 ran once), the model shows rain falling and nothing to compare.", now: "Not built in our environment (plan 016 drafted).", sup: { form: "a wordless tour when the Lab model is in", trigger: "first open", content: "plan 016", not: "-", owner: "plan 016" } },
  "CN-F-read-lab-permeability": { s: "D", l: "Reading the Lab permeability model: green is farm, black is pavement; follow a droplet", lens: "M", pw: "part", cls: "R", f: "fact to give", fe: "n/a", lab: "the model", data: "Followed a droplet: 140 of 244 at least once; following goes with stating runoff in 8 of 9 classes (B4b).", wrong: "Without following a droplet the contrast between surfaces is hard to see; the module's text names the colours (a3p2).", now: "Not built (plan 016).", sup: { form: "point at the droplet button", trigger: "first open", content: "plan 016", not: "-", owner: "plan 016" } },
};

// ---------------------------------------------------------------------------------------------------------------
// Store nodes: class and notes. K-LP-F-* (knowledge nodes, one per learning point LP-F-*), ST-F-* (statements,
// with their claim record where one exists) and MC-* (misconception nodes). Fields as for CN; s strand; lens and pw
// for statements are derived from the claim record's dimensions where one exists, otherwise given here.
const KN = {
  "K-LP-F-C1": ["F", "MST", "frame", "O-critical", "what a flood is and its hazards"],
  "K-LP-F-C2": ["L", "S", "part", "S+", "floods become hazards near and level with the river"],
  "K-LP-F-C3": ["K", "S", "part", "O-critical", "flood hazards cause damages and losses"],
  "K-LP-F-C4": ["W", "MST", "part", "S", "the factors of flooding"],
  "K-LP-F-C5": ["K", "T", "part", "O-critical", "prediction involves uncertainty"],
  "K-LP-F-C6": ["K", "ST", "part", "S+", "risk combines uncertainty and impact at a place and time"],
  "K-LP-F-C7": ["V", "MS", "part", "S+", "human actions raise or lower risk"],
  "K-LP-F-C8": ["R", "MT", "part", "S+", "future risk rises with climate and land management"],
  "K-LP-F-P1": ["F", "", "frame", "S", "using the Flood Explorer as a model"],
  "K-LP-F-P2": ["F", "", "frame", "S", "argument from evidence"],
  "K-LP-F-P3": ["D", "ST", "frame", "R", "reading the graph"],
  "K-LP-F-P4": ["F", "", "frame", "S", "planning several runs"],
  "K-LP-F-P5": ["V", "S", "frame", "S", "design under constraint"],
  "K-LP-F-R1": ["K", "S", "part", "S+", "risk = likelihood with damage"],
  "K-LP-F-R2": ["F", "", "frame", "S+", "uncertainty explained with model evidence"],
  "K-LP-F-R3": ["F", "", "frame", "S", "control of variables"],
  "K-LP-F-R4": ["L", "ST", "part", "S+", "comparison across maps and times"],
  "K-LP-F-R5": ["F", "MST", "whole", "S+", "the Flood Diamond as a system"],
  "K-LP-F-R6": ["V", "S", "part", "S", "trade-offs and unintended consequences"],
};
// Statements: [strand, class, fact-or-claim, needs (outside ideas, for S+), Flood Explorer, Lab, data, wrong, now, sup]
// sup only where the statement itself needs a channel beyond its own card.
const STN = {
  "ST-F-001": ["L", "S+", "claim", ["CN-F-water-flows-downhill", "CN-F-read-relief-shading"], "testable (one run, map at the peak)", "not", "Asserted 81% on 22247 before any run, 58% on 22250 (C2); stated 75% if exposed vs 58.5% if not (D1).", "Without reading relief the pattern is 'where the blue went', not 'low flat land by the river'.", "Approved statement; TR-F-01, TR-F-02."],
  "ST-F-002": ["L", "S", "claim", [], "testable", "not", "Pre-empted by 22250's prompt (A1).", "", "SW-F-002 sign wording."],
  "ST-F-003": ["D", "R", "fact", [], "the graph", "n/a", "22251 69.7% first, 98.7% final with feedback (C1).", "See CN-F-read-flood-graph.", "Approved 'about' statement."],
  "ST-F-004": ["L", "S+", "claim", ["CN-F-topography"], "testable (two runs, map)", "not", "No direct question (A1).", "Needs the land as a named cause.", "TR-F-02."],
  "ST-F-005": ["R", "S", "claim", [], "testable", "not", "MC 4% of 281 on 22268 (C2).", "", "TR-F-03."],
  "ST-F-006": ["R", "S", "claim", [], "testable", "not", "MC 2% (C2).", "", "TR-F-03."],
  "ST-F-007": ["F", "O-enriching", "claim", [], "procedure, not a claim about the flood", "n/a", "The module does the controlling for the student (A1).", "", "SW-F-007; posed only on a signalled wish to test (amendment 18)."],
  "ST-F-008": ["R", "S", "claim", [], "testable (four runs, graph peak)", "rain only", "Stated 92.1% if exposed vs 67.0% (D1, the one clear exposure effect); 14 of 116 exposed-and-stated cite what they saw.", "", "TR-F-03, TR-F-04, TR-F-17."],
  "ST-F-009": ["R", "S", "claim", [], "testable (time course after the rain ends)", "not", "Fewer than 5 of 182 on 22348 (partly coded).", "", "TR-F-05, TR-F-15."],
  "ST-F-010": ["W", "S+", "claim", ["CN-F-starting-water-level-control"], "testable (three runs, gauges)", "shown", "Same areas at low and high: 29 of 308 (C1).", "", "TR-F-06."],
  "ST-F-011": ["W", "S+", "claim", ["CN-F-water-table", "CN-F-starting-water-level-control"], "testable (gauges; graph)", "shown", "Stated 72% on 22293 (Lab page); no exposure effect (D1 41.8% vs 47.1%).", "The control's meaning is the gap: 'water level' read as the river or the flood.", "TR-F-06."],
  "ST-F-012": ["K", "S+", "claim", ["CN-F-phenomenon-vs-hazard"], "partly (where water reaches)", "not", "42% of 232 on 22295 (partly coded); 29.9% on 22300 (C1).", "", "No triad."],
  "ST-F-013": ["K", "S+", "claim", ["CN-F-hazard-impact-risk", "CN-F-flood-impacts", "CN-F-place-functions"], "partly: likelihood and extent at places are shown; loss is not", "not", "Asserted 24% on 22295 (partly), 14% on 22301 (C2).", "With only the map, risk collapses to flood size or to population.", "Approved; no triad."],
  "ST-F-014": ["L", "S+", "claim", ["CN-F-time-period-maps", "CN-F-permeability"], "across maps only: no page offers both; against a given picture", "the mechanism only (Lab permeability)", "Stated 47.9% if exposed vs 46.0% (D1): no exposure effect.", "", "TR-F-07."],
  "ST-F-015": ["L", "S+", "claim", ["CN-F-time-period-maps"], "across maps only", "not", "22323 'same duration' and 22324 'same area' chosen by a minority (C1).", "", "TR-F-07, TR-F-08, TR-F-16."],
  "ST-F-016": ["K", "S+", "claim", ["CN-F-hazard-impact-risk"], "partly", "not", "61% on 22357 (fully coded); 8-10% elsewhere (C2); the module's own key reasons this way on 22325 (A1 M2).", "", "No triad."],
  "ST-F-017": ["K", "S+", "claim", ["CN-F-place-functions"], "partly (a road under water is visible)", "not", "Fewer than 5 per question (partly coded).", "", "No triad."],
  "ST-F-018": ["F", "O-enriching", "claim", [], "a practice", "n/a", "Asserted 50% on 22260 (C2).", "", "SW-F-018."],
  "ST-F-019": ["V", "S+", "claim", ["CN-F-levee", "CN-F-levee-tool"], "testable (two runs, map)", "not", "First asked at a4p4 with no simulation; stated 74% on 22355 (C2).", "", "TR-F-09, TR-F-12."],
  "ST-F-020": ["V", "S", "claim", [], "testable (map; produced heading not derivable)", "not", "Rare after levee experience (fewer than 5 of 202 on 22358).", "", "TR-F-09, TR-F-10, TR-F-11."],
  "ST-F-021": ["V", "S", "claim", [], "testable (water round the end)", "not", "Stated 12% on 22358 (C2).", "", "TR-F-12, TR-F-13, SW-F-021."],
  "ST-F-022": ["K", "O-critical", "claim", ["CN-F-place-functions", "CN-F-vulnerability"], "not modelled (no people)", "not", "Asserted 52% on 22357, 69% on 22379 (C2).", "Without it, levee choices and risk judgements weigh acres only.", "Approved; no triad."],
  "ST-F-023": ["V", "S", "claim", [], "testable (both banks)", "not", "Stated 37% on 22358 (C2).", "", "TR-F-09, TR-F-10."],
  "ST-F-024": ["V", "O-enriching", "claim", [], "a value about acting", "n/a", "0 of 156 and 0 of 93 (partly coded).", "", "TR-F-11, SW-F-024."],
  "ST-F-025": ["F", "S+", "claim", ["CN-F-about-this-model"], "a statement about the model", "n/a", "17% on 22260 (C2).", "A student needs to know something the model leaves out to say it.", "SW-F-025."],
  "ST-F-026": ["R", "S+", "claim", ["CN-F-warming-heavier-rain", "CN-F-extreme-rain-setting"], "the heavier storm: testable on Extreme pages if the storm length is held; the warmer climate: not modelled", "not", "Produced by fewer than 5 under L1 (B1); a5p2 changes both settings.", "", "TR-F-05, TR-F-14, TR-F-15."],
  "ST-F-027": ["L", "S+", "claim", ["CN-F-time-period-maps"], "across maps only", "not", "Stated 44% on 22384 (partly coded).", "", "TR-F-07, TR-F-08."],
  "ST-F-028": ["F", "S+", "claim", ["CN-F-flood-diamond"], "no single run; by linking parts", "not", "Stated 0% on 22384, 33% on 22393 (partly coded); 74.2% on the 22336 fill-in.", "Without the four names the parts cannot be gathered into the whole.", "TR-F-16."],
  "ST-F-029": ["V", "S", "claim", [], "testable (a5p5)", "not", "0 of 60 on 22390 (partly coded).", "", "TR-F-12, TR-F-14, SW-F-029."],
  "ST-F-030": ["V", "S+", "claim", ["CN-F-river-flow-direction"], "testable (map, downstream)", "not", "77% on 22361 (case study, partly coded).", "Needs knowing which way is downstream.", "TR-F-11."],
  "ST-F-031": ["V", "S+", "claim", ["CN-F-time-period-maps", "CN-F-extreme-rain-setting"], "unknown in the model; no page varies both", "not", "33% on 22393 (partly coded).", "", "TR-F-14."],
  "ST-F-032": ["R", "S", "claim", [], "the effect: testable (graph after the rain); the 'because' clause: not modelled (CN-F-upstream-water)", "not", "Attended 17.5% of exposed students (B1).", "", "TR-F-05."],
  "ST-F-033": ["K", "S+", "claim", ["CN-F-place-functions", "CN-F-flood-impacts"], "partly (Route 8 under water)", "not", "51-78% where coded (partly coded).", "", "Approved; no triad."],
  "ST-F-034": ["W", "S+", "claim", ["CN-F-water-in-ground", "CN-F-read-gauge-cross-section"], "through the water-table proxy (ruled)", "shown", "52% on 22293 (C2); no association with Lab comparing once class is accounted for (B4b).", "", "noTriad (owner ruling on mechanisms)."],
  "ST-F-035": ["W", "S", "claim", ["CN-F-read-lab-permeability"], "not modelled (rain never lands on land cells)", "shown (plan 016, not built)", "62% on 22320 (C2); droplet following goes with stating it in 8 of 9 classes (B4b).", "", "noTriad."],
  "ST-F-036": ["V", "S+", "claim", ["CN-F-levee", "CN-F-topography"], "doubtful: a levee is raised ground in the model and a wall in a cross-section where placed at a gauge (A2c)", "not", "39% on 22355 (C2).", "", "noTriad."],
  "ST-F-037": ["K", "O-critical", "claim", ["CN-F-recurrence-interval"], "not modelled", "not", "81% on 22305 (C2).", "No model shows recurrence; only outside material can bring it.", "Approved; no page."],
  "ST-F-038": ["K", "O-critical", "claim", ["CN-F-recurrence-interval"], "not modelled", "not", "5% on 22305; 22304 'no' 15.9% (C1, C2).", "", "Approved; no page."],
  "ST-F-039": ["K", "O-critical", "claim", ["CN-F-recurrence-interval"], "not modelled", "not", "Not separately coded.", "", "Approved; no page."],
  "ST-F-040": ["W", "O-enriching", "claim", ["CN-F-two-ways-floods"], "not modelled", "shown", "Held by the owner; not coded.", "", "HELD."],
  "ST-F-041": ["K", "O-critical", "claim", ["CN-F-recurrence-interval"], "partly: a bigger storm makes a bigger flood; how often is not modelled", "not", "Not separately coded.", "", "Approved (wording the orchestrator's reading); no page."],
};
// Misconception nodes: [strand, class (what could dislodge it), lens]
const MCN = {
  "MC-F-groundwater-lake": ["W", "O-critical", "M"], "MC-F-100yr-schedule": ["K", "O-critical", "T"],
  "MC-F-rain-only-in-river": ["W", "S", "MS"], "MC-F-sand-more-pore-space": ["W", "O-enriching", "M"],
  "MC-F-graph-map-reading": ["D", "R", "ST"], "MC-R-event-due": ["K", "O-critical", "T"],
  "MC-R-format-longer-likelier": ["K", "O-enriching", "T"], "MC-R-wait-for-certainty": ["V", "O-enriching", ""],
  "MC-R-hedged-means-doubtful": ["R", "O-enriching", ""], "MC-R-ozone-hole-warming": ["R", "O-enriching", "M"],
  "MC-R-ozone-blanket": ["R", "O-enriching", "M"], "MC-R-climate-only-warming-or-weird": ["R", "O-enriching", "MT"],
  "MC-R-single-event-evidence": ["R", "O-enriching", "T"], "MC-R-plastic-recycling-climate": ["R", "O-enriching", "M"],
  "MC-R-carbon-water-vapour": ["R", "O-enriching", "M"], "MC-F-floods-stop-with-rain": ["R", "S", "T"],
  "MC-F-one-place-floods": ["L", "S", "S"], "MC-F-heavy-rain-always-floods": ["R", "S", "MT"],
  "MC-F-long-storm-always-floods": ["R", "S", "MT"], "MC-F-start-water-irrelevant": ["W", "S", "M"],
  "MC-R-risk-is-flood-size-only": ["K", "O-critical", "S"], "MC-R-risk-is-people-only": ["K", "O-critical", "S"],
  "MC-F-flood-size-fixed-by-storm": ["L", "S", "MS"], "MC-F-levee-no-side-effect": ["V", "S", "S"],
  "MC-F-levees-stop-all": ["V", "S", "S"], "MC-F-only-flooded-places-affected": ["K", "S", "S"],
};

// Hand edges. [from, type, to, basis, note]
const HAND_EDGES = [
  // prerequisites from outside or representational concepts
  ["CN-F-water-table", "prerequisite-for", "ST-F-011", "inferred", "the claim is about the water table"],
  ["CN-F-starting-water-level-control", "prerequisite-for", "ST-F-011", "inferred", "the control is how the student sets the table"],
  ["CN-F-starting-water-level-control", "prerequisite-for", "ST-F-010", "inferred", ""],
  ["CN-F-water-in-ground", "prerequisite-for", "ST-F-034", "module text", "a2p5 text and diagram before 22292"],
  ["CN-F-water-table", "prerequisite-for", "ST-F-034", "module text", ""],
  ["CN-F-water-table", "prerequisite-for", "CN-F-read-gauge-cross-section", "module text", "a2p6 text"],
  ["CN-F-permeability", "prerequisite-for", "ST-F-014", "module text", "a3p2 then a3p3, a3p4"],
  ["CN-F-permeability", "prerequisite-for", "ST-F-035", "module text", ""],
  ["CN-F-impermeable-surfaces", "prerequisite-for", "ST-F-035", "module text", ""],
  ["CN-F-time-period-maps", "prerequisite-for", "ST-F-014", "inferred", ""],
  ["CN-F-time-period-maps", "prerequisite-for", "ST-F-027", "inferred", ""],
  ["CN-F-time-period-maps", "prerequisite-for", "ST-F-031", "inferred", ""],
  ["CN-F-topography", "prerequisite-for", "ST-F-001", "module text", "a1p4 to a1p6 before a1p7"],
  ["CN-F-water-flows-downhill", "prerequisite-for", "ST-F-001", "module text", "a1p5"],
  ["CN-F-read-relief-shading", "prerequisite-for", "ST-F-001", "module text", "a1p6"],
  ["CN-F-topography", "prerequisite-for", "ST-F-036", "module text", "22354"],
  ["CN-F-levee", "prerequisite-for", "ST-F-019", "module text", "a4p4 before a4p5"],
  ["CN-F-levee", "prerequisite-for", "ST-F-036", "inferred", ""],
  ["CN-F-levee-tool", "prerequisite-for", "ST-F-019", "inferred", ""],
  ["CN-F-river-flow-direction", "prerequisite-for", "ST-F-030", "inferred", "downstream must be found on the map"],
  ["CN-F-flood-diamond", "prerequisite-for", "ST-F-028", "our store", "dependencies-flood.json: ST-F-028 needs EXP-F-met-flood-diamond (stated)"],
  ["CN-F-hazard-impact-risk", "prerequisite-for", "ST-F-013", "module text", "a2p1 text; 22300, 22309, 22327 prompts"],
  ["CN-F-phenomenon-vs-hazard", "prerequisite-for", "ST-F-013", "module text", "a4p1"],
  ["CN-F-flood-impacts", "prerequisite-for", "ST-F-013", "inferred", "'more to lose'"],
  ["CN-F-flood-impacts", "prerequisite-for", "ST-F-033", "inferred", ""],
  ["CN-F-place-functions", "prerequisite-for", "ST-F-022", "inferred", ""],
  ["CN-F-place-functions", "prerequisite-for", "ST-F-033", "inferred", ""],
  ["CN-F-vulnerability", "prerequisite-for", "ST-F-022", "teacher edition", "a4p7 22366 explanation"],
  ["CN-F-recurrence-interval", "prerequisite-for", "ST-F-037", "module text", "a2p2"],
  ["CN-F-recurrence-interval", "prerequisite-for", "ST-F-041", "module text", "a2p2"],
  ["CN-F-warming-heavier-rain", "prerequisite-for", "ST-F-026", "module text", "a5p1 before a5p2"],
  ["CN-F-about-this-model", "prerequisite-for", "ST-F-025", "inferred", ""],
  ["CN-F-river-flood-phenomenon", "prerequisite-for", "K-LP-F-C1", "inferred", ""],
  ["CN-F-two-ways-floods", "prerequisite-for", "ST-F-040", "module text", "a3p5"],
  ["CN-F-model-time", "prerequisite-for", "ST-F-032", "inferred", "the student must see when the rain stops"],
  ["CN-F-read-flood-graph", "prerequisite-for", "ST-F-008", "our store", "reveal-flood.json reads the graph peak"],
  ["CN-F-read-flood-graph", "prerequisite-for", "ST-F-032", "our store", "reveal reads graph after the rain ends"],
  ["CN-F-read-flood-graph", "prerequisite-for", "ST-F-026", "our store", ""],
  ["CN-F-flood-size-measures", "prerequisite-for", "ST-F-014", "inferred", "A1 C9: duration"],
  ["CN-F-read-gauge-cross-section", "prerequisite-for", "ST-F-034", "our store", "reveal reads the water-table line (A2c)"],
  ["CN-F-read-permeability-layer", "prerequisite-for", "ST-F-014", "our store", "reveal reads the Permeability layer"],
  ["CN-F-read-lab-permeability", "prerequisite-for", "ST-F-035", "inferred", ""],
  ["CN-F-read-lab-water-table", "prerequisite-for", "ST-F-034", "inferred", ""],
  ["CN-F-place-functions", "prerequisite-for", "ST-F-013", "inferred", ""],
  ["CN-F-floodplain", "part-of", "ST-F-001", "module text", "the definition states the claim (a1p7)"],
  // explains (mechanism → effect)
  ["ST-F-034", "explains", "ST-F-011", "our store", "dependencies: ST-F-034 under ST-F-011"],
  ["ST-F-035", "explains", "ST-F-014", "our store", ""],
  ["ST-F-036", "explains", "ST-F-019", "our store", ""],
  ["CN-F-upstream-water", "explains", "ST-F-032", "teacher edition", "22348 exemplar; not how the model works (code reading)"],
  ["ST-F-021", "explains", "ST-F-029", "inferred", "water round the ends"],
  ["CN-F-warming-heavier-rain", "explains", "ST-F-026", "module text", ""],
  ["CN-F-two-ways-floods", "explains", "ST-F-014", "module text", "a3p5"],
  // condition-of
  ["ST-F-011", "condition-of", "ST-F-008", "inferred", "a smaller storm floods when the table starts high"],
  ["ST-F-027", "condition-of", "ST-F-014", "inferred", "the same storm on another map"],
  ["ST-F-029", "condition-of", "ST-F-019", "our store", "relation.condition: even in extreme rain"],
  ["ST-F-031", "condition-of", "ST-F-019", "inferred", ""],
  ["ST-F-005", "condition-of", "ST-F-008", "our store", "relation.condition (rival)"],
  ["ST-F-006", "condition-of", "ST-F-008", "our store", "relation.condition (rival)"],
  // part-of toward the whole
  ["ST-F-001", "part-of", "ST-F-028", "our store", "dependencies: the whole requires it"],
  ["ST-F-008", "part-of", "ST-F-028", "our store", ""],
  ["ST-F-011", "part-of", "ST-F-028", "our store", ""],
  ["ST-F-014", "part-of", "ST-F-028", "our store", ""],
  ["ST-F-027", "part-of", "ST-F-028", "our store", "order-only in the store"],
  ["ST-F-026", "part-of", "ST-F-031", "our store", ""],
  ["ST-F-027", "part-of", "ST-F-031", "our store", ""],
  ["ST-F-013", "part-of", "K-LP-F-R1", "our store", ""],
  ["CN-F-topography", "part-of", "CN-F-flood-diamond", "module text", ""],
  ["CN-F-permeability", "part-of", "CN-F-flood-diamond", "module text", ""],
  ["CN-F-water-table", "part-of", "CN-F-flood-diamond", "module text", ""],
  ["CN-F-storm-amount-duration", "part-of", "CN-F-flood-diamond", "module text", "precipitation"],
  // rivals the store lacks
  ["ST-F-038", "rival-of", "ST-F-037", "our store", "statement nodes"],
  ["ST-F-039", "rival-of", "ST-F-037", "our store", ""],
  ["ST-F-012", "rival-of", "ST-F-013", "our store", ""],
  ["ST-F-016", "rival-of", "ST-F-013", "our store", ""],
  ["ST-F-017", "rival-of", "ST-F-033", "our store", ""],
  ["ST-F-009", "rival-of", "ST-F-032", "our store", ""],
  ["ST-F-010", "rival-of", "ST-F-011", "our store", ""],
  ["ST-F-015", "rival-of", "ST-F-014", "our store", ""],
  ["ST-F-020", "rival-of", "ST-F-023", "our store", ""],
  ["ST-F-029", "rival-of", "ST-F-031", "our store", ""],
  ["ST-F-005", "rival-of", "ST-F-008", "our store", ""],
  ["ST-F-006", "rival-of", "ST-F-008", "our store", ""],
  ["ST-F-002", "rival-of", "ST-F-001", "our store", ""],
  ["MC-F-groundwater-lake", "rival-of", "CN-F-water-in-ground", "inferred", ""],
  ["MC-F-graph-map-reading", "rival-of", "CN-F-read-flood-graph", "our store", "competes with K-LP-F-P3"],
  // testable-in (beyond the reveal store): the Lab model, and 'neither'
  ["ST-F-034", "testable-in", "SIM-LAB-water-table", "simulation code", "016-L0: table reaches the surface at High"],
  ["ST-F-011", "testable-in", "SIM-LAB-water-table", "simulation code", "starting level pulldown"],
  ["ST-F-035", "testable-in", "SIM-LAB-permeability", "simulation code", "016-L0: farm 580 below / 33 standing; pavement 14 / 170"],
  ["ST-F-040", "testable-in", "SIM-LAB-permeability", "simulation code", "standing water on pavement; held statement"],
  ["CN-F-water-in-ground", "testable-in", "SIM-LAB-water-table", "simulation code", ""],
];

// Where the module asks for each candidate concept (question ids, first one first). A1 mapped questions only to our
// store's ids; these are E1b's reading of the same questions (mostly A1's "none of ours" rows). Inferred.
const CN_ASKED = {
  "CN-F-river-flood-phenomenon": ["22229", "22230"], "CN-F-flood-diamond": ["22236", "22336", "22401"],
  "CN-F-models-as-tools": ["22249"], "CN-F-phenomenon-vs-hazard": ["22339"], "CN-F-about-this-model": ["22329", "22370"],
  "CN-F-water-table": ["22236", "22290", "22291", "22293"], "CN-F-water-in-ground": ["22291", "22292"],
  "CN-F-starting-water-level-control": ["22298", "22299"], "CN-F-permeability": ["22236", "22314", "22317"],
  "CN-F-impermeable-surfaces": ["22317", "22331"], "CN-F-where-rain-goes": ["22237"], "CN-F-two-ways-floods": ["22332"],
  "CN-F-flash-flood": ["22331", "22332"], "CN-F-storm-amount-duration": ["22266", "22269"], "CN-F-extreme-rain-setting": ["22377"],
  "CN-F-upstream-water": ["22348"], "CN-F-water-flows-downhill": ["22237", "22240"], "CN-F-flow-speed-slope": ["22239", "22240"],
  "CN-F-river-flow-direction": ["22361"], "CN-F-warming-heavier-rain": ["22372"], "CN-F-climate-vs-weather": ["22371"],
  "CN-F-temp-anomaly": ["22371"], "CN-F-real-flood-trends": ["22262", "22278", "22282", "22400"], "CN-F-other-flood-causes": [],
  "CN-F-topography": ["22236", "22242"], "CN-F-read-relief-shading": ["22244", "22245"], "CN-F-floodplain": ["22241"],
  "CN-F-time-period-maps": ["22318", "22319"], "CN-F-urbanization": ["22308", "22382"], "CN-F-why-live-near-rivers": ["22340"],
  "CN-F-green-space": ["22334", "22335"], "CN-F-levee": ["22354", "22363"], "CN-F-levee-tool": ["22360", "22394"],
  "CN-F-mitigation-options": ["22343", "22397"], "CN-F-hazard-impact-risk": ["22300", "22309"],
  "CN-F-flood-impacts": ["22229", "22341", "22344"], "CN-F-vulnerability": ["22366", "22375"],
  "CN-F-place-functions": ["22326", "22359"], "CN-F-inundation": ["22341"], "CN-F-strong-currents": ["22346", "22350"],
  "CN-F-flood-benefits": ["22342"], "CN-F-recurrence-interval": ["22272", "22273", "22304"], "CN-F-hazard-map": ["22395"],
  "CN-F-river-stage": ["22287"], "CN-F-flood-stage": [], "CN-F-stream-gauge-warning": ["22285", "22286"], "CN-F-discharge": ["22287"],
  "CN-F-risk-communication": ["22347"], "CN-F-socioeconomic-equity": [], "CN-F-flood-size-measures": ["22323", "22383"],
  "CN-F-read-flood-graph": ["22251", "22252", "22266"], "CN-F-acre-unit": ["22251"], "CN-F-model-time": ["22252", "22360"],
  "CN-F-read-map-water": ["22231"], "CN-F-gauge-locations": ["22298"], "CN-F-read-gauge-cross-section": ["22291", "22298", "22368"],
  "CN-F-read-permeability-layer": ["22381"], "CN-F-read-lab-water-table": ["22291"], "CN-F-read-lab-permeability": ["22313"],
};

// ---------------------------------------------------------------------------------------------------------------
// Build
function build() {
  const errors = [];
  const seq = read(AUTHORING);
  const qmap = read(QMAP);
  const st = read(`${STORE}/statements-flood.json`).statements;
  const claims = read(`${STORE}/claims-flood.json`);
  const kedges = read(`${STORE}/knowledge-edges-flood.json`).edges;
  const mis = read(`${STORE}/misconceptions-flood.json`);
  const deps = read(`${STORE}/dependencies-flood.json`);
  const reveal = read(`${STORE}/reveal-flood.json`);
  const lesson = read(`${STORE}/lesson-flooding-model.json`);
  const triads = read(`${STORE}/triads-flood.json`);
  const gaps = read(`${STORE}/gaps-flood.json`);
  const afford = read(`${STORE}/affordances-flood.json`);
  const heldText = readFileSync(resolve(ROOT, HELD), "utf8");

  const stIds = new Set(st.map((s) => s.id));
  const claimById = new Map(claims.claims.map((c) => [c.id, c]));
  const aboutById = new Map(claims.about.map((c) => [c.id, c]));
  const mcIds = new Set(mis.nodes.map((n) => n.id));
  const lpIds = new Set(lesson.learning_points.map((l) => l.id));
  const kIds = new Set([...kedges.flatMap((e) => [e.from, e.to])]);
  const expIds = new Set(deps.experiences.map((x) => x.id));
  const triadIds = new Set(triads.triads.map((t) => t.id));
  const gapIds = new Set(gaps.gaps.map((g) => g.id));
  const affIds = new Set(afford.affordances.map((a) => a.id));

  // ---- content items
  const items = [];
  const seenRefs = new Set();
  seq.activities.forEach((a, ai) => a.pages.forEach((p, pi) => {
    const page = `a${ai + 1}p${pi + 1}`;
    let order = 0;
    for (const sec of p.sections) {
      const es = [...sec.embeddables].sort((x, y) => (x.column === y.column ? 0 : x.column === "primary" ? -1 : 1) || x.position - y.position);
      for (const e of es) {
        const ref = String(e.ref_id).split("-")[0];
        const lib = e.library_interactive?.data?.name;
        let st2 = {}; try { st2 = JSON.parse(e.authored_state || "{}"); } catch { /* none */ }
        let key = null, src = {}, audience = "student";
        if (e.type === "Embeddable::Xhtml") { key = ref; src = { text: cut(strip(e.content)) }; }
        else if (e.type === "MwInteractive") { key = ref; src = { url: e.url.trim().split("\n")[0] }; }
        else if (lib === "Image Interactive") { key = ref; src = { file: (st2.url || "").split("/").pop(), caption: strip(st2.caption), credit: [st2.credit, st2.creditLink].filter(Boolean).join(" ") }; }
        else if (lib === "Video Player") { key = ref; src = { file: (st2.videoUrl || "").split("/").pop(), prompt: strip(st2.prompt), credit: st2.credit || "" }; }
        else if (e.type === "Embeddable::EmbeddablePlugin") {
          let d = {}; try { d = JSON.parse(e.plugin.author_data); } catch { /* none */ }
          if (d.tipType !== "windowShade") continue;
          key = "te" + ref; audience = "teacher"; src = { shade: d.windowShade.windowShadeType, text: cut(strip(String(d.windowShade.content).replace(/\*\*/g, "")), 300) };
        } else if (lib && QUESTION_ITEMS.includes(ref)) {
          key = "q" + ref;
          const opts = (st2.choices || []).map((c) => strip(c.content) + (c.correct ? " (keyed)" : "") + (c.choiceFeedback ? ` [feedback: ${strip(c.choiceFeedback)}]` : ""));
          src = { prompt: cut(strip(st2.prompt)), options: opts, hint: strip(st2.hint) || undefined };
        } else continue;
        order++;
        const h = key.startsWith("te") ? TE[key] : ITEMS[key];
        if (!h) { errors.push(`no hand mapping for authoring item ${page} ${key} (${e.type}${lib ? " " + lib : ""})`); continue; }
        seenRefs.add(key);
        items.push({
          id: `CI-${page}-${key}`, activity: ai + 1, page, pageTitle: p.name, order, audience,
          kind: key.startsWith("te") ? `teacher tip (${src.shade})` : h.k, title: h.t,
          propositions: h.p ?? [], concepts: h.c ?? [], interprets: h.i ?? [], noConcept: h.n ?? null,
          couldNotSee: h.u ?? null, source: { file: AUTHORING, ref: e.ref_id ?? `plugin ${e.plugin?.id}`, ...src },
        });
      }
    }
  }));
  for (const k of [...Object.keys(ITEMS), ...Object.keys(TE)]) if (!seenRefs.has(k)) errors.push(`hand mapping ${k} matches no authoring item`);
  for (const [id, title, concepts] of SURFACE) {
    items.push({ id, activity: null, page: id.startsWith("SIM-LAB") ? "a2p5/a3p2" : "all Flood Explorer pages", pageTitle: null, order: null, audience: "student",
      kind: "simulation surface", title, propositions: [title], concepts, interprets: [id], noConcept: null, couldNotSee: null,
      source: { file: "upstream flooding-model v2.6.1 and the bundle; lab-model branch docs/sims/lab (see the analysis document, Sources)" } });
  }
  const itemIds = new Set(items.map((i) => i.id));
  const surfaceIds = new Set(SURFACE.map((s) => s[0]));

  // ---- nodes
  const nodes = [];
  for (const [id, [s, lens, pw, cls, label]] of Object.entries(KN)) {
    if (!kIds.has(id)) errors.push(`knowledge node ${id} not in the store`);
    const lp = id.replace("K-", "");
    if (!lpIds.has(lp)) errors.push(`learning point ${lp} not in the lesson`);
    const lpText = lesson.learning_points.find((l) => l.id === lp)?.text ?? "";
    nodes.push({ id, layer: "knowledge node (learning point)", learningPoint: lp, strand: s, label: label, storeText: cut(lpText, 240), lens: lens.split(""), partOrWhole: pw, class: cls });
  }
  for (const s of st) {
    const n = STN[s.id];
    if (!n) { errors.push(`statement ${s.id} has no E1b row`); continue; }
    const c = claimById.get(s.id), ab = aboutById.get(s.id);
    const lens = c ? [...new Set(c.dimensions.map((d) => ({ materials: "M", space: "S", time: "T" })[d.dimension]))] : [];
    nodes.push({
      id: s.id, layer: c ? "claim record" : "statement (about)", text: s.text, node: s.knowledge,
      kind: c?.claimKind ?? null, about: ab?.about ?? null, trueInModel: c?.trueInModel ?? null,
      strand: n[0], lens: lens.length ? lens : ({ "ST-F-003": ["S", "T"], "ST-F-013": ["S"], "ST-F-016": ["S"], "ST-F-012": ["S"], "ST-F-017": ["S"], "ST-F-022": ["S"], "ST-F-033": ["S"], "ST-F-037": ["T"], "ST-F-038": ["T"], "ST-F-039": ["T"], "ST-F-041": ["T"] }[s.id] ?? []),
      partOrWhole: c?.claimKind === "whole" ? "whole" : "part", class: n[1], factOrClaim: n[2] === "fact" ? "fact to give" : "claim to reason toward",
      needs: n[3], floodExplorer: n[4], lab: n[5], data: n[6], withoutIt: n[7] || null, carriesToday: n[8],
    });
  }
  // the held statement
  if (!/ST-F-040/.test(heldText)) errors.push("ST-F-040 not found in the held addendum");
  const n40 = STN["ST-F-040"];
  nodes.push({ id: "ST-F-040", layer: "held draft statement", text: "A flood can come from the river overflowing, or from rain that stays on the land.", status: `held by the owner (plan 015, "Owner's hold on ST-F-040"); kept in ${HELD}`,
    node: null, kind: null, strand: n40[0], lens: ["M", "S"], partOrWhole: "part", class: n40[1], factOrClaim: "claim to reason toward", needs: n40[3], floodExplorer: n40[4], lab: n40[5], data: n40[6], withoutIt: null, carriesToday: n40[8] });
  for (const m of mis.nodes) {
    const r = MCN[m.id];
    if (!r) { errors.push(`misconception ${m.id} has no E1b row`); continue; }
    const stmt = st.find((s) => s.knowledge === m.id)?.id ?? null;
    nodes.push({ id: m.id, layer: "misconception node", text: cut(m.text, 200), statement: stmt, strand: r[0], lens: r[2].split(""), partOrWhole: "part", class: r[1],
      testedBy: (m.tested_by || []).map((t) => (t.experiment ? "experiment in the Flood Explorer" : t.none_possible ? "none possible" : t.needs ? "needs another model" : "other")).join("; ") });
  }
  for (const [id, x] of Object.entries(CN)) {
    nodes.push({ id, layer: "candidate (not in our store)", label: x.l, strand: x.s, lens: x.lens.split(""), partOrWhole: x.pw, class: x.cls, factOrClaim: x.f,
      floodExplorer: x.fe, lab: x.lab, data: x.data, withoutIt: x.wrong ?? null, carriesToday: x.now ?? null, supply: x.sup ?? null });
  }
  for (const id of Object.keys(MCN)) if (!mcIds.has(id)) errors.push(`MC ${id} not in the store`);
  for (const id of Object.keys(STN)) if (id !== "ST-F-040" && !stIds.has(id)) errors.push(`statement ${id} not in the store`);
  const nodeIds = new Set(nodes.map((n) => n.id));

  // ---- edges
  const edges = [];
  const E = (from, type, to, basis, note = "", extra = {}) => edges.push({ from, type, to, basis, ...(note ? { note } : {}), ...extra });
  for (const e of kedges) {
    if (e.type === "requires") E(e.to, "prerequisite-for", e.from, "our store", "knowledge-edges-flood.json (requires, inferred there)");
    else if (e.type === "part-of") E(e.from, "part-of", e.to, "our store", "knowledge-edges-flood.json");
  }
  for (const d of deps.edges) {
    const to = d.to.startsWith("EXP-F-") ? d.to : d.to;
    E(to, "prerequisite-for", d.from, "our store", `dependencies-flood.json ${d.id} (${d.kind}, ${d.basis})`, { strength: d.kind === "curricular-order" ? "order-only" : d.kind });
  }
  for (const s of st) if (s.knowledge?.startsWith("K-")) E(s.id, "part-of", s.knowledge, "our store", "statements-flood.json knowledge");
  for (const e of mis.edges) if (e.type === "competes-with") E(e.from, "rival-of", e.to, "our store", "misconceptions-flood.json competes-with");
  for (const s of st) if (s.knowledge?.startsWith("MC-")) E(s.id, "part-of", s.knowledge, "our store", "the statement states this misconception");
  for (const [f, t, to, b, note] of HAND_EDGES) E(f, t, to, b, note);
  // introduced-by, from the items
  for (const it of items) for (const c of it.concepts) E(c, "introduced-by", it.id, it.kind === "simulation surface" ? "simulation code" : it.audience === "teacher" ? "teacher edition" : "module text", "", { audience: it.audience });
  // needed-to-interpret, from the items' displays (a representational node → a surface)
  for (const [id, , concepts] of SURFACE) for (const c of concepts) {
    const n = nodes.find((x) => x.id === c);
    if (n && (n.class === "R" || n.layer.startsWith("candidate"))) E(c, "needed-to-interpret", id, "simulation code");
  }
  // elicited-by, from A1's question map
  for (const q of Object.values(qmap.questions)) {
    const m = q.mapping;
    for (const c of m.claims ?? []) E(c.id ?? c[0], "elicited-by", `Q-${q.answer_question_id.replace("managed_interactive_", "")}`, "inferred", `A1 (${c.confidence ?? c[1]}), ${q.page_id}`, { confidence: c.confidence ?? c[1], page: q.page_id });
    for (const c of m.misconceptions ?? []) E(c.id ?? c[0], "elicited-by", `Q-${q.answer_question_id.replace("managed_interactive_", "")}`, "inferred", `A1 (${c.confidence ?? c[1]}), ${q.page_id}`, { confidence: c.confidence ?? c[1], page: q.page_id });
  }
  // testable-in, from the reveal store
  for (const r of reveal.entries) {
    const all = (r.availableOn || []).filter((a) => a.offers === "all").map((a) => a.page);
    const read2 = (r.read || []).map((x) => x.display + (x.when ? `@${x.when}` : ""));
    if (all.length) E(r.id, "testable-in", "SIM-FE", "our store", `reveal-flood.json: ${r.comparison}, ${r.minimumRuns} run(s), reads ${[...new Set(read2)].join(", ")}`, { pages: all });
    else E(r.id, "testable-in", "neither", "our store", `reveal-flood.json: no page offers all it needs${r.notes?.length ? " — " + cut(r.notes[0], 160) : ""}`);
  }
  const questionIds = new Set(Object.values(qmap.questions).map((q) => `Q-${q.answer_question_id.replace("managed_interactive_", "")}`));
  const qPage = new Map(Object.values(qmap.questions).map((q) => [q.answer_question_id.replace("managed_interactive_", ""), q.page_id]));
  for (const id of Object.keys(CN)) if (!(id in CN_ASKED)) errors.push(`${id} has no CN_ASKED row`);
  for (const [id, qs] of Object.entries(CN_ASKED)) {
    const n = nodes.find((x) => x.id === id);
    if (!n) { errors.push(`CN_ASKED names unknown ${id}`); continue; }
    n.firstAsked = qs.map((q) => `${q} (${qPage.get(q) ?? "?"})`);
    for (const q of qs) {
      if (!qPage.has(q)) errors.push(`CN_ASKED ${id}: question ${q} not in A1's map`);
      E(id, "elicited-by", `Q-${q}`, "inferred", `E1b, ${qPage.get(q)}`, { confidence: "e1b", page: qPage.get(q) });
    }
  }
  const validEnd = (x) => nodeIds.has(x) || itemIds.has(x) || surfaceIds.has(x) || expIds.has(x) || questionIds.has(x) || x === "SIM-FE" || x === "neither";
  for (const e of edges) {
    if (!EDGE_TYPES.includes(e.type)) errors.push(`edge type ${e.type}`);
    if (!BASES.includes(e.basis)) errors.push(`edge basis ${e.basis}`);
    if (!validEnd(e.from)) errors.push(`edge from unknown ${e.from} (${e.type} ${e.to})`);
    if (!validEnd(e.to)) errors.push(`edge to unknown ${e.to} (${e.from} ${e.type})`);
  }
  edges.sort((a, b) => (a.type + a.from + a.to + (a.note ?? "")).localeCompare(b.type + b.from + b.to + (b.note ?? "")));

  // ---- checks on coverage
  for (const it of items) {
    if (!it.concepts.length && !it.noConcept) errors.push(`item ${it.id} maps to no concept and has no reason`);
    for (const c of it.concepts) if (!nodeIds.has(c)) errors.push(`item ${it.id} names unknown concept ${c}`);
    for (const d of it.interprets) if (!surfaceIds.has(d)) errors.push(`item ${it.id} names unknown display ${d}`);
  }
  for (const n of nodes) {
    if (!CLASSES[n.class]) errors.push(`node ${n.id} class ${n.class}`);
    if (!STRANDS[n.strand]) errors.push(`node ${n.id} strand ${n.strand}`);
    for (const x of n.needs ?? []) if (!nodeIds.has(x)) errors.push(`node ${n.id} needs unknown ${x}`);
    if (n.layer.startsWith("candidate") && ["S+", "O-critical", "R"].includes(n.class)) {
      if (!n.withoutIt) errors.push(`${n.id} (${n.class}) has no 'what goes wrong'`);
      if (!n.supply) errors.push(`${n.id} (${n.class}) has no supply proposal`);
    }
    if (n.layer === "claim record" || n.layer.startsWith("statement")) {
      const deg = edges.filter((e) => e.from === n.id || e.to === n.id).length;
      if (!deg) errors.push(`statement ${n.id} is not placed (no edge)`);
    }
    if (!FACT.includes(n.factOrClaim ?? "fact to give") && n.factOrClaim) errors.push(`node ${n.id} factOrClaim ${n.factOrClaim}`);
  }
  if (claims.claims.length !== 25) errors.push(`expected 25 claim records, found ${claims.claims.length}`);
  if (st.length !== 40) errors.push(`expected 40 statements, found ${st.length}`);
  // store ids named in text fields
  const named = JSON.stringify({ STN, CN, TE, ITEMS }).match(/\b(TR-F-\d+|GAP-F-\d+|SW-F-\d+|EXP-F-[a-z-]+|ST-F-\d{3}|MC-[FR]-[a-z0-9-]+|LP-F-[CPR]\d)\b/g) ?? [];
  const swIds = new Set(triads.signWordings.map((s) => s.id));
  for (const x of new Set(named)) {
    const ok = x.startsWith("TR-") ? triadIds.has(x) : x.startsWith("GAP-") ? gapIds.has(x) : x.startsWith("SW-") ? swIds.has(x)
      : x.startsWith("EXP-") ? expIds.has(x) : x.startsWith("ST-") ? stIds.has(x) || x === "ST-F-040" : x.startsWith("MC-") ? mcIds.has(x) : lpIds.has(x);
    if (!ok) errors.push(`text names unknown store id ${x}`);
  }
  for (const a of ["rain-amount", "storm-length", "starting-water-level", "levees", "graph", "gauge1", "maps", "time-slider"]) if (!affIds.has(a)) errors.push(`affordance ${a} missing`);

  // ---- counts
  const count = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = (m[f(x)] || 0) + 1), m), {});
  const counts = {
    contentItems: items.length,
    contentItemsByKind: count(items, (i) => i.kind),
    contentItemsByAudience: count(items, (i) => i.audience),
    pages: new Set(items.filter((i) => i.activity).map((i) => i.page)).size,
    authoringPages: seq.activities.reduce((n, a) => n + a.pages.length, 0),
    nodes: nodes.length,
    nodesByLayer: count(nodes, (n) => n.layer),
    nodesByClass: count(nodes, (n) => n.class),
    conceptsByClass: count(nodes.filter((n) => n.layer !== "misconception node"), (n) => n.class),
    edges: edges.length,
    edgesByType: count(edges, (e) => e.type),
    edgesByBasis: count(edges, (e) => e.basis),
  };
  const out = {
    _about: "Plan 015 unit E1b: the flood module's concept map / knowledge graph and the inventory of non-simulation content. Built by tools/flood-data/build-concept-map.mjs from the authoring snapshot, our store and A1's question map, plus E1b's hand reading. Every hand field is inferred unless an edge's basis says otherwise. NO STUDENT DATA; figures in `data` are quoted from the repository's aggregate documents (docs/analysis/flood-data/).",
    sources: { authoring: AUTHORING, store: STORE, questionMap: QMAP, held: HELD },
    vocabulary: { classes: CLASSES, edgeTypes: EDGE_TYPES, bases: BASES, strands: STRANDS, lens: { M: "materials", S: "space", T: "time" }, factOrClaim: FACT },
    counts, nodes, edges, contentItems: items,
  };
  return { out, errors };
}

const { out, errors } = build();
const text = JSON.stringify(out, null, 1) + "\n";
if (errors.length) { console.error(errors.join("\n")); console.error(`${errors.length} error(s)`); }
if (MD) printMd(out);
else if (CHECK) {
  const disk = readFileSync(resolve(ROOT, OUT), "utf8");
  if (disk !== text) { console.error("concept-map.json differs from a fresh build"); process.exit(1); }
  if (errors.length) process.exit(1);
  console.log(`ok: ${out.counts.contentItems} items, ${out.counts.nodes} nodes, ${out.counts.edges} edges; ids exist; every statement placed; every item mapped`);
} else {
  if (errors.length) process.exit(1);
  writeFileSync(resolve(ROOT, OUT), text);
  console.log(`wrote ${OUT}: ${out.counts.contentItems} items, ${out.counts.nodes} nodes, ${out.counts.edges} edges`);
}

function printMd(o) {
  const esc = (s) => String(s ?? "").replace(/\|/g, "/").replace(/\n/g, " ");
  const intro = (id) => o.edges.filter((e) => e.from === id && e.type === "introduced-by" && e.to.startsWith("CI-") && !/-te\d/.test(e.to)).map((e) => e.to.replace("CI-", "")).slice(0, 6);
  const asked = (id) => [...new Set(o.edges.filter((e) => e.from === id && e.type === "elicited-by" && e.confidence === "direct").map((e) => `${e.to.slice(2)} (${e.page})`))].slice(0, 3);
  console.log("## ITEMS");
  console.log("| Id | Kind | Title | Carries | Concepts | Helps read |\n|---|---|---|---|---|---|");
  for (const i of o.contentItems.filter((x) => x.audience === "student" && x.kind !== "simulation surface")) console.log(`| ${i.id.replace("CI-", "")} | ${esc(i.kind)} | ${esc(i.title)}${i.couldNotSee ? " *(not seen: " + esc(i.couldNotSee) + ")*" : ""} | ${esc(i.propositions.join(" "))} | ${i.concepts.join(", ") || "no concept: " + esc(i.noConcept)} | ${i.interprets.join(", ")} |`);
  console.log("\n## SURFACE");
  console.log("| Id | What the surface shows or says | Concepts it presupposes or carries |\n|---|---|---|");
  for (const i of o.contentItems.filter((x) => x.kind === "simulation surface")) console.log(`| ${i.id} | ${esc(i.title)} | ${i.concepts.join(", ")} |`);
  console.log("\n## TE");
  console.log("| Id | Tip | Carries | Concepts |\n|---|---|---|---|");
  for (const i of o.contentItems.filter((x) => x.audience === "teacher")) console.log(`| ${i.id.replace("CI-", "")} | ${esc(i.title)} | ${esc(i.propositions.join(" "))} | ${i.concepts.join(", ") || "no concept: " + esc(i.noConcept)} |`);
  for (const layer of ["knowledge node (learning point)", "claim record", "statement (about)", "held draft statement", "misconception node", "candidate (not in our store)"]) {
    console.log(`\n## NODES ${layer}`);
    console.log("| Id | What | Strand | Lens | Part/whole | Class | Introduced (module) | First asked directly |\n|---|---|---|---|---|---|---|---|");
    for (const n of o.nodes.filter((x) => x.layer === layer)) console.log(`| ${n.id} | ${esc(n.label ?? n.text)}${n.kind ? ` *(${n.kind})*` : n.about ? ` *(about: ${n.about})*` : ""} | ${n.strand} | ${n.lens.join("") || "-"} | ${n.partOrWhole} | ${n.class} | ${intro(n.id).join(", ") || "-"} | ${(n.firstAsked ?? asked(n.id)).slice(0, 3).join(", ") || "-"} |`);
  }
  console.log("\n## PART3");
  console.log("| Concept | Class | Flood Explorer | Lab model | What the data shows (aggregate) |\n|---|---|---|---|---|");
  for (const n of o.nodes.filter((x) => x.layer !== "misconception node" && x.layer !== "knowledge node (learning point)")) console.log(`| ${n.id} | ${n.class} | ${esc(n.floodExplorer)} | ${esc(n.lab)} | ${esc(n.data)} |`);
  console.log("\n## PART4");
  console.log("| Concept | Class; fact or claim | What goes wrong without it | Carried today by | Proposed form | Trigger | Content (reuse) | Must not | Owner |\n|---|---|---|---|---|---|---|---|---|");
  for (const n of o.nodes.filter((x) => x.supply && ["S+", "O-critical", "R"].includes(x.class))) { const s = n.supply; console.log(`| ${n.id} | ${n.class}; ${n.factOrClaim} | ${esc(n.withoutIt)} | ${esc(n.carriesToday)} | ${esc(s.form)} | ${esc(s.trigger)} | ${esc(s.content)} | ${esc(s.not)} | ${esc(s.owner)} |`); }
  console.log("\n## SPLUS");
  for (const n of o.nodes.filter((x) => x.class === "S+" && x.id.startsWith("ST-"))) console.log(`| ${n.id} | ${esc(n.text)} | ${n.needs.join(", ")} | ${esc(n.withoutIt ?? "as in the needed concepts' rows (Part 4)")} | ${esc(n.carriesToday)} |`);
  console.log("\n## COUNTS\n" + JSON.stringify(o.counts, null, 1));
}
