# Wildfire glosses: review sheet (plan 019, unit F3), generated 2026-12-07

**Generated** by `node scripts/pedagogy-glosses.mjs` from `docs/pedagogy/store/authored/glosses-wildfire.json` and the rows W4-W-* of
`docs/pedagogy/store/authored/scaffold-wording-wildfire.json` (its `glosses`). Do not edit by hand: the owner's marks are entered in those files and the sheet is
generated again.

**Status:** APPROVED; reviewed by the owner: yes. Every row is **approved**: with `glosses=1` its words show on a
wildfire page without `drafts=1`, unmarked.

**The owner's review** (2026-12-07, the owner): Answered on the G2 review page (https://claude.ai/artifact/R6jx6t2WvrJkt17AMpjDRQ), item 2 of the owner's G2 answers, recorded verbatim in docs/completion/019-G2-review.md, section "Owner's answers (2026-12-07, verbatim, pasted from the G2 review page ...)", with what each letter means. Entered by unit M1 (docs/completion/019-M1.md). The owner's answer, verbatim: 2. Wildfire glosses (seven draft lines): drought=A, vegetation=A, terrain=A, wind-speed=A, wind-direction=B, spark=B (changed), graph=B (changed) Applied: Every gloss row (W4-W-*, docs/pedagogy/store/authored/scaffold-wording-wildfire.json, `glosses`) is approved with the chosen cell's words exactly: A for drought, vegetation, terrain and wind-speed; B for wind-direction ("Rotate the arrow in the compass to set the wind direction."), spark ("Each spark you place starts a fire there.") and graph ("The graph shows the acres burned in each zone as the hours go by."). Spark and graph differ from the best guess (A). Which event, anchor and row each gloss uses is unchanged. With glosses=1 (already in wildfire's defaults profile) the glosses now show without drafts=1, unmarked.

**What a gloss is** (plan 018 P3, `apps/activity/src/features/glosses.ts`): a small caption beside one control or display,
shown the first time in a page visit that the student uses it, never again in that visit, never over a control, and
never Hazbot speaking. It ends at the student's next act of another kind, or when its control is gone.

**How to answer.** On each `- **Owner:**` line write one of: **A**, **B**, **edit:** followed by the exact words,
**drop** (no gloss there), or a question. A line left blank stays draft.

---

## drought

- **When:** the student's first ZoneUpdated with a `moisture` key in a page visit (affordance `drought` of the approved affordance table).
- **Where:** beside anchor `terrain-panel-container`.
- **Why this event and anchor:** The drought slider logs ZoneUpdated {zone, moisture} when released (upstream terrain-panel DroughtSelector onChangeCommitted); the panel is open then, so its anchor is on screen. The slider has no anchor of its own (WILDFIRE_ANCHORS), so the box stands beside the panel that holds it.
- **Row** `W4-W-drought` (approved). Beside Setup's panel (anchor terrain-panel-container; the slider itself has no anchor), the first time in a page visit the student moves a zone's drought slider (ZoneUpdated with a `moisture` key, logged when the slider is released). Pages a2p3, a2p4, a2p5.
  - **A:** "Drought is a long period of unusually dry weather."
  - **B:** "In a drought, grass, shrubs and trees dry out."
  - **C:** drop (no gloss here).
  - **Source:** docs/pedagogy/wildfire-model/PAGES.md:485 ("A drought is a long period of unusually dry weather caused by warm temperatures, a lack of rain, or both."); docs/pedagogy/wildfire-model/PAGES.md:487 ("Vegetation like grass, shrubs, and trees can lose moisture when drought lasts a long time.")
  - **Flag:** fact
- **Best guess:** A: the module's own definition (a2p3's text), short enough for a caption.
- **Owner:** A (2026-12-07): "Drought is a long period of unusually dry weather."

---

## vegetation

