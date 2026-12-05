# The owner's answers to the 38 open decisions (2026-12-05)

Recorded by the orchestrator (Claude Fable 5.2) in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `flood-chooser`.
The owner answered on a private review page (38 items; the page's item list is reproduced here so this file stands
alone) and said in chat on 2026-12-05: "Open decisions answered. Holding on the model integration for the time being."
Answers were read back from the page's store the same day. A note is the owner's own words, verbatim. Where a choice
is "approve", the thing approved is the recommendation as written in the "What was proposed" column.

**Two answers change the design** (e1, e2). Every other answer accepts the recommendation.

**Plan 017 (the model behind Hazbot and the family) is on hold by the owner's word above.** Nothing in it starts,
including the units that need no model, until the owner says so.

## Engine design (plan 015, `docs/design/2026-12-05-flood-engine-and-scaffolding-design.md`)

| Id | What was proposed | Answer | Owner's note (verbatim) |
|---|---|---|---|
| e1-evidence-request | After a stance on a statement, the robot offers the student's own runs to pick from, plus "none of these" and "I haven't seen it yet"; no verdict. The robot asks, not the family. | **Change** | "The interface asks -- the robot is a wordless guide and encourager." |
| e2-revisit | The engine remembers the latest stance on each claim; when a later run bears on it: "You said this earlier. Does this run agree?" | **Change** | "Make sure we're asking \"Why?\" in all these cases including the beginning. We want to hear at least something from students about rationale." |
| e3-no-policy | A situations table over the menu whose rows are about claims and evidence, applying to any claim, every move an approved statement or a wordless point; not rows like wildfire's. Rows come back after the offline check. | Approve | |
| e6-ring | A ring on every pointing move, and a walk to the control where a clear standing spot exists; point from home with the ring otherwise. | Approve | |
| e7-ladder | A wordless flood ladder (look, point, ring) that steps up and fades and stamps what follows help as cued. Rungs with words wait for wording. | Approve (for the build plan) | |
| e10-two-metrics | The revised balance of critical thinking and systems reasoning and its four guards (design section 2a). | Approve | |
| e9-coding | Run the offline check on the coding that exists; resume coding only if a decision depends on activities 3 to 5. | Run the check on what exists | |

