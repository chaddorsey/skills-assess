# 020 PA0 — the path audit (REPORT; no product code changed)

Written 2026-12-08 by the PA0 audit agent (Claude Opus 5.5), worktree `/Users/chaddorsey/.hazbot-worktrees/pa0`,
branch `pa0`, cut from `flood-engine` at `f6cbc88`. Governing doc: `docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md`
(section "Path audit (unit PA0)"). Where this report and the plan differ, the plan wins. The compact table version is
`docs/completion/020-PA0-path-audit-table.md`.

**Why this unit exists (the owner, verbatim):** "I've run a number of things but don't see much interaction or posed
suggestions … There are a lot of settings and options -- we need to start moving through, weeding out, and finding
paths." Scope added later (the owner, verbatim): "It may be that activities don't need all their pages -- in the review,
look for places where pages might be combined and mechanisms we could leverage to allow that if such opportunities
exist. (If not, say so.)" — answered in section 7.

## 0. Read this first: the three findings that explain "not much interaction"

1. **The visit budget is spent by the first run** (all pages). D4 allows 2 moves and 1 card per page *visit*
   (`apps/activity/src/curricula/geo-flood-678/situations.ts` line 38: `d4: { maxMoves: 2, maxCards: 1, quietMs: 20_000 }`).
   On the first run that floods, the scheduler delivers one card (usually the generic within-run claim ST-F-042 or
   ST-F-001, which are revealed by ANY flooding run) and one wordless point (R-display). Every later run on the page —
   the runs the page's text actually asks for, the comparisons — raises its candidates and is suppressed
   "budget: two moves already this visit" / "budget: one card already this visit". Measured offline on every page
   (section 3); e.g. a2p1: ST-F-005, ST-F-006, ST-F-008, ST-F-004 are all raised by the intended runs 2–5 and all
   suppressed. With maxMoves 4 / maxCards 2 (probe, section 3.4) a2p1, a2p6, a4p5, a5p4 each get their comparison claim.
2. **a3p4 is silent by construction, fresh or continuing** (and a5p4 is silent fresh). Its two claim-bearing statements
   compare time periods: ST-F-014 needs a PAST run at heavy/long/HIGH and a present run at the same values (value
   holds, `reveal-flood.json`); ST-F-015 needs past, present AND future runs that "came and went" (condition D). a3p4 has
   only the present map (preset present, no time-period buttons), and its own text shows the past run as a snapshot
   picture (PAGES.md 1199) instead of a run. No intended path on a1p7, a2p1 or a2p6 makes a past heavy/long/high run
   (a1p7 is heavy/long/MEDIUM, PAGES.md 383; a2p6 is heavy/MEDIUM-storm, PAGES.md 921). So the continuing student is
   also silent on a3p4. The other five a3p4 statements have no claim record (ST-F-016, 017, 018, 033) or are
   cannot-show (ST-F-035). Every candidate raised on a3p4 is for a statement of another page and is refused. Both fix
   probes work offline: a past heavy/long/high run carried from a1p7, or the Past button on a3p4 itself, each makes
   ST-F-014's card come on a3p4's intended run (section 3.4).
3. **Most statements have no seen-enough moment at all.** Of the 52 statement-on-page rows (nine pages), 17 are
   "about" statements with no claim record, 2 are cannot-show, 1 is the page's own instruction-cannot-reveal
   (ST-F-026 on a5p2), and 7 are cross-page time-period claims (section 4). Only 25 rows can ever be reached on their
   own page by a fresh student, and several of those (ST-F-042, 009, 032, 001) are the same generic within-run claims
   repeated across pages. Those pages' cards then compete for one card per visit.

## 1. Method, and what is real vs modelled

