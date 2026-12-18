# Hazbot external engine API guide

This guide is for a developer, and the coding assistant they use, who will build an **external learner model and
pedagogical engine** that reads what a student does in hazbot and proposes what the guide character, Hazbot, or the
page should do next. It assumes you have never seen this repository. Read it top to bottom once; after that, section
11 ("Quick reference for LLMs") holds every enum and limit in one place.

**What this guide describes.** Repository `https://github.com/chaddorsey/skills-assess`, branch **`ux031`**, commit
**`88eb099c`** (the build deployed at `https://skills-assess.pages.dev`). Every path below is relative to the
repository root. Where a completion note under `docs/completion/` disagrees with the code, the code at this commit was
used, and the disagreement is listed in section 9.4.

**How to read claims here.** Every constant table is copied from the named source file. "Tested" means a vitest file
under the named path asserts the behaviour. "Not determined" means this guide's author could not establish it from the
code; such items are collected in section 9.

---

## Contents

1. Orientation: the pieces, the data flow, a glossary, what you can and cannot do
2. Reading I: the evidence record
3. Reading II: Facts and LearnerState
4. Reading III: the engine snapshot (wildfire), the flood snapshot, the claims part
5. Driving I: proposals (intent form, actions form, statements, picks, words)
6. Driving II: rejection codes, what is recorded, the ladder, budgets, the action vocabulary
7. Integration paths that exist today
8. Rules of the house
9. Not built yet, gaps, and disagreements
10. File map
11. Quick reference for LLMs

---

## 1. Orientation

### 1.1 The pieces

hazbot is a web page (`apps/activity`) that embeds one of several third-party educational simulations in a frame and
adds, around it, a guide character (Hazbot, an animated avatar), page cards, a "thinking box" / notebook where the
student writes claims, and optional "family" characters (siblings who hold signs). Simulations are chosen with the URL
parameter `sim`:

| `sim=` value | Simulation | Built-in pedagogical engine | External proposal path today |
|---|---|---|---|
| `wildfire-model` (the default when `sim` is absent) | Concord's Wildfire model | Yes: the causal engine (`engine=causal`), active only on pages `a2p3`, `a2p4`, `a2p5` | Yes: `createExternal` (in code), `window.__hazbot.engine.propose()` (debug handle), recorded files `model=recorded:<name>` |
| `flooding-model` | Flood model | No engine. A rules "situations" table (`situations=1`) and a separate "flood external" for recorded picks | Recorded files only (`claims=1` + `model=recorded:<name>`), plus `window.__hazbot.floodChooser.propose()` in that mode |
| `evolution-readiness` | Evolution Readiness | No engine. Situations rows (rules), marked PROPOSED in code comments | None found |
| `lab` | The Lab water model | No engine. Situations rows (rules), PROPOSED | None found |
| `connected-bio-spaces` | Connected Bio | No engine | None found |

Sources: `apps/activity/src/sims/index.ts` (`DEFAULT_SIM_KEY = WILDFIRE_KEY`), `apps/activity/src/features/engine.ts`
(`chooseEngine`, `mountEngine`, `mountSituations` exported as `mountFloodChooser`), `apps/activity/src/engine/state/pages.ts`
(`INQUIRY_OF_PAGE`), `apps/activity/src/engine/index.ts` line ~733 (the "inactive on this page" note).

A page within a simulation is chosen with `page=<id>` (for example `page=a2p3`); without it the simulation's first page
opens (`apps/activity/src/sim-frame.ts`, `resolveFrame`).

### 1.2 The data flow

```
 simulation (iframe) ──events──►┐
 student on our page ──────────►│  EVIDENCE RECORD (append-only, gap-free seq; one per browser per sim,
 every action toward the student►│   or per user when users=1 / user=<id>)
                                 │
                                 ▼
                   FACTS  (deriveFacts: per-page fold, code only)
                                 ▼
                   LEARNER STATE (deriveState: process axis, reasoning axis, claim, noticing, help)
                                 ▼
          ┌──────── built-in POLICY (wildfire causal policy) chooses an INTENT
          │                      │
          │   ENGINE SNAPSHOT ◄──┘ (same facts + state + budget + menu, plain JSON)
          │        │
          │        ▼
          │   EXTERNAL SOURCE reads snapshot(), answers propose(proposal)
          │        │   (validateProposal: shape, menu, words rules, Hazbot-speech, pick)
          ▼        ▼
     SUPPORT LADDER (rungs 0-7, budget, quiet interval)        or   actions (all or nothing)
                     │                                                    │
                     └─────────────► DISPATCHER (the single gate) ◄───────┘
                                     validate → permission(source) → realise → record
                                     every request ends as exactly one record entry
```

With `model=` in the URL on wildfire, the built-in policy is switched off and only proposals act
(`apps/activity/src/features/engine.ts`: `policy: model.kind === "none"`). Without `model=`, the policy acts and a
proposal sent through the debug handle shares the same ladder and budget.

### 1.3 Glossary

| Term | Meaning |
|---|---|
| **rung (page)** | **Two different things are called "rung".** The `rung` field on every evidence entry, `Facts.rung`, `LearnerState.rung`, `EngineSnapshot.page.rung` and `RecentDecision` context mean a **simulation page id**, e.g. `"a2p3"`. Source comment: `packages/contracts/src/engine.ts` lines 14-18. |
| **ladder rung** | A step 0-7 on the **support ladder** (how much help is given). Spelled `ladderRung` on evidence entries and `rung` inside an `Intent` / proposal. Type `LadderRung`, table `LADDER_RUNGS`. |
| evidence record | The append-only list of `EvidenceEntry` objects (section 2). |
| seq | An entry's 1-based, gap-free sequence number; continues across reloads and page changes. |
| actor | Who caused a stream event: `student`, `hazbot`, `activity` (`ACTORS`). |
| assistance state | The help a piece of student evidence was produced under (`ASSISTANCE_STATES`). |
| intent | What a support is for (`INTENT_NAMES`), with an engine target and a starting ladder rung. |
| engine target | Something a student can notice or use (`ENGINE_TARGET_IDS`), not a place on screen. |
| dispatcher target | A place on screen for an action (`Target`: anchor, surface, region, graph). |
| episode | One run of supports on one target, climbing rungs until uptake, timeout or supersession. |
| uptake | The target's test came true (student did the thing): outcome `taken`; else `timed-out` or `superseded`. |
| source | Who asked the dispatcher for an action: `script`, `rules` (our policy and rules), `model` (an external proposer). |
| statement | An approved short sentence about an idea (ids like `ST-W-013`, `ST-F-005`); posed on a card, answered agree / disagree / wonder / opinion. |
| idea target | A statement id used as a proposal target (wildfire: `IDEA_TARGET_IDS`). |
| claim (claims map) | In the claims framework, a claim is one approved statement the map tracks; "within reach", "menu" and "pick" refer to it (section 4.4). |
| page switch | A URL parameter that turns a feature on, e.g. `claims=1`. Many are added by a defaults profile (section 7.0). |
| debug handle | `window.__hazbot`, an object the page installs for tests. It is present on the deployed build (`docs/DEPLOY-CLOUDFLARE.md`, "What the public repo shows"). |

### 1.4 What an external engine can and cannot do today

Can (all in-page, no network transport exists):

- Read the wildfire **engine snapshot** (`EngineSnapshot`): facts, learner state, budget, open episode, recent
  decisions, the closed menu, optionally the idea state and the claims part.
- Read the raw **evidence record** (in page: `window.__hazbot.record()`; over HTTP for a shared user: section 7.3).
- Propose on wildfire: **one intent** from the closed menu (with optional words shown by the page's card at ladder rung
  6 or 7), **an approved statement by id** (posed on the card with its approved words), or **1-8 actions** of tier
  indicate / view / annotate; optionally with a **pick** from the claims menu.
- On flood, only through a **recorded file** (or the debug handle in that mode): pointing actions and statement posings,
  each with a required pick; wordless flood ladder episodes behind `flood-ladder=1`.

Cannot:

- Make Hazbot speak (`say` is refused, code `hazbot-speech`), set the prompt area, change pages, gate (cover/hold) or
  operate the simulation: `gate`, `operate` and `edit` tiers are off for source `model` (`DEFAULT_PERMISSIONS`).
- Ask its own questions through the engine's question card: intent `elicit` is refused by the ladder
  (`invalid-request`).
- Bypass the budget (6 interventions per page visit), the 20 s quiet interval, the one-open-episode rule, or the
  run-in-progress rule (rungs above 2 refused while a run is open).
- Write anything into the record except through these paths (every outcome is recorded by the page).
- Reach any simulation other than wildfire through `createExternal`.

---

## 2. Reading I: the evidence record

### 2.1 The entry envelope

Every entry has these three fields (`packages/contracts/src/evidence.ts`, `EntryBase`) plus `kind`:

| Field | Type | Meaning |
|---|---|---|
| `seq` | integer ≥ 1 | Gap-free, starting at 1, continuing across reloads and rung changes. |
| `at` | number | Milliseconds since the epoch, stamped when appended. |
| `rung` | string or null | The **page** id current when appended; null before the first page is entered. |
| `kind` | string | One of `EVIDENCE_KINDS` (below). |

Many student-authored kinds also carry the **assistance stamp** (`AssistanceStamp`): `assistance` (an
`AssistanceState`) and `supportSeq` (the `support` entry that set it, or null; always null for `unaided`).

The record is one JSON object per line when exported (`apps/activity/src/evidence/export.ts`, `exportJsonl`), and
`exportWithContent` appends content lines `{"content": <item>, "piece": <piece>, "value": <value>}` (a content line
never has `kind`).

Real lines (from `fixtures/wildfire-model/engine/ran-defaults.jsonl` and `fixtures/wildfire-model/engine/fair-test-drought.jsonl`):

```jsonl
{"seq":1,"at":1795154101500,"rung":null,"kind":"session","sessionId":"fixture-ran-defaults","persisted":false}
{"seq":2,"at":1795154103000,"rung":"a2p3","kind":"rung","enteredRung":"a2p3"}
{"seq":4,"at":1795154109000,"rung":"a2p3","kind":"student-event","name":"SparkPlaced","data":{"x":0.25,"y":0.5,"elevation":600},"actor":"student","causeSeq":null,"assistance":"unaided","supportSeq":null}
{"seq":9,"at":1795154122500,"rung":"a2p3","kind":"elicitation","questionId":"q-trying","format":"short-question","question":"What were you trying to find out?","response":null,"assistance":"prompted-neutral","supportSeq":null}
{"seq":10,"at":1795154124000,"rung":"a2p3","kind":"elicitation","questionId":"q-trying","format":"short-question","question":"What were you trying to find out?","response":{"choice":null,"text":"how fire spreads"},"assistance":"prompted-neutral","supportSeq":null}
{"seq":11,"at":1795154128500,"rung":"a2p3","kind":"thinking","box":"think","version":1,"previousSeq":null,"text":"If I increase drought, then spread will increase","because":"dry plants burn","frame":{"variable":"drought","outcome":"spread","direction":"increase"},"evidence":[],"ideaSource":"student","kept":false,"assistance":"unaided","supportSeq":null}
{"seq":15,"at":1795154139000,"rung":"a2p3","kind":"support","intent":"notice","target":"graph-tab","ladderRung":1,"source":"rules"}
{"seq":16,"at":1795154140500,"rung":"a2p3","kind":"uptake","supportSeq":15,"outcome":"timed-out"}
```

Entries written before the engine existed lack `actor`, `causeSeq`, `assistance`, `supportSeq` on stream events; the
app's reader upgrades them to `student` / null / `unaided` / null (`apps/activity/src/evidence/upgrade.ts`).
`packages/reporting/src/record.ts` `parseRecordJsonl` does NOT upgrade them.

### 2.2 Every evidence kind

`EVIDENCE_KINDS` (in this order) from `packages/contracts/src/evidence.ts`. Fields listed are in addition to the
envelope. "Stamp" = carries `assistance` and `supportSeq`.