**What e1 changes (the orchestrator's reading, to be checked against the owner at the next review):** the evidence
request ("Which run shows that?") is posed by the page's own interface, as part of the statement card or the surface
where the stance was taken, and not spoken or shown as coming from the robot. Hazbot stays wordless: it may look at,
point to or ring the run list or a run, and encourage. The family's role is unchanged.

**What e2 changes (same caveat):** wherever a student takes or revisits a stance, including the first time and
including the opening, the interface also asks "Why?" and takes a short free reply. A reply is recorded as the
student's rationale; it is never required to continue, never judged, and feeds the attested tier only by the rules
the design already has. The revisit move stands, with "Why?" added.

## What the open environment must supply (`docs/analysis/flood-data/E1b-concept-map.md`)

| Id | What was proposed | Answer |
|---|---|---|
| c1-glosses | Short glosses and keys at the control or display for the twenty display-reading gaps; wording drafted for review. | Approve |
| c2-tostart | A small "to start" set (scenario, what the controls mean, what the main display shows; levee pages add what a levee is and how the tool works); everything else just in time. | Approve |
| c3-resources | Outside material as small resource cards from the module's own pictures and text, brought up by the family when the path reaches the idea; content card by card. | Approve the form |
| c4-about-model | A short "about this model" note the student can open and the family can point to. | Approve |
| c5-opening | The flood opening names the river town and the coming storm, then asks what the student knows and wonders. | Approve |
| c6-switch-maps | An open page may let the student switch between the three maps. | Yes |
| c7-recurrence | Keep the recurrence strand, as claims the family raises with a small real-data card as evidence; not testable by a run. | Keep as recommended |
| c8-prereq-layer | Add the 59 missing concepts as prerequisite and display-reading ideas linked to claims, never gating "within reach"; remove three existing gates. | Approve |
| c9-032 | ST-F-032 names a mechanism the model lacks: reword it to the observation alone and raise the reason separately as a claim. | Reword (orchestrator drafts, owner approves) |

## Fact or claim

| Id | Idea | Answer | Meaning |
|---|---|---|---|
| d1-risk | Hazard, impact, risk | Split | Give the three words with a picture each; raise how they combine as a claim. |
| d2-floodplain | Floodplain | Split | Give the word only after the student has seen flooding there, as a name for what they saw. |
| d3-diamond | The four factor names | Split | Give the names as labels for what is on the page; never say that they decide the flood together. |
| d4-impermeable | Impermeable surfaces | Split | Give "permeability" as the word for the map key; leave what pavement does to the Lab model. |
| d5-interval | Recurrence interval | Split, as recommended | The recommendation for this item was: a claim; siblings hold the two readings; a real-data card is the evidence. |

## Lab water model (plan 016)

| Id | What was proposed | Answer |
|---|---|---|
| l1-interface | Tabs within one stage, with a carried strip of "what I found there". | Approve |
| l2-switching | No switching while the visible model runs. | No switching while running |
| l3-evidence | (a) A Lab observation can reveal mechanism claims but never a flood-simulation effect claim; (b) a mechanism shown in the Lab model counts as "shown"; (c) a link between a Lab observation and a flood run is its own entry, counted only when the student makes it. | Approve all three |
| l4-where | In the open environment as the flood page's companion; stand-alone Lab pages for testing only. | Approve |
| l6-fidelity | Whether our shell's look is acceptable. | Acceptable for now |

## Framework

| Id | What was proposed | Answer |
|---|---|---|
| f1-st041 | ST-F-041 wording: "The bigger a flood is, the less often a flood that big happens." | Approve |
| f2-st040 | ST-F-040 stays on hold until the Lab model is in. | Keep on hold |
| f4-reveal-026 | Record the page as unable to reveal the claim; do not loosen the condition. | Approve |
| f5-period-claims | Evidence for time-period claims says which arm it is; a claim needs both arms. | Approve |
| f6-levee-banks | Build a table of which bank each levee position is on. | Approve |
| f7-stored-test | Correct the stored test that says a difference "can only come from rain falling on the land". | Approve |
| k3-22366 | "Both sides" on question 22366 treated as defensible, not wrong. | Treat as defensible |

## Places on the flood map (plan 013)

| Id | What was proposed | Answer |
|---|---|---|
| m1-names | Eleven places as pointing targets, each named from its pin's own label. | Approve |
| m2-river | The river at each of the three gauges as pointing targets. | Include |
| m3-covered | A place hidden under the simulation's own controls is refused like one off the view, with the reason recorded. | Approve |
| m4-past | On a past page, pointing at the hospital is refused; the General Store is its own place. | Approve |

## Process

| Id | What was proposed | Answer |
|---|---|---|
| p1-rubrics | The coding scheme (C1-pilot-2) and rubrics, reviewed individually only if a finding looks off. | Approve |

## What follows from these answers

- Plan 013: every question it was waiting on is answered; later units may run.
- Plan 015: revise the design for e1 and e2, then the offline check (unit E2) on the coding that exists, then the
  build plan (unit E3). Coding stays on hold.
- Plan 016: its open decisions O2 to O6 are answered by l1 to l6; later units follow plan 015's build plan.
- Framework: f4 to f7 and k3 are approved changes; ST-F-032's rewording is a draft owed to the owner; ST-F-041 is
  confirmed; ST-F-040 stays held.
- Still owed to the owner for wording approval: glosses and keys (c1), resource cards (c3), the "about this model"
  note (c4), the opening's scenario text (c5), the reworded ST-F-032 and its separated reason (c9), the "Why?" prompt
  and the evidence request's interface wording (e1, e2).
