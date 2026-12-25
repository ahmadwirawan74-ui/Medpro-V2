#!/usr/bin/env python3
"""MedPro 9.3.0 — kemas model manusia 3D dan animasi latihan menjadi `assets/gerak3d.bin`.

Sumber (salinan lokal cabang `gh-pages`; hanya DATA yang dibaca, program di dalamnya tidak dijalankan):
  1. Exercise Markup Language + 3D Human Exercise Model — Agrim, lisensi MIT
     https://github.com/agrim/exercise-markup-language · https://github.com/agrim/3d-human-exercise-model
  2. Permukaan tubuh turunan MakeHuman / MPFB (MakeHuman Community), CC0 1.0
  3. Nama & ID latihan MoveKit (https://movekit.com), CC BY 4.0

Pemakaian:  python3 -I tools/rehab/pack_gerak.py <folder-gh-pages> assets/gerak3d.bin

Format "MPG3" | u8 versi | 3 byte nol | u32 LE panjang JSON | JSON utf-8 | data biner.
Semua kunci waktu disimpan sebagai u16 (1/1000 durasi klip * 65535), rotasi i16x4, posisi i16x3 (0,1 mm).
"""
import json, math, os, re, struct, sys
import numpy as np

src, out = sys.argv[1], sys.argv[2]
rd = lambda p: json.load(open(os.path.join(src, p), encoding="utf-8"))
model, kit, cat, cross = rd("model.json"), rd("equipment.json"), rd("catalog.json"), rd("crosswalk.json")
blob = bytearray()
def put(a: np.ndarray):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return o

# ------------------------------------------------------------------ model
V = np.frombuffer(open(os.path.join(src, "vertices.bin"), "rb").read(), np.uint8).reshape(-1, 40)
P = V[:, 0:12].copy().view("<f4").reshape(-1, 3); N = V[:, 12:24].copy().view("<f4").reshape(-1, 3); nv = len(P)
idx = np.frombuffer(open(os.path.join(src, "indices.bin"), "rb").read(), "<u4").astype(np.int64)
assert nv == model["vertexCount"] and len(idx) == model["indexCount"] and nv < 65536
def oct16(n):
    n = n / np.abs(n).sum(1, keepdims=True); x, y = n[:, 0].copy(), n[:, 1].copy(); m = n[:, 2] < 0
    fx, fy = (1 - np.abs(y)) * np.where(x >= 0, 1, -1), (1 - np.abs(x)) * np.where(y >= 0, 1, -1); x[m], y[m] = fx[m], fy[m]
    return np.clip(np.round(np.stack([x, y], 1) * 127), -127, 127).astype(np.int8)

LEB = 24  # byte per verteks: posisi i16x3, kelompok u8, ao u8, normal i8x2, tag u8, serat u8x2 (tag 3) / bobot pergelangan u8x2 (tag 1-2), kosong, sendi u8x4, bobot u8x4, kosong x2
def susun(P, N, J, W, kel, tag, ao, ek):
    n = len(P); a = np.zeros((n, LEB), np.uint8); a[:, 0:6] = np.round(P * 10000).astype("<i2").view(np.uint8).reshape(n, 6); a[:, 6] = kel; a[:, 7] = ao
    a[:, 8:10] = oct16(N).view(np.uint8); a[:, 10] = tag; a[:, 11] = 0; a[:, 12:16] = J; a[:, 16:20] = W; a[:, 20:22] = ek; return a
d = np.diff(idx, prepend=0)  # permukaan dipakai apa adanya; hanya presisi angka yang dipadatkan (0,1 mm)
mesh = {"nv": nv, "ni": len(idx), "v": put(susun(P, N, V[:, 24:28], V[:, 28:32], V[:, 32], V[:, 37], V[:, 36], V[:, 38:40]).T.copy()), "i": put((d % 65536).astype("<u2"))}
joints = [[j["name"], j["parent"], *[round(x, 5) for x in j["position"]]] for j in model["joints"]]
jx = {j[0]: i for i, j in enumerate(joints)}