| # | `kind` | Fields | Meaning |
|---|---|---|---|
| 1 | `session` | `sessionId` string; `persisted` boolean; `sim?` string (absent = `wildfire-model`) | A page load. `persisted: false` when browser storage was unavailable. |
| 2 | `student-event` | `name` string; `data` unknown; `frame?` string (a companion simulation's key, e.g. `"lab"`; absent for the page's own); `actor` (`ACTORS`); `causeSeq` number or null; stamp | One event from a simulation's log stream (e.g. `SimulationStarted`, `SimulationEnded`, `SparkPlaced`, `ChartTabShown`), or the page's own `ModelShown` (data `{from, to}`). `actor: "hazbot"` with `causeSeq` = the `action-dispatched` entry when Hazbot caused it. |
| 3 | `action-dispatched` | `source` (`SOURCES`); `action` (an `Action`) | The dispatcher accepted and realised an action. |
| 4 | `action-rejected` | `source` string; `action` unknown (as received); `code` (`REJECTION_CODES`); `reason` string | The dispatcher, or a proposal check, rejected a request. A proposal rejection has `action: {proposal: <bounded copy>}` and `reason` beginning with the proposal code (section 6.2). |
| 5 | `action-expired` | `source`; `action`; `dispatchedSeq` | A dispatched action expired. |
| 6 | `hold-released` | `holdSeq`; `anchor`; `until` | A hold ended because its predicate came true. |
| 7 | `hold-expired` | `holdSeq`; `anchor`; `maxMs` | A hold reached its time limit. |
| 8 | `rung` | `enteredRung` string | A page was entered (a page visit starts). |
| 9 | `abandoned` | `startedSeq` | A run was started then restarted or reloaded before it ended. |
| 10 | `thinking` | `box` (`think`\|`maybe`); `version`; `previousSeq`; `text`; `because`; `frame` (`{variable, outcome, direction}` or null); `evidence` (`EvidenceRef[]`); `ideaSource` (`IDEA_SOURCES`); `kept` boolean; `starter?` (`{variable, outcome, direction}` ids, non-wildfire); `claim?` (`claim-<n>`); `form?` (`think`\|`claim`); `from?` (a `claim-<n>` or an approved statement id); `removed?: true`; stamp | One saved version of one box of the thinking box / one claim card. `kept: true` = "I still think this". Free text is stored, never interpreted. A "pinned statement" is version 1 with `text: ""` and `from` a statement id. |
| 11 | `elicitation` | `questionId`; `format` (`ELICITATION_FORMATS`); `question` (words shown); `response` (`{choice, text}` or null); stamp | A question and its answer: two entries sharing `questionId` (asking: `response: null`). |
| 12 | `support` | `intent` (`INTENT_NAMES`); `target` (engine target, idea target, flood idea/ladder target, Lab ladder target); `ladderRung`; `source` (`SOURCES`); `presenter?` (`hazbot`\|`activity`\|`sibling`); `words?` (the sentence the page showed at rung 6/7); `decisionKey?` (`"<row>:<triggerSeq>"`, policy decisions only) | One ladder rung realised on one target. A climb is several. |
| 13 | `uptake` | `supportSeq`; `outcome` (`UPTAKE_OUTCOMES`) | How a support ended. |
| 14 | `intent-refused` | `intent`; `target` (engine target); `reason` (a `LadderStartRefusal` or engine budget reason) | An intent could not start. **Has no `source` field**: a model's and the policy's refusals look alike. |
| 15 | `sign-pick` | `actor: "student"`; `sibling`; `slot`; `idea` or null; `text`; `shownSeq` or null; stamp | The student picked a sibling's sign. |
| 16 | `statement` (posing) | `statementId`; `words` (frozen as posed); `response: null`; `supportSeq` or null; `presenter` (`hazbot`\|`activity`, or `sibling` with `sibling` and `shownSeq`) | A statement put to the student. No stamp. |
| 16 | `statement` (answer) | `statementId`; `posedSeq`; `response` (`agree`\|`disagree`\|`wonder`\|`opinion`); for agree/disagree `evidence` (non-empty `EvidenceRef[]`) and `prediction: null`, or `evidence: []` with `noEvidence` (`NO_EVIDENCE_REASONS`); for wonder `evidence` and `prediction` (`{text, frame}` or null); for opinion neither field; `certainty?` (`CERTAINTIES`); stamp | An answer. The latest answer to a posing is the highest seq. No field is a verdict. |
| 17 | `time-course` (flood) | `sim: "flooding-model"`; `actor: "activity"`; `endedSeq`; `points`; `holes`; `nonFinite`; `areaUnit: "acres"`; `areaFactor`; `gaugeUnit: "feet"`; `gaugeFactor`; `decimals`; `area` (number\|null)[]; `gauges` ((number\|null)[])[]; `readAt?` (`pause`\|`cut`) | A flood run's series read from the simulation (only with `facts=1`; pause/cut reads with `tiers=1`). |
| 17 | `time-course` (Lab) | `sim: "lab"`; `actor: "activity"`; `endedSeq`; `readAt` (`LabReadPoint`); plus `LabStateRead` fields (`packages/contracts/src/sims/lab-facts.ts`) | One read of the Lab model's state. |
| 18 | `opening` | `openingId`; `phase` `shown` (+`form`), `answer` (+`shownSeq`, `questionId`, `question`, `text`, `version`, `previousSeq`, stamp), or `dismissed` (+`shownSeq`) | The pre-simulation opening. |
| 19 | `tour-words` | `anchor`; `from` (`TOUR_WORDS_FROM`); `rows` (wording row ids) | A page tour showed approved (or draft) words beside a control. |
| 20 | `saved` | `item`; `itemKind` (`run`\|`moment`); `sessionId`; `startedSeq`; `pausedSeq` or null; `page`; `pieces` (`CONTENT_PIECES`); `reproducible`; `reason` or null; `frame?`; stamp | The student saved a run or moment. Item ids: `run:<sessionId>:<startedSeq>`, `moment:<sessionId>:<startedSeq>:<pausedSeq>`. |
| 21 | `unsaved` | `item`; stamp | Removed from the shelf. |
| 22 | `attachment` | `op` (`attach`\|`detach`\|`keep`); `item`; `stance` (`supports`\|`against`); `thinkingSeq`; stamp | A saved item tied to a claim's wording. |
| 23 | `storyboard` | `curriculum`; one `StoryboardOp` (`op` in `STORYBOARD_OPS`, with its fields) | One storyboard edit (only with `storyboard=1`). |
| 24 | `replay` | `item`; `op` (`opened`\|`sought`\|`checked`\|`closed`); `tick`; for `checked`: `result` (`exact`\|`differs`), `digest`, `engine {family, major}` | The replay viewer. |
| 25 | `cmm-turn` | `posedSeq`; `statementId`; `who` (`student` or a sibling id); `move` (`CMM_MOVES`) or null; `text` or null; `cited` (`EvidenceRef[]`); `said?` (a sibling turn's own words) | One turn of a "Change my mind" session (`cmm=1`). |
| 26 | `question-set` | `source` (`activity`\|`chosen`\|`written`); `activity` or null; `text` or null; `variables?` | The central question in force on a page. |
| 27 | `claim-attached` | `claim`; `target` (`question` or `subq-<n>`); `thinkingSeq`; `runs` number[]; `items` (`{item, stance}`[]) | A claim attached to the question or a sub-question. |
| 28 | `claim-detached` | same as `claim-attached` | Taken off. |
| 29 | `sub-question` | `subQuestion` (`subq-<n>`); `text` | A sub-question the student wrote. |
| 30 | `context` | `deckId`; `phase` `shown` (+`form`, `trigger`) or `dismissed` (+`shownSeq`, `reached`, `of`) | Context slides (`context=1`). |
| 31 | `note` | `item`; `text` or null; `field?: "title"` | The student's note (or title) on a saved item. |
| 32 | `rationale` | `stanceSeq`; `question`; `text`; `version`; `previousSeq`; stamp (always `prompted-neutral`, `supportSeq: null`) | A reply to "Why?". |

`EVIDENCE_KINDS` has 32 values; the table numbers `statement` and `time-course` once each with their variants.

`EvidenceRef` (`packages/contracts/src/engine.ts`): `{kind:"run", run}` (1-based completed run number),
`{kind:"runPoint", startedSeq, atSeq}` (an unfinished run), `{kind:"graph"}`, `{kind:"snapshot"}` (reserved, no
fields), `{kind:"item", item}` (a saved item id).

### 2.3 Privacy properties of the record

- No names, accounts or emails are part of any entry type. User ids (when users are on) are three words and two digits
  and are not stored in entries (`apps/activity/src/users/id.ts`: "An id carries nothing about a person").
- **The record does hold the student's free text verbatim** (thinking box, elicitation answers, opening answers,
  rationale, notes, `cmm-turn` text, statement predictions). A student can type their own name; nothing detects it.
  The snapshot (section 4) cuts every string to 280 characters and drops answer text; the raw record does not.

---

## 3. Reading II: Facts and LearnerState

Both are wildfire's, derived per page by `deriveFacts(entries, rung)` (`apps/activity/src/engine/facts/`) and
`deriveState(entries, facts, rung)` (`apps/activity/src/engine/state/`). Both are null in the snapshot on a page the
causal policy does not support. Types: `packages/contracts/src/engine.ts`. Field-by-field reasoning:
`docs/completion/E3.md` (facts) and `docs/completion/E5.md` (state).

Rules stated in the contract for both: plain JSON; every number is a count, index, seq, run number, ladder rung or a
measurement copied from the simulation, **never a score, mean or weighted sum**; "not observed" is absence (empty list,
`status: "not-observed"`, or null), never a low value; `false` means "determined, and no"; an undeterminable fact is
`null` with a neighbouring `undetermined` string.

### 3.1 Facts (top-level keys, `FACTS_KEYS`)

| Key | Type | Meaning |
|---|---|---|
| `rung` | string\|null | The page these facts are about. |
| `targetVariable` | `FrameVariable`\|null | The variable the page asks about (`drought`, `wind-speed`, `terrain`, `spark-position`, ...). |
| `runs` | `RunFacts[]` | Completed runs: `run`, `startedSeq`, `endedSeq`, `setup` (zones with terrain/vegetation/drought labels and a researcher code like `"Ps1"`, wind `{speed, direction, mph}`, sparks with `position` `top`\|`bottom`\|`neither`\|`unknown`, `oneSparkPerZone`), `zonesDifferOn`, `fairTest` (`target`, `targetVaried`, `alsoVaried`, `fair`, `undetermined`), `atStartingState`, `differsFromPreviousOn`, `repeatOfPrevious`, `identicalInARow`, `level2` (`letter` N/O/I/M upper or lower, `marker` `=`\|`*`\|`+`\|null, `symbol`), `outcome` (reason, durations, per-zone burned acres/percentage/burn rates, towns, `mostBurnedZone`, `fastestZone`), `graphAfter` (`SeenFact`). |
| `abandoned` | `AbandonedRunFacts[]` | Runs cut short: `startedSeq`, `endedSeq`, `endedBy`, `setup`, `outcome`\|null. |
| `inProgress` | `{startedSeq, setup}`\|null | A run open now. |
| `codes` | `RunCodesFacts` | Researchers' run codes: `level2`, `level3` strings, `streaks` (`E`\|`C`\|`c`), `simGroup` 0-4, `ecGroup` 0-4 (category labels, not scores). |
| `coverage` | `CoverageFacts` | Target values used / available, fair-test runs, confounded runs, runs at starting state, values used per zone variable. |
| `view` | `ViewFacts` | Graph and vegetation key panels (shown by whom, open now), setup panel counts, speed changes; `camera` is always null (not logged). |
| `supports` | `SupportFact[]` | `supportSeq`, `intent`, `target`, `ladderRung`, `source`, `outcome`\|null, `uptakeSeq`\|null. |
| `elicitations` | `ElicitationFact[]` | `questionId`, `askedSeq`, `answeredSeq`\|null, `supportSeq`\|null. |
| `thinking` | `{think, maybe}` each `ThinkingFacts`\|null | Latest version of each box: `seq`, `version`, `text`, `because`, `frame`, `evidence`, `ideaSource`, `assistance`, `completedRunsSince`, `bearing` (does the last run bear on the frame, and does it agree). |

### 3.2 LearnerState (top-level keys, `STATE_KEYS`, plus optional `ideas`)

| Key | Meaning |
|---|---|
| `rung`, `inquiry`, `targetVariable` | The page, its inquiry type (`causal` on a2p3/a2p4/a2p5), its variable. |
| `process` | `phases` (`generating`, `transforming`, `arguing`: lists of observed `PROCESS_FACTS` each with `seqs`), `abandonedRuns`, `investigation` (`inquiry: "causal"`, `wellFormed` true/false/null, `fairTestRuns`, `gaps` from `INVESTIGATION_GAPS` each with `phase` and `seqs`, `undetermined`). **The process axis resets per page.** |
| `reasoning` | `dimensions` (`materials`, `space`, `time`: `observed`\|`not-observed` with sources), `links` (framed claims linking two dimensions), `warrants`: `controlled-comparison` and `converging-evidence` (`available`\|`not-available`), `back-from-outcome` and `analogy-and-limits` (always `not-observable`, with a reason). |
| `claim` | Null until the `think` box is saved; else `current` (latest version with its text verbatim), `latestRelevantRun`, `sinceCurrent`, `history`. |
| `noticing` | Per `NOTICING_TARGET_IDS`: `status` `done` (with `first`, `firstByStudent`, `latest` observations), `not-observed`, or `not-observable` (with `reason`), plus `highestRungReached` / `lastRungReached` (ladder rungs). |
| `help` | `supports`, `elicitations` (as in facts). |
| `evidence` | Every seq referred to above: `seq`, `kind`, `actor`, `assistance`, `supportSeq`, and (in the snapshot) `event` = the stream event name. |
| `ideas` (optional) | Present only when derived with a statement table. Per node id: `{status:"not-observed"}` or `{status:"observed", items}`; items are `{kind:"response", seq, page, assistance, polarity, statementId}` or `{kind:"shown-by", seq, page, assistance, polarity:"neither"}`. Polarities: `IDEA_POLARITIES`. No student text. |

`LearnerState.cards` (per-card reading under `cards=1`) exists but is **not** part of the snapshot
(`apps/activity/src/engine/external/snapshot.ts`, `snapshotState` drops it).

---

## 4. Reading III: snapshots

### 4.1 The wildfire engine snapshot (`EngineSnapshot`)

Built by `buildSnapshot` (`apps/activity/src/engine/external/snapshot.ts`), returned by `External.snapshot()` and by
`window.__hazbot.engine.snapshot()`. JSON Schema (draft 2020-12, `$id` `hazbot-engine-snapshot.schema.json`):
`apps/activity/src/engine/external/snapshot.schema.json`, generated from `snapshot-schema.ts`.

| Key | Type | Meaning |
|---|---|---|
| `schemaVersion` | `1` | `SNAPSHOT_VERSION`. |
| `takenAt` | number | The record's clock (ms since the epoch) when taken. |
| `page` | `{rung, inquiry, supported}` | Page id or null; `causal`\|`forecasting`\|`mitigation`\|null; whether the causal policy supports the page (if false, `facts` and `state` are null). |
| `facts` | `Facts`\|null | Section 3.1. |
| `state` | `SnapshotState`\|null | `LearnerState` with `evidence[].name` renamed `event`, without `cards`, and with `ideas` only when the external was created with a statement table (the live page always passes one: `features/engine.ts` gives `statements: WILDFIRE_STATEMENT_POLICY`). |
| `budget` | object | `interventionsRemaining` = max(0, `maxInterventions` − `interventionsStarted`); `interventionsStarted` = ladder episodes started (counted ones) + questions the engine asked on this page visit; `maxInterventions` (6); `minQuietIntervalMs` (20000); `lastEpisodeEndedAt` (ms or null); `runInProgress`. |
| `openEpisode` | object\|null | `{id, intent, target, source, startRung, ceiling, rung, phase}`; phase `realising`\|`waiting`\|`ended`. An open episode on an idea target (a statement) is reported as null. |
| `openQuestion` | string\|null | The id of the engine's open question card. |
| `recentDecisions` | `RecentDecision[]` | Last 10 (`SNAPSHOT_RECENT_MAX`) on this page, oldest first: `{seq, kind: "support"\|"refused"\|"question", intent, target, ladderRung, source, reason}`. Supports on idea targets are omitted. No text. |
| `menu` | object | `intents` (all 15 `INTENT_NAMES`), `targets` (the 6 `ENGINE_TARGET_IDS`), `rungs` `[0..7]`, `series` (`zone1`, `zone2`, `zone3`). The same on every page. |
| `truncatedPaths` | string[] | JSON paths of strings cut to 280 characters. |
| `claims` (optional) | `ClaimsSnapshot` | Present only when created with a claim table (live page: only with `claims=1`). Section 4.4. |

**Schema strictness.** The envelope is exact (every key, type, enum, no extra keys). `facts` and `state` are checked
only for their top-level keys and as "JSON with no string longer than 280"; `state.ideas` and `claims` are checked
exactly (`snapshot-schema.ts` header). A strict schema for the nested Facts/LearnerState would have to be generated
from the TypeScript types.

**Versioning rule** (`packages/contracts/src/engine.ts`): `SNAPSHOT_VERSION` is bumped when a field is removed or
changes meaning; **adding a field does not bump it**. Write readers that ignore unknown keys. The optional keys `ideas`
and `claims` were added without a bump.

**Privacy properties** (each tested in `apps/activity/src/engine/external/snapshot.test.ts`, per `docs/completion/E8.md`):

