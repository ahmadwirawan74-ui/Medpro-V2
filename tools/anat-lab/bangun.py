"""MedPro Anatomy Lab — pembuat paket model 3D (format ZA3D v4).

Masukan : model HD MedPro (turunan Z-Anatomy / BodyParts3D, CC BY-SA 4.0) dan daerah perlekatan otot dari Z-Anatomy.
Keluaran: paket yang setiap strukturnya tetap terpisah (tidak ada mesh yang digabung), dengan sifat permukaan yang dihitung
          dari mesh resolusi penuh lalu disimpan per titik:
            - normal halus           supaya bentuk tetap licin walau segitiganya jauh lebih sedikit
            - dua bayangan celah     (bersama sistemnya, dan sendirian saat diisolasi)
            - kadar tendo 0..1       peralihan otot ke tendo bertahap, bukan tepi segitiga yang sobek
            - arah serat otot        dari origo ke insersio (persamaan Laplace pada permukaan otot)
Pemakaian: python bangun.py <sumber.bin> <folder data|-> <keluar.bin> <galat mm> <profil lite|hd|female>
"""
import sys, os, re, json, time, zlib, struct
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as spl
from scipy.spatial import cKDTree
import ctypes as ct, meshoptimizer as mo
from meshoptimizer._loader import lib as _mo
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "anat3d-pipeline", "female2"))
from za3d import load, decode_sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sandi
SRC, DATA, OUT, GALAT, PROFIL = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]) / 1000, sys.argv[5]
ONLY = set(sys.argv[6].split(",")) if len(sys.argv) > 6 else None
b, H, G0 = load(SRC); PAL = H["palette"]; BMIN = np.array(H["bmin"]); SC = np.array(H["scale"]); t00 = time.time()
_mo.meshopt_simplifyWithAttributes.argtypes = [ct.c_void_p, ct.c_void_p, ct.c_size_t, ct.c_void_p, ct.c_size_t, ct.c_size_t, ct.c_void_p, ct.c_size_t, ct.c_void_p, ct.c_size_t, ct.c_void_p, ct.c_size_t, ct.c_float, ct.c_uint, ct.c_void_p]; _mo.meshopt_simplifyWithAttributes.restype = ct.c_size_t
def sederhana(I, P, A, w, galat, opsi=0):
    """Kurangi segitiga selama galatnya di bawah batas (relatif terhadap ukuran struktur). Titik yang tersisa adalah titik asli."""
    I = np.ascontiguousarray(I, np.uint32).reshape(-1); P = np.ascontiguousarray(P, np.float32); A = np.ascontiguousarray(A, np.float32); w = np.asarray(w, np.float32); d = np.zeros(I.size, np.uint32); e = ct.c_float(0)
    n = _mo.meshopt_simplifyWithAttributes(d.ctypes.data, I.ctypes.data, I.size, P.ctypes.data, len(P), 12, A.ctypes.data, 4 * A.shape[1], w.ctypes.data, len(w), None, 12, float(galat), opsi, ct.addressof(e)); return d[:n].reshape(-1, 3).astype(np.int64)
RASIO = {"4": 1.45, "5": 1.0, "6": 1.3, "7": 1.0, "8": 1.25, "9": 1.3}   # permukaan otot yang luas tahan galat lebih besar daripada tengkorak dan pembuluh
RAMBUT = re.compile(r"hair|eyelash|eyebrow", re.I)
SEMBUNYI = re.compile(r"^(Palmar aponeurosis|Cornea|Lens|Vitreous body|Anterior chamber of eyeball|Anterior segment of eyeball|Posterior segment of eyeball)\b")   # yang bening pada mata hidup, dan aponeurosis palmaris yang membungkus seluruh tangan seperti sarung: tersembunyi pada tampilan awal, tetap bisa dibuka
log = lambda *a: print(f"[{time.time() - t00:6.1f}]", *a, flush=True)

