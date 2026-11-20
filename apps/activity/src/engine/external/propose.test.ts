// Plan Unit E8: proposals from an external source, through the REAL ladder
// and the real record, with a fake dispatcher that keeps the dispatcher's
// contract and a fake clock.
import { describe, expect, it } from "vitest";
import { ENGINE_BUDGET, ENGINE_TIMING, LADDER_WAIT_MS, PROPOSAL_REJECTIONS, type ActionRequest } from "@hazbot/contracts";
import { createLadder, type LadderDispatchHandle } from "../ladder/index";
import { WORDS, allSentences } from "../policy/words";
import { BANNED_PHRASES, checkWords } from "./rules";
import { validateProposal } from "./propose";
import { FAIR, RESULTS, fakeClock, guardNetwork, load, runFor, sparks, type World } from "./world.testkit";

guardNetwork();

const { FLAT_1, MEDIUM } = RESULTS;
const QUIET = ENGINE_BUDGET.minQuietIntervalMs;
const NOTICE = { intent: { name: "notice", target: "graph-tab", rung: 1, series: "zone2" } } as const;
const rejections = (w: World) => w.of("action-rejected");

describe("an intent proposal goes through the same ladder as the policy's own decision", () => {
  it("a notice on the graph tab produces exactly the actions the ladder produces for the policy's decision (row 4's)", async () => {
    // The policy's own call, as engine/index.ts makes it for row 4: fade, ceiling 6, the row's words by the page.
    // A bare ladder over its own fake dispatcher, started the way the policy starts it.
    const clockA = fakeClock();
    const worldA = load({ policy: false });
    const requestsA: ActionRequest[] = [];
    const ladderA = createLadder({
      dispatch: (request): LadderDispatchHandle => {
        requestsA.push(request);
        const p = Promise.resolve({ ok: true as const, seq: requestsA.length });
        return { accepted: p, completed: p };
      },
      append: (d) => worldA.record.append(d),
      subscribe: () => () => undefined,
      now: clockA.now,
      schedule: clockA.schedule,
      history: [],
      card: { show: () => undefined, clear: () => undefined },
    });
    const started = ladderA.start(
      { name: "notice", target: "graph-tab", rung: 1, series: "zone2" },
      { fade: true, ceiling: 6, source: "rules", ask: { presenter: "activity", text: WORDS.row4.ask } },
    );
    expect(started).toMatchObject({ ok: true, rung: 1 });
    await clockA.advance(180_000);

    // The proposal, in a world of its own (policy off), the same intent and words.
    const w = load({ policy: false });
    const r = await w.external.propose({ ...NOTICE, words: WORDS.row4.ask });
    expect(r).toMatchObject({ ok: true, form: "intent", rung: 1 });
    await w.clock.advance(180_000);

    // The ladder's actions on the target: identical, up to who chose them.
    const climb = (rs: readonly ActionRequest[]) => rs.map((x) => x.action).filter((a) => a.type !== "goHome");
    expect(climb(w.requests).length).toBeGreaterThan(3);
    expect(climb(w.requests)).toEqual(climb(requestsA));
    expect(climb(w.requests).map((a) => a.type)).toEqual(expect.arrayContaining(["openGraph", "highlightGraph"]));
    // Every action of the proposal's episode is source `model`; the policy's were `rules`.
    expect(w.requests.every((x) => x.source === "model")).toBe(true);
    expect(requestsA.every((x) => x.source === "rules")).toBe(true);
    // The supports carry the same rungs and the words the page showed, source `model`.
    const supports = w.supports("graph-tab");
    expect(supports.map((s) => s.ladderRung)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(supports.every((s) => s.source === "model")).toBe(true);
    expect(supports.at(-1)).toMatchObject({ ladderRung: 6, words: WORDS.row4.ask });
    // The page asked, not Hazbot: the card shows it, nothing was said or put in the prompt area.
    expect(w.card).toContainEqual({ sentence: WORDS.row4.ask });
    expect(w.actions().some((a) => a.type === "say" || a.type === "setPrompt")).toBe(false);
    // After the episode Hazbot goes home, under the model's own source.
    expect(w.requests.at(-1)).toEqual({ source: "model", action: { type: "goHome" } });
  });

  it("an accepted intent leaves its record in the ladder's own entries (no entry of ours)", async () => {
    const w = load({ policy: false });
    await w.external.propose(NOTICE);
    expect(w.of("support")).toMatchObject([{ intent: "notice", target: "graph-tab", ladderRung: 1, source: "model" }]);
    expect(w.of("intent-refused")).toEqual([]);
    expect(rejections(w)).toEqual([]);
  });

  it("the built-in policy is off when asked: a fair run starts nothing by itself; with the policy on it does", async () => {
    const off = load({ policy: false });
    sparks(off);
    await runFor(off, FAIR, [FLAT_1, MEDIUM]);
    await off.clock.advance(2 * QUIET);
    expect(off.supports()).toEqual([]);
    expect(off.of("elicitation")).toEqual([]);
    expect(off.requests).toEqual([]);
    expect(off.engine.status()).toMatchObject({ active: true });

    const on = load();
    sparks(on);
    await runFor(on, FAIR, [FLAT_1, MEDIUM]);
    await on.clock.advance(ENGINE_TIMING.debounceMs + QUIET);
    expect(on.supports().length + on.of("elicitation").length).toBeGreaterThan(0);
  });
});

describe("specific actions go through the dispatcher as source `model`", () => {
  it("accepted actions are dispatched in order, as `model`", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose({ actions: [{ type: "lookAt", target: { kind: "anchor", id: "start-button" } }, { type: "pulse", anchor: "start-button" }] });
    expect(r).toMatchObject({ ok: true, form: "actions" });
    expect(w.requests).toEqual([
      { source: "model", action: { type: "lookAt", target: { kind: "anchor", id: "start-button" } } },
      { source: "model", action: { type: "pulse", anchor: "start-button" } },
    ]);
    expect(w.of("action-dispatched").map((e) => e.source)).toEqual(["model", "model"]);
  });

  it("a proposal containing operate is rejected not-permitted, and the rejection is in the record", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose({ actions: [{ type: "operate", anchor: "start-button" }] });
    expect(r).toMatchObject({ ok: false, form: "actions", stage: "dispatcher", code: "not-permitted" });
    expect(rejections(w)).toMatchObject([{ source: "model", code: "not-permitted", action: { type: "operate", anchor: "start-button" } }]);
    expect(rejections(w)[0]!.reason).toContain("operate");
    expect(w.requests).toEqual([]);
  });

  it("the proposal is all or nothing: a valid action beside an operate does not run", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose({ actions: [{ type: "pulse", anchor: "start-button" }, { type: "operate", anchor: "start-button" }] });
    expect(r).toMatchObject({ ok: false, code: "not-permitted" });
    expect(w.requests).toEqual([]);
    expect(w.of("action-dispatched")).toEqual([]);
    expect(rejections(w)).toHaveLength(1);
  });

  it("gate-tier and edit-tier actions are not-permitted for the model source, and recorded", async () => {
    const w = load({ policy: false });
    for (const action of [
      { type: "cover", anchor: "start-button" },
      { type: "setPrompt", presenter: "activity", text: "Hello" },
      { type: "clearPrompt" },
    ]) {
      const r = await w.external.propose({ actions: [action] });
      expect(r, JSON.stringify(action)).toMatchObject({ ok: false, code: "not-permitted" });
    }
    expect(rejections(w).map((e) => e.code)).toEqual(["not-permitted", "not-permitted", "not-permitted"]);
    expect(w.requests).toEqual([]);
  });

  it("a say is refused by Hazbot-does-not-speak, whoever the presenter, and recorded", async () => {
    const w = load({ policy: false });
    for (const presenter of ["hazbot", "activity"]) {
      const r = await w.external.propose({ actions: [{ type: "say", presenter, text: "Look at the graph." }] });
      expect(r).toMatchObject({ ok: false, stage: "proposal", code: "hazbot-speech" });
    }
    expect(rejections(w).map((e) => e.code)).toEqual(["refused", "refused"]);
    expect(rejections(w)[0]!.reason).toMatch(/^hazbot-speech:/);
    expect(w.requests).toEqual([]);
  });

  it("an invalid action is handed to the dispatcher, which records why", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose({ actions: [{ type: "teleport" }] });
    expect(r).toMatchObject({ ok: false, stage: "dispatcher", code: "unknown-type" });
    expect(rejections(w)).toMatchObject([{ source: "model", code: "unknown-type" }]);
  });
});

