import json,sys
f=sys.argv[1]; L=[json.loads(l) for l in open(f)]
M=[x for x in L if x['k']=='mo']
cats=['stock','drink','staff','hire','fac','expand','snsAd','abroad','hs','loan','ads','dia']
print(f"{'월말':>5} {'단계':>3} {'인원D/I/M/메':>11} {'매출':>6} {'팁':>4} {'급여':>5} {'월세':>4} {'공과':>4} {'창업상환':>5} | "+' '.join(f'{c:>6}' for c in cats)+" | 돈(후)")
for m in M:
    w=lambda v: round(v/1e4)
    sp=m['sp']
    print(f"{m['day']:>5} {m['st']:>3} {m['nD']:>3}/{m['nI']}/{m['nM']}/{m['nMk']:<3} {w(m['rev']):>6} {w(m['tips']):>4} {w(m['pay']):>5} {w(m['rent']):>4} {w(m['util']):>4} {w(m['debt']):>5} | "+' '.join(f"{w(sp.get(c,0)):>6}" for c in cats)+f" | {w(m['m1'])}")
