#!/usr/bin/env node
// Plan 019, unit R0: the wildfire module's concept map and resource inventory, made on the pattern of plan 015 unit E1b
// (tools/flood-data/build-concept-map.mjs). No product change: this file writes one JSON file and prints tables.
//
//   node tools/wildfire-data/build-concept-map.mjs           writes tools/wildfire-data/concept-map.json
//   node tools/wildfire-data/build-concept-map.mjs --check   re-derives everything and compares with the file on disk;
//                                                             also checks every citation and the review sheet;
//                                                             exits 1 on any failure, 0 when every check passes
//   node tools/wildfire-data/build-concept-map.mjs --md      prints the generated tables of docs/analysis/wildfire/R0-concept-map.md
//   node tools/wildfire-data/build-concept-map.mjs --sheet   prints the generated row blocks of docs/pedagogy/review/wildfire-resources.md
//
// NO STUDENT DATA. NO NETWORK. Reads only the authoring snapshot docs/inputs/concord-sequence-830.json (curriculum
// text), the store files under docs/pedagogy/store/authored/, and the docs files the citations name. Run from the
// repository root.
//
// Mechanical (from the authoring): every text block, picture, video, simulation placement and Teacher Edition window
// shade of the five activities, with its page, order, caption and credit, its line in PAGES.md or TEACHER-EDITION.md,
// and each picture's licence status (stated only when the credit itself names a licence); the prompts of the few
// questions in QUESTION_ITEMS whose wording carries information. Store nodes and edges: learning points, statements,
// misconception nodes, knowledge edges, misconception edges.
// Authored by hand (unit R0's reading; every line of it inferred unless a citation says otherwise): which concepts each
// item carries; the candidate concept nodes (CN-W-*); every node's class; for outside and representational concepts,
// what goes wrong without them and a channel; the proposed card and note rows (PROPOSALS), each with docs citations.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = process.cwd();
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const MD = args.includes("--md");
const SHEET = args.includes("--sheet");
const AUTHORING = "docs/inputs/concord-sequence-830.json";
const PAGES = "docs/pedagogy/wildfire-model/PAGES.md";
const TE = "docs/pedagogy/wildfire-model/TEACHER-EDITION.md";
const OUT = "tools/wildfire-data/concept-map.json";
const STORE = "docs/pedagogy/store/authored";
const REVIEW = "docs/pedagogy/review/wildfire-resources.md";
const read = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const lines = new Map();
const linesOf = (p) => { if (!lines.has(p)) lines.set(p, readFileSync(resolve(ROOT, p), "utf8").split("\n")); return lines.get(p); };
const strip = (h) => String(h ?? "").replace(/<br\s*\/?>/g, " ").replace(/<\/p>/g, " ").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/&rsquo;|&#x27;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;|&quot;/g, '"')
  .replace(/&mdash;/g, "—").replace(/&amp;/g, "&").replace(/&deg;/g, "°").replace(/\s+/g, " ").trim();
const cut = (s, n = 400) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const norm = (s) => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------------------------------------------------------
// Vocabulary (classes and edge types as E1b's; strands are wildfire's)
const CLASSES = {
  S: "comes from a simulation by exploring",
  "S+": "comes from a simulation only if the student already has an outside idea (named in `needs`)",
  "O-critical": "comes from no simulation and is critical or prerequisite for interpreting a simulation or the phenomenon",
  "O-enriching": "outside, valuable, not prerequisite",
  R: "representational: how to read a display or a control",
};
const EDGE_TYPES = ["prerequisite-for", "needed-to-interpret", "requires", "generalises", "part-of", "rival-of",
  "shown-by", "often-with", "introduced-by", "testable-in"];
const BASES = ["module text", "teacher edition", "our store", "docs reading", "inferred"];
const STRANDS = {
  F: "fire and the factors of spread", U: "fuel, vegetation and suppression", K: "hazard, impact, risk and people",
  M: "containment and mitigation", C: "climate and the future", D: "reading the displays and controls",
  X: "the phenomenon, the frame and the model",
};
const FACT = ["fact to give", "claim to reason toward", "doubtful"];
// Channels a proposal may name. Only the owner chooses (plan 019 OD5, R1); flood's owner answers c3, c4, d1 are the
// precedent, not an approval.
const CHANNELS = {
  card: "an openable resource card in our page's column, brought up by the family (flood c3's form)",
  note: "a line of the 'About this model' note (flood c4's form)",
  "risk words": "the hazard, impact and risk words (flood d1's form)",
  gloss: "a gloss on a control or display (plan 019 F3)",
  "approved statement": "an approved statement already carries it; nothing new",
  "sibling value": "a family member holds it as a value, not as a fact (flood design 11); not drafted",
  "none (not drafted)": "no channel proposed; the reason is given",
};

// A citation: [docs path, line, a snippet that must occur on that line (whitespace and ** ignored)].
const C = (path, line, snip) => ({ path, line, snip });
const P = (line, snip) => C(PAGES, line, snip);
const T = (line, snip) => C(TE, line, snip);
const R12 = (line, snip) => C("docs/research/pedagogy/12-presets.md", line, snip);
const cite = (c) => `${c.path}:${c.line}`;

