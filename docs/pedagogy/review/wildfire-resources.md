# Wildfire resource cards and the "About this model" note: the owner's review sheet (plan 019, R0 for R1)

Written 2026-12-06 by plan 019 unit R0 (`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`, section
"R0"; decision OD5). **Every row is a draft. Nothing here is shown to a student, and nothing is approved, until the
owner marks it at R1** (plan 019 "R1: the owner reviews the wildfire resources"). R1 records the marks verbatim in
`docs/completion/019-R1.md`; R2 then turns the approved rows into wording rows W5-W and W6-W and a wildfire resources
table, on the pattern of flood's W5 and W6 rows (`docs/pedagogy/store/authored/scaffold-wording-flood.json`) and
`FLOOD_RESOURCES` (`docs/completion/018-P4.md`).

**How these rows were made.** As flood's were: the concept map
(`docs/analysis/wildfire/R0-concept-map.md`; machine form `tools/wildfire-data/concept-map.json`, built and checked by
`node tools/wildfire-data/build-concept-map.mjs --check`) classes every concept the module carries, finds the ones no
run of the Wildfire Explorer can supply and that a student needs (class **O-critical**), and gives each a channel. Each
card's words are cut from the module's own text, cited by file and line; each note line is read from a document
under `docs/` that describes what the model draws and reports. **The row blocks below are generated** by
`node tools/wildfire-data/build-concept-map.mjs --sheet`; to change a row, change `PROPOSALS` in that script, rebuild,
and paste. The `--check` run fails if a row id or a citation printed in the script is missing from this sheet.

