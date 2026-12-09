import json,sys
a=json.load(open(sys.argv[1])); b=json.load(open(sys.argv[2]))
out=[]
def walk(x,y,p):
    if isinstance(x,dict) and isinstance(y,dict):
        for k in list(x.keys())+[k for k in y if k not in x]:
            if k not in y: out.append((p+'/'+k,'REMOVED',json.dumps(x[k])[:200]))
            elif k not in x: out.append((p+'/'+k,'ADDED',json.dumps(y[k])[:200]))
            else: walk(x[k],y[k],p+'/'+k)
    elif isinstance(x,list) and isinstance(y,list) and all(not isinstance(v,(dict,list)) for v in x+y):
        if x!=y: out.append((p,'LIST',f"-{sorted(set(map(str,x))-set(map(str,y)))} +{sorted(set(map(str,y))-set(map(str,x)))}" + (" (order)" if sorted(map(str,x))==sorted(map(str,y)) else "")))
    elif isinstance(x,list) and isinstance(y,list) and len(x)==len(y):
        for i,(u,v) in enumerate(zip(x,y)): walk(u,v,f"{p}[{i}]")
    elif x!=y: out.append((p,'CHANGED',json.dumps(x)[:150]+' -> '+json.dumps(y)[:150]))
walk(a,b,'')
for o in out: print(*o, sep=' | ')
print(len(out),'differences', file=sys.stderr)