// ---------------------------------------------------------------------------------------------------------------
// Content items. Keyed by the embeddable's numeric ref id (window shades "te" + id; questions "q" + id).
// c concepts (node ids); n "no concept" reason; k kind override; u what could not be seen.
const ITEMS = {
  // ---- A1 Feelin' Hot, Hot, Hot!
  "174410": { n: "a welcome before the demographic survey" },
  "174411": { c: ["K-LP-W-C1", "CN-W-fire-natural", "CN-W-smoke-hazard", "CN-W-wildfire-impacts"] },
  te26776: { c: ["K-LP-W-C8", "CN-W-climate-warming-drought", "CN-W-wildland-vs-wildfire"] },
  "369375": { c: ["CN-W-wildfire-impacts"], u: "The video itself; only its caption and credit were read." },
  te26778: { n: "classroom tool (the class dashboard)" },
  "174413": { c: ["CN-W-fire-natural"] },
  te26783: { n: "pedagogy (incomplete answers are expected)" },
  "369378": { c: ["CN-W-fire-natural"], u: "The photo; only its caption and credit were read." },
  "369379": { c: ["CN-W-fire-natural"], u: "The photo; only its caption and credit were read." },
  "174414": { c: ["CN-W-wildfire-impacts", "CN-W-drought-index"] },
  "369383": { c: ["CN-W-wildfire-impacts"], u: "The photo; only its caption and credit were read." },
  q369385: { c: ["CN-W-fire-suppression"] },
  "174415": { c: ["CN-W-real-data-trends"] },
  "369389": { n: "a locator map of the western states" },
  "369390": { c: ["CN-W-real-data-trends"], u: "The graph; only its caption was read." },
  te26789: { c: ["CN-W-real-data-trends", "K-LP-W-C2"] },
  "174416": { c: ["CN-W-human-ignition", "CN-W-vulnerability"] },
  "174417": { c: ["CN-W-models-as-tools", "CN-W-hazard-impact-risk"] },
  te26794: { c: ["CN-W-wildland-vs-wildfire", "CN-W-fire-natural"] },
  "369394": { c: ["CN-W-wildland-vs-wildfire"], u: "The map; only its caption was read." },
  "174418": { c: ["CN-W-real-data-trends"] },
  te26796: { c: ["CN-W-hazard-impact-risk", "CN-W-smoke-hazard", "CN-W-wildfire-impacts"] },
  "369395": { c: ["CN-W-wildfire-impacts", "CN-W-wildland-vs-wildfire"], u: "The video itself; only its caption and credit were read." },
  te26797: { c: ["CN-W-vulnerability"] },
  // ---- A2 Earth, Wind, and Wildfire
  "174419": { c: ["CN-W-fire-season"] },
  "372277": { c: ["CN-W-fire-season"], u: "The chart; only its caption was read." },
  te26802: { c: ["CN-W-fire-triangle", "CN-W-drought-index", "CN-W-read-terrain"] },
  "174420": { c: ["CN-W-human-ignition", "CN-W-wildfire-impacts"] },
  te26805: { n: "classroom tool (the class dashboard)" },
  "369402": { c: ["CN-W-wildfire-impacts"], u: "The satellite picture; only its caption was read." },
  "174421": { c: ["CN-W-fire-natural"] },
  q369404: { c: ["CN-W-fire-triangle"] },
  q372278: { c: ["CN-W-fire-triangle", "CN-W-drought-index"] },
  q371163: { c: ["CN-W-fire-triangle", "CN-W-preheating"] },
  te26807: { c: ["CN-W-fire-triangle"] },
  te26810: { c: ["CN-W-vegetation-fuel-properties"] },
  "369407": { c: ["CN-W-fire-triangle"], u: "The video's content; read from the question beside it (369404), which asks for its three components." },
  "369406": { c: ["CN-W-fire-triangle"], u: "The diagram; only its caption and credit were read." },
  "174422": { c: ["CN-W-drought-index"] },
  "372290": { c: ["CN-W-drought-index"], u: "The photos; only their caption and credit were read." },
  "175359": { c: ["CN-W-models-as-tools", "CN-W-read-zones"] },
  "174906": { c: ["CN-W-read-zones", "CN-W-drought-index"] },
  "372279": { c: ["CN-W-read-zones"], u: "The instruction cartoon; only its caption was read." },
  te28732: { n: "how to use the Hazbot Analysis button and the CER questions" },
  "106053": { c: ["ST-W-001", "CN-W-read-zones"] },
  "176057": { c: ["CN-W-drought-index", "ST-W-006"] },
  "174423": { c: ["CN-W-wind-direction"] },
  "372287": { c: ["CN-W-wind-direction"], u: "The instruction cartoon; only its caption was read." },
  "106054": { c: ["ST-W-006", "CN-W-wind-direction"] },
  "174907": { c: ["CN-W-read-acres-graph"] },
  "176059": { c: ["CN-W-read-terrain"] },
  "174424": { c: ["CN-W-read-terrain"] },
  "372288": { c: ["CN-W-read-terrain"], u: "The instruction cartoon; only its caption was read." },
  "106055": { c: ["ST-W-011", "CN-W-read-terrain"] },
  "174425": { c: ["CN-W-preheating"] },
  "369424": { c: ["CN-W-preheating"], u: "The video; only its caption, credit and the page text were read." },
  te26833: { c: ["CN-W-preheating"] },
  "369428": { c: ["CN-W-camp-fire-case"], u: "The animation; only its caption and the page text were read." },
  "174426": { c: ["CN-W-camp-fire-case", "K-LP-W-C4"] },
  te26835: { c: ["CN-W-camp-fire-case"] },
  "176901": { n: "an empty text block" },
  // ---- A3 Growth of a Wildfire
  "174427": { c: ["CN-W-real-data-trends"] },
  "372399": { c: ["CN-W-real-data-trends"], u: "The graph (no caption); what it shows is read from the page text." },
  "372400": { c: ["CN-W-real-data-trends"], u: "The graph (no caption); what it shows is read from the page text." },
  te26839: { c: ["CN-W-fire-suppression", "CN-W-vegetation-fuel-properties"] },
  "174428": { c: ["CN-W-vegetation-fuel-properties"] },
  "371164": { c: ["CN-W-vegetation-fuel-properties"], u: "The photos; only their caption and credit were read." },
  "175360": { c: ["CN-W-read-zones"] },
  "372777": { c: ["CN-W-read-zones"], u: "The instruction cartoon (no caption); inferred from its place beside the instructions." },
  "106056": { c: ["ST-W-016"] },
  te26845: { n: "talk moves and a public list of ideas" },
  "174429": { c: ["CN-W-fire-suppression"] },
  "369441": { c: ["CN-W-fire-suppression"], u: "The photos; only their caption and credit were read." },
  "176060": { c: ["CN-W-fire-suppression"] },
  "174909": { c: ["CN-W-read-acres-graph"] },
  "372778": { c: ["CN-W-read-zones"], u: "The instruction cartoon (no caption); inferred." },
  "106057": { c: ["ST-W-021"] },
  te26852: { c: ["CN-W-human-ignition", "CN-W-fire-suppression", "CN-W-prescribed-burns", "CN-W-wui-growth", "CN-W-climate-warming-drought"] },
  te26856: { c: ["CN-W-fire-intensity", "CN-W-vegetation-fuel-properties"] },
  "174431": { c: ["CN-W-fire-intensity"] },
  "371198": { c: ["CN-W-vegetation-fuel-properties"], u: "The photos; only their caption and credit were read." },
  "372776": { c: ["CN-W-vegetation-fuel-properties"], u: "The table image; only its caption was read." },
  "176061": { c: ["CN-W-burn-index"] },
  "175074": { c: ["CN-W-burn-index"] },
  "372779": { c: ["CN-W-burn-index"], u: "The instruction cartoon (no caption); inferred." },
  "106058": { c: ["ST-W-024", "CN-W-burn-index"] },
  te27673: { c: ["CN-W-fire-suppression", "CN-W-fire-intensity"] },
  "371194": { c: ["CN-W-prescribed-burns", "CN-W-fire-intensity"], u: "The photo; only its caption was read." },
  "174432": { c: ["CN-W-fire-intensity", "CN-W-prescribed-burns"] },
  "176062": { c: ["ST-W-028"] },
  "175072": { c: ["ST-W-028"] },
  "372780": { c: ["CN-W-read-zones"], u: "The instruction cartoon (no caption); inferred." },
  "106059": { c: ["ST-W-028"] },
  "174433": { c: ["CN-W-model-limits", "CN-W-ground-crown-fire"] },
  "369456": { c: ["CN-W-ground-crown-fire"], u: "The graphic; only its caption and credit were read." },
  "369457": { c: ["CN-W-ground-crown-fire"], u: "The graphic; only its caption and credit were read." },
  te26873: { c: ["CN-W-ground-crown-fire"] },
  "174434": { c: ["CN-W-fire-suppression"] },
  "174435": { c: ["CN-W-prescribed-burns"] },
  "369460": { c: ["CN-W-ground-crown-fire", "CN-W-fire-suppression"], u: "The photo; only its caption and credit were read." },
  "369464": { c: ["CN-W-prescribed-burns"], u: "The photo; only its caption was read." },
  // ---- A4 Risky Business
  te27806: { c: ["K-LP-W-C2", "K-LP-W-C3", "K-LP-W-C6", "K-LP-W-C7"] },
  te26881: { c: ["CN-W-hazard-impact-risk", "CN-W-models-as-tools"] },
  te26882: { c: ["CN-W-smoke-hazard", "CN-W-wildland-vs-wildfire"] },
  "174437": { c: ["CN-W-hazard-impact-risk", "CN-W-models-as-tools"] },
  "175884": { c: ["CN-W-town-markers", "CN-W-wind-direction"] },
  "106443": { c: ["ST-W-031", "ST-W-033", "CN-W-town-markers"] },
  "174438": { c: ["CN-W-forecast-weather"] },
  "175369": { n: "an empty text block" },
  "371843": { c: ["CN-W-forecast-weather"], u: "The case map (no caption); inferred from the page text." },
  "175372": { c: ["CN-W-forecast-weather"] },
  "175371": { c: ["CN-W-forecast-weather"] },
  "175370": { n: "an empty text block" },
  "371849": { c: ["CN-W-forecast-weather"], u: "The case map (no caption); inferred from the page text." },
  "175373": { c: ["CN-W-forecast-weather"] },
  "174439": { c: ["CN-W-smoke-hazard", "CN-W-wildfire-impacts", "CN-W-human-ignition"] },
  "369484": { c: ["CN-W-wildfire-impacts"], u: "The photo; only its caption and credit were read." },
  "369485": { c: ["CN-W-smoke-hazard"], u: "The satellite picture; only its caption and credit were read." },
  te26905: { c: ["CN-W-containment", "CN-W-tool-limits"] },
  "174440": { c: ["CN-W-containment"] },
  "369492": { c: ["CN-W-containment"], u: "The photos; only their caption and credit were read." },
  "174441": { c: ["CN-W-tool-limits"] },
  "372824": { c: ["CN-W-tool-limits"], u: "The instruction cartoon (no caption); inferred." },
  "106061": { c: ["ST-W-036", "ST-W-037"] },
  "174442": { c: ["CN-W-defensible-space"] },
  "369495": { c: ["CN-W-defensible-space"], u: "The graphic; only its caption and credit were read." },
  "176063": { c: ["CN-W-containment", "CN-W-models-as-tools"] },
  "174443": { c: ["CN-W-town-markers"] },
  "106062": { c: ["ST-W-041"] },
  te26912: { c: ["CN-W-wildfire-impacts", "CN-W-smoke-hazard"] },
  // ---- A5 Wildfires in the Future
  te26916: { c: ["CN-W-climate-warming-drought"] },
  "174444": { c: ["CN-W-climate-warming-drought"] },
  "369502": { c: ["CN-W-climate-warming-drought"], u: "The map; only its caption was read." },
  "369503": { c: ["CN-W-climate-warming-drought"], u: "The map; only its caption was read." },
  "174445": { c: ["K-LP-W-C8"] },
  "174446": { c: ["CN-W-climate-warming-drought"] },
  "369513": { c: ["CN-W-climate-warming-drought"], u: "The map; only its caption was read." },
  "174451": { c: ["CN-W-wui-growth", "CN-W-fire-triangle"] },
  "369532": { c: ["CN-W-wui-growth"], u: "The map; only its caption was read." },
  "369533": { c: ["CN-W-climate-warming-drought"], u: "The graph; only its caption was read." },
  "174447": { c: ["CN-W-climate-warming-drought", "CN-W-fire-suppression"] },
  te28236: { c: ["CN-W-climate-warming-drought"] },
  "369515": { c: ["CN-W-climate-warming-drought", "CN-W-models-as-tools"], u: "The video; only its caption, credit and the next page's text were read." },
  "174448": { c: ["CN-W-models-as-tools", "ST-W-044"] },
  "175998": { c: ["ST-W-044"] },
  "106063": { c: ["ST-W-044", "ST-W-045"] },
  te26932: { c: ["CN-W-defensible-space", "K-LP-W-C7"] },
  "174450": { c: ["CN-W-forest-succession"] },
  "369524": { c: ["CN-W-forest-succession"], u: "The graphic; only its caption was read." },
  "175885": { c: ["CN-W-forest-succession"] },
  te26942: { c: ["CN-W-forest-succession", "CN-W-prescribed-burns", "CN-W-climate-warming-drought"] },
  "174449": { c: ["CN-W-forest-succession", "CN-W-wildfire-impacts"] },
  te26936: { c: ["CN-W-climate-warming-drought", "CN-W-prescribed-burns", "CN-W-forest-succession"] },
  "369522": { c: ["CN-W-wildfire-impacts"], u: "The photo; only its caption and credit were read." },
  "369523": { c: ["CN-W-forest-succession"], u: "The photo; only its caption was read." },
  "175886": { n: "the closing congratulations" },
  te26948: { c: ["K-LP-W-C8"] },
};
const QUESTION_ITEMS = Object.keys(ITEMS).filter((k) => k.startsWith("q")).map((k) => k.slice(1));