describe("a malformed proposal is rejected, naming what is wrong, and recorded", () => {
  const expectRecorded = (w: World, code: keyof typeof PROPOSAL_REJECTIONS) => {
    const all = rejections(w);
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ source: "model", code: PROPOSAL_REJECTIONS[code] });
    expect(all[0]!.reason.startsWith(`${code}:`)).toBe(true);
    expect(w.requests).toEqual([]);
    expect(w.supports()).toEqual([]);
  };

  it("an unknown intent is rejected naming it", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose({ intent: { name: "frobnicate", target: "graph-tab", rung: 1 } });
    expect(r).toMatchObject({ ok: false, stage: "proposal", code: "unknown-intent" });
    expect(r.ok === false && r.reason).toContain('"frobnicate"');
    expectRecorded(w, "unknown-intent");
    expect(rejections(w)[0]!.reason).toContain('"frobnicate"');
    expect(rejections(w)[0]!.action).toMatchObject({ proposal: { intent: { name: "frobnicate" } } });
  });

  it("an unknown target is rejected naming it", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose({ intent: { name: "notice", target: "the-moon", rung: 1 } });
    expect(r).toMatchObject({ ok: false, code: "unknown-target" });
    expect(r.ok === false && r.reason).toContain('"the-moon"');
    expectRecorded(w, "unknown-target");
  });

  it("a proposal with both intent and actions is rejected", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose({ ...NOTICE, actions: [{ type: "goHome" }] });
    expect(r).toMatchObject({ ok: false, code: "both-forms" });
    expectRecorded(w, "both-forms");
  });

  it("a proposal with neither is rejected", async () => {
    const w = load({ policy: false });
    for (const input of [{}, { words: "Look here." }]) {
      expect(await w.external.propose(input)).toMatchObject({ ok: false, code: expect.stringMatching(/^(neither-form)$/) });
    }
    expect(rejections(w)).toHaveLength(2);
  });

  it("other malformed shapes are rejected without throwing", async () => {
    const w = load({ policy: false });
    const cases: [unknown, string][] = [
      [null, "not-an-object"],
      ["notice", "not-an-object"],
      [[1], "not-an-object"],
      [{ intent: { name: "notice", target: "graph-tab" } }, "invalid-intent"],
      [{ intent: { name: "notice", target: "graph-tab", rung: 9 } }, "invalid-intent"],
      [{ intent: { name: "notice", target: "graph-tab", rung: 1.5 } }, "invalid-intent"],
      [{ intent: { name: "notice", target: "graph-tab", rung: 1, series: "zone9" } }, "invalid-intent"],
      [{ intent: { name: "notice", target: "graph-tab", rung: 1, extra: 1 } }, "invalid-intent"],
      [{ intent: "notice" }, "invalid-intent"],
      [{ intent: { name: 7, target: "graph-tab", rung: 1 } }, "unknown-intent"],
      [{ ...NOTICE, source: "rules" }, "unknown-key"],
      [{ actions: [] }, "no-actions"],
      [{ actions: "pulse" }, "no-actions"],
      [{ actions: Array.from({ length: 9 }, () => ({ type: "goHome" })) }, "too-many-actions"],
      [{ actions: [{ type: "goHome" }], words: "Hello there." }, "words-without-intent"],
    ];
    for (const [input, code] of cases) {
      const r = await w.external.propose(input);
      expect(r, JSON.stringify(input)).toMatchObject({ ok: false, stage: "proposal", code });
    }
    expect(rejections(w)).toHaveLength(cases.length);
    expect(w.requests).toEqual([]);
  });

  it("never throws, whatever it is handed", async () => {
    const w = load({ policy: false });
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const hostile = {
      get intent(): unknown {
        throw new Error("boom");
      },
    };
    for (const input of [undefined, 1n, Symbol("x"), () => 1, circular, hostile, new Proxy({}, { get() { throw new Error("trap"); }, ownKeys() { throw new Error("trap"); } })]) {
      const r = await w.external.propose(input);
      expect(r.ok).toBe(false);
    }
    expect(w.requests).toEqual([]);
  });
});

