// Plan 020, unit PA0, task 3: STATIC REACHABILITY, independent of play. For every approved statement on every flood
// page (and the open page's view pages), can any path on that page reach its seen-enough moment, and if not, why not.
// Reads only the committed tables (contracts FLOOD_STATEMENTS, FLOOD_CLAIM_MAP, FLOOD_TRIADS) and the page facts the
// situations table reads (floodPageClaims, the reach page fact). Writes tools/audit/out/static-reach.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, FLOOD_STATEMENTS, FLOOD_TRIADS } from "@hazbot/contracts";
import { floodCounterpart, floodPageClaims, FLOOD_NEVER_POSED } from "../../apps/activity/src/engine/external/flood-situations";
import { buildFloodSnapshot } from "../../apps/activity/src/sims/flooding-model/facts/snapshot";
import { onPage } from "../../apps/activity/src/curricula/open-pages";
import { LiveRecord } from "../../apps/activity/src/sims/flooding-model/seen-enough.testkit";
import pages from "../../apps/activity/src/sims/flooding-model/pages.json";

const PAGES = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5", "open:past", "open:present", "open:future"];
const presetOf = (p: string) => (p.startsWith("open:") ? p.slice(5) : (pages as any[]).find((x) => x.id === p)?.params.preset ?? "?");

const rec = (id: string) => FLOOD_CLAIM_MAP.claims.find((c) => c.id === id);

it("static reachability", () => {
  const out: any[] = [];
  for (const page of PAGES) {
    const reach = buildFloodSnapshot(new LiveRecord(page.startsWith("open:") ? "open" : page, "pa0-static").tab("graph").entries(), page, { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS }).claims!.reach.claims;
    const pageClaims = floodPageClaims(page);
    const sts = (FLOOD_STATEMENTS as readonly any[]).filter((s) => onPage(s.pages, page));
    for (const s of sts) {
      const r = rec(s.id);
      const cp = floodCounterpart(s.id);
      let own = r?.reveal;
      let via: string | null = null;
      if (own?.kind === "see-counterpart") {
        via = own.counterpart;
        own = rec(own.counterpart)?.reveal;
      }
      const avail = own?.kind === "conditions" ? own.availableOn.filter((a) => onPage([a.page], page)) : [];
      const varyTP = own?.kind === "conditions" ? own.vary.find((v) => v.id === "time-period") : undefined;
      const reachRow = reach.find((c: any) => c.id === s.id);
      const reasons: string[] = [];
      let verdict = "reachable";
      if (FLOOD_NEVER_POSED.includes(s.id)) { verdict = "never"; reasons.push("held by the owner (FLOOD_NEVER_POSED, answer f2)"); }
      else if (!r) { verdict = "no-claim-record"; reasons.push(`no claim record (${s.nodeKind} 'about' statement): no seen-enough moment; posed only by a triad sign or the console`); }
      else if (own?.kind === "cannot-show") { verdict = "cannot-show"; reasons.push(`reveal cannot-show: ${(own as any).reason.slice(0, 160)}`); }
      else if (r.seenEnough === undefined && !(via && rec(via)?.seenEnough)) { verdict = "no-seen-enough"; reasons.push("claim record has no seenEnough condition"); }
      else if (!pageClaims.includes(s.id) && !(cp && pageClaims.includes(cp))) { verdict = "not-on-page"; reasons.push(`its reveal is not available on ${page} (availableOn: ${own?.kind === "conditions" ? own.availableOn.map((a) => `${a.page}:${a.offers}`).join(",") : "-"})`); }
      else {
        if (avail.some((a) => a.offers === "part")) reasons.push(`page offers it only in part (missing: ${avail.flatMap((a) => a.missing).join("; ")})`);
        if (varyTP) { verdict = "cross-page"; reasons.push(`compares time periods (${varyTP.compare.map((g) => g.join("/")).join(" vs ")}): needs runs in every arm; this page has only ${presetOf(page)} -> needs a run on another page (the record carries it) `); }
        if (own?.kind === "conditions" && own.instructionCannotReveal.includes(page)) { verdict = "instruction-cannot"; reasons.push("the page's own instruction cannot meet its conditions (instructionCannotReveal)"); }
      }
      const triads = FLOOD_TRIADS.filter((t) => !t.retired && t.signs.some((x) => x.ref === s.id)).map((t) => t.id);
      out.push({
        page, statement: s.id, words: s.words, nodeKind: s.nodeKind, claimRecord: !!r, claimKind: r?.claimKind ?? null,
        reveal: r?.reveal.kind ?? null, via, counterpart: cp, seenEnough: r?.seenEnough ?? (via ? rec(via)?.seenEnough ?? null : null),
        comparison: own?.kind === "conditions" ? own.comparison : null,
        vary: own?.kind === "conditions" ? own.vary.map((v) => `${v.id}:${v.compare.map((g) => g.join("/")).join("|")}`) : [],
        hold: own?.kind === "conditions" ? own.hold.map((h: any) => (h.same ? `${h.id}=same` : `${h.id}∈${h.values.join("/")}`)) : [],
        offersHere: avail.map((a) => a.offers), missingHere: avail.flatMap((a) => a.missing),
        reachHere: reachRow?.reveals ?? null, inPageClaims: pageClaims.includes(s.id),
        suggestEligible: reachRow ? ["in-full", "separate-page-piece"].includes(reachRow.reveals) : false,
        triadsWithSign: triads, verdict, reasons,
      });
    }
  }
  mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
  writeFileSync(new URL("./out/static-reach.json", import.meta.url), JSON.stringify(out, null, 1));
  for (const o of out) console.log(`${o.page}\t${o.statement}\t${o.nodeKind}\t${o.reveal ?? "-"}${o.via ? `(via ${o.via})` : ""}\t${o.seenEnough ?? "-"}\t${o.offersHere.join(",") || "-"}\t${o.reachHere}\t${o.verdict}\t${o.reasons.join(" | ")}`);
});

