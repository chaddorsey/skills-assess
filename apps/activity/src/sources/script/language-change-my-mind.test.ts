// Plan 021, unit T2: a script line can express changeMyMind (the language is table-driven from
// ACTION_SPECS), the schema carries it, and change-my-mind-demo.hazbot parses to the action it names
// with the approved sign words of its statement.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { approvedSignWords } from "../../actions/sign-words";
import { validateRequest } from "../../actions/validate";
import { buildScriptSchema, formatAction, parseScript } from "./language";
import schema from "./schema.json";

const actionsOf = (text: string) => {
  const r = parseScript(text);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.script.steps.flatMap((s) => (s.kind === "action" ? [s.action] : []));
};

describe("changeMyMind in the script language (plan 021, unit T2)", () => {
  it("one line: presenter, sibling, idea, quoted text, entrance; formats back to the same line", () => {
    const line = 'changeMyMind sibling rabbit idea-7 "Wind beats slope" inPlace';
    const [a] = actionsOf(line);
    expect(a).toEqual({ type: "changeMyMind", presenter: "sibling", sibling: "rabbit", idea: "idea-7", text: "Wind beats slope", entrance: "inPlace" });
    expect(formatAction(a!)).toBe(line);
    expect(validateRequest({ source: "script", action: a }).ok).toBe(true);
  });

  it("rejects a malformed line: a presenter other than sibling, an unknown sibling, a bad idea id, a bad or missing entrance", () => {
    for (const line of [
      'changeMyMind hazbot chick idea-1 "t" walkOn',
      'changeMyMind sibling mannequin idea-1 "t" walkOn',
      'changeMyMind sibling chick idea-x "t" walkOn',
      'changeMyMind sibling chick idea-1 "t" fly',
      'changeMyMind sibling chick idea-1 "t"',
    ]) expect(parseScript(line).ok, line).toBe(false);
  });

  it("schema.json names the verb and states its parameters (the checked-in file is buildScriptSchema())", () => {
    const defs = (schema as unknown as { $defs: { verb: { enum: string[] } } }).$defs;
    expect(defs.verb.enum).toContain("changeMyMind");
    expect(JSON.stringify(schema)).toContain('"const":"changeMyMind"');
    expect(JSON.parse(JSON.stringify(buildScriptSchema()))).toEqual(schema);
  });

  it("change-my-mind-demo.hazbot parses on wildfire to one changeMyMind (walkOn) with ST-W-026's approved sign words", () => {
    const text = readFileSync(new URL("../../scripts/change-my-mind-demo.hazbot", import.meta.url), "utf8");
    const actions = actionsOf(text);
    expect(actions).toEqual([
      { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "ST-W-026", text: approvedSignWords("ST-W-026"), entrance: "walkOn" },
    ]);
  });

  it("change-my-mind-in-place.hazbot (amendment 1) parses on wildfire: familyEnter, then changeMyMind inPlace with approved words", () => {
    const text = readFileSync(new URL("../../scripts/change-my-mind-in-place.hazbot", import.meta.url), "utf8");
    const actions = actionsOf(text);
    expect(actions).toEqual([
      { type: "familyEnter", siblings: ["rabbit"] },
      { type: "changeMyMind", presenter: "sibling", sibling: "rabbit", idea: "ST-W-018", text: approvedSignWords("ST-W-018"), entrance: "inPlace" },
    ]);
    for (const a of actions) expect(validateRequest({ source: "script", action: a }).ok, a.type).toBe(true);
  });
});
