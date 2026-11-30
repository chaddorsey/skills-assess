# Connected Bio, "Deer Mouse Fur Color": curriculum inventory

Written 2026-11-30. Source: Concord Consortium and connectedbio.org public pages and public authoring JSON,
fetched anonymously and read-only on 2026-11-30. **This note does not govern**; it is an inventory for the team
attaching an animated companion to the ConnectedBio Multi-Level Simulation (repo `concord-consortium/connected-bio-spaces`,
local clone `upstream/connected-bio-spaces` at `236cd95`, v2.1.0). Every fact is tied to a saved input in
`docs/sims/connected-bio-spaces/inputs/` ("seq573" below means `inputs/concord-sequence-573.json`) or to a named
URL in section 6.

## 0. What the module is, and how it was found

| Fact | Value | Source |
|---|---|---|
| Chain of links | `connectedbio.org` says the "15 lessons, 'Deer Mouse Fur Color: From the Field to the Beach'" are at `http://learn.concord.org/connectedbio`, which lists two modules, "Deer Mouse Fur Color" at `/cbio-deer-mouse` and "Evolution in Garden Peas" at `/cbio-peas`. Only the deer-mouse module was inventoried. | `inputs/connectedbio-org-home.html`; the `/connectedbio` page (fetched, not saved: it is a link list) |
| Module page | `https://learn.concord.org/cbio-deer-mouse` ("Unit", 9-12, "25 days") | `inputs/learn-cbio-deer-mouse-page-2026-11-30.html` |
| Sequence id | **573**, "Deer Mouse Fur Color: From the Field to the Beach", project key `connectedbio` | seq573; the page's "Run Teacher Edition" link is `https://activity-player.concord.org/?sequence=https%3A%2F%2Fauthoring.concord.org%2Fapi%2Fv1%2Fsequences%2F573.json&domain=https%3A%2F%2Flearn.concord.org&domain_uid=30&mode=teacher-edition&show_index=true&logging=true` |
| Activity ids | **10920 to 10934**, consecutive: 10920 L1.1, 10921 L1.2, 10922 U1 Summary, 10923 L2.1, 10924 L2.2, 10925 U2 Summary, 10926 L3.1, 10927 L3.2, 10928 U3 Summary, 10929 L4.1, 10930 L4.2, 10931 U4 Summary, 10932 L5.1, 10933 L5.2, 10934 U5 Summary (15 activities, 74 pages) | seq573 |
| Touch-device variant | Portal resource 1706 "...(Touch Device)", `external_url` `https://activity-player.concord.org/?sequence=https%3A%2F%2Fauthoring.concord.org%2Fapi%2Fv1%2Fsequences%2F576.json`. Sequence **576**, activity ids 10986 to 11000, 72 pages (A1 has 6 pages, not 8). | `inputs/learn-eresources-1706-touch-page-2026-11-30.html`, `inputs/concord-sequence-576-touch.json` |
| Student-assignable resource for the main (non-touch) sequence | **Not identified.** The module page loads its lesson list by JavaScript from portal collections 106 to 109 (`PortalPages.renderMaterialsCollection(106, ...)`), which were not fetched. The module's Teacher Edition links use sequence 573, so 573 is taken as the main sequence. The touch page's "Teacher Edition (Touch Device)" link also points at sequence 573 with `sequenceActivity=0`, which looks like a slip on that page. | module page HTML |

The module page also embeds the simulation directly: a "Simulation" tab holds an iframe whose URL is
byte-identical to the short link `http://short.concord.org/lm0` (compared on 2026-11-30; see section 1c). So a
student or teacher can use the simulation outside any lesson.

## 1. Activities and pages

"CBS sim" = embeds `connected-bio-spaces.concord.org`. Other simulations (SageModeler, CODAP, the Lab protein
synthesis model) are named in the last column; they are not the target simulation. Titles are from seq573.
**Count: 21 of 74 pages embed the ConnectedBio simulation, 22 embeds** (A11P1 embeds it twice). The touch
variant (seq576) has the same 21 CBS pages; among its simulation embeds only those on A11P2 and A14P2 differ in
URL from seq573 (compared as raw strings, not decoded). Page A14P4 ("Extension") is marked `is_hidden: true`
in seq573.

| Page | Title | CBS sim | Other embeds |
|---|---|---|---|
| **A1** | **Lesson 1.1: Natural History** (activity id 10920, 8 pages, 90 min) | | |
| A1P1 | Introduction | no | YouTube x2 |
| A1P2 | Deer mice fur color | no |  |
| A1P3 | Explore the data | no |  |
| A1P4 | Introduction to CODAP | no | CODAP |
| A1P5 | Analyze the data (Part 1) | no | CODAP |
| A1P6 | Analyze the data (Part 2) | no |  |
| A1P7 | Next steps | no |  |
| A1P8 | Completion status | no |  |
| **A2** | **Lesson 1.2: Ecology** (activity id 10921, 6 pages, 60 min) | | |
| A2P1 | Fields and beaches | **yes** |  |
| A2P2 | Collecting data | **yes** |  |
| A2P3 | What happens when there are no predators? | **yes** |  |
| A2P4 | Creating a model | no | SageModeler |
| A2P5 | Next steps | no |  |
| A2P6 | Completion status | no |  |
| **A3** | **Unit 1: Summary** (activity id 10922, 2 pages, 10 min) | | |
| A3P1 | Summary | no |  |
| A3P2 | Completion status | no |  |
| **A4** | **Lesson 2.1: Cell Biology of Field Mouse Fur Color** (activity id 10923, 8 pages, 60 min) | | |
| A4P1 | Introduction | no |  |
| A4P2 | Cell biology of fur color | no |  |
| A4P3 | Melanocytes: A specialized hair cell | **yes** |  |
| A4P4 | Investigate dark brown fur color | **yes** |  |
| A4P5 | Diving deeper | **yes** |  |
| A4P6 | Fur color production | no |  |
| A4P7 | Modeling | no | SageModeler |
| A4P8 | Completion status | no |  |
| **A5** | **Lesson 2.2: Cell Biology of Beach Mouse Fur Color** (activity id 10924, 6 pages, 120 min) | | |
| A5P1 | Investigate light brown fur color | **yes** |  |
| A5P2 | Light brown fur color prediction | no |  |
| A5P3 | Test your predictions | **yes** | SageModeler |
| A5P4 | Comparing light and dark cells | **yes** |  |
| A5P5 | Putting it all together | no | SageModeler |
| A5P6 | Completion status | no |  |
| **A6** | **Unit 2: Summary** (activity id 10925, 2 pages, 10 min) | | |
| A6P1 | Summary | no |  |
| A6P2 | Completion status | no |  |
| **A7** | **Lesson 3.1: Protein Synthesis - Hands-on** (activity id 10926, 5 pages, 30 min) | | |
| A7P1 | Introduction | no |  |
| A7P2 | Protein synthesis | no |  |
| A7P3 | Modeling protein synthesis | no | SageModeler |
| A7P4 | Tying it together | no |  |
| A7P5 | Completion status | no |  |
| **A8** | **Lesson 3.2: Proteins - Structure and Function** (activity id 10927, 7 pages, 45 min) | | |
| A8P1 | Introduction | **yes** |  |
| A8P2 | What makes the receptor proteins different? | no | Lab protein-synthesis model |
| A8P3 | How does this difference influence receptor protein function? | **yes** |  |
| A8P4 | Comparing simulations | no |  |
| A8P5 | Connecting the biology from a mouse’s DNA to its fur | no |  |
| A8P6 | Revising your model | no | SageModeler |
| A8P7 | Completion status | no |  |
| **A9** | **Unit 3: Summary** (activity id 10928, 2 pages, 10 min) | | |
| A9P1 | Summary | no |  |
| A9P2 | Completion status | no |  |
| **A10** | **Lesson 4.1: Fur Color Genes and Alleles** (activity id 10929, 7 pages, 60 min) | | |
| A10P1 | Introduction | no |  |
| A10P2 | Make a prediction | no |  |
| A10P3 | The medium brown mouse | **yes** |  |
| A10P4 | Into the nucleus | **yes** |  |
| A10P5 | Chromosomes and alleles | **yes** |  |
| A10P6 | Medium brown fur model | no | SageModeler |
| A10P7 | Completion status | no |  |
| **A11** | **Lesson 4.2: Inheritance and Breeding** (activity id 10930, 7 pages, 60 min) | | |
| A11P1 | Fur color of offspring | **yes (2 embeds)** |  |
| A11P2 | Breeding mice | **yes** |  |
| A11P3 | Typical offspring | **yes** |  |
| A11P4 | Your questions | **yes** |  |
| A11P5 | Explore your questions | **yes** |  |
| A11P6 | Overarching questions | **yes** |  |
| A11P7 | Completion status | no |  |
| **A12** | **Unit 4: Summary** (activity id 10931, 2 pages, 10 min) | | |
| A12P1 | Summary | no |  |
| A12P2 | Completion status | no |  |
| **A13** | **Lesson 5.1: Population Genetics** (activity id 10932, 5 pages, 90 min) | | |
| A13P1 | Introduction | no |  |
| A13P2 | Frequency of alleles in a population | no |  |
| A13P3 | Exploring how and why relative frequencies of alleles change in a population over time | **yes** |  |
| A13P4 | Summary table | no |  |
| A13P5 | Completion status | no |  |
| **A14** | **Lesson 5.2: Wrap-up of Mouse Fur Color** (activity id 10933, 5 pages, 45 min) | | |
| A14P1 | Introduction | no |  |
| A14P2 | Develop a Model | no | SageModeler, empty URL |
| A14P3 | Tying it all together | no |  |
| A14P4 | Extension | no |  |
| A14P5 | Completion Status | no |  |
| **A15** | **Unit 5:  Summary** (activity id 10934, 2 pages, 10 min) | | |
| A15P1 | Summary | no |  |
| A15P2 | Completion status | no |  |