# ------------------------------------------------------------------ alat bantu mesh
def lebur(V, T, kunci=None):
    """Satukan titik yang tepat berimpit (dan sama kuncinya)."""
    q = np.round((V - BMIN) / SC).astype(np.int64); k = (q[:, 0] << 34) | (q[:, 1] << 17) | q[:, 2]
    if kunci is not None: k = np.stack([k, kunci], 1); _, ix, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    else: _, ix, inv = np.unique(k, return_index=True, return_inverse=True)
    inv = inv.reshape(-1); T2 = inv[T]; ok = (T2[:, 0] != T2[:, 1]) & (T2[:, 1] != T2[:, 2]) & (T2[:, 0] != T2[:, 2]); return V[ix], T2[ok], ix, ok
def normal(V, T):
    """Normal titik berbobot sudut."""
    a, b_, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; fn = np.cross(b_ - a, c - a); L = np.linalg.norm(fn, axis=1, keepdims=True); fn = fn / np.maximum(L, 1e-18); N = np.zeros_like(V)
    for i, (p, q, r) in enumerate(((a, b_, c), (b_, c, a), (c, a, b_))):
        u, w = q - p, r - p; cs = (u * w).sum(1) / np.maximum(np.linalg.norm(u, axis=1) * np.linalg.norm(w, axis=1), 1e-18); np.add.at(N, T[:, i], fn * np.arccos(np.clip(cs, -1, 1))[:, None])
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def tetangga(n, T):
    i = np.concatenate([T[:, 0], T[:, 1], T[:, 2], T[:, 1], T[:, 2], T[:, 0]]); j = np.concatenate([T[:, 1], T[:, 2], T[:, 0], T[:, 0], T[:, 1], T[:, 2]])
    A = sp.csr_matrix((np.ones(len(i)), (i, j)), shape=(n, n)); A.data[:] = 1; d = np.asarray(A.sum(1)).reshape(-1); return sp.diags(1 / np.maximum(d, 1)) @ A
def luar(V, T):
    """Balik urutan segitiga pada komponen tertutup yang menghadap ke dalam."""
    n = len(V); A = sp.csr_matrix((np.ones(len(T) * 3), (np.concatenate([T[:, 0], T[:, 1], T[:, 2]]), np.concatenate([T[:, 1], T[:, 2], T[:, 0]]))), shape=(n, n)); k, lab = sp.csgraph.connected_components(A, directed=False)
    e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); ek = e[:, 0] * n + e[:, 1]; _, inv, cnt = np.unique(ek, return_inverse=True, return_counts=True); buka = cnt[inv.reshape(-1)] == 1; tl = lab[T[:, 0]]
    nb = np.bincount(np.tile(tl, 3), buka, minlength=k); ne = np.bincount(np.tile(tl, 3), minlength=k); tutup = nb <= ne * .01
    c = np.stack([np.bincount(lab, V[:, x], minlength=k) / np.maximum(np.bincount(lab, minlength=k), 1) for x in range(3)], 1); P = V - c[lab]
    vol = np.bincount(tl, np.einsum("ij,ij->i", P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])) / 6, minlength=k); bal = tutup & (vol < 0); T = T.copy(); m = bal[tl]; T[m] = T[m][:, ::-1]; return T, (~tutup)[lab]
def lap(V, T):
    """Matriks Laplace kotangen."""
    n = len(V); I, J, W = [], [], []
    for a, b_, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
        u, w = V[T[:, a]] - V[T[:, c]], V[T[:, b_]] - V[T[:, c]]; ct = (u * w).sum(1) / np.maximum(np.linalg.norm(np.cross(u, w), axis=1), 1e-12); ct = np.clip(ct, .02, 20) * .5; I += [T[:, a], T[:, b_]]; J += [T[:, b_], T[:, a]]; W += [ct, ct]
    A = sp.csr_matrix((np.concatenate(W), (np.concatenate(I), np.concatenate(J))), shape=(n, n)); return sp.diags(np.asarray(A.sum(1)).reshape(-1)) - A
def alir(V, T, phi):
    """Arah gradien fungsi pada tiap titik."""
    a, b_, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(b_ - a, c - a); A2 = np.maximum((n * n).sum(1, keepdims=True), 1e-24)
    g = (np.cross(n, c - b_) * phi[T[:, 0]][:, None] + np.cross(n, a - c) * phi[T[:, 1]][:, None] + np.cross(n, b_ - a) * phi[T[:, 2]][:, None]) / A2; L = np.linalg.norm(g, axis=1, keepdims=True); g = g / np.maximum(L, 1e-9) * np.sqrt(A2); G = np.zeros_like(V)
    for i in range(3): np.add.at(G, T[:, i], g)
    return G

