"""Sederhanakan busur topologi, rakit poligon kab/kota & provinsi (hasil gabung), kodekan ringkas.

python3 build.py TH_HI TH_LO   (ambang luas Visvalingam dalam satuan grid²)
"""
import os
WORK = os.environ.get("GEO_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
import json, math, pickle, sys, zlib
from collections import defaultdict

TH_HI = float(sys.argv[1]) if len(sys.argv) > 1 else 6
TH_LO = float(sys.argv[2]) if len(sys.argv) > 2 else 400
MIN_ISLE = float(sys.argv[3]) if len(sys.argv) > 3 else 16   # satuan grid² (1 = (0,0005°)² ≈ 3.080 m²)
S = pickle.load(open(f'{WORK}/topo-stage.pkl', 'rb'))
G = S['G']; arcs = S['arcs']; ranks = S['ranks']; region_arcs = S['region_arcs']; assigned = S['assigned']
REF = json.load(open(f'{WORK}/ref.json'))

def simplify(th, idxs=None):
    out = {}
    for i in (range(len(arcs)) if idxs is None else idxs):
        a = arcs[i]; rk = ranks[i]
        s = [p for p, r in zip(a, rk) if r >= th]
        if a[0] == a[-1] and len(s) < 4:
            inner = sorted(range(1, len(a) - 1), key=lambda j: -rk[j])[:3]; inner.sort()
            s = [a[0]] + [a[j] for j in inner] + [a[-1]]
            if len(s) < 4: s = a[:]
        out[i] = s
    return out

def ring_pts(refs, A):
    pts = []
    for r in refs:
        seq = A[r] if r >= 0 else list(reversed(A[~r]))
        pts.extend(seq if not pts else seq[1:])
    return pts

def area2(pts):
    s = 0
    for i in range(len(pts) - 1):
        s += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1]
    return s

