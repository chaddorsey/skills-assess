# A small extension for student-led investigation

**Discussion draft for Concord and ForeverLearning · 17 December 2026**

Our first request is a **versioned way for ForeverLearning to choose any currently available, authorized instructional move, or stay quiet, without requiring a chat message**. The host would retain responsibility for timing, accessibility, permissions, rendering, student control and evidence. Could we pilot this with a single Wildfire investigation and synthetic learners?

## What we can test together first

The [pinned AP schemas](https://github.com/concord-consortium/report-service/tree/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/src/chat/fl/schemas) and [Concord directive mapper](https://github.com/concord-consortium/report-service/blob/a766973b66defb8e0f80c3575487346bd85a9d4c/functions/src/chat/directives.ts) provide a useful starting point. Please confirm the release, assignment, supported event triggers, delivery obligations, target declarations and availability of opportunity and component receipts on the proposed test site.

A student investigating wind has two runs that differ in both wind and slope. The comparison and settings are accessible. Hold the evidence cutoff constant. Reset between these alternative responses. The [synthetic packets](directive-trials.json) use invented target IDs and an offline context. Each positive example has the same tutor question to isolate presentation in rehearsal. Real responses may differ.

| Existing signal | Initial experiment | What to learn |
|---|---|---|
| `highlight` | Outline the visible run comparison. In a separate **local** rendering test, use one character pointing to the same place. | Can the student find the evidence with less disruption? Record who selected the target and who selected the presenter. |
| `focus` | Direct attention to the visible settings comparison when the surface supports the agreed operation. Do not move the keyboard caret or change model settings. Omit the capability if its semantics are incompatible. | Did the learner inspect what changed, and could they resume immediately? |
| `tour` | Show an optional two-step walkthrough from the comparison to settings, using learner-controlled Next and Stop. Both targets must be safe and declared. | Can a student leave after the first step and act independently? |
| `no_reply` | A learner has a useful comparison underway. Record intentional silence separately from suppression or failure. | Does the learner independently isolate wind, qualify the claim or pursue a different valid question? |

First run the four alternatives against a fake transport. Then wire their local target aliases to verified current controls on the separate experimental host. Test an unavailable registry entry, typing, an active sibling exchange, a mid-tour goal change, Stop, and a second run while a reply is pending. Finally request one authorized live synthetic trial. A completed run is the established automatic trigger in this reference. A learner's request for tool help is a separate trial. No claims about a live deployment follow from schema validation.

**Three kinds of codes.** AP operations describe interface behavior. Hazbot candidate IDs identify reviewed, executable local moves. NTO codes describe potential or observed tutoring acts. For example, asking what step would separate wind and slope may be `PROMPTING_NEXT_STEP`. Asking why a cited run supports a claim may be `PROMPTING_SELF_EXPLANATION`. A silent highlight has no dialogue code. Store intended and independently coded acts separately. Use reviewed MTM findings when available to compare otherwise eligible options. Do not send taxonomy labels as executable instructions.

## Smallest useful partner extension

**Priority 1 · Optional move selection and silence.** Negotiate a separate capability and schema version. The existing AP v1 transport remains unchanged for older clients. The host offers the complete set of currently eligible alternatives, grounded in observable evidence, including what the student should figure out, which moves may be wordless and what has already been tried. The provider selects one opaque candidate or declines. A chosen card, gesture or question may be the entire intervention. Preserve the independent provider safety and mandatory-display pathways. Ask whether this can be offered as a distinct, non-chat decision endpoint or a negotiated delivery mode.

A possible exchange follows. These are proposed fields for discussion, outside the current AP schema. The candidates are alternatives for an illustrative future study with a visible sibling and no competing help. The single-glance pilot does not send this request.

```json
{
  "version": "move-choice.proposal.1",
  "opportunity": "o7",
  "basis": {"investigation": "i1", "revision": 12, "menu": "m4"},
  "goal": "Estimate the effect of wind",
  "practice": "isolate",
  "evidence": ["A and B differ in wind and slope", "Both settings panels are available"],
  "alternative": "The student could be testing an interaction",
  "leave_to_student": "Decide what would distinguish explanations",
  "prior_assistance": ["Earlier navigation help"],
  "options": [
    {"id": "p1", "purpose": "locate comparison", "presenter": "Hazbot", "form": "glance"},
    {"id": "p2", "purpose": "locate settings", "presenter": "visible sibling", "form": "point"},
    {"id": "p3", "purpose": "elicit a discriminating test", "presenter": "owl", "form": "reviewed question", "wording": "wind-contrast-v1"}
  ]
}
```

```json
{
  "version": "move-choice.proposal.1",
  "opportunity": "o7",
  "basis": {"investigation": "i1", "revision": 12, "menu": "m4"},
  "decision": "choose",
  "candidate": "p2",
  "reason_code": "inspect_settings"
}
```

The other valid pedagogical decision would be `decision: "wait"` with a null candidate. Request short categorical reasons for research, never private deliberation. Use short-lived aliases, a host-enforced deadline, a single-use decision and idempotent receipts. A stale choice expires. If the learner has already opened settings, record progress and withdraw. Never switch to another family member. An unauthorized action, unknown ID or expired menu yields no optional presentation. No provider-authored animation scripts, direct edits or arbitrary URLs.

**Priority 2 · More natural investigation events and evidence.** Agree on event types for a committed claim, evidence attached, a saved comparison, storyboard review and an explicitly opened debate. Include actor, artifact and revision, available representations, what is known versus missing, prior help and student-selected focus. Start with typed facts and references to registered resources. Ask how to share a trusted time point or a pair of run summaries beyond the existing scalar snapshot. Treat image or student-text transmission separately. Do not repurpose run completion, target IDs or unused fields to encode these events.

**Priority 3 · Resource and family vocabulary.** Register reviewed resource IDs, neutral picture pairs, optional probes, tour templates and permitted presenters. Distinguish a silent resource suggestion, a question that references it, and an explanation. Let the partner select a complete offered action identity. Keep character staging local. Require explicit negotiation for authored versus generated wording, attribution, optionality and dismissal. Start with one visual cue, one two-step tour, one owl question and one sibling perspective. Hold back debating and extended coaching until student-initiated sessions are supported.

**Priority 4 · Research, delivery and teaching configuration.** Support durable links between opportunity, choice, permission, attempted and actual exposure, interruption, subsequent learner action and revisions. Distinguish silence, suppression, unsupported capability, stale delivery and failure. Ask how to register versioned teaching shapes, skill definitions, prior-help limits and NTO-informed examples with the assigned release. Use the partner MCP to review documentation and configuration. Confirm any runtime lookup separately. No raw MTM sessions or classroom histories are needed for this pilot.

## Equal access with compact interaction context

Can we register a versioned catalog of pedagogical moves, presenters and approved resources once, then send a compact list of eligible IDs per opportunity? The small example above illustrates one situation. We want to preserve every appropriate choice, including ones our local tutor would rank low. A move restriction must be explicit. Please confirm whether the tutor can choose a purpose, a particular presenter or a complete move, how we verify what survived projection and whether nonverbal choices may be delivered without an extra message.

We propose matching [Activity Player client filtering and the report-service interval](modes-and-context.md#compression-and-transmission) in a compatibility test, then preserving run, zone and setting boundaries in an experimental profile. Can you support registered, compact summaries of comparison conditions, prior assistance, claim and evidence revisions, and storyboard references? Please identify the accepted event reasons and byte limits, acknowledgment semantics, how to report losses, and whether additional coalescing occurs after ingestion. We want identical evidence and capability coverage in matched tests without sending the entire history or requiring a local recommendation first.

For collaborative use, can we assign local navigation and partner reasoning before dispatch while preserving your delivery requirements? For shadow comparisons, can we evaluate a frozen synthetic opportunity without a mandatory student-facing turn or shared memory effects? Baseline, recorded and live trials must remain distinguishable.

## How should we supply the teaching matrix?

We propose one Concord-owned curriculum source, with the pedagogical parts published to an assigned ForeverLearning teaching release. Could we register a small teaching package before adding new runtime operations? We would like to compare a baseline release to one with a reviewed matrix while keeping interfaces and learner histories fixed.

| Package | Example for wind and slope | Update point |
|---|---|---|
| Reviewed partner teaching brief | The student should decide whether a comparison supports attributing change to wind. A second varying factor may be deliberate. Allow a new test, use of an earlier run, or a narrower claim. If the student is already testing, wait. For tool help, identify the control. For scientific reasoning, leave the inference open. | Author and validate once per curriculum or teaching-policy revision. |
| Current observation | Two identified runs have different wind and slope. The student selected them. Other controls are unknown. A comparison is available. Earlier help concerned navigation. | Send only approved facts for this opportunity through the negotiated contract. |
| Host constraints | Live graph target, current tools and presenters, quiet setting, occupied surfaces, permission, one-use budget, expiration and explicit withdrawal. | Enforce locally before dispatch and immediately before each effect. |
| Independent evaluation | On a later unassisted Flood investigation, did the learner compare storm durations at fixed rainfall and starting water? | Keep held-out scoring and later evidence with the research team. |

Please identify the supported ingestion or review process, task and skill identifiers, version acknowledgement, turnaround for corrections and rollback mechanism. Is the teaching package selectable per test assignment? Can the tutor choose silence even with eligible actions? Can reviewers verify the active teaching version and distinguish its effect from a model change? If release customization is unavailable, retain a separate local comparison and mark partner influence unverified. No policy material should be disguised as a learner message.

## Proposed joint acceptance test

On equivalent synthetic histories, permit a graph cue for a learner looking for evidence, silence for a learner already comparing, a learner-controlled tour for explicit navigation help and a reviewed question when a learner wants to examine reasoning. Repeat with an absent sibling, a new run, a changed claim, a quiet preference and a lost receipt. Demonstrate one authorized presenter or none, no focus theft, no duplicate display, no overwritten work and recovery without replaying stale advice. Share a redacted trace with both teams. Compare subsequent independent work and interruption cost before expanding.

If the extension is unavailable, retain verified AP v1 behaviors and local family choices as separate experimental conditions. A host-selected character is evidence of host behavior. Only a recorded partner choice of a specific offered candidate demonstrates partner selection.
