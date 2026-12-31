# Pemberitahuan pihak ketiga

Plugin ini membundel pustaka berikut. Masing-masing tetap berada di bawah lisensinya sendiri; teks lisensinya ada di folder [`licenses/`](licenses/).

## Pustaka
- **jsPDF** 4.2.1 (ekspor PDF CPPT, resep, dan serah terima SBAR) — MIT — `licenses/LICENSE-jspdf-4.2.1.txt`. Dibundel bersama dependensinya: **fast-png** 6.4.0 (MIT, `licenses/LICENSE-fast-png-6.4.0.txt`), **iobuffer** 5.4.0 (MIT, `licenses/LICENSE-iobuffer-5.4.0.txt`), **pako** 2.2.0 (MIT AND Zlib, `licenses/LICENSE-pako-2.2.0.txt`), dan **@babel/runtime** 7.29.14 (MIT, `licenses/LICENSE-babel-runtime-7.29.14.txt`). Modul opsional jsPDF (html2canvas, DOMPurify, canvg) tidak dibundel dan tidak dipakai.
- **three.js** 0.185.1 (penampil atlas 3D, termasuk `OrbitControls` dari contoh resmi) — MIT — `licenses/LICENSE-three-0.185.1.txt`.
- **fflate** 0.8.3 (dekompresi aset 3D, kompresi kode QR) — MIT — `licenses/LICENSE-fflate-0.8.3.txt`.
- **qrcode-generator** 1.4.4 (pembuat kode QR serah terima) — MIT, © Kazuhiko Arase — `licenses/LICENSE-qrcode-generator-1.4.4.txt`. "QR Code" adalah merek dagang terdaftar DENSO WAVE INCORPORATED.
- **lz-string** 1.5.0 (dekompresi respons PCare BPJS) — MIT, © Pieroxy — `licenses/LICENSE-lz-string-1.5.0.txt`.
- **jsQR** 1.4.0 (pembaca kode QR dari kamera/foto) — Apache-2.0 — `licenses/LICENSE-jsqr-1.4.0.txt`.
- **MapLibre GL JS** 5.24.0 (peta Indonesia Health Map / GeoHealth) — BSD-3-Clause (termasuk bagian turunan Mapbox GL JS, BSD-3-Clause) — `licenses/LICENSE-maplibre-gl-5.24.0.txt`. Berkas dist resmi disimpan apa adanya di `vendor/maplibre-gl-5.24.0/` (SHA-256 `maplibre-gl.js` = `45a9b07a9189ce56054c620a947ccf41e291e58c95e9b61533b740aaa65ee5cb`, `maplibre-gl.css` = `ab1e70d59ec40465bae7e7030da2f3ccf28133fd502e62bd598eefbadfd7a732`, sama dengan paket npm `maplibre-gl@5.24.0` menurut indeks jsDelivr), dibundel terkompresi ke `main.js` dan baru dijalankan saat peta dibuka.

## Citra radiologi dan aset alat medis (12.0.0)
Paket `medpro-radiologi.bin`, `medpro-radiologi-lanjut.bin`, dan contoh awal di dalam `main.js` memuat turunan dari:
- **NIH ChestX-ray14**, NIH Clinical Center — tanpa batasan pemakaian, wajib atribusi. Wang X, dkk. ChestX-ray8. CVPR 2017. https://nihcc.app.box.com/v/ChestXray-NIHCC
- **3D Slicer Sample Data: CT-MR Brain** — disumbangkan tanpa batasan pemakaian. https://github.com/Slicer/SlicerTestingData. Jaringan lunak wajah dan irisan di bawah dasar tengkorak dibuang.
- **Medical Segmentation Decathlon, Task03 Liver** — CC BY-SA 4.0. https://doi.org/10.1038/s41467-022-30695-9. Diiris ulang 4,2 mm; turunannya tetap CC BY-SA 4.0.
- **MRI sklerosis multipel**, Lesjak dkk. — CC BY. https://doi.org/10.1007/s12021-017-9348-7 dan https://doi.org/10.1007/s12021-016-9301-1
- **COVID-19 lung ultrasound collection**, Born dkk. — CC BY 4.0 dan CC BY 2.0 per berkas. Atribusi per berkas ada di `docs/radiologi/SUMBER-CITRA.md`.
- **Heart and Lung Sounds from Clinical Manikin (HLS-CMDS)**, Torabi Y, Shirani S, Reilly JP — MIT — `licenses/LICENSE-hls-cmds-MIT.txt`. https://doi.org/10.1109/IEEEDATA.2025.3566012. Enam belas rekaman dipotong dan dikompresi.
- **Model tangan** `@webxr-input-profiles/assets` — MIT, © Amazon — `licenses/LICENSE-webxr-input-profiles-MIT.md`. Dikompresi ulang; posenya disusun MedPro.
- **MobileNetV2 1.0 224** terkuantisasi, Google, dari `google-coral/test_data` — Apache 2.0 — `licenses/LICENSE-mobilenet-v2-Apache-2.0.txt`. Hanya bobotnya yang disalin; penghitungnya ditulis sendiri.

