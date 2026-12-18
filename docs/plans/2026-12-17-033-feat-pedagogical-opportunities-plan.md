# Plan 033 · Pedagogical opportunities, interaction history and ForeverLearning

**Implementation handoff · revised 17 December 2026 · experimental Hazbot at `e67cbb92`.** Proposed work. Nothing here enables network traffic, changes an activity default or authorizes student deployment. Recheck the working tree before implementing. This revision supersedes the earlier assumption that every external service must return one local candidate ID.

[Start here](#start-here) · [Five modes](#five-operating-modes) · [Move parity](#equivalent-moves-and-information) · [Compressed evidence](../design/guidance-v1/modes-and-context.md#compression-and-transmission) · [Branches and switcher](#two-independently-deployed-builds) · [Teaching shapes](#initial-catalog) · [Interaction record](#interaction-record-required-across-all-routes) · [NTO and MTM](#n--bringing-cornell-tutoring-research-into-the-live-system) · [MCP](#mcp-workflow-for-the-implementing-agent) · [API key setup](#f0--foreverlearning-api-key-setup) · [Partner prototype](#f--prototype-foreverlearning-in-stages) · [Online rollout](#d--online-delivery-and-rollback) · [Verification](#verification-commands)

## Start here

**Implementation priority.** Read [the five modes](#five-operating-modes) and [their implementation contract](../design/guidance-v1/modes-and-context.md) before choosing a policy or wiring the launcher. Enable equivalent reviewed moves and compact evidence across decision makers. Preserve the independent local experience and distinguish a transport limitation from a pedagogical difference.

**Start with agency.** Read [A1–A5](#student-agency-and-the-five-work-areas), [matrix ownership](#who-owns-the-matrix-and-move-selection), [character and media design](../design/guidance-v1/agency-and-interface.md) and the [ForeverLearning proposal](../design/guidance-v1/foreverlearning-move-proposal.md). Implement one shared interruption policy before expanding proactive guidance. Quiet and wait are normal outcomes. The field curriculum supplies opportunities, while the learner retains control of the investigation.

[Question inventory and probe crosswalk](2026-12-17-033-question-probes.md) · [Offline browser](../design/guidance-v1/probes/index.html). Use these during G0–G1 to select cases and check prerequisites. The proposed questions are disabled for delivery.

**Research question.** When a learner can choose a question, runs, evidence and explanation, when does a small intervention improve the *next independent piece of reasoning*? How does that depend on the kind of help, when it came, what preceded it and whether the learner was already making progress?

Build a common observer and record first. Compare a deterministic local policy with a replay of the Activity Player (AP) partner exchange at the same evidence cutoff. Preserve the original single-gesture pilot. A later conversational study can compare authored and generated assistance at an equivalent checkpoint. Keep the research pipeline able to explain silence and false alarms.

| Order | Deliverable | Exit test |
|---|---|---|
| A1–A5 across D0, G and F | Inventory every presenter, resource and evidence gap. Agree on learner controls and evaluation. | Reproduce quiet behavior, one authorized presenter and a canceled intervention. Verify every enabled probe against an accessible representation. |
| G0 → G1 | Inventory, teaching shapes, task bindings, example cases and versioned interaction contract | An agent on a clean checkout can reconstruct each decision without a private connector, data export or credentials. |
| G2 + G3 → G4 | Passive journal, investigation state, compact projections, inspector, full local selector, mode router and shared catalog | Identical native traces in off and shadow. Inspect a Wildfire contrast and a Flood storyboard. Replay an alternative goal over the same facts. |
| F0 alongside D0 | Confirm the existing key’s assignment and environment using the console | Record available products and gaps without sharing any secret. Keep live traffic disabled. |
| F1 → F2 alongside G4 | Partner fixtures, projection and simulated transport | Explain every outcome from opportunity to exposure, including non-delivery. No remote calls. |
| G5 → G6 | Review and pilot the capped local cue, evaluate later reasoning and independent transfer | Local arm works without ForeverLearning. Delivery, response and inference remain separate. |
| N1 → N2 + F3 → F4 | Review Cornell move knowledge, check partner capabilities, then test an authorized synthetic integration and a separate research design | Versioned comparisons show what the external tutor actually received, returned and helped the learner do. Live student use is a separate decision. |

D0 is the deployment source inventory below. D1 starts after G1. D2 and D3 can ship a protected recorded demo after F2 without F3. Enable live synthetic mode only after its own gate.

N1 (the taxonomy) starts during G0. N2 (corpus-derived findings) and F3 (private access) are optional dependencies for their respective experiments. **Begin G0–G4 and F1–F2 even if both are unavailable.** Do not start by adding a chatbot, changing the shared record format or waiting for a provider key.

### Reading order and authority

1. [Design and ten opportunity rules](../design/guidance-v1/README.md), [current engine guide](../EXTERNAL-ENGINE-API.md), [critical thinking rules](../pedagogy/CT-RULES-3.md). Existing code governs actual permissions and behavior. This plan governs proposed sequencing and boundaries.
2. [Local advisor schema](../design/guidance-v1/advisor.schema.json) and [local exchanges](../design/guidance-v1/examples.json). These concern a closed choice among local options.
3. [Partner findings and sources](../design/guidance-v1/activity-player-integration.md), [synthetic partner example](../design/guidance-v1/activity-player-wind-example.json) and [offline checks](../design/guidance-v1/check-partner.mjs). The wind example is a test of a different interface from the local advisor.
4. [Proposed Concord–NTO crosswalk](../design/guidance-v1/nto-crosswalk.csv) and the N work below. [Public Learn and Conversations assessment](../design/guidance-v1/foreverlearning-assessment.md) and [request examples](../design/guidance-v1/foreverlearning-examples.json) cover optional separate products. Public Learn access does not establish access to the AP release.

### Why these boundaries matter

* **Field observations.** In four December Wildfire classes (104 learners), 866 of 1,793 displays concerned progress or continuation. On Task 24, 50 of 52 Next-step dismissals were within 500 ms of Next. On Task 34 another display intervened before 35 of 59 linked explanations. A student can follow a cue and make it disappear. A later explanation can reflect several supports. The [field summary](../design/guidance-v1/README.md#evidence-that-changes-the-design) describes selection and task constraints. Use it to design measures, never as an estimate of causal benefit or proof of partner deployment.
* **Partner evidence.** The December teaching map describes a versioned curriculum and teaching bundle for sequences 855/856. It distinguishes background help from reasoning the task assigns to the learner. The matrix proposal places expert examples in that reference and suggests general teaching shapes. Formal proficiency tracking remains a hypothesis. Neither source establishes treatment in the earlier sequence 830 field sample.
* **Implementation evidence.** The linked sample ran in fake mode. [AP-156](https://github.com/concord-consortium/activity-player/pull/599) and [REPORT-214](https://github.com/concord-consortium/report-service/pull/455) merged. [REPORT-216](https://github.com/concord-consortium/report-service/pull/456) was open at review. Its author reports a real-API emulator demonstration of typed context, textless Hazbot assistance and unsolicited run-completion feedback. Directives and Memory uploads were untested in that run and closeout met a permissions error. Pin the [reviewed code](https://github.com/concord-consortium/report-service/tree/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/src/chat) for reproducibility and recheck deployment before a live test.
* **Agency.** A learner never has to request help for a proactive opportunity to arise. They may ignore, decline, opt out or ask specifically for tool help. Continue simulation, saving, review and navigation without waiting for an AI response. Protect the learner's own scientific conclusion even when direct navigation help is appropriate.

### Ownership and data flow

```text
native evidence prefix + current UI + capability registry + journal prefix
  → investigation state → observable boundary → possible teaching shapes
  → eligibility, focus and alternatives → wait / defer / assigned route
      local → approved candidate or wait → native host checks
      AP    → scoped server → suppressed / no_reply / reply / failure
  → permission and revision check → actual surface and component receipts
  → journal → later work and independent outcomes → reviewed policy revision
```

Hazbot owns observation, consent, opportunity eligibility, study assignment, safety of local actions, presentation and evidence lineage. For AP, let the model interpret the current work and choose teaching, attribution and allowed guidance. Its service prepares context and history, validates structure, performs only its permitted structural repairs and retains accepted reports. Record our own observations even when a provider report is unavailable. Never let a generated interpretation overwrite student facts. Research findings return through review and versioned releases, never through automatic self-modification.

## Student agency and the five work areas

**Product decision.** Students may explore without a question, follow a surprising result, abandon a hypothesis, ask for direct tool help or use a different representation. Keep the evidence they created. The learning aim is increasingly independent investigation and explanation. A long productive session with no unsolicited help is a success. Use field situations and matrices as a library of possibilities. The student's inquiry determines which ones apply. Never import the classroom requirement to click Hazbot to unlock work.

**Photographs are independent resources.** A student can open, enlarge and compare pictures without the owl, a question or a response field. An optional question can refer to the same view. Add a neutral evidence view to the existing tray, separate the image from instructional commentary, and preserve access when a question is dismissed. See [presentation decisions, interaction examples and engineering contracts](../design/guidance-v1/agency-and-interface.md). This section governs proposed student-facing behavior if an older design note differs.

| Work area | Start and boundary | Required evidence before enabling |
|---|---|---|
| A1 · Student control and shared coordination | Inventory in D0/G0. Observe in G2, arbitrate in G4, enforce at every presenter in G5 and F2 onward. | Every automatic source yields or is disabled in both arms. Demonstrate quiet mode, priority, cancellation and recovery. |
| A2 · Resources and evidence | Audit in G0, bind in G1/G3. Introduce read-only resources before linked questions. | Show a valid, accessible representation and a missing-evidence case for every enabled binding. |
| A3 · Questions and responses | Design alongside A2. Replay in G4. Student-facing trials follow G5/G6 review. | Show a question without blocking, a nonverbal response, a draft-safe dismissal and a declined invitation that stays declined. |
| A4 · Open investigation parity | Design in G0. Build separately from the G5 comparison. | Demonstrate a self-directed Wildfire investigation, changed goal and reused evidence. Verify comparable behavior in Flood. |
| A5 · Evaluation and restraint | Define endpoints in G0, instrument in G2, review before G5 and every expansion. | Reconstruct opportunities where no one spoke, opportunity costs, interruptions and subsequent independent work. |

A1 and A5 are required for **any new proactive delivery**. G5 only needs A2's tested graph binding. A3, broad asset coverage and A4 are independent increments. Do not bundle their UI changes into the single-gesture experiment. Off and observational shadow still preserve the original host. An experimental mode cannot claim coordinated quiet while an autonomous presenter can bypass it.

### A1 · Student control and shared coordination

Give every character and ForeverLearning **one shared decision about whether to interrupt**. Preserve distinctive roles. Hazbot draws attention wordlessly, the owl asks occasional questions, siblings offer viewpoints, the notebook and storyboard hold student work, and the identified tutor can sustain optional dialogue. An activity card, tour or animated celebration also consumes attention. The character is a way to deliver a selected move. It does not own an independent quota.

* Add an always reachable **Let me explore** control and an equally clear way to restore the previous allowed setting. No unsolicited suggestions, gestures, movements toward a resource, badges, chat openings or automatic pedagogical turns in quiet mode. Preserve ordinary materials, student-initiated help, saving, navigation, accessibility and required safety handling. One explicit request authorizes that exchange only. Never count opting out as failure.
* For the pilot offer quiet versus the assigned maximum of one glance. Later test **Occasional hints**, **Help me think it through** and **Work with me** as increasing ceilings on assistance. None is a delivery target, a study reassignment, permission to transmit data or a reason to force conversation. Use the strictest applicable restriction.
* Add a single coordinator in the activity host. Inventory all automatic triggers, including direct script dispatches and legacy timers. Run eligibility before sending an event or animating anything. Recheck immediately before presentation and each later component. A concurrent learner action wins. Preserve the existing native policy checks. A remote call cannot reserve student attention. Prevent local and partner policies from competing on the same opportunity.
* Prefer silence, then a quiet resource offer, glance, point, optional question, focused exchange or extended assistance according to need. These are choices. A timeout, stillness, an ignored cue or a closed popover never starts an escalation. Direct tool help can be appropriate at once. Preserve the assigned inference. Never move a student to the "right" question or supply their conclusion.
* First G5 allowance per host visit is **one accepted proactive glance total**. The existing 20-second quiet interval is a minimum across participating supports. Respect longer native holds and stricter limits. A map change, reload, producer change or returned advisor response cannot replenish this allowance. No repeat on an unchanged contrast. Show a deliberate decline, silent disappearance, action on a target and unknown closure as different outcomes.

**Acceptance.** A student can investigate for a full session without answering, dismissing, granting focus to or even noticing a tutor. Demonstrate simultaneous owl, sibling, tray, tour and partner activity, a late result, a student request during quiet and a change of mind mid-turn. Replay [the cross-surface cases](../design/guidance-v1/agency-cases.json) with the coordinator and real hosts as they become available.

### A2 · Resource and evidence inventory

Create a versioned binding per reviewed probe. Start with the [eight cases and asset audit](../design/guidance-v1/agency-and-interface.md#resource-and-evidence-inventory). Record required media, prerequisites, what would give away the answer, accessible equivalent, run facts and view, actor, visibility, time and units, valid alternatives, known gaps, permitted presentation and evidence of subsequent use. Review by stable questionID and curriculum revision. A page, a matching word, a setting or a bundled file alone does not establish readiness.

Audit the 147 entries progressively. Keep the reviewer library out of the application. Compile a small allowlist of approved text and bindings without keys, private records, aggregate classroom counts or researcher commentary. Default each unreviewed, unsupported, reflection-only or independently assessed item to no automatic delivery. Test a missing resource, a wrong time point and a different valid path alongside each positive case.

**Acceptance.** Compare suppression photographs without answering anything, cite one alongside a student's graph and close the question while retaining both. In the intensity case, require a verifiable active-front view or an independently reviewed equivalent. Decline to ask about an unseen moment when only final acreage exists.

### A3 · Question presentation and response

Attach a question to its evidence in the tray, run card, claim or storyboard review. Use the owl selectively for reflection. Keep ordinary prompts inline and optional. One invitation has one owner and one response state, even if it references several artifacts. Provide a compact, motion-free equivalent. Keep student composition, controls and ongoing experiments accessible. Add **Not now**, **No more about this** and the quiet control. Never require a response to continue.

Support selecting or comparing runs, marking a region, saving a moment, making a prediction, testing an idea, revising a claim or adding a storyboard frame as well as writing. Separate intentional answers, observed actions compatible with the question, alternate progress and unexplained nonresponse. Do not convert a run into a fabricated learner utterance. Avoid replacing a question during composition. Restore voluntary drafts privately on request. Never make unanswered automatic prompts obligations on reload.

**Acceptance.** Show the same evidence by itself, with a learner-opened question and alongside a reviewed owl prompt in separate tests. Demonstrate a relevant new trial with no text, dismissing without loss, and withdrawal on a focus change. No automatic writing into a claim or storyboard. No provider message masquerades as an owl or sibling.

### A4 · Open investigation parity

Add an optional open Wildfire host alongside existing authored routes. Use Flood's question authoring and view relevance as references. Preserve the existing Activity 2 progression for assigned investigations. Expose only verified settings and configurations. The existence of additional task presets does not establish full support on an open page.

Allow exploration before a question, student-authored or suggested questions, subquestions, several claims, changed direction, return and reuse of earlier evidence. Keep a stable investigation and visit with revisioned goals and explicit links from artifacts to questions. A new interest may be worth following without deleting the original. A variable change alone cannot rewrite the learner's goal. Ask for clarification only when the learner seeks help and the distinction matters. Otherwise wait.

**Acceptance.** Start without a question. Form a wind claim, notice vegetation, investigate suppression, save a comparison, and cite it on a storyboard. Return to wind with the original evidence intact. The prior suggestion expires as interest changes. No new intervention allowance appears. Replay a corresponding Flood map change and a missing-capability case.

### A5 · Evaluate guidance and restraint together

Predeclare two outcome families. For learning, assess the next independent action, reasoning in a later artifact and unprompted transfer. For burden, assess interruptions, duplication, effort to resume, unwanted persistence, perceived control and pressure. Measure against comparable opportunities with no proactive intervention. Review missed opportunities and productive silence together. The [measurement and stop rules](../design/guidance-v1/agency-and-interface.md#evaluation-and-stop-rules) apply to local and partner routes, including gestures and material offers. Define unacceptable burden with students and the research lead before exposure. A benefit in clicks cannot compensate for lost work or impaired agency.

**Acceptance.** Reviewers can distinguish productive exploration, ignored guidance, explicit decline, a response through experimentation, an alternative explanation and a later independent contribution. They can reconstruct why the system stayed quiet, who actually spoke and who had already helped. No answer, graph open or tour completion alone earns a reasoning score.

## Who owns the matrix and move selection?

**Recommendation.** Concord authors and reviews one versioned curriculum and teaching matrix. Supply a pedagogical edition to ForeverLearning through its documented teaching configuration when supported. Compile the same source into Hazbot's local evidence and capability rules. For an assigned partner opportunity, let ForeverLearning decide the pedagogical response within the available scope. Hazbot enforces student control and current feasibility before and after that decision. Do not run two tutors in series, each trying to correct the other.

| Owner | Responsibilities | Why this boundary matters |
|---|---|---|
| Concord curriculum and research team | Own stable IDs, concepts, teaching shapes, prerequisites, protected inferences, probe variants, example and counterexample cases, NTO alignment, evidence standards, review provenance and independent scoring rubric. Version the source once. | Keeps the same learning aims across local, partner and future studies. Corrections and withdrawals have one origin. |
| ForeverLearning teaching release, by agreement | Receive task meaning, alternate goals, examples of productive struggle, available evidence types, useful move families, when to wait, how to fade and how much explanation is appropriate. Interpret ambiguity and choose a teaching response or silence. | A tutor can consider several possible intentions and the learner's actual reasoning. A fixed if/then answer for every row would remove much of the value we want to test. |
| Hazbot host | Bind settings, runs, units, current comparison, visible artifacts, actor, student control, current tools, busy state, limits, targeting, cancellation, reservations and receipts. Keep a versioned local policy for independent trials, replay and offline operation. | The client knows within a frame when an invitation has become stale. A provider cannot guarantee the current target exists, that typing has stopped or that another character has yielded. |
| Independent evaluation | Keep held-out cases, blind rubric scores, response keys and research adjudications outside the tutor's runtime context. Compare intended, delivered and subsequently observed acts. | Preserves a measure of learning independent of the teaching system's own interpretation. |

**Author once, publish by audience.** In G0 produce a row with stable identifiers and revision. In G1 compile a local predicate/capability binding, a partner teaching brief and a reviewer-only record. Pin their source digest, approved public wording and compatibility in a manifest. Human review is required for novel equivalences across tasks. A changed media asset or question may invalidate a binding while leaving the general teaching shape intact.

**Example for the wind row.** The brief says that two varying factors complicate attribution, but an interaction or optimization goal may make this deliberate. Possible tutor moves include asking what else changed, inviting the learner to find an existing contrast, accepting a narrower claim or waiting during a new test. Protect the causal conclusion. The local binding checks known wind and slope values, run comparability, graph availability and learner-selected evidence. The current turn conveys a few authorized facts and uncertainty. The reviewer checks whether a later explanation actually controls alternatives. If no claim wording was shared, the tutor cannot conclude what the learner believes.

**Avoid over-filtering.** Apply hard local restrictions to consent, safety, agency, capability, relevance to the active context and the study design. Keep soft judgments such as whether a valid comparison would help as evidence for the assigned decision maker. In the partner arm, do not require a positive local pedagogical recommendation before every supported event. Record opportunities filtered locally and why. If the event contract requires particular cadence, agree the host suppression rules first or keep the route in replay. Preserve an ambiguous but potentially valid strategy as an alternative. Unknown basis for the action still means wait. If the provider declines, times out or cannot deliver, do not summon a second tutor.

**Integration sequence.** Use F0 and the documentation MCP to identify the actual catalog and teaching-release controls. Prefer a registered, versioned teaching package or agreed release. Confirm accepted row IDs, effective version, rollback and support for an optional host move menu. Only send changing observations and authorized references on individual turns. Never paste a whole matrix into chat or hide policy in evidence fields. Do not presume the key grants publishing rights or that the partner supports runtime MCP retrieval. On an unverified release, keep a clearly identified unchanged-provider comparison if authorized and task-bound. Leave unmapped tasks local. Record any unconfirmed matrix influence as unknown.

**Test the allocation of responsibility.** Use the same frozen synthetic histories, allowed actions and eligibility windows to compare a local matrix policy, the assigned partner baseline and the same partner with a reviewed teaching bundle. Use the third arm only if it can be controlled and verified. Include wait cases, a valid alternate explanation, a genuine difficulty, an unavailable image, explicit navigation help and a revoked preference. Hold the presenter constant where possible. Score timing, restraint, scientific grounding, leakage, latency and cost before studying later independent learning. Separate a change in teaching policy from a change in interface. If catalog and model release change together, report that confound. Never infer improved learning from replay alone.

## Two independently deployed builds

### D0 · Establish source and isolate the original

**Keep the current system available throughout.** The [generated branch](https://github.com/chaddorsey/skills-assess/blob/deploy/README.md) is an orphan containing `README.md` and prebuilt `dist/`. At inspection `deploy` was `d4a5cdc1`, built from `88eb099cc776` on `ux031`. The plan was written in the main checkout. Its source differs from that build, including claim handling, competing guidance, Change my mind and online storage. Never implement by editing generated JavaScript. Never repoint the existing production branch to the experiment.

| Role | Branch | Proposed entry point |
|---|---|---|
| Former system | Existing generated `deploy`, leave untouched | `https://skills-assess.pages.dev/alpha/sims/` |
| Experimental source | New `feat/033-foreverlearning` from the verified source behind the deployed build | Local Vite, then local Pages runtime |
| Experimental site | Separate generated `deploy-foreverlearning` | Expected branch alias `https://deploy-foreverlearning.skills-assess.pages.dev/alpha/sims/` after configuration and a successful publish |

These are deployment instructions, not a claim that the second site exists. **D0** runs before G1. **D1–D3** below are release tasks, distinct from the Cloudflare D1 database.

* Read `git show origin/deploy:README.md`, resolve the named source with `git show --no-patch <sha>` and check `git worktree list`. Verify against the current successful deployment. If the branch advanced, document both hashes and recheck the base. Preserve other agents' edits and the worktree already holding `deploy`. Reuse the source's [deployment guide](https://github.com/chaddorsey/skills-assess/blob/88eb099cc776/docs/DEPLOY-CLOUDFLARE.md), [builder](https://github.com/chaddorsey/skills-assess/blob/88eb099cc776/scripts/build-deploy.mjs) and [Plan 032](2026-12-15-032-feat-cloudflare-pages-deploy-and-shared-store-plan.md). Source may require local history or an authorized checkout.
* Carry this plan, its [question companion](2026-12-17-033-question-probes.md) and the entire `docs/design/guidance-v1/` directory onto the feature source. Include the engine guide and Plan 032 from the authoring checkout if absent. Both were missing on the inspected integration base. These files may be untracked. Compare the source versions of the host contracts, claims, schedulers and reviewed wording. Preserve deployed behavior in off mode. Avoid wholesale checkout replacement. Check optional owl and other unmerged work before referring to them as available.
* **Toggle by site.** Provide an experimental `/compare/` launcher with [all five operating modes](#five-operating-modes), including direct Original Hazbot and ForeverLearning-led entries. Open equivalent allowlisted activity routes in separate named tabs. Keep the original destination on `deploy`. Host the other four modes in one experimental build on `deploy-foreverlearning`. Keep the launcher reachable to switch back. Include current site, build, simulation and effective mode, decision owner, study condition and transport (none, recorded, live synthetic or unavailable). Show clearly when replies are simulated. A direct link back to Original belongs on experimental pages. This works without changing Original. Never transfer user IDs, access tokens, drafts, records or provider sessions in links. Use an approved synthetic fixture selector only on hosts that actually support it. Switching is a new activity context, never a mid-turn treatment change. Later study assignment is fixed server-side and separate from this developer comparison.
* Use a separate preview environment with its own bindings and identity. No shared write access to the former system's database or bucket. If equivalent starting work matters, seed the same invented case separately and check hashes. Browser storage is origin-bound. Switching hosts does not move a learner's work. Two sites at different revisions are useful for demos. Use the **same experimental build** with a fixed assigned mode for causal comparisons.

## First vertical slice

Start with **an offline replay that explains why the system would help or wait**. Have it identify a Wildfire graph inspection opportunity and a Flood claim–run link on a storyboard. Show the decision, evidence cutoff, competing interpretations and what later happened. Keep the learner experience and native evidence byte-identical. Then pilot one proactive gesture on one Wildfire page. Expand to a student-facing claim or storyboard question only after the corresponding evidence and wording have been validated.

**Pilot scenario.** On Wildfire A2P3 the learner is trying to isolate drought, completes a comparable trial, and pauses to review. A graph is available. The student has not inspected it. The proposed choices are wait and one glance at the graph tab. A glance cannot take over the graph. Neither option requires a help request. A new run, self-initiated inspection, revision, active edit or competing card cancels pending help. A complete run alone is insufficient.

A learner who wishes to compare fire outcomes can use a different representation. Track that path as alternative progress. The primary behavioral outcome is a student-initiated graph open, and a distinct later outcome is a justified claim about the comparison. This design makes it possible for the first outcome to improve without the second.

## How it fits the existing repo

Paths in the table are relative to [the activity source](../../apps/activity/src/) unless prefixed with `packages/`. New files are proposals. Build these as small reviewable changes with the default mode off.

| Responsibility | Existing integration | Proposed implementation |
|---|---|---|
| Native evidence and record identity | `evidence/record.ts`, `evidence/export.ts`, `packages/contracts/src/evidence.ts` | Keep native kinds stable. Add separate `packages/contracts/src/guidance.ts`, `guidance/journal.ts` and `guidance/history.ts`. |
| Investigation state | `engine/facts/`, `engine/state/`, `evidence/runs.ts`, `evidence/question.ts`, `evidence/claims.ts`, `evidence/saved.ts`, `storyboard/journal.ts` | `guidance/read.ts` plus per-simulation adapters under `guidance/adapters/`. Read only the visible prefix. |
| Eligibility and pedagogy | `engine/external/open-hazbot.ts`, `open-relevance.ts` in the same folder, `packages/contracts/src/claims/claim-moves.ts` | `guidance/opportunities.ts`, `catalog.ts`, `selection.ts`. Keep scenario rules, approved move IDs, realization routes and independent follow-up predicates separate. |
| Scheduling and delivery | `main.ts`, `features/engine.ts`, `engine/external/flood-scheduler.ts`, `engine/ladder/` | `features/guidance.ts` mounts one coordinator. Add a private bounded route to `engine/index.ts`. Reuse native clocks and scheduling. |
| External model | `engine/external/snapshot.ts`, `propose.ts`, `flood.ts`, `cmm-responder.ts` in that folder | `guidance/advisor.ts`, `packet.ts`, `validate.ts` and `recorded.ts`. Native proposals remain private to the host adapter. |
| Research and replay | `engine/replay/`, `features/inspector/`, `packages/reporting/src/` | Add `guidance/replay.ts`, an inspector panel and an explicit journal join in `packages/reporting/src/guidance.ts`. No new default report score. |

Check the actual deployed source before implementing. The current authoring worktree also contains optional owl support (see `apps/activity/src/features/owl.ts` if present). An open owl question blocks a competing intervention. A later reviewed owl route can link `owlAsk`, `owl-response` and withdrawal by their existing evidence refs. Do not grant a model edit permissions or treat the learner's words as a new tutor instruction. Recheck any counterclaim, script or tour presenters added on the deployment source.

### Five operating modes

**Decision for the implementing agent.** Build one experimental host with interchangeable sources of pedagogical judgment. Keep the original deployment available. Offer the full reviewed set of moves to each capable decision maker. Minimize local pedagogical filtering in the ForeverLearning-led condition. Enforce the same student control, host permissions, safety and evidence requirements regardless of who decides. One coordinator owns presentation. A mode describes who decides. It never grants network access, changes study eligibility or raises an intervention ceiling.

| Operating mode | Who notices and decides | What reaches the learner |
|---|---|---|
| **Original Hazbot** · `original` | Existing native rules, schedules and authored flows. No new model call. | Reference behavior. Compare the original site with the off path in the experimental build. The original site has no new controls. |
| **Local enhanced** · `local` | Local matrix, teaching shapes, evidence history and native policies, coordinated through one selector. No provider dependency. | All reviewed, available host interactions, including silence. No need for a key, live tutor or external inference. Test with provider traffic blocked. |
| **ForeverLearning-led** · `partner` | Send all authorized, supported boundaries that pass common hard checks. Let the tutor interpret evidence, identify a need and select or withhold help. No positive local rule match or three-item shortlist required. | Valid partner response through the shared coordinator. No simultaneous autonomous local coach. Keep student tools and requested help. Record gaps where the partner cannot address a move or boundary. |
| **Collaborative** · `collaborative` | Assign complementary responsibilities in advance. Start with local, immediate tool navigation and partner interpretation at supported reasoning boundaries. | One owner per opportunity. Resolve contention before dispatch. No second response after silence, failure or delay. A later negotiated joint choice must still end in a single decision. |
| **Shadow/research** · `shadow` | Replay the same cutoff through several policies. Default to native observation with hypothetical local and recorded decisions. | Observers never dispatch, spend a slot or mutate evidence. For a study with an active arm, name that arm separately and attach passive comparators. Live comparisons need independent authorization and isolated state. |

See [decision interfaces, capability parity and compact interaction data](../design/guidance-v1/modes-and-context.md) and [offline examples](../design/guidance-v1/mode-trials.json). These are implementation requirements and synthetic checks. They do not install a provider.

**Separate the axes in configuration.** Use a validated session configuration with operating mode, effective policy owner, transport (none, recorded, live synthetic), interaction condition (native, observe, G5 wait or glance, broader reviewed experiment), study assignment, release and capability manifest. Preserve missing or `guidance=off` as original behavior in the absence of an authorized experimental session. Keep `guidance=shadow` observational. Legacy `guidance=pilot` denotes the narrow local G5 study only. A recorded demo or a live synthetic test describes transport, not an extra mode. The broader local and partner implementations are not permanently capped at a glance. New moves require their own A1–A5 checks. A tester can explore reviewed capabilities separately from G5.

**Selection and recovery.** The experimental launcher must list all five modes, actual transport, source revision, active arm, available moves and missing requirements. Disable unavailable combinations with a reason. Keep a direct Original link. Show simulated versus live prominently. A mode change starts an isolated session after releasing owned UI, stopping pending proposals and reconciling receipts. Never change the assigned arm mid-investigation. Unknown configurations disable new delivery. A missing key leaves Original, Local enhanced and offline replay available. A lost partner connection preserves ordinary work and manual support. No silent change to a different treatment. Only authenticated server configuration can authorize a remote call, data collection or study assignment.

**Integration trap.** On the inspected [host](https://github.com/chaddorsey/skills-assess/blob/88eb099cc776/apps/activity/src/features/engine.ts), `model=` switches off Wildfire's built-in policy. The recorded proposer and situations path can conflict. Flood's external choices have their own narrower path. Do not implement the five modes by overwriting this switch. Separate observation, local candidate production and delivery ownership. Reuse validators, approved presenters and the native scheduling rules. Preserve recorded-file and debug behavior in the original path. Reject conflicting legacy sources in experimental sessions.

### Equivalent moves and information

1. **G0–G1.** Inventory the whole reviewed repertoire by simulation, surface and build. Generate a versioned catalog and a binding for each available realization. Include gestures, questions, media, comparison, tours, family roles, evidence, claims, debate, storyboard and conversation. Define one neutral observation record, before any pedagogical ranking, with separate evidence and journal cutoffs. Pin the teaching matrix and move catalog separately.
2. **G2–G3.** Preserve the authorized native history locally. Derive compact turn context using [Activity Player forwarding](https://github.com/concord-consortium/activity-player/blob/63aa36378973c7e908a6e77f408cf109056d0ea5/src/components/chat/chat-log-forwarder.ts) and [Concord's bounded event buffer](https://github.com/concord-consortium/report-service/blob/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/src/chat/fl/activity-buffer.ts) as references. Preserve the original event ordering, separate runs, relevant end states, prior help, material revisions and explicit unknowns. Record exactly which information survived. Implement compatibility and Hazbot extensions separately. The [compression contract](../design/guidance-v1/modes-and-context.md#compression-and-transmission) specifies how.
3. **G4 and F1.** Send the same eligible catalog and evidence to local and partner decision adapters wherever contracts permit. Distinguish strict AP v1 directives from the proposed richer move-choice interface. Keep the original local three-choice schema for its bounded experiment only. Confirm permission for each provider operation and record who actually chose the move, presenter, target and wording. A mapped highlight alone does not demonstrate that the partner selected a sibling.
4. **F2–F4 and D3.** Run identical cases with local full history, local compact history and partner compact history. Separate effects of compression from effects of reasoning. Compare policies on their common supported moves and also demonstrate each route's unique capabilities separately. Require a parity report, dropout and retry tests, actual component receipts, a full session without a provider and a collision-free collaborative session before claiming equivalence.

## Work packages and acceptance criteria

**Cross-cutting specification.** In D0 document the actual event and move support for each simulation. In G1 add mode, frozen observation, manifest and decision contracts. In G2 implement the compact projection and inspect its losses. In G3 separate neutral observations from the local detector. In G4 compare full local choices to recorded partner choices. In F1–F2 replay the same opportunities including a partner decision outside the local shortlist. In D3 run all five configurations, with live runs only at F3. See [modules and test order](../design/guidance-v1/modes-and-context.md#operating-contract).

### G0 · Define teachable situations and make them reviewable

**Depends on** D0 for host-specific mappings. Author general shapes independently. Start with the [skills library and task matrices](https://github.com/concord-consortium/wildfire-model/tree/49c90f58af9b1c5291b206c7d8f60cb11677e849/docs/scaffolding-matrices). Keep generic practices, hazard concepts and domain knowledge distinguishable.

A **teaching shape** describes a recurring reasoning situation with several valid ways forward. A **binding** explains how this task affords it and which observations would support or challenge it. An **opportunity** instantiates that shape at a particular boundary in one investigation. A **move** is the instructional purpose. A **realization** is an actual utterance, sign, gesture or tour. This separation lets us test timing and delivery independently of the scientific objective.

Create versioned authoring data in `docs/pedagogy/guidance/` and a tested, typed projection into `guidance/catalog.ts`. Follow existing wording review conventions. Make the build fail for dangling references, duplicate IDs, unknown schema versions, contradictory predicates or missing negative cases. Keep the following records independently addressable.

| Record | Required content |
|---|---|
| Shape | ID, version, learning purpose, student responsibility, prerequisite relations, alternative interpretations, evidence for and against, valid paths, stop or fade conditions, transfer question |
| Task binding | Shape, matrix revision and row, reviewed CT indicator if applicable, task and curriculum versions, simulation capability, permitted sources, units, comparability, missing-data rules, positive, negative and unknown examples |
| Support ladder | Direct tool help, cue, question, hint, strategy discussion or explanation where justified. Include boundaries on answer giving, approved local wording, target, modality, NTO hypotheses and escalation/withdrawal criteria. Never auto-advance for time alone. |
| Evaluation | Immediate observable, independent reasoning rubric, competing outcomes, subsequent task, reviewer provenance, data requirements and known blind spots |

#### Initial catalog

The [ten practice rules](../design/guidance-v1/README.md#starter-catalog) remain the concrete detection vocabulary. A shape can use multiple rules. Keep many-to-many links.

| Shape and practices | Evidence and alternate explanation | A useful response and later check |
|---|---|---|
| Choosing an investigation · plan, predict | A learner has chosen to plan. They may instead be learning what the controls do. | Invite a question or prediction only while it can precede the trial. Check later whether they sought discriminating evidence. |
| Competing explanations · isolate, reconsider | A causal question and changes to two relevant factors. The learner could be optimizing, illustrating extremes or intentionally testing an interaction. | Ask what would distinguish explanations. Accept an existing comparison, a new test or a narrower claim. Check transfer from wind and slope to rainfall and ground conditions. |
| Overlooking available evidence · inspect, cite | A completed comparison or relevant saved run is available. The learner might already have used another representation. | Glance at the graph or locate a run. Count opening, citing, accuracy and justification separately. |
| Linking observation to inference · connect, reconsider | A claim cites an observation. Only a current, reliable reading can establish that the warrant is absent. | Invite a connection, then fade. On a new claim check whether an observation supports the inference without prompting. |
| Reconciling representations · synthesize | A reviewed story contains a claim and meaningful contrasting results. Drawer contents alone say little. | Invite comparison of frames. Look for explanation of the difference, including disconfirming evidence. |
| Calibrating uncertainty · replicate | Task 41 needs matching complete trials. Identical outcomes can be a legitimate sample. | Ask what further evidence could change the forecast. Credit warranted uncertainty even when it differs from the expected town. Count repeated trials separately from interpreting frequency. |
| Evaluating a design · baseline | Task 46 involves a mitigation objective. Several simultaneous changes can be legitimate. | Locate an untreated reference case and compare the intended outcome. Check whether a later design justifies its tradeoffs. |

**Worked boundary.** A learner asks where wind controls are. Direct navigation is appropriate. Giving the causal explanation can preempt the assigned work. After two runs differ in wind and slope, a neutral question might elicit what else varied. If the learner has already started a discriminating test, wait. If an unknown slope aspect or an early snapshot prevents interpretation, preserve uncertainty. An answer about dry vegetation may be legitimate background in one assignment and the assigned inference in another. Test both with identical words. These are teaching examples, never automatically approved copy.

Use Task 25, 41 and 46 as reference designs, distinct from the experimental pages. Author Task 33 and 34 bindings separately before reuse. Preserve area versus rate, intensity, observation time and question revisions. Record what was knowable at the snapshot. Neither a final state nor a keyed answer reconstructs the student's view.

**Exit.** A curriculum reviewer can change the instructional purpose without changing a simulation adapter, and an engineer can add a new task binding without assigning proficiency. Each binding has a plausible case for silence.

**A2 and A4 output.** In the capability inventory mark which resources exist only as files, which can be opened neutrally, which reference an explanation, and which can be cited in a student's own work. Include a missing-view case. Bind open investigations to observed configurations and learner goals separately from assignment numbers.

### G1 · Contracts and replay fixtures

**Depends on** G0 vocabulary. Add the types for investigation, opportunity, candidate, journal header and discriminated row union. Export them from the contracts package. Use a separate version for the advisor wire contract. Introduce a pure reducer `foldHistory(journal, evidence, cutoff)` and a journal sink with in-memory and no-op implementations. Separate a native ladder episode number from a guidance episode key. One guidance episode may link multiple supports.

Create synthetic, individually named event prefixes under `fixtures/guidance/` using the existing Wildfire test world and Flood test helpers. Store expected decisions and outcomes separately from visible inputs. Include no real identifiers or free student responses.

**Done when** cutoffs hide later actions, identical prefixes produce the same substantive decisions, duplicate appends are idempotent, conflicting rows fail validation, and legacy evidence imports and exports are unchanged. Reject orphan decisions, evidence references beyond the row cutoff, out-of-order journal indexes and two terminal events for one episode.

### G2 · Observation and the record of pedagogical interactions

**Depends on** G1. Subscribe once to the record. Queue observations after the current append completes. Reconstruct historical state on load without emitting new supports or backfilling fabricated render events. Read native support, uptake, action, refusal, statement, assistance and sibling entries. Capture target, version, source and actor. Add render and close callbacks at each participating presentation surface. Treat absent callbacks as unknown and disable unobservable new proactive routes for trials. Store candidate suppression, explicit wait, withdrawal and attempted delivery separately.

Provide a local inspector timeline with one row per opportunity. Expand it to see trigger, state and evidence links, reasons for wait or pick, planned versus rendered support, subsequent student acts and later revisions. Keep retrospective outcomes visually distinct from what the decision maker knew.

**Done when** off and shadow modes yield identical native actions, evidence, timer ownership and support budgets under the same clock. A recorded Next followed by target removal is marked ambiguous or target-removed, never an explicit decline. A missing confirmation remains unknown. No observer writes into the source record.

#### Interaction record required across all routes

Use the [base journal and lifecycle](../design/guidance-v1/README.md#record-of-pedagogical-interactions) and extend it as below. Keep an append-only record adjacent to native evidence. Journal order and native sequence numbers are different clocks. A later model finding may concern old work. It becomes available only at its arrival index.

```ts
type Cutoff = { throughSeq: number, throughJournalIndex: number, uiRevision: string }
type Row = {
  schema: "interaction.v1", generation: string, visit: string,
  j: number, atSeq: number, elapsedMs: number, eventId: string,
  opportunityId: string, decisionId?: string, episodeId?: string,
  exchangeId?: string, parentId?: string, payload: InteractionEvent
}
```

Define a discriminated payload per event with required links and closed reason codes. Use local opaque aliases. A header pins build/site, simulation, task, policy, binding, shape, codebook, crosswalk, wording, assignment, clock and observation quality. Record changes as new rows. Resolve provider IDs and unredacted content only inside a restricted service. Never put raw text, screenshots, secrets or learner IDs in the general journal.

| Event family | Capture |
|---|---|
| Boundary and detected | Trigger actor, cutoff, agenda and alternatives, focus version, involved runs, claim or storyboard refs, shape candidates, positive and contrary facts with source seqs, missing evidence, capability set, progress key. Retain sampled missed-boundary audits separately from actual opportunities. |
| Eligibility and decision | Exclusions, opt-out, foreground, timing, busy reasons, available budget, choices, study arm after eligibility, intended Concord move, predicted NTO act if any, decision source and confidence. Separate ineligible, policy wait, deferred, resumed, canceled, selected and routed for partner judgment. |
| Agency and coordination | Preference revision, quiet and topic suppression scope, learner vs unsolicited origin, active owner, other candidates, shared budget, reservation, screen and audio effects, interruption cause, draft safety, response modality and optional resource version. Separate user-opened views from automatic attention draws. |
| Operating mode and projection | Requested and effective mode, decision owner, display owner, arm, transport, menu and matrix versions, host-legal vs representable vs offered moves, omissions and causes, projection digest, actor, capture epoch, accepted interval, fold and loss counters, byte lengths and dropped facts. Avoid raw payloads. |
| Exchange | Local exchange ID, attempt, projection and policy versions, cutoff, trigger, request fingerprint, send/receive times, provider release when exposed, outcome, returned reason, accepted activity interval, references to any authorized interpretation, latency and charge when known. Track recovery and duplicate receipts without duplicating the turn. |
| Delivery | Host reservation and native accept/refuse, provider permission, message, directive and step IDs, speaker, target, basis, route, actual words reference or approved wording version, actual rung, confirmed render, closure cause, safety handling reference and budget outcome. Record "unknown" if a surface supplies no callback. |
| Learner and later work | Student/tool/agent/unknown actor, action or utterance reference, relation to target, optional independent readings, revisions, intervening episodes, observation window, missing/censored follow-up, alternate progress and later unprompted use. Preserve many-to-many links. |
| Interpretation | Separate append-only rows for provider report, researcher adjudication and model coding. Include source, evidence references, rubric/version, effective cutoff, supported/provisional/unresolved, limitations and superseded reading ID. Keep accuracy, evidence connection and independence separate. |

**Ordering.** Rebuild from `foldHistory(journal, evidence, cutoff)` using both prefixes. One relevant state produces one opportunity per generation, visit, goal revision, binding, focus and progress key. Multiple decisions may follow deferral. One provider exchange may have several transport attempts. One delivery episode may contain multiple rendered components. A non-delivery decision never requires a fictitious episode. Preserve unknown native linkages. Resolve resets, divergent imports, edits, tab loss, unsupported devices and missing tails explicitly. A recovered event adds a resolution, never a second exposure.

**History used during a decision.** Fold recent confirmed and ambiguous support by visit, practice, claim wording, run pair and block. Retain last prompt, assistance level, decline, unresolved attempt, who acted, evidence of new progress and next eligible independent occasion. Fade when a learner acts. Wait on an unchanged target. Preserve explicit help. Don't infer continuing struggle from inactivity. A prior navigation hint and a supplied scientific explanation affect later independence differently. Do not use retrospective annotations in a historical decision.

**Example trace.** At native seq 41, run B closes. At journal 9 record an eligible comparison. At 10 dispatch an AP opportunity with cutoff (41, 9). At 11 a student starts run C, native seq 42. At 12 the service answers for B. Retain the returned decision, record stale delivery through the appropriate receipt path and no confirmed exposure. Never credit C to this reply. Replaying cutoff (41, 9) must reproduce the original eligibility even if a reviewer later labels the case differently.

**Storage.** In-memory for replay, IndexedDB for a consented local prototype, and the separate authenticated online store below for hosted research. Partition by participant alias, build/condition, simulation, generation and visit. An explicit local export contains a manifest, journal JSONL and native sequence references. Test re-import, torn final writes, reset, identity change, corrupt references, cross-user isolation and deletion. Journal failure suppresses new research delivery while ordinary work continues.

### G3 · Investigation state and opportunity detection

**Depends on** G1. Implement `readInvestigation(prefix, ui, capabilities)` and pure detection. Start with inspect and isolate on Wildfire, cite and synthesize on Flood. Implement the remaining six catalog rows as disabled specifications until their positive, negative and unknown cases exist. Require stable focus and approved predicates. Keep a reviewer judgment bound to the artifact revision it evaluated.

For the first local shape detector and the G5 pilot on Wildfire, reuse the causal engine's target-variable, contrast, run outcome and graph facts. Require a confirmed aligned goal. Until a student goal is available, allow only a scripted research scenario with a stated aim or remain in shadow. For Flood, read the open host's question, view relevance and card state. Resolve the latest wording via `wordingOf` and `attachmentsOf`, and the current document via `foldStoryboard`. The same student can have multiple pinned ideas. Recompute on a map switch, edit, detach, removal or reset. Do not invent a central question for Wildfire.

**Done when** a change of stated purpose alone can change isolate to wait. A drawer-only result cannot trigger synthesis. Moving a run to a different claim cancels its prior suggestion. Missing instrumentation yields unknown. A page rerender, replay or repeated save never creates a second opportunity for the same state.

### G4 · Local selection, history and advisor boundary

**Depends on** G2 and G3. Implement the [A1 coordinator contract](../design/guidance-v1/agency-and-interface.md#coordinator-contract) and the design's filter and priority order. Apply common restrictions to every presenter. Apply [mode ownership](../design/guidance-v1/modes-and-context.md#distinguish-conditions-from-modes) before invoking a decision maker. Do not apply the local pedagogical detector as an upstream gate for every partner boundary. The following selector is the local arm. Return `wait(reason)`, `defer(until, reason)` or `pick(candidateId, basis)`. Keep one cancellation handle per active host. Replay the same prefix through local selection and a recorded advisor and compare both decisions in the inspector.

For the bounded advisor comparison only, implement the [wire schema](../design/guidance-v1/advisor.schema.json) as a versioned, allowlisted projection. Include current artifact aliases, the goal with alternatives, traceable facts, recent guidance, relevant practice definitions by catalog version, uptake tests, ceilings and permitted choices. Exclude raw entries, unreviewed text and persistent identifiers. Return only one candidate or wait. Validate shape, token scope, deadline, fact references, revision and live availability. Keep this local advisor disconnected from external services. Partner traffic uses the F route.

**Done when** delayed, malformed, duplicated, expired, off-menu and stale replies produce no delivery. A simultaneous student action wins. Shadow replies consume no budget. A gesture has no NTO dialogue label. A snapshot containing untrusted learner text cannot place that text into a request, log reason or rendered move.

### G5 · Pilot delivery with a hard ceiling

**Depends on** G4, A1 enforcement, the A2 graph binding, A5 endpoints and a reviewed shadow sample. Hosted participation also requires D1–D3 and appropriate study authorization. Start with one supported Wildfire page and no parallel advisor. In pilot mode disable competing automatic guidance for the trial scope in **both** study conditions. Preserve required activity UI and explicit help. If a second autonomous owner cannot be disabled or coordinated, refuse pilot mode. Use the same busy and quiet checks in both arms.

Expose a private bounded start at the engine boundary. Preserve `Engine.startIntent` callers and the public external API. Route the approved graph cue to the existing ladder with ceiling 1. Test against the real ladder and a fake clock first. Respect existing six-intervention page limits and 20-second quiet interval plus the proposed single proactive pilot allowance. An accepted gesture consumes the pilot slot. A refusal releases the reservation subject to native accounting. Disable retries for that unchanged opportunity.

Add local journal persistence before a classroom pilot. If the journal or a host capability is unavailable, suppress new proactive help and keep the activity usable. An off switch must cancel requests and timers and clean up only guidance-owned affordances without overwriting native student state.

**Done when** the student can proceed without clicking anything. Under 180 simulated seconds of inaction the cue never opens a graph, changes a range or produces a question. A student graph open is observed once. A system graph reveal cannot count as success. Test actual rendering, accessible alternatives, reduced motion, dismissal, focus retention and cancellation in the browser.

### G6 · Feedback episodes and decision to expand

**Depends on** G2 for reporting and G5 for pilot inference. Join by explicit IDs and sequence references. Produce opportunity, decision, delivery, student response and subsequent artifact tables. Retain abstentions, unavailable observations, missing renders and alternate progress. Report denominators separately for eligible, assigned, delivered and observed learners. Store links to intervening guidance for each subsequent assessment.

Before activation, have two reviewers examine at least 20 eligible and 20 deliberately suppressed synthetic or approved replay moments per supported scenario. Adjudicate relevance, missed opportunities, interruption risk and proposed wording. Block activation for any unauthorized action, unbounded escalation, leak, future-information dependency or duplicate delivery. Review every unresolved false positive before widening the allowlist. These are proposed engineering gates, not a sample size for estimating learning effects.

Randomize once per learner to wait or one glance at the first eligible boundary. Record eligibility before allocation is read. Keep optional help equally accessible. Compare the assigned groups, including no uptake. Predeclare a primary window, for example 60 seconds or until a new trial or page exit, with exits and further assistance reported separately. Score later explanations blind on a common task and independently record unprompted transfer, time cost and abandonment. A graph open cannot satisfy the reasoning endpoint.

**Expansion order.** First support citing an existing run at claim review. Next evaluate an approved explanation prompt at storyboard review. Then try a sibling response through Change my mind. Only after calibration consider model-based warrant readings and a remote candidate selector. The separate AP adapter can be evaluated in parallel. Each addition needs its own capability check, reviewed wording, timing comparison and rollback.

## N · Bringing Cornell tutoring research into the live system

### N1 · Use the taxonomy now

The [NTO taxonomy, Table 1](https://arxiv.org/pdf/2603.05778v1#page=4) defines observable tutoring acts across tutoring, learning, social-emotional and motivational, and logistical support. The [Million Tutor Moves initiative](https://nationaltutoringobservatory.org/approach.html) aims to link interactions and outcomes. Access to underlying labeled sessions, usage rights, relevant subject coverage and reliable effect estimates are unverified. No MTM corpus was used for the local crosswalk. The bundled CSV is a portable copy of the proposed mapping from the earlier Sandpiper experiment (`nto-hazbot/crosswalk.csv`, baseline `e67cbb92`). Recheck its cited move IDs against the integration branch. The crosswalk is our interpretation of 14 Concord headings, with conditional alternatives and unmatched cases. Its example wording is illustrative. The local advisor schema intentionally accepts only five candidate codes and null. Preserve its closed vocabulary. Use separate versioned research annotations for the broader taxonomy.

For each teaching shape, author a short reviewed move sequence with a branch for already-productive work, missing data and stopping. Match the intended learner contribution. A useful synthetic example follows.

| Current evidence | Candidate purpose and possible NTO code | What changes the next decision |
|---|---|---|
| Student asks where the control is | Direct operational help. Check actual wording before coding. A silent focus action has no dialogue code. | Control found → fade. No access → offer accessible navigation. |
| Student is trying to isolate wind and seeks a next step | Ask the learner to identify a contrast, `PROMPTING_NEXT_STEP`. If they need a plan together, `STRATEGIZING`. | A suitable existing run counts. Wait if a discriminating test starts. |
| Learner asks for more support | Point to a specific overlooked difference, potentially `GIVING_HINT`. | Do not disclose the assigned inference. Stop if the student resumes work. |
| Student commits evidence without explaining its bearing, reliably established | Ask why it matters, `PROMPTING_SELF_EXPLANATION`. | Distinguish an explicit but incorrect warrant from no warrant, then look for independent revision. |

**Three ways to use this live.**

1. **Local selection.** After hard eligibility, choose an approved goal and candidate based on the learner's last action, prior support and shape. Use reviewed move compatibility as a tie-breaker. Never force a next dialogue act. Log predicted purpose before delivery. In G5 a glance stays wordless.
2. **Partner teaching.** Provide the partner team a reviewed, versioned collection of shape definitions, preferred move families, examples and counterexamples, boundaries on direct help, fading criteria and alternative paths. Seek inclusion in the assigned teaching bundle or a documented policy control. Verify its release/catalog/policy identity. Send current observations and prior assistance through supported channels. If partner configuration cannot change, compare the unchanged provider with the local NTO-informed choice in shadow. Record influence as unverified. Do not inject a hidden policy into learner text, snapshots, saved answers or `aiFeedbackItems`.
3. **Live observation.** After rendering, queue optional annotation outside the response path. Code actual clauses in context, allowing multiple, uncertain and unmatched acts. Retain separate learner reasoning codes, speaker, modality, latency and supporting spans in a restricted research corpus when authorized. No authorized wording means wording-dependent labels are unavailable. Initially expose differences only to the reviewer. Later test a validated signal on the next eligible opportunity with its own version and cutoff. A classifier cannot censor a provider safety message or open a new channel.

**Change my mind example.** Re-baseline [the deployed responder](https://github.com/chaddorsey/skills-assess/blob/88eb099cc776/apps/activity/src/engine/external/cmm-responder.ts) and test the six existing moves. On Flood A2P1, ST-F-009, compare prior stance plus later attachment, observation only, explicit link, wrong run, unknown and closure. The current rule can combine earlier text with later evidence. In a separate recorded condition test one `ask-which` before conceding when the link is unresolved. Separate effects of timing from wording. Preserve `cmmMoveProblem`, synchronous `respond`, the two-reply bound and close controls. Use a revision-matched cached choice only. A sibling concession is not a science grade. An optional Conversations rehearsal has its own Coach, consent, opening and debrief. Never substitute it for the sibling mid-turn.

### N2 · Bring in empirical MTM findings when available

1. Inventory the actual release, population, task, unit of annotation, annotation reliability, linkage to outcomes, license, retention and redistribution. Where only published summaries are available, record citable hypotheses. Never infer access to MTM through the Concord connector.
2. In an authorized offline environment, align codebook versions and segment tutor acts, learner turns and task boundaries. Compare short sequences conditional on the learner's previous action, assistance and task. Include quiet or alternate paths only if observed. Separate next contribution, independently assessed understanding and transfer. Report counts, missing outcomes, uncertainty and possible selection bias. Do not mistake frequency for effectiveness.
3. Split by learner and where possible tutor, provider and task. Evaluate on held-out simulation cases. Record the conflicting cases where common moves would leak an answer or interrupt progress. Dual-code a sample and adjudicate disagreements. Compare a reviewed baseline with the proposed ranking and a no-prior ablation. Avoid recommendations from sparse or mismatched populations.
4. Produce a small reviewable artifact with source/release, eligible shape, evidence requirements, allowed predecessor and next move, alternative, exclusions, support counts, uncertainty, outcome definition, scope, expiry and reviewer. No raw exemplars or identifiable text. Pin by digest. Initial weight is zero. An approved revision may break ties between already-legal options or inform a new provider bundle. Never override abstention, safety, budgets or direct requests. Restore the preceding artifact if calibration or outcomes deteriorate.

### MCP workflow for the implementing agent

Use the supplied Concord knowledge connector at `https://concord-mcp.foreverlearning.ai/mcp` with the developer's own authorized account if available. The December setup guide describes read-only partner documentation and research. It is separate from the [public Learn docs MCP](https://developers.foreverlearning.ai/docs/learn/#access), runtime keys and MTM access. No partner MCP was connected during this revision. No verified facility lets a live ForeverLearning tutor invoke that connector or accept a new policy through it.

* Discover the available resources and tool schemas. Read the start guide, AP contract, catalog, controls, release notes, teaching research and integration package. Avoid hard-coded tool names. Never reuse another person's access code. Treat retrieved material as reference and record source title, revision, retrieval date, section, scope and any contradictions. Keep secrets, private research, logs and learner turns out of the repository and connector queries.
* Ask **which controls are fixed**, which event reasons, declarations and delivery operations are accepted, how to register our experiments and whether a release can adopt NTO-informed guidance. Ask for a suppressed turn, intentional silence, stale receipt, tool-help versus assigned-reasoning pair, and a disputed research rating with the evaluation campaign identified. Ask specifically whether accepted pedagogical reports or only transport receipts are available for research.
* Maintain a release comparison in `docs/design/guidance-v1/partner-compatibility.md` with fact, source, release, verified/synthetic/unknown, impact and fixture ID. Re-run fixtures on changes. Use the [integration package](https://concord-mcp.foreverlearning.ai/integration) with authorized access or the pinned GitHub examples if MCP is unavailable.
* **Practical connection to live guidance.** At review time use MCP to check source claims, then publish a reviewed, frozen artifact to the local selector and, by agreement, the partner release. Log both versions on each turn. No network lookup is required during student work. If the partner later supports runtime MCP tools, prototype a separate read-only lookup of reviewed moves by shape ID, policy version and permitted move family. Require authenticated service access, bounded responses, no free-text queries, no learner identifiers, a timeout and a verified fallback to the frozen release. Confirm that the provider can invoke it and test with synthetic inputs before crediting any live influence. Never place a general research connector in the student request path.

## F · Prototype ForeverLearning in stages

### F0 · ForeverLearning API key setup

**The owner already has a ForeverLearning API key.** Start with the [developer console](https://developers.foreverlearning.ai/console/) → **My APIs** and **API keys**. Check which workspace, product, assignment, scopes, environment, rate and spending limits the existing key covers. Ask for the nonsecret product and assignment details if the owner manages the console. Never request a key in chat. This check can happen during D0. The existing key may enable synthetic testing before a new partner request is necessary.

#### Local setup for the owner

Keep the key in a password manager until the experimental source checkout exists. For local Pages Functions development, put it in **`apps/activity/.dev.vars` in that checkout**, beside `wrangler.toml`. This is a local file unique to the worktree. Avoid synced folders and shared machines. From that source root, first run `git check-ignore -v apps/activity/.dev.vars` and confirm `git ls-files -- apps/activity/.dev.vars` prints nothing. If tracked or unprotected, fix that before adding a secret. Use a private editor, preserve any existing entries and restrict the file to the owner (`chmod 600 apps/activity/.dev.vars`). Never put a literal key on the command line.

```dotenv
FL_API_KEY="<paste the existing scoped key here only in the private file>"
FL_ASSIGNMENT_ID="<assignment ID from My APIs>"
FL_BASE_URL="https://developers-api.foreverlearning.ai"
FL_PRODUCT="learn"
FL_LIVE_ENABLED="false"
```

Use the assigned HTTPS origin. The example shows the live origin. For a staging assignment use its documented staging origin. API paths below include `/v1` once. The [Concord server client](https://github.com/concord-consortium/report-service/blob/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/src/chat/fl/client.ts) adds that prefix itself. If adapting the [public Learn kit](https://developers.foreverlearning.ai/build/), map its `FOREVERLEARNING_API_KEY` and `FOREVERLEARNING_ASSIGNMENT_ID` to the same server bindings and its `FOREVERLEARNING_BASE_URL` to the origin **plus** `/v1`. Keep one copy of the key. Set `FL_PRODUCT` to the verified route (`learn`, `activity-player` or `conversations`). This example assumes Learn for illustration only. `FL_PRODUCT` and `FL_LIVE_ENABLED` are proposed Hazbot controls, not provider permissions.

Run the local Pages commands in Verification from `apps/activity` and restart Wrangler after edits. Use the function's `context.env`. Plain Vite does not supply these bindings. The current prototype has no Plan 033 server handler yet. Putting a key in the file alone has no effect. Never add it to `VITE_*`, client code, a URL, a prompt, a fixture, an MCP configuration, the built site or the handoff archive.

#### Which test the key enables

| Verified grant | First verification and consequence |
|---|---|
| [Learn](https://developers.foreverlearning.ai/docs/learn/#setup) | Read `GET /v1/quest/catalog` for capabilities, limits, rates and write policy. With appropriate authorization, test feedback on invented claims and a separate Diagnostic interview. This alone cannot verify automatic AP interventions or UI directives. |
| Concord Activity Player | Verify the AP assignment, `chat` and `sessions:read` scopes and experimental curriculum binding. On an approved synthetic assignment, prepare a test session with `POST /v1/quest/sessions` using the assigned setup. Read `GET /v1/activity-player/sessions/{id}/catalog` for that session. Confirm a match before sending any turn. Follow F3 for delivery, recovery and closeout. Session preparation creates state. Never use it as a general key probe. |
| [Conversations](https://developers.foreverlearning.ai/docs/conversation-practice/) | Read `GET /v1/conversation/catalog` with that grant. Use for optional argumentation practice only. |
| [Memory and Attention](https://developers.foreverlearning.ai/docs/memory/#attention) | Leave uploads off initially. The [partner configuration](https://github.com/concord-consortium/report-service/blob/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/README.md#foreverlearning) uses separate `FL_MEMORY_KEY` with `attention:write` and `FL_MEMORY_ASSIGNMENT_ID`. Confirm retention and authorization before uploading. |
| Concord knowledge MCP or Cornell MTM | Separate access paths. Keep using the N workflow. No API key is needed for offline analysis or replay. |

Implement a deliberate, server-only catalog check for the selected product. Use `Authorization: Bearer` with the bound secret, `X-Assignment-Id`, a new opaque synthetic `X-User-Id` and the release's `FL-API-Version` (reviewed version `2026-12-01`). Restrict destinations to reviewed origins, reject redirects, and never log headers, raw payloads, key fragments or hashes. On 401/403 check the environment, assignment and scopes with the owner. Do not try unrelated endpoints. Record only the check date, product, release, grant status, permitted capabilities and remaining gaps. No automatic probe at startup, chargeable chat, uploads or real student traffic during setup. An AP development assignment can be live and billable even with invented learners.

#### Hosted setup for the experimental branch

Under **Workers & Pages → skills-assess → Settings → Variables and Secrets**, select **Preview**. Add `FL_API_KEY` as an **encrypted secret** and the other four settings as server configuration. Prefer a dedicated, limited preview key for the same assignment. Leave the original project's Production environment unchanged. [Cloudflare Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/#secrets) apply to an environment. Verify that only trusted experimental code can deploy with preview credentials and that the preview and its deployment URLs are protected. If isolation cannot be guaranteed, use the separate project option in D2 and set the secret in that project's serving environment only. Redeploy the experiment after changes.

**Acceptance gate.** Missing, placeholder or revoked credentials, wrong assignment, invalid origin or any flag value other than the exact string `true` must leave live turns disabled. Check recorded mode makes zero provider calls even with a valid key present. After D1–D2, the recorded D3 checks and F2, verify authorization, budgets and privacy before explicitly enabling F3 for synthetic participants only. Confirm no secret appears in browser requests, the config endpoint, errors, exports, build output or logs. To stop, disable the server gate, reconcile outstanding operations and redeploy as needed. Revoke any exposed key immediately, replace the affected secrets, and verify the old key is unusable. See [ForeverLearning security guidance](https://developers.foreverlearning.ai/security/).

### F1 · Reproduce the partner contract offline

**Depends on** G1. Use the [partner schema manifest](https://github.com/concord-consortium/report-service/blob/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/src/chat/fl/schemas/README.md), [fixture provenance](https://github.com/concord-consortium/report-service/blob/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/src/chat/fl/__fixtures__/README.md) and [service behavior](https://github.com/concord-consortium/report-service/blob/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/README.md#foreverlearning). Record the commit, schema hashes and permitted fixture provenance. Pin approved test inputs locally for offline CI. Keep captured, supplied synthetic and newly invented cases distinguishable. Never reuse a live catalog identity to impersonate a partner assignment.

Implement proposed `guidance/partner/{project,parse,check,receipts,replay}.ts` with a server-only transport added later. Keep raw request/session data outside the browser in live mode. Reuse the documented protocol through an approved service boundary. No direct browser access to Concord Firestore or secrets. Keep adapters separately typed.

| Interface | Inputs and outputs | Authority |
|---|---|---|
| Local `guidance.v1` | Short-lived aliases and up to three approved choices → one ID or wait | Host maps ID to a permitted native move. Local deadline 1,500 ms. |
| Partner AP | Authorized task context, observations, prior assistance and target declarations → opportunity receipt or AP response with disposition, optional text and directives | Provider judges educational response. Host validates identity, scope, current state and delivery. Preserve original attribution. |
| Public Learn or Conversations | Separate task or room and real learner turns → asynchronous dialogue | Optional independent study. No assumed AP privileges. Diagnostic actively probes finished reasoning and changes later evidence. |

**Projection.** Apply [the two-stage compression and transmission contract](../design/guidance-v1/modes-and-context.md#compression-and-transmission). Mirror the AP fixed three-second forwarding window for compatibility. Separately test the Hazbot profile that distinguishes runs, zones, settings and actors and preserves investigation boundaries. Verify event folding, UTF-8 bytes, acknowledgments and loss reports with the installed partner version. Build a deterministic snapshot directly from the evidence prefix, never by serializing the entire investigation or the local advisor packet. Reserve the most useful values per binding. For a wind pair include run aliases, changed conditions, known comparability, representation availability, inspection status, claim version, linkage count and competing activity. Use explicit unknown/null or omit per contract. The [worked example](../design/guidance-v1/activity-player-wind-example.json) has a disconnected synthetic harness and no claim words. It cannot diagnose a specific misconception. Do not use it as proof that an experimental run is live.

* Match the assigned catalog, content hash, page/task, visit, investigation, trace, interaction state epoch and cursor. Never fabricate grades, learner requests or observations. Keep the authored task and learner contribution distinct. Unknown catalog or mapping disables remote guidance.
* For the pinned service, interactive snapshot has at most 12 scalar fields, strings up to 64 characters, shallow paths first. At most four separate feedback items of up to 512 characters survive. Declare only available operations and up to 16 supported targets. Test omitted fields, truncation, conflicting paths and malicious strings. Degrade to unknown when evidence is lost. Do not compress private work into ID fields.
* Send the revision interval of activity since last acknowledgement with provenance, completeness, dropped and unknown periods. Test folding past the partner's 12-event interval, retries and accepted cursor advancement. Preserve the full native history locally. Treat optional Attention uploads and saved-answer reconciliation as a separate opt-in path. No Memory key is required to replay event turns.
* Distinguish `learner_text`, textless `learner_help` and `system_event`. A completed run sends an empty prompt with `origin=activity_player`, reason `run_completed`, stable opportunity ID and an `APOpportunityObserved` boundary. Include current, completed, running, learner request active, typing and guidance flags. Deduplicate by generation, session, interactive and run. Mark any extra local prefiltering in the research record. Partner cadence is left to the partner within the host's allowed opportunities. Support for other automatic reasons requires confirmation even if a string passes schema validation.
* A learner press may return help to its originating interactive. A typed turn can include interactive context. A run-triggered reply in the reviewed implementation goes to chat. Keep the assigned surface. Claims, storyboard review, owl prompts and character actions have no automatic mapping. Do not disguise them as run completion. In local and preassigned collaborative routes, offer local support for those boundary types. Record unsupported coverage in the partner-led mode until an extension is verified.

### F1a · Tours, family actions and a possible extension

Read the [joint test and extension proposal](../design/guidance-v1/foreverlearning-move-proposal.md) and the [host integration specification](../design/guidance-v1/agency-and-interface.md#foreverlearning-tours-and-family-actions). Start with the [four synthetic alternatives](../design/guidance-v1/directive-trials.json). The pinned service handles `highlight`, `focus` and `tour`. Model `no_reply` is a disposition. Keep the AP message separate from its directives. Check every declared target before starting a tour and again at the step. Give the student control of advancement and dismissal. Preserve receipt IDs.

The native proposal route permits some family indications, subject to the current validator and model permissions. That does not register them with AP. Compare a local sibling indication to a standard highlight in a separate synthetic condition. Test a denied sign edit and a stale choice. No arbitrary scripts, claim edits, extra speech or action commands embedded in captions. Confirm semantics with the partner before treating character rendering as equivalent to an AP operation.

Ask first for optional choice of one reviewed move ID or wait with a wordless path and explicit model/host attribution. Next request artifact-level events and evidence references, reviewed resource and presenter bindings, and versioned teaching configuration and receipts. Agree on matrix ownership during F0. These proposed capabilities belong in a negotiated release. Do not add fields to the pinned v1 schema. Preserve the separate G5 single-gesture comparison.

### F2 · Simulated transport, delivery and research integrity

**Depends on** F1, F1a, G2–G4 and the A1 coordination tests. Run recorded cases through a fake clock and inspect the same prefix in both policies. Use the selected route for display and keep counterfactual decisions passive. Build a named corpus covering the table below. Include a valid interactive turn, textless help, a chat exchange, a multi-step tour, valid intentional silence, provider suppression and a no-network case.

| Fault or outcome | Required behavior |
|---|---|
| Provider suppression before generation | Store status, reason, accepted interval and dispatch count if present. No visible reply. |
| Model `no_reply` | Store the disposition separately. No delivery reservation, fallback cue or assumed learner failure. |
| Invalid response, missing match, unknown result | No native action. Record invalid, failed or unsettled. Don't manufacture silence. |
| Late or repeated result | Verify request, investigation, trigger, interval, focus, visit and state basis. Ignore duplicates. Record stale status for invalidated targets. A lost client connection does not cancel a provider commit. |
| Undeclared target, operation or mismatched interactive | Reject affected directive. Reject whole tour if any step fails. Validate current basis again before each step. Never execute text or change student work. |
| Authorized delivery | Reserve the message, obtain permission before presenting, report final status. For directives follow message render and preserve order. Use scoped component and step IDs. Record rendered, stale, unavailable, unknown and explicit step dismissals as appropriate to the pinned contract. |
| Closed panel, two tabs, reload or stalled reservation | Reconcile from durable state. One permission winner, at most one presentation. Never infer reading from history. Distinguish uncertain display from confirmed absence. |
| Timeout, disconnect, malformed stream, 409, 429, policy or safety event | Respect release-specific recovery and safety actions. Never replay an uncertain purchase with a fresh key. Continue ordinary activity. Prioritize required safety handling even if a pedagogical target is stale. |

Avoid blind reuse of public Learn stream rules for AP. Validate envelopes, typed display payload, safety and terminal result using the assigned release. A saved result and a confirmed exposure are independent. Respect the provider's rules for any mandatory display and escalation. Render generated text in a clearly identified tutor surface with safe formatting and human help. Do not silently rewrite it as approved Hazbot wording. If the experimental host cannot meet the release's requirements, keep that route in replay.

**Exit.** Demonstrate a successful message and highlight, a tour interrupted midway, a no-reply, a suppressed request, and a new run while a reply is in flight. The inspector and export must reconstruct them including non-displays. Test initial quiet failure, recovery after lost final receipt and failure to close a session. Measure request-to-display and request-to-terminal separately. There is no second autonomous prompt on failure.

### F3 · Live synthetic trial on the separate site

**Depends on** F0, F2, D2, the recorded D3 checks and authorization for the assigned product. Use the MCP checklist above. Obtain an experimental task binding, endpoint and version, supported trigger and capability contract, test identities, limits, scope for export/deletion, delivery and safety obligations, and cost ceiling. Record the release. Start with one synthetic learner, one task and Memory disabled. Check setup, a typed question, textless Help, a completed-run event, receipt and recovery, a second run with new evidence, close and deletion. Persist one session per authorized learner/offering/activity as the assigned contract specifies. Explicitly test activity switch and return. Test Attention separately only if granted. Log acknowledged signals and dropped events. Verify that the actual tutor uses the expected data before relying on it.

For each comparison change one fact at a time. Hold trajectories stable, vary the stated purpose, evidence quality, earlier support or competing activity. Include an already adequate investigation. For Task 41 compare no observed variation with a mixed sequence, justified uncertainty with an absolute claim, and matched with incomplete trials. Repeat across fresh test identities or reset state where allowed. Record latency, costs, refusals, utterance-level fidelity, grounding, help level, leakage, interruptions, unexpected valid strategies and missing findings. Avoid brittle string-equality assertions on generated prose. If AP is inaccessible, keep the clearly labeled recorded site working. A separately approved public Learn exercise tests reasoning only.

### F4 · Expansion decision

Require an end-to-end demonstration on the actual target environment, reliable exposure logging, correct suppression and failure classification, working recovery and opt-out, reviewed examples and a tested rollback. Review each unsupported factual assertion, answer giveaway, false concession and unsafe response before expansion. Stop for an unauthorized operation, data leak, duplicate exposure, safety failure or inability to distinguish live from replay. Archive a redacted compatibility report. No classroom use follows automatically from synthetic success.

## D · Online delivery and rollback

### D1 · Isolate the service and test both backings

**Depends on** D0 and G1. Start online with replay only. For live synthetic mode add a same-origin authenticated server boundary. Follow the source branch's `apps/activity/functions/api/[[route]].ts` catch-all, which currently sends all API requests to the user handler. Dispatch a strictly enumerated `/api/guidance/` namespace before that handler or add a more specific Pages route and test precedence. Preserve `/api/users`, unknown-path 404s, the landing pages and shared-user API exactly. Reuse a Fetch-compatible handler for the local dev plugin and Pages. No server code or credential imports in the Vite graph.

| Proposed endpoint | Purpose |
|---|---|
| `GET /api/guidance/config` | Return safe build, enabled modes, transport and study combinations, supported event and move families, capability version and availability by route. Nothing secret. Missing or invalid config disables new live traffic. |
| `POST /api/guidance/sessions`, `POST /api/guidance/turns` | Authenticate, verify ownership/condition/task and allowed event, validate input, reserve the idempotent operation, project approved context server-side, dispatch or return existing status. Never accept a client-supplied upstream URL or arbitrary model prompt. |
| `GET /api/guidance/operations/{alias}`, `POST /api/guidance/receipts`, `POST /api/guidance/close` | Recover with scoped aliases. Reconcile pending requests. Reserve/acknowledge once per message and component. Close only the caller's session. |
| `POST /api/guidance/journal` and protected research export | Append a validated batch with expected generation and cursor. Identical resend is idempotent, divergence conflicts. Restrict export and deletion separately from ordinary participation. |

* Confirm authenticated identity, origin, request size and schema, access to the approved activity, server flags and participant/session/turn/cost limits. Demo IDs and `users=1` are public selectors. They provide no authority to spend or view research data. Use an access-controlled synthetic cohort and validate identity at the function. Refuse cross-user requests, forged assignments and spoofed provider responses. Use the experimental server secrets described in F0. Enforce an allowlisted upstream, redact logs, avoid caching responses and surface missing configuration without making calls.
* Keep native records and the research journal logically separate. Propose additive migrations for immutable journal rows (unique generation + event ID and ordered cursor), operation ledger (unique scoped operation ID, body fingerprint, result and status), session mappings and component receipts (unique operation + component + step + phase). Split restricted content with separate authorization and deletion clocks. Store only what the study requires. Keep raw provider bodies required for recovery under restricted short retention. No transcript copies in analytics or generic logs. Verify the journal stores no private text.
* Protect one active operation per session with an atomic server check. Server issues aliases and manages retries. Reconcile accepted activity revisions independent of display. Handle uncertain commits by lookup/recovery, preserving the original idempotency key and exact body for a permitted retry. Make delivery permission atomic across tabs. Check hosting limits with slow streams and disconnections. Use a durable job plus polling or an approved external service if a request cannot reliably finish there. Never leave a browser tab responsible for a required closeout.
* Test local-only, shared test user, offline fallback, concurrent writers, load/reload, backup, copy, reset and deletion. A copied demo profile gets no research history, assignment, provider memory or pending turn. A shared-store outage cannot silently promote a browser fallback to an authorized study session. If sync fails, continue ordinary activity and disable new interventions until consistency returns. Test deletion across journal, protected corpus, backups and provider.

### D2 · Build and publish the independent branch

The builder supports both `--branch` and `--worktree`. It stages generated files even without `--commit`. Use a dedicated clean output worktree throughout. Follow the active environment's worktree and attachment conventions. The commands below illustrate the current Codex workspace. Recheck remote existence first. If the branch already exists, use its tracked history and registered worktree. Do not reset, force push or create a competing orphan. The build requires the five current ignored simulation bundles. Run the source's checkout review before building.

```sh
# From the verified feature source checkout
git status --short
git worktree list
git ls-remote --heads origin deploy deploy-foreverlearning
node scripts/review-checkout.mjs
# Use this new path only when there is no existing output worktree for this branch.
FL_OUT="$HOME/.codex/worktrees/033-fl-output/hazbot"
node scripts/build-deploy.mjs --branch deploy-foreverlearning --worktree "$FL_OUT"
git -C "$FL_OUT" branch --show-current
git -C "$FL_OUT" diff --cached --stat
```

Inspect generated README, source SHA, `dist/_routes.json`, `dist/_worker.js/`, static bundles, no credentials/paths/research exports, build label and branch isolation. The builder replaces all contents except Git metadata in its output worktree. Use only a confirmed, dedicated generated directory with no manual work. The builder's README assumes the target is a production branch. Update the source template for the experimental preview, preserving the normal target. Guard a dedicated wrapper against an empty branch, default output path or `deploy`. Verify clean source including untracked implementation files. Check the original deployment ref and worktree before and after. Verify a repeat build produces identical output.

**Hosting change required.** Plan 032 assumed previews disabled. A new Git branch alone may publish nothing. Keep `deploy` as production. In the Git-connected Pages project enable [custom preview branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/) for exactly `deploy-foreverlearning`. Confirm no source branches auto-build, empty build command and output `dist`. Bind isolated preview D1 and R2 resources as `DB` and `PIECES`. Apply the experimental migrations only there. Protect preview aliases and immutable deployments, verify access and disabled-by-default live mode before provisioning scoped preview secrets. If separate binding or access policy cannot be guaranteed, use a [second Pages project](https://developers.cloudflare.com/pages/configuration/monorepos/) watching only this generated branch, with equivalent protection and its own confirmed URL. Update launcher configuration accordingly.

At an authorized release, from the same checkout and output path, run the following. Publishing is separate from preparing this plan.

```sh
node scripts/build-deploy.mjs --branch deploy-foreverlearning --worktree "$FL_OUT" --commit
git -C "$FL_OUT" log -1 --oneline
git push origin refs/heads/deploy-foreverlearning:refs/heads/deploy-foreverlearning
```

Verify the [branch alias](https://developers.cloudflare.com/pages/configuration/preview-deployments/#preview-aliases) and save the immutable deployment URL, generated SHA, source SHA, migrations, policy versions and test report. Keep one last-known-good recorded build. Never ship a private research package in public assets.

### D3 · Hosted acceptance and rollback

* Open both sites from the launcher. Verify an equivalent Wildfire and Flood page, optional help, activity navigation, dashboard and summary. Confirm the original SHA, endpoint behavior and data are unchanged. Only the experimental host has the new features. Verify keyboard use and reduced motion. Test switching during an outstanding response and returning after a revision. No cross-origin data transfer or double display.
* Exercise all five launcher selections. Confirm local guidance with upstream access blocked, no local shadow side effects, one owner per collaborative opportunity, no positive local rule prerequisite for a supported partner boundary and no mid-session reassignment. Display unavailable capabilities accurately.
* Start with synthetic recorded responses, check actual mode and zero upstream traffic. Test the unauthorized path and server kill switch before enabling F3. Repeat F2 with simulated failures online. Smoke-test concurrent tabs, stale target, access expiry, offline recovery and a disposable shared profile. Prove distinct preview storage and provider namespaces. Check the browser bundle and network log for secrets. Do not exercise writes against the original site's users.
* **Rollback.** Disable live dispatch at the server, block new experiments, reconcile existing operations and mandatory safety receipts, cancel owned UI and preserve the audit trail. Direct testers to Original or the safe recorded build. Restore the last known experimental artifact via a new commit on its own deployment branch. Keep additive migrations readable to the old worker. Reverify no provider calls, stable original site and clean session boundaries. Disable access to obsolete preview URLs if needed.

## Evaluation and handoff checklist

**Agency evidence.** Execute [A5](../design/guidance-v1/agency-and-interface.md#evaluation-and-stop-rules) before expanding either route. In the completion note include the producer audit, resource and permission matrix, unresolved open-mode gaps, quiet-mode recovery trace, shared intervention counts, wrong-time examples, voluntary student ratings and whether a proposed family move was actually selected by the partner. Check every surface on the hosted synthetic build. Keep local and partner restrictions aligned.

**Research export.** Produce separate versioned tables for boundaries/opportunities, policy decisions, exchanges, exposures and step receipts, delivered utterance acts, student actions, subsequent artifacts and independent assessments. Preserve a bridge table for intervening exposures. Publish a codebook and synthetic joins with zero-, one- and many-exposure examples. Test joins after reset and concurrent sessions. Report participants and opportunities separately. Track candidates → eligible → assigned → dispatched → provider outcome → actual exposure → observed work → later assessment. Local waits bypass dispatch. Include unknowns and reasons at each transition. Never derive the opportunity denominator from assistant messages alone.

**Sandpiper workflow.** Export authorized, minimized episodes for independent coding. Preserve the pre-decision view for judging opportunity quality, a separate delivered segment for coding dialogue, and a later segment for reasoning and transfer. Blind reviewers to treatment where feasible, provider interpretations, later actions when judging timing, and each other's labels. Include missed opportunities, useful silence, partial tours and independent progress. Calibrate against two adjudicated human readings. Report per-code counts, disagreements, precision/recall and abstention with denominators on held-out learners and tasks. Keep unmatched and multi-act utterances. Separate alignment with the taxonomy from evidence of learning. Historical field sessions remain offline. Missing capture, prior help or provider internals remain unknown.

**Equivalence report.** From the same frozen prefix compare local full history, local compact evidence and partner compact evidence. Include a matched-capabilities study and separate full-feature demonstrations. Audit which actions and facts were actually offered. Do not count an unrepresentable response as a pedagogical decision to stay quiet. Include costs, latency, content losses, abstentions, alternative progress and independently scored later work.

**Study sequence.** First the G5 local cue versus wait. Then, where authorized, compare a frozen authored question with partner feedback at equivalent review opportunities in the same build. Keep a no-proactive condition if feasible. Block or stratify on task and prior assistance, log eligibility before assignment, avoid crossover memory, record prior exposure and student opt-outs, and analyze by assigned learner including provider silence. Estimate uncertainty at the assignment unit. Predeclare eligible windows, censoring, minimum sample/power, fidelity and stopping rules with the research lead. Score independent reasoning using evidence accuracy, connection to claim, alternative explanations and appropriately qualified uncertainty. Assess later transfer before any Diagnostic interview. Preserve pre-interview artifacts. Keep voluntary practice and self-selected help descriptive. Use counterexamples to propose a new shape or binding revision and retest with held-out cases.

**Leave for the next agent.** In `docs/completion/033-<unit>.md` record the source and generated branches and hashes, what actually ran, versions and environment, new paths, synthetic cases, outstanding permissions, unavailable observations, test output, limitations and rollback evidence. Attach a sanitized inspector trace for help, silence, failure and transfer, plus the local and hosted reproduction steps. Keep sensitive material and private connector exports outside git. Mark unrun online checks as pending. Decisions to publish, enable paid traffic or expose students are distinct from a successful offline implementation.

## Regression checklist

| Replay condition | Required result |
|---|---|
| No active claim, several plausible goals | Wait, record ambiguity |
| Two variables change during optimization vs causal study | Permit optimization. Offer isolation only in the confirmed causal case |
| Graph already opened by learner while advisor is pending | Cancel stale pick, no second prompt |
| Graph automatically opened by a prior support | Mark reveal, exclude independent uptake |
| Two nearly simultaneous UI commits | One live opportunity per progress key and one reservation at most |
| Learner removes a run or switches views | Invalidate target and recheck relevance. Preserve the host visit on an open-map switch |
| Next removes the current anchor | Preserve click and target loss. Do not mark learner rejection |
| Student begins typing, replaying or another trial | Cancel pending action. Leave focus and student work untouched |
| Explicit opt-out, reset, reload or a different user | No unexpected resurfacing or history leakage |
| No external service or empty menu | Normal inquiry continues |
| Sibling has already replied twice | Existing move validator refuses another reply |
| Explanation follows multiple interventions | Link each intervening exposure. No single-cause attribution |

## Verification commands

From the source repository root with dependencies installed, run all four documentation checks.

```sh
node docs/design/guidance-v1/check.mjs
node docs/design/guidance-v1/check-partner.mjs
node docs/design/guidance-v1/check-agency.mjs
node docs/design/guidance-v1/check-modes.mjs
```

The first uses the checkout's installed Ajv 6 to check the proposed wire shapes, selected semantic constraints and two traces. The second uses only Node and the synthetic wind example. It exercises snapshot limits and selected client checks. The third checks 24 scenario records and synthetic directive examples. It does not run the actual host. To validate the additional examples with Ajv and the provider schemas, pass the local directory containing `ap.context.v1.schema.json` and `ap.response.v1.schema.json` as the first argument to `check-agency.mjs`. Use the [pinned schema source](https://github.com/concord-consortium/report-service/tree/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/src/chat/fl/schemas). The fourth check demonstrates mode routing, sample move coverage, AP-style and extended windowing, compact packet construction, overflow and acknowledgment handling. Pass the same schema directory to `check-modes.mjs` to validate the synthetic projection. These are offline design examples. Run the full release and receipt suite in F1 separately.

For implementation PRs run these workspace checks and the new tests in each affected package. Run the replay and browser suites with the repository's normal simulation fixtures.

```sh
npm run typecheck --workspace @hazbot/contracts
npm run typecheck --workspace @hazbot/activity
npm run typecheck --workspace @hazbot/reporting
npm test --workspace @hazbot/contracts
npm test --workspace @hazbot/activity
npm test --workspace @hazbot/reporting
npm run replay --workspace @hazbot/activity
npm run e2e --workspace @hazbot/activity
```

On the deployment source with Plan 032 tooling, exercise the edge path as well. Use an isolated local persistence directory, never production data. Add guidance-specific edge tests to D1 alongside the existing user-store tests. Run the commands below from the repository root in a separate terminal for the local server.

```sh
cd apps/activity
npx vitest run src/users/server/edge.test.ts
npx wrangler d1 migrations apply skills-assess --local --persist-to ../../.wrangler/033-state
npx vite build --outDir ../../.deploy-build/033-local --emptyOutDir
npx wrangler pages dev ../../.deploy-build/033-local --port 8791 --persist-to ../../.wrangler/033-state
```

Verify both the local function runtime and the actual compiled deployment output in the hosted smoke test. Report separately which passed.

**Scope boundary.** No field research records belong in the repo. This plan changes neither the student application nor its shared store, production defaults, deployment, approved messages or public engine contract. The active pilot requires a separate implementation and review.
