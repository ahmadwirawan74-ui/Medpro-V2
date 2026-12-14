import os
WORK = os.environ.get("GEO_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
import json, heapq, math
REF=json.load(open(f'{WORK}/ref.json')); hi=json.load(open(f'{WORK}/out/idn-hi.json')); G=hi['g']
A=[]
for f in hi['arcs']:
    x,y=f[0],f[1]; pts=[(x*G,y*G)]
    for i in range(2,len(f),2): x+=f[i]; y+=f[i+1]; pts.append((x*G,y*G))
    A.append(pts)
def ring(refs):
    out=[]
    for r in refs:
        s=A[r] if r>=0 else A[~r][::-1]
        out.extend(s if not out else s[1:])
    return out
def area(r): return sum(r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1] for i in range(len(r)-1))/2
def seg_dist2(px,py,a,b):
    x,y=a; dx=b[0]-x; dy=b[1]-y
    if dx or dy:
        t=((px-x)*dx+(py-y)*dy)/(dx*dx+dy*dy)
        if t>1: x,y=b
        elif t>0: x+=dx*t; y+=dy*t
    dx=px-x; dy=py-y; return dx*dx+dy*dy
def pt_to_poly(x,y,poly):
    inside=False; m=math.inf
    for r in poly:
        for i in range(len(r)-1):
            a=r[i]; b=r[i+1]
            if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]: inside=not inside
            m=min(m,seg_dist2(x,y,a,b))
    return (1 if inside else -1)*math.sqrt(m)
def polylabel(poly, prec=0.005):
    xs=[p[0] for p in poly[0]]; ys=[p[1] for p in poly[0]]
    x0,y0,x1,y1=min(xs),min(ys),max(xs),max(ys); w=x1-x0; h=y1-y0; cs=min(w,h)
    if cs==0: return [x0,y0]
    hcs=cs/2; q=[]
    def cell(x,y,hh):
        d=pt_to_poly(x,y,poly); return (-(d+hh*math.sqrt(2)), x,y,hh,d)
    x=x0
    while x<x1:
        y=y0
        while y<y1: heapq.heappush(q,cell(x+hcs,y+hcs,hcs)); y+=cs
        x+=cs
    # tebakan awal: centroid
    a=0; cx=0; cy=0; r=poly[0]
    for i in range(len(r)-1):
        f=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1]; a+=f; cx+=(r[i][0]+r[i+1][0])*f; cy+=(r[i][1]+r[i+1][1])*f
    best=cell(cx/(3*a),cy/(3*a),0) if a else cell(x0+w/2,y0+h/2,0)
    b2=cell(x0+w/2,y0+h/2,0)
    if b2[4]>best[4]: best=b2
    n=0
    while q and n<4000:
        c=heapq.heappop(q); n+=1
        if c[4]>best[4]: best=c
        if -c[0]-best[4]<=prec: continue
        hh=c[3]/2
        for dx in (-hh,hh):
            for dy in (-hh,hh): heapq.heappush(q,cell(c[1]+dx,c[2]+dy,hh))
    return [round(best[1],4), round(best[2],4)]
def info(polys):
    rings=[[ring(R) for R in P] for P in polys]
    allp=[p for P in rings for R in P for p in R]
    xs=[p[0] for p in allp]; ys=[p[1] for p in allp]
    big=max(rings,key=lambda P:abs(area(P[0])))
    return polylabel(big), [round(min(xs),4),round(min(ys),4),round(max(xs),4),round(max(ys),4)]
out={'prov':{},'kab':{}}
for lvl in ('prov','kab'):
    for code,polys in hi[lvl].items():
        c,b=info(polys)
        nm=REF[lvl][code]; p=REF['pend'].get(code); l=REF['luas'].get(code)
        out[lvl][code]={'n':nm,'p':[p['pria'],p['wanita'],p['total']] if p else None,'l':l,'c':c,'b':b}
miss=[(k,v['n']) for lvl in out for k,v in out[lvl].items() if v['l'] is None]
print('tanpa luas:',miss)
json.dump(out,open(f'{WORK}/out/idn-ref.json','w'),ensure_ascii=False,separators=(',',':'))
print('ref size',len(json.dumps(out,ensure_ascii=False,separators=(',',':'))))
print(out['prov']['31'], out['kab']['31.71'], out['prov']['95'])