Model alat medis, ikon, gambar ruang, dan bunyi buatan dibuat sendiri. Rinciannya di `docs/alat-medis/ASET.md`.

## Model anatomi 3D — CC BY-SA 4.0
Berkas `anatomi.bin` dan `anatomi-hd.bin` (dilampirkan di Release dan diunduh plugin setelah pengguna setuju; sampai 10.0.1 bernama `anat3d.bin` dan `anat3d-hd.bin`), serta atlas 2D dan dua belas potret organ yang dibuat darinya (`assets/atlas2d.bin` dan `assets/widgets/organ/`, keduanya di dalam `assets/medpro-dasar.bin`), adalah **karya turunan** dari:
- **Z-Anatomy — The libre 3D atlas of anatomy** (Gauthier Kervyn: desain, 3D, anatomi; Marcin Zielinski: add-on Blender) — CC BY-SA 4.0 — https://github.com/Z-Anatomy/Models-of-human-anatomy — `licenses/LICENSE-z-anatomy-CC-BY-SA-4.0.md`.
- **BodyParts3D**, © The Database Center for Life Science (DBCLS), model asli oleh Kousaku Okubo — CC BY-SA 2.1 Japan — https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- Model yang dijadikan acuan/diadaptasi oleh Z-Anatomy: "Brainder" & "White matter" (University of Washington); "Cranial Nerves and Foramina" (University of Dundee, CAHID — CC BY 4.0); **"Anatomy of the Inner Ear" (University of Dundee School of Medicine — CC BY-NC-SA 4.0)**; **"Kidney" (Lissie Cowley — CC BY-NC 4.0)**. Bagian yang berasal dari dua model terakhir membawa syarat **NonCommercial**: MedPro dibagikan gratis dan tidak boleh dijual.
- **Definisi** struktur (bahasa Inggris, dipotong): Wikipedia, lewat Z-Anatomy — CC BY-SA 3.0/4.0.
- **Nama Latin**: Terminologia Anatomica 2 (TA2), daftar dari Z-Anatomy.
- **Penanda dan perlekatan otot** (sejak 11.0): 780 titik penanda dan 370 daerah origo serta insersio dari Z-Anatomy.
- **Uberon** — https://obophenotype.github.io/uberon/ — **CC BY 3.0**. Nomor UBERON dan FMA dipakai untuk mencocokkan nama struktur dan persarafan.

Perubahan oleh MedPro: konversi ke koordinat dunia, perbaikan orientasi segitiga objek cermin, kurva pembuluh dan saraf diubah menjadi permukaan, penyederhanaan poligon per struktur (sekitar 8,4 juta segitiga menjadi 1,1 juta pada model ringan dan 3,1 juta pada model HD), normal dan bayangan celah yang dihitung dari model penuh, kadar tendo dan arah serat otot, warna jaringan, dan kompresi. Tidak ada struktur yang digabung. Aset turunan ini **dibagikan ulang dengan lisensi CC BY-SA 4.0** (teks lengkap: `licenses/CC-BY-SA-4.0-legalcode.txt`). Kode plugin tetap MIT. Langkah pembuatannya ada di `tools/anat3d-pipeline/` dan `tools/anat-lab/`, dan sidik tiap berkas ada di `docs/anatomy-assets-manifest.json`.

Alat yang dipakai saat membuat model dan tidak ikut di dalam plugin: **Blender** (GPL), **meshoptimizer** (MIT), **Embree** (Apache 2.0), NumPy, SciPy, dan Numba.

Alat yang dipakai saat merakit `main.js` dan tidak ikut di dalam plugin: **esbuild** (MIT), **TypeScript** (Apache 2.0), dan **Zopfli** (Apache 2.0, paket npm `@gfx/zopfli`).