- No key named like an identifier anywhere (the test rejects `name`, `firstName`, `userName`, `email`, `studentId`,
  `userId`, `accountId`, `login`, `phone`, `address`, case-insensitive); that is why `evidence[].name` becomes `event`.
- No string longer than `SNAPSHOT_TEXT_MAX` (280). A longer string is cut, `<key>Truncated: true` is written beside
  it (inside a list: `<key>TruncatedAt: [indexes]` beside the list), and its path is added to `truncatedPaths`. The
  student's own `think` / `because` / `maybe` text **is** present (cut); answers to questions are not (only seqs).
- Round-trips through `JSON.stringify` / `JSON.parse` unchanged.
- What it does not cover: a name typed by the student into free text is not detected.

**A complete real snapshot.** The following is `fixtures/claims-map/snapshots/wildfire-engine-ran-defaults.snapshot.json`
reformatted (whitespace only). It is produced by the real `buildSnapshot` path from
`fixtures/wildfire-model/engine/ran-defaults.jsonl` (one run with default settings, then one answered question), and
`apps/activity/src/claims/snapshot-unchanged.test.ts` asserts the builder still produces these exact bytes (the test
passed at `88eb099c`). It was built **without** a statement table and **without** a claim table, so `state.ideas` and
`claims` are absent; on the live page `state.ideas` would be present.

```json
{
  "schemaVersion": 1,
  "takenAt": 1,
  "page": {"rung":"a2p3","inquiry":"causal","supported":true},
  "facts": {
    "rung": "a2p3",
    "targetVariable": "drought",
    "runs": [
      {
        "run": 1,
        "startedSeq": 7,
        "endedSeq": 8,
        "setup": {
          "zones": [
            {
              "zoneIndex": 0,
              "terrain": "Plains",
              "vegetation": "Shrub",
              "drought": "Mild Drought",
              "code": "Ps1",
              "sparks": 1
            },
            {
              "zoneIndex": 1,
              "terrain": "Plains",
              "vegetation": "Shrub",
              "drought": "Mild Drought",
              "code": "Ps1",
              "sparks": 1
            }
          ],
          "codes": ["Ps1","Ps1"],
          "wind": {"speed":0,"direction":0,"mph":0},
          "sparks": [
            {"x":0.25,"y":0.5,"zoneIndex":0,"position":"neither"},
            {"x":0.75,"y":0.5,"zoneIndex":1,"position":"neither"}
          ],
          "oneSparkPerZone": true
        },
        "zonesDifferOn": [],
        "fairTest": {"target":"drought","targetVaried":false,"alsoVaried":[],"fair":false,"undetermined":null},
        "atStartingState": true,
        "differsFromPreviousOn": null,
        "repeatOfPrevious": false,
        "identicalInARow": 1,
        "level2": {"letter":"N","marker":null,"symbol":"N"},
        "outcome": {
          "reason": "ByItself",
          "durationMinutes": 342.5,
          "durationHours": 5.7083,
          "zones": [
            {
              "zoneIndex": 0,
              "burnedAcres": 11202.9385,
              "burnPercentage": 10.0826,
              "burnRates": [0.0114,0.0342,0.0455,0.0797,0.1252,0.0683],
              "maxBurnRate": 0.1252,
              "timeOfMaxBurnRate": 5
            },
            {
              "zoneIndex": 1,
              "burnedAcres": 10950.012,
              "burnPercentage": 9.8549,
              "burnRates": [0.0114,0.0455,0.0342,0.0797,0.1138,0.0569],
              "maxBurnRate": 0.1138,
              "timeOfMaxBurnRate": 5
            }
          ],
          "towns": 0,
          "townsBurned": [],
          "mostBurnedZone": 0,
          "fastestZone": 0
        },
        "graphAfter": {"seen":false,"firstBy":null,"firstSeq":null}
      }
    ],
    "abandoned": [],
    "inProgress": null,
    "codes": {"level2":"N","level3":"E","streaks":[{"kind":"E","runs":[1]}],"simGroup":1,"ecGroup":1},
    "coverage": {
      "target": "drought",
      "targetValuesUsed": ["Mild Drought"],
      "targetValuesAvailable": ["No Drought","Mild Drought","Medium Drought"],
      "allTargetValuesUsed": false,
      "fairTestRuns": [],
      "confoundedRuns": [],
      "runsAtStartingState": [1],
      "valuesUsed": {"terrain":["Plains"],"vegetation":["Shrub"],"drought":["Mild Drought"]}
    },
    "view": {
      "graph": {
        "first": {"seen":false,"firstBy":null,"firstSeq":null},
        "firstByStudentSeq": null,
        "shownBy": {"student":0,"hazbot":0,"activity":0},
        "hidden": 0,
        "open": false,
        "openedBy": null,
        "showAllData": null,
        "showAllToggles": 0
      },
      "vegetationKey": {
        "first": {"seen":false,"firstBy":null,"firstSeq":null},
        "firstByStudentSeq": null,
        "shownBy": {"student":0,"hazbot":0,"activity":0},
        "hidden": 0,
        "open": false,
        "openedBy": null
      },
      "setup": {"opened":0,"saved":0,"cancelled":0,"cancelledWithChanges":0,"open":false},
      "speed": {"changes":0,"label":null,"multiplier":null},
      "camera": null
    },
    "supports": [],
    "elicitations": [{"questionId":"q-trying","askedSeq":9,"answeredSeq":10,"supportSeq":null}],
    "thinking": {"think":null,"maybe":null}
  },
  "state": {
    "rung": "a2p3",
    "inquiry": "causal",
    "targetVariable": "drought",
    "process": {
      "phases": {"generating":[{"fact":"ran","seqs":[7,8]}],"transforming":[],"arguing":[]},
      "abandonedRuns": [],
      "investigation": {
        "inquiry": "causal",
        "wellFormed": false,
        "fairTestRuns": [],
        "gaps": [
          {"gap":"prediction-not-made","phase":"generating","seqs":[7]},
          {"gap":"at-starting-state","phase":"generating","seqs":[7,8]},
          {"gap":"target-not-varied","phase":"generating","seqs":[7,8]},
          {"gap":"single-condition","phase":"generating","seqs":[7,8]},
          {"gap":"claim-not-stated","phase":"arguing","seqs":[]}
        ],
        "undetermined": null
      }
    },
    "reasoning": {
      "dimensions": {
        "materials": {"status":"not-observed","by":[]},
        "space": {"status":"not-observed","by":[]},
        "time": {"status":"not-observed","by":[]}
      },
      "links": [],
      "warrants": {
        "controlled-comparison": {"status":"not-available","seqs":[]},
        "converging-evidence": {"status":"not-available","seqs":[],"sources":[]},
        "back-from-outcome": {
          "status": "not-observable",
          "reason": "reasoning back from an outcome to its cause is visible only in what the student writes or in an interaction not built in this pass (REQ §7.1 'match'); no free text is read"
        },
        "analogy-and-limits": {
          "status": "not-observable",
          "reason": "an analogy between the simulation and a real fire, and its limits, is visible only in what the student writes; no free text is read and no limits question exists in this pass"
        }
      }
    },
    "claim": null,
    "noticing": {
      "graph-tab": {"status":"not-observed","highestRungReached":null,"lastRungReached":null},
      "graph-line": {
        "status": "not-observable",
        "reason": "nothing the student does inside the graph is logged; a line in view is not a line noticed (Unit E1's highlight is ours)",
        "highestRungReached": null,
        "lastRungReached": null
      },
      "thinking-box": {"status":"not-observed","highestRungReached":null,"lastRungReached":null},
      "setup-button": {"status":"not-observed","highestRungReached":null,"lastRungReached":null},
      "burned-region": {
        "status": "not-observable",
        "reason": "the simulation logs no pointer or camera event over the map, so looking at a burned region is not recorded",
        "highestRungReached": null,
        "lastRungReached": null
      },
      "instructions": {
        "status": "not-observable",
        "reason": "the page logs no reading of, or scrolling to, the instructions in this pass",
        "highestRungReached": null,
        "lastRungReached": null
      },
      "vegetation-key": {"status":"not-observed","highestRungReached":null,"lastRungReached":null}
    },
    "help": {"supports":[],"elicitations":[{"questionId":"q-trying","askedSeq":9,"answeredSeq":10,"supportSeq":null}]},
    "evidence": [
      {
        "seq": 7,
        "kind": "student-event",
        "actor": "student",
        "assistance": "unaided",
        "supportSeq": null,
        "event": "SimulationStarted"
      },
      {
        "seq": 8,
        "kind": "student-event",
        "actor": "student",
        "assistance": "unaided",
        "supportSeq": null,
        "event": "SimulationEnded"
      },
      {"seq":9,"kind":"elicitation","actor":null,"assistance":null,"supportSeq":null,"event":null},
      {
        "seq": 10,
        "kind": "elicitation",
        "actor": "student",
        "assistance": "prompted-neutral",
        "supportSeq": null,
        "event": null
      }
    ]
  },
  "budget": {
    "interventionsRemaining": 6,
    "interventionsStarted": 0,
    "maxInterventions": 6,
    "minQuietIntervalMs": 20000,
    "lastEpisodeEndedAt": null,
    "runInProgress": false
  },
  "openEpisode": null,
  "openQuestion": null,
  "recentDecisions": [{"seq":9,"kind":"question","intent":"elicit","target":null,"ladderRung":null,"source":null,"reason":null}],
  "menu": {
    "intents": [
      "elicit",
      "predict",
      "notice",
      "orient",
      "compare",
      "nameGap",
      "reason",
      "returnToSim",
      "seekEvidence",
      "rival",
      "backFromOutcome",
      "limits",
      "affirm",
      "encourage",
      "holdBack"
    ],
    "targets": ["graph-tab","graph-line","thinking-box","setup-button","burned-region","instructions"],
    "rungs": [0,1,2,3,4,5,6,7],
    "series": ["zone1","zone2","zone3"]
  },
  "truncatedPaths": []
}
```

### 4.2 The flood snapshot (`FloodSnapshot`)

Flood has no engine snapshot. Its snapshot is `buildFloodSnapshot(entries, page, claims?, options?)`
(`apps/activity/src/sims/flooding-model/facts/snapshot.ts`; type `packages/contracts/src/sims/flood-snapshot.ts`;
schema `apps/activity/src/sims/flooding-model/facts/snapshot.schema.json`, `$id`
`hazbot-flood-snapshot.schema.json`). In the page: `window.__hazbot.flood.snapshot(options?)` behind `facts=1`
(implied by `situations=1`), and `window.__hazbot.floodChooser.snapshot(menusFor?)` in the recorded-file mode.

| Key | Meaning |
|---|---|
| `schema` | `"hazbot-flood-snapshot.schema.json"` |
| `schemaVersion` | `1` (`FLOOD_SNAPSHOT_VERSION`; same bump rule). |
| `sim` | `"flooding-model"` |
| `page` | Page id. |
| `throughSeq` | Seq of the last entry read, or null. |
| `pageRow` | The page's row of `FLOOD_PAGE_TABLE` (without `askSources`), or null. |
| `facts` | `FloodFacts` (`packages/contracts/src/sims/flood-facts.ts`). |
| `ideas` | Idea state for every flood node (always present). |
| `statements` | Every approved flood statement of the page, unranked: `id`, `nodeId`, `nodeKind`, `claim`, `about`, `responses`, `posed`, `answered`, `posedSeqs`, `answers` (`seq`, `posedSeq`, `response`, `assistance`, `citedRuns`, `prediction` boolean). No words. |
| `conditions` | `runOpen`, `runCompletedInRecord`, `posingAwaitingAnswer` (`{statementId, posedSeq}` or null). |
| `truncatedPaths` | As wildfire. |
| `claims?` | With flood's claim table (`snapshot({claims: true, interest?, menusFor?})`). |
| `seenEnough?` | With `{tiers: true}`. |
| `claimTiers?` | With `{claimTiers: true}`. |

### 4.3 Statement ids and triads (only as far as a proposer needs)

- Wildfire statement ids (`WILDFIRE_STATEMENT_IDS`, `packages/contracts/src/statements/wildfire.ts`): 47 `ST-W-0nn`
  ids (gaps in numbering) and 6 `ST-X-00n` ids, 53 in all. `IDEA_TARGET_IDS` is this list.
- Flood statement ids (`FLOOD_STATEMENT_IDS`, `packages/contracts/src/statements/flood.ts`): 43 `ST-F-0nn` ids.
- A statement row (`StatementRow`): `id`, `words`, `nodeId`, `nodeKind` (`knowledge`\|`misconception`), `pages` (page
  ids where it may be posed), `responses`.
- The intent a statement is posed with is fixed by its node kind: `rival` for a misconception statement, `compare` for
  a knowledge statement (`STATEMENT_INTENTS` in `apps/activity/src/engine/policy/causal.ts`).
- A **triad** (`TriadRow`, `packages/contracts/src/statements/triads.ts`, e.g. `WILDFIRE_TRIADS`) is three signs held
  by family siblings around a target statement: `{id, kind, target, retired, signs: [{ref, stance, proposed}]}`.
  Triads are put up by built-in rules; no proposal form names a triad directly on wildfire.

### 4.4 The claims part (`ClaimsSnapshot`)

Type: `packages/contracts/src/claims/claim-snapshot.ts`; builder `apps/activity/src/claims/snapshot-part.ts`
(`buildClaimsPart`). Present only when a claim table is supplied. Holds ids, page ids, closed words, seqs, run numbers,
zone indexes, ladder rungs and setting values; no student text, no statement wording, no score.

| Key | Meaning |
|---|---|
| `sim` | `wildfire-model` or `flooding-model`. |
| `page` | The page reach and menus are computed for. |
| `interest` | As supplied by the caller (`{settings, statements}`) or null; never derived from the record. |
| `states` | Per claim: four separate headings `predicted`, `produced`, `consulted`, `stated`, each `{derivable:false}` or `{derivable:true, limited, pieces}`. |
| `experiences` | Every experience then every skill: observable ones with pieces (`page`, `seqs`, `run`, `assistance`, `supportSeq`), unobservable ones as `{id, of, detectable, observable:false}`. |
| `affordances` | Per affordance of the simulation: used/consulted pieces, or that it cannot be shown. |
| `reach` | `order: "claims-file"`, `withinReach` (claim ids, map order, not a ranking), `claims` (`{id, inReach, evidence, reveals, outOfReachBecause}`). |
| `menusFor` | Claim ids the caller asked menus for, or `[]`. |
| `menus` | `TransitionMenu` for each claim in `menusFor` that is within reach. |

A claim is **within reach** when it has no produced or stated evidence yet, what it requires is observed, and the page
can reveal it (`docs/completion/012-G12.md`). Real fragment (from
`fixtures/claims-map/snapshots/claims-wildfire-synthetic.claims.json`, page `a4p4`):

