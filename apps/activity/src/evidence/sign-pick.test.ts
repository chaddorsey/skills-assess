// Plan 008, unit A3 (amendments 7 and 10): a student's pick of a sign is its
// own record entry, `sign-pick`, appended with `append`. It is not a
// `student-event`, so nothing that reads the simulation's stream — the run
// trackers, the ladder's uptake rules, facts and LearnerState — sees it; and
// records written before the plan read unchanged.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVIDENCE_KINDS, type EvidenceEntry, type SimRunLifecycle } from "@hazbot/contracts";
import { FIXTURE_NAMES, RUNG_1, STATE_FIXTURE_NAMES } from "../../../../fixtures/wildfire-model/engine/generate";
import { deriveFacts } from "../engine/facts/index";
import { assistFor } from "../engine/ladder/assist";
import { LADDER_TARGETS, LADDER_TARGET_IDS, studentAuthored } from "../engine/ladder/targets";
import { deriveState } from "../engine/state/index";
import { SIMS } from "../sims/index";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord, type AssistSubject } from "./record";
import { recordSignPick } from "./sign-pick";
import { deriveRunCores } from "./runs";
import { createBrowserStore, createMemoryStore } from "./store";

class FakeStorage implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

const PICK = { sibling: "rabbit", slot: 2, text: "Wind matters most.", idea: "ST-W-004", shownSeq: 7 } as const;
const DEBUG_PICK = { sibling: "chick", slot: 0, text: "Fire climbs.", idea: null, shownSeq: null } as const;

