// Plan 033, unit R1 (docs/completion/033-R1.md): the frozen moments and their recorded arms.
//  - the six new fixtures hold what the unit asks for (two Wildfire with a committed claim, four Flood with a storyboard);
//  - their LOCAL traces equal their expected files (the same check replay.test.ts makes for every fixture), and the
//    local arm's recording says the same codes;
//  - the local and scripted arms' recordings under fixtures/guidance/chooser/ are exactly what a replay makes
//    (HAZBOT_WRITE_FIXTURES=1 rewrites them), and two replays give identical bytes;
//  - the scripted arm asks only where the menu holds more than `wait`, and never yields an invalid answer.
// The OpenAI arm is recorded by the live trial below, which runs only when asked for and spends real calls.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCRIPTED_CHOOSER, scriptedChoice } from "./chooser";
import { RECORDING_SCHEMA, recordingJson, replayArm, type ArmAnswer, type ArmRecording } from "./chooser-replay";
import { R1_FIXTURE_IDS } from "./fixtures.testkit";
import { readingFor } from "./adapters/index";
import { readInvestigation } from "./read";
import { replayFixture, type ReplayFixture } from "./replay";

const DIR = new URL("../../../../fixtures/guidance/", import.meta.url);
const OUT = new URL("chooser/", DIR);
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const load = (id: string): ReplayFixture => JSON.parse(readFileSync(new URL(`${id}.json`, DIR), "utf8")) as ReplayFixture;
const expected = (id: string): { steps: { label: string; code: string }[]; reservations: number } => JSON.parse(readFileSync(new URL(`${id}.expected.json`, DIR), "utf8"));
const scripted = (f: ReplayFixture): Promise<ArmRecording> => replayArm(f, SCRIPTED_CHOOSER, async (_label, request) => ({ ...scriptedChoice(request), outcome: "choice" as const, chooser: SCRIPTED_CHOOSER }));
const check = (name: string, text: string): void => {
  const file = new URL(name, OUT);
  if (WRITE) {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(file, text);
  }
  expect(existsSync(file), name).toBe(true);
  expect(readFileSync(file, "utf8"), name).toBe(text);
};

describe("the six frozen investigations of unit R1", () => {
  it("two Wildfire with a committed claim; four Flood with a storyboard; all synthetic", () => {
    expect(R1_FIXTURE_IDS).toHaveLength(6);
    const read = R1_FIXTURE_IDS.map((id) => {
      const f = load(id);
      const r = readingFor(f.sim)!;
      const inv = readInvestigation(f.entries, { page: f.page, adapter: r.adapter, capabilities: f.capabilities });
      return { id, sim: f.sim, synthetic: (f as unknown as { synthetic: boolean }).synthetic, claim: inv.claims.some((c) => c.committed), story: inv.story !== null && inv.story.frames.length > 0 };
    });
    expect(read.every((x) => x.synthetic === true)).toBe(true);
    expect(read.filter((x) => x.sim === "wildfire-model" && x.claim).map((x) => x.id)).toEqual(["wildfire-claim-then-contrast", "wildfire-claim-two-factors"]);
    expect(read.filter((x) => x.sim === "flooding-model" && x.story).map((x) => x.id)).toEqual(["flood-story-before-claim", "flood-story-cited-frames", "flood-story-drawer-to-paper", "flood-story-quiet-then-not"]);
  });

  it.each(R1_FIXTURE_IDS)("%s: the local trace equals its expected file, and the local arm's recording says the same", async (id) => {
    const f = load(id);
    const want = expected(id);
    const trace = replayFixture(f);
    expect(trace.steps.map((s) => ({ label: s.label, code: s.code }))).toEqual(want.steps);
    expect(trace.reservations).toBe(want.reservations);
    expect(trace.dispatched).toEqual([]);
    const local = await replayArm(f, "local", null);
    const decide = f.steps.filter((s) => s.phase === "decide").map((s) => s.label);
    expect(local.steps.map((s) => s.label)).toEqual(decide);
    expect(local.steps.map((s) => s.code)).toEqual(want.steps.filter((s) => decide.includes(s.label)).map((s) => s.code));
    expect(local.reservations).toBe(want.reservations);
    expect(local.steps.every((s) => !s.asked)).toBe(true);
    check(`${id}.local.recorded.json`, recordingJson(local));
  });

  it.each(R1_FIXTURE_IDS)("%s: the scripted arm's recording is what a replay makes; two replays give identical bytes", async (id) => {
    const f = load(id);
    const a = await scripted(f);
    const b = await scripted(f);
    expect(recordingJson(b)).toBe(recordingJson(a));
    expect(a).toMatchObject({ schema: RECORDING_SCHEMA, fixture: id, synthetic: true, arm: "scripted" });
    expect(a.steps.map((s) => s.label)).toEqual(f.steps.filter((s) => s.phase === "decide").map((s) => s.label));
    for (const s of a.steps) {
      // Asked exactly where the menu holds more than `wait`; an answer is always one option of that menu, or wait.
      expect(s.asked, s.label).toBe(s.menu.length > 1);
      expect(s.code.startsWith("advisor:"), s.label).toBe(false);
      expect(s.menu.some((m) => m.move === s.move), s.label).toBe(true);
      expect(s.act, s.label).toBe(s.menu.find((m) => m.move === s.move)!.act);
      if (s.asked) expect(s.reason, s.label).not.toBeNull();
    }
    // No recording names the partner.
    expect(recordingJson(a)).not.toMatch(/partner|foreverlearning/i);
    check(`${id}.scripted.recorded.json`, recordingJson(a));
  });
});