```json
{
  "sim": "wildfire-model", "page": "a4p4", "interest": null, "menusFor": [], "menus": [],
  "reach": {
    "order": "claims-file",
    "withinReach": ["ST-W-016","ST-W-018","ST-W-022","ST-W-036","ST-W-049","ST-W-050"],
    "claims": [
      {"id":"ST-W-001","inReach":false,"evidence":{"predicted":"pieces","produced":"pieces","consulted":"pieces","stated":"pieces"},"reveals":"in-full","outOfReachBecause":[{"kind":"evidenced","headings":["produced","stated"]}]},
      {"id":"ST-W-016","inReach":true,"evidence":{"predicted":"empty","produced":"empty","consulted":"pieces","stated":"empty"},"reveals":"in-full","outOfReachBecause":[]}
    ]
  }
}
```

(`states`, `experiences`, `affordances` omitted here; `claims` list shortened.)

A `TransitionMenu` (`packages/contracts/src/claims/claim-reach.ts`) is `{sim, page, claim, interestSupplied, order:
"least-help-then-moves-table", items, triads, notBuilt}`. Each `MenuItem` is `{move, rung, feeds, about, addresses,
triads, channels, needsSwitches, notNow}`. `notNow` lists why an item cannot be used now (`MenuNotNow` kinds: `page`,
`switch-off`, `not-built`, `heading-not-derivable`, `statement-not-on-page`, `statement-not-poseable`,
`no-chooser-channel`). Items are ordered by least help, never by merit.

Move ids a proposal pick may name on wildfire (moves whose `channels` include `proposal`, from `MOVES` in
`packages/contracts/src/claims/claim-moves.ts`): `ladder:thinking-box`, `ladder:setup-button`, `ladder:graph-tab`,
`ladder:graph-line`, `ladder:burned-region`, `attend:hazbot`, `attend:sibling`, `reveal:graph`, `tour:affordance`,
`pose:card`, `pose:sibling-sign`. On flood: `pose:flood-card`, `attend:hazbot`, `offer-first-run`, and with
`flood-ladder=1` the `ladder:flood-<affordance>` moves (`FLOOD_LADDER_MOVES`). Whether a given move is usable is
decided per claim and moment by the menu; read `notNow`.

**Live-page limit:** on wildfire, `features/engine.ts` creates the external without `menusFor`, and
`window.__hazbot.engine.snapshot()` takes no argument, so the live wildfire snapshot's `menus` is always `[]`. A pick
is still checked against the picked claim's menu, which is computed at check time (`propose.ts`, `partForPick`). To see
menus you must call `createExternal` with `claims.menusFor` in code (section 7.1), or use flood's
`floodChooser.snapshot(menusFor)`.

---

## 5. Driving I: proposals

### 5.1 The two forms (wildfire, `apps/activity/src/engine/external/propose.ts`)

A proposal is a JSON object with **exactly one** of:

```
{ "intent": { "name": <IntentName>, "target": <EngineTargetId>, "rung": <0..7>, "series"?: <GraphSeries> },
  "words"?: <string> }                                   // intent form
{ "actions": [ <Action>, ... ] }                          // actions form, 1..8 actions
```

plus, only when the external has a claim table, an optional `"pick": {"claim": <id>, "move": <move id>}` beside either
form. Any other top-level key is `unknown-key`. Inside `intent`, only `name`, `target`, `rung`, `series` are allowed.

`validateProposal(input, {steering, ideas?, claims?})` is pure and never throws. `External.propose(input)` never
throws and resolves once the proposal's fate is in the record, returning a `ProposalResult`:

```ts
| { ok: true;  form: "intent";  episode: number; rung: LadderRung; pick?: MenuPick }
| { ok: true;  form: "intent";  statementId: IdeaTargetId; episode: number; rung: LadderRung; pick?: MenuPick }
| { ok: true;  form: "actions"; seqs: number[];  pick?: MenuPick }
| { ok: false; form: "intent" | "actions" | null;
    stage: "proposal" | "ladder" | "dispatcher" | "statement";
    code: string;   // a ProposalRejection, a LadderStartRefusal, a RejectionCode, or a statement-start reason
    reason: string; rule?: WordsRule }
```

### 5.2 Intent form

Order of checks (`validateUnsafe`): object → keys → pick (if claims) → both/neither → `intent` is an object with only
allowed keys → `name` in `INTENT_NAMES` → (idea target, section 5.3) → `target` in `ENGINE_TARGET_IDS` → `rung`
integer 0-7 → `series` in `GRAPH_SERIES` → `words` against `checkWords` → engine.

Then `engine.startIntent(intent, {source: "model", ask|tell})` (`apps/activity/src/engine/index.ts`):

- refused `episode-open` with detail "a wordless tour is playing" while the page is busy (a tour, the replay viewer, an
  intro or arc point being held);
- `holdBack` is not started on the ladder: it appends one `support` entry with `ladderRung: 0`, `presenter:
  "activity"`, `source: "model"` and returns `{ok: true, episode: 0, rung: 0}`;
- `elicit` reaches the ladder and is refused `invalid-request` ("elicit is not realised on the ladder");
- if the engine has asked questions and interventions are spent: `budget`;
- otherwise `ladder.start(intent, {fade: true, source: "model", ask?, tell?})`.

**Fade overrides your rung.** With `fade: true`, if the target has had a support before, the start rung is one below
the last rung reached on that target (`apps/activity/src/engine/ladder/fade.ts`, `fadeStart`), capped at the ceiling,
whatever `rung` you proposed. With no earlier support on the target your `rung` is used. The default ceiling is 7.
The returned `rung` is the rung actually started.

**Words.** Without `words`, ladder rungs 6 and 7 are not available for the episode (the ladder never invents words).
With `words`, they are shown **by the page, in its card** (presenter `activity`), at rung 6 (ask), or at rung 7 (tell)
when the proposal's `rung` is 7. A proposal cannot give separate ask and tell sentences.

**Targets and the ladder.** `instructions` is in the menu but is not a ladder target; it is refused `invalid-request`
("not a ladder target"). `graph-line` needs `series` at every rung and `graph-tab` needs it at rung 5; without it those
rungs have no realisation and are skipped. A start with no realisation from the start rung to the ceiling is refused
`invalid-request`. Per-target realisations: `apps/activity/src/engine/ladder/targets.ts` (`LADDER_TARGETS`).

Valid example (the bundled file `fixtures/wildfire-model/engine/proposals/graph-notice.json`):

```json
{ "intent": { "name": "notice", "target": "graph-tab", "rung": 1, "series": "zone2" } }
```

Valid with words (tested in `propose.test.ts`; accepted only after the student has varied a zone, because "test" is a
steering word):

```json
{ "intent": { "name": "affirm", "target": "thinking-box", "rung": 7 }, "words": "Try a fair test of it." }
```

### 5.3 A statement, chosen by id (wildfire)

Only when the external was given the statement table (the live page always is). An intent whose `target` is in
`IDEA_TARGET_IDS` is validated by `validateStatement`:

- any top-level `words` → `statement-words` (the page shows the approved table's words, never a proposal's);
- `name` must be `rival` or `compare` → else `invalid-intent`;
- `rung` must be 6 (`IDEA_RUNG`) → else `invalid-intent`; `series` not allowed → `invalid-intent`.

Then `engine.startStatement(id, intent, {source: "model"})` applies the statement row's own rules (causal page, no run
open, a completed run in the record, nothing posed this page visit, the statement poseable on this page, a knowledge
statement only after its rival was posed, procedure statements only after a signal to test, and the intent must be the
row's intent for that statement), then budget, quiet interval, open episode. Any refusal is **one** `action-rejected`,
source `model`, code `refused`, reason `statement-refused: <reason>: <detail>`, result `stage: "statement"`, `code` =
the engine's reason (`not-poseable`, `budget`, `quiet-interval`, `episode-open`, `invalid-request`).

Accepted: one `support` (`intent`, `target: <statement id>`, `ladderRung: 6`, `source: "model"`, no `words`, no
`decisionKey`), then the page's card writes the `statement` posing with the approved words and `supportSeq`. Without the
statement table, a statement id is `unknown-target`.

Valid example (the bundled file `fixtures/wildfire-model/engine/proposals/statement-rival.json`):

```json
{ "intent": { "name": "rival", "target": "ST-W-013", "rung": 6 } }
```

### 5.4 Actions form

- `actions` must be a non-empty list (`no-actions`) of at most `PROPOSAL_MAX_ACTIONS` = 8 (`too-many-actions`).
- Each action is validated against the simulation's vocabulary (`apps/activity/src/actions/validate.ts`) and checked
  against `DEFAULT_PERMISSIONS` for source `model`.
- A `say` (any presenter) is refused by the proposal module: code `hazbot-speech`, recorded as `refused`.
- **All or nothing.** If any action fails, none of the proposal's actions runs. A failing action that the dispatcher
  would reject is handed to the dispatcher, which records its own `action-rejected` (source `model`); a `say` is
  recorded by the proposal module.
- Otherwise each action is dispatched as source `model`; the dispatcher re-validates, re-checks permission, and records
  `action-dispatched`. `seqs` in the result are those entries' seqs.
- `words` with `actions` → `words-without-intent`.
- An actions proposal writes **no** `support` entry, so the student's next act stays `unaided`.

Valid example (wildfire anchors; see section 6.5):

```json
{ "actions": [ { "type": "lookAt", "target": { "kind": "anchor", "id": "right-panel-tab" } },
               { "type": "pulse", "anchor": "right-panel-tab" } ] }
```

### 5.5 `pick`: a choice from the claims menu

Accepted only when the external has a claim table (live wildfire: `claims=1`; flood: always required). Shape
`"pick": {"claim": <claim id>, "move": <move id>}`, two strings, no other keys. Checked by `checkPick`
(`apps/activity/src/claims/pick.ts`) against the claims part taken at that moment:

1. the claim is a claim of the map and within reach on this page, else `pick-not-within-reach`;
2. the move is an item of that claim's menu, else `pick-not-on-menu`;
3. the item has no `notNow` reason and its channels include `proposal`, else `pick-not-available`;
4. what is carried is that move: a ladder-target move is an intent on its own target; a statement posing is an intent
   on the claim's own statement; an attention move is actions whose every type is one of the move's, and (since G14)
   whose every pointing target stands for an affordance the claim's path needs; else `pick-mismatch`;
5. malformed `pick` → `invalid-pick`.

A pick that passes is dropped and the proposal continues through every normal check; `ok` results echo `pick`. A pick
is not recorded on success.

Valid example (`fixtures/claims-map/proposals/claims-demo.json`, item 1):

```json
{ "pick": { "claim": "ST-W-001", "move": "ladder:graph-tab" },
  "intent": { "name": "notice", "target": "graph-tab", "rung": 1 } }
```

### 5.6 Words and `WORDS_RULES`

`checkWords(text, {steering})` (`apps/activity/src/engine/external/rules.ts`), rules checked in this order:

