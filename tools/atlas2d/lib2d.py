import json, re, subprocess, numpy as np, cv2, os, struct
D = os.path.dirname(os.path.abspath(__file__))
def objs(src="hd"):
    T = json.load(open(f"{D}/{src}/objs.json")); O = []
    for s in T:
        for o in s["objs"]: O.append({**o, "sys": str(s["id"]), "src": src})
    return O
ARAH = {"depan": ((1,0,0),(0,1,0),(0,0,-1)), "belakang": ((-1,0,0),(0,1,0),(0,0,1)), "kanan": ((0,0,1),(0,1,0),(1,0,0)), "kiri": ((0,0,-1),(0,1,0),(-1,0,0)), "atas": ((1,0,0),(0,0,-1),(0,-1,0)), "bawah": ((1,0,0),(0,0,1),(0,1,0))}
def render(L, arah, pusat, lebar, tinggi, px, warna=None, sm=None):
    """L: daftar objek; lebar/tinggi dalam meter; px: lebar keluaran. → dict z,n,i,k"""
    W = int(px); S = W / lebar; H = int(round(tinggi * S)); R, U, F = ARAH[arah] if isinstance(arah, str) else arah
    with open("/tmp/r.cmd", "w") as f:
        f.write(f"{W} {H} {S} {' '.join(map(str, (*R, *U, *F, *pusat)))} {len(L)}\n")
        for k, o in enumerate(L):
            c = warna(o) if warna else (230, 190, 165); f.write(f"{o.get('pf') or D + '/' + o['src'] + '/' + o['sys'] + '.pos'} {o.get('xf') or D + '/' + o['src'] + '/' + o['sys'] + '.idx'} {o['t0']} {o['tn']} {k} {c[0]} {c[1]} {c[2]} {sm(o) if sm else 0}\n")
    subprocess.run([f"{D}/raster", "/tmp/r.cmd", "/tmp/r.out"], check=True); b = open("/tmp/r.out", "rb").read(); w, h = struct.unpack("ii", b[:8]); n = w * h; p = 8
    z = np.frombuffer(b, np.float32, n, p).reshape(h, w); p += 4 * n; N = np.frombuffer(b, np.float32, 3 * n, p).reshape(h, w, 3); p += 12 * n; I = np.frombuffer(b, np.int32, n, p).reshape(h, w); p += 4 * n; K = np.frombuffer(b, np.uint8, 3 * n, p).reshape(h, w, 3); return dict(z=z, n=N, i=I, k=K, S=S)
def norm(v): v = np.array(v, np.float32); return v / np.linalg.norm(v)
def bayang(r, ao=1.0, kontras=1.0, tepi=.35, skala=1.0):
    """Pencahayaan lembut: utama kiri-atas, pengisi kanan, tepi menggelap, dan oklusi dari peta kedalaman."""
    N = r["n"]; n = N / (np.linalg.norm(N, axis=2, keepdims=True) + 1e-9); m = r["i"] >= 0; L = np.clip(n @ norm((-.45, .55, .75)), 0, 1); L2 = np.clip(n @ norm((.7, .1, .5)), 0, 1); hemi = .5 + .5 * n[..., 1]; s = .40 + .47 * L + .13 * L2 + .08 * hemi
    z = np.where(m, r["z"], np.nan); mz = np.nanmax(z); zf = np.where(m, r["z"], mz).astype(np.float32); A = np.zeros_like(zf)
    for k, w in ((.006, 1.3), (.014, .9), (.035, .55)):
        q = max(3, int(k * r["S"] * skala) | 1); w8 = cv2.GaussianBlur(m.astype(np.float32), (0, 0), q / 2); b = cv2.GaussianBlur(np.where(m, zf, 0).astype(np.float32), (0, 0), q / 2) / np.maximum(w8, 1e-3); A += np.clip((zf - b) / (k * skala) * 1.0, 0, 1) * w
    s = s * (1 - np.clip(A * .42 * ao, 0, .75)); s = s * (1 - tepi * np.power(1 - np.clip(n[..., 2], 0, 1), 2.2)); s = np.clip((s - .5) * kontras + .5, 0, 1.2); c = r["k"].astype(np.float32) * s[..., None] + 255 * .10 * np.power(np.clip(n @ norm((-.3, .45, .85)), 0, 1), 18)[..., None] * m[..., None]
    return np.clip(c, 0, 255).astype(np.uint8), m
def kecil(img, m, k):
    a = m.astype(np.float32); h, w = a.shape; W, H = w // k, h // k; al = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA); c = cv2.resize(img.astype(np.float32) * a[..., None], (W, H), interpolation=cv2.INTER_AREA) / np.maximum(al, 1e-3)[..., None]; return np.dstack([np.clip(c, 0, 255), al * 255]).astype(np.uint8)