# ------------------------------------------------------------------ arah serat otot
LEKAT = {}
if DATA != "-":
    z = np.load(DATA + "/lekat.npz"); LV = z["V"]; J = json.load(open(DATA + "/lekat.json"))
    for a in J:
        m = re.match(r"^(.*)\.(o|e)\d*(l|r)?$", a["n"]); p = LV[a["v"][0]:a["v"][0] + a["v"][1]]; LEKAT.setdefault(m[1], []).append((m[2], p))
        LEKAT[m[1]].append((m[2], p * [-1, 1, 1]))   # Z-Anatomy melukis satu sisi untuk sebagian otot; pasangannya adalah cerminnya
INDUK = [(r"biceps brachii", "Biceps brachii muscle"), (r"biceps femoris", "Biceps femoris muscle"), (r"triceps brachii", "Triceps brachii muscle"), (r"deltoid|Acromial part|Clavicular part of deltoid|Spinal part", "Deltoid muscle"), (r"masseter", "Masseter"), (r"lateral pterygoid", "Lateral pterygoid muscle"), (r"adductor pollicis", "Adductor pollicis"), (r"extensor carpi ulnaris", "Extensor carpi ulnaris"), (r"flexor carpi ulnaris", "Flexor carpi ulnaris"), (r"flexor digitorum superficialis", "Flexor digitorum superficialis"), (r"pronator teres", "Pronator teres"), (r"pectoralis major", "Pectoralis major muscle"), (r"psoas major|iliacus", "Iliopsoas muscle"), (r"gastrocnemius|soleus", "Triceps surae muscle"), (r"vastus|rectus femoris", "Quadriceps femoris muscle")]
MELINGKAR = re.compile(r"orbicularis|external anal sphincter|external urethral sphincter", re.I)
STAT = {"lekat": 0, "ujung": 0, "lingkar": 0}
def telusur(V, T, d, phi):
    """Tiap titik diikuti sepanjang seratnya sampai potongan tengah otot (phi = 0,5). Semua titik pada serat yang sama mendapat tempat yang sama."""
    n = len(V); D = np.where((phi > .5)[:, None], -d, d); I, J, K, B, G = [], [], [], [], []
    for a, b_, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
        v, p, q = T[:, a], T[:, b_], T[:, c]; e1, e2, t = V[p] - V[v], V[q] - V[v], D[v]; g11, g12, g22 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1); r1, r2 = (e1 * t).sum(1), (e2 * t).sum(1); det = np.maximum(g11 * g22 - g12 * g12, 1e-24)
        I.append(v); J.append(p); K.append(q); B.append((g22 * r1 - g12 * r2) / det * np.sqrt(g11)); G.append((g11 * r2 - g12 * r1) / det * np.sqrt(g22))
    I, J, K, B, G = map(np.concatenate, (I, J, K, B, G)); mutu = np.minimum(B, G) / np.maximum(np.abs(B) + np.abs(G), 1e-12) + (np.maximum(B, G) <= 0) * -9; o = np.lexsort((-mutu, I)); first = np.r_[True, I[o][1:] != I[o][:-1]]; pil = o[first]; v = I[pil]
    bb, gg = np.maximum(B[pil], 0), np.maximum(G[pil], 0); m = bb + gg; ok = m > 1e-9; wb, wg = np.where(ok, bb / np.maximum(m, 1e-9), 0), np.where(ok, gg / np.maximum(m, 1e-9), 0); benih = np.ones(n, bool); benih[v[ok]] = False; benih |= np.abs(phi - .5) < .015
    maju = ~benih[v]; v, jj, kk, wb, wg = v[maju], J[pil][maju], K[pil][maju], wb[maju], wg[maju]; W = sp.csr_matrix((np.concatenate([wb, wg]), (np.concatenate([v, v]), np.concatenate([jj, kk]))), shape=(n, n)); eps = np.where(benih, 1.0, 2e-4)
    # titik benih digeser sepanjang serat tepat ke potongan tengah, supaya tidak ada gelombang pada guratannya
    a, b_, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; nn = np.cross(b_ - a, c - a); A2 = np.maximum((nn * nn).sum(1, keepdims=True), 1e-24); gt = np.linalg.norm((np.cross(nn, c - b_) * phi[T[:, 0]][:, None] + np.cross(nn, a - c) * phi[T[:, 1]][:, None] + np.cross(nn, b_ - a) * phi[T[:, 2]][:, None]) / A2, axis=1); ar = np.sqrt(A2[:, 0]); gm = np.zeros(n); wa = np.zeros(n)
    for k in range(3): np.add.at(gm, T[:, k], gt * ar); np.add.at(wa, T[:, k], ar)
    gm = gm / np.maximum(wa, 1e-18); ges = np.where(np.abs(phi - .5) < .03, (.5 - phi) / np.maximum(gm, 1e-3), 0); P0 = V + d * ges[:, None]
    A = sp.diags(np.where(benih, 1.0, 1 + 2e-4)) - W; return spl.spsolve(A.tocsc(), P0 * eps[:, None])
