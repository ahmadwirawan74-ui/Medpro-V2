#!/usr/bin/env python3
"""MedPro 7.0 — buat paket pustaka latihan `assets/medpro-rehab.bin`.

Sumber (salinan lokal, tidak disimpan di repositori MedPro):
  1. RepDB Exercise Dataset (free tier)  https://github.com/RepDB/exercise-dataset
     Lisensi RepDB Free Tier v1.0: boleh dipakai di dalam aplikasi (personal & komersial) dengan
     atribusi "Exercise data by RepDB (repdb.co)". Tidak boleh dipublikasikan ulang sebagai dataset/API.
     Gambar boleh diperkecil untuk pemakaian di dalam aplikasi; tidak boleh dipakai untuk AI generatif.
  2. MoveKit Exercise Database (metadata)  https://github.com/movekit-dev/exercise-database
     Data `data/` berlisensi CC BY 4.0. Media (video/poster/pratinjau) dan teks pelatihan TIDAK dipakai.
  ExerciseDB tidak dibundel: repositorinya hanya README (AGPL-3.0) dan datanya berupa API berbayar.

Pemakaian:
  python3 -I tools/rehab/pack_rehab.py <folder-repdb> <folder-movekit> assets/medpro-rehab.bin

Format: "MPRH" | u8 versi | 3 byte kosong | u32 LE panjang JSON-gzip | JSON-gzip | blob gambar WebP.
Offset gambar di JSON relatif terhadap awal blob.
"""
import gzip, io, json, os, re, struct, sys, datetime
from PIL import Image

repdb, movekit, out = sys.argv[1], sys.argv[2], sys.argv[3]
SIZE, Q = 384, 70

blob = io.BytesIO()
def put(data: bytes):
    off = blob.tell(); blob.write(data); return [off, len(data)]

def webp(path, size, q, keep_alpha=False):
    im = Image.open(path)
    im = im.convert("RGBA" if keep_alpha else "RGB")
    if im.size[0] != size:
        im = im.resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6); return b.getvalue()

R = json.load(open(os.path.join(repdb, "exercises.json"), encoding="utf-8"))
ex = []
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
seen = set()
for e in R["exercises"]:
    imgs = {}
    for k, rel in (e.get("images", {}).get("flat") or {}).items():
        p = os.path.join(repdb, rel)
        if os.path.exists(p):
            imgs[k[0]] = put(webp(p, SIZE, Q))  # s=start, p=peak, m=main
    ex.append({
        "id": e["id"], "n": e["name_en"], "c": e["category"], "f": e.get("force_type"), "k": e.get("mechanic"),
        "d": e.get("difficulty"), "e": e.get("equipment") or "", "b": e.get("body_part"),
        "pm": e.get("primary_muscles", []), "sm": e.get("secondary_muscles", []),
        "g": e.get("goals", []), "t": e.get("tags", []), "u": 1 if e.get("is_unilateral") else 0,
        "w": 1 if e.get("is_bodyweight") else 0, "met": e.get("met"), "vg": e.get("variation_group") or "",
        "ds": e.get("description_en", ""), "in": e.get("instructions_en", []), "tp": e.get("tips_en", []),
        "im": imgs,
    })
    seen.add(norm(e["name_en"]))

M = json.load(open(os.path.join(movekit, "data", "exercises.json"), encoding="utf-8"))
mk = []
for e in M["exercises"]:
    names = [e["name"], *(e.get("aliases") or [])]
    if any(norm(n) in seen for n in names):
        continue
    mk.append({
        "id": "mk-" + e["slug"], "n": e["name"], "al": e.get("aliases") or [],
        "pm": e.get("primaryMuscles") or [], "sm": e.get("secondaryMuscles") or [],
        "eq": e.get("equipment") or [], "mp": e.get("movementPattern") or [], "d": e.get("difficulty"),
        "met": e.get("met"), "k": e.get("mechanic"), "f": e.get("forceType"), "u": 1 if e.get("isUnilateral") else 0,
        "url": e.get("url") or "",
    })

mus = {}
for f in sorted(os.listdir(os.path.join(repdb, "images", "muscles"))):
    if f.endswith(".webp"):
        mus[f[:-5].replace("-", "_")] = put(webp(os.path.join(repdb, "images", "muscles", f), 128, 80, True))
eqi = {}
for f in sorted(os.listdir(os.path.join(repdb, "images", "equipment"))):
    if f.endswith(".webp"):
        eqi[f[:-5].replace("-", "_")] = put(webp(os.path.join(repdb, "images", "equipment", f), 128, 78, True))

meta = {
    "v": 1, "gen": datetime.date.today().isoformat(), "n": len(ex), "nmk": len(mk),
    "src": {
        "repdb": {"name": R.get("name"), "url": "https://repdb.co", "repo": "https://github.com/RepDB/exercise-dataset",
                  "license": "RepDB Free Tier License v1.0 (in-app use, attribution required)",
                  "attr": "Exercise data by RepDB (repdb.co)"},
        "movekit": {"url": "https://movekit.com", "repo": "https://github.com/movekit-dev/exercise-database",
                    "license": "CC BY 4.0 (data only)", "attr": "Exercise data by MoveKit, licensed under CC BY 4.0"},
    },
    "ex": ex, "mk": mk, "mus": mus, "eq": eqi,
}
js = gzip.compress(json.dumps(meta, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 9)
with open(out, "wb") as fh:
    fh.write(b"MPRH" + bytes([1, 0, 0, 0]) + struct.pack("<I", len(js)) + js + blob.getvalue())
print(out, os.path.getsize(out), "bytes ·", len(ex), "RepDB +", len(mk), "MoveKit ·", len(mus), "otot ·", len(eqi), "alat · json", len(js))