// ---------------------------------------------------------------------------------------------------------------
// Candidate concept nodes (not in our store). s strand; l label; cls class; f fact or claim; ex what the Wildfire
// Explorer does with it; wrong what goes wrong without it; now what carries it in our activity today; basis docs
// citations; sup the proposed channel (O-critical, S+ and R only).
const CN = {
  // ---- X: the phenomenon, the frame and the model
  "CN-W-fire-natural": { s: "X", l: "Wildfires are natural: they have burned for thousands of years, and some plants and animals need them", cls: "O-critical", f: "fact to give",
    ex: "not modelled (no ecosystem, no regrowth)", basis: [P(147, "wildfires have occurred naturally for thousands of years"), T(233, "naturally occurring fires can benefit native vegetation")],
    wrong: "ST-W-046 ('Wildfires are always started by accident and do nothing good for the land', approved) can only be weighed with an outside idea: no run shows a fire doing good.",
    now: "Nothing.",
    sup: { channel: "card", form: "an openable card with the module's tree-ring picture", trigger: "a Wonder on ST-W-046, or its posing on a5p5", content: "a1p3 text; the fire-scar crosscut (CC BY 3.0 US stated in its credit)", not: "be offered as a reply to an agree on ST-W-046 (it would correct it)", owner: "card wording; whether the stated licence is accepted without an online check" } },
  "CN-W-human-ignition": { s: "X", l: "Most wildfires (about 85%) are started by people, by accident or on purpose; lightning starts the rest", cls: "O-critical", f: "fact to give",
    ex: "not modelled (the student places the spark)", basis: [P(279, "about 85% of wildfires are started by people"), T(979, "people start a lot more fires than lightning does")],
    wrong: "ST-W-046's 'always started by accident' has nothing to be weighed against; the model's spark has no cause.",
    now: "Nothing.",
    sup: { channel: "card", form: "an openable card, text only", trigger: "a Wonder on ST-W-046, or its posing on a5p5", content: "a1p6 text", not: "be offered as a reply to an agree on ST-W-046", owner: "card wording" } },
  "CN-W-wildland-vs-wildfire": { s: "X", l: "A wildland fire is a natural event; it becomes a hazard (a wildfire) when it threatens people, homes or health", cls: "O-critical", f: "fact to give",
    ex: "partly: towns are markers on the map; whether a town is reached is shown", basis: [T(227, "critical distinction between a"), T(231, "becomes a natural hazard when it occurs near people")],
    wrong: "Without it a burned town and a burned hillside are the same outcome; LP-W-C2 has no words.",
    now: "Nothing.",
    sup: { channel: "risk words", form: "the second option of the hazard, impact, risk card", trigger: "as W5-W-risk-words", content: "TE a1p6 tip", not: "-", owner: "whether this distinction is given or left to the family" } },
  "CN-W-model-limits": { s: "X", l: "What the Wildfire Explorer leaves out (smoke, damage, the forest floor, changing winds), so a run is a guide, not a prediction", cls: "O-critical", f: "fact to give",
    ex: "a statement about the model", basis: [P(1394, "you see a top down view"), C("docs/research/pedagogy/3-publications.md", 605, "Outputs students read")],
    wrong: "ST-W-047 and ST-X-004 (approved) ask the student to judge what the model leaves out; nothing in the activity says what that is.",
    now: "The approved statements ST-W-047 and ST-X-004 only.",
    sup: { channel: "note", form: "an 'About this model' note, openable from the page (flood W6's form)", trigger: "in the column from the start; the family may point to it after a stance on ST-W-047 or ST-X-004", content: "lines read from docs (12-presets.md, PAGES.md)", not: "correct a stance; state a rule that answers a testable claim (see the rejected lines)", owner: "every line's wording" } },
  "CN-W-models-as-tools": { s: "X", l: "Scientists use models to monitor fires and to predict where a fire may reach", cls: "O-enriching", f: "fact to give",
    ex: "the model itself", basis: [P(289, "Scientists use many different tools and models")], wrong: "", now: "" },
  "CN-W-real-data-trends": { s: "X", l: "Real data: acres burned and number of fires per year, read as trends", cls: "O-enriching", f: "fact to give",
    ex: "not modelled", basis: [P(926, "The two graphs below show wildfire activity")], wrong: "", now: "" },
  "CN-W-fire-season": { s: "X", l: "Fire season: most wildfires happen from summer into late fall", cls: "O-enriching", f: "fact to give",
    ex: "not modelled", basis: [P(379, "Fire season in the United States typically starts in June")], wrong: "", now: "" },
  "CN-W-camp-fire-case": { s: "X", l: "A real case (the 2018 Camp Fire) where dryness, wind and terrain combined", cls: "O-enriching", f: "fact to give",
    ex: "not modelled", basis: [P(826, "examine the animation of the 2018 Camp Fire")], wrong: "", now: "" },
  "CN-W-forecast-weather": { s: "X", l: "Forecasting risk is uncertain because weather changes: lightning, a wind that shifts", cls: "O-enriching", f: "fact to give",
    ex: "not on the curriculum pages (a mid-run wind change exists in the code but is off on all eleven pages)", basis: [P(1739, "At first, winds were blowing to the east"), R12(597, "Off on all eleven rungs")], wrong: "", now: "Approved ST-W-031 and ST-W-034 bear on run-to-run variation, not on weather." },
  // ---- F: fire and the factors of spread
  "CN-W-fire-triangle": { s: "F", l: "The Fire Triangle: a fire needs heat, fuel and oxygen", cls: "O-critical", f: "fact to give",
    ex: "not modelled as such (drought and vegetation set the fuel; wind is a setting; heat is not shown)", basis: [T(386, "The Fire Triangle is a simple way"), P(431, "three components needed for a wildfire")],
    wrong: "LP-W-R2's warrant is 'most often by naming a side of the Fire Triangle'; ST-W-007 (air) and ST-W-038 (water) cannot be reasoned about without it.",
    now: "Nothing.",
    sup: { channel: "card", form: "an openable card, the module's diagram if its licence is established, else text only", trigger: "the first run that ends on a2p3, a2p4 or a2p5; or a Wonder on ST-W-007 or ST-W-038", content: "a2p2 text, video question and diagram", not: "say which side of the triangle a setting changes (that is the student's warrant, LP-W-R2)", owner: "card wording; picture" } },
  "CN-W-preheating": { s: "F", l: "Why fire runs uphill: flames below heat and dry the fuel above", cls: "O-enriching", f: "claim to reason toward",
    ex: "the effect is shown (uphill faster); the mechanism is not", basis: [P(750, "why fire spreads differently uphill")], wrong: "", now: "ST-W-048 held it; the owner dropped ST-W-048 on 2026-12-03 (approved-statements.json)." },
  "CN-W-wind-embers": { s: "F", l: "Wind pushes the fire forward and can carry embers ahead of it", cls: "O-enriching", f: "fact to give",
    ex: "the push is modelled; embers are not read in docs (a fireline is crossed only at High burn index)", basis: [T(606, "can spread embers and spark ahead of the fire"), R12(619, "Fire crossing a fire line is not random")], wrong: "", now: "" },
  // ---- U: fuel, vegetation and suppression
  "CN-W-fire-suppression": { s: "U", l: "Fire suppression: since the early 1900s every wildfire was put out quickly, so dead fuel piled up", cls: "O-critical", f: "fact to give",
    ex: "a vegetation choice, 'Forest with Suppression', with no explanation on screen", basis: [P(217, "Putting out wildfires as quickly as possible is called Fire Suppression"), P(1094, "Fire suppression has caused many regions to become overgrown")],
    wrong: "The 'Forest with Suppression' setting means nothing; ST-W-021, ST-W-022 and ST-W-028 (approved) name a history the model does not show.",
    now: "Nothing.",
    sup: { channel: "card", form: "an openable card, text only", trigger: "the first time a zone is set to Forest with Suppression (a3p3, a3p5); or a Wonder on ST-W-021 or ST-W-022", content: "a1p4 question prompt; a3p3 text", not: "say that a suppressed forest burns more or faster (that is ST-W-021, testable)", owner: "card wording; whether its second sentence answers ST-W-022" } },
  "CN-W-vegetation-fuel-properties": { s: "U", l: "What the vegetation types differ in (fuel amount, spacing, moisture), as the module's fuels table gives them", cls: "R", f: "fact to give",
    ex: "the four vegetation choices", basis: [P(1222, "372776-ManagedInteractive")],
    wrong: "Inferred: the vegetation names are familiar; the table is needed only to reason about why, not to read a run.", now: "Nothing.",
    sup: { channel: "gloss", form: "a gloss on the vegetation key (plan 019 F3), if any", trigger: "-", content: "the a3p4 fuels table (no credit; licence not established)", not: "-", owner: "F3" } },
  "CN-W-fire-intensity": { s: "U", l: "Fire intensity is the heat a fire gives off, which is not the same as how fast it spreads", cls: "S+", f: "fact to give",
    ex: "shown by colour where the burn index is on (a3p4, a3p5, a5p5)", basis: [P(1210, "Fire intensity measures the amount of heat"), T(1008, "The intensity of a fire refers to the amount of heat")],
    wrong: "ST-W-024, ST-W-025, ST-W-026 (approved) turn on telling intensity from spread; the colour has no name without it.",
    now: "Nothing.",
    sup: { channel: "gloss", form: "a gloss on the Fire Intensity scale (plan 019 F3)", trigger: "the first run with the burn index shown", content: "a3p4 text", not: "say that a bigger fire is or is not hotter (ST-W-026)", owner: "F3" } },
  "CN-W-ground-crown-fire": { s: "U", l: "Ground fires and crown fires: ladder fuels let a fire climb into the tree tops", cls: "O-enriching", f: "fact to give",
    ex: "not shown (top-down view)", basis: [P(1394, "you see a top down view")], wrong: "", now: "" },
  "CN-W-prescribed-burns": { s: "U", l: "Prescribed (controlled) burns: small fires set on purpose to remove dead fuel", cls: "O-enriching", f: "fact to give",
    ex: "not a tool on the curriculum pages", basis: [P(1478, "Prescribed burns are small fires")], wrong: "", now: "" },
  // ---- K: hazard, impact, risk and people
  "CN-W-hazard-impact-risk": { s: "K", l: "Hazard, impact, risk: a hazard can harm; an impact is its outcome; risk is how likely a hazard is to cause a given impact", cls: "O-critical", f: "fact to give",
    ex: "partly: whether a town is reached is shown; harm is not", basis: [T(250, "A hazard is anything that has the potential to harm"), T(254, "Risk is the likelihood of a hazard to cause a specific impact"), P(1546, "Risk describes how likely it is")],
    wrong: "ST-W-033 (approved: 'how likely the fire is to reach it and how much harm it would do there') needs both halves; the model gives only the first.",
    now: "The approved statement ST-W-033.",
    sup: { channel: "risk words", form: "one card with the three words (or flood d1's split: a card per word)", trigger: "the first run that ends on a4p1; or a stance on ST-W-033", content: "TE a1p7 background; a4p1 text", not: "say how likelihood and harm combine (that is ST-W-033's claim)", owner: "one card or three; wording" } },
  "CN-W-smoke-hazard": { s: "K", l: "Smoke is a wildfire hazard: gases and fine particles that travel far and harm breathing", cls: "O-critical", f: "fact to give",
    ex: "not drawn (docs list what the map draws: zones, sparks, burning and burned cells, fire lines, towns)", basis: [P(1773, "Wildfire smoke is a mixture of gases and fine particles"), T(1323, "smoke can travel much farther than flames"), C("docs/pedagogy/review/reveal-wildfire.md", 43, "the code names its regions burned, burning, zone, spark and town")],
    wrong: "Half of the module's two hazards is invisible in every run; a town the fire never reaches looks safe.",
    now: "Nothing.",
    sup: { channel: "card", form: "an openable card, text only; and a line of the note", trigger: "after W5-W-risk-words has been offered, at the next run end on a risk page (a4p1, a4p4, a4p6, a5p5)", content: "a4p3 text; TE a4p1 tip", not: "-", owner: "card wording; picture" } },
  "CN-W-wildfire-impacts": { s: "K", l: "What wildfires do: burn homes, buildings, roads and forests; injure and kill", cls: "O-critical", f: "fact to give",
    ex: "not modelled (a town is a marker; its outcome is burned or not)", basis: [P(1771, "Wildfires can burn everything in their path"), R12(641, "`burned` is true when the cell under the town is burning or burnt")],
    wrong: "The model shows burned cells, never loss; ST-W-033's 'how much harm' needs the student to supply it (LP-W-C3).",
    now: "Nothing.",
    sup: { channel: "card", form: "an openable card, text only (no picture's licence is established)", trigger: "the first run whose outcome has a town burned (a4p1, a4p4, a4p6, a5p5)", content: "a4p3 text", not: "rank towns", owner: "card wording" } },
  "CN-W-vulnerability": { s: "K", l: "Some people are more at risk: older, sick or low-income people find it harder to prepare or evacuate", cls: "O-critical", f: "claim to reason toward",
    ex: "not modelled (no people)", basis: [T(262, "eliciting students’ initial ideas about risks to different populations"), T(217, "groups of people that are more at risk")],
    wrong: "Risk judgements weigh only whether the fire arrives; LP-W-C6 and the module's social questions have no anchor.",
    now: "Nothing.",
    sup: { channel: "sibling value", form: "a family member's value (flood design 11, W13-vulnerability's form)", trigger: "-", content: "-", not: "be given as a fact", owner: "whether it is in scope" } },
  // ---- M: containment and mitigation
  "CN-W-containment": { s: "M", l: "Containment: firefighters stop a fire spreading with firelines (cleared strips) and helitacks (water from the air)", cls: "O-critical", f: "fact to give",
    ex: "two tools, Fireline and Helitack, named on buttons only", basis: [P(1829, "A fire is 100% contained if it cannot spread further"), P(1833, "Helitacks: Helicopters or airplanes"), P(1835, "Firelines: Strips of land")],
    wrong: "The Fireline and Helitack buttons are unexplained on screen; ST-W-036, ST-W-037, ST-W-038 (approved) presume what they are.",
    now: "Nothing.",
    sup: { channel: "card", form: "an openable card, text only", trigger: "the first time a Fireline or Helitack is used (FireLineAdded, Helitack events) on a4p4, a4p6 or a5p5", content: "a4p4 text; TE a4p4 tips", not: "say whether the tools work in severe drought (ST-W-045) or always stop a fire (ST-W-037)", owner: "card wording" } },
  "CN-W-defensible-space": { s: "M", l: "Defensible space: clearing fuel around a home", cls: "O-enriching", f: "fact to give",
    ex: "not modelled", basis: [P(1945, "a graphic from FEMA")], wrong: "", now: "" },
  // ---- C: climate and the future
  "CN-W-climate-warming-drought": { s: "C", l: "Temperatures are rising and heat often comes with drought, so conditions for very large fires are projected to increase", cls: "O-critical", f: "claim to reason toward",
    ex: "only as a setting (Severe Drought, a5p5); no climate", basis: [P(2089, "temperatures have been rising over the past few decades"), P(2093, "Record-breaking heat waves are often accompanied by extreme drought")],
    wrong: "LP-W-C8 and ST-W-044 (approved) link drought to the future; without the climate link Severe Drought is just a fourth setting.",
    now: "Nothing.",
    sup: { channel: "card", form: "an openable card, text only (the maps' licences are not established)", trigger: "the first time a zone is set to Severe Drought (a5p5); or a stance on ST-W-044", content: "a5p1 text", not: "attach it to a single run as proof", owner: "fact or claim; whether outside material belongs here" } },
  "CN-W-wui-growth": { s: "C", l: "Towns grow into the edges of wild areas, where there is a lot of fuel", cls: "O-enriching", f: "fact to give",
    ex: "not modelled", basis: [P(2197, "Often the area left to build more houses is on the edge of the city")], wrong: "", now: "" },
  "CN-W-forest-succession": { s: "C", l: "Forest succession: plants regrow after a fire in stages over many years", cls: "O-enriching", f: "fact to give",
    ex: "not modelled", basis: [P(2365, "is called forest succession")], wrong: "", now: "" },
  // ---- D: reading the displays and controls (representational)
  "CN-W-drought-index": { s: "D", l: "What the Drought Index setting stands for: how dry the vegetation is after a long dry spell", cls: "R", f: "fact to give",
    ex: "the setting (No, Mild, Medium, Severe Drought), which sets fuel moisture", basis: [P(485, "A drought is a long period of unusually dry weather"), R12(473, "### 4.3 Drought")],
    wrong: "Inferred: the word is common; the setting changes the vegetation's moisture, which the screen never says.", now: "The a2p3 page text only.",
    sup: { channel: "gloss", form: "a gloss on the drought control (plan 019 F3)", trigger: "the first drought change", content: "a2p3 text", not: "say what drought does to spread (ST-W-001)", owner: "F3" } },
  "CN-W-read-zones": { s: "D", l: "The zones are side-by-side test areas, each with its own terrain, vegetation and drought; the wind is the same for all", cls: "R", f: "fact to give",
    ex: "the zone lines and Setup", basis: [P(501, "The model has two zones")], wrong: "A zone read as a place on a real map makes a fair comparison unreadable.", now: "The affordance tours (wordless).",
    sup: { channel: "gloss", form: "existing affordance tours; a gloss if F3 drafts one", trigger: "-", content: "-", not: "-", owner: "F3" } },
  "CN-W-read-terrain": { s: "D", l: "Reading the terrain: Mountains, Hills (logged Foothills) and Plains; top and bottom of a mountain in the 3D view", cls: "R", f: "fact to give",
    ex: "the 3D view and the terrain setting", basis: [P(1673, "Foothills"), R12(456, "### 4.1 Terrain")], wrong: "MC-W-terrain-geography-reversed: a spark placed at the wrong height spoils the uphill test.", now: "The affordance tours (wordless).",
    sup: { channel: "gloss", form: "a gloss on the terrain control", trigger: "-", content: "-", not: "-", owner: "F3" } },
  "CN-W-wind-direction": { s: "D", l: "The wind arrow gives where the wind blows from; the fire is pushed the other way", cls: "R", f: "fact to give",
    ex: "the compass control", basis: [R12(498, "Direction is where the wind comes from")], wrong: "A reversed reading turns ST-W-006's evidence around.", now: "Nothing.",
    sup: { channel: "gloss", form: "a gloss on the wind control", trigger: "the first wind change", content: "-", not: "-", owner: "F3" } },
  "CN-W-read-acres-graph": { s: "D", l: "The graph: acres burned per zone over time; its slope is the rate of spread", cls: "R", f: "fact to give",
    ex: "the Graph tab", basis: [P(610, "It shows you the number of acres burned in each zone"), T(1601, "the slope of the lines represents the rate of spread")], wrong: "ST-W-019, ST-W-039, ST-W-040 (approved) and MC-X-slope-height-confusion turn on it.", now: "Approved statements only.",
    sup: { channel: "gloss", form: "a gloss on the graph", trigger: "the first time the Graph tab is opened", content: "-", not: "say which line is faster", owner: "F3" } },
  "CN-W-burn-index": { s: "D", l: "The Fire Intensity colours: brighter red is a more intense fire", cls: "R", f: "fact to give",
    ex: "the burn index display", basis: [P(1258, "The brighter the red color, the more intense the fire"), R12(501, "### 4.5 Burn index")], wrong: "See CN-W-fire-intensity.", now: "The a3p4 page text only.",
    sup: { channel: "gloss", form: "a gloss on the intensity scale", trigger: "-", content: "-", not: "-", owner: "F3" } },
  "CN-W-town-markers": { s: "D", l: "Towns are markers; a town is reached when the cell under it burns", cls: "R", f: "fact to give",
    ex: "the town markers", basis: [R12(641, "`burned` is true when the cell under the town is burning or burnt")], wrong: "Inferred: low.", now: "Nothing.",
    sup: { channel: "none (not drafted)", form: "none needed beyond the page text", trigger: "-", content: "-", not: "-", owner: "none" } },
  "CN-W-tool-limits": { s: "D", l: "Using the tools: one fireline at a time with a wait; a wait between helitack drops", cls: "R", f: "fact to give",
    ex: "the Fireline and Helitack buttons", basis: [R12(329, "One line at a time"), R12(333, "240-minute wait between drops")], wrong: "Inferred: a student who cannot draw a second line may think the tool broke.", now: "The page instructions.",
    sup: { channel: "none (not drafted)", form: "the page's own instructions", trigger: "-", content: "-", not: "-", owner: "none" } },
};

