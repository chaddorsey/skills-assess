// Plan 023, unit EC7 (decision D6, layer 1): the model's own verdicts, read from `MessageShown.text` (plan 022 K8) by a
// table of the model's own strings. Pure: no page global, no clock.
//
// The table's strings are those of docs/sims/evolution-readiness/inputs/messages.json (unit EC1: every string literal
// passed to a message box in the pinned model source, verbatim as written in the CoffeeScript), one row per string, in
// that file's order; each maps to exactly one verdict id, or to "none" (a prompt, or a piece of a message another row
// reads). verdicts.test.ts holds the table to messages.json both ways. A model's words are the model's (plan 022 K13);
// they are read here, never shown or quoted as our statements (plan 023 section 4).
//
// How a shown text is matched. The shell's `MessageShown.text` is the message box's words with each <br> as a line
// break, trimmed (shell/log.js `messageText`); the source literal has `<br/>`, `\n` escapes, CoffeeScript's folded
// multi-line strings and `#{...}` interpolations. Both sides are normalised (each <br>, `\n` escape and run of white
// space becomes one space; trimmed), an interpolation matches any words (and is captured), and then:
//  1. a row whose whole literal matches the whole text is the reading;
//  2. otherwise, of the rows whose literal (at least 12 characters) occurs inside the text, a row with a verdict is
//     preferred to a "none" row, then the longest (a message built from several literals, or a literal with a
//     conditional suffix, e.g. five-sunlight-one-plant line 67 + line 66);
//  3. otherwise the text is not known (verdict null, `known: false`): a message the pinned source does not have.
// The incarnation is the page's model (ModelLoaded.model); `mountain-sunlight-variation-chart` loads the model file of
// `mountain-sunlight-variation` and so reads its rows (messages.json `shares_model_file_with`; BG22).
import type { ErIncarnationId } from "@hazbot/contracts";

// The verdicts, each with the outcome it speaks to (null: a moment, not an outcome).
export const ER_VERDICTS = {
  "out-of-seeds": null,
  "right-place-found": "flowers",
  "right-place-not-found": "flowers",
  "all-healthy": "plant-health",
  "some-wilted": "plant-health",
  wilted: "plant-health",
  "wrong-light": "plant-health",
  "offspring-wilted": "plant-health",
  "still-wilted": "plant-health",
  "all-healthy-some-dropped": "plant-health",
  "winter-died": "plants-survive",
  "died-no-seeds": "plants-survive",
  "no-plants-left": "plants-survive",
  "dropped-plant-died": "plants-survive",
  extinct: "plants-survive",
  "extinct-one-side": "plants-survive",
  "extinct-too-fast": "plants-survive",
  "extinct-one-side-too-fast": "plants-survive",
  "survived-slow-change": "plants-survive",
  "rabbit-survived": "animals-survive",
  "rabbit-starved": "animals-survive",
  "rabbits-died-out": "animals-survive",
  "hawks-died-out": "animals-survive",
  "all-animals-died": "animals-survive",
  "caught-none": "rabbits-caught",
  "caught-rabbits": "rabbits-caught",
  "snow-gone": null,
} as const satisfies { readonly [id: string]: string | null };
export type ErVerdictId = keyof typeof ER_VERDICTS;
export const ER_VERDICT_IDS = Object.keys(ER_VERDICTS) as readonly ErVerdictId[];

// The outcomes the verdicts speak to, by id (the starter vocabulary's outcomes include them; S9).
export const ER_VERDICT_OUTCOMES = ["flowers", "plant-health", "plants-survive", "animals-survive", "rabbits-caught"] as const;
export type ErVerdictOutcome = (typeof ER_VERDICT_OUTCOMES)[number];

export interface ErVerdictRow {
  // messages.json's `line_start`.
  readonly line: number;
  // The literal, verbatim as messages.json has it.
  readonly text: string;
  readonly verdict: ErVerdictId | "none";
}

