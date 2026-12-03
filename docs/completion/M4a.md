# M4a: slice 1 end to end (plan 005, unit V5)

Plan: `docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md`, unit V5 (Wave 4), as corrected by the
start-of-work assessment (A9: an item's page is the page its run happened on; B2: the statement card is
unchanged and was not touched; B5: the save window closes at the next run or a page change; B7: only with
`engine=causal`). Goal statement: `docs/GOAL-SAVED-RUNS-V0-V9.md` (V5: `m4a.spec.ts` passes; full gate B;
no patch beyond 0003, or 0006). Worktree `~/.hazbot-worktrees/saved-runs`, branch `saved-runs`, on
`6631669`. Spec written by Opus 5.5 for the orchestrator, who commits and runs the final gates. The spec-writing unit
changed no git state, used no network, no model API, no new dependency and no money. Files written:
`apps/activity/e2e/m4a.spec.ts` and this note. No product code, fixture, other spec or `tools/e2e/` file
was changed.

**What M4a is.** Milestone M4a is slice 1 of plan 005 proved in one browser session: on the wildfire pages
with `engine=causal`, a student saves a finished run and a paused moment, finds them as cards with pictures
after a reload and on the next page, attaches them to their idea as "supports it" and "goes against it",
and a researcher sees all of it in the inspector, live and from an exported file loaded in another browser
profile. Nothing on the page saves or attaches on its own, and attaching changes no thinking version.

## How the spec runs

One test, `engine=causal&inspect=1`, at 1440 x 900 (the viewport `inspector.spec.ts` uses for the docked
inspector). The inspector is collapsed to its strip while the student works and expanded only to read it.
Sparks are placed, and Start, Pause, Restart pressed, as a student would (the helpers of
`saved-runs.spec.ts`, copied, as `attach.spec.ts` copies them; a spec file cannot be imported without
registering its tests). Any statement or engine question the engine raises is answered by the same
`clearCard` helper as `saved-runs.spec.ts` (Wonder, with a prediction; the find-out option), without
asserting which one appears; which ones were posed is printed in the `M4A-NOTES` line.

Order in the test: scenario 1 up to the reload; scenario 4 (on A2P3, where a completed run exists to be
counted); scenario 1's page change and direct load; scenario 2 on A2P4; scenario 3; the "throughout"
checks. Scenario 5 is the fixture's network guard over the whole test plus the same guard installed on the
fresh context.

## Scenario by scenario, with the assertion that proves it

### 1. Run, save the run, Restart, run, pause, save the moment; reload; the second page

- Run 1 on A2P3 runs to its end (`SimulationEnded`, reason `ByItself`); the end picture is held
  (`savedRuns.status().held` has `picture: true`); "Save this run" is pressed. Exactly one new `saved`
  entry, item `run:<session>:<start seq>`, `itemKind: "run"`, `pausedSeq: null`, `page: "a2p3"`,
  `reproducible: false`, `assistance: "unaided"`, `supportSeq: null`; card `data-status="finished"`.
- Restart; run 2 started; paused once at least 60 cells burn; the moment's picture is held; "Save this
  moment" is pressed: exactly one new `saved` entry, item `moment:<session>:<start>:<pause>`, page
  `a2p3`; card `data-status="moment"`. Restart closes run 2 in the record (an `abandoned` entry for it), so
  the page control is not refused for an open run.