def serat(nama, V, T, N, w):
    """Koordinat melintang serat (dua angka, meter) supaya guratan otot mengikuti arah origo ke insersio, juga pada otot yang melengkung."""
    if len(V) < 12: return np.zeros((len(V), 2)), .01
    c = V.mean(0)
    if MELINGKAR.search(nama):
        STAT["lingkar"] += 1; _, _, U = np.linalg.svd(V - c, full_matrices=False); r = V - c; ax = r @ U[2]; q = np.stack([np.linalg.norm(r - ax[:, None] * U[2], axis=1), ax], 1); return q - q.min(0), float(np.ptp(q, axis=0).max())
    P = [x for x in LEKAT.get(nama, [])] + [x for r, k in INDUK if re.search(r, nama, re.I) for x in LEKAT.get(k, [])]; tr = cKDTree(V); r0 = max(.004, .03 * np.ptp(V, axis=0).max()); S = {"o": set(), "e": set()}
    for lp in (r0 * 1.6, r0 * 3, .015):
        for k, p in P:
            if len(S[k]) > 3 and lp > r0 * 1.7: continue
            dd, ii = tr.query(p); near = dd < lp
            if near.any(): S[k].update(ii[near].tolist())
        if len(S["o"]) > 2 and len(S["e"]) > 2: break
    o, e = np.array(sorted(S["o"] - S["e"]), int), np.array(sorted(S["e"] - S["o"]), int)
    if (len(o) > 2) != (len(e) > 2):   # hanya satu ujung yang dilukis: ujung lainnya adalah bagian terjauh menurut jarak di permukaan
        ada = o if len(o) > 2 else e; E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); G = sp.csr_matrix((np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1) + 1e-7, (E[:, 0], E[:, 1])), shape=(len(V), len(V))); jr = sp.csgraph.dijkstra(G, directed=False, indices=ada, min_only=True); jr = np.where(np.isfinite(jr), jr, 0); far = np.where(jr >= np.quantile(jr, .94))[0]; STAT["satu"] = STAT.get("satu", 0) + 1
        if len(o) > 2: e = np.setdiff1d(far, o)
        else: o = np.setdiff1d(far, e)
    if len(o) < 2 or len(e) < 2:
        STAT["ujung"] += 1; UJUNG.add(nama); _, _, U = np.linalg.svd(V - c, full_matrices=False); s = (V - c) @ U[0]; o, e = np.where(s <= np.quantile(s, .05))[0], np.where(s >= np.quantile(s, .95))[0]
    else: STAT["lekat"] += 1
    L = lap(V, T).tocsr(); n = len(V); fix = np.zeros(n, bool); phi = np.zeros(n); fix[o] = fix[e] = True; phi[e] = 1; bebas = ~fix
    if bebas.any(): A = L[bebas][:, bebas] + sp.identity(int(bebas.sum())) * 1e-8; phi[bebas] = spl.spsolve(A.tocsc(), -(L[bebas][:, fix] @ phi[fix]))
    h = np.sort(phi); phi = np.interp(phi, h, np.linspace(0, 1, n)); d = alir(V, T, phi); M = tetangga(n, T); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-12)
    for _ in range(4): d = .4 * d + .6 * (M @ d)
    d -= N * (d * N).sum(1, keepdims=True); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); q = telusur(V, T, d, phi); q = np.where(np.isfinite(q), q, V)
    for _ in range(6): q = .4 * q + .6 * (M @ q)
    m = np.abs(phi - .5) < .06; m = m if m.sum() > 8 else np.ones(n, bool); c = q[m].mean(0); _, _, U = np.linalg.svd(q[m] - c, full_matrices=False); q = (q - c) @ U[:2].T; lo, hi = np.quantile(q, .002, axis=0), np.quantile(q, .998, axis=0); q = np.clip(q, lo, hi) - lo; return q, float((hi - lo).max())
