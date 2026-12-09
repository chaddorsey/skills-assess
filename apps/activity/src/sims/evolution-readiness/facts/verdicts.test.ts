// Plan 023, unit EC7 (decision D6; section 8, EC7 "Done when"): the verdict table against
// docs/sims/evolution-readiness/inputs/messages.json, both ways.
//  - every string of messages.json maps to exactly one verdict id or to "none" (one row per string, in order; the row
//    reads its own literal back);
//  - the table has no string that is not in messages.json (for its incarnation).
// And the matcher reads what the shell logs (shell/log.js `messageText`: each <br> a line break, trimmed), with the
// model's interpolations and conditional suffixes.
import { readFileSync } from "node:fs";
import { ER_INCARNATION_IDS, type ErIncarnationId } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ROOT } from "../../../evidence/frames.testkit";
import { ER_VERDICT_ALIASES, ER_VERDICT_IDS, ER_VERDICT_OUTCOMES, ER_VERDICT_TABLE, ER_VERDICTS, erVerdictRows, readVerdict } from "./verdicts";

interface Messages {
  readonly incarnations: { readonly [id: string]: { readonly strings: readonly { readonly line_start: number; readonly text: string }[]; readonly shares_model_file_with?: string } };
}
const MESSAGES = JSON.parse(readFileSync(new URL("docs/sims/evolution-readiness/inputs/messages.json", ROOT), "utf8")) as Messages;

describe("the verdict table (plan 023 D6, unit EC7)", () => {
  it("messages.json lists every incarnation, and the table's incarnations are messages.json's with strings", () => {
    expect(Object.keys(MESSAGES.incarnations).sort()).toEqual([...ER_INCARNATION_IDS].sort());
    const withStrings = Object.entries(MESSAGES.incarnations).filter(([, v]) => v.strings.length > 0).map(([k]) => k).sort();
    expect(Object.keys(ER_VERDICT_TABLE).sort()).toEqual(withStrings);
  });

  it("every string of messages.json maps to exactly one verdict id or to none", () => {
    for (const [inc, v] of Object.entries(MESSAGES.incarnations)) {
      const rows = ER_VERDICT_TABLE[inc as ErIncarnationId] ?? [];
      expect(rows.map((r) => [r.line, r.text]), inc).toEqual(v.strings.map((s) => [s.line_start, s.text]));
      for (const r of rows) {
        expect([...ER_VERDICT_IDS, "none"], `${inc} line ${r.line}`).toContain(r.verdict);
        expect(rows.filter((x) => x.text === r.text), `${inc} line ${r.line}`).toHaveLength(1);
        // The row reads its own literal back.
        expect(readVerdict(inc as ErIncarnationId, r.text).verdict, `${inc} line ${r.line}`).toBe(r.verdict);
      }
    }
  });

  it("the table has no string that is not in messages.json", () => {
    for (const [inc, rows] of Object.entries(ER_VERDICT_TABLE)) {
      const strings = MESSAGES.incarnations[inc]!.strings.map((s) => s.text);
      for (const r of rows!) expect(strings, inc).toContain(r.text);
    }
  });

  it("an incarnation that shares another's model file reads that one's rows (messages.json shares_model_file_with)", () => {
    for (const [inc, v] of Object.entries(MESSAGES.incarnations)) {
      if (v.shares_model_file_with) expect(ER_VERDICT_ALIASES[inc as ErIncarnationId], inc).toBe(v.shares_model_file_with);
    }
    for (const [inc, to] of Object.entries(ER_VERDICT_ALIASES)) expect(MESSAGES.incarnations[inc]!.shares_model_file_with).toBe(to);
    expect(erVerdictRows("mountain-sunlight-variation-chart")).toBe(erVerdictRows("mountain-sunlight-variation"));
  });

  it("every verdict is used by a row, and every outcome is spoken to by a verdict", () => {
    const used = new Set(Object.values(ER_VERDICT_TABLE).flatMap((rows) => rows!.map((r) => r.verdict)));
    for (const id of ER_VERDICT_IDS) expect(used, id).toContain(id);
    expect([...new Set(Object.values(ER_VERDICTS).filter((o) => o !== null))].sort()).toEqual([...ER_VERDICT_OUTCOMES].sort());
  });
});

describe("reading what the shell logs", () => {
  it("line breaks for <br/> and \\n, CoffeeScript's folded lines, trimmed", () => {
    expect(readVerdict("hawk-rabbit-evolution", "All the snow is gone. Look at the graph.\nHow many white and brown rabbits are left in the field?")).toMatchObject({ known: true, verdict: "snow-gone", outcome: null, line: 127 });
    expect(readVerdict("mountain-sunlight-variation-chart", "Great job! The mountains grew slowly enough so that the plants could evolve.\nTake a Snapshot to help answer the question.").verdict).toBe("survived-slow-change");
    expect(readVerdict("field-three-plants-breed-true", "Winter has come and snow has fallen. \n\n All your plants have died. Boo hoo! \n\n But if they've flowered and dropped seeds maybe baby plants will grow.\n Click 'OK' and let's see what happens.").verdict).toBe("winter-died");
  });

  it("an interpolation matches any words and is captured", () => {
    expect(readVerdict("hawk-controllable", "Good job! You caught 7 rabbits!\nYou caught 2 white rabbits and 5 brown rabbits.")).toMatchObject({ verdict: "caught-rabbits", outcome: "rabbits-caught", values: [7, 2, 5] });
  });

  it("a message built from several literals, or with a conditional suffix, reads the row with a verdict", () => {
    expect(readVerdict("five-sunlight-one-plant", "Great! You found the right flower box for the plant.\n\n Look to see how much sun the plant needs to grow a flower. Try planting the rest of your seeds in the other boxes.").verdict).toBe("right-place-found");
    expect(readVerdict("five-water-three-plants", "Uh oh, 4 of your plants are wilted! Try to find the right environment for them using the Carry button.").verdict).toBe("wilted");
    expect(readVerdict("rabbit-controllable-multi", "The bunny died because it was not able to find enough food to live!\nHow long were you able to survive for?\nHow many rabbits are in the field?\nIf you'd like to try again, click Reset.").verdict).toBe("rabbit-starved");
  });

  it("a text the model does not have, or no model, is not known", () => {
    expect(readVerdict("hawk-rabbit-evolution", "Hello there.")).toMatchObject({ known: false, verdict: null, outcome: null, line: null });
    expect(readVerdict("five-sunlight-three-plants", "Great job!").known).toBe(false);
    expect(readVerdict(null, "All the snow is gone.").known).toBe(false);
  });
});