- Before the reload: the shelf is `[moment, run 1]` (newest first); each card's picture is a JPEG data URL,
  480 px wide, at least 1% of pixels differing from the first (V0's blank rule), at most 60 KB.
- **Reload** (`page.reload()`): two cards, same order, each picture byte-identical (same data URL) to the one
  before the reload and passing the same checks; statuses `finished` and `moment`; each `data-page="a2p3"`
  and label "Activity 2, page 3".
- **The second wildfire page, both ways.** First the "Next page" control, pressed once (after any waiting
  statement is answered): `pageChange.status()` gives `page: "a2p4", changes: 1`, the URL's `page` is
  `a2p4`; both cards present, pictures identical to before, each still `data-page="a2p3"` / "Activity 2,
  page 3". Then, separately, a direct load of `/?page=a2p4&engine=causal&inspect=1` in the same profile:
  the same assertions. **Why both:** the button is how a student reaches the page; it keeps the same
  document and reloads only the iframe, so the shelf could survive in memory. A direct load is a fresh
  document that must rebuild the shelf from the record (localStorage) and the pictures from IndexedDB alone.
  Each proves something the other does not.

### 2. Attach one as "supports it", the other as "goes against it"; the inspector shows both

- On A2P4 the idea is written in the think box and saved ("That's what I think"; status "Saved."); its
  `thinking` entry has `rung: "a2p4"`.
- "Attach saved runs": the picker lists exactly `[moment, run 1]`; run 1 checked with "supports it", the
  moment with "goes against it" (each select's chosen option text asserted); Attach. Exactly two
  `attachment` entries appended after the press, in the picker's order: `["attach", moment, "against",
  <idea seq>, "unaided", null]`, `["attach", run 1, "supports", <idea seq>, "unaided", null]`.
- **The thinking-version count is unchanged:** the `think` versions' seqs after the attaching equal those
  before; the count of all `thinking` entries is equal; no `support` and no `thinking` entry has a seq after
  the press. `__hazbot.thinking.attachments()` lists the same two.
- **The inspector** (expanded; Runs tab; its saved section at the foot): items `[run 1, moment]` (order of
  saving), each row's cells exactly `run|moment`, `a2p3`, `#<saved seq>`, "on the shelf", "not reproducible:
  saved before replay existed", "attached"; one wording, `data-current="true"`, heading "Wording vN #seq (the
  current idea)"; its attachments `[moment against, run 1 supports]` by `data-item`/`data-stance`; each
  attachment's text contains "page a2p3 (another page)" (the items were saved on A2P3, the idea written on
  A2P4); the moment's bearing is `absent` (its run was cut short); the current-idea line is exactly "The
  current idea (#S, wording of #S): an item attached as supporting it: yes; an item attached as against it:
  yes."

### 3. Export; a fresh profile loads the file; the loaded view equals the live one

- "Export JSONL" in the live inspector; the download is saved to the test's output directory as
  `m4a-export.jsonl`. Its entry lines number exactly the inspector's `exported` count. Its `saved`,
  `unsaved` and `attachment` entries deep-equal the live record's (up to the file's last seq). Its content
  lines name exactly the two items; every piece each `saved` entry lists in `pieces` is present; each item's
  `picture` value equals the card picture shown live.
- A **fresh browser context** (`browser.newContext`, new profile: no localStorage or IndexedDB carried over;
  the network guard of `tools/e2e/network-guard.ts` installed on it) opens `/?page=a2p3&engine=causal&inspect=1`:
  IndexedDB holds no piece, the shelf says "Nothing saved yet.", its record has no `saved`, `attachment` or
  `thinking` entry and not the first profile's session id.
- The file is loaded through the inspector's Load input: the banner reads "(<n> entries, <m> content
  pieces)"; `__hazbot.inspector()` gives `mode: "loaded"`, `entries: n`, `loadedContent: m`.
- **The loaded view's saved section deep-equals the live one** (`toEqual` on the whole structure read from
  the DOM: the no-items line, every item row's id, on-shelf flag and cells, the current-idea line, every
  wording's seq, current flag, heading and text, every attachment's id, stance, bearing flag and text).
- Nothing is restored into the fresh profile's live page: still no card, "Nothing saved yet.", no
  `saved`/`unsaved`/`attachment` entry in its live record, no piece in its IndexedDB.

### 4. Opening and closing a card leaves the inspector's run count unchanged

On A2P3 after the reload, the inspector's Runs tab lists exactly 1 run (`inspector-run`: run 1; run 2 was
cut short). Each card's `<details>` is opened (its `open` property `true`) and closed (`false`), 1.5 s
after each; the count stays 1 after each card. No `saved`, `unsaved`, `attachment`, `abandoned`,
`SimulationStarted` or `SimulationEnded` entry is appended meanwhile.

### 5. No request leaves localhost and Google Fonts