| Rule | Fails when |
|---|---|
| `empty` | Not a string, empty, or has leading/trailing whitespace. |
| `length` | Longer than `SENTENCE_MAX_LENGTH` = 140 characters (`apps/activity/src/engine/policy/words.ts`). |
| `verdict` | The lower-cased text (non-letters except `'` turned to spaces) contains one of the 22 `BANNED_PHRASES` as whole words: `correct`, `incorrect`, `wrong`, `right answer`, `the answer`, `good job`, `great job`, `well done`, `nice work`, `good work`, `you got it`, `that's right`, `that is right`, `exactly right`, `mistake`, `error`, `oops`, `should have`, `you need to`, `you must`, `i'm out of ideas`, `smart`. |
| `steering` | Only while `steering` is true: matches `/\b(test\w*|compar\w*|experiment\w*|variable\w*|control(?!s\b)\w*)\b/i`. `steering` is true until some completed run on the page has zones that differ on any zone variable (`createExternal`'s `steering()`: `!facts.runs.some(r => r.zonesDifferOn.length > 0)`; true when facts are null). |
| `answer` | The text matches both `ANSWER_TERMS` (drought, dry, wet, moist..., slope..., steep..., uphill, downhill, mountain..., hill..., terrain, plain(s), wind..., vegetation, grass..., shrub(s), forest..., tree(s), fuel) and `EFFECT_WORDS` (fast..., slow..., quick..., more, less, bigger, smaller, larger, further, farther, hotter, increase..., decrease..., spread(s), burn(s), cause(s), make(s), lead(s), because, speed(s), worse, stronger, weaker). |

A failure is `invalid-words` with `rule` set, reason `invalid-words: rule "<rule>": <detail>`. These are word-list
heuristics, not a judgement of quality.

---

## 6. Driving II: outcomes, the ladder, budgets, actions

### 6.1 Every rejection code

`PROPOSAL_REJECTIONS` (`packages/contracts/src/engine.ts`) maps each proposal code to the dispatcher `RejectionCode`
written in the `action-rejected` entry's `code`:

| Proposal code | Recorded `code` | Cause |
|---|---|---|
| `not-an-object` | `invalid-parameter` | Not a plain object, or reading it threw. |
| `unknown-key` | `invalid-parameter` | A top-level key other than `intent`, `words`, `actions` (and `pick` with a claim table). |
| `both-forms` | `invalid-parameter` | Both `intent` and `actions`. |
| `neither-form` | `invalid-parameter` | Neither. |
| `unknown-intent` | `unknown-type` | `intent.name` not in `INTENT_NAMES`. |
| `invalid-intent` | `invalid-parameter` | `intent` not an object, unknown key inside it, rung not an integer 0-7, bad `series`; for a statement: wrong intent, rung ≠ 6, a series. |
| `unknown-target` | `unknown-target` | Target not in `ENGINE_TARGET_IDS` (or a statement id without the statement table). |
| `invalid-words` | `invalid-parameter` | `words` broke a `WORDS_RULES` rule. |
| `words-without-intent` | `invalid-parameter` | `words` with `actions`. |
| `no-actions` | `invalid-parameter` | `actions` not a list, or empty. |
| `too-many-actions` | `invalid-parameter` | More than 8 actions. |
| `hazbot-speech` | `refused` | A `say` action in a proposal. |
| `statement-words` | `invalid-parameter` | `words` with a statement (idea target). |
| `statement-refused` | `refused` | The statement row's rules, budget, quiet interval or ladder refused the statement. |
| `invalid-pick` | `invalid-parameter` | `pick` is not `{claim, move}` with two strings (or on flood: no pick). |
| `pick-not-within-reach` | `refused` | Claim not in the map or not within reach now. |
| `pick-not-on-menu` | `refused` | Move not on that claim's menu. |
| `pick-not-available` | `refused` | Move on the menu but not usable now. |
| `pick-mismatch` | `invalid-parameter` | What is carried is not that move. |

After these, an intent can be refused by the ladder (`LADDER_START_REFUSALS`):

| Ladder refusal | Cause |
|---|---|
| `budget` | `ENGINE_BUDGET.maxInterventionsPerPageVisit` (6) episodes (plus engine questions) already started on this page visit. |
| `quiet-interval` | Less than `minQuietIntervalMs` (20000) since the last episode ended. |
| `run-in-progress` | A run is in progress and the start rung is above `maxRungDuringRun` (2). |
| `episode-open` | An episode is open (a proposal never supersedes), or the page is busy. |
| `invalid-request` | Unknown or unrealisable target, no realisation in range, words missing/too long for the ladder, `elicit`, ceiling or rung invalid. |

And an action can be rejected by the dispatcher (`REJECTION_CODES`, `packages/contracts/src/actions.ts`):
`unknown-type`, `missing-parameter`, `invalid-parameter`, `unknown-target`, `not-permitted`, `hold-unreachable`,
`refused`.

A rung-0 start (other than `holdBack`) is not counted against the budget or quiet interval until it climbs to rung 1
(`apps/activity/src/engine/ladder/index.ts`).

### 6.2 What is recorded

| Outcome | Record entries | `ProposalResult` |
|---|---|---|
| Rejected by the proposal's own checks | One `action-rejected`: `source: "model"`, `action: {"proposal": <input, JSON-bounded to 2000 chars; longer becomes {"truncated": "<first 2000 chars>"}>}`, `code` from the table, `reason` starting `<proposal code>: `. Nothing else. | `ok: false, stage: "proposal"` |
| Actions list with a failing action | For a `say`: one `action-rejected` from the proposal module with `action` = the raw action, code `refused`. For any other failing action: the dispatcher's own `action-rejected` (`source: "model"`). The valid actions are not dispatched. | `stage: "proposal"` if the first failure is `hazbot-speech`, else `"dispatcher"` |
| Actions accepted | One `action-dispatched` per action, `source: "model"`. | `ok: true, form: "actions", seqs` |
| Intent accepted | The ladder's `support` entries, `source: "model"`, one per rung tried (with `words` where the page showed them), the `action-dispatched` entries of each rung's realisation (source `model`), one `uptake` per support; after the episode ends, if it realised any rung 1-5 and no other episode is open, a `goHome` action under source `model` (`apps/activity/src/engine/index.ts`, `goHomeIfDue`). | `ok: true, form: "intent", episode, rung` |
| Intent refused by the ladder / budget | One `intent-refused {intent, target, reason}` (no `source` field). | `ok: false, stage: "ladder", code: <refusal>` |
| Statement accepted | One `support` (rung 6, source `model`), then the `statement` posing. | `ok: true, form: "intent", statementId, episode, rung` |
| Statement refused | One `action-rejected`, code `refused`, reason `statement-refused: <reason>: <detail>`. | `stage: "statement"` |
| Pick refused | One `action-rejected` with the pick code. | `stage: "proposal"` |
| Held (only `proposeOrHold`, only a quiet-interval refusal) | **Nothing.** Retried at `until`. | `{ok: false, held: true, until, form: "intent", stage: "ladder"\|"statement", code: "quiet-interval", reason}` |

Rejected examples, as the record would hold them (constructed from `propose.ts`; the fixture
`fixtures/wildfire-model/engine/proposals/rejections.json` exercises the first three inputs):

```jsonc
// input
{ "intent": { "name": "frobnicate", "target": "graph-tab", "rung": 1 } }
// record entry (envelope fields omitted)
{ "kind": "action-rejected", "source": "model",
  "action": { "proposal": { "intent": { "name": "frobnicate", "target": "graph-tab", "rung": 1 } } },
  "code": "unknown-type",
  "reason": "unknown-intent: no such intent \"frobnicate\" (known: elicit, predict, notice, orient, compare, nameGap, reason, returnToSim, seekEvidence, rival, backFromOutcome, limits, affirm, encourage, holdBack)" }
// result
{ "ok": false, "form": "intent", "stage": "proposal", "code": "unknown-intent", "reason": "unknown-intent: no such intent ..." }
```

```jsonc
// input
{ "intent": { "name": "affirm", "target": "thinking-box", "rung": 7 }, "words": "That is correct." }
// record: action-rejected, code "invalid-parameter", reason "invalid-words: rule \"verdict\": uses \"correct\""
// result: { "ok": false, "form": "intent", "stage": "proposal", "code": "invalid-words", "rule": "verdict", ... }
```

```jsonc
// input: a valid pulse beside an operate
{ "actions": [ { "type": "pulse", "anchor": "start-button" }, { "type": "operate", "anchor": "start-button" } ] }
// record: ONE action-rejected from the dispatcher, source "model", action {"type":"operate","anchor":"start-button"},
//         code "not-permitted"; the pulse is NOT dispatched
// result: { "ok": false, "form": "actions", "stage": "dispatcher", "code": "not-permitted", ... }
```

```jsonc
// input
{ "actions": [ { "type": "say", "presenter": "activity", "text": "Look here." } ] }
// record: action-rejected, code "refused", reason "hazbot-speech: action 0: say is not available to a proposal; the page, not Hazbot, shows words (an intent's words)"
```

```jsonc
// input (with a claim table): the move carried is not the picked move
{ "pick": { "claim": "ST-W-003", "move": "ladder:graph-tab" }, "intent": { "name": "notice", "target": "setup-button", "rung": 1 } }
// record: action-rejected, code "invalid-parameter", reason "pick-mismatch: ..."   (fixtures/claims-map/proposals/pick-rejections.json)
```

### 6.3 The intents menu

`INTENT_NAMES` (`packages/contracts/src/engine.ts`), with purposes from
`docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md` section 4.4 (names marked provisional there):

| Intent | Purpose (design doc) | Notes from code |
|---|---|---|
| `elicit` | find out what the student is trying to do or thinks | Refused for a proposal (`invalid-request`). The engine asks its own questions. |
| `predict` | capture a prediction | |
| `notice` | bring something on screen into awareness | |
| `orient` | point to where the task's instructions or question are | |
| `compare` | set two things side by side | Also the statement intent for knowledge statements. |
| `nameGap` | say what the investigation is missing, without the fix | |
| `reason` | give the reason a move matters | |
| `returnToSim` | send the student back to the simulation | |
| `seekEvidence` | ask for evidence; a second line | |
| `rival` | ask for another explanation | Also the statement intent for misconception statements. |
| `backFromOutcome` | ask what led to this result | |
| `limits` | ask how the simulation differs from a real fire | |
| `affirm` | mark something well done, specifically | |
| `encourage` | support persistence without inquiry content | |
| `holdBack` | deliberately do nothing and record that | Recorded as a rung-0 `support`. |

The ladder realises every intent other than `elicit` and `holdBack` the same way for a given target: the intent name is
recorded, but the actions at each rung depend on the target and rung (`LADDER_TARGETS`), not on the intent.

### 6.4 Targets per simulation

| Simulation | Proposal targets | Source |
|---|---|---|
| wildfire (intent form) | `ENGINE_TARGET_IDS`: `graph-tab` (control), `graph-line` (representation), `thinking-box` (page-element), `setup-button` (control), `burned-region` (phenomenon), `instructions` (page-element; not realisable) | `packages/contracts/src/engine.ts` `ENGINE_TARGETS` |
| wildfire (statement) | `IDEA_TARGET_IDS` (53 statement ids), rung 6 only | same |
| flood (ladder, `flood-ladder=1`, via pick `ladder:flood-<id>`) | `FLOOD_LADDER_TARGET_IDS`: `flood-rain-amount`, `flood-storm-length`, `flood-starting-water-level`, `flood-levees`, `flood-graph`, `flood-gauge1`, `flood-gauge2`, `flood-gauge3`, `flood-maps`, `flood-time-slider`; rungs 1-3 only | same |
| flood (statement, pick `pose:flood-card`) | `FLOOD_IDEA_TARGET_IDS` (43 `ST-F-` ids), rung 6 only | same |
| Lab | `LAB_LADDER_TARGET_IDS`: `lab-starting-water-level`, `lab-rain` (type only; no page mounts a Lab ladder) | same |
| Evolution Readiness, Connected Bio | none | |

`NOTICING_TARGET_IDS` = `ENGINE_TARGET_IDS` + `vegetation-key` (state only; not proposable).

### 6.5 Ladder rungs and the assistance each records

`LADDER_RUNGS` (`packages/contracts/src/engine.ts`; index = rung number):

| Rung | Name | Records | Wordless | Presenter | Wait before climbing (`LADDER_WAIT_MS`) |
|---|---|---|---|---|---|
| 0 | `wait` | `unaided` | yes | `activity` | 15000 ms |
| 1 | `glance` | `cued` | yes | `hazbot` | 8000 ms |
| 2 | `indicate` | `cued` | yes | `hazbot` | 10000 ms |
| 3 | `emphasise` | `cued` | yes | `hazbot` | 10000 ms |
| 4 | `reveal` | `revealed` | yes | `hazbot` | 12000 ms |
| 5 | `focus` | `revealed` | yes | `hazbot` | 12000 ms |
| 6 | `ask` | `prompted-content` | no | `activity` | 30000 ms |
| 7 | `tell` | `told` | no | `activity` | 30000 ms |

`LADDER_TOP_RUNG` = 7. Rung 8 ("show", Hazbot operates the simulation) is on hold and deliberately absent.
"Records" is the assistance stamped on the student's evidence that follows when that rung is the highest reached on the
target in the episode. A student act within `LADDER_TIMING.uptakeGraceMs` (10000) of an episode's end is stamped with
that episode's assistance; one done at rung 0 on a target that needed support earlier is `unaided-after-support`.
`ASSISTANCE_STATES`: `unaided`, `cued`, `revealed`, `prompted-neutral`, `prompted-content`, `told`,
`unaided-after-support` (`prompted-neutral` is the stamp on answers to content-free questions; no rung records it).

For wildfire, the ladder's anchors are: rung 1 `lookAt`; rung 2 `moveTo` + `pointAt` (+ `pulse` when the target is an
anchor); `graph-tab` rung 3 is a `pulse` on `right-panel-tab` (`apps/activity/src/engine/ladder/targets.ts`).

### 6.6 Budgets and quiet intervals

| Constant | Value | Source |
|---|---|---|
| `ENGINE_BUDGET.maxInterventionsPerPageVisit` | 6 | `packages/contracts/src/engine.ts` |
| `ENGINE_BUDGET.minQuietIntervalMs` | 20000 | same |
| `ENGINE_BUDGET.maxRungDuringRun` | 2 | same |
| `ENGINE_TIMING.debounceMs` | 250 | same (also the recorded-proposal firing delay) |
| `ENGINE_TIMING.elicitTimeoutMs` | 45000 | same |
| `LADDER_TIMING.uptakeGraceMs` | 10000 | same |
| `LADDER_TIMING.continuationWindowMs` | 60000 | same |

The budget is per page visit (a `rung` entry starts a new visit). The code comments call all of these "guesses";
nothing has been measured with students. The budget and quiet interval are shared with the built-in policy when it is
on.

### 6.7 The action vocabulary and which source may send what

`ACTION_SPECS` (`packages/contracts/src/actions.ts`). Tiers: `TIERS` = `indicate`, `view`, `annotate`, `gate`,
`operate`, `edit`. Every parameter is required; there are no optional parameters.

| Action `type` | Tier | Words | Parameters |
|---|---|---|---|
| `moveTo`, `stepTo`, `lookAt`, `pointAt` | indicate | no | `target` (`Target`) |
| `emote` | indicate | no | `name` (`react-positive`\|`react-concern`\|`celebrate`) |
| `goHome` | indicate | no | — |
| `pulse` | indicate | no | `anchor` (any anchor of the simulation) |
| `clearPulse` | indicate | no | — |
| `say` | indicate | yes | `presenter` (`hazbot`\|`activity`), `text` — **refused for proposals** |
| `view` | view | no | `region` (`{name, index?}`) |
| `restoreView`, `openGraph`, `closeGraph` | view | no | — |
| `setGraphRange` | view | no | `range` (`all`\|`recent`) |
| `highlight` | annotate | no | `region`, `style` (`tint`\|`outline`\|`blink`) |
| `clearHighlight`, `clearGraphHighlight` | annotate | no | — |
| `highlightGraph` | annotate | no | `series`, `stretch` (`whole`\|`steepest`) |
| `cover`, `uncover` | gate | no | `anchor` (gate anchors only) |
| `hold` | gate | yes | `presenter: "activity"`, `anchor`, `reason`, `until` (predicate), `maxMs` |
| `operate` | operate | no | `anchor` |
| `setPrompt` | edit | yes | `presenter`, `text` |
| `clearPrompt`, `nextPage` | edit | no | — |
| `caption` | edit | yes | `presenter: "activity"`, `anchor`, `row` (wording row id) |
| `familyEnter`, `familyLeave`, `lowerSigns` | indicate | no | `siblings` (1-3 unique sibling ids) |
| `raiseSign` | indicate | no | `sibling`, `style` |
| `siblingReact` | indicate | no | `sibling`, `emote` |
| `siblingLookAt`, `siblingPointAt` | indicate | no | `sibling`, `target` |
| `familyDeliberate`, `showSigns`, `changeSign`, `changeMyMind` | edit | yes | sign words (presenter `sibling`) |

`Target` is one of `{kind:"anchor", id}`, `{kind:"surface", id}` (`home`, `prompt`, `sim`, `thinking`, `tray-card`),
`{kind:"region", region:{name, index?}}`, `{kind:"graph", series, stretch}`.

`DEFAULT_PERMISSIONS`:

| Source | indicate | view | annotate | gate | operate | edit |
|---|---|---|---|---|---|---|
| `script` | yes | yes | yes | yes | no | yes |
| `rules` | yes | yes | yes | yes | no | yes |
| `model` | yes | yes | yes | **no** | no | **no** |

So a proposal may use: `moveTo`, `stepTo`, `lookAt`, `pointAt`, `emote`, `goHome`, `pulse`, `clearPulse`, `view`,
`restoreView`, `openGraph`, `closeGraph`, `setGraphRange`, `highlight`, `clearHighlight`, `highlightGraph`,
`clearGraphHighlight`, `familyEnter`, `familyLeave`, `lowerSigns`, `raiseSign`, `siblingReact`, `siblingLookAt`,
`siblingPointAt`. (`say` is indicate tier but refused by the proposal module.) Whether a parameter value is valid is
decided per simulation by its vocabulary.

