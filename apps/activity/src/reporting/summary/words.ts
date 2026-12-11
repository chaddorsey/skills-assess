// The summary view's reader-facing words (the owner's request of 2026-12-10: a narrative, interpreted view of the
// researcher dashboard for teachers and parents). Reports only (a `reporting/` folder).
//
// STATUS: every string in this file is a DRAFT written by the build, not yet read or approved by the owner. The page
// says so in its banner (`DRAFT_BANNER`). None of it is shown to a student: the summary page, like the researcher
// dashboard, is never linked from the activity page.
//
// What is deliberately NOT here: the rubric's own cell text (ruling K2: stored and shown verbatim, for internal use;
// the researcher dashboard shows it). The "what this looks like" lines below are our own level cues, written from what
// the rules of rule set 3 actually weigh in the simulation, so that a line never claims more than the rule that gave
// the level saw. A level no rule gives has no cue (it cannot be shown).
//
// Wording rules kept (docs/plans/2026-12-01-010-...-plan.md, Boundaries): none of the words "correct", "incorrect",
// "wrong", "failed", "mistake", "properly"; exploring is never described as a shortfall.

export const DRAFT_BANNER =
  "Draft wording. The plain-language descriptions on this page were written for review and are not yet approved. Levels are provisional: they come from rules that are still being reviewed, and they describe what was seen in the simulation activities only.";

export const AUDIENCE = "For teachers and families";
export const SAMPLE_BANNER = "Sample data. This is a made-up student record built to show the page; it is not a real student's work.";

// The four levels, in the rubric's order (lowest first), each with a plain phrase a parent can read without the
// rubric. The rubric's own level name is always shown beside it.
export const LEVEL_PLAIN: { readonly [level: string]: { readonly short: string; readonly long: string } } = {
  Exploring: { short: "Getting started", long: "is beginning to do this, often when the activity invites it" },
  Analyzing: { short: "Doing it independently", long: "does this without being prompted, in straightforward situations" },
  Integrating: { short: "Connecting ideas", long: "does this across different situations and connects what they find" },
  Extending: { short: "Going further", long: "takes this beyond what the activity asks for" },
};

export const STATE_PLAIN = {
  seen: { short: "Seen, not yet placed on a level", long: "has started doing things that bear on this skill; there is not yet enough to place it on a level" },
  "not-yet-seen": { short: "Not seen yet", long: "has had the chance to show this but has not done so yet in these activities. That is not a mark against them: the activities so far may simply not have drawn it out" },
  "no-opportunity": { short: "No chance to show it yet", long: "has not yet met an activity that asks for this skill" },
  "opportunity-unknown": { short: "Not known yet", long: "worked on activity pages where we cannot yet tell whether this skill was called for" },
} as const;

// The four components (the rubric's subskills) in everyday words.
export const COMPONENT_PLAIN: { readonly [id: number]: { readonly title: string; readonly gist: string } } = {
  1: { title: "Finding things out", gist: "asking questions, gathering information by trying things, and checking ideas against results" },
  2: { title: "Making sense of results", gist: "bringing several results together and judging how well evidence supports a conclusion" },
  3: { title: "Building an argument", gist: "backing claims with evidence and responding to other points of view" },
  4: { title: "Reasoning carefully", gist: "working from a general idea to a specific prediction, and not being misled by a common but unsound line of thinking" },
};

