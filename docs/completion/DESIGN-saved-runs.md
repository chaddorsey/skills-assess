# Design pass: the saved-runs panel (V2) and the attach controls (V3)

The owner's ruling (2026-12-02, recorded in `docs/completion/V3.md`, "The owner's rulings"): "do a design pass
for UI and styling" of the saved-runs panel and the attach controls, and of the placeholder "A point in a run
(soon)": "fix that too". Worktree `~/.hazbot-worktrees/saved-runs`, branch `saved-runs`, on `4d290d3`. Done by
Opus 5.5 for the orchestrator, who commits. This pass changed no git state. It used no network, no model API, no
new dependency and no money.

The pass is presentation only. It changes CSS in `apps/activity/index.html`, plus classes and a little DOM order
in `apps/activity/src/features/saved-runs.ts` and `apps/activity/src/features/thinking.ts`. It also changes one
placeholder string and the one spec line that pins it. It does NOT change any of these:

- what is recorded, or when a save is offered;
- what attaching does, or any rule;
- any test id, role or accessible name;
- any owner-reviewed string;
- the surface grid, or anything under `engine/`, `packages/stage`, `packages/sim-host`, fixtures or schemas.

## Decisions and why

**The panel stays where V2 put it.** It is 120 x 208 px at 1280 x 800, in the strip to the right of Hazbot's home.
Every other place breaks a geometry assertion or moves other things:

- A wider left column narrows the simulation in every spec.
- A taller panel shortens the thinking region.
- An overlay over the thinking region or over Hazbot's home is ruled out for two reasons:
  - `saved-runs.spec.ts` must not see the panel meet those areas.
  - An overlay would also cover controls that specs and students click.

So the design works inside that box, and the better layout is described at the end for the owner.

**(A) The shelf.** Rejected options, and why:

- **A horizontal strip**: the panel is 120 px wide, so a horizontal strip shows less than one card at a time.
- **An overlay or popover for an opened card**: it would have to sit over the thinking box or over Hazbot's home,
  both rejected above.
- **Hiding the other cards while one is open**: the student would lose their place in a long list. Tried on paper,
  not built.

What was chosen:

- **A fixed head, a scrolling list.** The panel is a flex column:
  - The heading "Saved runs", the save control and the status line stay at the top.
  - Only the list of cards scrolls (`.saved-runs-shelf`, `overflow-y: auto`).
  - Before, the whole panel scrolled, so with several cards "Save this run" could be scrolled out of sight just
    when a run ended.
- **The save control is the panel's primary action.** It is a full-width pill filled in the page's ink colour
  (`#2f2a24`, white text): the same pill shape as "Next page" and "That's what I think", made solid. The page has no
  accent colour of its own; blue is used only for focus rings.
  - When nothing can be saved, the control is hidden, exactly as V2 does. "Recedes" therefore means "is not there":
    V2's rule (the buttons `hidden` when not offered) and the specs' `toBeHidden` are kept.
  - While a save is in progress, the buttons are disabled and quiet: white, grey text, faint border. This is the
    statement card's disabled look.
- **The empty state** "Nothing saved yet." sits in a dashed, rounded outline. This is the page's existing "not yet"
  language (the dashed placeholders and the dashed frame).
- **The status lines** "Saving…", "Saved." and the two failure sentences are styled as the page styles status lines
  elsewhere: 11 px, `#5a5147`, no colour for success or failure. The statement card's rule is that no colour marks
  an answer.
- **Cards.** Each card is a small white card with the page's 1 px frame edge:
  - On top, a thumbnail across the full width (about 104 x 50 px). Before, it was 40 x 27 px.
  - The thumbnail is cropped to the terrain with `object-view-box: inset(17% 7% 11% 7%)`. The capture's sky and
    margins are left out, so the burn scars can be told apart.
  - Below the thumbnail, a three-line label: the title in bold, then the kind, then the page, both muted.
  - The disclosure mark is a small chevron in a white disc on the picture's corner. It points down when the card is
    closed and up when it is open. The native `<details>` marker was already hidden in V2.
  - At 1280 x 800 the list shows about 1.7 closed cards. Before, it was about 1.5.
- **An opened card** stays a `<details>` (see "Locators kept"):
  - Its own thumbnail grows to the picture's full cropped shape, so the body no longer holds a second copy of the
    picture.
  - The body now runs: outcome ("Burned N acres…", semibold), graph (40 px tall), set-up (muted), then
    "Remove from shelf". Before, it ran picture, set-up, outcome, graph.
  - On opening, the list scrolls so the card's top is at the list's top. This is instant, with no animation.
  - The set-up and "Remove from shelf" still need a scroll inside the list. That is the price of a 208 px box, and
    the reason for the better layout at the end.