describe("words with an intent are checked in code, and shown by the page", () => {
  const withWords = (words: unknown, intent = { name: "affirm", target: "thinking-box", rung: 7 }) => ({ intent, words });

  it("words that break a rule are rejected with the rule named, and recorded", async () => {
    const w = load({ policy: false });
    const cases: [string, string][] = [
      ["x".repeat(141), "length"],
      ["That is correct.", "verdict"],
      ["Good job, well done.", "verdict"],
      ["Try a fair test of it.", "steering"],
      ["Compare the two zones.", "steering"],
      ["Drier ground burns faster.", "answer"],
      ["", "empty"],
      [" padded ", "empty"],
    ];
    for (const [words, rule] of cases) {
      const r = await w.external.propose(withWords(words));
      expect(r, words).toMatchObject({ ok: false, stage: "proposal", code: "invalid-words", rule });
      expect(r.ok === false && r.reason).toContain(`"${rule}"`);
    }
    expect(await w.external.propose(withWords(42))).toMatchObject({ ok: false, code: "invalid-words", rule: "empty" });
    expect(rejections(w)).toHaveLength(cases.length + 1);
    expect(rejections(w)[0]!.reason).toMatch(/^invalid-words: rule "length"/);
    expect(w.supports()).toEqual([]);
    expect(w.card).toEqual([]);
  });

  it("the steering ban lifts once the student has varied a zone in a completed run", async () => {
    const w = load({ policy: false });
    expect(await w.external.propose(withWords("Try a fair test of it."))).toMatchObject({ ok: false, rule: "steering" });
    sparks(w);
    await runFor(w, FAIR, [FLAT_1, MEDIUM]);
    await w.clock.advance(ENGINE_TIMING.debounceMs);
    const r = await w.external.propose(withWords("Try a fair test of it."));
    expect(r).toMatchObject({ ok: true, form: "intent", rung: 7 });
    expect(w.supports()).toMatchObject([{ intent: "affirm", ladderRung: 7, source: "model", words: "Try a fair test of it." }]);
  });

  it("good words are shown by the page at rung 7 (a start there) or rung 6, and by no one else", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose(withWords("You looked at the graph, then came back to your idea."));
    expect(r).toMatchObject({ ok: true, rung: 7 });
    expect(w.card).toEqual([{ sentence: "You looked at the graph, then came back to your idea." }]);
    expect(w.requests.filter((x) => x.action.type === "say" || x.action.type === "setPrompt")).toEqual([]);
    expect(w.supports()[0]).toMatchObject({ words: "You looked at the graph, then came back to your idea." });
  });

  it("the words check agrees with the policy's own: every sentence the policy can show passes it, and its list is the words test's list", async () => {
    for (const s of allSentences()) expect(checkWords(s.text, { steering: true }), s.id).toEqual({ ok: true });
    const source = (await import("node:fs")).readFileSync(new URL("../policy/words.test.ts", import.meta.url), "utf8");
    const block = /const BANNED_PHRASES = \[([^\]]*)\]/.exec(source)![1]!;
    const theirs = [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect([...BANNED_PHRASES]).toEqual(theirs);
    for (const re of ["STEERING", "ANSWER_TERMS", "EFFECT_WORDS"]) {
      const mine = (await import("./rules"))[re as "STEERING"].source;
      const line = new RegExp(`const ${re}\\s*=\\s*\\n?\\s*/(.*)/i;`).exec(source)![1]!;
      expect(mine).toBe(line);
    }
  });
});

