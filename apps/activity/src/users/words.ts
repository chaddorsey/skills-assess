// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-Q5): the user
// control's words. Not in the wording store: these are words of a testing and demonstration tool, not of the student's
// activity; the control is shown only with `users=1` (or a `user=` link), which is in no defaults profile.
//
// APPROVED (plan 029, "Owner's decisions review, round 7: the demo-user words (2026-12-11, verbatim)"): every W-DU,
// W-DU2, W-DU3 and W-DU4 string below. The owner's rule for them: "Let's just say 'saving' and 'saved' instead of using
// a noun here": no noun for where shared users are saved (never "the shared place"; users/words.test.ts checks it). The
// ten strings that had the noun were reworded by that rule (W-DU2-saved, -saving, -offline, -conflict, -unknown,
// -unknown-typed, -refused, -copy-wait, -kept, W-DU3-view-failed); the rest are approved as drafted.
export const USER_WORDS = {
  // The control's button, before the id.
  "W-DU-label": "User",
  "W-DU-open": "Show user options",
  "W-DU-copy": "Copy id",
  "W-DU-copy-link": "Copy link",
  "W-DU-copied": "Copied",
  "W-DU-copy-failed": "Could not copy; select the id and copy it.",
  "W-DU-new": "New user",
  "W-DU-reset": "Start this user over",
  "W-DU-reset-ask": "Empty this user and keep its id? Its work so far is kept as a backup in this browser.",
  "W-DU-reset-yes": "Yes, start over",
  "W-DU-cancel": "Cancel",
  "W-DU-switch": "Switch user",
  "W-DU-switch-none": "No other user has been used in this browser.",
  "W-DU-enter": "Or enter a user id",
  "W-DU-go": "Open",
  "W-DU-bad-id": "That is not a user id. An id looks like quiet-otter-lamp-42.",
  "W-DU-first-page": "no page yet",
  "W-DU-refused": "The address named something that is not a user id, so the page opened your current user.",
  "W-DU-local": "Users are kept in this browser only.",
  // Plan 029, unit DU2 (docs/completion/029-DU2.md, "The words"): the shared backing. Approved, round 7.
  "W-DU2-shared": "Users are kept on this server. Anyone with the id can open it and work in it.",
  "W-DU2-saved": "Saved.",
  "W-DU2-saving": "Saving…",
  "W-DU2-offline": "Not saved yet. This page keeps working and will try again.",
  "W-DU2-conflict": "This user changed elsewhere: someone else is working in it. Your newer work is not saved. Reload the user to see it as it is now; your unsaved work stays in this browser.",
  "W-DU2-reload": "Reload this user",
  "W-DU2-unknown": "No user found with this id. Nothing you do here is saved until you start it.",
  "W-DU2-unknown-typed": "No user found with that id.",
  "W-DU2-start-new": "Start it as a new user",
  "W-DU2-refused": "A change was refused; it is kept in this browser.",
  "W-DU2-copy-own": "Make my own copy",
  "W-DU2-copy-wait": "Wait until this user is saved, then try again.",
  "W-DU2-copy-failed": "Could not make a copy.",
  "W-DU2-kept": "Kept in this browser only, not saved:",
  "W-DU2-kept-line": "{n} entries of {sim}, {time}",
  "W-DU2-copy-kept": "Copy them",
  // In the pill, after the id, for the states that need attention.
  "W-DU2-pill-offline": "not saved yet",
  "W-DU2-pill-conflict": "changed elsewhere",
  "W-DU2-pill-unknown": "not found",
  "W-DU2-pill-refused": "not saved",
  // Plan 029, unit DU2b (DU-D12; docs/completion/029-DU2b.md, "The words"): view mode. Approved, round 7.
  "W-DU3-view": "You are viewing {id}. Changes here are not saved.",
  "W-DU3-view-short": "Viewing {id}. Not saved.",
  "W-DU3-view-failed": "Could not load {id}. Nothing here is saved.",
  "W-DU3-continue": "Continue as this user",
  "W-DU3-continue-ask": "What you did while viewing is not kept. Continue from the saved work?",
  "W-DU3-continue-yes": "Yes, continue",
  "W-DU3-copy-own": "Make my own copy",
  "W-DU3-reload": "Reload",
  "W-DU3-label": "View bar",
  // In the pill, after the id.
  "W-DU3-pill-viewing": "viewing",
  // Plan 029, unit DU4 (DU-D13; docs/completion/029-DU4.md, "The words"): the links to the two dashboards and back to
  // the activity, for the current user, and a dashboard's note for a user with no record of its simulation. "Summary"
  // and "Researcher dashboard" approved (round 7, DU-links). The other four were new in DU4 as drafts; APPROVED as
  // drafted (plan 029, "Owner's answers (2026-12-11, verbatim)": "Draft labels approved."; applied by unit NB3).
  "W-DU4-summary": "Summary",
  "W-DU4-dashboard": "Researcher dashboard",
  "W-DU4-activity": "Activity",
  "W-DU4-new-tab": "Opens in a new tab",
  "W-DU4-no-record": "{id} has no record of {sim} yet.",
  "W-DU4-other-sims": "It has work in:",
  // Plan 029, round 7, VIEW-saved (the owner's best guess): while only viewing, under a claim, in place of "Saved."
  // (passed to the words box only in view mode, main.ts; features/claim-words.ts).
  "W-DU4-view-not-saved": "Not saved: you are viewing",
} as const;

export type UserWordId = keyof typeof USER_WORDS;
export const userWord = (id: UserWordId): string => USER_WORDS[id];