- **When:** the student's first ZoneUpdated with a `vegetation` key in a page visit (affordance `vegetation` of the approved affordance table).
- **Where:** beside anchor `terrain-panel-container`.
- **Why this event and anchor:** The vegetation slider logs ZoneUpdated {zone, vegetation} when released; a terrain change that forces a vegetation logs both keys, and brings this gloss and the terrain one at once (one box).
- **Row** `W4-W-vegetation` (approved). Beside Setup's panel (anchor terrain-panel-container; the slider itself has no anchor), the first time in a page visit the student moves a zone's vegetation slider (ZoneUpdated with a `vegetation` key).
  - **A:** "Vegetation means the plants that grow in a place, such as grass, shrubs and trees."
  - **B:** "Vegetation is the fuel a wildfire burns."
  - **C:** drop (no gloss here).
  - **Source:** docs/pedagogy/wildfire-model/PAGES.md:487 ("Vegetation like grass, shrubs, and trees"); docs/pedagogy/wildfire-model/PAGES.md:1002 ("three common types of vegetation: grass, shrubs, and forests"); B: the approved card W5-W-fire-triangle ("Fuel is anything that can burn, like dry grass, leaves and trees.").
  - **Flag:** fact
- **Best guess:** A: names the three kinds the student sees on the slider; B's "fuel" is taught on the cards (W5-W-fire-triangle), not here.
- **Owner:** A (2026-12-07): "Vegetation means the plants that grow in a place, such as grass, shrubs and trees."

---

## terrain

