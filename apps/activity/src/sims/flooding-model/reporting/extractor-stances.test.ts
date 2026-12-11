// Plan 018, unit R1 (design section 10; docs/completion/018-R1.md): the four
// items flood's extractor makes from the stance surface, as literal items per
// fixture, and the owner's four conditions of 2026-12-05 that can be checked
// in code (plan 018, "Amendment 2026-12-05 (R1 bail-out)").
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FLOOD_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { deriveRevisits } from "../../../claims/stances";
import { DESCRIPTORS, possibleDescriptors, runsCanShowClaim, type ActivityOffer, type EvidenceItem } from "@hazbot/reporting";
import { wildfireOffer } from "../../wildfire-model/reporting/offers";
import { createFloodExtractor, floodExtractor, type RevisitLinkRow } from "./extractor";
import { HEAVY_MEDIUM, LiveRecord, curveSeries } from "../seen-enough.testkit";
import { floodRecord } from "./fixtures.testkit";
import { floodOffer } from "./offers";
import { stanceRecord, stanceUncitedEntries, tiersA2p1Entries } from "./stances.testkit";

const R1 = [
  "gave-a-reason-for-a-stance",
  "ran-after-saying-not-seen-yet",
  "revised-a-stance-after-a-run",
  "said-not-seen-yet-on-a-claim-no-run-can-show",
] as const;
const isR1 = (d: string): boolean => (R1 as readonly string[]).includes(d);

const extract = (entries: readonly EvidenceEntry[], page: string, sid = "synthetic-flood-r1"): readonly EvidenceItem[] =>
  floodExtractor.extract(floodRecord(entries, sid, page));
// An R1 item as one line: its id without the session, its kind, its stamp, what it bears on, its facets.
const line = (i: EvidenceItem): string =>
  `${i.id.slice(i.id.indexOf("#") + 1)} ${i.kind} ${i.assistance} [${i.bearsOn.map((b) => b.indicator).join(",")}] ${JSON.stringify(i.facets ?? {})}`;
const r1Lines = (items: readonly EvidenceItem[]): string[] => items.filter((i) => isR1(i.descriptor)).map(line);

describe("the four descriptors", () => {
  // Plan 019, unit G2c: the selector only; the four expected lines are unchanged. The owner's approved proposal adds
  // `linked-mechanism-and-effect-with-evidence` last (Lab sheet row 14), so R1's four are now the four before it.
  // Was: title "are the last four rows of DESCRIPTORS, ...", `DESCRIPTORS.slice(-4)`.
  // Plan 020, unit RS3: the selector only, again; plan 020's nine approved rows follow G2c's, so R1's four are the four
  // before G2c's row. Was: title "... before G2c's last row ...", `DESCRIPTORS.slice(-5, -1)`.
  it("are the four rows of DESCRIPTORS before G2c's row, flood's alone, with these kinds and indicators", () => {
    const g2c = DESCRIPTORS.findIndex((d) => d.id === "linked-mechanism-and-effect-with-evidence");
    expect(DESCRIPTORS.slice(g2c - 4, g2c).map((d) => `${d.id} ${d.kind} ${d.bearsOn.map((b) => `${b.framework}/${b.indicator}`).join(",")} ${d.sims.join(",")}`)).toEqual([
      // Plan 028, unit AP2 (named edit; was "... flooding-model"): it names Evolution Readiness too (the owner's DB-2).
      "gave-a-reason-for-a-stance E5 critical-thinking/3.2 flooding-model,evolution-readiness",
      "ran-after-saying-not-seen-yet E4 critical-thinking/1.1,critical-thinking/1.3 flooding-model",
      "revised-a-stance-after-a-run E6 critical-thinking/1.3 flooding-model",
      "said-not-seen-yet-on-a-claim-no-run-can-show E3 systems-reasoning/S6 flooding-model",
    ]);
  });

  it("runsCanShowClaim reads the claim maps as the card's floodBearsOnRuns does (D6)", () => {
    expect(runsCanShowClaim("ST-F-009")).toBe(true);
    expect(runsCanShowClaim("ST-F-002")).toBe(true); // see-counterpart ST-F-001
    expect(runsCanShowClaim("ST-F-035")).toBe(false);
    expect(runsCanShowClaim("ST-F-036")).toBe(false);
    expect(runsCanShowClaim("ST-F-025")).toBeUndefined(); // an "about" statement: no claim record
  });
});

