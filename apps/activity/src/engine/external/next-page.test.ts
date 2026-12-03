// Plan 009, unit M5 (the owner's ruling 13): the page change and the engine.
//  - `Engine.nextPage()` is an explicit call: it dispatches `nextPage` as
//    source `rules` (tier `edit`, on for `rules` by default).
//  - No policy row and no rule of the engine's own fires it.
//  - A recorded proposal (source `model`) can carry it in the existing
//    `actions` form, and under DEFAULT_PERMISSIONS (edit off for `model`) it is
//    refused `not-permitted`: one `action-rejected`, nothing dispatched.
//    Letting a model fire it needs the owner to grant `model` the edit tier
//    (or a narrower permission); not decided (docs/completion/009-M5.md).
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ENGINE_TIMING } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecordedProposer } from "./recorded";
import { FAIR, FLAT_1_RESULT, guardNetwork, load, runFor, sparks } from "./world.testkit";

guardNetwork();

const ENGINE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("Engine.nextPage: an explicit call, source rules", () => {
  it("dispatches nextPage as source rules, recorded as action-dispatched", async () => {
    const w = load({ policy: false, statements: true });
    const before = w.record.entries().at(-1)!.seq;
    const out = await w.engine.nextPage().accepted;
    expect(out.ok).toBe(true);
    expect(w.record.entries().filter((e) => e.seq > before)).toEqual([
      expect.objectContaining({ kind: "action-dispatched", source: "rules", action: { type: "nextPage" } }),
    ]);
    expect(w.requests).toEqual([{ source: "rules", action: { type: "nextPage" } }]);
  });
});

describe("no rule of the engine's own fires nextPage", () => {
  it("with the policy and the statement row on, through three completed runs and long waits, nothing asks for nextPage", async () => {
    const w = load({ statements: true });
    for (let i = 0; i < 3; i++) {
      sparks(w);
      await runFor(w, FAIR, FLAT_1_RESULT);
      await w.clock.advance(10 * 60_000);
    }
    expect(w.of("student-event").filter((e) => e.name === "SimulationEnded")).toHaveLength(3);
    expect(w.actions().filter((a) => a.type === "nextPage")).toEqual([]);
    expect(w.record.entries().filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && (e.action as { type?: string } | null)?.type === "nextPage")).toEqual([]);
  });

  it("in the engine's code, the only place naming nextPage is Engine.nextPage in index.ts (no policy row, no ladder rung)", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = path.join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (p.endsWith(".ts") && !p.endsWith(".test.ts") && !p.endsWith(".testkit.ts")) files.push(p);
      }
    };
    walk(ENGINE_DIR);
    const naming = files.filter((f) => readFileSync(f, "utf8").includes('"nextPage"')).map((f) => path.relative(ENGINE_DIR, f));
    expect(naming).toEqual(["index.ts"]);
    const index = readFileSync(path.join(ENGINE_DIR, "index.ts"), "utf8");
    expect(index.match(/"nextPage"/g)).toHaveLength(1);
    expect(index).toContain('nextPage() {\n      return opts.dispatch({ source: "rules", action: { type: "nextPage" } });');
  });
});

describe("a recorded proposal carrying nextPage (source model), under the default permissions", () => {
  it("is carried by the existing actions form and refused not-permitted: one action-rejected, nothing dispatched", async () => {
    const w = load({ policy: false, statements: true });
    const before = w.record.entries().at(-1)!.seq;
    const result = await w.external.propose({ actions: [{ type: "nextPage" }] });
    expect(result).toMatchObject({ ok: false, form: "actions", stage: "dispatcher", code: "not-permitted" });
    expect(w.record.entries().filter((e) => e.seq > before)).toEqual([
      expect.objectContaining({ kind: "action-rejected", source: "model", action: { type: "nextPage" }, code: "not-permitted", reason: "nextPage is in the edit tier, which is off for the model source" }),
    ]);
    expect(w.requests).toEqual([]);
  });

  it("replayed as a recorded item on the first run's end: the same single refusal", async () => {
    const w = load({ policy: false, statements: true });
    const p = createRecordedProposer({
      record: w.record,
      external: w.external,
      items: [{ when: "run-ended", index: 1, proposal: { actions: [{ type: "nextPage" }] } }],
      schedule: w.clock.schedule,
      debounceMs: ENGINE_TIMING.debounceMs,
    });
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(ENGINE_TIMING.debounceMs + 1);
    expect(p.status()).toMatchObject({ fired: 1, results: [{ when: "run-ended", index: 1, result: { ok: false, code: "not-permitted" } }] });
    expect(w.of("action-rejected")).toEqual([expect.objectContaining({ source: "model", action: { type: "nextPage" }, code: "not-permitted" })]);
    expect(w.of("action-dispatched")).toEqual([]);
  });
});