// One row per string of messages.json, by incarnation, in its order. An incarnation with no string has no entry.
export const ER_VERDICT_TABLE: { readonly [M in ErIncarnationId]?: readonly ErVerdictRow[] } = {
  "five-sunlight-one-plant": [
    { line: 49, text: "You ran out of seeds! <br/><br/> Each seed packet only has 20 seeds. <br/>\n                      Press play to start the model and watch your plants grow", verdict: "out-of-seeds" },
    { line: 66, text: " Try planting the rest of your seeds in the other boxes.", verdict: "none" },
    { line: 67, text: "Great! You found the right flower box for the plant.<br/><br/>\n                      Look to see how much sun the plant needs to grow a flower.", verdict: "right-place-found" },
    { line: 73, text: "You haven't yet found out which flower box is right for your plant.<br/><br/>\n                      Try planting the rest of your seeds in the other boxes.", verdict: "right-place-not-found" },
  ],
  "five-water-three-plants": [
    { line: 153, text: "Good job! All your plants are in the right boxes.<br/>Take a picture of your model and continue on.", verdict: "all-healthy" },
    { line: 156, text: "You've got lots of healthy plants, but still a few wilted ones! Can you work out where they should go?", verdict: "some-wilted" },
    { line: 158, text: "You've got lots of healthy plants, but still one wilted one! Can you work out where it should go?", verdict: "some-wilted" },
    { line: 161, text: "Uh oh, ", verdict: "none" },
    { line: 161, text: " of your plants are wilted! Try to find the right environment for them using the Carry button.", verdict: "wilted" },
    { line: 163, text: "Uh oh, one of your plants is wilted! Try to find the right environment for it using the Carry button.", verdict: "wilted" },
  ],
  "field-three-plants-breed-true": [
    { line: 65, text: "Winter has come and snow has fallen. <br/><br/>\n                      All your plants have died. Boo hoo! <br/><br/>\n                      But if they've flowered and dropped seeds maybe baby plants will grow.<br/>\n                      Click 'OK' and let's see what happens.", verdict: "winter-died" },
  ],
  "three-sunlight": [
    { line: 96, text: "You planted your seed in a flowerbox where the light level is wrong for it.\\n", verdict: "wrong-light" },
    { line: 97, text: "It won't make a flower and it won't drop any seeds.", verdict: "none" },
    { line: 170, text: "Your plant wilted and died, and left no seeds so no new plants will grow.\\n Hit 'reset' and try again.", verdict: "died-no-seeds" },
    { line: 172, text: "You have no more plants!\\n If you want to restart, click the Restart button.", verdict: "no-plants-left" },
    { line: 177, text: "Uh oh, you dropped a plant in between the flower boxes and it died!\\n If you want to restart, click the Restart button.", verdict: "dropped-plant-died" },
    { line: 197, text: "Two of the new plants are wilted.\\nUse the Information Tool to look at the plants more closely.\\nDo all the plants have the same leaf size?", verdict: "offspring-wilted" },
    { line: 206, text: "Try moving your wilted plants to different flowerboxes and see what happens.", verdict: "still-wilted" },
    { line: 217, text: "Good job! Each of your plants is in an environment that makes it healthy!\\nIf you want to experiment again, you can reset the model,\\nor you can continue on.", verdict: "all-healthy" },
    { line: 219, text: "Each of your plants is in an environment that makes it healthy!\\nHowever, some of your plants were dropped between flower boxes.\\nIf you want to try again to make all six plants healthy, you can reset the model.", verdict: "all-healthy-some-dropped" },
  ],
  "rabbit-controllable": [
    { line: 139, text: "Congratulations! Your bunny was able to find enough food to live!", verdict: "rabbit-survived" },
    { line: 147, text: "The bunny died because it was not able to find enough food to live. Click Reset and try again!", verdict: "rabbit-starved" },
  ],
  "rabbit-controllable-multi": [
    { line: 152, text: "The bunny died because it was not able to find enough food to live!<br/>", verdict: "rabbit-starved" },
    { line: 153, text: "How long were you able to survive for?<br/>", verdict: "none" },
    { line: 154, text: "How many rabbits are in the field?<br/>", verdict: "none" },
    { line: 155, text: "If you'd like to try again, click Reset.", verdict: "none" },
  ],
  "hawk-controllable": [
    { line: 194, text: "Oh no, you didn't catch any rabbits!<br/>Press Reset to try again, and be sure to click on the rabbits to eat them.", verdict: "caught-none" },
    { line: 196, text: "Good job! You caught #{@numEaten} rabbits!<br/>You caught #{@whiteEaten} white rabbits and #{@brownEaten} brown rabbits.", verdict: "caught-rabbits" },
    { line: 197, text: "Take a picture of the graph. Then continue on.", verdict: "none" },
  ],
  "hawk-rabbit-evolution": [
    { line: 127, text: "All the snow is gone. Look at the graph.<br/>How many white and brown rabbits are left in the field?", verdict: "snow-gone" },
    { line: 177, text: "Uh oh, all the rabbits have died!<br/>Did you add any plants? Reset the model and try it again.", verdict: "rabbits-died-out" },
    { line: 213, text: "Uh oh, all the animals have died!<br/>Was there any food for the rabbits to eat? Reset the model and try it again.", verdict: "all-animals-died" },
    { line: 216, text: "Uh oh, all the hawks have died!<br/>Were there any rabbits for them to eat? Reset the model and try it again.", verdict: "hawks-died-out" },
  ],
  "mountain-sunlight-variation": [
    { line: 138, text: "The plants went extinct. Why did the plants go\\nextinct when the mountains changed quickly?", verdict: "extinct-too-fast" },
    { line: 144, text: "Your plants went extinct. Click reset and try again.", verdict: "extinct" },
    { line: 148, text: "Your plants went extinct on one side. Remember, the challenge is to have flowering plants\\ngrowing on both sides of the mountains. Click reset and try again.", verdict: "extinct-one-side" },
    { line: 154, text: "Your plants went extinct again. The environment changed too quickly.\\nWait a few seasons before you change the mountain height.", verdict: "extinct-too-fast" },
    { line: 158, text: "Half your plants went extinct again. The environment changed too quickly.\\nWait a few seasons before you change the mountain height.", verdict: "extinct-one-side-too-fast" },
    { line: 174, text: "Great job! The mountains grew slowly enough so that the plants could evolve.\\nTake a Snapshot to help answer the question.", verdict: "survived-slow-change" },
    { line: 179, text: "Congratulations! The mountains grew slowly and the plants had time to evolve.\\n Take a Snapshot to help answer the question.\\nThen click reset and try changing the environment quickly. What do you think will happen?", verdict: "survived-slow-change" },
  ],
  "super-model-foxes-open": [
    { line: 187, text: "If you've been able to discover what happens in the model, you can continue on.\\n\\n", verdict: "none" },
    { line: 188, text: "If not, you can keep running the model, or reset it if you want to run a new model.", verdict: "none" },
  ],
  "super-model-no-foxes": [
    { line: 178, text: "If you've been able to discover what happens in the model, you can continue on.\\n\\n", verdict: "none" },
    { line: 179, text: "If not, you can keep running the model, or reset it if you want to run a new model.", verdict: "none" },
  ],
  "hawk-rabbit-snow": [
    { line: 184, text: "Uh oh, all the rabbits have died!<br/>Did you add any plants? Reset the model and try it again.", verdict: "rabbits-died-out" },
    { line: 219, text: "Uh oh, all the animals have died!<br/>Was there any food for the rabbits to eat? Reset the model and try it again.", verdict: "all-animals-died" },
    { line: 222, text: "Uh oh, all the hawks have died!<br/>Were there any rabbits for them to eat? Reset the model and try it again.", verdict: "hawks-died-out" },
  ],
  "hawk-rabbit-brown": [
    { line: 175, text: "Uh oh, all the rabbits have died!<br/>Did you add any plants? Reset the model and try it again.", verdict: "rabbits-died-out" },
    { line: 210, text: "Uh oh, all the animals have died!<br/>Was there any food for the rabbits to eat? Reset the model and try it again.", verdict: "all-animals-died" },
    { line: 213, text: "Uh oh, all the hawks have died!<br/>Were there any rabbits for them to eat? Reset the model and try it again.", verdict: "hawks-died-out" },
  ],
};

