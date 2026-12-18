# Guidance for student-led investigation

[Five operating modes and shared capabilities](modes-and-context.md) govern the broader prototype. The small advisor schema below defines one bounded comparison only. Keep operating mode, experimental limits and transport separate.

Read [the five agency work areas](../../plans/2026-12-17-033-feat-pedagogical-opportunities-plan.md#student-agency-and-the-five-work-areas) and [shared presentation contract](agency-and-interface.md) first. One coordinator covers all presenters. A stable resource shelf remains available in quiet mode. The single-gesture pilot remains unchanged.

Proposed design for [Plan 033](../../plans/2026-12-17-033-feat-pedagogical-opportunities-plan.md) · 17 December 2026 · baseline `e67cbb92`

**Handoff update.** [Revised Plan 033](../../plans/2026-12-17-033-feat-pedagogical-opportunities-plan.md) adds teaching shapes, a journal cutoff alongside the evidence cutoff, the [NTO crosswalk](nto-crosswalk.csv), the [AP partner route](activity-player-integration.md) and a separate hosted comparison branch. The advisor contract here remains local. For online research use the plan’s authenticated journal, release gates and separate experiment storage. Existing shared demo IDs confer no research permissions.

**Help the student advance their own investigation.** Detect a point where a specific move might help. Offer the smallest useful intervention if there is a safe moment. Give the learner time to act. Judge the next experimental decision and the later explanation separately. Students can ignore guidance, decline it or explicitly ask for more help. Every question, run and artifact remains available without a Hazbot click.

The first deliverable is a replay and review tool. The first student-facing experiment would test one bounded cue. Everything in this folder is a proposal. [Sample packets and journal excerpts](examples.json) and the [schema](advisor.schema.json) are executable design examples. They do not install an engine.

## Evidence that changes the design

The December 2026 field pilot covered 104 learners in four Wildfire classes. These observations describe a gated activity. They do not estimate the benefit of automatically showing the same messages.

| Observation | Design decision | Hypothesis left open |
|---|---|---|
| 866 of 1,793 displays were progress or continuation messages. There were 647 walkthrough offers and 423 linked starts. | Keep explicit help available. Require a concrete purpose for proactive advice. Count eligible moments and occasions when the system waited. | Does occasional strategy-specific acknowledgment help more than silence? |
| In Task 34, 40/51 with a linked tour and 8/20 without one started another eligible trial. Among those, 35/40 and 5/8 changed settings. | Record continuation and quality of the comparison independently. An existing saved run can be the right next choice. | Would a light cue change either outcome? Students selected the tours and the task also requested a paused snapshot. |
| On Task 24, 50/52 Next-step dismissals occurred within 500 ms of Next. Following the instruction reproduced the event. | Distinguish a disappearing target from an explicit decline. Instrument rendering, closure and subsequent action independently. | Did the learner still use the advice? |
| 35/59 linked Task 34 explanations followed another display after the initial offer. | Retain all relevant supports and intervening events. Avoid attributing an explanation to the last hint alone. | Does later independent reasoning improve? |

The local evidence screen used transparent word lists. A four-response synthetic model check missed both intended warrants. **Missing text evidence is not evidence of missing reasoning.** Treat an unavailable reading as unknown. No live intervention in the first release depends on semantic scoring.

## Ownership and data flow

```text
EvidenceRecord + host UI state + curriculum capabilities
    → read the investigation through sequence N
    → detect zero or more opportunities with supporting event references
    → apply host eligibility and history rules
    → rank candidates locally or ask a bounded advisor
    → recheck current state and reserve one delivery slot
    → existing scheduler / ladder / responder / dispatcher
    → observe rendering, closure, student actions and artifact revisions

Guidance journal ← decisions and observations at each stage
Guidance history ← fold of the journal and existing recorded supports
```

The host owns the clock, permissions, scenario definitions, evidence links, review status of wording and the final decision. An external model may choose among eligible candidates or wait. A separate, later assessment service could offer interpretations with provenance. Neither service writes the evidence record or simulates learner actions.

### Read the student's investigation

Compute the following projection from an immutable record prefix and an explicit UI snapshot. Keep raw content local. Use sequence references for every reading. Later edits can change the current projection without rewriting the earlier decision.

| State | Host source and interpretation |
|---|---|
| Scope | Record generation, simulation, curriculum, host page, active view and visit. A Flood open-map switch changes the view but preserves the host question and visit. Re-evaluate targets when the map changes. |
| Purpose | Selected question, subquestion, pinned claim being worked on, explicit experiment mode or student clarification. Store goal, provenance, confidence, alternatives and supporting references. A visible pin alone does not identify the active claim. Wildfire cards can have no central question. |
| Runs | Use each simulation's run tracker and available facts. Distinguish started, paused, resumed, completed, abandoned, saved moment and replay. A student's causal target may differ from a page default. Do not infer comparability from run count. |
| Claims and evidence | Fold the current claim wording and its supports/against links. Resolve attachments against the wording version. Keeping a wording may retain links. Unsaving from the shelf does not necessarily detach an item. Distinguish reachable, available, cited, inspected and relevant. |
| Storyboard | Rebuild the current curriculum document. Resolve the active page, live blocks, referenced run or moment and any annotations. A drawer item is available. A block is selected. A claim–run link is structural. A warranted explanation requires separate evidence. |
| Learning evidence | Track each practice as unavailable, unknown, opportunity present, attempted, observed with support, or observed independently on a later eligible occasion. Keep accuracy, explanation quality and confidence separate. No global mastery score. |
| Interaction state | Busy surfaces, open card or episode, editing, running, pending guidance, cooldown, user preference, active supports, accessible channels and revision. Treat an unknown safety condition as a reason to wait. |

For purpose, prefer a current explicit student choice. A chosen school activity supplies context. An inferred goal is provisional. If several claims or goals plausibly explain the action, ask for clarification only when the learner enters planning or requests help. Otherwise wait. For the first pilot require a confirmed causal aim aligned with the observed comparison. Where no trustworthy signal exists, keep the case in shadow review.

## Opportunity framework

A **trigger** requests reconsideration. An **opportunity** is a supported interpretation that a particular practice could advance the current goal. A **move** expresses the purpose of an intervention. A **delivery** is one approved realization in the current interface. One opportunity can have no delivery, several alternatives or several attempts separated by materially new evidence.

Each curriculum rule declares the following fields.

```ts
interface OpportunityRule {
  id: string
  version: number
  practice: Practice
  requires: Capability[]
  triggers: Boundary[]
  detect(state: Investigation): Finding | null
  invalidatedBy: Change[]
  alternatives: MoveId[]
  observe: { immediate: PredicateId, later: PredicateId | null }
}
interface Finding {
  focus: FocusRef                 // claim version, run set, question or block
  basis: number[]                 // evidence seqs through the decision cutoff
  confidence: "confirmed" | "plausible" | "unknown"
  competingInterpretation: string | null  // local authoring code
  progressKey: string             // relevant state only, ignores unrelated activity
}
```

The opportunity key combines record generation, host visit, goal revision, rule/version, focus and progressKey. Repeated autosaves, elapsed time, replay and Hazbot-caused events do not create fresh opportunities. A meaningful comparison, changed claim wording, attachment, removal or newly expressed purpose can. Re-evaluate rather than reissue on invalidation.

### Starter catalog

All language below is draft authoring material. “Review” denotes a natural break or explicit review action, never each keystroke or background save. Numbers in the last column are possible [critical thinking indicators](../../pedagogy/CT-RULES-3.md), not awarded ratings.

| Practice and boundary | Positive evidence | Wait or cancel when | Least intrusive move → observable response | CT |
|---|---|---|---|---|
| plan · planning entered | Student elects to plan with no question set and a question surface exists | Free exploration or several plausible aims | Invite a question → question set or refined | 1.1 |
| predict · planning before a trial | Explicit causal focus with a prediction opportunity | Trial already started or a prediction exists | Invite a prediction → prediction saved before start | 1.3 |
| isolate · run review | Focal factor and a second relevant factor changed in a causal comparison | Optimization, illustrative contrast, uncertain confound or self-correction | Identify the extra difference → isolate the factor using an existing or new comparison | 2.2 |
| inspect · run review | Completed interpretable contrast, graph available, no observed student graph inspection for it | Missing graph telemetry, graph already seen, another view is being used or new trial begins | Glance at graph tab → student opens graph | 3.2 |
| cite · committed claim review | Asserted claim, a relevant saved result exists, no current citation | Draft, evidence already linked, or relevance uncertain | Indicate evidence shelf or ask which run → relevant link added | 3.2 |
| connect · claim review | Cited observation and a reliable, current reading that the explanation omits a warrant | Still composing, unsupported inference or prior explanation already addresses it | Ask how the result bears on the claim → review revised justification | 3.2 |
| synthesize · storyboard review | Linked claim and results, student seeks to communicate a comparison | Drawer only, removed block, uncommitted edit or uncertain need | Invite a comparison across frames → inspect revised story for synthesis | 2.1 |
| reconsider · reflection or sibling turn | A relevant checked counterexample bears on a stated claim | Intentional contrast, unresolved evidence or sibling already asking | Surface a rival → learner explains, narrows or defends the claim | 3.1 |
| replicate · reflection | Frequency or reliability question supported by one matched trial | Student is already repeating, or a matched trial is available but unexamined | Invite a repeat or narrower conclusion → matched run or qualified claim | 2.2 |
| baseline · design review | Intervention evaluated without a comparable baseline | Baseline already exists or no intervention comparison is intended | Invite a reference case → retrieve or create one and compare outcomes | 2.2 |

These are reusable scenarios derived from the field tasks and open inquiry. Field task numbers are examples of pedagogy, never activation keys. For the same two changed settings, a causal inquiry may warrant isolate, a design inquiry may warrant baseline, and open exploration often warrants silence.

### Move selection and timing

1. **Observe a stable boundary.** Use explicit plan/review, committed claim, settled storyboard review, run-end facts after recording, or a sibling turn. Coalesce changes during one commit. Re-evaluate on quiet expiry only if a previously deferred opportunity remains live. Time alone never diagnoses difficulty.
2. **Filter.** Honor decline and opt-out, hide unavailable surfaces, reject stale targets, protect active composition, tours, replays, open questions and running trials. Suppress self-generated triggers. Explicit help can reopen a topic by choice but cannot bypass permissions. Inactive foreground tabs cannot display guidance.
3. **Choose a focus.** Resolve a learner request first. Otherwise prefer the focus the learner just committed, then an explicitly selected question, then confirmed aligned task evidence. Ambiguous focus means wait. In one focus prefer a missing prerequisite to a later step, such as evidence selection before justification.
4. **Choose a realization.** Filter by the current legal menu, approved wording and channel. Prefer the lowest effective assistance consistent with the goal. Break equal ties by authored priority then stable ID. Preserve candidates and suppression reasons. An advisor can recommend wait or select from this filtered shortlist. A gesture has no dialogue label.
5. **Recheck and reserve.** One pending request and one open support across participating surfaces. Before delivery re-read revision, constraints and budget. If an earlier scheduler has acted, drop the recommendation. The strictest active limit wins. Never reserve a slot while waiting for a model response.
6. **Observe and withdraw.** Stop when the learner acts, changes direction, declines or leaves. Do not ratchet up on timeout. A new, more specific prompt needs fresh evidence or explicit help. Fading reduces support after demonstrated uptake. A legitimate alternative action is recorded separately.

Proposed pilot settings are one proactive gesture per host visit, no second cue on the same contrast, and at least the existing quiet interval after any participating support. Use the engine's injected clock and respect longer holds. These are conservative test settings, adjustable by configuration. Student requests continue to use their existing path.

**Example.** In Wildfire, a learner reviewing an aligned drought comparison has an available graph. With no inspection recorded and an eligible boundary, the choices are wait or one glance. The current notice ladder can eventually open the graph and change its range. Set a hard ceiling of rung 1 inside the host and prohibit skipping to a higher rung. If the glance cannot render, finish as unavailable. Only a student-authored graph open is behavioral uptake. Looking at the graph does not establish correct interpretation.

## Record of pedagogical interactions

Keep [EvidenceEntry](../../../packages/contracts/src/evidence.ts) authoritative for student work and existing support events. Add an append-only **guidance journal** beside it. The journal gives the missing context for a decision, including opportunities declined by policy and responses that never rendered. Do not add artificial learner events, renumber evidence or reinterpret old assistance stamps. This avoids triggering the engine with its own observations.

### Identity and lifecycle

Store one local header per recording with schema, simulation build, curriculum, rule, catalog, wording, policy and experiment versions, condition, mode, generation and clock origin. Each row has `j` (strictly increasing journal index), `atSeq` (latest visible evidence sequence), monotonic elapsed time, visit, kind and the typed payload. Multiple rows can reference the same sequence. The [examples](examples.json) omit common header, visit and clock fields for readability. A generation is local to one evidence record lineage. A reset, divergent import or user switch never inherits a previous generation's pending work.

| Journal event | Required payload or link | What it establishes |
|---|---|---|
| detected | opportunity ID, rule, practice, focus revision, progress key, trigger and basis seqs, confidence | This opportunity existed at this cutoff |
| decided | decision and opportunity IDs, candidate IDs and exclusions, wait/defer/pick, reason, initiator, source, allowance before decision, optional advisor metadata | What was considered and why. Record a final decision for a superseded pending request |
| reserved | decision ID, episode ID, selected route, ceiling, claim/menu revision | Exclusive ownership for this attempt |
| accepted or refused | episode ID, native support/action/refusal references if present, reason | Host accepted or rejected the attempt |
| rendered or failed | episode, step, channel, presenter, target, wording version if any, actual rung, render evidence or failure code | What was confirmed visible. An accepted dispatch alone leaves rendering unknown |
| observed | episode, observable, actor, evidence seq, relation to the goal | A relevant action occurred. The actor may be student, Hazbot, activity or unknown |
| closed | episode, terminal reason, last confirmed step, native uptake reference when available, budget disposition | End of delivery. Retain the original terminal event and any derived interpretation separately |
| linked | episode IDs, later artifact version or opportunity, relationship, intervening episodes, assessment provenance and quality or unknown | Later evidence can relate to several episodes without assigning causation |

A wait ends the decision without starting an episode or spending budget. Deferral expires on the next material change or visit end. A resumed decision points back to its predecessor. Each reserved episode closes exactly once, including refusal, interruption and recovery. Possible close reasons include taken, explicit-decline, dismissed, target-removed, run-started, timed-out, superseded, navigation, render-failed, refused and unknown. Infer a decline only from a deliberate decline control. Capture the instructed target and the actual close source. Treat an automatic removal following Next as a transition. A tour step becoming unavailable never counts as a completed learning task.

The adapter captures native references at the issuing call or callback. Do not attribute arbitrary nearby actions to a proposal. For existing channels without correlation, record a partial observation and unknown linkage. On a crash, close an unresolved reservation as unknown, honor any native spend and never replay the delivery. Count a confirmed delivery once per episode. Respect native budget accounting on refusals or partial failure even where the research table records zero confirmed exposures.

### History and retrieval

Derive the following indexes by folding the journal and the evidence prefix. Persist no independent mutable learner score.

| Key | Reading used by policy |
|---|---|
| Visit and channel | Active surface, pending or reserved attempt, quiet-until, limits and recent interruptions across competing presenters |
| Goal revision + practice + focus | Offered, delivered, maximum realized help, last progress key, target availability, response, explicit decline and why a repeat is suppressed |
| Practice across comparable visits | Earlier assistance, next eligible opportunity, independently initiated action, actor and whether unprompted performance can actually be assessed |
| Claim wording, run or story block | Earlier and intervening cues, cited results, attachments removed, revisions, and links to later assessments |

A cue to locate the graph need not suppress a later reasoning question forever. It does consume attention and budget. A repeated request for the same target does not demonstrate a deficit. Store observations of a strategy under support separately from subsequent independent use. Respect the native [assistance stamps](../../../apps/activity/src/engine/ladder/assist.ts), including unaided-after-support. A technical interruption may justify re-offering help on explicit request. An opt-out suppresses proactive guidance until the learner restores it.

Shadow replay uses an in-memory sink and explicit local export. For the first live research pilot, use a separate IndexedDB store keyed by generation, visit and journal index. Bind to the local record lineage, isolate browser profiles, and disable active research mode for remote/shared users until durable synchronization and access rules are implemented. Clean up with the matching local reset. If the journal is unavailable, fail closed for the pilot and let ordinary student work continue. Do not promise cross-device history. A future shared store needs its own migration, version negotiation, idempotent appends, concurrent-writer policy, export and deletion tests. Existing evidence JSONL remains readable and unchanged.

## Interface for an external model or framework

Treat the [current engine API](../../EXTERNAL-ENGINE-API.md) as the lower-level integration. The new advisor contract is above it. Start with a pure local ranker and recorded replies. A future remote adviser gets the same allowlisted contract after review. No transport, provider or new credentials are required for replay.

```ts
interface Advisor {
  choose(request: GuidanceRequestV1, signal: AbortSignal): Promise<unknown>
}
interface HostAdapter {
  read(throughSeq: number): Investigation
  legalMoves(finding: Finding): readonly LocalCandidate[]
  deliver(reservation: Reservation, candidate: LocalCandidate): Promise<Receipt>
  cancel(episode: string): void
}
```

**Request.** See [JSON Schema draft 7](advisor.schema.json) and [examples](examples.json). The host issues a fresh single-use token bound locally to session, visit, view, focus, content revision, cutoff, catalog and expiry. The semantic revision changes on evidence that affects the choice, a busy transition, new help or a changed menu. Keep `throughSeq` for audit and recheck the intervening evidence. A pointer movement alone should not invalidate a reply. Request-local aliases represent artifacts. Send only bounded enumerated facts with origin and basis, a tentative agenda with alternatives, a short history of delivered help, remaining allowance and up to three choices. Empty eligibility means a local wait without calling the advisor.

**Framework catalog.** Pair each version with a reviewed, static catalog of scenario definitions, prerequisites, typical competing interpretations, candidate Concord goal, optional NTO dialogue label, critical-thinking indicator, approved realization IDs and observable follow-up. The request carries the catalog ID and task-specific subset. Unknown catalog versions yield wait. A practice is a purpose. A candidate [NTO taxonomy](https://arxiv.org/pdf/2603.05778#page=4) label describes proposed words. An observed label depends on the delivered wording and context. A critical-thinking indicator is a hypothesis for review. An MTM-derived sequence prior would require an evaluated, versioned update. No such prior is assumed here.

**Response.** Accept only `version, request, revision, choice, reason, basis`. The choice is wait or one issued candidate ID. Reasons are enumerated teaching purposes. Each selected basis ID must occur in the candidate's evidence. Require at least one for a pick. Never accept actions, learner scores, arbitrary strings for display, new evidence or a budget override. Closed object shapes do not replace semantic checks. The host alone constructs a native proposal from a private mapping. No raw prompts, text, pictures, names, portal IDs or stable identifiers enter the advisor request. Enforce opaque aliases at construction. A regex alone cannot guarantee privacy.

**Failure and cancellation.** Start with a proposed 1,500 ms local deadline. Abort on disposal, focus change, progress, editing, opt-out, changed permissions or a competing delivery. Consume the token even on failure. A timeout, replay, bad basis, stale state, unknown option or invalid payload records a reason and yields wait. Never block the UI. Log advisor/version, elapsed time, fallback, recommendation and host decision separately. Only synthetic examples go to an unapproved endpoint. The pilot is local only.

### Delivery routes

- **Wildfire.** Use [the feature mount](../../../apps/activity/src/features/engine.ts) and [engine](../../../apps/activity/src/engine/index.ts). The current external intent path does not carry a ceiling. Add a private bounded start through the engine that preserves existing busy, budget, fade, permission and assistance checks. Keep the public proposal schema unchanged. A raw action alone can bypass ladder accounting. Verify the requested and actual ceiling at the ladder. Limit the initial pilot to supported causal pages and check the current target and menu.
- **Flood.** Read the open host, view relevance, current claims and saved evidence. Let the [existing scheduler](../../../apps/activity/src/engine/external/flood-scheduler.ts) own timing for participating rows. A Flood proposal needs an in-reach claim, available matching move and legal actions or intent. Do not treat rule-only moves as available to an external proposer. Story feedback stays review-only until an approved card and host route exist.
- **Change my mind.** Use [the responder](../../../apps/activity/src/engine/external/cmm-responder.ts) for authorized sibling turns only. Preserve synchronous respond, the two-reply bound, close controls and move validation. A cached recommendation must match the current turn. No promise goes into respond. Use the existing responder when no valid cached recommendation exists. Do not turn a reminder to cite evidence into a concession or an assessment of truth.
- **Other simulations.** Implement a capability adapter and a curriculum-specific opportunity test before enabling any rule. Missing telemetry means unknown. The common framework must support an empty opportunity set.

## A worked investigation

A learner tests whether changing drought alters spread. Two zones differ in vegetation as well as drought. On review, isolate is eligible if the causal purpose is confirmed. If they are already repairing the setup, wait. Later a controlled comparison is available. A glance may be useful. A student graph open establishes inspection. If the application opened it, tag the reveal as assistance. A later claim cites the run. That cancels cite even if an advisor answer is in flight. An explanation is evaluated independently of the attachment. If the learner later places both results in a story, review the new goal before suggesting synthesis. A later independent comparison is a separate opportunity for transfer.

In the same event stream with a goal of illustrating two possible fires, suppress isolate. When the purpose is unknown, prefer silence. A useful replay fixture changes only the stated purpose and expects the intervention to change.