describe("literal items per fixture", () => {
  it("fixtures/claims-map/tiers-a2p1.entries.json on a2p1: none (the not-seen-yet answer, seq 28, is followed only by a run cut short, seq 30)", () => {
    expect(r1Lines(extract(tiersA2p1Entries(), "a2p1", "fixture-f3-tiers-a2p1"))).toEqual([]);
  });

  it("fixtures/claims-map/stance-uncited-synthetic.jsonl: each reply on its stance's page; no run follows the not-seen-yet answer (seq 46)", () => {
    const e = stanceUncitedEntries();
    const sid = "claims-flood-synthetic";
    expect(r1Lines(extract(e, "a4p5", sid))).toEqual([
      'gave-a-reason-for-a-stance@46.47 E5 prompted-neutral [3.2] {"statement":["ST-F-019"]}',
      'gave-a-reason-for-a-stance@46.48 E5 prompted-neutral [3.2] {"statement":["ST-F-019"]}',
    ]);
    expect(r1Lines(extract(e, "a5p4", sid))).toEqual(['gave-a-reason-for-a-stance@29.51 E5 prompted-neutral [3.2] {"statement":["ST-F-027"]}']);
    expect(r1Lines(extract(e, "a3p4", sid))).toEqual(['gave-a-reason-for-a-stance@14.52 E5 prompted-neutral [3.2] {"statement":["ST-F-014"]}']);
  });

  it("the synthetic a2p1 path: not seen yet, a cut run, the testing run, a reply, a second answer (no E6 without a revisit source)", () => {
    const b = stanceRecord("a2p1");
    const p1 = b.pose("ST-F-009"); // 3
    const a1 = b.answer(p1, "disagree", { noEvidence: "not-seen-yet" }); // 4
    b.cutRun(); // 5..8
    b.run(); // run 1: 9, 10 (11 restart)
    b.why(a1, "invented"); // 12
    const p2 = b.pose("ST-F-009"); // 13
    b.answer(p2, "agree", { runs: [1] }); // 14
    expect([p1, a1]).toEqual([3, 4]);
    expect(r1Lines(extract(b.entries(), "a2p1"))).toEqual([
      'ran-after-saying-not-seen-yet@3.4.9.10 E4 cued [1.1,1.3] {"statement":["ST-F-009"]}',
      'gave-a-reason-for-a-stance@4.12 E5 prompted-neutral [3.2] {"statement":["ST-F-009"]}',
    ]);
  });

  it("the synthetic a4p5 path: not seen yet on a claim no run can show (ST-F-036), then a run: S6 only, no testing run", () => {
    const b = stanceRecord("a4p5");
    b.answer(b.pose("ST-F-036"), "agree", { noEvidence: "not-seen-yet" }); // 3, 4
    b.run(); // 5, 6
    expect(r1Lines(extract(b.entries(), "a4p5"))).toEqual(['said-not-seen-yet-on-a-claim-no-run-can-show@3.4 E3 prompted-content [S6] {"statement":["ST-F-036"]}']);
  });

  it("the card's own cannot-show, none-of-these, and an about statement make none of the four", () => {
    const b = stanceRecord("a4p5");
    b.answer(b.pose("ST-F-036"), "agree", { noEvidence: "cannot-show" });
    b.answer(b.pose("ST-F-019"), "agree", { noEvidence: "none-of-these" });
    b.answer(b.pose("ST-F-021"), "disagree", { noEvidence: "none-of-these" });
    b.run();
    expect(r1Lines(extract(b.entries(), "a4p5"))).toEqual([]);
  });
});

