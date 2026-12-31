#!/usr/bin/env python3
"""
Penyusun paket citra Radiologi MedPro 12.0.

Dijalankan di komputer pengembang, bukan di plugin. Masukan: folder kerja hasil unduhan sumber (lihat daftar-citra.json dan
docs/radiologi/SUMBER-CITRA.md). Keluaran: assets/medpro-radiologi.bin, assets/medpro-radiologi-lanjut.bin, src/rad/data/mula.bin.

Format berkas: b"MPRAD1\n" + panjang indeks (u32 LE) + indeks JSON (UTF-8) + gumpalan data. Tiap butir memakai id buram.
CT disimpan 8 bit dengan lengkung HU -> kode (LENGKUNG) memakai WebP tanpa susut mutu, satu gambar per irisan.
"""
import csv, hashlib, io, json, os, struct, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

K = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("MEDPRO_KERJA", "kerja-radiologi")
AK = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
X = np.array([-1024, -200, -20, 100, 400, 3071], float); Y = np.array([0, 28, 56, 176, 214, 255], float)
komp = lambda v: np.interp(np.clip(v, -1024, 3071), X, Y).round().astype(np.uint8)

def web(a, lossless=False, q=88):
    b = io.BytesIO(); Image.fromarray(a).save(b, "WEBP", lossless=lossless, quality=100 if lossless else q, method=6); return b.getvalue()

class Paket:
    def __init__(s, id, versi): s.h = {"v": 1, "id": id, "versi": versi, "lengkung": {"hu": X.tolist(), "kode": Y.tolist()}, "butir": []}; s.d = b""
    def isi(s, meta, L):
        o = []
        for b in L: o.append([len(s.d), len(b)]); s.d += b
        s.h["butir"].append({**meta, "o": o})
    def tulis(s, f):
        j = json.dumps(s.h, ensure_ascii=False, separators=(",", ":")).encode(); B = b"MPRAD1\n" + struct.pack("<I", len(j)) + j + s.d
        os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "wb").write(B); print(os.path.relpath(f, AK), len(B) // 1000, "kB", hashlib.sha256(B).hexdigest()[:16], len(s.h["butir"]), "butir")
        return {"b": len(B), "sha": hashlib.sha256(B).hexdigest(), "n": len(s.h["butir"])}

V = "12.0.0"
D = json.load(open(os.path.join(os.path.dirname(__file__), "daftar-citra.json")))
inti, lanjut, mula = Paket("inti", V), Paket("lanjut", V), Paket("mula", V)
for x in D["xr"]:
    a = Image.open(f"{K}/cxr/{x['src']}").convert("L")
    inti.isi({"id": x["id"], "j": "gb", "w": a.width, "h": a.height}, [web(np.asarray(a), False, 86)])
    if x["id"] in D["mula"]: b = a.resize((720, 720), Image.LANCZOS); mula.isi({"id": x["id"], "j": "gb", "w": 720, "h": 720}, [web(np.asarray(b), False, 66)])

# gambar kecil temuan CT semi-sintetis (hasil simulasi yang sama dengan di plugin), supaya Atlas tidak perlu menghitungnya
for t in ("edh", "sdh", "sdhk", "sah", "ich", "ivh", "infark", "nc"):
    a = Image.open(os.path.join(os.path.dirname(__file__), "mini", t + ".png")).convert("L").resize((132, 132), Image.LANCZOS); mula.isi({"id": "t:" + t, "j": "gb", "w": 132, "h": 132}, [web(np.asarray(a), False, 72)])

# ---- CT kepala: citra asli tanpa lesi + label dasar untuk perdarahan simulasi
z = np.load(f"{K}/vol/ctb3.npz"); v = z["v"]; L = z["L"].copy()
lab, n = nd.label(L == 3); S = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); C = [(i + 1, nd.center_of_mass(lab == i + 1)) for i in np.argsort(S)[::-1][:12]]
t = min(C, key=lambda q: abs(q[1][0] - 144) + abs(q[1][1] - 173) + 3 * abs(q[1][2] - 22))[0]; vent = lab == t; print("ventrikel ml", round(vent.sum() * .56 * .56 * 2.5 / 1000, 1)); L[vent] = 2
c = komp(v.astype(float))
inti.isi({"id": "c01", "j": "vol", "hu": 1, "n": list(c.shape), "mm": [.56, .56, 2.5]}, [web(c[:, :, k].T, True) for k in range(c.shape[2])])
inti.isi({"id": "c01l", "j": "vol", "n": list(c.shape), "mm": [.56, .56, 2.5]}, [web((L[:, :, k].T * 60).astype(np.uint8), True) for k in range(c.shape[2])])

# ---- USG paru
for x in D["us"]:
    f = f"{K}/us/{x['src']}"; B = []; W = 0
    if x.get("bk"):
        dur = x["bk"]; out = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(x.get("ss", 0)), "-i", f, "-vf", f"fps={x['fps']},scale=340:340,format=gray", "-frames:v", str(dur), "-f", "rawvideo", "-"], capture_output=True).stdout
        F = np.frombuffer(out, np.uint8).reshape(-1, 340, 340); B = [web(q, False, 70) for q in F]; W = H = 340
    else:
        a = Image.open(f).convert("L"); a.thumbnail((560, 560), Image.LANCZOS); W, H = a.size; B = [web(np.asarray(a), False, 78)]
    inti.isi({"id": x["id"], "j": "sine" if len(B) > 1 else "gb", "w": W, "h": H, **({"fps": x["fps"]} if len(B) > 1 else {})}, B)

# ---- paket lanjut: CT perut berkontras dan MRI otak
c = np.load(f"{K}/vol/hati.npz")["c"]
lanjut.isi({"id": "p01", "j": "vol", "hu": 1, "n": list(c.shape), "mm": [.95, .95, 4.2]}, [web(c[:, :, k].T, True) for k in range(c.shape[2])])
for i, (id, S) in enumerate([("ms15", ["FLAIR", "T2W", "T1W", "T1WKS"]), ("ms26", ["FLAIR", "T2W", "T1W", "T1WKS"]), ("mslg05", ["study1_FLAIR", "study2_FLAIR"]), ("mslg11", ["study1_FLAIR", "study2_FLAIR"]), ("mslg12", ["study1_FLAIR", "study2_FLAIR"])]):
    z = np.load(f"{K}/vol/{id}.npz"); m = "m0" + str(i + 1); mm = [round(float(q), 3) for q in z["mm"]]; G = z["G"]
    for k, s in enumerate(S):
        o = z[s]; lanjut.isi({"id": f"{m}{'abcd'[k]}", "j": "vol", "n": list(o.shape), "mm": mm}, [web(o[:, :, q].T, False, 86) for q in range(o.shape[2])])
    lanjut.isi({"id": f"{m}l", "j": "vol", "n": list(G.shape), "mm": mm}, [web((G[:, :, q].T * 255).astype(np.uint8), True) for q in range(G.shape[2])])
R = {"inti": inti.tulis(f"{AK}/assets/medpro-radiologi.bin"), "lanjut": lanjut.tulis(f"{AK}/assets/medpro-radiologi-lanjut.bin"), "mula": mula.tulis(f"{AK}/src/rad/data/mula.bin")}
json.dump(R, open(f"{AK}/src/rad/data/paket-info.json", "w"), indent=1)
