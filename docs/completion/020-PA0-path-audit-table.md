# 020 PA0 — path audit, compact tables (for an HTML review page)

Source and full reasoning: `docs/completion/020-PA0-path-audit.md` (where they differ, that file wins; the plan,
`docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md`, wins over both). Data:
`tools/audit/out/static-reach.json`, `paths-offline.json`, `browser-*.json`.

## Pages

| Page | Question | Intended runs | Fires (fresh) | Fires (continuing) | Dead spots (why) | Severity | Best-guess fix |
|---|---|---|---|---|---|---|---|
| a1p7 | CQ-F-a1 | H/L/M | card 001, point | same | 003 no record; 004 budget | thin | budget per run |
| a2p1 | CQ-F-a2 | H/L/M; H/S, H/M storms; L+VL, M+L, H+S | card 042, point | same | 005, 006, 008, 004 budget-suppressed; VL storm hidden | thin | budget per run; own-claim priority |
| a2p6 | CQ-F-a2 | H/M storm × water L/M/H | card 011 | same | 034 budget; 007, 012, 013 no record | thin | budget per run |
| a3p4 | CQ-F-a3 | present H/L/H vs past snapshot | **nothing** | **nothing** | 014, 015 need past (and future) runs; 016, 017, 018, 033 no record; 035 cannot-show | **silent** | Past/Present buttons on a3p4 |
| a4p5 | CQ-F-a4 | H/L/H; + hospital levees | card 019, point | same | 020, 023, 030 budget; 022 no record; 036 cannot-show | fine | budget per run |
| a4p7 | CQ-F-a4 | H/L/M; + one-bank levees | point; card 020 | same (+ entry triad dropped) | 023 budget; 018, 024, 025 no record | fine | budget; hold entry triads |
| a5p2 | CQ-F-a5 | H/L/H; X/VL/H | card 042 | revisit 042 | 026 instruction-cannot; 017, 022, 033 no record | thin | add X/L/H run (owner) |
| a5p4 | CQ-F-a5 | future H/L/H vs present snapshot | **nothing** | card 015 (cross-page `same` not checked) | 015, 027, 028 cross-page; 016 no record; rainStrength quirk | silent / fine | Present button (or merge a5p2+a5p4) |
| a5p5 | CQ-F-a5 | future X/L/M + 10 levees | card 029, point | triad TR-F-14 (031), point | 028, 031 cross-page | fine | budget |
| open | own | past/present/future, same storm | card 042; revisit; triad TR-F-08 | revisit 015 per map | one card per map visit | fine | — |
| wf a2p3 | — | drought zones | predict prompt; graph-notice ladder; compare (confounded run); no card | same | 001 never posed; 002, 004, 005, X-001 no record | thin | situations=1 on wildfire, or a policy card row |
| wf a2p4 | — | wind 0 then 20 | resource offer only (causal policy inactive on a2p4) | same | everything | **silent** | activate the policy or situations on a2p4 |
| wf a2p5 | — | spark bottom vs top | predict prompt; row 2 'not a fair test' (misfire) | ST-W-012 at entry | 011 not posed | thin | exempt a2p5's preset from row 2 |

H heavy, M medium, L long (storm) / low (water, by position), X extreme, VL very long, S short. Statement numbers are
ST-F-0nn / ST-W-0nn.

## Switches

| Group | Switches |
|---|---|
| Product, keep on | claims, statements, situations, ask, revisit, flood-ladder, triads, family, glosses, resources, starters*, open, open-statements, nextpage*, attach, engine=causal (W) |
| Product, add to flood's profile | question (approved questions, CQ1 merged) |
| Product candidates (after F1 / CX0 / drafts) | opening, tour, affordance, companion* |
| Testing, keep off (or on only internally) | defaults, drafts (on internally; off for students), dispute, pictures, nextbutton, inspect, model, script |
| Retire / fold | facts, tiers (imply from situations); signs (superseded by triads); certainty (superseded by claim-attaching) |
| Routing | sim, page |

\* shows draft or unreviewed words.

## Prioritised fixes

| # | Fix | Fixes | Owner decision? |
|---|---|---|---|
| 1 | Card/move budget per run or stage, not per page visit (D4) | thin → fine on a2p1, a2p6, a4p5, a4p7, a5p2, a5p5 | yes (D4) |
| 2 | a3p4: Past/Present buttons (`timePeriodButtons=true`, URL without `permeabilityValues`) | a3p4 silent → ST-F-014 | yes (page shape) |
| 3 | a5p4: Present button (or merge a5p2+a5p4) | a5p4 silent (fresh) → ST-F-027 | yes |
| 4 | Page's own comparison claim before a repeated within-run claim (or drop ST-F-042 from a2p1/a5p2) | a2p1, a5p2 | yes (statements' pages) |
| 5 | `question=1` into flood's profile; fold facts/tiers; retire signs, certainty | weeding | yes (profile) |
| 6 | Merge a4p5+a4p7 and a5p4+a5p5 (after 1) | fewer pages, same scaffolding | yes |
| 7 | Claim records for ST-F-033, ST-F-017 (present-map readable) | a3p4 depth | yes (reveal) |
| 8 | ST-F-015 cross-page `same` holds; future pages' rainStrength (extreme < heavy) | fidelity | yes |
| 9 | a2p1 hint asks for a hidden "very long" storm; a4p7 entry triad dropped | small | instruction: owner |

## Combining pages

| Group | Verdict | Mechanism |
|---|---|---|
| a2p1 + a2p6 | keep separate | different rainStrength (heavy) and permeability; a reload is Next page |
| a4p5 + a4p7 | combine (after fix 1) | identical params: none needed |
| a5p4 + a5p5 | combine | one URL (a5p5's); map layer switchable; a5p4 places no levees |
| a5p2 + a5p4 | combine if the owner accepts one rainStrength | Present/Future buttons; fixes a5p4's silence |
| a1p7 | keep separate | opening, video, different permeability |
| a3p4 | no merge; add the Past button | time-period buttons; fixes its silence |
