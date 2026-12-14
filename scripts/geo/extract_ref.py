"""Ambil kode & nama wilayah, jumlah penduduk, dan luas (tingkat provinsi & kab/kota) dari basis data
cahyadsn/wilayah (MIT; Kepmendagri No 300.2.2-2138 Tahun 2025; luas: BIG 2024) → $GEO_WORK/ref.json.

Pemakaian: python3 extract_ref.py /path/ke/cahyadsn-wilayah/db
"""
import json, os, re, sys
WORK = os.environ.get("GEO_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
DB = sys.argv[1]

def rows(path):
    s = open(path, encoding="utf-8").read(); out = []
    for m in re.finditer(r"\(('(?:[^'\\]|\\.)*'(?:\s*,\s*(?:'(?:[^'\\]|\\.)*'|[-\d.]+|NULL))*)\)", s):
        parts = re.findall(r"'((?:[^'\\]|\\.)*)'|([-\d.]+)|(NULL)", m.group(1))
        out.append([a if a != '' or (b == '' and c == '') else (b if b else None) for a, b, c in parts])
    return out

LV = re.compile(r"\d{2}(\.\d{2})?")
w = [r for r in rows(f"{DB}/wilayah.sql") if LV.fullmatch(r[0])]
prov = {r[0]: r[1] for r in w if len(r[0]) == 2}
kab = {r[0]: r[1] for r in w if len(r[0]) == 5}
P = {r[0]: {"nama": r[1], "pria": int(float(r[2])), "wanita": int(float(r[3])), "total": int(float(r[4]))} for r in rows(f"{DB}/wilayah_penduduk.sql") if LV.fullmatch(r[0])}
L = {r[0]: float(r[2]) for r in rows(f"{DB}/wilayah_luas.sql") if LV.fullmatch(r[0]) and r[2] is not None}
assert len(prov) == 38 and len(kab) == 514, (len(prov), len(kab))
assert sum(v["total"] for k, v in P.items() if len(k) == 2) == sum(v["total"] for k, v in P.items() if len(k) == 5)
os.makedirs(WORK, exist_ok=True)
json.dump({"prov": prov, "kab": kab, "pend": P, "luas": L}, open(f"{WORK}/ref.json", "w"), ensure_ascii=False)
print("prov", len(prov), "kab", len(kab), "penduduk", sum(v["total"] for k, v in P.items() if len(k) == 2), "luas", len(L))
