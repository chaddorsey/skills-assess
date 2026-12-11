// Plan 023, unit EC7 (decision D13; section 8, EC7 "Done when", first line): the curriculum's synthetic streams.
//  - at least one stream per curriculum page (21 or more files), each named `<page id>-<short name>.jsonl`;
//  - every entry's event name is in contracts ER_EVENTS;
//  - every `MessageShown.text` is a string of docs/sims/evolution-readiness/inputs/messages.json for the page's
//    incarnation (an incarnation that `shares_model_file_with` another reads that one's strings);
//  - each stream round-trips byte for byte: exportJsonl(parseJsonl(t)) === t.
// And, for the units that replay them (EC5, EC9, EC10): each stream loads the page's own incarnation and holds at least
// one closed run by the facts fold; every layer-2 state file names its stream, places each state after a line of it,
// and every state reads (state-read.ts).
import { readFileSync } from "node:fs";
import { ER_CURRICULUM_PAGE_IDS, ER_EVENTS, ER_PAGE_TABLE } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { exportJsonl, parseJsonl } from "../../evidence/export";
import { ROOT } from "../../evidence/frames.testkit";
import { deriveErFacts } from "../../sims/evolution-readiness/facts/fold";
import { readErState } from "../../sims/evolution-readiness/facts/state-read";
import { erStreamFiles, erStreamRecord, streamEvents } from "./streams.testkit";

interface Messages {
  readonly incarnations: { readonly [id: string]: { readonly strings: readonly { readonly text: string }[]; readonly shares_model_file_with?: string } };
}
const MESSAGES = JSON.parse(readFileSync(new URL("docs/sims/evolution-readiness/inputs/messages.json", ROOT), "utf8")) as Messages;
const stringsOf = (inc: string): readonly string[] => {
  const e = MESSAGES.incarnations[inc]!;
  return MESSAGES.incarnations[e.shares_model_file_with ?? inc]!.strings.map((s) => s.text);
};
const incarnationOf = (page: string): string => ER_PAGE_TABLE.find((r) => r.id === page)!.incarnation;

const files = erStreamFiles();

describe("the curriculum's synthetic streams (plan 023 D13, unit EC7)", () => {
  it("there are at least 21 streams, at least one for every curriculum page, each named <page id>-<short name>.jsonl", () => {
    expect(files.length).toBeGreaterThanOrEqual(21);
    for (const f of files) expect(f.file).toMatch(/^a\d+p\d+-[a-z0-9]+(-[a-z0-9]+)*\.jsonl$/);
    for (const f of files) expect(ER_CURRICULUM_PAGE_IDS, f.file).toContain(f.page);
    for (const page of ER_CURRICULUM_PAGE_IDS) expect(files.filter((f) => f.page === page).length, page).toBeGreaterThanOrEqual(1);
  });

  for (const f of files) {
    describe(f.file, () => {
      const events = streamEvents(f.text);

      it("every entry's event name is in ER_EVENTS", () => {
        for (const e of events) expect(ER_EVENTS as readonly string[], e.name).toContain(e.name);
      });

      it("every MessageShown.text is a string of messages.json for the page's incarnation", () => {
        const strings = stringsOf(incarnationOf(f.page));
        for (const e of events.filter((x) => x.name === "MessageShown")) expect(strings).toContain((e.data as { text: string }).text);
      });

      it("round-trips byte for byte: exportJsonl(parseJsonl(t)) === t", () => {
        expect(exportJsonl(parseJsonl(f.text))).toBe(f.text);
      });

      it("loads the page's incarnation first, and holds at least one closed run by the facts fold", () => {
        expect(events[0]!.name).toBe("ModelLoaded");
        expect((events[0]!.data as { model: string }).model).toBe(incarnationOf(f.page));
        const facts = deriveErFacts(erStreamRecord(f.text, f.page, f.states), f.page);
        expect(facts.model).toBe(incarnationOf(f.page));
        expect(facts.runs.filter((r) => r.closed).length).toBeGreaterThanOrEqual(1);
        // Every message the stream shows is one the model's table reads.
        expect(facts.verdicts.every((v) => v.known)).toBe(true);
      });

      if (f.states !== null) {
        it("its layer-2 states name it, sit after one of its lines and read as plan 022 K10 states", () => {
          expect(f.states!.stream).toBe(f.file);
          for (const s of f.states!.states) {
            expect(s.after).toBeGreaterThanOrEqual(0);
            expect(s.after).toBeLessThan(events.length);
            expect(readErState(s.state)).not.toBeNull();
          }
          const facts = deriveErFacts(erStreamRecord(f.text, f.page, f.states), f.page);
          expect(facts.states).toHaveLength(f.states!.states.length);
        });
      }
    });
  }
});
