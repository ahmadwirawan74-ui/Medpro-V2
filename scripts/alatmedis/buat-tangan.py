#!/usr/bin/env python3
"""Ubah model tangan generic-hand (paket npm @webxr-input-profiles/assets 1.0.20, lisensi MIT, (c) 2019 Amazon) menjadi biner ringkas.
Pakai: buat-tangan.py <left.glb> <keluaran.bin>. Isi: jumlah titik, segitiga, sendi; posisi int16, arah int8, sendi dan bobot uint8, indeks uint16, matriks diam float32."""
import json, struct, sys
import numpy as np
b = open(sys.argv[1], "rb").read(); n = struct.unpack("<I", b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
T = {5126: "<f4", 5121: "u1", 5123: "<u2"}; K = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
def ac(i):
    a = J["accessors"][i]; v = J["bufferViews"][a["bufferView"]]; o = v.get("byteOffset", 0) + a.get("byteOffset", 0); k = K[a["type"]]; assert v.get("byteStride", 0) in (0, k * np.dtype(T[a["componentType"]]).itemsize)
    return np.frombuffer(B, T[a["componentType"]], a["count"] * k, o).reshape(a["count"], k).copy()
P = J["meshes"][0]["primitives"][0]; A = P["attributes"]; p, nr, jt, wt, ix, ibm = ac(A["POSITION"]), ac(A["NORMAL"]), ac(A["JOINTS_0"]), ac(A["WEIGHTS_0"]), ac(P["indices"]).ravel(), ac(J["skins"][0]["inverseBindMatrices"])
S = J["skins"][0]["joints"]; nama = [J["nodes"][i]["name"] for i in S]; mm = p * 1000; s = np.abs(mm).max() / 32767
w = np.round(wt * 255).astype(int); w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1)
h = json.dumps({"n": len(p), "i": len(ix), "s": float(s), "j": nama}, separators=(",", ":")).encode(); h += b" " * (-(len(h) + 4) % 4)
d = np.round(mm / s).astype("<i2").tobytes(); d += b"\0" * (-len(d) % 4); e = np.round(nr * 127).astype("i1").tobytes(); e += b"\0" * (-len(e) % 4)
f = ibm.astype("<f4").copy(); f[:, 12:15] *= 1000
o = struct.pack("<I", len(h)) + h + d + e + jt.astype("u1").tobytes() + w.astype("u1").tobytes() + f.tobytes() + ix.astype("<u2").tobytes()
open(sys.argv[2], "wb").write(o); print(len(o), "bita", nama[24], "kotak mm", mm.min(0).round(), mm.max(0).round())