describe("the testing run's stamp is derived here (the orchestrator's ruling: no live writer)", () => {
  const path = () => {
    const b = stanceRecord("a2p1");
    b.answer(b.pose("ST-F-009"), "disagree", { noEvidence: "not-seen-yet" });
    b.run();
    return b.entries();
  };
  const restamp = (entries: EvidenceEntry[], assistance: string) =>
    entries.map((e) => (e.kind === "student-event" && e.name === "SimulationStarted" ? ({ ...e, assistance } as EvidenceEntry) : e));
  const stampOf = (entries: EvidenceEntry[]) => extract(entries, "a2p1").find((i) => i.descriptor === "ran-after-saying-not-seen-yet")!.assistance;

  it("the record holds no `cued` entry: the run's Start is unaided, the item is cued", () => {
    const entries = path();
    expect(entries.some((e) => (e as { assistance?: string }).assistance === "cued")).toBe(false);
    expect(stampOf(entries)).toBe("cued");
    // The same run's own item keeps the Start's stamp.
    expect(extract(entries, "a2p1").find((i) => i.descriptor === "ran-a-set-up")!.assistance).toBe("unaided");
  });

  it("unaided-after-support becomes cued; a stronger stamp on the Start is kept", () => {
    expect(stampOf(restamp(path(), "unaided-after-support"))).toBe("cued");
    for (const s of ["revealed", "prompted-neutral", "prompted-content", "told"]) expect(stampOf(restamp(path(), s))).toBe(s);
  });

  it("only the first completed run after the answer, and only on the answer's page", () => {
    const b = stanceRecord("a2p1");
    b.answer(b.pose("ST-F-009"), "disagree", { noEvidence: "not-seen-yet" }); // 3, 4
    b.run(); // 5, 6
    b.run({ rain: "heavy" }); // 8, 9
    expect(r1Lines(extract(b.entries(), "a2p1")).filter((l) => l.startsWith("ran-after"))).toEqual([
      'ran-after-saying-not-seen-yet@3.4.5.6 E4 cued [1.1,1.3] {"statement":["ST-F-009"]}',
    ]);
    b.record.setRung("a4p5");
    b.run();
    expect(r1Lines(extract(b.entries(), "a4p5"))).toEqual([]);
  });
});

