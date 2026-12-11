---
title: "feat: demo users — a record per user id, switch and reset, and loading someone else's user by id"
type: feat
status: active 2026-12-10 (owner's note of 2026-12-10; best guesses in force; hosting NOT decided)
date: 2026-12-10
---

# Plan 029: demo users and shared records

**The goal in one sentence:** on a web page many people use for demonstration, each person works as a generic user
id, can start a new user, reset one, or go back to one, and anyone who is given a user id can load that user, see
where it was left, and open its dashboard.

**Where.** Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, local only. Integration branch `flood-engine` (worktree
`/Users/chaddorsey/.hazbot-worktrees/engine`); the review server runs from the main checkout
(`docs/REVIEW-CHECKOUT.md`). **This document governs.**

## The owner's words (2026-12-10, verbatim; plan 025, round 6, item SBR-logs)

> We don't want to log to the Activity Player proper yet, but we do want to be able to perch these on a web page for
> demonstration use by multiple users -- we need to record logs per user/session (with the ability to reset the
> user/session and go back to a given user) in a way that can use generic IDs and also allow revisiting/reconnecting
> as an arbitrary user if someone has the user ID (our goal is for people to be able to test and evaluate these, and
> share their generic trials among each other for demonstration and testing purposes, so I can say "check out this
> user record" and supply a user ID, and the other person can load up that ID and see where I left the user, examine
> the dashboard, etc.

Related, the same day: "We want one place for all of this, since we'll ultimately be putting this up in a central
online place for review and testing" (`docs/REVIEW-CHECKOUT.md`).

## Start here

1. `apps/activity/src/evidence/store.ts`: `EvidenceStore` (`load`, `append`), the localStorage store (one key per
   entry) and how `main.ts` creates it. Today there is ONE record per simulation per browser.
2. `apps/activity/src/evidence/record.ts`: the record, `exportJsonl` / `parseJsonl`.
3. Everything else a user's state lives in, outside the record: the content store (pictures, replay pieces;
   IndexedDB or localStorage, read the code), the storyboard's working copy (`storyboard/store.ts`; rebuilt from the
   record, plan 025 SB-R), page arrival marks, context "seen" marks, the notebook's tab. A user switch must carry or
   clear every one of these.
4. `apps/activity/dashboard.html` and `src/reporting/dashboard/`: the researcher dashboard reads the browser's record.
5. `docs/REVIEW-CHECKOUT.md`, "Before it goes online".

## Decided (best guesses; the owner's later answers win)

