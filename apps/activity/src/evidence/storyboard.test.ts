// Plan 025, round 5, SB-record (unit SB-R; docs/completion/025-SBR.md): the `storyboard` entry's check
// (evidence/storyboard.ts), on append (createRecord) and on import (parseJsonl), as the other kinds are checked; its
// fixed key order; its place among the kinds.
import { describe, expect, it } from "vitest";
import { EVIDENCE_KINDS, STORYBOARD_ENTRY_MAX_CHARS, type EvidenceDraft } from "@hazbot/contracts";
import { createRecord } from "./record";
import { createMemoryStore } from "./store";
import { exportJsonl, parseJsonl } from "./export";
import { storyboardLinkProblem, storyboardProblem } from "./storyboard";

const CUR = "geo-flood-678";
const DOC = { version: 1, pages: [{ id: "page-1", title: "", blocks: [] }], active: "page-1", drawer: [] };
const create = { kind: "storyboard", curriculum: CUR, op: "create", doc: DOC } as unknown as EvidenceDraft;
const draft = (x: Record<string, unknown>): EvidenceDraft => ({ kind: "storyboard", curriculum: CUR, ...x }) as unknown as EvidenceDraft;
let t = 0;
const record = () => createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "sbr" });

describe("the storyboard kind", () => {
  it("sits after `attachment` and before `replay`; `cmm-turn` stays right after `replay`", () => {
    expect(EVIDENCE_KINDS.indexOf("storyboard")).toBe(EVIDENCE_KINDS.indexOf("attachment") + 1);
    expect(EVIDENCE_KINDS.indexOf("replay")).toBe(EVIDENCE_KINDS.indexOf("storyboard") + 1);
    expect(EVIDENCE_KINDS.indexOf("cmm-turn")).toBe(EVIDENCE_KINDS.indexOf("replay") + 1);
  });

  it("is appended in its fixed key order, after the stamps, and reads back from the file unchanged", () => {
    const r = record();
    r.append(create);
    const e = r.append({ index: 0, block: { text: "Hi", kind: "text", id: "text-1" }, via: "typing", page: "page-1", op: "block-insert", curriculum: CUR, kind: "storyboard" } as unknown as EvidenceDraft);
    expect(Object.keys(e)).toEqual(["seq", "at", "rung", "kind", "curriculum", "op", "page", "index", "block", "via"]);
    expect(e.at).toBe(t);
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
  });

  it("every other kind passes untouched", () => {
    expect(storyboardProblem({ kind: "note", item: "x" })).toBeNull();
    expect(storyboardLinkProblem({ kind: "note" }, [])).toBeNull();
  });
});