// ---------------------------------------------------------------------------------------------------------------
// Store nodes: class and notes (R0's reading).
// Learning points: [strand, class]
const LPN = {
  "K-LP-W-C1": ["X", "O-critical"], "K-LP-W-C2": ["K", "S+"], "K-LP-W-C3": ["K", "O-critical"], "K-LP-W-C4": ["F", "S"],
  "K-LP-W-C5": ["K", "S+"], "K-LP-W-C6": ["K", "S+"], "K-LP-W-C7": ["M", "S+"], "K-LP-W-C8": ["C", "O-critical"],
  "K-LP-W-P1": ["X", "S"], "K-LP-W-P2": ["D", "S"], "K-LP-W-P3": ["X", "S"], "K-LP-W-P4": ["X", "S"], "K-LP-W-P5": ["X", "S"],
  "K-LP-W-P6": ["M", "S"], "K-LP-W-R1": ["X", "S"], "K-LP-W-R2": ["F", "S+"], "K-LP-W-R3": ["X", "S"], "K-LP-W-R4": ["X", "S+"],
  "K-LP-W-R5": ["U", "S+"], "K-LP-W-R6": ["M", "S"],
};
// Statements: [strand, class, needs]
const STN = {
  "ST-W-001": ["F", "S+", ["CN-W-drought-index"]], "ST-W-002": ["X", "S", []], "ST-W-003": ["F", "S", []], "ST-W-004": ["X", "S", []],
  "ST-W-005": ["X", "S", []], "ST-W-006": ["F", "S", ["CN-W-read-acres-graph"]], "ST-W-007": ["F", "S+", ["CN-W-fire-triangle"]],
  "ST-W-008": ["F", "S", []], "ST-W-009": ["X", "S", []], "ST-W-010": ["F", "S", []], "ST-W-011": ["F", "S+", ["CN-W-read-terrain"]],
  "ST-W-012": ["F", "S", []], "ST-W-013": ["F", "S", []], "ST-W-014": ["F", "S", []], "ST-W-015": ["F", "S", []],
  "ST-W-016": ["U", "S", []], "ST-W-017": ["X", "S", []], "ST-W-018": ["U", "S", []], "ST-W-019": ["D", "R", ["CN-W-read-acres-graph"]],
  "ST-W-020": ["F", "S", []], "ST-W-021": ["U", "S+", ["CN-W-fire-suppression"]], "ST-W-022": ["U", "S+", ["CN-W-fire-suppression"]],
  "ST-W-023": ["U", "S", []], "ST-W-024": ["U", "S+", ["CN-W-burn-index"]], "ST-W-025": ["U", "S+", ["CN-W-fire-intensity", "CN-W-burn-index"]],
  "ST-W-026": ["U", "S+", ["CN-W-fire-intensity", "CN-W-burn-index"]], "ST-W-027": ["F", "S", []], "ST-W-028": ["U", "S+", ["CN-W-fire-suppression"]],
  "ST-W-029": ["U", "S", []], "ST-W-030": ["X", "S", []], "ST-W-031": ["X", "S", []], "ST-W-032": ["X", "S", []],
  "ST-W-033": ["K", "O-critical", ["CN-W-hazard-impact-risk", "CN-W-wildfire-impacts"]], "ST-W-034": ["X", "S", []], "ST-W-035": ["X", "S", []],
  "ST-W-036": ["M", "S+", ["CN-W-containment"]], "ST-W-037": ["M", "S+", ["CN-W-containment"]], "ST-W-038": ["M", "O-enriching", ["CN-W-fire-triangle", "CN-W-containment"]],
  "ST-W-039": ["D", "R", ["CN-W-read-acres-graph"]], "ST-W-040": ["D", "R", ["CN-W-read-acres-graph"]], "ST-W-041": ["M", "S", []],
  "ST-W-042": ["X", "S+", ["CN-W-model-limits"]], "ST-W-043": ["M", "S", []], "ST-W-044": ["C", "S+", ["CN-W-climate-warming-drought"]],
  "ST-W-045": ["M", "S", []], "ST-W-046": ["X", "O-critical", ["CN-W-human-ignition", "CN-W-fire-natural"]],
  "ST-W-047": ["X", "S+", ["CN-W-model-limits"]], "ST-W-048": ["F", "O-enriching", ["CN-W-preheating"]], "ST-W-049": ["U", "S", []],
  "ST-W-050": ["M", "S", []], "ST-X-001": ["X", "S", []], "ST-X-002": ["X", "S", []], "ST-X-003": ["D", "R", ["CN-W-read-acres-graph"]],
  "ST-X-004": ["X", "S+", ["CN-W-model-limits"]], "ST-X-005": ["X", "S", []], "ST-X-006": ["X", "S", []],
};
// Misconception nodes: [strand, class (what could dislodge it)]
const MCN = {
  "MC-W-oxygen-role-unclear": ["F", "O-critical"], "MC-W-flames-seek-oxygen": ["F", "O-enriching"], "MC-W-fuel-used-up": ["U", "S"],
  "MC-W-heat-is-a-substance": ["F", "O-enriching"], "MC-W-bigger-is-hotter": ["U", "S+"], "MC-W-black-smoke-intense": ["K", "O-enriching"],
  "MC-W-fire-is-matter": ["F", "O-enriching"], "MC-W-water-neutralises": ["M", "O-enriching"], "MC-W-some-fuels-wont-burn": ["U", "S"],
  "MC-W-wildfire-always-accidental": ["X", "O-critical"], "MC-W-gravity": ["F", "S"], "MC-W-more-oxygen-at-top": ["F", "S"],
  "MC-W-more-fuel-at-top": ["F", "S"], "MC-W-warmer-at-top": ["F", "S"], "MC-W-more-space-at-top": ["F", "S"],
  "MC-W-smoke-falls-or-top-burns-more": ["F", "S"], "MC-W-wind-not-slope": ["F", "S"], "MC-W-terrain-geography-reversed": ["D", "R"],
  "MC-W-ball-rolling": ["F", "S"], "MC-W-spark-location-irrelevant": ["F", "S"], "MC-W-spread-equals-intensity": ["U", "S+"],
  "MC-W-suppression-means-less-fuel": ["U", "S+"], "MC-W-mitigation-always-works": ["M", "S"], "MC-X-confounded-comparison": ["X", "S"],
  "MC-X-causes-dont-add": ["X", "S"], "MC-X-slope-height-confusion": ["D", "R"], "MC-X-graph-as-picture": ["D", "R"],
  "MC-X-slope-not-in-science": ["D", "R"], "MC-X-model-is-world": ["X", "O-critical"], "MC-X-outcome-approach": ["X", "S"],
  "MC-X-single-run": ["X", "S"], "MC-X-variation-as-error": ["X", "S"],
};

