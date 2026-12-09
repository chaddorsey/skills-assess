import json,re
A='/Users/chaddorsey/hazbot-data/flood/analysis/%s-out/all+D8-strict+product/e2-aggregates.json'
L={k:json.load(open(A%k)) for k in ['pa3d0','pa3d1','pa3d2','pa3d3','pa3']}
def flat(x,p='',out=None):
    if out is None: out={}
    if isinstance(x,dict):
        for k,v in x.items(): flat(v,p+'/'+str(k),out)
    elif isinstance(x,list) and not all(not isinstance(i,(dict,list)) for i in x):
        for i,v in enumerate(x): flat(v,f'{p}[{i}]',out)
    else: out[p]=x
    return out
F={k:flat(v) for k,v in L.items()}
X='<absent>'
def diff(a,b): return {p for p in set(F[a])|set(F[b]) if F[a].get(p,X)!=F[b].get(p,X)}
D1=diff('pa3d0','pa3d1'); D2=diff('pa3d0','pa3d2'); D3=diff('pa3d0','pa3d3'); DF=diff('pa3d0','pa3'); C=diff('pa3d1','pa3')
print('final vs base',len(DF),'alias-only vs base',len(D1),'a4-only',len(D2),'a5-only',len(D3),'final vs alias-only',len(C))
print('final diffs not in a4-only or a5-only:',len(DF-(D2|D3)))
for p in sorted(DF-(D2|D3))[:30]: print('  ',p, F['pa3d0'].get(p,X), '->', F['pa3'].get(p,X), '| a4',F['pa3d2'].get(p,X),'a5',F['pa3d3'].get(p,X))
pagekey=re.compile(r'/(a4p7|a5p4|a4p5|a5p5)(/|$|\[)')
def split(S): 
    pk={p for p in S if pagekey.search(p)}
    return len(pk), len(S)-len(pk)
print('final: page-keyed (a4p5,a4p7,a5p4,a5p5) vs other', split(DF))
print('a4 only', split(D2), 'a5 only', split(D3), 'alias only', split(D1), 'content given alias', split(C))
# other (non-page-keyed) paths of the final diff
for p in sorted(p for p in DF if not pagekey.search(p))[:400]:
    print('   ',p, F['pa3d0'].get(p,X), '->', F['pa3d1'].get(p,X),'(alias) ->', F['pa3'].get(p,X))
