var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var _a, _b;
var __defProp2 = Object.defineProperty;
var __name = (target, value) => __defProp2(target, "name", { value, configurable: true });
var SIBLINGS = ["chick", "crocodile", "rabbit"];
var OWL_RESPONSE_MAX_CHARS = 1e3;
var ANCHOR_IDS = [
  "restart-button",
  "clear-all-button",
  "terrain-button",
  "spark-button",
  "start-button",
  "fireline-button",
  "helitack-button",
  "terrain-panel-container",
  "terrain-next",
  "terrain-wind"
];
var EXTRA_ANCHOR_IDS = ["right-panel-tab", "right-panel", "vegetation-key-switch"];
var ANY_ANCHOR_IDS = [...ANCHOR_IDS, ...EXTRA_ANCHOR_IDS];
var PRESENTERS = ["hazbot", "activity", "sibling"];
var INTERACTION_SCHEMA = "interaction.v1";
var GUIDANCE_MODES = ["original", "local", "partner", "collaborative", "shadow", "chooser"];
var WAIT_REASONS = [
  "already-inspected",
  "alternative-representation",
  "goal-uncertain",
  "goal-optimization",
  "no-claim",
  "drawer-only",
  "quiet",
  "busy",
  "budget",
  "unchanged-target",
  "missing-evidence",
  "no-opportunity",
  // Unit C1: the chooser was asked and chose silence (a teaching decision, kept apart from every host reason above).
  "advisor"
];
var CANCEL_REASONS = ["new-run", "claim-revised", "evidence-detached", "editing", "student-acted", "goal-revised", "target-removed", "superseded"];
var PARTNER_OUTCOMES = ["reply", "no-reply", "suppressed", "failed", "invalid", "stale"];
var ADVISOR_OUTCOMES = ["invalid", "failed"];
var NTO_RUBRIC = "nto.v1";
var INTERACTION_EVENT_TYPES = [
  "boundary",
  "detected",
  "eligibility",
  "ownership",
  "decision",
  "projection",
  "exchange",
  "reservation",
  "delivery",
  "closure",
  "withdrawal",
  "learner",
  "interpretation"
];
var MODEL_SHOWN_EVENT = "ModelShown";
var CLAIM_FORMS = ["think", "claim"];
var NO_EVIDENCE_REASONS = ["not-seen-yet", "none-of-these", "cannot-show", "attach-later"];
var CMM_MOVES = ["ask-for-run", "ask-which", "not-yet", "reconsider", "concede", "close"];
var CMM_TEXT_MAX_CHARS = 500;
var CMM_MAX_CITED = 2;
var STORYBOARD_ENTRY_MAX_CHARS = 131072;
var STORYBOARD_SHAPE_TOOLS = ["pen", "highlight", "rect", "ellipse", "arrow", "callout"];
var STORYBOARD_VIAS = ["typing", "drawer", "run-card", "moment", "claim"];
var STORYBOARD_OPS = [
  "create",
  "page-add",
  "page-rename",
  "page-delete",
  "page-select",
  "page-order",
  "block-insert",
  "block-move",
  "block-remove",
  "text",
  "drawing",
  "artifact",
  "claim",
  "block-update",
  "drawer-add",
  "drawer-remove",
  "replace"
];
var TIME_COURSE_READ_POINTS = ["pause", "cut"];
var SAVED_ITEM_KINDS = ["run", "moment"];
var CONTENT_PIECES = ["picture", "state", "replay"];
var ATTACHMENT_STANCES = ["supports", "against"];
var ATTACHMENT_OPS = ["attach", "detach", "keep"];
var NOTE_MAX_CHARS = 140;
var QUESTION_SOURCES = ["activity", "chosen", "written"];
var QUESTION_MAX_CHARS = 140;
var QUESTION_MAX_VARIABLES = 16;
var OPENING_FORMS = ["modal", "beside"];
var OPENING_IDS = ["wildfire-opening", "flood-opening", "evo-opening"];
var OPENING_QUESTION_IDS = ["know", "wonder", "connect"];
var CONTEXT_TRIGGERS = ["entry", "reopen"];
var FLOOD_STATEMENTS = [
  {
    id: "ST-F-001",
    words: "The areas next to the river and lower than it are the ones that flood.",
    nodeId: "K-LP-F-C2",
    nodeKind: "knowledge",
    pages: ["a1p7"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-002",
    words: "Only the spot I picked will flood; the rest of the map stays dry.",
    nodeId: "MC-F-one-place-floods",
    nodeKind: "misconception",
    pages: ["a1p7"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-003",
    words: "The highest point on the flood line is the most acres that flooded.",
    nodeId: "K-LP-F-P3",
    nodeKind: "knowledge",
    pages: ["a1p7"],
    responses: ["agree", "wonder"]
  },
  {
    id: "ST-F-004",
    words: "Where the flood goes depends on the rain and on how the land lies together.",
    nodeId: "K-LP-F-C4",
    nodeKind: "knowledge",
    pages: ["a1p7"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-005",
    words: "Heavy rain always floods the town, even if the storm is short.",
    nodeId: "MC-F-heavy-rain-always-floods",
    nodeKind: "misconception",
    pages: ["a2p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-006",
    words: "A long storm will flood the town even if the rain is light.",
    nodeId: "MC-F-long-storm-always-floods",
    nodeKind: "misconception",
    pages: ["a2p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-007",
    words: "To see what the rain does, I should change only one setting at a time.",
    nodeId: "K-LP-F-R3",
    nodeKind: "knowledge",
    pages: ["a2p1", "a2p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-008",
    words: "How much rain and how long it rains work together to decide how big the flood is.",
    nodeId: "K-LP-F-C4",
    nodeKind: "knowledge",
    pages: ["a2p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-009",
    words: "When the rain stops, the flood is over.",
    nodeId: "MC-F-floods-stop-with-rain",
    nodeKind: "misconception",
    pages: ["a1p7", "a2p1", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-010",
    words: "How wet the ground already is does not matter; only the size of the storm does.",
    nodeId: "MC-F-start-water-irrelevant",
    nodeKind: "misconception",
    pages: ["a2p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-011",
    words: "When the water table starts high, even a smaller storm can flood the land.",
    nodeId: "K-LP-F-C4",
    nodeKind: "knowledge",
    pages: ["a2p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-012",
    words: "The place that floods the most is the place at the highest risk.",
    nodeId: "MC-R-risk-is-flood-size-only",
    nodeKind: "misconception",
    pages: ["a2p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-013",
    words: "Risk is higher where a flood is likely and there is more to lose.",
    nodeId: "K-LP-F-R1",
    nodeKind: "knowledge",
    pages: ["a2p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-014",
    words: "Building on farmland and paving it can make floods bigger.",
    nodeId: "K-LP-F-C7",
    nodeKind: "knowledge",
    pages: ["a3p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-015",
    words: "The same storm makes the same flood on any map.",
    nodeId: "MC-F-flood-size-fixed-by-storm",
    nodeKind: "misconception",
    pages: ["a3p4", "a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-016",
    words: "Silver City is at more risk only because more people live there.",
    nodeId: "MC-R-risk-is-people-only",
    nodeKind: "misconception",
    pages: ["a3p4", "a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-017",
    words: "A flood only affects people whose buildings are under water.",
    nodeId: "MC-F-only-flooded-places-affected",
    nodeKind: "misconception",
    pages: ["a3p4", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-018",
    words: "I can say how sure I am and then explain why using what the model showed.",
    nodeId: "K-LP-F-R2",
    nodeKind: "knowledge",
    pages: ["a3p4", "a4p5"],
    responses: ["agree", "wonder"]
  },
  {
    id: "ST-F-019",
    words: "A levee can keep water away from the place it protects.",
    nodeId: "K-LP-F-C7",
    nodeKind: "knowledge",
    pages: ["a4p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-020",
    words: "A levee only helps; it cannot make things worse anywhere else.",
    nodeId: "MC-F-levee-no-side-effect",
    nodeKind: "misconception",
    pages: ["a4p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-021",
    words: "Where I put a levee matters, because water can go around the end of it.",
    nodeId: "K-LP-F-P5",
    nodeKind: "knowledge",
    pages: ["a4p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-022",
    words: "A flood at the hospital would hurt more people than a flood in an empty field.",
    nodeId: "K-LP-F-C3",
    nodeKind: "knowledge",
    pages: ["a4p5", "a5p2"],
    responses: ["agree", "wonder"]
  },
  {
    id: "ST-F-023",
    words: "Protecting one side of the river can push more water onto the other side.",
    nodeId: "K-LP-F-R6",
    nodeKind: "knowledge",
    pages: ["a4p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-024",
    words: "If I cannot be completely sure the levees work, it is better to wait than to build them.",
    nodeId: "MC-R-wait-for-certainty",
    nodeKind: "misconception",
    pages: ["a4p5"],
    responses: ["disagree", "wonder", "opinion"]
  },
  {
    id: "ST-F-025",
    words: "I can be fairly sure about what the model shows and still not sure about a real flood.",
    nodeId: "K-LP-F-C5",
    nodeKind: "knowledge",
    pages: ["a4p5"],
    responses: ["agree", "wonder"]
  },
  {
    id: "ST-F-026",
    words: "A heavier storm from a warmer climate can make floods bigger and longer.",
    nodeId: "K-LP-F-C8",
    nodeKind: "knowledge",
    pages: ["a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-027",
    words: "The same storm on the future map will flood Silver Metropolis worse than Silver City today.",
    nodeId: "K-LP-F-R4",
    nodeKind: "knowledge",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-028",
    words: "Rain, the shape of the land, the ground and the water table all decide the flood together.",
    nodeId: "K-LP-F-R5",
    nodeKind: "knowledge",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-029",
    words: "With enough levees in the right places I can keep the city dry, even in extreme rain.",
    nodeId: "MC-F-levees-stop-all",
    nodeKind: "misconception",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-030",
    words: "A levee that protects one place can mean more water farther down the river.",
    nodeId: "K-LP-F-R6",
    nodeKind: "knowledge",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-031",
    words: "Extreme rain and more pavement together make the city harder to protect.",
    nodeId: "K-LP-F-C8",
    nodeKind: "knowledge",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-032",
    words: "A flood can keep going after the rain stops.",
    nodeId: "K-LP-F-C4",
    nodeKind: "knowledge",
    pages: ["a1p7", "a2p1", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-033",
    words: "A flood can affect people whose buildings stay dry, by cutting off the roads they need.",
    nodeId: "K-LP-F-C3",
    nodeKind: "knowledge",
    pages: ["a3p4", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-034",
    words: "When the ground is already full of water, new rain cannot soak in, so it floods the land.",
    nodeId: "K-LP-F-C4",
    nodeKind: "knowledge",
    pages: ["a2p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-035",
    words: "Rain soaks into farmland, but on pavement it cannot soak in, so it runs off.",
    nodeId: "K-LP-F-C4",
    nodeKind: "knowledge",
    pages: ["a3p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-036",
    words: "A levee makes the river bank higher, so the river has to rise more before the land behind it floods.",
    nodeId: "K-LP-F-C7",
    nodeKind: "knowledge",
    pages: ["a4p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-037",
    words: "A 500-year flood has a small chance of happening every year, so two can come close together.",
    nodeId: "K-LP-F-C5",
    nodeKind: "knowledge",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-038",
    words: "A 500-year flood comes once every 500 years, so another one cannot come soon.",
    nodeId: "MC-F-100yr-schedule",
    nodeKind: "misconception",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-039",
    words: "If there has not been a big flood for a long time, one is due soon.",
    nodeId: "MC-R-event-due",
    nodeKind: "misconception",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-041",
    words: "The bigger a flood is, the less often a flood that big happens.",
    nodeId: "K-LP-F-C5",
    nodeKind: "knowledge",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-042",
    words: "After the rain stops, the water already on the land takes time to drain away, so the flood goes on for a while.",
    nodeId: "K-LP-F-C4",
    nodeKind: "knowledge",
    pages: ["a1p7", "a2p1", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-043",
    words: "Rain makes a river rise only when it falls straight into the river.",
    nodeId: "MC-F-rain-only-in-river",
    nodeKind: "misconception",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-F-044",
    words: "Water under the ground sits in big underground lakes and rivers, not in the tiny spaces in soil and rock.",
    nodeId: "MC-F-groundwater-lake",
    nodeKind: "misconception",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  }
];
var FLOOD_PROPOSAL_STATEMENTS = [
  {
    id: "PROP-F-O1",
    words: "A home right by the river is worth it, even if it floods sometimes.",
    nodeId: null,
    nodeKind: "proposal",
    proposalKind: "opinion",
    pages: [],
    responses: ["agree", "disagree", "wonder", "opinion"]
  },
  {
    id: "PROP-F-O2",
    words: "If the city can only protect one place, it should be the school.",
    nodeId: null,
    nodeKind: "proposal",
    proposalKind: "opinion",
    pages: [],
    responses: ["agree", "disagree", "wonder", "opinion"]
  },
  {
    id: "PROP-F-O3",
    words: "It's better to sit through one short, heavy storm than a long, light one.",
    nodeId: null,
    nodeKind: "proposal",
    proposalKind: "opinion",
    pages: [],
    responses: ["agree", "disagree", "wonder", "opinion"]
  },
  {
    id: "PROP-F-R1",
    words: "Where levees are placed along the river does not matter.",
    nodeId: null,
    nodeKind: "proposal",
    proposalKind: "claim",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  }
];
var FLOOD_TRIAD_STATEMENTS = [...FLOOD_STATEMENTS, ...FLOOD_PROPOSAL_STATEMENTS];
var WILDFIRE_STATEMENTS = [
  {
    id: "ST-W-001",
    words: "A fire spreads faster in drought than in the same vegetation if it's moist",
    nodeId: "K-LP-W-C4",
    nodeKind: "knowledge",
    pages: ["a2p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-002",
    words: "To compare two zones fairly I should change only the drought level and keep the terrain and vegetation the same.",
    nodeId: "K-LP-W-R1",
    nodeKind: "knowledge",
    pages: ["a2p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-003",
    words: "Where I put the spark in a zone does not change how the fire spreads.",
    nodeId: "MC-W-spark-location-irrelevant",
    nodeKind: "misconception",
    pages: ["a2p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-004",
    words: "My answer about which zone spread faster has to match the runs I actually did, and say why.",
    nodeId: "K-LP-W-R2",
    nodeKind: "knowledge",
    pages: ["a2p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-005",
    words: "If I change the terrain and the drought together, I can still tell which one made the difference.",
    nodeId: "MC-X-confounded-comparison",
    nodeKind: "misconception",
    pages: ["a2p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-006",
    words: "A stronger wind makes a fire burn more acres in the same amount of time.",
    nodeId: "K-LP-W-C4",
    nodeKind: "knowledge",
    pages: ["a2p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-007",
    words: "A fire only needs air to be there; how much air blows past it does not change how it burns.",
    nodeId: "MC-W-oxygen-role-unclear",
    nodeKind: "misconception",
    pages: ["a2p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-008",
    words: "The fire on a mountain behaves differently only because of the wind, not because of the slope.",
    nodeId: "MC-W-wind-not-slope",
    nodeKind: "misconception",
    pages: ["a2p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-009",
    words: "When I change only the wind speed I should keep the spark in the same spot.",
    nodeId: "K-LP-W-R1",
    nodeKind: "knowledge",
    pages: ["a2p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-010",
    words: "Wind helps a fire sometimes and not other times, so I cannot say wind makes it spread faster.",
    nodeId: "MC-X-causes-dont-add",
    nodeKind: "misconception",
    pages: ["a2p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-011",
    words: "A fire that starts at the bottom of a hill reaches the top faster than one that starts at the top reaches the bottom.",
    nodeId: "K-LP-W-C4",
    nodeKind: "knowledge",
    pages: ["a2p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-012",
    words: "Fire runs faster downhill because gravity pulls it down.",
    nodeId: "MC-W-gravity",
    nodeKind: "misconception",
    pages: ["a2p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-013",
    words: "A fire is like a ball: it goes downhill faster than uphill.",
    nodeId: "MC-W-ball-rolling",
    nodeKind: "misconception",
    pages: ["a2p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-014",
    words: "There is more oxygen at the top of a mountain, so a fire that starts there burns faster.",
    nodeId: "MC-W-more-oxygen-at-top",
    nodeKind: "misconception",
    pages: ["a2p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-015",
    words: "It is hotter at the top of the mountain, so a fire that starts there spreads faster.",
    nodeId: "MC-W-warmer-at-top",
    nodeKind: "misconception",
    pages: ["a2p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-016",
    words: "Thin, closely spaced vegetation like grass lets a fire spread faster than forest does.",
    nodeId: "K-LP-W-C4",
    nodeKind: "knowledge",
    pages: ["a3p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-017",
    words: "Keeping drought and terrain the same is what makes vegetation the only difference between the zones.",
    nodeId: "K-LP-W-R1",
    nodeKind: "knowledge",
    pages: ["a3p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-018",
    words: "Some kinds of vegetation cannot burn at all.",
    nodeId: "MC-W-some-fuels-wont-burn",
    nodeKind: "misconception",
    pages: ["a3p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-019",
    words: "On the graph, the zone whose line ends highest is the zone where the fire spread fastest.",
    nodeId: "MC-X-slope-height-confusion",
    nodeKind: "misconception",
    pages: ["a3p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-020",
    words: "There is more vegetation at the top of the mountain, so the fire spreads faster from there.",
    nodeId: "MC-W-more-fuel-at-top",
    nodeKind: "misconception",
    pages: ["a3p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-021",
    words: "A forest where every fire has been put out for many years has more dead fuel on the ground and can burn a larger area.",
    nodeId: "K-LP-W-C7",
    nodeKind: "knowledge",
    pages: ["a3p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-022",
    words: "Putting out every fire keeps a forest safe, so there is less left to burn later.",
    nodeId: "MC-W-suppression-means-less-fuel",
    nodeKind: "misconception",
    pages: ["a3p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-024",
    words: "Dry, thick, closely spaced vegetation with high wind gives the most intense fire.",
    nodeId: "K-LP-W-R5",
    nodeKind: "knowledge",
    pages: ["a3p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-025",
    words: "The fire that burns the most acres fastest is also the most intense fire.",
    nodeId: "MC-W-spread-equals-intensity",
    nodeKind: "misconception",
    pages: ["a3p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-026",
    words: "A bigger fire is always a hotter fire.",
    nodeId: "MC-W-bigger-is-hotter",
    nodeKind: "misconception",
    pages: ["a3p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-027",
    words: "Wind and dryness each add their own part, so together they just add up.",
    nodeId: "MC-X-causes-dont-add",
    nodeKind: "misconception",
    pages: ["a3p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-028",
    words: "In a forest with less built-up fuel more trees survive a fire.",
    nodeId: "K-LP-W-C7",
    nodeKind: "knowledge",
    pages: ["a3p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-030",
    words: "To compare the forests fairly I need every setting the same except the forest type.",
    nodeId: "K-LP-W-R1",
    nodeKind: "knowledge",
    pages: ["a3p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-031",
    words: "Running the same setup again can give a different fire.",
    nodeId: "K-LP-W-C5",
    nodeKind: "knowledge",
    pages: ["a4p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-032",
    words: "One run of the model is enough to say which town will burn.",
    nodeId: "MC-X-single-run",
    nodeKind: "misconception",
    pages: ["a4p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-033",
    words: "A town's risk depends on how likely the fire is to reach it and how much harm it would do there.",
    nodeId: "K-LP-W-C6",
    nodeKind: "knowledge",
    pages: ["a4p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-034",
    words: "Nobody can say which town is more at risk, because a fire can go anywhere.",
    nodeId: "MC-X-outcome-approach",
    nodeKind: "misconception",
    pages: ["a4p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-035",
    words: "If the three runs look different, the model must be broken.",
    nodeId: "MC-X-variation-as-error",
    nodeKind: "misconception",
    pages: ["a4p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-036",
    words: "Helitack drops and firelines work best when the fire has just started.",
    nodeId: "K-LP-W-R6",
    nodeKind: "knowledge",
    pages: ["a4p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-037",
    words: "A fireline always stops a fire once the fire reaches it.",
    nodeId: "MC-W-mitigation-always-works",
    nodeKind: "misconception",
    pages: ["a4p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-038",
    words: "Water puts a fire out by neutralising the flames.",
    nodeId: "MC-W-water-neutralises",
    nodeKind: "misconception",
    pages: ["a4p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-039",
    words: "After a good fire-fighting move the line on the graph gets flatter.",
    nodeId: "K-LP-W-P2",
    nodeKind: "knowledge",
    pages: ["a4p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-040",
    words: "Finding the steepness of a line on the graph doesn't tell me about the fire.",
    nodeId: "MC-X-slope-not-in-science",
    nodeKind: "misconception",
    pages: ["a4p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-041",
    words: "Where I put the firelines and helitacks changes which towns the fire reaches.",
    nodeId: "K-LP-W-C7",
    nodeKind: "knowledge",
    pages: ["a4p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-042",
    words: "If the model shows my town is saved, a real fire would not burn it either.",
    nodeId: "MC-X-model-is-world",
    nodeKind: "misconception",
    pages: ["a4p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-043",
    words: "I can improve my plan by trying different placements and comparing the runs.",
    nodeId: "K-LP-W-R6",
    nodeKind: "knowledge",
    pages: ["a4p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-044",
    words: "Severe drought makes a wildfire harder to contain than a moderate drought does.",
    nodeId: "K-LP-W-C8",
    nodeKind: "knowledge",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-045",
    words: "Firelines and helitacks will contain a fire even in severe drought.",
    nodeId: "MC-W-mitigation-always-works",
    nodeKind: "misconception",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-046",
    words: "Wildfires are always started by accident and do nothing good for the land.",
    nodeId: "MC-W-wildfire-always-accidental",
    nodeKind: "misconception",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder", "opinion"]
  },
  {
    id: "ST-W-047",
    words: "The model leaves things out, so what it shows about future fires is a guide, not a prediction.",
    nodeId: "K-LP-W-R4",
    nodeKind: "knowledge",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-049",
    words: "Every kind of vegetation in the model can burn.",
    nodeId: "K-LP-W-C4",
    nodeKind: "knowledge",
    pages: ["a3p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-W-050",
    words: "A strong enough wind can carry a fire across a fireline.",
    nodeId: "K-LP-W-C7",
    nodeKind: "knowledge",
    pages: ["a4p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-X-001",
    words: "I can change several settings at once and still tell which one caused the difference.",
    nodeId: "MC-X-confounded-comparison",
    nodeKind: "misconception",
    pages: ["a2p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-X-002",
    words: "One run of the model is enough to say what will happen.",
    nodeId: "MC-X-single-run",
    nodeKind: "misconception",
    pages: ["a4p1"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-X-003",
    words: "The line on the graph is a picture of what happened. If the line goes up, it means the fire went uphill.",
    nodeId: "MC-X-graph-as-picture",
    nodeKind: "misconception",
    pages: ["a2p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-X-004",
    words: "What the model shows is what the real world would do.",
    nodeId: "MC-X-model-is-world",
    nodeKind: "misconception",
    pages: ["a5p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-X-005",
    words: "Change one setting at a time and keep the rest the same, then compare the runs.",
    nodeId: "K-LP-F-R3",
    nodeKind: "knowledge",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-X-006",
    words: "Small differences between runs are just chance, and it is the overall trend that matters.",
    nodeId: "K-LP-C-R5",
    nodeKind: "knowledge",
    pages: [],
    responses: ["agree", "disagree", "wonder"]
  }
];
var ASSISTANCE_STATES = [
  "unaided",
  "cued",
  "revealed",
  "prompted-neutral",
  "prompted-content",
  "told",
  "unaided-after-support"
];
var ENGINE_TARGET_IDS = [
  "graph-tab",
  "graph-line",
  "thinking-box",
  "setup-button",
  "burned-region",
  "instructions"
];
var FRAME_VARIABLES = [
  "drought",
  "wind-speed",
  "wind-direction",
  "terrain",
  "vegetation",
  "spark-position"
];
var FRAME_OUTCOMES = ["spread", "burned-area", "intensity"];
var FRAME_DIRECTIONS = ["increase", "decrease", "stay-the-same"];
var EVIDENCE_REF_KINDS = ["run", "runPoint", "graph", "snapshot", "item"];
var STATEMENT_RESPONSES = ["agree", "disagree", "wonder", "opinion"];
var CERTAINTIES = ["not-sure", "a-little-sure", "fairly-sure", "very-sure"];
var NOTICING_TARGET_IDS = [...ENGINE_TARGET_IDS, "vegetation-key"];
var FLOOD_BAR_ANCHORS = {
  "rain-intensity": { by: "testId", testId: "rain-intensity" },
  "rain-duration": { by: "testId", testId: "rain-duration" },
  "starting-water-level": { by: "testId", testId: "starting-water-level" },
  "levees-button": { by: "testId", testId: "levees-button" },
  "reload-button": { by: "testId", testId: "reload-button" },
  "restart-button": { by: "testId", testId: "restart-button" },
  "start-stop-button": { by: "testId", testId: "start-stop-button" },
  "time-slider": { by: "testId", testId: "time-slider" }
};
var FLOOD_ANCHORS = {
  "side-panel": { by: "css", selector: '[class*="app--sideContainer--"]' },
  "maps-tab": { by: "role", role: "tab", text: "Maps" },
  "graph-tab": { by: "role", role: "tab", text: "Graph" },
  "gauge-1-tab": { by: "css", selector: '[role="tab"][class*="side-container--gauge1Border--"]' },
  "gauge-2-tab": { by: "css", selector: '[role="tab"][class*="side-container--gauge2Border--"]' },
  "gauge-3-tab": { by: "css", selector: '[role="tab"][class*="side-container--gauge3Border--"]' },
  "zoom-in": { by: "testId", testId: "zoom-in" },
  "zoom-out": { by: "testId", testId: "zoom-out" },
  "reset-camera": { by: "testId", testId: "reset-camera" },
  ...FLOOD_BAR_ANCHORS
};
var PAGES = "docs/pedagogy/flooding-model/PAGES.md";
var FLOOD_PAGE_TABLE = [
  {
    id: "a1p7",
    title: "Flood Explorer",
    asks: "Set up one large storm (Amount of Rain heavy, Storm Duration long, Starting Water Level medium), start the run, and watch the area along the river; the questions then compare the run with the prediction made on the previous page and read the graph.",
    askSources: [
      { ref: `${PAGES}:381 (Text 161031)`, quote: "adjusting the Amount of Rain to heavy and the Storm Duration to long. The Starting Water Level should stay set at medium." },
      { ref: `${PAGES}:361 (Text 161030)`, quote: "On the previous page, you made a prediction about which areas would flood first" }
    ],
    targets: [],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:381` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:381` },
      { setting: "starting-water-level", values: ["medium"], source: `${PAGES}:381` }
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past"]
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph"],
    comparesWith: "runs",
    inquiry: "causal",
    flags: [
      { kind: "note", field: "offered", text: "Closed by measurement (docs/completion/011-F6.md, 6(a)): on our page Very Long is not offered. The embed URL in PAGES.md:387 spells the key `&?veryLongStorm=false` (a question mark inside the name), but our page does not load that URL: it passes pages.json's clean keys, and in the running simulation config.veryLongStorm was false and the storm menu offered Short, Medium and Long only." }
    ]
  },
  {
    id: "a2p1",
    title: "Let it Rain",
    asks: "Run the model with several different rain storms, adjusting both Amount of Rain and Storm Duration, with Starting Water Level kept at medium, and keep track of the runs; the size of flooding is the total flooded area on the graph.",
    askSources: [
      { ref: `${PAGES}:567 (Text 161035)`, quote: "run the model with several different types of rain storms. You can adjust both the Amount of Rain and the Storm Duration. (The Starting Water Level should stay set at medium.)" }
    ],
    targets: ["rain-amount", "storm-length"],
    prescribed: [{ setting: "starting-water-level", values: ["medium"], source: `${PAGES}:567` }],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past"]
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph"],
    comparesWith: "runs",
    inquiry: "causal",
    flags: [
      { kind: "note", field: "prescribed", text: "One question on this page (PAGES.md:587, Multiple Choice 22266) says to run heavy rain and a long storm with the water level at medium. The page's own investigation asks for several different storms, so heavy and long are not recorded as prescribed; the owner may want them recorded as a second, question-level set of values." }
    ]
  },
  {
    id: "a2p6",
    title: "Starting Water Level",
    asks: "Set Amount of Rain to heavy and Storm Duration to medium, run the model three times with a different Starting Water Level for each run (low, medium, high), and examine the three stream gauges under all three conditions.",
    askSources: [
      { ref: `${PAGES}:917 (Text 161043)`, quote: "set the Amount of Rain to heavy and the Storm Duration to medium." },
      { ref: `${PAGES}:917 (Text 161043)`, quote: "run the model three times with a different Starting Water Level for each run: low, medium, and high." }
    ],
    targets: ["starting-water-level"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:917` },
      { setting: "storm-length", values: ["medium"], days: [2], source: `${PAGES}:917` },
      { setting: "starting-water-level", values: ["low", "medium", "high"], source: `${PAGES}:917` }
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past"]
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "causal",
    flags: [
      { kind: "note", field: "offered", text: "Closed by measurement (docs/completion/011-F6.md, 6(a)): on our page Very Long is not offered and this page's rainStrength applies. The embed URL in PAGES.md:927 spells `&?veryLongStorm=false`, `&?view3d=true` and `&?rainStrength= [...]`, but our page passes pages.json's clean keys: config.veryLongStorm was false, the menu offered Short, Medium and Long, and config.rainStrength was [0.0025, 0.005, 0.009, 0.02]." },
      { kind: "note", field: "offered", text: "rainStrength is the river rise per rain level (INV:94, default [0.0025,0.005,0.0075,0.02]); this page's value for the third level (heavy) is 0.009 instead of 0.0075. It changes what heavy does, not which values are offered." }
    ]
  },
  {
    id: "a3p4",
    title: "Local effects",
    asks: "Look at a given snapshot of a flood in Silverton (past map) for a heavy, long storm with a high starting water level; then run the Flood Explorer for Silver City (present map) under the same conditions (rain heavy, storm long, water level high) and compare the two floods using the map and the graph.",
    askSources: [
      { ref: `${PAGES}:1213 (Text 161052)`, quote: "Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high." },
      { ref: `${PAGES}:1213 (Text 161052)`, quote: "run the Flood Explorer for Silver City under the same conditions." }
    ],
    targets: [],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:1213` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:1213` },
      { setting: "starting-water-level", values: ["high"], source: `${PAGES}:1213` }
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past", "present", "future"]
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "a-given-picture",
    inquiry: "causal",
    flags: [
      { kind: "note", field: "comparesWith", text: "The page's comparison is with a given snapshot of Silverton in the past (D7). That picture is outside the record; no number from it is typed into this table. The page's questions name its conditions as heavy, long, high (PAGES.md:1193, Text 161050)." },
      { kind: "note", field: "offered", text: `Plan 020 unit PA2 (the owner, 2026-12-08: "Turn on the past/present for 2."): pages.json adds timePeriodButtons=true, so the simulation's own Past / Present / Future buttons show on the Maps tab (the URL wins over the present preset's timePeriodButtons: false, INV section 2) and the student can run the past map beside the present one; the Future button shows too (the simulation has no way to hide one button). The page opens on the present map (preset=present). The URL's permeabilityValues [0.004,0.002,0.0008] and maxLevees 0 stay in force on every map (measured, docs/completion/020-PA2.md). Was: time period fixed to present by the preset.` }
    ]
  },
  {
    id: "a4p5",
    title: "Levees",
    // Plan 020, unit PA3: a4p5 is the combined page of a4p5 and a4p7 (a4p7 retired into it, FLOOD_RETIRED_PAGES), so
    // its asks, sources, prescribed values and flags are the union of the two rows (a4p7's row below is kept unchanged,
    // as the facts of the retired page that old records name). Was a4p5's own. The parameters are identical, so offered,
    // levees and displays are unchanged.
    asks: "Find which areas flood when the model is set for heavy rain, a long storm and a high starting water level; then place levees along the river (up to 10) to protect the hospital, run the model, and explain how the levees' location affected the hospital and the area across the river. Then (a4p7, combined here): run several experiments with Amount of Rain heavy, Storm Duration long and Starting Water Level medium, placing levees around the river (on one or both banks) to minimize flood damage risks.",
    askSources: [
      { ref: `${PAGES}:1655 (Text 165708)`, quote: "investigate which areas are prone to flood when the Flood Explorer is set for a heavy rain, long duration storm when the starting water level is high." },
      { ref: `${PAGES}:1663 (Text 161062)`, quote: "The Mayor of Silver City is planning to build levees to protect the hospital." },
      { ref: `${PAGES}:1789 (Text 161066)`, quote: "Run several experiments with the Amount of Rain set to heavy, the Storm Duration to long, and the Starting Water Level at medium." },
      { ref: `${PAGES}:1789 (Text 161066)`, quote: "Place levees around the river to minimize flood damage risks." }
    ],
    targets: ["levees"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:1655; ${PAGES}:1789` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:1655; ${PAGES}:1789` },
      { setting: "starting-water-level", values: ["medium", "high"], source: `${PAGES}:1655 (high); ${PAGES}:1789 (medium)` }
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["present"]
    },
    leveesAvailable: true,
    leveesMax: 10,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "The page does not use the word vary for levees; it asks the student to place them. Levees are listed as the target because placing them is the page's investigation (the inquiry type is mitigation). The owner may rule it is not a target." },
      { kind: "note", field: "targets", text: "As on a4p5, levees are listed as the target because the page asks for several experiments that place levees; the page does not say vary." },
      { kind: "note", field: "prescribed", text: `Plan 020 unit PA3 (the owner, 2026-12-08: "Also agree on the combines and keep separates"): a4p7 ("Can you protect everyone?") is combined into this page, whose parameters are identical. The prescribed values are the union of the two pages' instruction runs: a4p5's heavy, long, high (PAGES.md:1655) and a4p7's heavy, long, medium (PAGES.md:1789); the starting water level lists both. a4p7's own row is kept as the retired page's facts.` }
    ]
  },
  {
    id: "a4p7",
    title: "Can you protect everyone?",
    asks: "Run several experiments with Amount of Rain heavy, Storm Duration long and Starting Water Level medium, placing levees around the river (on one or both banks) to minimize flood damage risks.",
    askSources: [
      { ref: `${PAGES}:1789 (Text 161066)`, quote: "Run several experiments with the Amount of Rain set to heavy, the Storm Duration to long, and the Starting Water Level at medium." },
      { ref: `${PAGES}:1789 (Text 161066)`, quote: "Place levees around the river to minimize flood damage risks." }
    ],
    targets: ["levees"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:1789` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:1789` },
      { setting: "starting-water-level", values: ["medium"], source: `${PAGES}:1789` }
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["present"]
    },
    leveesAvailable: true,
    leveesMax: 10,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "As on a4p5, levees are listed as the target because the page asks for several experiments that place levees; the page does not say vary." },
      { kind: "note", field: "asks", text: "Plan 020 unit PA3: RETIRED. This page is combined into a4p5 (contracts FLOOD_RETIRED_PAGES) and is no longer served or in pages.json; the row is kept unchanged as the facts of the page that records written before PA3 name." }
    ]
  },
  {
    id: "a5p2",
    title: "Extreme Rainfall",
    asks: "Run two experiments and record the maximum acres flooded in each: first Amount of Rain heavy, Storm Duration long, Starting Water Level high; then Amount of Rain extreme, Storm Duration very long, Starting Water Level high.",
    askSources: [
      { ref: `${PAGES}:1907 (Text 161069)`, quote: "Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high." },
      { ref: `${PAGES}:1907 (Text 161069)`, quote: "Now, set the Amount of Rain to extreme, the Storm Duration to very long, and the Starting Water Level to high." }
    ],
    targets: ["rain-amount", "storm-length"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy", "extreme"], source: `${PAGES}:1907` },
      { setting: "storm-length", values: ["long", "very long"], days: [3, 4], source: `${PAGES}:1907` },
      { setting: "starting-water-level", values: ["high"], source: `${PAGES}:1907` }
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy", "extreme"],
      "storm-length": ["short", "medium", "long", "very long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["present"]
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "forecasting",
    flags: [
      { kind: "note", field: "targets", text: "The page's two experiments differ in both rain amount and storm length at once (heavy and long, then extreme and very long), with the water level held at high. Both are listed as targets; the page itself changes them together." },
      { kind: "note", field: "offered", text: "pages.json has no extremeRain or veryLongStorm for this page; the upstream defaults are true for both (INV:84-85), so Extreme and Very Long are offered. They are derived from the defaults, not from a stated parameter." }
    ]
  },
  {
    id: "a5p4",
    title: "Future problems",
    asks: "Look at a given snapshot of a flood in Silver City (present map) for a heavy, long storm with a high starting water level; then run the Flood Explorer for the Silver Metropolis map (future) with the same conditions (rain heavy, storm long, water level high) and compare using the graphs.",
    askSources: [
      { ref: `${PAGES}:2031 (Text 161072)`, quote: "It shows a flood in Silver City for a heavy, long rainstorm with a high starting water level." },
      { ref: `${PAGES}:2031 (Text 161072)`, quote: "Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high." }
    ],
    targets: [],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:2031` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:2031` },
      { setting: "starting-water-level", values: ["high"], source: `${PAGES}:2031` }
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy", "extreme"],
      "storm-length": ["short", "medium", "long", "very long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past", "present", "future"]
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "a-given-picture",
    inquiry: "forecasting",
    flags: [
      { kind: "note", field: "comparesWith", text: "The page's comparison is with a given snapshot of Silver City now (D7). That picture is outside the record; no number from it is typed into this table." },
      { kind: "note", field: "asks", text: "Plan 020 unit PA3: RETIRED. This page is combined into a5p5 (contracts FLOOD_RETIRED_PAGES; a5p5's URL, with this page's timePeriodButtons=true) and is no longer served or in pages.json; the row is kept unchanged as the facts of the page that records written before PA3 name." },
      { kind: "note", field: "offered", text: `Plan 020 unit PA2 (the owner, 2026-12-08: "Add a Present for 3."): pages.json adds timePeriodButtons=true, so a Present button shows beside Future on the Maps tab (the Past button shows too; the simulation has no way to hide one button). The page opens on the future map (preset=future). This page's rainStrength [0.0025,0.005,0.0125,0.01] and permeabilityValues [0.009,0.0009,0.0001] are URL values, so they stay in force on the present map too (measured, docs/completion/020-PA2.md): the present map here is not a3p4's present map. Was: time period fixed to future by the preset.` },
      { kind: "note", field: "offered", text: "Measured (docs/completion/011-F6.md, 6(a)): pages.json has extremeRain=true and no veryLongStorm; in the running simulation config.veryLongStorm was true (the upstream default, INV:85) and the storm menu offered Very Long (4 days)." },
      { kind: "note", field: "offered", text: "Measured (docs/completion/011-F6.md, 6(a)): this page's rainStrength=[0.0025,0.005,0.0125,0.01] applies on our page (config.rainStrength had these values; PAGES.md:2093's `&?rainStrength=...` is not what our page loads). So heavy (0.0125) raises the river more than extreme (0.01). Rain amount is still ordered by name, light < medium < heavy < extreme (D1; the owner's ruling, 011-F1.md review item 5)." }
    ]
  },
  {
    id: "a5p5",
    title: "Future floods",
    // Plan 020, unit PA3: a5p5 is the combined page of a5p4 and a5p5 (a5p4 retired into it, FLOOD_RETIRED_PAGES): its
    // asks, sources, prescribed values and flags are the union of the two rows, a5p4's first (its page came first). The
    // URL is a5p5's plus a5p4's timePeriodButtons=true, so every map is offered. a5p4's row below is kept unchanged.
    asks: "(a5p4, combined here) Look at a given snapshot of a flood in Silver City (present map) for a heavy, long storm with a high starting water level; then run the Flood Explorer for the Silver Metropolis map (future) with the same conditions (rain heavy, storm long, water level high) and compare using the graphs. Then place 10 levees on the future map to minimize the impacts of flooding for as many people as possible, with Amount of Rain extreme, Storm Duration long and Starting Water Level medium, run the model, and say whether the levees were effective for the most people.",
    askSources: [
      { ref: `${PAGES}:2031 (Text 161072)`, quote: "It shows a flood in Silver City for a heavy, long rainstorm with a high starting water level." },
      { ref: `${PAGES}:2031 (Text 161072)`, quote: "Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high." },
      { ref: `${PAGES}:2099 (Text 161075)`, quote: "Add 10 levees to minimize the impacts of flooding for as many people as possible. Set the Amount of Rain to extreme, the Storm Duration to long, and the Starting Water level to medium." }
    ],
    targets: ["levees"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy", "extreme"], source: `${PAGES}:2031 (heavy); ${PAGES}:2099 (extreme)` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:2031; ${PAGES}:2099` },
      { setting: "starting-water-level", values: ["medium", "high"], source: `${PAGES}:2031 (high); ${PAGES}:2099 (medium)` },
      { setting: "levees", values: [], leveeCount: 10, source: `${PAGES}:2099` }
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy", "extreme"],
      "storm-length": ["short", "medium", "long", "very long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past", "present", "future"]
    },
    leveesAvailable: true,
    leveesMax: 10,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "The page asks the student to place 10 levees in one scenario; levees are listed as the target because placing them is the page's investigation. The number 10 is recorded in prescribed as a count; a run records levee positions, so the count compares with the number of positions at Start (plus any placed mid-run)." },
      { kind: "note", field: "prescribed", text: `Plan 020 unit PA3 (the owner, 2026-12-08: "Also agree on the combines and keep separates"): a5p4 ("Future problems") is combined into this page. The prescribed values are the union of the two pages' instruction runs: a5p4's heavy, long, high on the future map (PAGES.md:2031) and a5p5's extreme, long, medium with 10 levees (PAGES.md:2099). a5p4's own row is kept as the retired page's facts.` },
      { kind: "note", field: "comparesWith", text: "Plan 020 unit PA3: a5p4's comparison was with a given snapshot of Silver City now (D7); on the combined page the Present button (PA2's timePeriodButtons=true, now on this URL) lets the student run the present map instead, so the combined page compares runs. The snapshot is still in a5p4's text, outside the record." },
      { kind: "note", field: "offered", text: `Plan 020 unit PA3 (with PA2's fix 3, the owner: "Add a Present for 3."): pages.json adds timePeriodButtons=true to this page's URL, as PA2 did on a5p4, so the Past / Present / Future buttons show on the Maps tab; the page opens on the future map (preset=future). This page's rainStrength and permeabilityValues are URL values and stay in force on every map, as measured on a5p4 (docs/completion/020-PA2.md). The URL's maxLevees 10 is in force on every map, as a5p4's maxLevees 0 was (PA2's measurement); where the simulation lets a levee be placed on the past and present maps was not measured by PA3. Was: time period fixed to future by the preset.` },
      { kind: "note", field: "offered", text: "Measured (docs/completion/011-F6.md, 6(a)): pages.json has no veryLongStorm; in the running simulation config.veryLongStorm was true (the upstream default, INV:85) and the storm menu offered Very Long (4 days)." },
      { kind: "note", field: "offered", text: "Measured (docs/completion/011-F6.md, 6(a)): this page's rainStrength=[0.0025,0.005,0.0125,0.01] applies on our page (config.rainStrength had these values; PAGES.md:2119's `&?rainStrength=...` is not what our page loads). So heavy (0.0125) raises the river more than extreme (0.01). Rain amount is still ordered by name (D1; the owner's ruling, 011-F1.md review item 5)." }
    ]
  }
];
var FLOOD_TIME_COURSE_NOT_IN_RECORD = {
  inRecord: false,
  reason: "The record holds a run's set-up at Start and its state at the end (day 14) only; flood logs no flooded area or gauge depth between them, so no peak, day of peak or time course is known (plan 011, finding 4; tier 2, units F6 and F7)."
};
var FLOOD_FACTS_NOT_OBSERVABLE = [
  { what: "time-course", reason: FLOOD_TIME_COURSE_NOT_IN_RECORD.reason },
  {
    what: "gauge-opened-from-the-map",
    reason: "Clicking a gauge marker on the map changes the side tab without logging SidePanelTabChanged (INVENTORY.md, real gap 1), so a gauge opened that way is not in the record."
  },
  {
    what: "display-on-screen-without-an-event",
    reason: "A display counts only when the student's own event opened or moved it. What was on screen without such an event (the tab or map layer showing at load, the graph left open) is not in the record."
  },
  {
    what: "pause-by-scrubbing",
    reason: "A scrub with the time slider pauses the simulation without SimulationStopped (INVENTORY.md, real gap 5); it is recorded as a time-slider move, not as a pause."
  },
  {
    what: "when-a-levee-changed",
    reason: "LeveeAdded and LeveeRemoved carry no simulation time (INVENTORY.md, real gap 4); a levee placed mid-run is known only from the end payload, and a levee removed mid-run is not known from the end payload at all."
  },
  {
    what: "statements-and-thinking",
    reason: "Statement answers are not in these facts (the flood snapshot reads them from their own entries, F4). Nor are the student's words: `thinking` holds only the seqs and version numbers of the versions written (F8)."
  }
];
var FLOOD_TIME_COURSE_FORMAT = {
  sim: "flooding-model",
  areaUnit: "acres",
  // The flood area dataset's own factor (acres per square metre, 1/4047). The
  // run's end outcome (`SimulationEnded.outcome.floodAreaAcres`) uses
  // 0.000247105 instead; the two differ by about 0.004%. The graph draws the
  // dataset's numbers (F6: max difference 0).
  areaFactor: 24709661477637757e-20,
  gaugeUnit: "feet",
  // Feet per metre, the gauge dataset's own factor.
  gaugeFactor: 3.281,
  // Every value is rounded to this many decimal places before it is stored:
  // 0.001 acre is about 4 square metres and 0.001 ft about 0.3 mm, far below
  // whole acres (D6's resolution) and below anything the graph can show, while
  // it bounds each number to at most four characters after the point.
  decimals: 3,
  // D6: a run's area is "flooded" at an hour when it is above this many acres
  // (the threshold unit S3 used). Applied to the stored (rounded) values.
  floodedAboveAcres: 1,
  // The most bytes one entry may take as JSON (the record's own
  // `JSON.stringify(entry)`), for a 14-day run (337 points) with three gauges.
  // Measured on F6's two real runs: see apps/activity/src/evidence/time-course.test.ts.
  maxEntryBytes: 16e3
};
var LAB_READ_POINTS = ["pause", "cut", "moment"];
var LAB_TIME_COURSE_FORMAT = {
  sim: "lab",
  bankSurfaceAtOrAbove: -20,
  riverSurfaceAtOrBelow: -45,
  saturatedDepth: 4,
  farmSurface: "soil",
  pavementSurface: "rock4",
  standingAbove: 3,
  // The most bytes one entry may take as JSON (its fields are a handful of numbers and one template path).
  maxEntryBytes: 1e3
};
var LAB_READ_KEYS = ["ticks", "template", "bankColumns", "saturatedBankColumns", "standingBankColumns", "riverTopY", "farmStanding", "pavementStanding", "bankRainInRiver"];
var PAGES2 = "docs/pedagogy/wildfire-model/PAGES.md";
var PRESETS = "docs/research/pedagogy/12-presets.md";
var SPARK_NOTE = {
  kind: "note",
  field: "offered",
  text: "Measured with a mouse (012-G5b, docs/completion/012-G5b.md section 2): the preset sparks could not be dragged, before Start or after Restart (8 press points per page); a spark the student places can be dragged before Start. Why the preset sparks do not move is not established; the code gives both kinds of marker the same drag handler."
};
var WIND_DEFAULTS = { min: 0, max: 30, step: 1, unit: "mph" };
var MILD_PLAINS_SHRUB = { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" };
var MILD_MOUNTAIN_SHRUB = { terrain: "Mountains", vegetation: "Shrub", drought: "Mild Drought" };
var CALM = { speed: 0, direction: 0, mph: 0 };
var NO_DROUGHT_SHRUB_3 = [
  { terrain: "Mountains", vegetation: "Shrub", drought: "No Drought" },
  { terrain: "Foothills", vegetation: "Shrub", drought: "No Drought" },
  { terrain: "Plains", vegetation: "Shrub", drought: "No Drought" }
];
var DROUGHT_0_2 = ["No Drought", "Mild Drought", "Medium Drought"];
var ALL_TERRAINS = ["Mountains", "Foothills", "Plains"];
var VEG_G_S_F = ["Grass", "Shrub", "Forest"];
var VEG_ALL = ["Grass", "Shrub", "Forest", "Forest With Suppression"];
var SETUP_TERRAINS = ["Plains", "Foothills", "Mountains"];
var WILDFIRE_PAGE_TABLE = [
  {
    id: "a2p3",
    title: "Not all wildfires behave the same way",
    preset: "plainsTwoZone",
    asks: "Compare how drought level affects wildfire spread: set up two zones to match two photos (Photo 1 dry hills, Photo 2 green hills), place one spark in each zone, start the model, and compare the spread in the two zones.",
    askSources: [
      { ref: `${PAGES2}:497 (Text 175359)`, quote: "Your first investigation with Wildfire Explorer will compare how drought level, like in the photos above, may affect wildfire spread." },
      { ref: `${PAGES2}:505 (Text 174906)`, quote: "Adjust the terrain type, vegetation type, and drought index to match Photo 1." },
      { ref: `${PAGES2}:505 (Text 174906)`, quote: "Adjust the terrain type, vegetation type, and drought index to match Photo 2." },
      { ref: `${PAGES2}:505 (Text 174906)`, quote: "Place one Spark in each zone." }
    ],
    targets: ["drought"],
    extraTargets: [],
    targetValues: { drought: DROUGHT_0_2 },
    prescribed: [
      { variable: "spark-position", zone: "each", values: [], scope: "instructions", note: "one spark in each zone; no position is named", source: `${PAGES2}:505` }
    ],
    leaveAlone: [],
    start: { zones: [MILD_PLAINS_SHRUB, MILD_PLAINS_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: true,
      terrain: SETUP_TERRAINS,
      vegetation: VEG_G_S_F,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "targets", text: "The page tells the student to adjust terrain type, vegetation type and drought index in each zone to match two photos, and says the investigation compares drought level. Drought is the target here, as in apps/activity/src/engine/facts/pages.ts (a2p3: target drought). The page's wording would also allow terrain and vegetation to differ between the zones; they are not listed as targets because the page names drought as what is compared." },
      { kind: "unknown", field: "prescribed", text: "The values to match the photos are not in the page text: the photos are images (PAGES.md:493, 520 are empty in the mined text). The page's words say Photo 1 shows mostly hills with dry vegetation and Photo 2 mostly hills with green vegetation (PAGES.md:509). Terrain, vegetation and drought values are therefore not recorded as prescribed. Note that the page's start state is Plains (preset plainsTwoZone) while the photos are described as hills (Foothills is shown on screen as Hills, PRESETS:458-462)." },
      { kind: "note", field: "offered", text: `Severe drought is off (severeDroughtAvailable=false), so the slider stops at Medium Drought; terrain is editable (two zones, no fixed elevation) and Forest With Suppression is off (${PRESETS}:300-303). Values agree with the existing facts table (a2p3 targetValues: No, Mild, Medium Drought).` }
    ]
  },
  {
    id: "a2p4",
    title: "Red Flag Warning",
    preset: "plainsTwoZone",
    asks: "Investigate how the speed and the direction of wind affect wildfire spread: leave the zones as they are, set the wind speed with the slider and the wind direction with the compass arrow, place sparks, and run; then set the wind speed to 20 mph with a spark in the same area as a given 0 mph snapshot and compare the acres burned.",
    askSources: [
      { ref: `${PAGES2}:568 (Text 176057)`, quote: "Use the Wildfire Explorer to investigate how the speed and the direction of wind can affect wildfire spread." },
      { ref: `${PAGES2}:574 (Text 174423)`, quote: "Leave the zones as they are and click Next." },
      { ref: `${PAGES2}:574 (Text 174423)`, quote: "Use the slider to change the wind speed." },
      { ref: `${PAGES2}:574 (Text 174423)`, quote: "Rotate the arrow in the compass to set the wind direction." },
      { ref: `${PAGES2}:616 (Image Question 370876)`, quote: "Go back to the model and set the wind speed to 20 mph and place a spark in the same area as the snapshot to the left." }
    ],
    targets: ["wind-speed", "wind-direction"],
    extraTargets: [],
    targetValues: {},
    prescribed: [
      { variable: "wind-speed", values: [20], scope: "question", note: "one image question; the page's instructions name no wind value", source: `${PAGES2}:616` }
    ],
    leaveAlone: ["zones"],
    start: { zones: [MILD_PLAINS_SHRUB, MILD_PLAINS_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: true,
      terrain: SETUP_TERRAINS,
      vegetation: VEG_G_S_F,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["runs", "given-picture"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "prescribed", text: "The 20 mph is stated in one image question, not in the page's instructions, which only say to use the slider. It is recorded as a question-level value (scope question), as the flood table treated its a2p1 question. The page's multiple-choice items also name 0, 10, 20 and 30 mph (PAGES.md:646-658); those are options in a question, not settings the page tells the student to make." },
      { kind: "note", field: "comparesWith", text: "The page compares the student's run with a given snapshot of a 0 mph fire (PAGES.md:608, Text 174907). That picture is outside the record; no number from it is typed into this table. The lesson store also describes the comparison as trial to trial with one reference image supplied." },
      { kind: "note", field: "targets", text: "The page names speed and direction together ('the speed and the direction of wind'). Its two guided questions are about speed (acres burned at 0 against 20 mph) and direction (which way the fire spreads). Both are listed as targets." },
      { kind: "note", field: "offered", text: `Wind is the one variable a run records as a single value for the whole map; zones are not compared on it (${PRESETS}:538-541). Terrain is editable and Forest With Suppression is off.` }
    ]
  },
  {
    id: "a2p5",
    title: "The lay of the land",
    preset: "mountainTwoZoneFixedTerrain",
    asks: "Compare how the starting location of a fire affects wildfire spread on mountain terrain: place a spark at the bottom of a mountain in Zone 1 and a spark at the top of a mountain in Zone 2, start the model and observe the spread.",
    askSources: [
      { ref: `${PAGES2}:684 (Text 176059)`, quote: "Use the Wildfire Explorer to compare how the starting location of a fire affects wildfire spread in mountain terrains." },
      { ref: `${PAGES2}:690 (Text 174424)`, quote: "In Zone 1, place a spark at the bottom of a mountain." },
      { ref: `${PAGES2}:690 (Text 174424)`, quote: "In Zone 2, place a spark at the top of a mountain." }
    ],
    targets: ["spark-position"],
    extraTargets: [],
    targetValues: { "spark-position": ["bottom", "top"] },
    prescribed: [
      { variable: "spark-position", zone: 1, values: ["bottom"], scope: "instructions", source: `${PAGES2}:690` },
      { variable: "spark-position", zone: 2, values: ["top"], scope: "instructions", source: `${PAGES2}:690` }
    ],
    leaveAlone: [],
    start: { zones: [MILD_MOUNTAIN_SHRUB, MILD_MOUNTAIN_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ["Mountains"],
      vegetation: ["Shrub", "Forest"],
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "targets", text: "Agrees with apps/activity/src/engine/facts/pages.ts (a2p5: target spark-position, values bottom and top, two Mountains/Shrub/Mild Drought zones, wind 0 from 0 degrees)." },
      { kind: "note", field: "prescribed", text: "'Bottom' and 'top' are the page's words. A run does not record them: the reporting layer classifies each spark as top, bottom, neither or unknown from its position on the land (engine/facts/setup.ts sparkPosition), so a spark the student places 'at the bottom' may be classified otherwise. Nothing here decides that." },
      { kind: "note", field: "offered", text: `Terrain is locked (a fixed elevation map is set) and Forest With Suppression is off, so a Mountains zone offers Shrub and Forest; Grass is not offered on Mountains (${PRESETS}:304,167).` }
    ]
  },
  {
    id: "a3p2",
    title: "Natural Vegetation",
    preset: "threeGreenZonePlains",
    asks: "Investigate how vegetation affects wildfire spread in a three-zone model: set each zone to a different vegetation type (Grass, Forest or Shrub) with all other conditions the same, leave the wind at 0 mph, add one spark to each zone and start the model.",
    askSources: [
      { ref: `${PAGES2}:1008 (Text 175360)`, quote: "Use the Wildfire Explorer to investigate how vegetation can affect wildfire spread!" },
      { ref: `${PAGES2}:1008 (Text 175360)`, quote: "Leaving all other conditions the same, set each zone to a different vegetation type: Grass, Forest or Shrub." },
      { ref: `${PAGES2}:1008 (Text 175360)`, quote: "Leave the wind speed at 0 mph and click OK!" },
      { ref: `${PAGES2}:1008 (Text 175360)`, quote: "Add one Spark to each zone and Start the model!" }
    ],
    targets: ["vegetation"],
    extraTargets: [],
    targetValues: { vegetation: ["Grass", "Shrub", "Forest"] },
    prescribed: [
      { variable: "vegetation", zone: "each", values: ["Grass", "Forest", "Shrub"], scope: "instructions", note: "a different one in each zone; the page does not say which zone gets which", source: `${PAGES2}:1008` },
      { variable: "wind-speed", values: [0], scope: "instructions", note: "the page's preset already starts at 0", source: `${PAGES2}:1008` },
      { variable: "spark-position", zone: "each", values: [], scope: "instructions", note: "one spark in each zone; no position is named", source: `${PAGES2}:1008` }
    ],
    leaveAlone: [],
    start: {
      zones: [
        { terrain: "Plains", vegetation: "Grass", drought: "Mild Drought" },
        { terrain: "Plains", vegetation: "Grass", drought: "Mild Drought" },
        { terrain: "Plains", vegetation: "Grass", drought: "Mild Drought" }
      ],
      wind: CALM,
      presetSparks: 0
    },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ["Plains"],
      vegetation: VEG_G_S_F,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3
    },
    zoneCount: 3,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "offered", text: `Terrain is locked (three zones); all three are Plains. The Forest With Suppression flag is on by default but unreachable, because no zone is Mountains (${PRESETS}:305).` },
      { kind: "note", field: "prescribed", text: "'Leaving all other conditions the same' is recorded only as the instruction it is. It names no variable to hold, so no drought or terrain value is recorded as prescribed; the preset starts all three zones at Plains, Grass, Mild Drought." }
    ]
  },
  {
    id: "a3p3",
    title: "Back to Suppression",
    preset: "mountainTwoZone",
    asks: "Compare the spread of wildfire in a forest with suppression with a forest that might have had small fires in the past: set one zone to Forest with Suppression and the other to regular Forest, add a spark to each zone, start the model and watch the graph.",
    askSources: [
      { ref: `${PAGES2}:1128 (Text 176060)`, quote: "In this investigation, you will compare the spread of wildfire in a forest with suppression to a forest that might have had small fires in the past." },
      { ref: `${PAGES2}:1134 (Text 174909)`, quote: "Set up one zone to Forest with Suppression and the other zone to regular Forest." },
      { ref: `${PAGES2}:1134 (Text 174909)`, quote: "Add a Spark to each zone." }
    ],
    targets: ["vegetation"],
    extraTargets: [],
    targetValues: { vegetation: ["Forest", "Forest With Suppression"] },
    prescribed: [
      { variable: "vegetation", zone: "each", values: ["Forest With Suppression", "Forest"], scope: "instructions", note: "one zone each; the page does not say which zone gets which", source: `${PAGES2}:1134` },
      { variable: "spark-position", zone: "each", values: [], scope: "instructions", note: "one spark in each zone; no position is named", source: `${PAGES2}:1134` }
    ],
    leaveAlone: [],
    start: { zones: [MILD_MOUNTAIN_SHRUB, MILD_MOUNTAIN_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: true,
      terrain: SETUP_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "offered", text: `Terrain is editable on this page. Forest With Suppression is offered only while a zone is Mountains; changing a zone's terrain away from Mountains turns it into Forest (${PRESETS}:177-179). The offered vegetation list is the union over the zones.` }
    ]
  },
  {
    id: "a3p4",
    title: "Fire Intensity",
    preset: "shrubThreeZone",
    asks: "Experiment with different types of fuel to see which burns the most and least intensely: run the model using various settings, pause and zoom in to see the fire intensity, and try to create the highest intensity fire possible.",
    askSources: [
      { ref: `${PAGES2}:1254 (Text 176061)`, quote: "Now is your chance to experiment with different types of fuel to see which type of fuel burns the most and least intensely." },
      { ref: `${PAGES2}:1260 (Text 175074)`, quote: "Run the model using various settings to experiment with Fire Intensity." },
      { ref: `${PAGES2}:1282 (Image Question 369445)`, quote: "Try to create the highest intensity fire that you can!" }
    ],
    targets: [],
    extraTargets: [],
    targetValues: {},
    prescribed: [],
    leaveAlone: [],
    start: { zones: [
      { terrain: "Mountains", vegetation: "Shrub", drought: "Mild Drought" },
      { terrain: "Foothills", vegetation: "Shrub", drought: "Mild Drought" },
      { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" }
    ], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ALL_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3
    },
    zoneCount: 3,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines", "burn-index"],
    towns: [],
    comparesWith: [],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "targets", text: "The page is open: it asks the student to try 'various settings' and to make the most intense fire they can. It names no variable to vary, so targets is empty. The lesson store makes the same point (no single target variable)." },
      { kind: "note", field: "comparesWith", text: "The page names no comparison. Its questions ask about one zone that produced a high intensity fire (PAGES.md:1288)." },
      { kind: "note", field: "inquiry", text: "lesson.json types this page causal and records that earlier files classed it as explanatory or forecasting; the table copies lesson.json." },
      { kind: "note", field: "offered", text: `Terrain is locked (three zones: Mountains, Foothills, Plains). The burn index (Fire Intensity scale) is shown. Forest With Suppression is offered in the Mountains zone only (${PRESETS}:307).` }
    ]
  },
  {
    id: "a3p5",
    title: "Standing through fire",
    preset: "mountainTwoZone",
    asks: "Investigate whether trees can survive after a wildfire by comparing Forest with Forest with Suppression in a two-zone model: set one zone to each, place a spark in each zone, start the model, zoom in and examine the burned areas.",
    askSources: [
      { ref: `${PAGES2}:1326 (Text 176062)`, quote: "Use the Wildfire Explorer to investigate whether trees can survive after a wildfire." },
      { ref: `${PAGES2}:1326 (Text 176062)`, quote: "Compare Forest to Forest with Supression in this 2 zone model!" },
      { ref: `${PAGES2}:1332 (Text 175072)`, quote: "Set one zone to Forest with Suppression. Set the other zone to Forest." },
      { ref: `${PAGES2}:1332 (Text 175072)`, quote: "Place a Spark in each zone and Start the model." }
    ],
    targets: ["vegetation"],
    extraTargets: [],
    targetValues: { vegetation: ["Forest", "Forest With Suppression"] },
    prescribed: [
      { variable: "vegetation", zone: "each", values: ["Forest With Suppression", "Forest"], scope: "instructions", note: "one zone each; the page does not say which zone gets which", source: `${PAGES2}:1332` },
      { variable: "spark-position", zone: "each", values: [], scope: "instructions", note: "one spark in each zone; no position is named", source: `${PAGES2}:1332` }
    ],
    leaveAlone: [],
    start: { zones: [MILD_MOUNTAIN_SHRUB, MILD_MOUNTAIN_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: true,
      terrain: SETUP_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines", "burn-index"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "targets", text: "The page's setup instruction is the same as a3p3's (Forest with Suppression against Forest), so the target is the same; what the page asks about is tree survival, which is an outcome and not a setting. The word 'Supression' is spelled so in the page text and is quoted as it stands." },
      { kind: "note", field: "offered", text: `Terrain is editable, the burn index is shown, and only Forest cells can be drawn as surviving; Forest With Suppression cells never are (${PRESETS}:546).` }
    ]
  },
  {
    id: "a4p1",
    title: "Estimating risk",
    preset: "defaultTwoZoneFixedTerrain",
    asks: "Determine the wildfire risk for three towns without changing the model setup: observe the starting conditions, run the model, restart it without changing the setup and run it again, and compare the results of the runs.",
    askSources: [
      { ref: `${PAGES2}:1544 (Text 174437)`, quote: "In this activity, you will determine wildfire risks for three towns (Hillsborough, Rolling Rock, and Sunrise) in the Wildfire Explorer model." },
      { ref: `${PAGES2}:1552 (Text 175884)`, quote: "In this investigation, you will NOT change the model setup*." },
      { ref: `${PAGES2}:1552 (Text 175884)`, quote: "Each of the three towns is a similar distance away from the spark." },
      { ref: `${PAGES2}:1604 (Image Question 371808)`, quote: "Restart the model without changing the setup." }
    ],
    targets: [],
    extraTargets: [],
    targetValues: {},
    prescribed: [],
    leaveAlone: ["whole-setup"],
    start: { zones: [
      { terrain: "Foothills", vegetation: "Grass", drought: "Medium Drought" },
      { terrain: "Foothills", vegetation: "Shrub", drought: "Mild Drought" }
    ], wind: { speed: 2, direction: 270.5, mph: 10 }, presetSparks: 2 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ["Foothills"],
      vegetation: VEG_G_S_F,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines", "town-markers"],
    towns: ["Rolling Rock", "Sunrise", "Hillsboro"],
    comparesWith: ["runs"],
    inquiry: "forecasting",
    // Owner ruling 22 of 2026-12-04 ("d) Go with the simulation in both cases, spelling and distances";
    // docs/completion/OWNER-RULINGS-2026-12-04.md row 22): where the page text and the simulation disagree
    // (the two disagreements below), the simulation's version governs: the town is "Hillsboro", and the
    // towns are at the preset's computed distances from the spark, about 14,635 ft (Rolling Rock),
    // 26,452 ft (Sunrise) and 32,733 ft (Hillsboro) (docs/research/pedagogy/12-presets.md:352-354, computed,
    // not measured), not "a similar distance". The `askSources` quotes above and the flags' texts are kept
    // verbatim as sources and as the record of the disagreement; no field of this row states the page's
    // version as the table's own.
    flags: [
      { kind: "note", field: "targets", text: "The page asks the student to change nothing: it repeats an unchanged run and reads the spread of results. targets is empty and the setup is recorded as left alone. The simulation does not enforce this: the student can still open Setup and change the zones and wind (" + PRESETS + ":317-326)." },
      { kind: "disagreement", field: "asks", text: "The page text spells the town 'Hillsborough' (PAGES.md:1550); the simulation's town, and the page's own question options, spell it 'Hillsboro' (PAGES.md:1624; " + PRESETS + ":354). The table uses the simulation's spelling for the towns drawn." },
      { kind: "disagreement", field: "asks", text: "The page says each of the three towns is a similar distance from the spark (PAGES.md:1566). " + PRESETS + ":352-354 computes (not measured in a browser) 14,635 ft to Rolling Rock, 26,452 ft to Sunrise and 32,733 ft to Hillsboro. Both are recorded; nothing here resolves them." },
      { kind: "note", field: "start", text: `The preset is defaultTwoZoneFixedTerrain with sparks [[74500,34420],[74500,34420]] from RUNGS; upstream's own URL table gives preset defaultTwoZone with no sparks, which ${PRESETS}:425-431 reads as stale. The embed URL in PAGES.md:1588 agrees with RUNGS. Zone 1 is Foothills/Grass/Medium Drought and zone 2 Foothills/Shrub/Mild Drought; wind is 10 mph from the west (model 2, 270.5 degrees).` },
      { kind: "note", field: "displays", text: `Nine towns are in the preset's set; only the three whose terrain type matches a zone (Foothills) are drawn: Rolling Rock, Sunrise, Hillsboro. A run's outcome still reports all nine (${PRESETS}:362-365).` },
      { kind: "note", field: "asks", text: "Measured (012-G5b section 4): eight runs of this page as it loads, nothing changed, did not agree. Sunrise was reached in 6 of 8 runs, Rolling Rock in 2, Hillsboro in 0; Zone 2 burned between 7,260 and 49,133 acres. A run's outcome also reports undrawn towns burned: Peaksburg and Evensville in 6 of 8." },
      SPARK_NOTE
    ]
  },
  {
    id: "a4p4",
    title: "Fighting fires",
    preset: "townsThreeZone",
    asks: "Use helitacks and firelines to try to stop, slow or redirect the fire without changing the model setup, running the model several times and trying out the different fire containment features.",
    askSources: [
      { ref: `${PAGES2}:1827 (Text 174440)`, quote: "Two methods to contain wildfires are helitacks and firelines." },
      { ref: `${PAGES2}:1841 (Text 174441)`, quote: "In the Wildfire Explorer below, you will use helitacks and firelines to try to stop, slow, or redirect the fire. Run the model several times, trying out the different fire containment features." },
      { ref: `${PAGES2}:1841 (Text 174441)`, quote: "Don't change the model setup." }
    ],
    targets: [],
    extraTargets: ["fire-line", "helitack"],
    targetValues: {},
    prescribed: [],
    leaveAlone: ["whole-setup"],
    start: { zones: NO_DROUGHT_SHRUB_3, wind: { speed: 4, direction: 100, mph: 20 }, presetSparks: 3 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ALL_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3
    },
    zoneCount: 3,
    tools: { fireLine: true, helitack: true },
    displays: ["graph", "vegetation-key", "zone-lines", "town-markers"],
    towns: ["Skyview", "Rolling Rock", "Evensville"],
    comparesWith: ["runs"],
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "Fire lines and helitack are not frame variables. They are listed as named extras because the page's investigation is to use them. The page's text compares nothing explicitly; it asks the student to run several times trying the different features, so runs are listed as the comparison." },
      { kind: "note", field: "tools", text: `The fire line and the helitack become clickable after Start. One fire line at a time (1,500 to 15,000 ft), then a one-day wait; one helitack drop at a time, then a 240-minute wait (${PRESETS}:328-336). The page's last question is about that limitation (PAGES.md:1929).` },
      { kind: "note", field: "start", text: "The page says not to change the setup; the simulation does not enforce it (" + PRESETS + ":317-326). Wind is 20 mph from 100 degrees (model 4); three sparks at one point in the Foothills zone; all zones No Drought." },
      SPARK_NOTE
    ]
  },
  {
    id: "a4p6",
    title: "The Concord Wildfire",
    preset: "dryTownsThreeZone",
    asks: "Run the model to see which towns the Concord Wildfire will reach, then run it again using firelines and helitacks to find the best way to protect one of the towns, restarting and running as many times as wanted.",
    askSources: [
      { ref: `${PAGES2}:1981 (Text 176063)`, quote: "In the Wildfire Explorer below, the Concord Wildfire has just started at the spark location on the map and wind is blowing to the east." },
      { ref: `${PAGES2}:1987 (Text 174443)`, quote: "Run the model to see which towns the wildfire will reach." },
      { ref: `${PAGES2}:1987 (Text 174443)`, quote: "Run the model again using firelines and helitacks, to find the best way to protect one of the towns." }
    ],
    targets: [],
    extraTargets: ["fire-line", "helitack"],
    targetValues: {},
    prescribed: [],
    leaveAlone: [],
    start: { zones: [
      { terrain: "Mountains", vegetation: "Forest", drought: "Mild Drought" },
      { terrain: "Foothills", vegetation: "Shrub", drought: "Medium Drought" },
      { terrain: "Plains", vegetation: "Shrub", drought: "Medium Drought" }
    ], wind: { speed: 6, direction: 265, mph: 30 }, presetSparks: 3 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ALL_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3
    },
    zoneCount: 3,
    tools: { fireLine: true, helitack: true },
    displays: ["graph", "vegetation-key", "zone-lines", "burn-index", "town-markers"],
    towns: ["Hillsboro", "Peaksburg", "Meadowland"],
    comparesWith: ["runs"],
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "As on a4p4, fire lines and helitack are named extras, not frame variables. The page asks the student to run first without them and then with them to protect one town; the comparison is between those runs." },
      { kind: "disagreement", field: "start", text: PRESETS + ":317-318 says that on rungs 8, 9 and 10 the page tells the student not to change the setup. The page text read here (PAGES.md:1977-2050) has no such instruction on a4p6; its instructions say only to run the model, then run it again with firelines and helitacks. The table records leaveAlone as empty. Both are recorded; nothing here resolves them." },
      { kind: "note", field: "displays", text: "The burn index is shown because the page's URL does not set showBurnIndex and the upstream default is on (" + PRESETS + ":311). Of the nine towns in the preset's set, three are drawn: Hillsboro, Peaksburg, Meadowland." },
      { kind: "note", field: "start", text: "Wind is 30 mph from 265 degrees (model 6), the top of the slider; three sparks at one point in the Mountains zone; zone 1 Mountains/Forest/Mild Drought, zone 2 Foothills/Shrub/Medium Drought, zone 3 Plains/Shrub/Medium Drought." },
      SPARK_NOTE
    ]
  },
  {
    id: "a5p5",
    title: "Future wildfire risk",
    preset: "fiveTownsThreeZone",
    asks: "Explore how wildfires can be contained in severely dry conditions: set all the zones to Severe Drought, place one spark anywhere, run the model once without firelines and helitacks and observe the towns impacted, then run it again using firelines and helitacks to try to save the towns.",
    askSources: [
      { ref: `${PAGES2}:2285 (Text 174448)`, quote: "In this investigation, you will explore how wildfires can be contained in severely dry conditions." },
      { ref: `${PAGES2}:2291 (Text 175998)`, quote: "Set all the zones to the new drought setting: Severe Drought." },
      { ref: `${PAGES2}:2291 (Text 175998)`, quote: "Place one spark anywhere you want." },
      { ref: `${PAGES2}:2291 (Text 175998)`, quote: "Run the model once without firelines and helitacks and observe the towns that are impacted by the fire." },
      { ref: `${PAGES2}:2291 (Text 175998)`, quote: "Run the model again using firelines and helitacks to try to save the towns." }
    ],
    targets: ["drought"],
    extraTargets: ["fire-line", "helitack"],
    targetValues: { drought: ["Severe Drought"] },
    prescribed: [
      { variable: "drought", zone: "all", values: ["Severe Drought"], scope: "instructions", source: `${PAGES2}:2291` },
      { variable: "spark-position", values: [], scope: "instructions", note: "one spark, anywhere", source: `${PAGES2}:2291` }
    ],
    leaveAlone: [],
    start: { zones: NO_DROUGHT_SHRUB_3, wind: { speed: 2, direction: 165, mph: 10 }, presetSparks: 0 },
    offered: {
      drought: ["No Drought", "Mild Drought", "Medium Drought", "Severe Drought"],
      terrainEditable: false,
      terrain: ALL_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3
    },
    zoneCount: 3,
    tools: { fireLine: true, helitack: true },
    displays: ["graph", "vegetation-key", "zone-lines", "burn-index", "town-markers"],
    towns: ["Skyview", "Happy Valley", "Rolling Rock", "Evensville", "River Run"],
    comparesWith: ["runs"],
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "Drought is listed as a target because the page changes it from the preset (No Drought) to Severe Drought in every zone and its investigation is about severe drought; the comparison the page then asks for is between a run without the tools and a run with them. Fire lines and helitack are named extras. The owner may rule drought is a prescribed setting and not a target." },
      { kind: "note", field: "offered", text: `This is the only page that offers Severe Drought: the URL has severeDroughtAvailable with no value, which reads as true (${PRESETS}:67-70). The slider runs No Drought to Severe Drought.` },
      { kind: "note", field: "asks", text: `RUNGS records ruleSet "54" for this page; that rule set does not exist upstream, which removed Hazbot's analysis from this page by curriculum decision (${PRESETS}:419-424). The page's own text says the same: 'Note: There is no Hazbot Analysis in this Investigation.' (PAGES.md:2303).` },
      { kind: "note", field: "start", text: "Wind is 10 mph from 165 degrees (model 2); no preset spark, so the student places up to three; all zones start No Drought. Five of the five towns in the preset's set are drawn." }
    ]
  }
];
var WILDFIRE_SIGN_WORDINGS = {
  // SW-W-002
  "ST-W-002": "To compare two zones fairly, you should change only the drought level and keep the terrain and vegetation the same.",
  // SW-W-003
  "ST-W-003": "Where the spark is put in a zone does not change how the fire spreads.",
  // SW-W-004
  "ST-W-004": "An answer about which zone spread faster has to match the runs actually done, and say why.",
  // SW-W-005
  "ST-W-005": "If you change the terrain and the drought together, you can still tell which one made the difference.",
  // SW-W-009
  "ST-W-009": "When you change only the wind speed, you should keep the spark in the same spot, because moving the spark can change how the fire spreads.",
  // SW-W-010
  "ST-W-010": "Wind helps a fire sometimes and not other times, so no one can say wind makes it spread faster.",
  // SW-W-030
  "ST-W-030": "To compare the forests fairly, you need every setting the same except the forest type.",
  // SW-W-040
  "ST-W-040": "Finding the steepness of a line on the graph doesn't tell you about the fire.",
  // SW-W-041
  "ST-W-041": "Where the firelines and helitacks are put changes which towns the fire reaches.",
  // SW-W-042
  "ST-W-042": "If the model shows a town is saved, a real fire would not burn it either.",
  // SW-W-043
  "ST-W-043": "You can improve your plan by trying different placements and comparing the runs.",
  // SW-W-X001
  "ST-X-001": "You can change several settings at once and still tell which one caused the difference."
};
var FLOOD_SIGN_WORDINGS = {
  // SW-F-002
  "ST-F-002": "Only one spot on the map will flood; the rest of the map stays dry.",
  // SW-F-007
  "ST-F-007": "To see what the rain does, you should change only one setting at a time.",
  // SW-F-018
  "ST-F-018": "You can say how sure you are and then explain why using what the model showed.",
  // SW-F-021
  "ST-F-021": "Where levees are placed matters, because water can go around the end of them.",
  // SW-F-024
  "ST-F-024": "If you can't be completely sure the levees work, it is better to wait than to build them.",
  // SW-F-025
  "ST-F-025": "You can be fairly sure about what the model shows and still not sure about a real flood.",
  // SW-F-029
  "ST-F-029": "With enough levees in the right places, the city can be kept dry, even in extreme rain."
};
var INTRO_STATEMENTS = [
  { id: "ST-FI-001", curriculum: "geo-flood-678", words: "Even in a big storm, most of the land on the map stays dry.", trueInModel: true, reader: { "kind": "peak-below-fraction", "fraction": 0.25, "mapAcres": 15815 }, hold: [{ item: "setting", id: "rain-amount", values: ["heavy"] }] },
  { id: "ST-FI-002", curriculum: "geo-flood-678", words: "In this storm, the water covers only a small part of the map.", trueInModel: true, reader: { "kind": "peak-below-fraction", "fraction": 0.25, "mapAcres": 15815 }, hold: [] },
  { id: "ST-FI-003", curriculum: "geo-flood-678", words: "The flood grows to its biggest size, then gets smaller.", trueInModel: true, reader: { "kind": "past-the-peak" }, hold: [] },
  { id: "ST-FI-004", curriculum: "geo-flood-678", words: "In this storm, the flooded area goes up and then comes back down.", trueInModel: true, reader: { "kind": "past-the-peak" }, hold: [] },
  { id: "ST-FI-005", curriculum: "geo-flood-678", words: "It has to rain for a while before the land starts to flood.", trueInModel: true, reader: { "kind": "floods-after-rain-start", "delayHours": 12 }, hold: [] },
  { id: "ST-WI-002", curriculum: "wildfire-830", words: "At first the fire spreads slowly, and then it spreads faster.", trueInModel: true, reader: { "kind": "speeds-up" }, hold: [] },
  { id: "ST-WI-003", curriculum: "wildfire-830", words: "The fire stops spreading by itself, even though nobody puts it out.", trueInModel: true, reader: { "kind": "burns-out" }, hold: [] },
  { id: "ST-WI-004", curriculum: "wildfire-830", words: "A fire spreads at the same speed from start to finish.", trueInModel: false, reader: { "kind": "speeds-up" }, hold: [] },
  { id: "ST-WI-005", curriculum: "wildfire-830", words: "A fire keeps spreading until all the land in its zone has burned.", trueInModel: false, reader: { "kind": "most-unburned" }, hold: [] },
  { id: "ST-WI-006", curriculum: "wildfire-830", words: "A fire never stops on its own; people have to put it out.", trueInModel: false, reader: { "kind": "burns-out" }, hold: [] }
];
var FLOOD_AFFORDANCES = [
  { "id": "rain-amount", "kind": "setting", "targets": [{ "kind": "anchor", "id": "rain-intensity" }], "pages": ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:rain-intensity\npointAt anchor:rain-intensity\npulse rain-intensity\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "student-event", "event": "RainIntensityUpdated", "dataKey": null } },
  { "id": "storm-length", "kind": "setting", "targets": [{ "kind": "anchor", "id": "rain-duration" }], "pages": ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:rain-duration\npointAt anchor:rain-duration\npulse rain-duration\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "student-event", "event": "StormDurationUpdated", "dataKey": null } },
  { "id": "starting-water-level", "kind": "setting", "targets": [{ "kind": "anchor", "id": "starting-water-level" }], "pages": ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:starting-water-level\npointAt anchor:starting-water-level\npulse starting-water-level\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "student-event", "event": "StartingWaterLevelUpdated", "dataKey": null } },
  { "id": "levees", "kind": "tool", "targets": [{ "kind": "anchor", "id": "levees-button" }], "pages": ["a4p5", "a4p7", "a5p5"], "tour": "lookAt anchor:levees-button\npointAt anchor:levees-button\npulse levees-button\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "student-event", "event": "LeveeAdded", "dataKey": null } },
  { "id": "time-period", "kind": "setting", "targets": [], "pages": [], "tour": null, "use": { "kind": "not-observable" } },
  { "id": "graph", "kind": "display", "targets": [{ "kind": "anchor", "id": "graph-tab" }, { "kind": "graph" }], "pages": ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:graph-tab\npointAt anchor:graph-tab\npulse graph-tab\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "flood-consulted", "consulted": "graph-tab", "which": null } },
  { "id": "gauge1", "kind": "display", "targets": [{ "kind": "anchor", "id": "gauge-1-tab" }, { "kind": "region", "name": "gauge-1" }], "pages": ["a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:gauge-1-tab\npointAt anchor:gauge-1-tab\npulse gauge-1-tab\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "flood-consulted", "consulted": "gauge-tab", "which": "gauge1" } },
  { "id": "gauge2", "kind": "display", "targets": [{ "kind": "anchor", "id": "gauge-2-tab" }, { "kind": "region", "name": "gauge-2" }], "pages": ["a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:gauge-2-tab\npointAt anchor:gauge-2-tab\npulse gauge-2-tab\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "flood-consulted", "consulted": "gauge-tab", "which": "gauge2" } },
  { "id": "gauge3", "kind": "display", "targets": [{ "kind": "anchor", "id": "gauge-3-tab" }, { "kind": "region", "name": "gauge-3" }], "pages": ["a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:gauge-3-tab\npointAt anchor:gauge-3-tab\npulse gauge-3-tab\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "flood-consulted", "consulted": "gauge-tab", "which": "gauge3" } },
  { "id": "maps", "kind": "display", "targets": [{ "kind": "anchor", "id": "maps-tab" }], "pages": ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:maps-tab\npointAt anchor:maps-tab\npulse maps-tab\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "flood-consulted", "consulted": "map-layer", "which": null } },
  { "id": "map", "kind": "display", "targets": [{ "kind": "region", "name": "river-at-gauge-1" }, { "kind": "region", "name": "river-at-gauge-2" }, { "kind": "region", "name": "river-at-gauge-3" }, { "kind": "region", "name": "poi-general-store" }, { "kind": "region", "name": "poi-brookside-university" }, { "kind": "region", "name": "poi-retirement-village" }, { "kind": "region", "name": "poi-bend-elementary" }, { "kind": "region", "name": "poi-grocery-store" }, { "kind": "region", "name": "poi-hospital" }, { "kind": "region", "name": "poi-airport" }, { "kind": "region", "name": "poi-3d-movie-theater" }, { "kind": "region", "name": "poi-silver-high-school" }, { "kind": "region", "name": "poi-riverdale-mall" }, { "kind": "region", "name": "poi-amusement-park" }], "pages": ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt region:river-at-gauge-1:0\npointAt region:river-at-gauge-1:0\nwait 1500ms\nlookAt region:river-at-gauge-2:0\npointAt region:river-at-gauge-2:0\nwait 1500ms\nclearPulse\ngoHome\n", "use": { "kind": "not-observable" } },
  { "id": "time-slider", "kind": "display", "targets": [{ "kind": "anchor", "id": "time-slider" }], "pages": ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"], "tour": "lookAt anchor:time-slider\npointAt anchor:time-slider\npulse time-slider\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "flood-consulted", "consulted": "time-slider", "which": null } }
];
var LAB_AFFORDANCES = [
  { "id": "starting-water-level", "kind": "setting", "targets": [{ "kind": "anchor", "id": "template-pulldown" }], "pages": ["a2p5"], "tour": "lookAt anchor:template-pulldown\npointAt anchor:template-pulldown\npulse template-pulldown\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "student-event", "event": "PulldownChanged", "dataKey": null } },
  { "id": "rain", "kind": "setting", "targets": [{ "kind": "anchor", "id": "rain-slider" }], "pages": ["a2p5", "a3p2"], "tour": "lookAt anchor:rain-slider\npointAt anchor:rain-slider\npulse rain-slider\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "student-event", "event": "SliderChanged", "dataKey": null } },
  { "id": "model-view", "kind": "display", "targets": [{ "kind": "anchor", "id": "model-view" }, { "kind": "region", "name": "river" }, { "kind": "region", "name": "left-bank" }, { "kind": "region", "name": "right-bank" }, { "kind": "region", "name": "farm" }, { "kind": "region", "name": "pavement" }], "pages": ["a2p5", "a3p2"], "tour": "lookAt anchor:model-view\npointAt anchor:model-view\nwait 3s\nclearPulse\ngoHome\n", "use": { "kind": "not-observable" } }
];
var ALL_WILDFIRE = { sim: "wildfire-model", pages: "every" };
var ALL_FLOOD = { sim: "flooding-model", pages: "every" };
var CAUSAL = { sim: "wildfire-model", pages: ["a2p3", "a2p5"] };
var F = {
  actions: "packages/contracts/src/actions.ts",
  engineContracts: "packages/contracts/src/engine.ts",
  targets: "apps/activity/src/engine/ladder/targets.ts",
  assist: "apps/activity/src/engine/ladder/assist.ts",
  causal: "apps/activity/src/engine/policy/causal.ts",
  words: "apps/activity/src/engine/policy/words.ts",
  pages: "apps/activity/src/engine/state/pages.ts",
  engine: "apps/activity/src/engine/index.ts",
  propose: "apps/activity/src/engine/external/propose.ts",
  statement: "apps/activity/src/features/statement.ts",
  statementFamily: "apps/activity/src/features/statement-family.ts",
  floodStatement: "apps/activity/src/features/flood-statement.ts",
  tour: "apps/activity/src/features/tour.ts",
  script: "apps/activity/src/features/script.ts",
  opening: "apps/activity/src/features/opening.ts",
  openingContracts: "packages/contracts/src/opening.ts",
  pageChange: "apps/activity/src/features/page-change.ts",
  family: "apps/activity/src/features/family.ts",
  signPick: "apps/activity/src/evidence/sign-pick.ts",
  surfaceActions: "apps/activity/src/features/actions.ts",
  wildfireScripts: "apps/activity/src/sims/wildfire-model/scripts.ts",
  floodScripts: "apps/activity/src/sims/flooding-model/scripts.ts",
  cbioScripts: "apps/activity/src/sims/connected-bio-spaces/scripts.ts",
  affordanceTour: "apps/activity/src/features/affordance-tour.ts",
  affordances: "packages/contracts/src/claims/claim-affordances.ts",
  pick: "apps/activity/src/claims/pick.ts"
};
var NO_STAMP_OUTSIDE_EPISODE = "No stamp of its own: outside a ladder episode the student's act that follows is stamped by the record's assist hook as if no support was given (`unaided`, or `unaided-after-support` when the target needed support before; engine/ladder/assist.ts). A Hazbot-opened graph is `revealed`.";
var RULE_ONLY = /* @__PURE__ */ __name((rows) => ({
  offered: false,
  why: `Fired by the engine's own rule (${rows}); a chooser cannot pick a rule. The same help is offered as the ladder-target move it starts, which an external proposal can start.`
}), "RULE_ONLY");
var POINTABLE = [
  // wildfire
  "drought",
  "vegetation",
  "terrain",
  "wind-speed",
  "wind-direction",
  "spark-position",
  "fireline-button",
  "helitack-button",
  "graph",
  "map",
  // flood
  "rain-amount",
  "storm-length",
  "starting-water-level",
  "levees",
  "time-slider",
  "gauge1",
  "gauge2",
  "gauge3",
  "maps"
];
var POINTABLE_BASIS = "Wildfire: terrain-button (Setup: drought, vegetation, terrain), terrain-wind (wind speed and direction), spark-button, fireline-button, helitack-button (ANCHOR_IDS), right-panel-tab (graph), region targets zone and burned (the map). Flood: rain-intensity (rain-amount), rain-duration (storm-length), starting-water-level, levees-button, time-slider (FLOOD_BAR_ANCHORS), graph-tab, gauge-1/2/3-tab, maps-tab (FLOOD_ANCHORS), regions (the map). The pairing of an anchor with a G3 id was G9's reading; since unit G14 the exact table is claim-affordances.ts (each affordance's `targets`), and a pick's pointing is checked against it (apps/activity/src/claims/pick.ts). This list still decides which claims the move is offered for.";
var FT_FILES = {
  triads: "packages/contracts/src/statements/triads.ts",
  situations: "apps/activity/src/engine/external/flood-situations.ts"
};
var POSE_TRIAD_ROW = {
  id: "pose:triad",
  kind: "statement-posing",
  who: "sibling",
  what: "A family dispute: one sibling per sign enters and holds up a triad's signs in one showSigns (stagger); the student picks one, the card opens for that statement and the other signs come down; with no pick, the signs come down at the next Start.",
  tier: "edit",
  actions: ["familyEnter", "showSigns", "lowerSigns"],
  rung: 6,
  channels: ["rule", "debug-handle"],
  trigger: "Behind triads=1 with family=. Flood (statements=1, with situations=1 for the rule): the situations table's R-triad, in place of an R-card whose claim is a triad's target when the student was at P2 or P3 for it, and at the route steps (an effect attested, then a triad holding one of its conditions; two factor claims attested, then TR-F-03, then TR-F-16); a card under the budget (one card, the quiet interval, never during a run). Wildfire (engine=causal): in place of the statement row's posing when the statement it chose is a triad's target (engine/policy/causal.ts decideTriad). Each triad once per student. The debug handle window.__hazbot.triads.pose(id) too. Refused (a closed reason) for an unknown or retired triad, a family with fewer siblings than the triad has signs (the owner: triads do not degrade to fewer signs; the card is used instead), a target the page may not pose (a rival opens on this page through the triad only), or an open run.",
  switches: ["family"],
  writes: ["action-dispatched", "sign-pick", "support", "statement"],
  assistance: "prompted-content",
  assistanceNote: `A rule's showing writes the ask rung's support first (presenter sibling, target the triad's target; flood decisionKey "R-triad:<triggerSeq>:<triad>", wildfire the statement row's key) and the pick appends the posing of the picked statement naming it; a debug-handle pick writes the support then (decisionKey "<triad id>:<showSigns seq>"). Answers on the card are prompted-content.`,
  words: "approved-table",
  where: [ALL_WILDFIRE, ALL_FLOOD],
  aimsAt: ["stated", "predicted"],
  aimsAtNone: null,
  scope: "statement",
  reaches: [],
  reachesBasis: "Matched by the triad's target statement id. Each sign shows the statement table's words or its approved sign wording.",
  menu: { offered: true },
  limits: [
    "Never fewer signs than the triad has: with a smaller family the claim is posed on the interface's card.",
    "On a menu only for a claim that is an unretired triad's target; the rule channel only with situations=1 on flood (D10).",
    "Siblings never ask and never speak: the card asks (answer e1)."
  ],
  code: [
    { file: F.statementFamily, symbol: "createTriadPoser" },
    { file: FT_FILES.triads, symbol: "FLOOD_TRIADS" },
    { file: FT_FILES.situations, symbol: "FLOOD_TRIAD_ROW" },
    { file: F.causal, symbol: "decideTriad" }
  ]
};
var MOVES = [
  // ---- Offered by G10 ----------------------------------------------------------------
  {
    id: "ladder:thinking-box",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on the thinking box: Hazbot glances at it (rung 1) or goes to it and points (rung 2); the page asks (6) or tells (7) in its card.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Policy rows 1 (predict), 5 (return to the claim) and 7 (affirm) start it on a2p3 and a2p5; an external intent proposal names target thinking-box (engine.startIntent). Refused by the ladder's budget, quiet interval, run in progress above rung 2, an open episode.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched", "uptake"],
    assistance: "cued",
    assistanceNote: "The evidence that follows carries the highest rung reached: cued (1-2), prompted-content (6), told (7) (LADDER_RUNGS records).",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["predicted"],
    aimsAtNone: null,
    scope: "any-claim",
    reaches: [],
    reachesBasis: "The thinking box is not a G3 item; a framed version whose variable is one of the claim's causes is evidence under predicted (G6).",
    menu: { offered: true },
    limits: [
      "Wordless rungs need the page's thinking-box place (LadderPorts.places); without one only rungs 6-7 exist.",
      "A proposal's words (rungs 6-7) are checked by engine/external/rules.ts; the menu carries none.",
      "Flood has no thinking box and no engine."
    ],
    code: [
      { file: F.targets, symbol: "LADDER_TARGETS" },
      { file: F.engine, symbol: "createEngine" }
    ]
  },
  {
    id: "ladder:setup-button",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on the Setup button: glance (1), go and point (2), pulse (3). No reveal: opening Setup would press a simulation control.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Policy rows 2 (nameGap, notice), 3 (compare, reason) and 6 (notice) on a2p3 and a2p5; an external intent proposal naming setup-button.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched", "uptake"],
    assistance: "cued",
    assistanceNote: "cued (1-3), prompted-content (6), told (7).",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["drought", "vegetation", "terrain", "wind-speed", "wind-direction"],
    reachesBasis: `Setup (anchor terrain-button) holds each zone's drought, vegetation and terrain; its second step (terrain-wind) holds the wind (tour-a2p4.hazbot: "Setup, the way to the wind").`,
    menu: { offered: true },
    limits: ["Points at Setup only; the wind is a second step inside it that Hazbot cannot open."],
    code: [{ file: F.targets, symbol: "LADDER_TARGETS" }]
  },
  {
    id: "ladder:graph-tab",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on the graph tab: glance (1), point (2), pulse (3), open the graph and show all its hours (4), light the zone's line and point at its steepest stretch (5), the page asks about the lines (6).",
    tier: "annotate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse", "openGraph", "setGraphRange", "highlightGraph"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Policy row 4 (a fair test with a fire big enough, graph never opened by the student) on a2p3 and a2p5; an external intent proposal naming graph-tab.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched", "student-event", "uptake"],
    assistance: "cued",
    assistanceNote: "cued (1-3), revealed (4-5), prompted-content (6). A graph Hazbot opened is stamped revealed and is NOT the student's consulted piece (G6 counts only the student's own ChartTabShown).",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["graph"],
    reachesBasis: "The tab is right-panel-tab, which opens the graph panel (LADDER_TARGETS graph-tab).",
    menu: { offered: true },
    limits: ["Rung 5 needs a series (the zone's line)."],
    code: [{ file: F.targets, symbol: "LADDER_TARGETS" }]
  },
  {
    id: "ladder:graph-line",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on one zone's line in the graph: glance, point, light the line, open the graph, point at the steepest stretch. Never observed as noticed.",
    tier: "annotate",
    actions: ["lookAt", "moveTo", "pointAt", "highlightGraph", "openGraph"],
    rung: 1,
    channels: ["proposal"],
    trigger: "No policy row names it today; an external intent proposal naming graph-line with a series.",
    switches: ["engine=causal", "model=recorded"],
    writes: ["support", "action-dispatched"],
    assistance: "cued",
    assistanceNote: "Not observable: the episode ends on a time-out or when the student moves on, never as uptake; nothing the student does is stamped by it.",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["graph"],
    reachesBasis: "Targets a line of the graph (LADDER_TARGETS graph-line).",
    menu: { offered: true },
    limits: ["Every rung needs a series.", "Nothing inside the graph is logged, so G6 cannot see a reading of the line."],
    code: [{ file: F.targets, symbol: "LADDER_TARGETS" }]
  },
  {
    id: "ladder:burned-region",
    kind: "ladder-target",
    who: "hazbot",
    what: "A ladder episode on the largest burned region of the map: glance, point, outline it, frame it in the camera.",
    tier: "annotate",
    actions: ["lookAt", "moveTo", "pointAt", "highlight", "view"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Policy rows 2 and 6 use it for affirm and holdBack (rungs 7 and 0); row 8 asks for more evidence at rung 6; an external intent proposal naming burned-region.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched"],
    assistance: "cued",
    assistanceNote: "Not observable (no pointer or camera event over the map); nothing the student does is stamped by it.",
    words: "engine-sentences",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["map"],
    reachesBasis: "The burned region is drawn on the map (region `burned`).",
    menu: { offered: true },
    limits: ["G6 never derives a consulted piece for the map: it is on screen with no event."],
    code: [{ file: F.targets, symbol: "LADDER_TARGETS" }]
  },
  {
    id: "attend:hazbot",
    kind: "action",
    who: "hazbot",
    what: "Hazbot attends to a control, display or region outside any ladder episode: lookAt, moveTo or stepTo, pointAt, pulse (and clearPulse, goHome).",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "stepTo", "pointAt", "pulse", "clearPulse", "goHome"],
    rung: null,
    channels: ["script", "proposal"],
    trigger: "A script's lines (`?script=`), or an external proposal's `actions` (wildfire, engine=causal and model=recorded; source model: indicate is permitted, DEFAULT_PERMISSIONS). Refused by the dispatcher when the target is not on screen.",
    switches: [],
    writes: ["action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE, ALL_FLOOD],
    aimsAt: ["produced", "consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: POINTABLE,
    reachesBasis: POINTABLE_BASIS,
    menu: { offered: true },
    limits: [
      "A script is chosen by the page URL at load (`?script=`); a proposal needs wildfire with engine=causal and model=recorded:<name>, or (plan 014) a flood page with claims=1 and model=recorded:<name> (the flood chooser: a recorded file's picks only, at its triggers; no rule).",
      "Flood has no predicates: a flood script may not wait on the simulation."
    ],
    code: [
      { file: F.actions, symbol: "ACTION_SPECS" },
      { file: F.actions, symbol: "DEFAULT_PERMISSIONS" },
      { file: F.script, symbol: "mountScript" },
      { file: F.propose, symbol: "createExternal" }
    ]
  },
  {
    id: "attend:sibling",
    kind: "family",
    who: "sibling",
    what: "A sibling enters and looks or points at a control, display or region (familyEnter, siblingLookAt, siblingPointAt, siblingReact, familyLeave).",
    tier: "indicate",
    actions: ["familyEnter", "siblingLookAt", "siblingPointAt", "siblingReact", "familyLeave"],
    rung: null,
    channels: ["script", "proposal"],
    trigger: "A script's lines or an external proposal's actions, only on a page loaded with `family=`; refused (\"this page has no family\") otherwise.",
    switches: ["family"],
    writes: ["action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE, ALL_FLOOD],
    aimsAt: ["produced", "consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: POINTABLE,
    reachesBasis: POINTABLE_BASIS,
    menu: { offered: true },
    limits: ["The family never blocks, operates or changes the simulation (no family action is gate or operate tier)."],
    code: [
      { file: F.actions, symbol: "ACTION_SPECS" },
      { file: F.family, symbol: "mountFamily" }
    ]
  },
  {
    id: "reveal:graph",
    kind: "action",
    who: "hazbot",
    what: "Hazbot opens the graph and shows all its hours, or lights a zone's line in it (openGraph, setGraphRange, highlightGraph), outside a ladder episode.",
    tier: "annotate",
    actions: ["openGraph", "setGraphRange", "highlightGraph", "clearGraphHighlight", "closeGraph"],
    rung: null,
    channels: ["script", "proposal"],
    trigger: "A script's lines or an external proposal's actions (view and annotate are permitted to source model). Wildfire only (graphControl).",
    switches: [],
    writes: ["action-dispatched", "student-event"],
    assistance: "revealed",
    assistanceNote: "The ChartTabShown it causes is Hazbot's, stamped revealed (assist.ts, amendment 38); it is not the student's consulted piece.",
    words: "none",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "items",
    reaches: ["graph"],
    reachesBasis: "openGraph and highlightGraph act on the simulation's own graph (CAPABILITY_NEEDS graphControl).",
    menu: { offered: true },
    limits: ["Flood has no graphControl capability: refused there."],
    code: [
      { file: F.actions, symbol: "ACTION_SPECS" },
      { file: F.surfaceActions, symbol: "CAPABILITY_NEEDS" }
    ]
  },
  // Plan 012, unit G14: the affordance tour (was MOVES_NOT_BUILT "affordance-tour").
  {
    id: "tour:affordance",
    kind: "tour",
    who: "hazbot",
    what: "A short wordless Hazbot tour of one affordance (a setting, tool or display a G3 reveal condition names): look at it, point at it, pulse it where it is a control, then clear the pulse and go home. One tour per affordance (claim-affordances.ts); the menu's `about` lists the affordances whose tour it offers.",
    tier: "indicate",
    actions: ["lookAt", "pointAt", "pulse", "clearPulse", "goHome"],
    rung: null,
    channels: ["script", "proposal"],
    trigger: "Chosen at page load with `?affordance=<id>` (features/affordance-tour.ts: played once the page is ready, as a page tour is, and stopped by the student's first act), or carried as an external proposal's actions with a pick (wildfire, engine=causal and model=recorded); a pick's pointing must be at the targets of an affordance the item offers (claims/pick.ts). Never by a rule.",
    switches: [],
    writes: ["action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE, ALL_FLOOD],
    aimsAt: ["produced", "consulted"],
    aimsAtNone: null,
    scope: "items",
    // The affordances with a tour, both simulations, each once (pinned against claim-affordances.ts by
    // apps/activity/src/claims/affordances.test.ts; written out so this table imports no value).
    reaches: ["drought", "vegetation", "terrain", "wind-speed", "wind-direction", "spark-position", "fireline-button", "helitack-button", "graph", "map", "town-markers", "rain-amount", "storm-length", "starting-water-level", "levees", "gauge1", "gauge2", "gauge3", "maps", "time-slider"],
    reachesBasis: "The affordances with a tour in claim-affordances.ts (generated from docs/pedagogy/store/authored/affordances-<sim>.json). Offered for a claim within reach for each affordance its path needs (the derived claim -> affordances table), whose tour exists on this page, and which the record does not show the student has used (apps/activity/src/claims/affordances.ts).",
    menu: { offered: true },
    limits: [
      "Offered only when the menu is given the affordance use facts (claims/menu.ts MenuOptions.affordanceUse); the snapshot's builder gives them.",
      "An affordance whose use the record cannot show (wildfire map, town markers) is offered whenever a claim needs it: the record never shows it used.",
      "Three affordances have no tour (no anchor): wildfire burn-index, flood time-period and map.",
      "On flood a tour is set going at page load, or (plan 014) carried as a recorded proposal's actions with a pick on a flood page with claims=1 and model=recorded:<name> (the flood chooser; no rule)."
    ],
    code: [
      { file: F.affordanceTour, symbol: "mountAffordanceTour" },
      { file: F.affordances, symbol: "WILDFIRE_AFFORDANCES" },
      { file: F.pick, symbol: "checkPick" }
    ]
  },
  {
    id: "pose:card",
    kind: "statement-posing",
    who: "activity",
    what: "The page poses one approved statement on its card; the student answers Agree or Disagree citing a completed run, or Wonder with a prediction.",
    tier: null,
    actions: [],
    rung: 6,
    channels: ["rule", "proposal", "debug-handle"],
    trigger: "The statement row (after a completed run, once per page visit, not during a run, the statement's page and test, not posed before, a knowledge statement only beside a rival already posed, procedure statements only after a wish to test); an external proposal naming the statement as an idea target at rung 6 (decideStatementFor, the same rules); the debug handle.",
    switches: ["engine=causal"],
    writes: ["support", "statement"],
    assistance: "prompted-content",
    assistanceNote: "Answers are stamped prompted-content with the posing's support (features/statement.ts).",
    words: "approved-table",
    where: [CAUSAL],
    aimsAt: ["stated", "predicted"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id (G6 stated reads answers to it; a Wonder is also predicted).",
    menu: { offered: true },
    limits: ["Only on causal pages (a2p3, a2p5): the row's gate (statementGate) and decideStatementFor refuse elsewhere.", "No words but the approved table's."],
    code: [
      { file: F.causal, symbol: "decideStatementFor" },
      { file: F.causal, symbol: "poseableOn" },
      { file: F.statement, symbol: "mountStatement" }
    ]
  },
  {
    id: "pose:sibling-sign",
    kind: "statement-posing",
    who: "sibling",
    what: "A sibling enters and holds up one approved statement on a sign (stagger layout); picking the sign opens the statement card.",
    tier: "edit",
    actions: ["familyEnter", "showSigns"],
    rung: 6,
    channels: ["rule", "proposal", "debug-handle"],
    trigger: "As pose:card, when the page has a family AND the test switch signs=1 (plan 018 FT2): the statement row and idea-target proposals pose through the sibling poser (source rules); nothing is posed during a run.",
    switches: ["engine=causal", "family"],
    writes: ["support", "action-dispatched", "statement", "sign-pick"],
    assistance: "prompted-content",
    assistanceNote: "The posing carries the ask rung's support; answers on the card are prompted-content. A sign pick is stamped by the assist hook (unaided: no ladder target shows it).",
    words: "approved-table",
    where: [CAUSAL],
    aimsAt: ["stated", "predicted"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id. The sign shows the table's words or the approved sign wording (WILDFIRE_SIGN_WORDINGS).",
    menu: { offered: true },
    limits: ['One sign only. Retired as a product path by the owner (plan 018 "Amendment 2026-12-06 (wildfire single signs retired ...)"): with family= alone the card poses; one sign only behind the test switch signs=1 (plan 018 FT2). The family dispute is pose:triad.', "A model never dispatches a sign-word action itself (edit tier is off for source model)."],
    code: [
      { file: F.statementFamily, symbol: "createFamilyPoser" },
      { file: F.statementFamily, symbol: "signRequest" },
      { file: F.signPick, symbol: "recordSignPick" }
    ]
  },
  {
    id: "pose:flood-card",
    kind: "statement-posing",
    who: "activity",
    what: "The statement card on a flood page: poses one approved flood statement of the page; answers as on wildfire.",
    tier: null,
    actions: [],
    rung: null,
    channels: ["proposal", "debug-handle"],
    trigger: "The debug handle (window.__hazbot.statement.pose), or (plan 014) a recorded proposal's pick naming the statement as an intent at rung 6, on a flood page with claims=1 and model=recorded:<name> (the flood chooser, at the file's triggers); flood has no engine and no policy row. Refused (floodPoseProblem) unless the statement is of this page, no run is open, and a run is completed (or the opening switch is on). No rule of ours decides when: the owner's to decide.",
    switches: ["statements=1"],
    writes: ["statement"],
    assistance: "prompted-content",
    assistanceNote: "Answers are stamped prompted-content (the card is T3's); the posing has no support entry (no ladder).",
    words: "approved-table",
    where: [ALL_FLOOD],
    aimsAt: ["stated", "predicted"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id.",
    menu: { offered: true },
    limits: [
      "No script or rule reaches it. A proposal reaches it only through the flood chooser (plan 014: claims=1 and model=recorded:<name>), whose posing writes one support (rung 6, source model) and one uptake, so the answer carries that supportSeq; the debug handle's posing writes no support."
    ],
    code: [
      { file: F.floodStatement, symbol: "mountFloodStatement" },
      { file: F.floodStatement, symbol: "floodPoseProblem" }
    ]
  },
  // Plan 018, unit FT2 (was MOVES_NOT_BUILT "dispute-triad"; FT1's POSE_TRIAD_MOVE): the family dispute.
  POSE_TRIAD_ROW,
  // ---- Never offered by G10 (with the reason) --------------------------------------------
  ...[
    [0, "wait", "Nothing is shown: a watching period (a rung-0 holdBack support is recorded when the engine holds back)."],
    [1, "glance", "Hazbot looks at the target."],
    [2, "indicate", "Hazbot goes to the target and points."],
    [3, "emphasise", "A pulse ring or a highlight on the target."],
    [4, "reveal", "Hazbot brings it into view: opens the graph, frames the region."],
    [5, "focus", "Hazbot lights the zone's line and points at its steepest stretch."],
    [6, "ask", "The page asks a question about a named feature, in its card."],
    [7, "tell", "The page tells, in its card."]
  ].map(
    ([rung, name, what]) => ({
      id: `rung:${rung}`,
      kind: "ladder-rung",
      who: rung === 0 || rung >= 6 ? "activity" : "hazbot",
      what: `Ladder rung ${rung}, "${name}": ${what}`,
      // A rung dispatches what its target realises (the ladder:* moves carry the actions and tiers).
      tier: null,
      actions: [],
      rung,
      channels: ["rule", "proposal"],
      trigger: "Reached by a ladder episode climbing on a target (engine/ladder); an episode starts at a decision's or proposal's start rung (fade from the second episode) and climbs to its ceiling.",
      switches: ["engine=causal"],
      writes: rung === 0 ? ["support"] : ["support", "action-dispatched"],
      assistance: ["unaided", "cued", "cued", "cued", "revealed", "revealed", "prompted-content", "told"][rung],
      assistanceNote: "LADDER_RUNGS `records`: the stamp of evidence that follows when this is the highest rung reached.",
      words: rung >= 6 ? "engine-sentences" : "none",
      where: [ALL_WILDFIRE],
      aimsAt: [],
      aimsAtNone: "A rung is a level of help, not a change of state; the target it is reached on names the change (the ladder:* moves).",
      scope: "none",
      reaches: [],
      reachesBasis: "",
      menu: { offered: false, why: "A rung is reached by an episode on a target; the menu offers the target (ladder:*), whose lowest rung it lists." },
      limits: rung === 7 ? ["Rung 8 (show, operate tier) is on hold by owner decision 4 and absent."] : [],
      code: [{ file: F.engineContracts, symbol: "LADDER_RUNGS" }]
    })
  ),
  {
    id: "policy:row-1",
    kind: "policy-row",
    who: "hazbot",
    what: "Spark placed before the first completed run, thinking box empty: predict, on the thinking box, from rung 1 to 6 (the page asks for a prediction).",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 1: a spark placed, no run in progress or completed, think box empty, never invited before.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched"],
    assistance: "cued",
    assistanceNote: "cued to prompted-content (ceiling 6).",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["predicted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 1"),
    limits: [],
    code: [
      { file: F.causal, symbol: "ROWS" },
      { file: F.words, symbol: "WORDS" }
    ]
  },
  {
    id: "policy:row-2",
    kind: "policy-row",
    who: "activity",
    what: "A run ended at the page's starting state, not a fair test: the page asks what the student was trying to find out; then affirm and hold back, name the gap (Setup, rungs 6-7), or notice Setup (rungs 1-3).",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 2: the latest run atStartingState and fairTest.fair false; once per page and one question per run; 45 s lapse.",
    switches: ["engine=causal"],
    writes: ["elicitation", "support", "action-dispatched"],
    assistance: "prompted-neutral",
    assistanceNote: "The answer to the question is prompted-neutral; what follows Setup's cue is cued, or prompted-content and told at rungs 6-7.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 2"),
    limits: ["The elicitation itself is the engine's only: a proposal's intent is a rung."],
    code: [
      { file: F.causal, symbol: "ROWS" },
      { file: F.words, symbol: "WORDS" }
    ]
  },
  {
    id: "policy:row-3",
    kind: "policy-row",
    who: "activity",
    what: "The zones differ on the page's variable and another: compare (ask, rung 6), then the reason for changing one thing (tell, rung 7) if the question times out.",
    tier: null,
    actions: [],
    rung: 6,
    channels: ["rule"],
    trigger: "ROWS row 3: fairTest.targetVaried and alsoVaried non-empty; at most twice on the page (ROW_3_MAX_FIRINGS).",
    switches: ["engine=causal"],
    writes: ["support"],
    assistance: "prompted-content",
    assistanceNote: "prompted-content, told at rung 7.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 3"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }]
  },
  {
    id: "policy:row-4",
    kind: "policy-row",
    who: "hazbot",
    what: "A fair test with a fire big enough to show, graph never opened by the student: notice the graph tab, rungs 1 to 6 in one episode.",
    tier: "annotate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse", "openGraph", "setGraphRange", "highlightGraph"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 4: fairTest.fair, some zone burned at least GRAPH_WORTH_SHOWING_ACRES, view.graph.firstByStudentSeq null.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched", "student-event"],
    assistance: "cued",
    assistanceNote: "cued (1-3), revealed (4-5), prompted-content (6).",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 4"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }]
  },
  {
    id: "policy:row-5",
    kind: "policy-row",
    who: "hazbot",
    what: "A fair test and the claim not returned to since: notice the thinking box (rungs 1 to 6).",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 5: fairTest.fair, a claim in the box, the run since its save bears on it.",
    switches: ["engine=causal"],
    writes: ["support", "action-dispatched"],
    assistance: "cued",
    assistanceNote: "cued to prompted-content.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["predicted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 5"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }]
  },
  {
    id: "policy:row-6",
    kind: "policy-row",
    who: "activity",
    what: "A third run in a row with the same setup: the page asks why; same-again is affirmed, not-sure notices Setup, anything else holds back.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: 1,
    channels: ["rule"],
    trigger: "ROWS row 6: identicalInARow at least 3; once per page.",
    switches: ["engine=causal"],
    writes: ["elicitation", "support", "action-dispatched"],
    assistance: "prompted-neutral",
    assistanceNote: "The answer is prompted-neutral; Setup's cue is cued; the affirmation told.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 6"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }]
  },
  {
    id: "policy:row-7",
    kind: "policy-row",
    who: "activity",
    what: "A fair test, the graph seen after it, the think box written after it: affirm (tell, rung 7), then hold back for the page.",
    tier: null,
    actions: [],
    rung: 7,
    channels: ["rule"],
    trigger: "ROWS row 7: fairTest.fair, graphAfter.seen, a claim version after the run; once per fair run; its holdBack silences the page (pageHeld).",
    switches: ["engine=causal"],
    writes: ["support"],
    assistance: "told",
    assistanceNote: "told.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: [],
    aimsAtNone: "An affirmation names what was done; it aims at no new evidence.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 7"),
    limits: ["After it the page holds back: the statement row poses nothing more there."],
    code: [{ file: F.causal, symbol: "ROWS" }]
  },
  {
    id: "policy:row-8",
    kind: "policy-row",
    who: "activity",
    what: "A fair test in which no zone burned 6,000 acres: the page asks for more evidence (rung 6) on the burned region.",
    tier: null,
    actions: [],
    rung: 6,
    channels: ["rule"],
    trigger: "ROWS row 8: fairTest.fair, no zone at GRAPH_WORTH_SHOWING_ACRES; once per page.",
    switches: ["engine=causal"],
    writes: ["support"],
    assistance: "prompted-content",
    assistanceNote: "prompted-content.",
    words: "engine-sentences",
    where: [CAUSAL],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: RULE_ONLY("policy row 8"),
    limits: [],
    code: [{ file: F.causal, symbol: "ROWS" }]
  },
  {
    id: "policy:statement-row",
    kind: "policy-row",
    who: "activity",
    what: "The statement row: pose one approved statement whose test is possible here, after a completed run, once per page visit (rival or compare, ask rung, ceiling 6).",
    tier: null,
    actions: [],
    rung: 6,
    channels: ["rule"],
    trigger: "STATEMENT_ROW via decideStatement: the page-level gate, then the row's own ranking of the poseable statements (beside a posed rival, paired, raised by a shown-by item, lowest id).",
    switches: ["engine=causal"],
    writes: ["support", "statement"],
    assistance: "prompted-content",
    assistanceNote: "prompted-content.",
    words: "approved-table",
    where: [CAUSAL],
    aimsAt: ["stated", "predicted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "The row chooses by its own ranking; a chooser poses a statement by id through pose:card or pose:sibling-sign (an idea-target proposal, bound by the same rules without the ranking)." },
    limits: [],
    code: [
      { file: F.causal, symbol: "STATEMENT_ROW" },
      { file: F.causal, symbol: "decideStatement" }
    ]
  },
  ...[
    ["tour:a2p3", "a2p3", "tour-a2p3.hazbot", "Setup, the two zones, the Spark (pulsed), Start (looked at)."],
    ["tour:a2p4", "a2p4", "tour-a2p4.hazbot", "Setup (the way to the wind) and the graph tab (pulsed)."],
    ["tour:a2p5", "a2p5", "tour-a2p5.hazbot", "The two mountain zones, then the Spark (pulsed)."]
  ].map(
    ([id, page, file, what]) => ({
      id,
      kind: "tour",
      who: "hazbot",
      what: `The page's wordless tour on entering ${page}: ${what}`,
      tier: "indicate",
      actions: ["lookAt", "pointAt", "pulse", "clearPulse", "goHome"],
      rung: null,
      channels: ["page-entry"],
      trigger: "Played when the page is entered (its `rung` entry) once the page is ready (tour-ready.ts); stopped by the student's first act on the simulation; the engine waits while it plays.",
      switches: ["tour=1"],
      writes: ["action-dispatched", "action-rejected"],
      assistance: null,
      assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
      words: "none",
      where: [{ sim: "wildfire-model", pages: [page] }],
      aimsAt: ["produced", "consulted"],
      aimsAtNone: null,
      scope: "none",
      reaches: [],
      reachesBasis: "",
      menu: { offered: false, why: "Plays only on entering its page (features/tour.ts); a chooser cannot start it. Pointing at the same things is attend:hazbot; G14's tours (not built) will be menu entries." },
      limits: [],
      code: [
        { file: F.tour, symbol: "createTour" },
        { file: F.wildfireScripts, symbol: "wildfireScripts" },
        { file: `apps/activity/src/scripts/${file}`, symbol: null }
      ]
    })
  ),
  {
    id: "script:first-run-reward",
    kind: "script",
    who: "hazbot",
    // Plan 031, unit V (V3; docs/completion/031-V.md): no simulation registers this script any more (the owner, 2026-12-16:
    // "that celebration shouldn't happen"), so the tour never arms it; the entry stays to name the file.
    what: "When the first run burns out by itself, Hazbot celebrates (emote). Not registered by any simulation since plan 031 unit V: played by nothing.",
    tier: "indicate",
    actions: ["emote"],
    rung: null,
    channels: ["page-entry"],
    trigger: "Armed by the tour (tour=1) when the sitting begins with no completed run; waits for sim.runEnded.",
    switches: ["tour=1"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "A reward for a first run; it aims at no heading.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Aims at no change of state." },
    limits: [],
    code: [
      { file: F.tour, symbol: "REWARD_SCRIPT" },
      { file: "apps/activity/src/scripts/first-run-reward.hazbot", symbol: null }
    ]
  },
  // Plan 031, unit S (S4; docs/completion/031-S.md): wildfire a2p3's Start cue.
  {
    id: "script:cue-a2p3-start",
    kind: "script",
    who: "hazbot",
    // Plan 031, unit V (V1, V2): from home (no moveTo), and its words are approved. Was: "Hazbot moves to Start, ..." with
    // actions lookAt, moveTo, pointAt, pulse and words "draft-rows" (a draft shown only with drafts=1).
    what: "On a2p3, once two sparks are placed and no run has started, Hazbot, from home, looks at Start, points at it and rings it; its words are Start's first-encounter words (W-S-W-tour-start, approved). It stands until the student's next act.",
    tier: "indicate",
    actions: ["lookAt", "pointAt", "pulse"],
    rung: null,
    channels: ["page-entry"],
    trigger: "Armed by the tour (tour=1) at an a2p3 entry when the record holds no SimulationStarted; played at the second SparkPlaced of the visit (Clear All resets the count; a Start cancels it).",
    switches: ["tour=1"],
    writes: ["action-dispatched", "action-rejected", "tour-words"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "approved-rows",
    where: [{ sim: "wildfire-model", pages: ["a2p3"] }],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Plays only at its count on its page (features/tour.ts, the adapter's tourCues); a chooser cannot start it." },
    limits: [],
    code: [
      { file: F.tour, symbol: "createTour" },
      { file: F.wildfireScripts, symbol: "WILDFIRE_TOUR_CUES" }
    ]
  },
  // Plan 031, unit V (V4; docs/completion/031-V.md): wildfire a2p3's Setup cue.
  {
    id: "script:cue-a2p3-setup",
    kind: "script",
    who: "hazbot",
    // Plan 031, unit W (W2): played at the first Restart or Clear All after the first run, not at its close. Was: "On a2p3, at
    // the close of the record's first run there, ..." and trigger "... played at the visit's first run close (the run
    // lifecycle: completed, or cut)."
    what: "On a2p3, at the student's first Restart or Clear All after the record's first run there (Setup is enabled again then), Hazbot looks at Setup, moves to it, points at it and rings it; its words are Setup's first-encounter words (W-V-W-tour-setup, the owner's sentence, approved). It stands until the student's next act.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: null,
    channels: ["page-entry"],
    trigger: "Armed by the tour (tour=1) at an a2p3 entry when the record holds neither words a tour showed at Setup nor a closed run of a2p3; played, once the visit's first run has closed (completed, or cut), at the next SimulationRestarted or SimulationReloaded (a Restart or Clear All that cuts the run plays it at once).",
    switches: ["tour=1"],
    writes: ["action-dispatched", "action-rejected", "tour-words"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "approved-rows",
    where: [{ sim: "wildfire-model", pages: ["a2p3"] }],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Plays only at its count on its page (features/tour.ts, the adapter's tourCues); a chooser cannot start it." },
    limits: [],
    code: [
      { file: F.tour, symbol: "createTour" },
      { file: F.wildfireScripts, symbol: "WILDFIRE_TOUR_CUES" }
    ]
  },
  // Plan 031, unit W (W1; docs/completion/031-W.md): wildfire a2p3's Restart cue.
  {
    id: "script:cue-a2p3-restart",
    kind: "script",
    who: "hazbot",
    what: "On a2p3, when the record's first run there ends by itself, Hazbot looks at Restart, moves to it, points at it and rings it; its words are Restart's first-encounter words (W-W-W-tour-restart, the owner's sentence, approved). It stands until the student's next act. Clear All is never rung.",
    tier: "indicate",
    actions: ["lookAt", "moveTo", "pointAt", "pulse"],
    rung: null,
    channels: ["page-entry"],
    trigger: "Armed by the tour (tour=1) at an a2p3 entry when the record holds neither words a tour showed at Restart nor a closed run of a2p3; played at the visit's first run close if that run completed (SimulationEnded ByItself); a first run cut by Restart or Clear All drops it.",
    switches: ["tour=1"],
    writes: ["action-dispatched", "action-rejected", "tour-words"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "approved-rows",
    where: [{ sim: "wildfire-model", pages: ["a2p3"] }],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Plays only at its count on its page (features/tour.ts, the adapter's tourCues); a chooser cannot start it." },
    limits: [],
    code: [
      { file: F.tour, symbol: "createTour" },
      { file: F.wildfireScripts, symbol: "WILDFIRE_TOUR_CUES" }
    ]
  },
  {
    id: "script:fixture-cross",
    kind: "script",
    who: "hazbot",
    what: "Milestone 1's script: after a run, Hazbot crosses to the burned region, looks, lights it and points, then goes home.",
    tier: "annotate",
    actions: ["moveTo", "lookAt", "highlight", "pointAt", "clearHighlight", "goHome"],
    rung: null,
    channels: ["script"],
    trigger: "`?script=fixture-cross`; waits for sim.runEnded.",
    switches: ["script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_WILDFIRE],
    aimsAt: ["consulted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed demonstration script; its actions are offered as attend:hazbot." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/fixture-cross.hazbot", symbol: null }
    ]
  },
  {
    id: "script:family-demo",
    kind: "script",
    who: "family",
    what: "Plan 008's demo: the three siblings enter, deliberate and each hold up an idea; the script waits for a pick; the chick cheers; they leave.",
    tier: "edit",
    actions: ["familyEnter", "familyDeliberate", "siblingReact", "familyLeave"],
    rung: null,
    channels: ["script"],
    trigger: "`?family=1&script=family-demo`; waits for family.signPicked.",
    switches: ["family", "script"],
    writes: ["action-dispatched", "sign-pick"],
    assistance: null,
    assistanceNote: "The sign pick is stamped by the assist hook (unaided).",
    words: "caller-supplied",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "Its sign words are demo strings, not approved statements; a pick opens no card for them.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Its sign words are not approved (demo strings); the approved form of a family posing is pose:sibling-sign." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/family-demo.hazbot", symbol: null }
    ]
  },
  {
    id: "script:change-my-mind-demo",
    kind: "script",
    who: "family",
    what: "Plan 021's demo: the chick walks on, sets up a folding table draped CHANGE MY MIND, puts a sign with an approved statement's sign words (ST-W-026) on it and perches behind it (entrance walkOn).",
    tier: "edit",
    actions: ["changeMyMind"],
    rung: null,
    channels: ["script"],
    trigger: "`?family=1&script=change-my-mind-demo`.",
    switches: ["family", "script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "caller-supplied",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "A demonstration of the table set-up; the table's sign is not pickable (plan 021, Rejected), so it opens no card.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed demonstration script; the table's sign cannot be picked yet (plan 021, Rejected)." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/change-my-mind-demo.hazbot", symbol: null }
    ]
  },
  {
    id: "script:owl-demo",
    kind: "script",
    who: "family",
    what: "The owl's demo (docs/completion/034-OWL.md): the owl flies down, perches and holds a question with an open response field; the script waits for the student's response; the owl nods and flies off; Hazbot reacts.",
    tier: "edit",
    actions: ["owlAsk", "emote"],
    rung: null,
    channels: ["script"],
    trigger: "`?owl=1&script=owl-demo`; waits for owl.answered.",
    switches: ["script"],
    writes: ["action-dispatched", "owl-response"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "caller-supplied",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "A demonstration of the owl; its question is a placeholder, not approved wording, and nothing reads the response yet.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed demonstration script; its question is not approved wording." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/owl-demo.hazbot", symbol: null }
    ]
  },
  {
    id: "script:change-my-mind-in-place",
    kind: "script",
    who: "family",
    what: "Plan 021 amendment 1's demo: the rabbit enters onto its slot, then sets up the CHANGE MY MIND table where it stands (no walk), with an approved statement's sign words (ST-W-018), and perches behind it.",
    tier: "edit",
    actions: ["familyEnter", "changeMyMind"],
    rung: null,
    channels: ["script"],
    trigger: "`?family=1&script=change-my-mind-in-place`.",
    switches: ["family", "script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "caller-supplied",
    where: [ALL_WILDFIRE],
    aimsAt: [],
    aimsAtNone: "A demonstration of the table set-up; the table's sign is not pickable (plan 021, Rejected), so it opens no card.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed demonstration script; the table's sign cannot be picked yet (plan 021, Rejected)." },
    limits: [],
    code: [
      { file: F.wildfireScripts, symbol: "wildfireScripts" },
      { file: "apps/activity/src/scripts/change-my-mind-in-place.hazbot", symbol: null }
    ]
  },
  {
    id: "script:next-page",
    kind: "script",
    who: "activity",
    what: "A recorded script that asks for the next page when a run has burned out (nextPage).",
    tier: "edit",
    actions: ["nextPage"],
    rung: null,
    channels: [],
    trigger: "Not registered as a page script; run only by src/features/page-change-action.test.ts.",
    switches: [],
    writes: ["action-dispatched", "action-rejected", "rung"],
    assistance: null,
    assistanceNote: "A page change stamps nothing.",
    words: "none",
    where: [],
    aimsAt: [],
    aimsAtNone: "A page change aims at no heading of a claim.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Not reachable on the page; a page change aims at no heading." },
    limits: [],
    code: [{ file: "apps/activity/src/scripts/next-page.hazbot", symbol: null }]
  },
  {
    id: "script:flood-tour",
    kind: "script",
    who: "hazbot",
    what: "Flood's wordless tour script: pulse and point at the rain and starting level inputs and Start, look at the graph tab, go home.",
    tier: "indicate",
    actions: ["pulse", "moveTo", "pointAt", "clearPulse", "lookAt", "goHome"],
    rung: null,
    channels: ["script"],
    trigger: "`?script=tour` on any flood page.",
    switches: ["script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_FLOOD],
    aimsAt: ["produced", "consulted"],
    aimsAtNone: null,
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "A fixed script of one order; its actions are offered as attend:hazbot." },
    limits: [],
    code: [{ file: F.floodScripts, symbol: "floodScripts" }]
  },
  {
    id: "script:cbio-population-tour",
    kind: "script",
    who: "hazbot",
    what: "Connected Bio's population tour script (its actions are not inventoried here: no claims map).",
    tier: null,
    actions: [],
    rung: null,
    channels: ["script"],
    trigger: "`?script=population-tour` on Connected Bio.",
    switches: ["script"],
    writes: ["action-dispatched"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [{ sim: "connected-bio-spaces", pages: "every" }],
    aimsAt: [],
    aimsAtNone: "Connected Bio has no claims map (plan 012: nothing for Connected Bio).",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Connected Bio has no claims." },
    limits: [],
    code: [{ file: F.cbioScripts, symbol: "cbioScripts" }]
  },
  {
    id: "opening",
    kind: "opening",
    who: "activity",
    what: "The pre-simulation opening: a captioned clip, then the owner's two open questions with a field each; Start Exploring dismisses it at any moment.",
    tier: null,
    actions: [],
    rung: null,
    channels: ["page-entry"],
    trigger: "`opening=modal` or `opening=beside`, only on the first page of each simulation's first activity (OPENINGS: wildfire a2p3, flood a1p7). Never a hold.",
    switches: ["opening"],
    writes: ["opening"],
    assistance: "prompted-neutral",
    assistanceNote: "Each answer version is prompted-neutral.",
    words: "opening-questions",
    where: [
      { sim: "wildfire-model", pages: ["a2p3"] },
      { sim: "flooding-model", pages: ["a1p7"] }
    ],
    aimsAt: [],
    aimsAtNone: "Its two answers (know, wonder) are free text that nothing reads into claims; only an answer to the system-view question (`connect`, unit G16), which this page does not ask, can be read into claims.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Shown once at the start; aims at no heading until G16 reads its answers." },
    limits: [],
    code: [
      { file: F.opening, symbol: "openingFor" },
      { file: F.openingContracts, symbol: "OPENINGS" }
    ]
  },
  {
    id: "page-change",
    kind: "page-change",
    who: "student-control",
    what: "The next-page control on our page (the student presses it) and the same change as the action nextPage: a2p3, then a2p4, then a2p5.",
    tier: "edit",
    actions: ["nextPage"],
    rung: null,
    channels: ["student", "rule", "script"],
    trigger: "The student's press (`nextbutton`), Engine.nextPage (source rules), or a script's nextPage; refused while loading, while a run is open, while a statement card waits, and on the last page.",
    switches: ["engine=causal", "nextbutton"],
    writes: ["rung", "action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: "A page change stamps nothing.",
    words: "none",
    where: [{ sim: "wildfire-model", pages: ["a2p3", "a2p4", "a2p5"] }],
    aimsAt: [],
    aimsAtNone: "It changes the page, not the evidence; which page can reveal a claim is G8's page fact.",
    scope: "none",
    reaches: [],
    reachesBasis: "",
    menu: { offered: false, why: "Aims at no heading of a claim; G8 reports which pages could reveal it." },
    limits: [],
    code: [
      { file: F.pageChange, symbol: "pageChangeBlock" },
      { file: F.pageChange, symbol: "WILDFIRE_PAGE_ORDER" }
    ]
  },
  // ---- The 40 actions of the closed vocabulary, in ACTION_TYPES order (plan 021 T2 added changeMyMind; the owl added
  // owlAsk and owlLeave, docs/completion/034-OWL.md; plan 033 unit O2 added owlAskPicture) ------------------------
  // (Plan 020, unit FR2: `caption` added after nextPage, was 35. It is not dispatched: a page tour draws it itself, so
  // its entry is its own, below, not the dispatched actions' map.)
  ...[
    ["moveTo", "hazbot", "indicate"],
    ["stepTo", "hazbot", "indicate"],
    ["lookAt", "hazbot", "indicate"],
    ["pointAt", "hazbot", "indicate"],
    ["emote", "hazbot", "indicate"],
    ["goHome", "hazbot", "indicate"],
    ["pulse", "hazbot", "indicate"],
    ["clearPulse", "hazbot", "indicate"],
    ["say", "hazbot", "indicate"],
    ["view", "hazbot", "view"],
    ["restoreView", "hazbot", "view"],
    ["openGraph", "hazbot", "view"],
    ["closeGraph", "hazbot", "view"],
    ["setGraphRange", "hazbot", "view"],
    ["highlight", "hazbot", "annotate"],
    ["clearHighlight", "hazbot", "annotate"],
    ["highlightGraph", "hazbot", "annotate"],
    ["clearGraphHighlight", "hazbot", "annotate"],
    ["cover", "activity", "gate"],
    ["uncover", "activity", "gate"],
    ["hold", "activity", "gate"],
    ["operate", "hazbot", "operate"],
    ["setPrompt", "activity", "edit"],
    ["clearPrompt", "activity", "edit"],
    ["nextPage", "activity", "edit"],
    ["caption", "activity", "edit"],
    ["familyEnter", "sibling", "indicate"],
    ["familyLeave", "sibling", "indicate"],
    ["familyDeliberate", "sibling", "edit"],
    ["showSigns", "sibling", "edit"],
    ["changeSign", "sibling", "edit"],
    ["lowerSigns", "sibling", "indicate"],
    ["raiseSign", "sibling", "indicate"],
    ["siblingReact", "sibling", "indicate"],
    ["siblingLookAt", "sibling", "indicate"],
    ["siblingPointAt", "sibling", "indicate"],
    // Plan 021, unit T2: the table set-up (words on the table's sign, so tier edit).
    ["changeMyMind", "sibling", "edit"],
    // The owl (docs/completion/034-OWL.md): the question the owl holds (words, so tier edit), and the owl sent off.
    ["owlAsk", "sibling", "edit"],
    ["owlLeave", "sibling", "indicate"],
    // Plan 033, unit O2: the question with a picture.
    ["owlAskPicture", "sibling", "edit"]
  ].map(([type, who, tier]) => {
    if (type === "caption") {
      return {
        id: "action:caption",
        kind: "action",
        who,
        what: "The action caption (tier edit): an approved wording row's words beside the anchor a page-tour step rings.",
        tier,
        actions: [type],
        rung: null,
        channels: ["page-entry"],
        trigger: "Played inside a page tour (features/tour.ts) at the step that rings its anchor, from the page's caption table (the curriculum's context member, framing.tourCaptions; features/tour-captions.ts). Never dispatched: the dispatcher refuses it.",
        switches: ["tour=1"],
        writes: [],
        assistance: null,
        assistanceNote: "It writes nothing and stamps nothing; the tour around it is the move.",
        words: "approved-rows",
        where: [{ sim: "flooding-model", pages: ["a1p7", "a2p6", "a4p5", "a5p5"] }],
        aimsAt: [],
        aimsAtNone: "A caption names a control's purpose; the tour it is part of names the change of state.",
        scope: "none",
        reaches: [],
        reachesBasis: "",
        menu: { offered: false, why: "A single action inside a page tour; the menu never offers it." },
        limits: ["Only rows of the page's caption table, and only approved ones (features/tour.ts wordlessOnly); never free text."],
        code: [{ file: F.actions, symbol: "ACTION_SPECS" }, { file: F.tour, symbol: "wordlessOnly" }]
      };
    }
    const wildfireOnly = ["view", "restoreView", "openGraph", "closeGraph", "setGraphRange", "highlight", "clearHighlight", "highlightGraph", "clearGraphHighlight", "cover", "uncover", "hold", "nextPage"].includes(type);
    const owl = type === "owlAsk" || type === "owlLeave" || type === "owlAskPicture";
    const family = who === "sibling" && !owl;
    const proposable = (tier === "indicate" || tier === "view" || tier === "annotate") && type !== "say";
    const channels = type === "operate" ? [] : proposable ? ["script", "rule", "proposal"] : ["script", "rule"];
    return {
      id: `action:${type}`,
      kind: "action",
      who,
      what: `The action ${type} (tier ${tier}).`,
      tier,
      actions: [type],
      rung: null,
      channels,
      trigger: type === "operate" ? "Off for every source (DEFAULT_PERMISSIONS, decision D7); never dispatched." : `Dispatched through the single gate by a script, the engine (rules)${proposable ? " or an external proposal (source model)" : ""}, within DEFAULT_PERMISSIONS${family ? "; refused on a page without `family=`" : ""}${owl ? "; refused on a page without `owl=1`" : ""}.`,
      switches: family ? ["family"] : [],
      writes: type === "owlAsk" || type === "owlAskPicture" ? ["action-dispatched", "action-rejected", "owl-response"] : ["action-dispatched", "action-rejected"],
      assistance: null,
      assistanceNote: "An action stamps nothing itself; the ladder episode it belongs to, if any, stamps the evidence that follows.",
      words: type === "say" || type === "setPrompt" || type === "hold" ? "caller-supplied" : type === "familyDeliberate" || type === "showSigns" || type === "changeSign" || type === "changeMyMind" || type === "owlAsk" || type === "owlAskPicture" ? "caller-supplied" : "none",
      where: type === "operate" ? [] : wildfireOnly ? [ALL_WILDFIRE] : [ALL_WILDFIRE, ALL_FLOOD],
      aimsAt: [],
      aimsAtNone: "A single action is a means; the moves made of it name the change of state.",
      scope: "none",
      reaches: [],
      reachesBasis: "",
      menu: tier === "gate" || tier === "operate" ? { offered: false, why: `Tier ${tier}: the menu never offers a hold, a cover or an operation (plan 012 Boundaries).` } : { offered: false, why: "A single action; the menu offers the moves made of it (attend:*, reveal:graph, ladder:*, pose:*)." },
      limits: type === "say" ? ["An external proposal's say is refused (engine/external/propose.ts: Hazbot does not speak, amendment 46)."] : [],
      code: [{ file: F.actions, symbol: "ACTION_SPECS" }]
    };
  })
];
var S1_FILES = {
  situations: "apps/activity/src/engine/external/flood-situations.ts",
  scheduler: "apps/activity/src/engine/external/flood-scheduler.ts"
};
var FLOOD_RULE_MOVES = [
  {
    id: "revisit-stance",
    kind: "statement-posing",
    who: "activity",
    what: `Bring a claim back: the flood card shows the student's earlier stance on an approved statement beside the run that has just shown enough (plan 018 I4's revisit view), then the evidence request and "Why?".`,
    tier: null,
    actions: [],
    rung: null,
    channels: ["rule"],
    trigger: "The situations table's row R-revisit (S9b, S9 folded in): a seen-enough moment for a claim with an earlier stance, once per claim per page visit, priority 1. Under the scheduler's budget (flood-scheduler.ts). Checked by the moment check (claims/pick.ts checkMomentPick).",
    switches: ["statements=1"],
    writes: ["support", "statement"],
    assistance: "prompted-content",
    assistanceNote: "The new answer is stamped prompted-content with the posing's support, as any card answer.",
    words: "approved-table",
    where: [ALL_FLOOD],
    aimsAt: ["stated"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id.",
    menu: { offered: true },
    limits: ["On a menu only with the menu option floodRules (situations=1, D10).", "The card's revisit view is unit I4's; the wording W3 is a draft until the owner approves it (TD5)."],
    code: [
      { file: S1_FILES.situations, symbol: "FLOOD_SITUATION_ROWS" },
      { file: S1_FILES.scheduler, symbol: "createFloodScheduler" }
    ]
  },
  {
    id: "suggest-comparison",
    kind: "statement-posing",
    who: "activity",
    what: "After a run ended or was cut without showing enough for the claim of the student's last card answer, the flood card poses an approved statement about that claim (no new words).",
    tier: null,
    actions: [],
    rung: null,
    channels: ["rule"],
    trigger: "The situations table's row R-suggest (S2): run-ended or run-cut with no seen-enough moment in that run for the claim of the last card answer, a claim the page reveals in full or as a separate page piece (M9), once per claim per page visit, priority 3. Under the scheduler's budget.",
    switches: ["statements=1"],
    writes: ["support", "statement"],
    assistance: "prompted-content",
    assistanceNote: "Answers are stamped prompted-content with the posing's support.",
    words: "approved-table",
    where: [ALL_FLOOD],
    aimsAt: ["stated", "produced"],
    aimsAtNone: null,
    scope: "statement",
    reaches: [],
    reachesBasis: "Matched by the claim's own statement id.",
    menu: { offered: true },
    limits: ["On a menu only with the menu option floodRules (situations=1, D10).", "Which approved statement of the claim the card poses (its own, or a rival naming the second run) is unit S2's to wire; no new wording."],
    code: [{ file: S1_FILES.situations, symbol: "FLOOD_SITUATION_ROWS" }]
  },
  {
    id: "offer-first-run",
    kind: "action",
    who: "hazbot",
    what: "Wordless: Hazbot looks at the Start button, points at it with a ring, then clears the ring and goes home.",
    tier: "indicate",
    actions: ["lookAt", "pointAt", "pulse", "clearPulse", "goHome"],
    rung: null,
    channels: ["rule"],
    trigger: "The situations table's row R-first-run (P0): no run yet on the page at the student's first act (D9), priority 6; dropped if the student starts a run first.",
    switches: [],
    writes: ["action-dispatched", "action-rejected"],
    assistance: null,
    assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
    words: "none",
    where: [ALL_FLOOD],
    aimsAt: ["produced"],
    aimsAtNone: null,
    scope: "any-claim",
    reaches: [],
    reachesBasis: "Points only at the Start button (anchor start-stop-button, FLOOD_BAR_ANCHORS), checked by claims/pick.ts (FLOOD_FIRST_RUN_TARGET).",
    menu: { offered: true },
    limits: ["On a menu only with the menu option floodRules (situations=1, D10).", "Never presses Start: tier indicate only."],
    code: [{ file: S1_FILES.situations, symbol: "FLOOD_SITUATION_ROWS" }]
  }
];
var FS1_FILES = {
  floodExternal: "apps/activity/src/engine/external/flood.ts"
};
var FLOOD_SIGN_MOVE = {
  id: "pose:sibling-sign",
  kind: "statement-posing",
  who: "sibling",
  what: "A sibling enters and holds up one approved flood statement on a sign (stagger layout); picking the sign opens the flood statement card.",
  tier: "edit",
  actions: ["familyEnter", "showSigns"],
  rung: 6,
  channels: ["rule", "proposal", "debug-handle"],
  trigger: "Behind signs=1 with family= on a flood page (statements=1). The situations table's R-card where D7 prefers sibling signs (an approved sign pair, flood-situations.ts signPoseable); every other flood posing (the debug handle, a recorded proposal's pose:flood-card, the situations' other card moves) is also held by a sibling then. Refused while a run is open (no D8 pause allowance) and by the card's own rules (floodPoseProblem).",
  switches: ["statements=1", "family"],
  writes: ["support", "action-dispatched", "statement", "sign-pick"],
  assistance: "prompted-content",
  assistanceNote: "The posing carries the ask rung's support (presenter sibling) when a rule or proposal posed it; answers on the card are prompted-content. A sign pick is stamped by the assist hook.",
  words: "approved-table",
  where: [ALL_FLOOD],
  aimsAt: ["stated", "predicted"],
  aimsAtNone: null,
  scope: "statement",
  reaches: [],
  reachesBasis: "Matched by the claim's own statement id. The sign shows the flood table's words or the approved sign wording (FLOOD_SIGN_WORDINGS).",
  menu: { offered: true },
  limits: [
    "On a flood menu only when the caller passes it in the moves table (signs=1 with family=).",
    "One sign only: the triad poser is unit FT1's.",
    "A model never dispatches a sign-word action itself (edit tier is off for source model)."
  ],
  code: [
    { file: F.statementFamily, symbol: "createFamilyPoser" },
    { file: F.floodStatement, symbol: "mountFloodStatement" },
    { file: FS1_FILES.floodExternal, symbol: "createFloodExternal" }
  ]
};
var L2_FILES = {
  floodTargets: "apps/activity/src/engine/ladder/flood-targets.ts",
  floodExternal: "apps/activity/src/engine/external/flood.ts"
};
var FLOOD_LADDER_AFFORDANCES = FLOOD_AFFORDANCES.flatMap((a) => {
  const anchor = a.targets.find((t) => t.kind === "anchor");
  if (anchor === void 0 || anchor.kind !== "anchor" || a.use.kind === "not-observable") return [];
  return [{ id: a.id, anchor: anchor.id, display: a.kind === "display", pages: a.pages }];
});
var hasBarSpot = /* @__PURE__ */ __name((anchor) => Object.hasOwn(FLOOD_BAR_ANCHORS, anchor), "hasBarSpot");
var FLOOD_LADDER_MOVES = FLOOD_LADDER_AFFORDANCES.map((a) => {
  const walk = hasBarSpot(a.anchor);
  return {
    id: `ladder:flood-${a.id}`,
    kind: "ladder-target",
    who: "hazbot",
    what: walk ? `A wordless flood ladder episode on ${a.id} (anchor ${a.anchor}): Hazbot looks at it (1), points at it from where it stands with a ring (2), walks to its standing spot above the bar and points with a ring (3). The ring is cleared when the episode ends.` : `A wordless flood ladder episode on ${a.id} (anchor ${a.anchor}): Hazbot looks at it (1), points at it from where it stands with a ring (2), points with a ring again after an encouraging gesture (3; the tab has no standing spot). The ring is cleared when the episode ends.`,
    tier: "indicate",
    actions: walk ? ["lookAt", "pointAt", "pulse", "moveTo"] : ["lookAt", "pointAt", "pulse", "emote"],
    rung: 1,
    channels: ["rule", "proposal"],
    trigger: "Behind flood-ladder=1 only. The situations table's R-display and R-slider (situations=1) start it at rung 1 on the display they point at; a recorded proposer's pick (model=recorded:<name>) may name it. Refused by the ladder's budget (6 per page visit), the 20 s quiet interval, an open episode, and rung 3 while a run is open (ENGINE_BUDGET).",
    switches: [],
    writes: ["support", "action-dispatched", "uptake"],
    assistance: "cued",
    assistanceNote: "The student's use of the affordance during the episode, or within the grace period after it, is stamped cued with the support of the highest rung reached (LADDER_RUNGS records; the record's assist hook is the flood ladder's only with flood-ladder=1).",
    words: "none",
    where: [{ sim: "flooding-model", pages: a.pages }],
    aimsAt: a.display ? ["consulted"] : ["produced"],
    aimsAtNone: null,
    scope: "items",
    reaches: [a.id],
    reachesBasis: `The target's anchor ${a.anchor} is the affordance's anchor in claim-affordances.ts FLOOD_AFFORDANCES.`,
    menu: { offered: true },
    limits: [
      "On a menu only when the caller passes FLOOD_LADDER_MOVES in its moves table (flood-ladder=1).",
      "Rungs 1 to 3 only (D14): no rung opens a tab, lights a line or speaks."
    ],
    code: [
      { file: L2_FILES.floodTargets, symbol: "FLOOD_LADDER_TARGETS" },
      { file: L2_FILES.floodExternal, symbol: "createFloodExternal" }
    ]
  };
});
var L8_FILES = {
  situations: "apps/activity/src/curricula/geo-flood-678/situations.ts",
  labSituations: "apps/activity/src/claims/lab-situations.ts",
  companionSituations: "apps/activity/src/claims/companion-situations.ts",
  labTargets: "apps/activity/src/engine/ladder/lab-targets.ts",
  companion: "apps/activity/src/features/companion.ts",
  labAffordances: "packages/contracts/src/claims/claim-affordances-lab.ts"
};
var LAB_PAGES = { sim: "lab", pages: ["a2p5", "a3p2"] };
var OPEN_FLOOD = { sim: "flooding-model", pages: ["open"] };
var moveOf = /* @__PURE__ */ __name((id) => {
  const m = MOVES.find((x) => x.id === id);
  if (m === void 0) throw new Error(`claim-moves: no move ${id} in MOVES`);
  return m;
}, "moveOf");
var PROPOSED_L8 = `APPROVED (plan 016 L8; the owner's "Rows yes", 2026-12-08, plan 019 G4): runs without drafts=1 where the Lab's situations or ladder run; any draft words it reaches (W-LK-*, W-CO-*) still show only with drafts=1.`;
var LAB_CARD_MOVE = {
  ...moveOf("pose:flood-card"),
  channels: ["rule", "debug-handle"],
  trigger: "The Lab situations row R-lab-card (curricula/geo-flood-678/situations.ts LAB_SITUATION_ROWS): a Lab seen-enough moment (the Lab facts' first read at which ST-F-034's or ST-F-035's condition holds on its page, sims/lab/facts/fold.ts) for a claim with no earlier answer; once per claim per page visit. Checked by the moment check (claims/pick.ts checkMomentPick) against a Lab claims part. Refused by the card's own rules (a span open, the statement not of the page).",
  where: [LAB_PAGES],
  limits: [PROPOSED_L8, "On a Lab menu only when the caller passes it (the Lab face's claims.ruleMoves with the menu option floodRules)."],
  code: [
    { file: L8_FILES.situations, symbol: "LAB_SITUATION_ROWS" },
    { file: L8_FILES.labSituations, symbol: "deriveLabCandidates" },
    { file: F.floodStatement, symbol: "mountFloodStatement" }
  ]
};
var LAB_TOUR_MOVE = {
  ...moveOf("tour:affordance"),
  channels: ["rule", "script"],
  trigger: "The Lab situations row R-lab-tour (curricula/geo-flood-678/situations.ts LAB_SITUATION_ROWS): a Lab span closed (Reset or a template change) on a guided Lab page while a claim of the page has no seen-enough moment and an affordance its path needs, whose use the record can show, has not been used on the page; once per affordance per page visit. Or ?affordance=<id> at page load (unit L7). Checked by checkPick against a Lab claims part.",
  where: [LAB_PAGES],
  reaches: LAB_AFFORDANCES.filter((a) => a.tour !== null).map((a) => a.id),
  reachesBasis: "The Lab affordances with a tour (claim-affordances-lab.ts LAB_AFFORDANCES, unit L7, PROPOSED).",
  limits: [PROPOSED_L8, "An affordance whose use the record cannot show (model-view) is never raised by the row: it would be raised at every span's close."],
  code: [
    { file: L8_FILES.situations, symbol: "LAB_SITUATION_ROWS" },
    { file: L8_FILES.labSituations, symbol: "deriveLabCandidates" },
    { file: L8_FILES.labAffordances, symbol: "LAB_AFFORDANCES" }
  ]
};
var LAB_LADDER_MOVES = LAB_AFFORDANCES.flatMap((a) => {
  const anchor = a.targets.find((t) => t.kind === "anchor");
  if (anchor === void 0 || anchor.kind !== "anchor" || a.use.kind === "not-observable") return [];
  return [
    {
      id: `ladder:lab-${a.id}`,
      kind: "ladder-target",
      who: "hazbot",
      what: `A wordless Lab ladder episode on ${a.id} (anchor ${anchor.id}): Hazbot looks at it (1), points at it with a ring (2), points with a ring again after an encouraging gesture (3; no Lab control has a standing spot). The ring is cleared when the episode ends.`,
      tier: "indicate",
      actions: ["lookAt", "pointAt", "pulse", "emote"],
      rung: 1,
      channels: ["rule"],
      trigger: "The Lab situations row R-lab-tour on this affordance, where the page's ladder is on (no page mounts it yet: plan 016 L8 builds the member and the target table).",
      switches: [],
      writes: ["support", "action-dispatched", "uptake"],
      assistance: "cued",
      assistanceNote: "As flood's ladder: the student's use of the affordance during the episode or its grace period is stamped cued with the support of the highest rung reached.",
      words: "none",
      where: [{ sim: "lab", pages: a.pages }],
      aimsAt: ["produced"],
      aimsAtNone: null,
      scope: "items",
      reaches: [a.id],
      reachesBasis: `The target's anchor ${anchor.id} is the affordance's anchor in claim-affordances-lab.ts LAB_AFFORDANCES.`,
      menu: { offered: true },
      limits: [PROPOSED_L8, "Rungs 1 to 3 only: no rung opens anything, presses anything or speaks."],
      code: [
        { file: L8_FILES.labTargets, symbol: "LAB_LADDER_TARGETS" },
        { file: L8_FILES.labSituations, symbol: "labProposalOf" }
      ]
    }
  ];
});
var MODEL_TAB_TOUR_MOVE = {
  id: "tour:model-tab",
  kind: "tour",
  who: "hazbot",
  what: "A short wordless Hazbot tour of the companion's model tab on the open flood page: look at the tab, point at it, ring it, wait, clear the ring, go home. Nothing is pressed.",
  tier: "indicate",
  actions: ["lookAt", "pointAt", "pulse", "clearPulse", "goHome"],
  rung: null,
  channels: ["rule", "script"],
  trigger: "The companion row R-co-model-tab (curricula/geo-flood-678/situations.ts COMPANION_SITUATION_ROWS, read by claims/companion-situations.ts): on a host page with the Lab as its companion, an effect claim (ST-F-011 or ST-F-014, the host's end of a link pair) has exposed or better evidence in the host model, its mechanism claim (ST-F-034 or ST-F-035) has none in either model, and the host model is in view; once per pair per page visit. Or tour=model-tab at page load (unit L7).",
  switches: [],
  writes: ["action-dispatched", "action-rejected"],
  assistance: null,
  assistanceNote: NO_STAMP_OUTSIDE_EPISODE,
  words: "none",
  where: [OPEN_FLOOD],
  aimsAt: ["produced"],
  aimsAtNone: null,
  scope: "any-claim",
  reaches: [],
  reachesBasis: "Points only at the companion's tab anchor model-tab:<sim>:<page> for the setup that reveals the mechanism (features/companion.ts modelTabAnchor).",
  menu: { offered: false, why: "Machinery only (plan 016 L8): posing on the open page waits for plan 019 F5 (open-statements=1); the tab is no affordance of a claim's table, so the companion row, not the menu, is its check." },
  limits: [PROPOSED_L8, "The tab tour's script is unit L7's, PROPOSED (docs/pedagogy/review/affordance-tours-lab.md)."],
  code: [
    { file: L8_FILES.situations, symbol: "COMPANION_SITUATION_ROWS" },
    { file: L8_FILES.companionSituations, symbol: "deriveCompanionCandidates" },
    { file: L8_FILES.companion, symbol: "modelTabTourScript" }
  ]
};
var ASK_LINK_MOVE = {
  id: "ask:link",
  kind: "elicitation",
  who: "activity",
  what: "The page asks, in its card or the words box, which of the student's saved runs shows why (a draft question); the student answers by attaching a saved item, which makes an idea with items of both models a linked piece.",
  tier: null,
  actions: [],
  rung: null,
  channels: ["rule"],
  trigger: "The companion row R-co-link (curricula/geo-flood-678/situations.ts COMPANION_SITUATION_ROWS, read by claims/companion-situations.ts): on a host page with the Lab as its companion, a link pair's effect claim has exposed or better evidence in the host model, its mechanism claim has a Lab seen-enough moment (exposed) on the companion, and no linked piece for the pair exists (claims/linked.ts linkedPieces); once per pair per page visit.",
  switches: ["statements=1"],
  writes: ["support"],
  assistance: "prompted-content",
  assistanceNote: "An item attached after the ask would carry the ask's support (as a card answer does); not built: no page carries the ask yet.",
  words: "draft-rows",
  where: [OPEN_FLOOD],
  aimsAt: ["stated"],
  aimsAtNone: null,
  scope: "statement",
  reaches: [],
  reachesBasis: "Matched by the mechanism claim of the link pair (claims/linked.ts linkPairs).",
  menu: { offered: false, why: "Machinery only (plan 016 L8): no page carries the ask until plan 019 F5 builds the open page's posing (open-statements=1); its words are draft rows (OL9)." },
  limits: [PROPOSED_L8, "Its words are the draft row W-LK-ask-link (OL9, the owner's alone); shown only with drafts=1 and marked."],
  code: [
    { file: L8_FILES.situations, symbol: "COMPANION_SITUATION_ROWS" },
    { file: L8_FILES.companionSituations, symbol: "deriveCompanionCandidates" },
    { file: "apps/activity/src/claims/linked.ts", symbol: "linkedPieces" }
  ]
};
var LAB_PICK_MOVES = [LAB_CARD_MOVE, LAB_TOUR_MOVE, ...LAB_LADDER_MOVES];
var ER_PAGE_TABLE = [
  { id: "a1p3", incarnation: "five-sunlight-one-plant", sourceActivity: 1, activityTitle: "Evolution: Variation in Plants", pageTitle: "Growing healthy plants", open: false, provisional: true, confidence: "high" },
  { id: "a1p4", incarnation: "five-sunlight-three-plants-graph", sourceActivity: 1, activityTitle: "Evolution: Variation in Plants", pageTitle: "Flower box challenge", open: false, provisional: true, confidence: "high" },
  { id: "a2p2", incarnation: "field-three-plants-breed-true", sourceActivity: 2, activityTitle: "Evolution: Changes over Generations", pageTitle: "Growing seeds in a field", open: false, provisional: true, confidence: "high" },
  { id: "a2p7", incarnation: "three-sunlight", sourceActivity: 2, activityTitle: "Evolution: Changes over Generations", pageTitle: "Variations: Mystery plants", open: false, provisional: true, confidence: "high" },
  { id: "a3p2", incarnation: "three-sunlight", sourceActivity: 3, activityTitle: "Evolution: Plant Adaptations", pageTitle: "The Virtual Greenhouse", open: false, provisional: true, confidence: "high" },
  // copied from a2p7 by plan 028 RN; its own page records since plan 028 SQ (docs/completion/028-SQ.md, part 6)
  { id: "a3p5", incarnation: "field-one-plant-variation", sourceActivity: 3, activityTitle: "Evolution: Plant Adaptations", pageTitle: "Variation Experiment: Can offspring survive in different environments?", open: false, provisional: true, confidence: "medium" },
  { id: "a4p2", incarnation: "field-one-plant-one-sunlight", sourceActivity: 4, activityTitle: "Evolution: Changes in the Environment", pageTitle: "Virtual Field: Same level of sunlight", open: false, provisional: true, confidence: "medium" },
  { id: "a4p3", incarnation: "mountain-sunlight-variation", sourceActivity: 4, activityTitle: "Evolution: Changes in the Environment", pageTitle: "Experiment: Mountain range", open: false, provisional: true, confidence: "high" },
  { id: "a5p2", incarnation: "five-water-three-plants", sourceActivity: 5, activityTitle: "Evolution: Variation and Inheritance", pageTitle: "The Virtual Greenhouse: Experiment", open: false, provisional: true, confidence: "high" },
  { id: "a5p4", incarnation: "field-water-one-plant-variation", sourceActivity: 5, activityTitle: "Evolution: Variation and Inheritance", pageTitle: "The Virtual Field: Research challenge", open: false, provisional: true, confidence: "high" },
  { id: "a6p2", incarnation: "rabbit-controllable", sourceActivity: 6, activityTitle: "Evolution: A Virtual Ecosystem", pageTitle: "Feeding your rabbit", open: false, provisional: true, confidence: "high" },
  { id: "a6p4", incarnation: "rabbit-controllable-multi", sourceActivity: 6, activityTitle: "Evolution: A Virtual Ecosystem", pageTitle: "Competition for resources", open: false, provisional: true, confidence: "high" },
  { id: "a7p3", incarnation: "grass-variation", sourceActivity: 7, activityTitle: "Evolution: Variations and Adaptations", pageTitle: "Experiment: Rainfall and plant growth", open: false, provisional: true, confidence: "high" },
  { id: "a7p5", incarnation: "grass-rabbits-variation", sourceActivity: 7, activityTitle: "Evolution: Variations and Adaptations", pageTitle: "Experiment: Feeding rabbits", open: false, provisional: true, confidence: "high" },
  { id: "a8p4", incarnation: "dam-plants-rabbits", sourceActivity: 8, activityTitle: "Evolution: Natural Selection", pageTitle: "Experiment: Building a dam", open: false, provisional: true, confidence: "high" },
  { id: "a8p6", incarnation: "dam-plants-rabbits-reverse", sourceActivity: 8, activityTitle: "Evolution: Natural Selection", pageTitle: "Experiment: Removing the dam", open: false, provisional: true, confidence: "high" },
  { id: "a9p4", incarnation: "hawk-controllable", sourceActivity: 9, activityTitle: "Evolution: Predators and Prey", pageTitle: "Hunting for prey", open: false, provisional: true, confidence: "high" },
  { id: "a9p5", incarnation: "hawk-rabbit-evolution", sourceActivity: 9, activityTitle: "Evolution: Predators and Prey", pageTitle: "Hunting in a changing environment", open: false, provisional: true, confidence: "high" },
  { id: "a10p5", incarnation: "super-model-no-foxes", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "The missing grass experiment", open: false, provisional: true, confidence: "high" },
  // Plan 028, unit AP (the orchestrator's structure call under the owner's delegation of plan 028 section 8e; was
  // `open: true`): the real page A10P8 sets a fixed challenge ("Your challenge: Determine if both hawks and foxes can
  // survive in the field together.", docs/pedagogy/evolution-readiness/PAGES.md), so it is an ORDERED page carrying
  // CQ-E-a10; only a10p9 "Your own experiment" is open.
  { id: "a10p8", incarnation: "super-model-foxes-open", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "The fox experiment", open: false, provisional: true, confidence: "high" },
  { id: "a10p9", incarnation: "super-model-foxes-open", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "Your own experiment", open: true, provisional: true, confidence: "high" }
  // copied from a10p8 by plan 028 RN; its own page records since plan 028 SQ (docs/completion/028-SQ.md, part 6)
];
var ER_CURRICULUM_PAGE_IDS = ER_PAGE_TABLE.map((r) => r.id);
var ER_PAGE_ORDER = ER_PAGE_TABLE.filter((r) => !r.open).map((r) => r.id);
var ER_OPEN_PAGE_IDS = ER_PAGE_TABLE.filter((r) => r.open).map((r) => r.id);
var EVO_PROPOSED_STATEMENTS = [
  {
    id: "ST-E-001",
    words: "A plant needs the right amount of light to make flowers.",
    nodeId: "K-LP-E-C1",
    nodeKind: "knowledge",
    pages: ["a1p3", "a1p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-002",
    words: "The same kind of seed can grow well in one box and die in another.",
    nodeId: "K-LP-E-C2",
    nodeKind: "knowledge",
    pages: ["a1p3", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-003",
    words: "To find a seed's best box, plant that same kind of seed in every box.",
    nodeId: "K-LP-E-R1",
    nodeKind: "knowledge",
    pages: ["a1p3", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-004",
    words: "A plant that stays alive in a box will make flowers there.",
    nodeId: "MC-E-alive-means-right-place",
    nodeKind: "misconception",
    pages: ["a1p3", "a1p4", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-005",
    words: "Different kinds of seed grow best in different boxes.",
    nodeId: "K-LP-E-C3",
    nodeKind: "knowledge",
    pages: ["a1p4", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-006",
    words: "The bigger a plant's leaves, the less light it needs to make flowers.",
    nodeId: "K-LP-E-R1",
    nodeKind: "knowledge",
    pages: ["a1p4", "a2p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-007",
    words: "The plant with the biggest leaves grows best in every place.",
    nodeId: "MC-E-biggest-grows-best",
    nodeKind: "misconception",
    pages: ["a1p4", "a2p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-008",
    words: "The more light or water a plant gets, the better it grows.",
    nodeId: "MC-E-more-is-better",
    nodeKind: "misconception",
    pages: ["a1p4", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-009",
    words: "A tall bar on the graph means many plants of that kind made flowers.",
    nodeId: "K-LP-E-P2",
    nodeKind: "knowledge",
    pages: ["a1p4", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-010",
    words: "Almost all the plants in this field die in winter. Their kind lives on through the seeds they drop.",
    nodeId: "K-LP-E-C5",
    nodeKind: "knowledge",
    pages: ["a2p2", "a3p5", "a4p2", "a5p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-011",
    words: "A plant that makes no flower leaves no young for the next year.",
    nodeId: "K-LP-E-C5",
    nodeKind: "knowledge",
    pages: ["a2p2", "a2p7", "a3p2", "a3p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-012",
    words: "Most young plants have the same leaf size as their parent.",
    nodeId: "K-LP-E-C6",
    nodeKind: "knowledge",
    pages: ["a2p2", "a2p7", "a3p2", "a3p5", "a4p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-013",
    words: "A plant keeps the same root size when it is moved to a new box.",
    nodeId: "K-LP-E-C8",
    nodeKind: "knowledge",
    pages: ["a2p7", "a3p2", "a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-014",
    words: "A few young plants have leaves a bit bigger or smaller than their parent's.",
    nodeId: "K-LP-E-C7",
    nodeKind: "knowledge",
    pages: ["a2p7", "a3p2", "a3p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-015",
    words: "All the young of one plant are just like each other.",
    nodeId: "MC-E-one-kind-all-same",
    nodeKind: "misconception",
    pages: ["a2p7", "a3p2", "a3p5", "a5p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-016",
    words: "A plant in the wrong light changes its leaf size to fit.",
    nodeId: "MC-E-individual-changes-to-fit",
    nodeKind: "misconception",
    pages: ["a2p7", "a3p2", "a3p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-017",
    words: "A plant keeps the same leaf size all its life.",
    nodeId: "K-LP-E-C8",
    nodeKind: "knowledge",
    pages: ["a2p7", "a3p2", "a3p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-018",
    words: "Young plants get the leaf size they need for the spot where they grow.",
    nodeId: "MC-E-young-get-what-they-need",
    nodeKind: "misconception",
    pages: ["a2p7", "a3p2", "a3p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-019",
    words: "A young plant that differs from its parent can grow well where the parent would wilt.",
    nodeId: "K-LP-E-C9",
    nodeKind: "knowledge",
    pages: ["a2p7", "a3p2", "a3p5", "a5p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-020",
    words: "Over many years, plants from one seed pack can spread to parts of a field where the first ones wilted.",
    nodeId: "K-LP-E-C9",
    nodeKind: "knowledge",
    pages: ["a3p5", "a5p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-021",
    words: "When a place changes slowly, a kind of plant there can last. When it changes fast, the kind can die out.",
    nodeId: "K-LP-E-C10",
    nodeKind: "knowledge",
    pages: ["a4p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-022",
    words: "Young plants with new leaf sizes show up because the light has changed and the plants need them.",
    nodeId: "MC-E-young-get-what-they-need",
    nodeKind: "misconception",
    pages: ["a4p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-023",
    words: "A few young plants have a new leaf size even when the light stays the same.",
    nodeId: "K-LP-E-C9",
    nodeKind: "knowledge",
    pages: ["a4p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-024",
    words: "In the model, no plant or animal changes its leaf size, roots or fur color. The group changes over many years.",
    nodeId: "K-LP-E-C8",
    nodeKind: "knowledge",
    pages: ["a4p3", "a8p4", "a9p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-025",
    words: "Counting all the plants or animals shows a change that looking at one cannot show.",
    nodeId: "K-LP-E-P2",
    nodeKind: "knowledge",
    pages: ["a8p4", "a8p6", "a9p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-026",
    words: "A plant in the wrong box changes its roots to fit that box.",
    nodeId: "MC-E-individual-changes-to-fit",
    nodeKind: "misconception",
    pages: ["a5p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-027",
    words: "Roots can decide where a plant grows well, even when the leaves look the same.",
    nodeId: "K-LP-E-C4",
    nodeKind: "knowledge",
    pages: ["a5p2", "a5p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-028",
    words: "A rabbit that goes too long without grass to eat will die.",
    nodeId: "K-LP-E-C1",
    nodeKind: "knowledge",
    pages: ["a6p2"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-029",
    words: "A rabbit that has eaten once will not get hungry again.",
    nodeId: "MC-E-one-meal-lasts",
    nodeKind: "misconception",
    pages: ["a6p2", "a6p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-030",
    words: "Grass that a rabbit eats is gone from the field.",
    nodeId: "K-LP-E-C15",
    nodeKind: "knowledge",
    pages: ["a6p2", "a6p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-031",
    words: "When more rabbits come to a field, there is less grass for each one.",
    nodeId: "K-LP-E-C11",
    nodeKind: "knowledge",
    pages: ["a6p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-032",
    words: "Rabbits leave grass for each other, so every rabbit gets enough.",
    nodeId: "MC-E-animals-share-fairly",
    nodeKind: "misconception",
    pages: ["a6p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-033",
    words: "How much rain falls decides which kinds of grass grow well.",
    nodeId: "K-LP-E-C12",
    nodeKind: "knowledge",
    pages: ["a7p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-034",
    words: "Rain helps or hurts every grass plant in the same way.",
    nodeId: "MC-E-one-kind-all-same",
    nodeKind: "misconception",
    pages: ["a7p3"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-035",
    words: "Grass plants are not all alike. Some are small and some are big.",
    nodeId: "K-LP-E-C7",
    nodeKind: "knowledge",
    pages: ["a7p3", "a7p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-036",
    words: "In this model, each rabbit eats only the grass that matches its size.",
    nodeId: "K-LP-E-C3",
    nodeKind: "knowledge",
    pages: ["a7p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-037",
    words: "In this model, the biggest rabbit can eat all three kinds of grass.",
    nodeId: "MC-E-biggest-eats-all",
    nodeKind: "misconception",
    pages: ["a7p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-038",
    words: "In the model, a small grass plant changes into big grass when the water in the ground changes.",
    nodeId: "MC-E-individual-changes-to-fit",
    nodeKind: "misconception",
    pages: ["a8p4", "a8p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-039",
    words: "Less water changes the grass first. Then the new mix of grass changes the rabbits.",
    nodeId: "K-LP-E-C13",
    nodeKind: "knowledge",
    pages: ["a8p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-040",
    words: "When the water comes back, small and medium grass grow below the dam again.",
    nodeId: "K-LP-E-C13",
    nodeKind: "knowledge",
    pages: ["a8p6"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-042",
    words: "On snow, a hawk catches brown rabbits more easily than white rabbits.",
    nodeId: "K-LP-E-C14",
    nodeKind: "knowledge",
    pages: ["a9p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-043",
    words: "Brown rabbits and white rabbits are just as easy for a hawk to catch.",
    nodeId: "MC-E-looks-do-not-matter",
    nodeKind: "misconception",
    pages: ["a9p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-044",
    words: "One hunt is enough to tell which rabbits a hawk catches most.",
    nodeId: "MC-X-single-run",
    nodeKind: "misconception",
    pages: ["a9p4"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-045",
    words: "In the model, a white rabbit turns brown when the snow melts.",
    nodeId: "MC-E-individual-changes-to-fit",
    nodeKind: "misconception",
    pages: ["a9p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-046",
    words: "As the snow melts, more brown rabbits are left, because hawks catch more of the white ones.",
    nodeId: "K-LP-E-C14",
    nodeKind: "knowledge",
    pages: ["a9p5"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-047",
    words: "A field keeps itself in balance, so no kind of animal there dies out.",
    nodeId: "MC-E-field-keeps-balance",
    nodeKind: "misconception",
    pages: ["a10p5", "a10p8", "a10p9"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-048",
    words: "Hawks die out when there are no rabbits for them to eat.",
    nodeId: "K-LP-E-C11",
    nodeKind: "knowledge",
    pages: ["a9p5", "a10p5", "a10p8", "a10p9"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-049",
    words: "Taking away one kind of living thing changes how many there are of the others.",
    nodeId: "K-LP-E-C15",
    nodeKind: "knowledge",
    pages: ["a10p5", "a10p8", "a10p9"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-050",
    words: "To find out what one kind does, change that kind and keep the rest the same.",
    nodeId: "K-LP-E-R1",
    nodeKind: "knowledge",
    pages: ["a10p5", "a10p8", "a10p9"],
    responses: ["agree", "disagree", "wonder"]
  },
  {
    id: "ST-E-051",
    words: "The plants in this field live through the winter and make flowers again the next year.",
    nodeId: "MC-E-plants-come-back",
    nodeKind: "misconception",
    pages: ["a2p2"],
    responses: ["agree", "disagree", "wonder"]
  }
];
function isDecisionCode(x) {
  if (typeof x !== "string") return false;
  const [head, ...rest] = x.split(":");
  const tail = rest.join(":");
  if (head === "pick") return /^[a-z0-9-]+$/.test(tail);
  if (head === "wait") return WAIT_REASONS.includes(tail);
  if (head === "defer") return tail === "until-boundary";
  if (head === "cancel") return CANCEL_REASONS.includes(tail);
  if (head === "route") return tail === "partner" || tail === "advisor";
  if (head === "advisor") return ADVISOR_OUTCOMES.includes(tail);
  if (head === "partner") return PARTNER_OUTCOMES.includes(tail);
  return false;
}
__name(isDecisionCode, "isDecisionCode");
var JOURNAL_CODE = /^[A-Za-z0-9:_.#@/+=-]{0,120}$/;
var isSeq = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 0, "isSeq");
function nonCodeString(x) {
  if (typeof x === "string") return JOURNAL_CODE.test(x) ? null : x;
  if (Array.isArray(x)) {
    for (const v of x) {
      const bad = nonCodeString(v);
      if (bad !== null) return bad;
    }
    return null;
  }
  if (x !== null && typeof x === "object") {
    for (const v of Object.values(x)) {
      const bad = nonCodeString(v);
      if (bad !== null) return bad;
    }
  }
  return null;
}
__name(nonCodeString, "nonCodeString");
function journalRowProblem(row, earlier) {
  if (row.schema !== INTERACTION_SCHEMA) return `unknown schema ${JSON.stringify(row.schema)}`;
  if (row.j !== earlier.length) return `journal index ${row.j} is out of order (the next index is ${earlier.length})`;
  if (!isSeq(row.atSeq)) return "atSeq is not a seq";
  const last = earlier.at(-1);
  if (last && row.atSeq < last.atSeq) return `atSeq ${row.atSeq} goes back before ${last.atSeq}`;
  if (last && (row.generation !== last.generation || row.visit !== last.visit)) return "the row belongs to another generation or visit";
  if (typeof row.eventId !== "string" || row.eventId === "") return "eventId is missing";
  if (typeof row.opportunityId !== "string" || row.opportunityId === "") return "opportunityId is missing";
  if (earlier.some((r) => r.eventId === row.eventId)) return `eventId ${row.eventId} is already used by a different row`;
  const p = row.payload;
  if (p === null || typeof p !== "object" || !INTERACTION_EVENT_TYPES.includes(p.type)) return "payload is not a known interaction event";
  const bad = nonCodeString(row);
  if (bad !== null) return `a string in the row is not a code (${bad.length} characters): rows never carry free text`;
  const mine = earlier.filter((r) => r.opportunityId === row.opportunityId);
  const beyond = /* @__PURE__ */ __name((seq, what) => seq > row.atSeq ? `${what} ${seq} is beyond the row's cutoff (atSeq ${row.atSeq})` : null, "beyond");
  switch (p.type) {
    case "boundary": {
      const b = beyond(p.cutoff.throughSeq, "the boundary's throughSeq");
      if (b) return b;
      if (p.cutoff.throughJournalIndex >= row.j) return "the boundary's journal cutoff is not before the row";
      return null;
    }
    case "detected": {
      for (const s of p.basis) {
        const b = beyond(s, "evidence reference");
        if (b) return b;
      }
      return null;
    }
    case "decision": {
      if (!isDecisionCode(p.code)) return `decision code ${JSON.stringify(p.code)} is not one of the closed codes`;
      if (typeof row.decisionId !== "string") return "a decision has no decisionId";
      if (!mine.some((r) => r.payload.type === "boundary" || r.payload.type === "detected")) return `orphan decision: opportunity ${row.opportunityId} has no boundary or detection before it`;
      const b = beyond(p.cutoff.throughSeq, "the decision's throughSeq");
      if (b) return b;
      if (p.cutoff.throughJournalIndex >= row.j) return "the decision's journal cutoff is not before the row";
      return null;
    }
    case "exchange":
      return typeof row.exchangeId === "string" ? null : "an exchange has no exchangeId";
    case "delivery": {
      if (typeof row.episodeId !== "string") return "a delivery has no episodeId";
      if (earlier.some((r) => r.episodeId === row.episodeId && r.payload.type === "closure")) return `episode ${row.episodeId} is already closed`;
      return p.nativeSeq === null ? null : beyond(p.nativeSeq, "the delivery's native seq");
    }
    case "closure": {
      if (typeof row.episodeId !== "string") return "a closure has no episodeId";
      const episode = earlier.filter((r) => r.episodeId === row.episodeId);
      if (episode.some((r) => r.payload.type === "closure")) return `a second terminal event for episode ${row.episodeId}`;
      if (!episode.some((r) => r.payload.type === "delivery")) return `episode ${row.episodeId} has no delivery to close`;
      return null;
    }
    case "withdrawal":
      if (!isDecisionCode(p.code)) return `withdrawal code ${JSON.stringify(p.code)} is not one of the closed codes`;
      return mine.some((r) => r.payload.type === "withdrawal") ? `opportunity ${row.opportunityId} is already withdrawn` : null;
    case "learner":
      return beyond(p.seq, "the learner action's seq");
    case "interpretation":
      if (p.rubric === NTO_RUBRIC) {
        if (row.episodeId === void 0) return "an observed-act interpretation names no episode";
        if (!Array.isArray(p.codes) || p.codes.length === 0) return "an observed-act interpretation carries no code";
        if (!earlier.some((r) => r.episodeId === row.episodeId && r.payload.type === "delivery")) return `episode ${row.episodeId} has no delivery to interpret`;
      }
      return beyond(p.effectiveCutoff.throughSeq, "the interpretation's throughSeq");
    default:
      return null;
  }
}
__name(journalRowProblem, "journalRowProblem");
var GUIDANCE_API_BASE = "/api/guidance";
var GUIDANCE_API = "hazbot-guidance";
var GUIDANCE_API_VERSION = 1;
var REVIEW_CODE_HEADER = "X-Guidance-Review-Code";
var ARMS = ["wait", "glance"];
var DEFAULT_BUDGET_MICRO_USD = 1e7;
var TURN_PRICE_MICRO_USD = 5e4;
var GUIDANCE_CAPS = { journalBody: 256 * 1024, journalRows: 200, journalStored: 5e3, smallBody: 4 * 1024 };
var HttpError = (_a = class extends Error {
  constructor(status, message, body = {}) {
    super(message);
    __publicField(this, "status");
    __publicField(this, "body");
    this.status = status;
    this.body = body;
  }
}, __name(_a, "HttpError"), _a);
var JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
var send = /* @__PURE__ */ __name((status, body) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS }), "send");
async function readJson(req, cap) {
  const declared = Number(req.headers.get("content-length") ?? "NaN");
  if (Number.isFinite(declared) && declared > cap) throw new HttpError(413, `body over ${cap} bytes`);
  const text = await req.text();
  if (new TextEncoder().encode(text).byteLength > cap) throw new HttpError(413, `body over ${cap} bytes`);
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "the body is not JSON");
  }
}
__name(readJson, "readJson");
var isRecord = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isAlias = /* @__PURE__ */ __name((x) => typeof x === "string" && x.length >= 1 && x.length <= 80 && JOURNAL_CODE.test(x), "isAlias");
function sameCode(a, b) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
__name(sameCode, "sameCode");
var reviewCodeSet = /* @__PURE__ */ __name((env) => typeof env.GUIDANCE_REVIEW_CODE === "string" && env.GUIDANCE_REVIEW_CODE.length >= 8, "reviewCodeSet");
function requireReviewer(req, env) {
  const given = req.headers.get(REVIEW_CODE_HEADER);
  if (!reviewCodeSet(env) || given === null || !sameCode(given, env.GUIDANCE_REVIEW_CODE)) throw new HttpError(401, "the reviewer code is missing or wrong", { error: "review-code" });
}
__name(requireReviewer, "requireReviewer");
var budgetLimit = /* @__PURE__ */ __name((env) => {
  const n = Number(env.FL_BUDGET_MICRO_USD);
  return env.FL_BUDGET_MICRO_USD !== void 0 && Number.isInteger(n) && n >= 0 ? n : DEFAULT_BUDGET_MICRO_USD;
}, "budgetLimit");
async function spent(db) {
  const row = await db.prepare("SELECT COALESCE(SUM(micro_usd), 0) AS total FROM guidance_ledger").first();
  return row?.total ?? 0;
}
__name(spent, "spent");
function createEdgeGuidanceApi(o = {}) {
  const now = o.now ?? (() => Date.now());
  const random = o.random ?? (() => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
  async function config(env) {
    let budget = null;
    try {
      const limit = budgetLimit(env);
      const used = await spent(env.DB);
      budget = { limitMicroUsd: limit, spentMicroUsd: used, remainingMicroUsd: Math.max(0, limit - used) };
    } catch {
      budget = null;
    }
    return send(200, {
      api: GUIDANCE_API,
      version: GUIDANCE_API_VERSION,
      modes: GUIDANCE_MODES,
      delivery: env.GUIDANCE_DELIVERY === "true",
      reviewCode: reviewCodeSet(env) ? "required" : "unset",
      arms: ARMS,
      live: { learn: liveLearnProblem(env) === null },
      // Unit C1: which stand-in answers `POST /api/guidance/choose` and whether it can (GuidanceOptions.chooser).
      ...o.chooser ? { chooser: o.chooser(env) } : {},
      turnPriceMicroUsd: TURN_PRICE_MICRO_USD,
      budget
    });
  }
  __name(config, "config");
  async function journal(req, env) {
    const body = await readJson(req, GUIDANCE_CAPS.journalBody);
    if (!isRecord(body) || !Array.isArray(body.rows)) throw new HttpError(400, "the body is not { rows: [...] }");
    const rows = body.rows;
    if (rows.length === 0 || rows.length > GUIDANCE_CAPS.journalRows) throw new HttpError(400, `1 to ${GUIDANCE_CAPS.journalRows} rows at a time`);
    const first = rows[0];
    if (!isRecord(first) || !isAlias(first.generation) || !isAlias(first.visit)) throw new HttpError(400, "a row names no generation or visit");
    const { generation, visit } = first;
    for (const r of rows) {
      if (!isRecord(r) || r.schema !== INTERACTION_SCHEMA || r.generation !== generation || r.visit !== visit || !Number.isInteger(r.j)) throw new HttpError(400, "the rows are not one journal's interaction.v1 rows");
    }
    const stored = await env.DB.prepare("SELECT j, line FROM guidance_journal WHERE generation = ? AND visit = ? ORDER BY j").bind(generation, visit).all();
    const held = stored.results.map((r) => JSON.parse(r.line));
    const lines = stored.results.map((r) => r.line);
    const fresh = [];
    let already = 0;
    for (const r of rows) {
      const line = JSON.stringify(r);
      if (r.j < held.length + fresh.length) {
        const mine = r.j < held.length ? lines[r.j] : JSON.stringify(fresh[r.j - held.length]);
        if (mine !== line) throw new HttpError(409, `row ${r.j} differs from the row held at that index`, { error: "diverged", length: held.length });
        already++;
        continue;
      }
      const problem = journalRowProblem(r, [...held, ...fresh]);
      if (problem !== null) throw new HttpError(r.j > held.length + fresh.length ? 409 : 400, `row ${r.j} refused: ${problem}`, { error: r.j > held.length + fresh.length ? "gap" : "bad-row", length: held.length });
      fresh.push(r);
    }
    if (held.length + fresh.length > GUIDANCE_CAPS.journalStored) throw new HttpError(413, `a journal holds at most ${GUIDANCE_CAPS.journalStored} rows`);
    if (fresh.length > 0) {
      const at = now();
      try {
        await env.DB.batch(fresh.map((r) => env.DB.prepare("INSERT INTO guidance_journal (generation, visit, j, line, at) VALUES (?, ?, ?, ?, ?)").bind(generation, visit, r.j, JSON.stringify(r), at)));
      } catch {
        throw new HttpError(409, "another writer appended first", { error: "diverged", length: held.length });
      }
    }
    return send(200, { ok: true, appended: fresh.length, already, length: held.length + fresh.length });
  }
  __name(journal, "journal");
  async function assignment(req, env) {
    const body = await readJson(req, GUIDANCE_CAPS.smallBody);
    if (!isRecord(body) || !isAlias(body.learner)) throw new HttpError(400, "the body names no learner alias");
    const learner = body.learner;
    const forced = ARMS.includes(env.GUIDANCE_ARM ?? "") ? env.GUIDANCE_ARM : null;
    const drawn = forced ?? (random() < 0.5 ? "wait" : "glance");
    await env.DB.prepare("INSERT INTO guidance_assignments (learner, arm, at) VALUES (?, ?, ?) ON CONFLICT (learner) DO NOTHING").bind(learner, drawn, now()).run();
    const row = await env.DB.prepare("SELECT arm, at FROM guidance_assignments WHERE learner = ?").bind(learner).first();
    if (!row) throw new HttpError(500, "the assignment could not be read back");
    return send(200, { ok: true, learner, arm: row.arm, at: row.at });
  }
  __name(assignment, "assignment");
  return /* @__PURE__ */ __name(async function edgeGuidanceApi(req, env) {
    try {
      const { pathname } = new URL(req.url);
      if (!pathname.startsWith(`${GUIDANCE_API_BASE}/`)) return send(404, { error: "not-found" });
      const name = pathname.slice(GUIDANCE_API_BASE.length + 1);
      if (name === "config") {
        if (req.method !== "GET") throw new HttpError(405, "config is read with GET");
        return await config(env);
      }
      if (name === "journal" && req.method === "GET") {
        requireReviewer(req, env);
        const q = new URL(req.url).searchParams;
        const [generation, visit] = [q.get("generation"), q.get("visit")];
        if (!isAlias(generation) || !isAlias(visit)) throw new HttpError(400, "generation and visit are needed, as aliases");
        const stored = await env.DB.prepare("SELECT line FROM guidance_journal WHERE generation = ? AND visit = ? ORDER BY j").bind(generation, visit).all();
        return send(200, { ok: true, rows: stored.results.map((r) => JSON.parse(r.line)) });
      }
      if (name === "journal" || name === "assignment") {
        if (req.method !== "POST") throw new HttpError(405, `${name} takes POST`);
        requireReviewer(req, env);
        return name === "journal" ? await journal(req, env) : await assignment(req, env);
      }
      const other = o.more ? await o.more(name, req, env, { now }) : null;
      return other ?? send(404, { error: "not-found" });
    } catch (e) {
      if (e instanceof HttpError) return send(e.status, { error: "refused", message: e.message, ...e.body });
      return send(500, { error: "server" });
    }
  }, "edgeGuidanceApi");
}
__name(createEdgeGuidanceApi, "createEdgeGuidanceApi");
var FL_ORIGIN = "https://developers-api.foreverlearning.ai";
function liveLearnProblem(env) {
  if (env.FL_LIVE_ENABLED !== "true") return "flag";
  const key = env.FL_API_KEY ?? "";
  if (key.length < 20 || /your|placeholder|paste|example|xxxx|<|>|\s/i.test(key)) return "key";
  if ((env.FL_BASE_URL ?? "") !== FL_ORIGIN) return "origin";
  return null;
}
__name(liveLearnProblem, "liveLearnProblem");
var CHOOSER_REASONS = [
  "leave-the-learner-to-it",
  "help-was-just-given",
  "direct-attention-to-evidence",
  "elicit-an-observation",
  "elicit-an-explanation",
  "offer-a-rival-idea",
  "prompt-a-comparison",
  "nothing-suitable-on-the-menu",
  "other"
];
var isRecord2 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
function checkAnswer(raw, menu) {
  let x = raw;
  if (typeof x === "string") {
    try {
      x = JSON.parse(x);
    } catch {
      return { ok: false, why: "not-json" };
    }
  }
  if (!isRecord2(x)) return { ok: false, why: "not-an-object" };
  const keys = Object.keys(x).sort();
  if (keys.length !== 2 || keys[0] !== "choice" || keys[1] !== "reason") return { ok: false, why: "not-exactly-choice-and-reason" };
  if (typeof x.choice !== "string") return { ok: false, why: "choice-is-not-one-option" };
  if (!menu.options.some((o) => o.id === x.choice)) return { ok: false, why: "option-not-on-the-menu" };
  if (typeof x.reason !== "string" || !CHOOSER_REASONS.includes(x.reason)) return { ok: false, why: "reason-not-in-the-closed-list" };
  return { ok: true, answer: { choice: x.choice, reason: x.reason } };
}
__name(checkAnswer, "checkAnswer");
var looked = /* @__PURE__ */ __name((s) => s.graph.lookedAtSinceLatestRun === "student" || s.graph.lookedAtSinceLatestRun === "student-and-system", "looked");
var committed = /* @__PURE__ */ __name((s) => s.claims.filter((c) => c.committed), "committed");
var cites = /* @__PURE__ */ __name((s) => committed(s).some((c) => c.citesRuns.length + c.citesSaved.length > 0) || (s.storyboard?.frames ?? []).some((f) => f.kind === "claim" && f.saved.length > 0), "cites");
var SCRIPTED_TABLE = [
  // Help that is still open, or that the learner just put away: say nothing more.
  { name: "help-open-or-declined", when: /* @__PURE__ */ __name((s) => s.priorHelp.some((h) => h.ended === "still-open") || s.priorHelp.at(-1)?.ended === "declined", "when"), want: [], reason: "help-was-just-given" },
  // A run has ended and nobody has looked at its graph: point toward it, without words.
  { name: "run-end/not-looked", when: /* @__PURE__ */ __name((s) => s.moment === "run-end" && s.graph.available && !looked(s), "when"), want: [{ form: "gesture", target: "graph-tab" }], reason: "direct-attention-to-evidence" },
  // A run has ended, the learner has looked, and there is a claim: a rival idea to weigh, else a question.
  { name: "run-end/looked/claim", when: /* @__PURE__ */ __name((s) => s.moment === "run-end" && looked(s) && committed(s).length > 0, "when"), want: [{ form: "sign" }, { form: "question" }], reason: "offer-a-rival-idea" },
  // A run has ended and the learner has looked: ask what they see.
  { name: "run-end/looked", when: /* @__PURE__ */ __name((s) => s.moment === "run-end" && looked(s), "when"), want: [{ form: "question" }, { form: "sign" }], reason: "elicit-an-observation" },
  // A run has ended on a page with no graph signal and no claim yet: three ideas to choose among.
  { name: "run-end/no-graph/no-claim", when: /* @__PURE__ */ __name((s) => s.moment === "run-end" && !s.graph.available && committed(s).length === 0, "when"), want: [{ form: "triad" }], reason: "offer-a-rival-idea" },
  // A claim was just committed and cites nothing: toward the saved runs, without words.
  { name: "claim-commit/uncited", when: /* @__PURE__ */ __name((s) => s.moment === "claim-commit" && committed(s).length > 0 && !cites(s), "when"), want: [{ form: "gesture", target: "saved-runs-shelf" }, { form: "question" }], reason: "direct-attention-to-evidence" },
  // A claim was just committed and cites a run: ask for the reasoning, else a rival idea.
  { name: "claim-commit/cited", when: /* @__PURE__ */ __name((s) => s.moment === "claim-commit" && cites(s), "when"), want: [{ form: "question" }, { form: "sign" }], reason: "elicit-an-explanation" },
  // The story was just edited and holds two or more frames: toward the frames; else a question.
  { name: "story-review/frames", when: /* @__PURE__ */ __name((s) => s.moment === "story-review" && (s.storyboard?.frames.length ?? 0) >= 2, "when"), want: [{ form: "gesture", target: "story-frames" }, { form: "question" }], reason: "prompt-a-comparison" },
  // The story was just edited and holds a claim that cites nothing: toward the saved runs.
  { name: "story-review/uncited", when: /* @__PURE__ */ __name((s) => s.moment === "story-review" && committed(s).length > 0 && !cites(s), "when"), want: [{ form: "gesture", target: "saved-runs-shelf" }], reason: "direct-attention-to-evidence" }
];
function scriptedChoice(request) {
  const { state, menu } = request;
  const row = SCRIPTED_TABLE.find((r) => r.when(state));
  if (!row) return { choice: "wait", reason: "leave-the-learner-to-it", row: "no-row" };
  for (const w of row.want) {
    const option = menu.options.find((o) => o.form === w.form && (w.target === void 0 || o.target === w.target));
    if (option) return { choice: option.id, reason: row.reason, row: row.name };
  }
  return { choice: "wait", reason: row.want.length === 0 ? row.reason : "nothing-suitable-on-the-menu", row: row.name };
}
__name(scriptedChoice, "scriptedChoice");
var SCRIPTED_CHOOSER = "scripted";
var GUIDANCE_CATALOG = {
  "shapes": {
    "schema": "guidance.shapes.v1",
    "version": 1,
    "shapes": [
      {
        "id": "choosing-an-investigation",
        "version": 1,
        "practices": [
          "plan",
          "predict"
        ],
        "purpose": "The learner decides what to find out before a trial fixes it.",
        "studentResponsibility": "Choose the question or prediction; nobody supplies it.",
        "prerequisites": [],
        "alternatives": [
          "learning what the controls do",
          "free exploration with no question yet"
        ],
        "evidenceFor": [
          "the learner elected to plan",
          "a question surface exists"
        ],
        "evidenceAgainst": [
          "a trial has already started",
          "a prediction already exists"
        ],
        "validPaths": [
          "write a question",
          "choose a suggested question",
          "explore first and ask later"
        ],
        "stopOrFade": [
          "a question or prediction is set",
          "the learner starts a trial"
        ],
        "transferQuestion": "On a later investigation, does the learner seek evidence that could tell two answers apart?"
      },
      {
        "id": "competing-explanations",
        "version": 1,
        "practices": [
          "isolate",
          "reconsider"
        ],
        "purpose": "Two things changed; the learner works out what would tell the explanations apart.",
        "studentResponsibility": "Decide which comparison supports the causal claim.",
        "prerequisites": [],
        "alternatives": [
          "deliberate optimization",
          "illustrating extremes",
          "testing an interaction on purpose"
        ],
        "evidenceFor": [
          "a confirmed causal question",
          "a focal factor and a second relevant factor changed between compared runs"
        ],
        "evidenceAgainst": [
          "a stated design or optimization goal",
          "a discriminating test already under way",
          "an unknown setting that prevents comparison"
        ],
        "validPaths": [
          "use an existing clean comparison",
          "run a new test",
          "narrow the claim"
        ],
        "stopOrFade": [
          "the learner starts a discriminating test",
          "the learner narrows or revises the claim"
        ],
        "transferQuestion": "Does the control of variables carry from wind and slope to rainfall and ground conditions?"
      },
      {
        "id": "overlooking-available-evidence",
        "version": 1,
        "practices": [
          "inspect",
          "cite"
        ],
        "purpose": "Evidence the learner made is available and unused.",
        "studentResponsibility": "Open, read and cite it; reading it is the learner's.",
        "prerequisites": [],
        "alternatives": [
          "the learner already used another representation",
          "the learner is still running trials"
        ],
        "evidenceFor": [
          "a completed interpretable comparison or a relevant saved run",
          "no observed use of the available representation"
        ],
        "evidenceAgainst": [
          "the representation was already inspected",
          "another view is in use",
          "inspection telemetry is missing"
        ],
        "validPaths": [
          "open the graph",
          "compare run cards",
          "cite a saved run",
          "use the map view"
        ],
        "stopOrFade": [
          "the learner opens or cites the evidence",
          "a new trial begins"
        ],
        "transferQuestion": "On a later comparison, does the learner consult the evidence unprompted?"
      },
      {
        "id": "linking-observation-to-inference",
        "version": 1,
        "practices": [
          "connect",
          "reconsider"
        ],
        "purpose": "A claim cites an observation; the learner says how it bears on the claim.",
        "studentResponsibility": "Supply the warrant.",
        "prerequisites": [
          "overlooking-available-evidence"
        ],
        "alternatives": [
          "the explanation already addresses it",
          "the learner is still composing"
        ],
        "evidenceFor": [
          "a committed claim with a cited observation",
          "a current, reliable reading that the warrant is absent"
        ],
        "evidenceAgainst": [
          "no reliable reading of the claim's words",
          "an uncommitted draft"
        ],
        "validPaths": [
          "revise the justification",
          "add a second observation",
          "narrow the claim"
        ],
        "stopOrFade": [
          "a revised justification is committed"
        ],
        "transferQuestion": "On a new claim, does an observation support the inference without a prompt?"
      },
      {
        "id": "reconciling-representations",
        "version": 1,
        "practices": [
          "synthesize"
        ],
        "purpose": "A story holds a claim and contrasting results; the learner explains the difference between them.",
        "studentResponsibility": "Explain what the contrast shows, including evidence against.",
        "prerequisites": [
          "overlooking-available-evidence"
        ],
        "alternatives": [
          "the frames are a record, not yet an argument",
          "the learner is still assembling"
        ],
        "evidenceFor": [
          "a reviewed story with a linked claim",
          "two or more selected frames with meaningfully different results"
        ],
        "evidenceAgainst": [
          "items only in the drawer",
          "a removed block",
          "an uncommitted edit"
        ],
        "validPaths": [
          "add an explaining frame",
          "annotate the contrast",
          "revise the claim"
        ],
        "stopOrFade": [
          "the story is revised",
          "the learner returns to running trials"
        ],
        "transferQuestion": "Does a later story explain a difference rather than list results?"
      },
      {
        "id": "calibrating-uncertainty",
        "version": 1,
        "practices": [
          "replicate"
        ],
        "purpose": "A frequency or reliability question rests on too few matched trials.",
        "studentResponsibility": "Judge how sure the evidence allows them to be.",
        "prerequisites": [],
        "alternatives": [
          "identical outcomes are a legitimate sample",
          "the learner is already repeating"
        ],
        "evidenceFor": [
          "a frequency question",
          "one matched complete trial"
        ],
        "evidenceAgainst": [
          "matched trials already exist",
          "trials are incomplete"
        ],
        "validPaths": [
          "repeat the trial",
          "qualify the conclusion"
        ],
        "stopOrFade": [
          "a matched run exists",
          "the claim is qualified"
        ],
        "transferQuestion": "Does a later forecast state warranted uncertainty?"
      },
      {
        "id": "evaluating-a-design",
        "version": 1,
        "practices": [
          "baseline"
        ],
        "purpose": "A mitigation is judged without an untreated case to compare with.",
        "studentResponsibility": "Decide whether the design did better than doing nothing.",
        "prerequisites": [],
        "alternatives": [
          "several simultaneous changes are a legitimate design",
          "a baseline already exists"
        ],
        "evidenceFor": [
          "a mitigation objective",
          "an intervention run with no comparable reference"
        ],
        "evidenceAgainst": [
          "a reference case exists",
          "no comparison is intended"
        ],
        "validPaths": [
          "retrieve an untreated run",
          "create one",
          "state the tradeoff"
        ],
        "stopOrFade": [
          "a reference comparison is made"
        ],
        "transferQuestion": "Does a later design justify its tradeoffs against a reference?"
      }
    ]
  },
  "bindings": {
    "schema": "guidance.bindings.v1",
    "version": 1,
    "rules": [
      {
        "id": "plan",
        "version": 1,
        "practice": "plan",
        "boundary": "planning-entered",
        "ct": "1.1",
        "enabled": false,
        "requires": [
          "elected-to-plan",
          "no-question-set",
          "question-surface-exists"
        ],
        "waitWhen": [
          "free-exploration",
          "several-plausible-aims"
        ],
        "invalidatedBy": [
          "question-set",
          "trial-started"
        ],
        "moves": [
          "wait",
          "invite-a-question"
        ],
        "observe": {
          "immediate": "question-set-or-refined",
          "later": null
        }
      },
      {
        "id": "predict",
        "version": 1,
        "practice": "predict",
        "boundary": "planning-before-trial",
        "ct": "1.3",
        "enabled": false,
        "requires": [
          "explicit-causal-focus",
          "prediction-possible"
        ],
        "waitWhen": [
          "trial-started",
          "prediction-exists"
        ],
        "invalidatedBy": [
          "trial-started",
          "prediction-saved"
        ],
        "moves": [
          "wait"
        ],
        "observe": {
          "immediate": "prediction-saved-before-start",
          "later": null
        }
      },
      {
        "id": "isolate",
        "version": 1,
        "practice": "isolate",
        "boundary": "run-review",
        "ct": "2.2",
        "enabled": true,
        "requires": [
          "goal-confirmed-causal",
          "focal-factor-changed",
          "second-relevant-factor-changed",
          "runs-comparable"
        ],
        "waitWhen": [
          "goal-optimization",
          "goal-uncertain",
          "illustrative-contrast",
          "uncertain-confound",
          "self-correction-under-way"
        ],
        "invalidatedBy": [
          "new-run",
          "goal-revised",
          "claim-revised"
        ],
        "moves": [
          "wait",
          "identify-extra-difference"
        ],
        "observe": {
          "immediate": "factor-isolated-by-existing-or-new-comparison",
          "later": "later-claim-controls-alternatives"
        }
      },
      {
        "id": "inspect",
        "version": 1,
        "practice": "inspect",
        "boundary": "run-review",
        "ct": "3.2",
        "enabled": true,
        "requires": [
          "goal-confirmed-aligned",
          "completed-interpretable-contrast",
          "graph-available",
          "graph-not-inspected-for-contrast"
        ],
        "waitWhen": [
          "graph-telemetry-missing",
          "graph-already-inspected",
          "alternative-representation-in-use",
          "goal-uncertain"
        ],
        "invalidatedBy": [
          "new-run",
          "student-opened-graph",
          "goal-revised",
          "editing"
        ],
        "moves": [
          "wait",
          "glance-graph-tab"
        ],
        "observe": {
          "immediate": "student-opens-graph",
          "later": "justified-claim-about-comparison"
        }
      },
      {
        "id": "cite",
        "version": 1,
        "practice": "cite",
        "boundary": "committed-claim-review",
        "ct": "3.2",
        "enabled": true,
        "requires": [
          "claim-committed",
          "relevant-saved-result-exists",
          "no-current-citation"
        ],
        "waitWhen": [
          "claim-draft",
          "evidence-already-linked",
          "relevance-uncertain",
          "drawer-only"
        ],
        "invalidatedBy": [
          "claim-revised",
          "evidence-detached",
          "editing",
          "new-run"
        ],
        "moves": [
          "wait",
          "indicate-evidence-shelf",
          "ask-which-run"
        ],
        "observe": {
          "immediate": "relevant-link-added",
          "later": "citation-is-accurate"
        }
      },
      {
        "id": "connect",
        "version": 1,
        "practice": "connect",
        "boundary": "claim-review",
        "ct": "3.2",
        "enabled": false,
        "requires": [
          "claim-committed",
          "observation-cited",
          "warrant-reading-absent-and-reliable"
        ],
        "waitWhen": [
          "composing",
          "unsupported-inference",
          "explanation-already-addresses"
        ],
        "invalidatedBy": [
          "claim-revised",
          "editing"
        ],
        "moves": [
          "wait",
          "ask-how-it-bears"
        ],
        "observe": {
          "immediate": "justification-revised",
          "later": "unprompted-warrant-on-new-claim"
        }
      },
      {
        "id": "synthesize",
        "version": 1,
        "practice": "synthesize",
        "boundary": "storyboard-review",
        "ct": "2.1",
        "enabled": true,
        "requires": [
          "story-has-linked-claim",
          "two-selected-frames-contrast",
          "story-reviewed"
        ],
        "waitWhen": [
          "drawer-only",
          "block-removed",
          "uncommitted-edit",
          "need-uncertain"
        ],
        "invalidatedBy": [
          "claim-revised",
          "evidence-detached",
          "editing",
          "frame-removed"
        ],
        "moves": [
          "wait",
          "invite-frame-comparison"
        ],
        "observe": {
          "immediate": "story-revised",
          "later": "story-explains-the-difference"
        }
      },
      {
        "id": "reconsider",
        "version": 1,
        "practice": "reconsider",
        "boundary": "reflection-or-sibling-turn",
        "ct": "3.1",
        "enabled": false,
        "requires": [
          "claim-stated",
          "checked-counterexample-bears"
        ],
        "waitWhen": [
          "intentional-contrast",
          "evidence-unresolved",
          "sibling-already-asking"
        ],
        "invalidatedBy": [
          "claim-revised",
          "new-run"
        ],
        "moves": [
          "wait",
          "surface-a-rival",
          "debate-a-counterclaim"
        ],
        "observe": {
          "immediate": "claim-explained-narrowed-or-defended",
          "later": null
        }
      },
      {
        "id": "replicate",
        "version": 1,
        "practice": "replicate",
        "boundary": "reflection",
        "ct": "2.2",
        "enabled": false,
        "requires": [
          "frequency-question",
          "one-matched-trial"
        ],
        "waitWhen": [
          "already-repeating",
          "matched-trial-unexamined"
        ],
        "invalidatedBy": [
          "new-run",
          "claim-revised"
        ],
        "moves": [
          "wait"
        ],
        "observe": {
          "immediate": "matched-run-or-qualified-claim",
          "later": null
        }
      },
      {
        "id": "baseline",
        "version": 1,
        "practice": "baseline",
        "boundary": "design-review",
        "ct": "2.2",
        "enabled": false,
        "requires": [
          "mitigation-objective",
          "intervention-without-baseline"
        ],
        "waitWhen": [
          "baseline-exists",
          "no-comparison-intended"
        ],
        "invalidatedBy": [
          "new-run",
          "goal-revised"
        ],
        "moves": [
          "wait"
        ],
        "observe": {
          "immediate": "reference-case-compared",
          "later": null
        }
      }
    ],
    "bindings": [
      {
        "id": "B-W-inspect-a2p3",
        "version": 1,
        "rule": "inspect",
        "shape": "overlooking-available-evidence",
        "sim": "wildfire-model",
        "task": "a2p3",
        "matrix": {
          "revision": "wildfire-model@49c90f58",
          "row": "unreviewed"
        },
        "capabilities": [
          "graph",
          "graphControl",
          "runs"
        ],
        "sources": [
          "engine facts: target variable, contrast, run outcome, graph opened"
        ],
        "units": "burned acres by zone over model hours",
        "comparability": "two zones of one run, or two completed runs, differing in the target variable",
        "missingData": "no graph telemetry: wait:missing-evidence. No confirmed goal: wait:goal-uncertain.",
        "studentFiguresOut": "What the graph shows about the comparison they set up.",
        "cases": [
          {
            "id": "wildfire-a2p3-base",
            "kind": "positive",
            "expect": "pick:glance-graph-tab"
          },
          {
            "id": "wildfire-a2p3-inspected",
            "kind": "negative",
            "expect": "wait:already-inspected"
          },
          {
            "id": "wildfire-a2p3-new-run",
            "kind": "negative",
            "expect": "cancel:new-run"
          },
          {
            "id": "wildfire-a2p3-alternative",
            "kind": "silence",
            "expect": "wait:alternative-representation"
          },
          {
            "id": "wildfire-a2p3-goal-uncertain",
            "kind": "unknown",
            "expect": "wait:goal-uncertain"
          }
        ]
      },
      {
        "id": "B-W-isolate-a2p3",
        "version": 1,
        "rule": "isolate",
        "shape": "competing-explanations",
        "sim": "wildfire-model",
        "task": "a2p3",
        "matrix": {
          "revision": "wildfire-model@49c90f58",
          "row": "unreviewed"
        },
        "capabilities": [
          "runs"
        ],
        "sources": [
          "engine facts: setups of compared runs, stated goal"
        ],
        "units": "settings by zone",
        "comparability": "two completed runs whose setups differ in the focal factor and one other relevant factor",
        "missingData": "an unknown setting on either run: wait:missing-evidence.",
        "studentFiguresOut": "Which factor the difference in outcome can be put down to.",
        "cases": [
          {
            "id": "wind-slope-isolation",
            "kind": "positive",
            "expect": "pick:identify-extra-difference"
          },
          {
            "id": "wind-slope-optimization",
            "kind": "silence",
            "expect": "wait:goal-optimization"
          },
          {
            "id": "wind-slope-goal-uncertain",
            "kind": "unknown",
            "expect": "wait:goal-uncertain"
          },
          {
            "id": "wind-slope-new-test",
            "kind": "negative",
            "expect": "cancel:new-run"
          }
        ]
      },
      {
        "id": "B-F-cite-claim",
        "version": 1,
        "rule": "cite",
        "shape": "overlooking-available-evidence",
        "sim": "flooding-model",
        "task": "open",
        "matrix": {
          "revision": "unreviewed",
          "row": "unreviewed"
        },
        "capabilities": [
          "runs",
          "claims",
          "savedRuns"
        ],
        "sources": [
          "record: thinking, claim-attached, claim-detached, saved, attachment"
        ],
        "units": "run cards and claim versions",
        "comparability": "a saved run whose page and view the claim's statement can be revealed on",
        "missingData": "no committed claim: wait:no-claim. Saved items only in the drawer: wait:drawer-only.",
        "studentFiguresOut": "Which of their runs bears on their claim.",
        "cases": [
          {
            "id": "flood-storyboard-cite",
            "kind": "positive",
            "expect": "pick:indicate-evidence-shelf"
          },
          {
            "id": "flood-storyboard-drawer-only",
            "kind": "silence",
            "expect": "wait:drawer-only"
          },
          {
            "id": "flood-storyboard-no-claim",
            "kind": "unknown",
            "expect": "wait:no-claim"
          },
          {
            "id": "flood-storyboard-claim-revised",
            "kind": "negative",
            "expect": "cancel:claim-revised"
          }
        ]
      },
      {
        "id": "B-F-synthesize-storyboard",
        "version": 1,
        "rule": "synthesize",
        "shape": "reconciling-representations",
        "sim": "flooding-model",
        "task": "open",
        "matrix": {
          "revision": "unreviewed",
          "row": "unreviewed"
        },
        "capabilities": [
          "storyboard",
          "claims",
          "savedRuns"
        ],
        "sources": [
          "record: storyboard ops folded to the current document; claim links"
        ],
        "units": "storyboard frames and their run references",
        "comparability": "two frames on the story (not the drawer) whose runs differ in outcome, with a claim linked to at least one",
        "missingData": "frames only in the drawer: wait:drawer-only. An uncommitted edit: cancel:editing.",
        "studentFiguresOut": "What the difference between the frames shows about their claim.",
        "cases": [
          {
            "id": "flood-storyboard-synthesize",
            "kind": "positive",
            "expect": "pick:invite-frame-comparison"
          },
          {
            "id": "flood-storyboard-drawer-only",
            "kind": "silence",
            "expect": "wait:drawer-only"
          },
          {
            "id": "flood-storyboard-evidence-detached",
            "kind": "negative",
            "expect": "cancel:evidence-detached"
          },
          {
            "id": "flood-storyboard-editing",
            "kind": "negative",
            "expect": "cancel:editing"
          },
          {
            "id": "flood-storyboard-missing-frames",
            "kind": "unknown",
            "expect": "wait:missing-evidence"
          }
        ]
      }
    ]
  },
  "moves": {
    "schema": "guidance.moves.v1",
    "version": 1,
    "moves": [
      {
        "id": "wait",
        "version": 1,
        "family": "silence",
        "assistance": 0,
        "purpose": "Leave the learner to it. Recorded as a decision, never as a failure.",
        "realizations": [
          {
            "id": "wait",
            "presenter": "none",
            "channel": "none",
            "native": null,
            "wording": null,
            "nto": null,
            "sims": [
              "wildfire-model",
              "flooding-model"
            ],
            "apV1": "no_reply",
            "status": "reviewed"
          }
        ]
      },
      {
        "id": "glance-graph-tab",
        "version": 1,
        "family": "gesture",
        "assistance": 1,
        "purpose": "Draw the eye to the graph tab once: Hazbot goes to the tab and points at it, and the tab pulses (the ladder's rung 2, indicate). Does not open the graph. (The owner, 2026-12-18: rung 2; at rung 1 the glance could not be seen.)",
        "realizations": [
          {
            "id": "glance-graph-tab",
            "presenter": "hazbot",
            "channel": "wordless",
            "native": "ladder:graph-tab",
            "nativeCeiling": 2,
            "wording": null,
            "nto": null,
            "sims": [
              "wildfire-model"
            ],
            "apV1": "highlight",
            "status": "reviewed",
            "menuPurpose": "Hazbot goes to the Graph tab and points at it, without opening it, so the learner may look at the graph of this run."
          }
        ]
      },
      {
        "id": "identify-extra-difference",
        "version": 1,
        "family": "question",
        "assistance": 3,
        "purpose": "Ask what else changed between two runs. Does not name the factor.",
        "realizations": [
          {
            "id": "glance-setup-button",
            "presenter": "hazbot",
            "channel": "wordless",
            "native": "ladder:setup-button",
            "nativeCeiling": 1,
            "wording": null,
            "nto": null,
            "sims": [
              "wildfire-model"
            ],
            "apV1": "highlight",
            "status": "reviewed",
            "menuPurpose": "Hazbot glances at the Setup button, where the settings can be seen and changed, without saying what differs between runs."
          },
          {
            "id": "ask-what-else-changed",
            "presenter": "activity",
            "channel": "words",
            "native": "policy:row-3",
            "wording": null,
            "nto": "PROMPTING_NEXT_STEP",
            "sims": [
              "wildfire-model"
            ],
            "apV1": null,
            "status": "proposed"
          }
        ]
      },
      {
        "id": "indicate-evidence-shelf",
        "version": 1,
        "family": "gesture",
        "assistance": 1,
        "purpose": "Draw the eye to the saved runs once. Does not attach anything.",
        "realizations": [
          {
            "id": "glance-evidence-shelf",
            "presenter": "hazbot",
            "channel": "wordless",
            "native": "attend:hazbot",
            "wording": null,
            "nto": null,
            "sims": [
              "flooding-model"
            ],
            "apV1": "highlight",
            "status": "reviewed",
            "menuPurpose": "Hazbot goes to the shelf of saved runs and points at it, without attaching anything, so the learner may find a run that bears on their claim."
          }
        ]
      },
      {
        "id": "ask-which-run",
        "version": 1,
        "family": "question",
        "assistance": 3,
        "purpose": "Ask which saved result bears on the claim.",
        "realizations": [
          {
            "id": "ask-which-run-card",
            "presenter": "activity",
            "channel": "words",
            "native": "pose:flood-card",
            "wording": null,
            "nto": "PROMPTING_NEXT_STEP",
            "sims": [
              "flooding-model"
            ],
            "apV1": null,
            "status": "proposed"
          }
        ]
      },
      {
        "id": "invite-frame-comparison",
        "version": 1,
        "family": "storyboard",
        "assistance": 2,
        "purpose": "Draw the eye to two contrasting frames of the learner's story. Writes nothing into it.",
        "realizations": [
          {
            "id": "glance-story-frames",
            "presenter": "hazbot",
            "channel": "wordless",
            "native": "attend:hazbot",
            "wording": null,
            "nto": null,
            "sims": [
              "flooding-model"
            ],
            "apV1": "highlight",
            "status": "reviewed",
            "menuPurpose": "Hazbot goes to the frames on the storyboard and points at them, without changing anything, so the learner may compare what they show."
          },
          {
            "id": "ask-what-differs-across-frames",
            "presenter": "activity",
            "channel": "words",
            "native": null,
            "wording": null,
            "nto": "PROMPTING_SELF_EXPLANATION",
            "sims": [
              "flooding-model"
            ],
            "apV1": null,
            "status": "proposed"
          }
        ]
      },
      {
        "id": "ask-how-it-bears",
        "version": 1,
        "family": "question",
        "assistance": 3,
        "purpose": "Ask how a cited result bears on the claim.",
        "realizations": [
          {
            "id": "ask-how-it-bears-card",
            "presenter": "activity",
            "channel": "words",
            "native": null,
            "wording": null,
            "nto": "PROMPTING_SELF_EXPLANATION",
            "sims": [
              "flooding-model",
              "wildfire-model"
            ],
            "apV1": null,
            "status": "proposed"
          }
        ]
      },
      {
        "id": "surface-a-rival",
        "version": 1,
        "family": "family-role",
        "assistance": 3,
        "purpose": "A sibling holds a rival idea for the learner to weigh.",
        "realizations": [
          {
            "id": "sibling-sign",
            "presenter": "sibling",
            "channel": "sign",
            "native": "pose:sibling-sign",
            "wording": "approved-statement",
            "nto": null,
            "sims": [
              "wildfire-model",
              "flooding-model"
            ],
            "apV1": null,
            "status": "inventoried"
          }
        ]
      },
      {
        "id": "debate-a-counterclaim",
        "version": 1,
        "family": "debate",
        "assistance": 4,
        "purpose": "A sibling defends a counterclaim at the Change my mind table.",
        "realizations": [
          {
            "id": "change-my-mind",
            "presenter": "sibling",
            "channel": "words",
            "native": "script:change-my-mind-demo",
            "wording": "approved-rows",
            "nto": "PROMPTING_SELF_EXPLANATION",
            "sims": [
              "wildfire-model",
              "flooding-model"
            ],
            "apV1": null,
            "status": "inventoried"
          }
        ]
      },
      {
        "id": "orient-to-a-control",
        "version": 1,
        "family": "tour",
        "assistance": 2,
        "purpose": "Show where a control is. Direct operational help, appropriate at once on request.",
        "realizations": [
          {
            "id": "page-tour",
            "presenter": "hazbot",
            "channel": "wordless",
            "native": "tour:a2p3",
            "wording": "approved-rows",
            "nto": null,
            "sims": [
              "wildfire-model",
              "flooding-model"
            ],
            "apV1": "tour",
            "status": "inventoried"
          },
          {
            "id": "focus-control",
            "presenter": "hazbot",
            "channel": "wordless",
            "native": "attend:hazbot",
            "wording": null,
            "nto": null,
            "sims": [
              "wildfire-model",
              "flooding-model"
            ],
            "apV1": "focus",
            "status": "inventoried"
          }
        ]
      },
      {
        "id": "offer-a-resource",
        "version": 1,
        "family": "media",
        "assistance": 1,
        "purpose": "A resource card is available on the shelf. The stable shelf is separate from drawing attention to it.",
        "realizations": [
          {
            "id": "resource-card-arrival",
            "presenter": "activity",
            "channel": "card",
            "native": null,
            "wording": "approved-rows",
            "nto": null,
            "sims": [
              "flooding-model"
            ],
            "apV1": null,
            "status": "inventoried"
          }
        ]
      },
      {
        "id": "invite-a-question",
        "version": 1,
        "family": "question",
        "assistance": 2,
        "purpose": "Invite the learner to set a question of their own.",
        "realizations": [
          {
            "id": "point-at-question",
            "presenter": "hazbot",
            "channel": "wordless",
            "native": "attend:hazbot",
            "wording": null,
            "nto": null,
            "sims": [
              "flooding-model"
            ],
            "apV1": "highlight",
            "status": "inventoried"
          }
        ]
      },
      {
        "id": "tutor-conversation",
        "version": 1,
        "family": "conversation",
        "assistance": 5,
        "purpose": "An identified tutor sustains an optional dialogue. Partner route only; generated words are shown as the tutor's, never as approved Hazbot wording.",
        "realizations": [
          {
            "id": "partner-message",
            "presenter": "tutor",
            "channel": "words",
            "native": null,
            "wording": "generated",
            "nto": null,
            "sims": [
              "wildfire-model",
              "flooding-model"
            ],
            "apV1": "message",
            "status": "proposed"
          }
        ]
      }
    ]
  },
  "producers": {
    "schema": "guidance.producers.v1",
    "version": 1,
    "producers": [
      {
        "id": "engine-ladder",
        "file": "apps/activity/src/engine/ladder/index.ts",
        "symbol": "createLadder",
        "trigger": "engine evaluation after a record entry, within the budget",
        "sees": "support rungs from a wordless look, point or pulse up to words",
        "switches": "engine=causal",
        "delivery": "dispatcher",
        "cancel": "Ladder.cancel"
      },
      {
        "id": "engine-core",
        "file": "apps/activity/src/engine/index.ts",
        "symbol": "createEngine",
        "trigger": "record entries; elicit timeout",
        "sees": "elicit question, statement posings, ladder episodes",
        "switches": "engine=causal",
        "delivery": "dispatcher",
        "cancel": "Engine.dispose"
      },
      {
        "id": "engine-elicit-card",
        "file": "apps/activity/src/features/engine.ts",
        "symbol": "createCard",
        "trigger": "engine intent elicit",
        "sees": "question card in the thinking box",
        "switches": "engine=causal",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "policy-rows",
        "file": "apps/activity/src/engine/policy/causal.ts",
        "symbol": "ROWS",
        "trigger": "record signals and lapses",
        "sees": "the intents the ladder carries",
        "switches": "engine=causal without model=",
        "delivery": "dispatcher",
        "cancel": "Engine.dispose"
      },
      {
        "id": "recorded-proposals",
        "file": "apps/activity/src/engine/external/recorded.ts",
        "symbol": "createRecordedProposer",
        "trigger": "trigger entries of a recorded file",
        "sees": "the file's proposals (sign, point, pose)",
        "switches": "model=recorded:<name>",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "external-propose",
        "file": "apps/activity/src/engine/external/propose.ts",
        "symbol": "createExternal",
        "trigger": "a proposal from a recorded source or the situations",
        "sees": "validated actions",
        "switches": "model= or situations=1",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "flood-external",
        "file": "apps/activity/src/engine/external/flood.ts",
        "symbol": "createFloodExternal",
        "trigger": "a candidate from the flood scheduler or a recorded file",
        "sees": "card posing, sign moves, rings",
        "switches": "situations=1 or model= on flood",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "flood-scheduler",
        "file": "apps/activity/src/engine/external/flood-scheduler.ts",
        "symbol": "createFloodScheduler",
        "trigger": "flood trigger entries; quiet 20 s; per-run and per-visit caps",
        "sees": "decides cards, revisits, resources, counterclaims, the question point",
        "switches": "situations=1",
        "delivery": "dispatcher",
        "cancel": "owner source dispose"
      },
      {
        "id": "flood-situations-source",
        "file": "apps/activity/src/engine/external/flood-situations-source.ts",
        "symbol": "createFloodSituationsSource",
        "trigger": "record entries and scheduled timers",
        "sees": "delivers the scheduler's decisions",
        "switches": "situations=1",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "rows-situations",
        "file": "apps/activity/src/engine/external/rows-situations.ts",
        "symbol": "createRowsSituationsSource",
        "trigger": "record entries, timers",
        "sees": "cards and signs, intro, arc",
        "switches": "situations=1 (evolution-readiness, lab)",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "wildfire-situations",
        "file": "apps/activity/src/engine/external/wildfire-situations.ts",
        "symbol": "createWildfireSituationsSource",
        "trigger": "seen-enough moments",
        "sees": "statement posings through the engine",
        "switches": "situations=1 + engine=causal + claims=1",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "engine-intro",
        "file": "apps/activity/src/engine/external/engine-intro.ts",
        "symbol": "createEngineIntroSource",
        "trigger": "wildfire record, after a settle",
        "sees": "intro points and intro triad",
        "switches": "intro=1 + engine=causal",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "engine-arc",
        "file": "apps/activity/src/engine/external/engine-arc.ts",
        "symbol": "createEngineArcSource",
        "trigger": "arc stages",
        "sees": "wordless point at the words box",
        "switches": "intro=1 + engine=causal",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "engine-counterclaims",
        "file": "apps/activity/src/engine/external/engine-counterclaims.ts",
        "symbol": "createEngineCounterclaimSource",
        "trigger": "a counterclaim due after the quiet interval",
        "sees": "Change my mind or Prove me wrong on the engine page",
        "switches": "engine=causal + cmm=1 or prove=1",
        "delivery": "direct-dom",
        "cancel": "dispose"
      },
      {
        "id": "situations-mount",
        "file": "apps/activity/src/features/engine.ts",
        "symbol": "mountSituations",
        "trigger": "page load",
        "sees": "chooses which situations or recorded source runs",
        "switches": "situations=1 or claims=1 + model=",
        "delivery": "dispatcher",
        "cancel": "FloodChooser.dispose"
      },
      {
        "id": "intro-presenter",
        "file": "apps/activity/src/features/intro-sequence.ts",
        "symbol": "createIntroPresenter",
        "trigger": "an intro row delivered",
        "sees": "Hazbot looks, points, pulses at Start or Save this run; intro triad",
        "switches": "intro=1",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "first-flow",
        "file": "apps/activity/src/features/first-flow.ts",
        "symbol": "createFirstFlow",
        "trigger": "claim chosen, qualifying run, first post, storyboard unopened (1 s tick)",
        "sees": "rings on the attach steps; pill pulse; celebration emotes; storyboard button blinks",
        "switches": "intro=1",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "arc-presenter",
        "file": "apps/activity/src/features/arc.ts",
        "symbol": "createArcPresenter",
        "trigger": "the author row delivered",
        "sees": "wordless look and point at the words box",
        "switches": "intro=1",
        "delivery": "dispatcher",
        "cancel": "none found"
      },
      {
        "id": "question-point",
        "file": "apps/activity/src/features/question-point.ts",
        "symbol": "createQuestionPoint",
        "trigger": "a run starts on the open page with no question",
        "sees": "look and point at the central question",
        "switches": "question=1 + open-statements=1 + open=1 + situations=1",
        "delivery": "dispatcher",
        "cancel": "none found"
      },
      {
        "id": "next-point",
        "file": "apps/activity/src/features/next-point.ts",
        "symbol": "createNextPresenter",
        "trigger": "the page gauge met (5 s check, 12 s quiet), once a visit",
        "sees": "Hazbot points at Next page; the button glows",
        "switches": "next=1",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "page-tour",
        "file": "apps/activity/src/features/tour.ts",
        "symbol": "createTour",
        "trigger": "page entry with a tour script, once the page is ready",
        "sees": "wordless tour: rings and pulses, Hazbot moves and points",
        "switches": "tour=1",
        "delivery": "dispatcher",
        "cancel": "Tour.dispose"
      },
      {
        "id": "tour-captions",
        "file": "apps/activity/src/features/tour-captions.ts",
        "symbol": "createCaptionBox",
        "trigger": "each tour stop with an approved caption",
        "sees": "a caption box beside the ringed control",
        "switches": "tour=1",
        "delivery": "direct-dom",
        "cancel": "CaptionBox clear"
      },
      {
        "id": "tour-glosses",
        "file": "apps/activity/src/features/tour-glosses.ts",
        "symbol": "createTourGlossBox",
        "trigger": "a tour ring on a control with gloss lines",
        "sees": "a gloss box at the ring",
        "switches": "tour=1",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "affordance-tour",
        "file": "apps/activity/src/features/affordance-tour.ts",
        "symbol": "mountAffordanceTour",
        "trigger": "page load, once ready",
        "sees": "a wordless tour of one affordance",
        "switches": "affordance=<id>",
        "delivery": "dispatcher",
        "cancel": "Tour.dispose"
      },
      {
        "id": "model-tab-tour",
        "file": "apps/activity/src/features/companion.ts",
        "symbol": "prepareCompanion",
        "trigger": "page load",
        "sees": "a wordless tour of the companion's tabs",
        "switches": "tour=model-tab + companion=",
        "delivery": "dispatcher",
        "cancel": "Tour.dispose"
      },
      {
        "id": "authored-script",
        "file": "apps/activity/src/features/script.ts",
        "symbol": "mountScript",
        "trigger": "page load; the script waits on events",
        "sees": "whatever the script dispatches",
        "switches": "script=<name>",
        "delivery": "dispatcher",
        "cancel": "ScriptRun.cancel"
      },
      {
        "id": "opening",
        "file": "apps/activity/src/features/opening.ts",
        "symbol": "mountOpening",
        "trigger": "first page of the first activity, once per record",
        "sees": "a modal clip with captions, then two questions",
        "switches": "default with the profile on; opening=",
        "delivery": "direct-dom",
        "cancel": "Opening.dismiss"
      },
      {
        "id": "context-slides",
        "file": "apps/activity/src/features/context.ts",
        "symbol": "contextChoice",
        "trigger": "an activity's first page or a page with something new",
        "sees": "a slide deck or a one-slide card",
        "switches": "context=1",
        "delivery": "direct-dom",
        "cancel": "takeDown"
      },
      {
        "id": "first-use-glosses",
        "file": "apps/activity/src/features/glosses.ts",
        "symbol": "mountGlosses",
        "trigger": "the student's first use of a control; a seen moment",
        "sees": "a gloss caption beside the control",
        "switches": "glosses=1",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "vocabulary-terms",
        "file": "apps/activity/src/features/vocabulary.ts",
        "symbol": "mountVocabulary",
        "trigger": "page render of text surfaces",
        "sees": "a dotted underline on a term's first occurrence",
        "switches": "glosses=1 (evolution-readiness)",
        "delivery": "direct-dom",
        "cancel": "dispose"
      },
      {
        "id": "display-marks",
        "file": "apps/activity/src/features/marks.ts",
        "symbol": "mountMarks",
        "trigger": "a 250 ms poll: graph peak, map first shown, layer on",
        "sees": "a wordless ring at the graph peak or the Maps tab",
        "switches": "glosses=1",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "statement-card-wildfire",
        "file": "apps/activity/src/features/statement.ts",
        "symbol": "mountStatement",
        "trigger": "an engine or policy statement posing",
        "sees": "a statement card beside the thinking box",
        "switches": "engine=causal",
        "delivery": "direct-dom",
        "cancel": "card close"
      },
      {
        "id": "statement-signs",
        "file": "apps/activity/src/features/statement-family.ts",
        "symbol": "createFamilyPoser",
        "trigger": "a statement posing with a family on the page",
        "sees": "a sibling holds a sign with the words",
        "switches": "family= + statements",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "triads",
        "file": "apps/activity/src/features/statement-family.ts",
        "symbol": "createTriadPoser",
        "trigger": "the engine's triad decision or the flood scheduler's triad row",
        "sees": "the family deliberates, then three signs",
        "switches": "triads=1 + family=",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "intro-triad",
        "file": "apps/activity/src/features/statement-family.ts",
        "symbol": "createIntroTriadPoser",
        "trigger": "the intro presenter's triad row",
        "sees": "the siblings' intro triad",
        "switches": "intro=1 + triads=1 + family=",
        "delivery": "dispatcher",
        "cancel": "dispose"
      },
      {
        "id": "flood-statement-card",
        "file": "apps/activity/src/features/flood-statement.ts",
        "symbol": "mountFloodStatement",
        "trigger": "the scheduler's card or revisit row",
        "sees": "a flood claim card, or signs by a sibling",
        "switches": "statements=1 + situations=1",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "family-deliberate",
        "file": "apps/activity/src/features/family.ts",
        "symbol": "mountFamily",
        "trigger": "a sign or triad action realised",
        "sees": "siblings enter, huddle, squabble silently, emerge with signs",
        "switches": "family=",
        "delivery": "dispatcher",
        "cancel": "cancelDeliberation"
      },
      {
        "id": "change-my-mind",
        "file": "apps/activity/src/features/change-my-mind.ts",
        "symbol": "mountChangeMyMind",
        "trigger": "the scheduler's counterclaim row or the engine's counterclaim",
        "sees": "a sibling at a table with a counterclaim, and a chat panel",
        "switches": "cmm=1",
        "delivery": "dispatcher",
        "cancel": "none found"
      },
      {
        "id": "prove-me-wrong",
        "file": "apps/activity/src/features/prove.ts",
        "symbol": "mountProve",
        "trigger": "the scheduler's counterclaim row",
        "sees": "a Prove me wrong card that pulses for 7 s",
        "switches": "prove=1 without cmm=1",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "resources-tray",
        "file": "apps/activity/src/features/resources.ts",
        "symbol": "mountResources",
        "trigger": "a resource offer due (one per visit)",
        "sees": "the tray marks an arrival; Hazbot walks beside it and points",
        "switches": "resources=1",
        "delivery": "dispatcher",
        "cancel": "none found"
      },
      {
        "id": "evidence-signal",
        "file": "apps/activity/src/features/evidence-signal.ts",
        "symbol": "mountEvidenceSignal",
        "trigger": "the record gains evidence",
        "sees": "a small card flies to the corner and glows",
        "switches": "default with the profile on; signal=",
        "delivery": "direct-dom",
        "cancel": "EvidenceSignal.dispose"
      },
      {
        "id": "claim-dock-sparkle",
        "file": "apps/activity/src/features/claim-dock.ts",
        "symbol": "mountClaimDock",
        "trigger": "a claim card posed into the dock",
        "sees": "sparkles, then pulses until taken or dismissed",
        "switches": "notebook=1",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "saved-runs-offer",
        "file": "apps/activity/src/features/saved-runs.ts",
        "symbol": "mountSavedRuns",
        "trigger": "a run ends or pauses",
        "sees": "the Save this run control appears",
        "switches": "engine=causal or statements=1",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "page-change-status",
        "file": "apps/activity/src/features/page-change.ts",
        "symbol": "mountPageChange",
        "trigger": "a record update",
        "sees": "the Next page control's state and status line",
        "switches": "nextpage=1 or engine=causal",
        "delivery": "direct-dom",
        "cancel": "PageChange.dispose"
      },
      {
        "id": "seed-pots",
        "file": "apps/activity/src/features/seed-pots.ts",
        "symbol": "mountSeedPots",
        "trigger": "the first seed-button press of a visit",
        "sees": "flower boxes ring in turn",
        "switches": "layout seedPots (evolution-readiness); pots=0 off",
        "delivery": "direct-dom",
        "cancel": "dispose"
      },
      {
        "id": "storyboard-pulse",
        "file": "apps/activity/src/storyboard/shell.ts",
        "symbol": "mountStoryboard",
        "trigger": "an item added to the drawer while it is closed",
        "sees": "the storyboard toggle pulses 1.2 s",
        "switches": "storyboard=1",
        "delivery": "direct-dom",
        "cancel": "none found"
      },
      {
        "id": "action-pulse",
        "file": "apps/activity/src/features/actions.ts",
        "symbol": "mountActions",
        "trigger": "any dispatched pulse",
        "sees": "the pulse ring",
        "switches": "any",
        "delivery": "dispatcher",
        "cancel": "clearPulse"
      }
    ]
  },
  "probes": {
    "schema": "guidance.probes.v1",
    "version": 1,
    "libraryTotal": 147,
    "deliverable": [],
    "drafts": [
      {
        "id": "q-w-a2p3-difference",
        "library": "W-A2P3-Q07",
        "sim": "wildfire-model",
        "page": "a2p3",
        "boundary": "run-end",
        "needs": [
          "focal-contrast",
          "graph-inspected"
        ],
        "text": "What difference between zones can you point to in your evidence?",
        "picture": null,
        "review": "draft",
        "nto": "PROMPTING_NEXT_STEP",
        "heading": "ask for evidence",
        "ntoReview": "proposed",
        "editions": {
          "verified": {
            "830": "830/370873-ManagedInteractive",
            "855": "855/374902-ManagedInteractive"
          },
          "related856": [
            "856/375083-ManagedInteractive"
          ]
        },
        "purpose": "Ask the learner to point to a difference between the zones in their own evidence.",
        "menuNeeds": [
          "focal-contrast"
        ]
      },
      {
        "id": "q-w-a2p3-moisture",
        "library": "W-A2P3-Q09",
        "sim": "wildfire-model",
        "page": "a2p3",
        "boundary": "run-end",
        "needs": [
          "focal-contrast",
          "graph-inspected",
          "asked:q-w-a2p3-difference"
        ],
        "text": "How could the moisture in the plants account for the difference you saw?",
        "picture": "wildfire-drought-and-normal",
        "review": "draft",
        "nto": "PROMPTING_SELF_EXPLANATION",
        "heading": "press for reasoning",
        "ntoReview": "proposed",
        "editions": {
          "verified": {
            "830": "830/370874-ManagedInteractive",
            "855": "855/374901-ManagedInteractive"
          },
          "related856": [
            "856/375086-ManagedInteractive"
          ]
        },
        "purpose": "Ask the learner how the moisture in the plants could explain the difference they saw; a photo pair of a drought hillside and a normal one is shown with it."
      },
      {
        "id": "q-f-a2p1-together",
        "library": "F-A2P1-Q04",
        "sim": "flooding-model",
        "page": "a2p1",
        "boundary": "claim-commit",
        "needs": [
          "claim-committed",
          "runs-2"
        ],
        "text": "What do your trials suggest about how rainfall and duration work together?",
        "picture": null,
        "review": "draft",
        "nto": "PROMPTING_SELF_EXPLANATION",
        "heading": "press for reasoning",
        "ntoReview": "proposed",
        "purpose": "Ask the learner what their trials suggest about how rainfall and duration work together."
      },
      {
        "id": "q-f-a2p1-combinations",
        "library": "F-A2P1-Q03",
        "sim": "flooding-model",
        "page": "a2p1",
        "boundary": "story-review",
        "needs": [
          "story-frame",
          "runs-2"
        ],
        "text": "Which other combinations flooded the town? Which did not?",
        "picture": "flood-turkey-river-town",
        "review": "draft",
        "nto": "PROMPTING_NEXT_STEP",
        "heading": "ask for evidence",
        "ntoReview": "proposed",
        "purpose": "Ask the learner which other combinations flooded the town and which did not; a photo of the town is shown with it."
      }
    ]
  },
  "nto": {
    "schema": "guidance.nto.v1",
    "version": 1,
    "codes": [
      {
        "id": "ASKING_TO_CLARIFY_CONTEXT",
        "meaning": "Clarify the problem the learner is working on.",
        "family": "Tutoring support"
      },
      {
        "id": "PROBING_PRIOR_KNOWLEDGE",
        "meaning": "Find out what the learner already knows.",
        "family": "Tutoring support"
      },
      {
        "id": "PROBING_UNDERSTAND",
        "meaning": "Check whether an explanation or step made sense.",
        "family": "Tutoring support"
      },
      {
        "id": "CORRECTING_OWN_ERROR",
        "meaning": "The tutor acknowledges a mistake in their own work.",
        "family": "Tutoring support"
      },
      {
        "id": "STRATEGIZING",
        "meaning": "Develop a plan with the learner.",
        "family": "Tutoring support"
      },
      {
        "id": "PROMPTING_RELATED_CONCEPTS",
        "meaning": "Invite a connection to another concept.",
        "family": "Learning support"
      },
      {
        "id": "PROMPTING_ALTERNATIVE_REPRESENTATION",
        "meaning": "Ask the learner to express the same idea in another form.",
        "family": "Learning support"
      },
      {
        "id": "PROMPTING_SELF_EXPLANATION",
        "meaning": "Invite an account of how or why the learner arrived at an idea or action.",
        "family": "Learning support"
      },
      {
        "id": "PROMPTING_NEXT_STEP",
        "meaning": "Invite the learner to supply the next step without giving new information.",
        "family": "Learning support"
      },
      {
        "id": "PROMPTING_SELF_CORRECTION",
        "meaning": "Ask the learner to address a mistake without supplying a solution.",
        "family": "Learning support"
      },
      {
        "id": "FEEDBACK_CORRECT",
        "meaning": "Explicitly mark a learner answer as correct.",
        "family": "Learning support"
      },
      {
        "id": "FEEDBACK_INCORRECT",
        "meaning": "Explicitly mark a learner answer as incorrect.",
        "family": "Learning support"
      },
      {
        "id": "FEEDBACK_NEUTRAL",
        "meaning": "Respond without judging correctness.",
        "family": "Learning support"
      },
      {
        "id": "REVOICING",
        "meaning": "Paraphrase the learner\u2019s contribution.",
        "family": "Learning support"
      },
      {
        "id": "RESTATING",
        "meaning": "Repeat the learner\u2019s contribution exactly.",
        "family": "Learning support"
      },
      {
        "id": "GIVING_HINT",
        "meaning": "Offer a clue while leaving the solution open.",
        "family": "Learning support"
      },
      {
        "id": "GIVING_EXAMPLE",
        "meaning": "Introduce a different instance to illustrate the idea.",
        "family": "Learning support"
      },
      {
        "id": "EXPLAINING_CONCEPTUAL",
        "meaning": "Teach a concept or fact.",
        "family": "Learning support"
      },
      {
        "id": "EXPLAINING_PROCEDURAL",
        "meaning": "Teach a procedure for solving the problem.",
        "family": "Learning support"
      },
      {
        "id": "GIVING_ANSWER",
        "meaning": "Supply the solution directly.",
        "family": "Learning support"
      },
      {
        "id": "BUILDING_RAPPORT",
        "meaning": "Develop the relationship with the learner.",
        "family": "Social and motivational support"
      },
      {
        "id": "ENCOURAGING",
        "meaning": "Encourage continued effort.",
        "family": "Social and motivational support"
      },
      {
        "id": "ASKING_FEELING",
        "meaning": "Invite the learner to describe how they feel.",
        "family": "Social and motivational support"
      },
      {
        "id": "VALIDATING_FEELING",
        "meaning": "Recognize the learner\u2019s expressed feelings.",
        "family": "Social and motivational support"
      },
      {
        "id": "PRAISING_PROCESS",
        "meaning": "Commend a strategy or approach.",
        "family": "Social and motivational support"
      },
      {
        "id": "PRAISING_OUTCOME",
        "meaning": "Commend a result.",
        "family": "Social and motivational support"
      },
      {
        "id": "PRAISING_TRAITS",
        "meaning": "Praise a personal characteristic.",
        "family": "Social and motivational support"
      },
      {
        "id": "TECHNICAL_ISSUES",
        "meaning": "Address a technical problem with the interaction.",
        "family": "Logistical support"
      }
    ],
    "headings": [
      {
        "id": "frame",
        "hazbotIds": [
          "opening"
        ],
        "links": [
          {
            "code": "ASKING_TO_CLARIFY_CONTEXT",
            "fit": "Proposed",
            "when": "Only when the learner is invited to clarify the problem."
          },
          {
            "code": "STRATEGIZING",
            "fit": "Proposed",
            "when": "Discuss how to investigate it together. An introduction alone does not count."
          }
        ],
        "boundary": "The opening presents a scenario. Framing by itself has no dedicated NTO code.",
        "cannot": null
      },
      {
        "id": "elicit a prediction",
        "hazbotIds": [
          "policy:row-1",
          "ladder:thinking-box",
          "pose:card",
          "pose:sibling-sign"
        ],
        "links": [
          {
            "code": "PROMPTING_NEXT_STEP",
            "fit": "Conditional",
            "when": "When making a prediction is the next task and no clue is given."
          },
          {
            "code": "PROBING_PRIOR_KNOWLEDGE",
            "fit": "Proposed",
            "when": "Ask what they already know in a separate question. A prediction alone does not show prior knowledge."
          }
        ],
        "boundary": "A prediction is its own science practice. Preserve that distinction.",
        "cannot": null
      },
      {
        "id": "ask for evidence",
        "hazbotIds": [
          "pose:card",
          "pose:sibling-sign",
          "pose:flood-card",
          "policy:row-8"
        ],
        "links": [
          {
            "code": "PROMPTING_NEXT_STEP",
            "fit": "Conditional",
            "when": "Request a run or a specific observation as the next contribution."
          },
          {
            "code": "PROMPTING_SELF_EXPLANATION",
            "fit": "Conditional",
            "when": "Require the learner to justify the connection to their claim. Merely asking for an attachment is insufficient."
          }
        ],
        "boundary": "Distinguish fetching a run, locating an observation and explaining its relevance.",
        "cannot": null
      },
      {
        "id": "redirect to the model",
        "hazbotIds": [
          "ladder:setup-button",
          "ladder:graph-tab",
          "ladder:burned-region",
          "attend:hazbot",
          "attend:sibling"
        ],
        "links": [
          {
            "code": "GIVING_HINT",
            "fit": "Conditional",
            "when": "Only an explicit clue in words has a dialogue counterpart."
          },
          {
            "code": "PROMPTING_ALTERNATIVE_REPRESENTATION",
            "fit": "Proposed",
            "when": "Ask the learner to translate a map pattern into a graph or description. Opening a graph is insufficient."
          }
        ],
        "boundary": "Record a gesture as a cue. A silent glance or point has no NTO utterance label.",
        "cannot": null
      },
      {
        "id": "prompt comparison",
        "hazbotIds": [
          "policy:row-3",
          "policy:row-2"
        ],
        "links": [
          {
            "code": "PROMPTING_NEXT_STEP",
            "fit": "Conditional",
            "when": "Ask for the contrast alone without a hint."
          },
          {
            "code": "PROMPTING_SELF_EXPLANATION",
            "fit": "Conditional",
            "when": "Ask how the contrast informed a conclusion."
          },
          {
            "code": "GIVING_HINT",
            "fit": "Conditional",
            "when": "A clue identifying an overlooked difference can precede the question."
          }
        ],
        "boundary": "Separate noticing a contrast from explaining what it means.",
        "cannot": null
      },
      {
        "id": "prompt control of variables",
        "hazbotIds": [
          "policy:row-3",
          "policy:row-2"
        ],
        "links": [
          {
            "code": "GIVING_HINT",
            "fit": "Conditional",
            "when": "Point out that more than one factor changed without giving the fix."
          },
          {
            "code": "STRATEGIZING",
            "fit": "Conditional",
            "when": "Work out a comparison plan with the learner."
          },
          {
            "code": "EXPLAINING_CONCEPTUAL",
            "fit": "Close",
            "when": "Wildfire row 3 reasonTell explains why changing one factor matters."
          }
        ],
        "boundary": "The same goal can be served by a clue, a planning discussion or a direct explanation.",
        "cannot": null
      },
      {
        "id": "press for reasoning",
        "hazbotIds": [
          "policy:row-5",
          "ladder:thinking-box"
        ],
        "links": [
          {
            "code": "PROMPTING_SELF_EXPLANATION",
            "fit": "Close",
            "when": "A request for a warrant is a close fit. Check the actual wording of row 5 before assigning it."
          }
        ],
        "boundary": "Ask how an observation supports a conclusion. A yes/no invitation to revise may elicit no reasoning.",
        "cannot": null
      },
      {
        "id": "surface a rival idea",
        "hazbotIds": [
          "policy:statement-row",
          "pose:card",
          "pose:sibling-sign"
        ],
        "links": [
          {
            "code": "PROMPTING_SELF_EXPLANATION",
            "fit": "Conditional",
            "when": "Ask why the student prefers one account. A sign alone has no dialogue equivalent."
          },
          {
            "code": "PROMPTING_SELF_CORRECTION",
            "fit": "Conditional",
            "when": "Only if the student owns the mistake and is asked to fix it. Challenging a sibling does not qualify."
          }
        ],
        "boundary": "The sibling can hold the rival view. Never presume it is a student misconception.",
        "cannot": null
      },
      {
        "id": "connect to background",
        "hazbotIds": [],
        "links": [
          {
            "code": "PROMPTING_RELATED_CONCEPTS",
            "fit": "Proposed",
            "when": "Ask the learner to make the connection."
          },
          {
            "code": "GIVING_EXAMPLE",
            "fit": "Proposed",
            "when": "Supply a distinct example for the learner to reason from."
          }
        ],
        "boundary": "A useful transfer opportunity outside the mapped avatar moves.",
        "cannot": "No move brings in outside background (readings, local events); the pages that do are non-simulation pages, out of scope (D8)."
      },
      {
        "id": "discuss as a class",
        "hazbotIds": [],
        "links": [],
        "boundary": "This is a participation structure. Code individual teacher turns separately if available.",
        "cannot": "Whole-class: the avatar works with one student."
      },
      {
        "id": "check understanding",
        "hazbotIds": [
          "pose:card",
          "pose:sibling-sign"
        ],
        "links": [
          {
            "code": "PROBING_UNDERSTAND",
            "fit": "Conditional",
            "when": "Only a comprehension check qualifies. Agreeing with a claim is not a comprehension check."
          },
          {
            "code": "PROMPTING_SELF_EXPLANATION",
            "fit": "Conditional",
            "when": "If the learner is explicitly asked to explain the position."
          }
        ],
        "boundary": "Taking a stance is different from checking whether an explanation made sense.",
        "cannot": null
      },
      {
        "id": "extend",
        "hazbotIds": [
          "page-change"
        ],
        "links": [
          {
            "code": "PROMPTING_RELATED_CONCEPTS",
            "fit": "Proposed",
            "when": "A transfer question would add a substantive connection to the next inquiry."
          }
        ],
        "boundary": "Page navigation itself is not an instructional utterance.",
        "cannot": null
      },
      {
        "id": "orient to the interface",
        "hazbotIds": [
          "tour:a2p3",
          "tour:a2p4",
          "tour:a2p5",
          "script:flood-tour",
          "ladder:graph-tab",
          "ladder:setup-button",
          "tour:affordance"
        ],
        "links": [
          {
            "code": "TECHNICAL_ISSUES",
            "fit": "Conditional",
            "when": "Only for actual technical trouble. Ordinary navigation is outside this code."
          },
          {
            "code": "EXPLAINING_PROCEDURAL",
            "fit": "Conditional",
            "when": "Only when teaching a problem-solving procedure, beyond a button tour."
          }
        ],
        "boundary": "Keep tours and interface help distinct from solving a science problem.",
        "cannot": null
      },
      {
        "id": "teacher background",
        "hazbotIds": [],
        "links": [],
        "boundary": "Teacher-facing notes can inform authoring. They are outside student dialogue.",
        "cannot": "Teacher-facing: content for the teacher, not a move toward a student."
      }
    ],
    "responder": [
      {
        "move": "ask-for-run",
        "heading": "ask for evidence",
        "code": "PROMPTING_NEXT_STEP",
        "fit": "Candidate",
        "why": "Requests an artifact. It does not demand an explanation."
      },
      {
        "move": "ask-which",
        "heading": "ask for evidence",
        "code": "PROMPTING_NEXT_STEP",
        "fit": "Candidate",
        "why": "Requests a specific observation. Code self-explanation only if wording asks how that observation supports the claim."
      },
      {
        "move": "not-yet",
        "heading": "surface a rival idea",
        "code": "FEEDBACK_NEUTRAL",
        "fit": "Conditional",
        "why": "Withholds persuasion. Review possible implicit negative feedback."
      },
      {
        "move": "reconsider",
        "heading": "surface a rival idea",
        "code": "FEEDBACK_NEUTRAL",
        "fit": "Candidate",
        "why": "Signals a change in the sibling\u2019s stance. No verdict on the student."
      },
      {
        "move": "concede",
        "heading": "surface a rival idea",
        "code": null,
        "fit": "Local only",
        "why": "Persuasion ends the exchange. This is neither a science grade nor automatic evidence of understanding."
      },
      {
        "move": "close",
        "heading": null,
        "code": null,
        "fit": "Local only",
        "why": "Ends the exchange. Preserve who chose to close."
      }
    ]
  },
  "family": {
    "schema": "guidance.family.v1",
    "version": 1,
    "moves": [
      {
        "id": "sign-w-a2p3-two-factors",
        "form": "sign",
        "sim": "wildfire-model",
        "page": "a2p3",
        "boundary": "run-end",
        "needs": [
          "focal-contrast",
          "graph-inspected"
        ],
        "statements": [
          "ST-W-005"
        ],
        "triad": null,
        "purpose": "One sibling holds up a rival idea about telling two changed factors apart, for the learner to weigh, test or dismiss.",
        "nto": null,
        "review": "binding-unreviewed"
      },
      {
        "id": "triad-w-a2p3-iw6",
        "form": "triad",
        "sim": "wildfire-model",
        "page": "a2p3",
        "boundary": "run-end",
        "needs": [
          "runs-1",
          "no-claim"
        ],
        "statements": [
          "ST-W-001",
          "ST-WI-005",
          "ST-WI-006"
        ],
        "triad": "IW-6",
        "purpose": "Three siblings each hold a different idea about how the fire spreads; the learner may pick one to look into.",
        "nto": null,
        "review": "binding-unreviewed"
      },
      {
        "id": "sign-f-a2p1-heavy-rain",
        "form": "sign",
        "sim": "flooding-model",
        "page": "a2p1",
        "boundary": "claim-commit",
        "needs": [
          "claim-committed",
          "runs-2"
        ],
        "statements": [
          "ST-F-005"
        ],
        "triad": null,
        "purpose": "One sibling holds up a rival idea about heavy rain and short storms, for the learner to weigh against their claim.",
        "nto": null,
        "review": "binding-unreviewed"
      },
      {
        "id": "triad-f-a2p1-tr03",
        "form": "triad",
        "sim": "flooding-model",
        "page": "a2p1",
        "boundary": "run-end",
        "needs": [
          "runs-1",
          "no-claim"
        ],
        "statements": [
          "ST-F-008",
          "ST-F-005",
          "ST-F-006"
        ],
        "triad": "TR-F-03",
        "purpose": "Three siblings each hold a different idea about how the amount of rain and the storm's length decide the flood; the learner may pick one to look into.",
        "nto": null,
        "review": "binding-unreviewed"
      }
    ]
  }
};
var DRAFT_QUESTIONS = GUIDANCE_CATALOG.probes.drafts;
var questionById = /* @__PURE__ */ __name((id) => DRAFT_QUESTIONS.find((q) => q.id === id) ?? null, "questionById");
var ASK_OWL_PREFIX = "ask-owl-";
var FAMILY_MOVES = GUIDANCE_CATALOG.family.moves;
var SHOW_PREFIX = "show-";
var showMove = /* @__PURE__ */ __name((id) => `${SHOW_PREFIX}${id}`, "showMove");
var has = /* @__PURE__ */ __name((o, id) => Object.prototype.hasOwnProperty.call(o, id), "has");
function signWordsOf(id) {
  const row = WILDFIRE_STATEMENTS.find((r) => r.id === id) ?? FLOOD_TRIAD_STATEMENTS.find((r) => r.id === id) ?? INTRO_STATEMENTS.find((r) => r.id === id);
  if (!row) return null;
  return has(WILDFIRE_SIGN_WORDINGS, id) ? WILDFIRE_SIGN_WORDINGS[id] : has(FLOOD_SIGN_WORDINGS, id) ? FLOOD_SIGN_WORDINGS[id] : row.words;
}
__name(signWordsOf, "signWordsOf");
function signsFor(move, siblings) {
  if (siblings.length < move.statements.length) return null;
  const out = [];
  for (const [i, id] of move.statements.entries()) {
    const text = signWordsOf(id);
    if (text === null) return null;
    out.push({ sibling: siblings[i], idea: id, text });
  }
  return out;
}
__name(signsFor, "signsFor");
var MOVES2 = GUIDANCE_CATALOG.moves.moves;
var GUIDANCE_PAGE_ANCHORS = {
  // The shelf of saved runs (features/saved-runs.ts).
  "page:saved-runs": { by: "css", selector: '[data-testid="saved-runs-shelf"]' },
  // The storyboard's paper, where its frames are (storyboard/editor.ts); it has no size while the storyboard is shut.
  "page:story-paper": { by: "css", selector: '[data-testid="storyboard-paper"]' }
};
var css = /* @__PURE__ */ __name((anchor) => GUIDANCE_PAGE_ANCHORS[anchor].selector, "css");
var STATIC = {
  "wildfire-model/a2p3": [
    { id: "graph-tab", what: "the Graph tab", locator: { by: "anchor", id: "right-panel-tab" }, ladder: "graph-tab" },
    { id: "setup-button", what: "the Setup button", locator: { by: "anchor", id: "terrain-button" }, ladder: "setup-button" },
    { id: "graph-line-zone1", what: "zone 1's line on the graph", locator: { by: "graph", series: "zone1" } },
    { id: "graph-line-zone2", what: "zone 2's line on the graph", locator: { by: "graph", series: "zone2" } },
    { id: "drought-zone1", what: "zone 1's drought control", locator: { by: "none", why: "no-anchor-for-a-zones-drought-control" } },
    { id: "drought-zone2", what: "zone 2's drought control", locator: { by: "none", why: "no-anchor-for-a-zones-drought-control" } }
  ],
  "flooding-model/a2p1": [
    { id: "saved-runs-shelf", what: "the shelf of saved runs", locator: { by: "css", selector: css("page:saved-runs") }, pageAnchor: "page:saved-runs" },
    { id: "story-frames", what: "the frames on the storyboard's paper", locator: { by: "css", selector: css("page:story-paper") }, pageAnchor: "page:story-paper" }
  ]
};
var REALIZATION_TARGETS = {
  "glance-graph-tab": "graph-tab",
  "glance-setup-button": "setup-button",
  "glance-evidence-shelf": "saved-runs-shelf",
  "glance-story-frames": "story-frames"
};
var MENU_VERSION = "move-choice.v1";
function catalogOption(move, sim) {
  if (move.startsWith(ASK_OWL_PREFIX)) {
    const q = DRAFT_QUESTIONS.find((x) => x.id === move.slice(ASK_OWL_PREFIX.length) && x.sim === sim);
    return q && q.purpose !== void 0 ? { entry: { move, realization: move, form: "question", nto: q.nto ?? null }, presenter: "owl", purpose: q.purpose, target: null, words: [q.text] } : null;
  }
  if (move.startsWith("show-")) {
    const m = FAMILY_MOVES.find((x) => showMove(x.id) === move && x.sim === sim);
    const signs = m ? signsFor(m, ["chick", "crocodile", "rabbit"]) : null;
    return m && signs ? { entry: { move, realization: move, form: m.form, nto: m.nto }, presenter: m.form === "sign" ? "sibling" : "siblings", purpose: m.purpose, target: null, words: signs.map((x) => x.text) } : null;
  }
  const found = GUIDANCE_CATALOG.moves.moves.find((m) => m.id === move);
  const z = found?.realizations?.find((x) => x.status === "reviewed" && x.channel === "wordless" && x.sims.includes(sim));
  const target = z ? REALIZATION_TARGETS[z.id] ?? null : null;
  return z && z.menuPurpose !== void 0 && target !== null && move !== "wait" ? { entry: { move, realization: z.id, form: "gesture", nto: null }, presenter: "hazbot", purpose: z.menuPurpose, target } : null;
}
__name(catalogOption, "catalogOption");
var WAIT_OPTION = { id: "wait", move: "wait", presenter: "none", form: "wait", purpose: "Do nothing now and leave the learner to it.", target: null };
var STATE_VERSION = "investigation.state.v1";
var STATE_MAX_BYTES = 6e3;
var OPENAI_ORIGIN = "https://api.openai.com";
var OPENAI_MODEL = "gpt-5.4-mini-2026-03-17";
var OPENAI_CHOOSER = `openai-${OPENAI_MODEL}`;
var CHOOSER_CALL_CAP_DEFAULT = 20;
var CHOOSER_CALL_CAP_MAX = 360;
var MAX_INPUT_TOKENS = 4e3;
var MAX_OUTPUT_TOKENS = 600;
var CHOOSE_BODY_CAP = 24 * 1024;
var MENU_MAX_OPTIONS = 12;
var CHOOSE_TIMEOUT_MS = 3e4;
var isRecord3 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var bytes = /* @__PURE__ */ __name((s) => new TextEncoder().encode(s).byteLength, "bytes");
var standinOf = /* @__PURE__ */ __name((env) => env.CHOOSER_STANDIN === "openai" ? "openai" : "scripted", "standinOf");
function liveChooserProblem(env) {
  if (env.CHOOSER_LIVE_ENABLED !== "true") return "flag";
  const key = env.OPENAI_API_KEY ?? "";
  if (key.length < 20 || !key.startsWith("sk-") || /your|placeholder|paste|example|xxxx|<|>|\s/i.test(key)) return "key";
  if ((env.OPENAI_BASE_URL ?? "") !== OPENAI_ORIGIN) return "origin";
  return null;
}
__name(liveChooserProblem, "liveChooserProblem");
var callCap = /* @__PURE__ */ __name((env) => {
  const n = Number(env.CHOOSER_CALL_CAP);
  return env.CHOOSER_CALL_CAP !== void 0 && Number.isInteger(n) && n >= 0 ? Math.min(n, CHOOSER_CALL_CAP_MAX) : CHOOSER_CALL_CAP_DEFAULT;
}, "callCap");
var chooserConfig = /* @__PURE__ */ __name((env) => {
  const standin = standinOf(env);
  return { standin, available: standin === "scripted" || liveChooserProblem(env) === null, chooser: standin === "scripted" ? SCRIPTED_CHOOSER : OPENAI_CHOOSER };
}, "chooserConfig");
var PLAIN = /^[A-Za-z0-9 :_.#@/+=-]{0,80}$/;
function badString(x) {
  if (typeof x === "string") return PLAIN.test(x) ? null : x;
  if (Array.isArray(x)) {
    for (const v of x) {
      const b = badString(v);
      if (b !== null) return b;
    }
    return null;
  }
  if (isRecord3(x)) {
    for (const [k, v] of Object.entries(x)) {
      if (!PLAIN.test(k)) return k;
      const b = badString(v);
      if (b !== null) return b;
    }
  }
  return null;
}
__name(badString, "badString");
function checkedState(x) {
  if (!isRecord3(x) || x.version !== STATE_VERSION || !isRecord3(x.task) || typeof x.task.simulation !== "string") throw new HttpError(400, "the state is not an investigation.state.v1 packet", { error: "state" });
  if (bytes(JSON.stringify(x)) > STATE_MAX_BYTES) throw new HttpError(413, `the state is over ${STATE_MAX_BYTES} bytes`, { error: "state-size" });
  if (Array.isArray(x.claims) && x.claims.some((c) => isRecord3(c) && "text" in c)) throw new HttpError(400, "claim text is not accepted by this route", { error: "claim-text" });
  if (badString(x) !== null) throw new HttpError(400, "the state holds a string that is not a short plain value", { error: "state-text" });
  return x;
}
__name(checkedState, "checkedState");
function rebuiltMenu(x, sim) {
  if (!isRecord3(x) || x.version !== MENU_VERSION || !isAlias(x.request) || !Array.isArray(x.options)) throw new HttpError(400, "the menu is not a move-choice.v1 menu", { error: "menu" });
  if (x.options.length < 1 || x.options.length > MENU_MAX_OPTIONS) throw new HttpError(400, `a menu holds 1 to ${MENU_MAX_OPTIONS} options`, { error: "menu" });
  const options = [];
  const seen = /* @__PURE__ */ new Set();
  for (const [i, o] of x.options.entries()) {
    if (!isRecord3(o) || typeof o.id !== "string" || typeof o.move !== "string") throw new HttpError(400, "a menu option has no id or move", { error: "menu" });
    if (seen.has(o.id)) throw new HttpError(400, "two options share an id", { error: "menu" });
    seen.add(o.id);
    if (i === 0) {
      if (o.id !== WAIT_OPTION.id || o.move !== "wait") throw new HttpError(400, "the first option is not wait", { error: "menu" });
      options.push(WAIT_OPTION);
      continue;
    }
    if (!/^o[a-z0-9]{1,16}$/.test(o.id)) throw new HttpError(400, "an option id is not an opaque id", { error: "menu" });
    const c = catalogOption(o.move, sim);
    if (c === null || (o.target ?? null) !== c.target) throw new HttpError(400, "a menu option is not a move of the catalog", { error: "unknown-move" });
    options.push({ id: o.id, move: c.entry.move, presenter: c.presenter, form: c.entry.form, purpose: c.purpose, target: c.target, ...c.words ? { words: c.words } : {} });
  }
  return { version: MENU_VERSION, request: x.request, options };
}
__name(rebuiltMenu, "rebuiltMenu");
var CHOOSER_INSTRUCTIONS = [
  "You are standing in for a tutor beside a middle-school student who is running their own investigation in a science simulation.",
  "You are given `state`: plain facts about what the student has done so far on this page (runs and their settings, what was looked at, claims by id only, saved runs, a storyboard, help already given, and what could not be read). You are never given the student's own words.",
  "You are given `menu`: every move that could be put in front of the student right now. Each option has an id, who presents it, its form, a plain purpose, and for a worded move the exact words that would be shown.",
  "Decide what a good tutor would do at this moment. Choose exactly ONE option, or choose `wait`. Waiting is a full teaching decision, not a failure: the student leads the investigation, and most moments need nothing.",
  "Do not choose a move only because it is available. Prefer the least help that would serve the student's own purpose. Never try to give the student the answer.",
  "Reply with one JSON object and nothing else: `choice` is the id of one option exactly as written in the menu (or `wait`), and `reason` is the one category that best fits why."
].join("\n");
function openAiBody(state, menu) {
  return {
    model: OPENAI_MODEL,
    store: false,
    reasoning_effort: "none",
    max_completion_tokens: MAX_OUTPUT_TOKENS,
    messages: [
      { role: "system", content: CHOOSER_INSTRUCTIONS },
      { role: "user", content: JSON.stringify({ state, menu }) }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "move_choice",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["choice", "reason"],
          properties: { choice: { type: "string", enum: menu.options.map((o) => o.id) }, reason: { type: "string", enum: [...CHOOSER_REASONS] } }
        }
      }
    }
  };
}
__name(openAiBody, "openAiBody");
var estimatedInputTokens = /* @__PURE__ */ __name((body) => Math.ceil(bytes(JSON.stringify(body.messages ?? [])) / 2), "estimatedInputTokens");
function createChoose(o = {}) {
  const upstream = o.fetch ?? ((url, init) => fetch(url, init));
  const newKey = o.newKey ?? (() => crypto.randomUUID());
  return /* @__PURE__ */ __name(async function choose(name, req, env, tools) {
    if (name !== "choose") return null;
    if (req.method !== "POST") throw new HttpError(405, "choose takes POST");
    requireReviewer(req, env);
    const body = await readJson(req, CHOOSE_BODY_CAP);
    if (!isRecord3(body) || !isAlias(body.learner)) throw new HttpError(400, "the body is not { learner, state, menu }");
    const extra = Object.keys(body).filter((k) => !["learner", "state", "menu"].includes(k));
    if (extra.length > 0) throw new HttpError(400, "the body carries a field this endpoint does not take", { error: "unknown-field" });
    const state = checkedState(body.state);
    const menu = rebuiltMenu(body.menu, state.task.simulation);
    if (standinOf(env) === "scripted") {
      const a = scriptedChoice({ state, menu });
      return send(200, { ok: true, chooser: SCRIPTED_CHOOSER, outcome: "choice", choice: a.choice, reason: a.reason, requestId: null });
    }
    const why = liveChooserProblem(env);
    if (why !== null) throw new HttpError(503, "the live chooser is disabled on this server", { error: "live-disabled", why });
    const request = openAiBody(state, menu);
    if (estimatedInputTokens(request) > MAX_INPUT_TOKENS) throw new HttpError(413, "the request would pass the input token limit", { error: "token-limit", limit: MAX_INPUT_TOKENS });
    let used;
    let over;
    try {
      used = (await env.DB.prepare("SELECT COUNT(*) AS n FROM guidance_ledger WHERE provider = 'openai'").first())?.n ?? 0;
      over = (await env.DB.prepare("SELECT COUNT(*) AS n FROM guidance_ledger WHERE provider = 'openai' AND (input_tokens > ? OR output_tokens > ?)").bind(MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS).first())?.n ?? 0;
    } catch {
      throw new HttpError(503, "the ledger cannot count chooser calls", { error: "live-disabled", why: "ledger" });
    }
    const cap = callCap(env);
    if (used >= cap) throw new HttpError(429, "the call limit is reached", { error: "call-cap", cap, used });
    if (over > 0) throw new HttpError(429, "a token limit was passed; no further call is made", { error: "token-limit" });
    const operation = `openai:${newKey()}`;
    await env.DB.prepare("INSERT INTO guidance_ledger (learner, operation, micro_usd, at, status, provider) VALUES (?, ?, 0, ?, 'reserved', 'openai')").bind(body.learner, operation, tools.now()).run();
    const settle = /* @__PURE__ */ __name((status, http, requestId2, input2, output2) => env.DB.prepare("UPDATE guidance_ledger SET status = ?, http_status = ?, request_id = ?, input_tokens = ?, output_tokens = ? WHERE operation = ?").bind(status, http, requestId2, input2, output2, operation).run(), "settle");
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), CHOOSE_TIMEOUT_MS);
    let res;
    try {
      res = await upstream(`${OPENAI_ORIGIN}/v1/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json", "User-Agent": "hazbot-experimental/1" },
        body: JSON.stringify(request),
        redirect: "manual",
        signal: ac.signal
      });
    } catch {
      await settle("failed", null, null, null, null);
      throw new HttpError(502, "the model provider could not be reached", { error: "upstream", stage: "network" });
    } finally {
      clearTimeout(timer);
    }
    const requestId = res.headers.get("x-request-id");
    if (res.status >= 300 && res.status < 400) {
      await settle("failed", res.status, requestId, null, null);
      throw new HttpError(502, "the model provider answered with a redirect, which is refused", { error: "upstream", stage: "redirect", upstreamStatus: res.status, requestId });
    }
    let json = null;
    try {
      json = await res.json();
    } catch {
    }
    if (res.status !== 200) {
      const code = isRecord3(json) && isRecord3(json.error) && typeof json.error.code === "string" ? json.error.code : null;
      await settle("failed", res.status, requestId, null, null);
      throw new HttpError(502, "the model provider refused", { error: "upstream", stage: "call", upstreamStatus: res.status, upstreamCode: code, requestId });
    }
    const usage = isRecord3(json) && isRecord3(json.usage) ? json.usage : {};
    const input = typeof usage.prompt_tokens === "number" ? usage.prompt_tokens : null;
    const output = typeof usage.completion_tokens === "number" ? usage.completion_tokens : null;
    const message = isRecord3(json) && Array.isArray(json.choices) && isRecord3(json.choices[0]) && isRecord3(json.choices[0].message) ? json.choices[0].message : null;
    const content = message && typeof message.content === "string" ? message.content : null;
    const checked = content === null ? { ok: false, why: message && typeof message.refusal === "string" ? "refused" : "no-content" } : checkAnswer(content, menu);
    await settle(checked.ok ? "settled" : "invalid", res.status, requestId, input, output);
    if (!checked.ok) return send(200, { ok: true, chooser: OPENAI_CHOOSER, outcome: "invalid", why: checked.why, requestId });
    return send(200, { ok: true, chooser: OPENAI_CHOOSER, outcome: "choice", choice: checked.answer.choice, reason: checked.answer.reason, requestId });
  }, "choose");
}
__name(createChoose, "createChoose");
var FL_API_VERSION = "2026-12-01";
var ANSWER_MAX_CHARS = 1e3;
var UPSTREAM_TIMEOUT_MS = 12e4;
var isRecord4 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var SUBJECT = { "wildfire-model": "Wildfire science investigation", "flooding-model": "Flood science investigation" };
function readEventStream(body) {
  const parts = { display: [], conversation: [] };
  let safety = null;
  let done = false;
  let error = null;
  let requestId = null;
  let charge = null;
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    let e;
    try {
      e = JSON.parse(line.slice(5).trim());
    } catch {
      continue;
    }
    if (!isRecord4(e)) continue;
    if (e.type === "metadata" && typeof e.request_id === "string") requestId = e.request_id;
    else if (e.type === "content" && typeof e.text === "string" && (e.part === "display" || e.part === "conversation")) parts[e.part].push(e.text);
    else if ((e.type === "safety_status" || e.type === "safety_update") && typeof e.level === "string") safety = e.level;
    else if (e.type === "error") error = typeof e.code === "string" ? e.code : "error";
    else if (e.type === "done") {
      done = true;
      const c = isRecord4(e.commercial) && isRecord4(e.commercial.charge) ? e.commercial.charge.amount_micro_usd : null;
      if (typeof c === "number") charge = c;
    }
  }
  const text = (parts.display.length > 0 ? parts.display : parts.conversation).join("");
  return { text, safety, done, error, requestId, chargeMicroUsd: charge };
}
__name(readEventStream, "readEventStream");
function createTurns(o = {}) {
  const upstream = o.fetch ?? ((url, init) => fetch(url, init));
  const newKey = o.newKey ?? (() => crypto.randomUUID());
  return /* @__PURE__ */ __name(async function turns(name, req, env, tools) {
    if (name !== "turns") return null;
    if (req.method !== "POST") throw new HttpError(405, "turns takes POST");
    requireReviewer(req, env);
    const body = await readJson(req, GUIDANCE_CAPS.smallBody * 2);
    if (!isRecord4(body) || !isAlias(body.learner) || typeof body.question !== "string" || typeof body.answer !== "string") throw new HttpError(400, "the body is not { learner, question, answer }");
    const extra = Object.keys(body).filter((k) => !["learner", "question", "answer"].includes(k));
    if (extra.length > 0) throw new HttpError(400, "the body carries a field this endpoint does not take", { error: "unknown-field" });
    const question = questionById(body.question.startsWith(ASK_OWL_PREFIX) ? body.question.slice(ASK_OWL_PREFIX.length) : body.question);
    if (question === null) throw new HttpError(400, "unknown question", { error: "unknown-question" });
    const answer = body.answer.trim();
    if (answer === "" || answer.length > ANSWER_MAX_CHARS) throw new HttpError(400, `the answer is empty or over ${ANSWER_MAX_CHARS} characters`);
    const why = liveLearnProblem(env);
    if (why !== null) throw new HttpError(503, "live turns are disabled on this server", { error: "live-disabled", why });
    const limit = budgetLimit(env);
    const used = await spent(env.DB);
    if (used + TURN_PRICE_MICRO_USD > limit) throw new HttpError(429, "the spending limit is reached", { error: "budget", limitMicroUsd: limit, spentMicroUsd: used });
    const operation = newKey();
    await env.DB.prepare("INSERT INTO guidance_ledger (learner, operation, micro_usd, at, status) VALUES (?, ?, ?, ?, 'reserved')").bind(body.learner, operation, TURN_PRICE_MICRO_USD, tools.now()).run();
    const settle = /* @__PURE__ */ __name(async (status, requestId = null) => {
      if (requestId !== null) {
        try {
          await env.DB.prepare("UPDATE guidance_ledger SET status = ?, request_id = ? WHERE operation = ?").bind(status, requestId, operation).run();
          return;
        } catch {
        }
      }
      await env.DB.prepare("UPDATE guidance_ledger SET status = ? WHERE operation = ?").bind(status, operation).run();
    }, "settle");
    const headers = /* @__PURE__ */ __name((key) => ({
      Authorization: `Bearer ${env.FL_API_KEY}`,
      "FL-API-Version": FL_API_VERSION,
      "X-User-Id": body.learner,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
      "User-Agent": "hazbot-experimental/1"
    }), "headers");
    const call = /* @__PURE__ */ __name(async (path, key, payload) => {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), UPSTREAM_TIMEOUT_MS);
      try {
        const res = await upstream(`${FL_ORIGIN}${path}`, { method: "POST", headers: headers(key), body: JSON.stringify(payload), redirect: "manual", signal: ac.signal });
        if (res.status >= 300 && res.status < 400) throw new HttpError(502, "the provider answered with a redirect, which is refused", { error: "upstream", stage: path === "/v1/chat" ? "turn" : "session", upstreamStatus: res.status });
        return res;
      } finally {
        clearTimeout(t);
      }
    }, "call");
    const refusal = /* @__PURE__ */ __name(async (res, stage) => {
      let code = null;
      let requestId = null;
      try {
        const j = await res.json();
        if (isRecord4(j)) {
          code = typeof j.code === "string" ? j.code : null;
          requestId = typeof j.request_id === "string" ? j.request_id : null;
        }
      } catch {
      }
      throw new HttpError(502, "the provider refused", { error: "upstream", stage, upstreamStatus: res.status, upstreamCode: code, requestId });
    }, "refusal");
    try {
      const prepared = await call("/v1/quest/sessions", `${operation}-s`, { setup: { task: { kind: "practice", subject: SUBJECT[question.sim] ?? "Science investigation", assignment: question.text } } });
      if (prepared.status !== 200 && prepared.status !== 201) await refusal(prepared, "session");
      const session = await prepared.json();
      const sessionId = isRecord4(session) && typeof session.session_id === "string" ? session.session_id : null;
      if (sessionId === null) throw new HttpError(502, "the provider's session had no id", { error: "upstream", stage: "session", upstreamStatus: prepared.status });
      const turn = await call("/v1/chat", `${operation}-t`, { session_id: sessionId, prompt: answer, posture: "feedback", quest: { operation: "turn", requested_support: "auto", team_dialog: false } });
      if (turn.status !== 200) await refusal(turn, "turn");
      const reply = readEventStream(await turn.text());
      if (reply.error !== null || !reply.done || reply.text.trim() === "") {
        await settle("failed", reply.requestId);
        throw new HttpError(502, "the provider's reply did not complete", { error: "upstream", stage: "stream", upstreamCode: reply.error, requestId: reply.requestId });
      }
      await settle("settled", reply.requestId);
      return send(200, { ok: true, question: question.id, text: reply.text, safety: reply.safety, requestId: reply.requestId, chargeMicroUsd: reply.chargeMicroUsd, spentMicroUsd: used + TURN_PRICE_MICRO_USD, limitMicroUsd: limit });
    } catch (e) {
      if (e instanceof HttpError) {
        if (e.body.stage !== "stream") await settle("failed");
        throw e;
      }
      await settle("failed");
      throw new HttpError(502, "the provider could not be reached", { error: "upstream", stage: "network" });
    }
  }, "turns");
}
__name(createTurns, "createTurns");
var DEMO_USERS_API = "hazbot-demo-users";
var DEMO_USERS_API_VERSION = 1;
var API_BASE = "/api/users";
var USER_ID_SHAPE = /^[a-z]{2,12}-[a-z]{2,12}-[a-z]{2,12}-[0-9]{2}$/;
var isUserId = /* @__PURE__ */ __name((s) => typeof s === "string" && USER_ID_SHAPE.test(s), "isUserId");
var SHOWN_KEYS = ["kind", "openingId", "phase", "form"];
var ANSWER_KEYS = ["kind", "openingId", "phase", "shownSeq", "questionId", "question", "text", "version", "previousSeq", "assistance", "supportSeq"];
var DISMISSED_KEYS = ["kind", "openingId", "phase", "shownSeq"];
var STAMPS = ["seq", "at", "rung"];
var isRecord5 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq2 = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 1, "isSeq");
var isText = /* @__PURE__ */ __name((x) => typeof x === "string" && x.trim() !== "", "isText");
var oneOf = /* @__PURE__ */ __name((values, x) => typeof x === "string" && values.includes(x), "oneOf");
function openingProblem(x) {
  if (!isRecord5(x) || x.kind !== "opening") return null;
  if (!oneOf(OPENING_IDS, x.openingId)) return "openingId is not one of the openings";
  const allowed = x.phase === "shown" ? SHOWN_KEYS : x.phase === "answer" ? ANSWER_KEYS : x.phase === "dismissed" ? DISMISSED_KEYS : void 0;
  if (allowed === void 0) return "phase is not shown, answer or dismissed";
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !STAMPS.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of an opening ${String(x.phase)} entry`;
  const missing = allowed.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (x.phase === "shown") return oneOf(OPENING_FORMS, x.form) ? null : "form is not modal or beside";
  if (!isSeq2(x.shownSeq)) return "shownSeq is not a seq";
  if (x.phase === "dismissed") return null;
  if (!oneOf(OPENING_QUESTION_IDS, x.questionId)) return "questionId is not one of the opening questions (know, wonder, connect)";
  if (!isText(x.question)) return "question is missing or empty";
  if (!isText(x.text)) return "text is missing or empty (an empty answer writes nothing)";
  if (!Number.isInteger(x.version) || x.version < 1) return "version is not a whole number from 1";
  if (x.version === 1 ? x.previousSeq !== null : !isSeq2(x.previousSeq)) return "previousSeq is null exactly for version 1, else a seq";
  if (!oneOf(ASSISTANCE_STATES, x.assistance)) return "assistance is not an assistance state";
  if (x.supportSeq !== null && !isSeq2(x.supportSeq)) return "supportSeq is neither null nor a seq";
  return null;
}
__name(openingProblem, "openingProblem");
function openingLinkProblem(x, earlier) {
  if (!isRecord5(x) || x.kind !== "opening" || x.phase === "shown") return null;
  const shown = earlier.find((e) => e.seq === x.shownSeq);
  if (shown === void 0 || shown.kind !== "opening" || shown.phase !== "shown" || shown.openingId !== x.openingId) {
    return `shownSeq ${String(x.shownSeq)} is not a showing of ${String(x.openingId)} in the record`;
  }
  if (x.phase !== "answer" || x.previousSeq === null) return null;
  const prev = earlier.find((e) => e.seq === x.previousSeq);
  if (prev === void 0 || prev.kind !== "opening" || prev.phase !== "answer" || prev.openingId !== x.openingId || prev.questionId !== x.questionId || prev.version !== x.version - 1) {
    return `previousSeq ${String(x.previousSeq)} is not version ${x.version - 1} of ${String(x.questionId)}`;
  }
  return null;
}
__name(openingLinkProblem, "openingLinkProblem");
var SHOWN_KEYS2 = ["kind", "deckId", "phase", "form", "trigger"];
var DISMISSED_KEYS2 = ["kind", "deckId", "phase", "shownSeq", "reached", "of"];
var STAMPS2 = ["seq", "at", "rung"];
var isRecord6 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq3 = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 1, "isSeq");
var oneOf2 = /* @__PURE__ */ __name((values, x) => typeof x === "string" && values.includes(x), "oneOf");
function contextProblem(x) {
  if (!isRecord6(x) || x.kind !== "context") return null;
  if (typeof x.deckId !== "string" || x.deckId.trim() === "") return "deckId is missing or empty";
  const allowed = x.phase === "shown" ? SHOWN_KEYS2 : x.phase === "dismissed" ? DISMISSED_KEYS2 : void 0;
  if (allowed === void 0) return "phase is not shown or dismissed";
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !STAMPS2.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a context ${String(x.phase)} entry`;
  const missing = allowed.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (x.phase === "shown") {
    if (!oneOf2(OPENING_FORMS, x.form)) return "form is not modal or beside";
    return oneOf2(CONTEXT_TRIGGERS, x.trigger) ? null : "trigger is not entry or reopen";
  }
  if (!isSeq3(x.shownSeq)) return "shownSeq is not a seq";
  if (!Number.isInteger(x.of) || x.of < 1) return "of is not a whole number from 1";
  if (!Number.isInteger(x.reached) || x.reached < 1 || x.reached > x.of) return "reached is not a whole number from 1 to of";
  return null;
}
__name(contextProblem, "contextProblem");
function contextLinkProblem(x, earlier) {
  if (!isRecord6(x) || x.kind !== "context" || x.phase !== "dismissed") return null;
  const shown = earlier.find((e) => e.seq === x.shownSeq);
  if (shown === void 0 || shown.kind !== "context" || shown.phase !== "shown" || shown.deckId !== x.deckId) {
    return `shownSeq ${String(x.shownSeq)} is not a showing of ${String(x.deckId)} in the record`;
  }
  return null;
}
__name(contextLinkProblem, "contextLinkProblem");
var PROVE_KEY_PREFIX = "R-prove:";
var isProveSupport = /* @__PURE__ */ __name((e) => e !== void 0 && e.kind === "support" && typeof e.decisionKey === "string" && e.decisionKey.startsWith(PROVE_KEY_PREFIX), "isProveSupport");
function isProvePosing(entries, p) {
  if (p.kind !== "statement" || p.response !== null || p.supportSeq === null) return false;
  const s = p.supportSeq;
  return isProveSupport(entries.find((x) => x.seq === s));
}
__name(isProvePosing, "isProvePosing");
var KEYS = ["kind", "posedSeq", "statementId", "who", "move", "text", "cited"];
var OPTIONAL = ["said"];
var STAMPS3 = ["seq", "at", "rung"];
var isRecord7 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq4 = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 1, "isSeq");
var oneOf3 = /* @__PURE__ */ __name((values, x) => typeof x === "string" && values.includes(x), "oneOf");
function citedProblem(cited) {
  if (!Array.isArray(cited)) return "cited is not a list";
  if (cited.length > CMM_MAX_CITED) return `cited holds more than ${CMM_MAX_CITED} references`;
  const seen = /* @__PURE__ */ new Set();
  for (const r of cited) {
    if (!isRecord7(r)) return "a cited reference is not an object";
    if (r.kind === "run") {
      if (Object.keys(r).some((k) => k !== "kind" && k !== "run") || !isSeq4(r.run)) return 'a cited run is not {kind: "run", run: <whole number from 1>}';
    } else if (r.kind === "item") {
      if (Object.keys(r).some((k) => k !== "kind" && k !== "item") || typeof r.item !== "string" || r.item.trim() === "") return 'a cited item is not {kind: "item", item: <id>}';
    } else return "a cited reference is not a run or a saved item";
    const key = JSON.stringify([r.kind, r.run ?? r.item]);
    if (seen.has(key)) return "a reference is cited twice";
    seen.add(key);
  }
  return null;
}
__name(citedProblem, "citedProblem");
function cmmTurnProblem(x) {
  if (!isRecord7(x) || x.kind !== "cmm-turn") return null;
  const extra = Object.keys(x).find((k) => !KEYS.includes(k) && !OPTIONAL.includes(k) && !STAMPS3.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a cmm-turn`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (!isSeq4(x.posedSeq)) return "posedSeq is not a seq";
  if (typeof x.statementId !== "string" || x.statementId.trim() === "") return "statementId is missing or empty";
  if (x.who === "student") {
    if ("said" in x) return "a student turn has no said (the student's words are its text)";
    if (x.move !== null && x.move !== "close") return "a student turn's move is null or close";
    if (x.text !== null) {
      if (typeof x.text !== "string" || x.text.trim() === "") return "a student turn's text is null or words";
      if (x.text !== x.text.trim()) return "a student turn's text is kept trimmed";
      if (x.text.length > CMM_TEXT_MAX_CHARS) return `a student turn's text is longer than ${CMM_TEXT_MAX_CHARS} characters`;
    }
    const c = citedProblem(x.cited);
    if (c !== null) return c;
    if (x.text === null && x.cited.length === 0 && x.move === null) return "a student turn says nothing (no text, no cited run, not a close)";
    return null;
  }
  if (!oneOf3(SIBLINGS, x.who)) return "who is not the student or one of the siblings";
  if (!oneOf3(CMM_MOVES, x.move)) return "a sibling turn's move is not one of the menu's moves";
  if (x.text !== null) return "a sibling turn records no text (its words are the move's word row)";
  if (!Array.isArray(x.cited) || x.cited.length !== 0) return "a sibling turn cites nothing";
  if ("said" in x && typeof x.said !== "string") return "a sibling turn's said is a string when present";
  return null;
}
__name(cmmTurnProblem, "cmmTurnProblem");
function cmmTurnLinkProblem(x, earlier) {
  if (!isRecord7(x) || x.kind !== "cmm-turn") return null;
  const p = earlier.find((e) => e.seq === x.posedSeq);
  if (p === void 0 || p.kind !== "statement" || p.response !== null || p.statementId !== x.statementId || !isProvePosing(earlier, p)) {
    return `posedSeq ${String(x.posedSeq)} is not a counterclaim posing of ${String(x.statementId)} in the record`;
  }
  return null;
}
__name(cmmTurnLinkProblem, "cmmTurnLinkProblem");
var KEYS2 = ["kind", "actor", "askedSeq", "question", "text"];
var STAMPS4 = ["seq", "at", "rung"];
var isRecord8 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq5 = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 1, "isSeq");
function owlResponseProblem(x) {
  if (!isRecord8(x) || x.kind !== "owl-response") return null;
  const extra = Object.keys(x).find((k) => !KEYS2.includes(k) && !STAMPS4.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of an owl-response`;
  const missing = KEYS2.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (x.actor !== "student") return "actor is not the student";
  if (!isSeq5(x.askedSeq)) return "askedSeq is not a seq";
  if (typeof x.question !== "string" || x.question.trim() === "") return "question is missing or empty";
  if (typeof x.text !== "string" || x.text.trim() === "") return "text is missing or empty";
  if (x.text !== x.text.trim()) return "text is kept trimmed";
  if (x.text.length > OWL_RESPONSE_MAX_CHARS) return `text is longer than ${OWL_RESPONSE_MAX_CHARS} characters`;
  return null;
}
__name(owlResponseProblem, "owlResponseProblem");
var isOwlAsk = /* @__PURE__ */ __name((a) => a.type === "owlAsk" || a.type === "owlAskPicture", "isOwlAsk");
function owlResponseLinkProblem(x, earlier) {
  if (!isRecord8(x) || x.kind !== "owl-response") return null;
  const asked = earlier.find((e) => e.seq === x.askedSeq);
  if (asked === void 0 || asked.kind !== "action-dispatched" || !isOwlAsk(asked.action) || asked.action.text.trim() !== x.question) {
    return `askedSeq ${String(x.askedSeq)} is not an owlAsk of this question in the record`;
  }
  if (earlier.some((e) => e.kind === "owl-response" && e.askedSeq === x.askedSeq)) return `the question asked at #${String(x.askedSeq)} already has a response`;
  return null;
}
__name(owlResponseLinkProblem, "owlResponseLinkProblem");
var CURRICULUM = /^[A-Za-z0-9._:-]{1,64}$/;
var ID_MAX = 200;
var TITLE_MAX = 200;
var SHAPE_TEXT_MAX = 500;
var COLOR_MAX = 64;
var KEYS3 = {
  create: ["doc"],
  "page-add": ["page", "title", "index"],
  "page-rename": ["page", "title"],
  "page-delete": ["page"],
  "page-select": ["page"],
  "page-order": ["pages"],
  "block-insert": ["page", "index", "block", "via"],
  "block-move": ["block", "index"],
  "block-remove": ["block"],
  text: ["block", "text"],
  drawing: ["block", "view", "shapes"],
  artifact: ["block", "views", "flipped", "annotations", "moment"],
  claim: ["block", "expanded", "runs"],
  "block-update": ["block"],
  "drawer-add": ["item", "index"],
  "drawer-remove": ["item"],
  replace: ["doc"]
};
var OPTIONAL2 = { artifact: ["moment"] };
var HEAD = ["kind", "curriculum", "op"];
var STAMPS5 = ["seq", "at", "rung"];
var isRecord9 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isId = /* @__PURE__ */ __name((x) => typeof x === "string" && x.trim() !== "" && x.length <= ID_MAX, "isId");
var isIndex = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 0, "isIndex");
var isTitle = /* @__PURE__ */ __name((x) => typeof x === "string" && x.length <= TITLE_MAX, "isTitle");
var exactly = /* @__PURE__ */ __name((x, keys, optional = []) => {
  const extra = Object.keys(x).find((k) => !keys.includes(k) && !optional.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of it`;
  const missing = keys.find((k) => !(k in x) && !optional.includes(k));
  return missing !== void 0 ? `field "${missing}" is missing` : null;
}, "exactly");
function shapeProblem(s) {
  if (!isRecord9(s)) return "a shape is not an object";
  const e = exactly(s, ["id", "tool", "points", "color"], ["text"]);
  if (e !== null) return `a shape: ${e}`;
  if (!isId(s.id)) return "a shape's id is not an id";
  if (!STORYBOARD_SHAPE_TOOLS.includes(s.tool)) return "a shape's tool is not one of the drawing tools";
  if (!Array.isArray(s.points)) return "a shape's points are not a list";
  for (const p of s.points) {
    if (!Array.isArray(p) || p.length !== 2 || !p.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1)) return "a shape's point is not two numbers in 0..1";
  }
  if (typeof s.color !== "string" || s.color.trim() === "" || s.color.length > COLOR_MAX) return "a shape's colour is not a colour";
  if ("text" in s && (typeof s.text !== "string" || s.text.length > SHAPE_TEXT_MAX)) return `a shape's text is not a string of at most ${SHAPE_TEXT_MAX} characters`;
  return null;
}
__name(shapeProblem, "shapeProblem");
var shapesProblem = /* @__PURE__ */ __name((x) => {
  if (!Array.isArray(x)) return "shapes are not a list";
  for (const s of x) {
    const p = shapeProblem(s);
    if (p !== null) return p;
  }
  return null;
}, "shapesProblem");
var viewsProblem = /* @__PURE__ */ __name((x) => Array.isArray(x) && (x.length === 1 || x.length === 2) && x.every(isId) ? null : "views are not one or two view ids", "viewsProblem");
var momentProblem = /* @__PURE__ */ __name((x) => x === null || typeof x === "number" && Number.isFinite(x) ? null : "moment is not a number or null", "momentProblem");
var annotationsProblem = /* @__PURE__ */ __name((x) => {
  if (!Array.isArray(x)) return "annotations are not a list";
  for (const a of x) {
    const p = shapesProblem(a);
    if (p !== null) return p;
  }
  return null;
}, "annotationsProblem");
function blockProblem(b) {
  if (!isRecord9(b)) return "a block is not an object";
  if (!isId(b.id)) return "a block's id is not an id";
  switch (b.kind) {
    case "text":
      return exactly(b, ["id", "kind", "text"]) ?? (typeof b.text === "string" ? null : "a text block's text is not a string");
    case "claim":
      return exactly(b, ["id", "kind", "claim", "expanded", "runs"]) ?? (isId(b.claim) && typeof b.expanded === "boolean" && Array.isArray(b.runs) && b.runs.every(isId) ? null : "a claim block is not {claim, expanded, runs}");
    case "run":
      return exactly(b, ["id", "kind", "item"]) ?? (isId(b.item) ? null : "a run block's item is not an id");
    case "artifact": {
      const e = exactly(b, ["id", "kind", "item", "views", "flipped", "annotations"], ["drawings", "moment"]);
      if (e !== null) return `an artifact block: ${e}`;
      if (!isId(b.item)) return "an artifact block's item is not an id";
      if (typeof b.flipped !== "boolean") return "an artifact block's flipped is not true or false";
      const v = viewsProblem(b.views) ?? annotationsProblem(b.annotations);
      if (v !== null) return v;
      if ("moment" in b) {
        const m = momentProblem(b.moment);
        if (m !== null) return m;
      }
      if ("drawings" in b) {
        if (!isRecord9(b.drawings)) return "an artifact block's drawings are not an object";
        for (const [view, shapes] of Object.entries(b.drawings)) {
          if (!isId(view)) return "a drawing's view is not an id";
          const p = shapesProblem(shapes);
          if (p !== null) return p;
        }
      }
      return null;
    }
    default:
      return "a block is not text, claim, run or artifact";
  }
}
__name(blockProblem, "blockProblem");
var itemProblem = /* @__PURE__ */ __name((x) => isRecord9(x) && (exactly(x, ["kind", "ref"]) === null && (x.kind === "run" || x.kind === "claim") || exactly(x, ["kind", "ref", "text"]) === null && x.kind === "question" && typeof x.text === "string" && x.text.trim() !== "" && x.text.length <= ID_MAX) && isId(x.ref) ? null : "item is not {kind: run | claim, ref} or {kind: question, ref, text}", "itemProblem");
function docProblem(d) {
  if (!isRecord9(d)) return "doc is not an object";
  const e = exactly(d, ["version", "pages", "active", "drawer"]);
  if (e !== null) return `doc: ${e}`;
  if (d.version !== 1) return "doc's version is not 1";
  if (!Array.isArray(d.pages) || d.pages.length === 0) return "doc has no pages";
  const ids = /* @__PURE__ */ new Set();
  const blockIds = /* @__PURE__ */ new Set();
  for (const p of d.pages) {
    if (!isRecord9(p) || exactly(p, ["id", "title", "blocks"]) !== null || !isId(p.id) || !isTitle(p.title) || !Array.isArray(p.blocks)) return "a page is not {id, title, blocks}";
    if (ids.has(p.id)) return "two pages have one id";
    ids.add(p.id);
    for (const b of p.blocks) {
      const bp = blockProblem(b);
      if (bp !== null) return bp;
      const id = b.id;
      if (blockIds.has(id)) return "two blocks have one id";
      blockIds.add(id);
    }
  }
  if (typeof d.active !== "string" || !ids.has(d.active)) return "doc's active page is not one of its pages";
  if (!Array.isArray(d.drawer)) return "doc's drawer is not a list";
  for (const i of d.drawer) {
    const ip = itemProblem(i);
    if (ip !== null) return ip;
  }
  return null;
}
__name(docProblem, "docProblem");
function storyboardEntryChars(x) {
  const own = {};
  for (const [k, v] of Object.entries(x)) if (!STAMPS5.includes(k)) own[k] = v;
  return JSON.stringify(own).length;
}
__name(storyboardEntryChars, "storyboardEntryChars");
function storyboardProblem(x) {
  if (!isRecord9(x) || x.kind !== "storyboard") return null;
  if (typeof x.op !== "string" || !STORYBOARD_OPS.includes(x.op)) return "op is not one of the storyboard's ops";
  const op = x.op;
  const e = exactly(x, [...HEAD, ...KEYS3[op]], [...OPTIONAL2[op] ?? [], ...STAMPS5]);
  if (e !== null) return `${op}: ${e}`;
  if (typeof x.curriculum !== "string" || !CURRICULUM.test(x.curriculum)) return "curriculum is not a curriculum id";
  const size = storyboardEntryChars(x);
  if (size > STORYBOARD_ENTRY_MAX_CHARS) return `the entry is ${size} characters; the limit is ${STORYBOARD_ENTRY_MAX_CHARS}`;
  switch (op) {
    case "create":
    case "replace":
      return docProblem(x.doc);
    case "page-add":
      return isId(x.page) && isTitle(x.title) && isIndex(x.index) ? null : "page-add is not {page, title, index}";
    case "page-rename":
      return isId(x.page) && isTitle(x.title) ? null : "page-rename is not {page, title}";
    case "page-delete":
    case "page-select":
      return isId(x.page) ? null : `${op}'s page is not an id`;
    case "page-order":
      return Array.isArray(x.pages) && x.pages.length > 0 && x.pages.every(isId) && new Set(x.pages).size === x.pages.length ? null : "page-order's pages are not distinct ids";
    case "block-insert":
      if (!isId(x.page) || !isIndex(x.index)) return "block-insert's page or index is not valid";
      if (x.via !== null && !STORYBOARD_VIAS.includes(x.via)) return "block-insert's via is not one of the ways a block is added";
      return blockProblem(x.block);
    case "block-move":
      return isId(x.block) && isIndex(x.index) ? null : "block-move is not {block, index}";
    case "block-remove":
      return isId(x.block) ? null : "block-remove's block is not an id";
    case "text":
      return isId(x.block) && typeof x.text === "string" ? null : "text is not {block, text}";
    case "drawing":
      if (!isId(x.block) || !isId(x.view)) return "drawing's block or view is not an id";
      return shapesProblem(x.shapes);
    case "artifact":
      if (!isId(x.block) || typeof x.flipped !== "boolean") return "artifact's block or flipped is not valid";
      return viewsProblem(x.views) ?? annotationsProblem(x.annotations) ?? ("moment" in x ? momentProblem(x.moment) : null);
    case "claim":
      return isId(x.block) && typeof x.expanded === "boolean" && Array.isArray(x.runs) && x.runs.every(isId) ? null : "claim is not {block, expanded, runs}";
    case "block-update":
      return blockProblem(x.block);
    case "drawer-add":
      return itemProblem(x.item) ?? (isIndex(x.index) ? null : "drawer-add's index is not a whole number");
    case "drawer-remove":
      return itemProblem(x.item);
  }
}
__name(storyboardProblem, "storyboardProblem");
function storyboardLinkProblem(x, earlier) {
  if (!isRecord9(x) || x.kind !== "storyboard") return null;
  const created = earlier.some((e) => e.kind === "storyboard" && e.op === "create" && e.curriculum === x.curriculum);
  if (x.op === "create") return created ? `the storyboard of ${String(x.curriculum)} was already created in the record` : null;
  return created ? null : `no storyboard of ${String(x.curriculum)} was created in the record before this ${String(x.op)}`;
}
__name(storyboardLinkProblem, "storyboardLinkProblem");
var KEYS4 = ["kind", "item", "text"];
var STAMPS6 = ["seq", "at", "rung"];
var isRecord10 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isText2 = /* @__PURE__ */ __name((x) => typeof x === "string" && x.trim() !== "", "isText");
var length = /* @__PURE__ */ __name((s) => [...s].length, "length");
function noteText(raw) {
  const one = raw.replace(/\s+/g, " ").trim();
  if (one === "") return null;
  return [...one].slice(0, NOTE_MAX_CHARS).join("").trim();
}
__name(noteText, "noteText");
function noteProblem(x) {
  if (!isRecord10(x) || x.kind !== "note") return null;
  if ("field" in x && x.field !== "title") return 'field is "title" or absent';
  const extra = Object.keys(x).find((k) => !KEYS4.includes(k) && k !== "field" && !STAMPS6.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a note entry`;
  const missing = KEYS4.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (!isText2(x.item)) return "item is missing or empty";
  if (x.text === null) return null;
  if (!isText2(x.text)) return "text is neither null nor words (an empty note is written as null)";
  if (noteText(x.text) !== x.text) return "text is not one trimmed line";
  if (length(x.text) > NOTE_MAX_CHARS) return `text is longer than ${NOTE_MAX_CHARS} characters`;
  return null;
}
__name(noteProblem, "noteProblem");
function noteLinkProblem(x, earlier) {
  if (!isRecord10(x) || x.kind !== "note") return null;
  if (!earlier.some((e) => e.kind === "saved" && e.item === x.item)) return `item ${String(x.item)} was never saved`;
  const title = x.field === "title";
  const now = title ? titleOf(earlier, x.item) : noteOf(earlier, x.item);
  if (x.text === now) return x.text === null ? `item ${String(x.item)} has no ${title ? "title" : "note"} to remove` : `the ${title ? "title" : "note"} is unchanged`;
  return null;
}
__name(noteLinkProblem, "noteLinkProblem");
function noteOf(entries, item) {
  let text = null;
  for (const e of entries) if (e.kind === "note" && e.item === item && e.field === void 0) text = e.text;
  return text;
}
__name(noteOf, "noteOf");
function titleOf(entries, item) {
  let text = null;
  for (const e of entries) if (e.kind === "note" && e.item === item && e.field === "title") text = e.text;
  return text;
}
__name(titleOf, "titleOf");
var KEYS5 = ["kind", "source", "activity", "text"];
var OPTIONAL3 = ["variables"];
var VARIABLE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
var STAMPS7 = ["seq", "at", "rung"];
var ACTIVITY = /^a\d+$/;
var isRecord11 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var length2 = /* @__PURE__ */ __name((s) => [...s].length, "length");
function questionText(raw) {
  const one = raw.replace(/\s+/g, " ").trim();
  if (one === "") return null;
  return [...one].slice(0, QUESTION_MAX_CHARS).join("").trim();
}
__name(questionText, "questionText");
function questionProblem(x) {
  if (!isRecord11(x) || x.kind !== "question-set") return null;
  const extra = Object.keys(x).find((k) => !KEYS5.includes(k) && !STAMPS7.includes(k) && !OPTIONAL3.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a question-set entry`;
  const missing = KEYS5.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (!QUESTION_SOURCES.includes(x.source)) return `source "${String(x.source)}" is not one of ${QUESTION_SOURCES.join(", ")}`;
  if ("variables" in x) {
    if (x.source !== "written") return "only a written question carries variables";
    const v = x.variables;
    if (!Array.isArray(v)) return "variables is not a list";
    if (v.length > QUESTION_MAX_VARIABLES) return `more than ${QUESTION_MAX_VARIABLES} variables`;
    if (!v.every((id) => typeof id === "string" && VARIABLE_ID.test(id))) return "a variable is not an id";
    if (new Set(v).size !== v.length) return "a variable is repeated";
  }
  if (x.source === "written") {
    if (x.activity !== null) return "a written question names no activity";
    if (typeof x.text !== "string" || x.text.trim() === "") return "a written question has no text";
    if (length2(x.text) > QUESTION_MAX_CHARS) return `text is longer than ${QUESTION_MAX_CHARS} characters`;
    if (questionText(x.text) !== x.text) return "text is not one trimmed line";
    return null;
  }
  if (typeof x.activity !== "string" || !ACTIVITY.test(x.activity)) return "activity is not a<n>";
  if (x.text !== null) return "an activity's question carries no text (its words are the curriculum's)";
  return null;
}
__name(questionProblem, "questionProblem");
var FRAMED_KINDS = /* @__PURE__ */ new Set(["student-event", "saved"]);
var carriesFrame = /* @__PURE__ */ __name((kind) => FRAMED_KINDS.has(kind), "carriesFrame");
function ownFrame(e) {
  if (e.kind === "student-event" || e.kind === "saved") return e.frame ?? null;
  return void 0;
}
__name(ownFrame, "ownFrame");
function framesOf(entries) {
  const out = /* @__PURE__ */ new Map();
  for (const e of entries) {
    if (e.kind === "abandoned") out.set(e.seq, out.get(e.startedSeq) ?? null);
    else out.set(e.seq, ownFrame(e));
  }
  return out;
}
__name(framesOf, "framesOf");
function frameView(entries, frame) {
  const frames = framesOf(entries);
  return entries.filter((e) => {
    const f = frames.get(e.seq);
    return f === void 0 || f === frame;
  });
}
__name(frameView, "frameView");
function frameProblem(x) {
  if (x === null || typeof x !== "object" || Array.isArray(x)) return null;
  const r = x;
  if (typeof r.kind !== "string" || !carriesFrame(r.kind) || !("frame" in r)) return null;
  return typeof r.frame === "string" && r.frame.trim() !== "" ? null : "frame is neither absent nor a simulation key";
}
__name(frameProblem, "frameProblem");
function shownSetup(e) {
  if (e.kind !== "student-event" || e.name !== MODEL_SHOWN_EVENT || e.frame === void 0) return null;
  const to = e.data?.to;
  return typeof to === "string" && to !== "" ? to : null;
}
__name(shownSetup, "shownSetup");
function setupsOf(entries) {
  const out = /* @__PURE__ */ new Map();
  const current = /* @__PURE__ */ new Map();
  for (const e of entries) {
    const shown = shownSetup(e);
    if (shown !== null && e.kind === "student-event") current.set(e.frame, shown);
    if (e.kind === "abandoned") {
      if (out.has(e.startedSeq)) out.set(e.seq, out.get(e.startedSeq));
      continue;
    }
    const f = ownFrame(e);
    if (f === void 0 || f === null) continue;
    out.set(e.seq, current.get(f) ?? null);
  }
  return out;
}
__name(setupsOf, "setupsOf");
function setupView(entries, frame, setup) {
  const view = frameView(entries, frame);
  if (frame === null) return view;
  const setups = setupsOf(entries);
  return view.filter((e) => !setups.has(e.seq) || setups.get(e.seq) === setup);
}
__name(setupView, "setupView");
function itemView(entries, saved) {
  if (saved.frame === void 0) return frameView(entries, null);
  return setupView(entries, saved.frame, setupsOf(entries).get(saved.seq) ?? null);
}
__name(itemView, "itemView");
function itemIdOf(x) {
  return x.pausedSeq === null ? `run:${x.sessionId}:${x.startedSeq}` : `moment:${x.sessionId}:${x.startedSeq}:${x.pausedSeq}`;
}
__name(itemIdOf, "itemIdOf");
function sessionAt(entries, seq) {
  let id = null;
  for (const e of entries) {
    if (e.seq >= seq) break;
    if (e.kind === "session") id = e.sessionId;
  }
  return id;
}
__name(sessionAt, "sessionAt");
var START_NAMES = /* @__PURE__ */ new Set(["SimulationStarted", "StartedModel", "ModelStarted"]);
var STOP_NAMES = /* @__PURE__ */ new Set(["SimulationStopped", "StoppedModel", "ModelStopped"]);
var isStart = /* @__PURE__ */ __name((e) => e?.kind === "student-event" && START_NAMES.has(e.name), "isStart");
var isStop = /* @__PURE__ */ __name((e) => e?.kind === "student-event" && STOP_NAMES.has(e.name), "isStop");
function itemOf(entries, startedSeq, pausedSeq = null) {
  const start = entries.find((e) => e.seq === startedSeq);
  if (!isStart(start)) return null;
  if (pausedSeq !== null && !(pausedSeq > startedSeq && isStop(entries.find((e) => e.seq === pausedSeq)))) return null;
  const sessionId = sessionAt(entries, startedSeq);
  if (sessionId === null) return null;
  const ids = { sessionId, startedSeq, pausedSeq };
  return { item: itemIdOf(ids), itemKind: pausedSeq === null ? "run" : "moment", ...ids, page: start.rung };
}
__name(itemOf, "itemOf");
var KEYS6 = {
  saved: ["kind", "item", "itemKind", "sessionId", "startedSeq", "pausedSeq", "page", "pieces", "reproducible", "reason", "assistance", "supportSeq"],
  unsaved: ["kind", "item", "assistance", "supportSeq"],
  attachment: ["kind", "op", "item", "stance", "thinkingSeq", "assistance", "supportSeq"]
};
var STAMPS8 = ["seq", "at", "rung"];
var OPTIONAL4 = { saved: ["frame"] };
var FILLED = ["assistance", "supportSeq"];
var isRecord12 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq6 = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 1, "isSeq");
var isText3 = /* @__PURE__ */ __name((x) => typeof x === "string" && x.trim() !== "", "isText");
var oneOf4 = /* @__PURE__ */ __name((values, x) => typeof x === "string" && values.includes(x), "oneOf");
var isSavedRunKind = /* @__PURE__ */ __name((x) => x === "saved" || x === "unsaved" || x === "attachment", "isSavedRunKind");
function savedRunProblem(x) {
  if (!isRecord12(x) || !isSavedRunKind(x.kind)) return null;
  const allowed = KEYS6[x.kind];
  const optional = OPTIONAL4[x.kind] ?? [];
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !STAMPS8.includes(k) && !optional.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a ${x.kind} entry`;
  const missing = allowed.find((k) => !(k in x) && !FILLED.includes(k));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if ("assistance" in x && !oneOf4(ASSISTANCE_STATES, x.assistance)) return "assistance is not an assistance state";
  if ("supportSeq" in x && x.supportSeq !== null && !isSeq6(x.supportSeq)) return "supportSeq is neither null nor a seq";
  if (!isText3(x.item)) return "item is missing or empty";
  if (x.kind === "unsaved") return null;
  if (x.kind === "attachment") {
    if (!oneOf4(ATTACHMENT_OPS, x.op)) return "op is not attach, detach or keep";
    if (!oneOf4(ATTACHMENT_STANCES, x.stance)) return "stance is not supports or against";
    if (!isSeq6(x.thinkingSeq)) return "thinkingSeq is not a seq";
    return null;
  }
  if (!oneOf4(SAVED_ITEM_KINDS, x.itemKind)) return "itemKind is not run or moment";
  if (!isText3(x.sessionId)) return "sessionId is missing or empty";
  if (!isSeq6(x.startedSeq)) return "startedSeq is not a seq";
  if (x.itemKind === "run" ? x.pausedSeq !== null : !isSeq6(x.pausedSeq)) {
    return x.itemKind === "run" ? "a run has no pausedSeq" : "a moment needs pausedSeq";
  }
  if (x.item !== itemIdOf({ sessionId: x.sessionId, startedSeq: x.startedSeq, pausedSeq: x.pausedSeq })) {
    return "item is not the id of its session, start and pause";
  }
  if (x.page !== null && typeof x.page !== "string") return "page is neither null nor a page id";
  if (!Array.isArray(x.pieces) || x.pieces.some((p) => !oneOf4(CONTENT_PIECES, p)) || new Set(x.pieces).size !== x.pieces.length) {
    return "pieces is not a list of distinct content pieces";
  }
  if (typeof x.reproducible !== "boolean") return "reproducible is not true or false";
  if (x.reproducible ? x.reason !== null : !isText3(x.reason)) {
    return x.reproducible ? "a reproducible item has no reason" : "an item that is not reproducible needs a reason";
  }
  return frameProblem(x);
}
__name(savedRunProblem, "savedRunProblem");
function savedRunLinkProblem(x, earlier) {
  if (!isRecord12(x) || !isSavedRunKind(x.kind)) return null;
  if (x.kind === "saved") {
    const id = itemOf(earlier, x.startedSeq, x.pausedSeq);
    if (id === null) return `startedSeq ${String(x.startedSeq)}${x.pausedSeq !== null ? ` / pausedSeq ${String(x.pausedSeq)}` : ""} is not a run${x.pausedSeq !== null ? " paused" : ""} in the record`;
    if (id.sessionId !== x.sessionId) return `the run started in session ${id.sessionId}, not ${String(x.sessionId)}`;
    if (id.page !== x.page) return `the run happened on page ${String(id.page)}, not ${String(x.page)}`;
    return null;
  }
  if (!earlier.some((e) => e.kind === "saved" && e.item === x.item)) return `item ${String(x.item)} was never saved`;
  if (x.kind === "attachment") {
    const v = earlier.find((e) => e.seq === x.thinkingSeq);
    if (v?.kind !== "thinking" || v.box !== "think") return `thinkingSeq ${String(x.thinkingSeq)} is not a version of the think box`;
  }
  return null;
}
__name(savedRunLinkProblem, "savedRunLinkProblem");
function shelf(entries) {
  const latest = /* @__PURE__ */ new Map();
  for (const e of entries) {
    if (e.kind === "saved") {
      latest.delete(e.item);
      latest.set(e.item, e);
    } else if (e.kind === "unsaved") latest.set(e.item, null);
  }
  return [...latest.values()].filter((e) => e !== null);
}
__name(shelf, "shelf");
function wordingOf(entries, seq) {
  const bySeq = /* @__PURE__ */ new Map();
  for (const e of entries) bySeq.set(e.seq, e);
  let v = bySeq.get(seq);
  if (v?.kind !== "thinking" || v.box !== "think") return null;
  while (v.previousSeq !== null) {
    const prev = bySeq.get(v.previousSeq);
    if (prev?.kind !== "thinking") break;
    if (!v.kept && !formOnly(v, prev)) break;
    v = prev;
  }
  return v.seq;
}
__name(wordingOf, "wordingOf");
function formOnly(v, prev) {
  return v.claim !== void 0 && prev.claim === v.claim && prev.form !== v.form && prev.text === v.text && JSON.stringify(prev.evidence) === JSON.stringify(v.evidence);
}
__name(formOnly, "formOnly");
function attachmentsOf(entries, thinkingSeq) {
  const wording = wordingOf(entries, thinkingSeq);
  if (wording === null) return [];
  const current = /* @__PURE__ */ new Map();
  for (const e of entries) {
    if (e.kind !== "attachment" || wordingOf(entries, e.thinkingSeq) !== wording) continue;
    current.delete(e.item);
    if (e.op !== "detach") current.set(e.item, { item: e.item, stance: e.stance, seq: e.seq });
  }
  return [...current.values()];
}
__name(attachmentsOf, "attachmentsOf");
var CLAIM_ID = /^claim-[1-9]\d*$/;
var SUB_QUESTION_ID = /^subq-[1-9]\d*$/;
var QUESTION_TARGET = "question";
var isRecord13 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq7 = /* @__PURE__ */ __name((x) => typeof x === "number" && Number.isInteger(x) && x > 0, "isSeq");
var same = /* @__PURE__ */ __name((a, b) => JSON.stringify(a) === JSON.stringify(b), "same");
var isClaimVersion = /* @__PURE__ */ __name((e) => e.kind === "thinking" && typeof e.claim === "string", "isClaimVersion");
function claimVersions(entries, claim) {
  return entries.filter((e) => isClaimVersion(e) && e.claim === claim);
}
__name(claimVersions, "claimVersions");
function claimEvidence(entries, claim) {
  const vs = claimVersions(entries, claim);
  const latest = vs[vs.length - 1];
  if (!latest) return { runs: [], items: [] };
  const runs = [...new Set(latest.evidence.flatMap((r) => r.kind === "run" ? [r.run] : []))];
  const items = attachmentsOf(entries, latest.seq).map((a) => ({ item: a.item, stance: a.stance }));
  return { runs, items };
}
__name(claimEvidence, "claimEvidence");
var evidenceCount = /* @__PURE__ */ __name((ev) => ev.runs.length + ev.items.length, "evidenceCount");
function attachedTargets(entries, claim) {
  const on = [];
  for (const e of entries) {
    if (e.kind !== "claim-attached" && e.kind !== "claim-detached" || e.claim !== claim) continue;
    const i = on.indexOf(e.target);
    if (i >= 0) on.splice(i, 1);
    if (e.kind === "claim-attached") on.push(e.target);
  }
  return on;
}
__name(attachedTargets, "attachedTargets");
function subQuestionsOf(entries) {
  const by = /* @__PURE__ */ new Map();
  for (const e of entries) {
    if (e.kind !== "sub-question") continue;
    const got = by.get(e.subQuestion);
    by.set(e.subQuestion, { subQuestion: e.subQuestion, text: e.text, page: got ? got.page : e.rung, seq: got ? got.seq : e.seq });
  }
  return [...by.values()];
}
__name(subQuestionsOf, "subQuestionsOf");
var TEST_FROM_IDS = new Set([...FLOOD_TRIAD_STATEMENTS, ...WILDFIRE_STATEMENTS].map((r) => r.id));
var STATEMENT_FROM_IDS = /* @__PURE__ */ new Set([...TEST_FROM_IDS, ...EVO_PROPOSED_STATEMENTS.map((r) => r.id), ...INTRO_STATEMENTS.map((r) => r.id)]);
function statementAnswered(entries, id) {
  return entries.some((e) => e.kind === "statement" && e.statementId === id && e.response !== null);
}
__name(statementAnswered, "statementAnswered");
function statementPosed(entries, id) {
  return entries.some((e) => e.kind === "statement" && e.statementId === id && e.response === null);
}
__name(statementPosed, "statementPosed");
var latestOf = /* @__PURE__ */ __name((entries, claim) => {
  const vs = claimVersions(entries, claim);
  return vs[vs.length - 1] ?? null;
}, "latestOf");
function subQuestionText(raw) {
  const one = raw.replace(/\s+/g, " ").trim();
  if (one === "") return null;
  return [...one].slice(0, QUESTION_MAX_CHARS).join("").trim();
}
__name(subQuestionText, "subQuestionText");
function thinkingClaimProblem(x) {
  if (!isRecord13(x) || x.kind !== "thinking") return null;
  const has2 = "claim" in x;
  const hasForm = "form" in x;
  if (!has2 && !hasForm) return "from" in x ? "from names no claim" : null;
  if (!has2) return "a form names no claim";
  if (!hasForm) return "a claim has no form";
  if (typeof x.claim !== "string" || !CLAIM_ID.test(x.claim)) return "claim is not claim-<n>";
  if (!CLAIM_FORMS.includes(x.form)) return `form "${String(x.form)}" is not one of ${CLAIM_FORMS.join(", ")}`;
  if (x.box !== "think") return "a claim is a version of the think box";
  if ("removed" in x && (x.removed !== true || x.previousSeq === null)) return "removed is true, and only on a later version";
  if (x.version === 1 && x.text === "" && !(typeof x.from === "string" && !CLAIM_ID.test(x.from))) return "a statement with no words is a pinned statement, from an approved statement";
  return "from" in x ? fromProblem(x) : null;
}
__name(thinkingClaimProblem, "thinkingClaimProblem");
function fromProblem(x) {
  if (typeof x.from !== "string" || !(CLAIM_ID.test(x.from) || STATEMENT_FROM_IDS.has(x.from))) return "from is not claim-<n>";
  if (x.from === x.claim) return "a statement is not brought from itself";
  if (x.version !== 1 || x.previousSeq !== null) return "from is only on a statement's first version";
  if (x.form !== "think") return "a statement brought from another is in the think form";
  if (!Array.isArray(x.evidence) || x.evidence.length !== 0) return "a statement brought from another carries no evidence";
  return null;
}
__name(fromProblem, "fromProblem");
function thinkingClaimLinkProblem(x, earlier) {
  if (!isRecord13(x) || x.kind !== "thinking" || typeof x.claim !== "string") return null;
  const latest = latestOf(earlier, x.claim);
  if (latest === null) {
    if (x.version !== 1 || x.previousSeq !== null) return `${x.claim} has no earlier version`;
    if (typeof x.from === "string" && CLAIM_ID.test(x.from) && latestOf(earlier, x.from) === null) return `from: ${x.from} is not a statement in the record`;
    if (typeof x.from === "string" && !CLAIM_ID.test(x.from) && !statementAnswered(earlier, x.from) && !(x.text === "" && statementPosed(earlier, x.from))) return `from: ${x.from} has no answer in the record`;
    return null;
  }
  if (x.previousSeq !== latest.seq || x.version !== latest.version + 1) return `a version of ${x.claim} does not follow its latest (#${latest.seq})`;
  return null;
}
__name(thinkingClaimLinkProblem, "thinkingClaimLinkProblem");
var ATTACH_KEYS = ["kind", "claim", "target", "thinkingSeq", "runs", "items"];
var SUB_KEYS = ["kind", "subQuestion", "text"];
var STAMPS9 = ["seq", "at", "rung"];
var keyProblem = /* @__PURE__ */ __name((x, keys, kind) => {
  const extra = Object.keys(x).find((k) => !keys.includes(k) && !STAMPS9.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a ${kind} entry`;
  const missing = keys.find((k) => !(k in x));
  return missing !== void 0 ? `field "${missing}" is missing` : null;
}, "keyProblem");
function claimEntryProblem(x) {
  if (!isRecord13(x)) return null;
  if (x.kind === "claim-attached" || x.kind === "claim-detached") {
    const k = keyProblem(x, ATTACH_KEYS, x.kind);
    if (k !== null) return k;
    if (typeof x.claim !== "string" || !CLAIM_ID.test(x.claim)) return "claim is not claim-<n>";
    if (typeof x.target !== "string" || x.target !== QUESTION_TARGET && !SUB_QUESTION_ID.test(x.target)) return `target is not "${QUESTION_TARGET}" or subq-<n>`;
    if (!isSeq7(x.thinkingSeq)) return "thinkingSeq is not a seq";
    if (!Array.isArray(x.runs) || !x.runs.every((r) => Number.isInteger(r) && r > 0)) return "runs is not a list of run numbers";
    if (!Array.isArray(x.items)) return "items is not a list";
    for (const i of x.items) {
      if (!isRecord13(i) || Object.keys(i).length !== 2 || typeof i.item !== "string" || i.item === "" || !ATTACHMENT_STANCES.includes(i.stance)) return "an item is not {item, stance}";
    }
    return null;
  }
  if (x.kind === "sub-question") {
    const k = keyProblem(x, SUB_KEYS, "sub-question");
    if (k !== null) return k;
    if (typeof x.subQuestion !== "string" || !SUB_QUESTION_ID.test(x.subQuestion)) return "subQuestion is not subq-<n>";
    if (typeof x.text !== "string" || subQuestionText(x.text) !== x.text) return "text is not one trimmed, non-blank line";
    if ([...x.text].length > QUESTION_MAX_CHARS) return `text is longer than ${QUESTION_MAX_CHARS} characters`;
    return null;
  }
  return null;
}
__name(claimEntryProblem, "claimEntryProblem");
function claimEntryLinkProblem(x, earlier) {
  if (!isRecord13(x) || x.kind !== "claim-attached" && x.kind !== "claim-detached") return null;
  const e = x;
  const latest = latestOf(earlier, e.claim);
  if (latest === null) return `${e.claim} is not a statement in the record`;
  if (e.thinkingSeq !== latest.seq) return `thinkingSeq is not ${e.claim}'s latest version (#${latest.seq})`;
  const ev = claimEvidence(earlier, e.claim);
  if (!same(ev.runs, e.runs) || !same(ev.items, e.items)) return `runs and items are not ${e.claim}'s evidence at that moment`;
  if (e.kind === "claim-attached") {
    if (latest.form !== "claim") return `${e.claim} is not in the claim form`;
    if (evidenceCount(ev) === 0) return `${e.claim} has no evidence`;
    if (attachedTargets(earlier, e.claim).includes(e.target)) return `${e.claim} is already attached to ${e.target}`;
    if (e.target !== QUESTION_TARGET && !subQuestionsOf(earlier).some((s) => s.subQuestion === e.target)) return `${e.target} is not a sub-question in the record`;
    return null;
  }
  return attachedTargets(earlier, e.claim).includes(e.target) ? null : `${e.claim} is not attached to ${e.target}`;
}
__name(claimEntryLinkProblem, "claimEntryLinkProblem");
var KEYS7 = ["kind", "stanceSeq", "question", "text", "version", "previousSeq", "assistance", "supportSeq"];
var STAMPS10 = ["seq", "at", "rung"];
var isRecord14 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq8 = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 1, "isSeq");
var isText4 = /* @__PURE__ */ __name((x) => typeof x === "string" && x.trim() !== "", "isText");
function rationaleProblem(x) {
  if (!isRecord14(x) || x.kind !== "rationale") return null;
  const extra = Object.keys(x).find((k) => !KEYS7.includes(k) && !STAMPS10.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a rationale`;
  const missing = KEYS7.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (!isSeq8(x.stanceSeq)) return "stanceSeq is not a seq";
  if (!isText4(x.question)) return "question is missing or empty";
  if (!isText4(x.text)) return "text is missing or empty (a skipped Why? writes nothing)";
  if (!Number.isInteger(x.version) || x.version < 1) return "version is not an integer from 1";
  if (x.version === 1 ? x.previousSeq !== null : !isSeq8(x.previousSeq)) return "previousSeq is null exactly for version 1, else a seq";
  if (typeof x.assistance !== "string" || !ASSISTANCE_STATES.includes(x.assistance)) return "assistance is not an assistance state";
  if (x.assistance !== "prompted-neutral" || x.supportSeq !== null) return "a rationale is stamped prompted-neutral with supportSeq null";
  return null;
}
__name(rationaleProblem, "rationaleProblem");
function rationaleLinkProblem(x, earlier) {
  if (!isRecord14(x) || x.kind !== "rationale") return null;
  const stance = earlier.find((e) => e.seq === x.stanceSeq);
  const isStance = stance !== void 0 && (stance.kind === "statement" && stance.response !== null || stance.kind === "opening" && stance.phase === "answer");
  if (!isStance) return `stanceSeq ${String(x.stanceSeq)} is not a stance (a statement answer) or an opening answer in the record`;
  if (x.previousSeq !== null) {
    const prev = earlier.find((e) => e.seq === x.previousSeq);
    if (prev === void 0 || prev.kind !== "rationale" || prev.stanceSeq !== x.stanceSeq || prev.version !== x.version - 1) {
      return `previousSeq ${String(x.previousSeq)} is not version ${x.version - 1} of the rationale for #${String(x.stanceSeq)}`;
    }
  }
  return null;
}
__name(rationaleLinkProblem, "rationaleLinkProblem");
function deriveRunCores(entries, lifecycle) {
  if (!lifecycle) return [];
  const tracker = lifecycle.create();
  const starts = /* @__PURE__ */ new Map();
  const runs = [];
  for (const e of entries) {
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started") starts.set(t.startedSeq, e);
    else if (t.kind === "completed") {
      const start = starts.get(t.startedSeq);
      if (!start) continue;
      const supports = [];
      for (const x of entries) {
        if (x.kind === "action-dispatched" && x.seq > start.seq && x.seq < e.seq) {
          supports.push({ seq: x.seq, source: x.source, type: x.action.type });
        }
      }
      runs.push({
        core: { run: runs.length + 1, rung: start.rung, startedSeq: start.seq, endedSeq: e.seq, supports },
        start,
        end: e
      });
    }
  }
  return runs;
}
__name(deriveRunCores, "deriveRunCores");
var POSED_KEYS = ["kind", "statementId", "presenter", "words", "response", "supportSeq"];
var SIBLING_POSED_KEYS = ["kind", "statementId", "presenter", "sibling", "words", "response", "supportSeq", "shownSeq"];
var SIGN_WORD_ACTIONS = ["showSigns", "changeSign", "familyDeliberate"];
var ANSWER_KEYS2 = ["kind", "statementId", "posedSeq", "response", "evidence", "prediction", "assistance", "supportSeq"];
var OPINION_KEYS = ["kind", "statementId", "posedSeq", "response", "assistance", "supportSeq"];
var UNCITED_KEYS = ["kind", "statementId", "posedSeq", "response", "evidence", "noEvidence", "prediction", "assistance", "supportSeq"];
var OPTIONAL_ANSWER_KEYS = ["certainty"];
var STAMPS11 = ["seq", "at", "rung"];
var isRecord15 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq9 = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 1, "isSeq");
var isText5 = /* @__PURE__ */ __name((x) => typeof x === "string" && x.trim() !== "", "isText");
var oneOf5 = /* @__PURE__ */ __name((values, x) => typeof x === "string" && values.includes(x), "oneOf");
function refProblem(ref, i) {
  if (!isRecord15(ref) || !oneOf5(EVIDENCE_REF_KINDS, ref.kind)) return `evidence[${i}] is not an evidence reference`;
  if (ref.kind === "run" && !isSeq9(ref.run)) return `evidence[${i}] is a run reference without a run number`;
  if (ref.kind === "item" && !isText5(ref.item)) return `evidence[${i}] is an item reference without an item id`;
  if (ref.kind === "runPoint") {
    if (!isSeq9(ref.startedSeq) || !isSeq9(ref.atSeq)) return `evidence[${i}] is a run point without startedSeq and atSeq`;
    if (ref.atSeq < ref.startedSeq) return `evidence[${i}] is a run point whose atSeq comes before its startedSeq`;
  }
  return null;
}
__name(refProblem, "refProblem");
function statementRunPointProblem(x, earlier, lifecycles) {
  if (!Array.isArray(x.evidence)) return null;
  const refs = x.evidence;
  if (!refs.some((r) => isRecord15(r) && r.kind === "runPoint")) return null;
  const lifecycle = lifecycles?.(null);
  const own = earlier.filter((e) => !(e.kind === "student-event" && e.frame !== void 0));
  for (let i = 0; i < refs.length; i++) {
    const r = refs[i];
    if (!isRecord15(r) || r.kind !== "runPoint") continue;
    const start = own.find((e) => e.seq === r.startedSeq);
    if (start === void 0 || start.kind !== "student-event") return `evidence[${i}] names startedSeq ${String(r.startedSeq)}, which is no event of the page's simulation in the record`;
    if (!earlier.some((e) => e.seq === r.atSeq)) return `evidence[${i}] names atSeq ${String(r.atSeq)}, which is not in the record`;
    if (lifecycles === void 0) continue;
    if (!lifecycle) return `evidence[${i}] is a run point on a simulation with no run lifecycle`;
    const tracker = lifecycle.create();
    let opened = false;
    for (const e of own) {
      if (e.kind === "session") tracker.observeSession?.(e.seq);
      if (e.kind !== "student-event") continue;
      const t = tracker.observe(e.name, e.data, e.seq);
      if (t.kind === "started" && t.startedSeq === r.startedSeq) opened = true;
      if (t.kind === "completed" && t.startedSeq === r.startedSeq) return `evidence[${i}] is a run point on a completed run (cite it as a run)`;
    }
    if (!opened) return `evidence[${i}] names startedSeq ${String(r.startedSeq)}, which opened no run`;
  }
  return null;
}
__name(statementRunPointProblem, "statementRunPointProblem");
var CITABLE_ITEM_KINDS = ["run"];
function statementItemProblem(x, earlier, lifecycles) {
  if (!Array.isArray(x.evidence)) return null;
  const refs = x.evidence;
  if (!refs.some((r) => isRecord15(r) && r.kind === "item")) return null;
  const onShelf = shelf(earlier);
  for (let i = 0; i < refs.length; i++) {
    const r = refs[i];
    if (!isRecord15(r) || r.kind !== "item") continue;
    const saved = onShelf.find((e) => e.item === r.item);
    if (saved === void 0) return `evidence[${i}] names item ${String(r.item)}, which is not on the shelf`;
    if (!CITABLE_ITEM_KINDS.includes(saved.itemKind)) return `evidence[${i}] names a saved ${saved.itemKind}, which cannot be cited`;
    if (lifecycles === void 0) continue;
    const frame = saved.frame ?? null;
    const lifecycle = lifecycles(frame);
    const done = deriveRunCores(itemView(earlier, saved), lifecycle).some((c) => c.core.startedSeq === saved.startedSeq);
    if (!done) return `evidence[${i}] names item ${saved.item}, whose run is not completed`;
  }
  return null;
}
__name(statementItemProblem, "statementItemProblem");
function frameProblem2(frame) {
  if (frame === null) return null;
  if (!isRecord15(frame) || !oneOf5(FRAME_VARIABLES, frame.variable) || !oneOf5(FRAME_OUTCOMES, frame.outcome) || !oneOf5(FRAME_DIRECTIONS, frame.direction) || Object.keys(frame).length !== 3) {
    return "prediction.frame is neither null nor a fill-in frame";
  }
  return null;
}
__name(frameProblem2, "frameProblem");
function statementProblem(x) {
  if (!isRecord15(x) || x.kind !== "statement") return null;
  if (!isText5(x.statementId)) return "statementId is missing or empty";
  const posed = x.response === null;
  const bySibling = posed && x.presenter === "sibling";
  const uncited = !posed && "noEvidence" in x;
  const allowed = bySibling ? SIBLING_POSED_KEYS : posed ? POSED_KEYS : x.response === "opinion" ? OPINION_KEYS : uncited ? UNCITED_KEYS : ANSWER_KEYS2;
  const optional = posed ? [] : OPTIONAL_ANSWER_KEYS;
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !optional.includes(k) && !STAMPS11.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a statement ${posed ? "posing" : "answer"}`;
  const missing = allowed.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (x.supportSeq !== null && !isSeq9(x.supportSeq)) return "supportSeq is neither null nor a seq";
  if (posed) {
    if (!oneOf5(PRESENTERS, x.presenter)) return "presenter is not one of the presenters";
    if (!isText5(x.words)) return "words are missing or empty";
    if (bySibling) {
      if (!oneOf5(SIBLINGS, x.sibling)) return "sibling is not one of the siblings";
      if (!isSeq9(x.shownSeq)) return "shownSeq is not a seq";
    }
    return null;
  }
  if (!oneOf5(STATEMENT_RESPONSES, x.response)) return "response is not agree, disagree or wonder (or opinion)";
  if (!isSeq9(x.posedSeq)) return "posedSeq is not a seq";
  if (!oneOf5(ASSISTANCE_STATES, x.assistance)) return "assistance is not an assistance state";
  if ("certainty" in x && !oneOf5(CERTAINTIES, x.certainty)) return "certainty is not one of the certainties";
  if (x.response === "opinion") return null;
  if (!Array.isArray(x.evidence)) return "evidence is not a list";
  for (let i = 0; i < x.evidence.length; i++) {
    const p = refProblem(x.evidence[i], i);
    if (p !== null) return p;
  }
  if (uncited) {
    if (x.response !== "agree" && x.response !== "disagree") return "only an agree or disagree may cite no evidence";
    if (!oneOf5(NO_EVIDENCE_REASONS, x.noEvidence)) return "noEvidence is not one of the reasons";
    if (x.evidence.length !== 0) return `an ${x.response} with noEvidence cites nothing`;
    if (x.prediction !== null) return `${x.response} carries no prediction`;
    return null;
  }
  if (x.response === "wonder") {
    const p = x.prediction;
    if (p === null) return x.evidence.length === 0 ? null : "a wonder with no prediction cites nothing";
    if (!isRecord15(p)) return "wonder needs a prediction";
    if (!isText5(p.text)) return "wonder needs a prediction with text";
    if (Object.keys(p).some((k) => k !== "text" && k !== "frame") || !("frame" in p)) return "prediction is not {text, frame}";
    return frameProblem2(p.frame);
  }
  if (x.evidence.length === 0) return `${x.response} needs at least one piece of evidence`;
  if (x.prediction !== null) return `${x.response} carries no prediction`;
  return null;
}
__name(statementProblem, "statementProblem");
function statementLinkProblem(x, earlier, lifecycles) {
  if (!isRecord15(x) || x.kind !== "statement") return null;
  if (x.response === null) return x.presenter === "sibling" ? signLinkProblem(x, earlier) : null;
  const posing = earlier.find((e) => e.seq === x.posedSeq);
  if (posing === void 0 || posing.kind !== "statement" || posing.response !== null) {
    return `posedSeq ${String(x.posedSeq)} is not a statement posing in the record`;
  }
  if (posing.statementId !== x.statementId) {
    return `posedSeq ${String(x.posedSeq)} poses ${posing.statementId}, not ${String(x.statementId)}`;
  }
  return statementItemProblem(x, earlier, lifecycles) ?? statementRunPointProblem(x, earlier, lifecycles);
}
__name(statementLinkProblem, "statementLinkProblem");
function signLinkProblem(x, earlier) {
  const shown = earlier.find((e) => e.seq === x.shownSeq);
  const action = shown?.kind === "action-dispatched" ? shown.action : null;
  if (!action || !SIGN_WORD_ACTIONS.includes(action.type)) {
    return `shownSeq ${String(x.shownSeq)} is not an action in the record that put up a sign`;
  }
  const signs = Array.isArray(action.signs) ? action.signs : [action];
  const held = signs.find((s) => isRecord15(s) && s.sibling === x.sibling);
  if (!held) return `shownSeq ${String(x.shownSeq)} put up no sign held by ${String(x.sibling)}`;
  if (held.idea !== x.statementId) return `the sign ${String(x.sibling)} held has the idea ${String(held.idea)}, not ${String(x.statementId)}`;
  if (held.text !== x.words) return `the sign ${String(x.sibling)} held does not carry the posing's words`;
  return null;
}
__name(signLinkProblem, "signLinkProblem");
var KEYS8 = ["kind", "sim", "actor", "endedSeq", "points", "holes", "nonFinite", "areaUnit", "areaFactor", "gaugeUnit", "gaugeFactor", "decimals", "area", "gauges"];
var OPTIONAL5 = ["readAt"];
var STAMPS12 = ["seq", "at", "rung"];
var CUT_EVENTS = /* @__PURE__ */ new Set(["SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"]);
var isRecord16 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isSeq10 = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 1, "isSeq");
var isCount = /* @__PURE__ */ __name((x) => Number.isInteger(x) && x >= 0, "isCount");
var SCALE = 10 ** FLOOD_TIME_COURSE_FORMAT.decimals;
var roundValue = /* @__PURE__ */ __name((v) => {
  const r = Math.round(v * SCALE) / SCALE;
  return r === 0 ? 0 : r;
}, "roundValue");
function seriesProblem(name, s, points) {
  if (!Array.isArray(s)) return `${name} is not a list`;
  if (s.length !== points) return `${name} has ${s.length} values, not points (${points})`;
  for (let i = 0; i < s.length; i++) {
    const v = s[i];
    if (v === null) continue;
    if (typeof v !== "number" || !Number.isFinite(v)) return `${name}[${i}] is neither null nor a finite number`;
    if (roundValue(v) !== v) return `${name}[${i}] is not rounded to ${FLOOD_TIME_COURSE_FORMAT.decimals} decimals`;
  }
  return null;
}
__name(seriesProblem, "seriesProblem");
function timeCourseProblem(x) {
  if (!isRecord16(x) || x.kind !== "time-course") return null;
  if (x.sim === LAB_TIME_COURSE_FORMAT.sim) return labTimeCourseProblem(x);
  const extra = Object.keys(x).find((k) => !KEYS8.includes(k) && !STAMPS12.includes(k) && !OPTIONAL5.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a time-course entry`;
  const missing = KEYS8.find((k) => !(k in x));
  if (missing !== void 0) return `field "${missing}" is missing`;
  const f = FLOOD_TIME_COURSE_FORMAT;
  if (x.sim !== f.sim) return `sim is not ${f.sim}`;
  if (x.actor !== "activity") return 'actor is not "activity"';
  if (!isSeq10(x.endedSeq)) return "endedSeq is not a seq";
  if (!isSeq10(x.points)) return "points is not a whole number from 1";
  if (!isCount(x.holes)) return "holes is not a whole number from 0";
  if (!isCount(x.nonFinite)) return "nonFinite is not a whole number from 0";
  if (x.areaUnit !== f.areaUnit || x.areaFactor !== f.areaFactor) return `the area is not in ${f.areaUnit} with the dataset's factor ${f.areaFactor}`;
  if (x.gaugeUnit !== f.gaugeUnit || x.gaugeFactor !== f.gaugeFactor) return `the gauges are not in ${f.gaugeUnit} with the factor ${f.gaugeFactor}`;
  if (x.decimals !== f.decimals) return `decimals is not ${f.decimals}`;
  if ("readAt" in x && !TIME_COURSE_READ_POINTS.includes(x.readAt)) return `readAt is not one of ${TIME_COURSE_READ_POINTS.join(", ")}`;
  const points = x.points;
  const area = seriesProblem("area", x.area, points);
  if (area !== null) return area;
  if (!Array.isArray(x.gauges)) return "gauges is not a list";
  for (let g = 0; g < x.gauges.length; g++) {
    const p = seriesProblem(`gauges[${g}]`, x.gauges[g], points);
    if (p !== null) return p;
  }
  const nulls = [x.area, ...x.gauges].reduce((n, s) => n + s.filter((v) => v === null).length, 0);
  if (nulls !== x.holes + x.nonFinite) return `the series hold ${nulls} nulls, not holes + nonFinite (${String(x.holes)} + ${String(x.nonFinite)})`;
  const bytes2 = JSON.stringify(x).length;
  if (bytes2 > f.maxEntryBytes) return `the entry is ${bytes2} bytes as JSON, more than ${f.maxEntryBytes}`;
  return null;
}
__name(timeCourseProblem, "timeCourseProblem");
function timeCourseLinkProblem(x, earlier) {
  if (!isRecord16(x) || x.kind !== "time-course") return null;
  if (x.sim === LAB_TIME_COURSE_FORMAT.sim) return labTimeCourseLinkProblem(x, earlier);
  const end = earlier.find((e) => e.seq === x.endedSeq);
  if ("readAt" in x) {
    const name = end?.kind === "student-event" ? end.name : null;
    const why = end?.kind === "student-event" ? end.data?.reason : void 0;
    if (x.readAt === "pause" && name !== "SimulationStopped") return `endedSeq ${String(x.endedSeq)} is not a pause (SimulationStopped) in the record`;
    if (x.readAt === "cut" && !(name !== null && (CUT_EVENTS.has(name) || name === "SimulationEnded" && why !== "ByItself"))) {
      return `endedSeq ${String(x.endedSeq)} is not a cut (a SimulationEnded with another reason than ByItself, a Restart or a Reload) in the record`;
    }
    if (earlier.some((e) => e.kind === "time-course" && e.endedSeq === x.endedSeq)) return `the entry #${String(x.endedSeq)} already has a time-course entry`;
    return null;
  }
  const reason = end?.kind === "student-event" ? end.data?.reason : void 0;
  if (end === void 0 || end.kind !== "student-event" || end.name !== "SimulationEnded" || reason !== "ByItself") {
    return `endedSeq ${String(x.endedSeq)} is not a natural end (SimulationEnded, ByItself) in the record`;
  }
  if (earlier.some((e) => e.kind === "time-course" && e.endedSeq === x.endedSeq)) return `the run ended at #${String(x.endedSeq)} already has a time-course entry`;
  return null;
}
__name(timeCourseLinkProblem, "timeCourseLinkProblem");
var LAB_KEYS = ["kind", "sim", "actor", "endedSeq", "readAt", ...LAB_READ_KEYS];
var LAB_LINK = { pause: "StoppedModel", cut: "ReloadedModel", moment: "StartedModel" };
var LAB_BANK = ["bankColumns", "saturatedBankColumns", "standingBankColumns", "riverTopY"];
var LAB_SURFACE = ["farmStanding", "pavementStanding"];
function labTimeCourseProblem(x) {
  const extra = Object.keys(x).find((k) => !LAB_KEYS.includes(k) && !STAMPS12.includes(k));
  if (extra !== void 0) return `field "${extra}" is not part of a Lab time-course entry`;
  const missing = LAB_KEYS.find((k) => !(k in x) && k !== "bankRainInRiver");
  if (missing !== void 0) return `field "${missing}" is missing`;
  if (x.actor !== "activity") return 'actor is not "activity"';
  if (!isSeq10(x.endedSeq)) return "endedSeq is not a seq";
  if (!LAB_READ_POINTS.includes(x.readAt)) return `readAt is not one of ${LAB_READ_POINTS.join(", ")}`;
  if (!isCount(x.ticks)) return "ticks is not a whole number from 0";
  if (x.template !== null && typeof x.template !== "string") return "template is neither a string nor null";
  for (const k of ["bankColumns", "saturatedBankColumns", "standingBankColumns", "farmStanding", "pavementStanding"]) {
    if (x[k] !== null && !isCount(x[k])) return `${k} is neither null nor a whole number from 0`;
  }
  if (x.riverTopY !== null && !Number.isInteger(x.riverTopY)) return "riverTopY is neither null nor a whole number";
  for (const group of [LAB_BANK, LAB_SURFACE]) {
    const nulls = group.filter((k) => x[k] === null).length;
    if (nulls !== 0 && nulls !== group.length) return `${group.join(", ")} are not all null or all present`;
  }
  if ("bankRainInRiver" in x) {
    if (x.bankRainInRiver !== null && !isCount(x.bankRainInRiver)) return "bankRainInRiver is neither null nor a whole number from 0";
    if (x.bankRainInRiver !== null && x.bankColumns === null) return "bankRainInRiver is present but the bank fields are null";
  }
  const bytes2 = JSON.stringify(x).length;
  if (bytes2 > LAB_TIME_COURSE_FORMAT.maxEntryBytes) return `the entry is ${bytes2} bytes as JSON, more than ${LAB_TIME_COURSE_FORMAT.maxEntryBytes}`;
  return null;
}
__name(labTimeCourseProblem, "labTimeCourseProblem");
function labTimeCourseLinkProblem(x, earlier) {
  const want = LAB_LINK[x.readAt];
  const at = earlier.find((e) => e.seq === x.endedSeq);
  if (want === void 0 || at === void 0 || at.kind !== "student-event" || at.name !== want) {
    return `endedSeq ${String(x.endedSeq)} is not a ${want ?? "known read point's event"} in the record`;
  }
  if (earlier.some((e) => e.kind === "time-course" && e.sim === "lab" && e.endedSeq === x.endedSeq && e.readAt === x.readAt)) {
    return `the entry #${String(x.endedSeq)} already has a Lab time-course entry read at ${String(x.readAt)}`;
  }
  return null;
}
__name(labTimeCourseLinkProblem, "labTimeCourseLinkProblem");
function upgradeEntry(entry) {
  if (entry === null || typeof entry !== "object") return entry;
  if (entry.kind === "thinking") {
    return entry.kept === void 0 ? { ...entry, kept: false } : entry;
  }
  if (entry.kind !== "student-event") return entry;
  const e = entry;
  if (e.actor !== void 0 && e.causeSeq !== void 0 && e.assistance !== void 0 && e.supportSeq !== void 0) {
    return entry;
  }
  return {
    ...entry,
    actor: e.actor ?? "student",
    causeSeq: e.causeSeq ?? null,
    assistance: e.assistance ?? "unaided",
    supportSeq: e.supportSeq ?? null
  };
}
__name(upgradeEntry, "upgradeEntry");
var isRecord17 = /* @__PURE__ */ __name((x) => x !== null && typeof x === "object" && !Array.isArray(x), "isRecord");
var isContentLine = /* @__PURE__ */ __name((x) => isRecord17(x) && typeof x.content === "string" && !("kind" in x), "isContentLine");
function contentProblem(x) {
  if (x.content === "") return "content names no item";
  if (typeof x.piece !== "string" || !CONTENT_PIECES.includes(x.piece)) return "piece is not a content piece";
  if (!("value" in x)) return "value is missing";
  const extra = Object.keys(x).find((k) => k !== "content" && k !== "piece" && k !== "value");
  if (extra !== void 0) return `field "${extra}" is not part of a content line`;
  return null;
}
__name(contentProblem, "contentProblem");
function parseExport(text) {
  const out = [];
  const content = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "") continue;
    const parsed = JSON.parse(line);
    if (isContentLine(parsed)) {
      const x = parsed;
      const problem2 = contentProblem(x);
      if (problem2 !== null) throw new Error(`line ${i + 1}: content line refused: ${problem2}`);
      content.push({ content: x.content, piece: x.piece, value: x.value });
      continue;
    }
    const entry = upgradeEntry(parsed);
    const problem = statementProblem(entry) ?? statementLinkProblem(entry, out);
    if (problem !== null) throw new Error(`line ${i + 1}: statement entry refused: ${problem}`);
    const opening = openingProblem(entry) ?? openingLinkProblem(entry, out);
    if (opening !== null) throw new Error(`line ${i + 1}: opening entry refused: ${opening}`);
    const context = contextProblem(entry) ?? contextLinkProblem(entry, out);
    if (context !== null) throw new Error(`line ${i + 1}: context entry refused: ${context}`);
    const timeCourse = timeCourseProblem(entry) ?? timeCourseLinkProblem(entry, out);
    if (timeCourse !== null) throw new Error(`line ${i + 1}: time-course entry refused: ${timeCourse}`);
    const story = storyboardProblem(entry) ?? storyboardLinkProblem(entry, out);
    if (story !== null) throw new Error(`line ${i + 1}: storyboard entry refused: ${story}`);
    const cmm = cmmTurnProblem(entry) ?? cmmTurnLinkProblem(entry, out);
    if (cmm !== null) throw new Error(`line ${i + 1}: cmm-turn entry refused: ${cmm}`);
    const owl = owlResponseProblem(entry) ?? owlResponseLinkProblem(entry, out);
    if (owl !== null) throw new Error(`line ${i + 1}: owl-response entry refused: ${owl}`);
    const rationale = rationaleProblem(entry) ?? rationaleLinkProblem(entry, out);
    if (rationale !== null) throw new Error(`line ${i + 1}: rationale entry refused: ${rationale}`);
    const savedProblem = savedRunProblem(entry) ?? savedRunLinkProblem(entry, out);
    if (savedProblem !== null) throw new Error(`line ${i + 1}: ${entry.kind} entry refused: ${savedProblem}`);
    const note = noteProblem(entry) ?? noteLinkProblem(entry, out);
    if (note !== null) throw new Error(`line ${i + 1}: note entry refused: ${note}`);
    const question = questionProblem(entry);
    if (question !== null) throw new Error(`line ${i + 1}: question-set entry refused: ${question}`);
    const thinkingClaim = thinkingClaimProblem(entry) ?? thinkingClaimLinkProblem(entry, out);
    if (thinkingClaim !== null) throw new Error(`line ${i + 1}: thinking entry refused: ${thinkingClaim}`);
    const claimEntry = claimEntryProblem(entry) ?? claimEntryLinkProblem(entry, out);
    if (claimEntry !== null) throw new Error(`line ${i + 1}: ${entry.kind} entry refused: ${claimEntry}`);
    if (entry.kind === "student-event") {
      const frame = frameProblem(entry);
      if (frame !== null) throw new Error(`line ${i + 1}: student-event entry refused: ${frame}`);
    }
    out.push(entry);
  }
  return { entries: out, content };
}
__name(parseExport, "parseExport");
function entryProblem(priorText, line) {
  try {
    const { entries, content } = parseExport(`${priorText}${line}
`);
    if (content.length > 0) return "a content line is not an entry";
    if (entries.length === 0) return "no entry";
    return null;
  } catch (e) {
    return String(e?.message ?? e);
  }
}
__name(entryProblem, "entryProblem");
var DEMO_USER_SIMS = ["wildfire-model", "flooding-model", "connected-bio-spaces", "evolution-readiness", "lab"];
var DEMO_USER_PIECES = ["picture", "state", "replay"];
var SERVER_MAX_BACKUPS = 3;
var CAPS = {
  entry: 512 * 1024,
  // one record entry (a storyboard entry is at most 131072 characters)
  content: 16 * 1024 * 1024,
  // one content piece (a picture, an end state, a replay piece)
  mark: 2 * 1024 * 1024,
  // one mark (the storyboard's working copy)
  small: 4 * 1024
  // place, copy
};
var ITEM_SHAPE = /^[A-Za-z0-9][A-Za-z0-9:._#-]{0,199}$/;
var MARK_SHAPE = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/;
var PAGE_SHAPE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/;
var isItemName = /* @__PURE__ */ __name((s) => ITEM_SHAPE.test(s) && !s.includes(".."), "isItemName");
var isMarkKey = /* @__PURE__ */ __name((s) => MARK_SHAPE.test(s) && !s.includes(".."), "isMarkKey");
var isSimKey = /* @__PURE__ */ __name((s) => DEMO_USER_SIMS.includes(s), "isSimKey");
var isPiece = /* @__PURE__ */ __name((s) => DEMO_USER_PIECES.includes(s), "isPiece");
var isPlace = /* @__PURE__ */ __name((p) => {
  if (typeof p !== "object" || p === null || Array.isArray(p)) return false;
  const o = p;
  return typeof o.sim === "string" && isSimKey(o.sim) && (o.page === null || typeof o.page === "string" && PAGE_SHAPE.test(o.page)) && typeof o.at === "number" && Number.isFinite(o.at);
}, "isPlace");
var pageOfLines = /* @__PURE__ */ __name((lines) => {
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const e = JSON.parse(lines[i]);
      if (e.kind === "rung" && typeof e.enteredRung === "string") return e.enteredRung;
    } catch {
    }
  }
  return null;
}, "pageOfLines");
function entryShapeProblem(body) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return "an entry is a JSON object";
  const e = body;
  if (typeof e.kind !== "string" || e.kind === "") return "the entry has no kind";
  if (typeof e.seq !== "number" || !Number.isInteger(e.seq) || e.seq < 1) return "the entry's seq is not a positive integer";
  if (typeof e.at !== "number" || !Number.isFinite(e.at)) return "the entry's at is not a number";
  return null;
}
__name(entryShapeProblem, "entryShapeProblem");
var isDotSegment = /* @__PURE__ */ __name((seg) => /^(\.|%2e){1,2}$/i.test(seg), "isDotSegment");
var MARK_INLINE_MAX = 1e6;
var HttpError2 = (_b = class extends Error {
  constructor(status, message, body = {}) {
    super(message);
    __publicField(this, "status");
    __publicField(this, "body");
    this.status = status;
    this.body = body;
  }
}, __name(_b, "HttpError"), _b);
var JSON_HEADERS2 = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
var send2 = /* @__PURE__ */ __name((status, body) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS2 }), "send");
var sendRaw = /* @__PURE__ */ __name((status, body) => new Response(body, { status, headers: JSON_HEADERS2 }), "sendRaw");
var utf8 = new TextEncoder();
var byteLength = /* @__PURE__ */ __name((s) => utf8.encode(s).byteLength, "byteLength");
async function readBody(req, cap) {
  const declared = Number(req.headers.get("content-length") ?? "NaN");
  if (Number.isFinite(declared) && declared > cap) {
    await req.body?.cancel().catch(() => void 0);
    throw new HttpError2(413, `body over ${cap} bytes`);
  }
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks = [];
  let size = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > cap) {
      await reader.cancel().catch(() => void 0);
      throw new HttpError2(413, `body over ${cap} bytes`);
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}
__name(readBody, "readBody");
async function readJson2(req, cap) {
  const text = await readBody(req, cap);
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError2(400, "the body is not JSON");
  }
}
__name(readJson2, "readJson");
var randomKey = /* @__PURE__ */ __name(() => crypto.randomUUID(), "randomKey");
function createEdgeUsersApi(o = {}) {
  const checks = o.checks ?? { entryProblem };
  const now = o.now ?? (() => Date.now());
  const newKey = o.newObjectKey ?? randomKey;
  const unknownUser = /* @__PURE__ */ __name(() => new HttpError2(404, "unknown user", { error: "unknown-user" }), "unknownUser");
  const userRow = /* @__PURE__ */ __name((db, slot) => db.prepare("SELECT made, place FROM users WHERE slot = ?").bind(slot), "userRow");
  const needUser = /* @__PURE__ */ __name(async (db, id) => {
    const row = await userRow(db, id).first();
    if (!row) throw unknownUser();
    return row;
  }, "needUser");
  const placeOf = /* @__PURE__ */ __name((text) => {
    if (text === null) return null;
    try {
      const p = JSON.parse(text);
      return isPlace(p) ? { sim: p.sim, page: p.page, at: p.at } : null;
    } catch {
      return null;
    }
  }, "placeOf");
  const dropUnreferenced = /* @__PURE__ */ __name(async (env, keys) => {
    const unique = [...new Set(keys)];
    if (unique.length === 0) return;
    const list = JSON.stringify(unique);
    const still = await env.DB.prepare(
      "SELECT object FROM pieces WHERE object IN (SELECT value FROM json_each(?1)) UNION SELECT object FROM marks WHERE object IN (SELECT value FROM json_each(?1))"
    ).bind(list).all();
    const kept = new Set(still.results.map((r) => r.object));
    const gone = unique.filter((k) => !kept.has(k));
    for (let i = 0; i < gone.length; i += 1e3) await env.PIECES.delete(gone.slice(i, i + 1e3));
  }, "dropUnreferenced");
  const getUser = /* @__PURE__ */ __name(async (env, id) => {
    const [u, entries, marks, pieces] = await env.DB.batch([
      userRow(env.DB, id),
      env.DB.prepare("SELECT sim, line FROM entries WHERE slot = ? ORDER BY sim, seq").bind(id),
      env.DB.prepare("SELECT mkey, value, object FROM marks WHERE slot = ? ORDER BY mkey").bind(id),
      env.DB.prepare("SELECT sim, item, piece FROM pieces WHERE slot = ? ORDER BY sim, item, piece").bind(id)
    ]);
    const row = u.results[0];
    if (!row) throw unknownUser();
    const bySim = /* @__PURE__ */ new Map();
    for (const r of entries.results) {
      const l = bySim.get(r.sim) ?? [];
      l.push(r.line);
      bySim.set(r.sim, l);
    }
    const records = DEMO_USER_SIMS.filter((s) => bySim.has(s)).map((s) => `${JSON.stringify(s)}:[${bySim.get(s).join(",")}]`).join(",");
    const markOut = {};
    for (const m of marks.results) {
      if (m.value !== null) markOut[m.mkey] = m.value;
      else if (m.object !== null) {
        const obj = await env.PIECES.get(m.object);
        if (obj) markOut[m.mkey] = await obj.text();
      }
    }
    const simOrder = /* @__PURE__ */ __name((s) => DEMO_USER_SIMS.indexOf(s), "simOrder");
    const content = pieces.results.slice().sort((a, b) => simOrder(a.sim) - simOrder(b.sim) || (a.item < b.item ? -1 : a.item > b.item ? 1 : 0) || (a.piece < b.piece ? -1 : a.piece > b.piece ? 1 : 0));
    const text = `{"id":${JSON.stringify(id)},"place":${JSON.stringify(placeOf(row.place))},"records":{${records}},"marks":${JSON.stringify(markOut)},"content":${JSON.stringify(content)}}`;
    return sendRaw(200, text);
  }, "getUser");
  const createUser = /* @__PURE__ */ __name(async (env, id) => {
    const r = await env.DB.prepare("INSERT INTO users (slot, made, place) VALUES (?, ?, NULL) ON CONFLICT (slot) DO NOTHING").bind(id, now()).run();
    return (r.meta.changes ?? 0) > 0;
  }, "createUser");
  const append = /* @__PURE__ */ __name(async (env, id, sim, body) => {
    const shape = entryShapeProblem(body);
    if (shape !== null) throw new HttpError2(400, shape);
    const e = body;
    const line = JSON.stringify(e);
    const [u, stored] = await env.DB.batch([
      userRow(env.DB, id),
      env.DB.prepare("SELECT seq, line FROM entries WHERE slot = ? AND sim = ? ORDER BY seq").bind(id, sim)
    ]);
    if (!u.results[0]) throw unknownUser();
    const rows = stored.results;
    const last = rows.length > 0 ? rows[rows.length - 1].seq : 0;
    const refuse = /* @__PURE__ */ __name((held2, lastNow) => e.seq <= lastNow && held2.some((r) => r.line === line) ? send2(200, { last: lastNow, already: true }) : send2(409, { error: "seq", last: lastNow }), "refuse");
    if (e.seq !== last + 1) return refuse(rows, last);
    const lines = rows.map((r) => r.line);
    const prior = lines.length > 0 ? `${lines.join("\n")}
` : "";
    const problem = checks.entryProblem(prior, line);
    if (problem !== null) throw new HttpError2(400, `entry refused: ${problem}`);
    const place = { sim, page: pageOfLines([...lines, line]), at: now() };
    const [ins] = await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO entries (slot, sim, seq, line) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COALESCE(MAX(seq), 0) FROM entries WHERE slot = ?1 AND sim = ?2) = ?3 - 1 AND EXISTS (SELECT 1 FROM users WHERE slot = ?1)"
      ).bind(id, sim, e.seq, line),
      env.DB.prepare("UPDATE users SET place = ?1 WHERE slot = ?2 AND EXISTS (SELECT 1 FROM entries WHERE slot = ?2 AND sim = ?3 AND seq = ?4 AND line = ?5)").bind(
        JSON.stringify(place),
        id,
        sim,
        e.seq,
        line
      )
    ]);
    if ((ins.meta.changes ?? 0) > 0) return send2(200, { last: e.seq });
    const now2 = await env.DB.prepare("SELECT seq, line FROM entries WHERE slot = ? AND sim = ? ORDER BY seq").bind(id, sim).all();
    if (!await userRow(env.DB, id).first()) throw unknownUser();
    const held = now2.results;
    return refuse(held, held.length > 0 ? held[held.length - 1].seq : 0);
  }, "append");
  const backupsOf = /* @__PURE__ */ __name(async (env, id) => {
    const r = await env.DB.prepare("SELECT slot FROM users WHERE slot > ? AND slot < ?").bind(`${id}.`, `${id}/`).all();
    const prefix = `${id}.`;
    return r.results.map((x) => x.slot.slice(prefix.length)).filter((n) => /^[0-9]+$/.test(n)).map(Number).sort((a, b) => a - b);
  }, "backupsOf");
  const reset = /* @__PURE__ */ __name(async (env, id) => {
    await needUser(env.DB, id);
    const backups = await backupsOf(env, id);
    const n = (backups.length ? Math.max(...backups) : 0) + 1;
    const kept = [...backups, n];
    const dropped = [];
    while (kept.length > SERVER_MAX_BACKUPS) dropped.push(kept.shift());
    const droppedSlots = dropped.map((d) => `${id}.${d}`);
    const objects = droppedSlots.length === 0 ? [] : (await env.DB.prepare(
      "SELECT object FROM pieces WHERE slot IN (SELECT value FROM json_each(?1)) UNION SELECT object FROM marks WHERE object IS NOT NULL AND slot IN (SELECT value FROM json_each(?1))"
    ).bind(JSON.stringify(droppedSlots)).all()).results.map((r) => r.object);
    try {
      await env.DB.batch([
        // The live user becomes `<id>.<n>` (its rows follow: ON UPDATE CASCADE).
        env.DB.prepare("UPDATE users SET slot = ? WHERE slot = ?").bind(`${id}.${n}`, id),
        env.DB.prepare("INSERT INTO users (slot, made, place) VALUES (?, ?, NULL)").bind(id, now()),
        env.DB.prepare("DELETE FROM users WHERE slot IN (SELECT value FROM json_each(?))").bind(JSON.stringify(droppedSlots))
      ]);
    } catch (err) {
      throw new HttpError2(409, `the user is being reset elsewhere (${String(err?.message ?? err)})`, { error: "busy" });
    }
    await dropUnreferenced(env, objects);
    return n;
  }, "reset");
  const copy = /* @__PURE__ */ __name(async (env, id, to) => {
    await needUser(env.DB, id);
    if (await userRow(env.DB, to).first()) throw new HttpError2(409, "that id is taken", { error: "exists" });
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO users (slot, made, place) SELECT ?1, ?2, place FROM users WHERE slot = ?3").bind(to, now(), id),
        env.DB.prepare("INSERT INTO entries (slot, sim, seq, line) SELECT ?1, sim, seq, line FROM entries WHERE slot = ?2").bind(to, id),
        env.DB.prepare("INSERT INTO marks (slot, mkey, value, object) SELECT ?1, mkey, value, object FROM marks WHERE slot = ?2").bind(to, id),
        env.DB.prepare("INSERT INTO pieces (slot, sim, item, piece, object) SELECT ?1, sim, item, piece, object FROM pieces WHERE slot = ?2").bind(to, id)
      ]);
    } catch {
      throw new HttpError2(409, "that id is taken", { error: "exists" });
    }
  }, "copy");
  const putPiece = /* @__PURE__ */ __name(async (env, id, sim, item, piece, text) => {
    const old = await env.DB.prepare("SELECT object FROM pieces WHERE slot = ? AND sim = ? AND item = ? AND piece = ?").bind(id, sim, item, piece).first();
    const key = `p/${newKey()}`;
    await env.PIECES.put(key, text, { httpMetadata: { contentType: "application/json; charset=utf-8" } });
    let changes = 0;
    try {
      const r = await env.DB.prepare(
        "INSERT INTO pieces (slot, sim, item, piece, object) SELECT ?1, ?2, ?3, ?4, ?5 WHERE EXISTS (SELECT 1 FROM users WHERE slot = ?1) ON CONFLICT (slot, sim, item, piece) DO UPDATE SET object = excluded.object"
      ).bind(id, sim, item, piece, key).run();
      changes = r.meta.changes ?? 0;
    } catch (err) {
      await env.PIECES.delete(key);
      throw err;
    }
    if (changes === 0) {
      await env.PIECES.delete(key);
      throw unknownUser();
    }
    if (old) await dropUnreferenced(env, [old.object]);
  }, "putPiece");
  const deletePieces = /* @__PURE__ */ __name(async (env, id, sim, item) => {
    const where = item === null ? "slot = ?1 AND sim = ?2" : "slot = ?1 AND sim = ?2 AND item = ?3";
    const binds = item === null ? [id, sim] : [id, sim, item];
    const [had] = await env.DB.batch([
      env.DB.prepare(`SELECT object FROM pieces WHERE ${where}`).bind(...binds),
      env.DB.prepare(`DELETE FROM pieces WHERE ${where}`).bind(...binds)
    ]);
    const objects = had.results.map((r) => r.object);
    await dropUnreferenced(env, objects);
    return objects.length;
  }, "deletePieces");
  const putMark = /* @__PURE__ */ __name(async (env, id, k, value) => {
    const old = await env.DB.prepare("SELECT object FROM marks WHERE slot = ? AND mkey = ?").bind(id, k).first();
    if (value === null) {
      await env.DB.prepare("DELETE FROM marks WHERE slot = ? AND mkey = ?").bind(id, k).run();
    } else {
      let inline = value;
      let object = null;
      if (byteLength(value) > MARK_INLINE_MAX) {
        object = `m/${newKey()}`;
        inline = null;
        await env.PIECES.put(object, value, { httpMetadata: { contentType: "text/plain; charset=utf-8" } });
      }
      const r = await env.DB.prepare(
        "INSERT INTO marks (slot, mkey, value, object) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM users WHERE slot = ?1) ON CONFLICT (slot, mkey) DO UPDATE SET value = excluded.value, object = excluded.object"
      ).bind(id, k, inline, object).run();
      if ((r.meta.changes ?? 0) === 0) {
        if (object) await env.PIECES.delete(object);
        throw unknownUser();
      }
    }
    if (old?.object) await dropUnreferenced(env, [old.object]);
  }, "putMark");
  const route = /* @__PURE__ */ __name(async (req, env) => {
    const url = new URL(req.url);
    if (url.pathname.split("/").some(isDotSegment)) throw new HttpError2(400, "a bad path");
    if (url.pathname !== API_BASE && !url.pathname.startsWith(`${API_BASE}/`)) throw new HttpError2(404, "not an API route");
    let parts;
    try {
      parts = url.pathname.slice(API_BASE.length).split("/").filter((p) => p !== "").map(decodeURIComponent);
    } catch {
      throw new HttpError2(400, "a bad path");
    }
    const method = req.method;
    if (parts.length === 0) {
      if (method !== "GET") throw new HttpError2(405, "method not allowed");
      return send2(200, { api: DEMO_USERS_API, version: DEMO_USERS_API_VERSION });
    }
    const id = parts[0];
    if (!isUserId(id)) throw new HttpError2(400, "not a user id", { error: "bad-id" });
    const rest = parts.slice(1);
    const key = `${method} ${rest.map((p, i) => i === 0 ? p : "*").join("/")}`;
    if (rest.length === 0) {
      if (method === "GET") return getUser(env, id);
      if (method === "PUT") {
        const made = await createUser(env, id);
        return send2(made ? 201 : 200, { id, made });
      }
      throw new HttpError2(405, "method not allowed");
    }
    const sim = rest[1];
    const checkSim = /* @__PURE__ */ __name(() => {
      if (sim === void 0 || !isSimKey(sim)) throw new HttpError2(400, "not a simulation key", { error: "bad-sim" });
      return sim;
    }, "checkSim");
    const checkItem = /* @__PURE__ */ __name((s) => {
      if (s === void 0 || !isItemName(s)) throw new HttpError2(400, "not an item name", { error: "bad-item" });
      return s;
    }, "checkItem");
    switch (key) {
      case "POST records/*/*": {
        if (rest.length !== 3 || rest[2] !== "entries") break;
        const s = checkSim();
        const body = await readJson2(req, CAPS.entry);
        return append(env, id, s, body);
      }
      case "GET content/*/*/*":
      case "PUT content/*/*/*": {
        if (rest.length !== 4) break;
        const s = checkSim();
        const item = checkItem(rest[2]);
        const piece = rest[3];
        if (!isPiece(piece)) throw new HttpError2(400, "not a content piece", { error: "bad-piece" });
        await needUser(env.DB, id);
        if (method === "GET") {
          const row = await env.DB.prepare("SELECT object FROM pieces WHERE slot = ? AND sim = ? AND item = ? AND piece = ?").bind(id, s, item, piece).first();
          const obj = row ? await env.PIECES.get(row.object) : null;
          if (!obj) throw new HttpError2(404, "no such piece", { error: "no-piece" });
          return sendRaw(200, obj.body);
        }
        const text = await readBody(req, CAPS.content);
        try {
          JSON.parse(text);
        } catch {
          throw new HttpError2(400, "the body is not JSON");
        }
        await putPiece(env, id, s, item, piece, text);
        return send2(200, { ok: true });
      }
      case "DELETE content/*/*":
      case "DELETE content/*": {
        if (rest.length > 3) break;
        const s = checkSim();
        const item = rest.length === 3 ? checkItem(rest[2]) : null;
        await needUser(env.DB, id);
        const removed = await deletePieces(env, id, s, item);
        return send2(200, item === null ? { removed } : { ok: true });
      }
      case "PUT marks/*":
      case "DELETE marks/*": {
        if (rest.length !== 2) break;
        const k = rest[1];
        if (!isMarkKey(k)) throw new HttpError2(400, "not a mark key", { error: "bad-mark" });
        const body = method === "PUT" ? await readJson2(req, CAPS.mark) : null;
        if (method === "PUT" && (typeof body !== "object" || body === null || typeof body.value !== "string")) {
          throw new HttpError2(400, "a mark is { value: <string> }");
        }
        await needUser(env.DB, id);
        await putMark(env, id, k, method === "PUT" ? body.value : null);
        return send2(200, { ok: true });
      }
      case "GET place":
      case "PUT place": {
        if (rest.length !== 1) break;
        if (method === "GET") return send2(200, { place: placeOf((await needUser(env.DB, id)).place) });
        const body = await readJson2(req, CAPS.small);
        if (!isPlace(body)) throw new HttpError2(400, "a place is { sim, page, at }");
        const r = await env.DB.prepare("UPDATE users SET place = ? WHERE slot = ?").bind(JSON.stringify({ sim: body.sim, page: body.page, at: body.at }), id).run();
        if ((r.meta.changes ?? 0) === 0) throw unknownUser();
        return send2(200, { ok: true });
      }
      case "POST reset":
        if (rest.length !== 1) break;
        return send2(200, { backup: await reset(env, id) });
      case "POST copy": {
        if (rest.length !== 1) break;
        const body = await readJson2(req, CAPS.small);
        const to = body && typeof body === "object" ? body.to : void 0;
        if (!isUserId(to) || to === id) throw new HttpError2(400, "not a new user id", { error: "bad-id" });
        await copy(env, id, to);
        return send2(201, { id: to });
      }
      default:
        break;
    }
    throw new HttpError2(404, "no such route");
  }, "route");
  return /* @__PURE__ */ __name(async function edgeUsersApi(req, env) {
    const pathname = new URL(req.url).pathname;
    if (pathname !== API_BASE && !pathname.startsWith(`${API_BASE}/`)) return send2(404, { error: "not-found" });
    try {
      return await route(req, env);
    } catch (e) {
      if (e instanceof HttpError2) return send2(e.status, { error: e.message, message: e.message, ...e.body });
      return send2(500, { error: String(e?.message ?? e) });
    }
  }, "edgeUsersApi");
}
__name(createEdgeUsersApi, "createEdgeUsersApi");
function createApiRouter(o = {}) {
  const users = createEdgeUsersApi(o.users);
  const turns = createTurns(o.upstream ? { fetch: o.upstream } : {});
  const choose = createChoose(o.chooserUpstream ? { fetch: o.chooserUpstream } : {});
  const guidance = createEdgeGuidanceApi({ ...o.guidance, chooser: chooserConfig, more: /* @__PURE__ */ __name(async (name, req, env, tools) => await turns(name, req, env, tools) ?? await choose(name, req, env, tools), "more") });
  return (req, env) => {
    const { pathname } = new URL(req.url);
    return pathname === GUIDANCE_API_BASE || pathname.startsWith(`${GUIDANCE_API_BASE}/`) ? guidance(req, env) : users(req, env);
  };
}
__name(createApiRouter, "createApiRouter");
var api = createApiRouter();
var onRequest = /* @__PURE__ */ __name((context) => api(context.request, context.env), "onRequest");
var onRequest2 = /* @__PURE__ */ __name((context) => {
  const url = new URL(context.request.url);
  if (url.search === "") return new Response(null, { status: 302, headers: { Location: "/alpha/sims/", "Cache-Control": "no-store" } });
  return context.next();
}, "onRequest");
var routes = [
  {
    routePath: "/api/:route*",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest]
  },
  {
    routePath: "/",
    mountPath: "/",
    method: "",
    middlewares: [],
    modules: [onRequest2]
  }
];
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a2 = options.prefixes, prefixes = _a2 === void 0 ? "./" : _a2, _b2 = options.delimiter, delimiter = _b2 === void 0 ? "/#?" : _b2;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a22 = tokens[i], nextType = _a22.type, index = _a22.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a2 = options.decode, decode = _a2 === void 0 ? function(x) {
    return x;
  } : _a2;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a2 = options.strict, strict = _a2 === void 0 ? false : _a2, _b2 = options.start, start = _b2 === void 0 ? true : _b2, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