// ---------------------------------------------------------------------------------------------------------------
// The channel of every outside-critical concept (class O-critical, misconception nodes excluded). Plan 019 R0:
// "the review sheet: each proposed card and note line with its source, licence status and channel".
const O_CHANNEL = {
  "CN-W-fire-natural": ["card", ["W5-W-fire-natural"]],
  "CN-W-human-ignition": ["card", ["W5-W-how-fires-start"]],
  "CN-W-wildland-vs-wildfire": ["risk words", ["W5-W-risk-words"]],
  "CN-W-model-limits": ["note", ["W6-W-title", "W6-W-intro", "W6-W-no-smoke", "W6-W-no-damage", "W6-W-from-above", "W6-W-wind-steady"]],
  "CN-W-fire-triangle": ["card", ["W5-W-fire-triangle"]],
  "CN-W-fire-suppression": ["card", ["W5-W-suppression"]],
  "CN-W-hazard-impact-risk": ["risk words", ["W5-W-risk-words"]],
  "CN-W-smoke-hazard": ["card", ["W5-W-smoke", "W6-W-no-smoke"]],
  "CN-W-wildfire-impacts": ["card", ["W5-W-impacts", "W6-W-no-damage"]],
  "CN-W-vulnerability": ["sibling value", ["W5-W-vulnerability"]],
  "CN-W-containment": ["card", ["W5-W-containment"]],
  "CN-W-climate-warming-drought": ["card", ["W5-W-warming"]],
  "K-LP-W-C1": ["risk words", ["W5-W-risk-words", "W5-W-smoke"]],
  "K-LP-W-C3": ["card", ["W5-W-impacts"]],
  "K-LP-W-C8": ["card", ["W5-W-warming", "W5-W-suppression"]],
  "ST-W-033": ["approved statement", ["W5-W-risk-words"]],
  "ST-W-046": ["approved statement", ["W5-W-fire-natural", "W5-W-how-fires-start"]],
};

