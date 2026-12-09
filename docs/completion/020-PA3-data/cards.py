import json,sys
CARD={'R-card','R-revisit','R-suggest','R-triad'}
def cards(log,page=None):
    xs=[d for d in log if d['row'] in CARD and d['outcome']=='delivered' and (page is None or d['page']==page)]
    return len(xs), [f"{d['row'][2:]}:{d.get('triad') or d['claim']}" for d in xs]
B=json.load(open(sys.argv[1])); A=json.load(open(sys.argv[2]))
def row(label,log,page=None):
    n,l=cards(log,page); print(f'| {label} | {n} | {", ".join(l)} |')
print('BEFORE (880956d)')
for k in ['fresh:a4p5:intended','fresh:a4p7:intended','fresh:a4p5:intended+extra','fresh:a4p7:intended+extra','fresh:a5p4:intended','fresh:a5p5:intended','fresh:a5p4:intended+extra','fresh:a5p5:intended+extra','fix:time-period-buttons:fresh:a5p4']:
    row(k,B[k])
for ex in ['intended','intended+extra']:
    for p in ['a4p5','a4p7','a5p4','a5p5']: row(f'continuing:{ex} on {p}',B[f'continuing:{ex}'],p)
print('AFTER (PA3)')
for k in ['fresh:a4p5:intended','fresh:a4p5:intended+extra','fresh:a5p5:intended','fresh:a5p5:intended+extra','fix:time-period-buttons:fresh:a5p5']+[k for k in A if k.startswith('pa3:')]:
    row(k,A[k])
for ex in ['intended','intended+extra']:
    for p in ['a4p5','a5p5']: row(f'continuing:{ex} on {p}',A[f'continuing:{ex}'],p)
