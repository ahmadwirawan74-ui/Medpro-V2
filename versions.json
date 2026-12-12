# Pemberitahuan pihak ketiga

Plugin ini membundel pustaka berikut. Masing-masing tetap berada di bawah lisensinya sendiri; teks lisensinya ada di folder [`licenses/`](licenses/).

## Pustaka
- **jsPDF** 4.2.1 (ekspor PDF CPPT, resep, dan serah terima SBAR) — MIT — `licenses/LICENSE-jspdf-4.2.1.txt`. Dibundel bersama dependensinya: **fast-png** 6.4.0 (MIT, `licenses/LICENSE-fast-png-6.4.0.txt`), **iobuffer** 5.4.0 (MIT, `licenses/LICENSE-iobuffer-5.4.0.txt`), **pako** 2.2.0 (MIT AND Zlib, `licenses/LICENSE-pako-2.2.0.txt`), dan **@babel/runtime** 7.29.14 (MIT, `licenses/LICENSE-babel-runtime-7.29.14.txt`). Modul opsional jsPDF (html2canvas, DOMPurify, canvg) tidak dibundel dan tidak dipakai.
- **three.js** 0.185.1 (penampil atlas 3D, termasuk `OrbitControls` dari contoh resmi) — MIT — `licenses/LICENSE-three-0.185.1.txt`.
- **fflate** 0.8.3 (dekompresi aset 3D, kompresi kode QR) — MIT — `licenses/LICENSE-fflate-0.8.3.txt`.
- **qrcode-generator** 1.4.4 (pembuat kode QR serah terima) — MIT, © Kazuhiko Arase — `licenses/LICENSE-qrcode-generator-1.4.4.txt`. "QR Code" adalah merek dagang terdaftar DENSO WAVE INCORPORATED.
- **lz-string** 1.5.0 (dekompresi respons PCare BPJS) — MIT, © Pieroxy — `licenses/LICENSE-lz-string-1.5.0.txt`.
- **jsQR** 1.4.0 (pembaca kode QR dari kamera/foto) — Apache-2.0 — `licenses/LICENSE-jsqr-1.4.0.txt`.

## Model anatomi 3D — CC BY-SA 4.0
File `assets/anat3d.bin` (juga tertanam di `main.js`) adalah **karya turunan** dari:
- **Z-Anatomy — The libre 3D atlas of anatomy** (Gauthier Kervyn: desain, 3D, anatomi; Marcin Zielinski: add-on Blender) — CC BY-SA 4.0 — https://github.com/Z-Anatomy/Models-of-human-anatomy — `licenses/LICENSE-z-anatomy-CC-BY-SA-4.0.md`.
- **BodyParts3D**, © The Database Center for Life Science (DBCLS), model asli oleh Kousaku Okubo — CC BY-SA 2.1 Japan — https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- Model yang dijadikan acuan/diadaptasi oleh Z-Anatomy: "Brainder" & "White matter" (University of Washington); "Cranial Nerves and Foramina" (University of Dundee, CAHID — CC BY 4.0); **"Anatomy of the Inner Ear" (University of Dundee School of Medicine — CC BY-NC-SA 4.0)**; **"Kidney" (Lissie Cowley — CC BY-NC 4.0)**. Bagian yang berasal dari dua model terakhir membawa syarat **NonCommercial**: MedPro dibagikan gratis dan tidak boleh dijual.
- **Definisi** struktur (bahasa Inggris, dipotong): Wikipedia, lewat Z-Anatomy — CC BY-SA 3.0/4.0.
- **Nama Latin**: Terminologia Anatomica 2 (TA2), daftar dari Z-Anatomy.

Perubahan oleh MedPro: konversi ke koordinat dunia, perbaikan orientasi segitiga objek cermin, kurva pembuluh/saraf diubah menjadi mesh, penyederhanaan poligon (±8,4 juta → ±1,5 juta segitiga untuk model tertanam; ±6,9 juta untuk model HD `anat3d-hd.bin`, yang sejak 3.0 juga tertanam di `main.js`), kuantisasi 16-bit, palet warna baru, dan kompresi. Paket HD memakai lisensi yang sama. Aset turunan ini **dibagikan ulang dengan lisensi CC BY-SA 4.0** (teks lengkap: `licenses/CC-BY-SA-4.0-legalcode.txt`). Kode plugin tetap MIT. Pipeline pembuatannya ada di `tools/anat3d-pipeline/`.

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