// ---------------------------------------------------------------------------------------------------------------
// Proposed rows, in the shape of flood's W5 and W6 rows in docs/pedagogy/store/authored/scaffold-wording-flood.json
// (id, section, where, a, b, source, flag, text, parts, status), plus concept, channel, pictures (content item ids),
// contradicts (stances the row must never answer), not (what it must not say) and cites (docs citations, checked).
// Every row is a draft for the owner (plan 019 R1); nothing here is approved.
const PROPOSALS = [
  { id: "W5-W-fire-triangle", section: "W5-W", concept: "CN-W-fire-triangle", channel: "card",
    where: "Offered after the first run that ends on a2p3, a2p4 or a2p5 (the module teaches the triangle on a2p2, before these pages), or on a Wonder on ST-W-007 or ST-W-038.",
    parts: ["The Fire Triangle", "A fire needs three things: heat, fuel and oxygen."],
    b: "Add a second sentence: \"Fuel is anything that can burn, like dry grass, leaves and trees.\"",
    cites: [P(431, "According to the video, what are the three components needed for a wildfire?"), T(386, "The Fire Triangle is a simple way of understanding the interdependent ingredients needed for a fire."), T(392, "Oxygen** is required for fires to burn"), P(441, "Dead grasses, leaves, or trees")],
    pictures: ["CI-a2p2-369406"], flag: "fact", contradicts: [], not: "Which side of the triangle a setting changes (the student's warrant, LP-W-R2)." },
  { id: "W5-W-fire-natural", section: "W5-W", concept: "CN-W-fire-natural", channel: "card",
    where: "Offered on a Wonder on ST-W-046, or when ST-W-046 is posed on a5p5 and the student has not agreed with it. Never while the student's latest stance on ST-W-046 is agree.",
    parts: ["Fire is part of nature", "Wildfires have happened naturally for thousands of years. Some plants and animals need wildfires to survive."],
    b: "Second sentence instead: \"Tree rings show when a tree lived through a fire.\"",
    cites: [P(147, "wildfires have occurred naturally for thousands of years"), P(147, "Some even need wildfires to survive!"), P(149, "they can see evidence of wildfires in the past"), T(233, "naturally occurring fires can benefit native vegetation, animals and ecosystems")],
    pictures: ["CI-a1p3-369378"], flag: "fact", contradicts: ["agree ST-W-046"], not: "Say that a fire is good or bad for a given place." },
  { id: "W5-W-how-fires-start", section: "W5-W", concept: "CN-W-human-ignition", channel: "card",
    where: "As W5-W-fire-natural (ST-W-046), offered with it or alone.",
    parts: ["How wildfires start", "Lightning can start a wildfire. But about 85% of wildfires are started by people."],
    b: "Second sentence: \"But about 85% of wildfires are started by people, by accident or on purpose.\"",
    cites: [P(279, "Wildfires can start naturally by lightning. However, about 85% of wildfires are started by people either accidentally or on purpose")],
    pictures: [], flag: "fact", contradicts: ["agree ST-W-046"], not: "Blame any group of people." },
  { id: "W5-W-suppression", section: "W5-W", concept: "CN-W-fire-suppression", channel: "card",
    where: "Offered the first time a zone is set to Forest with Suppression (a3p3, a3p5), or on a Wonder on ST-W-021 or ST-W-022.",
    parts: ["Putting out every fire", "In the early 1900s, the U.S. Forest Service decided to put out every wildfire as quickly as possible. This is called fire suppression."],
    b: "Add: \"After many years, fallen trees and other plants piled up on the forest floor.\" (For the owner: this sentence bears against an agree on ST-W-022; with it the card must be withheld while that stance stands.)",
    cites: [P(217, "In the early 1900s, the United States government created the Forest Service. They decided it was best to put out fires right away rather than letting them burn."), P(1092, "the U.S. Forest Service started the practice of fire suppression"), P(1094, "After many years, fallen trees and other plants can be found on the forest floor.")],
    pictures: ["CI-a1p4-369383", "CI-a3p3-369441"], flag: "fact", contradicts: ["agree ST-W-022 (B only)"], not: "Say that a suppressed forest burns more or faster (ST-W-021 is testable)." },
  { id: "W5-W-risk-words", section: "W5-W", concept: "CN-W-hazard-impact-risk", channel: "risk words",
    where: "Offered after the first run that ends on a4p1 (Estimating risk), or on a stance on ST-W-033.",
    parts: ["Hazard, impact, risk", "A hazard is anything that can harm people or the environment. Risk is how likely a hazard is to cause an impact, such as homes burning."],
    b: "Flood's d1 form: three cards, one per word (hazard: \"anything that can harm people or the environment; for wildfires, fire and smoke\"; impact: \"what a hazard does, such as homes burning\"; risk: \"how likely a hazard is to cause an impact\"). Or add the wildland-fire line: \"A wildfire becomes a hazard when it comes near people.\"",
    cites: [T(250, "A hazard is anything that has the potential to harm people or the environment."), T(252, "An impact is an outcome of a hazard."), T(254, "Risk is the likelihood of a hazard to cause a specific impact."), P(1546, "Risk describes how likely it is that these harmful impacts will happen."), T(231, "becomes a natural hazard when it occurs near people")],
    pictures: [], flag: "definition", contradicts: [], not: "Say how likelihood and harm combine into a town's risk (ST-W-033's claim)." },
  { id: "W5-W-smoke", section: "W5-W", concept: "CN-W-smoke-hazard", channel: "card",
    where: "Offered after W5-W-risk-words has been offered, at the next run end on a risk page (a4p1, a4p4, a4p6, a5p5). The note's W6-W-no-smoke line is its partner.",
    parts: ["Smoke", "Wildfire smoke is a mix of gases and tiny particles. It can travel far from the fire and make it hard for people to breathe."],
    b: "First sentence only.",
    cites: [P(1769, "Wildfire brings two immediate hazards: fire and smoke."), P(1773, "Wildfire smoke is a mixture of gases and fine particles from burning materials."), T(1323, "smoke can travel much farther than flames"), T(286, "smoke can travel very far and cause health problems")],
    pictures: ["CI-a4p3-369485"], flag: "fact", contradicts: [], not: "Name who is most at risk (CN-W-vulnerability is a value, not drafted)." },
  { id: "W5-W-impacts", section: "W5-W", concept: "CN-W-wildfire-impacts", channel: "card",
    where: "Offered after the first run whose outcome has a town burned (a4p1, a4p4, a4p6, a5p5), or on a stance on ST-W-033.",
    parts: ["What wildfires can do", "Wildfires can burn houses, roads, bridges and whole forests. In 2018, wildfires destroyed more than 25,000 buildings in the U.S."],
    b: "First sentence only.",
    cites: [P(1771, "Trees, houses, telephone poles, shopping centers, and bridges can all be consumed by fire."), P(1771, "In 2018, more than 25,000 buildings throughout the U.S. were destroyed due to wildfires."), T(1767, "Fire and smoke hazards cause negative impacts to communities")],
    pictures: ["CI-a4p3-369484", "CI-a1p4-369383"], flag: "fact", contradicts: [], not: "Rank the towns." },
  { id: "W5-W-containment", section: "W5-W", concept: "CN-W-containment", channel: "card",
    where: "Offered the first time a Fireline or a Helitack is used (events FireLineAdded, Helitack) on a4p4, a4p6 or a5p5.",
    parts: ["Fighting a wildfire", "Firefighters clear strips of land, called firelines, so the fire has nothing to burn. Helitacks are helicopters or planes that drop water on the flames."],
    b: "Add: \"Both take time and cost a lot of money.\"",
    cites: [P(1829, "firefighters work to contain the fire"), P(1833, "Helitacks: Helicopters or airplanes that fly above fires and drop water to reduce the flames."), P(1835, "Firelines: Strips of land that have firefighters clear of vegetation in order to stop fire spread."), P(1983, "they take time and cost a lot of money"), R12(647, "`FireLineAdded`")],
    pictures: ["CI-a4p4-369492"], flag: "fact", contradicts: [], not: "Say whether a fireline always holds (ST-W-037) or whether the tools work in severe drought (ST-W-045)." },
  { id: "W5-W-warming", section: "W5-W", concept: "CN-W-climate-warming-drought", channel: "card",
    where: "Offered the first time a zone is set to Severe Drought (a5p5), or on a stance on ST-W-044.",
    parts: ["Hotter and drier", "Scientists have found that temperatures have been rising over the past few decades. Record heat waves often come with extreme drought."],
    b: "Do not build this card (leave the climate link to the family as a claim), as flood's W5-warming B.",
    cites: [P(2089, "They have found that temperatures have been rising over the past few decades."), P(2093, "Record-breaking heat waves are often accompanied by extreme drought.")],
    pictures: ["CI-a5p1-369502", "CI-a5p1-369503", "CI-a5p2-369513"], flag: "claim (for the owner: fact or claim)", contradicts: [], not: "Attach it to a single run as proof." },
  { id: "W5-W-vulnerability", section: "W5-W", concept: "CN-W-vulnerability", channel: "sibling value", notDrafted: "A value a family member would hold, not a fact (flood W13-vulnerability's form); new words for a sign are the owner's.",
    where: "—", parts: [], b: "",
    cites: [T(217, "there are groups of people that are more at risk when wildfires grow close to a city"), T(262, "Both preparing for wildfires (buying supplies and staying put) and evacuating")],
    pictures: [], flag: "value", contradicts: [], not: "-" },
  { id: "W5-W-uphill-why", section: "W5-W", concept: "CN-W-preheating", channel: "none (not drafted)", notDrafted: "The owner dropped ST-W-048, which held this mechanism (decision 'drop', 2026-12-03, docs/pedagogy/store/approved-statements.json); a card would put it back by another route. The a2p6 matchstick video's licence is not established.",
    where: "—", parts: [], b: "",
    cites: [P(750, "How does the experiment help you think about why fire spreads differently uphill compared to downhill?"), C("docs/pedagogy/review/gaps-wildfire.md", 214, "ST-W-048, which closed it, was withdrawn the same day")],
    pictures: ["CI-a2p6-369424"], flag: "claim", contradicts: [], not: "-" },
  // ---- W6-W: the "About this model" note
  { id: "W6-W-title", section: "W6-W", concept: "CN-W-model-limits", channel: "note",
    where: "The note's title and the link that opens it (page column).", text: "About this model", b: "\"What this model leaves out\"",
    cites: [C("docs/pedagogy/store/authored/scaffold-wording-flood.json", 876, "W6-title")], pictures: [], flag: "label", contradicts: [], not: "-",
    sourceNote: "Flood's W6-title (draft) reused so the two notes match; the citation is the flood row." },
  { id: "W6-W-intro", section: "W6-W", concept: "CN-W-model-limits", channel: "note",
    where: "First line of the note.", text: "This model shows how a fire spreads across the land. Some things are left out:", b: "\"Some things this model does not show:\"",
    cites: [P(499, "The Wildfire Explorer is a model that allows you to simulate wildfires"), C("docs/research/pedagogy/3-publications.md", 605, "Map view of burned area; acres-burned-over-time graph per zone; intensity colour; elapsed time.")],
    pictures: [], flag: "fact", contradicts: [], not: "-" },
  { id: "W6-W-no-smoke", section: "W6-W", concept: "CN-W-smoke-hazard", channel: "note",
    where: "A line of the note.", text: "It does not show smoke.", b: "\"Smoke is a wildfire hazard too, but this model does not show it.\"",
    cites: [C("docs/pedagogy/review/reveal-wildfire.md", 43, "on which zones, sparks, burning and burned cells, fire lines and towns are drawn"), C("docs/research/pedagogy/3-publications.md", 605, "Outputs students read"), T(250, "The two hazards of wildfires are smoke and fire.")],
    pictures: [], flag: "fact (read from docs; not checked in the simulation's code, which is not in this repository)", contradicts: [], not: "-" },
  { id: "W6-W-no-damage", section: "W6-W", concept: "CN-W-wildfire-impacts", channel: "note",
    where: "A line of the note.", text: "A town here is a marker. The model does not show damage to homes or people.", b: "\"It shows where the fire burns, not the damage.\"",
    cites: [R12(641, "`burned` is true when the cell under the town is burning or burnt"), R12(643, "Not in the outcome")],
    pictures: [], flag: "fact (read from docs)", contradicts: [], not: "-" },
  { id: "W6-W-from-above", section: "W6-W", concept: "CN-W-ground-crown-fire", channel: "note",
    where: "A line of the note.", text: "It shows the land from above. It does not show what happens on the forest floor.", b: "(omit the line)",
    cites: [P(1394, "With the Wildfire Explorer, you see a top down view of how wildfires spread"), P(1394, "You might be wondering what is happening closer to the forest floor!")],
    pictures: [], flag: "fact (the module's own words)", contradicts: [], not: "-" },
  { id: "W6-W-wind-steady", section: "W6-W", concept: "CN-W-forecast-weather", channel: "note",
    where: "A line of the note.", text: "The wind here stays the same for the whole run. Real winds can change.", b: "First sentence only.",
    cites: [R12(597, "Off on all eleven rungs"), P(1739, "At first, winds were blowing to the east at 20 miles per hour.")],
    pictures: [], flag: "fact (read from docs; the code has a mid-run wind change, off on every curriculum page)", contradicts: [], not: "-" },
];
// Lines considered for the note and not drafted, with the reason (a fresh agent would re-propose them otherwise).
const NOTE_REJECTED = [
  { line: "A fireline here stops a fire unless the fire is very intense.", cite: R12(619, "Fire crossing a fire line is not random"),
    why: "It states the model's rule for ST-W-037 and ST-W-050 (approved, testable): the note would answer a claim the student should test." },
  { line: "A slow, low-intensity fire here may stop by itself after a few days.", cite: R12(595, "End of low-intensity fire"),
    why: "It answers ST-W-031 and ST-W-035 (why the same setup gives a different fire) before the student tests them." },
  { line: "Some grey patches cannot burn; which ones is chosen by chance.", cite: R12(594, "Unburnt islands"),
    why: "As above (ST-W-031), and it bears on ST-W-018; the grey patches are not named on screen in the docs read." },
  { line: "Burned land does not grow back during a run.", cite: R12(595, "End of low-intensity fire"),
    why: "No doc states it outright (inferred from a run lasting a few model days); it also bears on ST-W-029." },
];

