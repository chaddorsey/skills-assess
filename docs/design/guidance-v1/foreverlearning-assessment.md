# Where ForeverLearning fits in experimental Hazbot

**Partner update.** See the [Activity Player integration addendum](activity-player-integration.md) for verified automatic event turns, intentional silence and bounded directives in Concord’s partner contract. This earlier assessment covers the public APIs.

Decision note for [Plan 033](../../plans/2026-12-17-033-feat-pedagogical-opportunities-plan.md) · 17 December 2026 · [Synthetic request examples](foreverlearning-examples.json)

**Keep Hazbot responsible for noticing, waiting and acting on the simulation. Add an optional tutor conversation at a meaningful point in the student's work.** Use the same matrix row to define what the simulation can observe, what the tutor could ask and what would count as later independent evidence. This gives us a way to test whether a conversation adds anything beyond a well-timed local gesture.

This is a proposed design. I reviewed the [Learn kits](https://developers.foreverlearning.ai/build/), [Conversations kits](https://developers.foreverlearning.ai/build/conversations/), linked product guides and published contracts (API version `2026-12-01`). The supplied workspace brief covers two products and invented learners only. Concord's Activity Player and CLUE use a separate workspace. No authenticated catalog, private release, generated responses or student data were used here.

## The decision that depends on Concord

The [Task 25 notes](https://github.com/concord-consortium/wildfire-model/blob/49c90f58af9b1c5291b206c7d8f60cb11677e849/docs/scaffolding-matrices/task-25.md) envision **CogOS** sending instructions and highlights. The public Learn contract describes tutor turns. I found no public operation that consumes the [bounded adviser packet](advisor.schema.json), returns one of our candidate IDs or wait, and can run without speaking to a learner. The generic runtime's `context` and `reengage` fields do not specify that behavior. The documentation MCP servers help developers read contracts. They provide no such execution path.

**Ask for a redacted example of one Activity Player exchange** from a model event through the proposed intervention, including what happens if the learner has already moved on. Three answers would change implementation.

1. Does the assigned release consume a registered skills library and task bindings, and who issues shared skill IDs? Can we distinguish task-specific evidence from transfer?
2. Can it read the actual conditions, outcomes and selected artifacts for a particular run? What event and question identifiers does it recognize? Are app activity, Memory access and workspace profile settings available under the agreement?
3. Can it propose a typed move or no action, bound to our evidence revision, without generating a learner-facing turn? What are cancellation, timing, memory writes, cost and safety semantics?

If the third answer is yes, build a separate adapter to G4. Preserve host validation, deadlines, permissions, budgets and abstention. Test recorded decisions in replay before enabling a connection. If only words come back, use the tutor interface below. The [catalog](https://developers.foreverlearning.ai/catalog/) explicitly allows for private APIs.

## Who decides what

| Moment | Local responsibility | Possible platform contribution |
|---|---|---|
| Student explores, scrubs a graph or edits | Maintain the investigation state and evidence cutoff. Wait during productive activity. | None required. No tutor turn per event. |
| A comparison is ready and the graph is available | Check purpose, comparability, previous inspection, current focus and assistance budget. Offer one glance or wait. | None for G5. Preserve the original comparison. |
| Student submits a claim with linked runs in a designated review activity | Freeze the submitted version and identify the runs the student actually cited. State in advance that submission starts AI review. Leave the simulation usable. | Learn **feedback** on the submitted reasoning. **Guided** for a next-step question. **Explain** when the learner supplies a method or solution to unpack. |
| A finished storyboard leaves an important ambiguity | Select one or two targets, record previous assistance and retain the original work. | A separate **Diagnostic** interview can ask how the student reasoned. Record what emerged only after probing. |
| Student wants to defend a position | Offer an optional rehearsal and preserve the original claim. | **Conversations** with a skeptical partner, a separate Coach and a debrief. Return to the storyboard for an independent revision. |

The student need never request a hint for a local cue or a preannounced review. Keep saving, navigating and revising independent of engaging with a tutor. Use the student's actual submission as learner input. A new Learn session can instead generate an explicitly requested opening with an empty prompt. A click, a pause or a trigger is never a fabricated learner message. Establish permission for any automatic sharing before adopting this design.

### One matrix, three uses

Use the [draft skill library](https://github.com/concord-consortium/wildfire-model/blob/49c90f58af9b1c5291b206c7d8f60cb11677e849/docs/scaffolding-matrices/skills-library.md) as a versioned source for three projections.

* **Detect locally.** Bind skill, inquiry purpose, prerequisites, observable predicates, missing observations, competing explanations and licensed opportunities. In Task 25, changing the spark location may test generality across slopes. In Task 41, varying the setup breaks a set of repeated trials. In Task 46, compare a tool intervention with a baseline. Run count alone cannot choose a teaching move.
* **Teach or probe.** Write a short task brief for ordinary Learn sessions. For Diagnostic, translate a few rows into targets and separate student work, application observations and teacher criteria. Leave `shared_skill_id` null until an agreed mapping exists. Keep full matrices and answer keys out of learner prompts.
* **Evaluate.** Preserve each claim, run and storyboard revision and its provenance. Use [critical thinking rule set 3](../../pedagogy/CT-RULES-3.md) independently. A supported finding in Wildfire suggests a later check in Flood. A transfer claim needs new evidence in Flood.

### A case that can distinguish good guidance from bad guidance

In [Task 41](https://github.com/concord-consortium/wildfire-model/blob/49c90f58af9b1c5291b206c7d8f60cb11677e849/docs/scaffolding-matrices/task-41.md), the keyed hardest town to predict is Rolling Rock. Suppose three matched, complete fires yield these **invented** outcomes.

| Town | A | B | C |
|---|---|---|---|
| Hillsboro | spared | spared | spared |
| Rolling Rock | spared | spared | spared |
| Sunrise | burned | burned | burned |

The student writes “I can't pick one yet. It was the same every time for each town. I would try more runs.” The local system can verify the repetitions (`evidence.replicate`). It cannot infer that the student counted outcomes (`evidence.frequency`) simply because our code counted them. Their explanation is consistent with the sample. Avoid correcting them toward the key.

A useful probe might be “What would have to happen in the next few runs for one town to become harder to predict than the others?” This is an illustrative prompt. We have yet to observe what Learn would say. Contrast with the same runs and “Hillsboro can never burn,” then hold the claim fixed and change Rolling Rock to burned, spared, burned. This tests whether feedback tracks *both* the student's inference and the data. With a missing outcome or an early snapshot, retain unknown. The matrix identifies missing snapshot-time evidence. Do not infer what the student saw from the final state.

This is an adapted test case for the experimental app. It assumes no existing Task 41 page there. The checked matrix set covers Wildfire 25, 41 and 46. Tasks 33 and 34 need their own bindings for choices, area versus rate, intensity and relevant observation time.

## Two interfaces with different promises

Keep [the current in-page engine](../../EXTERNAL-ENGINE-API.md) and [G4](README.md) in control of native actions. The proposed local adviser may take up to 1,500 ms and receives only bounded facts. Select from up to three approved candidates or wait. No free text, user IDs, provider history or new actions cross that boundary.

Add a **separate asynchronous tutor interface** behind an authenticated server. It handles preparation, a submitted turn or opening, streamed events, recovery, closeout and evidence reads. Give each session a visible AI tutor panel, an associated task and an immutable reference to the work under review. During the exchange, suppress competing unsolicited guidance on that focus. If the learner edits meanwhile, keep the response attached to the old version. Invalidate any dependent simulation gesture. Always preserve the safety response.

| Integration point | Proposed behavior |
|---|---|
| [Learn setup](https://developers.foreverlearning.ai/docs/learn/#setup) | Read `GET /v1/quest/catalog` for the actual assignment, then `POST /v1/quest/sessions`. Use one stable investigation per task, with `kind: open` and a short assignment (2,000 characters maximum). Setup is fixed. Preparing is free. A first turn on another session in the same assignment closes the prior one and can bill for closeout even if the new turn fails. Make transitions explicit. |
| [Teaching](https://developers.foreverlearning.ai/docs/learn/#controls) | `POST /v1/chat` with session, learner prompt and `quest.operation` set to `turn`. Specify posture each teaching turn. `requested_support` can request auto, hint, framework, example or coaching. These are preferences. No guarantee of the wording or pedagogy. Upload a student-visible run excerpt through [attachments](https://developers.foreverlearning.ai/docs/learn/#files) and pass its handle on an ordinary turn. Test interpretation of graphs separately. |
| [Diagnostic](https://developers.foreverlearning.ai/docs/learn/#diagnostic) | Prepare with `setup.posture` set to `diagnostic` and `setup.assessment` containing goal, sources, items, targets, original result and limitations. Use genuine follow-ups. Read `GET /v1/quest/sessions/{id}/assessment`. Keep findings with evidence, qualifications, coverage and unresolved questions. Record the frozen report after close. A probe changes what happens next, so preserve the pre-interview outcome. |
| [Saved state](https://developers.foreverlearning.ai/docs/learn/#saved) | Read session state, summary and learner profile for observed signals and support history. Preserve source and uncertainty. Separate supplied preferences from observed evidence. Never translate these into a mastery score or an automatic trigger. |
| [Practice](https://developers.foreverlearning.ai/docs/conversation-practice/) | Read `GET /v1/conversation/catalog`, select supported cast and lens, honor consent, create via `POST /v1/conversation/sessions`. Use a short topic (240 characters), gentle handling and a required opening before learner turns. Parse saved `conversation_turn` and final `done`. Review playback and turn-linked debrief after close. Verify that an appropriate persona exists. Keep [Change my mind](../../../apps/activity/src/engine/external/cmm-responder.ts) synchronous with its existing move validation and two-reply bound. |

### Direct activity awareness is conditional

[Learn's workspace profile](https://developers.foreverlearning.ai/docs/learn/#workspace-profile) documents a stronger path for an eligible release under an agreement. With **Use the workspace profile** enabled and Memory access, send declared events to [`POST /v1/attention/events`](https://developers.foreverlearning.ai/docs/memory/#attention) with the Learn session ID as `session_ref`. The documented tutor view includes activity counts and the newest saved answer per question in that session. Do not assume it receives the event stream, exact run pairs, older answers or storyboard history.

Start with typed events for completed runs, graph inspection, evidence linking and submitted revisions if supported. Register field types and question identity first. Preserve ordering and event IDs. Check receipts for dropped events and screening. Written responses require specific coverage. When precise grounding matters, compare what the tutor can recover with the known facts before relying on this route. Keep the local journal authoritative. I found no documented trigger for a Memory write to initiate a tutor turn.

Do not assume this third API is included in the developer brief. Test without shared profile first. Record both profile read and write settings and prior-session exposure. Agree on isolation between conditions before a study. Retained summaries or earlier coaching could change a later answer even with identical current work.

### Transport and delivery

Use product-scoped keys only on the server. Send a stable opaque `X-User-Id`, explicit `X-Assignment-Id`, the pinned API version and a persisted operation key. Serialize turns per session. Recover uncertain results by [request lookup or exact retry](https://developers.foreverlearning.ai/docs/learn/#recovery). Reuse the same body and key for an uncertain tutor turn. Handle new operations separately.

[Learn timing](https://developers.foreverlearning.ai/docs/learn/#timing) is measured in seconds. Render the checked reply at `display_complete`. Process `safety_status` immediately and any later `safety_update`. Validate the receipt and matching `done` before recording success. An error after display leaves an exposure even when saving failed. Closing a panel cannot guarantee cancellation. Follow [the response guidance](https://developers.foreverlearning.ai/docs/learn/#safety), including immediate unchanged crisis replies, a reachable human support path on every turn and explicit handling of unknown status. Keep sensitive safety records separate. [School and child use requires an agreement](https://developers.foreverlearning.ai/security/).

At the brief's rates, an ordinary Learn submission plus closeout costs 10¢, a Diagnostic opening plus two replies and closeout costs 20¢, and a text practice opening plus two replies and closeout costs 12¢. These estimates exclude optional services. Use assignment rates and final receipts in budget calculations.

## Changes to the implementation plan

1. **G1–G3, before any network work.** Add a task binding version, opportunity ID, artifact revision, evidence cutoff, learner-selected evidence, application-derived facts and known gaps. Build the Task 41 cases above as replay fixtures. Add a Task 25 confounded comparison and a Flood transfer case. Verify missing facts stay unknown.
2. **G4–G5.** Keep the existing local picker and glance-versus-wait pilot intact. In parallel, use a mock tutor stream to test a separate review panel. Exercise stale revisions, lost receipts, unavailable service, late safety updates, duplicate submission, session changes and competing cues. Ordinary activity must always remain possible.
3. **G6 and a subsequent study.** Start with invented learners. Compare the same claim alone, the claim with selected run data, and eventually the same case with authorized app activity. Review scientific grounding, answer leakage, type of move actually made, timing, evidence attribution and abstention when data are inadequate. Require no invented run facts, no correction toward the key against the sample, and no action on obsolete evidence before expansion. Check an eligible Concord release separately.
4. **Later classroom question.** At an equivalent review checkpoint, does tutor feedback add to an authored evidence question in the quality of the next independent comparison or explanation? Keep a pre-feedback version. Compare support conditions with equal opportunity to revise. Measure later transfer before offering Diagnostic, or assign the interview separately. Keep voluntary practice distinct from assigned exposure.

### Record the pedagogical interaction

Extend the proposed local journal with linked records. One opportunity may have no turn, several turns, multiple speakers and intervening native help.

| Record | Minimum content |
|---|---|
| Opportunity and decision | Episode, task binding, skill, facts and cutoff, alternatives, eligible choices, wait reason or intended Concord move, assigned condition and acting component |
| Shared work | Scoped artifact and run aliases, version, origin, limitations, projection version and prior assistance. Keep the restricted server mapping separate. |
| Exchange | Local session and operation aliases, product, release or composition hash when available, requested posture and support, served posture and effective support if observed, speaker, safety handling reference, receipt state, latency and cost |
| Exposure | Rendered time and surface, version shown, partial or unsaved status, closure cause, explicit decline, intervening support and return to work |
| Interpretation and outcome | Observed move codes per utterance, evidence-backed findings and uncertainty, next purposeful action, revised artifact, later unassisted evidence and missing follow-up |

Keep raw text, uploads, credentials and provider identifiers out of the general journal and G4. If authorized for research, store the minimum utterances in a separate access-controlled corpus with a deletion path. Without them, mark wording-dependent codes unavailable. A request for a hint may yield multiple dialogue moves. Use the [NTO taxonomy](https://arxiv.org/pdf/2603.05778#page=4) on the delivered words in context. Asking for another run could be `PROMPTING_NEXT_STEP`. Asking why that run supports the claim could be `PROMPTING_SELF_EXPLANATION`. Keep Coach, character, tutor and native cues distinct.

In the [early field analysis](README.md#evidence-that-changes-the-design), 35 of 59 linked Task 34 explanations had another intervening display. Task 24 also showed how following a prompt could look like dismissal. Preserve the whole sequence. For the separate Sandpiper study, export authorized episodes with eligibility, exposure, assistance history, student work before and after, and subsequent behavior. Blind human coders to provider findings before comparing them. Continue to analyze historical records offline. Diagnostic creates new evidence through interaction and cannot reconstruct the original student's reply.

## What was checked

The [examples](foreverlearning-examples.json) are independent illustrative request bodies. The wrapper is local. `attachmentText` represents the contents of a proposed learner-visible file. Replace every placeholder with the correct returned ID. Use a catalog-approved persona.

Six bodies passed local JSON Schema checks against the published [Learn definitions](https://developers.foreverlearning.ai/schemas/learn-v1.json) (two session setups), [runtime definitions](https://developers.foreverlearning.ai/openapi/schemas/developer-runtime.schema.json) (teaching turn and Diagnostic opening) and [Conversations definitions](https://developers.foreverlearning.ai/openapi/schemas/conversation-v1.schema.json) (practice setup and opening). All six rejected an extra top-level `candidateIds` field. This checks structure only. Assignment permissions, content handling, evidence references, practical latency and teaching quality still require a live synthetic test.
