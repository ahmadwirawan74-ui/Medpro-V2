"""Siapkan daerah perlekatan otot dan titik penanda untuk satu model.
Masukan : model HD laki-laki, model HD tujuan (sama, atau perempuan), folder data (lekat.npz, lekat.json, tanda.json).
Keluaran: tempel.json (penanda, daftar perlekatan beserta tulang tempat melekat yang dihitung dari jarak) dan tempel.npz (mesh perlekatan sisi kanan)."""
import sys, os, re, json, collections, numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "anat3d-pipeline", "female2")); from za3d import load, decode_sys
ASAL, TUJU, DATA, OUT = sys.argv[1:5]
def ambil(p):
    b, H, g = load(p); R = {}
    for s in H["systems"]:
        P, _, I = decode_sys(b, H, g, s)
        for o in s["objs"]: R[o[0]] = (s["id"], P[o[2]:o[2] + o[3]].astype(float), I[o[4]:o[4] + o[5]] - o[2])
    return R
A = ambil(ASAL); B = A if ASAL == TUJU else ambil(TUJU); POH = {}
def pohon(n): return POH.setdefault(n, cKDTree(A[n][1]))
def pindah(P, n):
    """Pindahkan titik dari bentuk asal ke bentuk tujuan memakai pergeseran titik terdekat pada struktur induknya."""
    if A is B: return P
    if n not in B or len(B[n][1]) != len(A[n][1]): return None
    d, i = pohon(n).query(P, k=4); w = 1 / np.maximum(d, 1e-5) ** 2; w /= w.sum(1, keepdims=True); return P + ((B[n][1] - A[n][1])[i] * w[:, :, None]).sum(1)
# ------------------------------------------------------------------ perlekatan otot
TUL = [n for n, v in A.items() if v[0] == "1"]; semua = np.concatenate([A[n][1] for n in TUL]); milik = np.concatenate([np.full(len(A[n][1]), k) for k, n in enumerate(TUL)]); tr = cKDTree(semua)
z = np.load(DATA + "/lekat.npz"); V, T = z["V"].astype(float), z["T"]; L = []; PV, PT, vo, to = [], [], 0, 0
for a in json.load(open(DATA + "/lekat.json")):
    m = re.match(r"^(.*)\.(o|e)(\d*)(l|r)?$", a["n"]); p = V[a["v"][0]:a["v"][0] + a["v"][1]]; t = T[a["t"][0]:a["t"][0] + a["t"][1]] - a["v"][0]
    if p[:, 0].mean() > .004: continue   # hanya sisi kanan; sisi kiri adalah cerminnya saat digambar
    d, i = tr.query(p); dekat = d < .003; h = collections.Counter(TUL[k] for k in milik[i[dekat]]); tul = [n for n, c in h.most_common(6) if c >= max(2, .12 * len(p))]
    if not tul: continue
    q = np.array(p); ok = True
    for n in set(TUL[k] for k in milik[i]):
        g = np.array([TUL[k] == n for k in milik[i]]); r = pindah(p[g], n)
        if r is None: ok = False; break
        q[g] = r
    if not ok: continue
    L.append({"n": m[1], "k": m[2], "t": tul, "m": re.sub(r"^(Origin|End)[- ]?", "", a["mat"][0]), "v": [vo, len(p)], "s": [to, len(t)]}); PV.append(q); PT.append(t + vo); vo += len(p); to += len(t)
np.savez_compressed(OUT + "/tempel.npz", V=np.concatenate(PV).astype(np.float32), T=np.concatenate(PT).astype(np.int32))
# ------------------------------------------------------------------ penanda bernama
SM = [n for n, v in A.items() if v[0] in "1578"]; sv = np.concatenate([A[n][1] for n in SM]); sm = np.concatenate([np.full(len(A[n][1]), k) for k, n in enumerate(SM)]); ts = cKDTree(sv); X = []; buang = collections.Counter()
for t in json.load(open(DATA + "/tanda.json")):
    if not t["n"].endswith(".j") or not t["p"] or not t["p"][0].endswith(".t"): continue
    n = t["n"][:-2]; ind = next((x for x in t["p"][1:] if x in A), None); P = np.array(t["v"])
    if ind: d, i = pohon(ind).query(P); k = int(np.argmin(d)); jr = d[k]; induk = ind
    else: d, i = ts.query(P); k = int(np.argmin(d)); jr = d[k]; induk = SM[sm[i[k]]]
    if jr > .02: buang["jauh"] += 1; continue
    q = pindah(P[[k]], induk)
    if q is None: buang["induk beda"] += 1; continue
    q = q[0]; dB, iB = cKDTree(B[induk][1]).query(q); X.append({"n": n, "i": induk, "s": t["s"], "p": [round(float(c), 5) for c in q], "d": round(float(dB) * 1000, 1), "g": [x for x in t["p"][1:] if x.endswith(".g")][:1]})
json.dump({"lekat": L, "tanda": X}, open(OUT + "/tempel.json", "w"), ensure_ascii=False); print("perlekatan", len(L), "otot", len({l["n"] for l in L}), "titik", vo, "segitiga", to, "| penanda", len(X), dict(buang), collections.Counter(x["s"] for x in X), "jarak ke permukaan p95", np.quantile([x["d"] for x in X], .95))