// Each decimal-level skill in everyday words, with a cue per level: what a student at that level does IN THESE
// ACTIVITIES. Cues exist only for levels rule set 3 gives.
export interface SkillWords {
  readonly title: string;
  readonly cues: { readonly [level: string]: string };
}
export const SKILL_PLAIN: { readonly [id: string]: SkillWords } = {
  "1.1": {
    title: "Asking useful questions",
    cues: {
      Exploring: "Says when they are not sure about an idea, or writes a question to look into, when the activity invites it.",
      Analyzing: "Without being prompted, says “I wonder” about an idea and then tests it, or writes their own follow-up question.",
    },
  },
  "1.2": {
    title: "Gathering information by experimenting",
    cues: {
      Exploring: "Runs the simulation and opens its graphs and map layers to see what happens.",
      Analyzing: "Changes one thing at a time between runs, so that a difference in the result can be traced to that one change.",
      Integrating: "Tries the same change under different conditions to see whether its effect holds up.",
    },
  },
  "1.3": {
    title: "Checking ideas against evidence",
    cues: {
      Exploring: "Runs the simulation after stating an idea, or points to a run when answering a statement.",
      Analyzing: "When unsure about a statement, tests it first and then answers; holds an idea as “I think” until there is evidence for it.",
      Integrating: "Checks a claim about how two things work together against runs that were set up to test exactly that.",
    },
  },
  "2.1": {
    title: "Bringing results together",
    cues: {
      Exploring: "Rests one claim on two or more pieces of evidence.",
    },
  },
  "2.2": {
    title: "Judging the strength of evidence",
    cues: {
      Exploring: "Points to a run, or attaches saved evidence, to support a conclusion.",
      Analyzing: "Chooses evidence that actually bears on the claim being made (for example, a run where the thing in question was changed).",
      Integrating: "For a claim about how two things work together, picks runs that speak to that relationship, not just to one factor.",
    },
  },
  "3.1": {
    title: "Responding to other points of view",
    cues: {
      Exploring: "Considers two competing ideas, or answers a counterclaim by pointing to a run.",
    },
  },
  "3.2": {
    title: "Relying on evidence over opinion",
    cues: {
      Exploring: "Adds a run as evidence to their own idea.",
      Analyzing: "Without being prompted, backs their own idea or claim with a run or a saved result.",
    },
  },
  "4.1": {
    title: "Predicting from a general idea",
    cues: {
      Exploring: "Predicts what a general statement means for a specific case, runs the simulation, then answers.",
      Analyzing: "Does the same with no help: predicts from a general statement, tests it, and answers.",
    },
  },
  "4.2": {
    title: "Spotting shaky reasoning",
    cues: {
      Exploring: "Disagrees with a common misconception and points to a run that shows otherwise.",
      Analyzing: "Rests an answer on runs that bear on the claim, and not on runs that do not.",
    },
  },
};

// A short title for a kind of evidence (an evidence descriptor's id), for "Example: <title>". A descriptor with no
// title here is titled by its own description.
export const EXAMPLE_TITLE: { readonly [descriptor: string]: string } = {
  "ran-a-set-up": "Running an experiment",
  "ran-pair-differing-in-one-variable": "Comparing runs with one thing changed",
  "ran-pair-differing-in-two-variables": "Comparing runs with two things changed",
  "ran-pair-differing-in-several-variables": "Comparing runs with several things changed",
  "repeated-a-set-up": "Repeating a run",
  "tried-same-change-under-two-circumstances": "Trying the same change under different conditions",
  "returned-to-an-earlier-set-up": "Going back to an earlier set-up",
  "varied-rain-ground-water-and-land-across-runs": "Varying each part of the system",
  "ran-zones-differing-in-one-variable": "Comparing zones with one thing changed",
  "ran-zones-differing-in-two-variables": "Comparing zones with two things changed",
  "ran-zones-differing-in-several-variables": "Comparing zones with several things changed",
  "opened-the-graph": "Reading the graph",
  "opened-a-gauge": "Reading a river gauge",
  "opened-a-second-gauge": "Comparing two river gauges",
  "placed-or-removed-a-levee": "Trying a levee",
  "wondered-about-a-statement": "Saying “I wonder”",
  "ran-after-wondering": "Testing something they wondered about",
  "ran-after-framing-an-idea": "Testing their own idea",
  "cited-runs-for-a-statement": "Pointing to a run when answering",
  "cited-run-bearing-on-claim": "Choosing evidence that fits the claim",
  "tested-statement-before-answering": "Testing a statement before answering",
  "answered-competing-statements": "Weighing competing ideas",
  "disagreed-with-a-misconception-citing-a-run": "Challenging a common misconception",
  "cited-an-earlier-run": "Drawing on an earlier run",
  "cited-a-run-in-the-thinking-box": "Backing their own idea with a run",
  "revised-a-stance-after-a-run": "Changing their answer after new results",
  "wrote-own-question": "Writing their own question",
  "wrote-a-sub-question": "Writing a follow-up question",
  "attached-a-claim-with-evidence": "Making a claim with evidence",
  "attached-a-claim-resting-on-two-or-more-pieces": "Resting a claim on several pieces of evidence",
  "detached-a-claim-after-new-evidence": "Withdrawing a claim after new evidence",
  "made-a-claim-after-investigating": "Turning an idea into a claim once there was evidence",
  "marked-a-claim-still-investigating": "Marking a claim as still being investigated",
  "revised-a-claim-after-new-evidence": "Revising a claim after new evidence",
  "disagreed-with-a-counterclaim-citing-a-run": "Answering a counterclaim with evidence",
  "linked-mechanism-and-effect-with-evidence": "Linking a cause to its effect with evidence",
};