Other embeds, counted from seq573: 8 SageModeler pages
(`https://sage.concord.org/branch/master/lara.html?fullscreenButton=true&scaling=true&hide=globalNav&imageCollections=https://models-resources.concord.org/connected-bio-resources/population-cell-protein-synthesis-heredity.json`;
A2P4, A4P7, A5P3, A5P5, A7P3, A8P6, A10P6, A14P2; the student builds a model there; authored state on A2P4 and
A14P2 only), 2 CODAP pages (A1P4, A1P5, wrapped in `models-resources.concord.org/question-interactives/full-screen/`),
1 Lab model (A8P2, `https://lab.concord.org/branch/cbio-amino-acids/embeddable-dev.html#interactives/connected-bio/DNA-to-proteins/1-dna-to-protein.json`,
the "protein synthesis simulation": the student pastes a DNA sequence), 1 YouTube video
(`youtube-nocookie.com/embed/bcLoovSyvs0`, A1P1, embedded twice), and an `MwInteractive` with an empty URL
on A14P2 ("Develop a Model"). All 124 `ManagedInteractive` items are Concord question interactives:
103 open response, 9 image (snapshot or drawing) questions, 7 static image items, 3 multiple choice, and 2
items with no library at all on A2P1 (refs 44 and 45, null content). Student writing is overwhelmingly open
response. Of the 3 multiple-choice items, one is on a simulation page (A10P5, ref 56; its twin, ref 319727, is
marked `is_hidden: true`), one is A4P6, and the third is that hidden twin.

### 1a. Exact embed URL, and how it is built

Every CBS embed has the form

    https://connected-bio-spaces.concord.org/?<URL-encoded JSON object>

with **no other URL parameter**: the whole query string is one JSON document that is decoded with
`JSON.parse(decodeURIComponent(location.search.substring(1)))`
(`upstream/connected-bio-spaces/src/utilities/url-params.ts`). That object is merged over the application's
authoring defaults (`merge({}, defaultAuthoring, urlParams, studentData)`, `src/index.tsx:38`; defaults in
`src/components/authoring.tsx:17`). The full URL for each embed is in seq573 under the `ref_id` shown in the
tables, 1,529 to 2,724 characters. The decoded JSON of the first embed (A2P1, ref 92381), complete, is:

```json
{"curriculum": "mouse", "topBar": false, "ui": {"showPopulationSpace": true, "showBreedingSpace": false, "showOrganismSpace": false, "showDNASpace": false, "investigationPanelSpace": "populations"}, "backpack": {"collectedMice": []}, "populations": {"instructions": "##Welcome to the ConnectedBio Multi-Level Simulation! \n_Use this simulation to explore a population of mice, their environment, and fur colors._\n\n##You are at the Population Level. \nThe population starts with mice of three different colors: light brown, medium brown, and dark brown.\n\n##Experiment with the buttons. \nGet familiar with the controls. You can press the “Reset” button to start the simulation over.\n\n##Click the graph button. \nIt's above these instructions. Use it to see the data on the numbers of mice of different colors over time. \n", "environment": "brown", "showSwitchEnvironmentsButton": true, "includeNeutralEnvironment": false, "initialPopulation": {"white": 33.33, "tan": 33.33}, "numHawks": 2, "inheritance": {"showStudentControlOfMutations": false, "breedWithMutations": false, "chanceOfMutations": 2, "showStudentControlOfInheritance": false, "breedWithInheritance": true, "randomOffspring": {"white": 33.33, "tan": 33.33}}, "deadMice": {"chanceOfShowingBody": 50, "timeToShowBody": 50}, "enableColorChart": true, "enableGenotypeChart": false, "enableAllelesChart": false}, "organisms": {"instructions": "", "useMysteryOrganelles": false, "useMysterySubstances": false}, "breeding": {"instructions": "", "breedingType": "litter"}, "organism": {"instructions": ""}}
```

Parameter meanings, from `upstream/connected-bio-spaces/src/authoring.d.ts` and
`src/models/spaces/populations/mouse-model/mouse-populations-model.ts` at `236cd95`:

- `ui.showPopulationSpace` / `showBreedingSpace` / `showOrganismSpace` / `showDNASpace`: which of the four level
  buttons (top-left "Explore" column) exist. `ui.investigationPanelSpace` (`populations`, `breeding`, `organism`,
  `dna`, `none`): which space is open on load. `topBar` shows the top bar. `showDNASpace` is false on every embed
  in the module.
- `backpack.collectedMice`: mice pre-loaded in the student's sample collection (sex + genotype: RR, RC, CR, CC); empty means the student must Collect from the population.
- `populations.environment` (`white`, `neutral`, `brown`): starting environment. From the page text, `brown` is
  the field (dark soil) and `white` the beach (light sand); `neutral` is the mixed environment. This mapping is
  inferred from page text, not from code.
