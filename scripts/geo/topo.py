"""Bangun topologi batas kab/kota (busur bersama), sederhanakan per busur (Visvalingam), gabungkan jadi provinsi.

Keluaran: $GEO_WORK/topo-stage.pkl (busur, peringkat Visvalingam, kode resmi) untuk build.py.
Batas bersama antara dua wilayah disederhanakan SEKALI sehingga tidak ada celah/tumpang-tindih di peta.
"""
import os
WORK = os.environ.get("GEO_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
import heapq, json, math, re, sys, time
from collections import defaultdict
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shp import read_shp, read_dbf

T0 = time.time()
def log(*a): print(f"[{time.time()-T0:6.1f}s]", *a, flush=True)

G = 5e-4                      # grid pengepasan awal (derajat) ≈ 55 m
REF = json.load(open(f'{WORK}/ref.json'))

# ------------------------------------------------------------------ 1. baca & pasang ke grid
st, recs = read_shp(f'{WORK}/raw/kab/Kab_Kota.shp')
rows = read_dbf(f'{WORK}/raw/kab/Kab_Kota.dbf')
log('kab records', len(recs))

def ring_area2(r):  # 2 x luas bertanda (koordinat int)
    x = r[:, 0].astype(np.float64); y = r[:, 1].astype(np.float64)
    return float(np.dot(x[:-1], y[1:]) - np.dot(x[1:], y[:-1]))

def clean(q):
    """hapus titik berurutan yang sama & 'paku' A-B-A; pastikan tertutup."""
    keep = np.ones(len(q), bool); keep[1:] = np.any(q[1:] != q[:-1], axis=1); q = q[keep]
    pts = [tuple(p) for p in q.tolist()]
    if pts and pts[0] != pts[-1]: pts.append(pts[0])
    pts = pts[:-1]  # buka
    changed = True
    while changed and len(pts) >= 3:
        changed = False; out = []
        n = len(pts)
        i = 0
        # buang paku: p[i-1] == p[i+1]
        for i in range(n):
            out.append(pts[i])
            while len(out) >= 3 and out[-1] == out[-3]:
                out.pop(); out.pop(); changed = True
            while len(out) >= 2 and out[-1] == out[-2]:
                out.pop(); changed = True
        # sambungan awal-akhir
        while len(out) >= 3 and (out[0] == out[-1] or out[1] == out[-1] or out[0] == out[-2]):
            if out[0] == out[-1]: out.pop()
            elif out[1] == out[-1]: out.pop(); out.pop(0)
            else: out.pop(); out.pop()
            changed = True
        pts = out
    return pts  # terbuka, tanpa duplikat penutup

regions = []   # (kode_kk_shp, rings[list of open point lists])
for rec, row in zip(recs, rows):
    rings = []
    for r in rec:
        q = np.round(r / G).astype(np.int64)
        pts = clean(q)
        if len(pts) < 3: continue
        a = ring_area2(np.array(pts + [pts[0]]))
        if a == 0: continue
        rings.append(pts)
    regions.append((row, rings))
log('rings after clean', sum(len(r) for _, r in regions), 'pts', sum(len(p) for _, r in regions for p in r))

# ------------------------------------------------------------------ 2. titik simpul (junction)
nb = {}        # titik -> (prev, next) pertama
junc = set()
for _, rings in regions:
    for pts in rings:
        n = len(pts)
        for i in range(n):
            p = pts[i]; a = pts[i - 1]; b = pts[(i + 1) % n]
            s = nb.get(p)
            if s is None: nb[p] = (a, b)
            elif not ((s[0] == a and s[1] == b) or (s[0] == b and s[1] == a)): junc.add(p)
log('junctions', len(junc), 'unique pts', len(nb))
del nb

# ------------------------------------------------------------------ 3. potong cincin jadi busur, dedup
arcs = []; arc_key = {}
def add_arc(seq):
    k = tuple(seq)
    if k in arc_key: return arc_key[k]
    rk = tuple(reversed(seq))
    if rk in arc_key: return ~arc_key[rk]
    arcs.append(list(seq)); arc_key[k] = len(arcs) - 1
    return len(arcs) - 1

region_arcs = []  # per region: list of rings, ring = list of arc refs
for _, rings in regions:
    out = []
    for pts in rings:
        n = len(pts)
        js = [i for i in range(n) if pts[i] in junc]
        if not js:
            m = min(range(n), key=lambda i: pts[i])   # rotasi kanonik
            seq = pts[m:] + pts[:m] + [pts[m]]
            # arah kanonik untuk cincin tertutup: cocokkan juga versi terbalik dengan rotasi kanonik
            rs = list(reversed(seq))
            k1 = tuple(seq); k2 = tuple(rs)
            if k2 in arc_key: out.append([~arc_key[k2]]); continue
            out.append([add_arc(seq)]); continue
        refs = []
        for t in range(len(js)):
            i0 = js[t]; i1 = js[(t + 1) % len(js)]
            seq = [pts[i0]]; i = i0
            while True:
                i = (i + 1) % n; seq.append(pts[i])
                if i == i1: break
            refs.append(add_arc(seq))
        out.append(refs)
    region_arcs.append(out)
log('unique arcs', len(arcs), 'arc pts', sum(len(a) for a in arcs))

# ------------------------------------------------------------------ 4. Visvalingam per busur (rank titik)
def visv_ranks(seq):
    """kembalikan luas efektif tiap titik (inf untuk ujung). titik dibuang bila luas < ambang."""
    n = len(seq)
    if n <= 2: return [math.inf] * n
    xs = [p[0] for p in seq]; ys = [p[1] for p in seq]
    prev = list(range(-1, n - 1)); nxt = list(range(1, n + 1))
    area = [math.inf] * n
    def tri(i):
        a = prev[i]; b = nxt[i]
        return abs((xs[a] - xs[i]) * (ys[b] - ys[i]) - (xs[b] - xs[i]) * (ys[a] - ys[i])) / 2.0
    heap = []
    for i in range(1, n - 1):
        area[i] = tri(i); heap.append((area[i], i))
    heapq.heapify(heap)
    eff = [math.inf] * n; removed = [False] * n; maxa = 0.0
    while heap:
        a, i = heapq.heappop(heap)
        if removed[i] or a != area[i]: continue
        maxa = max(maxa, a); eff[i] = maxa; removed[i] = True
        p, q = prev[i], nxt[i]
        nxt[p] = q; prev[q] = p
        for j in (p, q):
            if 0 < j < n - 1 and not removed[j]:
                area[j] = tri(j); heapq.heappush(heap, (area[j], j))
    return eff

ranks = [visv_ranks(a) for a in arcs]
log('visvalingam done')

def simplify(th):
    out = []
    for a, rk in zip(arcs, ranks):
        closed = a[0] == a[-1]
        s = [p for p, r in zip(a, rk) if r >= th]
        if closed and len(s) < 4:
            # cincin tertutup: pertahankan 3 titik terpenting agar wilayah kecil tidak hilang total
            inner = sorted(range(1, len(a) - 1), key=lambda i: -rk[i])[:3]
            inner.sort(); s = [a[0]] + [a[i] for i in inner] + [a[-1]]
            if len(s) < 4: s = a[:]
        out.append(s)
    return out

# ------------------------------------------------------------------ 5. kode resmi (Kepmendagri 2025) — cocokkan nama
def norm(s):
    s = s.lower().replace('kabupaten ', '').replace('kab. ', '')
    s = re.sub(r'[^a-z0-9]', '', s)
    return s
kab_ref = REF['kab']; prov_ref = REF['prov']
by_name = defaultdict(list)
for k, v in kab_ref.items():
    by_name[norm(v)].append(k)
# nama provinsi shapefile -> kode resmi
pname = {norm(v): k for k, v in prov_ref.items()}
ALIAS_K = {'kotapadangsidempuan': '12.77', 'kepulauansiautagulandangbiaro': '71.09', 'pangkajenekepulauan': '73.10'}
ALIAS_P = {'daerahistimewayogyakarta': '34', 'diyogyakarta': '34', 'dkijakarta': '31', 'kepulauanbangkabelitung': '19', 'bangkabelitung': '19'}
def prov_code(name):
    n = norm(name)
    return pname.get(n) or ALIAS_P.get(n)

assigned = {}; problems = []
for (row, _), idx in zip(regions, range(len(regions))):
    pc = prov_code(row['PROVINSI'])
    nm = row['KAB_KOTA']
    is_kota = nm.lower().startswith('kota ')
    cands = [ALIAS_K[norm(nm)]] if norm(nm) in ALIAS_K else [k for k in by_name.get(norm(nm), []) if pc and k.startswith(pc + '.')]
    if not cands:
        cands = [k for k in by_name.get(norm(nm), [])]
    # bedakan "Kota X" vs "Kabupaten X"
    if len(cands) > 1:
        c2 = [k for k in cands if (int(k.split('.')[1]) >= 71) == is_kota]
        if c2: cands = c2
    if len(cands) == 1: assigned[idx] = cands[0]
    else: problems.append((idx, row['KODE_KK'], nm, row['PROVINSI'], pc, cands))
log('kode cocok', len(assigned), 'masalah', len(problems))
for p in problems: print('  ?', p)
dup = defaultdict(list)
for i, k in assigned.items(): dup[k].append(i)
for k, v in dup.items():
    if len(v) > 1: print('  DUP', k, [regions[i][0]['KAB_KOTA'] for i in v])
missing = sorted(set(kab_ref) - set(assigned.values()))
print('  kode resmi tanpa geometri:', [(k, kab_ref[k]) for k in missing])

import pickle
pickle.dump({'G': G, 'arcs': arcs, 'ranks': ranks, 'region_arcs': region_arcs,
           'rows': [r for r, _ in regions], 'assigned': assigned, 'problems': problems},
          open(f'{WORK}/topo-stage.pkl', 'wb'))
log('stage saved')