// messages.json `shares_model_file_with`: an incarnation whose strings are listed under another's.
export const ER_VERDICT_ALIASES: { readonly [M in ErIncarnationId]?: ErIncarnationId } = {
  "mountain-sunlight-variation-chart": "mountain-sunlight-variation",
};

export const erVerdictRows = (model: ErIncarnationId): readonly ErVerdictRow[] => ER_VERDICT_TABLE[ER_VERDICT_ALIASES[model] ?? model] ?? [];

// One shown text, read.
export interface ErVerdictRead {
  readonly text: string;
  readonly known: boolean;
  // The verdict, "none" for a known prompt, null for an unknown text.
  readonly verdict: ErVerdictId | "none" | null;
  readonly outcome: ErVerdictOutcome | null;
  // The row read (messages.json `line_start`), or null.
  readonly line: number | null;
  // The words an interpolation matched, in order (hawk-controllable: the rabbits caught, white, brown), as numbers
  // where they are numbers.
  readonly values: readonly (string | number)[];
}

const normalise = (s: string): string =>
  s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const INTERPOLATION = /#\{[^}]*\}/g;
const HAS_INTERPOLATION = /#\{[^}]*\}/;

function literalPattern(literal: string): RegExp {
  const n = normalise(literal);
  const parts = n.split(INTERPOLATION).map(escape);
  return new RegExp(`^${parts.join("(.+?)")}$`);
}

const value = (s: string): string | number => (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s);

export function readVerdict(model: ErIncarnationId | null, text: string): ErVerdictRead {
  const unknown: ErVerdictRead = { text, known: false, verdict: null, outcome: null, line: null, values: [] };
  if (model === null) return unknown;
  const rows = erVerdictRows(model);
  const t = normalise(text);
  const of = (row: ErVerdictRow, values: readonly (string | number)[]): ErVerdictRead => ({
    text,
    known: true,
    verdict: row.verdict,
    outcome: row.verdict === "none" ? null : ER_VERDICTS[row.verdict],
    line: row.line,
    values,
  });
  for (const row of rows) {
    const m = literalPattern(row.text).exec(t);
    if (m) return of(row, m.slice(1).map(value));
  }
  const inside = rows
    .map((row) => ({ row, lit: normalise(row.text) }))
    .filter(({ lit }) => lit.length >= 12 && !HAS_INTERPOLATION.test(lit) && t.includes(lit))
    .sort((a, b) => Number(a.row.verdict === "none") - Number(b.row.verdict === "none") || b.lit.length - a.lit.length);
  return inside.length > 0 ? of(inside[0]!.row, []) : unknown;
}