// E6 from unit I4's linked pairs (`deriveRevisits`, claims/stances.ts; merged into this branch at the R1 merge). The records are I4's own synthetic ones
// (flood-engine:apps/activity/src/claims/revisits.test.ts), rebuilt with unit F2's
// live record, and each source returns the row I4's test pins for that record.
describe("revision: the linked stance pair (unit I4's rows, passed in)", () => {
  const helpers = (r: LiveRecord) => {
    const pose = () => r.record.append({ kind: "statement", statementId: "ST-F-042", presenter: "activity", words: "w", response: null, supportSeq: null } as never).seq;
    const answer = (posedSeq: number, a: Record<string, unknown>) =>
      r.record.append({ kind: "statement", statementId: "ST-F-042", posedSeq, assistance: "prompted-content", supportSeq: null, ...a } as never).seq;
    return { pose, answer, notSeen: { response: "agree", evidence: [], noEvidence: "not-seen-yet", prediction: null }, cites: (response: string, run: number) => ({ response, evidence: [{ kind: "run", run }], prediction: null }) };
  };
  // I4's "broughtBack": ST-F-042 posed (3), agreed "I haven't seen it yet" (4); run 1 (5, end 6, series 7); posed again (8); disagreed citing run 1 (9).
  const broughtBack = () => {
    const r = new LiveRecord("a2p1", "fixture-i4-revisit");
    const h = helpers(r);
    h.answer(h.pose(), h.notSeen);
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337));
    h.answer(h.pose(), h.cites("disagree", 1));
    return r.entries();
  };
  const I4_ROW = { claim: "ST-F-042", earlierSeq: 4, seq: 9, posedSeq: 8, startedSeq: 5, run: 1, momentSeq: 6, condition: "C", how: "natural end" } as const;
  const withRows = (rows: readonly RevisitLinkRow[]) => createFloodExtractor({ revisits: () => rows });
  const r1Of = (x: ReturnType<typeof withRows>, e: readonly EvidenceEntry[], page: string) => r1Lines(x.extract(floodRecord(e, "fixture-i4-revisit", page)));

  it("I4's literal pair gives one E6 item resting on the earlier answer, the posing, the reply, the run's start and the moment", () => {
    expect(r1Of(withRows([I4_ROW]), broughtBack(), "a2p1")).toEqual([
      'ran-after-saying-not-seen-yet@3.4.5.6 E4 cued [1.1,1.3] {"statement":["ST-F-042"]}',
      'revised-a-stance-after-a-run@4.5.6.8.9 E6 prompted-content [1.3] {"statement":["ST-F-042"],"from":["agree"],"to":["disagree"]}',
    ]);
  });

  // Plan 018, R1 merge (the owner allowed extractor.ts -> claims/stances, 2026-12-05): the default extractor (and so
  // the replay) takes its pairs from unit I4's deriveRevisits, which gives I4's literal row on this record.
  it("the default extractor takes I4's deriveRevisits: its pair on this record is I4's row, and the items are the same", () => {
    expect(deriveRevisits(broughtBack(), FLOOD_CLAIM_MAP)).toEqual([I4_ROW]);
    expect(r1Lines(floodExtractor.extract(floodRecord(broughtBack(), "fixture-i4-revisit", "a2p1")))).toEqual(r1Of(withRows([I4_ROW]), broughtBack(), "a2p1"));
  });

  it("agree after agree is linked like any reply (I4), and the item names both answers without judging them", () => {
    const r = new LiveRecord("a2p1", "fixture-i4-revisit");
    const h = helpers(r);
    h.answer(h.pose(), h.notSeen); // 3, 4
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337)); // 5, 6, 7
    h.answer(h.pose(), h.cites("agree", 1)); // 8, 9
    expect(r1Of(withRows([I4_ROW]), r.entries(), "a2p1")).toEqual([
      'ran-after-saying-not-seen-yet@3.4.5.6 E4 cued [1.1,1.3] {"statement":["ST-F-042"]}',
      'revised-a-stance-after-a-run@4.5.6.8.9 E6 prompted-content [1.3] {"statement":["ST-F-042"],"from":["agree"],"to":["agree"]}',
    ]);
  });

  it("no item for a row whose reply is on another page, or whose seqs are not answers", () => {
    expect(r1Of(withRows([I4_ROW]), [...broughtBack(), { seq: 10, at: 1796095100000, rung: "a5p2", kind: "rung", enteredRung: "a5p2" } as EvidenceEntry], "a5p2")).toEqual([]);
    expect(r1Of(withRows([{ ...I4_ROW, earlierSeq: 3 }]), broughtBack(), "a2p1").filter((l) => l.startsWith("revised"))).toEqual([]);
  });
});

// Condition (4): unscored, never negative, a skipped "Why?" makes no item, no reply text is read.
describe("the owner's condition (4)", () => {
  const withReply = (text: string | null) => {
    const b = stanceRecord("a2p1");
    b.run();
    const a = b.answer(b.pose("ST-F-005"), "agree", { runs: [1] });
    if (text !== null) b.why(a, text);
    b.answer(b.pose("ST-F-009"), "disagree", { noEvidence: "not-seen-yet" });
    b.run({ rain: "heavy" });
    return b.entries();
  };

  it("no reply text is read: replies with different words give identical items", () => {
    const a = extract(withReply("invented reply one"), "a2p1");
    const z = extract(withReply("a quite different invented reply, longer, with other words in it"), "a2p1");
    expect(z).toEqual(a);
    expect(JSON.stringify(a)).not.toContain("invented");
  });

  it("a skipped \"Why?\" (no rationale entry) makes no item, and every other item is unchanged", () => {
    const skipped = extract(withReply(null), "a2p1");
    const replied = extract(withReply("invented"), "a2p1");
    expect(skipped.some((i) => i.descriptor === "gave-a-reason-for-a-stance")).toBe(false);
    expect(replied.filter((i) => i.descriptor === "gave-a-reason-for-a-stance")).toHaveLength(1);
    // Every other item rests on the same entries; the reply's seq shifts the later ones by one.
    const shape = (items: readonly EvidenceItem[]) => items.filter((i) => i.descriptor !== "gave-a-reason-for-a-stance").map((i) => `${i.descriptor} ${i.assistance} ${JSON.stringify(i.facets ?? {})}`);
    expect(shape(replied)).toEqual(shape(skipped));
  });

  it("unscored: no rule of either rule set names any of the four", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    for (const v of [1, 2]) {
      const rs = JSON.parse(readFileSync(resolve(here, `../../../../../../packages/reporting/rules/ct-rules-${v}.json`), "utf8")) as { rules: { evidence: { descriptors: string[] }[] }[] };
      const named = rs.rules.flatMap((r) => r.evidence.flatMap((m) => m.descriptors));
      expect(named.filter(isR1), `ct-rules-${v}`).toEqual([]);
    }
  });
});