# ------------------------------------------------------------------ hitungan quaternion [x,y,z,w]
def qm(a, b): av, bv = a[..., :3], b[..., :3]; return np.concatenate([bv * a[..., 3:] + av * b[..., 3:] + np.cross(av, bv), a[..., 3:] * b[..., 3:] - (av * bv).sum(-1, keepdims=True)], -1)
inv = lambda q: q * np.array([-1, -1, -1, 1])
def rot(q, v): t = 2 * np.cross(q[..., :3], v); return v + t * q[..., 3:] + np.cross(q[..., :3], t)
def slerp(a, b, t):
    d = (a * b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); d = np.clip(np.abs(d), 0, 1); th = np.arccos(d); s = np.sin(th); t = t[:, None]
    lin = a + (b - a) * t; r = np.where(s < 1e-4, lin, (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.where(s < 1e-4, 1, s)); return r / np.linalg.norm(r, axis=-1, keepdims=True)
def sudut6(d): x, y, z = [math.radians(a) / 2 for a in d]; s, c = math.sin, math.cos; return qm(np.array([0, 0, s(z), c(z)]), qm(np.array([0, s(y), 0, c(y)]), np.array([s(x), 0, 0, c(x)])))
ang = lambda a, b: np.degrees(2 * np.arccos(np.clip(np.abs((a * b).sum(-1)), 0, 1)))
def rdp(T, X, tol, err, lerp):
    """Pilih kunci sesedikit mungkin dengan galat <= tol terhadap semua cuplikan."""
    keep = {0, len(T) - 1}; st = [(0, len(T) - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        k = np.arange(a + 1, b); t = (T[k] - T[a]) / max(T[b] - T[a], 1e-9); e = err(X[k], lerp(np.repeat(X[a:a + 1], len(k), 0), np.repeat(X[b:b + 1], len(k), 0), t)); m = int(e.argmax())
        if e[m] > tol: keep.add(int(k[m])); st += [(a, int(k[m])), (int(k[m]), b)]
    return sorted(keep)
lin = lambda a, b, t: a + (b - a) * t[:, None]
dist = lambda a, b: np.linalg.norm(a - b, axis=-1)
PRES = {**{j: .22 for j in jx}, **{j: .8 for j in jx if re.search(r"Thumb|Index|Middle|Ring|Little", j)}}
def saluranQ(T, dur, Q, tol):
    for i in range(1, len(Q)):
        if (Q[i] * Q[i - 1]).sum() < 0: Q[i] = -Q[i]
    k = [0] if ang(Q, Q[:1]).max() <= tol * .6 else rdp(T, Q, tol, ang, slerp)
    return [len(k), put(np.round(T[k] / dur * 65535).astype("<u2")), put(np.round(Q[k] * 32767).astype("<i2"))]
def saluranP(T, dur, X, tol):
    k = [0] if dist(X, X[:1]).max() <= tol * .6 else rdp(T, X, tol, dist, lin)
    return [len(k), put(np.round(T[k] / dur * 65535).astype("<u2")), put(np.round(X[k] * 10000).astype("<i2"))]

# ------------------------------------------------------------------ klip
clips, used, worst = [], set(), [0, ""]
rest = np.array([j[2:] for j in joints]); par = [j[1] for j in joints]
info = {c["id"]: c for c in cat}
for name in sorted(os.listdir(os.path.join(src, "clips"))):
    c = rd("clips/" + name); F = c["frames"]; cid = c["id"]
    T = np.array([f["time"] for f in F]); keep = np.r_[True, np.diff(T) > 1e-6]; F = [f for f, k in zip(F, keep) if k]; T = T[keep]; dur = float(c["duration"])
    R = np.array([[f["rotations"][j[0]] for j in joints] for f in F]); root = np.array([f["positions"]["pelvis"] for f in F]) - rest[0]
    ch = {}
    for i, j in enumerate(joints):
        q = R[:, i].copy()
        if ang(q, np.array([[0, 0, 0, 1.]])).max() < .05: continue
        ch[i] = saluranQ(T, dur, q, PRES[j[0]])
    # posisi dunia sendi untuk alat yang mengikuti sendi
    W = np.zeros_like(R); X = np.zeros((len(F), len(joints), 3))
    for i, p in enumerate(par):
        W[:, i] = R[:, i] if p < 0 else qm(W[:, p], R[:, i]); X[:, i] = root + rest[0] if p < 0 else X[:, p] + rot(W[:, p], rest[i] - rest[p])
    err = max(dist(X[:, i], np.array([f["positions"][j[0]] for f in F])).max() for i, j in enumerate(joints))
    if err > worst[0]: worst = [float(err), cid]
    eq = []
    for it in c["equipment"]:
        E = [f["equipment"][it["id"]] for f in F]; ep = np.array([e["position"] for e in E]); er = np.array([e["rotation"] for e in E], float); er /= np.linalg.norm(er, axis=1, keepdims=True); d = {"k": it["kind"]}; used.add(it["kind"])
        fo = it.get("follow", {}).get("joint")
        if fo:
            i = jx[fo]; ep, er = rot(inv(W[:, i]), ep - X[:, i]), qm(inv(W[:, i]), er); d["j"] = i
        d["p"] = saluranP(T, dur, ep, .0012); d["q"] = saluranQ(T, dur, er.copy(), .3); d["id"] = it["id"]; eq.append(d)
    con = []
    for l in c["connections"]:
        e = []
        for s in ("from", "to"):
            it, so = l[s]["item"], l[s]["socket"]; f0 = F[0]["equipment"][it]; o = rot(inv(np.array(f0["rotation"])), np.array(f0["sockets"][so]) - np.array(f0["position"])); e.append([[x["id"] for x in eq].index(it), *[round(float(v), 4) for v in o]])
        con.append([l["kind"], *e])
    ph = []
    for f, t in zip(F, T):
        if not ph or ph[-1][0] != f["phase"]: ph.append([f["phase"], round(float(t), 3), f["muscles"], f.get("supports") or []])
    roles = lambda m: [[model["groups"].index(g) for g in m["primary"]], [model["groups"].index(g) for g in m["secondary"]]]
    mus = roles(c["muscles"]); fases = [[p[0], p[1], *([roles(p[2])] if roles(p[2]) != mus else [])] for p in ph]
    # kotak pandang: seluruh tubuh sepanjang klip + beban bebas; bangku/tiang hanya bagian di dekat tubuh
    pad = np.full(len(joints), .07); pad[jx["head"]] = .17; pad[jx["chest"]] = .15; pad[jx["pelvis"]] = .14; pad[jx["spine"]] = .13
    lo = (X - pad[None, :, None]).min((0, 1)); hi = (X + pad[None, :, None]).max((0, 1)); L0, H0 = lo - .34, hi + .34
    for it in c["equipment"]:
        s_ = kit[it["kind"]]; vis = s_.get("visual") or [{"shape": s_["shape"], "dimensions": s_["dimensions"]}]
        for f in F[:: max(1, len(F) // 24)]:
            w = f["equipment"][it["id"]]; wp, wq = np.array(w["position"]), np.array(w["rotation"], float)
            for v in vis:
                q = qm(wq, sudut6(v.get("rotation", [0, 0, 0]))); cc = wp + rot(wq, np.array(v.get("position", [0, 0, 0]), float)); h = np.array(v["dimensions"]) / 2
                K = np.array([[a, b, d] for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]) * h; K = cc + rot(np.repeat(q[None], 8, 0), K)
                K = K if s_["category"] == "free-weight" else K[((K >= L0) & (K <= H0)).all(1)]
                if len(K): lo = np.minimum(lo, K.min(0)); hi = np.maximum(hi, K.max(0))
    lo[1] = min(lo[1], max(lo[1], -.02)); gerak = ((X - X[:1]) ** 2).sum((1, 2)); pk = int(gerak.argmax()); besar = float(dist(X, X[:1]).max())
    for e in eq: del e["id"]
    it = {"id": cid, "t": c["title"], "d": round(dur, 3), "c": c["camera"], "m": mus, "f": fases, "b": [round(float(v), 3) for v in (*lo, *hi)], "p": round(float(T[pk]), 3), "g": round(besar, 3), "r": saluranP(T, dur, root, .0012), "q": [[i, *v] for i, v in ch.items()]}
    if eq: it["e"] = eq
    if con: it["l"] = con
    if c.get("sideFocus"): it["s"] = [[model["groups"].index(g) for g in c["sideFocus"]["groups"]], [[0 if p["side"] == "left" else 1, round(p["start"], 4), round(p["end"], 4)] for p in c["sideFocus"]["intervals"]]]
    if c["repeat"].get("travel"): it["v"] = c["repeat"]["travel"]
    if c["repeat"]["mode"] != "loop": it["o"] = 1
    clips.append(it)

alat = {}
for k in sorted(used):
    s = kit[k]; vis = s.get("visual") or [{"shape": s["shape"], "dimensions": s["dimensions"]}]
    alat[k] = {"c": s["category"], "v": [[v["shape"], *[round(x, 4) for x in v["dimensions"]], *[round(x, 4) for x in v.get("position", [0, 0, 0])], *[round(x, 3) for x in v.get("rotation", [0, 0, 0])], v.get("material", "")] for v in vis]}
mk = {e["slug"]: re.sub(r".*/|\.json$", "", e["recipe"]) for e in cross["entries"]}
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower()); nama = {}
for c in cat:
    for m in c.get("movekit", []):
        for a in [m["name"], *m.get("aliases", [])]: nama.setdefault(norm(a), c["id"])
    nama.setdefault(norm(c["title"]), c["id"])
ada = {c["id"] for c in clips}; assert all(v in ada for v in mk.values())
meta = {"v": 1, "joints": joints, "groups": model["groups"], "wrist": [jx[n] for n in model["wristPivots"]], "land": {k: v for k, v in model["landmarks"].items()}, "hand": {k: {jx[n]: q for n, q in v.items()} for k, v in model["handBindings"].items()},
        "mesh": mesh, "alat": alat, "klip": clips, "mk": {k: v for k, v in mk.items() if "mk-" + k != v}, "nama": {k: v for k, v in nama.items()}}
js = json.dumps(meta, ensure_ascii=False, separators=(",", ":")).encode("utf-8"); js += b" " * (-len(js) % 4)
with open(out, "wb") as fh: fh.write(b"MPG3" + bytes([1, 0, 0, 0]) + struct.pack("<I", len(js)) + js + bytes(blob))
import gzip
print(out, os.path.getsize(out), "byte · gzip", len(gzip.compress(open(out, "rb").read(), 9)), "·", len(clips), "klip ·", len(alat), "alat · JSON", len(js), "· biner", len(blob), "· selisih FK maks (m)", worst)
