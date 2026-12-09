# Plan 020, unit RS4: rewrite the body of the E2 harness's CLAIM_SEEN table
# (apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts) as B1's 22 entries plus the named subset of
# the five claim records CG2 entered, each with the seenEnough of its reveal record
# (docs/pedagogy/store/authored/reveal-flood.json). Usage: python3 set_table.py <repo root> [ST-F-033 ...]
# Used by decomp.sh for the one-at-a-time decomposition; with all five it writes the committed table.
import json, re, sys
root, add = sys.argv[1], sys.argv[2:]
B1 = {"ST-F-001": "B", "ST-F-002": "B", "ST-F-004": "A", "ST-F-005": "A", "ST-F-006": "A", "ST-F-008": "A",
      "ST-F-009": "C", "ST-F-010": "E", "ST-F-011": "E", "ST-F-014": "A", "ST-F-015": "D", "ST-F-019": "A",
      "ST-F-020": "E", "ST-F-021": "A", "ST-F-023": "A", "ST-F-026": "D", "ST-F-027": "A", "ST-F-028": "A",
      "ST-F-029": "E", "ST-F-030": "A", "ST-F-031": "A", "ST-F-032": "C"}
FIVE = ["ST-F-012", "ST-F-013", "ST-F-016", "ST-F-017", "ST-F-033"]
reveal = {e["id"]: e for e in json.load(open(f"{root}/docs/pedagogy/store/authored/reveal-flood.json"))["entries"]}
table = dict(B1)
for c in add:
    assert c in FIVE, c
    table[c] = reveal[c]["seenEnough"]
# B1's own entries agree with the reveal records (F1 wrote them from this table).
for c, g in B1.items(): assert reveal[c]["seenEnough"] == g, c
ids = sorted(table)
rows = [ids[i:i + 6] for i in range(0, len(ids), 6)]
body = "\n" + "\n".join("  " + " ".join(f'"{c}": "{table[c]}",' for c in r) for r in rows) + "\n"
p = f"{root}/apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts"
s = open(p).read()
pat = re.compile(r"(const CLAIM_SEEN: Readonly<Record<string, Group>> = \{)([\s\S]*?)(\};)")
assert len(pat.findall(s)) == 1
s = pat.sub(lambda m: m.group(1) + body + m.group(3), s)
open(p, "w").write(s)
print(len(table), "entries:", ", ".join(f"{c} {table[c]}" for c in add) or "(B1's only)")