// ---------------------------------------------------------------------------------------------------------------
// Build
function build() {
  const errors = [];
  const seq = read(AUTHORING);
  const st = read(`${STORE}/statements-wildfire.json`).statements;
  const lesson = read(`${STORE}/lesson-wildfire-model.json`);
  const kedges = read(`${STORE}/knowledge-edges-wildfire.json`).edges;
  const mis = read(`${STORE}/misconceptions-wildfire.json`);
  const pagesLines = linesOf(PAGES), teLines = linesOf(TE);
  const lineOf = (arr, needle) => { const i = arr.findIndex((l) => l.includes(needle)); return i < 0 ? null : i + 1; };

  // ---- content items
  const items = [];
  const seen = new Set();
  let pageCount = 0, questionCount = 0;
  seq.activities.forEach((a, ai) => a.pages.forEach((p, pi) => {
    const page = `a${ai + 1}p${pi + 1}`;
    let order = 0, any = false;
    for (const sec of p.sections) {
      const es = [...sec.embeddables].sort((x, y) => (x.column === y.column ? 0 : x.column === "primary" ? -1 : 1) || x.position - y.position);
      for (const e of es) {
        const ref = String(e.ref_id).split("-")[0];
        const lib = e.library_interactive?.data?.name;
        let sa = {}; try { sa = JSON.parse(e.authored_state || "{}"); } catch { /* none */ }
        let key = null, kind = null, src = {}, audience = "student", line = null, file = PAGES;
        if (e.type === "Embeddable::Xhtml") { key = ref; kind = "text"; src = { text: cut(strip(e.content)) }; }
        else if (e.type === "MwInteractive") { key = ref; kind = "simulation placement"; src = { url: String(e.url).trim().split("\n")[0] }; }
        else if (lib === "Image Interactive") { key = ref; kind = "picture"; src = { file: decodeURIComponent((sa.url || "").split("/").pop()), caption: strip(sa.caption), credit: [sa.credit, sa.creditLink].filter(Boolean).join(" ").trim() }; }
        else if (lib === "Video Player") { key = ref; kind = "video"; src = { file: decodeURIComponent((sa.videoUrl || "").split("/").pop()), caption: strip(sa.caption || sa.prompt), credit: [sa.credit, sa.creditLink].filter(Boolean).join(" ").trim() }; }
        else if (e.type === "Embeddable::EmbeddablePlugin") {
          let d = {}; try { d = JSON.parse(e.plugin.author_data); } catch { /* none */ }
          if (d.tipType !== "windowShade") continue;
          key = "te" + ref; kind = `teacher tip (${d.windowShade.windowShadeType})`; audience = "teacher"; file = TE;
          src = { text: cut(strip(String(d.windowShade.content).replace(/\*\*/g, "")), 300) };
        } else if (lib && QUESTION_ITEMS.includes(ref)) { key = "q" + ref; kind = "question prompt that carries information"; src = { prompt: cut(strip(sa.prompt)) }; }
        else { if (lib) questionCount++; continue; }
        if (key.startsWith("q")) questionCount++;
        any = true;
        line = file === TE ? lineOf(teLines, `### \`te:W:${ref}\``) : lineOf(pagesLines, `\`${e.ref_id}\``);
        if (!line) errors.push(`item ${key}: no line found in ${file}`);
        const h = ITEMS[key];
        seen.add(key);
        if (!h) { errors.push(`item ${key} (${page}, ${kind}) has no hand annotation`); continue; }
        if (!h.c?.length && !h.n) errors.push(`item ${key} has neither concepts nor a no-concept reason`);
        const it = { id: `CI-${page}-${key}`, page, order: ++order, audience, kind, at: `${file}:${line}`, ...src,
          concepts: h.c ?? [], noConcept: h.n ?? null, couldNotSee: h.u ?? null };
        if (kind === "picture" || kind === "video") {
          const lic = /\bCC[ -]?BY\b|CC0|creative commons|public domain/i.exec(it.credit || "");
          it.licence = lic ? `licence stated by the source credit (${it.credit.match(/CC[ -]?BY(?:[- ](?:SA|NC|ND))*\s*\d\.\d(?:\s+[A-Za-z]{2}\b)?|CC0|creative commons[^,.]*|public domain/i)[0].trim()}); not checked (offline)` : "licence not established";
        }
        items.push(it);
      }
    }
    if (any) pageCount++;
  }));
  for (const k of Object.keys(ITEMS)) if (!seen.has(k)) errors.push(`annotation ${k} matches no item in the authoring`);

  // ---- nodes
  const nodes = [];
  for (const lp of lesson.learning_points) {
    const id = "K-" + lp.id; const r = LPN[id];
    if (!r) { errors.push(`learning point ${id} not classed`); continue; }
    nodes.push({ id, layer: "knowledge node (learning point)", strand: r[0], class: r[1], text: cut(lp.text, 240) });
  }
  for (const s of st) {
    const r = STN[s.id];
    if (!r) { errors.push(`statement ${s.id} not classed`); continue; }
    nodes.push({ id: s.id, layer: "statement", strand: r[0], class: r[1], text: s.text, needs: r[2], pages: s.pages ?? [] });
  }
  for (const m of mis.nodes) {
    const r = MCN[m.id];
    if (!r) { errors.push(`misconception ${m.id} not classed`); continue; }
    nodes.push({ id: m.id, layer: "misconception node", strand: r[0], class: r[1], text: cut(m.text, 200) });
  }
  for (const [id, x] of Object.entries(CN)) {
    nodes.push({ id, layer: "candidate (not in our store)", strand: x.s, class: x.cls, label: x.l, factOrClaim: x.f, wildfireExplorer: x.ex,
      basis: x.basis.map(cite), withoutIt: x.wrong || null, carriesToday: x.now || null, supply: x.sup ?? null });
  }
  const ids = new Set(nodes.map((n) => n.id));
  for (const k of [...Object.keys(LPN), ...Object.keys(STN), ...Object.keys(MCN)]) if (!ids.has(k)) errors.push(`classed ${k} is not in the store`);

  // ---- edges
  const edges = [];
  const E = (from, type, to, basis, note = "") => edges.push({ from, type, to, basis, note });
  for (const it of items) for (const c of it.concepts) E(c, "introduced-by", it.id, it.audience === "teacher" ? "teacher edition" : "module text");
  for (const n of nodes) if (n.needs) for (const c of n.needs) E(c, "prerequisite-for", n.id, "inferred");
  for (const e of kedges) E(e.from, e.type, e.to, "our store");
  const mtype = { "competes-with": "rival-of", "shown-by": "shown-by", "often-with": "often-with" };
  for (const e of mis.edges) E(e.from, mtype[e.type] ?? e.type, e.to ?? e.page, "our store", e.observable ? cut(e.observable, 160) : "");
  for (const it of items) if (it.kind === "simulation placement") for (const c of it.concepts) if (c.startsWith("ST-")) E(c, "testable-in", it.id, "module text");
  for (const [id, x] of Object.entries(CN)) if (x.cls === "R") E(id, "needed-to-interpret", "SIM-WE", "inferred");
  for (const e of edges) {
    if (!EDGE_TYPES.includes(e.type)) errors.push(`edge type ${e.type}`);
    for (const end of [e.from, e.to]) if (!ids.has(end) && !end.startsWith("CI-") && end !== "SIM-WE" && !end.startsWith("K-LP-") && !end.startsWith("lesson:")) errors.push(`edge end ${end} unknown`);
  }
  for (const it of items) for (const c of it.concepts) if (!ids.has(c)) errors.push(`item ${it.id} names unknown concept ${c}`);

  // ---- checks on nodes
  const isConcept = (n) => n.layer !== "misconception node";
  for (const n of nodes) {
    if (!CLASSES[n.class]) errors.push(`node ${n.id} class ${n.class}`);
    if (!STRANDS[n.strand]) errors.push(`node ${n.id} strand ${n.strand}`);
    if (n.layer.startsWith("candidate")) {
      if (!FACT.includes(n.factOrClaim)) errors.push(`${n.id} fact-or-claim ${n.factOrClaim}`);
      if (!items.some((i) => i.concepts.includes(n.id)) && !n.basis.length) errors.push(`${n.id} has no source item and no basis`);
      if (["S+", "O-critical", "R"].includes(n.class)) {
        if (!n.withoutIt) errors.push(`${n.id} (${n.class}) has no 'what goes wrong'`);
        if (!n.supply) errors.push(`${n.id} (${n.class}) has no channel`);
        else if (!CHANNELS[n.supply.channel]) errors.push(`${n.id} channel ${n.supply.channel}`);
      }
    }
    if (n.needs) for (const c of n.needs) if (!ids.has(c)) errors.push(`${n.id} needs unknown ${c}`);
  }
  const oCritical = nodes.filter((n) => isConcept(n) && n.class === "O-critical").map((n) => n.id);
  const propIds = new Set(PROPOSALS.map((p) => p.id));
  for (const id of oCritical) {
    const ch = O_CHANNEL[id];
    if (!ch) { errors.push(`O-critical ${id} has no channel row`); continue; }
    if (!CHANNELS[ch[0]]) errors.push(`O-critical ${id} channel ${ch[0]}`);
    for (const r of ch[1]) if (!propIds.has(r)) errors.push(`O-critical ${id} names missing row ${r}`);
  }
  for (const id of Object.keys(O_CHANNEL)) if (!oCritical.includes(id)) errors.push(`channel row ${id} is not O-critical`);

  // ---- citations (every candidate basis, every proposal, every rejected note line)
  const allCites = [...Object.values(CN).flatMap((x) => x.basis), ...PROPOSALS.flatMap((p) => p.cites), ...NOTE_REJECTED.map((r) => r.cite)];
  for (const c of allCites) {
    if (!c.path.startsWith("docs/")) { errors.push(`citation ${cite(c)} is not under docs/`); continue; }
    if (!existsSync(resolve(ROOT, c.path))) { errors.push(`citation ${cite(c)}: no such file`); continue; }
    const L = linesOf(c.path);
    if (!(c.line >= 1 && c.line <= L.length)) { errors.push(`citation ${cite(c)}: line out of range (${L.length})`); continue; }
    if (!norm(L[c.line - 1]).includes(norm(c.snip))) errors.push(`citation ${cite(c)}: "${c.snip}" not on that line`);
  }

  // ---- proposals
  const itemById = new Map(items.map((i) => [i.id, i]));
  const proposals = PROPOSALS.map((p) => {
    if (!p.cites.length) errors.push(`${p.id} cites nothing`);
    if (!CHANNELS[p.channel]) errors.push(`${p.id} channel ${p.channel}`);
    if (!ids.has(p.concept)) errors.push(`${p.id} concept ${p.concept} unknown`);
    const pics = p.pictures.map((pid) => {
      const it = itemById.get(pid);
      if (!it) { errors.push(`${p.id} picture ${pid} unknown`); return { item: pid }; }
      return { item: pid, file: it.file, credit: it.credit || "(no credit)", licence: it.licence };
    });
    const a = p.section === "W6-W" ? `"${p.text}"` : p.parts.length ? `Title: "${p.parts[0]}". Text: "${p.parts[1]}"` : `**Not drafted.** ${p.notDrafted}`;
    const picText = pics.length ? " Pictures: " + pics.map((x) => `${x.item} (\`${x.file}\`, credit ${x.credit}): **${x.licence}**`).join("; ") + (pics.some((x) => x.licence === "licence not established") && p.parts?.length ? ". Without an established licence the card is text only." : ".") : "";
    const seenC = new Set();
    const source = p.cites.filter((c) => { const k = cite(c) + c.snip; if (seenC.has(k)) return false; seenC.add(k); return true; })
      .map((c) => `${cite(c)} ("${c.snip}")`).join("; ") + (p.sourceNote ? ` (${p.sourceNote})` : "") + picText;
    return { id: p.id, section: p.section, concept: p.concept, channel: p.channel, where: p.where, a, b: p.b, source, flag: p.flag,
      text: p.section === "W6-W" ? p.text : null, parts: p.parts ?? [], status: "draft", pictures: pics, contradicts: p.contradicts, not: p.not,
      cites: [...new Set(p.cites.map(cite))] };
  });

  const count = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
  const concepts = nodes.filter(isConcept);
  const pictures = items.filter((i) => i.kind === "picture" || i.kind === "video");
  const counts = {
    contentItems: items.length, contentItemsByKind: count(items, (i) => i.kind), contentItemsByAudience: count(items, (i) => i.audience),
    pagesWithItems: pageCount, questionsNotInventoried: questionCount - QUESTION_ITEMS.length,
    picturesAndVideos: pictures.length, picturesByLicence: count(pictures, (i) => (i.licence === "licence not established" ? "not established" : "stated by credit")),
    nodes: nodes.length, nodesByLayer: count(nodes, (n) => n.layer), conceptsByClass: count(concepts, (n) => n.class),
    outsideCritical: oCritical.length, outsideCriticalByChannel: count(oCritical, (id) => O_CHANNEL[id][0]),
    edges: edges.length, edgesByType: count(edges, (e) => e.type),
    proposals: proposals.length, proposedCards: proposals.filter((p) => p.section === "W5-W" && p.parts.length).length,
    notDrafted: proposals.filter((p) => p.section === "W5-W" && !p.parts.length).length,
    noteLines: proposals.filter((p) => p.section === "W6-W").length, noteLinesRejected: NOTE_REJECTED.length,
  };
  const out = {
    _about: "Plan 019 unit R0: the wildfire module's concept map and resource inventory, on the pattern of plan 015 unit E1b. Built by tools/wildfire-data/build-concept-map.mjs from the authoring snapshot and our store, plus R0's hand reading (every hand field inferred unless a citation says otherwise). Proposals are drafts for the owner (R1); nothing is approved. NO STUDENT DATA; no network.",
    sources: { authoring: AUTHORING, pages: PAGES, teacherEdition: TE, store: STORE, reviewSheet: REVIEW },
    vocabulary: { classes: CLASSES, edgeTypes: EDGE_TYPES, bases: BASES, strands: STRANDS, factOrClaim: FACT, channels: CHANNELS },
    counts, nodes, edges, contentItems: items,
    outsideCriticalChannels: oCritical.map((id) => ({ concept: id, channel: O_CHANNEL[id][0], rows: O_CHANNEL[id][1] })),
    proposals, noteLinesRejected: NOTE_REJECTED.map((r) => ({ line: r.line, cite: cite(r.cite), why: r.why })),
  };
  return { out, errors };
}