- `populations.showSwitchEnvironmentsButton`: the "Change" button. `includeNeutralEnvironment`: whether Change
  cycles through the mixed environment too. `numHawks`: predators available; the "Add"/"Remove" hawks button is
  enabled only when `numHawks > 0` (`mouse-populations-model.ts:440-451`, 2 on every embed).
- `populations.initialPopulation.white` / `.tan`: percent light (white) and medium (tan) mice at start; dark
  brown is the remainder.
- `populations.inheritance.showStudentControlOfInheritance` / `showStudentControlOfMutations`: show the
  "Inheritance" and "Mutations" checkboxes (`mouse-populations-model.ts:490-510`). `breedWithInheritance` and
  `breedWithMutations` are their initial values. `randomOffspring` sets offspring color mix when inheritance is
  off. `chanceOfMutations` is the mutation rate.
- `populations.enableColorChart` / `enableGenotypeChart` / `enableAllelesChart` / `enablePieChart`: which data
  displays the graph view offers. `showInspectGenotype`: whether Inspect shows genotype.
- `organisms.showZoomToReceptor` / `showZoomToNucleus`: whether the student can zoom to the cell membrane and
  to the nucleus. `useMysteryOrganelles` / `useMysterySubstances`: replace the names of cell locations and
  substances with numbers and letters.
- `breeding.enableInspectGametes`: the "Inspect Gametes" button. `breeding.breedingType` and the top-level
  `curriculum` key appear in the URLs but **are not read by v2.1.0**: neither string appears in
  `upstream/connected-bio-spaces/src`, nor in the deployed bundle (checked 2026-11-30, 0 occurrences each). The
  application's own key is `unit` (default `"mouse"`), so the module runs as mouse by default.
- `*.instructions` (Markdown): the text shown in the in-simulation instructions pane for that space.

Note on genotypes: alleles are written R and C in the sequence (`RR`, `RC`, `CC`), and `R Light` / `R Dark`
(R_L, R_D) in the lesson text. The mapping between the two letter schemes was not checked.

### 1b. What each embed switches on

Read down a column to see the progression. "unset" means the key is absent from the URL and the
authoring default applies. Values are decoded from the URLs in seq573 (refs in brackets).

| Page (ref) | topBar | spaces shown (P pop, B breed, O organism, D DNA) | opens on | environment | mixed env | Change-env button | hawks | initial light/medium % (white/tan; dark = rest) |
|---|---|---|---|---|---|---|---|---|
| A2P1 (92381) | off | P... | populations | brown | off | on | 2 | 33.33 / 33.33 |
| A2P2 (92382) | off | P... | populations | brown | off | on | 2 | 33 / 34 |
| A2P3 (92383) | off | P... | populations | white | off | on | 2 | 33 / 34 |
| A4P3 (92385) | off | P.O. | populations | brown | on | on | 2 | 0 / 0 |
| A4P4 (92386) | off | P.O. | organism | brown | on | on | 2 | 0 / 0 |
| A4P5 (92387) | off | P.O. | organism | brown | on | on | 2 | 0 / 0 |
| A5P1 (92389) | off | P.O. | populations | white | on | on | 2 | 100 / 0 |
| A5P3 (92390) | off | P.O. | organism | white | on | on | 2 | 100 / 0 |
| A5P4 (92392) | off | P.O. | organism | brown | on | on | 2 | 50 / 0 |
| A8P1 (92395) | off | P.O. | organism | white | on | on | 2 | 50 / 0 |
| A8P3 (92397) | off | P.O. | organism | white | on | on | 2 | 50 / 0 |
| A10P3 (92399) | off | P.O. | organism | white | on | on | 2 | 33.33 / 33.33 |
| A10P4 (92400) | off | P.O. | organism | white | on | on | 2 | 33.33 / 33.33 |
| A10P5 (92401) | off | P.O. | organism | white | on | on | 2 | 33.33 / 33.33 |
| A11P1 (92403) | off | ..O. | organism | white | on | on | 2 | 33.33 / 33.33 |
| A11P1 (92404) | on | ..O. | organism | white | on | on | 2 | 33.33 / 33.33 |
| A11P2 (92405) | off | PBO. | breeding | white | on | on | 2 | 33.33 / 33.33 |
| A11P3 (92406) | off | PBO. | breeding | white | on | on | 2 | 33.33 / 33.33 |
| A11P4 (92407) | off | PBO. | breeding | white | on | on | 2 | 33.33 / 33.33 |
| A11P5 (92408) | off | PBO. | breeding | white | on | on | 2 | 33.33 / 33.33 |
| A11P6 (92409) | off | PBO. | breeding | white | on | on | 2 | 33.33 / 33.33 |
| A13P3 (92410) | off | P.O. | populations | white | on | on | 2 | 33.33 / 33.33 |

| Page (ref) | Inheritance checkbox shown | Mutations checkbox shown | breedWithInheritance | breedWithMutations | randomOffspring white/tan | graphs: color / genotype / alleles / pie | Inspect-genotype |
|---|---|---|---|---|---|---|---|
| A2P1 (92381) | off | off | on | off | 33.33 / 33.33 | on / off / off / unset | unset |
| A2P2 (92382) | off | off | on | off | 50 / 0 | on / off / off / unset | unset |
| A2P3 (92383) | off | off | on | off | 50 / 50 | on / off / off / on | on |
| A4P3 (92385) | off | off | on | on | 33.33 / 33.33 | on / off / off / unset | unset |
| A4P4 (92386) | off | off | on | on | 33.33 / 33.33 | on / off / off / unset | unset |
| A4P5 (92387) | off | off | on | on | 33.33 / 33.33 | on / off / off / unset | unset |
| A5P1 (92389) | off | off | on | off | 33.33 / 33.33 | on / on / on / unset | unset |
| A5P3 (92390) | off | off | on | on | 33.33 / 33.33 | on / on / on / unset | unset |
| A5P4 (92392) | off | off | on | on | 33.33 / 33.33 | on / on / on / unset | unset |
| A8P1 (92395) | off | off | on | off | 33.33 / 33.33 | on / on / off / unset | unset |
| A8P3 (92397) | off | off | on | off | 33.33 / 33.33 | on / on / off / unset | unset |
| A10P3 (92399) | off | off | on | off | 25 / 25 | on / on / on / unset | unset |
| A10P4 (92400) | off | off | on | off | 50 / 50 | on / on / on / unset | unset |
| A10P5 (92401) | off | off | on | off | 50 / 50 | on / on / on / unset | unset |
| A11P1 (92403) | off | off | on | off | 33.33 / 33.33 | on / on / on / unset | unset |
| A11P1 (92404) | off | off | on | off | 33.33 / 33.33 | on / on / on / unset | unset |
| A11P2 (92405) | off | off | on | off | 33.33 / 33.33 | on / on / on / unset | unset |
| A11P3 (92406) | off | off | on | off | 33.33 / 33.33 | on / on / on / unset | unset |
| A11P4 (92407) | off | off | on | off | 33.33 / 33.33 | on / on / on / unset | unset |
| A11P5 (92408) | off | off | on | off | 33.33 / 33.33 | on / on / on / unset | unset |
| A11P6 (92409) | off | off | on | off | 33.33 / 33.33 | on / on / on / on | on |
| A13P3 (92410) | on | on | on | off | 33.33 / 33.33 | on / on / on / unset | unset |

