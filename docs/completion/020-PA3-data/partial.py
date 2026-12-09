# PA3 decomposition: build the worktree state with ONE combine (a4 or a5) on top of HEAD's harness.
import json, re, subprocess, sys
W='/Users/chaddorsey/.hazbot-worktrees/pa3'
BASE='880956d'
G=sys.argv[1]
PAIR={'a4':('a4p7','a4p5'),'a5':('a5p4','a5p5')}[G]
OTHER={'a4':'a5','a5':'a4'}[G]
def show(rev,p): return subprocess.run(['git','show',f'{rev}:{p}'],cwd=W,capture_output=True,text=True,check=True).stdout
def write(p,s): open(f'{W}/{p}','w').write(s)
def run(*a): subprocess.run(list(a),cwd=W,check=True,capture_output=True)
# 1. contracts table
p='packages/contracts/src/sims/flooding-model.ts'
s=show('HEAD',p)
s=s.replace('export const FLOOD_RETIRED_PAGES = { a4p7: "a4p5", a5p4: "a5p5" } as const',f'export const FLOOD_RETIRED_PAGES = {{ {PAIR[0]}: "{PAIR[1]}" }} as const')
nine=["a1p7","a2p1","a2p6","a3p4","a4p5","a4p7","a5p2","a5p4","a5p5"]
live=[x for x in nine if x!=PAIR[0]]
s=re.sub(r'export const FLOOD_LIVE_PAGE_IDS = \[[^\]]*\]', 'export const FLOOD_LIVE_PAGE_IDS = ['+', '.join(json.dumps(x) for x in live)+']', s)
write(p,s)
# 2. pages.json
p='apps/activity/src/sims/flooding-model/pages.json'
d=json.loads(show(BASE,p)); d=[x for x in d if x['id']!=PAIR[0]]
if G=='a5':
    for x in d:
        if x['id']=='a5p5': x['params']['timePeriodButtons']='true'
write(p,json.dumps(d,indent=2,ensure_ascii=False)+"\n")
# 3. page table: HEAD's rows for this group, base rows for the other
p='packages/contracts/src/sims/flood-page-table.ts'
head=show('HEAD',p); base=show(BASE,p)
def rows(t):
    out={}
    for m in re.finditer(r'\n  \{\n    (?:// [^\n]*\n    )*id: "(a\dp\d)",', t):
        out[m.group(1)]=m.start()
    return out
def block(t,id):
    r=rows(t); starts=sorted(r.values()); i=starts.index(r[id])
    end=starts[i+1] if i+1<len(starts) else t.index('\n] as const satisfies readonly FloodPageRow[];')
    return t[r[id]:end]
otherIds={'a4':['a4p5','a4p7'],'a5':['a5p4','a5p5']}[OTHER]
s=head
for id in otherIds: s=s.replace(block(head,id),block(base,id))
write(p,s)
# 4. generators of statements
run('node','scripts/pedagogy-statements-table.mjs','--module','flood')
run('node','scripts/pedagogy-statement-nodes-table.mjs','--module','flood')
# 5. reveal: base, re-derived from the partial pages.json; a5p4's instructionCannotReveal entry removed with the a5 combine
p='docs/pedagogy/store/authored/reveal-flood.json'
write(p,show(BASE,p))
js=f'''
import {{ readFileSync, writeFileSync }} from 'node:fs';
const {{ pagesOf, deriveAvailability }} = await import('{W}/scripts/pedagogy-reveal.mjs');
const F='{W}/{p}'; const d=JSON.parse(readFileSync(F,'utf8')); const pages=pagesOf('flooding-model');
for (const x of d.entries) {{
  if (!x.seeCounterpart && !x.cannotShow && x.availableOn) x.availableOn = deriveAvailability(x, pages, d.named || []);
  if (x.instructionCannotReveal) x.instructionCannotReveal = x.instructionCannotReveal.filter((c) => c.page !== '{PAIR[0]}');
}}
writeFileSync(F, JSON.stringify(d, null, 1) + '\\n');
'''
open('/tmp/pa3-partial-reveal.mjs','w').write(js)
run('node','/tmp/pa3-partial-reveal.mjs')
# 6. triads: base, fits.pages through this group's alias
p='docs/pedagogy/store/authored/triads-flood.json'
raw=show(BASE,p)
def fix(m):
    items=re.findall(r'"([^"]*)"',m.group(2))
    if PAIR[0] not in items: return m.group(0)
    new=[]
    for x in items:
        y=PAIR[1] if x==PAIR[0] else x
        if y not in new: new.append(y)
    ind=re.search(r'\n(\s*)"',m.group(2)).group(1)
    return m.group(1)+"\n"+",\n".join(ind+json.dumps(x) for x in new)+m.group(3)
write(p,re.sub(r'("pages": \[)((?:\s*"[^"]*",?)+)(\s*\])',fix,raw))
# 7. claim map, paths
run('node','scripts/pedagogy-claims-map-table.mjs')
run('node','scripts/pedagogy-claims-paths-table.mjs')
for c in ['reveal','triads','claims']:
    r=subprocess.run(['node',f'scripts/pedagogy-{c}.mjs','--check'],cwd=W,capture_output=True,text=True)
    print(c, r.returncode, (r.stdout+r.stderr).strip().splitlines()[-1][:200])