// ---------------------------------------------------------------------------------------------------------------
const { out, errors } = build();
const text = JSON.stringify(out, null, 1) + "\n";

function reviewSheetErrors() {
  const errs = [];
  if (!existsSync(resolve(ROOT, REVIEW))) return [`${REVIEW} missing`];
  const sheet = readFileSync(resolve(ROOT, REVIEW), "utf8");
  for (const p of out.proposals) {
    if (!sheet.includes(p.id)) errs.push(`review sheet lacks ${p.id}`);
    for (const c of p.cites) if (!sheet.includes(c)) errs.push(`review sheet lacks ${p.id}'s citation ${c}`);
  }
  return errs;
}

if (MD) printMd(out);
else if (SHEET) printSheet(out);
else if (CHECK) {
  const disk = existsSync(resolve(ROOT, OUT)) ? readFileSync(resolve(ROOT, OUT), "utf8") : "";
  const all = [...errors, ...reviewSheetErrors()];
  if (disk !== text) all.push("concept-map.json differs from a fresh build");
  if (all.length) { console.error(all.join("\n")); console.error(`${all.length} error(s)`); process.exit(1); }
  const c = out.counts;
  console.log(`ok: ${c.contentItems} items, ${c.nodes} nodes, ${c.edges} edges, ${c.outsideCritical} outside-critical concepts, ${c.proposedCards} cards, ${c.noteLines} note lines; every citation found on its line; the review sheet names every row and citation`);
} else {
  if (errors.length) { console.error(errors.join("\n")); console.error(`${errors.length} error(s)`); process.exit(1); }
  writeFileSync(resolve(ROOT, OUT), text);
  console.log(`wrote ${OUT}: ${out.counts.contentItems} items, ${out.counts.nodes} nodes, ${out.counts.edges} edges`);
}

function printMd(o) {
  const esc = (s) => String(s ?? "").replace(/\|/g, "/").replace(/\n/g, " ");
  console.log("## ITEMS (student-facing)");
  console.log("| Id | Kind | At | Carries (text or caption) | Concepts |\n|---|---|---|---|---|");
  for (const i of o.contentItems.filter((x) => x.audience === "student")) console.log(`| ${i.id.replace("CI-", "")} | ${esc(i.kind)} | \`${i.at}\` | ${esc(cut(i.text ?? i.caption ?? i.prompt ?? i.url ?? "", 140))}${i.couldNotSee ? " *(not seen: " + esc(i.couldNotSee) + ")*" : ""} | ${i.concepts.join(", ") || "none: " + esc(i.noConcept)} |`);
  console.log("\n## TE");
  console.log("| Id | Kind | At | Concepts |\n|---|---|---|---|");
  for (const i of o.contentItems.filter((x) => x.audience === "teacher")) console.log(`| ${i.id.replace("CI-", "")} | ${esc(i.kind)} | \`${i.at}\` | ${i.concepts.join(", ") || "none: " + esc(i.noConcept)} |`);
  console.log("\n## PICTURES");
  console.log("| Id | Kind | File | Caption | Credit | Licence |\n|---|---|---|---|---|---|");
  for (const i of o.contentItems.filter((x) => x.licence)) console.log(`| ${i.id.replace("CI-", "")} | ${i.kind} | \`${esc(i.file)}\` | ${esc(cut(i.caption || "(none)", 90))} | ${esc(i.credit || "(none)")} | ${esc(i.licence)} |`);
  for (const layer of ["candidate (not in our store)", "knowledge node (learning point)", "statement", "misconception node"]) {
    console.log(`\n## NODES ${layer}`);
    console.log("| Id | What | Strand | Class | Needs / basis |\n|---|---|---|---|---|");
    for (const n of o.nodes.filter((x) => x.layer === layer)) console.log(`| ${n.id} | ${esc(n.label ?? n.text)} | ${n.strand} | ${n.class} | ${n.needs ? n.needs.join(", ") || "-" : n.basis ? n.basis.map((b) => "`" + b + "`").join(", ") : "-"} |`);
  }
  console.log("\n## SUPPLY (every O-critical, S+ and R candidate)");
  console.log("| Concept | Class; fact or claim | Wildfire Explorer | What goes wrong without it | Carried today by | Channel | Form | Trigger | Must not | Owner |\n|---|---|---|---|---|---|---|---|---|---|");
  for (const n of o.nodes.filter((x) => x.supply)) { const s = n.supply; console.log(`| ${n.id} | ${n.class}; ${n.factOrClaim} | ${esc(n.wildfireExplorer)} | ${esc(n.withoutIt)} | ${esc(n.carriesToday)} | ${s.channel} | ${esc(s.form)} | ${esc(s.trigger)} | ${esc(s.not)} | ${esc(s.owner)} |`); }
  console.log("\n## OCRIT");
  console.log("| Concept | Class | Channel (proposed) | Rows on the review sheet |\n|---|---|---|---|");
  for (const r of o.outsideCriticalChannels) console.log(`| ${r.concept} | O-critical | ${r.channel} | ${r.rows.join(", ")} |`);
  console.log("\n## COUNTS\n```json\n" + JSON.stringify(o.counts, null, 1) + "\n```");
}

function printSheet(o) {
  const esc = (s) => String(s ?? "").replace(/\n/g, " ");
  for (const sec of ["W5-W", "W6-W"]) {
    console.log(`\n<!-- generated: ${sec} -->`);
    for (const p of o.proposals.filter((x) => x.section === sec)) {
      console.log(`\n#### ${p.id}\n`);
      console.log(`- **Concept:** ${p.concept}. **Channel:** ${p.channel}. **Flag:** ${p.flag}. **Status:** ${p.status}.`);
      console.log(`- **Where (trigger):** ${esc(p.where)}`);
      console.log(`- **A (draft):** ${esc(p.a)}`);
      if (p.b) console.log(`- **B:** ${esc(p.b)}`);
      console.log(`- **Source; picture and licence status:** ${esc(p.source)}`);
      if (p.contradicts.length) console.log(`- **Never offered in reply to:** ${p.contradicts.join(", ")}`);
      if (p.not && p.not !== "-") console.log(`- **Must not:** ${esc(p.not)}`);
      console.log(p.section === "W5-W" && !p.parts.length ? `- **Owner:** leave undrafted / ask for a draft` : `- **Owner:** approve A / approve B / edit / reject`);
    }
  }
  console.log(`\n<!-- generated: rejected note lines -->\n`);
  console.log("| Line considered | Citation | Why not drafted |\n|---|---|---|");
  for (const r of o.noteLinesRejected) console.log(`| "${r.line}" | \`${r.cite}\` | ${r.why} |`);
}
