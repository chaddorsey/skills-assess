# Two Hazbot tasks for ForeverLearning: a crosswalk, and what to ask for

**Discussion draft · 18 December 2026 · for Concord first, then ForeverLearning**

This document describes two pages of the experimental Hazbot site as ForeverLearning tasks in their own right: Wildfire
`a2p3` and Flood `a2p1`. It is written to stand beside
[the move proposal](foreverlearning-move-proposal.md) of 17 December, and it updates that proposal with what has been
built and tested since. It assumes no conversation history.

**The position (the owner, 18 December).** ForeverLearning is actively building the Activity Player integration.
We work **inside that paradigm**: the same request and response contract, the same trigger, the same operations,
the same receipts. Two reasons: it asks nothing new of them while they are busy, and it gives what we learn a path
back into the Activity Player. So this document describes our two pages **as Activity Player tasks**, says where
they fit the current contract as it is, and keeps everything that would need new work from ForeverLearning in a
separate, clearly optional list at the end. It supersedes the ordering of the move proposal: that proposal's
extensions are now "later, if invited", not the first request.

These pages are still not the Activity Player's pages. They use the same simulations and aims, but the learner
works with different surfaces (a thinking box, claims, a notebook, a storyboard) and can be helped by more actors
(Hazbot, three siblings, an owl, a tutor window). The crosswalks below say exactly where that matters.

## What is established, and what is not

| Statement | Status |
|---|---|
| The experimental site is live at `https://deploy-foreverlearning.skills-assess.pages.dev`, for reviewers and synthetic learners only. | Verified 18 Dec. |
| A local coordinator decides, at a boundary, whether to act; one gesture (Hazbot goes to the Graph tab and points) and owl questions are delivered; every decision is journalled as codes. | Verified in a browser on the hosted site by the owner, 18 Dec. |
| ForeverLearning **Learn** answers a typed response to an owl question; the reply is shown in a tutor window. Three local turns and one hosted turn, all HTTP 200. | Verified. `docs/completion/033-L1-trial.md`. |
| A context packet in the Activity Player shape is built from a Hazbot investigation and validates against the schemas pinned at report-service `a766973b`; replies are parsed, each directive is checked against what is on screen, and receipts are produced. | Verified offline against recorded and synthetic exchanges only. No live Activity Player turn has been made. |
| Sequence **855** is the ForeverLearning copy of our field sequence 830: page titles, visible instructional text, prompts, response types, choices, question positions and simulation URLs match; **the identifiers differ**. | Verified by the curriculum mapping of 18 Dec (`wildfire/wildfire-sequence-handoff.md` and its three CSV files; `scripts/wildfire-editions.test.mjs` runs its test cases). It does not establish that media, answer keys, runtime gates or a provider assignment are identical. |
| Sequence **856** is a different edition with related investigations. Its prompts correspond to ours only as *proposed* relations, and some similarly named pages differ substantially (Tasks 24, 25, 33, 34, 41, 54). | The same mapping. None of its 56 simulation questions is enabled for automatic use. |
| ForeverLearning's teaching map of 4 Dec describes 83 pages across 855 and 856, 71 eligible for its support catalog. | From the mapping document; **I have not seen ForeverLearning's catalog**, and a page being in our crosswalk is not evidence that it is eligible or released. |
| Whether ForeverLearning holds anything for Flood (ours is sequence 678). | **Unknown.** |
| Whether the owner's key has an Activity Player grant. | **Unknown.** It is confirmed for Learn and for Conversations (a separate key). |
| Whether ForeverLearning's tutor draws on the NTO taxonomy or MTM findings. | **Unknown.** Nothing we send carries either. |

## Crosswalk 1 · Wildfire `a2p3`

### Identity

