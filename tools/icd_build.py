"""Bangun assets/icd.bin (zlib JSON) dari ICD-10 WHO versi 2019 (XML; sumber paket simple_icd_10, data © WHO).
Isi: bab (romawi, judul Inggris, judul Indonesia, rentang) + kode kategori & subkategori dengan judul Inggris."""
import xml.etree.ElementTree as ET, json, zlib, os
H = os.path.dirname(os.path.abspath(__file__))
root = ET.parse(H + "/data/icd/icd_10_v2019.xml").getroot()
ID = ["Penyakit infeksi & parasit tertentu", "Neoplasma", "Penyakit darah, organ pembentuk darah & gangguan imunitas", "Penyakit endokrin, nutrisi & metabolik", "Gangguan mental & perilaku", "Penyakit sistem saraf", "Penyakit mata & adneksa", "Penyakit telinga & prosesus mastoid", "Penyakit sistem sirkulasi", "Penyakit sistem pernapasan", "Penyakit sistem pencernaan", "Penyakit kulit & jaringan subkutan", "Penyakit sistem muskuloskeletal & jaringan ikat", "Penyakit sistem genitourinaria", "Kehamilan, persalinan & nifas", "Kondisi tertentu periode perinatal", "Malformasi kongenital & kelainan kromosom", "Gejala, tanda & temuan klinis/lab abnormal (YTT)", "Cedera, keracunan & akibat penyebab luar lainnya", "Penyebab luar morbiditas & mortalitas", "Faktor yang memengaruhi status kesehatan & kontak dengan layanan", "Kode untuk tujuan khusus"]
chapters = []; codes = []
for ci, ch in enumerate(root.findall("item")):
    blocks = ch.findall("item")
    rng = blocks[0].find("name").text.split("-")[0] + "–" + blocks[-1].find("name").text.split("-")[-1] if blocks else ""
    chapters.append([ch.find("name").text, ch.find("description").text, ID[ci] if ci < len(ID) else "", rng])
    for it in ch.iter("item"):
        t = it.get("type")
        if t in ("category", "subcategory"):
            codes.append([it.find("name").text, it.find("description").text.strip(), ci])
data = json.dumps({"v": "ICD-10 WHO 2019", "chapters": chapters, "codes": codes}, ensure_ascii=False, separators=(",", ":")).encode()
z = zlib.compress(data, 9)
open(os.path.dirname(H) + "/assets/icd.bin", "wb").write(z)
print(len(chapters), "bab", len(codes), "kode", len(data), "->", len(z), "bytes")