UJUNG = set()

# ------------------------------------------------------------------ baca sumber
SIS = []
for s in H["systems"]:
    P, pal, I = decode_sys(b, H, G0, s); P = P.astype(np.float64); L = []
    for o in s["objs"]:
        v0, vn, tt0, tn = o[2:6]; V = P[v0:v0 + vn]; T = I[tt0:tt0 + tn] - v0; L.append({"r": o, "V": V, "T": T, "pal": pal[v0:v0 + vn]})
    SIS.append((s, L)); log(s["name"], len(L), "struktur", s["nt"], "segitiga")

# Model perempuan adalah deformasi model laki-laki dengan urutan titik yang sama. Serat dihitung pada bentuk asal, lalu ikut titiknya.
ASAL = {}; TPL = {}
if os.environ.get("ASAL"):
    ba, Ha, ga = load(os.environ["ASAL"])
    for s in Ha["systems"]:
        P, _, _ = decode_sys(ba, Ha, ga, s)
        for o in s["objs"]: ASAL[(s["id"], o[0])] = P[o[2]:o[2] + o[3]].astype(np.float64)
# ------------------------------------------------------------------ satu struktur
def olah(sid, o):
    r = o["r"]; V, T, pal = o["V"], o["T"], o["pal"]; kecil = r[9] < 45; otot = sid == "4"
    tendo = np.array([p["m"] in ("Tendon", "Fascia") for p in PAL]); jenis = np.unique(pal)
    Vg, Tg, ixg, okg = lebur(V, T); Tg, buka = luar(Vg, Tg); Ng = normal(Vg, Tg)
    campur = otot and len(jenis) > 1 and tendo[jenis].any() and not tendo[jenis].all()
    w = np.zeros(len(Vg)); d = None; uk = 0.0
    if otot:
        if campur:
            ft = tendo[pal[T[okg][:, 0]]].astype(float); ar = np.linalg.norm(np.cross(Vg[Tg[:, 1]] - Vg[Tg[:, 0]], Vg[Tg[:, 2]] - Vg[Tg[:, 0]]), axis=1) + 1e-12; s1 = np.zeros(len(Vg)); s2 = np.zeros(len(Vg))
            for i in range(3): np.add.at(s1, Tg[:, i], ft * ar); np.add.at(s2, Tg[:, i], ar)
            w = s1 / np.maximum(s2, 1e-18); M = tetangga(len(Vg), Tg); k = 5 if len(Vg) < 1500 else 9 if len(Vg) < 6000 else 14
            for _ in range(k): w = .35 * w + .65 * (M @ w)
        elif tendo[jenis].all(): w[:] = 1
        Va = ASAL.get((sid, r[0])); sama = Va is not None and len(Va) == len(V); Vs = Va[ixg] if sama else Vg; d, uk = serat(re.sub(r"\.[lr]$", "", r[0]), Vs, Tg, normal(Vs, Tg) if sama else Ng, w)
        utama = [p for p in jenis if not tendo[p]] or [int(jenis[0])]; hit = np.bincount(pal, minlength=len(PAL)); pg = np.full(len(Vg), max(utama, key=lambda p: hit[p]), np.uint8)
        VV, TT, map_ = Vg, Tg, np.arange(len(Vg)); PV = pg
    else:
        # titik pada batas bahan tetap digandakan supaya warnanya tidak bercampur
        VV, TT, ix, ok = lebur(V, T, pal.astype(np.int64)); PV = pal[ix]; tr = cKDTree(Vg); _, map_ = tr.query(VV)
        # arah segitiga disamakan dengan hasil perbaikan
        a = np.cross(VV[TT[:, 1]] - VV[TT[:, 0]], VV[TT[:, 2]] - VV[TT[:, 0]]); m = (a * (Ng[map_[TT[:, 0]]] + Ng[map_[TT[:, 1]]] + Ng[map_[TT[:, 2]]])).sum(1) < 0; TT = TT.copy(); TT[m] = TT[m][:, ::-1]
    NN = Ng[map_]; WW = w[map_]
    if sid == "9":
        dl = np.array([PAL[p]["m"] == "Skin-in" for p in PV]); tdl = dl[TT[:, 0]]
        if tdl.any(): NN = NN.copy(); Nd = normal(VV, TT[tdl]); NN[dl] = Nd[dl]
        if (~tdl).any(): NN = NN.copy() if not tdl.any() else NN; jk, ii = KULIT["tr"].query(VV[~dl]); NN[~dl] = KULIT["N"][ii]; VV = VV.copy(); g = np.where(~dl)[0][jk < 7e-4]; VV[g] = KULIT["V"][ii[jk < 7e-4]]
    # penyederhanaan: posisi + normal + kadar tendo ikut dijaga
    e = GALAT * RASIO.get(sid, 1.0) * (.55 if r[9] < 60 else .75 if r[9] < 140 else 1.0) * (.8 if VV[:, 1].mean() > 1.42 else 1.0)
    if r[10] == "C": e *= .8
    P32 = VV.astype(np.float32); ukur = np.float32(np.ptp(VV, axis=0).max() or 1); att = np.concatenate([NN, WW[:, None]] + ([d[map_] / max(uk, 1e-6)] if d is not None else []), 1).astype(np.float32); wt = np.array([.25, .25, .25, .35] + ([uk / ukur * 5, uk / ukur * 5] if d is not None else []), np.float32) * float(min(1.0, GALAT / ukur * 6 + .02))
    TS = sederhana(TT, P32, att, wt, e / ukur, 1 if sid == "9" else 0)   # 1 = tepi dikunci
    if len(TS) < 4: TS = TT
    f = np.zeros(TS.size, np.uint32); mo.optimize_vertex_cache_strip(f, TS.astype(np.uint32).reshape(-1).copy(), TS.size, len(VV)); TS = f.reshape(-1, 3).astype(np.int64)
    flat = TS.reshape(-1); u, first = np.unique(flat, return_index=True); order = u[np.argsort(first, kind="stable")]; rank = np.full(len(VV), -1, np.int64); rank[order] = np.arange(len(order))
    o.update(P=VV[order], I=rank[flat].reshape(-1, 3), N=NN[order], W=WW[order], pal2=PV[order], F=d[map_][order] if d is not None else None, buka=buka[map_][order], uk=uk, Vg=Vg, Tg=Tg)
    return len(TS)