- **"Remove from shelf"** is an underlined, muted text button, the statement card's quiet "Close" style: present,
  not prominent.
- **The graph's zone lines** now differ by dash pattern as well as colour (zone 2 dashed, zone 3 dotted), so zones
  are not told apart by colour alone.
- **Counts of cards:**
  - 0 cards: the dashed empty state.
  - 1 card: one card.
  - 4 cards: 1.7 cards show, and the partly cut card signals that the list scrolls.
  - 10 cards: the same, scrolled with a thin scrollbar; `overscroll-behavior: contain` stops the scroll passing to
    the page.

**(B) The attach controls**, inside the think box, in the box's own tokens:

- **The group.** A hairline rule above separates it from "because…". Its heading is styled like the box's other
  labels (600, 13 px). "None attached yet." is muted.
- **Attached items** are small white cards, like the answered statement card.
  - Line 1: the item's full name. It wraps and is never truncated, so the full name is always on screen.
  - Line 2: a stance mark, a compact stance select, and a quiet "Detach" at the right.
  - The stance mark is "+" in a filled ink disc for "supports it", and "−" in an open ink ring for "goes against
    it". It is shape and fill, not colour: both are ink. The words stay in the select.
  - The mark is CSS generated content with empty alternative text (`content: "+" / ""`), so it adds nothing to
    what a screen reader reads.
  - No colour marks a stance, in line with the statement card's rule.
- **"Attach saved runs"** is the box's secondary pill: white, bordered, like "That's what I think" at 13 px. When
  disabled it is shown at 55% opacity, as "Next page" is when disabled. The hint line below it is muted.
- **The picker** is a bounded white panel below its button.
  - Each row: a native checkbox (ink accent), the item's name as its label, and the stance select under the name.
  - Thin rules separate the rows.
  - "Attach" is the primary (ink-filled pill; when disabled, white with grey text). "Cancel" is the secondary
    (white, bordered pill).
  - No thumbnails: see "Not done".
- **The ask** ("You changed your idea. Do the attached runs still go with it?") is a bounded amber box. It uses the
  same background, ring and radius as the statement card when it poses a statement: the page's established "the
  page asks you" look. The question is semibold. The two answers are the statement card's left-aligned 8 px-radius
  buttons, stacked at full width, since "Leave them with the earlier idea" is long.
- **The history line** ("attached: …") is muted and 12 px.
- **"Chosen earlier: Run N"** uses the same white row as an attached item, on one line, with the same quiet
  "Remove".

**Hidden elements.** One general rule, `.surface-thinking [hidden] { display: none; }`, keeps `hidden` working on
elements that now have their own `display` (the ask, the picker, the lists).

**(C) The placeholders.** `thinking.spec.ts` also pins their number: line 60 asserts `toHaveCount(3)`. The leave
given covers only the text assertion (line 62), so removing one placeholder was not open to me. Within that limit:

| Before | After | Why |
|---|---|---|
| A point in a run (soon) | **A point in a finished run (soon)** | A saved moment is a point in a run, and can be attached now. Moments come only from a pause, so a point in a run the student did not pause at (in a finished run) still cannot be attached. That is the part of the reserved `runPoint` kind (`packages/contracts/src/engine.ts`, `EVIDENCE_REF_KINDS`) still to come |
| A graph (soon) | unchanged | Still true: a card's graph comes only as part of a saved item; a graph cannot be attached on its own |
| A snapshot (soon) | unchanged | Not plainly stale. A saved item carries a picture, but a picture cannot be attached on its own, and "snapshot" in this project's curriculum also means a picture supplied by the page (`docs/sims/flooding-model/CURRICULUM.md`). Flagged for the owner |

**For the owner:** the cleaner fix is to REMOVE the first placeholder, leaving "A graph (soon)" and "A snapshot
(soon)". That needs two lines of `thinking.spec.ts` changed:

- line 60: `toHaveCount(3)` becomes `toHaveCount(2)`;
- line 62: `toHaveText("A graph (soon)")`.

It was not done because the leave covered line 62 only. "A point in a finished run (soon)" still promises a future
feature, which is a product decision.

## Every string changed or removed

- Changed: "A point in a run (soon)" → "A point in a finished run (soon)" (`thinking.ts`, the placeholders).
- No other student-facing string changed. No accessible name changed.

## The changed spec line

`apps/activity/e2e/thinking.spec.ts`, line 62 (nothing else in any spec changed):

```
-  await expect(placeholders.nth(0)).toHaveText("A point in a run (soon)");
+  await expect(placeholders.nth(0)).toHaveText("A point in a finished run (soon)");
```

## Every DOM and class change

