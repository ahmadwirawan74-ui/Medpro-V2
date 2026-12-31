"""Tempelkan daerah perlekatan otot, titik penanda, dan lembar pengetahuan ke paket model v4. Pemakaian: gabung.py <masuk.bin> <folder tempel> <ilmu.json> <keluar.bin> [folder gambar kecil webp]"""
import sys, os, re, json, zlib, struct, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import sandi, ctypes as ct, meshoptimizer as mo
MASUK, TEMPEL, ILMU, OUT = sys.argv[1:5]; GAMBAR = sys.argv[5] if len(sys.argv) > 5 else ""; b = open(MASUK, "rb").read(); n = struct.unpack("<I", b[4:8])[0]; h = json.loads(zlib.decompress(b[8:8 + n])); isi = bytearray(b[8 + n:]); assert h["v"] == 4
D = json.load(open(TEMPEL + "/tempel.json")); z = np.load(TEMPEL + "/tempel.npz"); V, T = z["V"].astype(float), z["T"].astype(np.int64); K = json.load(open(ILMU)); I = K["I"]; B0, S = np.array(h["bmin"]), h["scale"][0]
dasar = lambda s: re.sub(r"\.[lr]$", "", s); basis = list(dict.fromkeys(dasar(o[0]) for s in h["systems"] for o in s["objs"])); ix = {x: i for i, x in enumerate(basis)}
j = lambda x: zlib.compress(json.dumps(x, ensure_ascii=False, separators=(",", ":")).encode(), 9)
def tambah(raw): o = len(isi); isi.extend(raw); return [o, len(raw)]
def normal(V, T):
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, T[:, k], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def oct8(N):
    p = N[:, :2] / np.maximum(np.abs(N).sum(1, keepdims=True), 1e-12); q = np.where(p >= 0, 1.0, -1.0); p = np.where((N[:, 2] < 0)[:, None], (1 - np.abs(p[:, ::-1])) * q, p); return np.clip(np.round((p * .5 + .5) * 255), 0, 255).astype(np.int64)
# perlekatan: urutannya mengikuti tempel.json, label o/e sudah diperiksa di ilmu.py
X, baris, vc, tc = [], [], 0, 0
for l, lk in zip(D["lekat"], K["lekat"]):
    v = V[l["v"][0]:l["v"][0] + l["v"][1]]; t = T[l["s"][0]:l["s"][0] + l["s"][1]] - l["v"][0]; N = normal(v, t); f = np.zeros(t.size, np.uint32); mo.optimize_vertex_cache_strip(f, t.astype(np.uint32).reshape(-1).copy(), t.size, len(v)); X.append({"I": f.reshape(-1, 3).astype(np.int64), "q": np.clip(np.round((v + N * 3e-4 - B0) / S), 0, 65535).astype(np.int64), "n": oct8(N), "a": np.full(len(v), 63), "b": np.full(len(v), 63), "pal": np.zeros(len(v), int)}); assert l["n"] == lk["n"]
raw, info, nex = sandi.sandikan(X)
for l, lk, (vn, tn, _) in zip(D["lekat"], K["lekat"], info): baris.append([l["n"], lk["k"], [ix[dasar(t)] for t in l["t"] if dasar(t) in ix], l["m"], vc, vn, tc, tn]); vc += vn; tc += tn
zr = zlib.compress(raw, 9); lekat = {"nv": vc, "nt": tc, "ex": nex, "len": len(raw), "b": baris}
# penanda: letak bulat dalam satuan model, nama Latin baku bila ada
tanda = []
la = {t["n"]: t for t in K["tanda"]}
for t in D["tanda"]:
    k = la.get(t["n"], {}); q = np.round((np.array(t["p"]) - B0) / S).astype(int).tolist(); tanda.append([t["n"], k.get("la", ""), t["i"], q, k.get("t", 0), int(k.get("u", 0) or 0)])
kol = lambda c, d: [I.get(x, {}).get(c, d) for x in basis]
ilmu = {"n": len(basis), "t": kol("t", 0), "u": [int(x or 0) for x in kol("u", 0)], "f": [int(x or 0) for x in kol("f", 0)], "r": kol("r", ""), "c": [" ".join(f"{a}{v}" for a, v in (I.get(x, {}).get("c") or {}).items()) for x in basis], "k": [[y for m in (I.get(x, {}).get("n") or []) if m[0] in ix for y in (ix[m[0]], " mlsiap".index(m[1] or " "), m[2])] for x in basis]}
h["lab"] = {"mesh": tambah(zr), "lekat": tambah(j(lekat)), "tanda": tambah(j(tanda)), "ilmu": tambah(j(ilmu))}
if GAMBAR and os.path.isdir(GAMBAR):   # gambar kecil sistem dan regio, dirender dari model ini oleh mini.mjs
    daftar, badan = {}, b""
    for f in sorted(os.listdir(GAMBAR)):
        if f.endswith(".webp"): w = open(os.path.join(GAMBAR, f), "rb").read(); daftar[f[:-5].replace("_", ":")] = [len(badan), len(w)]; badan += w
    h["lab"]["gambar"] = tambah(badan); h["lab"]["ixg"] = daftar
hz = j(h); open(OUT, "wb").write(b"ZA3D" + struct.pack("<I", len(hz)) + hz + bytes(isi)); print(os.path.basename(OUT), round(os.path.getsize(OUT) / 1e6, 2), "MB", {k: v[1] for k, v in h["lab"].items() if k != "ixg"}, "segitiga", sum(s["nt"] for s in h["systems"]))