KULIT = {}
def siap_kulit(L):
    """Permukaan luar semua regio kulit disatukan (titik berjarak < 0,6 mm dianggap satu) supaya sambungan regio tidak terlihat."""
    V, T, n = [], [], 0
    for o in L:
        dl = np.array([PAL[p]["m"] in ("Skin-in", "Black", "Nail") for p in o["pal"]]); t = o["T"][~dl[o["T"][:, 0]]]
        if len(t): V.append(o["V"]); T.append(t + n); n += len(o["V"])
    V, T = np.concatenate(V), np.concatenate(T); A = cKDTree(V).query_pairs(6e-4, output_type="ndarray"); g = sp.csr_matrix((np.ones(len(A)), (A[:, 0], A[:, 1])), shape=(len(V), len(V))); k, lab = sp.csgraph.connected_components(g, directed=False)
    c = np.stack([np.bincount(lab, V[:, x], minlength=k) for x in range(3)], 1) / np.bincount(lab, minlength=k)[:, None]; T2 = lab[T]; ok = (T2[:, 0] != T2[:, 1]) & (T2[:, 1] != T2[:, 2]) & (T2[:, 0] != T2[:, 2]); T2, _ = luar(c, T2[ok]); N = normal(c, T2)
    M = tetangga(k, T2)
    for _ in range(2): N = .5 * N + .5 * (M @ N); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    KULIT.update(tr=cKDTree(c), N=N, V=c, T=T2)