`apps/activity/src/features/saved-runs.ts` (`cardOf`):
- Removed the body's second `<img class="saved-card-picture">` (no test id; no test or spec used it). The
  thumbnail, `data-testid="saved-card-picture"`, is unchanged and is what every spec reads.
- Body order: `saved-card-burned`, the graph, `saved-card-setup`, "Remove from shelf". Before: picture, setup,
  burned, graph, remove. Test ids are unchanged.
- "Remove from shelf": its class went from `saved-runs-remove` to `saved-card-remove`; its test id is unchanged.
- A `toggle` listener on each card's `<details>`: when it opens, `list.scrollTop = li.offsetTop`. It records
  nothing.

`apps/activity/src/features/thinking.ts`: classes only, plus the placeholder string:
- `thinking-attach-open` on "Attach saved runs";
- `thinking-picker-empty`;
- the picker's list class changed from `thinking-attached-list` to `thinking-picker-list`;
- `thinking-primary` on "Attach", `thinking-secondary` on "Cancel";
- `thinking-picker-actions` on the picker's button row;
- `thinking-picker-item` and `thinking-picker-name` on picker rows and labels;
- `thinking-attached-item` on attached rows;
- `thinking-stance` on both kinds of stance select;
- `thinking-quiet` on "Detach" and the citation's "Remove";
- `thinking-citation-list` added on the citations list;
- `thinking-attached-item thinking-citation` on a citation row, and `thinking-attached-title` on its text;
- `thinking-ask-question`, and `thinking-ask-button` on the two ask buttons;
- `thinking-history-attached` (a class beside the existing test id).

No element was added or removed in `thinking.ts`. The Tab order and the region's count of enabled controls are
unchanged.

`apps/activity/index.html`:
- The V2 block (`.saved-runs …`, `.saved-card …`) is rewritten.
- A new V3 block (`.thinking-attached …`, `.thinking-picker …`, `.thinking-ask …`, `.thinking-quiet`,
  `.thinking-primary`, `.thinking-secondary`, `.thinking-stance`, `.thinking-history-attached`,
  `.surface-thinking [hidden]`) sits before the "Next page" block.
- No other rule changed.

**Locators kept.** The card is still `li[data-testid=saved-card] > details > summary`. Specs click `summary` and read
`details.open` (`m4a.spec.ts` lines 430–435), so the `<details>` was kept.

## Screenshots (`docs/completion/DESIGN-shots/`)

They are JPEGs from `apps/activity/e2e/design-shots.skip.ts`, driving the real page on A2P3 with `engine=causal`,
Chromium (SwiftShader). Names end in the viewport width (`-1280`, `-1440`, `-1024`). `-panel` files are close-ups of
the panel and Hazbot's home. Files with no suffix are the thinking region only. I looked at each final one.

How the states were made:

- Cards 1 and 2 are a real run's moment and the run itself, saved while paused.
- Cards 3 to 10 are SEEDED: copies of that run's start entry, with drought levels varied and an end whose acres are
  scaled, written to localStorage with the real pictures copied in IndexedDB, then a reload. Their pictures repeat
  the real two.
- "Saving…" was held on screen by delaying the IndexedDB transaction's `oncomplete` by 4 s.
- The failure used `saved-runs.spec.ts`'s abort injection.