describe("the same ladder and the same budget", () => {
  const climbAndWait = async (w: World) => {
    // notice on Setup: rungs 1, 2, 3, no more; then the episode ends timed out.
    await w.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + 1_000);
  };
  const NOTICE_SETUP = { intent: { name: "notice", target: "setup-button", rung: 1 } };

  it("a seventh intervention on a page visit is refused `budget`, and recorded", async () => {
    const w = load({ policy: false });
    for (let i = 1; i <= ENGINE_BUDGET.maxInterventionsPerPageVisit; i++) {
      const r = await w.external.propose(NOTICE_SETUP);
      expect(r, `intervention ${i}`).toMatchObject({ ok: true });
      await climbAndWait(w);
      await w.clock.advance(QUIET);
    }
    expect(w.engine.ladder().budget).toMatchObject({ started: 6, remaining: 0 });
    expect(w.external.snapshot().budget).toMatchObject({ interventionsRemaining: 0, interventionsStarted: 6 });
    const r = await w.external.propose(NOTICE_SETUP);
    expect(r).toMatchObject({ ok: false, form: "intent", stage: "ladder", code: "budget" });
    expect(w.of("intent-refused")).toMatchObject([{ intent: "notice", target: "setup-button", reason: "budget" }]);
    // Six episodes ran (fade starts each later one a rung lower) and nothing of the seventh did.
    expect(w.engine.ladder().budget.started).toBe(6);
    expect(w.supports().every((s) => s.source === "model")).toBe(true);
  });

  it("a start inside the quiet interval is refused `quiet-interval`; while an episode is open, `episode-open`", async () => {
    const w = load({ policy: false });
    await w.external.propose(NOTICE_SETUP);
    expect(await w.external.propose(NOTICE_SETUP)).toMatchObject({ ok: false, code: "episode-open" });
    await climbAndWait(w);
    expect(await w.external.propose(NOTICE_SETUP)).toMatchObject({ ok: false, code: "quiet-interval" });
    expect(w.of("intent-refused").map((e) => e.reason)).toEqual(["episode-open", "quiet-interval"]);
    await w.clock.advance(QUIET);
    expect(await w.external.propose(NOTICE_SETUP)).toMatchObject({ ok: true });
  });

  it("an intent the ladder cannot realise is refused `invalid-request` (elicit), and recorded", async () => {
    const w = load({ policy: false });
    const r = await w.external.propose({ intent: { name: "elicit", target: "thinking-box", rung: 6 } });
    expect(r).toMatchObject({ ok: false, stage: "ladder", code: "invalid-request" });
    expect(w.of("intent-refused")).toMatchObject([{ intent: "elicit", target: "thinking-box", reason: "invalid-request" }]);
  });

  it("holdBack is recorded as a rung-0 support under the model's source", async () => {
    const w = load({ policy: false });
    expect(await w.external.propose({ intent: { name: "holdBack", target: "burned-region", rung: 0 } })).toMatchObject({ ok: true });
    expect(w.supports()).toMatchObject([{ intent: "holdBack", target: "burned-region", ladderRung: 0, source: "model" }]);
    expect(w.requests).toEqual([]);
  });

  it("questions the engine asked count toward the same budget (policy on, debug propose)", async () => {
    const w = load();
    sparks(w);
    await runFor(w, { sparks: [{ ...FAIR.sparks[0]! }, { ...FAIR.sparks[1]! }] }, [FLAT_1, FLAT_1]);
    await w.clock.advance(ENGINE_TIMING.debounceMs);
    expect(w.engine.status().questionsAsked).toBe(1);
    expect(w.external.snapshot().budget.interventionsStarted).toBeGreaterThanOrEqual(1);
  });
});

describe("validateProposal is pure", () => {
  it("returns the same answer for the same input and does not mutate it", () => {
    const input = { intent: { name: "notice", target: "graph-tab", rung: 1, series: "zone1" }, words: "Look at the lines." };
    const before = JSON.stringify(input);
    const a = validateProposal(input, { steering: true });
    const b = validateProposal(input, { steering: true });
    expect(a).toEqual(b);
    expect(a).toMatchObject({ ok: true, form: "intent", intent: input.intent, words: "Look at the lines." });
    expect(JSON.stringify(input)).toBe(before);
  });
});