export type Trend = "growing" | "steady" | "uneven" | "too-early";
export const TREND_WORDS: { readonly [T in Trend]: string } = {
  growing: "Growing",
  steady: "Steady",
  uneven: "Uneven",
  "too-early": "Too early to say",
};

export const WORDS = {
  title: "Learning summary",
  researcherLink: "Open the full researcher dashboard",
  empty: "There is no record in this browser for this simulation yet. Open the activity in this browser, do some work, and come back.",
  componentsHeading: "The four parts of critical thinking",
  overTime: "Over time",
  overTimeNote: "One dot per activity, oldest first. A higher dot is a higher level in that activity alone (the best of its pages, each rated by itself). A hollow dot means the activity gave a chance to show the skill and it was not seen; a dash means the activity did not ask for it.",
  example: "Example",
  justNow: "Just now",
  justNowLead: "New evidence from the activity, in the last five minutes.",
  justNowMore: (n: number): string => (n === 1 ? "1 more in the last five minutes" : `${n} more in the last five minutes`),
  justNowGo: "Go to it",
  liveOnlyNote: "There is no skills summary for this simulation yet: nothing interprets its record. What the record is gaining is listed here as it happens.",
  liveOnlyNone: "Nothing new in the last five minutes.",
  liveOnlyTotal: (n: number): string => (n === 1 ? "1 piece of evidence recorded so far." : `${n} pieces of evidence recorded so far.`),
  thenNow: "Then and now",
  earliest: "Earliest example",
  latest: "Most recent example",
  seeOthers: (n: number): string => (n === 1 ? "See 1 other example" : `See ${n} other examples`),
  noExamples: "No examples yet.",
  unaided: "without help",
  aided: "with help from the activity",
  claim: "The student's claim",
  idea: "The student's idea",
  statement: "The statement they answered",
  asWritten: "As the student wrote it (names withheld)",
  evidenceFor: "Evidence attached in support",
  evidenceAgainst: "Evidence attached against",
  evidenceAttached: "Evidence attached",
  runsInvolved: "Runs involved",
  differOnlyIn: "These runs differ only in",
  differIn: "These runs differ in",
  openInDashboard: "See this in the researcher dashboard",
  howToRead: "How to read this page",
  howToReadBody: [
    "Each skill is placed on one of four levels by fixed rules that look at what the student did in the simulation: which runs they made, what they compared, what evidence they attached to their claims. The rules read actions, not the quality of the student's writing.",
    "A level is the best thing the student has shown, not an average. One clear example is enough to reach a level, and trying things out never counts against a student.",
    "“No chance to show it yet” means the activities so far did not ask for that skill. It says nothing about the student.",
    "Levels are provisional and cover these simulation activities only. They are a starting point for a conversation, not a grade.",
  ],
  basis: "This level rests on",
  notShown: "Some levels of this skill can only be judged by reading the student's own writing. This page does not do that, so those levels are never shown here.",
};

export const pageLabel = (page: string): string => {
  const m = /^a(\d+)p(\d+)$/.exec(page);
  if (m) return `Activity ${m[1]}, page ${m[2]}`;
  if (page === "open") return "Open exploration";
  return page;
};
export const pageShort = (page: string): string => {
  const m = /^a(\d+)p(\d+)$/.exec(page);
  return m ? `A${m[1]}·${m[2]}` : page === "open" ? "Open" : page;
};