| File | Shows |
|---|---|
| `before-card-open-1280.jpg`, `before-four-cards-1280.jpg` | Before (V2's shots): the 40 px thumbnails, the opened card clipped after the first setup line, 1.5 cards visible |
| `before-attached-two.jpg` | Before (V3's shot): browser-default bulleted list, selects and buttons |
| `01-empty-{1280,1440,1024}.jpg`, `01-empty-panel.jpg` | Empty shelf: heading and dashed "Nothing saved yet."; no save control (none offered) |
| `02-box-no-idea.jpg` | The attach group with no idea saved: "Attach saved runs" dimmed, the hint below |
| `03-offered-running-panel.jpg` | Running: "Save this run" as the primary |
| `04-offered-paused-{1280,1440,1024}.jpg`, `-panel` | Paused: both save buttons, one line each |
| `05-saving-disabled-panel.jpg` | Saving: buttons disabled (white, grey), "Saving…" |
| `06-one-card-1280.jpg`, `-panel` | One card, "Saved." |
| `07-save-failed-1280.jpg`, `-panel` | The failure sentence under "Save this run" (still offered) |
| `08-two-cards-panel.jpg` | Two cards |
| `09-card-open-{1280,1440,1024}.jpg`, `-panel`, `-scrolled-panel` | A card opened: large picture, title, kind, page, outcome; scrolled: setup and "Remove from shelf" |
| `10-four-cards-{1280,1440,1024}.jpg`, `-panel` | Four cards |
| `11-picker-three.jpg`, `-{1280,1440,1024}` | One item attached; the picker open with three, two checked, one stance chosen; "Attach" disabled until the second has one |
| `12-attached-two.jpg`, `-{1280,1440,1024}` | Two attached items, "+" supports and "−" goes against, quiet Detach |
| `13-ask.jpg` | The ask, amber box, two stacked answers |
| `14-history.jpg` | The history after "Leave them": the muted "attached: …" line |
| `15-ten-cards-{1280,1440,1024}.jpg`, `-panel`, `-scrolled-panel` | Ten cards, top and scrolled to the end |
| `16-moment-open-panel.jpg` | The longest title ("Moment in run started …") opened |
| `17-chosen-earlier.jpg` | "Chosen earlier: Run 1" with Remove (a seeded version citing run 1) |
| `18-focus-card-panel.jpg` | Keyboard focus ring on a card |

**Honestly, still awkward:**

- In 208 px, an opened card shows its picture, label and outcome. The graph, set-up and "Remove from shelf" need a
  scroll inside the list.
- Only about 1.7 closed cards are visible at a time.
- In the seeded 4- and 10-card shots, cards 3 to 10 reuse two pictures, so they look alike. Real runs differ.
- Where Hazbot stands, its stage canvas (z-index 20) still draws over the panel. This was not changed.
- Seen in passing, not part of this pass: the "Next page" status line ("You can go to the next page when the run is
  over.") renders in the browser's default serif font. `.page-change-why` sets no font family. This is a one-line
  fix in `index.html` for whoever owns plan 009.

## With a freer hand (for the owner to choose)

**Give the shelf the full width of our column, below Hazbot.** The details:

- Make Hazbot's home and the shelf share the bottom band differently. Hazbot's home shrinks to about 120 px wide;
  the figure is about 110 px.
- The shelf becomes a 168 x 208 strip, or better, moves to a full-width 288 px band.
- Cards then sit two to a row with 130 px thumbnails, and an opened card shows its picture, outcome, graph and set-up
  without scrolling.

This changes `--home-width` and `.surface-home`. Hazbot's resting place moves, which `engine-smoke.spec.ts`,
`saved-runs.spec.ts` and the family and stand-aside specs measure. So it is the owner's call, not done.

A smaller variant keeps everything else as it is: the panel's height grows by about 90 px by capping the thinking
region at `100% - 208 - 90 - 10` px. The thinking box already scrolls, but it would lose about 90 px of view, and
`thinking.spec.ts`'s rectangle assertion still holds. I did not do it because it moves the thinking region's
bottom edge, which other specs measure.

**Picker thumbnails.** The shelf's pictures live in `saved-runs.ts`'s in-memory cache, read from IndexedDB. Showing
them in the picker needs a small interface from the shelf to the thinking box, for example
`mountSavedRuns(...).pictureOf(item)`. That is new plumbing between two features, not presentation, so it was not
done.

## Accessibility checks

Done:

- Accessible names, roles and test ids are unchanged. No control was added or removed, so the Tab order is unchanged
  (`thinking.spec.ts` walks it).
- The stance mark is CSS content with empty alt text, so it adds nothing to the names. The stance is in words in the
  select, so it is not conveyed by colour.
- The graph's zones now differ by dash pattern.
- Focus rings use the page's `3px solid #1a5fb4` everywhere: the panel (offset 1 px, inside the summary so the list's
  clipping does not cut it) and the thinking region (existing rule). Seen in `18-focus-card-panel.jpg`.
- No transition or animation was added. The only movement is the instant scroll of an opened card, so there is
  nothing for reduced-motion to reduce.
- Contrast was computed with the WCAG formula from the CSS colours, not measured on screen:

| Text and background | Ratio |
|---|---|
| `#5a5147` on `#faf8f4` | 7.33:1 |
| `#5a5147` on `#fff` | 7.77:1 |
| White on `#2f2a24` | 14.21:1 |
| Ink `#2f2a24` on `#fff6dc` | 13.18:1 |

  Disabled text `#8a8178` on white (3.82:1) is below 4.5:1. That is allowed for disabled controls, and the
  statement card already uses it. The stance marks' ink ring is 14.21:1 against white.
- Long names wrap (`overflow-wrap: anywhere`) and are shown in full, never truncated.
- Nothing is clipped or overlapping at 1280 x 800, 1440 x 900 or 1024 x 768 in the shots. At 1024 the panel is the
  same 120 x 208.

Not done:

- No screen reader was used.
- No keyboard-only walk through the picker and ask beyond the existing specs.
- No touch device.
- No Windows or Firefox. `object-view-box` is Chromium-only; elsewhere the thumbnail falls back to a plain
  `object-fit: cover` crop of the whole picture.

## Commands and literal results

All were run from the worktree on 2026-12-03. The specs were run from `apps/activity` with
`HAZBOT_PORT=5331 npx playwright test e2e/<spec>.spec.ts --workers=1`, one after another, each started by a
script in my own scratch directory. The script waited until `pgrep -f "node .*bin/playwrigh[t] test"` was empty,
port 5331 was free and the 1-minute load was at most 15. Every spec ran UNEDITED except the one line in
`thinking.spec.ts`.

| Spec | Start (load) | Literal summary | Exit |
|---|---|---|---|
| `e2e/thinking.spec.ts` | 01:30:13 (9.39) | `2 passed (4.6m)` | 0 |
| `e2e/saved-runs.spec.ts` | 01:34:53 (9.41) | `2 passed (11.9m)` | 0 |
| `e2e/attach.spec.ts` | 01:46:51 (13.20) | `1 passed (3.6m)` | 0 |
| `e2e/m4a.spec.ts` (1440 x 900) | 01:50:31 (12.98) | `1 passed (11.9m)` | 0 |
| `e2e/page-change.spec.ts` | 02:03:03 (14.69) | `3 passed (13.9m)` | 0 |
| `e2e/engine-smoke.spec.ts` | 02:17:00 (8.33) | `1 passed (2.6m)` | 0 |

In `saved-runs.spec.ts`'s layout notes, the panel measures `{"x":176,"y":510,"width":120,"height":208}` and the
thinking region `{"x":12,"y":16,"width":288,"height":484}`. Both are unchanged from V2.

The screenshot runs used `apps/activity/e2e/design-shots.skip.ts` with this config, kept in my scratch directory
(the default config ignores the file):

```
export default { testDir: "<worktree>/apps/activity/e2e", testMatch: "design-shots.skip.ts", timeout: 600_000,
  expect: { timeout: 15_000 }, workers: 1, reporter: "list",
  use: { channel: "chrome", viewport: { width: 1280, height: 800 },
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
    baseURL: "http://localhost:5331" },
  webServer: { command: "npx vite --port 5331 --strictPort", cwd: "<worktree>/apps/activity",
    url: "http://localhost:5331/", reuseExistingServer: false, timeout: 60_000 } };
```

The runs:

- First try: failed at load, on my own `__dirname` (an ES module); fixed.
- Then `1 passed (8.9m)` and `1 passed (10.1m)`, the two design iterations. Between them I tightened the save
  buttons (they wrapped), cropped the thumbnails to the terrain and made the titles smaller.
- The final shots: `1 passed (9.0m)` (02:19:38, load 6.01), after "Remove from shelf" was left-aligned.

Checks:

- `cd apps/activity && npx tsc --noEmit`: exit 0.
- `cd apps/activity && npx vitest run`: `Test Files  82 passed (82)`, `Tests  1634 passed | 2 skipped (1636)`
  (as before).
- `node scripts/check-no-notify.mjs`: `check-no-notify: ok (1 git repo(s) checked)`, exit 0.
- `cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run src/engine/facts/fixtures.test.ts
  src/engine/state/fixtures.test.ts src/evidence/statement-fixture.test.ts src/engine/facts/saved.test.ts`:
  `Test Files  4 passed (4)`, `Tests  104 passed (104)`. Then `git diff --exit-code -- fixtures`: exit 0.

`git status --short`:

```
 M apps/activity/e2e/thinking.spec.ts
 M apps/activity/index.html
 M apps/activity/src/features/saved-runs.ts
 M apps/activity/src/features/thinking.ts
?? apps/activity/e2e/design-shots.skip.ts
?? docs/completion/DESIGN-saved-runs.md
?? docs/completion/DESIGN-shots/
```

`design-shots.skip.ts` is KEPT, so the shots can be taken again. Playwright's default `testMatch` does not match
it, so `npx playwright test` ignores it. `tsc` includes `e2e/` and passes with it. Delete it if it is not wanted.

## Not verified

- Not seen by a person in a real browser window. Seen only as Playwright screenshots (Chrome, SwiftShader), read by
  me.
- Seeded cards and the seeded "Chosen earlier" version are pictures of states, not end-to-end behaviour.
- Hazbot pointing, or standing aside over the panel, with the new styles.
- **The 1440 and 1024 shots were taken by resizing the window mid-session** (`page.setViewportSize`, then 0.4 s).
  In them Hazbot is still drawn at its 1280 x 800 place. In `12-attached-two-1440.jpg`, for example, it covers the
  bottom of the thinking box, because the stage had not yet re-placed it. This comes from how the shots were taken;
  the panel and the box are laid out correctly in them. `m4a.spec.ts`, which loads at 1440 x 900, passed. To see
  Hazbot correctly at those sizes, load the page at that size.

## The orchestrator's check (2026-12-03)

Rerun by the orchestrator before the commit: `tsc --noEmit` exits 0 in `apps/activity`; its Vitest
passes 1634 with 2 skipped; no fixture changed. The one changed spec line was read (the placeholder
text). Three screenshots were looked at: the page at 1280 with one card opened (the panel sits right
of Hazbot's home, with a full-width thumbnail, title, kind and page; the outcome line is cut by the
panel's bottom edge and scrolls); the two attached items as rows, each with a filled "+" disc or an
open "−" ring, a stance select and Detach; and the ask as an amber box with two stacked buttons. The
six end-to-end runs are the agent's and were not rerun.

For the owner: the panel is still 120 by 208 px, because every larger place moves something other
specs measure; the two wider layouts described above need the owner's choice. The placeholder now
reads "A point in a finished run (soon)"; removing it instead needs one more spec line changed.

## Layout A and the placeholder removed (owner, 2026-12-03)

Worktree `~/.hazbot-worktrees/saved-runs-v4`, branch `saved-runs-shelf`, on `34bd6f0`. Done by Opus 5.5 for the
orchestrator, who commits. No git state changed. No network, model API, new dependency or money was used.

**Status:**

- The layout, the placeholder removal, the font fix and the re-measure of Hazbot's home are DONE.
- The e2e gate is INCOMPLETE:
  - 5 of the 8 counted specs passed;
  - `geometry` and `m4a` failed once each, at steps this change does not reach (see below);
  - `page-change` found no gap in 3 hours;
  - `m2` was not run.

The owner's words (2026-12-03): "1) Layout A; 2) Remove the placeholder". "Layout A" is "With a freer hand"
above: shrink Hazbot's home to about 120 px and widen the shelf. The brief also asked for the "Next page" status
line's font to match the page's other status text.

### First pass: bailed out, then the orchestrator's ruling

The first pass set the home to 120 px. Hazbot still rested at the old home's centre, as measured in the shots run
started 08:38:06:

- Hazbot's foot was at x = 84, its hand at x = 124, against a panel starting at x = 128.
- Its hat overlapped the shelf.

The cause:

- `main.ts:92` mounts Hazbot and measures its home before `thinking.ts:348` sets `data-engine="causal"`, which
  narrows the home.
- `hazbot.ts` re-measured the home only on a window resize.

The pass bailed out. The orchestrator then ruled (2026-12-03, not the owner):

- Re-measure the home whenever its box changes, with a `ResizeObserver` on `.surface-home` in `hazbot.ts`. Reuse
  the window-resize path, disconnect on teardown, and guard against a missing `ResizeObserver`.
- Keep the two-column 168 px strip.
- The orchestrator will put the smaller-thumbnail trade-off (below) to the owner.

### The re-measure (`apps/activity/src/features/home-watch.ts`, new; `hazbot.ts`)

- `rehome(character, point)` sets the new resting place. A character whose foot is within 1 px of its old home is
  put at the new one at once, with `setPosition`. A character elsewhere keeps its place, and goes to the new home
  when next sent there.
- The window-resize handler and the new observer both call `rehome`, as `follow()`.
- `watchHome(el, onChange)` wraps the `ResizeObserver` and returns its disconnect. Where `ResizeObserver` is
  absent (jsdom), it does nothing.
- `Hazbot` gains `dispose()`, which removes the resize listener and disconnects the observer. Nothing called a
  teardown before, and nothing calls `dispose()` yet.
- Behaviour change, recorded: before, a window resize changed only the stored home. Now a Hazbot resting at home
  also moves to the new home.
- Unit test: `apps/activity/src/features/home-watch.test.ts`, 4 tests. `hazbot.ts` itself is not unit-testable
  (it loads the glTF model).
- Result in the after-shots run, every panel shot:
  - Hazbot's foot is at x = 60, the 120 px home's centre;
  - its hands are at x ≈ 20 and ≈ 100;
  - the panel starts at x = 128.
  In the pictures, Hazbot spans about x 5–115. Hazbot fits at its normal size (150 px tall), so the home was not
  widened.

### Sizes at 1280 x 800, with `engine=causal`

| | Before | After |
|---|---|---|
| Hazbot's home (`.surface-home`) | 0,510, 168 x 208 | 0,510, 120 x 208 |
| Hazbot's resting foot | x 84, y 690 | x 60, y 690 |
| Shelf panel (`.saved-runs`) | 176,510, 120 x 208 | 128,510, 168 x 208 |
| Thinking region | 12,16, 288 x 484 | unchanged (`saved-runs.spec.ts` layout notes) |
| Simulation | 300,16, 960 x 702 | unchanged |
| Cards to a row | 1 | 2; an opened card takes the whole row |
| Closed thumbnail | 100 x 57 (static harness) | 67 x 38 |
| Opened thumbnail | full width, 403:229 | 148 x 60, cropped |
| Opened card's outcome line | cut by the panel's bottom | fully inside the list |
| Closed cards in view | about 1.7 | about 3 to 4 (rows of 101–140 px in a list 161–178 px tall) |

**The trade-off, for the owner (via the orchestrator).** The note's "130 px thumbnails, two to a row" needs the
full-width 288 px band. That band cannot share the bottom band with Hazbot's home: `saved-runs.spec.ts` asserts
that the panel never meets the home. So the closed thumbnails are SMALLER than before, 67 x 38 against about
100 x 57, while more cards show at once.

### Every file changed

`apps/activity/index.html`:

- `.surface[data-engine="causal"] .surface-home`: width 168 → 120 px.
- `.saved-runs`: width 120 → 168 px; gap 6 → 4; padding `8px 6px 6px` → `6px 6px 4px`.
- `.saved-runs-shelf`:
  - `grid-template-columns: repeat(2, minmax(0, 1fr))`;
  - `align-items: start`;
  - padding `4px 6px 6px` → `2px 6px 4px`.
- New: `.saved-card:has(> .saved-card-details[open]) { grid-column: 1 / -1; }`.
- `.saved-card-thumb`: height 50px → `auto` with `aspect-ratio: 403 / 229`. When opened: `height: 60px`.
- `.saved-card-words`: line-height 1.25 → 1.2. `.saved-card-body`: padding-top 6 → 5.
- `.page-change-why`: `font: 400 11px/1.2 system-ui, sans-serif`, which replaces `font-size: 11px;
  line-height: 1.2`. It rendered in Times before.
- The block comment gains a "Layout A" paragraph.

`apps/activity/src/features/thinking.ts`: the placeholders are `["A graph", "A snapshot"]`. "A point in a finished
run (soon)" is removed, and its comment is updated. No other wording changed.

`apps/activity/src/features/hazbot.ts`, `home-watch.ts` (new) and `home-watch.test.ts` (new): see above.

`apps/activity/e2e/design-shots.skip.ts` (a tool, not a spec):

- `DESIGN_PREFIX` and `DESIGN_ONLY` select the file names.
- Each panel shot logs a `MEASURE` line: panel, list, home, Hazbot's points, cards, pictures, and whether an
  opened card's outcome is fully visible.
- The panel shot's clip is clamped at x ≥ 0.

### Every changed spec assertion

| File:line | Old | New | Reason |
|---|---|---|---|
| `apps/activity/e2e/thinking.spec.ts:60` | `toHaveCount(3)` | `toHaveCount(2)` | one placeholder removed (owner) |
| `apps/activity/e2e/thinking.spec.ts:62` | `toHaveText("A point in a finished run (soon)")` | `toHaveText("A graph (soon)")` | the first placeholder is now "A graph (soon)" |

No other spec or test line changed. No pinned geometry value moved: every home and panel check is relational
(inside, left of, not meeting).

### Screenshots (`docs/completion/DESIGN-shots/`)

**After:** `layoutA-*.jpg`, 11 files, retaken after the re-measure:

- Run started 11:04:48, load 11.77, no other Playwright run.
- Result: `1 passed (12.9m)`, exit 0.
- Port 5451, with the config given above.

**Before:** `layoutA-before-*.jpg` are COPIES of this design pass's own shots, with the same names after the
prefix. `git diff a799031 34bd6f0 -- apps/activity` is empty, so they show the same code. A fresh before-run
waited about an hour with no gap (load 23–37), and I stopped it.

Looked at, and measured:

- **The opened card's outcome line is fully visible.**
  - `09-card-open-panel`, with "Saved." showing: "Burned 677 acres before it stopped" is at y 669.7–698.3; the
    list runs 553.3–714.0.
  - `16-moment-open-panel`: "Burned 677 acres by the pause" is at y 665.3–693.9; the list runs 535.6–714.0.
  - Both measure `burnedFullyVisible: true`.
- **Nothing overlaps.** Hazbot (about x 5–115, hand at most x 100.2) is clear of the panel (x ≥ 128). The panel
  is clear of the thinking region, which ends at y 500, and of "Next page". The cards do not overlap each other.
- The thinking box shows two placeholders, "A graph (soon)" and "A snapshot (soon)" (`layoutA-12-attached-two.jpg`).
- The graph, the set-up and "Remove from shelf" of an opened card still need a scroll inside the list.

### End-to-end runs (`--workers=1`, port 5451, unedited except `thinking.spec.ts` lines 60 and 62)

Each run was started by a script that waited until `pgrep -f "node .*bin/playwrigh[t] test"` was empty and the
1-minute load was at most 15, checked twice 5 s apart. No run started under a collision.

| Spec | Start (load) | Literal summary | Exit |
|---|---|---|---|
| `thinking` | 11:18:31 (13.72) | `2 passed (8.2m)` | 0 |
| `hazbot-on-surface` | 11:27:35 (12.98) | `1 passed (3.1m)` | 0 |
| `geometry` | 11:54:34 (12.42) | `1 failed`, line 312: after Spark and a terrain click, no spark within 10 s | 1 |
| `saved-runs` | 12:44:29 (7.30) | `2 passed (12.0m)`; layout notes: panel `{"x":128,"y":510,"width":168,"height":208}`, home `{"x":0,"y":510,"width":120,"height":208}`, thinking `{"x":12,"y":16,"width":288,"height":484}` | 0 |
| `attach` | 12:57:57 (12.47) | `1 passed (8.0m)`; the load reached 166 by its end | 0 |
| `m4a` (1440 x 900) | 13:10:33 (12.94) | `1 failed` (31.7m), line 572: `inspector-loaded-banner` not visible within 15 s after loading the exported JSONL in a fresh profile | 1 |
| `page-change` | not started | **no gap**: the gate waited 13:43 to 16:43 (one other agent's `replay-exact.spec.ts` ran throughout, load 17–30) | — |
| `m2` | not started | stopped after `page-change`'s no-gap | — |

On the two failures (diagnosis, not proven):

- **`geometry`** loads `/` with no `engine=`, so none of the Layout A CSS applies. Its home is the plain 168 px
  column, and its box never changes after mount. Line 312 is the same intermittent step recorded in
  `docs/completion/GOAL-B.md` ("no spark registered within 10 s"); the load rose to 19 during the run.
- **`m4a`** passed every save, reload, page-change and attach step and the export. It failed only at the fresh
  profile's file load, a step in the inspector that this change does not touch. In the design pass the same spec
  took 11.9 minutes; this run took 31.7, with the load at 38–166 around it.
- Reruns of both were queued, then stopped with the rest at the 3-hour limit.

### Gates (rerun on the final tree)

- `npx tsc --noEmit`: exit 0 in `packages/contracts`, `packages/sim-host` and `apps/activity`.
- `npx vitest run`:
  - contracts: `Tests 46 passed (46)`;
  - sim-host: `Tests 122 passed (122)`;
  - activity: `Test Files 83 passed (83)`, `Tests 1638 passed | 2 skipped (1640)`. The baseline was 1634; the
    4 new tests are in `home-watch.test.ts`.
- `npm run test:scripts`: `tests 47`, `pass 47`, `fail 0`.
- `node scripts/check-no-notify.mjs`: `check-no-notify: ok (1 git repo(s) checked)`.
- `node scripts/pedagogy-check.mjs`: `pedagogy-check: 11 check(s) passed, 0 skipped`.
- `HAZBOT_WRITE_FIXTURES=1 npx vitest run` in `apps/activity`: `1638 passed | 2 skipped`. Then
  `git diff --exit-code -- fixtures/wildfire-model`, run from the worktree root (the folder is at the root): exit 0.

### Not verified

- `page-change` and `m2`: not run (no gap).
- `geometry` and `m4a`: each failed once, and neither was rerun.
- Hazbot's re-placement on a window resize, and the case where the home changes while Hazbot is away from it.
- 1440 x 900 and 1024 x 768 after-shots: not retaken.
- Hazbot pointing or standing aside next to the wider panel.
- The "before" thumbnail size (100 x 57) comes from a static model of the panel's DOM in my scratch directory, not
  from the page.
- Not seen by a person; only Playwright screenshots (Chrome, SwiftShader), read by me.

### Orchestrator's runs of the four outstanding specs (2026-12-03)

On commit `a2def80` in this worktree, port 5302, one worker, each started with no other Playwright run and
the 1-minute load at or below 15. All exit 0, each run once:

- `geometry.spec.ts`, 16:45, load 14.66: `1 passed (3.5m)`.
- `m4a.spec.ts`, 16:48, load 6.66: `1 passed (11.4m)`.
- `page-change.spec.ts`, 17:00, load 14.70: `3 passed (12.4m)`.
- `m2.spec.ts`, 17:12, load 6.72: `2 passed (13.3m)`.

So the earlier `geometry` and `m4a` failures did not repeat, and all eight specs have now passed on Layout A.