// ---- The live trial (unit C1): the OpenAI stand-in on the same frozen moments ---------------------------------------------
// Spends real model calls, so it runs only when asked for, against a local `wrangler pages dev` whose own gate is open:
//   npx wrangler pages dev ./dist --port 8794 --persist-to ../../.wrangler/033-c1-state \
//     --binding GUIDANCE_REVIEW_CODE=<code> --binding GUIDANCE_DELIVERY=true --binding CHOOSER_STANDIN=openai \
//     --binding CHOOSER_LIVE_ENABLED=true --binding OPENAI_BASE_URL=https://api.openai.com --binding CHOOSER_CALL_CAP=20
//   HAZBOT_CHOOSER_LIVE=1 HAZBOT_CHOOSER_URL=http://localhost:8794 HAZBOT_PILOT_CODE=<code> npx vitest run src/guidance/chooser-replay.test.ts
// The key is the server's alone (its .dev.vars); this test never reads it. At most 19 calls (the decision steps of the
// six fixtures); the server's cap of 20 is the limit. Each answer is recorded with the provider's request ID.
const LIVE = process.env.HAZBOT_CHOOSER_LIVE === "1" && !!process.env.HAZBOT_CHOOSER_URL && !!process.env.HAZBOT_PILOT_CODE;
describe.runIf(LIVE)("the live trial: the OpenAI stand-in on the frozen moments", () => {
  it("records each fixture's arm, one call per asked step", async () => {
    const base = process.env.HAZBOT_CHOOSER_URL!;
    let calls = 0;
    // HAZBOT_CHOOSER_FIXTURES=<id,id> limits the run to those fixtures (a rerun the owner asked for; 033-C1.md).
    const only = (process.env.HAZBOT_CHOOSER_FIXTURES ?? "").split(",").filter(Boolean);
    for (const id of R1_FIXTURE_IDS.filter((x) => only.length === 0 || only.includes(x))) {
      let arm = "openai";
      const rec = await replayArm(load(id), "openai", async (_label, request): Promise<ArmAnswer> => {
        calls++;
        const res = await fetch(`${base}/api/guidance/choose`, { method: "POST", headers: { "Content-Type": "application/json", "X-Guidance-Review-Code": process.env.HAZBOT_PILOT_CODE! }, body: JSON.stringify({ learner: "lrn-r1-trial", state: request.state, menu: request.menu }) });
        const b = (await res.json()) as { chooser?: string; outcome?: string; choice?: string; reason?: string; requestId?: string | null; upstreamStatus?: number };
        if (typeof b.chooser === "string") arm = b.chooser;
        const requestId = typeof b.requestId === "string" ? b.requestId : null;
        if (res.status !== 200) return { outcome: "failed", chooser: null, requestId, status: b.upstreamStatus ?? res.status };
        return b.outcome === "choice" && typeof b.choice === "string" && typeof b.reason === "string" ? { outcome: "choice", choice: b.choice, reason: b.reason, chooser: arm, requestId, status: 200 } : { outcome: "invalid", chooser: arm, requestId, status: 200 };
      });
      expect(arm).toMatch(/^openai-/);
      mkdirSync(OUT, { recursive: true });
      writeFileSync(new URL(`${id}.openai.recorded.json`, OUT), recordingJson({ ...rec, arm }));
    }
    expect(calls).toBeLessThanOrEqual(20);
  }, 600_000);
});
