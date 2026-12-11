// Plan 029, "Owner's decisions review, round 7: the demo-user words (2026-12-11, verbatim)" (applied by unit DU4): the
// owner's rule, "Let's just say 'saving' and 'saved' instead of using a noun here", and the ten strings reworded by it.
import { describe, expect, it } from "vitest";
import { USER_WORDS } from "./words";

describe("the demo-user words (plan 029, round 7)", () => {
  it("no word names a place where users are saved", () => {
    for (const [id, text] of Object.entries(USER_WORDS)) expect(`${id}: ${text}`).not.toMatch(/shared place/i);
  });

  it("the ten reworded strings, exactly as the plan sets them", () => {
    expect({
      saved: USER_WORDS["W-DU2-saved"],
      saving: USER_WORDS["W-DU2-saving"],
      offline: USER_WORDS["W-DU2-offline"],
      conflict: USER_WORDS["W-DU2-conflict"],
      unknown: USER_WORDS["W-DU2-unknown"],
      unknownTyped: USER_WORDS["W-DU2-unknown-typed"],
      refused: USER_WORDS["W-DU2-refused"],
      copyWait: USER_WORDS["W-DU2-copy-wait"],
      kept: USER_WORDS["W-DU2-kept"],
      viewFailed: USER_WORDS["W-DU3-view-failed"],
    }).toEqual({
      saved: "Saved.",
      saving: "Saving…",
      offline: "Not saved yet. This page keeps working and will try again.",
      conflict: "This user changed elsewhere: someone else is working in it. Your newer work is not saved. Reload the user to see it as it is now; your unsaved work stays in this browser.",
      unknown: "No user found with this id. Nothing you do here is saved until you start it.",
      unknownTyped: "No user found with that id.",
      refused: "A change was refused; it is kept in this browser.",
      copyWait: "Wait until this user is saved, then try again.",
      kept: "Kept in this browser only, not saved:",
      viewFailed: "Could not load {id}. Nothing here is saved.",
    });
  });

  it("the dashboards' links and the viewing word under a claim (round 7, DU-links and VIEW-saved)", () => {
    expect([USER_WORDS["W-DU4-summary"], USER_WORDS["W-DU4-dashboard"], USER_WORDS["W-DU4-view-not-saved"]]).toEqual(["Summary", "Researcher dashboard", "Not saved: you are viewing"]);
  });

  // Plan 029, "Owner's answers (2026-12-11, verbatim)" ("Draft labels approved."), unit NB3: the four DU4 drafts,
  // approved as drafted.
  it("the four DU4 labels approved as drafted (2026-12-11)", () => {
    expect([USER_WORDS["W-DU4-activity"], USER_WORDS["W-DU4-new-tab"], USER_WORDS["W-DU4-no-record"], USER_WORDS["W-DU4-other-sims"]]).toEqual([
      "Activity",
      "Opens in a new tab",
      "{id} has no record of {sim} yet.",
      "It has work in:",
    ]);
  });
});