| Field | Value |
|---|---|
| Hazbot address | `/?sim=wildfire-model&page=a2p3` |
| Curriculum source | Concord sequence **830**, activity 14177 "Earth, Wind, and Wildfire", page 162892 "Not all wildfires behave the same way" |
| Simulation | Wildfire Explorer, served from the experimental site's own copy; in the source page it is interactive `106053-MwInteractive` |
| Our task code | `W23` (the question library's); the page requests Hazbot rule 23 in 830 and 855 |
| **Verified counterpart in 855** | Activity 14384, page **164319**, model `106719-MwInteractive`, the same preset (`plainsTwoZone`). Our first question is drawn from 830 `370873-ManagedInteractive` (Q7), whose 855 counterpart is `374902-ManagedInteractive` (Q7); our second from 830 `370874` (Q9), 855 `374901` |
| Related page in 856 (**not** equivalent) | Activity 14389, page 164362, model `106730-MwInteractive`. 856 asks an explicit **rate** question (Q6 `375083`), takes its snapshot to support that answer, and asks why the fire burned *fastest* (Q8 `375086`). A final burned footprint cannot establish a rate, so an answer about "more area" is not an answer to 856's question |
| Which to register against | **855.** Its content is the content our field data and our question library come from. 856 identifiers must not be used as this task's identity |
| Authored aim | Compare how a fire spreads in two zones that differ in drought, and explain the difference by the moisture in the plants |

### What the learner meets

| | Activity Player page (sequence 830) | Hazbot page |
|---|---|---|
| The model | Two zones; drought set per zone; a graph of acres burned over time | The same |
| Prompts | Four numbered widgets: take a snapshot (`372284`), describe the differences using the snapshot (`370873`), which zone spread faster (`369409`), explain how drought may have affected spread (`370874`) | None is required. A thinking box ("Right now, I think…"), optional sentence starters, saved runs. With the owl on, two draft questions (below) |
| Gating | Response fields unlock after model use | Nothing is gated; nothing must be answered to go on |
| A photo pair | "Drought" and "Normal Conditions" hillsides (`372290`) | The same picture, in the page's picture allowlist (`wildfire-drought-and-normal`) |
| Stated purpose | Given by the page's text | **Not stated by the learner.** For reviewers it comes from the address (`guidance-goal=causal:drought`). Without it our own rules stay silent. |

### What the host can say about the investigation (facts, never the learner's words)

- Each completed run: its two zones' terrain, vegetation and drought; wind speed and direction; which of those
  differ **between the zones**; which settings changed **since the previous run**.
- Whether the learner has opened the graph since the latest run ended, and whether a system action opened it.
- Whether a run is in progress, whether the learner is typing, whether the tab is in the foreground.
- Prior help in this visit, by code: what was shown, by whom, and how it ended.
- Not readable today: what the learner believes. A thinking-box entry exists but its words are never sent.

### What can be put in front of the learner here

| Move (our catalog ID) | Presenter | Form | State on 18 Dec | Activity Player v1 equivalent |
|---|---|---|---|---|
| `wait` | none | silence | Delivered (it is the usual outcome) | `no_reply` |
| `glance-graph-tab` | Hazbot | Goes to the Graph tab and points; the tab pulses (ladder rung 2). Never opens the graph | **Delivered and seen on the hosted site** | `highlight` on a declared target |
| `identify-extra-difference` / `glance-setup-button` | Hazbot | The same gesture at the Setup button | Reviewed; decided and journalled, not delivered | `highlight` |
| `identify-extra-difference` / `ask-what-else-changed` | the activity | A worded prompt | Proposed wording; not delivered | none (a message) |
| `ask-owl-q-w-a2p3-difference` | the owl | "What difference between zones can you point to in your evidence?" | **Delivered on the hosted site.** Draft wording | none |
| `ask-owl-q-w-a2p3-moisture` | the owl | "How could the moisture in the plants account for the difference you saw?", with the photo pair | **Delivered on the hosted site.** Draft wording | none |
| `orient-to-a-control` / `page-tour` | Hazbot | A wordless tour of the page's controls | Exists in the product; not yet a guidance move | `tour` |
| `surface-a-rival` / `sibling-sign` | one sibling | A sibling holds up a sign with a rival idea | Exists in the product; inventoried, not yet a guidance move | none |
| (triad) | three siblings | Each holds a different idea; the learner picks one to test | Exists in the product (`familyDeliberate`, `showSigns`); not in the guidance catalog yet | none |
| `debate-a-counterclaim` / `change-my-mind` | one sibling | A short "Change my mind" exchange | Exists in the product; inventoried | none |
| `tutor-conversation` / `partner-message` | the tutor window | ForeverLearning's own words, labelled as such | **Delivered on the hosted site** (Learn) | `learner_message` |

Targets the host can truthfully declare on this page: `graph-tab`, `graph-line`, `setup-button`, `thinking-box`,
`burned-region`. Operations it supports: `highlight`, `focus`, `tour`.

### Moments (triggers)

| Moment | Readable now | In Activity Player v1 |
|---|---|---|
| A run ends | Yes | Yes: `run_completed`, the one automatic trigger |
| The learner looks at the graph after a run | Yes | No |
| The learner answers, or puts away, an owl question | Yes | No |
| The learner writes in the thinking box / commits a claim | Yes (that it happened; not the words) | No |
| The learner asks for help | Not built on this page | Yes: a typed or textless help turn |

### What to leave to the learner

Which zone burned more and faster, and **why**. A tutor may ask what differs, where the evidence is, or how the
photos bear on it. It should not state that drier vegetation burns faster.

### Cautions from the curriculum mapping, for when more Wildfire pages are added

`a2p3` is the simple case. The mapping names six that are not, and each has a test in `scripts/wildfire-editions.test.mjs`:

| Task | The trap |
|---|---|
| 24 Wind | ForeverLearning's own worked example is **856** (page 164363, question `375087`). 830/855 specify a 20 mph run against still air; 856 is an open speed investigation. Do not enforce 20 mph on it, and do not send its identifiers with a 830/855 page. |
| 25 Terrain | Same page number, **different preset**: two fixed-terrain zones in 830/855, three shrub zones in 856. A zone ranking and an uphill/downhill comparison need different evidence. |
| 33 Suppression | In 856 the area comparison comes before the snapshot; do not require a prior snapshot there. |
| 34 Intensity | 830/855 want a paused red front; 856 wants a graph after a day and a circled zone. Final acreage supports neither. |
| 41 Risk | The 856 page with the **same title** ("Estimating risk", 164377) has no simulation. The nearest model page (A4P3, 164378) is a forecast, not three repeated trials. A resumed run is not another replicate. |
| 54 Future risk | 830/855 A5P5 relates to 856 A5P4; pages do not shift by a constant offset, and rule 54 was absent from the audited 830 build. |

## Crosswalk 2 · Flood `a2p1`

### Identity

| Field | Value |
|---|---|
| Hazbot address | `/?sim=flooding-model&page=a2p1` |
| Curriculum source | Concord sequence **678**, activity 12808 "Here Comes the Flood", page 154716 "Let it Rain" |
| Simulation | Flood Explorer; in the source page it is interactive `103719-MwInteractive` |
| Our task code | `F21` |
| Corresponding ForeverLearning task | **Unknown whether any exists** |
| Authored aim | Find how the amount of rain and the storm's duration together affect whether the town floods, holding the starting water level fixed |

### What the learner meets

| | Activity Player page (sequence 678) | Hazbot page |
|---|---|---|
| The model | Rain amount, storm duration, starting water level; a map and gauges | The same |
| Prompts | Four numbered widgets: the maximum acres flooded in a heavy, long storm (`22266`); which duration avoids flooding with rain and water level held fixed (`22269`); which other combinations flood (`22267`); how rain and duration affect the likelihood of flooding (`22268`) | A central question, claim cards, saved runs that can be attached to a claim, and a storyboard whose frames hold claims and runs. With the owl on, two draft questions |
| The instruction to hold a variable fixed | Written into the prompt ("Don't change these!") | **Not given.** Whether the learner controls variables is exactly what our `isolate` rule watches for |

### What the host can say about the investigation

- Each completed run's rain amount, duration and starting water level, and which changed since the previous run.
- Each claim: its ID, its version, whether it is committed, and which saved runs it cites. Never its words.
- The storyboard: which frames exist, which hold a claim, which runs sit on a frame, and what is still in the drawer.
- Not available on Flood: graph telemetry (there is no "opened the graph" signal).

### What can be put in front of the learner here

| Move | Presenter | Form | State on 18 Dec | Activity Player v1 equivalent |
|---|---|---|---|---|
| `wait` | none | silence | Delivered | `no_reply` |
| `indicate-evidence-shelf` | Hazbot | Attends to the saved-runs shelf when a committed claim cites nothing | Reviewed; decided and journalled, **not delivered** (only Wildfire's gesture is wired to delivery) | `highlight` |
| `invite-frame-comparison` | Hazbot | Attends to two contrasting frames on the storyboard | Reviewed; decided, not delivered | `highlight` |
| `ask-owl-q-f-a2p1-together` | the owl | "What do your trials suggest about how rainfall and duration work together?" at a claim commit | Selection tested on recorded investigations; **not yet driven in a browser** | none |
| `ask-owl-q-f-a2p1-combinations` | the owl | "Which other combinations flooded the town? Which did not?" with a flood photo, at a storyboard review | The same | none |
| `ask-which-run`, `ask-how-it-bears`, `ask-what-differs-across-frames` | the activity | Worded cards | Proposed wording; not delivered | none |
| sibling sign, triad, "Change my mind" | siblings | As Wildfire | Exist in the product; not guidance moves yet | none |
| `offer-a-resource` | the activity | A resource card with a module picture | Exists in the product; inventoried | none |
| tutor message | the tutor window | ForeverLearning's own words | Delivered locally (Learn); same code path as Wildfire | `learner_message` |

### Moments

| Moment | Readable now | In Activity Player v1 |
|---|---|---|
| A run ends | Yes | Yes |
| A claim is committed, revised, or has evidence attached or detached | Yes | **No** |
| The storyboard is edited | Yes | **No** |
| An owl question is answered or put away | Yes | No |

This is the page where the two contracts differ most: nearly everything that matters here happens at a claim or on
the storyboard, and v1 has a trigger for neither.

### What to leave to the learner

Whether duration matters once rain is fixed, and the general statement about the two together. A tutor may ask what
stayed the same between two runs, which run supports a claim, or what two frames show. It should not supply the
controlled comparison.

## Working inside the Activity Player contract

### How each of our pieces fits the contract as it is

| Our piece | Its place in Activity Player v1 | Who decides |
|---|---|---|
| A run ends | `run_completed`, the automatic trigger | Host raises it; **ForeverLearning decides** whether to reply |
| The tutor's words | `learner_message`, shown in the tutor window | ForeverLearning |
| Hazbot directs attention to a control | A `highlight` or `focus` directive on a target the host declared | ForeverLearning names the target; the host stages it (Hazbot goes and points, ladder rung 2) |
| A page tour | A `tour` directive over declared targets, with learner-controlled Next and Stop | ForeverLearning; the host checks every step |
| Silence | `no_reply`, recorded as a teaching decision | ForeverLearning |
| A typed question from the learner, or a press for help | The contract's learner-text and help turns | The learner starts it. **Not built on our side yet.** |
| Claim commits, storyboard edits | No trigger in v1 | **Stay local**: our own rules decide, as now |
| The owl's questions, sibling signs, the triad | No operation in v1 | **Stay local**: the host chooses them, and they are studied as a host condition |

This division already exists in the code as the **collaborative** mode: ForeverLearning interprets a completed run;
the local selector keeps claim and storyboard moments; one owner per opportunity, assigned before anything is sent.

### What "the host chooses the presenter" buys us

Inside v1, ForeverLearning can decide *that* attention should go to a target. Which character carries that out is
not in the contract, so it is ours to vary. That gives an experiment that needs nothing from ForeverLearning and
transfers directly to the Activity Player:

- the same `highlight` on the Graph tab, staged as a plain outline (the Activity Player's way), as Hazbot pointing,
  or as a sibling pointing;
- the same moment answered by a tutor message, or by a reviewed owl question chosen locally.

The move proposal's rule keeps this honest: *a host-selected character is evidence of host behaviour.* We record
who chose the target and who chose the presenter, separately, and never present a local choice as the partner's.

What we must not do to "fit": encode an owl question or a sibling as a fake target, or reuse `run_completed` for a
claim. The recorded test `family-action.proposed-extension.json` exists to show that such a disguise is refused.

### The whole ask, inside the paradigm

1. **An experimental Activity Player assignment**, separate from production, with a spending ceiling and synthetic
   identities. (Use of the producer name `concord.activity-player` for these tests is authorized by the owner.)
2. **Two task entries in the catalog's existing form**, from the crosswalks above: identifiers, the authored aim,
   the model, and the declared targets. Nothing in them is a new field.
3. **Confirmation of what is already there**: the release and schema version we should pin to; that
   `highlight`, `focus` and `tour` on our declared targets are acceptable; what the receipts must contain.

That is all. Three questions worth attaching, because the answers cost them nothing and shape our work:

- Which of the snapshot's **12 fields** does their tutor rely on? Today the two we drop for space are the learner's
  stated goal and its focus.
- Can a reply be **plain text**, and what governs **latency**? (Learn replies used Markdown and took 19 to 53 s.)
- Does the assigned release use **NTO-informed guidance or MTM findings**, and how do we learn which version is active?

### Later, only if they invite it

These are the move proposal's extensions. They are recorded so the direction is clear, not as requests:

- more triggers (a claim committed, a storyboard edited, an owl question answered);
- choosing one of several offered moves by ID, without a required message;
- a registered vocabulary of resources and presenters;
- a registered teaching brief per task;
- research records for suppressed and silent turns.

Each maps to something we can first try locally (next section but one), so that if ForeverLearning does take one
up, we arrive with a working host, traces, and a measured reason for it.

## Using what we have: Hazbot, the siblings, the triad, the owl

Inside the current contract the division is: **ForeverLearning decides whether to act and where attention should
go; the host decides who carries it out, and keeps the moments and actors the contract has no word for.** So Hazbot
is the one actor ForeverLearning can direct today (through `highlight`, `focus` and `tour`); the owl, the siblings
and the triad are local moves, chosen by our own rules and compared as host conditions. If a move menu is ever
agreed, the same table says what each actor would need to be on it.

| Actor | What it is good for | What must be true before we offer it (locally now; on a partner menu later) |
|---|---|---|
| **Hazbot** | Wordless direction of attention: a control, a line on the graph, a region of the map, a shelf, a frame | The target exists and is declared. Already true for the Graph tab and Setup on Wildfire. Flood's two gestures need wiring to delivery. |
| **The owl** | One reflective question, optionally with a picture, that the learner may answer in writing or put away | The question is on the allowlist with its boundary and evidence needs. Four drafts exist. Wording review is the gap. |
| **One sibling** | A rival idea, held up as a sign, that the learner can test or dismiss | The sign's idea is an approved statement for that page; one sibling at a time; never a second sibling after a refusal |
| **The triad** | Three different ideas at once, when the learner has no claim yet or has only one explanation in view | An approved triad exists for the page (the product has them for Wildfire and Flood); it is offered at most once per page visit |
| **"Change my mind"** | A learner-opened debate with one sibling | Learner-initiated only, as the proposal says; not on an automatic menu |
| **The tutor window** | ForeverLearning's own words, labelled as theirs | The three display obligations are met (it says it is an AI tutor; a way to flag a reply; a response to safety levels). **Not met today.** |

Two rules that hold in either arrangement:

- **One presenter per opportunity.** If the chosen move cannot be staged (the sibling is absent, the target has
  gone), nothing is shown in its place.
- **ForeverLearning's generated words appear only in the tutor window.** A question the owl asks is always one of
  ours, by ID.

## Where NTO and MTM fit

The move proposal distinguishes three kinds of codes, and the distinction is the useful part:

| Code | Describes | Example | Sent to ForeverLearning? |
|---|---|---|---|
| Activity Player operation | Interface behaviour | `highlight`, `tour` | Yes, it is their contract |
| Hazbot move ID | One reviewed, executable move | `ask-owl-q-w-a2p3-moisture` | Yes, as an opaque option |
| NTO code | A tutoring act, intended or observed | `PROMPTING_SELF_EXPLANATION` | **No. Never as an instruction.** |

**NTO now.** We hold a crosswalk from 14 Concord move headings to NTO codes (`nto-crosswalk.csv`), marked
"Proposed" or "Conditional". In the move catalog, four worded realizations carry an intended NTO code; every
wordless gesture correctly carries none (a silent point is not an utterance). The four owl questions carry none
yet. My proposed coding, unreviewed:

| Question | Intended NTO code | Why |
|---|---|---|
| `q-w-a2p3-difference` | `PROMPTING_NEXT_STEP` | Asks the learner to locate an observation |
| `q-w-a2p3-moisture` | `PROMPTING_SELF_EXPLANATION` | Asks the learner to connect evidence to a cause |
| `q-f-a2p1-together` | `PROMPTING_SELF_EXPLANATION` | Asks for the relation the trials support |
| `q-f-a2p1-combinations` | `PROMPTING_NEXT_STEP` | Asks which further cases to bring |

The use of NTO is **measurement on both sides of the exchange**: the act we intended when a move was chosen, and the
act an independent coder finds in what was actually said (by our question, or by ForeverLearning's reply). Kept
apart, they let us say "the tutor was offered a self-explanation prompt and a next-step prompt, chose X, and what it
then wrote was coded Y". That is a claim about teaching, where "it chose option p3" is only a claim about a menu.

**MTM later.** We have no access to the MTM corpus and used none of it. What MTM could give, when reviewed findings
exist, is a prior over *which act tends to be followed by productive work in which situation*. That could inform
how our local selector ranks otherwise-eligible moves, and what a teaching brief recommends. It should never
become a rule that fires on a code. Nothing in this pilot needs raw MTM sessions.

## What we can do before asking

Everything here needs only what we hold today. The first group makes us a well-behaved Activity Player client, so
the ask is small and the first live turn is likely to work. The second group is our own experiment, which needs
nothing from ForeverLearning at all.

**To conform (before the ask):**

1. **Review these crosswalks.** The 855 correspondences for Wildfire are now filled in from the curriculum mapping;
   Flood's are not (no mapping exists for sequence 678). A curriculum reviewer checks the aims and "what to leave to
   the learner"; the catalog's field values (catalog version, content hash, task ID) come from ForeverLearning.
2. **Re-pin to the contract as it is now.** Our schemas are pinned at report-service `a766973b` (17 December).
   ForeverLearning is changing this code; re-validate our packets and replies against the current commit and
   record every difference before any live turn.
3. **Wire the collaborative mode to a live transport**, behind the same server gates as the Learn route (reviewer
   code, live flag, budget, ledger). Today that mode runs on recordings only.
4. **Stage real directives in the page.** A `highlight` or `focus` on a declared target goes through the same
   bounded ladder start the pilot gesture uses; a `tour` through the existing page tour, with Next and Stop.
   Receipts are already produced offline; produce them live.
5. **Build the two learner-started turns the contract already has**: a typed question and a press for help, in the
   tutor window. Without them ForeverLearning can only ever speak after a run.
6. **Meet the display obligations** in the tutor window (it says it is an AI tutor; a way to flag a reply; a
   response to safety levels) and add a waiting state.
7. **Declare only what is true.** Check each target in a browser on each page; Flood has no graph signal and must
   not declare one.

**Our own experiment (no ask needed):**

8. **Vary the presenter of the same directive**: outline only, Hazbot pointing, a sibling pointing. Journal who
   chose the target and who chose the presenter.
9. **Put a sibling sign and a triad into the local catalog** for Wildfire `a2p3`, with a boundary and evidence
   needs, as the owl's questions have. They exist in the product but are not guidance moves yet.
10. **Wire Flood's two gestures to delivery and drive Flood `a2p1` in a browser.** Only Wildfire's gesture is
    delivered today, and Flood's questions have never been seen on a real page.
11. **Get the words reviewed**: four questions, "Not now", the pictures' descriptions, the tutor window's labels,
    the sibling ideas.
12. **Give Learn the context it lacks and re-run the trial** (a grade band, a factual description of the run). It is
    our only live evidence of how much context changes a reply, and it costs cents.
13. **Prototype the move menu with a stand-in chooser**, locally and clearly labelled as not the partner. This is
    the proposal's first extension, kept warm: if ForeverLearning later asks what we mean, we can show it running.

### NTO and MTM work to do first

| Build | Why it comes before the ask |
|---|---|
| **An intended NTO code on every worded move and question**, reviewed, in the catalog | So each menu option has a stated teaching purpose we can report and compare |
| **Intended code in the journal and the reporting join** | So "what was offered, what was chosen, what was intended" is one table |
| **An independent coding pass over what was actually said**: start by hand on the four live replies we have, with two coders and a written rubric; record agreement | Establishes whether the taxonomy can be applied reliably to this tutor's replies at all. If two people cannot agree, nothing downstream of NTO is trustworthy. |
| **A held-out set of synthetic opportunities** (the 21 replay fixtures are the start), each with the acts a reviewer would accept and the ones they would not | Gives a fixed yardstick to run a baseline release, a release with our brief, and our local selector against |
| **The comparison table's shape**: opportunity × teaching shape × move × intended act × observed act × what the learner did next | So MTM findings, if they come, have somewhere to go; and so we can state precisely what we would want from Cornell |

What not to build: a rule that picks a move *because* of its NTO code, or any use of MTM as if it measured
effectiveness. Frequency in a corpus is not evidence that a move helps.

## The shortest version of the ask

> We have built an experimental host that speaks the Activity Player contract as it stands: it raises a completed
> run, checks and stages your highlights and tours with a robot character, shows your message in a labelled window,
> and returns receipts. It has run against your recorded examples only. We would like to try it live with synthetic
> learners on two pages we have described in your catalog's form. For that we need an experimental assignment and
> two task entries. We are not asking for any change to the contract.