def pip(pt, ring):
    x, y = pt; c = False; n = len(ring)
    for i in range(n - 1):
        x1, y1 = ring[i]; x2, y2 = ring[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c

FULL = {i: a for i, a in enumerate(arcs)}

def rev(refs): return [~r for r in reversed(refs)]

def polygons_from_rings(rings, A_for_class, A_out, min_area2=0):
    """Kelompokkan cincin jadi poligon [luar, lubang...]; orientasi dinormalkan: luar CCW (+), lubang CW (−).
    Cincin 'lubang' yang tidak berada di dalam cincin luar mana pun dianggap pulau (luar)."""
    info = []
    for refs in rings:
        full = ring_pts(refs, A_for_class)
        a = area2(full)
        if a == 0: continue
        info.append([refs, a, full])
    if not info: return []
    big = max(info, key=lambda t: abs(t[1]))
    sgn = 1 if big[1] > 0 else -1
    outers = [t for t in info if (t[1] > 0) == (sgn > 0)]
    holes = [t for t in info if (t[1] > 0) != (sgn > 0)]
    polys = [[t] for t in sorted(outers, key=lambda t: -abs(t[1]))]
    for h in holes:
        best = None
        for P in polys:
            if pip(h[2][0], P[0][2]) and (best is None or abs(P[0][1]) < abs(best[0][1])): best = P
        if best is not None: best.append(h)
        else: polys.append([h])   # sebenarnya pulau dengan orientasi terbalik
    out = []
    for k, P in enumerate(polys):
        if k > 0 and abs(P[0][1]) < min_area2: continue   # pulau sangat kecil (tetap simpan yang terbesar)
        rings_o = []
        for j, t in enumerate(P):
            refs = t[0]; ccw = t[1] > 0
            want_ccw = (j == 0)
            rings_o.append(refs if ccw == want_ccw else rev(refs))
        out.append(rings_o)
    return out

# ------------------------------------------------------------------ kab/kota (hi)
HI = simplify(TH_HI)
kab = {}
kab_sign = {}
for idx, rings in enumerate(region_arcs):
    code = assigned[idx]
    kab[code] = polygons_from_rings(rings, FULL, HI, min_area2=MIN_ISLE)

# ------------------------------------------------------------------ provinsi = gabungan kab/kota (busur yang dipakai sekali)
def merge(codes):
    # arah bersih tiap busur: +1 maju, −1 mundur; busur dalam (dipakai dua wilayah berlawanan arah) = 0
    net = defaultdict(int)
    for c in codes:
        for P in kab[c]:
            for refs in P:
                for r in refs:
                    if r >= 0: net[r] += 1
                    else: net[~r] -= 1
    edges = []
    for i, n in net.items():
        for _ in range(abs(n)): edges.append(i if n > 0 else ~i)
    start = defaultdict(list)
    def ends(r):
        a = arcs[r] if r >= 0 else list(reversed(arcs[~r]))
        return a[0], a[-1]
    for k, e in enumerate(edges): start[ends(e)[0]].append(k)
    used = set(); rings = []
    for e0 in range(len(edges)):
        e = edges[e0]
        if e0 in used: continue
        ring = [e]; used.add(e0); s0, cur = ends(e)
        guard = 0
        while cur != s0 and guard < 100000:
            guard += 1
            nxt = [x for x in start[cur] if x not in used]
            if not nxt: break
            x = nxt[0]; used.add(x); ring.append(edges[x]); cur = ends(edges[x])[1]
        if cur == s0: rings.append(ring)
        else: print('  !! cincin tidak tertutup', codes[0][:2], len(ring))
    return rings

prov_codes = sorted(REF['prov'])
prov_rings = {}
for pc in prov_codes:
    codes = [c for c in kab if c.startswith(pc + '.')]
    prov_rings[pc] = merge(codes)
prov = {}
for pc in prov_codes:
    prov[pc] = polygons_from_rings(prov_rings[pc], FULL, HI)

# ------------------------------------------------------------------ provinsi resolusi rendah (lo) untuk tampilan seluruh Indonesia
used_lo = sorted({(r if r >= 0 else ~r) for pc in prov for P in prov[pc] for refs in P for r in refs})
LO = simplify(TH_LO, used_lo)
prov_lo = {}
for pc in prov_codes:
    keep = []
    for P in prov[pc]:
        o = ring_pts(P[0], LO)
        if abs(area2(o)) < TH_LO * 6 and keep: continue   # pulau sangat kecil dibuang di tampilan nasional
        keep.append(P)
    if not keep: keep = prov[pc][:1]
    prov_lo[pc] = keep

# ------------------------------------------------------------------ kodekan: indeks ulang busur + delta
def pack(used, A):
    remap = {}; out = []
    for i in used:
        a = A[i]; flat = [a[0][0], a[0][1]]
        for j in range(1, len(a)): flat += [a[j][0] - a[j - 1][0], a[j][1] - a[j - 1][1]]
        remap[i] = len(out); out.append(flat)
    return remap, out
def rem(polys, remap):
    return [[[remap[r] if r >= 0 else ~remap[~r] for r in refs] for refs in P] for P in polys]

used_hi = sorted({(r if r >= 0 else ~r) for d in (kab, prov) for c in d for P in d[c] for refs in P for r in refs})
rh, arcs_hi = pack(used_hi, HI)
rl, arcs_lo = pack(sorted({(r if r >= 0 else ~r) for pc in prov_lo for P in prov_lo[pc] for refs in P for r in refs}), LO)
lo_obj = {'g': G, 'arcs': arcs_lo, 'prov': {pc: rem(prov_lo[pc], rl) for pc in prov_codes}}
hi_obj = {'g': G, 'arcs': arcs_hi, 'prov': {pc: rem(prov[pc], rh) for pc in prov_codes}, 'kab': {c: rem(kab[c], rh) for c in sorted(kab)}}
for name, o in (('lo', lo_obj), ('hi', hi_obj)):
    js = json.dumps(o, separators=(',', ':'))
    z = zlib.compress(js.encode(), 9)
    npts = sum(len(a) // 2 for a in o['arcs'])
    open(f'{WORK}/out/idn-{name}.json', 'w').write(js)
    open(f'{WORK}/out/idn-{name}.json.z', 'wb').write(z)
    print(f'{name}: arcs {len(o["arcs"])} pts {npts} json {len(js)/1e3:.0f} KB zlib {len(z)/1e3:.0f} KB')
print('provinsi poligon (hi):', sum(len(prov[p]) for p in prov), '| kab poligon:', sum(len(kab[c]) for c in kab), '| lo poligon:', sum(len(prov_lo[p]) for p in prov_lo))