// The opportunity each indicator has on an activity, from its offer, with and without the four rows.
const opportunity = (o: ActivityOffer, withR1: boolean): string[] =>
  [...new Set(possibleDescriptors(o).filter((d) => withR1 || !isR1(d.id)).flatMap((d) => d.bearsOn.map((b) => `${b.framework}/${b.indicator}`)))].sort();

describe("opportunity (conditions 2 and 3, beyond the replay)", () => {
  it("unchanged on the replay's offers (flood a2p1 and a4p5 without statements) and on wildfire's", () => {
    for (const o of [floodOffer("a2p1"), floodOffer("a4p5"), ...["a2p3", "a2p5", "rung-1"].map((p) => wildfireOffer(p))]) {
      expect(opportunity(o, true), o.activity.page).toEqual(opportunity(o, false));
    }
  });

  it("with statements=1, the indicators that gain an opportunity (listed in docs/completion/018-R1.md)", () => {
    const gained = (o: ActivityOffer) => opportunity(o, true).filter((k) => !opportunity(o, false).includes(k));
    expect(gained(floodOffer("a2p1", { statements: true }))).toEqual(["critical-thinking/3.2"]);
    // Plan 020, unit PA3 (named edit; was ["critical-thinking/3.2", "systems-reasoning/S6"]): a4p5 now also poses a4p7's
    // statements (the union), and with them systems-reasoning/S6 already has an opportunity without the four rows, so
    // only critical-thinking/3.2 is gained.
    expect(gained(floodOffer("a4p5", { statements: true }))).toEqual(["critical-thinking/3.2"]);
    expect(opportunity(floodOffer("a4p5", { statements: true }), false)).toContain("systems-reasoning/S6");
  });
});

// The trap of the first attempt: ct-report.spec.ts loads the replay, and so this
// extractor, under Playwright, which refuses a JSON import. Follow every import
// from extractor.ts (relative ones, and the two workspace packages' sources).
describe("the extractor's imports reach no JSON module", () => {
  it("no module the extractor reaches imports a .json file", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const repo = resolve(here, "../../../../../..");
    const pkgs: Record<string, string> = {
      "@hazbot/contracts": resolve(repo, "packages/contracts/src/index.ts"),
      "@hazbot/reporting": resolve(repo, "packages/reporting/src/index.ts"),
    };
    const seen = new Set<string>();
    const json: string[] = [];
    const visit = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/\b(?:import|export)\s[^;'"]*?\bfrom\s*["']([^"']+)["']/g)) {
        const spec = m[1]!;
        if (spec.endsWith(".json")) json.push(`${file.slice(repo.length + 1)} -> ${spec}`);
        else if (pkgs[spec] !== undefined) visit(pkgs[spec]!);
        else if (spec.startsWith(".")) {
          const base = resolve(dirname(file), spec);
          const candidates = [`${base}.ts`, resolve(base, "index.ts"), base.replace(/\.js$/, ".ts")];
          const hit = candidates.find((c) => {
            try {
              readFileSync(c);
              return true;
            } catch {
              return false;
            }
          });
          if (hit !== undefined) visit(hit);
        }
      }
    };
    visit(resolve(here, "extractor.ts"));
    expect(seen.size).toBeGreaterThan(10);
    expect(json).toEqual([]);
  });
});