describe("refused on append, with a reason", () => {
  const refuse = (x: EvidenceDraft, withCreate = true): string => {
    const r = record();
    if (withCreate) r.append(create);
    try {
      r.append(x);
    } catch (err) {
      return (err as Error).message;
    }
    return "appended";
  };
  const art = { id: "art-1", kind: "artifact", item: "item-1", views: ["graph:area"], flipped: false, annotations: [[]] };

  it("an op before the curriculum's `create`, and a second `create`", () => {
    expect(refuse(draft({ op: "page-select", page: "page-1" }), false)).toContain("no storyboard of geo-flood-678 was created");
    expect(refuse(create)).toContain("already created");
    // Another curriculum has its own `create`.
    expect(refuse({ ...(create as object), curriculum: "wildfire-830" } as EvidenceDraft)).toBe("appended");
  });

  it("an unknown op, a missing or extra field, a bad curriculum", () => {
    expect(refuse(draft({ op: "page-flip", page: "page-1" }))).toContain("op is not one of");
    expect(refuse(draft({ op: "text", block: "t" }))).toContain('field "text" is missing');
    expect(refuse(draft({ op: "text", block: "t", text: "x", extra: 1 }))).toContain('field "extra" is not part of it');
    expect(refuse({ kind: "storyboard", curriculum: "a b", op: "page-select", page: "p" } as unknown as EvidenceDraft)).toContain("curriculum");
  });

  it("indexes, ids, items, vias and page orders", () => {
    expect(refuse(draft({ op: "block-move", block: "b", index: -1 }))).toContain("block-move");
    expect(refuse(draft({ op: "block-remove", block: " " }))).toContain("not an id");
    expect(refuse(draft({ op: "drawer-add", item: { kind: "picture", ref: "x" }, index: 0 }))).toContain("item is not");
    expect(refuse(draft({ op: "block-insert", page: "page-1", index: 0, block: { id: "t", kind: "text", text: "" }, via: "magic" }))).toContain("via");
    expect(refuse(draft({ op: "page-order", pages: ["a", "a"] }))).toContain("distinct");
  });

  it("blocks with exactly their fields; shapes with a tool, points in 0..1 and a colour", () => {
    expect(refuse(draft({ op: "block-update", block: { id: "t", kind: "text", text: "x", font: "big" } }))).toContain('"font"');
    expect(refuse(draft({ op: "block-update", block: { ...art, views: [] } }))).toContain("views");
    expect(refuse(draft({ op: "drawing", block: "art-1", view: "graph:area", shapes: [{ id: "s", tool: "spray", points: [], color: "#000" }] }))).toContain("tool");
    expect(refuse(draft({ op: "drawing", block: "art-1", view: "graph:area", shapes: [{ id: "s", tool: "pen", points: [[0.5, 1.2]], color: "#000" }] }))).toContain("0..1");
    expect(refuse(draft({ op: "drawing", block: "art-1", view: "graph:area", shapes: [{ id: "s", tool: "pen", points: [[0.5, 0.2]], color: "" }] }))).toContain("colour");
    expect(refuse(draft({ op: "artifact", block: "art-1", views: ["graph:area"], flipped: false, annotations: [[]], moment: "noon" }))).toContain("moment");
    expect(refuse(draft({ op: "artifact", block: "art-1", views: ["graph:area"], flipped: false, annotations: [[]] }))).toBe("appended");
    expect(refuse(draft({ op: "block-update", block: { ...art, drawings: { "graph:area": [{ id: "s", tool: "callout", points: [[0, 0], [1, 1]], color: "#000", text: "here" }] }, moment: null } }))).toBe("appended");
  });

  it("a document that is not one", () => {
    expect(refuse({ ...(create as object), doc: { ...DOC, active: "page-9" } } as unknown as EvidenceDraft, false)).toContain("active page");
    expect(refuse({ ...(create as object), doc: { ...DOC, pages: [] } } as unknown as EvidenceDraft, false)).toContain("no pages");
  });

  it("an entry over STORYBOARD_ENTRY_MAX_CHARS", () => {
    const text = "x".repeat(STORYBOARD_ENTRY_MAX_CHARS);
    expect(refuse(draft({ op: "text", block: "t", text }))).toContain(`the limit is ${STORYBOARD_ENTRY_MAX_CHARS}`);
  });
});

describe("refused on import, naming its line", () => {
  it("an op with no `create` before it in the file", () => {
    const line = JSON.stringify({ seq: 1, at: 1, rung: null, kind: "storyboard", curriculum: CUR, op: "page-select", page: "page-1" });
    expect(() => parseJsonl(line + "\n")).toThrow(/line 1: storyboard entry refused: no storyboard/);
  });
  it("a malformed op", () => {
    const lines = [
      JSON.stringify({ seq: 1, at: 1, rung: null, kind: "storyboard", curriculum: CUR, op: "create", doc: DOC }),
      JSON.stringify({ seq: 2, at: 2, rung: null, kind: "storyboard", curriculum: CUR, op: "text", block: "t", text: 5 }),
    ];
    expect(() => parseJsonl(lines.join("\n") + "\n")).toThrow(/line 2: storyboard entry refused: text is not/);
  });
});
