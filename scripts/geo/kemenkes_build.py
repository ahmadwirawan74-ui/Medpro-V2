#!/usr/bin/env python3
"""
MedPro 5.10 — membangun assets/geo/kemenkes.json (data epidemiologi resmi Kemenkes per provinsi) dari tabel
lampiran Profil Kesehatan Indonesia 2025 yang sudah diekstrak ke scripts/geo/kemenkes-raw/*.txt.

Setiap tabel diperiksa: 38 baris provinsi (kecuali tabel yang memang hanya memuat provinsi pelapor), jumlah kolom
hitungan = baris "Indonesia" (bila terbaca), lalu nama provinsi dicocokkan ke kode Kemendagri.
Jalankan:  python3 scripts/geo/kemenkes_build.py   (hasil identik setiap kali dijalankan)
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
RAW = os.path.join(HERE, "kemenkes-raw")
REF = json.load(open(os.path.join(ROOT, "assets", "geo", "idn-ref.json")))
PROV = {k: v["n"] for k, v in REF["prov"].items()}

def norm(s):
    s = s.lower().replace("kep.", "kepulauan").replace("dki ", "daerah khusus ibukota ").replace("di yogyakarta", "daerah istimewa yogyakarta")
    return re.sub(r"[^a-z]", "", s)
NAME2CODE = {norm(n): k for k, n in PROV.items()}
def code(name):
    c = NAME2CODE.get(norm(name))
    if not c: sys.exit(f"provinsi tidak dikenal: {name}")
    return c
def num(s):
    s = s.strip()
    if s in ("", "-", "–", "—", "N4A", "N/A", "NA", "(", "'"): return None
    return float(s.replace(".", "").replace(",", "."))
def load(fn, expect=38):
    rows = [l.rstrip("\n").split("|") for l in open(os.path.join(RAW, fn), encoding="utf-8") if l.strip()]
    head = rows[0]; body = [r for r in rows[1:] if r[0].strip().isdigit()]
    tot = next((r for r in rows[1:] if not r[0].strip().isdigit()), None)
    if expect and len(body) != expect: sys.exit(f"{fn}: {len(body)} baris (harap {expect})")
    out = []
    for r in body:
        d = {"kode": code(r[1])}
        for h, v in zip(head[2:], r[2:]): d[h] = num(v)
        out.append(d)
    codes = [d["kode"] for d in out]
    if len(set(codes)) != len(codes): sys.exit(f"{fn}: kode ganda")
    return out, head, tot

PAPUA_BARU = {"93", "94", "95", "96"}
PAPUA_ALL = {"91", "92", "93", "94", "95", "96"}
def col(rows, key, skip=()):
    o = {}
    for d in rows:
        if d["kode"] in skip: continue
        v = d.get(key)
        if v is not None: o[d["kode"]] = round(v, 4) if isinstance(v, float) and v != int(v) else (int(v) if v == int(v) else v)
    return o

SRC_PK25 = "Profil Kesehatan Indonesia 2025, Kementerian Kesehatan RI"
URL_PK25 = "https://setjen.kemkes.go.id/uploads/topics/profil-kesehatan-indonesia-2025-oudg5.pdf"
DS = []
def add(**k):
    k.setdefault("level", "prov"); k.setdefault("source", SRC_PK25); k.setdefault("url", URL_PK25); k.setdefault("updated", "2026-09-01")
    k["source"] = f'{k["source"]} — Lampiran {k.pop("lamp")}'
    if not k["values"]: sys.exit("kosong: " + k["id"])
    DS.append(k)

# ---------------------------------------------------------------- penyakit menular
tb, _, _ = load("6.1_tbc.txt")
add(id="kmk-tbc-cnr-2025", topic="Tuberkulosis", kind="penyakit", measure="nilai", unit="per 100.000 penduduk", year=2025, series="cnr", ord=1, def_=1,
    label="CNR TBC — kasus ternotifikasi per 100.000", short="CNR TBC", lamp="6.1", values=col(tb, "CNR"),
    tip="Case notification rate: kasus TBC (semua tipe) yang ditemukan & dilaporkan per 100.000 penduduk, dihitung Kemenkes.")
add(id="kmk-tbc-kasus-2025", topic="Tuberkulosis", kind="penyakit", measure="kasus", unit="kasus", year=2025, series="kasus", ord=2, norate=1,
    label="Jumlah kasus TBC ditemukan", short="Kasus TBC", lamp="6.1", values=col(tb, "Kasus_Total"))
add(id="kmk-tbc-tc-2025", topic="Tuberkulosis", kind="penyakit", measure="cakupan", unit="%", year=2025, series="tc", ord=3,
    label="Treatment coverage TBC (%)", short="Treatment coverage", lamp="6.1", values=col(tb, "TC_Persen"),
    tip="Kasus TBC yang ditemukan & diobati dibanding perkiraan insiden (estimasi WHO/Kemenkes). Bisa >100% karena perkiraan insiden per provinsi.")

mal, _, _ = load("6.29_malaria.txt")
api, _, _ = load("6.31_malaria_api.txt")
API_BRK = dict(brk=[0.1, 1, 5, 50], brkL=["<0,1 · sangat rendah", "0,1–<1 · endemis rendah", "1–<5 · endemis sedang", "5–<50 · endemis tinggi", "≥50 · sangat tinggi"])
add(id="kmk-mal-api-2025", topic="Malaria", kind="penyakit", measure="nilai", unit="per 1.000 penduduk", year=2025, series="api", ord=1, def_=1, **API_BRK,
    label="API malaria — kasus positif per 1.000 penduduk", short="API malaria", lamp="6.29 & 6.31", values=col(mal, "API"),
    tip="Annual Parasite Incidence: kasus malaria terkonfirmasi laboratorium per 1.000 penduduk setahun. API <1 = endemis rendah; 1–5 sedang; >5 tinggi.")
add(id="kmk-mal-kasus-2025", topic="Malaria", kind="penyakit", measure="kasus", unit="kasus", year=2025, series="kasus", ord=2, norate=1,
    label="Jumlah kasus malaria positif (konfirmasi lab)", short="Kasus malaria", lamp="6.29", values=col(mal, "Positif_Total"), pop=col(mal, "Penduduk"))
for y in (2021, 2022, 2023, 2024):
    add(id=f"kmk-mal-api-{y}", topic="Malaria", kind="penyakit", measure="nilai", unit="per 1.000 penduduk", year=y, series="api", ord=1, def_=1, **API_BRK,
        label="API malaria — kasus positif per 1.000 penduduk", short="API malaria", lamp="6.31", values=col(api, f"API_{y}", skip=PAPUA_ALL if y < 2023 else ()),
        note="Wilayah Papua tahun 2021–2022 masih memakai batas provinsi lama (sebelum pemekaran) sehingga tidak dipetakan." if y < 2023 else None)
elim, _, _ = load("6.30_malaria_elim.txt")
add(id="kmk-mal-elim-2025", topic="Malaria", kind="penyakit", measure="persen", unit="% kab/kota", year=2025, series="elim", ord=3,
    label="Kab/kota bebas malaria (sertifikat eliminasi)", short="% kab/kota bebas malaria", lamp="6.30", values=col(elim, "Persen_Eliminasi"),
    tip="Persentase kab/kota di provinsi itu yang sudah mendapat sertifikat eliminasi malaria. Nasional 412 dari 514 kab/kota (80%).")

hiv, _, _ = load("6.7_hiv.txt")
add(id="kmk-hiv-kasus-2025", topic="HIV", kind="penyakit", measure="kasus", unit="kasus", year=2025, series="kasus", ord=1, def_=1,
    label="Jumlah kasus HIV ditemukan", short="Kasus HIV", lamp="6.7", values=col(hiv, "c17"), pop=col(mal, "Penduduk"),
    tip="Kasus HIV baru yang ditemukan sepanjang tahun (semua umur). Angka per 100.000 dihitung MedPro dengan proyeksi penduduk 2025 dari tabel yang sama di Profil Kesehatan.")

ku, _, _ = load("6.16_kusta.txt")
add(id="kmk-kusta-ncdr-2025", topic="Kusta", kind="penyakit", measure="nilai", unit="per 100.000 penduduk", year=2025, series="ncdr", ord=1, def_=1,
    label="NCDR kusta — kasus baru per 100.000", short="NCDR kusta", lamp="6.16", values=col(ku, "NCDR_per100rb"),
    tip="New case detection rate: kasus kusta baru (PB + MB) per 100.000 penduduk. Target eliminasi: <5 per 100.000 di tingkat kab/kota.")
add(id="kmk-kusta-kasus-2025", topic="Kusta", kind="penyakit", measure="kasus", unit="kasus", year=2025, series="kasus", ord=2, norate=1,
    label="Jumlah kasus kusta baru (PB + MB)", short="Kasus kusta baru", lamp="6.16", values=col(ku, "Total"), pop=col(ku, "Penduduk"))
mbp = {d["kode"]: round(d["MB_Jml"] / d["Total"] * 100, 1) for d in ku if d["Total"]}
add(id="kmk-kusta-mb-2025", topic="Kusta", kind="penyakit", measure="persen", unit="% dari kasus baru", year=2025, series="mb", ord=3,
    label="Proporsi kusta tipe MB (%)", short="Proporsi MB", lamp="6.16 (dihitung MedPro)", values=mbp,
    tip="Kasus multibasiler (MB) dibagi seluruh kasus baru. Dihitung MedPro dari tabel Kemenkes. Proporsi MB tinggi menandakan penemuan kasus yang terlambat.")

pn, _, _ = load("6.6_pneumonia.txt")
add(id="kmk-pneu-cak-2025", topic="Pneumonia balita", kind="penyakit", measure="cakupan", unit="%", year=2025, series="cak", ord=1, def_=1,
    label="Cakupan penemuan pneumonia balita (%)", short="Cakupan penemuan", lamp="6.6", values=col(pn, "C16", skip={"94", "95", "96"}),
    tip="Kasus pneumonia balita yang ditemukan & ditangani dibanding perkiraan kasus. Bisa >100% bila perkiraan kasus lebih kecil dari temuan.",
    note="Papua Tengah & Papua Pegunungan tidak melapor; cakupan Papua Barat Daya tertulis 0,00% di sumber walau ada 386 kasus, sehingga tidak dipetakan.")
add(id="kmk-pneu-kasus-2025", topic="Pneumonia balita", kind="penyakit", measure="kasus", unit="kasus", year=2025, series="kasus", ord=2, rateUnit="per 100.000 balita",
    label="Jumlah kasus pneumonia balita ditemukan", short="Kasus pneumonia balita", lamp="6.6", values=col(pn, "C15", skip={"94", "95"}), pop=col(pn, "C3", skip={"94", "95"}))
add(id="kmk-pneu-mati-2025", topic="Pneumonia balita", kind="penyakit", measure="kematian", unit="kematian", year=2025, series="mati", ord=3, norate=1,
    label="Kematian balita karena pneumonia", short="Kematian pneumonia balita", lamp="6.6", values=col(pn, "C23", skip={"94", "95"}))

le, _, _ = load("6.35_lepto.txt", expect=21)
for y in (2023, 2024, 2025):
    add(id=f"kmk-lepto-kasus-{y}", topic="Leptospirosis", kind="penyakit", measure="kasus", unit="kasus", year=y, series="kasus", ord=1, def_=1,
        label="Jumlah kasus leptospirosis", short="Kasus leptospirosis", lamp="6.35", values=col(le, f"K_{y}"),
        note="Hanya 21 provinsi yang melaporkan kasus leptospirosis; provinsi lain tampil \"tidak ada data\".")
    add(id=f"kmk-lepto-mati-{y}", topic="Leptospirosis", kind="penyakit", measure="kematian", unit="kematian", year=y, series="mati", ord=2, norate=1,
        label="Kematian leptospirosis", short="Kematian leptospirosis", lamp="6.35", values=col(le, f"M_{y}"))
    add(id=f"kmk-lepto-cfr-{y}", topic="Leptospirosis", kind="penyakit", measure="cfr", unit="%", year=y, series="cfr", ord=3,
        label="CFR leptospirosis (%)", short="CFR leptospirosis", lamp="6.35", values={k: v for k, v in col(le, f"CFR_{y}").items() if (col(le, f"K_{y}").get(k) or 0) >= 10},
        tip="Case fatality rate: kematian dibagi kasus. Hanya ditampilkan untuk provinsi dengan ≥10 kasus agar tidak menyesatkan.")

fi, _, _ = load("6.33_filariasis.txt")
add(id="kmk-fil-elim-2025", topic="Filariasis", kind="penyakit", measure="persen", unit="% kab/kota endemis", year=2025, series="elim", ord=1, def_=1,
    label="Kab/kota endemis filariasis yang sudah eliminasi (%)", short="% eliminasi filariasis", lamp="6.33", values=col(fi, "Pct_Eliminasi"),
    tip="Dari kab/kota endemis filariasis di provinsi itu, persentase yang lulus survei penilaian penularan (TAS) — eliminasi. Provinsi tanpa kab/kota endemis tampil \"tidak ada data\".")
add(id="kmk-fil-endemis-2025", topic="Filariasis", kind="penyakit", measure="nilai", unit="kab/kota", year=2025, series="endemis", ord=2,
    label="Jumlah kab/kota endemis filariasis", short="Kab/kota endemis", lamp="6.33", values={k: v for k, v in col(fi, "KabKota_Endemis").items() if v})

# ---------------------------------------------------------------- kesehatan keluarga
ki, _, _ = load("5.2_kematian_ibu.txt")
for y in (2023, 2024, 2025):
    add(id=f"kmk-ki-{y}", topic="Kematian ibu", kind="publik", measure="kematian", unit="kematian", year=y, series="ki", ord=1, def_=1, norate=1,
        label="Jumlah kematian ibu (laporan rutin)", short="Kematian ibu", lamp="5.2", values=col(ki, f"KI_{y}"),
        tip="Kematian ibu hamil, bersalin, dan nifas yang dilaporkan fasilitas kesehatan. Bukan angka kematian ibu (AKI) resmi — AKI per provinsi berasal dari sensus/SUPAS.")
idl, _, _ = load("5.23_idl.txt")
add(id="kmk-idl-2025", topic="Imunisasi dasar lengkap", kind="publik", measure="cakupan", unit="%", year=2025, series="idl", ord=1, def_=1,
    label="Cakupan imunisasi dasar lengkap bayi (%)", short="IDL", lamp="5.23", values=col(idl, "IDL_pct"),
    tip="Bayi yang mendapat imunisasi dasar lengkap dibanding sasaran bayi. Bisa >100% bila sasaran (perkiraan) lebih kecil dari bayi yang dilayani.")

# ---------------------------------------------------------------- akses layanan
pk, _, _ = load("2.2_puskesmas.txt")
for y in (2021, 2022, 2023, 2024, 2025):
    v = {d["kode"]: int((d[f"RI_{y}"] or 0) + (d[f"NRI_{y}"] or 0)) for d in pk if d[f"RI_{y}"] is not None and not (y < 2023 and d["kode"] in PAPUA_ALL)}
    add(id=f"kmk-pkm-{y}", topic="Puskesmas", kind="akses", measure="nilai", unit="puskesmas", year=y, series="pkm", ord=1, def_=1,
        label="Jumlah puskesmas (rawat inap + non rawat inap)", short="Jumlah puskesmas", lamp="2.2", values=v,
        note="Wilayah Papua tahun 2021–2022 masih memakai batas provinsi lama sehingga tidak dipetakan." if y < 2023 else None)
    ri = {d["kode"]: round(d[f"RI_{y}"] / ((d[f"RI_{y}"] or 0) + (d[f"NRI_{y}"] or 0)) * 100, 1) for d in pk if d[f"RI_{y}"] is not None and ((d[f"RI_{y}"] or 0) + (d[f"NRI_{y}"] or 0)) and not (y < 2023 and d["kode"] in PAPUA_ALL)}
    add(id=f"kmk-pkmri-{y}", topic="Puskesmas", kind="akses", measure="persen", unit="% puskesmas", year=y, series="pkmri", ord=3,
        label="Puskesmas rawat inap (%)", short="% rawat inap", lamp="2.2 (dihitung MedPro)", values=ri)
pop25 = col(mal, "Penduduk")
add(id="kmk-pkmrasio-2025", topic="Puskesmas", kind="akses", measure="nilai", unit="per 100.000 penduduk", year=2025, series="pkmrasio", ord=2,
    label="Puskesmas per 100.000 penduduk", short="Rasio puskesmas", lamp="2.2 (dihitung MedPro)",
    values={d["kode"]: round(((d["RI_2025"] or 0) + (d["NRI_2025"] or 0)) / pop25[d["kode"]] * 1e5, 2) for d in pk},
    tip="Jumlah puskesmas 2025 dibagi proyeksi penduduk 2025 (tabel malaria Profil Kesehatan 2025) × 100.000 — dihitung MedPro.")

# ---------------------------------------------------------------- lingkungan
for fn, tid, topic, label, short, tip, lamp in (
    ("7.3_air_minum.txt", "air", "Air minum layak", "Rumah tangga dengan akses air minum layak (%)", "Air minum layak", "Persentase rumah tangga yang memiliki akses ke sumber air minum layak (data BPS, dikutip Profil Kesehatan).", "7.3"),
    ("7.6_sanitasi.txt", "san", "Sanitasi layak", "Rumah tangga dengan akses sanitasi layak (%)", "Sanitasi layak", "Persentase rumah tangga yang memiliki akses ke fasilitas sanitasi layak (data BPS, dikutip Profil Kesehatan).", "7.6"),
    ("7.10_rumah_layak.txt", "rlh", "Rumah layak huni", "Rumah tangga yang menempati rumah layak huni (%)", "Rumah layak huni", "Persentase rumah tangga yang menempati rumah layak huni (data BPS, dikutip Profil Kesehatan).", "7.10")):
    t, _, _ = load(fn)
    for y in (2023, 2024, 2025):
        add(id=f"kmk-{tid}-{y}", topic=topic, kind="lingkungan", measure="persen", unit="%", year=y, series=tid, ord=1, def_=1,
            label=label, short=short, lamp=lamp, values=col(t, f"Y{y}", skip=PAPUA_ALL if y == 2023 else ()), tip=tip,
            note="Data 2023 wilayah Papua masih memakai batas provinsi lama sehingga tidak dipetakan." if y == 2023 else None)

# ---------------------------------------------------------------- ringkasan nasional & tautan materi
def tot(ds_id):
    d = next(x for x in DS if x["id"] == ds_id); return sum(d["values"].values())
TOPICS = {
    "Tuberkulosis": {"ic": "🫁", "dz": ["tbparu", "tb-hiv", "spondilitis-tb", "tb-kutis"], "bag": ["respirasi", "hii"],
        "nat": [["Kasus ditemukan 2025", f"{int(tot('kmk-tbc-kasus-2025')):,}".replace(",", ".")], ["CNR nasional", "307 per 100.000"], ["Treatment coverage", "79,6%"], ["Perkiraan insiden", "1.090.000"]],
        "desc": "Indonesia peringkat ke-2 dunia beban TBC. CNR tertinggi 2025 di Papua Selatan, Papua, DKI Jakarta."},
    "Malaria": {"ic": "🦟", "dz": ["malaria", "malaria-serebral"], "bag": ["hii"],
        "nat": [["Kasus positif 2025", f"{int(tot('kmk-mal-kasus-2025')):,}".replace(",", ".")], ["API nasional", "2,48 per 1.000"], ["Kab/kota bebas malaria", "412 dari 514 (80%)"], ["Tanah Papua", "±95% kasus nasional"]],
        "desc": "Kasus 2025 tertinggi dalam lima tahun; lebih dari 95% di enam provinsi Papua."},
    "HIV": {"ic": "🎗️", "dz": ["hiv-dewasa", "hiv-anak", "aids-komplikasi", "tb-hiv"], "bag": ["hii"],
        "nat": [["Kasus HIV ditemukan 2025", f"{int(tot('kmk-hiv-kasus-2025')):,}".replace(",", ".")]], "desc": "Jumlah terbanyak di Jawa Timur, Jawa Barat, Jawa Tengah; per penduduk tertinggi di Tanah Papua."},
    "Kusta": {"ic": "🖐️", "dz": ["kusta", "reaksi-kusta"], "bag": ["integumen", "hii"],
        "nat": [["Kasus baru 2025", f"{int(tot('kmk-kusta-kasus-2025')):,}".replace(",", ".")], ["NCDR nasional", "5,8 per 100.000"]], "desc": "NCDR tertinggi di Papua Barat, Papua Barat Daya, Papua, Maluku Utara."},
    "Pneumonia balita": {"ic": "👶", "dz": ["pneumonia"], "bag": ["respirasi"],
        "nat": [["Kasus ditemukan 2025", f"{int(tot('kmk-pneu-kasus-2025')):,}".replace(",", ".")], ["Cakupan penemuan", "61,7%"]], "desc": "Pneumonia tetap penyebab utama kematian balita; cakupan penemuan nasional 61,7%."},
    "Leptospirosis": {"ic": "🐀", "dz": ["leptospirosis"], "bag": ["hii"],
        "nat": [["Kasus 2025", f"{int(tot('kmk-lepto-kasus-2025')):,}".replace(",", ".")], ["Kematian 2025", f"{int(tot('kmk-lepto-mati-2025'))}"]], "desc": "Terkonsentrasi di Jawa Tengah, DI Yogyakarta, Jawa Timur, Jawa Barat; CFR tinggi (±10%)."},
    "Filariasis": {"ic": "🦵", "dz": ["filariasis"], "bag": ["hii", "integumen"],
        "nat": [["Kab/kota endemis", "236"], ["Sudah eliminasi", "206 (87,3%)"]], "desc": "Kab/kota yang belum eliminasi terkumpul di Tanah Papua, Kalimantan, Bangka Belitung."},
    "Kematian ibu": {"ic": "🤰", "dz": ["preeklamsia", "eklamsia", "hipertensi-kehamilan", "infeksi-kehamilan"], "bag": ["obgyn"],
        "nat": [["Kematian ibu 2025", "3.737"], ["2024", "4.150"], ["2023", "4.460"]], "desc": "Jumlah kematian ibu yang dilaporkan menurun tiga tahun berturut-turut."},
    "Imunisasi dasar lengkap": {"ic": "💉", "dz": ["campak", "difteri", "rubela"], "bag": ["hii"],
        "nat": [["IDL nasional 2025", "72,1%"]], "desc": "Cakupan IDL terendah di Papua Barat Daya, Papua Tengah, Aceh, Papua Pegunungan."},
    "Puskesmas": {"ic": "🏥", "dz": [], "bag": [], "nat": [["Puskesmas 2025", "10.300"], ["Rawat inap", "4.275"]], "desc": "Fasilitas kesehatan tingkat pertama pemerintah per provinsi."},
    "Air minum layak": {"ic": "🚰", "dz": ["diare-akut"], "bag": ["gastro"], "nat": [["Nasional 2025", "93,22%"]], "desc": "Terendah di Papua Pegunungan dan Bengkulu."},
    "Sanitasi layak": {"ic": "🚻", "dz": ["diare-akut"], "bag": ["gastro"], "nat": [["Nasional 2025", "85,37%"]], "desc": "Terendah di Papua Pegunungan dan Papua Tengah."},
    "Rumah layak huni": {"ic": "🏠", "dz": [], "bag": [], "nat": [["Nasional 2025", "68,40%"]], "desc": "Indikator perumahan sehat (BPS)."},
}
NATIONAL_ONLY = {
    "Demam berdarah dengue": {"ic": "🦟", "dz": ["dengue"], "bag": ["hii"],
        "nat": [["Kasus 2025", "161.752"], ["Incidence rate", "50,23 per 100.000"], ["Kematian", "673 (CFR 0,42%)"], ["Sebaran", "475 kab/kota di 36 provinsi"]],
        "src": "Surat Edaran Dirjen Penanggulangan Penyakit Kemenkes 2026 tentang kewaspadaan DBD (data Januari–Desember 2025)",
        "url": "https://jdih.kemkes.go.id/storage/documents/pdfs/2026sedirjenpp861.pdf",
        "desc": "Profil Kesehatan 2025 menyajikan IR per provinsi hanya sebagai grafik (Bali & Kalimantan Timur tertinggi), belum sebagai tabel angka — data per provinsi bisa diimpor sendiri lewat CSV."},
}
ORDER = list(TOPICS)
for d in DS:
    if "def_" in d: d["def"] = d.pop("def_")
    for k in [k for k, v in d.items() if v is None]: del d[k]
out = {"v": 1, "src": {"name": SRC_PK25, "url": URL_PK25, "published": "2026-09-01", "page": "https://kemkes.go.id/id/indonesia-health-profile-2025"},
       "order": ORDER, "topics": TOPICS, "nat": NATIONAL_ONLY, "ds": DS}
dst = os.path.join(ROOT, "assets", "geo", "kemenkes.json")
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"), sort_keys=False)
print(f"OK {len(DS)} dataset, {len(TOPICS)} topik → {os.path.relpath(dst, ROOT)} ({os.path.getsize(dst):,} byte)")
for d in DS: print(f"  {d['id']:22s} {d['topic'][:18]:18s} {d['year']} {d['measure']:9s} n={len(d['values']):2d}")