describe("the sign-pick entry", () => {
  it("is an evidence kind", () => {
    expect(EVIDENCE_KINDS).toContain("sign-pick");
  });

  it("is appended with the student as actor, the pick's fields, and the record's assistance stamp, in a fixed key order", () => {
    const seen: AssistSubject[] = [];
    const r = createRecord({
      store: createMemoryStore(),
      now: () => 5,
      sessionId: "s",
      assist: (subject) => (seen.push(subject), { assistance: "cued", supportSeq: 3 }),
    });
    const e = recordSignPick(r, PICK);
    expect(e).toEqual({
      seq: 2, at: 5, rung: null, kind: "sign-pick", actor: "student",
      sibling: "rabbit", slot: 2, idea: "ST-W-004", text: "Wind matters most.", shownSeq: 7,
      assistance: "cued", supportSeq: 3,
    });
    expect(Object.keys(e)).toEqual([
      "seq", "at", "rung", "kind", "actor", "sibling", "slot", "idea", "text", "shownSeq", "assistance", "supportSeq",
    ]);
    // The hook saw the entry complete but for its stamps.
    expect(seen).toEqual([{ kind: "sign-pick", actor: "student", sibling: "rabbit", slot: 2, idea: "ST-W-004", text: "Wind matters most.", shownSeq: 7 }]);
    // A pick of a sign no action put up: idea and shownSeq null; unaided without a hook.
    const plain = createRecord({ store: createMemoryStore() });
    expect(recordSignPick(plain, DEBUG_PICK)).toMatchObject({ idea: null, shownSeq: null, assistance: "unaided", supportSeq: null });
  });

  it("each changed pick is a further entry, in order; none is withdrawn", () => {
    const r = createRecord({ store: createMemoryStore() });
    recordSignPick(r, PICK);
    recordSignPick(r, DEBUG_PICK);
    expect(r.entries().filter((e) => e.kind === "sign-pick").map((e) => (e as { sibling: string }).sibling)).toEqual(["rabbit", "chick"]);
  });

  it("round-trips through browser storage (a reload) and through JSONL", () => {
    const storage = new FakeStorage();
    const a = createRecord({ store: createBrowserStore(storage), sessionId: "a", now: () => 9 });
    a.setRung("A2P3");
    recordSignPick(a, PICK);
    recordSignPick(a, DEBUG_PICK);
    const b = createRecord({ store: createBrowserStore(storage), sessionId: "b", now: () => 10 });
    expect(b.entries().slice(0, a.entries().length)).toEqual(a.entries());
    const text = exportJsonl(b.entries());
    expect(parseJsonl(text)).toEqual(b.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
  });
});

describe("records written before plan 008 (amendment 10)", () => {
  const FIXTURE = new URL("../../../../fixtures/wildfire-model/evidence-two-runs.jsonl", import.meta.url);

  it("evidence-two-runs.jsonl reads unchanged, reloads, and a sign-pick continues its sequence", () => {
    const text = readFileSync(FIXTURE, "utf8");
    const entries = parseJsonl(text);
    expect(exportJsonl(entries)).toBe(text);
    expect(entries.some((e) => e.kind === "sign-pick")).toBe(false);
    const r = createRecord({ store: createMemoryStore(entries), sessionId: "after" });
    expect(r.entries().slice(0, entries.length)).toEqual(entries);
    const pick = recordSignPick(r, PICK);
    expect(pick.seq).toBe(entries.at(-1)!.seq + 2); // after the new session entry
  });
});

describe("nothing that reads the simulation's stream sees a sign-pick", () => {
  // A lifecycle that reports every event its tracker is shown.
  const spying = (lifecycle: SimRunLifecycle, seen: string[]): SimRunLifecycle => ({
    create() {
      const t = lifecycle.create();
      return {
        observe(name, data, seq) {
          seen.push(name);
          return t.observe(name, data, seq);
        },
      } as ReturnType<SimRunLifecycle["create"]>;
    },
  });

  for (const [key, adapter] of Object.entries(SIMS)) {
    it(`${key}: the run tracker (in the record and in deriveRunCores) is never shown one`, () => {
      if (!adapter.runLifecycle) {
        // Plan 016 L0: the Lab water model has no run lifecycle until unit L1.
        // Plan 022, unit ER2 (P11 named edit; ER3 removes it again): Evolution Readiness has no run lifecycle until ER3.
        // Old value: ["connected-bio-spaces", "lab"].
        expect(["connected-bio-spaces", "lab", "evolution-readiness"]).toContain(key);
        return;
      }
      const seen: string[] = [];
      const lifecycle = spying(adapter.runLifecycle, seen);
      const r = createRecord({ store: createMemoryStore(), runLifecycle: lifecycle });
      recordSignPick(r, PICK);
      recordSignPick(r, DEBUG_PICK);
      expect(deriveRunCores(r.entries(), lifecycle)).toEqual([]);
      expect(seen).toEqual([]);
      expect(r.entries().filter((e) => e.kind === "abandoned")).toEqual([]);
    });
  }

  it("no ladder target shows, moves on with or takes one as uptake; the assist hook stamps it unaided", () => {
    const e = { kind: "sign-pick", actor: "student", ...PICK } as const;
    expect(studentAuthored(e)).toBe(false);
    for (const id of LADDER_TARGET_IDS) {
      const t = LADDER_TARGETS[id];
      expect(t.shows(e), id).toBe(false);
      expect(t.movesOn(e), id).toBe(false);
      expect(t.takes?.(e) ?? false, id).toBe(false);
    }
    expect(assistFor(e, { open: null, lastEnded: new Map(), memory: new Map(), now: 0, graceMs: 10_000 })).toEqual({
      assistance: "unaided",
      supportSeq: null,
    });
  });

  for (const name of [...FIXTURE_NAMES, ...STATE_FIXTURE_NAMES]) {
    it(`${name}: facts and LearnerState are the same with sign-picks appended`, () => {
      const url = new URL(`../../../../fixtures/wildfire-model/engine/${name}.jsonl`, import.meta.url);
      const entries = parseJsonl(readFileSync(url, "utf8"));
      const last = entries.at(-1)!;
      const picks: EvidenceEntry[] = [PICK, DEBUG_PICK].map((p, i) => ({
        seq: last.seq + 1 + i, at: last.at + 1 + i, rung: RUNG_1, kind: "sign-pick", actor: "student",
        ...p, assistance: "unaided", supportSeq: null,
      }));
      const withPicks = [...entries, ...picks];
      const facts = deriveFacts(entries, RUNG_1);
      expect(deriveFacts(withPicks, RUNG_1)).toEqual(facts);
      expect(deriveState(withPicks, deriveFacts(withPicks, RUNG_1), RUNG_1)).toEqual(deriveState(entries, facts, RUNG_1));
    });
  }
});