| Page (ref) | organism: receptor zoom / nucleus zoom | mystery locations / substances | breeding: Inspect Gametes | backpack (sex+genotype) | spaces with authored instructions | size, saved state |
|---|---|---|---|---|---|---|
| A2P1 (92381) | unset / unset | off / off | unset | empty | populations | 960x586, saved=no |
| A2P2 (92382) | unset / unset | off / off | unset | empty | populations | 960x586, saved=no |
| A2P3 (92383) | on / on | off / off | on | empty | populations | 960x586, saved=no |
| A4P3 (92385) | off / off | on / on | unset | empty | populations,organisms | 960x586, saved=yes |
| A4P4 (92386) | on / off | off / on | unset | empty | populations,organisms | 960x586, saved=yes |
| A4P5 (92387) | on / off | off / off | unset | empty | organisms | 960x586, saved=yes |
| A5P1 (92389) | on / off | off / off | on | empty | populations,organisms | 960x586, saved=yes |
| A5P3 (92390) | on / off | off / off | unset | MCC | populations,organisms | 960x586, saved=yes |
| A5P4 (92392) | on / off | off / off | unset | MCC, FRR | populations,organisms | 960x586, saved=yes |
| A8P1 (92395) | on / off | off / off | unset | FRR, MCC | organisms | 576x435, saved=yes |
| A8P3 (92397) | on / off | off / off | on | FRR, MCC | organisms | 960x586, saved=yes |
| A10P3 (92399) | on / on | off / off | unset | FRC | organisms | 576x435, saved=no |
| A10P4 (92400) | off / on | off / off | unset | FRR, MCC | organisms | 576x435, saved=yes |
| A10P5 (92401) | off / on | off / off | unset | FRR, MCC | organisms | 576x435, saved=yes |
| A11P1 (92403) | off / on | off / off | unset | FRR, MCC | organisms | 576x435, saved=no |
| A11P1 (92404) | off / on | off / off | unset | FRR, MCC | organisms | 576x435, saved=no |
| A11P2 (92405) | on / on | off / off | off | empty | breeding | 576x435, saved=yes |
| A11P3 (92406) | on / on | off / off | off | empty | breeding | 576x435, saved=yes |
| A11P4 (92407) | on / on | off / off | on | empty | breeding | 576x435, saved=yes |
| A11P5 (92408) | on / on | off / off | on | empty | breeding | 576x435, saved=yes |
| A11P6 (92409) | on / on | off / off | on | empty | breeding | 576x435, saved=yes |
| A13P3 (92410) | on / on | off / off | on | empty | populations | 950x586, saved=yes |

### 1c. Short links and connectedbio.org resource pages

All four requested short links, plus seven more found on the two resource pages, were resolved with a
header-only request (no redirect followed past the first hop; the first hop is the final URL for all of them).
Locations are saved in `inputs/short-<code>-location.txt`.

| Short link | Status | Final URL | What it is |
|---|---|---|---|
| `https://short.concord.org/lls` | 302 | `https://connected-bio-spaces.concord.org/?<JSON>` (5,962 chars, `short-lls-location.txt`) | CBS, opens on **breeding**; backpack male CR, female RR, male CC; env brown; mixed env on; init 33.33/33.33; Inheritance and Mutations checkboxes shown (`breedWithMutations` false, `breedWithInheritance` true); Inspect Gametes on; genotype, allele and color graphs on; instructions on population, organism and breeding spaces ("Welcome to ConnectedBio! ... Explore the Heredity") |
| `https://short.concord.org/lm3` | 302 | `https://connected-bio-spaces.concord.org/?<JSON>` (2,522 chars) | CBS, **population space only**, top bar on, mixed env off, init light 25 / medium 50 (dark 25); Mutations checkbox shown and on (`chanceOfMutations` 1), Inheritance checkbox not shown; instructions: "Deer Mouse Population Simulation ... Does the proportion of each fur color change much over time?" "Try all the buttons." "Do some experiments. Decide on something to explore. Figure out how to test it fairly, and repeat it a few times to make sure the results are not just due to luck." "Don't miss the graph button." |
| `http://short.concord.org/lm0` | 302 (HTTP/1.1) | `https://connected-bio-spaces.concord.org/?<JSON>` (6,441 chars) | CBS, population + breeding + organism spaces, opens on population; backpack female RR, male CC; env brown; mixed env on; init 33.33/33.33; Inheritance and Mutations checkboxes shown, both on; all three graph types; instructions "Welcome to ConnectedBio! ... Explore the Population ... Run / Add / Change / Inspect / Collect / Reset". **Byte-identical to the iframe URL on the learn.concord.org `/cbio-deer-mouse` "Simulation" tab.** |
| `http://short.concord.org/lm5` | 302 (HTTP/1.1) | `https://docs.google.com/document/d/1Zi5SWwMonabWYb178I3MiUSSPgszZc2BFxVUbep9268/edit#` | A Google Doc. Not fetched (not part of the simulation). |
| `https://short.concord.org/lm9` (from the allele-frequency page) | 302 | `https://connected-bio-spaces.concord.org/branch/master/?<JSON>` (2,451 chars) | CBS **master-branch build**, opens on population (all three spaces shown), env white, init light 70 / medium 15 (dark 15; "original settings"), pie charts on, Mutations checkbox shown (off), Inheritance checkbox not shown; instructions "Inspect several mice. Notice: What are their genotypes and phenotypes? ... Explore the graphs ... Run the simulation several times." |
| `short.concord.org/lmb` | 302 | `.../branch/master/?<JSON>`, same as lm9 but initial population light 15 / medium 15 (dark 70) | variant start for the same activity |
| `short.concord.org/lmc` | 302 | same, initial light 15 / medium 70 (dark 15) | variant start |
| `short.concord.org/lma` | 302 | `https://docs.google.com/document/d/1MhH7H1J_X9Ft7WtmHrn7wrWN2dfhj6mOagAhwLmiT74/edit` | the RAF worksheet, per the page; not fetched |
| `short.concord.org/lmn` | 302 | `https://lab.concord.org/branch/cbio-amino-acids/embeddable-dev.html#interactives/connected-bio/DNA-to-proteins/1-dna-to-protein.json` | the Lab protein-synthesis model (same as embed A8P2); **not** the CBS simulation |
| `short.concord.org/lmr` | 302 | `https://docs.google.com/document/d/1Z7B8Vpt3hFi_BBPobwI-cVGNpLA3OINWW2YTpkZx8wo/edit?usp=sharing` | Google Doc, per page order the student "Field Notebook"; not fetched |
| `short.concord.org/lm4` | 302 | `https://msu.co1.qualtrics.com/jfe/form/SV_3xBR4u1ZvS7cd8N` | Teacher Survey (Qualtrics); not fetched |

No final URL has a query parameter other than the CBS JSON. lm0, lm3 and lls point at the **root** host (the
same as the curriculum embeds); lm9, lmb and lmc point at **`/branch/master/`**.

