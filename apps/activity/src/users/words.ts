// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-Q5): the user
// control's words. Every one is a DRAFT default, written by the unit and not yet approved by the owner; the control is
// shown only with `users=1` (or a `user=` link), which is in no defaults profile, and that is the gate (as the
// storyboard's in-code defaults were before its words were approved). Not in the wording store: these are words of a
// testing and demonstration tool, not of the student's activity. docs/completion/029-DU1.md lists them for the owner.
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
} as const;

export type UserWordId = keyof typeof USER_WORDS;
export const userWord = (id: UserWordId): string => USER_WORDS[id];