**The rules every row inherits** (flood's, from plan 018 P4 and the owner's answers c3 and c4, applied here as a
proposal, not as the owner's ruling for wildfire):

- A card is a title and at most two short sentences. **Corrected by the orchestrator (2026-12-06):** R0 first wrote
  plan 018 P4's rule ("brought up by the family ... never by Hazbot"), which the owner replaced for flood: the
  interface presents resource cards in the tray opposite our column, and Hazbot ushers each in with a wordless point;
  the family presents only claim statements (plan 018 amendments "(resource cards: who presents them)", RC1, RC2: once
  per student, then it stays in the tray). R2 follows that for wildfire. A card is still never offered as a reply to a
  stance it contradicts (the row's "Never offered in reply to").
- The note is openable from the page from the start; the family may point to it. It is never used to correct a stance.
- A picture is used only if its licence is established. One picture's credit states a licence (CC BY 3.0 US, the
  fire-scar crosscut on a1p3; not checked online). Every other picture is **licence not established**, so every other
  card is text only.
- Triggers name the page ids and the simulation's logged events as `docs/research/pedagogy/12-presets.md` section 5.4
  lists them; R2 decides how each is read.

**How to answer.** Each row ends with an **Owner:** line. Keep one choice, or write an edit. For the two rows not
drafted, say whether a draft is wanted.

## Where the outside-critical concepts go

The concept map's class O-critical concepts (`counts.outsideCritical` = 17, misconception nodes excluded), each with
the channel proposed. "Card" and "note" rows are below; "approved statement" means an approved statement already
carries it; "sibling value" is flood's form for a value a family member holds.

| Concept | Class | Channel (proposed) | Rows on the review sheet |
|---|---|---|---|
| K-LP-W-C1 | O-critical | risk words | W5-W-risk-words, W5-W-smoke |
| K-LP-W-C3 | O-critical | card | W5-W-impacts |
| K-LP-W-C8 | O-critical | card | W5-W-warming, W5-W-suppression |
| ST-W-033 | O-critical | approved statement | W5-W-risk-words |
| ST-W-046 | O-critical | approved statement | W5-W-fire-natural, W5-W-how-fires-start |
| CN-W-fire-natural | O-critical | card | W5-W-fire-natural |
| CN-W-human-ignition | O-critical | card | W5-W-how-fires-start |
| CN-W-wildland-vs-wildfire | O-critical | risk words | W5-W-risk-words |
| CN-W-model-limits | O-critical | note | W6-W-title, W6-W-intro, W6-W-no-smoke, W6-W-no-damage, W6-W-from-above, W6-W-wind-steady |
| CN-W-fire-triangle | O-critical | card | W5-W-fire-triangle |
| CN-W-fire-suppression | O-critical | card | W5-W-suppression |
| CN-W-hazard-impact-risk | O-critical | risk words | W5-W-risk-words |
| CN-W-smoke-hazard | O-critical | card | W5-W-smoke, W6-W-no-smoke |
| CN-W-wildfire-impacts | O-critical | card | W5-W-impacts, W6-W-no-damage |
| CN-W-vulnerability | O-critical | sibling value | W5-W-vulnerability |
| CN-W-containment | O-critical | card | W5-W-containment |
| CN-W-climate-warming-drought | O-critical | card | W5-W-warming |


**Not proposed as cards.** Twelve concepts are classed O-enriching (outside the model, valuable, not needed to read a
run): models as tools, real-data trends, fire season, the Camp Fire case, forecasting with changing weather, why fire
runs uphill (preheating), wind-borne embers, ground and crown fires, prescribed burns, defensible space, towns growing
into wild areas, forest succession. Say if any should have a card. Nine representational concepts (the drought index,
zones, terrain, wind direction, the graph's slope, the intensity colours, vegetation properties, town markers, tool
limits) and one S+ concept (fire intensity, which needs the intensity colours) are left to the glosses of plan 019 F3
or to the page's own instructions.

## The cards (W5-W) and the note (W6-W)

<!-- generated: W5-W -->

#### W5-W-fire-triangle

- **Concept:** CN-W-fire-triangle. **Channel:** card. **Flag:** fact. **Status:** draft.
- **Where (trigger):** Offered after the first run that ends on a2p3, a2p4 or a2p5 (the module teaches the triangle on a2p2, before these pages), or on a Wonder on ST-W-007 or ST-W-038.
- **A (draft):** Title: "The Fire Triangle". Text: "A fire needs three things: heat, fuel and oxygen."
- **B:** Add a second sentence: "Fuel is anything that can burn, like dry grass, leaves and trees."
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:431 ("According to the video, what are the three components needed for a wildfire?"); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:386 ("The Fire Triangle is a simple way of understanding the interdependent ingredients needed for a fire."); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:392 ("Oxygen** is required for fires to burn"); docs/pedagogy/wildfire-model/PAGES.md:441 ("Dead grasses, leaves, or trees") Pictures: CI-a2p2-369406 (`FireTriangle.png`, credit Wikipedia Commons): **licence not established**. Without an established licence the card is text only.
- **Must not:** Which side of the triangle a setting changes (the student's warrant, LP-W-R2).
- **Owner:** approve A / approve B / edit / reject

#### W5-W-fire-natural

- **Concept:** CN-W-fire-natural. **Channel:** card. **Flag:** fact. **Status:** draft.
- **Where (trigger):** Offered on a Wonder on ST-W-046, or when ST-W-046 is posed on a5p5 and the student has not agreed with it. Never while the student's latest stance on ST-W-046 is agree.
- **A (draft):** Title: "Fire is part of nature". Text: "Wildfires have happened naturally for thousands of years. Some plants and animals need wildfires to survive."
- **B:** Second sentence instead: "Tree rings show when a tree lived through a fire."
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:147 ("wildfires have occurred naturally for thousands of years"); docs/pedagogy/wildfire-model/PAGES.md:147 ("Some even need wildfires to survive!"); docs/pedagogy/wildfire-model/PAGES.md:149 ("they can see evidence of wildfires in the past"); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:233 ("naturally occurring fires can benefit native vegetation, animals and ecosystems") Pictures: CI-a1p3-369378 (`Fire_scars_in_Pinus_ponderosa_crosscut.jpg`, credit By Chris Schnepf, University of Idaho - This image is Image Number 1171013 at Forestry Images, a source for forest health, natural resources and silviculture images operated by The Bugwood Network at the University of Georgia and the USDA Forest Service., CC BY 3.0 us.  https://commons.wikimedia.org/w/index.php?curid=2686208): **licence stated by the source credit (CC BY 3.0 us); not checked (offline)**.
- **Never offered in reply to:** agree ST-W-046
- **Must not:** Say that a fire is good or bad for a given place.
- **Owner:** approve A / approve B / edit / reject

#### W5-W-how-fires-start

- **Concept:** CN-W-human-ignition. **Channel:** card. **Flag:** fact. **Status:** draft.
- **Where (trigger):** As W5-W-fire-natural (ST-W-046), offered with it or alone.
- **A (draft):** Title: "How wildfires start". Text: "Lightning can start a wildfire. But about 85% of wildfires are started by people."
- **B:** Second sentence: "But about 85% of wildfires are started by people, by accident or on purpose."
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:279 ("Wildfires can start naturally by lightning. However, about 85% of wildfires are started by people either accidentally or on purpose")
- **Never offered in reply to:** agree ST-W-046
- **Must not:** Blame any group of people.
- **Owner:** approve A / approve B / edit / reject

#### W5-W-suppression

- **Concept:** CN-W-fire-suppression. **Channel:** card. **Flag:** fact. **Status:** draft.
- **Where (trigger):** Offered the first time a zone is set to Forest with Suppression (a3p3, a3p5), or on a Wonder on ST-W-021 or ST-W-022.
- **A (draft):** Title: "Putting out every fire". Text: "In the early 1900s, the U.S. Forest Service decided to put out every wildfire as quickly as possible. This is called fire suppression."
- **B:** Add: "After many years, fallen trees and other plants piled up on the forest floor." (For the owner: this sentence bears against an agree on ST-W-022; with it the card must be withheld while that stance stands.)
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:217 ("In the early 1900s, the United States government created the Forest Service. They decided it was best to put out fires right away rather than letting them burn."); docs/pedagogy/wildfire-model/PAGES.md:1092 ("the U.S. Forest Service started the practice of fire suppression"); docs/pedagogy/wildfire-model/PAGES.md:1094 ("After many years, fallen trees and other plants can be found on the forest floor.") Pictures: CI-a1p4-369383 (`Wallace_Idaho_1910_fire.jpg`, credit National Photo Company - U.S. Library of Congress http://hdl.loc.gov/loc.pnp/cph.3c00916): **licence not established**; CI-a3p3-369441 (`2typesofforest.png`, credit Freepik (https://www.freepik.com/) and Ruth Ann Grissom (https://ui.charlotte.edu/)): **licence not established**. Without an established licence the card is text only.
- **Never offered in reply to:** agree ST-W-022 (B only)
- **Must not:** Say that a suppressed forest burns more or faster (ST-W-021 is testable).
- **Owner:** approve A / approve B / edit / reject

#### W5-W-risk-words

- **Concept:** CN-W-hazard-impact-risk. **Channel:** risk words. **Flag:** definition. **Status:** draft.
- **Where (trigger):** Offered after the first run that ends on a4p1 (Estimating risk), or on a stance on ST-W-033.
- **A (draft):** Title: "Hazard, impact, risk". Text: "A hazard is anything that can harm people or the environment. Risk is how likely a hazard is to cause an impact, such as homes burning."
- **B:** Flood's d1 form: three cards, one per word (hazard: "anything that can harm people or the environment; for wildfires, fire and smoke"; impact: "what a hazard does, such as homes burning"; risk: "how likely a hazard is to cause an impact"). Or add the wildland-fire line: "A wildfire becomes a hazard when it comes near people."
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/TEACHER-EDITION.md:250 ("A hazard is anything that has the potential to harm people or the environment."); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:252 ("An impact is an outcome of a hazard."); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:254 ("Risk is the likelihood of a hazard to cause a specific impact."); docs/pedagogy/wildfire-model/PAGES.md:1546 ("Risk describes how likely it is that these harmful impacts will happen."); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:231 ("becomes a natural hazard when it occurs near people")
- **Must not:** Say how likelihood and harm combine into a town's risk (ST-W-033's claim).
- **Owner:** approve A / approve B / edit / reject

#### W5-W-smoke

- **Concept:** CN-W-smoke-hazard. **Channel:** card. **Flag:** fact. **Status:** draft.
- **Where (trigger):** Offered after W5-W-risk-words has been offered, at the next run end on a risk page (a4p1, a4p4, a4p6, a5p5). The note's W6-W-no-smoke line is its partner.
- **A (draft):** Title: "Smoke". Text: "Wildfire smoke is a mix of gases and tiny particles. It can travel far from the fire and make it hard for people to breathe."
- **B:** First sentence only.
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:1769 ("Wildfire brings two immediate hazards: fire and smoke."); docs/pedagogy/wildfire-model/PAGES.md:1773 ("Wildfire smoke is a mixture of gases and fine particles from burning materials."); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1323 ("smoke can travel much farther than flames"); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:286 ("smoke can travel very far and cause health problems") Pictures: CI-a4p3-369485 (`WildfireSmoke.png`, credit NOAA (National Oceanic and Atmospheric Administration)): **licence not established**. Without an established licence the card is text only.
- **Must not:** Name who is most at risk (CN-W-vulnerability is a value, not drafted).
- **Owner:** approve A / approve B / edit / reject

#### W5-W-impacts

- **Concept:** CN-W-wildfire-impacts. **Channel:** card. **Flag:** fact. **Status:** draft.
- **Where (trigger):** Offered after the first run whose outcome has a town burned (a4p1, a4p4, a4p6, a5p5), or on a stance on ST-W-033.
- **A (draft):** Title: "What wildfires can do". Text: "Wildfires can burn houses, roads, bridges and whole forests. In 2018, wildfires destroyed more than 25,000 buildings in the U.S."
- **B:** First sentence only.
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:1771 ("Trees, houses, telephone poles, shopping centers, and bridges can all be consumed by fire."); docs/pedagogy/wildfire-model/PAGES.md:1771 ("In 2018, more than 25,000 buildings throughout the U.S. were destroyed due to wildfires."); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:1767 ("Fire and smoke hazards cause negative impacts to communities") Pictures: CI-a4p3-369484 (`Witch_Creek_Fire_at_night.jpg`, credit Wikipedia Commons https://commons.wikimedia.org/wiki/File:Witch_Creek_Fire_at_night.jpg): **licence not established**; CI-a1p4-369383 (`Wallace_Idaho_1910_fire.jpg`, credit National Photo Company - U.S. Library of Congress http://hdl.loc.gov/loc.pnp/cph.3c00916): **licence not established**. Without an established licence the card is text only.
- **Must not:** Rank the towns.
- **Owner:** approve A / approve B / edit / reject

#### W5-W-containment

- **Concept:** CN-W-containment. **Channel:** card. **Flag:** fact. **Status:** draft.
- **Where (trigger):** Offered the first time a Fireline or a Helitack is used (events FireLineAdded, Helitack) on a4p4, a4p6 or a5p5.
- **A (draft):** Title: "Fighting a wildfire". Text: "Firefighters clear strips of land, called firelines, so the fire has nothing to burn. Helitacks are helicopters or planes that drop water on the flames."
- **B:** Add: "Both take time and cost a lot of money."
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:1829 ("firefighters work to contain the fire"); docs/pedagogy/wildfire-model/PAGES.md:1833 ("Helitacks: Helicopters or airplanes that fly above fires and drop water to reduce the flames."); docs/pedagogy/wildfire-model/PAGES.md:1835 ("Firelines: Strips of land that have firefighters clear of vegetation in order to stop fire spread."); docs/pedagogy/wildfire-model/PAGES.md:1983 ("they take time and cost a lot of money"); docs/research/pedagogy/12-presets.md:647 ("`FireLineAdded`") Pictures: CI-a4p4-369492 (`firefighting3.png`, credit National Geographic): **licence not established**. Without an established licence the card is text only.
- **Must not:** Say whether a fireline always holds (ST-W-037) or whether the tools work in severe drought (ST-W-045).
- **Owner:** approve A / approve B / edit / reject

#### W5-W-warming

- **Concept:** CN-W-climate-warming-drought. **Channel:** card. **Flag:** claim (for the owner: fact or claim). **Status:** draft.
- **Where (trigger):** Offered the first time a zone is set to Severe Drought (a5p5), or on a stance on ST-W-044.
- **A (draft):** Title: "Hotter and drier". Text: "Scientists have found that temperatures have been rising over the past few decades. Record heat waves often come with extreme drought."
- **B:** Do not build this card (leave the climate link to the family as a claim), as flood's W5-warming B.
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:2089 ("They have found that temperatures have been rising over the past few decades."); docs/pedagogy/wildfire-model/PAGES.md:2093 ("Record-breaking heat waves are often accompanied by extreme drought.") Pictures: CI-a5p1-369502 (`2021SummerPackage_Map_en_notitle_lg.png`, credit https://medialibrary.climatecentral.org/resources/2021-summer-package): **licence not established**; CI-a5p1-369503 (`usdroughtmonitor-weekly-ndmc--1000x704--2021-06-15.png`, credit climate.gov https://www.climate.gov/news-features/event-tracker/record-breaking-june-2021-heatwave-impacts-us-west): **licence not established**; CI-a5p2-369513 (`FutureVeryLargeFires_620.png`, credit https://www.climate.gov/news-features/featured-images/risk-very-large-fires-could-increase-sixfold-mid-century-us): **licence not established**. Without an established licence the card is text only.
- **Must not:** Attach it to a single run as proof.
- **Owner:** approve A / approve B / edit / reject

#### W5-W-vulnerability

- **Concept:** CN-W-vulnerability. **Channel:** sibling value. **Flag:** value. **Status:** draft.
- **Where (trigger):** —
- **A (draft):** **Not drafted.** A value a family member would hold, not a fact (flood W13-vulnerability's form); new words for a sign are the owner's.
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/TEACHER-EDITION.md:217 ("there are groups of people that are more at risk when wildfires grow close to a city"); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:262 ("Both preparing for wildfires (buying supplies and staying put) and evacuating")
- **Owner:** leave undrafted / ask for a draft

#### W5-W-uphill-why

- **Concept:** CN-W-preheating. **Channel:** none (not drafted). **Flag:** claim. **Status:** draft.
- **Where (trigger):** —
- **A (draft):** **Not drafted.** The owner dropped ST-W-048, which held this mechanism (decision 'drop', 2026-12-03, docs/pedagogy/store/approved-statements.json); a card would put it back by another route. The a2p6 matchstick video's licence is not established.
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:750 ("How does the experiment help you think about why fire spreads differently uphill compared to downhill?"); docs/pedagogy/review/gaps-wildfire.md:214 ("ST-W-048, which closed it, was withdrawn the same day") Pictures: CI-a2p6-369424 (`Matchstick-slope.mp4`, credit Fire Research Management and Exchange System (FRAMES.gov)): **licence not established**.
- **Owner:** leave undrafted / ask for a draft

<!-- generated: W6-W -->

#### W6-W-title

- **Concept:** CN-W-model-limits. **Channel:** note. **Flag:** label. **Status:** draft.
- **Where (trigger):** The note's title and the link that opens it (page column).
- **A (draft):** "About this model"
- **B:** "What this model leaves out"
- **Source; picture and licence status:** docs/pedagogy/store/authored/scaffold-wording-flood.json:876 ("W6-title") (Flood's W6-title (draft) reused so the two notes match; the citation is the flood row.)
- **Owner:** approve A / approve B / edit / reject

#### W6-W-intro

- **Concept:** CN-W-model-limits. **Channel:** note. **Flag:** fact. **Status:** draft.
- **Where (trigger):** First line of the note.
- **A (draft):** "This model shows how a fire spreads across the land. Some things are left out:"
- **B:** "Some things this model does not show:"
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:499 ("The Wildfire Explorer is a model that allows you to simulate wildfires"); docs/research/pedagogy/3-publications.md:605 ("Map view of burned area; acres-burned-over-time graph per zone; intensity colour; elapsed time.")
- **Owner:** approve A / approve B / edit / reject

#### W6-W-no-smoke

- **Concept:** CN-W-smoke-hazard. **Channel:** note. **Flag:** fact (read from docs; not checked in the simulation's code, which is not in this repository). **Status:** draft.
- **Where (trigger):** A line of the note.
- **A (draft):** "It does not show smoke."
- **B:** "Smoke is a wildfire hazard too, but this model does not show it."
- **Source; picture and licence status:** docs/pedagogy/review/reveal-wildfire.md:43 ("on which zones, sparks, burning and burned cells, fire lines and towns are drawn"); docs/research/pedagogy/3-publications.md:605 ("Outputs students read"); docs/pedagogy/wildfire-model/TEACHER-EDITION.md:250 ("The two hazards of wildfires are smoke and fire.")
- **Owner:** approve A / approve B / edit / reject

#### W6-W-no-damage

- **Concept:** CN-W-wildfire-impacts. **Channel:** note. **Flag:** fact (read from docs). **Status:** draft.
- **Where (trigger):** A line of the note.
- **A (draft):** "A town here is a marker. The model does not show damage to homes or people."
- **B:** "It shows where the fire burns, not the damage."
- **Source; picture and licence status:** docs/research/pedagogy/12-presets.md:641 ("`burned` is true when the cell under the town is burning or burnt"); docs/research/pedagogy/12-presets.md:643 ("Not in the outcome")
- **Owner:** approve A / approve B / edit / reject

#### W6-W-from-above

- **Concept:** CN-W-ground-crown-fire. **Channel:** note. **Flag:** fact (the module's own words). **Status:** draft.
- **Where (trigger):** A line of the note.
- **A (draft):** "It shows the land from above. It does not show what happens on the forest floor."
- **B:** (omit the line)
- **Source; picture and licence status:** docs/pedagogy/wildfire-model/PAGES.md:1394 ("With the Wildfire Explorer, you see a top down view of how wildfires spread"); docs/pedagogy/wildfire-model/PAGES.md:1394 ("You might be wondering what is happening closer to the forest floor!")
- **Owner:** approve A / approve B / edit / reject

#### W6-W-wind-steady

- **Concept:** CN-W-forecast-weather. **Channel:** note. **Flag:** fact (read from docs; the code has a mid-run wind change, off on every curriculum page). **Status:** draft.
- **Where (trigger):** A line of the note.
- **A (draft):** "The wind here stays the same for the whole run. Real winds can change."
- **B:** First sentence only.
- **Source; picture and licence status:** docs/research/pedagogy/12-presets.md:597 ("Off on all eleven rungs"); docs/pedagogy/wildfire-model/PAGES.md:1739 ("At first, winds were blowing to the east at 20 miles per hour.")
- **Owner:** approve A / approve B / edit / reject


## Note lines considered and not drafted

Read from `docs/research/pedagogy/12-presets.md`, each true of the model as that document reads the code, and each
left out because it would answer a claim the student is meant to test, or because no document states it.

<!-- generated: rejected note lines -->

| Line considered | Citation | Why not drafted |
|---|---|---|
| "A fireline here stops a fire unless the fire is very intense." | `docs/research/pedagogy/12-presets.md:619` | It states the model's rule for ST-W-037 and ST-W-050 (approved, testable): the note would answer a claim the student should test. |
| "A slow, low-intensity fire here may stop by itself after a few days." | `docs/research/pedagogy/12-presets.md:595` | It answers ST-W-031 and ST-W-035 (why the same setup gives a different fire) before the student tests them. |
| "Some grey patches cannot burn; which ones is chosen by chance." | `docs/research/pedagogy/12-presets.md:594` | As above (ST-W-031), and it bears on ST-W-018; the grey patches are not named on screen in the docs read. |
| "Burned land does not grow back during a run." | `docs/research/pedagogy/12-presets.md:595` | No doc states it outright (inferred from a run lasting a few model days); it also bears on ST-W-029. |