**`https://connectedbio.org/resources/relative-frequency-of-alleles.html`** ("Relative Frequency of Alleles",
population level of the MLS; saved as `inputs/connectedbio-org-relative-frequency-of-alleles.html`). Four steps:
1. Explore: "Launch the ConnectedBio Multi-Level Simulation: short.concord.org/lm9. Examine several mice using
   the 'Inspect' button. What information is provided? Which allele combinations produce which fur colors?
   Play around with the controls and run the simulation several times (click 'Reset' to start over). How do
   the populations and corresponding graphs appear to change over time under different conditions?"
2. Calculate relative allele frequency with a worksheet (lma).
3. Synthesize (discussion): "What might cause RAF to change over time? How does RAF represent evolution? How
   does measuring RAF differ from considering fur color?"
4. Predict and investigate: "Review the controllable variables in the simulation (e.g., adding or removing
   hawks, allowing mutations) and generate questions about how the RAF changes over time ..." with start
   populations lm9 (70% light), lmb (70% dark) and lmc (70% medium). Optional extension: "'Collect' the
   inspected mice and click the 'Organism' tab ... zoom into the nucleus ... Where are the R D and R L alleles
   located?" The page recommends completing the lesson "Adaptation is for Populations" first.
   It is stated as a standalone teacher-facing resource, with a five-question teacher survey (lm4).

**`https://connectedbio.org/resources/dna-mutations-protein-structure.html`** ("From DNA Mutations to Protein
Structure"; `inputs/connectedbio-org-dna-mutations-protein-structure.html`) uses the **protein synthesis**
simulation (Lab, via lmn), not the CBS simulation. Parts: 1 Explore (enter the 63-nucleotide sequence
`ATGCTCTGTTTTATCTACGTCTCACCAACAGCCCATCAGAACAAGGATGAGTGGCGAAGCGGA`, Transcribe, Translate, "Click the amino
acids to learn their names", "Take a screenshot of the protein"); 2 guided substitutions at the ninth
nucleotide (A, then C); 3 discuss ("Does a DNA mutation always change the protein? Why or why not? What is a
stop codon ...?"); 4 predict and investigate (how many ways to alter a codon and keep the amino acid; Leucine
has six codons); 5 share; 6 research. It carries no CBS embed.

## 2. The simulation pages: prompts, questions, what students vary, stated targets

Quotation is brief and verbatim from seq573. Question types: OR = open response, MC = multiple choice, IMG-Q =
image (snapshot, drawing or labelling) question. "Target" quotes the teacher-edition plugin
(`teacherEditionTips`: `exemplar`, `teacherTip`, `theoryAndBackground`, `framing`, `discussionPoints`) on the
same page; those fields show only in Teacher Edition mode. Items marked hidden have `is_hidden: true` in
seq573 and do not appear to students. Students also record data in the paper or PDF "Deer Mouse Field Notebook"
(tables named "Lesson 1.2 Table 1" etc.), which is not part of the JSON; the pages refer to it often.

### Unit 1 (population space only)

**A2P1 "Fields and beaches" (ref 92381).** Page text: "In the simulation below, you can investigate how the
numbers of mice with different fur colors might change over time in a population." In-sim instructions:
"Experiment with the buttons ... Click the graph button." OR: "After playing around with the simulation and
getting comfortable with the controls, start to make observations and write them below ... Other things to
observe: What is happening to the mice over time? How much time is passing? How long does a mouse live? What
happens when you add hawks? Does the environment make a difference?" Varies: free play with Run, Add (hawks),
Change (environment), Reset, Inspect, Collect, and the graph. Target (discussion tip): "Students should notice
the frequent mouse births and deaths over the course of 5 years ... Help students to verbalize that there are
many generations of mice over a five year period."; "Do individual mice change colors during their lives, or
is something else happening?"

**A2P2 "Collecting data" (92382).** In-sim instructions: "Run the simulation with hawks added, as follows: Use
each environment three times, recording the number light, medium and dark brown mice at the end of 60 months
(5 years)." Page text: "fill in Lesson 1.2 Table 1 as you experiment." OR: "Describe how the numbers of
dark, medium, and light colored mice change in the population over a single trial."; OR: "Compare the average
percentages at the end of the trials with the percentages from the beginning. How similar or different are
they? The population always starts with approximately 33% of each color." Varies: environment (Change), with
hawks always added; repeats the trial three times each. Target (exemplar): "In the field environment, when the
hawks are present, the number of mice with dark fur color slowly increases, and the number of mice with light
fur color decreases." Tip: "Students may become preoccupied with exact numbers and small differences that arise
from chance. Encourage them to make their observations about the overall trend." Hidden text: "As a class,
discuss what you can claim about the relationship between fur color and the environment when hawks are
present."

**A2P3 "What happens when there are no predators?" (92383).** In-sim instructions: "1. Before you start the
simulation, write down your prediction ... 2. Repeat your experiments on the different environments, but this
time do not add any hawks." OR: "Before trying the simulation, write a prediction for how the numbers of mice
with different colors will change when there is no predator."; OR: "Compare the average percentages at the end
of the trials with the percentages from the beginning for each environment ... What were the final average
percentages in the beach environment?"; OR: "In the field environment, what were the final average percentages
for each of the different fur colors?" Varies: environment, hawks absent. Target (tip): "Collecting data on the
fur colors of the population without a predator is an opportunity to explore whether environment alone has an
effect on mouse fur color." The page text says: "you will redo your experiments from before, except this time,
you will investigate what happens in the population when there are no hawks present." Hidden text: "Run the
simulation in each environment 3 times, recording the number of each color at the end of 60 months."

### Unit 2 (organism space opens; cell and membrane levels)

**A4P3 "Melanocytes: A specialized hair cell" (92385).** Text: "1. Collect a dark brown mouse. 2. Click 'Organism'
... 1. Click your collected mouse to place it in an Explore pane. 2. Zoom in to the mouse's skin. 3. Explore
the cell level." Location labels are numbers (mystery organelles on). OR: "There are five locations marked in
and around the melanocyte cell ... a) Choose three locations that you think might be important. b) List the
three locations by number and suggest how each one might be important in the functioning of the cell." Varies:
Collect, Organism button, zoom, hover. Target (tip): "This page allows students to explore five numbered regions
of the cell level and to speculate on their importance."

**A4P4 "Investigate dark brown fur color" (92386).** Text: "Investigation 1: What substances are present? 1.
Measure the three locations ... Investigation 2: How do the substances affect the color of the cell? 1. Add
substances to the three locations in the melanocyte. 2. Record when the cell gets darker (D), lighter (L), or if
nothing changes (--) ... Tip: Add one substance and watch what happens. Pay attention to both the cell AND the
graph. 3. Repeat the process several times in each location." Locations are now named, substances are letters
A to D (`useMysterySubstances` on). IMG-Q: "Let's keep track of what you found and where. In the diagram below,
label the three locations by name and place the substances where they were found. Write A, B, C, or D in the
locations where the substances were present." Varies: Measure and Add substance per location. Target (tip): "The
four substances in the simulation are intentionally labeled with letters so that students can focus on the
cellular locations and responses without having to learn new terminology."