The fixture's guard (`tools/e2e/fixtures.ts`, automatic) covers the test's own context for the whole test,
and fails the test on any violation. The fresh context of scenario 3 is not covered by it (the fixture
routes the test's `context` only), so the spec installs the same `installNetworkGuard` on it and asserts
its violations are `[]`.

### Throughout

- No `action-dispatched` entry of tier `operate` (by `ACTION_SPECS[type].tier`) in either profile's record.
  The spec dispatches no action at all.
- **Every `saved` and `attachment` entry follows a student press in the spec:** each press records the last
  seq before it and takes exactly the entries it appended; at the end the record's `saved` entries deep-equal
  the two the save presses made, and its `attachment` entries the two the Attach press made. No `unsaved`
  entry exists.
- Attaching wrote no `support` and no thinking version (scenario 2).
- No page error in either profile.

## What the plan asks for that is not built

- **Cards and pictures in the inspector's loaded view.** The plan's V5 scenario 3 says the loaded view
  "lists the same items, cards, attachments and saved facts". V4 built no card or picture in the inspector
  (V4's "Not verified": "Pictures and cards are not shown in the inspector's saved section"); `mount.ts`
  holds a loaded file's content lines in memory and reports only their count (banner and
  `inspector().loadedContent`). **Not shown:** any saved item's card (title, kind, setup, burned acres,
  graph) or picture in the inspector, live or loaded. **What the spec asserts instead:** the content-line
  count in the loaded view equals the file's; the file carries every piece each `saved` entry names; each
  picture in the file equals the card picture the student saw. This is flagged, not resolved: showing
  cards in the inspector would be new work (V4's `views.ts`/`mount.ts`), outside V5's file list.
- **The plan's "inspector's run count"** is read as the number of runs the inspector's Runs tab lists
  (`inspector-run` cards: the completed runs of the page showing). The debug handle `__hazbot.inspector()`
  has no run count.

## "Not verified" items from V1 to V4

Now exercised end to end by this spec:
- V1: the IndexedDB store writing and reading pieces (V2 did this first; here again, and its `list()` through
  the inspector's export with real pieces: V1 and V4's runs exported none).
- V1: export with content lines, then Load of such a file in the browser (V1 tested it in Vitest only;
  `inspector.spec.ts` loads a file with no content lines).
- V4: "No end-to-end test exercises the new section": the saved section is read live and from a loaded file.
- V4: an item saved on one page and attached on another, end to end ("(another page)").
- V3: attaching on a page other than the items' page; attaching with a statement possibly posed meanwhile
  (handled, not forced).
- V2: the shelf after a direct load of another page (V2 checked the page change only).

Still not exercised here:
- V1/V2: a held stream event (`pending` pairing) live; `record-not-persisted`; two tabs on one profile.
- V2: the capture after the simulation's own Reload; other viewports than 1440 x 900 here (1280 x 800 in V2);
  keyboard and screen-reader use; Hazbot away from home over the panel.
- V3: "leave them", old-citation removal, an item removed from the shelf, end to end; the ask (V3's spec
  covers "keep").
- V4: records with several sessions in one file (this export has one session: a reload and a direct load
  keep the session; "Start over" was not used); spark-position and wind wordings; bearing on a framed idea
  (the idea here is free text, so run 1's bearing is "no bearing: the idea has no frame…").
- Cards and pictures in the inspector (not built, above).

## Commands and literal results

All from the worktree on 2026-12-02.

- `cd apps/activity && npx tsc --noEmit`: exit 0, no output (after the spec was written; a first try failed
  on the spec's own types for the DOM read-out and was fixed before any run).
- E2E: see "E2E runs".
- `git status --short`: see below.

## E2E runs

Each run: from `apps/activity`, `HAZBOT_PORT=5331 npx playwright test e2e/m4a.spec.ts --workers=1`, started by a
script in a uniquely named directory of mine in the session scratchpad that waited until
`pgrep -f "node .*bin/playwrigh[t] test"` was empty, nothing listened on 5331 and the 1-minute load was at
most 15.

- **Run 1** (started 23:24:55; `uptime` at start: `load averages: 7.92 8.64 10.97`): `✓ 1 e2e/m4a.spec.ts:354:1 ›
  M4a: save a run and a moment, reload, change page, attach with stances, inspect, export and load in a fresh
  profile (13.8m)`, **`1 passed (13.9m)`**, exit 0 (ended 23:38:53). The only run; it passed the first time.

What that run's `M4A-NOTES` line recorded (not asserted beyond what is said above):
- Session `830d1e52-…`: run 1 started at #16, ended #20, saved at #24; run 2 started #30, paused #33, the
  moment saved at #36; the idea (think v1) at #51 on A2P4; attachments #52 (moment, against) and #53 (run 1,
  supports). The entries after the Attach press up to the check: `52 attachment`, `53 attachment` only.
- The engine posed one statement, `ST-W-003` at #45 on A2P3 (after the reload, before Next page); `clearCard`
  answered it. No engine question appeared.
- Pictures: 480 x 324, differing fraction 0.6182 for both; moment 9,558 bytes, run 10,456 bytes; the same data
  on A2P3, after the reload, after Next page and after the direct load. (The two pictures are different data;
  their differing fraction is equal to four places, plausible for two views of the same terrain, not looked
  into further.)
- The export: 53 entry lines; content lines: the moment's `picture`, run 1's `picture` and `state` (3 pieces).
- The loaded view's attachment lines (identical to the live ones): "against moment:… (moment), by #52; page
  a2p3 (another page); none; no bearing: the run was cut short (SimulationRestarted)" and "supports run:…
  (run), by #53; page a2p3 (another page); run 1 on a2p3 (#16–#20); no bearing: the idea has no frame, so it
  names no variable". Wording: page a2p4, frame "free text (no frame)".
- The inspector's Runs tab on A2P3: 1 run, before and after opening and closing each card.

## Uncertain or worth the orchestrator's eye

- Scenario 4 counts the runs the Runs tab lists for the page showing (1). It would not show a change on another
  page, but the spec also asserts that no run, save or attachment entry was appended while the cards were
  opened and closed.
- Run 1's bearing is "no bearing" because the idea is free text; a framed idea's bearing was not exercised end
  to end (V4 unit-tests it).
- The fresh-context network guard is the same `installNetworkGuard` the fixture uses, imported from
  `tools/e2e/network-guard.ts` (not changed).
- One pass only, Chromium (SwiftShader) at 1440 x 900.

## `git status --short`

```
?? apps/activity/e2e/m4a.spec.ts
?? docs/completion/M4a.md
```

## Final gates (the orchestrator)

Taken by the orchestrator on commit `a799031` (branch `saved-runs`), 2026-12-03. E2E runs were in
`~/.hazbot-worktrees/statements-e2e` detached at that commit, port 5302, one worker, one Playwright run
at a time, each started with the 1-minute load at or below 15.

| Check | Result |
|---|---|
| `m4a.spec.ts` | exit 0, `1 passed (11.4m)`, load at start 14.69 |
| `saved-runs.spec.ts` | exit 0, `2 passed (12.8m)`, load 14.90 |
| `attach.spec.ts` | exit 0, `1 passed (3.5m)`, load 9.46 |
| Gate A: `tsc --noEmit` in contracts, sim-host, activity | exit 0 each |
| Gate A: vitest | contracts 46 passed; sim-host 122 passed; activity 1634 passed, 2 skipped |
| Gate A: `npm run test:scripts` | 47 passed, 0 failed |
| Gate A: `check-no-notify`, `pedagogy-check` | exit 0; `11 check(s) passed, 0 skipped` |
| Gate C: `HAZBOT_WRITE_FIXTURES=1` vitest, then `git diff --exit-code -- fixtures/wildfire-model` | 1634 passed, 2 skipped; exit 0 |
| Patch series | `patches/wildfire-model/` holds 0001, 0002, 0003 only (V0 did not need 0006) |

Gate B, each spec once, all exit 0:

| Spec | Result | Load at start |
|---|---|---|
| sim-boots | 1 passed (2.5m) | 10.14 |
| upstream-contract | 1 passed (2.0m) | 7.49 |
| geometry | 1 passed (3.7m) | 10.81 |
| view | 1 passed (1.7m) | 10.35 |
| highlight-burn | 1 passed (3.9m) | 8.13 |
| hazbot-on-surface | 1 passed (1.6m) | 14.75 |
| graph | 1 passed (4.8m) | 10.45 |
| graph-probe | 1 passed (3.8m) | 13.56 |
| thinking | 2 passed (4.7m) | 9.35 |
| engine-smoke | 1 passed (2.4m) | 5.89 |
| inspector | 4 passed, 1 skipped (7.9m) | 6.41 |
| m2 | 2 passed (15.3m) | 5.42 |

Also run once, outside gate B, all exit 0: statement 1 passed; statement-family 1 passed;
inspector-ideas 1 passed; page-change 3 passed; wordless-tour 2 passed.

Not verified here: each spec was run once, not three times; highlight-burn ended with the load at 16.50
(it started at 8.13). The `reporting` package does not exist on this branch.