| Id | Decision | Why / rejected |
|---|---|---|
| DU-D1 | **A user is a generic id**, made by the page: three short random words and two digits (`quiet-otter-lamp-42`), from a fixed word list in the repo. No names, no email, no sign-in. | "generic IDs". Easy to say aloud and paste. Rejected: UUIDs (hard to share), names (personal data). |
| DU-D2 | **Everything a student's work touches is keyed by user id**: the record, the content store, the storyboard copy, the small marks. The browser remembers which user is current, and the ones it has used. | "record logs per user/session", "go back to a given user". |
| DU-D3 | **A small user control** in the page (and on the dashboard): shows the current id with a copy button; "New user"; "Start this user over" (reset, behind an in-page confirm); "Switch user" (a list of the ids this browser has used, and a box to enter any id). Behind a switch `users=1`; without it everything is as today, under the existing keys (byte-identical; a test). | The owner's list of abilities. Switch-gated like every feature. |
| DU-D4 | **A link carries a user**: `?user=<id>` opens the page (or the dashboard) as that user. | "I can say 'check out this user record' and supply a user ID". |
| DU-D5 | **One store interface, two backings.** The app talks to a `UserStore` (get a user's record and content, append, reset, list). **Local backing:** this browser (works with no server; users are per browser). **Shared backing:** a small HTTP API (`GET/POST /api/users/<id>/…`) so a second person's browser can load the same user. | Sharing across people needs a server: one browser cannot read another's storage. |
| DU-D6 | **The shared backing is built first as part of the dev server** (a Vite middleware that keeps each user's record as a JSONL file and its content pieces as files under `~/hazbot-data/demo-users/`, outside the repo). Anyone who reaches the review server shares users through it. The same API is what an online host would implement. | No remote, no deployment and no spending are in force; this gives the whole feature on one machine now and fixes the API. |
| DU-D7 | **Loading a user shows where it was left**: its record (so the notebook, claims, saved runs, storyboard and Change my mind sessions are as left), and the page it was last on (the link opens that page unless the link names one). The simulation's live state is NOT restored beyond what a reload restores today. | The record is the truth. "see where I left the user". |
| DU-D8 | **Two people in one user at once:** appends are accepted in arrival order with the record's own sequence check; a browser whose copy is behind reloads the user before writing. No live co-editing. | Simple and honest. Rejected: merging, locking. |
| DU-D9 | **Reset keeps the id** and empties the user (a new session entry starts the record). The old record is kept server-side as `<id>.<n>.jsonl` so a reset can be undone by hand. | "reset the user/session". Demonstrations get reset by accident. |
| DU-D10 | **The dashboard takes a user**: `dashboard.html?user=<id>` and the same user control. | "examine the dashboard". |
| DU-D11 | **No student data.** Demo users are testers. The store holds only what the app already records. The ids are unguessable enough for a demo (about 10^9 combinations) but are NOT a secret: anyone with an id can read and write that user. | Say it plainly; see DU-Q2. |

## Open for the owner (best guess in force; on the decisions page)

- **DU-Q1. Hosting.** Where the central online copy runs and stores users (a host, a database or files), and who
  pays. NOT decided; nothing is deployed and no network is used until the owner says. Best guess: build DU-D6 now;
  choose the host when the owner is ready, and implement the same API there.
- **DU-Q2. Who may open a user.** Best guess: anyone with the id (DU-D11). Alternative: a read-only share link and a
  separate edit link.
- **DU-Q3. Should a shared user be read-only for the person who loads it** ("see where I left the user") unless they
  choose "Continue as this user"? Best guess: it opens live (they can continue), with a "Make my own copy" button
  that copies the record to a new id.
- **DU-Q4. How long users are kept.** Best guess: until deleted by hand.
- **DU-Q5. The words** of the user control (drafted by the unit; shown behind `users=1`).

## Units

- **DU1, keyed local users** (DU-D1..D4, D7 local, D9 local, D10): the user id, every store keyed by it, the user
  control, `?user=`, the dashboard. Local backing only. Replay and H2 pins must hold (a record's bytes do not change;
  only where it is kept).
- **DU2, the shared backing** (DU-D5, D6, D8, D9): the API as a dev-server middleware, the client, load and sync, the
  behind-reload rule, "Make my own copy" (DU-Q3's best guess). After DU1.
- **DU3 (not started; needs DU-Q1):** the online host.

## Boundaries — do not

- Use the network beyond the local dev server, deploy, add a remote, or spend money.
- Put a name, an email or any personal detail in a user id or in the store.
- Change a record's entries or their order (replay `63b903c0…` and H2 `cdd032f3…` must hold).
- Write demo users' files inside the repo.

**Bail out and report — do not decide:** a pin moves; a needed entry-kind change; anything that needs a host.

## Owner's answer on opening a shared user (2026-12-10, verbatim)

DU2 found (`docs/completion/029-DU2.md`, Q1) that merely opening someone's user writes to it, because a page load
appends its own entries. So the person who shared the user gets "changed elsewhere" on their next action. The
orchestrator put three options:
- A: open as a viewer first, read-only, with "Continue as this user" and "Make my own copy";
- B: keep it live, as built;
- C: live, but reload silently when only background entries were lost.

The owner: "A is the right behavior."

- **DU-D12 (replaces DU-Q3's best guess). A user opened from a link or a typed id opens in VIEW mode.**
  - Everything is shown as it was left: the page, the notebook, claims, saved runs and their pictures, the storyboard, and the dashboard and summary.
  - NOTHING is written: not to the server, and not to the user's working copy in a way that later gets sent.
  - A bar says this is a view of `<id>` and offers **Continue as this user** (becomes live, as DU2 built) and **Make my own copy** (a new id, live).
- **What is NOT view mode:** a user this browser itself created, or one it chose to continue. Those open live, as now. The browser remembers per id which it is.
- **In view mode the page is still usable for looking:** open the notebook and the storyboard, flip cards, replay a run. An action that would write (a run, a claim, a storyboard edit) is either let through in memory only and gone at reload, or blocked with the bar's two choices offered. Unit DU2b chooses per kind of action and says which. The viewer must never be led to think work was saved.
- **Unit DU2b.**

## Owner's answers on three findings, and on the server (2026-12-11, verbatim)

The orchestrator had listed three findings from unit SB-I (`docs/completion/025-SBI.md`), numbered:
1. the wildfire claim dock covers the time counter, the Zone 1 readout and the wind meter's title while a card waits;
2. the dispute testing button sits on top of the evidence signal's corner;
3. the evidence corner's link to the summary does not carry the user id, so with demo users on it would open the summary for the wrong record.

The owner:

> 1) leave until I've seen; 2) move it a little in general to avoid collisions overall; 3) fix this -- it's very
> important that anyone looking at a user ID can also see the dashboard for that user's evidence and ratings (both
> the summary dashboard and the researcher dashboard, BTW).
>
> Give me the draft words on a page. I'll provide the server once we have everything else finalized.

How the orchestrator reads this:
- **1. The wildfire dock:** left as built until the owner has seen it.
- **2. The dispute button:** moved so that it collides with nothing: the evidence corner, the family, the Change my mind panel, the user pill and the view bar. The owner's "in general" is read as: check the lower-right corner's occupants together and place them so none overlap, not only this pair.
- **3. DU-D13. Anyone looking at a user id can reach both dashboards for that user**, the summary view and the researcher dashboard, showing that user's evidence and ratings.
  - The evidence corner's link carries the user.
  - The user panel and the view bar each link to both dashboards for the current user.
  - Both dashboards work in view mode: reads only, with the compact view bar.
  - Each dashboard links to the other for the same user, and back to the activity as that user.
- **The server (DU-Q1):** the owner provides it once everything else is final. Until then the review server's `/api/users` is the only shared backing; nothing is deployed.
- **Draft words:** on the decisions page, round 7 (`review5/index.html`). This is unit DU4.
- **Still open** (on that page): the "Saved." message under a claim written while only viewing.

## Owner's decisions review, round 7: the demo-user words (2026-12-11, verbatim)

> Decisions review: answers (untouched items = best guess)
> W-DU2-name: CHANGED to "Another name (comment)" — NOTE: Let's just say "saving" and "saved" instead of using a noun here.
> W-DU2-state: CHANGED to "Change" — NOTE: see above about not using a noun
> W-DU2-kept: best guess "Approve all" — NOTE: approved except for the "shared place" change noted above
> W-DU2-unknown: CHANGED to "Change" — NOTE: "No user found with this id" or the equivalent
> W-DU3-failed: CHANGED to "Change" — NOTE: "Could not load {id}. Nothing…"

Every other item takes its best guess: approved as drafted. The items are on the decisions page (`review5/index.html`, round 7).

**The rule the owner set:** no noun for where shared users are saved. Say "saving" and "saved"; never "the shared place".

**The words as they now stand** (approved; the orchestrator applied the owner's rule to each string that had the noun, and the owner may correct any of them):

| Id | Words |
|---|---|
| W-DU2-saved | "Saved." |
| W-DU2-saving | "Saving…" |
| W-DU2-offline | "Not saved yet. This page keeps working and will try again." |
| W-DU2-conflict | "This user changed elsewhere: someone else is working in it. Your newer work is not saved. Reload the user to see it as it is now; your unsaved work stays in this browser." |
| W-DU2-unknown | "No user found with this id. Nothing you do here is saved until you start it." |
| W-DU2-unknown-typed | "No user found with that id." |
| W-DU2-refused | "A change was refused; it is kept in this browser." |
| W-DU2-copy-wait | "Wait until this user is saved, then try again." |
| W-DU2-kept | "Kept in this browser only, not saved:" |
| W-DU3-view-failed | "Could not load {id}. Nothing here is saved." |

- Every other `W-DU-*`, `W-DU2-*` and `W-DU3-*` string in `docs/completion/029-DU1.md`, `029-DU2.md` and `029-DU2b.md` is approved as drafted. That includes W-DU2-shared, "Users are kept on this server. Anyone with the id can open it and work in it.", which has no noun for the place.
- **VIEW-saved (untouched: best guess).** While only viewing, the message under a claim reads "Not saved: you are viewing" in place of "Saved.".
- **DU-links (untouched: best guess).** The two dashboard links are labelled "Summary" and "Researcher dashboard".
- Applied by unit DU4.

## Owner's answers (2026-12-11, verbatim), and a bug report

> On wildfire (maybe others??) the expanded runs filter now puts the contract arrow behind the notebook/storyboard,
> so it's not possible to contract again. That needs fixing. The dock covering the time and zone readouts is okay.
> You can give those messages the same treatment, yes. Draft labels approved.

- **Bug (unit NB3).** In the notebook's wide state (the expanded My runs with its sort and filter), the control that contracts the notebook is covered, so the notebook cannot be contracted. The owner saw it on wildfire and suspects other simulations. The owner did not say what covers it; the orchestrator's first suspect is the storyboard toggle, fixed at the upper right, since `storyboard=1` joined both profiles. Unit NB3 measures before fixing.
- **The wildfire dock** covering the time and zone readouts while a card waits: accepted as built.
- **The other "Saved." messages while viewing** get the same treatment as the claim box, "Not saved: you are viewing": the saved-runs shelf, the message after answering a statement card, and Prove me wrong's.
- **Approved as drafted:** "Activity", "Opens in a new tab", "{id} has no record of {sim} yet." and "It has work in:".