**A4P5 "Diving deeper" (92387).** Substances now named. Text: "Multi-level Investigation 1. Click the same mouse
in your Sample collection to add it to the lower Explore pane. 2. In the lower Explore pane, zoom in to the
cell, and then zoom again to reach the cell membrane. 3. Spend some time watching the simulation ... Be sure to
watch carefully!" OR: "What did you see in the cell membrane simulation? Describe what you think is
happening."; IMG-Q: "Consider the different images and events in the simulation. (a) Discuss with a partner
about what you think each image represents. (b) Label each image with scientific vocabulary."; OR: "Return to
the simulation and explore adding the substances in the different locations at the cell membrane level. (a)
What do you notice? (b) How does adding each substance influence the functioning of the cell?" Varies: zoom
to membrane, add substances. Target (tip): "the MLS allows students to experiment at the membrane level while
observing results at both the membrane and the cell level ... molecular interactions between a hormone, a
protein receptor, and a signal protein that result in the cellular response of increased eumelanin
production."

**A5P1 "Investigate light brown fur color" (92389).** No question on this page; the sim and the instructions
only: "Collect a light brown mouse ... Measure the three locations in the melanocyte cell of the light brown
mouse ... write yes (Y) if the substance is present" (Field Notebook "Lesson 2.2 - Table 1"). Initial
population is 100% light, environment white. Target (tip): "students will use the MLS to investigate the
production of fur color in a melanocyte from a light brown mouse, and then to compare the light and dark brown
melanocytes head-to-head."

**A5P3 "Test your predictions" (92390; also a SageModeler embed, ref 92391).** Backpack starts with male CC.
Text: "Investigation: Test your predictions of changes in cell color when adding
substances. 1. Add substances to the three locations in the melanocyte. 2. Record when the cell gets darker
(D), lighter (L) or if nothing changes (--) ... Table 3." The OR question on this page ("Use the space below to
explain your model.") is about the SageModeler model, not the CBS sim.

**A5P4 "Comparing light and dark cells" (92392).** In-sim: "Collect a light brown mouse AND a dark brown mouse
... Click 'Organism'." Text: "Investigation 1: Compare the cells 1. Zoom in to the cell level for both mice. 2.
Measure the three locations in both mice. 3. Add substances ... directly compare how the two cells respond ...
Investigation 2: Compare the events at the membrane." OR: "Record your observations from comparing the mice at
the cell level in Investigation 1."; OR: "Record your observations from Investigation 2, comparing the mice at
the cell membrane level."; OR: "a) Make a claim about the difference between the melanocyte cells in the dark
brown mice and the light brown mice. b) Explain how this difference causes the mice to have different fur
colors."; IMG-Q: "a) Draw a picture of the structural differences in the proteins in the two mice." Varies:
two mice side by side, same substances added to each. Target (tip): "The difference between the light and dark
brown melanocytes resides in the structure and function of the melanocortin 1 receptor protein (MC1R) ... no
signal is received by the cell to increase the synthesis of eumelanin."

### Unit 3 (protein structure; one non-CBS page)

**A8P1 "Introduction" (92395).** Backpack: female RR, male CC. Text: "Use the simulation to review: Place each
mouse into an Explore pane. Zoom in to the membrane level. Compare and contrast the overall structure and
function of the receptor proteins in the mice." OR (before the sim): "Return to the model you created at the end
of Lesson 3.1 ..." and after it: "What is the driving question for this lesson? Hint: What do we still need to
learn about the receptor proteins?"; "Return to your prediction about what causes the difference in receptor
protein function between the light brown and dark brown mice ... Restate the prediction"; "Design an
experiment to test your prediction. In your answer, include: Your hypothesis ... Data to collect ... Method
... Explanation". Target (framing): "Lesson 3.2 shifts the focus from receptor function to how the structures of
the receptor proteins cause the difference in their function."

**A8P2 (not CBS):** Lab protein synthesis model. Page text: "The order, or sequence, of the amino acids in the
chain is what determines how the chain folds up to form the final shape of the protein."

**A8P3 "How does this difference influence receptor protein function?" (92397).** Text: "1. Click Inspect and then
click on a receptor protein in each mouse. 2. In the Information panel, investigate the amino acid sequence ...
3. Examine amino acids 60-79. ... 4. Identify the amino acid that is different between the two receptors." OR:
"Which amino acid is different between the two mice?"; OR: "In the Information panel, navigate to the amino
acid that is different. Record the names and properties ..."; OR: "a) Click the 'Show DNA' checkboxes for each
mouse. b) Examine the codon (three nucleotides each) ... Record the codon for each mouse."; IMG-Q: "a) Draw a
dot on each protein where the differing amino acid is located. b) Spot the difference! On each protein, circle
the area where the proteins are shaped differently."; OR: "Discuss with a partner: How might the difference in
amino acid #67 cause the difference in the receptor proteins' shape?" Varies: Inspect protein, scrub the
sequence, Show DNA. Target (page tip): "the positively charged side chain of arginine 67 attracts a nearby
negatively charged side chain of aspartic acid 121" (R_D receptor); the discussion tip: "ensure that students
are looking at the specific amino acid change and what it contributes to the folding."

### Unit 4 (nucleus; breeding opens)

**A10P3 "The medium brown mouse" (92399).** Backpack: female RC. In-sim: "Zoom in to explore the receptor
proteins in the medium brown mouse." OR: "a) What alleles must a medium brown mouse have? b) How can you tell?
c) Does your answer match your prediction? d) Were you surprised by the real answer? Why or why not?"; OR:
"Describe how the events at the cell membrane are influencing the color produced by the cell." (No teacher tip
on this page.)

**A10P4 "Into the nucleus" (92400).** Nucleus zoom on, membrane zoom off. Text: "In the simulation, zoom in to the
cells of each mouse, and then into the nucleus of the cell. Explore the DNA in the nucleus using the controls."
OR: "Describe the physical differences between chromatin and chromosomes as shown in the simulation."; OR: "With
a partner, discuss ideas for potential advantages that each form of the DNA might provide ..."; OR: "What do
you suppose might happen to the DNA if a cell divided while the DNA was in chromatin form?" Target (tip): the
questions "address the common misconception of need-based thinking about evolutionary change."

**A10P5 "Chromosomes and alleles" (92401).** MC: "Use the simulation to Inspect the chromosomes and find the MC1R
gene. On which chromosome is the gene located?" (2 / 8 / X / Y; **8** marked correct; this is ref 56, the visible
copy; ref 319727 is an identical hidden copy). OR: "... the simulation shows that the MC1R gene has 10 alleles.
Since an allele is a variation of a gene, what do you think differs between the ten alleles?"; OR: "Each
individual mouse has only two copies of the MC1R gene. If there are 10 alleles, why does each mouse only have
2?"; OR: "a) Including the MC1R gene, how many fur color genes are on the three chromosome pairs? b) What
variations in fur color might the other genes produce?" Target (tip): "This page delves into the multigenic
nature of fur color."

**A11P1 "Fur color of offspring" (92403 and 92404).** Two embeds, organism space only (A11P1 is the only page
with `topBar` on, for ref 92404). OR: "Which parent, the father or mother, detemines the biological sex of a
baby mouse? You may wish to use the simulation (below) to return to the nucleus, where you can compare the
chromosomes of a male and female mouse. Explain your answer."; OR: "Aside from parent fur color, do you think
any other factors will influence the offspring's fur color?" Predictions go in the Field Notebook, "Lesson 4.2 -
Table 1".