for s, L in SIS:
    if ONLY and s["id"] not in ONLY: continue
    if s["id"] == "9": siap_kulit(L)
    n = sum(olah(s["id"], o) for o in L); log(s["name"], "menjadi", n, "segitiga", sum(len(o["P"]) for o in L), "titik")
log("arah serat", STAT, sorted(UJUNG)[:200] if os.environ.get("RINCI") else "")

# ------------------------------------------------------------------ bayangan celah (embree)
def acak(n):
    i = np.arange(n) + .5; ph = np.pi * (1 + 5 ** .5) * i; z = np.sqrt(1 - i / n); r = np.sqrt(np.maximum(0, 1 - z * z)); return np.stack([r * np.cos(ph), r * np.sin(ph), z], 1)
ARAH = acak(72); BAG = 24
def adegan(Ls):
    vs, ts, n = [], [], 0
    for o in Ls: vs.append(o["Vg"]); ts.append(o["Tg"] + n); n += len(o["Vg"])
    S = rtcs.EmbreeScene(); TriangleMesh(S, np.concatenate(vs).astype(np.float32), np.concatenate(ts).astype(np.int32)); return S
def bayang(S, P, N, jauh):
    n = len(P); up = np.where(np.abs(N[:, [2]]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); tx = np.cross(up, N); tx /= np.maximum(np.linalg.norm(tx, axis=1, keepdims=True), 1e-9); ty = np.cross(N, tx); acc = np.zeros(n); org = (P + N * 2.5e-4).astype(np.float32); rot = np.random.default_rng(7).random(n) * np.pi * 2; cr, sr = np.cos(rot), np.sin(rot)
    for a in ARAH:
        x, y = a[0] * cr - a[1] * sr, a[0] * sr + a[1] * cr; D = (tx * x[:, None] + ty * y[:, None] + N * a[2]).astype(np.float32); h = S.run(org, D, query="DISTANCE"); h = np.where(h > 1e5, 1e6, h); acc += np.clip(h / jauh, 0, 1) ** .6 * 1.0
    return acc / len(ARAH)
AD = {s["id"]: L for s, L in SIS if not ONLY or s["id"] in ONLY}; tampak = lambda L: [o for o in L if not o["r"][11] and not RAMBUT.search(o["r"][0]) and not SEMBUNYI.search(o["r"][0])]
for sid, L in AD.items():
    ocl = [{"Vg": KULIT["V"], "Tg": KULIT["T"]}] if sid == "9" else tampak(L) + (tampak(AD["1"]) if sid in ("4", "3", "5", "6") and "1" in AD else []); S = adegan(ocl); P = np.concatenate([o["P"] for o in L]); N = np.concatenate([o["N"] for o in L]); bk = np.concatenate([o["buka"] for o in L]); jr = .05 if sid in ("4", "9", "8") else .035
    A = bayang(S, P, N, jr)
    if bk.any(): A[bk] = np.maximum(A[bk], bayang(S, P[bk], -N[bk], jr))
    B = np.ones(len(P)); q = 0
    for o in L:
        n = len(o["P"])
        if sid == "9": B[q:q + n] = A[q:q + n]
        elif n > 6 and o["r"][10] != "C":
            So = adegan([o]); B[q:q + n] = bayang(So, o["P"], o["N"], .02)
            if o["buka"].any(): x = o["buka"]; B[q:q + n][x] = np.maximum(B[q:q + n][x], bayang(So, o["P"][x], -o["N"][x], .02))
        q += n
    q = 0
    for o in L:
        n = len(o["P"]); M = tetangga(n, o["I"]) if len(o["I"]) else None; a, c = A[q:q + n], B[q:q + n]
        if M is not None: a = .5 * a + .5 * (M @ a); c = .5 * c + .5 * (M @ c)
        o["A"], o["B"] = a, c; q += n
    log("bayangan sistem", sid, len(P), "titik; rata-rata", round(float(A.mean()), 3), round(float(B.mean()), 3))

# ------------------------------------------------------------------ tulis paket
def oct8(N):
    p = N[:, :2] / np.maximum(np.abs(N).sum(1, keepdims=True), 1e-12); neg = N[:, 2] < 0; q = np.where(p >= 0, 1.0, -1.0); p2 = (1 - np.abs(p[:, ::-1])) * q; p = np.where(neg[:, None], p2, p); return np.clip(np.round((p * .5 + .5) * 255), 0, 255).astype(np.int64)
LANGKAH = 3e-5 if PROFIL == "hd" or os.environ.get("HALUS") else 8e-5; mn = np.min([o["P"].min(0) for _, L in SIS for o in L if "P" in o], 0); B0 = np.floor(mn / LANGKAH) * LANGKAH   # letak dibulatkan 0,08 mm (ringan) atau 0,03 mm (HD)
kw = lambda x, lv: np.clip(np.round(x * lv), 0, lv).astype(np.int64)
geo = bytearray(); keluar = []; tot = [0, 0]
for s, L in SIS:
    sid = s["id"]
    if ONLY and sid not in ONLY: continue
    X = []
    for o in L:
        q = np.round((o["P"] - B0) / LANGKAH).astype(np.int64); assert q.min() >= 0 and q.max() < 65536; x = {"I": o["I"], "q": q, "n": oct8(o["N"]), "a": kw(o["A"], 63), "b": kw(o["B"], 63), "pal": o["pal2"]}
        if sid == "4": x["w"] = kw(o["W"], 63); x["f"] = np.clip(np.round(o["F"] / max(o["uk"], 1e-6) * 1023), 0, 1023).astype(np.int64)
        X.append(x)
    raw, info, nex = sandi.sandikan(X); rows, vc, tc = [], 0, 0
    for o, x, (vn, tn, asal) in zip(L, X, info):
        r = list(o["r"]); q = x["q"]; c = ((q.min(0) + q.max(0)) / 2).astype(int).tolist(); r[2:6] = [vc, vn, tc, tn]; r[6:9] = c
        if SEMBUNYI.search(r[0]): r[11] = 1
        rows.append(r); vc += vn; tc += tn
    if os.environ.get("UJI"):
        for x, y, (vn, tn, asal) in zip(X, sandi.buka(raw, [(a, b_) for a, b_, _ in info], nex, sid == "4"), info): assert (y["q"] == x["q"][asal]).all() and (y["n"] == x["n"][asal]).all() and (y["a"] == x["a"][asal]).all() and (y["pal"] == x["pal"][asal]).all() and (np.sort(asal[y["I"]], 1) == np.sort(x["I"], 1)).all() and ("w" not in x or ((y["w"] == x["w"][asal]).all() and (y["f"] == x["f"][asal]).all()))
    z = zlib.compress(raw, 9); d = {"id": sid, "name": s["name"], "nv": vc, "nt": tc, "off": [len(geo), len(z), len(raw)], "objs": rows, "ex": nex}
    if sid == "4": d["uk"] = [round(o["uk"] * 1000, 1) for o in L]
    keluar.append(d); geo += z; tot[0] += tc; tot[1] += vc; log("tulis", s["name"], tc, "segitiga", vc, "titik", round(len(z) / 1e6, 2), "MB")
do, dl = H["defs"]; dz = b[G0 + do:G0 + do + dl]; K = {k: v for k, v in H.items() if k not in ("systems", "defs", "v", "gen", "bmin", "scale")}; K.update(v=4, gen=4, bmin=B0.tolist(), scale=[LANGKAH] * 3, systems=keluar, defs=[len(geo), len(dz)], profile=PROFIL)
hz = zlib.compress(json.dumps(K, ensure_ascii=False, separators=(",", ":")).encode(), 9); open(OUT, "wb").write(b"ZA3D" + struct.pack("<I", len(hz)) + hz + bytes(geo) + dz); log("selesai", OUT, tot, round(os.path.getsize(OUT) / 1e6, 2), "MB")
