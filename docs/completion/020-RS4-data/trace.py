# Plan 020, unit RS4: per decomposition step, how many aggregate differences name the step's claim id, and which
# aggregates the rest (counts with no claim id in the path or value) fall in. Usage: python3 trace.py > h2-trace.md
import collections, re
STEP = {1: "ST-F-033", 2: "ST-F-017", 3: "ST-F-016", 4: "ST-F-013", 5: "ST-F-012"}
print("| Step | Claim added | Differences | Naming the claim | Naming another claim (budget, pairs) | Counts only, by aggregate |")
print("|---|---|---|---|---|---|")
for n, c in STEP.items():
    lines = [l for l in open(f"h2-diff-step{n}.txt") if l.startswith("/")]
    own = [l for l in lines if c in l]
    other = [l for l in lines if c not in l and re.search(r"ST-F-\d{3}", l)]
    rest = collections.Counter(l.split("/")[1].split(" ")[0] for l in lines if c not in l and not re.search(r"ST-F-\d{3}", l))
    print(f"| d{n} | {c} | {len(lines)} | {len(own)} | {len(other)} | " + ", ".join(f"{k} {v}" for k, v in sorted(rest.items())) + " |")