Wildfire vocabulary (`packages/contracts/src/sims/wildfire-model.ts`): anchors `ANCHOR_IDS` (gate anchors):
`restart-button`, `clear-all-button`, `terrain-button` (the button labelled Setup), `spark-button`, `start-button`,
`fireline-button`, `helitack-button`, `terrain-panel-container`, `terrain-next`, `terrain-wind`; plus
`EXTRA_ANCHOR_IDS`: `right-panel-tab` (the graph tab), `right-panel` (the graph panel), `vegetation-key-switch`.
Regions `REGION_NAMES`: `burned`, `burning`, `zone`, `spark`, `town`. Graph series `GRAPH_SERIES`: `zone1`, `zone2`,
`zone3`.

Flood vocabulary (`packages/contracts/src/sims/flooding-model.ts`): anchors (`FLOOD_ANCHORS` with `FLOOD_BAR_ANCHORS`)
`rain-intensity`, `rain-duration`, `starting-water-level`, `levees-button`, `reload-button`, `restart-button`,
`start-stop-button`, `time-slider`, `side-panel`, `maps-tab`, `graph-tab`, `gauge-1-tab`, `gauge-2-tab`,
`gauge-3-tab`, `zoom-in`, `zoom-out`, `reset-camera`; regions `FLOOD_REGION_NAMES` (`gauge-1..3`,
`river-at-gauge-1..3`, and points of interest `poi-*`); graph series `FLOOD_GRAPH_SERIES`: `flood-area`.

Other limits: `TEXT_MAX_LENGTH` = 400 (any word-bearing action), `HOLD_MAX_MS_LIMIT` = 300000.

---

## 7. Integration paths that exist today

### 7.0 URL parameters and the defaults profile

The deployed build applies a **defaults profile** per simulation before any feature reads the URL
(`apps/activity/src/defaults.ts`, `DEFAULTS_PROFILE`; `scripts/build-deploy.mjs` leaves `VITE_HAZBOT_DEFAULTS`
unset, which means on). A parameter the URL names wins, even with an empty value (`claims=0` or `situations=` turns one
off). `defaults=off` in the URL disables the profile. `model=`, `script=`, `sim=`, `page=` are never added by the
profile.

| Simulation | Profile entries relevant to an integrator |
|---|---|
| `wildfire-model` | `engine=causal`, `claims=1`, `triads=1`, `family=1`, `cards=1`, `intro=1`, `tour=1`, `cmm=1`, ... |
| `flooding-model` | `claims=1`, `statements=1`, `situations=1`, `flood-ladder=1`, `triads=1`, `family=1`, `tour=1`, `intro=1`, ... |
| `evolution-readiness` | `claims=1`, `statements=1`, `situations=1`, ... |

Parameters that matter to an integrator:

| Parameter | Effect |
|---|---|
| `sim=<key>` | The simulation (section 1.1). |
| `page=<id>` | The page. |
| `engine=causal` | Mounts wildfire's engine, thinking box, `window.__hazbot.engine`. Refused (reason on `__hazbot.engineRefused`) on simulations without an engine. |
| `model=recorded:<name>` | Recorded proposals; on wildfire turns the built-in policy off. Name must match `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`. Any other `model=` value: nothing acts, policy off. |
| `claims=1` | Gives the external the claim table: snapshot `claims`, `pick` accepted. |
| `statements=1` | Flood: the statement card (needed for `pose:flood-card`). |
| `situations=1` | The built-in situations rules. **Refused together with `model=`** ("the page takes one source"). |
| `flood-ladder=1` | Flood's wordless ladder (ladder picks). |
| `facts=1` | Flood: `window.__hazbot.flood` (flood snapshot). Implied by `situations=1`. |
| `drafts=1` | Shows draft wording rows (marked "[draft]"); otherwise drafts are invisible. In no profile. |
| `users=1`, `user=<id>`, `users=local` | Users and the shared store (section 7.3). |
| `defaults=on` / `defaults=off` | Force the profile on or off. |

### 7.1 Path A: in-page, `createExternal` (wildfire)

**What it is.** A TypeScript factory in `apps/activity/src/engine/external/propose.ts` (re-exported from
`apps/activity/src/engine/external/index.ts`). It is the code an external engine would sit behind; there is no network
transport, so a real integration means writing code inside this repository (a module that calls `snapshot()` and
`propose()`), or driving the debug handle from a browser automation tool.

**Signature.**

```ts
function createExternal(opts: ExternalOptions): External;

interface ExternalOptions {
  record: { entries(): readonly EvidenceEntry[]; append(draft: EvidenceDraft): EvidenceEntry };
  engine: Pick<Engine, "status" | "facts" | "state" | "ladder" | "startIntent" | "startStatement">;
  statements?: StatementPolicyTable;    // given: snapshot carries state.ideas; statement ids are proposable
  claims?: Omit<ClaimsInput, "interest"> & { interest?: () => MenuInterest | undefined };
                                        // { map, paths, switches?, menusFor? }: snapshot carries `claims`; `pick` allowed
  dispatch(request: ActionRequest): LadderDispatchHandle;   // the single gate (dispatcher.dispatch)
  now(): number;                                            // the record's clock
}

interface External {
  snapshot(): EngineSnapshot;
  propose(input: unknown): Promise<ProposalResult>;                       // never throws
  proposeOrHold?(input: unknown): Promise<ProposalResult | ProposalHeld>; // holds quiet-interval refusals
  carryRule?(input: WildfireRuleInput, meta: WildfireRuleMeta): WildfireRuleResult; // situations table only (source "rules")
}
```

**How the live page wires it** (`apps/activity/src/features/engine.ts`, `mountEngine`): `record: actions.record`,
`engine` = the page's engine, `dispatch` = the page's dispatcher, `now: Date.now`, `statements:
WILDFIRE_STATEMENT_POLICY`, and `claims: {map, paths, switches}` only with `claims=1`. It then exposes:

```
window.__hazbot.engine.snapshot()        -> EngineSnapshot
window.__hazbot.engine.propose(input)    -> Promise<ProposalResult> (plain JSON)
window.__hazbot.engine.proposer()        -> { policy: "on"|"off", note, total?, fired?, results? }
window.__hazbot.engine.status() / facts() / state() / ladder() / decisions() / trace() / card()
window.__hazbot.record()                 -> EvidenceEntry[]
```

**Steps (debug handle, deployed site).**

1. Open `https://skills-assess.pages.dev/?sim=wildfire-model&page=a2p3` (the profile adds `engine=causal` and
   `claims=1`). Add `&model=recorded:<name>` if the built-in policy must be off; without `model=` the policy acts and
   your proposals compete for the same ladder and budget.
2. In the page's JavaScript context (a browser automation tool, or the developer console), read
   `window.__hazbot.engine.snapshot()`.
3. Send a proposal: `await window.__hazbot.engine.propose({intent: {name: "notice", target: "graph-tab", rung: 1}})`.
4. Read the result and `window.__hazbot.record()` for the entries written.

**Steps (code).** Construct `createExternal` with the options above; see
`apps/activity/src/engine/external/world.testkit.ts` (real record, engine and ladder; fake clock and dispatcher) for a
working harness used by the tests.

**What is real and tested.** `propose.test.ts`, `snapshot.test.ts`, `statements.test.ts`, `pick.test.ts`,
`claims-demo.test.ts` (all in `apps/activity/src/engine/external/`) test validation, recording, the ladder path, the
snapshot schema and privacy guarantees, against the real record/engine/ladder with a fake dispatcher. A browser run of
the debug-handle path is described in `docs/completion/012-G12.md` (a Playwright demonstration of a pick on a2p3). The
debug handle is documented as being for tests; it is not a versioned API.

### 7.2 Path B: recorded proposal files (`model=recorded:<name>`)

**File format** (`apps/activity/src/engine/external/recorded.ts`, `parseRecordedFile`): a JSON array of

```text
{ "when": "<trigger>", "index": 1, "proposal": { ... } }
```

`when` is required and must be in the simulation's trigger list; `index` (default 1, integer ≥ 1) selects the nth
occurrence of the trigger in the current page visit; `proposal` is required and is passed to `propose()` unchanged
(malformed ones included, which is how a file tests rejections). No other keys.

**Behaviour.** Each item fires at most once per page visit, `debounceMs` (250 ms) after its trigger, one at a time in
file order. Occurrences already in the record at page load count (a reload does not re-fire). A `rung` entry resets the
counts. A proposal stopped only by the quiet interval is held (nothing recorded) and retried when the interval ends;
held proposals are dropped at the next page change. `status()` reports `total`, `fired`, and the last 20 `results`.

**Triggers.**

Wildfire (`PROPOSAL_TRIGGERS`, read by `triggerOf`):

| Trigger | Fires on |
|---|---|
| `run-started` | `student-event` `SimulationStarted` |
| `run-ended` | `student-event` `SimulationEnded` with `data.reason === "ByItself"` (natural ends only) |
| `spark-placed` | `student-event` `SparkPlaced` |
| `thinking-saved` | a `thinking` entry |
| `graph-shown` | `student-event` `ChartTabShown` (whoever caused it) |
| `page-entered` | a `rung` entry |

Flood (`FLOOD_PROPOSAL_TRIGGERS`, read by `createFloodTriggerReader` in `apps/activity/src/engine/external/flood-triggers.ts`):

| Trigger | Fires on |
|---|---|
| `run-started` | a student-event whose flood run-lifecycle transition is `started` (not a resume) |
| `run-ended` | transition `completed` (`SimulationEnded` reason `ByItself` while a run is open) |
| `setting-changed` | a student's `RainIntensityUpdated`, `StormDurationUpdated` or `StartingWaterLevelUpdated` |
| `graph-shown` | a student's `SidePanelTabChanged` to `"graph"` (differing from the current tab) |
| `tab-shown` | the same for any other tab value (`gauge1`..`gauge3`, `maps`) |
| `map-layer-shown` | a student's `MapLayerChanged` with a non-empty value |
| `levee-added` | a student's `LeveeAdded` |
| `thinking-saved` | a `thinking` entry |

`FLOOD_SCAFFOLD_TRIGGERS` (`seen-enough`, `run-cut`, `paused-past-peak`, `stance-given`, `page-entered`, `page-left`,
`returned`) exist but are fired only for the built-in situations table; a recorded file may not name them.

**Where files go.** Files are bundled at build time with `import.meta.glob`; nothing is fetched at run time:

| Simulation | Directory (bundled) | Bundled today |
|---|---|---|
| wildfire | `fixtures/wildfire-model/engine/proposals/*.json`, plus exactly `fixtures/claims-map/proposals/claims-demo.json` (`apps/activity/src/engine/external/library.ts`) | `graph-notice`, `rejections`, `statement-rival`, `claims-demo` |
| flood | `fixtures/claims-map/proposals/flood-*.json` (`apps/activity/src/engine/external/flood-library.ts`) | `flood-demo-a2p1`, `flood-rejections` |

The name is the file name without `.json`. **Adding a file requires a rebuild and redeploy**; the deployed site can
only replay the files bundled into it. `recorded.test.ts` pins the wildfire list. Other files under
`fixtures/claims-map/proposals/` (`pick-*.json`, `lab-situations.json`) are used by tests and are not selectable.

**Steps, wildfire.** `?sim=wildfire-model&page=a2p3&model=recorded:graph-notice` (with the profile; or
`defaults=off&engine=causal&model=recorded:graph-notice`). Add `claims=1` (already in the profile) for files with
`pick`. Check `window.__hazbot.engine.proposer()`.

**Steps, flood.** Flood's recorded path needs `claims=1` and a `model=recorded:<flood file>`, and **`situations=1`
must be off** because the situations table refuses to share the page with `model=`
(`features/engine.ts`: "situations=1 is refused with model=: the flood chooser takes one source"). With the deployed
profile that means: `?sim=flooding-model&page=a2p1&model=recorded:flood-demo-a2p1&situations=0`. `pose:flood-card`
picks need `statements=1` (in the profile). Status: `window.__hazbot.floodChooser.proposer()`; refusals:
`window.__hazbot.floodChooserRefused`.

**Flood proposals differ from wildfire's** (`apps/activity/src/engine/external/flood.ts` header):

- a `pick` is **required** (no pick → `invalid-pick`);
- allowed keys: `pick`, `intent`, `actions`, `words`;
- actions: validated with flood's vocabulary, all or nothing, `say` refused, gate/operate/edit refused, source `model`;
  a pointing proposal with no pulse on its anchor gets one added (with `flood-ladder=1`);
