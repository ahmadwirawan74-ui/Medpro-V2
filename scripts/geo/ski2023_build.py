#!/usr/bin/env python3
"""
MedPro 5.12 — membangun assets/geo/ski2023.json dari Laporan Tematik Survei Kesehatan Indonesia (SKI) 2023
(Badan Kebijakan Pembangunan Kesehatan, Kemenkes RI).

Sumber angka (lihat ski2023-raw/):
  • Grafik dengan label angka per provinsi (disalin apa adanya): Gambar 2.3 (jaminan kesehatan), 4.2 (stunting),
    5.3 (hipertensi), 5.5 (diabetes).
  • Grafik tanpa label angka per provinsi: Gambar 6.1 (depresi), 7.1 (masalah gigi & mulut), 8.2 (antimikroba tanpa
    resep) — nilai dibaca dari tinggi batang vektor di PDF (extract_bars.py: garis kisi sumbu / angka yang disebut
    di teks sebagai kalibrasi), lalu dibulatkan 1 desimal. Angka yang disebut di teks laporan dipakai apa adanya.
Jalankan:  python3 scripts/geo/ski2023_build.py
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
RAW = os.path.join(HERE, "ski2023-raw")
REF = json.load(open(os.path.join(ROOT, "assets", "geo", "idn-ref.json")))
PROV = {k: v["n"] for k, v in REF["prov"].items()}

def norm(s):
    s = s.lower().replace("kep.", "kepulauan").replace("dki ", "daerah khusus ibukota ").replace("di yogyakarta", "daerah istimewa yogyakarta")
    return re.sub(r"[^a-z]", "", s)
NAME2CODE = {norm(n): k for k, n in PROV.items()}
NAME2CODE.update({norm("Kepulauan Bangka Belitung"): "19"})
PAPUA_ALL = {"91", "92", "93", "94", "95", "96"}

def num(s):
    s = s.strip()
    return None if s in ("", "-") else float(s.replace(",", "."))

def table(fn):
    rows = [l.rstrip("\n").split("|") for l in open(os.path.join(RAW, fn), encoding="utf-8") if l.strip() and not l.startswith("#")]
    out, nat, old = {}, None, {}
    for r in rows:
        name, vals = r[0].strip(), [num(x) for x in r[1:]]
        if name == "INDONESIA":
            nat = vals
            continue
        if "(induk)" in name:
            old[name.replace(" (induk)", "")] = vals
            continue
        c = NAME2CODE.get(norm(name))
        if not c: sys.exit(f"{fn}: provinsi tidak dikenal {name}")
        if c in out: sys.exit(f"{fn}: ganda {name}")
        out[c] = vals
    return out, nat, old

SRC = "Laporan Tematik Survei Kesehatan Indonesia (SKI) 2023: Potret Kesehatan Indonesia, BKPK Kementerian Kesehatan RI"
URL = "https://www.badankebijakan.kemkes.go.id/repositori/id/eprint/5537/"
PAGE = "https://www.badankebijakan.kemkes.go.id/laporan-tematik-ski"
DS = []
def add(**k):
    k.setdefault("level", "prov"); k.setdefault("updated", "2024-11-26"); k.setdefault("kind", "penyakit")
    k["source"] = f'{SRC} — {k.pop("fig")}'
    k["url"] = URL
    if not k["values"]: sys.exit("kosong: " + k["id"])
    DS.append(k)

def col(t, i, skip=()):
    return {c: v[i] for c, v in t.items() if c not in skip and v[i] is not None}

def fmt(v):
    return f"{v:.1f}".replace(".", ",")

# ---------------------------------------------------------------- stunting
st, stn, _ = table("stunting.txt")
assert len(st) == 38, len(st)
add(id="ski-stunting-2023", topic="Stunting balita", kind="publik", measure="prevalensi", unit="%", year=2023, series="prev", ord=1, def_=1,
    label="Prevalensi stunting balita (%)", short="Stunting", values=col(st, 1), fig="Gambar 4.2", norate=1,
    tip="Balita dengan panjang/tinggi badan menurut umur < −2 SD standar WHO. Target RPJMN 2020–2024: 14%.",
    brk=[14, 20, 30], brkL=["<14% · sudah capai target RPJMN 2024", "14–<20% · rendah–sedang", "20–<30% · tinggi", "≥30% · sangat tinggi"])
add(id="ski-stunting-2022", topic="Stunting balita", kind="publik", measure="prevalensi", unit="%", year=2022, series="prev", ord=1,
    label="Prevalensi stunting balita (%)", short="Stunting", values=col(st, 0, skip=PAPUA_ALL), fig="Gambar 4.2 (angka SSGI 2022)", norate=1,
    tip="Survei Status Gizi Indonesia (SSGI) 2022, ditampilkan sebagai pembanding di Laporan Tematik SKI 2023.",
    note="Angka 2022 wilayah Papua masih memakai batas provinsi lama (Papua 34,6%; Papua Barat 30,0%) sehingga 6 provinsi Papua tidak dipetakan.",
    brk=[14, 20, 30], brkL=["<14%", "14–<20%", "20–<30%", "≥30%"])

# ---------------------------------------------------------------- hipertensi & diabetes (34 provinsi batas lama)
ht, htn, htold = table("hipertensi.txt")
assert len(ht) == 32, len(ht)
for i, y in ((1, 2023), (0, 2018)):
    add(id=f"ski-ht-{y}", topic="Hipertensi", measure="prevalensi", unit="%", year=y, series="prev", ord=1, def_=1 if y == 2023 else None,
        label="Prevalensi hipertensi — pengukuran tekanan darah, umur ≥18 tahun (%)", short="Hipertensi (ukur)", values=col(ht, i), fig="Gambar 5.3" + (" (Riskesdas 2018)" if y == 2018 else ""), norate=1,
        tip="Tekanan darah sistolik ≥140 mmHg dan/atau diastolik ≥90 mmHg saat pengukuran survei, penduduk umur ≥18 tahun.",
        note=f"Grafik sumber memakai 34 provinsi (batas lama): Papua induk {fmt(htold['Papua'][i])}%, Papua Barat induk {fmt(htold['Papua Barat'][i])}% — 6 provinsi Papua tidak dipetakan.")
dm, dmn, dmold = table("diabetes.txt")
assert len(dm) == 32, len(dm)
for i, y in ((1, 2023), (0, 2018)):
    add(id=f"ski-dm-{y}", topic="Diabetes melitus", measure="prevalensi", unit="%", year=y, series="prev", ord=1, def_=1 if y == 2023 else None,
        label="Prevalensi diabetes berdasarkan diagnosis dokter, semua umur (%)", short="Diabetes (dx dokter)", values=col(dm, i), fig="Gambar 5.5" + (" (Riskesdas 2018)" if y == 2018 else ""), norate=1,
        tip="Pernah didiagnosis diabetes oleh dokter (semua umur). Belum mencakup diabetes yang belum terdiagnosis.",
        note=f"Grafik sumber memakai 34 provinsi (batas lama): Papua induk {fmt(dmold['Papua'][i])}%, Papua Barat induk {fmt(dmold['Papua Barat'][i])}% — 6 provinsi Papua tidak dipetakan.")

# ---------------------------------------------------------------- grafik tanpa label: dibaca dari tinggi batang
B = json.load(open(os.path.join(RAW, "bars-grafik.json"), encoding="utf-8"))
def bars(key, anchors):
    o = {}
    for name, v in B[key].items():
        if name == "INDONESIA": continue
        c = NAME2CODE.get(norm(name))
        if not c: sys.exit(f"{key}: provinsi tidak dikenal {name}")
        o[c] = round(anchors.get(name, v) + 1e-9, 1)
    if len(o) != 38: sys.exit(f"{key}: {len(o)} provinsi")
    return o
dep = bars("depresi", {"Jawa Barat": 3.3, "Kalimantan Timur": 2.2, "Banten": 1.7, "Bali": 0.2, "Kalimantan Tengah": 0.3, "Kepulauan Bangka Belitung": 0.3, "Jambi": 0.3})
add(id="ski-depresi-2023", topic="Depresi", measure="prevalensi", unit="%", year=2023, series="prev", ord=1, def_=1,
    label="Prevalensi depresi, umur ≥15 tahun (%)", short="Depresi", values=dep, fig="Gambar 6.1", norate=1,
    tip="Gangguan depresi menurut Mini International Neuropsychiatric Interview (MINI) dalam 2 minggu terakhir, umur ≥15 tahun.",
    note="Angka per provinsi dibaca dari tinggi batang Gambar 6.1 (tanpa label angka) dan dibulatkan 1 desimal; angka yang disebut di teks laporan (Jawa Barat 3,3; Kaltim 2,2; Banten 1,7; Bali 0,2; Kalteng, Babel, Jambi 0,3) cocok.")
gigi = bars("gigi", {"Sulawesi Barat": 68.4, "Sulawesi Selatan": 68.4, "Sulawesi Tengah": 66.5, "Sulawesi Utara": 64.9, "Maluku": 64.9, "Bali": 46.5, "Kepulauan Bangka Belitung": 46.9, "Papua": 49.4})
add(id="ski-gigi-2023", topic="Kesehatan gigi & mulut", measure="prevalensi", unit="%", year=2023, series="prev", ord=1, def_=1,
    label="Penduduk ≥3 tahun yang mengaku punya masalah gigi & mulut (%)", short="Masalah gigi & mulut", values=gigi, fig="Gambar 7.1", norate=1,
    tip="Masalah gigi dan/atau mulut dalam 1 tahun terakhir menurut pengakuan responden (gigi berlubang, sakit, gusi bengkak, dll.).",
    note="Angka per provinsi dibaca dari tinggi batang Gambar 7.1 (±0,2 poin); angka yang disebut di teks laporan dipakai apa adanya.")
amr = bars("antimikroba", {})
add(id="ski-amr-2023", topic="Antimikroba tanpa resep", kind="publik", measure="persen", unit="%", year=2023, series="pct", ord=1, def_=1,
    label="Antimikroba oral terakhir diperoleh tanpa resep dokter (% pengguna)", short="Antimikroba tanpa resep", values=amr, fig="Gambar 8.2", norate=1,
    tip="Di antara penduduk ≥15 tahun yang memakai antimikroba oral dalam 1 tahun terakhir: proporsi yang memperoleh antimikroba terakhirnya tanpa resep dokter.",
    note="Angka per provinsi dibaca dari tinggi batang Gambar 8.2 berdasarkan garis kisi sumbu (±0,3 poin). Cocok dengan teks: 18 provinsi di atas rata-rata nasional, terendah DI Yogyakarta.")

# ---------------------------------------------------------------- jaminan kesehatan
jk, jkn, _ = table("jkn.txt")
assert len(jk) == 38, len(jk)
add(id="ski-jkn-punya-2023", topic="Jaminan kesehatan", kind="akses", measure="cakupan", unit="%", year=2023, series="punya", ord=1, def_=1,
    label="Penduduk yang memiliki jaminan kesehatan (%)", short="Punya jaminan kesehatan", values={c: round(v[0] + v[1], 1) for c, v in jk.items()}, fig="Gambar 2.3", norate=1,
    tip="Memiliki ≥1 jaminan kesehatan (JKN/BPJS Kesehatan, Jamkesda, asuransi swasta, dll.) — jumlah kolom 1 jaminan dan >1 jaminan di grafik sumber.")
add(id="ski-jkn-tidak-2023", topic="Jaminan kesehatan", kind="akses", measure="persen", unit="%", year=2023, series="tidak", ord=2,
    label="Penduduk tanpa jaminan kesehatan (%)", short="Tanpa jaminan kesehatan", values=col(jk, 2), fig="Gambar 2.3", norate=1,
    tip="Tidak memiliki jaminan kesehatan apa pun saat survei.")

# ---------------------------------------------------------------- topik (penghubung ke penyakit & bagian MedPro)
TOPICS = {
    "Stunting balita": {"ic": "📏", "dz": ["stunting", "malnutrisi"], "bag": ["endokrin"],
        "nat": [["Prevalensi stunting SKI 2023", "21,5%"], ["SSGI 2022", "21,6%"], ["Tahun 2013", "37,6%"], ["Target RPJMN 2024", "14%"]],
        "desc": "1 dari 5 balita stunting, terbanyak umur 2–3 tahun. Tertinggi Papua Tengah, NTT, Papua Pegunungan; baru Bali, Jambi & Riau yang di bawah 14%."},
    "Hipertensi": {"ic": "🩺", "dz": ["hipertensi", "hipertensi-sekunder"], "bag": ["kardio"],
        "nat": [["Hipertensi (ukur) ≥18 th, 2023", "30,8%"], ["Riskesdas 2018", "34,1%"]],
        "desc": "Prevalensi berdasarkan pengukuran tekanan darah. Tertinggi Kalimantan Tengah, Kalimantan Selatan, Jawa Barat; terendah Maluku Utara, Papua, Aceh."},
    "Diabetes melitus": {"ic": "🩸", "dz": ["dm2", "dm1"], "bag": ["endokrin"],
        "nat": [["Diagnosis dokter, semua umur 2023", "1,7%"], ["Riskesdas 2018", "1,5%"]],
        "desc": "Tertinggi DKI Jakarta, DI Yogyakarta, Kalimantan Timur. Banyak penyandang diabetes belum terdiagnosis — angka ini hanya yang pernah didiagnosis dokter."},
    "Depresi": {"ic": "🧠", "dz": ["depresi"], "bag": ["psikiatri"],
        "nat": [["Prevalensi depresi ≥15 th", "1,4%"], ["Kelompok 15–24 tahun", "tertinggi"]],
        "desc": "Diukur dengan MINI. Tertinggi Jawa Barat (3,3%), Kalimantan Timur, Banten; terendah Bali (0,2%)."},
    "Kesehatan gigi & mulut": {"ic": "🦷", "dz": ["karies-gigi"], "bag": [],
        "nat": [["Punya masalah gigi & mulut", "56,9%"], ["Yang berobat ke tenaga medis", "11,2%"], ["Mengobati sendiri / obat tanpa resep", "24,8%"]],
        "desc": "Tertinggi Sulawesi Barat & Sulawesi Selatan (68,4%), terendah Bali (46,5%)."},
    "Antimikroba tanpa resep": {"ic": "💊", "dz": [], "bag": ["hii"],
        "nat": [["Pengguna antimikroba oral tanpa resep", "41%"], ["Memakai antimikroba oral 1 tahun terakhir", "22,1%"]],
        "desc": "18 provinsi di atas rata-rata nasional, terutama Indonesia Tengah & Timur; terendah DI Yogyakarta. Pemicu resistensi antimikroba (AMR)."},
    "Jaminan kesehatan": {"ic": "🪪", "dz": [], "bag": [],
        "nat": [["Punya jaminan kesehatan", "72,2%"], ["Tanpa jaminan", "27,8%"]],
        "desc": "Tanpa jaminan terbanyak di Papua Pegunungan (55,4%) dan Papua Tengah; tertinggi kepemilikan di Aceh (99,2%) dan DKI Jakarta."},
}
for t in TOPICS.values():
    t["src"] = SRC
    t["url"] = URL
ORDER = list(TOPICS)
for d in DS:
    if "def_" in d:
        v = d.pop("def_")
        if v: d["def"] = v
    for k in [k for k, v in d.items() if v is None]: del d[k]
out = {"v": 1, "src": {"name": SRC, "url": URL, "published": "2024-11-26", "page": PAGE}, "order": ORDER, "topics": TOPICS, "nat": {}, "ds": DS}
dst = os.path.join(ROOT, "assets", "geo", "ski2023.json")
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"OK {len(DS)} dataset, {len(TOPICS)} topik → {os.path.relpath(dst, ROOT)} ({os.path.getsize(dst):,} byte)")
for d in DS: print(f"  {d['id']:20s} {d['topic'][:22]:22s} {d['year']} n={len(d['values']):2d} min={min(d['values'].values())} max={max(d['values'].values())}")