## Model anatomi 3D perempuan tubuh lengkap — CC BY-SA 4.0 (5.7)
Berkas `anatomi-perempuan.bin` (ringan) dan `anatomi-perempuan-hd.bin` (HD), dilampirkan di Release dan diunduh plugin atas permintaan, adalah **karya turunan gabungan** dari (sampai 10.0.1 bernama `anat3d-female2.bin` dan `anat3d-female2-hd.bin`):
- **Z-Anatomy / BodyParts3D** (lihat bagian di atas; CC BY-SA 4.0 / CC BY-SA 2.1 JP, termasuk syarat NonCommercial bagian telinga dalam & ginjal): seluruh kerangka, otot, sendi, pembuluh, saraf & indra, organ, limfoid, dan kulit — **dideformasi** dengan pendaftaran non-rigid + thin-plate spline agar mengikuti bentuk tubuh perempuan.
- **HRA "united female" v1.5** (lihat bagian di bawah; CC BY 4.0): bentuk tubuh acuan, rahim, tuba, ovarium & ligamen, vagina, payudara, plasenta, amnion, tali pusat, a./v. uterina, tambalan kulit vulva & aksila.

Perubahan oleh MedPro (`tools/anat3d-pipeline/female2/`): registrasi & warp bentuk, pembuangan organ kelamin pria, penambahan organ HRA, uretra perempuan prosedural, a./v. testikularis → a./v. ovarika, penyesuaian kulit, penamaan ulang grup, konversi ke format ZA3D. Hasil gabungan **dibagikan ulang dengan lisensi CC BY-SA 4.0**; atribusi CC BY 4.0 bagian HRA tetap dicantumkan di aplikasi dan di sini.

