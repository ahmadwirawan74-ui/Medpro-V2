"""Gabungkan semua gambar & volume 2D menjadi assets/atlas2d.bin: "A2D1" + u32 panjang kepala + zlib(JSON) + blob."""
import json, base64, zlib, struct, numpy as np, sys, os
D = os.path.dirname(os.path.abspath(__file__)); H, B, o = {}, [], 0
def tambah(b):
    global o; B.append(b); r = (o, len(b)); o += len(b); return r
for f in ("tubuh.json", "tulang.json", "lapis.json"):
    for k, v in json.load(open(f"{D}/{f}")).items():
        e = {"w": v["w"], "h": v["h"], "u": tambah(base64.b64decode(v["u"].split(",")[1]))}
        if "x" in v: e["x"] = tambah(base64.b64decode(v["x"].split(",")[1]))
        for q in ("mm", "s", "z"): 
            if v.get(q): e[q] = v[q]
        H[k] = e
for k, f, d, K in (("vol-badan", "badan.npy", 2.5, (-215, 735, -140)), ("vol-kepala", "kepala.npy", 2.0, (-90, 1440, -120))):
    V = np.load(f"{D}/{f}"); c = zlib.compressobj(9, zlib.DEFLATED, 15, 9); H[k] = {"n": [V.shape[2], V.shape[1], V.shape[0]], "d": d, "o": K, "u": tambah(c.compress(V.tobytes()) + c.flush())}
h = zlib.compress(json.dumps(H, separators=(",", ":")).encode(), 9); out = b"A2D1" + struct.pack("<I", len(h)) + h + b"".join(B); open(sys.argv[1], "wb").write(out); print(len(out) // 1024, "KB", len(H), "butir; kepala", len(h) // 1024, "KB")