// Wildfire a2p3, a2p4, a2p5: each approved statement of the page, its claim record and reveal, and whether the page offers it.
import { WILDFIRE_CLAIM_MAP, WILDFIRE_STATEMENTS } from "@hazbot/contracts";
it("static reachability, wildfire", () => {
  const out: any[] = [];
  for (const page of ["a2p3", "a2p4", "a2p5"]) {
    for (const s of (WILDFIRE_STATEMENTS as readonly any[]).filter((x) => x.pages.includes(page))) {
      const r = WILDFIRE_CLAIM_MAP.claims.find((c) => c.id === s.id);
      let own = r?.reveal;
      let via: string | null = null;
      if (own?.kind === "see-counterpart") {
        via = own.counterpart;
        own = WILDFIRE_CLAIM_MAP.claims.find((c) => c.id === via)?.reveal;
      }
      const avail = own?.kind === "conditions" ? own.availableOn.filter((a) => a.page === page) : [];
      const verdict = !r ? "no-claim-record" : own?.kind === "cannot-show" ? "cannot-show" : avail.length === 0 ? "not-on-page" : avail.some((a) => a.offers === "part") ? "part" : "reachable";
      out.push({
        page, statement: s.id, words: s.words, nodeKind: s.nodeKind, reveal: r?.reveal.kind ?? null, via,
        comparison: own?.kind === "conditions" ? own.comparison : null,
        vary: own?.kind === "conditions" ? own.vary.map((v) => `${v.id}:${v.compare.map((g) => g.join("/")).join("|")}`) : [],
        hold: own?.kind === "conditions" ? own.hold.map((h: any) => (h.same ? `${h.id}=same` : `${h.id}∈${h.values.join("/")}`)) : [],
        offers: avail.map((a) => `${a.offers}${a.missing.length ? ` (missing ${a.missing.join("; ")})` : ""}`),
        availableOn: own?.kind === "conditions" ? own.availableOn.map((a) => `${a.page}:${a.offers}`) : [],
        cannot: own?.kind === "cannot-show" ? (own as any).reason.slice(0, 200) : null,
        verdict,
      });
    }
  }
  writeFileSync(new URL("./out/static-reach-wildfire.json", import.meta.url), JSON.stringify(out, null, 1));
});