**A11P2 "Breeding mice" (92405).** Breeding space opens; Inspect Gametes off. Text: "Choose a pair to breed by
clicking on them. Each time you click the Breed button, a litter of mice is produced. Pie charts will appear
and update ... To choose another pair of parents, click the 'Nesting' button. The reset button will undo all
the breeding for the current nest." OR: "For each nesting pair, compare your results with a few other students
..."; OR: "Did any of the results (your own or your classmates') surprise you? Which ones and why?" Target (tip):
the breeding level "seeks to counter the common misconception that the expected ratios ... are to be expected
all the time ... It can easily take hundreds of offspring before the ratios are close to the predicted
proportions."

**A11P3 "Typical offspring" (92406).** Text: "a) Breed your assigned pair once and record the percentage of each
fur color in the first litter. b) Breed 10 times ... c) Breed more than 10 times (the number is up to you)." OR:
"Why is it useful to figure out the 'typical results'?"; OR: "When you bred your mice, you did not get the typical
results most, if any, of the time. This is normal. Why are the individual results different from the typical
results?"

**A11P4 "Your questions" (92407).** Inspect Gametes on. Text: "Notice that the 'Inspect Gametes' button will be
enabled." OR: "What are some things that the results of your simulated experiments make you wonder about?
Brainstorm and record at least 2 questions ..." A class discussion follows; the teacher adds the questions to the
class "Driving Question Board".

**A11P5 "Explore your questions" (92408).** Four OR items: "Explore Question 1 a) Record the question you are
answering. b) Use the simulation to figure out an answer. c) Write the answer to your question. d) Explain how
you used the simulation to figure it out." (Questions 1 to 3 the class chose; 4 the student's own.)

**A11P6 "Overarching questions" (92409).** Inspect Gametes on; pie charts on; genotype shown in Inspect. OR:
"There are three possible environments in the simulation: field, beach, and mixed. Does the environment affect
the fur colors for the offspring mice? ... justify your answer with data from the comparison."; OR: "In the
simulation, Pair 1 will never have a light brown offspring. Is this a good reflection of real life? Why or why
not? Support your answer with evidence from the Inspect Gametes display and your knowledge of genes and DNA.";
IMG-Q (pedigree markup: circle a mouse the hawk eats, cross out its descendants); OR x2 comparing and describing
the marked pedigrees. Target (framing): "the goal is to help students to realize that: 1. the fur color of an
individual mouse is influenced by the alleles inherited from the parents, and 2. the fur colors in a population
are influenced by predation and the ability to camouflage, as this impacts which mice will survive to maturity
and be able to pass on their alleles."

### Unit 5 (population again, now with the genetic controls)

**A13P3 "Exploring how and why relative frequencies of alleles change in a population over time" (92410).** The
only embed that shows the **Inheritance** and **Mutations** checkboxes. Page text: "Control inheritance of the
MC1R gene. With inheritance turned off, each mouse gets a random fur color at birth. Control whether a mutation
can occur in the MC1R gene. With mutation turned on, a mutation can occur in the sperm or egg, changing an R L
allele to an R D allele, or vice versa. Graph the genotypes and relative frequencies of MC1R alleles." Then: "1.
Explore the controls and graphs in the simulation. 2. After you have a feel for them, reset the simulation and
try this! 1) Start with the field environment. 2) Add hawks to the population. 3) Allow the population to
evolve until there are only dark brown mice in the population. What happens if you now change the environment?
Does it matter whether Inheritance and Mutation are on or off?" OR: "In your small group, discuss and decide on
a question to ask about how these new factors that you can control might influence the relative frequency of
alleles (R D, R L), genotypes ... and phenotypes ... over time. Write that question here and in your Field
Notebook."; OR: "Before collecting any data, predict how the phenotype, genotype, and relative frequency of
alleles will change as you adjust the different factors your group selected." Varies: Inheritance on/off,
Mutations on/off, environment, hawks; student designs the experiment. Target (discussion tip): "Students can
explore how well a population can respond to changes ... a student can evolve a population of mice with
predators in a field environment and then change to the beach environment, but remove inheritance ... If there
is no correlation between parent survival and offspring traits through inheritance then the population should
not be able to ..." (sentence truncated in the source excerpt read).

Pages that mention the simulation but do not embed it (A5P2, A5P5 and similar prediction or model pages, plus
all of A14 except the SageModeler modeling task) were not mined for this section.

## 3. How the experience progresses

Read from the section 1b tables and the page text. Controls appear in this order:

1. **Unit 1 (A2P1 to A2P3): population space only.** No top bar. Run, Add (hawks), Change (environment, no mixed
   environment), Inspect, Collect, Reset and the graph button. Only the **fur-color** graph on A2P1 and A2P2; A2P3's JSON
   additionally sets `enablePieChart`, `showInspectGenotype`, both zoom flags and `enableInspectGametes`, though
   its instructions do not mention them and its organism and breeding spaces are not shown. No Inheritance or Mutations checkbox. The sample collection starts empty. The student's task is
   to observe the 5-year (60-month) population dynamics with hawks (A2P2) and without (A2P3), in field and beach
   environments.
2. **Unit 2 (A4P3 to A5P4): the organism space opens.** The Organism button appears; the sim opens on the
   organism space on A4P4, A4P5, A5P3, A5P4 and A8P1 onward (on the population space on A4P3 and A5P1). The student collects a mouse, zooms from organism to skin, to cell, to cell
   membrane (receptor zoom on from A4P4). Labels are made progressively less mysterious: A4P3 numbered locations
   and lettered substances (both "mystery" flags on); A4P4 named locations, lettered substances; A4P5 and
   later named locations and substances. The mixed environment is on from A4P3. Genotype and allele graphs come
   on from A5P1. From A5P3 the backpack is pre-loaded (male CC) and from A5P4 two mice (MCC, FRR) for
   side-by-side comparison.
3. **Unit 3 (A8P1, A8P3): protein structure.** Backpack pre-loaded with female RR and male CC. The
   amino-acid inspection and "Show DNA" are used; the DNA-to-protein build itself is in a separate Lab model
   (A8P2). Gametes inspection is on for A8P3.
4. **Unit 4 (A10P3 to A11P6): the nucleus zoom and then the breeding space.** Nucleus zoom appears at A10P3
   and is the only zoom on A10P4 and A10P5. A11P1 shows the organism space alone. The **breeding space opens at
   A11P2** (six nesting pairs; litters; fur-color, genotype and sex pie charts); **Inspect Gametes is off in
   A11P2 and A11P3 and on from A11P4**. A11P6 adds pie charts and genotype in Inspect.
5. **Unit 5 (A13P3): the population space returns with the genetic controls.** Same population space as Unit 1,
   but now with the Inheritance and Mutations checkboxes, the genotype and allele graphs, and the organism space
   still available. The student plans and runs a small-group investigation. A14 (wrap-up) uses SageModeler only.

Across the module the **population space is always present except on A11P1**, whose two embeds show the
organism space only. Not varied at
all: `numHawks` (2), `showDNASpace` (off), `topBar` (off except A11P1 ref 92404), `chanceOfMutations` (2), and the
`deadMice` settings.

The module's own explicit scaffolding is in the instructions pane: a first-use embed (A2P1) lists the controls;
later embeds restate only what is new. Student state is saved on 16 of the 22 embeds
(`enable_learner_state: true`); the six without are A2P1, A2P2, A2P3, A10P3 and both A11P1 embeds.

## 4. Simulation host and version