- **When:** the student's first ZoneUpdated with a `terrain` key in a page visit (affordance `terrain` of the approved affordance table).
- **Where:** beside anchor `terrain-panel-container`.
- **Why this event and anchor:** The terrain choice logs ZoneUpdated {zone, terrain[, vegetation]}. Only pages whose Setup offers terrain (affordance pages a2p3, a2p4 among the curriculum's).
- **Row** `W4-W-terrain` (approved). Beside Setup's panel (anchor terrain-panel-container; the slider itself has no anchor), the first time in a page visit the student picks a zone's terrain (ZoneUpdated with a `terrain` key). Only pages whose Setup offers terrain (a2p3, a2p4 among the curriculum's pages).
  - **A:** "Terrain is the shape of the land: plains, hills or mountains."
  - **B:** "Terrain is how flat or steep the land is."
  - **C:** drop (no gloss here).
  - **Source:** docs/pedagogy/wildfire-model/PAGES.md:512 ("Adjust the terrain type"); the three choices as Setup's radio buttons label them on a2p3: "Plains", "Hills", "Mountains" (seen in docs/completion/019-F3-shots/drought.png; the logged value for the middle one is "Foothills", the simulation's terrainLabels).
  - **Flag:** fact; the panel says "Hills" where the log and the zone labels say "Foothills"
- **Best guess:** A: the three names are Setup's own radio labels on a2p3 (Plains, Hills, Mountains).
- **Owner:** A (2026-12-07): "Terrain is the shape of the land: plains, hills or mountains."

---

## wind-speed

- **When:** the student's first WindUpdated with a `speed` key in a page visit (affordance `wind-speed` of the approved affordance table).
- **Where:** beside anchor `terrain-wind`.
- **Why this event and anchor:** The wind speed slider logs WindUpdated {speed} when released, on Setup's wind step (anchor terrain-wind).
- **Row** `W4-W-wind-speed` (approved). Beside Setup's wind step (anchor terrain-wind), the first time in a page visit the student releases the wind speed slider (WindUpdated with a `speed` key).
  - **A:** "Wind speed is how fast the wind blows, in miles per hour (mph)."
  - **B:** "Wind speed: how fast the wind is blowing."
  - **C:** drop (no gloss here).
  - **Source:** docs/pedagogy/wildfire-model/PAGES.md:582 ("Use the slider to change the wind speed."); docs/pedagogy/wildfire-model/PAGES.md:618 ("set the wind speed to 20 mph"); the wind label of the simulation's own labels (wildfire-model at the pin, apps/activity/public/sim/wildfire-model/assets/index.*.js) reads "<n> MPH from the <direction>".
  - **Flag:** fact
- **Best guess:** A: the unit (mph) is the one the page and the simulation use.
- **Owner:** A (2026-12-07): "Wind speed is how fast the wind blows, in miles per hour (mph)."

---

## wind-direction

- **When:** the student's first WindUpdated with a `angle` key in a page visit (affordance `wind-direction` of the approved affordance table).
- **Where:** beside anchor `terrain-wind`.
- **Why this event and anchor:** The compass logs WindUpdated {angle, direction} when let go, on Setup's wind step (anchor terrain-wind).
- **Row** `W4-W-wind-direction` (approved). Beside Setup's wind step (anchor terrain-wind), the first time in a page visit the student lets go of the compass arrow (WindUpdated with an `angle` key).
  - **A:** "The compass shows the direction the wind blows from."
  - **B:** "Rotate the arrow in the compass to set the wind direction."
  - **C:** drop (no gloss here).
  - **Source:** A: the wind label of the simulation's own labels (wildfire-model at the pin, apps/activity/public/sim/wildfire-model/assets/index.*.js) reads "<n> MPH from the <direction>" (the compass names where the wind comes FROM). B: docs/pedagogy/wildfire-model/PAGES.md:584, verbatim.
  - **Flag:** fact; **decision**: whether to name "from" at all (the module asks about it on a2p4, docs/pedagogy/wildfire-model/PAGES.md:638-644, so the gloss could give away that answer); B gives nothing away
- **Best guess:** B: a2p4 asks which way fire spreads relative to where the wind blows from (PAGES.md:638-644); A's "from" is the simulation's own label but leans on that question. B only says what the arrow does.
- **Owner:** B (2026-12-07): "Rotate the arrow in the compass to set the wind direction."

---

## spark

- **When:** the student's first SparkPlaced in a page visit (affordance `spark-position` of the approved affordance table).
- **Where:** beside anchor `spark-button`.
- **Why this event and anchor:** SparkPlaced is the student placing a spark (SparkButtonClicked only arms the tool). The box stands beside the Spark button, not the spark: a placed spark has no anchor (it is a region).
- **Row** `W4-W-spark` (approved). Beside the Spark button (anchor spark-button), the first time in a page visit the student places a spark on the map (SparkPlaced).
  - **A:** "A spark is where a fire starts."
  - **B:** "Each spark you place starts a fire there."
  - **C:** drop (no gloss here).
  - **Source:** docs/pedagogy/wildfire-model/PAGES.md:279 ("Faulty electrical wires, campfires, and cigarettes often provide the spark that starts a wildfire"); docs/pedagogy/wildfire-model/PAGES.md:515 ("Place one Spark in each zone.").
  - **Flag:** fact
- **Best guess:** A: shortest; B is equally good.
- **Owner:** B (changed) (2026-12-07): "Each spark you place starts a fire there."

---

## graph

- **When:** the student's first ChartTabShown in a page visit (affordance `graph` of the approved affordance table).
- **Where:** beside anchor `right-panel`.
- **Why this event and anchor:** ChartTabShown is logged at every showing of the graph; only the student's (actor student) brings a gloss, as every gloss. The box stands beside the open graph panel (anchor right-panel).
- **Row** `W4-W-graph` (approved). Beside the graph panel (anchor right-panel), the first time in a page visit the student opens the Graph tab (ChartTabShown, actor student; a graph Hazbot opens does not count).
  - **A:** "The graph shows the number of acres burned in each zone."
  - **B:** "The graph shows the acres burned in each zone as the hours go by."
  - **C:** drop (no gloss here).
  - **Source:** docs/pedagogy/wildfire-model/PAGES.md:608 ("It shows you the number of acres burned in each zone."); B: the graph's own title and axes in the simulation's own labels (wildfire-model at the pin, apps/activity/public/sim/wildfire-model/assets/index.*.js): "Acres Burned vs. Time", "Time (hours)", "Acres Burned (thousands)".
  - **Flag:** fact; B: the axis reads thousands of acres, which neither draft says
- **Best guess:** A: a2p4's own words. B adds the time axis; the axis reads thousands of acres, which neither says.
- **Owner:** B (changed) (2026-12-07): "The graph shows the acres burned in each zone as the hours go by."

---

## Not built (for the record; nothing to answer unless you want one)

| What | Why not |
|---|---|
| Fire line and helitack (affordances fireline-button, helitack-button) | Both tools are switched off on all three curriculum pages (packages/contracts/src/sims/wildfire-page-table.ts: tools { fireLine: false, helitack: false } for a2p3, a2p4, a2p5; the PAGES.md embeds say fireLineAvailable=false, helitackAvailable=false), so no gloss could fall due there. |
| The vegetation key (anchor vegetation-key-switch) | The simulation at the pin logs no event for showing the key (its bundle's log calls; affordances-wildfire.json lists no use for it), so a first use cannot be read. |
| The map, the burn index, the town markers | Not observable: the approved affordance table gives each `use.kind` not-observable (no event). |
| Moment-timed glosses (OD9's seen-enough moment) | Not drafted here: wildfire's facts are not on adapter.facts (plan 019 F2, amended 2026-12-07), and every gloss above is brought by a logged student-event, so none needs them. |
