#!/usr/bin/env python3
"""Menulis docs/radiologi/SUMBER-CITRA.md dari register di plugin, supaya dokumen dan layar aplikasi tidak pernah berbeda."""
import json, os, collections
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); D = json.load(open(f"{R}/src/rad/data/register.json", encoding="utf-8")); US = json.load(open(f"{R}/src/rad/data/us.json", encoding="utf-8"))
ST = {"dipakai": "Dipakai", "bisa": "Lisensi terbuka, berkas belum diambil", "terbatas": "Hanya nonkomersial", "daftar": "Perlu akun atau perjanjian", "tolak": "Tidak dipakai", "katalog": "Katalog, bukan dataset", "belum": "Belum bisa dipastikan"}
C = collections.Counter(x[9] for x in D); s = lambda t: str(t or "-").replace("|", "/").replace("\n", " ")
O = ["# Sumber citra Radiologi", "", "Dokumen ini dibuat dari `src/rad/data/register.json` oleh `scripts/radiologi/dok-sumber.py`. Isinya sama dengan daftar di aplikasi: Radiologi, tombol Paket citra, lalu Sumber dan lisensi.", "",
"Status hanya menyatakan apa yang sudah diperiksa. Tujuh puluh tautan bukan tujuh puluh dataset terpasang: **satu** di antaranya (S29) ada di dalam paket MedPro. Tidak ada perjanjian yang disetujui atas nama pengguna.", "", "## Ringkasan", "", "| Status | Jumlah |", "|---|---|"] + [f"| {ST[k]} | {C[k]} |" for k in ST if C[k]]
O += ["", "## Yang benar-benar dipakai dalam paket", "", "| Sumber | Dipakai untuk | Lisensi | Alamat |", "|---|---|---|---|",
"| S29 NIH ChestX-ray14 (NIH Clinical Center) | 73 foto toraks, 26 di antaranya dengan kotak radiolog | Tanpa batasan pemakaian; wajib atribusi | https://nihcc.app.box.com/v/ChestXray-NIHCC |",
"| 3D Slicer Sample Data: CT-MR Brain | 24 kasus CT kepala: 22 dengan lesi simulasi dan 2 tanpa lesi | Disumbangkan pemilik citra tanpa batasan pemakaian | https://github.com/Slicer/SlicerTestingData |",
"| Medical Segmentation Decathlon, Task03 Liver (liver_100) | 1 CT perut berkontras | CC BY-SA 4.0 | https://doi.org/10.1038/s41467-022-30695-9 |",
"| MRI sklerosis multipel (Lesjak dkk., Ljubljana) | 2 pasien dengan mask kesepakatan, 3 pasien dua waktu | CC BY | https://doi.org/10.1007/s12021-017-9348-7 |",
"| COVID-19 lung ultrasound collection (Born dkk.) | 9 USG paru | CC BY 4.0 dan CC BY 2.0 per berkas | https://github.com/jannisborn/covid19_ultrasound |",
"| Model anatomi MedPro (Z-Anatomy, BodyParts3D) | 18 kasus sintetis dihitung di perangkat | CC BY-SA | https://www.z-anatomy.com |", "",
"Tidak ada berkas dari sumber berkredensial, berperjanjian, atau nonkomersial di dalam plugin, repo, maupun rilis. Wajah pada CT kepala sudah dibuang; MRI sklerosis multipel sudah dihapus wajahnya oleh sumber.", "", "### Atribusi USG", ""] + [f"- `{x['id']}` {s(x.get('t') or 'tanpa judul')}. {x['l']}{'. doi:' + x['doi'] if x.get('doi') else ('. ' + x['u'] if x.get('u') else '')}" for x in US]
O += ["", "## Impor sendiri", "", "Kasus dari sumber berstatus terbuka, nonkomersial, atau berperjanjian bisa dipakai di perangkat Anda sendiri sesudah diunduh dari situs aslinya: PNG, JPG, WebP, BMP, seri DICOM, NIfTI (`.nii`, `.nii.gz`), MetaImage (`.mha`), atau ZIP berisi berkas itu. Mask hanya diterima bila ukuran, arah, dan letaknya sama dengan citranya. Nama berkas dan tag identitas tidak disimpan. Berkasnya tinggal di folder plugin dan tidak ikut dibagikan. Format lain, misalnya MAT dan TIFF, perlu dikonversi dulu.", "", "## Register S01 sampai S70"]
w = ""
for x in D:
    if x[1] != w: w = x[1]; O += ["", f"### {w}", "", "| ID | Nama dan id kanonis | Versi, modalitas, label | Lisensi | Akses | Mengubah / menyebar | Status dan alasan | Dasar |", "|---|---|---|---|---|---|---|---|"]
    O.append(f"| {x[0]} | [{s(x[5] or x[2])}]({x[3]})<br>`{s(x[4])}` | {s(', '.join(y for y in [x[11], x[12], x[13], x[8]] if y))} | {s(x[6])} | {s(x[7])} | {s(x[14])} / {s(x[15])} | **{ST[x[9]]}.** {s(x[10])} | {s(x[16])}, {x[17]} |")
open(f"{R}/docs/radiologi/SUMBER-CITRA.md", "w", encoding="utf-8").write("\n".join(O) + "\n"); print(len(D), dict(C))