## Model anatomi 3D perempuan HRA — CC BY 4.0 (5.6; tidak dipakai lagi sejak 5.7)
File `anat3d-female.bin` (lampiran Release 5.6.0; dihapus otomatis oleh 5.7 setelah model baru terpasang) adalah **karya turunan** dari:
- **Human Reference Atlas (HRA) 3D Reference Organ Library — "united female" v1.5** — Kristen Browne & Heidi Schlehlein, HuBMAP Consortium / NIH (2023), turunan **Visible Human Female** (U.S. National Library of Medicine). DOI [10.48539/HBM352.BTSQ.586](https://doi.org/10.48539/HBM352.BTSQ.586) — **CC BY 4.0** — `licenses/LICENSE-hra-female-CC-BY-4.0.md`.
- Bentuk yang disederhanakan (galat relatif per struktur ≤0,2%) dari repositori [ashemag/human-atlas](https://github.com/ashemag/human-atlas) (commit `d72b4f6`; kode MIT — hanya data yang dipakai, data tetap CC BY 4.0).
- Nama Latin sebagian struktur: kolom `ta2_latin` pada `manifest_female.json` milik [Nurkan1/Anatria-3D](https://github.com/Nurkan1/Anatria-3D) (data model perempuan berlisensi CC BY 4.0; kode aplikasinya BUSL-1.1 dan **tidak** dipakai) serta daftar TA2 Z-Anatomy. Istilah Latin berasal dari Terminologia Anatomica (FIPAT).

Perubahan oleh MedPro: dikonversi dengan skrip sendiri (`tools/anat3d-pipeline/hra_female.py`) ke format ZA3D (kuantisasi 16-bit, urutan verteks, palet warna jaringan & warna fungsi lobus otak), dikelompokkan menjadi lapisan MedPro (termasuk "Reproduksi & payudara" dan "Kehamilan"), sisi kiri/kanan parsel otak atlas Allen disesuaikan dengan posisinya di tubuh, nama generik diganti nama konsep, serta diberi **nama Indonesia, penjelasan, dan relevansi klinis** (ditulis tim MedPro, `src/aid/a-female.ts`). Model ini berfokus pada organ; kerangka & otot hanya sebagian.

## Data peta Indonesia (GeoHealth)
Rincian lengkap: `assets/geo/SUMBER-DATA.md`.
- **Geometri batas 38 provinsi & 514 kab/kota** — [Alf-Anas/batas-administrasi-indonesia](https://github.com/Alf-Anas/batas-administrasi-indonesia) (pembaruan 13-06-2023), diekstrak oleh pemilik repositori dari portal GIS Kemendagri (Dukcapil) dan BIG. Repositori tersebut tidak mencantumkan lisensi; data berasal dari instansi pemerintah. Diubah oleh MedPro: dipasang ke grid ±55 m, disederhanakan dengan topologi bersama, dan dikodekan ulang. Batas bersifat indikatif (bukan rujukan hukum).
- **Kode & nama wilayah, jumlah penduduk** — Kepmendagri No 300.2.2-2138 Tahun 2025; **luas wilayah** — BIG (Surat Deputi IGD No B-16.10/DIGD-BIG/IGD.04.04/12/2024); keduanya melalui [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah) — MIT, © 2017–2025 Cahya DSN.
- **Data epidemiologi & fasilitas per provinsi (sejak 5.10)** — *Profil Kesehatan Indonesia 2025*, Kementerian Kesehatan RI (terbit 1 September 2026; tabel lampiran 2.2, 5.2, 5.23, 6.1, 6.6, 6.7, 6.16, 6.29–6.31, 6.33, 6.35, 7.3, 7.6, 7.10 — tabel lingkungan bersumber BPS), publikasi terbuka pemerintah: https://setjen.kemkes.go.id/uploads/topics/profil-kesehatan-indonesia-2025-oudg5.pdf. Angka DBD nasional: Surat Edaran Dirjen Penanggulangan Penyakit Kemenkes 2026. Diubah oleh MedPro: angka disalin dari tabel PDF, nama provinsi dipetakan ke kode Kemendagri, sebagian rate dihitung ulang (ditandai "dihitung MedPro"). Rincian & batasan: `assets/geo/SUMBER-DATA-KEMENKES.md`.
- **Data survei per provinsi (sejak 5.12)** — *Laporan Tematik Survei Kesehatan Indonesia (SKI) 2023: Potret Kesehatan Indonesia*, Badan Kebijakan Pembangunan Kesehatan, Kementerian Kesehatan RI (2024; Gambar 2.3, 4.2, 5.3, 5.5, 6.1, 7.1, 8.2), publikasi terbuka pemerintah: https://www.badankebijakan.kemkes.go.id/repositori/id/eprint/5537/. Diubah oleh MedPro: angka disalin dari grafik (yang tanpa label dibaca dari tinggi batang vektor PDF), nama provinsi dipetakan ke kode Kemendagri, wilayah Papua batas lama tidak dipetakan. Rincian & batasan: `assets/geo/SUMBER-DATA-SKI2023.md`.
- **Peta dasar online (opsional, mati secara bawaan)** — [OpenFreeMap](https://openfreemap.org) (gaya Positron, skema OpenMapTiles, data © OpenStreetMap contributors, ODbL); atribusi tampil otomatis di peta saat dipakai. Bila dinyalakan, ubin dimuat dari `tiles.openfreemap.org`.

## Data klinis lain
- **WHO Child Growth Standards (2006)** & **WHO Growth Reference 2007** — tabel LMS resmi © World Health Organization (diambil dari berkas xlsx WHO yang dibundel paket npm `who-growth`, ISC), dipakai di `src/f-ped-data.ts` untuk perhitungan z-score non-komersial.
- **Lingkar kepala WHO (0–5 th) & tabel bayi CDC (0–36 bln)** — angka LMS asli WHO MGRS 2006 & CDC 2000, diambil dari berkas data paket `rcpchgrowth` (Royal College of Paediatrics and Child Health, MIT).
- **CDC 2000 Growth Charts** (2–20 tahun) — National Center for Health Statistics/CDC, domain publik (nilai LMS disalin dari tabel CDC).
- **ICD-10 versi WHO 2019** — kode & judul © World Health Organization; sumber XML dari paket `simple_icd_10` (MIT). Dipakai untuk pencarian kode non-komersial (`assets/icd.bin`).
- **ICD-9-CM** (Volume 3, prosedur) — CMS/NCHS, domain publik; uraian Indonesia ditulis sendiri.
- Status **Formularium Nasional** mengacu KMK HK.01.07/MENKES/2197/2023 (dokumen pemerintah).
- Bunyi jantung & paru disintesis sendiri (Web Audio API); tidak ada rekaman yang dibundel.
- **SRQ-20** (WHO), **PHQ-9** & **GAD-7** (Pfizer, bebas dipakai tanpa izin) — butir diterjemahkan sendiri. **Kartu Skor Poedji Rochjati** (instrumen Kemenkes), **kriteria kelayakan medis kontrasepsi** ringkas dari WHO MEC edisi 5, **klasifikasi Szpilman**, protokol **START/JumpSTART/SALT**, dan **protokol BLUE/RUSH** ditulis ulang dengan bahasa sendiri.
- Sketsa USG, efloresensi kulit, ikon leaflet & kartu obat, lembar grafik bergaya WHO/CDC: digambar sendiri (SVG prosedural).

## Materi medis
Materi penyakit, obat, pemeriksaan fisik, materi anatomi berbahasa Indonesia, antidot, lab, EKG, dan CPPT ditulis ulang dengan bahasa sendiri dari referensi standar (SKDI 2019 KKI, PNPK/PPK Kemenkes, BNF 85, WHO Model Formulary, PALS/ACLS AHA, Macleod's Clinical Examination, Bates' Guide, CMDT, Moore *Clinically Oriented Anatomy*, Netter, Snell, Sobotta). Daftar kompetensi & keterampilan klinis mengikuti SKDI 2019 (Konsil Kedokteran Indonesia). Tidak ada teks yang disalin utuh.

## Gambar
Foto toraks skematis dan strip EKG digambar sendiri (SVG prosedural). Model anatomi 3D: lihat bagian di atas.

## Font (sejak 5.2)
Dua font tertanam sebagai subset WOFF di `styles.css` (data URI) dan hanya dipakai oleh tema Klinis; tema lama tetap memakai font antarmuka Obsidian.
- **Inter** (bobot 400, 500, 600, 700) — © 2016–2023 The Inter Project Authors (https://github.com/rsms/inter) — SIL Open Font License 1.1 — `licenses/Inter-OFL.txt`.
- **Poppins** (bobot 500, 700, 700 miring) — © 2020 The Poppins Project Authors (https://github.com/itfoundry/Poppins) — SIL Open Font License 1.1 — `licenses/Poppins-OFL.txt`.
Font dipakai dengan nama keluarga "MedPro Inter" dan "MedPro Poppins" agar tidak bentrok dengan font yang terpasang di perangkat; kedua font tidak memiliki *Reserved Font Name*. Font tidak dijual terpisah.

## Maskot, ilustrasi & ikon (sejak 5.2)
Maskot (dokter, tomat Pomodoro, otak, kapsul), ilustrasi (paru, kertas resep, rumah sakit, jantung/EKG), ikon organ, dan ikon sediaan obat digambar sendiri sebagai SVG untuk MedPro. Ikon antarmuka lainnya memakai pustaka ikon Lucide yang sudah disediakan Obsidian (tidak dibundel ulang).

## Gambar medis (Wikimedia Commons) — sejak 3.0
Atlas 3D menampilkan gambar medis asli (foto rontgen, CT/MRI, funduskopi, otoskopi, foto klinis) yang **tidak dibundel** di plugin, tetapi diambil saat dibutuhkan dari [Wikimedia Commons](https://commons.wikimedia.org) lewat API resmi lalu disimpan di folder plugin untuk dipakai offline. Hanya berkas berlisensi bebas yang ditampilkan (domain publik, CC0, CC BY, CC BY-SA); lisensi diperiksa dari metadata Commons setiap kali gambar diambil, dan berkas NonCommercial/NoDerivatives atau yang berasal dari Radiopaedia ditolak. Setiap gambar mencantumkan judul berkas, penulis, lisensi, dan tautan ke halaman sumbernya. Seri CT aksial berdampingan memakai seri domain publik karya Mikael Häggström.

Radiopaedia.org hanya ditautkan (tombol **Buka di Radiopaedia** / **Cari di Radiopaedia**); konten Radiopaedia tidak disalin ke MedPro karena lisensinya (CC BY-NC-SA) tidak mengizinkan penggunaan komersial.

## OCR luring (sejak 3.1)
- [Tesseract.js](https://github.com/naptha/tesseract.js) dan [tesseract.js-core](https://github.com/naptha/tesseract.js-core) — Apache License 2.0.
- Model bahasa Inggris `eng.traineddata` (tessdata "best", versi integer) dari [tesseract-ocr/tessdata_best](https://github.com/tesseract-ocr/tessdata_best) melalui paket `@tesseract.js-data/eng` — Apache License 2.0.
Semuanya dibundel di `main.js` (terkompresi) dan dijalankan di perangkat; foto hasil lab tidak pernah diunggah.

## Beranda widget (10.0.0)
- **KayKit : Furniture Bits 1.0** — Kay Lousberg, https://www.kaylousberg.com — **CC0 1.0**. Dirender menjadi gambar ruang kerja bersama benda medis buatan MedPro. Teks lisensi: `licenses/LICENSE-kaykit-furniture-bits-CC0.txt`.
- **Natural Earth** 1:110m — https://www.naturalearthdata.com — domain publik, lewat paket **world-atlas** 2.0.2 (© Michael Bostock, **ISC**). Teks lisensi: `licenses/LICENSE-world-atlas-2.0.2-ISC.txt`. Diubah oleh MedPro: dipadatkan dan digabung dengan indikator.
- **World Development Indicators** — Bank Dunia, https://data.worldbank.org — **CC BY 4.0**. Sepuluh indikator, 2000 sampai 2025. Lembaga asal tiap indikator tampil di widget.
- Layanan daring yang tidak dibundel: **Open-Meteo** (CC BY 4.0, gratis untuk nonkomersial; kualitas udara dari CAMS), **BMKG**, **RainViewer** (pribadi dan pendidikan), **Europe PMC** (EMBL-EBI). Syaratnya di `docs/widget-studio/SUMBER-DATA-DAN-API.md`.

## Animasi latihan 3D dan pembaca kerangka (9.3.0)
- **3D Human Exercise Model** dan **Exercise Markup Language** — https://github.com/agrim/3d-human-exercise-model · https://github.com/agrim/exercise-markup-language — **MIT**, © 2026 Agrim. Tubuh, 728 animasi, dan alat latihan dikemas ke `assets/gerak3d.bin` tanpa diubah bentuknya. Teks lisensi: `licenses/LICENSE-3d-human-exercise-model-MIT.txt`.
- Permukaan tubuhnya berasal dari **MPFB / MakeHuman Community**, **CC0 1.0**.
- **MediaPipe Pose** — `@mediapipe/pose` 0.5.1675469404, © Google LLC — **Apache 2.0**. Paket opsional `medpro-pose.bin`. Teks lisensi: `licenses/LICENSE-mediapipe-pose-Apache-2.0.txt`.

Rincian perubahan ada di `assets/LICENSE-gerak3d.md`, dan daftar repositori yang diperiksa ada di `docs/rehab-studio/LISENSI-ASET.md`.

## Pustaka latihan Rehab & Olahraga (7.0)
File `medpro-rehab.bin` (dilampirkan di Release, diunduh sekali oleh plugin; dibuat dengan `tools/rehab/pack_rehab.py`) berisi:
- **RepDB Exercise Dataset (free tier)** — https://github.com/RepDB/exercise-dataset · https://repdb.co — **RepDB Free Tier License v1.0**: boleh dipakai di dalam aplikasi (personal & komersial) dengan atribusi “Exercise data by RepDB (repdb.co)”; **tidak boleh dipublikasikan ulang, dijual, atau dikemas ulang sebagai dataset/API**; gambar boleh diperkecil untuk pemakaian di dalam aplikasi; gambar tidak boleh dipakai sebagai masukan/pelatihan AI generatif. Disediakan “as is”, bukan nasihat medis. Perubahan oleh MedPro: gambar diperkecil ke 384 px (WebP), hanya teks bahasa Inggris yang disertakan, dikemas dalam satu berkas biner untuk pemakaian di dalam plugin.
- **MoveKit Exercise Database** — https://github.com/movekit-dev/exercise-database — data (`data/`) berlisensi **CC BY 4.0**: “Exercise data by MoveKit, licensed under CC BY 4.0”. Hanya metadata (nama, alias, otot, alat, pola gerak, tingkat, MET, tautan halaman) untuk latihan yang tidak ada di RepDB. **Media MoveKit (video, poster, pratinjau) dan teks pelatihan tidak dibundel.**
- **ExerciseDB** (https://github.com/ExerciseDB/exercisedb-api, AGPL-3.0) **tidak dibundel**: repositorinya hanya berisi README dan datanya disediakan lewat API berbayar dengan syarat penggunaan tersendiri.

Atribusi ditampilkan di halaman Rehab & Olahraga. Program rehabilitasi, 89 latihan terkurasi, dan semua teks bahasa Indonesia ditulis oleh MedPro (MIT) dengan merujuk pedoman yang dicantumkan di tiap program.
