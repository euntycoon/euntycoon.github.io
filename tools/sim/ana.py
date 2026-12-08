import json,sys,collections
f=sys.argv[1]
L=[json.loads(l) for l in open(f)]
D=[x for x in L if x['k']=='d']; E=[x for x in L if x['k']=='e']; H=[x for x in L if x['k']=='h']
print('days',len(D),'last',D[-1]['d'],'lv',D[-1]['lv'],'rep',D[-1]['rep'],'money',D[-1]['m'])
for e in E:
    if 'build' in e['t'] or 'bride' in e['t']: print('  ',e['day'],e['t'])
lv={}
for d in D:
    lv.setdefault(d['lv'],d['d'])
print('levels',lv)
ch={}
for d in D: ch.setdefault(d['ch'],d['d'])
print('story',ch)
def seg(a,b):
    S=[d for d in D if a<=d['d']<=b]
    if not S: return
    n=len(S); f=lambda k: sum(d[k] for d in S)/n
    rv=collections.Counter(d['rv'] for d in S)
    print(f"{a:>3}-{b:<3} sv{f('sv'):5.1f} ang{f('ang'):4.2f} uns{f('uns'):4.2f} rej{f('rej'):4.2f} resv{f('rN'):5.1f} tap{f('tap'):5.1f} drag{f('drag'):5.1f} busy{f('busy'):4.0f}% secs{f('secs'):4.0f} mv{sum(d['mv'] or 0 for d in S)/n:4.0f} early{f('early'):.2f} rv{dict(sorted(rv.items()))}")
for a in range(1,D[-1]['d']+1,50): seg(a,a+49)
print('hs',len(H),'wins',sum(h['win'] for h in H),[ (h['day'],h['score'],h['match'],h['pose']) for h in H][:30])
w=[e for e in E if 'loan' in e['t']]; print('loans',len(w), [e['day'] for e in w][:20])