- intent: only for `pose:flood-card` (keys `name`, `target`, `rung`; any `words` → `statement-words`; `name` the
  node kind's intent; `rung` 6) or, with `flood-ladder=1`, a `ladder:flood-<affordance>` move (rung 1-3, no words);
- an accepted posing writes one `support` (`ladderRung: 6`, `source: "model"`, `presenter: "activity"`) and the card's
  posing; the flood external then writes exactly one `uptake` (`taken` at the first answer, `superseded` on a page
  change or another posing);
- a flood ladder refusal is one `action-rejected`, code `refused`, reason `ladder <refusal>: <detail>`.

Example flood file items (`fixtures/claims-map/proposals/flood-demo-a2p1.json`):

```json
[
  { "when": "setting-changed", "index": 1, "proposal": { "pick": { "claim": "ST-F-008", "move": "attend:hazbot" },
    "actions": [ { "type": "lookAt", "target": { "kind": "anchor", "id": "rain-duration" } },
                 { "type": "pointAt", "target": { "kind": "anchor", "id": "rain-duration" } } ] } },
  { "when": "run-ended", "index": 1, "proposal": { "pick": { "claim": "ST-F-005", "move": "pose:flood-card" },
    "intent": { "name": "rival", "target": "ST-F-005", "rung": 6 } } }
]
```

**What is real and tested.** `recorded.test.ts`, `flood.test.ts`, `flood-triggers.test.ts`,
`flood-triggers-scaffold.test.ts`, `claims-demo.test.ts`, and `apps/activity/src/claims/flood-proposals.test.ts`.
Whether `model=recorded:<flood file>` with `claims=1` behaves sensibly on `sim=lab` or `sim=evolution-readiness`
(which also have a facts member and so reach the same code path) is not determined.

### 7.3 Path C: reading stored records over HTTP

**What exists.** A Cloudflare Pages Function (`apps/activity/functions/api/[[route]].ts` → `createEdgeUsersApi` in
`apps/activity/src/users/server/edge.ts`) over D1 (tables in `apps/activity/migrations/0001_users.sql`) and R2. It
stores records only for **users**: a page opened with `users=1` or `user=<id>` (or a landing page's Start link, which
carries `users=1`), and only while that user is open "live" in that browser (a user opened from a link or typed id
opens in view mode, writing nothing, unless created there or "Continue as this user" was chosen:
`apps/activity/src/users/mode.ts`). Without users, the record stays in the browser's `localStorage` and nothing is
sent anywhere.

**User ids** match `^[a-z]{2,12}-[a-z]{2,12}-[a-z]{2,12}-[0-9]{2}$` (`USER_ID_SHAPE`, `apps/activity/src/users/id.ts`).
There is **no route that lists users**; you must already know an id.

**Routes, exactly as coded** (all under `API_BASE` = `/api/users`; JSON responses with `Cache-Control: no-store`):

| Method | Path | Request body | Success response | Notes |
|---|---|---|---|---|
| GET | `/api/users` | — | 200 `{"api":"hazbot-demo-users","version":1}` | Health probe; other methods 405. |
| GET | `/api/users/<id>` | — | 200 `{"id", "place", "records": {<sim>: [<entry>, ...]}, "marks": {<key>: <string>}, "content": [{"sim","item","piece"}]}` | The whole user. 404 `unknown-user`. |
| PUT | `/api/users/<id>` | — | 201 `{"id","made":true}` or 200 `{"id","made":false}` | Create if absent. |
| POST | `/api/users/<id>/records/<sim>/entries` | one entry (JSON object with `kind`, `seq`, `at`) | 200 `{"last": <seq>}`; 200 `{"last","already":true}` for an exact repeat; 409 `{"error":"seq","last"}` when `seq` ≠ stored last + 1 | Body cap 512 KiB. The entry is validated by the record's own reader (`parseExport` over stored record + line); 400 `entry refused: <problem>`. |
| GET | `/api/users/<id>/content/<sim>/<item>/<piece>` | — | 200 the stored JSON | `piece` in `picture`, `state`, `replay`. 404 `no-piece`. |
| PUT | `/api/users/<id>/content/<sim>/<item>/<piece>` | JSON | 200 `{"ok":true}` | Cap 16 MiB. |
| DELETE | `/api/users/<id>/content/<sim>` | — | 200 `{"removed": n}` | All pieces of a simulation. |
| DELETE | `/api/users/<id>/content/<sim>/<item>` | — | 200 `{"ok":true}` | |
| PUT | `/api/users/<id>/marks/<key>` | `{"value": <string>}` | 200 `{"ok":true}` | Cap 2 MiB (e.g. `storyboard:<curriculum>`). |
| DELETE | `/api/users/<id>/marks/<key>` | — | 200 `{"ok":true}` | |
| GET | `/api/users/<id>/place` | — | 200 `{"place": {"sim","page","at"} \| null}` | Where the user was last. |
| PUT | `/api/users/<id>/place` | `{"sim","page","at"}` | 200 `{"ok":true}` | Cap 4 KiB. |
| POST | `/api/users/<id>/reset` | — | 200 `{"backup": n}` | Moves the live user to slot `<id>.<n>`; keeps at most 3 backups. |
| POST | `/api/users/<id>/copy` | `{"to": <new id>}` | 201 `{"id": <to>}` | 409 `exists` if taken. |

Errors are JSON `{"error": <code or message>, "message": <message>, ...}` with 400 (`bad-id`, `bad-sim`, `bad-item`,
`bad-piece`, `bad-mark`, bad JSON), 404 (`unknown-user`, `no such route`, `not-found` outside `/api/users`), 405, 409,
413 (body over cap), 500. `<sim>` must be one of `DEMO_USER_SIMS`: `wildfire-model`, `flooding-model`,
`connected-bio-spaces`, `evolution-readiness`, `lab`.

**A stored record line** is the entry exactly as the page appended it (`JSON.stringify` of the parsed body), keyed by
`(slot, sim, seq)` in table `entries`. `GET /api/users/<id>` returns each simulation's entries in seq order, as an
array, with simulations in `DEMO_USER_SIMS` order. Only the live user is returned under `<id>`; backups live under
slots `<id>.<n>`, which are not valid ids for the routes (the id shape forbids the dot), so backups are not readable over
HTTP.

**Steps to read a student's record.**

```
curl -s https://skills-assess.pages.dev/api/users/<id>          # whole user
# then, per simulation, records["wildfire-model"] is the evidence record as an array of entries
```

Feed the array to the same readers as an exported record: `packages/reporting/src/record.ts` (`parseRecordJsonl`
reads JSONL; build JSONL by joining `JSON.stringify(entry)` with newlines), or the app's
`apps/activity/src/evidence/export.ts` (`parseExport`, which upgrades and validates). To compute Facts / LearnerState /
a snapshot offline, call `deriveFacts`, `deriveState` and `buildSnapshot` from `apps/activity/src/engine/` on those
entries (as the fixtures tests do). `@hazbot/reporting` (`packages/reporting/src/index.ts`) offers record reading,
evidence-item extraction (`extract.ts`), ratings and a report assembler (`report.ts`) that ties every rating to item ids
and every item to record seqs.

**What is real and tested.** `apps/activity/src/users/server/edge.test.ts` (Miniflare's local D1 and R2) and
`api.test.ts` (the dev server's identical routes). `docs/DEPLOY-CLOUDFLARE.md` gives curl checks. On the deployed
site the health probe `GET /api/users` answered `{"api":"hazbot-demo-users","version":1}` on 2026-12-16, and the
store holds users' records there.

**Caution.** There is no authentication: anyone who knows an id can read, append to, reset or copy that user
(section 9.2). Writing to a student's record from outside is possible over this API but would bypass every rule in
section 8; do not do it.

---

## 8. Rules of the house

An outside engine must respect these. Most are enforced in code; the rest are project rules stated in code comments.

1. **The dispatcher is the single gate.** Everything Hazbot or the page does toward the student passes through
   `dispatch` (`apps/activity/src/actions/dispatcher.ts`: validate → permission → hold reachability → queue → realise
   → record), and every request ends as exactly one record entry. Proposals reach it only as source `model`. Do not
   use `window.__hazbot.dispatch()` (a test hook that accepts any source) to impersonate `script` or `rules`.
2. **Hazbot does not speak.** A `say` from a proposal is refused (`hazbot-speech`) for any presenter. Words given with
   an intent are shown by the page's card (presenter `activity`), never as Hazbot's speech bubble.
3. **Student-facing wording comes from approved rows.** Statements are posed only with their approved table words (a
   proposal names the id and may not carry words: `statement-words`). Interface wording is looked up in the wording
   stores by row id with a status (`apps/activity/src/features/scaffold-words.ts`): `approved` rows are shown, `draft`
   (and unconfirmed `approved-reuse`) rows only with `drafts=1` and marked "[draft]", `withdrawn` never; a surface
   whose words are not approved renders nothing. Do not write new student-facing wording. Note: the wildfire intent
   form's `words` field is the one proposal path that accepts caller-supplied text (checked only by `WORDS_RULES`;
   the moves table marks such moves `words: "caller-supplied"`); and "Change my mind" sibling replies may carry
   unfiltered model text by an owner decision (`cmm-responder.ts`, "MODEL WORDS"), though no model is connected there.
4. **The model never decides the student's case.** The design doc (section 4.6): an external model "does not decide
   the student's case; code does". No field anywhere is a score, level or verdict; a statement response is "evidence of
   what the student said, never a verdict"; free text is stored, never interpreted by code.
5. **Never give the answer, never rule correct or incorrect, point back to the model** (design doc 4.4); enforced for
   proposal words by the `verdict`, `steering` and `answer` rules.
6. **Respect the budget and the ladder.** Start low; a proposal cannot supersede an open episode; at most 6
   engine-initiated interventions per page visit, 20 s apart; rungs 1-2 only while a run is in progress.
7. **Privacy.** The snapshot holds no names and cuts text to 280 characters, but it does carry the student's own words
   and fine-grained behaviour. `docs/completion/E8.md` lists consent and a data agreement as unbuilt prerequisites for
   sending it outside.

---

## 9. Not built yet, gaps, and disagreements

### 9.1 Not built

- **No network transport to an outside model.** `apps/activity/src/engine/external/index.ts`: "Nothing here calls a
  model or the network." `apps/activity/src/actions/import-graph.test.ts` statically forbids `engine/external/` from
  reaching network APIs, and the external tests stub `fetch` to throw. A search of `apps/` and `packages/` source at
  this commit found `fetch(` only in the user store client (`apps/activity/src/users/shared.ts`, `choose.ts`) and the
  avatar asset loader (`packages/stage/src/character.ts`, `family-character.ts`), and no model provider SDK or API
  host. Per `docs/completion/E8.md`, transport, credentials, rate limits, cost caps, a prompt, a stale-answer policy,
  consent and evaluation are all unbuilt.
- **No runtime loading of proposal files.** Recorded files are bundled at build time.
- **A model "Change my mind" responder** (plan 017) is on hold; only the port and a rule responder exist
  (`apps/activity/src/engine/external/cmm-responder.ts`).
- **Rung 8 ("show", operate tier)** is on hold; `operate` is off for every source.
- **Inquiry policies `forecasting` and `mitigation`**: types only; "Only `causal` is built" (`INQUIRY_TYPES` comment).
- **Idea targets on the ladder beyond statements**: "No target of kind `idea` exists yet" (`ENGINE_TARGET_IDS` comment).
- **Evidence refs `graph` and `snapshot`**: reserved, no fields.

### 9.2 Gaps an integrator will hit

- **The causal engine supports only wildfire pages `a2p3`, `a2p4`, `a2p5`.** On other wildfire pages `facts` and
  `state` are null, statements cannot be started (`not-poseable`), but intent and actions proposals are not blocked.
- **Flood, Evolution Readiness, the Lab and Connected Bio have no engine snapshot and no `createExternal`.** Flood has
  only the recorded-file path (and `floodChooser.propose` in that mode); the others have none found.
- **No authentication on the HTTP API.** No route checks a credential; ids are described in code as not secret
  (`docs/DEPLOY-CLOUDFLARE.md`: "ids are not secret"). Any caller can read, append, reset, copy or delete content.
- **No listing of users or sessions**, no per-simulation read route, no change feed: you read the whole user and diff.
- **Records exist server-side only for users opened live with `users=1`/`user=<id>`.** Otherwise only in the browser.
- **The live wildfire snapshot never carries claim menus** (`menusFor` is not passed; section 4.4).
- **`intent-refused` has no `source`**, so model and policy refusals cannot be told apart from the entry alone.
- **Proposals and the built-in policy share one ladder** when `model=` is absent; with it, the policy is off for the
  whole page.
- **Busy states refuse proposals** with `episode-open` (tour, replay viewer, intro and arc points; all can be on via
  the profile: `tour=1`, `intro=1`).
- **Fade can change your start rung** (section 5.2).
- **A snapshot is a point-in-time read**; `propose()` re-checks everything when it runs, and no stale-answer policy
  exists.
- **The words rules are heuristics** (word lists), not judgements.
- **Not determined:** whether `situations=1` on Evolution Readiness mounts without `drafts=1` given its rows are marked
  PROPOSED; the behaviour of the flood recorded path on `sim=lab` / `sim=evolution-readiness`; the exact `reason` text
  the dispatcher writes for `not-permitted` (tests assert only that it names the action).

### 9.3 On hold or proposed (from code comments)

Lab ladder targets and Lab/ER situations rows are marked PROPOSED; flood's and wildfire's are in use. `sibling`
presenter speech (`say` by a sibling) is "designed and built later" (`SPEECH_PRESENTERS` comment).

### 9.4 Disagreements between docs and code (code used)

1. **Recorded file directory.** `docs/completion/E8.md` and the header of `recorded.ts` say
   `fixtures/engine/proposals/<name>.json`; `library.ts` globs `fixtures/wildfire-model/engine/proposals/*.json`, and
   `fixtures/engine/` does not exist. `docs/completion/009-M1.md` says the statement fixture is in a `statements/`
   subdirectory; it is at `fixtures/wildfire-model/engine/proposals/statement-rival.json`.
2. **`run-ended` counting.** `docs/completion/012-G12.md` says `run-ended` counts every `SimulationEnded` including
   Restart; `triggerOf` now fires only on `reason === "ByItself"` (an owner ruling of 2026-12-04 recorded in the code).
3. **Steering ban condition.** The `rules.ts` header says the ban lifts when a completed run "has varied the page's
   variable"; `createExternal` lifts it when any completed run's zones differ on any zone variable.
4. **E8's evidence-kind count** (14) and claims that `claims` is not passed on the live page (`012-G11.md` decision 2)
   are historical: `EVIDENCE_KINDS` has 32 kinds, and `features/engine.ts` passes the claim table under `claims=1`.
5. **Supported pages.** E8 says the policy supports `a2p3`/`a2p5`; the code adds `a2p4`.

---

## 10. File map

| Path | What |
|---|---|
| `packages/contracts/src/engine.ts` | Engine contract: all engine enums, Facts, LearnerState, EngineSnapshot, proposals, rejections, triggers, budgets. |
| `packages/contracts/src/actions.ts` | Action vocabulary, tiers, sources, permissions, rejection codes. |
| `packages/contracts/src/evidence.ts` | Every evidence entry type. |
| `packages/contracts/src/claims/claim-snapshot.ts`, `claim-reach.ts`, `claim-moves.ts` | Claims part, menus, moves table. |
| `packages/contracts/src/sims/*.ts` | Per-simulation vocabularies; flood snapshot type. |
| `packages/contracts/src/statements/*.ts` | Generated statement and triad tables. |
| `apps/activity/src/engine/external/propose.ts` | `createExternal`, `validateProposal`. |
| `apps/activity/src/engine/external/snapshot.ts`, `snapshot-schema.ts`, `snapshot.schema.json`, `schema-check.ts` | Snapshot builder, schema, checker. |
| `apps/activity/src/engine/external/rules.ts` | Words rules. |
| `apps/activity/src/engine/external/recorded.ts`, `library.ts`, `flood-library.ts`, `flood-triggers.ts`, `flood.ts` | Recorded mode, bundled files, flood external. |
| `apps/activity/src/engine/index.ts`, `ladder/`, `facts/`, `state/`, `policy/` | The engine. |
| `apps/activity/src/features/engine.ts` | Run-time wiring, URL parameters, debug handle. |
| `apps/activity/src/defaults.ts` | Defaults profile. |
| `apps/activity/src/actions/dispatcher.ts` | The single gate. |
| `apps/activity/src/users/server/edge.ts`, `rules.ts`, `apps/activity/migrations/0001_users.sql` | HTTP store. |
| `packages/reporting/src/` | Offline reading and reporting. |
| `fixtures/wildfire-model/engine/*.jsonl`, `fixtures/claims-map/snapshots/`, `fixtures/claims-map/proposals/` | Example records, snapshots, proposal files. |

---

## 11. Quick reference for LLMs

All values copied from source at commit `88eb099c`, branch `ux031`.

### 11.1 Enums

```jsonc
// packages/contracts/src/engine.ts
"ACTORS": ["student","hazbot","activity"],
"ASSISTANCE_STATES": ["unaided","cued","revealed","prompted-neutral","prompted-content","told","unaided-after-support"],
"INTENT_NAMES": ["elicit","predict","notice","orient","compare","nameGap","reason","returnToSim","seekEvidence","rival","backFromOutcome","limits","affirm","encourage","holdBack"],
"ENGINE_TARGET_KINDS": ["control","phenomenon","representation","page-element","idea"],
"ENGINE_TARGET_IDS": ["graph-tab","graph-line","thinking-box","setup-button","burned-region","instructions"],
"ENGINE_TARGETS": {"graph-tab":"control","graph-line":"representation","thinking-box":"page-element","setup-button":"control","burned-region":"phenomenon","instructions":"page-element"},
"NOTICING_TARGET_IDS": ["graph-tab","graph-line","thinking-box","setup-button","burned-region","instructions","vegetation-key"],
"IDEA_TARGET_IDS": "= WILDFIRE_STATEMENT_IDS (53: ST-W-001..ST-W-050 with gaps, ST-X-001..ST-X-006)",
"FLOOD_IDEA_TARGET_IDS": "= FLOOD_STATEMENT_IDS (43: ST-F-001..ST-F-044 with gaps)",
"FLOOD_LADDER_TARGET_IDS": ["flood-rain-amount","flood-storm-length","flood-starting-water-level","flood-levees","flood-graph","flood-gauge1","flood-gauge2","flood-gauge3","flood-maps","flood-time-slider"],
"LAB_LADDER_TARGET_IDS": ["lab-starting-water-level","lab-rain"],
"LADDER_RUNGS": [
  {"rung":0,"name":"wait","records":"unaided","wordless":true,"presenter":"activity"},
  {"rung":1,"name":"glance","records":"cued","wordless":true,"presenter":"hazbot"},
  {"rung":2,"name":"indicate","records":"cued","wordless":true,"presenter":"hazbot"},
  {"rung":3,"name":"emphasise","records":"cued","wordless":true,"presenter":"hazbot"},
  {"rung":4,"name":"reveal","records":"revealed","wordless":true,"presenter":"hazbot"},
  {"rung":5,"name":"focus","records":"revealed","wordless":true,"presenter":"hazbot"},
  {"rung":6,"name":"ask","records":"prompted-content","wordless":false,"presenter":"activity"},
  {"rung":7,"name":"tell","records":"told","wordless":false,"presenter":"activity"}],
"LADDER_START_REFUSALS": ["budget","quiet-interval","run-in-progress","episode-open","invalid-request"],
"INQUIRY_TYPES": ["causal","forecasting","mitigation"],
"THINKING_BOXES": ["think","maybe"],
"FRAME_VARIABLES": ["drought","wind-speed","wind-direction","terrain","vegetation","spark-position"],
"FRAME_OUTCOMES": ["spread","burned-area","intensity"],
"FRAME_DIRECTIONS": ["increase","decrease","stay-the-same"],
"IDEA_SOURCES": ["student","sibling","student-edited"],
"EVIDENCE_REF_KINDS": ["run","runPoint","graph","snapshot","item"],
"ELICITATION_FORMATS": ["statements","short-question","sentence-starter","fill-in-frame","chained-frame","interaction-frame"],
"STATEMENT_RESPONSES": ["agree","disagree","wonder","opinion"],
"CERTAINTIES": ["not-sure","a-little-sure","fairly-sure","very-sure"],
"IDEA_NODE_KINDS": ["knowledge","misconception"],
"IDEA_POLARITIES": ["supports","refutes","prediction","opinion","neither"],
"IDEA_ITEM_KINDS": ["response","shown-by"],
"UPTAKE_OUTCOMES": ["taken","timed-out","superseded"],
"ZONE_VARIABLES": ["terrain","vegetation","drought"],
"PROCESS_PHASES": ["generating","transforming","arguing"],
"PROCESS_FACTS": {"generating":["ran","changed-setup","predicted-before-run","varied-target","varied-target-between-runs","fair-test","repeated-setup"],"transforming":["graph-seen-after-run","graph-range-changed"],"arguing":["claim-stated","alternative-held","claim-revised-after-run","run-cited"]},
"INVESTIGATION_GAPS": {"not-run":"generating","prediction-not-made":"generating","at-starting-state":"generating","target-not-varied":"generating","single-condition":"generating","confounded":"generating","sparks-missing":"generating","graph-not-seen":"transforming","claim-not-stated":"arguing","claim-not-revisited":"arguing"},
"REASONING_DIMENSIONS": ["materials","space","time"],
"WARRANT_KINDS": ["controlled-comparison","converging-evidence","back-from-outcome","analogy-and-limits"],
"CONVERGING_SOURCES": ["fair-run-on-map","graph-after-fair-run","another-fair-run"],
"DIMENSION_SOURCES": ["frame-variable","frame-outcome","varied"],
"PROPOSAL_FORMS": ["intent","actions"],
"WORDS_RULES": ["empty","length","verdict","steering","answer"],
"PROPOSAL_TRIGGERS": ["run-started","run-ended","spark-placed","thinking-saved","graph-shown","page-entered"],
"FLOOD_PROPOSAL_TRIGGERS": ["run-started","run-ended","setting-changed","graph-shown","tab-shown","map-layer-shown","levee-added","thinking-saved"],
"FLOOD_SCAFFOLD_TRIGGERS": ["seen-enough","run-cut","paused-past-peak","stance-given","page-entered","page-left","returned"],
"PROPOSAL_REJECTIONS": {"not-an-object":"invalid-parameter","unknown-key":"invalid-parameter","both-forms":"invalid-parameter","neither-form":"invalid-parameter","unknown-intent":"unknown-type","invalid-intent":"invalid-parameter","unknown-target":"unknown-target","invalid-words":"invalid-parameter","words-without-intent":"invalid-parameter","no-actions":"invalid-parameter","too-many-actions":"invalid-parameter","hazbot-speech":"refused","statement-words":"invalid-parameter","statement-refused":"refused","invalid-pick":"invalid-parameter","pick-not-within-reach":"refused","pick-not-on-menu":"refused","pick-not-available":"refused","pick-mismatch":"invalid-parameter"}

// apps/activity/src/engine/policy/causal.ts
"STATEMENT_INTENTS": ["rival","compare"]          // rival = misconception statement, compare = knowledge

// packages/contracts/src/actions.ts
"TIERS": ["indicate","view","annotate","gate","operate","edit"],
"SOURCES": ["script","rules","model"],
"PRESENTERS": ["hazbot","activity","sibling"],
"SPEECH_PRESENTERS": ["hazbot","activity"],
"SURFACE_IDS": ["home","prompt","sim","thinking","tray-card"],
"TARGET_KINDS": ["anchor","surface","region","graph"],
"GRAPH_STRETCHES": ["whole","steepest"],
"GRAPH_RANGES": ["all","recent"],
"HIGHLIGHT_STYLES": ["tint","outline","blink"],
"EMOTES": ["react-positive","react-concern","celebrate"],
"ACTION_TYPES": ["moveTo","stepTo","lookAt","pointAt","emote","goHome","pulse","clearPulse","say","view","restoreView","openGraph","closeGraph","setGraphRange","highlight","clearHighlight","highlightGraph","clearGraphHighlight","cover","uncover","hold","operate","setPrompt","clearPrompt","nextPage","caption","familyEnter","familyLeave","familyDeliberate","showSigns","changeSign","lowerSigns","raiseSign","siblingReact","siblingLookAt","siblingPointAt","changeMyMind"],
"REJECTION_CODES": ["unknown-type","missing-parameter","invalid-parameter","unknown-target","not-permitted","hold-unreachable","refused"],
"DEFAULT_PERMISSIONS": {
  "script":{"indicate":true,"view":true,"annotate":true,"gate":true,"operate":false,"edit":true},
  "rules": {"indicate":true,"view":true,"annotate":true,"gate":true,"operate":false,"edit":true},
  "model": {"indicate":true,"view":true,"annotate":true,"gate":false,"operate":false,"edit":false}},
"MODEL_MAY_PROPOSE": ["moveTo","stepTo","lookAt","pointAt","emote","goHome","pulse","clearPulse","view","restoreView","openGraph","closeGraph","setGraphRange","highlight","clearHighlight","highlightGraph","clearGraphHighlight","familyEnter","familyLeave","lowerSigns","raiseSign","siblingReact","siblingLookAt","siblingPointAt"],   // derived: tiers indicate/view/annotate minus "say"

// packages/contracts/src/sims/wildfire-model.ts
"ANCHOR_IDS": ["restart-button","clear-all-button","terrain-button","spark-button","start-button","fireline-button","helitack-button","terrain-panel-container","terrain-next","terrain-wind"],
"EXTRA_ANCHOR_IDS": ["right-panel-tab","right-panel","vegetation-key-switch"],
"REGION_NAMES": ["burned","burning","zone","spark","town"],
"GRAPH_SERIES": ["zone1","zone2","zone3"],
"PREDICATE_NAMES": ["sim.runStarted","sim.runEnded","sim.restarted","sim.sparkPlaced","sim.setupChanged","sim.setupChangedThenRun"],

// packages/contracts/src/evidence.ts
"EVIDENCE_KINDS": ["session","student-event","action-dispatched","action-rejected","action-expired","hold-released","hold-expired","rung","abandoned","thinking","elicitation","support","uptake","intent-refused","sign-pick","statement","time-course","opening","tour-words","saved","unsaved","attachment","storyboard","replay","cmm-turn","question-set","claim-attached","claim-detached","sub-question","context","note","rationale"],
"NO_EVIDENCE_REASONS": ["not-seen-yet","none-of-these","cannot-show","attach-later"],
"CLAIM_FORMS": ["think","claim"],
"CMM_MOVES": ["ask-for-run","ask-which","not-yet","reconsider","concede","close"],
"TOUR_WORDS_FROM": ["caption","gloss","draft"],
"SAVED_ITEM_KINDS": ["run","moment"],
"CONTENT_PIECES": ["picture","state","replay"],
"ATTACHMENT_STANCES": ["supports","against"],
"ATTACHMENT_OPS": ["attach","detach","keep"],
"QUESTION_SOURCES": ["activity","chosen","written"],
"REPLAY_OPS": ["opened","sought","checked","closed"],
"REPLAY_RESULTS": ["exact","differs"],
"TIME_COURSE_READ_POINTS": ["pause","cut"]
```

### 11.2 Limits and timings

| Constant | Value | Source |
|---|---|---|
| `SNAPSHOT_VERSION` | 1 | `packages/contracts/src/engine.ts` |
| `SNAPSHOT_TEXT_MAX` | 280 | same |
| `SNAPSHOT_RECENT_MAX` | 10 | same |
| `PROPOSAL_MAX_ACTIONS` | 8 | same |
| `LADDER_TOP_RUNG` | 7 | same |
| `ENGINE_BUDGET` | `{maxInterventionsPerPageVisit: 6, minQuietIntervalMs: 20000, maxRungDuringRun: 2}` | same |
| `ENGINE_TIMING` | `{debounceMs: 250, elicitTimeoutMs: 45000}` | same |
| `LADDER_WAIT_MS` | `{0:15000, 1:8000, 2:10000, 3:10000, 4:12000, 5:12000, 6:30000, 7:30000}` | same |
| `LADDER_TIMING` | `{uptakeGraceMs: 10000, continuationWindowMs: 60000}` | same |
| `GRAPH_WORTH_SHOWING_ACRES` | 6000 | same |
| `IDEA_RUNG` | 6 | `apps/activity/src/engine/ladder/targets.ts` |
| `SENTENCE_MAX_LENGTH` (words) | 140 | `apps/activity/src/engine/policy/words.ts` |
| `BANNED_PHRASES` | 22 phrases (section 5.6) | `apps/activity/src/engine/external/rules.ts` |
| Recorded proposal copy in record | 2000 chars (`RECORDED_LIMIT`) | `apps/activity/src/engine/external/propose.ts` |
| Recorded file name | `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$` (`RECORDED_NAME`) | `apps/activity/src/engine/external/recorded.ts` |
| Recorded results kept | 20 | same |
| `TEXT_MAX_LENGTH` | 400 | `packages/contracts/src/actions.ts` |
| `HOLD_MAX_MS_LIMIT` | 300000 | same |
| `FLOOD_SNAPSHOT_VERSION` | 1 | `packages/contracts/src/sims/flood-snapshot.ts` |
| `CMM_TEXT_MAX_CHARS` / `CMM_MAX_CITED` | 500 / 2 | `packages/contracts/src/evidence.ts` |
| `NOTE_MAX_CHARS` / `QUESTION_MAX_CHARS` / `QUESTION_MAX_VARIABLES` | 140 / 140 / 16 | same |
| `STORYBOARD_ENTRY_MAX_CHARS` | 131072 | same |
| HTTP body caps (`CAPS`) | entry 524288, content 16777216, mark 2097152, small 4096 bytes | `apps/activity/src/users/server/rules.ts` |
| `SERVER_MAX_BACKUPS` | 3 | same |
| `DEMO_USER_SIMS` | `["wildfire-model","flooding-model","connected-bio-spaces","evolution-readiness","lab"]` | same |
| `USER_ID_SHAPE` | `^[a-z]{2,12}-[a-z]{2,12}-[a-z]{2,12}-[0-9]{2}$` | `apps/activity/src/users/id.ts` |
| `API_BASE` / API name / version | `/api/users` / `hazbot-demo-users` / 1 | `apps/activity/src/users/api-shape.ts` |
| Causal pages | `a2p3`, `a2p4`, `a2p5` (`INQUIRY_OF_PAGE`) | `apps/activity/src/engine/state/pages.ts` |

### 11.3 Proposal grammar in one block

```jsonc
// wildfire (createExternal / __hazbot.engine.propose / recorded file "proposal")
{ "intent": { "name": INTENT_NAMES, "target": ENGINE_TARGET_IDS, "rung": 0..7, "series"?: "zone1"|"zone2"|"zone3" },
  "words"?: "<=140 chars, passes WORDS_RULES",          "pick"?: { "claim": "...", "move": "..." } }   // pick only with claims=1
{ "intent": { "name": "rival"|"compare", "target": IDEA_TARGET_IDS, "rung": 6 },  "pick"?: {...} }      // no words, no series
{ "actions": [ 1..8 Actions of tier indicate|view|annotate, never "say" ], "pick"?: {...} }             // all or nothing

// flood (recorded file only, claims=1, situations off); pick REQUIRED
{ "pick": {...}, "actions": [ ... ] }                                                      // attend:hazbot, offer-first-run
{ "pick": {...}, "intent": { "name": "rival"|"compare", "target": "ST-F-...", "rung": 6 } }  // pose:flood-card, needs statements=1
{ "pick": {...}, "intent": { "name": ..., "target": FLOOD_LADDER_TARGET_IDS, "rung": 1..3 } } // ladder:flood-*, needs flood-ladder=1

// recorded file
[ { "when": PROPOSAL_TRIGGERS | FLOOD_PROPOSAL_TRIGGERS, "index"?: 1.., "proposal": <one of the above> } ]
```
