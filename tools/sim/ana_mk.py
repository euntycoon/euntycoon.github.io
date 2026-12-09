import json,sys,collections
L=[json.loads(l) for l in open(sys.argv[1])]
C={}
for x in L:
    if x['k']=='mk' and 'kind' not in x and x['id'] not in C: C[x['id']]=x
C=list(C.values()); MD=[x for x in L if x['k']=='md']; MA=[x for x in L if 'kind' in x]
E=[x for x in L if x['k']=='e']
for e in E:
    if 'build' in e['t'] or 'bride' in e['t'] or 'nail' in e['t'] or 'mk' in e['t']: print('  ev',e['day'],e['t'])
print('cust',len(C))
def grp(f):
    G=collections.defaultdict(list)
    for c in C: G[f(c)].append(c)
    return G
def avg(L,k): v=[x[k] for x in L if x.get(k) is not None]; return sum(v)/len(v) if v else 0
for k,G in sorted(grp(lambda c:(c['team'],c['svc'],c.get('hair'))).items(), key=lambda kv:str(kv[0])):
    outs=collections.Counter(c['out'] for c in G)
    print(f"{str(k):38} n{len(G):4} out{dict(outs)} tot{avg(G,'tot'):5.1f}s chk{avg(G,'tChk'):4.1f} work1{avg(G,'tFirstWork'):4.1f} hall{avg(G,'wHall'):4.1f} drag{avg(G,'wDrag'):4.1f} full{avg(G,'wFull'):4.1f} qSeat{avg(G,'wQueueSeat'):4.1f} minPat{avg(G,'minPat'):4.0f} drags{avg(G,'drags'):.2f}")
# 시기별
for a in range(200,600,50):
    S=[c for c in C if a<=c['day']<a+50]
    if not S: continue
    outs=collections.Counter(c['out'] for c in S)
    print(f"day{a}-{a+49} n{len(S)} {dict(outs)} tot{avg(S,'tot'):.1f} hall{avg(S,'wHall'):.1f} full{avg(S,'wFull'):.1f} qSeat{avg(S,'wQueueSeat'):.1f} minPat{avg(S,'minPat'):.0f}")
# 일별 예약
def seg(a,b):
    S=[d for d in MD if a<=d['day']<=b and d['mkOpen']]
    if not S: return
    st=collections.Counter(); nst=collections.Counter()
    for d in S:
        for t in d['mkSt'].split():
            k,v=t.split(':'); st[k]+=int(v)
        for t in d['nSt'].split():
            k,v=t.split(':'); nst[k]+=int(v)
    n=len(S)
    print(f"{a}-{b} days{n} mkResv{sum(d['mkResv'] for d in S)/n:.1f} {dict(st)} mkCnt{sum(d['mkCnt'] for d in S)/n:.1f} mkRev{sum(d['mkRev'] for d in S)/n/1e4:.0f}만 | nResv{sum(d['nResv'] for d in S)/n:.1f} {dict(nst)} nailCnt{sum(d['nailCnt'] for d in S)/n:.1f} nailRev{sum(d['nailRev'] for d in S)/n/1e4:.0f}만 seats mk{S[-1]['mkSeats']} n{S[-1]['nailSeats']} p{S[-1]['pedi']} staff mk{S[-1]['mkD']}/{S[-1]['mkI']} n{S[-1]['nD']}/{S[-1]['nI']}")
for a in range(200,600,25): seg(a,a+24)
print('anoms',collections.Counter(a['kind'] for a in MA))
for a in MA[:60]: print('  ',a)