- All 22 curriculum embeds use `https://connected-bio-spaces.concord.org/?...` with **no `/branch/` segment**,
  i.e. the host's root, which is the repository's `production` deployment
  (`upstream/connected-bio-spaces/README.md`: "Merges into production are deployed to
  http://connected-bio-spaces.concord.org. Other branches are deployed to ...org/branch/<name>").
- The same holds for the standalone short links `lls`, `lm3`, `lm0`, and the module page's "Simulation" tab.
  The allele-frequency resource links (`lm9`, `lmb`, `lmc`) use **`/branch/master/`** instead.
- **Pin: `236cd95` (v2.1.0 on `master`) is the production tree.** Evidence (2026-11-30): local
  `origin/production` is `8dc0a98` "Merge branch 'master' into production" (2021-07-30 10:15 -0700), and
  `git diff --quiet 236cd95 origin/production` exits 0 (identical trees). Tag `2.1.0` is `8dc0a98`. The deployed
  root `index.html` has `Last-Modified: Fri, 30 Jul 2021 17:40:24 GMT` (10:40 -0700, the same day), and its
  bundle `assets/index.5e9ba7a7be824f2fb410.js` contains `enablePieChart`, `showInspectGenotype`,
  `enableSexChart` and `showZoomToNucleus` (5, 5, 7 and 6 occurrences), and `enableInspectGametes` or "Inspect Gametes" (10 combined) and neither
  `breedingType` nor `curriculum`, matching the 2.1.0 source. The master-branch deployment cannot differ from
  that tree either: the head of `origin/master` is `236cd95` (last commit 2021-07-30), though the deployed
  `/branch/master/` build was not fetched.
- Nothing newer exists to pin: the repository's last commit is 2021-07-30.
- Other hosts the module depends on: `sage.concord.org/branch/master/` (SageModeler, a **branch** build, so it
  moves), `lab.concord.org/branch/cbio-amino-acids/` (protein synthesis model, a branch build, `embeddable-dev.html`),
  `codap.concord.org/releases/latest/`, `models-resources.concord.org/question-interactives/`,
  `teacher-edition-tips-plugin.concord.org/version/v3.10.0/plugin.js`.

## 5. Teacher edition, dashboard and reporting visible in the public data

- **Teacher Edition:** the module page says "run the Teacher Edition, which adds a layer of teacher tips to the
  student version" and lists "Unit Includes: Teacher Edition, Class Dashboard, Extension Lessons, Student
  Worksheets, Student Field Notebook". It is the Activity Player with `mode=teacher-edition`
  (`&show_index=true&logging=true`, `domain_uid=30`). In seq573 the plugin is `teacherEditionTips` v3.10.0:
  163 plugin items: 86 `questionWrapper` (fields `correctExplanation`, `distractorsExplanation`, `exemplar`,
  `teacherTip`, `teacherTipImageOverlay`) and 77 `windowShade` tips (24 theoryAndBackground, 24 teacherTip, 15
  discussionPoints, 7 diggingDeeper, 5 framing, 1 howToUse, 1 offline, 1 untyped). The sequence has 15 hidden
  items, of which 6 are teacher-tip plugins.
- **Class Dashboard:** `connectedbio.org` says the package includes "the online lessons, an interactive Teacher's
  Edition, and real-time Teacher Dashboard"; supplemental materials need "a free teacher account". No dashboard
  configuration is in the sequence JSON.
- **Reporting flags:** every activity has `student_report_enabled: true` and `show_submit_button: true`; the
  portal says `saves_student_data: true` (touch resource 1706; the main resource page was not identified).
  `enable_learner_state` is true on 16 of 22 CBS embeds, so the simulation state (sample collection and so on) can be
  saved. The embeds do not name a report URL (`has_report_url` false).
- **Other teacher material on the module page** (links only, not fetched): Lesson Overview, NGSS Standards
  Alignment, Cell Level Graphics (Google Drive), Using ConnectedBio Remotely, Student Field Notebook
  (five unit PDFs), optional worksheets (Lessons 3.2 and 4.2), Quick Start Guide
  (`connectedbio.org/quick-start-guide/`). The two connectedbio.org resource pages offer a five-question teacher
  survey (Qualtrics, lm4).

## 6. Fetches, and what was not retrieved

All requests anonymous GET or HEAD, generic User-Agent `Mozilla/5.0 (compatible; curriculum-reader)`, no
cookies, no login, 2026-11-30. 30 requests in total for both modules (this module: 26; the flooding inventory used the other 4).

| URL | Result |
|---|---|
| `https://learn.concord.org/connectedbio` | 200 (link list; read, not saved) |
| `https://learn.concord.org/cbio-deer-mouse` | 200, `inputs/learn-cbio-deer-mouse-page-2026-11-30.html` (Rollbar token, CSRF meta and `AUTH_TOKEN` redacted) |
| `https://authoring.concord.org/api/v1/sequences/573.json` | 200, 932,151 bytes, `inputs/concord-sequence-573.json` |
| `https://learn.concord.org/browse/eresources/1706` | 200, `inputs/learn-eresources-1706-touch-page-2026-11-30.html` (redacted likewise) |
| `https://authoring.concord.org/api/v1/sequences/576.json` | 200, 879,193 bytes, `inputs/concord-sequence-576-touch.json` |
| `https://connectedbio.org/` | 200, `inputs/connectedbio-org-home.html` |
| `https://connectedbio.org/resources/relative-frequency-of-alleles.html` | 200, saved |
| `https://connectedbio.org/resources/dna-mutations-protein-structure.html` | 200, saved |
| `https://short.concord.org/lls`, `/lm3`, `http://short.concord.org/lm0`, `http://short.concord.org/lm5` | HEAD, 302 each (HEAD repeated once to save the Location header); `inputs/short-*-location.txt` |
| `https://short.concord.org/lm9`, `/lm4`, `/lmn`, `/lmr`, `/lma`, `/lmb`, `/lmc` | HEAD, 302 each |
| `https://connected-bio-spaces.concord.org/` (GET, plus HEAD for headers) and `.../assets/index.5e9ba7a7be824f2fb410.js` | 200; read for version evidence, not saved |

**Not retrieved:**
- The 15 activity JSON files (`authoring.concord.org/api/v1/activities/10920.json` ... `10934.json`): not needed, the
  sequence JSON embeds them.
- Portal collections 106 to 109 (the module page's lesson, extension, tutorial and stand-alone lesson lists
  that load by JavaScript), and the portal resource record for the main sequence (so the student-facing resource
  id and its own `has_teacher_edition` / `has_pretest` flags are unknown). The page's "Extension Lessons",
  "Tutorials" and "Stand-alone Lessons" collections were not inventoried.
- The Peas module (`/cbio-peas`), which is out of scope.
- All Google Docs and Drive files (lm5, lma, lmr, the Field Notebook PDFs, Lesson Overview, the dashboard
  instructions), the Qualtrics survey (lm4), and anything behind login.
- `connected-bio-spaces.concord.org/branch/master/` build (lm9 target) was not loaded; its equality with
  production is inferred from git, not measured.
- The simulation was not loaded or run; parameter meanings in 1a come from the 2.1.0 source and page text.
  The mapping of `brown`/`white` to field/beach and of `RR`/`RC`/`CC` to R_D/R_L is not verified.
- Teacher-tip text for pages without a simulation, and the content of A5P2, A5P5 and similar pages, was not read
  for this note.
- The headless-browser fallback was not needed and was not used.