| Instrument | File | What is real | What is modelled |
|---|---|---|---|
| Static reachability | `tools/audit/static-reach.audit.ts` → `tools/audit/out/static-reach.json`, `static-reach-wildfire.json` | contracts' FLOOD_STATEMENTS, FLOOD_CLAIM_MAP (reveal, seenEnough, availableOn), FLOOD_TRIADS; `floodPageClaims`; the reach page fact | nothing |
| Offline path play (flood, every page, fresh + continuing + open + fix probes) | `tools/audit/paths-offline.audit.ts` → `tools/audit/out/paths-offline.json` | the REAL trigger reader, seen-enough moments, situations rows, M4, the triad rule, the scheduler (budget, priority, quiet 20 s, D8), on records built with the app's own record and flood lifecycle (`seen-enough.testkit.ts` LiveRecord, the unit tests' synthetic-record technique) | each run's area curve (from the cohort's measured keys in `docs/analysis/flood-data/B1-replay.md`, else a rule; header of the script); the page's carry (a card for a statement not on the page is refused, as `whyNot` does; refusals do not use the budget, S2's rule); triadPoseable (3 siblings, target on page); the student answers each card ~8 s later with the stance the model bears out; every run watched to its natural end; resources/glosses/tours not modelled |
| Browser play (owner's URL: `defaults=on&question=1`) | `apps/activity/e2e/pa0-path-audit.spec.ts` → `tools/audit/out/browser-*.json` | the real page and simulation; real flood runs by the student's controls (paused at the rain's stop + 18 h, 25 s idle, Restart, 25 s idle); wildfire runs posted through the real bridge as the simulation's own log messages (the technique of `e2e/wildfire-situations.spec.ts`) | wildfire burn outcomes (acres per zone) are written by the spec |

Run: `npx vitest run --config tools/audit/vitest.config.ts` (both audits, ~15 s); browser:
`PORT=5202 EXTRA="--grep=pa0 flood fresh a3p4" tools/e2e/run-queue.sh <label> pa0-path-audit`.

Real-time flood runs cost ~5–15 min each on this machine under load (other agents' specs hold the machine-wide
Playwright lock), so the browser half plays a SUBSET (section 5) and the offline half covers every page.

## 2. Intended path per page (from the page's own text)

Settings are rain / storm / starting water (levees). Line numbers are `docs/pedagogy/flooding-model/PAGES.md`
(flood) and `docs/pedagogy/wildfire-model/PAGES.md` (wildfire).

| Page | Central question (approved, `questions-flood.json`) | Intended runs, in order | Natural extra |
|---|---|---|---|
| a1p7 | CQ-F-a1 "Why do some places along a river flood while others stay dry?" | heavy / long / medium (383) | medium / medium / medium |
| a2p1 | CQ-F-a2 "What causes floods to be different sizes?" | heavy/long/medium (589); heavy with short, medium, long storms (605–611); light + very long, medium + long, heavy + short (hint, 625). **"Very long" is hidden on a2p1 (`veryLongStorm=false`), so the hint's first run cannot be made.** | medium / medium |
| a2p6 | CQ-F-a2 | heavy / medium storm with water low, medium, high (921–923) | medium / medium / high |
| a3p4 | CQ-F-a3 "What makes floods change as a town grows into a city?" | heavy / long / high on present (1217); compare to a SNAPSHOT of past heavy/long/high (1199) | heavy / long / medium |
| a4p5 | CQ-F-a4 "What harm can floods do, and how can people reduce it?" | heavy/long/high, no levees (1657); levees to protect the hospital, same storm (1665, 1685) | levees at another place (1697) |
| a4p7 | CQ-F-a4 | heavy/long/medium, no levees (1791); levees on the Retirement Village side (1813) | both sides (1807) |
| a5p2 | CQ-F-a5 "How might flood risk for Silver City's people change in the next 100 years?" | heavy/long/high (1911); extreme/very long/high (1915) | extreme / long / high (holds the storm, ST-F-026's design) |
| a5p4 | CQ-F-a5 | heavy/long/high on future (2035); compare to a SNAPSHOT of Silver City (2033) | extreme / long / high |
| a5p5 | CQ-F-a5 | extreme / long / medium with 10 levees (2105, 2123) | the same storm without levees |
| open | the student's own (or one of the five) | open page with Past/Present/Future buttons: the same storm (heavy/long/high) on past, present, future | — |
| wf a2p3 | (wildfire has no `questions` member) | Setup: zone 1 dry hills, zone 2 green hills; a spark each; Start (509–516) | drought and terrain changed together |
| wf a2p4 | — | zones as they are; wind 0 (the snapshot, 612–614) then 20 mph, spark in the same place (618) | wind 30 |
| wf a2p5 | — | mountain zones; spark at the bottom (zone 1) and top (zone 2) (694–698) | — |

## 3. What fires on the intended path (offline, all pages)

Rows: `delivered` (the student sees it), `refused` (delivered by the budget, refused by the page's check; costs nothing;
the student sees nothing), `suppressed` with the scheduler's reason. Points suppressed by "did it unaided first" (the
first-run nudge when the student starts a run) are omitted. Full data: `tools/audit/out/paths-offline.json`.

### 3.1 Fresh student (each page alone, intended runs; extra runs in brackets)

| Page | Delivered | Held back, and why |
|---|---|---|
| a1p7 | card ST-F-001 (run 1); point R-display ST-F-001 | ST-F-042 card: one card already; [extra: R-suggest ST-F-001: two moves] |
| a2p1 | card ST-F-042 (run 1); point ST-F-001 | ST-F-001 card refused (not an a2p1 statement); ST-F-005, ST-F-008 (run 2), revisit ST-F-042 (run 3), ST-F-004, ST-F-006 (run 4): **all "two moves already this visit"** |
| a2p6 | card ST-F-011 (run 3, water high) | ST-F-042 refused (run 1); ST-F-034: one card already; [extra: point ST-F-004] |
| a3p4 | **nothing** | ST-F-042 refused; [extra: ST-F-001, ST-F-010 refused; point ST-F-001 delivered] |
| a4p5 | card ST-F-019 (run 2, levees); point ST-F-019 | ST-F-042 refused (run 1); ST-F-020, 023, 030: one card / two moves; [extra: ST-F-021, revisit ST-F-019, triad TR-F-12: two moves] |
| a4p7 | card ST-F-020 (run 2); point ST-F-001 (run 1) | ST-F-001, 042, 019 refused; ST-F-023, 030: two moves; [extra: ST-F-021: two moves] |
| a5p2 | card ST-F-042 (run 1) | revisit ST-F-042 (run 2): one card; [extra: ST-F-026: one card] |
| a5p4 | **nothing** | ST-F-042 refused; [extra: ST-F-026 refused] |
| a5p5 | card ST-F-029; point ST-F-029 | ST-F-042: one card; [extra: ST-F-019, 020, 023, 030: two moves] |
| open | past: card ST-F-042; present: revisit ST-F-042; future: triad **TR-F-08** (ST-F-027) | present: triad TR-F-07 (ST-F-014): one card; future: TR-F-16, ST-F-015: one card |

### 3.2 Continuing student (every page in Concord's order, intended runs, then the open page)

| Page | Delivered | Held back |
|---|---|---|
| a1p7 | card ST-F-001; point ST-F-001 | ST-F-042: one card |
| a2p1 | card ST-F-042; point ST-F-001 | revisit ST-F-001 refused; runs 2–5 as fresh: two moves |
| a2p6 | card ST-F-011 | revisit ST-F-042 refused; ST-F-034: one card |
| a3p4 | **nothing** | revisit ST-F-042, suggest ST-F-011 refused |
| a4p5 | card ST-F-019; point ST-F-019 | as fresh |
| a4p7 | card ST-F-020; point ST-F-001 | route triad TR-F-12 raised at page entry, "no quiet moment before the student left" (it was raised at the entry and the student acted at once); revisits refused |
| a5p2 | revisit ST-F-042 | — |
| a5p4 | **card ST-F-015** (the continuing record supplies past and present arms) | ST-F-027, ST-F-028: one card |
| a5p5 | **triad TR-F-14** (ST-F-031); point ST-F-029 | ST-F-029, ST-F-031 cards: one card |

Note on a5p4's ST-F-015 (a fidelity issue, not a silence): ST-F-015's design holds rain, storm and water the SAME
across its arms, but a `hold` with `same` is not checked across pages (`apps/activity/src/claims/reveal.ts`, the
"time period" limit: "A `hold` with `same` cannot be checked on one run and is not"). So its moment comes from any
past + present + future runs that met condition D, whatever their storms (here a2p6's heavy/medium-storm runs). The
card is posed on evidence that does not hold the storm the same.

### 3.3 Wildfire

See section 5 (browser play). Wildfire's default profile has no `situations=1` (plan 019 F4): its statements are posed
by the causal policy's rows (`apps/activity/src/engine/policy/causal.ts`), not by seen-enough moments.

### 3.4 Fix probes (offline; what a candidate fix would change)

| Probe | Result |
|---|---|
| Carry a past run: a1p7 adds heavy/long/HIGH (a3p4's snapshot storm), continuing | **a3p4 delivers card ST-F-014** on its intended run. a5p4 then delivers triad TR-F-08 (ST-F-027) instead of the ST-F-015 card. |
| Time-period buttons on a3p4: fresh, Past run then Present run on a3p4 (same storm) | **card ST-F-014** (the runs' own `activeTimePeriod` gives the arms; one page is enough) |
| Time-period buttons on a5p4: fresh, Present then Future | **card ST-F-027**; ST-F-028: one card |
| Budget maxMoves 4 / maxCards 2, continuing | a2p1 adds ST-F-005; a2p6 adds ST-F-034; a4p5 adds ST-F-020; a4p7 adds suggest + revisit ST-F-020; a5p4 adds ST-F-027; a5p5 adds ST-F-029. **a3p4 stays silent** (no moment exists there). |

## 4. Static reachability (every statement on every page; independent of play)

Verdicts: `reachable` (a run on this page can make its moment), `cross-page` (compares time periods: needs runs on
another page or a time-period button), `no-claim-record`, `cannot-show`, `instruction-cannot` (the page's own
instruction cannot meet the conditions; owner's ruling f4-reveal-026), `never` (held: ST-F-040). Seen-enough condition
in brackets (A past the peak; B past the peak, still flooded; C flooded after the rain; D came and went; E gauge up;
W water table at surface).

| Page | Reachable here | Cross-page | No claim record | Cannot-show / other |
|---|---|---|---|---|
| a1p7 | ST-F-001 [B], 002 [B via 001], 004 [A], 009 [C], 032 [C], 042 [C] | — | ST-F-003 | — |
| a2p1 | ST-F-005 [A], 006 [A], 008 [A], 009 [C], 032 [C], 042 [C] | — | ST-F-007 | — |
| a2p6 | ST-F-010 [E], 011 [E], 034 [W] | — | ST-F-007, 012, 013 | — |
| a3p4 | **none** | ST-F-014 [A: past vs present, heavy/long/high held by value], ST-F-015 [D: past vs present vs future] | ST-F-016, 017, 018, 033 | ST-F-035 cannot-show |
| a4p5 | ST-F-019 [A], 020 [E], 021 [A] | — | ST-F-022 | ST-F-036 cannot-show |
| a4p7 | ST-F-020 [E], 023 [A] | — | ST-F-018, 024, 025 | — |
| a5p2 | ST-F-009 [C], 032 [C], 042 [C] | — | ST-F-017, 022, 033 | ST-F-026 instruction-cannot (the page changes storm length with the rain) |
| a5p4 | **none** | ST-F-015 [D], 027 [A: present vs future], 028 [A: rain × water × period] | ST-F-016 | — |
| a5p5 | ST-F-029 [E], 030 [A] | ST-F-028, 031 [A: rain × period, levees placed] | — | — |
| open (past/present/future views) | every map-local claim of its maps; ST-F-019/020/021/023 only in part on the present view | ST-F-014, 015, 027, 028, 031 — reachable on the open page itself, since each map is its own view page and the buttons switch maps | as the pages | ST-F-035, 036 |
| wf a2p3 | ST-W-001 (drought, zones or runs), ST-W-003 (via ST-W-011: needs Mountains terrain, reachable only by changing terrain) | — | ST-W-002, 004, 005, ST-X-001 | — |
| wf a2p4 | ST-W-006 (wind 0 vs 20), ST-W-010 (wind and drought), ST-W-008 (needs Mountains at wind 0: off the page's path, which keeps the plains zones) | — | ST-W-009 | ST-W-007 cannot-show |
| wf a2p5 | ST-W-011, and 012–015 via ST-W-011 (spark top vs bottom) | — | ST-X-003 | — |

Also seen: ST-F-002, 012, 016, 017, 024 are misconceptions with no claim record (they can only come up as a triad's
sign or by the console); four of a3p4's seven are such "about" statements.

## 5. Browser play (the owner's URL)

Played 2026-12-08/09 at commit `83f4824` plus the spec fixes in this commit, on port 5202 through `tools/e2e/run-queue.sh`.
The URL was `defaults=on&question=1`. Data is in `tools/audit/out/browser-*.json`, and the pictures are in `tools/audit/out/shots/`
(gitignored). A flood run took 13–22 s of wall time to reach the pause hour when the machine was quiet. It took more than 30 min
when the load average was 50–60 (the first two attempts were killed for that).

| Test | What was delivered (in order) | Confirms / contradicts |
|---|---|---|
| flood fresh a3p4 | Boot: the question band shows CQ-F-a3. Run heavy/long/high, paused past the peak: card ST-F-042 **refused** (not an a3p4 statement); one resource offer (Hazbot goes to the tray card and points); nothing else. Restart: nothing | **Confirms: silent** |
| flood fresh a5p4 | The same: ST-F-042 refused; one resource offer | **Confirms: silent** |
| flood continuing a1p7 → a3p4 (a1p7 heavy/long/MEDIUM, as its text says) | a1p7: card ST-F-001 delivered; ST-F-042 suppressed with "budget: one card already this visit"; resource offer. a3p4: ST-F-042 refused; nothing else | **Confirms: silent for the continuing student** |
| flood continuing a1p7 heavy/long/HIGH → a3p4 (fix probe: carry a past run) | a1p7: card ST-F-042 (ST-F-001's hold is water medium, so it does not fire). a3p4: **card ST-F-014 delivered** (R-card:34); ST-F-042 suppressed with "one card" | **Confirms that the carry fix works in the real page** |
| flood fresh a2p1 (runs heavy/long, heavy/short, heavy/medium) | Run 1: card ST-F-042 delivered; ST-F-001 refused; resource offer. Run 2 (heavy/short: no flood): nothing. Run 3: card ST-F-005 delivered | Run 1 confirms that the generic claim takes the card. Run 3 is **not** a budget contradiction: the record has a new `session` + `rung` entry after run 2 (the host page reloaded, most likely a Vite dependency-optimisation reload on a fresh dev server; seen in every first-on-server a2p1 attempt). So run 3 was a new visit with a fresh budget. In effect this is a live demonstration of fix 1: given a card, a2p1's own claim ST-F-005 comes. |
| wildfire fresh a2p3 (drought zones; then drought and terrain changed together) | At the first spark: the prediction prompt climbs rungs 1, 2, then the ask (6). After the fair drought run: resource offer; row 4 "notice the graph" begins and climbs rungs 1–5 across the next run (opens the graph, highlights it). After the confounded run: row 3 "compare" (Setup). **No statement card (ST-W-001 never posed)** | thin |
| wildfire fresh a2p4 (wind 0, then 20 mph) | **The causal policy is inactive on a2p4**: `engine.status()` reads "only the drought page (a2p3) and the terrain page (a2p5) are supported in this pass" (`apps/activity/src/engine/index.ts` line 654). Wildfire's profile has no `situations=1`. The only thing delivered was one resource offer | **silent** |
| wildfire fresh a2p5 (spark at the bottom vs the top, mountain preset) | Prediction prompt (rungs 1, 2, 6); after the run, a resource offer and row 2 "elicit" ("run ended at the page's starting state and is not a fair test"). **a2p5's own instruction IS to run the preset zones with two sparks**, so row 2 misfires on the intended path. No ST-W-011 card | thin, with a misfire |
| wildfire continuing a2p3 → a2p4 → a2p5 | a2p3 as fresh; a2p4 silent; a2p5: **ST-W-012 posed at page entry** (decision key `statement:58`, an earlier entry; origin not traced), then the prediction prompt and an open question | — |

**New findings from the browser, not visible offline:**
1. **A card posed at a pause past the peak cannot be supported with that run.** The card's citation step said "No run has
   finished yet, so there is no run to point to" (picture `shots/flood-continuing-a1p7-a3p4-a1p7.png`). The paused run
   is not completed, and after Restart it is a cut, so the run that raised the card is not in the picker. This is a
   dead spot for Q2, where a claim needs evidence to attach.
2. At a pause no R-display point is raised, because the pause counts as attention. Offline (natural ends) a point used the
   visit's second move. So in the browser the card budget (one card) binds, not the moves budget.
3. Every page booted with `openStatementsRefused` set, because `open-statements=1` is in the flood profile and is refused on every
   curriculum page. That is harmless noise, but it is a profile switch that only the open page can use.
4. Resource offers (R-resource) are the most frequent delivered move: one per visit on every page.

Not played in the browser: a1p7, a2p6, a4p5, a4p7, a5p2 and a5p5 fresh, and "continuing all". They were queued but stopped to
deliver this report; the levee runs need hand placement on the map, which the spec does not drive. Those pages rest on the
offline play (section 3). The student's answer step in the spec did not complete (the response buttons were hidden once the
card moved to its citation step), so no revisits were exercised in the browser.

## 6. Per page: verdict, dead spots, gaps against the question, noise, fixes

Severity: **silent** (nothing reaches the student on the intended path), **thin** (one card, nothing for the page's
own comparison), **fine** (the page's comparison claim is posed).

### a1p7 — thin
- Fires: card ST-F-001 ("The areas next to the river and lower than it are the ones that flood.") on the first run,
  and a point at its display. Fresh and continuing alike.
- Dead spots: ST-F-003 (no claim record); ST-F-002 is ST-F-001's misconception side (M4 poses the knowledge side).
- Gap against CQ-F-a1 ("why some places flood and others stay dry"): fine — ST-F-001 is exactly it. ST-F-004 (rain and
  lie of the land together) needs a second run with different rain; the budget is already spent.
- Noise: ST-F-042 raised and suppressed on every flooding run (it is a statement of four pages).
- Fix: none needed beyond the budget fix. Optional: make a1p7's run heavy/long/HIGH (or add it as a "try") to carry a
  past run to a3p4 (fix F2).

### a2p1 — thin (the page's whole point is lost to the budget)
- Fires: card ST-F-042 on run 1 (a generic "flood keeps going after the rain" claim), a point.
- Dead spots: ST-F-005 (heavy rain + short storm), ST-F-006 (light rain + long storm), ST-F-008 (rain and duration
  together), ST-F-004 — every one is RAISED by the intended runs 2–5 and suppressed by the budget. ST-F-007 has no
  claim record. The hint's "very long" storm is hidden (`veryLongStorm=false`).
- Gap against CQ-F-a2 ("what causes floods to be different sizes"): the claims that answer it (005, 006, 008) never come.
- Noise: run 1 spends the one card on ST-F-042, a claim the student meets again on a5p2.
- Fix options: (a) budget per run instead of per visit (best guess); (b) a priority rule: a "runs" comparison claim of
  the page's own beats a within-run claim already posed elsewhere; (c) drop ST-F-042 from a2p1's statements.

### a2p6 — thin
- Fires: card ST-F-011 (water table high + smaller storm) on the water-high run.
- Dead spots: ST-F-034 (water table at surface) suppressed by the card budget; ST-F-010 (misconception side of the
  water-level comparison) never posed separately; ST-F-007, 012, 013 no claim record.
- Gap against CQ-F-a2: covered by ST-F-011.
- Fix: the budget fix brings ST-F-034.

### a3p4 — SILENT (fresh and continuing)
- Fires: nothing. Every candidate is for another page's statement and is refused.
- Dead spots: ST-F-014, 015 cross-page (need a past heavy/long/high run; ST-F-015 also a future run); ST-F-016, 017,
  018, 033 no claim record; ST-F-035 cannot-show.
- Gap against CQ-F-a3 ("What makes floods change as a town grows into a city?"): total. The page's question IS
  ST-F-014's claim, and its evidence is a picture.
- Fix options (best guess first):
  1. **Give a3p4 the Past/Present buttons** (iframe URL as the open page's: `timePeriodButtons=true`, drop the URL's
     `permeabilityValues` so each preset uses its own). Offline: ST-F-014's card comes on the intended run. Cost: the
     page's `availableOn` data (a3p4 offers ST-F-014 "part, missing past") becomes stale; the Future button also
     appears (it cannot be hidden by URL); past preset sets maxLevees 0 (no harm here). Reporting and H2 read the old
     cohort, which had no past runs on a3p4 — unchanged. **Best guess.**
  2. Carry a past-map run forward: ask for heavy/long/high on a1p7 (or add it as a2p6's fourth run), so the record
     holds the past arm. Offline: works. Cost: an instruction change on another page; a fresh student on a3p4 stays
     silent.
  3. Lean on the Lab (companion tab: permeability setups `a3p2`) for the mechanism. Cost: the Lab is not on a3p4 (only
     the open page hosts it, K15), and it does not answer the past/present comparison.
  4. Retarget: give ST-F-014 a present-only reveal (e.g. permeability map read) — changes an approved reveal; needs the
     owner.
- Also: author claim records for ST-F-033 (roads cut off, Route 8, PAGES.md 1281) and ST-F-017 — both are about the
  map, readable on the present map; needs reveal conditions (owner).

### a4p5 — fine
- Fires: card ST-F-019 (levee keeps water away) on the levee run; a point.
- Dead spots: ST-F-020, 023, 030 raised and budget-suppressed; ST-F-022 no claim record; ST-F-036 cannot-show.
- Gap against CQ-F-a4 ("how can people reduce it"): ST-F-019 answers it; ST-F-020/023 (levees push water elsewhere)
  are the page's second half and never come.
- Fix: the budget fix brings ST-F-020.

### a4p7 — fine (thin on first run)
- Fires: point at the first run; card ST-F-020 ("A levee only helps…", misconception) on the one-bank run.
- Dead spots: ST-F-023 (protecting one side pushes water to the other — the page's point, PAGES.md 1819) suppressed;
  ST-F-018, 024, 025 no claim record. A route triad (TR-F-12) is raised at page entry for the continuing student and
  dropped because the student acts before 20 s pass.
- Fix: budget; and hold a page-entry triad until the first quiet moment rather than suppress it.

### a5p2 — thin
- Fires: card (fresh) or revisit (continuing) of ST-F-042 on the first run.
- Dead spots: ST-F-026 (heavier storm → bigger, longer flood) is instruction-cannot-reveal: the page's own runs change
  storm length AND rain (PAGES.md 1911, 1915), and the owner ruled not to loosen it. ST-F-017, 022, 033 no claim record.
- Gap against CQ-F-a5: the page's comparison is unreachable by design. An extra run (extreme / long / high) reaches
  ST-F-026 but it is suppressed by the card budget.
- Fix options: (a) add a third suggested run "extreme, long, high" (instruction-level, needs the owner); (b) budget fix.

### a5p4 — silent (fresh); fine (continuing: ST-F-015, see the fidelity note in 3.2)
- Dead spots: ST-F-015, 027, 028 all cross-page; ST-F-016 no claim record. The comparison map (Silver City) is a
  snapshot picture (PAGES.md 2033).
- Fix: **the Present button on a5p4** (as a3p4, best guess; offline: ST-F-027's card); or the continuing record (a3p4's
  and a5p2's heavy/long/high runs are exactly the present arm ST-F-027 needs — so a5p4 works for a continuing student
  who did those pages).
- **Authoring quirk:** a5p4 and a5p5 carry `rainStrength=[0.0025,0.005,0.0125,0.01]`: on the future pages "heavy"
  (0.0125) is stronger than on the present pages (0.0075) and "extreme" (0.01) is WEAKER than heavy. So "the same storm
  on the future map" (ST-F-027, ST-F-015) is not the same rain, and heavy-vs-extreme comparisons (ST-F-028, 031) run
  backwards on the future map. Copied from Concord's URLs; needs the owner (the module's own authoring).

### a5p5 — fine
- Fires: card ST-F-029 ("enough levees … keep the city dry", misconception) and a point (fresh); triad TR-F-14
  (ST-F-031) and a point (continuing).
- Dead spots: ST-F-028, 031 cross-page (present arm needed: a4p7's levee runs supply it for the continuing student).
- Noise: the no-levee comparison run raises five levee claims, all suppressed.

### open — fine
- The Past/Present/Future buttons let every time-period claim be reached on the page. Fresh: ST-F-042, its revisit,
  then triad TR-F-08 on the future map. One card per map visit (each map switch is a new visit of its view page).

### wildfire a2p3, a2p4, a2p5 — see section 5.

## 7. Combining pages (the owner's added question)

**Constraints (INVENTORY.md section 2):** a URL parameter wins over a preset, and a host must reload the iframe to
change one; `sim.load()` swaps presets in place (the Past/Present/Future buttons call it) but re-applies the URL;
student inputs lock once a run starts and unlock at Restart; time period comes only from the preset.

**Mechanisms and their costs.**

| Mechanism | Exists? | What it gives | Cost |
|---|---|---|---|
| `timePeriodButtons=true` (as the open page, `apps/activity/src/sims/flooding-model/open-page.json`) | yes, built and used on `open` | past/present/future on one page, no reload; runs carry their own `activeTimePeriod`, so time-period claims reveal on one page (offline probe, 3.4) | the URL must not fix `permeabilityValues`/`rainStrength` if each map should use its own; all three buttons show; the open page's view-page machinery (`open-statements=1`) is how the open page splits maps — a curriculum page would either adopt it or keep one rung with mixed periods (the reveal handles mixed periods; reporting by page would mix them) |
| Reload the iframe with a new URL (a "stage" within a page) | the page-change feature reloads on Next page; no in-page stage yet | any parameter change (maxLevees, extremeRain, veryLongStorm, rainStrength, tabs) | a reload (~load time, run lost unless saved); a new rung or a sub-rung so reveal/availableOn stay right |
| Unlock controls mid-page (extreme rain, very long storm, levees) | only by reload (these are URL config) | e.g. a5p4 → a5p5 levees | as above |
| Stages driven by the central question / claims | not built (Q2, F1 later) | the question frames which runs come next | new unit; budget must be per stage |
| Lab companion tab | yes, open page only (K15) | the mechanism (water table, permeability) beside the map | not on curriculum pages; owner words OL4 drafts |
| Carry a run forward | the record already carries runs across pages (localStorage); the saved-runs shelf is per page | cross-page arms (a3p4, a5p4, a5p5) | depends on earlier pages' instructions; silent for a fresh student |

**Per group.**

| Group | What differs (pages.json) | Statements / runs / tours | Verdict |
|---|---|---|---|
| a2p1 + a2p6 | both past, topo, maxLevees 0, no very long storm. a2p6 adds gauge tabs, permeability `[0.001,0.001,0.0008]` vs `[0.001,0.002,0.0008]`, and **`rainStrength` heavy 0.009 vs 0.0075** (a2p6's heavy is stronger; B1-replay keeps the keys apart) | a2p1: rain × duration (005, 006, 008); a2p6: water table (010, 011, 034); shared ST-F-007 | **Keep separate.** One URL cannot serve both without changing "heavy" between the two investigations; combining by an in-page reload is the same thing as Next page. Combining would also halve the budget (one visit). No gain. |
| a4p5 + a4p7 | **identical params** (present, street, maxLevees 10, gauges, permeability) | a4p5: hospital levee, water high (019, 020, 021, 022, 036); a4p7: one bank vs other, water medium (018, 020, 023, 024, 025); shared ST-F-020 | **Combine is possible with no mechanism at all** — one page, one iframe, both investigations as two stages of the same question (CQ-F-a4). Best guess: combine only after the budget is per run or per stage; otherwise the merged page gets ONE card where two pages get two. Statements' `pages` become the union; reporting offers (flood-offers-2026-12-08.md) keyed by page need merging; H2/replay read old records keyed a4p5/a4p7 — keep both ids as aliases. |
| a5p2 + a5p4 + a5p5 | a5p2: present, street, **no view3d (2D)**, extremeRain and very long storm by default (both on). a5p4: future, perm map, maxLevees 0, rainStrength `[..,0.0125,0.01]`. a5p5: as a5p4 but street map and maxLevees 10 | a5p2: rain extremes (026 instruction-cannot, 009, 032, 042); a5p4: present vs future (015, 027, 028); a5p5: levees on future (028–031) | **a5p4 + a5p5: combine** — the only differences are the initial map layer (the student can switch layers in the Maps tab) and maxLevees (10 on a5p5; a5p4's run simply places none). One URL (a5p5's) serves both. **a5p2 + a5p4: combine with time-period buttons** (Present/Future on one page) — this also fixes a5p4's silence (ST-F-027 reachable on the page). Cost: a5p2's 2D view vs 3D, and the rainStrength quirk (the URL's rainStrength would apply to the present map too, changing a5p2's measured outcomes) — needs the owner. Best guess: combine a5p4 + a5p5 now; a5p2 + a5p4 only if the owner accepts one rainStrength. |
| a1p7 (+ a2p1?) | a1p7: permeability `[0.002,0.002,0.0008]`, past, no gauges; a2p1 `[0.001,0.002,0.0008]` | a1p7: where it floods (001–004, 009, 032, 042); a2p1: what makes it bigger | **Keep separate** (a1p7 carries the opening, the video, and a different permeability). a1p7 could absorb a2p1's first run (identical storm), but nothing is gained. |
| a3p4 (+ a2p6 or a4p5?) | a3p4: present, permeability map, gauges, no levees | the past/present comparison | **Do not merge with a neighbour; give it the Past button** (a "self-combination" with the past map). That one change fixes its silence (3.4). |

**Combining fixes a dead spot** in two places: a3p4 (past button) and a5p4 (present button via a5p2 + a5p4). Neither
needs the pages to merge; both need only `timePeriodButtons`. a4p5 + a4p7 and a5p4 + a5p5 are true merges that cost
nothing in the simulation and cost the budget unless it changes.

## 8. Switch inventory

Read from the code at `f6cbc88` (grep of `URLSearchParams(...).get(` and `*_PARAM` constants under
`apps/activity/src`, and `apps/activity/src/defaults.ts`). Profiles: F = flooding-model, W = wildfire-model, L = lab.

| Switch | What it does | Profile | Recommendation | Why |
|---|---|---|---|---|
| `defaults=on\|off` | applies the profile (build default on; Playwright off) | — | testing (keep) | test control |
| `claims=1` | claims machinery (claim map, facts for statements) | F W L | product; fold | prerequisite of situations; never wanted off alone |
| `statements=1` | flood statement card | F L | product; fold | prerequisite |
| `facts=1`, `tiers=1` | flood facts / time-course reads (seen-enough) | F L | product; **retire as switches** (imply from situations=1) | plumbing; `situations=1` refuses without them |
| `situations=1` | the situations table drives cards and points | F L | product (keep on) | the scaffold itself |
| `ask=1` | the card's evidence request and "Why?" | F W L | product | — |
| `revisit=1` | bring a claim back beside a later run | F W L | product | — |
| `flood-ladder=1` | wordless ladder after R-display / R-slider | F L | product | — |
| `triads=1` | family disputes (triad rule) | F W | product | — |
| `family=1` (or a list) | the sibling family | F W L | product | — |
| `glosses=1` | word glosses | F W | product | — |
| `resources=1` | resource tray offers (R-resource) | F W | product | — |
| `starters=1` | sentence starters in the words box (W-ST-* DRAFT words) | F W L | product once the words are approved | words are drafts (OD3) |
| `open=1` | the open flood page | F | product | — |
| `open-statements=1` | open page view pages per map | F | product | — |
| `nextpage=1` | Next page control on flood | F | product | words unreviewed (OD10) |
| `attach=1` | attach control on the words box | F | product | — |
| `drafts=1` | shows DRAFT wording rows (marked [draft]) and the Lab's proposed members | F W L | **testing**: on for internal testing only; must be off (or rows approved) before students | it puts unapproved words in front of the student |
| `engine=causal` | wildfire's causal engine (its policy poses statements) | W | product | — |
| `question=1` | the central question band (CQ1) | none | **product: move into F's profile** | the five questions are APPROVED; merged at 251868b |
| `dispute=1` | lower-right testing button that poses a triad (G9) | none | testing (keep off) | owner's testing control |
| `signs=1` | flood sibling-sign posing of a card (FS1, D7 second half) | none | **retire candidate** | superseded by `triads=1` (FT2); `signPoseable` is otherwise never true |
| `certainty=1` | certainty question on the card (C10) | none | retire or fold into the notebook (Q2) | unreviewed strings; no profile; superseded by the claim-attaching design |
| `opening=modal\|beside` | pre-simulation opening (a1p7, wf a2p3) | none | product candidate after CX0/F1 | context slides are drafts (CX0) |
| `tour=1` (and `tour=model-tab`) | page tours / companion model-tab tour | none | product candidate after F1 | framing pass pending |
| `affordance=` | affordance tour | none | product candidate after F1 | — |
| `companion=` | Lab companion tab choice | none | product candidate | W-CO-* words drafts (OL4) |
| `pictures=1` | module pictures on resource cards | none | testing only, keep off | licences not established (R2) |
| `nextbutton=0` | hides the student's Next button (wildfire, M5) | none | testing | — |
| `inspect=1` | inspector | none | testing | — |
| `model=recorded:<file>` / model proposer | recorded or model proposer | none | testing | — |
| `script=<name>` | scripted demo | none | testing | — |
| `sim=`, `page=` | routing | — | not a switch | — |

Counts: 31 parameters read; 19 in a profile (18 flood, 10 wildfire, 11 Lab, overlapping); product-keep 19 (incl.
`question` to add); testing 8 (`defaults`, `drafts`, `dispute`, `pictures`, `nextbutton`, `inspect`, `model`, `script`);
retire candidates 4 (`signs`, `certainty`, and `facts`/`tiers` as separate switches); routing 2. Not found in the code
at this commit although the 07:21 inventory listed it: `levees` (stale inventory).

**Drafts awaiting the owner that block moving a switch into a profile (or keeping it there for students):**
- `docs/pedagogy/review/activity-context-flood-2026-12-08.md` (CX0, PROPOSED) — blocks `opening=` with context slides.
- Starter words W-ST-* (OD3, draft) — `starters=1` shows them as [draft].
- Companion words W-CO-* (OL4, draft) — `companion=`.
- PAGE_CHANGE_WORDS (OD10, "existing, unreviewed") — `nextpage=1`.
- STATEMENT_CARD_WORDS_UNREVIEWED (second-run picker, certainty strings) — shown whenever a picker shows; `certainty=1`.
- Lab members PROPOSED (situations rows R-lab-card/R-lab-tour, Lab triads TR-F-L1/L2, ladder; plan 016 L8, G2a) —
  shown only with `drafts=1`.
- `docs/pedagogy/store/authored/reveal-flood.json` `reviewed_by_owner: false` (the reveal conditions themselves; D13
  approved the seen-enough conditions only).
- Wildfire triad proposals PROP-W-* not entered in any table.
- The fix proposals of this report (time-period buttons on a3p4/a5p4, budget change, page merges) — all the owner's.

## 9. Prioritised fixes

1. **Budget per run (or per stage), not per page visit** — D4 is the owner's decision; this is the single change that
   turns "thin" pages into "fine" (3.4). Best guess: 1 card per completed run with a page cap of 3, points free.
   Bail-out: changes an approved decision (D4) → the owner.
2. **a3p4: Past/Present buttons** (`timePeriodButtons=true`, page URL without `permeabilityValues`) — fixes the only
   page that is silent for every student. Best guess over "carry a run forward" because it works for a fresh student.
3. **a5p4: the Present button** (same mechanism; or merge a5p2+a5p4) — fixes a5p4's fresh silence.
4. **Priority: a page's own comparison claim before a generic within-run claim** (ST-F-042, ST-F-001 eat the one card on
   a2p1, a5p2, a4p7). Cheap alternative: drop ST-F-042 from a2p1's and a5p2's statements.
5. **Put `question=1` in flood's profile** and **move `facts`/`tiers`/`statements`/`claims` under `situations`**
   (weeding); retire `signs`, decide `certainty`.
6. Merge a4p5 + a4p7 and a5p4 + a5p5 (only after fix 1).
7. Claim records for the map-readable "about" statements of a3p4 (ST-F-033 Route 8, ST-F-017) so a3p4 has a
   present-only claim.
8. Check ST-F-015's cross-page `same` holds (fidelity, 3.2) and the future pages' `rainStrength` quirk (6, a5p4).
9. a2p1's hint asks for a "very long" storm the page hides; a4p7 route triad dropped at page entry.

## 10. What could not be played, and why

- Flood a1p7, a2p6, a4p5, a4p7, a5p2 and a5p5 (fresh) and the nine-page continuing play were not run in the browser: time and machine load. They are covered offline only.
- Levee runs (a4p5, a4p7, a5p5) were not driven in the browser: they need levee placement on the map. Offline only.
- The open page was not played in the browser. Offline only.
- Wildfire runs are synthetic (posted through the bridge). The spark positions are the fixture's x/y with tpi set per the page's intent, and the burn acres were written by the spec.
- Answering cards in the browser did not complete, so revisits are offline only.
- The a2p1 browser play had a page reload mid-test, a dev-server artifact (section 5).
