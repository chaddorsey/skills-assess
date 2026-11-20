// Every sentence the engine can show (plan amendment 39, as changed by the
// owner's rulings recorded in the plan as amendments 46 and 47, 2026-11-20).
//
// Rules, enforced by words.test.ts:
//  - at most 140 characters;
//  - no verdict of correct or incorrect, no praise of the person;
//  - never the answer: no sentence says what drought, slope, wind or
//    vegetation DOES to a fire (the check is described in words.test.ts);
//  - pointing back to the model: a sentence is about what is on screen;
//  - a thought partner's voice, not a teacher's and not a toddler's;
//  - amendment 47: nothing shown BEFORE the student has set up a comparison
//    of their own (rows 1, 2 and 6, and the card's own controls) uses "test",
//    "compare", "experiment", "control" (as in controlling a variable) or
//    "variable". As written, no sentence in this file uses them at all; the
//    one near miss is the owner's own button "Try out the controls", where
//    "controls" means the simulation's buttons.
//
// WHO SAYS IT (amendment 46): the PAGE. Every sentence here is shown by the
// activity in the card at the top of the thinking region. Hazbot never
// speaks: no `say`, no speech bubble. Hazbot only glances, floats, points,
// pulses, opens the graph and lights a line.
//
// Nothing here is behaviour: constants and one lookup.

export const SENTENCE_MAX_LENGTH = 140;

export interface QuestionOption {
  // Stored as the answer's `choice`.
  readonly id: string;
  readonly label: string;
}

export interface QuestionWords {
  readonly text: string;
  // Two to four statements as buttons. The LAST is always "Something else…",
  // which opens the free-entry line instead of answering (amendment 47).
  readonly options: readonly QuestionOption[];
}

// The option that opens the free-entry line. Never stored as a choice: a
// free-text answer is `{ choice: null, text }`.
export const SOMETHING_ELSE = "else";
const somethingElse: QuestionOption = { id: SOMETHING_ELSE, label: "Something else…" };

// The card's own controls.
export const CARD_WORDS = {
  // The label of the free-entry line.
  freeEntryLabel: "In your own words",
  freeEntrySend: "Send",
  // Closes a question without answering it.
  dismissQuestion: "Not now",
  // Closes a plain sentence.
  dismissSentence: "OK",
  // The card's accessible name.
  regionLabel: "A question for you",
} as const;

export const WORDS = {
  // Row 1 — predict. Rung 6 (ask), the last rung of the row.
  row1: {
    ask: "What do you think will happen when you press Start? Jot it in the box below first.",
  },
  // Row 2 — the first question, and what follows each answer (amendment 47).
  row2: {
    question: {
      text: "What were you trying to find out?",
      options: [
        { id: "explore", label: "Explore what the fire does" },
        { id: "try", label: "Try out the controls" },
        { id: "find-out", label: "Find out what changes how a fire spreads" },
        somethingElse,
      ],
    } satisfies QuestionWords,
    // "explore" or "try": affirm (rung 7), then hold back.
    affirm: "Looking around first makes sense. As you go, watch how the fire moves through each zone.",
    // "find-out": name the gap. Ask first (rung 6), then say it (rung 7).
    nameGapAsk: "Take a look at how each zone is set up. What do you notice?",
    nameGapTell: {
      // The drought page: the zones start identical.
      a2p3: "Both zones are set up exactly the same right now, so nothing between them could make the fires differ.",
      // The terrain page: identical zones are right there; what did not differ is where the sparks went.
      a2p5: "Both sparks started in much the same kind of spot, so nothing between them could make the fires differ.",
    } as { readonly [page: string]: string },
  },
  // Row 3 — a run that changed the page's variable and something else too.
  row3: {
    compareAsk: "Your two zones differ in more than one way. Which difference do you think changed the fire?",
    reasonTell: "When only one thing differs between the zones, you can tell what that one thing does.",
  },
  // Row 4 — the graph. Rungs 1–5 are wordless; rung 6 asks about the lines.
  row4: {
    ask: "Which line climbs faster? What does that tell you about the two zones?",
  },
  // Row 5 — back to the thinking box after a run that bears on it.
  row5: {
    ask: "Look at how each zone burned. Does this change what you think?",
  },
  // Row 6 — the same setup three times running.
  row6: {
    question: {
      text: "You have run the same setup a few times. What are you looking for?",
      options: [
        { id: "same-again", label: "Seeing if it turns out the same each time" },
        { id: "watching", label: "Just watching the fire" },
        { id: "not-sure", label: "Not sure what to change" },
        somethingElse,
      ],
    } satisfies QuestionWords,
    affirm: "Running it again shows how much one fire can vary from the next. Worth knowing before you change anything.",
  },
  // Row 7 — a well-formed investigation: say what the student did, then hold back.
  row7: {
    affirm: "You changed one thing, checked the graph, and came back to your idea. That is how scientists work.",
  },
  // Row 8 — a small fire (plan amendment 44; the owner's words).
  row8: {
    ask: "Fires can turn out differently each time. Would another run make you surer?",
  },
} as const;

export const nameGapTell = (page: string | null): string =>
  (page !== null && WORDS.row2.nameGapTell[page]) || WORDS.row2.nameGapTell.a2p3!;

// Every string a student can be shown, for the words test and for
// docs/completion/E7.md. `early` marks what can appear before the student has
// set up a comparison of their own (amendment 47).
export interface Sentence {
  readonly id: string;
  readonly row: number | null;
  readonly kind: "question" | "option" | "ask" | "tell" | "control";
  readonly early: boolean;
  readonly text: string;
}

export function allSentences(): Sentence[] {
  const out: Sentence[] = [];
  const add = (id: string, row: number | null, kind: Sentence["kind"], early: boolean, text: string) =>
    out.push({ id, row, kind, early, text });
  const question = (id: string, row: number, q: QuestionWords) => {
    add(`${id}.question`, row, "question", true, q.text);
    for (const o of q.options) add(`${id}.option.${o.id}`, row, "option", true, o.label);
  };
  add("row1.ask", 1, "ask", true, WORDS.row1.ask);
  question("row2", 2, WORDS.row2.question);
  add("row2.affirm", 2, "tell", true, WORDS.row2.affirm);
  add("row2.nameGapAsk", 2, "ask", true, WORDS.row2.nameGapAsk);
  for (const [page, text] of Object.entries(WORDS.row2.nameGapTell)) add(`row2.nameGapTell.${page}`, 2, "tell", true, text);
  add("row3.compareAsk", 3, "ask", false, WORDS.row3.compareAsk);
  add("row3.reasonTell", 3, "tell", false, WORDS.row3.reasonTell);
  add("row4.ask", 4, "ask", false, WORDS.row4.ask);
  add("row5.ask", 5, "ask", false, WORDS.row5.ask);
  question("row6", 6, WORDS.row6.question);
  add("row6.affirm", 6, "tell", true, WORDS.row6.affirm);
  add("row7.affirm", 7, "tell", false, WORDS.row7.affirm);
  add("row8.ask", 8, "ask", false, WORDS.row8.ask);
  for (const [id, text] of Object.entries(CARD_WORDS)) add(`card.${id}`, null, "control", true, text);
  return out;
}
